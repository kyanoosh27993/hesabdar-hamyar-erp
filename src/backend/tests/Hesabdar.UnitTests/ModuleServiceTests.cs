// حسابدار همیار ERP — تست‌های واحد ماژول‌ها با InMemory (فاز ۴-ب)
// لایسنس/Entitlement، گیت چندشرکتی، واحد پول با ممیزی، سال مالی با ۱۲ دوره —
// تست تراکنشی مالی واقعی در Integration با PostgreSQL انجام می‌شود (قاعده گزارش فاز ۴).
using Hesabdar.Modules.Currency.Contracts;
using Hesabdar.Modules.Currency.Domain;
using Hesabdar.Modules.Currency.Infrastructure;
using Hesabdar.Modules.FiscalCalendar.Domain;
using Hesabdar.Modules.FiscalCalendar.Infrastructure;
using Hesabdar.Modules.SubscriptionLicensing.Application;
using Hesabdar.Modules.SubscriptionLicensing.Domain;
using Hesabdar.Modules.SubscriptionLicensing.Infrastructure;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace Hesabdar.UnitTests;

/// <summary>ITenantContext فیک — scope مشخص برای هر تست</summary>
public sealed class FakeTenantContext : ITenantContext
{
    public Guid? TenantId { get; set; } = Guid.NewGuid();
    public Guid? CompanyId { get; set; }
    public Guid? FiscalYearId { get; set; }
    public Guid? UserId { get; set; } = Guid.NewGuid();
    public Guid? SessionId { get; set; } = Guid.NewGuid();
    public string? UserName { get; set; } = "کاربر تست";
    public bool IsSystemAdmin { get; set; } = true;
    public string TraceId { get; set; } = "trace-test";
    public string? RemoteIp { get; set; } = "127.0.0.1";

    public void Set(Guid tenantId, Guid? companyId, Guid? fiscalYearId, Guid userId, string userName, bool isSystemAdmin, string? remoteIp, Guid? sessionId = null)
    {
        TenantId = tenantId; CompanyId = companyId; FiscalYearId = fiscalYearId;
        UserId = userId; UserName = userName; IsSystemAdmin = isSystemAdmin; RemoteIp = remoteIp; SessionId = sessionId;
    }

    public void SetTrace(string traceId, string? remoteIp) { TraceId = traceId; RemoteIp = remoteIp; }

    public Guid RequireTenant() => TenantId
        ?? throw new BusinessRuleException("ERR-401-SCOPE", "نشست معتبر با scope تنانت یافت نشد — عملیات رد شد (fail-closed)");
}

/// <summary>IAuditWriter فیک — ثبت رویدادها برای بررسی «از چه به چه»</summary>
public sealed class FakeAuditWriter : IAuditWriter
{
    public List<AuditEventWrite> Events { get; } = [];
    public Task WriteAsync(AuditEventWrite evt, CancellationToken ct = default)
    {
        Events.Add(evt);
        return Task.CompletedTask;
    }
}

public sealed class TestHarness
{
    public FakeTenantContext Ctx { get; } = new();
    public FakeAuditWriter Audit { get; } = new();
    public SubscriptionDbContext Subscription { get; }
    public FiscalCalendarDbContext Fiscal { get; }
    public CurrencyDbContext Currency { get; }

    public TestHarness()
    {
        var db = Guid.NewGuid().ToString();
        Subscription = new SubscriptionDbContext(new DbContextOptionsBuilder<SubscriptionDbContext>().UseInMemoryDatabase(db).Options);
        Fiscal = new FiscalCalendarDbContext(new DbContextOptionsBuilder<FiscalCalendarDbContext>().UseInMemoryDatabase(db).Options);
        Currency = new CurrencyDbContext(new DbContextOptionsBuilder<CurrencyDbContext>().UseInMemoryDatabase(db).Options);
    }
}

public class EntitlementServiceTests
{
    private static LicenseActivation License(Guid tenantId, string[] modules, DateTime? expires = null) => new()
    {
        TenantId = tenantId,
        LicenseSerial = "SN-TEST-1",
        ModuleCodes = modules,
        IssuedAt = DateTime.UtcNow.AddDays(-1),
        ExpiresAt = expires,
        Status = "Active",
    };

    [Fact]
    public async Task هسته_پایه_همیشه_فعال_است_بدون_لایسنس()
    {
        var h = new TestHarness();
        var svc = new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance);
        Assert.True(await svc.HasModuleAsync(h.Ctx.TenantId!.Value, "core_accounting"));
    }

    [Fact]
    public async Task ماژول_خریداری‌نشده_فعال_نیست()
    {
        var h = new TestHarness();
        var svc = new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance);
        Assert.False(await svc.HasModuleAsync(h.Ctx.TenantId!.Value, ModuleKeys.MultiCompany));
    }

    [Fact]
    public async Task لایسنس_معتبر_ماژول_را_باز_می‌کند()
    {
        var h = new TestHarness();
        var tenant = h.Ctx.TenantId!.Value;
        h.Subscription.LicenseActivations.Add(License(tenant, [ModuleKeys.MultiCompany]));
        await h.Subscription.SaveChangesAsync();
        var svc = new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance);
        Assert.True(await svc.HasModuleAsync(tenant, ModuleKeys.MultiCompany));
        Assert.Contains(ModuleKeys.MultiCompany, await svc.ActiveModulesAsync(tenant));
    }

    [Fact]
    public async Task لایسنس_منقضی_شده_اثر_ندارد()
    {
        var h = new TestHarness();
        var tenant = h.Ctx.TenantId!.Value;
        h.Subscription.LicenseActivations.Add(License(tenant, [ModuleKeys.Inventory], expires: DateTime.UtcNow.AddDays(-1)));
        await h.Subscription.SaveChangesAsync();
        var svc = new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance);
        Assert.False(await svc.HasModuleAsync(tenant, ModuleKeys.Inventory));
    }
}

public class CompanyServiceTests
{
    private static CreateCompanyInput Input(string code, string unit = "IRR") => new(
        code, $"شرکت {code}", unit, null, null, null, null, null, null, null);

    [Fact]
    public async Task نخستین_شرکت_همیشه_مجاز_است()
    {
        var h = new TestHarness();
        var svc = new CompanyService(h.Subscription,
            new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance),
            new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance),
            h.Ctx, h.Audit, NullLogger<CompanyService>.Instance);
        var company = await svc.CreateAsync(Input("A1"), default);
        Assert.Equal("A1", company.CompanyCode);
        Assert.Single(h.Audit.Events.Where(e => e.Operation == "company.create"));
    }

    [Fact]
    public async Task شرکت_دوم_بدون_خرید_ماژول_چندشرکتی_رد_می‌شود()
    {
        var h = new TestHarness();
        var svc = new CompanyService(h.Subscription,
            new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance),
            new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance),
            h.Ctx, h.Audit, NullLogger<CompanyService>.Instance);
        await svc.CreateAsync(Input("A1"), default);
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => svc.CreateAsync(Input("A2"), default));
        Assert.Equal("ERR-422-MODULE-NOT-LICENSED", ex.Code);
    }

    [Fact]
    public async Task شرکت_دوم_با_لایسنس_خریداری‌شده_باز_می‌شود()
    {
        var h = new TestHarness();
        var svc = new CompanyService(h.Subscription,
            new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance),
            new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance),
            h.Ctx, h.Audit, NullLogger<CompanyService>.Instance);
        await svc.CreateAsync(Input("A1"), default);
        h.Subscription.LicenseActivations.Add(new LicenseActivation
        {
            TenantId = h.Ctx.TenantId!.Value,
            LicenseSerial = "SN-MC",
            ModuleCodes = [ModuleKeys.MultiCompany],
            IssuedAt = DateTime.UtcNow.AddDays(-1),
            Status = "Active",
        });
        await h.Subscription.SaveChangesAsync();
        var second = await svc.CreateAsync(Input("A2"), default);
        Assert.Equal("A2", second.CompanyCode);
    }

    [Fact]
    public async Task واحد_پول_انتخابی_هنگام_تعریف_ثبت_می‌شود()
    {
        var h = new TestHarness();
        var svc = new CompanyService(h.Subscription,
            new EntitlementService(h.Subscription, NullLogger<EntitlementService>.Instance),
            new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance),
            h.Ctx, h.Audit, NullLogger<CompanyService>.Instance);
        var company = await svc.CreateAsync(Input("A1", "IRT"), default);
        var settings = new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance);
        Assert.Equal("IRT", await settings.GetUnitAsync(company.Id));
        // رویداد ممیزی تغییر واحد پول (ADR-022) — از چه به چه با برچسب فارسی
        Assert.Contains(h.Audit.Events, e => e.Operation == "currency.unit.change"
            && e.Summary.Contains("تومان") && e.Summary.Contains("ریال"));
    }
}

public class CurrencySettingsServiceTests
{
    [Theory]
    [InlineData("IRR")]
    [InlineData("IRT")]
    public async Task واحد_مجاز_ثبت_می‌شود(string unit)
    {
        var h = new TestHarness();
        var svc = new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance);
        var companyId = Guid.NewGuid();
        await svc.SetUnitAsync(companyId, unit, default);
        Assert.Equal(unit, await svc.GetUnitAsync(companyId));
    }

    [Fact]
    public async Task واحد_نامعتبر_رد_می‌شود()
    {
        var h = new TestHarness();
        var svc = new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance);
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => svc.SetUnitAsync(Guid.NewGuid(), "USD", default));
        Assert.Equal("ERR-422-CURRENCY-UNIT", ex.Code);
    }

    [Fact]
    public async Task تغییر_واحد_با_ممیزی_از_چه_به_چه()
    {
        var h = new TestHarness();
        var svc = new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance);
        var companyId = Guid.NewGuid();
        await svc.SetUnitAsync(companyId, "IRR", default);
        await svc.SetUnitAsync(companyId, "IRT", default);
        var change = h.Audit.Events.Last(e => e.Operation == "currency.unit.change");
        Assert.Contains("ریال", change.Summary);
        Assert.Contains("تومان", change.Summary);
    }

    [Fact]
    public async Task تغییر_به_همان_واحد_رویداد_ممیزی_تکراری_نمی‌سازد()
    {
        var h = new TestHarness();
        var svc = new CurrencySettingsService(h.Currency, h.Ctx, h.Audit, NullLogger<CurrencySettingsService>.Instance);
        var companyId = Guid.NewGuid();
        await svc.SetUnitAsync(companyId, "IRR", default);
        var count = h.Audit.Events.Count;
        await svc.SetUnitAsync(companyId, "IRR", default);
        Assert.Equal(count, h.Audit.Events.Count);
    }
}

public class FiscalYearServiceTests
{
    [Fact]
    public async Task ایجاد_سال_مالی_با_۱۲_دوره_ماهانه()
    {
        var h = new TestHarness();
        var svc = new FiscalYearService(h.Fiscal, h.Ctx, h.Audit);
        var (id, title) = await svc.CreateAsync(Guid.NewGuid(), "۱۴۰۵", new DateOnly(2026, 3, 21), new DateOnly(2027, 3, 20), default);
        Assert.Equal("۱۴۰۵", title);
        var periods = await h.Fiscal.FiscalPeriods.Where(p => p.FiscalYearId == id).OrderBy(p => p.PeriodNo).ToListAsync();
        Assert.Equal(12, periods.Count);
        Assert.Equal(1, periods[0].PeriodNo);
        Assert.Equal(12, periods[11].PeriodNo);
    }

    [Fact]
    public async Task هم‌پوشانی_بازه_رد_می‌شود()
    {
        var h = new TestHarness();
        var svc = new FiscalYearService(h.Fiscal, h.Ctx, h.Audit);
        var companyId = Guid.NewGuid();
        await svc.CreateAsync(companyId, "۱۴۰۵", new DateOnly(2026, 3, 21), new DateOnly(2027, 3, 20), default);
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            svc.CreateAsync(companyId, "۱۴۰۵-دوم", new DateOnly(2027, 1, 1), new DateOnly(2027, 12, 29), default));
        Assert.Equal("ERR-422-FY-OVERLAP", ex.Code);
    }

    [Fact]
    public async Task پایان_قبل_از_شروع_رد_می‌شود()
    {
        var h = new TestHarness();
        var svc = new FiscalYearService(h.Fiscal, h.Ctx, h.Audit);
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() =>
            svc.CreateAsync(Guid.NewGuid(), "۱۴۰۵", new DateOnly(2027, 3, 20), new DateOnly(2026, 3, 21), default));
        Assert.Equal("ERR-422-FY-RANGE", ex.Code);
    }

    [Fact]
    public async Task دوره_بسته_fail_closed_است()
    {
        var h = new TestHarness();
        var periodSvc = new FiscalPeriodService(h.Fiscal);
        // سال نامعلوم = بسته (fail-closed)
        Assert.False(await periodSvc.IsOpenAsync(h.Ctx.TenantId!.Value, Guid.NewGuid(), new DateOnly(2026, 6, 1)));
    }
}

public class LicenseServiceTests
{
    private static string MakePayload(string serial, string[] modules, DateTime issued, DateTime? expires, string key)
    {
        var canonical = LicenseService.Canonical(serial, modules, issued, expires);
        var sig = LicenseService.ComputeHmac(canonical, key);
        var expiresJson = expires is null ? "null" : $"\"{expires:O}\"";
        return $$"""{"serial":"{{serial}}","modules":[{{string.Join(",", modules.Select(m => $"\"{m}\""))}}],"issuedAt":"{{issued:O}}","expiresAt":{{expiresJson}},"signature":"{{sig}}"}""";
    }

    [Fact]
    public async Task لایسنس_امضاشده_معتبر_فعال_می‌شود()
    {
        var h = new TestHarness();
        var svc = new LicenseService(h.Subscription, h.Ctx, h.Audit);
        var payload = MakePayload("SN-1", [ModuleKeys.MultiCompany], DateTime.UtcNow.AddDays(-1), null, "key-test");
        var activation = await svc.ActivateAsync(payload, "key-test", default);
        Assert.Equal("Active", activation.Status);
        Assert.Contains(ModuleKeys.MultiCompany, activation.ModuleCodes);
    }

    [Fact]
    public async Task امضای_دست‌کاری‌شده_رد_می‌شود()
    {
        var h = new TestHarness();
        var svc = new LicenseService(h.Subscription, h.Ctx, h.Audit);
        var payload = MakePayload("SN-2", [ModuleKeys.Treasury], DateTime.UtcNow.AddDays(-1), null, "key-real");
        var tampered = payload.Replace("treasury", "inventory"); // تغییر ماژول‌ها بدون امضای جدید
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => svc.ActivateAsync(tampered, "key-real", default));
        Assert.Equal("ERR-422-LICENSE-SIGN", ex.Code);
    }

    [Fact]
    public async Task فعال‌سازی_جدید_رکورد_قبلی_همان_سریال_را_ابطال_می‌کند()
    {
        var h = new TestHarness();
        var svc = new LicenseService(h.Subscription, h.Ctx, h.Audit);
        var payload1 = MakePayload("SN-3", [ModuleKeys.MultiCompany], DateTime.UtcNow.AddDays(-2), null, "key-test");
        var payload2 = MakePayload("SN-3", [ModuleKeys.Treasury], DateTime.UtcNow, null, "key-test");
        await svc.ActivateAsync(payload1, "key-test", default);
        await svc.ActivateAsync(payload2, "key-test", default);
        var rows = await h.Subscription.LicenseActivations.Where(l => l.LicenseSerial == "SN-3").ToListAsync();
        Assert.Equal(2, rows.Count);
        Assert.Single(rows, r => r.Status == "Revoked");
        Assert.Single(rows, r => r.Status == "Active" && r.ModuleCodes.Contains(ModuleKeys.Treasury));
    }

    [Fact]
    public async Task ضد_clock_rollback_زمان_عقب_رفته_را_رد_می‌کند()
    {
        var h = new TestHarness();
        var svc = new LicenseService(h.Subscription, h.Ctx, h.Audit);
        var payload1 = MakePayload("SN-4", [ModuleKeys.Payroll], DateTime.UtcNow.AddDays(-10), null, "key-test");
        await svc.ActivateAsync(payload1, "key-test", default);
        // لایسنس با issuedAt قدیمی‌تر از max_seen (۱۰ روز قبل) → rollback رد می‌شود
        var old = MakePayload("SN-5", [ModuleKeys.Payroll], DateTime.UtcNow.AddDays(-20), null, "key-test");
        var ex = await Assert.ThrowsAsync<BusinessRuleException>(() => svc.ActivateAsync(old, "key-test", default));
        Assert.Equal("ERR-422-LICENSE-CLOCK", ex.Code);
    }

    [Fact]
    public void قالب_فایل_نامعتبر_پیام_فارسی_دارد()
    {
        var ex = Assert.Throws<BusinessRuleException>(() => LicenseService.ParseLicense("not-json"));
        Assert.Equal("ERR-422-LICENSE-FORMAT", ex.Code);
    }
}
