// حسابدار همیار ERP — قرارداد عمومی Document & Journal (API_CONTRACTS بخش ۴-۴، ۷.۵ و ۷.۶؛ ADR-018/019/020)
// DTOها هم‌معنا با lib/domain/model.ts، lib/coding/coding.ts و lib/domain/audit.ts فرانت‌اند هستند.
using Hesabdar.SharedKernel;

namespace Hesabdar.Modules.DocumentJournal.Contracts;

// ---------- اسناد ----------
public record DocRowDto(int RowNo, Guid AccountId, string AccountCode, string AccountName,
    string? TafsilName, string? CostCenter, string? Project, long Debit, long Credit);

public record DocDto(
    Guid Id, Guid CompanyId, Guid FiscalYearId, long RegNo, long DocNo,
    string DocDate, string DocType, DocStatus Status, string? Description,
    string CurrencyUnit, long TotalDebit, long TotalCredit, bool AllowUnbalanced,
    bool Sorted, bool PreLedger, DateTime RegisteredAt, long RowVersion,
    IReadOnlyList<DocRowDto> Rows);

public record CreateDocInput(
    Guid CompanyId, Guid FiscalYearId, string DocDate, string DocType,
    string? Description, string? CurrencyUnit, bool AllowUnbalanced,
    IReadOnlyList<DocLineInput> Rows);

public record DocLineInput(int RowNo, Guid AccountId, string? TafsilName, string? CostCenter, string? Project, long Debit, long Credit);

public record UpdateDocInput(
    string? DocDate, string? DocType, string? Description,
    string? CostCenter, string? Project, long RowVersion,
    IReadOnlyList<DocLineInput>? Rows);

public record StatusChangeInput(string Target, string? Reason);

public record CopyDocInput(Guid? TargetFiscalYearId, string? DocDate);

public record CopyRowsInput(Guid TargetDocId, int[] RowNumbers);

public record SortRequestInput(string From, string To);

public record SortRenumberItemDto(Guid DocId, long From, long To, string DocDate);

public record SortRangeResultDto(bool SkippedNoNewDocs, int ChangedCount,
    IReadOnlyList<SortRenumberItemDto> Renumbered, int NewlySortedCount);

public record GapNumberDto(IReadOnlyList<long> Gaps, long SuggestedRegNo);

// ---------- کدینگ (ADR-020 — یونیک چهارسطحی) ----------
public record CodingGroupDto(Guid Id, string Name, long RowVersion);

public record KlDto(Guid Id, Guid GroupId, string Code, string Name, string Nature, string Statement, long RowVersion);

public record MoinDto(Guid Id, Guid KlId, string KlCode, string Code, string Name, string Nature, string Statement, string? Temp, long RowVersion);

public record Moin2Dto(Guid Id, Guid MoinId, string MoinCode, string Code, string Name, long RowVersion);

public record TafsiliDto(Guid Id, Guid MoinId, string MoinCode, string Code, string Name, string Kind, long RowVersion);

public record CodingTreeDto(
    int VersionNo, Guid VersionId,
    IReadOnlyList<CodingGroupDto> Groups,
    IReadOnlyList<KlDto> Kls,
    IReadOnlyList<MoinDto> Moins,
    IReadOnlyList<Moin2Dto> Moin2s,
    IReadOnlyList<TafsiliDto> Tafsilis);

// ---------- بستن حساب‌های موقت ----------
public record ClosingPlanRowDto(string Code, string Name, long Balance, string DestCode, string DestName);

public record ClosingPlanDto(bool HasTemps, IReadOnlyList<ClosingPlanRowDto> Rows, long TotalBalance, long TotalDest);
