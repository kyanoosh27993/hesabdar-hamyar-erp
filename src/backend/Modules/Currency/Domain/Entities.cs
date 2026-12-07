// حسابدار همیار ERP — ماژول Currency — مالک تنظیمات واحد پول (MODULE_DEPENDENCIES بخش ۳)
// تصمیم صاحب برنامه ۱۴۰۵/۰۹/۱۷ (Q03 نهایی — ADR-022): هنگام تعریف شرکت، کاربر واحد پول نمایشی
// (ریال یا تومان) را انتخاب می‌کند و هر زمان بدون محدودیت با ضریب ثابت ×۱۰ می‌تواند تغییر دهد.
// ذخیره‌سازی مبالغ همیشه ریال است (ADR-005) — تغییر واحد اثر داده‌ای ندارد و فقط لایه نمایش/ورودی کنترل می‌شود.
using Hesabdar.SharedKernel;

namespace Hesabdar.Modules.Currency.Domain;

public class CurrencySetting
{
    /// <summary>شناسه شرکت — PK؛ تنظیم واحد پول در سطح شرکت است</summary>
    public Guid CompanyId { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    /// <summary>IRR = ریال، IRT = تومان — بند ۱۰ پرامپت مادر</summary>
    public string Unit { get; set; } = "IRR";
    /// <summary>ضریب تبدیل ثبت‌شده — همیشه ۱۰ (۱ تومان = ۱۰ ریال)؛ برای ممیزی تغییرات واحد</summary>
    public decimal ConversionFactor { get; set; } = MoneyService.TomanFactor;
    public Guid UpdatedBy { get; set; }
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}
