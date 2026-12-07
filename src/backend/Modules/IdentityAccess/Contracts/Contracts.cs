// حسابدار همیار ERP — قرارداد عمومی Identity & Access (MODULE_DEPENDENCIES بخش ۳)
// مصرف‌کنندگان فقط به همین پروژه ارجاع می‌دهند (گارد G2) — نوشتن ممیزی از IAuditWriter (SharedKernel)؛
// خواندن ممیزی فقط با مجوز و از قرارداد IAuditLogReader (مصرف‌کننده: DocumentJournal برای بازگردانی — لبه DOC→ID).
using System.Text.Json;

namespace Hesabdar.Modules.IdentityAccess.Contracts;

/// <summary>قرارداد استعلام مجوز برای ماژول‌های دیگر (ARCHITECTURE بخش ۵ — PermissionService مرکزی؛ deny-by-default بند ۴۰)</summary>
public interface IPermissionChecker
{
    Task<bool> CheckAsync(Guid userId, string formNo, string operation, CancellationToken ct = default);
    Task<bool> IsSystemAdminAsync(Guid userId, CancellationToken ct = default);
}

/// <summary>خواندن لاگ ممیزی — فقط‌خواندنی؛ نوشتن از IAuditWriter جدا است (G4)</summary>
public interface IAuditLogReader
{
    Task<(IReadOnlyList<AuditEntryDto> Rows, int Total)> QueryAsync(
        Guid? tenantId, string? action, Guid? docId, Guid? fyId, int page, int pageSize, CancellationToken ct = default);

    Task<AuditEntryDto?> FindByIdAsync(long id, CancellationToken ct = default);
}

/// <summary>ورودی لاگ — هم‌معنا با AuditEntry فرانت‌اند (ADR-018)</summary>
public record AuditEntryDto(
    long Id,
    DateTime At,
    Guid? ActorUserId,
    string Action,
    string Operation,
    string Summary,
    Guid? DocId,
    long DocNo,
    Guid? FyId,
    bool Reversible,
    JsonElement? Changes,
    RollbackPayload? RollbackData);

/// <summary>داده بازگردانی — هم‌معنا با RollbackData فرانت‌اند</summary>
public record RollbackPayload(
    string? DocId,
    SnapshotDto? Snapshot,
    string? PrevStatus,
    PrevHeaderDto? PrevHeader,
    List<PrevRowDto>? PrevRows);

public record SnapshotDto(long DocNo, string Status, bool PreLedger, long TotalDebit, long TotalCredit);
public record PrevHeaderDto(string? DocDate, string? Type, string? Description);
public record PrevRowDto(Guid AccountId, string AccountCode, string AccountName, string? TafsilName, string? CostCenter, string? Project, long Debit, long Credit);
