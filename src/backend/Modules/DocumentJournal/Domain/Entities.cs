// حسابدار همیار ERP — ماژول Document & Journal (هسته مالی) — Domain (بند ۱۱-۱۳؛ ADR-020؛ DEC-09)
// کدینگ یونیک چهارسطحی: گروه بدون کد ← کل ۲ رقم ← معین ۶ رقم «مستقل» ← معین۲ ۷ رقم ← تفصیلی ۹ رقم.
// اسناد با State Machine مرکزی؛ تراز اجباری؛ حذف فیزیکی اسناد قطعی ممنوع (Q10).
using Hesabdar.SharedKernel;

namespace Hesabdar.Modules.DocumentJournal.Domain;

public class ChartVersion
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public int VersionNo { get; set; } = 1;
    public string Title { get; set; } = "نسخه اول";
    /// <summary>Draft / Active / Archived — فقط یک نسخه Active هم‌زمان</summary>
    public string Status { get; set; } = "Active";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public long RowVersion { get; set; } = 1;
}

/// <summary>گروه حساب — طبق دستور صاحب برنامه گروه کد ندارد (ADR-020)</summary>
public class CodingGroup
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid ChartVersionId { get; set; }
    public string Name { get; set; } = string.Empty;
    public long RowVersion { get; set; } = 1;
}

public class CodingKl
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid ChartVersionId { get; set; }
    public Guid GroupId { get; set; }
    /// <summary>کد ۲ رقمی یونیک در سطح کل</summary>
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AccountNature Nature { get; set; } = AccountNature.Both;
    /// <summary>محل نمایش در صورت‌های مالی — کاتالوگ استاندارد گزارشگری ایران (فاز ۴-الف)</summary>
    public string Statement { get; set; } = string.Empty;
    public long RowVersion { get; set; } = 1;
}

public class CodingMoin
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid ChartVersionId { get; set; }
    public Guid KlId { get; set; }
    /// <summary>کد ۶ رقمی «مستقل» — یونیک در کل سطح معین؛ هیچ الزامی به آغاز با کد کل ندارد (اصلاحیه صاحب برنامه)</summary>
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public AccountNature Nature { get; set; } = AccountNature.Both;
    public string Statement { get; set; } = string.Empty;
    /// <summary>عضویت در حساب‌های موقت و مقصد بستن — null یعنی حساب دائمی</summary>
    public TempAccountKind? Temp { get; set; }
    public long RowVersion { get; set; } = 1;
}

public class CodingMoin2
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid ChartVersionId { get; set; }
    public Guid MoinId { get; set; }
    /// <summary>کد ۷ رقمی یونیک — ماهیت از معین والد به ارث می‌رسد</summary>
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public long RowVersion { get; set; } = 1;
}

public class CodingTafsili
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid ChartVersionId { get; set; }
    public Guid MoinId { get; set; }
    /// <summary>کد ۹ رقمی یونیک</summary>
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public TafsiliKind Kind { get; set; } = TafsiliKind.Persons;
    public long RowVersion { get; set; } = 1;
}

/// <summary>سند حسابداری — DATABASE_DICTIONARY ۵.۱ + قرارداد ۳.۵ (regNo/docNo/sorted) + Reopened (ADR-018)</summary>
public class JournalEntry
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid FiscalYearId { get; set; }
    /// <summary>شماره ثبت — ترتیب ورود سند به سیستم (موقت)</summary>
    public long RegNo { get; set; }
    /// <summary>شماره دائمی سند — پس از مرتب‌سازی بازه‌ای؛ تا پیش از آن = regNo (بند ۱۲: شماره یکتا)</summary>
    public long DocNo { get; set; }
    /// <summary>تاریخ سند — ISO میلادی؛ ملاک مرتب‌سازی (دستور صاحب برنامه فاز ۳.۵)</summary>
    public DateOnly DocDate { get; set; }
    /// <summary>manual / automatic / corrective / opening / closing / closing_temp / closing_perm / adjustment</summary>
    public string DocType { get; set; } = "manual";
    public DocStatus Status { get; set; } = DocStatus.Draft;
    public string? Description { get; set; }
    /// <summary>واحد قراردادی سند — ذخیره مبالغ همیشه ریال (DEC-05؛ ADR-022)</summary>
    public string CurrencyUnit { get; set; } = "IRR";
    public long TotalDebit { get; set; }
    public long TotalCredit { get; set; }
    public bool AllowUnbalanced { get; set; }
    /// <summary>آیا سند در بازه مرتب‌شده قرار گرفته — شرط گذار موقت→دائمی (قواعد صاحب برنامه)</summary>
    public bool Sorted { get; set; }
    /// <summary>سند هنوز در دفاتر قانونی ثبت نشده — بازگشایی/اصلاح فقط تا پیش از ثبت دفاتر (DEC-09)</summary>
    public bool PreLedger { get; set; } = true;
    public Guid? SourceEntryId { get; set; }
    public string? SourceModule { get; set; }
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public Guid? UpdatedBy { get; set; }
    public Guid? FinalizedAtUser { get; set; }
    public DateTime? FinalizedAt { get; set; }
    public DateTime? LockedAt { get; set; }
    public long RowVersion { get; set; } = 1;
}

/// <summary>ردیف سند — فقط حساب قابل ثبت (is_postable برگ کدینگ) — بند ۱۱</summary>
public class JournalLine
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    public Guid FiscalYearId { get; set; }
    public Guid EntryId { get; set; }
    public int LineNo { get; set; }
    public Guid AccountId { get; set; }
    /// <summary>کد برگ قابل ثبت در کدینگ (معین بی‌فرزند/معین۲)</summary>
    public string AccountCode { get; set; } = string.Empty;
    public string AccountName { get; set; } = string.Empty;
    /// <summary>تفصیلی انتخاب‌شده — از برگ تفصیلی (فاز ۴-الف)</summary>
    public string? TafsilName { get; set; }
    public string? CostCenter { get; set; }
    public string? Project { get; set; }
    /// <summary>مبلغ ریال — دقیقاً یک سمت مثبت (CHECK تراکنشی؛ DATABASE_DICTIONARY ۵.۲)</summary>
    public long Debit { get; set; }
    public long Credit { get; set; }
    public long RowVersion { get; set; } = 1;
}
