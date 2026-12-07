// حسابدار همیار ERP — ماژول Identity & Access — مالک داده: کاربر، نقش، مجوز، نشست، لاگ ممیزی (بند ۵۲؛ SECURITY بخش ۴)
// RBAC deny-by-default؛ ادمین سیستم همه کلیدها را دارد (قانون ۱۴)؛ نشست حامل scope عملیاتی است.
namespace Hesabdar.Modules.IdentityAccess.Domain;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    /// <summary>نام کاربری نرمال‌شده به لاتین و حروف کوچک (RULES ق۱)</summary>
    public string Username { get; set; } = string.Empty;
    /// <summary>هش Argon2id — هیچ رمزی بازیابی‌پذیر ذخیره نمی‌شود (RULES ق۱۲)</summary>
    public string PasswordHash { get; set; } = string.Empty;
    public string DisplayName { get; set; } = string.Empty;
    public bool IsActive { get; set; } = true;
    /// <summary>الزام تغییر رمز در اولین ورود (seed ادمین)</summary>
    public bool MustChangePassword { get; set; }
    public bool IsPlatformAdmin { get; set; }
    public int FailedLoginCount { get; set; }
    public DateTime? LockedUntil { get; set; }
    public DateTime? LastLoginAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

public class Role
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    /// <summary>نقش سیستمی حذف‌شدنی نیست (creator/manager)</summary>
    public bool IsSystem { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

public class Permission
{
    public Guid Id { get; set; } = Guid.NewGuid();
    /// <summary>کلید مجوز — قالب form.F{FormNo}.{Op}</summary>
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public long RowVersion { get; set; } = 1;
}

public class UserRole
{
    public Guid UserId { get; set; }
    public Guid RoleId { get; set; }
    public Guid TenantId { get; set; }
}

public class RolePermission
{
    public Guid RoleId { get; set; }
    public Guid PermissionId { get; set; }
}

/// <summary>grant مستقیم روی کاربر — effect: allow / deny (deny اولویت دارد)</summary>
public class UserPermission
{
    public Guid UserId { get; set; }
    public Guid PermissionId { get; set; }
    public string Effect { get; set; } = "allow";
}

/// <summary>نشست کاربر — حامل scope عملیاتی (SECURITY بخش ۳.۱)؛ Refresh با Rotation و Reuse Detection (SEC-G06)</summary>
public class Session
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid UserId { get; set; }
    /// <summary>هش SHA256 توکن تازه‌سازی جاری — توکن خام هرگز ذخیره نمی‌شود</summary>
    public string RefreshTokenHash { get; set; } = string.Empty;
    /// <summary>هش توکن قبلی — برای Reuse Detection</summary>
    public string? PreviousTokenHash { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime ExpiresAt { get; set; }
    public DateTime LastActivityAt { get; set; } = DateTime.UtcNow;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    /// <summary>scope عملیاتی نشست — انتخاب شرکت/سال مالی فعال با PUT /auth/context</summary>
    public Guid? CompanyId { get; set; }
    public Guid? FiscalYearId { get; set; }
    public string? Ip { get; set; }
    public long RowVersion { get; set; } = 1;
}

/// <summary>لاگ ممیزی append-only با زنجیره HMAC (SECURITY بخش ۶.۱) — Id identityalways صعودی</summary>
public class AuditLog
{
    public long Id { get; set; }
    public Guid? TenantId { get; set; }
    public DateTime OccurredAt { get; set; } = DateTime.UtcNow;
    public Guid? ActorUserId { get; set; }
    public string? ActorIp { get; set; }
    public string? FormNo { get; set; }
    /// <summary>عملیات ساخت‌یافته — قالب entity.operation مثل entry.status</summary>
    public string Operation { get; set; } = string.Empty;
    public string EntityType { get; set; } = string.Empty;
    public string? EntityId { get; set; }
    public string? BeforeState { get; set; }
    public string? AfterState { get; set; }
    public string? TraceId { get; set; }
    public string? Reason { get; set; }
    /// <summary>کلاس عملیات — آخرین جزء Operation (status/create/update/...) برای فیلتر لاگ</summary>
    public string Action { get; set; } = string.Empty;
    public string Summary { get; set; } = string.Empty;
    public string? Changes { get; set; }
    public bool Reversible { get; set; }
    public string? RollbackData { get; set; }
    /// <summary>هش رکورد قبلی — زنجیره؛ "GENESIS" برای اولین</summary>
    public string PrevHash { get; set; } = string.Empty;
    public string Hash { get; set; } = string.Empty;
    public long RowVersion { get; set; } = 1;
}
