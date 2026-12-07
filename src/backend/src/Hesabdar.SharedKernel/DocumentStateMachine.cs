// حسابدار همیار ERP — SharedKernel: سرویس مرکزی وضعیت سند (بند ۱۲؛ DEC-09؛ ADR-009)
// «وضعیت‌های سند باید به‌صورت State Machine مشخص شوند» — هیچ ماژولی گذار وضعیت را تکرار نمی‌کند.
// وضعیت‌ها مطابق قرارداد مشترک فرانت/بک (ADR-018 + API_CONTRACTS بخش ۶):
//   Draft=ثبت موقت، Approved=تأییدشده، Finalized=ثبت دائمی، Locked=قفل، Reopened=بازگشایی‌شده، Voided=ابطال منطقی.
// قواعد صاحب برنامه (فاز ۳.۵): گذار موقت→دائمی فقط برای اسناد مرتب‌شده؛ قفل فقط برای ثبت دائمی؛
// بازگشایی سند قطعی فقط پیش از ثبت دفاتر (preLedger=true)؛ سند ناتراز هرگز وارد تأیید/قطعی نمی‌شود.
namespace Hesabdar.SharedKernel;

public enum DocStatus
{
    Draft = 0,
    Approved = 1,
    Finalized = 2,
    Locked = 3,
    Reopened = 4,
    Voided = 5,
}

public static class DocumentStateMachine
{
    /// <summary>گذار مجاز؟ خروجی null یعنی مجاز؛ متن فارسی یعنی علت رد — پیام‌ها با store.ts فرانت‌اند هم‌معنا هستند</summary>
    public static string? CheckTransition(DocStatus from, DocStatus to, bool balanced, bool sorted, bool preLedger)
    {
        switch (to)
        {
            case DocStatus.Approved:
                if (from is not (DocStatus.Draft or DocStatus.Reopened))
                    return "تأیید فقط برای سند موقت/بازگشایی‌شده مجاز است";
                if (!balanced)
                    return "سند ناتراز است — جمع بدهکار و بستانکار باید برابر باشد";
                return null;

            case DocStatus.Finalized:
                if (from == DocStatus.Locked) // unlockDoc: بازگشایی قفل فقط پیش از ثبت دفاتر
                    return preLedger ? null : "قفل سندِ ثبت‌شده در دفاتر فقط با سند معکوس باز می‌شود (فاز ۵)";
                if (from != DocStatus.Approved)
                    return "ثبت دائمی فقط برای سند تأییدشده مجاز است";
                if (!sorted)
                    return "sort-required"; // دستور صاحب برنامه: فقط اسناد مرتب‌شده از موقت به دائمی می‌روند
                if (!balanced)
                    return "سند ناتراز است — ثبت دائمی ممنوع";
                return null;

            case DocStatus.Locked:
                if (from != DocStatus.Finalized)
                    return "فقط سند ثبت دائمی قابلیت قفل شدن دارد";
                return null;

            case DocStatus.Reopened:
                if (from != DocStatus.Finalized)
                    return "بازگشایی فقط برای سند قطعی مجاز است";
                if (!preLedger)
                    return "بازگشایی فقط پیش از ثبت دفاتر ممکن است (DEC-09)";
                return null;

            case DocStatus.Draft:
                if (from != DocStatus.Approved)
                    return "بازگشت به ثبت موقت فقط از وضعیت تأییدشده مجاز است";
                return null;

            case DocStatus.Voided:
                if (from != DocStatus.Draft)
                    return "ابطال (حذف منطقی) فقط برای سند موقت مجاز است";
                return null;

            default:
                return "گذار وضعیت مجاز نیست";
        }
    }

    /// <summary>عملیات مجاز ردیف بر اساس وضعیت — قرارداد actions.ts فرانت‌اند (DEC-09 + قواعد صاحب برنامه)</summary>
    public static string[] RowActions(DocStatus status, bool preLedger)
    {
        return status switch
        {
            DocStatus.Draft => new[] { "view", "edit", "delete", "confirm", "print", "copy", "history" },
            DocStatus.Approved => new[] { "view", "finalize", "print", "copy", "history" },
            DocStatus.Finalized => preLedger
                ? new[] { "view", "lock", "reopen", "print", "copy", "history" }
                : new[] { "view", "lock", "print", "copy", "history" },
            DocStatus.Locked => new[] { "view", "print", "history" },
            DocStatus.Reopened => new[] { "view", "edit", "delete", "confirm", "print", "copy", "history" },
            _ => Array.Empty<string>(),
        };
    }
}
