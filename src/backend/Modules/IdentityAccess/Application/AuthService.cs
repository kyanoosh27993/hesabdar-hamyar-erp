// حسابدار همیار ERP — Identity & Access — Application: سرویس احراز هویت و نشست (بند ۳۹؛ SECURITY بخش ۳)
// JWT کوتاه‌عمر (۱۵ دقیقه — پیش‌فرض امن SEC بخش ۱۳/۳) + Refresh با Rotation و Reuse Detection؛
// Claims حداقلی (هویت + نشست) — scope عملیاتی روی رکورد نشست نگه داشته می‌شود؛
// Rate limit ورود: قفل تدریجی حساب بعد از ۵ تلاش ناموفق به مدت ۱۵ دقیقه (SEC-G08 — پیش‌فرض امن؛ پیکربندی با env).
using System.Security.Cryptography;
using System.Text;
using Hesabdar.Modules.IdentityAccess.Domain;
using Hesabdar.Modules.IdentityAccess.Infrastructure;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;
using Microsoft.IdentityModel.JsonWebTokens;
using Microsoft.IdentityModel.Tokens;

namespace Hesabdar.Modules.IdentityAccess.Application;

public class AuthService(IdentityDbContext db, ITenantContext ctx, IAuditWriter audit, ILogger<AuthService> logger)
{
    public const int AccessTokenMinutes = 15;         // پیش‌فرض امن SECURITY ۳.۱ (~۱۵ دقیقه)
    public const int RefreshTokenDays = 7;            // طول عمر نشست — تثبیت فاز ۴
    public const int MaxFailedLogins = 5;             // SEC-G08 — پیکربندی با env در نسخه‌های بعد
    public const int LockMinutes = 15;

    private static string JwtKey => Environment.GetEnvironmentVariable("HESABDAR_JWT_SIGNING_KEY")
        ?? throw new InvalidOperationException("HESABDAR_JWT_SIGNING_KEY تنظیم نشده است (SECURITY بخش ۷.۲)");

    /// <summary>ورود — نرمال‌سازی ارقام (RULES ق۱) + قفل تدریجی + جلوگیری از Username Enumeration (SEC ۳.۴)</summary>
    public async Task<LoginResult> LoginAsync(string username, string password, CancellationToken ct)
    {
        var normalized = Digits.ToEnglishDigits(username.Trim()).ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Username == normalized, ct);
        if (user is null || !user.IsActive)
        {
            logger.LogInformation("ورود ناموفق برای {Username} — حساب ناموجود/غیرفعال", normalized);
            throw new BusinessRuleException("ERR-401-LOGIN", "نام کاربری یا رمز عبور نادرست است");
        }
        if (user.LockedUntil is { } locked && locked > DateTime.UtcNow)
            throw new BusinessRuleException("ERR-401-LOCKED", "حساب به دلیل تلاش‌های ناموفق موقتاً قفل است — کمی بعد تلاش کنید");

        if (!PasswordHasher.Verify(password, user.PasswordHash))
        {
            user.FailedLoginCount++;
            if (user.FailedLoginCount >= MaxFailedLogins)
                user.LockedUntil = DateTime.UtcNow.AddMinutes(LockMinutes);
            await db.SaveChangesAsync(ct);
            await audit.WriteAsync(new AuditEventWrite(user.TenantId, user.Id, ctx.RemoteIp, "—", "auth.login.failed",
                "user", user.Id.ToString(), null, new { attempts = user.FailedLoginCount }, ctx.TraceId, null,
                "تلاش ورود ناموفق"), ct);
            throw new BusinessRuleException("ERR-401-LOGIN", "نام کاربری یا رمز عبور نادرست است");
        }

        user.FailedLoginCount = 0;
        user.LockedUntil = null;
        user.LastLoginAt = DateTime.UtcNow;

        var plainRefresh = NewRefreshToken();
        var session = new Session
        {
            TenantId = user.TenantId,
            UserId = user.Id,
            RefreshTokenHash = HashToken(plainRefresh),
            ExpiresAt = DateTime.UtcNow.AddDays(RefreshTokenDays),
            Ip = ctx.RemoteIp,
        };
        db.Sessions.Add(session);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(user.TenantId, user.Id, ctx.RemoteIp, "—", "auth.login",
            "session", session.Id.ToString(), null, null, ctx.TraceId, null, "ورود موفق"), ct);

        var accessToken = IssueAccessToken(user, session);
        return new LoginResult(accessToken, plainRefresh, user.DisplayName, user.MustChangePassword, user.TenantId, session.Id);
    }

    /// <summary>Refresh با Rotation — مصرف مجدد توکن مصرف‌شده = ابطال کل زنجیره (SEC-G06)</summary>
    public async Task<LoginResult> RefreshAsync(string refreshToken, CancellationToken ct)
    {
        var hash = HashToken(refreshToken);
        var session = await db.Sessions.FirstOrDefaultAsync(s => s.RefreshTokenHash == hash, ct)
            ?? await db.Sessions.FirstOrDefaultAsync(s => s.PreviousTokenHash == hash, ct);
        if (session is null || !session.IsActive || session.ExpiresAt < DateTime.UtcNow)
            throw new BusinessRuleException("ERR-401-REFRESH", "توکن تازه‌سازی معتبر نیست");
        if (session.PreviousTokenHash == hash)
        {
            // Reuse detection: توکن قبلاً مصرف شده — ابطال کل زنجیره + رویداد امنیتی
            session.IsActive = false;
            await db.SaveChangesAsync(ct);
            await audit.WriteAsync(new AuditEventWrite(session.TenantId, session.UserId, ctx.RemoteIp, "—", "auth.refresh.reuse",
                "session", session.Id.ToString(), null, null, ctx.TraceId, null,
                "استفاده مجدد از توکن تازه‌سازی مصرف‌شده — کل زنجیره نشست ابطال شد"), ct);
            throw new BusinessRuleException("ERR-401-REFRESH-REUSE", "توکن تازه‌سازی قبلاً مصرف شده — نشست ابطال شد");
        }

        var user = await db.Users.FirstAsync(u => u.Id == session.UserId, ct);
        if (!user.IsActive) throw new BusinessRuleException("ERR-401-LOGIN", "حساب کاربر غیرفعال است");

        session.PreviousTokenHash = session.RefreshTokenHash;
        var newRefresh = NewRefreshToken();
        session.RefreshTokenHash = HashToken(newRefresh);
        session.LastActivityAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        var accessToken = IssueAccessToken(user, session);
        return new LoginResult(accessToken, newRefresh, user.DisplayName, user.MustChangePassword, user.TenantId, session.Id);
    }

    /// <summary>خروج امن (بند ۳۳) — ابطال نشست + Audit</summary>
    public async Task LogoutAsync(string refreshToken, CancellationToken ct)
    {
        var hash = HashToken(refreshToken);
        var session = await db.Sessions.FirstOrDefaultAsync(s => s.RefreshTokenHash == hash || s.PreviousTokenHash == hash, ct);
        if (session is null) return;
        session.IsActive = false;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(session.TenantId, session.UserId, ctx.RemoteIp, "—", "auth.logout",
            "session", session.Id.ToString(), null, null, ctx.TraceId, null, "خروج امن — نشست ابطال شد"), ct);
    }

    /// <summary>اطلاعات کاربر جاری + scope نشست — منبع scope عملیاتی (SEC ۳.۱)</summary>
    public async Task<object> MeAsync(Guid userId, Guid sessionId, CancellationToken ct)
    {
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new NotFoundException();
        var session = await db.Sessions.AsNoTracking().FirstAsync(s => s.Id == sessionId, ct);
        var roles = await db.UserRoles.Where(ur => ur.UserId == userId)
            .Join(db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => new { r.Code, r.Title }).ToListAsync(ct);
        var isAdmin = await new PermissionService(db).IsSystemAdminAsync(userId, ct);
        return new
        {
            userId = user.Id,
            username = user.Username,
            displayName = user.DisplayName,
            tenantId = user.TenantId,
            mustChangePassword = user.MustChangePassword,
            isSystemAdmin = isAdmin,
            roles,
            scope = new { session.CompanyId, session.FiscalYearId },
        };
    }

    /// <summary>PUT /auth/context — انتخاب شرکت/سال مالی فعال روی نشست + بازتولید توکن (API_CONTRACTS بخش ۴-۱)</summary>
    public async Task<ContextResult> SetContextAsync(Guid userId, Guid sessionId, Guid? companyId, Guid? fiscalYearId, CancellationToken ct)
    {
        var session = await db.Sessions.FirstOrDefaultAsync(s => s.Id == sessionId && s.UserId == userId && s.IsActive, ct)
            ?? throw new NotFoundException("نشست معتبر یافت نشد");
        var user = await db.Users.AsNoTracking().FirstAsync(u => u.Id == userId, ct);
        session.CompanyId = companyId;
        session.FiscalYearId = fiscalYearId;
        session.LastActivityAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);
        return new ContextResult(IssueAccessToken(user, session), session.CompanyId, session.FiscalYearId);
    }

    private string IssueAccessToken(User user, Session session)
    {
        var now = DateTime.UtcNow;
        var claims = new Dictionary<string, object>
        {
            ["sub"] = user.Id.ToString(),
            ["sid"] = session.Id.ToString(),
            ["tid"] = user.TenantId.ToString(),
            ["name"] = user.DisplayName,
        };
        var descriptor = new SecurityTokenDescriptor
        {
            Issuer = "hesabdar-erp",
            Audience = "hesabdar-erp-clients",
            Expires = now.AddMinutes(AccessTokenMinutes),
            IssuedAt = now,
            Claims = claims,
            SigningCredentials = new SigningCredentials(
                new SymmetricSecurityKey(Encoding.UTF8.GetBytes(JwtKey)), SecurityAlgorithms.HmacSha256),
        };
        var handler = new JsonWebTokenHandler();
        return handler.CreateToken(descriptor);
    }

    private static string NewRefreshToken() => Convert.ToBase64String(RandomNumberGenerator.GetBytes(64));

    private static string HashToken(string token) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(token))).ToLowerInvariant();
}

public sealed record LoginResult(
    string AccessToken, string RefreshToken, string DisplayName,
    bool MustChangePassword, Guid TenantId, Guid SessionId);

public sealed record ContextResult(string AccessToken, Guid? CompanyId, Guid? FiscalYearId);
