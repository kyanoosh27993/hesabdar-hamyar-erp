// حسابدار همیار ERP — قرارداد عمومی Fiscal Calendar (بند ۹؛ ARCHITECTURE بخش ۵)
namespace Hesabdar.Modules.FiscalCalendar.Contracts;

public interface IFiscalPeriodService
{
    /// <summary>دوره/سال مالی باز است؟ ثبت سند در دوره بسته ممنوع (API_CONTRACTS بخش ۶ قید مکمل)</summary>
    Task<bool> IsOpenAsync(Guid tenantId, Guid fiscalYearId, DateOnly date, CancellationToken ct = default);
}

/// <summary>
/// نگهداری بازه‌های مرتب‌شده هر سال مالی — داده مالکِ Fiscal Calendar است و فقط ماژول DocumentJournal
/// (مالک اسناد) پس از اعمال مرتب‌سازی آن را از همین قرارداد به‌روز می‌کند (گارد G2 — بدون دسترسی مستقیم به schema).
/// </summary>
public interface ISortedRangeStore
{
    Task<IReadOnlyList<SortedRangeRow>> GetAsync(Guid tenantId, Guid fiscalYearId, CancellationToken ct = default);
    Task ReplaceAsync(Guid tenantId, Guid fiscalYearId, IReadOnlyList<SortedRangeRow> ranges, CancellationToken ct = default);
}

/// <summary>یک بازه مرتب‌شده — قرارداد مشترک با model.ts فرانت‌اند (SortedRange)</summary>
public record SortedRangeRow(string From, string To, string SortedAt);

/// <summary>سرویس سال مالی — مصرف‌کننده‌های مجاز: SubscriptionLicensing.Presentation (endpoint)</summary>
public interface IFiscalYearService
{
    Task<(Guid Id, string Title)> CreateAsync(Guid companyId, string title, DateOnly start, DateOnly end, CancellationToken ct = default);
    Task<IReadOnlyList<FiscalYearDto>> ListAsync(Guid companyId, CancellationToken ct = default);
}

public record FiscalYearDto(Guid Id, Guid CompanyId, string Title, DateOnly StartDate, DateOnly EndDate, string Status, SortedRangeRow[] SortedRanges);
