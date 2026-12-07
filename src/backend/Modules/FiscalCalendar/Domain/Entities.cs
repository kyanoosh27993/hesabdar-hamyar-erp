// حسابدار همیار ERP — ماژول Fiscal Calendar — مالک سال/دوره مالی و بازه‌های مرتب‌شده (بند ۹؛ DEC-06)
namespace Hesabdar.Modules.FiscalCalendar.Domain;

public class FiscalYear
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid CompanyId { get; set; }
    /// <summary>عنوان نمایشی شمسی مثل «۱۴۰۵»</summary>
    public string Title { get; set; } = string.Empty;
    /// <summary>شروع سال مالی — ISO میلادی (DEC-06: ذخیره ISO، نمایش شمسی فقط UI)</summary>
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    /// <summary>Open / SoftClosed / Closed — بستن مرحله‌ای بند ۱۵ (فاز ۵)</summary>
    public string Status { get; set; } = "Open";
    /// <summary>بازه‌های مرتب‌شده (شماره دائمی) — مالک داده: این ماژول؛ مبنای تشخیص «سند جدید ثبت‌شده پس از مرتب‌سازی»</summary>
    public SortedRangeValue[] SortedRanges { get; set; } = [];
    public Guid CreatedBy { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }
    public Guid? UpdatedBy { get; set; }
    public long RowVersion { get; set; } = 1;
}

/// <summary>مقدار ذخیره‌شده یک بازه مرتب‌شده (jsonb) — قرارداد عمومی معادل: Contracts.SortedRangeRow</summary>
public class SortedRangeValue
{
    public string From { get; set; } = string.Empty;
    public string To { get; set; } = string.Empty;
    public string SortedAt { get; set; } = string.Empty;
}

public class FiscalPeriod
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid TenantId { get; set; }
    public Guid FiscalYearId { get; set; }
    public int PeriodNo { get; set; }
    public DateOnly StartDate { get; set; }
    public DateOnly EndDate { get; set; }
    public string Status { get; set; } = "Open";
    public long RowVersion { get; set; } = 1;
}
