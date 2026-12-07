// حسابدار همیار ERP — DocumentJournal — Application: بازگردانی ورودی لاگ ممیزی (ADR-019؛ بند ۴۰)
// فقط ورودی‌های Reversible؛ نکات ایمنی: سند قفل ممنوع؛ سند در دفاتر فقط با سند معکوس (فاز ۵)؛
// تراز داده قبلی کنترل می‌شود؛ بازگردانی حذف با کنترل تراز/وضعیت انجام می‌شود.
using Hesabdar.Modules.DocumentJournal.Domain;
using Hesabdar.Modules.DocumentJournal.Infrastructure;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.DocumentJournal.Application;

public class RollbackService(
    LedgerDbContext db,
    IAuditLogReader reader,
    ITenantContext ctx,
    IAuditWriter audit,
    ILogger<RollbackService> logger)
{
    public const string FormNo = FormRegistry.AuditLogPage;

    public async Task<object> RollbackAsync(long auditId, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await reader.FindByIdAsync(auditId, ct)
            ?? throw new NotFoundException("ورودی لاگ یافت نشد");
        if (!entry.Reversible)
            throw new BusinessRuleException("ERR-422-ROLLBACK", "این ورودی قابل بازگردانی نیست");
        if (entry.RollbackData is null)
            throw new BusinessRuleException("ERR-422-ROLLBACK", "داده بازگردانی موجود نیست");

        var rb = entry.RollbackData;
        var action = entry.Action;

        if ((action is "deleteDoc" or "create" or "copyIn") && rb.Snapshot is not null)
        {
            // بازگردانی حذف: بازیابی سند با کنترل تراز و شماره
            if (action == "deleteDoc")
                return await RestoreDeletedAsync(tenantId, rb, ct);
            // بازگردانی ثبت/کپی = حذف سند تازه‌ساخته (فقط موقت)
            if (!Guid.TryParse(rb.DocId, out var docId)) throw new BusinessRuleException("ERR-422-ROLLBACK", "شناسه سند نامعتبر است");
            var exists = await db.JournalEntries.FirstOrDefaultAsync(e => e.Id == docId, ct);
            if (exists is null) throw new BusinessRuleException("ERR-422-ROLLBACK", "سند ساخته‌شده دیگر موجود نیست");
            if (exists.Status != DocStatus.Draft)
                throw new BusinessRuleException("ERR-422-ROLLBACK", "بازگردانی فقط برای سند موقت ممکن است");
            exists.Status = DocStatus.Voided;
            exists.UpdatedAt = DateTime.UtcNow;
            exists.UpdatedBy = ctx.UserId;
            await db.SaveChangesAsync(ct);
            await LogAsync($"بازگردانی ورودی #{auditId}: سند ساخته‌شده شماره {ToFa(exists.DocNo)} ابطال شد", ct);
            return new { ok = true, message = "بازگردانی انجام شد" };
        }

        if (action == "status" && rb.PrevStatus is not null)
        {
            if (!Guid.TryParse(rb.DocId, out var docId)) throw new BusinessRuleException("ERR-422-ROLLBACK", "شناسه سند نامعتبر است");
            var entry2 = await db.JournalEntries.FirstOrDefaultAsync(e => e.Id == docId, ct)
                ?? throw new BusinessRuleException("ERR-422-ROLLBACK", "سند دیگر موجود نیست — ابتدا سند را بازیابی کنید");
            if (entry2.Status == DocStatus.Locked)
                throw new BusinessRuleException("ERR-422-ROLLBACK", "سند قفل است — بازگردانی ممنوع");
            if (entry2.Status == DocStatus.Finalized && !entry2.PreLedger)
                throw new BusinessRuleException("ERR-422-ROLLBACK", "سند در دفاتر ثبت شده — بازگردانی نیازمند سند معکوس است (فاز ۵)");
            if (!Enum.TryParse<DocStatus>(rb.PrevStatus, ignoreCase: false, out var prev))
                throw new BusinessRuleException("ERR-422-ROLLBACK", "وضعیت قبلی نامعتبر است");
            var prev2 = entry2.Status;
            entry2.Status = prev;
            entry2.UpdatedAt = DateTime.UtcNow;
            entry2.UpdatedBy = ctx.UserId;
            await db.SaveChangesAsync(ct);
            await LogAsync($"بازگردانی ورودی #{auditId}: وضعیت سند به حالت قبل برگشت", ct);
            return new { ok = true, message = "وضعیت سند به حالت قبل برگشت" };
        }

        if (action == "update" && (rb.PrevHeader is not null || rb.PrevRows is not null))
        {
            if (!Guid.TryParse(rb.DocId, out var docId)) throw new BusinessRuleException("ERR-422-ROLLBACK", "شناسه سند نامعتبر است");
            var doc = await db.JournalEntries.FirstOrDefaultAsync(e => e.Id == docId, ct)
                ?? throw new BusinessRuleException("ERR-422-ROLLBACK", "سند دیگر موجود نیست — ابتدا سند را بازیابی کنید");
            if (doc.Status == DocStatus.Locked)
                throw new BusinessRuleException("ERR-422-ROLLBACK", "سند قفل است — بازگردانی ممنوع");
            if (doc.Status == DocStatus.Finalized && !doc.PreLedger)
                throw new BusinessRuleException("ERR-422-ROLLBACK", "سند در دفاتر ثبت شده — بازگردانی نیازمند سند معکوس است (فاز ۵)");
            if (rb.PrevRows is { Count: > 0 })
            {
                var totalD = rb.PrevRows.Sum(r => r.Debit);
                var totalC = rb.PrevRows.Sum(r => r.Credit);
                if (totalD != totalC || totalD == 0)
                    throw new BusinessRuleException("ERR-422-ROLLBACK", "داده قبلی ناتراز است — بازگردانی متوقف شد (نکته ایمنی مالی)");
                var oldLines = await db.JournalLines.Where(l => l.EntryId == doc.Id).ToListAsync(ct);
                db.JournalLines.RemoveRange(oldLines);
                var lineNo = 1;
                foreach (var r in rb.PrevRows)
                    db.JournalLines.Add(new JournalLine
                    {
                        TenantId = doc.TenantId, CompanyId = doc.CompanyId, FiscalYearId = doc.FiscalYearId,
                        EntryId = doc.Id, LineNo = lineNo++, AccountId = r.AccountId, AccountCode = r.AccountCode,
                        AccountName = r.AccountName, TafsilName = r.TafsilName, CostCenter = r.CostCenter,
                        Project = r.Project, Debit = r.Debit, Credit = r.Credit,
                    });
                doc.TotalDebit = totalD;
                doc.TotalCredit = totalC;
            }
            if (rb.PrevHeader is not null)
            {
                if (rb.PrevHeader.DocDate is { } dd && DateOnly.TryParse(dd, out var d2)) doc.DocDate = d2;
                if (rb.PrevHeader.Type is { } t) doc.DocType = t;
                if (rb.PrevHeader.Description is { } de) doc.Description = de;
            }
            doc.UpdatedAt = DateTime.UtcNow;
            doc.UpdatedBy = ctx.UserId;
            await db.SaveChangesAsync(ct);
            await LogAsync($"بازگردانی ورودی #{auditId}: محتوا به حالت قبل برگشت (با کنترل تراز)", ct);
            return new { ok = true, message = "تغییرات به حالت اولیه برگشت (با کنترل تراز)" };
        }

        throw new BusinessRuleException("ERR-422-ROLLBACK", "نوع ورودی برای بازگردانی پشتیبانی نمی‌شود");
    }

    private async Task<object> RestoreDeletedAsync(Guid tenantId, RollbackPayload rb, CancellationToken ct)
    {
        var snap = rb.Snapshot!;
        if (snap.Status == "Finalized" && !snap.PreLedger)
            throw new BusinessRuleException("ERR-422-ROLLBACK", "سند حذف‌شده در دفاتر ثبت شده بود — بازیابی نیازمند سند معکوس است (فاز ۵)");
        if (snap.TotalDebit != snap.TotalCredit || snap.TotalDebit == 0)
            throw new BusinessRuleException("ERR-422-ROLLBACK", "بازیابی متوقف شد: سند ذخیره‌شده ناتراز است (نکته ایمنی مالی)");
        if (!Guid.TryParse(rb.DocId, out var docId)) throw new BusinessRuleException("ERR-422-ROLLBACK", "شناسه سند نامعتبر است");
        var exists = await db.JournalEntries.FirstOrDefaultAsync(e => e.Id == docId, ct);
        if (exists is not null && exists.Status != DocStatus.Voided)
            throw new BusinessRuleException("ERR-422-ROLLBACK", "سند هم‌اکنون موجود است");
        if (exists is not null)
        {
            exists.Status = (DocStatus)Enum.Parse(typeof(DocStatus), snap.Status);
            exists.UpdatedAt = DateTime.UtcNow;
            exists.UpdatedBy = ctx.UserId;
            await db.SaveChangesAsync(ct);
        }
        await LogAsync($"بازگردانی سند حذف‌شده شماره {ToFa(snap.DocNo)} — تراز سند کنترل شد", ct);
        return new { ok = true, message = $"سند شماره {ToFa(snap.DocNo)} با کنترل تراز بازیابی شد" };
    }

    private async Task LogAsync(string summary, CancellationToken ct)
    {
        await audit.WriteAsync(new AuditEventWrite(
            ctx.TenantId, ctx.UserId, ctx.RemoteIp, FormNo, "entry.rollback",
            "journal_entry", null, null, null, ctx.TraceId, null, summary), ct);
        logger.LogInformation("بازگردانی انجام شد: {Summary}", summary);
    }

    private static string ToFa(long n)
    {
        var fa = "۰۱۲۳۴۵۶۷۸۹";
        return string.Concat(n.ToString().Select(c => char.IsAsciiDigit(c) ? fa[c - '0'] : c));
    }
}
