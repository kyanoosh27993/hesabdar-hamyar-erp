// حسابدار همیار ERP — Currency — Infrastructure: DbContext (schema «currency») + پیاده‌سازی قرارداد
using Hesabdar.Modules.Currency.Contracts;
using Hesabdar.Modules.Currency.Domain;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.Currency.Infrastructure;

public class CurrencyDbContext(DbContextOptions<CurrencyDbContext> options) : DbContext(options)
{
    public const string Schema = "currency";

    public DbSet<CurrencySetting> Settings => Set<CurrencySetting>();

    protected override void OnModelCreating(ModelBuilder mb)
    {
        mb.HasDefaultSchema(Schema);
        mb.Entity<CurrencySetting>(e =>
        {
            e.ToTable("currency_settings");
            e.HasKey(x => x.CompanyId);
            e.Property(x => x.Unit).IsRequired();
        });
    }
}

/// <summary>پیاده‌سازی ICurrencySettings — تغییر واحد با ممیزی کامل «از چه به چه» (قانون ۱۷)</summary>
public class CurrencySettingsService(
    CurrencyDbContext db,
    ITenantContext ctx,
    IAuditWriter audit,
    ILogger<CurrencySettingsService> logger) : ICurrencySettings
{
    public async Task<string> GetUnitAsync(Guid companyId, CancellationToken ct = default)
    {
        var setting = await db.Settings.FirstOrDefaultAsync(s => s.CompanyId == companyId, ct);
        return setting?.Unit ?? "IRR";
    }

    public async Task SetUnitAsync(Guid companyId, string unit, CancellationToken ct = default)
    {
        var tenantId = ctx.RequireTenant();
        if (unit is not ("IRR" or "IRT"))
            throw new BusinessRuleException("ERR-422-CURRENCY-UNIT", "واحد پول باید «IRR» (ریال) یا «IRT» (تومان) باشد");
        var setting = await db.Settings.FirstOrDefaultAsync(s => s.CompanyId == companyId, ct);
        var before = setting?.Unit;
        if (setting is null)
        {
            setting = new CurrencySetting { CompanyId = companyId, TenantId = tenantId, Unit = unit, UpdatedBy = ctx.UserId ?? Guid.Empty };
            db.Settings.Add(setting);
        }
        else
        {
            if (setting.Unit == unit) return;
            setting.Unit = unit;
            setting.UpdatedAt = DateTime.UtcNow;
            setting.UpdatedBy = ctx.UserId ?? Guid.Empty;
        }
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormRegistry.CompaniesPage, "currency.unit.change",
            "currency_setting", companyId.ToString(), before == null ? null : new { unit = before },
            new { unit, factor = MoneyService.TomanFactor },
            ctx.TraceId, null,
            $"واحد پول شرکت از «{(before == null ? "— ثبت اولیه —" : (before == "IRR" ? "ریال" : "تومان"))}» به «{(unit == "IRR" ? "ریال" : "تومان")}» تغییر کرد (ضریب ثابت: هر ۱۰ ریال = ۱ تومان؛ تبدیل فقط در لایه نمایش)"), ct);
        logger.LogInformation("واحد پول شرکت {Company} به {Unit} تغییر کرد", companyId, unit);
    }
}
