// حسابدار همیار ERP — ماژول Subscription & Licensing — مالک داده: Tenant، شرکت، شعبه، اشتراک، لایسنس (بند ۵؛ ADR-004)
// Tenant واحد اشتراک تجاری است و شرکت واحد حسابداری؛ On-Premise با یک tenant پیش‌فرض اجرا می‌شود.
// فعال‌سازی ماژول‌ها بر اساس اشتراک/لایسنس خریداری‌شده است (بند ۵ + تصمیم صاحب برنامه ۱۴۰۵/۰۹/۱۷:
// «قابلیت چند شرکتی» و هر ماژول دیگر فقط با خرید آن ماژول باز می‌شود).
using Hesabdar.SharedKernel;

namespace Hesabdar.Modules.SubscriptionLicensing.Domain;

public class Tenant
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Slug { get; set; } = string.Empty;
    /// <summary>واحد پول پیش‌فرض نمایش تنانت — واحد هر شرکت در currency_settings مستقل است (ADR-022)</summary>
    public string DefaultCurrencyUnit { get; set; } = "IRR";
    public string DeploymentMode { get; set; } = "on_premise";
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

public class Company
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public string CompanyCode { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string? LegalName { get; set; }
    public string? NationalId { get; set; }
    public string? EconomicCode { get; set; }
    public string? Address { get; set; }
    public string? City { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public bool IsActive { get; set; } = true;
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public Guid? UpdatedBy { get; set; }
    public long RowVersion { get; set; } = 1;
}

public class Subscription
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid PlanId { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "Active";
    public bool AutoRenew { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

/// <summary>طرح اشتراک — مرجع سراسری؛ «نصب پایه خالی — هیچ قیمتی در این سند ابداع نشده» (DATABASE_DICTIONARY ۱۱.۱)</summary>
public class Plan
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Code { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string BillingPeriod { get; set; } = "annual";
    public string[] ModuleCodes { get; set; } = [];
    public int? MaxUsers { get; set; }
    public int? MaxCompanies { get; set; }
    public bool IsActive { get; set; } = true;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

/// <summary>فعال‌سازی لایسنس آفلاین — فایل امضاشده HMAC (Q09 پیش‌فرض امن؛ RULES ق۱۲؛ RSK-12)</summary>
public class LicenseActivation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public string LicenseSerial { get; set; } = string.Empty;
    /// <summary>هش کلید (HMAC) — کلید خام هرگز ذخیره نمی‌شود (RULES ق۱۲)</summary>
    public string LicenseKeyHash { get; set; } = string.Empty;
    public string[] ModuleCodes { get; set; } = [];
    public DateTime IssuedAt { get; set; }
    public DateTime? ExpiresAt { get; set; }
    public DateTime? GraceUntil { get; set; }
    /// <summary>Active / Grace / Expired / ReadOnly / Revoked — پس از Grace فقط‌خواندنی (تعارض ۳)</summary>
    public string Status { get; set; } = "Active";
    /// <summary>بیشینه زمان دیده‌شده — ضد clock-rollback؛ زمان فقط صعودی (RSK-12)</summary>
    public DateTime? MaxSeenTime { get; set; }
    public DateTime? LastVerifiedAt { get; set; }
    public string Notes { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

/// <summary>کلیدهای ماژول‌های قابل خرید — تصمیم صاحب برنامه ۱۴۰۵/۰۹/۱۷؛ تکمیل ماژول‌های بعدی در همین رجیستری</summary>
public static class ModuleKeys
{
    /// <summary>قابلیت چند شرکتی — بدون این ماژول، تنانت فقط یک شرکت می‌تواند داشته باشد</summary>
    public const string MultiCompany = "multi_company";
    public const string Treasury = "treasury";
    public const string Inventory = "inventory";
    public const string Payroll = "payroll";
    public const string AiAssistant = "ai_assistant";
    public const string CostControl = "cost_control";
    public const string Production = "production";
    public const string Hospitality = "hospitality";

    /// <summary>ماژول‌های هسته پایه — همیشه فعال و نیازمند خرید نیست (Core ERP بند ۵)</summary>
    public static readonly string[] CoreAlwaysOn = ["core_accounting"];
}
