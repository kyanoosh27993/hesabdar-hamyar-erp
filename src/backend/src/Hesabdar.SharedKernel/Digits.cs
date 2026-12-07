// حسابدار همیار ERP — SharedKernel: ماتریس ارقام (DESIGN_SYSTEM بخش ۶.۲؛ RULES ق۱)
// نمایش فارسی در UI؛ بانک/ذخیره‌سازی/API همیشه لاتین؛ ورودی کاربر پیش از اعتبارسنجی نرمال می‌شود.
namespace Hesabdar.SharedKernel;

public static class Digits
{
    private const string FaDigits = "۰۱۲۳۴۵۶۷۸۹";
    private const string ArDigits = "٠١٢٣٤٥٦٧٨٩";

    /// <summary>نرمال‌سازی ورودی کاربر به لاتین (فارسی و عربی) — «ورودی کاربر نرمال به لاتین»</summary>
    public static string ToEnglishDigits(string value)
    {
        var sb = new System.Text.StringBuilder(value.Length);
        foreach (var c in value)
        {
            var fa = FaDigits.IndexOf(c);
            if (fa >= 0) { sb.Append((char)('0' + fa)); continue; }
            var ar = ArDigits.IndexOf(c);
            if (ar >= 0) { sb.Append((char)('0' + ar)); continue; }
            sb.Append(c);
        }
        return sb.ToString();
    }

    /// <summary>نمایش فارسی عدد/رشته (آرایه نمایشی — فقط لایه نمایش)</summary>
    public static string ToPersianDigits(string value)
    {
        var sb = new System.Text.StringBuilder(value.Length);
        foreach (var c in value)
            sb.Append(char.IsAsciiDigit(c) ? FaDigits[c - '0'] : c);
        return sb.ToString();
    }

    /// <summary>نمایش فارسی عدد صحیح (مبالغ/شماره اسناد — فقط لایه نمایش)</summary>
    public static string ToPersianDigits(long value) => ToPersianDigits(value.ToString(System.Globalization.CultureInfo.InvariantCulture));
}
