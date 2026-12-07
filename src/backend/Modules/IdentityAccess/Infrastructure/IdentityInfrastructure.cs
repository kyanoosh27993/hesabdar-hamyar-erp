// حسابدار همیار ERP — Identity & Access — Infrastructure: DbContext (schema «identity») + پیاده‌سازی قراردادهای عرضی
// گارد G3: فقط دسترسی به schema خود؛ IAuditWriter/PermissionService از این ماژول تامین می‌شود (ARCHITECTURE بخش ۵).
using System.Text;
using System.Text.Json;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.Modules.IdentityAccess.Domain;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.IdentityAccess.Infrastructure;

public class IdentityDbContext(DbContextOptions<IdentityDbContext> options) : DbContext(options)
{
    public const string Schema = "identity";

    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<UserPermission> UserPermissions => Set<UserPermission>();
    public DbSet<Session> Sessions => Set<Session>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema(Schema);
        mb.Entity<User>(e =>
        {
            e.ToTable("users");
            e.HasIndex(x => new { x.TenantId, x.Username }).IsUnique();
        });
        mb.Entity<Role>(e =>
        {
            e.ToTable("roles");
            e.HasIndex(x => new { x.TenantId, x.Code }).IsUnique();
        });
        mb.Entity<Permission>(e =>
        {
            e.ToTable("permissions");
            e.HasIndex(x => x.Code).IsUnique();
        });
        mb.Entity<UserRole>(e =>
        {
            e.ToTable("user_roles");
            e.HasKey(x => new { x.UserId, x.RoleId });
        });
        mb.Entity<RolePermission>(e =>
        {
            e.ToTable("role_permissions");
            e.HasKey(x => new { x.RoleId, x.PermissionId });
        });
        mb.Entity<UserPermission>(e =>
        {
            e.ToTable("user_permissions");
            e.HasKey(x => new { x.UserId, x.PermissionId });
        });
        mb.Entity<Session>(e =>
        {
            e.ToTable("sessions");
            e.Property(x => x.RefreshTokenHash).IsRequired();
            e.HasIndex(x => x.RefreshTokenHash).IsUnique();
        });
        mb.Entity<AuditLog>(e =>
        {
            e.ToTable("audit_log");
            e.Property(x => x.Id).ValueGeneratedOnAdd().UseIdentityAlwaysColumn();
            e.Property(x => x.Operation).IsRequired();
            e.Property(x => x.EntityType).IsRequired();
            e.HasIndex(x => new { x.EntityType, x.EntityId });
            e.HasIndex(x => x.TenantId);
        });
    }
}

/// <summary>
/// پیاده‌سازی IAuditWriter — append-only با زنجیره HMAC (SECURITY بخش ۶.۱):
/// hash = HMAC-SHA256(key, فیلدهای ترتیبی + prev_hash)؛ کلید فقط از Secret store (env) خوانده می‌شود؛
/// هیچ مقداری در سورس کد قرار نمی‌گیرد (SECURITY بخش ۷.۲).
/// </summary>
public class AuditWriter(IdentityDbContext db, ITenantContext ctx, ILogger<AuditWriter> logger) : IAuditWriter
{
    private readonly string _key = Environment.GetEnvironmentVariable("HESABDAR_AUDIT_HMAC_KEY")
        ?? (Environment.GetEnvironmentVariable("ASPNETCORE_ENVIRONMENT") == "Development" ? "dev-only-audit-key" : throw new InvalidOperationException("HESABDAR_AUDIT_HMAC_KEY تنظیم نشده است (SECURITY بخش ۷.۲ — ممنوعیت Secret در سورس)"));

    public async Task WriteAsync(AuditEventWrite evt, CancellationToken ct = default)
    {
        var prevHash = await db.AuditLogs
            .OrderByDescending(a => a.Id)
            .Select(a => a.Hash)
            .FirstOrDefaultAsync(ct) ?? "GENESIS";

        var json = (object? o) => o is null ? null : JsonSerializer.Serialize(o);

        var entry = new AuditLog
        {
            TenantId = evt.TenantId ?? ctx.TenantId,
            OccurredAt = DateTime.UtcNow,
            ActorUserId = evt.ActorUserId ?? ctx.UserId,
            ActorIp = evt.ActorIp ?? ctx.RemoteIp,
            FormNo = evt.FormNo,
            Operation = evt.Operation,
            EntityType = evt.EntityType,
            EntityId = evt.EntityId,
            BeforeState = json(evt.BeforeState),
            AfterState = json(evt.AfterState),
            TraceId = evt.TraceId ?? ctx.TraceId,
            Reason = evt.Reason,
            Action = evt.Operation.Split('.').Last(),
            Summary = evt.Summary ?? evt.Operation,
            Changes = json(evt.Changes),
            Reversible = evt.Reversible,
            RollbackData = json(evt.RollbackData),
            PrevHash = prevHash,
        };
        entry.Hash = ComputeHash(entry, _key);
        db.AuditLogs.Add(entry);
        await db.SaveChangesAsync(ct);
        logger.LogDebug("رویداد ممیزی {Operation} ({EntityType}/{EntityId}) در لاگ append-only ثبت شد", entry.Operation, entry.EntityType, entry.EntityId);
    }

    internal static string ComputeHash(AuditLog e, string key)
    {
        using var h = new System.Security.Cryptography.HMACSHA256(Encoding.UTF8.GetBytes(key));
        var payload = string.Join('|',
            e.Id == 0 ? string.Empty : e.Id.ToString(),
            e.TenantId?.ToString() ?? string.Empty,
            e.OccurredAt.ToString("O"),
            e.ActorUserId?.ToString() ?? string.Empty,
            e.FormNo ?? string.Empty,
            e.Operation,
            e.EntityType,
            e.EntityId ?? string.Empty,
            e.BeforeState ?? string.Empty,
            e.AfterState ?? string.Empty,
            e.PrevHash);
        return Convert.ToHexString(h.ComputeHash(Encoding.UTF8.GetBytes(payload))).ToLowerInvariant();
    }
}

/// <summary>
/// PermissionService — منبع واحد حقیقت مجوز (بند ۵۲؛ SECURITY بخش ۴):
/// ۱) ادمین سیستم (is_platform_admin یا نقش creator/manager) همه کلیدها را دارد — حتی کلیدهای آینده (قانون ۱۴ + SEC ۹.۳)؛
/// ۲) نقش غیرادمین: deny مستقیم ← grant مستقیم ← grant نقش؛ نبود grant = deny (deny-by-default بند ۴۰).
/// </summary>
public class PermissionService(IdentityDbContext db) : IPermissionChecker
{
    public const string SystemAdminRoles = "creator,manager";

    public async Task<bool> IsSystemAdminAsync(Guid userId, CancellationToken ct = default)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct);
        if (user is { IsPlatformAdmin: true }) return true;
        return await db.UserRoles.Where(ur => ur.UserId == userId)
            .Join(db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => r.Code)
            .AnyAsync(code => SystemAdminRoles.Contains(code), ct);
    }

    public async Task<bool> CheckAsync(Guid userId, string formNo, string operation, CancellationToken ct = default)
    {
        if (await IsSystemAdminAsync(userId, ct)) return true;
        var permission = await db.Permissions.AsNoTracking()
            .FirstOrDefaultAsync(p => p.Code == $"form.{formNo}.{operation}", ct);
        if (permission is null) return false;

        var direct = await db.UserPermissions.AsNoTracking()
            .FirstOrDefaultAsync(up => up.UserId == userId && up.PermissionId == permission.Id, ct);
        if (direct is not null) return direct.Effect != "deny"; // اولویت deny
        return await db.UserRoles.Where(ur => ur.UserId == userId)
            .Join(db.RolePermissions, ur => ur.RoleId, rp => rp.RoleId, (ur, rp) => rp.PermissionId)
            .AnyAsync(pid => pid == permission.Id, ct);
    }
}

