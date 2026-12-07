// حسابدار همیار ERP — تست‌های واحد SharedKernel (فاز ۴-ب)
// پول (ADR-022)، ارقام (RULES ق۱)، کدینگ (ADR-020)، State Machine (DEC-09)، هش Argon2id
using Hesabdar.SharedKernel;
using Hesabdar.Modules.IdentityAccess.Application;
using Xunit;

namespace Hesabdar.UnitTests;

public class MoneyServiceTests
{
    [Fact]
    public void ضریب_ثابت_۱۰_است()
    {
        Assert.Equal(10m, MoneyService.TomanFactor);
    }

    [Theory]
    [InlineData(12345, "IRR", 12345)]
    [InlineData(12345, "IRT", 1235)]   // 12345/10 = 1234.5 → Half-Up = 1235
    [InlineData(12340, "IRT", 1234)]
    [InlineData(5, "IRT", 1)]          // 0.5 → Half-Up = 1
    [InlineData(4, "IRT", 0)]
    public void نمایش_از_ریال_با_گرد_نیم‌بالا(decimal rial, string unit, decimal expected)
    {
        var u = unit == "IRR" ? MoneyUnit.IRR : MoneyUnit.IRT;
        Assert.Equal(expected, MoneyService.DisplayFromRial(rial, u));
    }

    [Theory]
    [InlineData(1234.5, "IRR", 1235)]  // گرد نیم‌بالا در مرز ثبت
    [InlineData(1234, "IRT", 12340)]   // ×۱۰ دقیق
    public void ریال_از_ورودی_واحد_نمایش(decimal input, string unit, decimal expected)
    {
        var u = unit == "IRR" ? MoneyUnit.IRR : MoneyUnit.IRT;
        Assert.Equal(expected, MoneyService.RialFromInput(input, u));
    }

    [Fact]
    public void رفت_و_برگشت_تومان_بدون_اتلاف_برای_مبالغ_صحیح_تومانی()
    {
        var inputToman = 1234567m;
        var rial = MoneyService.RialFromInput(inputToman, MoneyUnit.IRT);
        Assert.Equal(inputToman, MoneyService.DisplayFromRial(rial, MoneyUnit.IRT));
    }

    [Fact]
    public void برچسب_واحد_فارسی()
    {
        Assert.Equal("ریال", MoneyService.UnitLabel(MoneyUnit.IRR));
        Assert.Equal("تومان", MoneyService.UnitLabel(MoneyUnit.IRT));
    }
}

public class DigitsTests
{
    [Theory]
    [InlineData("۱۲۳۴۵۶", "123456")]
    [InlineData("١٢٣٤٥٦", "123456")]   // ارقام عربی
    [InlineData("12a۳", "12a3")]
    [InlineData("", "")]
    public void نرمال‌سازی_ورودی_به_لاتین(string input, string expected)
    {
        Assert.Equal(expected, Digits.ToEnglishDigits(input));
    }

    [Fact]
    public void نمایش_فارسی_مبلغ()
    {
        Assert.Equal("۱۲۳۴۵", Digits.ToPersianDigits(12345L));
        Assert.Equal("۱۲۳", Digits.ToPersianDigits("1۲3".Replace('۲', '2')));
    }
}

public class CodingStandardTests
{
    [Fact]
    public void طول‌های_استاندارد_چهارسطحی()
    {
        Assert.Equal((2, 6, 7, 9), CodingStandard.CodeLen);
    }

    [Theory]
    [InlineData("01", true)]
    [InlineData("99", true)]
    [InlineData("1", false)]
    [InlineData("012", false)]
    [InlineData("ab", false)]
    [InlineData("۱۲", false)] // ورودی باید پیش از اعتبارسنجی نرمال شود
    public void قالب_کد_کل_۲_رقمی(string code, bool valid)
    {
        Assert.Equal(valid, CodingStandard.IsValidFormat(code, 2));
    }

    [Fact]
    public void پیام_خطای_قالب_فارسی_با_برچسب_سطح()
    {
        var msg = CodingStandard.FormatError("123", 6, CodingStandard.LevelMoin);
        Assert.NotNull(msg);
        Assert.Contains("۶ رقم", msg);
    }

    [Fact]
    public void پیام_تکراری_کدینگ_یونیک()
    {
        var msg = CodingStandard.DuplicateError("01", CodingStandard.LevelKl);
        Assert.Contains("یونیک", msg);
    }
}

public class DocumentStateMachineTests
{
    [Fact]
    public void تأیید_فقط_از_موقت_با_سند_متراز()
    {
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Draft, DocStatus.Approved, balanced: true, sorted: false, preLedger: true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Draft, DocStatus.Approved, balanced: false, sorted: false, preLedger: true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Finalized, DocStatus.Approved, balanced: true, sorted: true, preLedger: true));
    }

    [Fact]
    public void گذار_دائمی_فقط_برای_اسناد_مرتب‌شده_قاعده_صاحب_برنامه()
    {
        var err = DocumentStateMachine.CheckTransition(DocStatus.Approved, DocStatus.Finalized, balanced: true, sorted: false, preLedger: true);
        Assert.Equal("sort-required", err);
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Approved, DocStatus.Finalized, balanced: true, sorted: true, preLedger: true));
    }

    [Fact]
    public void قفل_فقط_برای_ثبت_دائمی()
    {
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Finalized, DocStatus.Locked, true, true, true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Approved, DocStatus.Locked, true, true, true));
    }

    [Fact]
    public void بازگشایی_قفل_فقط_پیش_از_ثبت_دفاتر()
    {
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Locked, DocStatus.Finalized, true, true, preLedger: true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Locked, DocStatus.Finalized, true, true, preLedger: false));
    }

    [Fact]
    public void بازگشایی_قطعی_فقط_پیش_از_دفاتر_دی‌سی_۰۹()
    {
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Finalized, DocStatus.Reopened, true, true, preLedger: true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Finalized, DocStatus.Reopened, true, true, preLedger: false));
    }

    [Fact]
    public void ابطال_فقط_موقت_و_حذف_فیزیکی_قطعی_ممنوع()
    {
        Assert.Null(DocumentStateMachine.CheckTransition(DocStatus.Draft, DocStatus.Voided, true, false, true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Approved, DocStatus.Voided, true, false, true));
        Assert.NotNull(DocumentStateMachine.CheckTransition(DocStatus.Finalized, DocStatus.Voided, true, true, true));
    }

    [Fact]
    public void عملیات_ردیف_مطابق_قرارداد_actions_فرانت()
    {
        var draft = DocumentStateMachine.RowActions(DocStatus.Draft, true);
        Assert.Contains("edit", draft);
        Assert.Contains("delete", draft);
        Assert.Contains("confirm", draft);
        var locked = DocumentStateMachine.RowActions(DocStatus.Locked, false);
        Assert.DoesNotContain("edit", locked);
        var finalizedPreLedger = DocumentStateMachine.RowActions(DocStatus.Finalized, true);
        Assert.Contains("reopen", finalizedPreLedger);
        var finalizedLedger = DocumentStateMachine.RowActions(DocStatus.Finalized, false);
        Assert.DoesNotContain("reopen", finalizedLedger);
    }
}

public class PasswordHasherTests
{
    [Fact]
    public void هش_و_راستی‌آزمایی_Argon2id()
    {
        var hash = PasswordHasher.Hash("رمز-امن-۱۲۳");
        Assert.StartsWith("argon2id$", hash);
        Assert.True(PasswordHasher.Verify("رمز-امن-۱۲۳", hash));
        Assert.False(PasswordHasher.Verify("رمز-اشتباه", hash));
    }

    [Fact]
    public void هر_هش_با_salt_جدید_متفاوت_است()
    {
        var h1 = PasswordHasher.Hash("رمز");
        var h2 = PasswordHasher.Hash("رمز");
        Assert.NotEqual(h1, h2);
        Assert.True(PasswordHasher.Verify("رمز", h1));
        Assert.True(PasswordHasher.Verify("رمز", h2));
    }
}
