// حسابدار همیار ERP — DocumentJournal — Application: سرویس اسناد حسابداری (بند ۱۱-۱۳؛ DEC-09؛ ADR-018/019)
// State Machine مرکزی؛ تراز اجباری؛ حذف فقط منطقی؛ شماره ثبت با «کوچک‌ترین جاافتاده» (دستور صاحب برنامه)؛
// مرتب‌سازی بازه‌ای بر اساس تاریخ سند با بازتوزیع شماره دائمی (numbering.ts — قواعد صاحب برنامه عیناً):
//   بازه مرتب‌شده بدون سند جدید = بدون تغییر شماره؛ قفل‌شده‌ها مستثنا؛ لاگ «شماره قبلی → جدید».
using Hesabdar.Modules.DocumentJournal.Contracts;
using Hesabdar.Modules.DocumentJournal.Domain;
using Hesabdar.Modules.DocumentJournal.Infrastructure;
using Hesabdar.Modules.FiscalCalendar.Contracts;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.DocumentJournal.Application;

public class DocumentService(
    LedgerDbContext db,
    ITenantContext ctx,
    IAuditWriter audit,
    IFiscalPeriodService periods,
    ISortedRangeStore sortedRanges,
    CodingService coding,
    ILogger<DocumentService> logger)
{
    public const string FormList = FormRegistry.DocumentList;
    public const string FormEntry = FormRegistry.JournalEntryForm;

    // ---------- ایجاد ----------
    public async Task<DocDto> CreateAsync(CreateDocInput input, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var docDate = ParseDate(input.DocDate);
        var rows = await MaterializeRowsAsync(tenantId, input.CompanyId, input.Rows, ct);
        if (rows.Count < 2)
            throw new BusinessRuleException("ERR-422-UNBALANCED", "سند باید حداقل دو ردیف داشته باشد");
        var totalD = rows.Sum(r => r.Debit);
        var totalC = rows.Sum(r => r.Credit);
        CheckBalance(totalD, totalC, input.AllowUnbalanced);
        await EnsurePeriodOpenAsync(tenantId, input.FiscalYearId, docDate, ct);

        var regNo = await SuggestNextRegNoAsync(tenantId, input.CompanyId, input.FiscalYearId, ct);
        var entry = new JournalEntry
        {
            TenantId = tenantId,
            CompanyId = input.CompanyId,
            FiscalYearId = input.FiscalYearId,
            RegNo = regNo,
            DocNo = regNo, // تا پیش از مرتب‌سازی، شماره دائمی = شماره ثبت (قرارداد ۳.۵)
            DocDate = docDate,
            DocType = input.DocType,
            Status = DocStatus.Draft,
            Description = input.Description?.Trim(),
            CurrencyUnit = input.CurrencyUnit ?? "IRR",
            TotalDebit = totalD,
            TotalCredit = totalC,
            AllowUnbalanced = input.AllowUnbalanced,
            PreLedger = true,
            Sorted = false,
            CreatedBy = ctx.UserId ?? Guid.Empty,
            UpdatedAt = DateTime.UtcNow,
            UpdatedBy = ctx.UserId,
        };
        entry.RowVersion = 1;
        db.JournalEntries.Add(entry);
        db.JournalLines.AddRange(rows.Select((r, i) => BindLine(entry, r, i + 1)));
        await db.SaveChangesAsync(ct);
        logger.LogInformation("سند {RegNo} در سال مالی {Fy} ثبت شد (مبلغ {Total} ریال)", entry.RegNo, entry.FiscalYearId, totalD);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, "entry.create",
            "journal_entry", entry.Id.ToString(), null, new { entry.RegNo, entry.DocDate, entry.Status, totalDebit = totalD, totalCredit = totalC },
            ctx.TraceId, null,
            $"سند شماره {Digits.ToPersianDigits(entry.RegNo)} ثبت شد — مبلغ {Digits.ToPersianDigits(totalD.ToString())} ریال",
            Reversible: true, RollbackData: ReversibleData(entry, rows)), ct);
        return ToDto(entry, rows);
    }

    // ---------- ویرایش (فقط Draft/Reopened) ----------
    public async Task<DocDto> UpdateAsync(Guid id, UpdateDocInput input, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await db.JournalEntries.FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        if (entry.Status is not (DocStatus.Draft or DocStatus.Reopened))
            throw new BusinessRuleException("ERR-423-LOCKED", "ویرایش فقط برای سند موقت/بازگشایی‌شده مجاز است");
        if (input.RowVersion > 0 && input.RowVersion != entry.RowVersion)
            throw new ConcurrencyException();
        var oldLines = await db.JournalLines.Where(l => l.EntryId == entry.Id).OrderBy(l => l.LineNo).ToListAsync(ct);
        var before = new { entry.DocDate, entry.DocType, entry.Description, entry.TotalDebit, entry.TotalCredit, entry.RowVersion };

        if (input.DocDate is { } dd)
        {
            var newDate = ParseDate(dd);
            if (newDate != entry.DocDate)
            {
                await EnsurePeriodOpenAsync(tenantId, entry.FiscalYearId, newDate, ct);
                entry.DocDate = newDate;
            }
        }
        if (input.DocType is { } dt) entry.DocType = dt;
        if (input.Description is not null) entry.Description = input.Description.Trim();

        if (input.Rows is { Count: > 0 })
        {
            var rows = await MaterializeRowsAsync(tenantId, entry.CompanyId, input.Rows, ct);
            var totalD = rows.Sum(r => r.Debit);
            var totalC = rows.Sum(r => r.Credit);
            CheckBalance(totalD, totalC, entry.AllowUnbalanced);
            db.JournalLines.RemoveRange(oldLines);
            db.JournalLines.AddRange(rows.Select((r, i) => BindLine(entry, r, i + 1)));
            entry.TotalDebit = totalD;
            entry.TotalCredit = totalC;
        }
        entry.UpdatedAt = DateTime.UtcNow;
        entry.UpdatedBy = ctx.UserId;
        entry.RowVersion++;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, "entry.update",
            "journal_entry", entry.Id.ToString(), before,
            new { entry.DocDate, entry.DocType, entry.Description, entry.TotalDebit, entry.TotalCredit, entry.RowVersion },
            ctx.TraceId, null, $"سند شماره {Digits.ToPersianDigits(entry.DocNo)} ویرایش شد",
            Reversible: true, RollbackData: ReversibleData(entry, oldLines)), ct);
        return await GetAsync(entry.Id, ct);
    }

    // ---------- گذار وضعیت ----------
    public async Task<(string PrevStatus, string Status)> ChangeStatusAsync(Guid id, string target, string? reason, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await db.JournalEntries.FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        if (!Enum.TryParse<DocStatus>(target, ignoreCase: false, out var to))
            throw new BusinessRuleException("ERR-422-STATE", "وضعیت مقصد نامعتبر است");
        var from = entry.Status;
        var balanced = entry.TotalDebit == entry.TotalCredit;
        var rejection = DocumentStateMachine.CheckTransition(from, to, balanced, entry.Sorted, entry.PreLedger);
        if (rejection is not null)
            throw rejection == "sort-required"
                ? new BusinessRuleException("ERR-409-STATE", "فقط اسناد مرتب‌شده مجاز به گذار ثبت دائمی هستند — ابتدا بازه تاریخ سند را مرتب‌سازی کنید (دستور صاحب برنامه)")
                : new BusinessRuleException("ERR-409-STATE", rejection);
        if (to is DocStatus.Approved or DocStatus.Finalized)
            await EnsurePeriodOpenAsync(tenantId, entry.FiscalYearId, entry.DocDate, ct);
        if (to == DocStatus.Finalized)
        {
            entry.FinalizedAt = DateTime.UtcNow;
            entry.FinalizedAtUser = ctx.UserId;
        }
        if (to == DocStatus.Locked) entry.LockedAt = DateTime.UtcNow;
        entry.Status = to;
        entry.UpdatedAt = DateTime.UtcNow;
        entry.UpdatedBy = ctx.UserId;
        entry.RowVersion++;
        await db.SaveChangesAsync(ct);
        var opLabel = to switch
        {
            DocStatus.Approved => "تأیید",
            DocStatus.Finalized => "ثبت دائمی",
            DocStatus.Locked => "قفل",
            DocStatus.Reopened => "بازگشایی",
            DocStatus.Draft => "بازگشت به ثبت موقت",
            _ => "تغییر وضعیت",
        };
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, $"entry.{to.ToString().ToLowerInvariant()}",
            "journal_entry", entry.Id.ToString(), new { status = from.ToString() }, new { status = to.ToString() },
            ctx.TraceId, reason, $"{opLabel} سند شماره {Digits.ToPersianDigits(entry.DocNo)} انجام شد",
            Reversible: true, RollbackData: ReversibleData(entry, null, prevStatus: from.ToString())), ct);
        return (from.ToString(), to.ToString());
    }

    // ---------- حذف منطقی (فقط Draft → Voided — Q10: حذف فیزیکی ممنوع) ----------
    public async Task DeleteAsync(Guid id, string? reason, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await db.JournalEntries.FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        var rejection = DocumentStateMachine.CheckTransition(entry.Status, DocStatus.Voided, true, entry.Sorted, entry.PreLedger);
        if (rejection is not null) throw new BusinessRuleException("ERR-409-STATE", rejection);
        var lines = await db.JournalLines.Where(l => l.EntryId == entry.Id).OrderBy(l => l.LineNo).ToListAsync(ct);
        entry.Status = DocStatus.Voided;
        entry.UpdatedAt = DateTime.UtcNow;
        entry.UpdatedBy = ctx.UserId;
        entry.RowVersion++;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, "entry.deleteDoc",
            "journal_entry", entry.Id.ToString(), new { status = "Draft" }, new { status = "Voided" },
            ctx.TraceId, reason, $"سند شماره {Digits.ToPersianDigits(entry.RegNo)} ابطال شد (حذف منطقی)",
            Reversible: true, RollbackData: ReversibleData(entry, lines)), ct);
    }

    // ---------- کپی سند / کپی ردیف‌ها (ADR-019) ----------
    public async Task<DocDto> CopyAsync(Guid id, Guid? targetFyId, string? docDate, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var src = await db.JournalEntries.AsNoTracking().FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        var srcLines = await db.JournalLines.AsNoTracking().Where(l => l.EntryId == src.Id).OrderBy(l => l.LineNo).ToListAsync(ct);
        var fy = targetFyId ?? src.FiscalYearId;
        var date = docDate is null ? src.DocDate : ParseDate(docDate);
        await EnsurePeriodOpenAsync(tenantId, fy, date, ct);
        var regNo = await SuggestNextRegNoAsync(tenantId, src.CompanyId, fy, ct);
        var copy = new JournalEntry
        {
            TenantId = tenantId, CompanyId = src.CompanyId, FiscalYearId = fy,
            RegNo = regNo, DocNo = regNo, DocDate = date, DocType = src.DocType,
            Status = DocStatus.Draft, Description = src.Description, CurrencyUnit = src.CurrencyUnit,
            TotalDebit = src.TotalDebit, TotalCredit = src.TotalCredit,
            AllowUnbalanced = src.AllowUnbalanced, PreLedger = true, Sorted = false,
            SourceEntryId = src.Id, SourceModule = "copy",
            CreatedBy = ctx.UserId ?? Guid.Empty, UpdatedAt = DateTime.UtcNow, UpdatedBy = ctx.UserId,
        };
        db.JournalEntries.Add(copy);
        db.JournalLines.AddRange(srcLines.Select((l, i) => BindLine(copy,
            new JournalLine { AccountId = l.AccountId, AccountCode = l.AccountCode, AccountName = l.AccountName, TafsilName = l.TafsilName, CostCenter = l.CostCenter, Project = l.Project, Debit = l.Debit, Credit = l.Credit }, i + 1)));
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, "entry.copyIn",
            "journal_entry", copy.Id.ToString(), null, new { sourceId = src.Id, copy.RegNo },
            ctx.TraceId, null, $"سند شماره {Digits.ToPersianDigits(src.DocNo)} به سند جدید شماره {Digits.ToPersianDigits(copy.RegNo)} کپی شد",
            Reversible: true, RollbackData: ReversibleData(copy, srcLines.Select(l => new JournalLine { AccountId = l.AccountId, AccountCode = l.AccountCode, AccountName = l.AccountName, TafsilName = l.TafsilName, CostCenter = l.CostCenter, Project = l.Project, Debit = l.Debit, Credit = l.Credit }).ToList())), ct);
        return await GetAsync(copy.Id, ct);
    }

    public async Task<object> CopyRowsAsync(Guid sourceId, Guid targetDocId, int[] rowNumbers, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var src = await db.JournalEntries.FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == sourceId, ct)
            ?? throw new NotFoundException("سند مبدأ یافت نشد");
        var target = await db.JournalEntries.FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == targetDocId, ct)
            ?? throw new NotFoundException("سند مقصد یافت نشد");
        if (target.Status is not (DocStatus.Draft or DocStatus.Reopened))
            throw new BusinessRuleException("ERR-423-LOCKED", "افزودن ردیف فقط به سند موقت/بازگشایی‌شده مجاز است");
        var srcLines = (await db.JournalLines.Where(l => l.EntryId == src.Id).OrderBy(l => l.LineNo).ToListAsync(ct))
            .Where(l => rowNumbers.Contains(l.LineNo)).ToList();
        if (srcLines.Count == 0)
            throw new BusinessRuleException("ERR-422-VAL-ROWS", "هیچ ردیفی از سند مبدأ انتخاب نشده است");
        var targetLines = await db.JournalLines.Where(l => l.EntryId == target.Id).ToListAsync(ct);
        var lineNo = targetLines.Count + 1;
        var before = new { target.TotalDebit, target.TotalCredit };
        db.JournalLines.AddRange(srcLines.Select(l => BindLine(target,
            new JournalLine { AccountId = l.AccountId, AccountCode = l.AccountCode, AccountName = l.AccountName, TafsilName = l.TafsilName, CostCenter = l.CostCenter, Project = l.Project, Debit = l.Debit, Credit = l.Credit }, lineNo++)));
        target.TotalDebit += srcLines.Sum(l => l.Debit);
        target.TotalCredit += srcLines.Sum(l => l.Credit);
        if (target.TotalDebit != target.TotalCredit && !target.AllowUnbalanced)
            throw new BusinessRuleException("ERR-422-UNBALANCED", $"مقصد پس از افزودن ردیف‌ها ناتراز می‌شود — اختلاف {Digits.ToPersianDigits(Math.Abs(target.TotalDebit - target.TotalCredit).ToString())} ریال (رول‌بک شد)");
        target.UpdatedAt = DateTime.UtcNow;
        target.UpdatedBy = ctx.UserId;
        target.RowVersion++;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormEntry, "entry.copyRows",
            "journal_entry", target.Id.ToString(), before, new { target.TotalDebit, target.TotalCredit, copied = srcLines.Count },
            ctx.TraceId, null, $"{Digits.ToPersianDigits(srcLines.Count.ToString())} ردیف از سند شماره {Digits.ToPersianDigits(src.DocNo)} به سند شماره {Digits.ToPersianDigits(target.DocNo)} کپی شد"), ct);
        return new { ok = true, copied = srcLines.Count };
    }

    // ---------- پیش‌نمایش اعتبارسنجی ----------
    public async Task<object> ValidateAsync(Guid id, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await db.JournalEntries.AsNoTracking().FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        var lines = await db.JournalLines.AsNoTracking().Where(l => l.EntryId == entry.Id).OrderBy(l => l.LineNo).ToListAsync(ct);
        var warnings = new List<object>();
        foreach (var l in lines)
        {
            var nature = await coding.NatureOfAsync(tenantId, entry.CompanyId, l.AccountCode, ct);
            if (l.Debit > 0 && nature == AccountNature.Credit)
                warnings.Add(new { rowNo = l.LineNo, accountCode = l.AccountCode, side = "debit", nature = nature.ToString() });
            if (l.Credit > 0 && nature == AccountNature.Debit)
                warnings.Add(new { rowNo = l.LineNo, accountCode = l.AccountCode, side = "credit", nature = nature.ToString() });
        }
        return new
        {
            balanced = entry.TotalDebit == entry.TotalCredit,
            totalDebit = entry.TotalDebit,
            totalCredit = entry.TotalCredit,
            difference = entry.TotalDebit - entry.TotalCredit,
            natureWarnings = warnings,
        };
    }

    // ---------- مرتب‌سازی بازه‌ای (ADR-019 — port کامل numbering.ts) ----------
    public async Task<object> SortPreviewAsync(Guid fiscalYearId, string from, string to, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var (f, t) = (ParseDate(from), ParseDate(to));
        var plan = await PlanSortAsync(tenantId, fiscalYearId, f, t, ct);
        return new
        {
            result = plan.Result,
            assignments = plan.Assignments.Select(a => new { docId = a.DocId, newNo = a.NewNo }),
            range = plan.Range,
        };
    }

    public async Task<SortRangeResultDto> SortAsync(Guid fiscalYearId, string from, string to, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var (f, t) = (ParseDate(from), ParseDate(to));
        var now = DateTime.UtcNow;
        var plan = await PlanSortAsync(tenantId, fiscalYearId, f, t, ct, now);
        var renumbered = new List<SortRenumberItemDto>();
        if (!plan.Result.SkippedNoNewDocs)
        {
            var ids = plan.Assignments.Select(a => a.DocId).ToList();
            var docs = await db.JournalEntries.Where(e => e.TenantId == tenantId && ids.Contains(e.Id)).ToDictionaryAsync(e => e.Id, ct);
            foreach (var a in plan.Assignments)
            {
                var doc = docs[a.DocId];
                if (doc.DocNo != a.NewNo)
                    renumbered.Add(new SortRenumberItemDto(doc.Id, doc.DocNo, a.NewNo, doc.DocDate.ToString("yyyy-MM-dd")));
                doc.DocNo = a.NewNo;
                doc.Sorted = true;
                doc.UpdatedAt = now;
                doc.UpdatedBy = ctx.UserId;
            }
            // ادغام بازه‌ها: بازه‌های هم‌پوشان حذف و بازه پوشش‌دهنده جدید ثبت می‌شود (همان رفتار store.ts)
            var ranges = (await sortedRanges.GetAsync(tenantId, fiscalYearId, ct)).ToList();
            ranges.RemoveAll(r => r.From.CompareTo(t.ToString("yyyy-MM-dd")) <= 0 && r.To.CompareTo(f.ToString("yyyy-MM-dd")) >= 0);
            ranges.Add(new SortedRangeRow(plan.Range.From, plan.Range.To, plan.Range.SortedAt));
            await sortedRanges.ReplaceAsync(tenantId, fiscalYearId, ranges, ct);
            await db.SaveChangesAsync(ct);
        }
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormList, "documents.sort",
            "fiscal_year", fiscalYearId.ToString(), null,
            new { from = f, to = t, result = plan.Result },
            ctx.TraceId, null,
            plan.Result.SkippedNoNewDocs
                ? $"مرتب‌سازی بازه {Digits.ToPersianDigits(f.ToString("yyyy/MM/dd"))} تا {Digits.ToPersianDigits(t.ToString("yyyy/MM/dd"))} انجام نشد — بازه قبلاً مرتب‌شده است و سند جدیدی ثبت نشده"
                : $"مرتب‌سازی بازه {Digits.ToPersianDigits(f.ToString("yyyy/MM/dd"))} تا {Digits.ToPersianDigits(t.ToString("yyyy/MM/dd"))}: {Digits.ToPersianDigits(plan.Result.ChangedCount.ToString())} شماره تغییر کرد و {Digits.ToPersianDigits(plan.Result.NewlySortedCount.ToString())} سند برای اولین بار شماره دائمی گرفتند"), ct);
        return plan.Result;
    }

    private sealed record SortPlan(IReadOnlyList<(Guid DocId, long NewNo)> Assignments, SortRangeResultDto Result, (string From, string To, string SortedAt) Range);

    private async Task<SortPlan> PlanSortAsync(Guid tenantId, Guid fiscalYearId, DateOnly from, DateOnly to, CancellationToken ct, DateTime? now = null)
    {
        var docs = await db.JournalEntries.AsNoTracking()
            .Where(e => e.TenantId == tenantId && e.FiscalYearId == fiscalYearId
                && e.DocDate >= from && e.DocDate <= to)
            .OrderBy(e => e.DocDate).ThenBy(e => e.CreatedAt).ThenBy(e => e.RegNo)
            .ToListAsync(ct);
        var ranges = await sortedRanges.GetAsync(tenantId, fiscalYearId, ct);
        var cover = ranges.FirstOrDefault(r => DateOnly.TryParse(r.From, out var rf) && DateOnly.TryParse(r.To, out var rt) && rf <= from && rt >= to);
        var nowIso = (now ?? DateTime.UtcNow).ToString("O");
        var fStr = from.ToString("yyyy-MM-dd");
        var tStr = to.ToString("yyyy-MM-dd");

        // قاعده ۲ — بازه مرتب‌شده بدون سند جدید: بدون تغییر شماره‌ها
        if (cover is not null && DateTime.TryParse(cover.SortedAt, out var coverAt) && !await HasNewDocsSinceAsync(tenantId, fiscalYearId, from, to, coverAt, ct))
            return new SortPlan([], new SortRangeResultDto(true, 0, [], 0), (cover.From, cover.To, cover.SortedAt));

        // قاعده ۵ — اسناد قفل‌شده مستثنا هستند و شماره خود را حفظ می‌کنند
        var renumberable = docs.Where(d => d.Status != DocStatus.Locked).ToList();
        var numberPool = renumberable.Select(d => d.DocNo).OrderBy(n => n).ToList();
        var assignments = new List<(Guid DocId, long NewNo)>();
        var renumbered = new List<SortRenumberItemDto>();
        for (var i = 0; i < renumberable.Count; i++)
        {
            var doc = renumberable[i];
            var newNo = numberPool[i];
            assignments.Add((doc.Id, newNo));
            if (doc.DocNo != newNo)
                renumbered.Add(new SortRenumberItemDto(doc.Id, doc.DocNo, newNo, doc.DocDate.ToString("yyyy-MM-dd")));
        }
        var newlySorted = renumberable.Count(d => !d.Sorted);
        return new SortPlan(assignments,
            new SortRangeResultDto(false, renumbered.Count, renumbered, newlySorted),
            (cover?.From ?? fStr, cover?.To ?? tStr, nowIso));
    }

    private async Task<bool> HasNewDocsSinceAsync(Guid tenantId, Guid fiscalYearId, DateOnly from, DateOnly to, DateTime since, CancellationToken ct)
        => await db.JournalEntries.AsNoTracking().AnyAsync(
            e => e.TenantId == tenantId && e.FiscalYearId == fiscalYearId
                && e.DocDate >= from && e.DocDate <= to
                && e.Status != DocStatus.Locked && e.CreatedAt > since, ct);

    private sealed record FiscalYearRef(Guid Id, string Title, DateOnly StartDate, DateOnly EndDate);

    // ---------- شماره‌های جاافتاده (ADR-019 — port warnings.ts) ----------
    public async Task<GapNumberDto> GapNumbersAsync(Guid companyId, Guid fiscalYearId, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var nos = await db.JournalEntries.AsNoTracking()
            .Where(e => e.TenantId == tenantId && e.CompanyId == companyId && e.FiscalYearId == fiscalYearId)
            .Select(e => e.RegNo).ToListAsync(ct);
        var gaps = new List<long>();
        if (nos.Count > 0)
        {
            var taken = nos.ToHashSet();
            for (var n = nos.Min(); n <= nos.Max(); n++)
                if (!taken.Contains(n)) gaps.Add(n);
        }
        var suggested = gaps.Count > 0 ? gaps[0] : (nos.Count > 0 ? nos.Max() + 1 : 1);
        return new GapNumberDto(gaps, suggested);
    }

    // ---------- خواندن ----------
    public async Task<DocDto> GetAsync(Guid id, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var entry = await db.JournalEntries.AsNoTracking().FirstOrDefaultAsync(e => e.TenantId == tenantId && e.Id == id, ct)
            ?? throw new NotFoundException();
        var lines = await db.JournalLines.AsNoTracking().Where(l => l.EntryId == entry.Id).OrderBy(l => l.LineNo).ToListAsync(ct);
        return ToDto(entry, lines);
    }

    public async Task<(object Body, GridPage Page)> ListAsync(Guid companyId, Guid fiscalYearId, GridQueryRequest req, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var query = db.JournalEntries.AsNoTracking()
            .Where(e => e.TenantId == tenantId && e.CompanyId == companyId && e.FiscalYearId == fiscalYearId && e.Status != DocStatus.Voided);
        var columns = new[]
        {
            new GridColumn { Name = "doc_no", Selector = (JournalEntry e) => e.DocNo, Numeric = true },
            new GridColumn { Name = "reg_no", Selector = (JournalEntry e) => e.RegNo, Numeric = true },
            new GridColumn { Name = "doc_date", Selector = (JournalEntry e) => e.DocDate },
            new GridColumn { Name = "doc_type", Selector = (JournalEntry e) => e.DocType },
            new GridColumn { Name = "status", Selector = (JournalEntry e) => e.Status },
            new GridColumn { Name = "description", Selector = (JournalEntry e) => e.Description ?? string.Empty, TrgmSearchable = true },
            new GridColumn { Name = "total_debit", Selector = (JournalEntry e) => e.TotalDebit, Numeric = true },
            new GridColumn { Name = "total_credit", Selector = (JournalEntry e) => e.TotalCredit, Numeric = true },
        };
        var result = await GridQueryEngine.ApplyAsync(query, req, columns, ct);
        var ids = result.Rows.Cast<JournalEntry>().Select(e => e.Id).ToList();
        var rows = result.Rows.Cast<JournalEntry>()
            .Select(e => new
            {
                id = e.Id,
                reg_no = e.RegNo,
                doc_no = e.DocNo,
                doc_date = e.DocDate.ToString("yyyy-MM-dd"),
                doc_type = e.DocType,
                status = e.Status.ToString(),
                description = e.Description,
                total_debit = e.TotalDebit.ToString(CultureInfoHelper),
                total_credit = e.TotalCredit.ToString(CultureInfoHelper),
                sorted = e.Sorted,
                pre_ledger = e.PreLedger,
                row_version = e.RowVersion,
                actions = DocumentStateMachine.RowActions(e.Status, e.PreLedger),
            })
            .ToList();
        var totals = result.Totals.ToDictionary(kv => kv.Key, kv => kv.Value.ToString(CultureInfoHelper));
        var body = new
        {
            data = rows,
            totals,
            page = new { page = req.Page, pageSize = req.PageSize, total_count = result.TotalCount, total_pages = result.TotalPages },
        };
        return (body, new GridPage(req.Page, req.PageSize, result.TotalCount, result.TotalPages));
    }

    private static string CultureInfoHelper => "0";

    // ---------- ابزارها ----------
    private static DateOnly ParseDate(string value)
    {
        if (!DateOnly.TryParse(Digits.ToEnglishDigits(value.Trim()), out var date))
            throw new BusinessRuleException("ERR-422-VAL-DOC-DATE", "تاریخ سند معتبر نیست (ISO میلادی)");
        return date;
    }

    private static void CheckBalance(long totalD, long totalC, bool allowUnbalanced)
    {
        if (totalD == totalC) return;
        if (!allowUnbalanced)
            throw new BusinessRuleException("ERR-422-UNBALANCED",
                $"جمع بدهکار و بستانکار برابر نیست؛ اختلاف {Digits.ToPersianDigits(Math.Abs(totalD - totalC).ToString())} ریال");
        // سند ناتراز فقط با مجوز ویژه ثبت می‌شود — کنترل نقش ادمین سیستم در endpoint انجام می‌گیرد (تعارض ۶)
    }

    private async Task EnsurePeriodOpenAsync(Guid tenantId, Guid fiscalYearId, DateOnly date, CancellationToken ct)
    {
        if (!await periods.IsOpenAsync(tenantId, fiscalYearId, date, ct))
            throw new BusinessRuleException("ERR-423-LOCKED", "سال/دوره مالی برای این تاریخ بسته است یا وجود ندارد — ثبت رد شد (fail-closed)");
    }

    private async Task<long> SuggestNextRegNoAsync(Guid tenantId, Guid companyId, Guid fiscalYearId, CancellationToken ct)
    {
        // پیشنهاد شماره ثبت: کوچک‌ترین جاافتاده، وگرنه بیشینه + ۱ (دستور صاحب برنامه — warnings.ts)
        var nos = await db.JournalEntries.AsNoTracking()
            .Where(e => e.TenantId == tenantId && e.CompanyId == companyId && e.FiscalYearId == fiscalYearId)
            .Select(e => e.RegNo).ToListAsync(ct);
        if (nos.Count == 0) return 1;
        var taken = nos.ToHashSet();
        for (var n = nos.Min(); n <= nos.Max(); n++)
            if (!taken.Contains(n)) return n;
        return nos.Max() + 1;
    }

    private async Task<List<JournalLine>> MaterializeRowsAsync(Guid tenantId, Guid companyId, IReadOnlyList<DocLineInput> rows, CancellationToken ct)
    {
        var result = new List<JournalLine>();
        foreach (var r in rows)
        {
            if (r.Debit < 0 || r.Credit < 0 || (r.Debit > 0 && r.Credit > 0))
                throw new BusinessRuleException("ERR-422-VAL-LINES",
                    $"ردیف {Digits.ToPersianDigits(r.RowNo.ToString())}: مبلغ هر ردیف فقط در یک سمت و غیرمنفی است");
            var line = await coding.ResolveAccountAsync(tenantId, companyId, r.AccountId, r.TafsilName, r.CostCenter, r.Project, ct);
            line.Debit = r.Debit;   // مبلغ ورودی کاربر — resolve حساب فقط هویت حساب را برمی‌گرداند
            line.Credit = r.Credit;
            result.Add(line);
        }
        return result;
    }

    private static JournalLine BindLine(JournalEntry entry, JournalLine row, int lineNo) => new()
    {
        TenantId = entry.TenantId, CompanyId = entry.CompanyId, FiscalYearId = entry.FiscalYearId,
        EntryId = entry.Id, LineNo = lineNo, AccountId = row.AccountId, AccountCode = row.AccountCode,
        AccountName = row.AccountName, TafsilName = row.TafsilName, CostCenter = row.CostCenter,
        Project = row.Project, Debit = row.Debit, Credit = row.Credit,
    };

    private static object ReversibleData(JournalEntry entry, IEnumerable<JournalLine>? rows, string? prevStatus = null) => new
    {
        docId = entry.Id,
        snapshot = new
        {
            docNo = entry.DocNo,
            status = entry.Status.ToString(),
            preLedger = entry.PreLedger,
            totalDebit = entry.TotalDebit,
            totalCredit = entry.TotalCredit,
        },
        prevStatus,
        prevHeader = rows is null ? null : new { docDate = entry.DocDate.ToString("yyyy-MM-dd"), type = entry.DocType, description = entry.Description },
        prevRows = rows is null ? null : rows.Select(l => new
        {
            accountId = l.AccountId, accountCode = l.AccountCode, accountName = l.AccountName,
            tafsilName = l.TafsilName, costCenter = l.CostCenter, project = l.Project,
            debit = l.Debit, credit = l.Credit,
        }),
    };

    private static DocDto ToDto(JournalEntry e, IEnumerable<JournalLine> lines) => new(
        e.Id, e.CompanyId, e.FiscalYearId, e.RegNo, e.DocNo,
        e.DocDate.ToString("yyyy-MM-dd"), e.DocType, e.Status, e.Description,
        e.CurrencyUnit, e.TotalDebit, e.TotalCredit, e.AllowUnbalanced,
        e.Sorted, e.PreLedger, e.CreatedAt, e.RowVersion,
        lines.Select(l => new DocRowDto(l.LineNo, l.AccountId, l.AccountCode, l.AccountName, l.TafsilName, l.CostCenter, l.Project, l.Debit, l.Credit)).ToList());
}
