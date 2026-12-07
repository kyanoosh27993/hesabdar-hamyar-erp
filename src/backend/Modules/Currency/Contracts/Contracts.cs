// حسابدار همیار ERP — قرارداد عمومی Currency (مصرف‌کننده‌های مجاز: SubscriptionLicensing برای
// تنظیم اولیه واحد پول هنگام تعریف شرکت — لبه SUB→CUR جهت‌دار بدون چرخه، ثبت در MODULE_DEPENDENCIES)
namespace Hesabdar.Modules.Currency.Contracts;

public interface ICurrencySettings
{
    /// <summary>واحد پول نمایشی شرکت — IRR/IRT</summary>
    Task<string> GetUnitAsync(Guid companyId, CancellationToken ct = default);

    /// <summary>تغییر آزاد واحد پول شرکت (ریال↔تومان با ضریب ۱۰) — تبدیل فقط لایه نمایش؛ بانک دست‌نخورده (ADR-022)</summary>
    Task SetUnitAsync(Guid companyId, string unit, CancellationToken ct = default);
}
