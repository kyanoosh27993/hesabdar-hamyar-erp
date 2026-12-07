// حسابدار همیار ERP — Fiscal Calendar — Infrastructure: DbContext (schema «fiscal_calendar») + سرویس‌ها
using System.Text.Json;
using Hesabdar.Modules.FiscalCalendar.Contracts;
using Hesabdar.Modules.FiscalCalendar.Domain;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.FiscalCalendar.Infrastructure;

public class FiscalCalendarDbContext(DbContextOptions<FiscalCalendarDbContext> options) : DbContext(options)
{
    public const string Schema = "fiscal_calendar";

    public DbSet<FiscalYear> FiscalYears => Set<FiscalYear>();
    public DbSet<FiscalPeriod> FiscalPeriods => Set<FiscalPeriod>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema(Schema);
        mb.Entity<FiscalYear>(e =>
        {
            e.ToTable("fiscal_years");
            e.Property(x => x.Title).IsRequired();
            e.Property(x => x.Status).IsRequired();
            // بازه‌های مرتب‌شده به‌صورت JSON ذخیره می‌شود (jsonb در PostgreSQL) — سازگار با همه providerها
            e.Property(x => x.SortedRanges).HasColumnType("jsonb")
                .HasConversion(
                    v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null),
                    v => JsonSerializer.Deserialize<SortedRangeValue[]>(v, (JsonSerializerOptions?)null) ?? new SortedRangeValue[0])
                .Metadata.SetValueComparer(new ValueComparer<SortedRangeValue[]>(
                    (a, b) => JsonSerializer.Serialize(a, (JsonSerializerOptions?)null) == JsonSerializer.Serialize(b, (JsonSerializerOptions?)null),
                    v => JsonSerializer.Serialize(v, (JsonSerializerOptions?)null).GetHashCode(),
                    v => JsonSerializer.Deserialize<SortedRangeValue[]>(JsonSerializer.Serialize(v, (JsonSerializerOptions?)null), (JsonSerializerOptions?)null) ?? new SortedRangeValue[0]));
            e.HasIndex(x => new { x.CompanyId, x.Title }).IsUnique();
            e.HasIndex(x => x.TenantId);
        });
        mb.Entity<FiscalPeriod>(e =>
        {
            e.ToTable("fiscal_periods");
            e.HasIndex(x => new { x.FiscalYearId, x.PeriodNo }).IsUnique();
        });
    }
}

public class FiscalPeriodService(FiscalCalendarDbContext db) : IFiscalPeriodService
{
    public async Task<bool> IsOpenAsync(Guid tenantId, Guid fiscalYearId, DateOnly date, CancellationToken ct = default)
    {
        var fy = await db.FiscalYears.FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Id == fiscalYearId, ct);
        if (fy is null) return false; // fail-closed: سال نامعلوم = بسته
        if (fy.Status != "Open") return false;
        if (date < fy.StartDate || date > fy.EndDate) return false;
        var period = await db.FiscalPeriods
            .FirstOrDefaultAsync(p => p.FiscalYearId == fiscalYearId && p.StartDate <= date && p.EndDate >= date, ct);
        return period?.Status == "Open";
    }
}

/// <summary>سرویس سال مالی — ایجاد با تولید خودکار ۱۲ دوره ماهانه؛ پیاده‌سازی قرارداد IFiscalYearService</summary>
public class FiscalYearService(FiscalCalendarDbContext db, ITenantContext ctx, IAuditWriter audit) : IFiscalYearService
{
    public const string FormNo = FormRegistry.FiscalYearsPage;

    public async Task<(Guid Id, string Title)> CreateAsync(Guid companyId, string title, DateOnly start, DateOnly end, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        if (string.IsNullOrWhiteSpace(title.Trim()))
            throw new BusinessRuleException("ERR-422-FY-TITLE", "عنوان سال مالی الزامی است");
        if (end <= start)
            throw new BusinessRuleException("ERR-422-FY-RANGE", "پایان سال مالی باید بعد از شروع آن باشد");
        var overlap = await db.FiscalYears.AnyAsync(
            f => f.TenantId == tenantId && f.CompanyId == companyId && f.StartDate <= end && f.EndDate >= start, ct);
        if (overlap)
            throw new BusinessRuleException("ERR-422-FY-OVERLAP", "بازه سال مالی جدید با سال مالی موجود هم‌پوشانی دارد");
        var fy = new FiscalYear { TenantId = tenantId, CompanyId = companyId, Title = title.Trim(), StartDate = start, EndDate = end, CreatedBy = ctx.UserId ?? Guid.Empty };
        db.FiscalYears.Add(fy);
        // تولید ۱۲ دوره ماهانه — DATABASE_DICTIONARY بخش ۲.۵
        for (var i = 0; i < 12; i++)
        {
            var ps = start.AddMonths(i);
            var pe = ps.AddMonths(1).AddDays(-1);
            db.FiscalPeriods.Add(new FiscalPeriod
            {
                TenantId = tenantId,
                FiscalYearId = fy.Id,
                PeriodNo = i + 1,
                StartDate = ps < start ? start : ps,
                EndDate = pe > end ? end : pe,
            });
        }
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormNo, "fiscal_year.create",
            "fiscal_year", fy.Id.ToString(), null, new { fy.Title, fy.StartDate, fy.EndDate },
            ctx.TraceId, null, $"سال مالی «{fy.Title}» از {fy.StartDate:yyyy-MM-dd} تا {fy.EndDate:yyyy-MM-dd} ایجاد شد"), ct);
        return (fy.Id, fy.Title);
    }

    public async Task<IReadOnlyList<FiscalYearDto>> ListAsync(Guid companyId, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var rows = await db.FiscalYears.Where(f => f.TenantId == tenantId && f.CompanyId == companyId)
            .OrderBy(f => f.StartDate).ToListAsync(ct);
        return rows.Select(f => new FiscalYearDto(
            f.Id, f.CompanyId, f.Title, f.StartDate, f.EndDate, f.Status,
            f.SortedRanges.Select(r => new SortedRangeRow(r.From, r.To, r.SortedAt)).ToArray())).ToList();
    }

    /// <summary>خواندن مستقیم موجودیت سال مالی — فقط برای ماژول‌های هم‌مقیاس (Infrastructure داخلی)</summary>
    public async Task<FiscalYear> GetEntityAsync(Guid tenantId, Guid fyId, CancellationToken ct) =>
        await db.FiscalYears.FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Id == fyId, ct)
            ?? throw new NotFoundException();

    /// <summary>پیاده‌سازی قرارداد ISortedRangeStore — فقط ماژول DocumentJournal پس از اعمال مرتب‌سازی مصرف می‌کند (G2)</summary>
    public class SortedRangeStore(FiscalCalendarDbContext db, ITenantContext ctx) : ISortedRangeStore
    {
        public async Task<IReadOnlyList<SortedRangeRow>> GetAsync(Guid tenantId, Guid fiscalYearId, CancellationToken ct = default)
        {
            var fy = await db.FiscalYears.AsNoTracking().FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Id == fiscalYearId, ct);
            return fy?.SortedRanges.Select(r => new SortedRangeRow(r.From, r.To, r.SortedAt)).ToList() ?? [];
        }

        public async Task ReplaceAsync(Guid tenantId, Guid fiscalYearId, IReadOnlyList<SortedRangeRow> ranges, CancellationToken ct = default)
        {
            var fy = await db.FiscalYears.FirstOrDefaultAsync(f => f.TenantId == tenantId && f.Id == fiscalYearId, ct)
                ?? throw new NotFoundException();
            fy.SortedRanges = ranges.Select(r => new SortedRangeValue { From = r.From, To = r.To, SortedAt = r.SortedAt }).ToArray();
            fy.UpdatedAt = DateTime.UtcNow;
            fy.UpdatedBy = ctx.UserId;
            await db.SaveChangesAsync(ct);
        }
    }
}
