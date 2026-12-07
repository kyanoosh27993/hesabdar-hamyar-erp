// حسابدار همیار ERP — Subscription & Licensing — Presentation: شرکت‌ها، سال‌های مالی، لایسنس (بند ۵؛ Q09)
// گیت چندشرکتی در CompanyService اعمال می‌شود؛ واحد پول شرکت با ICurrencySettings (مالک: Currency) تنظیم می‌شود.
using Hesabdar.Modules.Currency.Contracts;
using Hesabdar.Modules.FiscalCalendar.Contracts;
using Hesabdar.Modules.SubscriptionLicensing.Application;
using Hesabdar.SharedKernel;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Hesabdar.Modules.SubscriptionLicensing.Presentation;

public static class SubscriptionEndpoints
{
    public static IEndpointRouteBuilder MapSubscriptionEndpoints(this IEndpointRouteBuilder app)
    {
        var companies = app.MapGroup("/api/v1/companies").WithTags("Companies").RequireAuthorization();

        companies.MapGet("/", async (CompanyService svc, CancellationToken ct) =>
            Results.Ok(await svc.ListAsync(ct)));

        companies.MapPost("/", async (CreateCompanyInput req, CompanyService svc, ITenantContext ctx, CancellationToken ct) =>
        {
            var company = await svc.CreateAsync(req, ct);
            return Results.Created($"/api/v1/companies/{company.Id}", new { company.Id, company.CompanyCode, company.Title, currencyUnit = req.CurrencyUnit });
        });

        companies.MapPut("/{id:guid}", async (Guid id, UpdateCompanyInput req, CompanyService svc, CancellationToken ct) =>
        {
            await svc.UpdateAsync(id, req, ct);
            return Results.NoContent();
        });

        // واحد پول شرکت — انتخاب هنگام تعریف و تغییر آزاد با ضریب ثابت ۱۰ (ADR-022)
        var currency = app.MapGroup("/api/v1/companies/{companyId:guid}/currency-unit").WithTags("Currency").RequireAuthorization();

        currency.MapGet("/", async (Guid companyId, ICurrencySettings settings, CancellationToken ct) =>
            Results.Ok(new { unit = await settings.GetUnitAsync(companyId, ct) }));

        currency.MapPut("/", async (Guid companyId, SetCurrencyUnitRequest req, ICurrencySettings settings, CancellationToken ct) =>
        {
            await settings.SetUnitAsync(companyId, req.Unit, ct);
            return Results.NoContent();
        });

        // سال‌های مالی — مالک داده Fiscal Calendar؛ endpoint در گروه companies برای خوانایی مسیر (بند ۴-۲ قرارداد API)
        var fys = app.MapGroup("/api/v1/companies/{companyId:guid}/fiscal-years").WithTags("FiscalYears").RequireAuthorization();

        fys.MapGet("/", async (Guid companyId, IFiscalYearService svc, CancellationToken ct) =>
            Results.Ok(await svc.ListAsync(companyId, ct)));

        fys.MapPost("/", async (Guid companyId, CreateFiscalYearRequest req, IFiscalYearService svc, CancellationToken ct) =>
        {
            if (!DateOnly.TryParse(req.StartDate, out var start) || !DateOnly.TryParse(req.EndDate, out var end))
                throw new BusinessRuleException("ERR-422-FY-RANGE", "قالب تاریخ سال مالی معتبر نیست (ISO میلادی)");
            var fy = await svc.CreateAsync(companyId, req.Title, start, end, ct);
            return Results.Created($"/api/v1/companies/{companyId}/fiscal-years/{fy.Id}", new { fy.Id, fy.Title });
        });

        // لایسنس آفلاین — فایل activation امضاشده HMAC (Q09)
        var license = app.MapGroup("/api/v1/license").WithTags("License").RequireAuthorization();

        license.MapGet("/status", async (LicenseService svc, ITenantContext ctx, CancellationToken ct) =>
            Results.Ok(await svc.StatusAsync(ctx.RequireTenant(), ct)));

        license.MapPost("/activate", async (ActivateLicenseRequest req, LicenseService svc, CancellationToken ct) =>
        {
            var hmacKey = Environment.GetEnvironmentVariable("HESABDAR_LICENSE_HMAC_KEY")
                ?? throw new BusinessRuleException("ERR-422-LICENSE-KEY", "کلید راستی‌آزمایی لایسنس تنظیم نشده است");
            var activation = await svc.ActivateAsync(req.PayloadJson, hmacKey, ct);
            return Results.Ok(new { serial = activation.LicenseSerial, modules = activation.ModuleCodes, status = activation.Status });
        });

        return app;
    }
}

public sealed record SetCurrencyUnitRequest(string Unit);
public sealed record CreateFiscalYearRequest(string Title, string StartDate, string EndDate);
public sealed record ActivateLicenseRequest(string PayloadJson);
