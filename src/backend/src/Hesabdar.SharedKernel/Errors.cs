// حسابدار همیار ERP — SharedKernel: قرارداد خطای یکنواخت (API_CONTRACTS بخش ۲؛ بند ۴۰ و ۴۱)
// پیام عدم دسترسی استاندارد: ERR-403-F{FormNo}-{Op} — کد خطا + شماره فرم + عملیات + Correlation ID؛
// بدون افشای جزئیات ساختاری یا داده (بند ۴۱). همه ماژول‌ها خطا را فقط با همین قالب صادر می‌کنند.
namespace Hesabdar.SharedKernel;

/// <summary>عدم دسترسی — پیام استاندارد ERR-403-F{FormNo}-{Op} (بند ۴۰)</summary>
public sealed class ForbiddenException(string formNo, string operation, string? detail = null)
    : Exception(detail ?? $"ERR-403-F{formNo}-{operation}")
{
    public string FormNo { get; } = formNo;
    public string Operation { get; } = operation;
    public string ErrorCode => $"ERR-403-F{FormNo}-{Operation}";
}

/// <summary>نقص قاعده کسب‌وکار — کد ساخت‌یافته با پیشوند ERR-422 و پیام فارسی</summary>
public sealed class BusinessRuleException(string code, string message) : Exception(message)
{
    public string Code { get; } = code;
}

/// <summary>تعارض هم‌زمانی — قفل خوش‌بینانه row_version (API_CONTRACTS بخش ۶ قید مکمل)</summary>
public sealed class ConcurrencyException() : Exception("ERR-409-CONCURRENCY — رکورد توسط کاربر دیگری تغییر کرده است؛ صفحه را بازخوانی کنید");

/// <summary>یافت‌نشده — پاسخ یکسان‌نما بدون افشای وجود/نبود رکورد تنانت دیگر (بند ۷.۵ SECURITY)</summary>
public sealed class NotFoundException(string message = "ERR-404-NOT-FOUND — رکورد موردنظر یافت نشد") : Exception(message);
