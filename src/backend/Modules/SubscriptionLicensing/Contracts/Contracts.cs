// حسابدار همیار ERP — قراردادهای عمومی Subscription & Licensing (MODULE_DEPENDENCIES بخش ۳)
// مصرف‌کنندگان فقط به همین پروژه ارجاع می‌دهند (گارد G2) — پیاده‌سازی در Application/Infrastructure.
namespace Hesabdar.Modules.SubscriptionLicensing.Contracts;

/// <summary>سرویس Entitlement واحد (لایسنس × RBAC) — ARCHITECTURE بخش ۲.۲</summary>
public interface IEntitlementService
{
    /// <summary>ماژول خریداری‌شده و فعال است؟ (اشتراک فعال + داخل بازه، یا لایسنس HMAC معتبر)</summary>
    Task<bool> HasModuleAsync(Guid tenantId, string moduleCode, CancellationToken ct = default);

    /// <summary>فهرست ماژول‌های فعال تنانت</summary>
    Task<IReadOnlyList<string>> ActiveModulesAsync(Guid tenantId, CancellationToken ct = default);

    /// <summary>سقف شرکت‌های مجاز تنانت — null یعنی نامحدود عملی</summary>
    Task<int?> MaxCompaniesAsync(Guid tenantId, CancellationToken ct = default);
}

/// <summary>دفترچه شرکت‌ها برای سایر ماژول‌ها (بدون دسترسی مستقیم به schema subscription — گارد G4)</summary>
public interface ICompanyDirectory
{
    Task<bool> ExistsAsync(Guid tenantId, Guid companyId, CancellationToken ct = default);
    Task<int> CountAsync(Guid tenantId, CancellationToken ct = default);
}
