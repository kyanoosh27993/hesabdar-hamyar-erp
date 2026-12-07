// حسابدار همیار ERP — SharedKernel: قراردادهای عرضی Audit و Tenancy (بند ۵۲؛ SECURITY بخش ۵ و ۶)
// IAuditWriter: «تمام عملیات حساس باید Audit Log داشته باشند» (بند ۴۰) — مالک داده: Identity & Access؛
// نوشتن فقط از همین قرارداد انجام می‌شود و هیچ ماژولی مستقیماً به جدول ممیزی دست نمی‌زند.
// ITenantContext: scope عملیاتی هر درخواست (SECURITY بخش ۵ — fail-closed)؛ JWT فقط هویت را حمل می‌کند
// و scope جاری از نشست سرور خوانده می‌شود (SECURITY بخش ۳.۱).
namespace Hesabdar.SharedKernel;

/// <summary>رویداد ممیزی برای نوشتن append-only با زنجیره HMAC (SECURITY بخش ۶.۱)</summary>
public sealed record AuditEventWrite(
    Guid? TenantId,
    Guid? ActorUserId,
    string? ActorIp,
    string? FormNo,
    string Operation,
    string EntityType,
    string? EntityId,
    object? BeforeState,
    object? AfterState,
    string? TraceId,
    string? Reason,
    string? Summary,
    object? Changes = null,
    bool Reversible = false,
    object? RollbackData = null);

/// <summary>قرارداد نوشتن ممیزی — پیاده‌سازی در ماژول Identity & Access</summary>
public interface IAuditWriter
{
    /// <summary>نوشتن رویداد در همان تراکنش عملیات (قانون ۱۷ — هم‌تراکنشی با تغییر داده)</summary>
    Task WriteAsync(AuditEventWrite evt, CancellationToken ct = default);
}

/// <summary>Scope عملیاتی جاری — در هر درخواست از نشست سرور پر می‌شود؛ نبود TenantId یعنی رد عملیات (fail-closed)</summary>
public interface ITenantContext
{
    Guid? TenantId { get; }
    Guid? CompanyId { get; }
    Guid? FiscalYearId { get; }
    Guid? UserId { get; }
    /// <summary>شناسه نشست جاری — منبع scope عملیاتی (SECURITY بخش ۳.۱)</summary>
    Guid? SessionId { get; }
    string? UserName { get; }
    bool IsSystemAdmin { get; }
    string TraceId { get; }
    string? RemoteIp { get; }

    /// <summary>تنظیم scope توسط Middleware نشست — هیچ endpointای حق نوشتن مستقیم ندارد</summary>
    void Set(Guid tenantId, Guid? companyId, Guid? fiscalYearId, Guid userId, string userName, bool isSystemAdmin, string? remoteIp, Guid? sessionId = null);

    /// <summary>تنظیم شناسه پیگیری و IP در ابتدای هر درخواست (حتی احرازنشده — برای ممیزی)</summary>
    void SetTrace(string traceId, string? remoteIp);

    /// <summary>اطمینان از وجود scope — نبود scope = BusinessRuleException (fail-closed)</summary>
    Guid RequireTenant();
}

/// <summary>رجیستری شماره فرم‌ها — کلیدهای مجوز form.F{FormNo}.{Op} (SECURITY بخش ۴؛ API_CONTRACTS بخش ۹)</summary>
public static class FormRegistry
{
    public const string Dashboard = "F100";
    public const string DocumentList = "F110";
    public const string JournalEntryForm = "F120";
    public const string ProfitLoss = "F130";
    public const string CodingGroups = "F140";
    public const string CodingKl = "F141";
    public const string CodingMoin = "F142";
    public const string CodingMoin2 = "F143";
    public const string CodingTafsili = "F144";
    public const string AuditLogPage = "F150";
    public const string CompaniesPage = "F160";
    public const string FiscalYearsPage = "F161";
    public const string LicensePage = "F170";

    /// <summary>عملیات ۱۰گانه بند ۴۰ — کد یکتا</summary>
    public static readonly string[] Operations =
        ["View", "Create", "Edit", "Delete", "Print", "Approve", "Finalize", "Lock", "Reopen", "Export"];
}
