// حسابدار همیار ERP — SharedKernel: سرویس مرکزی پول (بند ۱۰، DEC-05، ADR-005)
// واحد پایه ذخیره‌سازی = ریال (numeric مقیاس صفر)؛ تبدیل واحد فقط در لایه نمایش/ورودی کنترل‌شده (×۱۰).
// تصمیم صاحب برنامه ۱۴۰۵/۰۹/۱۷ (Q03 نهایی — ADR-022): واحد پول نمایشی هر شرکت در هنگام تعریف شرکت
// انتخاب می‌شود (ریال یا تومان) و هر زمان بدون محدودیت با ضریب ثابت «۱ تومان = ۱۰ ریال» تغییر می‌کند.
// هیچ ماژولی گرد کردن یا تبدیل واحد را تکرار نمی‌کند (بند ۵۲ — مصرف فقط از همین سرویس).
namespace Hesabdar.SharedKernel;

/// <summary>واحد پول نمایشی — IRR: ریال، IRT: تومان (هر ۱۰ ریال = ۱ تومان — بند ۱۰)</summary>
public enum MoneyUnit
{
    IRR = 0,
    IRT = 1,
}

public static class MoneyService
{
    /// <summary>ضریب تبدیل ثابت: ۱ تومان = ۱۰ ریال (بند ۱۰ پرامپت مادر)</summary>
    public const decimal TomanFactor = 10m;

    /// <summary>گرد کردن Half-Up — قاعده مستند واحد (ADR-005 بند ۳؛ فقط در مرز ثبت سند)</summary>
    public static decimal RoundHalfUp(decimal value)
    {
        // decimal.Round با MidpointRounding.AwayFromZero دقیقاً Half-Up است
        return decimal.Round(value, 0, MidpointRounding.AwayFromZero);
    }

    /// <summary>نمایش مبلغ ذخیره‌شده ریالی در واحد انتخابی — تبدیل فقط در لایه نمایش</summary>
    public static decimal DisplayFromRial(decimal rial, MoneyUnit unit) => unit == MoneyUnit.IRR
        ? rial
        : RoundHalfUp(rial / TomanFactor);

    /// <summary>ورودی کاربر (در واحد نمایش جاری) → عدد صحیح ریال ذخیره‌سازی (ورودی کنترل‌شده بند ۱۰)</summary>
    public static decimal RialFromInput(decimal input, MoneyUnit unit) => unit == MoneyUnit.IRR
        ? RoundHalfUp(input)
        : RoundHalfUp(input * TomanFactor);

    /// <summary>برچسب فارسی واحد</summary>
    public static string UnitLabel(MoneyUnit unit) => unit == MoneyUnit.IRR ? "ریال" : "تومان";
}
