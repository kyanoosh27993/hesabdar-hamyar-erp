// حسابدار همیار ERP — Identity & Access — Infrastructure: پیاده‌سازی IAuditLogReader (خواندن ممیزی)
// خواندن فقط با مجوز فرم F150 (الگوی قانون ۱۹ RULES)؛ کنترل مجوز در endpoint انجام می‌شود و
// این پیاده‌سازی همیشه مقید به tenant_id است (SECURITY بخش ۵ — هیچ رکورد بین‌تنانتی).
using System.Text.Json;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.Modules.IdentityAccess.Domain;
using Microsoft.EntityFrameworkCore;

namespace Hesabdar.Modules.IdentityAccess.Infrastructure;

public class AuditLogReader(IdentityDbContext db) : IAuditLogReader
{
    public async Task<(IReadOnlyList<AuditEntryDto> Rows, int Total)> QueryAsync(
        Guid? tenantId, string? action, Guid? docId, Guid? fyId, int page, int pageSize, CancellationToken ct = default)
    {
        var q = db.AuditLogs.AsNoTracking().Where(a => a.TenantId == tenantId);
        if (!string.IsNullOrWhiteSpace(action)) q = q.Where(a => a.Action == action);
        if (docId is not null) q = q.Where(a => a.EntityId == docId.ToString());
        var total = await q.CountAsync(ct);
        var size = Math.Clamp(pageSize <= 0 ? 50 : pageSize, 1, 200);
        var rows = await q.OrderByDescending(a => a.Id)
            .Skip((Math.Max(1, page) - 1) * size).Take(size).ToListAsync(ct);
        return (rows.Select(ToDto).ToList(), total);
    }

    public async Task<AuditEntryDto?> FindByIdAsync(long id, CancellationToken ct = default)
    {
        var row = await db.AuditLogs.AsNoTracking().FirstOrDefaultAsync(a => a.Id == id, ct);
        return row is null ? null : ToDto(row);
    }

    private static AuditEntryDto ToDto(AuditLog a) => new(
        a.Id,
        a.OccurredAt,
        a.ActorUserId,
        a.Action,
        a.Operation,
        a.Summary,
        Guid.TryParse(a.EntityId, out var g) ? g : null,
        0,
        null,
        a.Reversible,
        a.Changes is null ? null : JsonSerializer.Deserialize<JsonElement>(a.Changes),
        ParseRollback(a));

    private static RollbackPayload? ParseRollback(AuditLog a)
    {
        if (a.RollbackData is null) return null;
        try
        {
            var json = JsonDocument.Parse(a.RollbackData).RootElement;
            string? docId = json.TryGetProperty("docId", out var d) && d.ValueKind == JsonValueKind.String ? d.GetString() : null;
            SnapshotDto? snap = null;
            if (json.TryGetProperty("snapshot", out var s) && s.ValueKind == JsonValueKind.Object)
            {
                snap = new SnapshotDto(
                    s.TryGetProperty("docNo", out var n) && n.TryGetInt64(out var n2) ? n2 : 0,
                    s.TryGetProperty("status", out var st) ? st.GetString() ?? "Draft" : "Draft",
                    s.TryGetProperty("preLedger", out var pl) && pl.ValueKind == JsonValueKind.True,
                    s.TryGetProperty("totalDebit", out var td) && td.TryGetInt64(out var td2) ? td2 : 0,
                    s.TryGetProperty("totalCredit", out var tc) && tc.TryGetInt64(out var tc2) ? tc2 : 0);
            }
            string? prevStatus = json.TryGetProperty("prevStatus", out var ps) && ps.ValueKind == JsonValueKind.String ? ps.GetString() : null;
            PrevHeaderDto? header = null;
            if (json.TryGetProperty("prevHeader", out var ph) && ph.ValueKind == JsonValueKind.Object)
            {
                header = new PrevHeaderDto(
                    ph.TryGetProperty("docDate", out var pd) && pd.ValueKind == JsonValueKind.String ? pd.GetString() : null,
                    ph.TryGetProperty("type", out var pt) && pt.ValueKind == JsonValueKind.String ? pt.GetString() : null,
                    ph.TryGetProperty("description", out var pde) && pde.ValueKind == JsonValueKind.String ? pde.GetString() : null);
            }
            List<PrevRowDto>? prevRows = null;
            if (json.TryGetProperty("prevRows", out var pr) && pr.ValueKind == JsonValueKind.Array)
            {
                prevRows = [];
                foreach (var r in pr.EnumerateArray())
                {
                    var accountId = r.TryGetProperty("accountId", out var ai) && Guid.TryParse(ai.GetString(), out var ag) ? ag : Guid.Empty;
                    var code = r.TryGetProperty("accountCode", out var ac) ? ac.GetString() ?? "" : "";
                    var name = r.TryGetProperty("accountName", out var an) ? an.GetString() ?? "" : "";
                    var tafsil = r.TryGetProperty("tafSilName", out var tf) ? tf.GetString() : (r.TryGetProperty("tafsilName", out var tf2) ? tf2.GetString() : null);
                    var cc = r.TryGetProperty("costCenter", out var cc2) ? cc2.GetString() : null;
                    var proj = r.TryGetProperty("project", out var pj) ? pj.GetString() : null;
                    var debit = r.TryGetProperty("debit", out var db2) && db2.TryGetInt64(out var d1) ? d1 : 0;
                    var credit = r.TryGetProperty("credit", out var cr2) && cr2.TryGetInt64(out var c1) ? c1 : 0;
                    prevRows.Add(new PrevRowDto(accountId, code, name, tafsil, cc, proj, debit, credit));
                }
            }
            return new RollbackPayload(docId, snap, prevStatus, header, prevRows);
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
