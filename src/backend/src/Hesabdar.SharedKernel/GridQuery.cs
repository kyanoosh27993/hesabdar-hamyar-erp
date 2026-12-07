// حسابدار همیار ERP — SharedKernel: قرارداد GridQuery v1 (API_CONTRACTS بخش ۳؛ DEC-07/ADR-007)
// تایپ‌ها عیناً JSON Schema قرارداد و هم‌معنا با frontend/src/lib/gridquery/types.ts هستند.
namespace Hesabdar.SharedKernel;

public record GridSortKey(string Field, string Direction); // asc | desc

/// <summary>۱۰ عملگر بند ۳۵ — عیناً</summary>
public record GridFilter(string Field, string Operator, string? Value, string? Value2);

public record GridQueryRequest(
    int Page,
    int PageSize,
    GridSortKey[]? Sort,
    GridFilter[]? Filters,
    string? Search,
    string[]? TotalsFields);

public record GridPage(int Page, int PageSize, long TotalCount, long TotalPages);

/// <summary>ستون عددی برای زیرجمع سمت سرور (بند ۴۶)</summary>
public enum GridTotalColumn
{
    TotalDebit = 0,
    TotalCredit = 1,
}
