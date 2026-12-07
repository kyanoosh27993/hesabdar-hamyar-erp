// حسابدار همیار ERP — SharedKernel: استاندارد کدینگ یونیک چهارسطحی (ADR-020 — دستور صاحب برنامه)
// گروه بدون کد ← حساب کل ۲ رقم ← حساب معین ۶ رقم «مستقل» (بدون الزام هم‌پیوندی با کد کل) ←
// معین۲ ۷ رقم ← تفصیلی ۹ رقم؛ یونیک بودن در هر سطح؛ اعتبارسنجی با پیام فارسی — همان پیام‌های coding.ts.
namespace Hesabdar.SharedKernel;

public static class CodingStandard
{
    /// <summary>طول استاندارد کد هر سطح — کدینگ یونیک (ADR-020)</summary>
    public static readonly (int Kl, int Moin, int Moin2, int Tafsili) CodeLen = (2, 6, 7, 9);

    public const string LevelKl = "کل";
    public const string LevelMoin = "معین";
    public const string LevelMoin2 = "معین ۲";
    public const string LevelTafsili = "تفصیلی";

    /// <summary>قالب کد درست؟ فقط رقم لاتین با طول استاندارد همان سطح — ارقام فارسی/عربی باید پیش از آن نرمال شوند (RULES ق۱)</summary>
    public static bool IsValidFormat(string code, int len) => System.Text.RegularExpressions.Regex.IsMatch(code, $"^[0-9]{{{len}}}$");

    /// <summary>پیام خطای قالب کد — فارسی؛ null یعنی درست</summary>
    public static string? FormatError(string code, int len, string levelLabel)
    {
        if (code.Length == 0)
            return $"{levelLabel} کد ندارد — ثبت کد {ToFa(len)} رقمی الزامی است";
        if (!IsValidFormat(code, len))
            return $"کد {levelLabel} باید {ToFa(len)} رقم عددی باشد — کد واردشده: «{code}»";
        return null;
    }

    /// <summary>پیام خطای تکراری بودن کد در سطح خود — کدینگ یونیک</summary>
    public static string DuplicateError(string code, string levelLabel)
        => $"کد «{code}» قبلاً برای حساب {levelLabel} دیگری ثبت شده است — کدینگ یونیک است و تکرار کد مجاز نیست";

    private static string ToFa(int n)
    {
        var fa = "۰۱۲۳۴۵۶۷۸۹";
        return string.Concat(n.ToString().Select(c => fa[c - '0']));
    }
}

/// <summary>نوع حساب تفصیلی شناور — بند ۱۱ پرامپت مادر</summary>
public enum TafsiliKind
{
    Persons = 0,
    CostCenter = 1,
    Project = 2,
    Branch = 3,
    General = 4,
}

/// <summary>نوع حساب موقت — مقصد بستن (دستور صاحب برنامه): سود و زیان یا بهای تمام‌شده</summary>
public enum TempAccountKind
{
    ProfitLoss = 0,
    Cogs = 1,
}

/// <summary>ماهیت حساب — فقط حساب با ماهیت «هر دو» مجاز به ثبت هم بدهکار و هم بستانکار است</summary>
public enum AccountNature
{
    Debit = 0,
    Credit = 1,
    Both = 2,
}
