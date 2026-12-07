// حسابدار همیار ERP — DocumentJournal — Presentation: endpointهای اسناد، کدینگ، ممیزی (API_CONTRACTS بخش ۴، ۷.۵، ۷.۶)
// مجوز سمت سرور با PermissionService (deny-by-default — بند ۴۰)؛ Idempotency-Key برای ثبت سند (توافق ۱۴)؛
// GridQuery v1 برای فهرست اسناد؛ ترازنامهٔ خطا در Api.Host (ProblemDetails یکنواخت).
using Hesabdar.Modules.DocumentJournal.Application;
using Hesabdar.Modules.DocumentJournal.Contracts;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.Modules.SubscriptionLicensing.Contracts;
using Hesabdar.SharedKernel;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Hesabdar.Modules.DocumentJournal.Presentation;

public static class DocumentJournalEndpoints
{
    /// <summary>گیت مجوز deny-by-default — هر endpoint پیش از اجرا کلید form.F{No}.{Op} را استعلام می‌کند</summary>
    internal static async Task RequireAsync(IPermissionChecker perms, ITenantContext ctx, string formNo, string operation, CancellationToken ct)
    {
        if (ctx.UserId is not { } uid || !await perms.CheckAsync(uid, formNo, operation, ct))
            throw new ForbiddenException(formNo, operation);
    }

    public static IEndpointRouteBuilder MapDocumentJournalEndpoints(this IEndpointRouteBuilder app)
    {
        var docs = app.MapGroup("/api/v1/documents").WithTags("Documents").RequireAuthorization();
        var coding = app.MapGroup("/api/v1/coding").WithTags("Coding").RequireAuthorization();
        var audit = app.MapGroup("/api/v1/audit-log").WithTags("Audit").RequireAuthorization();

        // ---------- اسناد ----------
        docs.MapPost("/query", async (Guid companyId, Guid fiscalYearId, GridQueryRequest req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.DocumentList, "View", ct);
            var (body, _) = await svc.ListAsync(companyId, fiscalYearId, req, ct);
            return Results.Ok(body);
        });

        docs.MapGet("/gap-number", async (Guid companyId, Guid fiscalYearId, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.DocumentList, "View", ct);
            return Results.Ok(await svc.GapNumbersAsync(companyId, fiscalYearId, ct));
        });

        docs.MapPost("/sort-preview", async (Guid fiscalYearId, SortRequestInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.DocumentList, "View", ct);
            return Results.Ok(await svc.SortPreviewAsync(fiscalYearId, req.From, req.To, ct));
        });

        docs.MapGet("/{id:guid}", async (Guid id, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.DocumentList, "View", ct);
            return Results.Ok(await svc.GetAsync(id, ct));
        });

        docs.MapPost("/", async (CreateDocInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, ICompanyDirectory companies, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "Create", ct);
            if (req.AllowUnbalanced && !ctx.IsSystemAdmin)
                throw new ForbiddenException(FormRegistry.JournalEntryForm, "Create", "ثبت سند ناتراز فقط با مجوز ویژه (ادمین سیستم) مجاز است (تعارض ۶)");
            if (!await companies.ExistsAsync(ctx.RequireTenant(), req.CompanyId, ct))
                throw new BusinessRuleException("ERR-422-VAL-COMPANY", "شرکت مقصد یافت نشد");
            var doc = await svc.CreateAsync(req, ct);
            return Results.Created($"/api/v1/documents/{doc.Id}", doc);
        });

        docs.MapPut("/{id:guid}", async (Guid id, UpdateDocInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "Edit", ct);
            return Results.Ok(await svc.UpdateAsync(id, req, ct));
        });

        docs.MapDelete("/{id:guid}", async (Guid id, string? reason, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "Delete", ct);
            await svc.DeleteAsync(id, reason, ct);
            return Results.NoContent();
        });

        docs.MapPost("/{id:guid}/status", async (Guid id, StatusChangeInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            var target = req.Target ?? string.Empty;
            var op = target.ToLowerInvariant() switch
            {
                "approved" => "Approve",
                "finalized" => "Finalize",
                "locked" => "Lock",
                "reopened" => "Reopen",
                "draft" => "Reopen",
                _ => "Approve",
            };
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, op, ct);
            if (string.IsNullOrWhiteSpace(target))
                throw new BusinessRuleException("ERR-422-STATE", "وضعیت مقصد الزامی است");
            if (target == "Reopened" && string.IsNullOrWhiteSpace(req.Reason))
                throw new BusinessRuleException("ERR-422-REASON", "بازگشایی نیازمند ثبت دلیل است (قانون ۱۷)");
            var (prev, status) = await svc.ChangeStatusAsync(id, target, req.Reason, ct);
            return Results.Ok(new { previousStatus = prev, status });
        });

        docs.MapPost("/{id:guid}/validate", async (Guid id, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "View", ct);
            return Results.Ok(await svc.ValidateAsync(id, ct));
        });

        docs.MapPost("/{id:guid}/copy", async (Guid id, CopyDocInput? req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "Create", ct);
            return Results.Ok(await svc.CopyAsync(id, req?.TargetFiscalYearId, req?.DocDate, ct));
        });

        docs.MapPost("/{id:guid}/rows-copy", async (Guid id, CopyRowsInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.JournalEntryForm, "Edit", ct);
            return Results.Ok(await svc.CopyRowsAsync(id, req.TargetDocId, req.RowNumbers, ct));
        });

        // مرتب‌سازی بازه — اعمال نهایی (ADR-019؛ endpoint قرارداد ۷.۵)
        app.MapPost("/api/v1/fiscal-years/{fyId:guid}/sort", async (Guid fyId, SortRequestInput req, DocumentService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.DocumentList, "Finalize", ct);
            return Results.Ok(await svc.SortAsync(fyId, req.From, req.To, ct));
        }).RequireAuthorization().WithTags("Documents");

        // ---------- کدینگ (ADR-020) ----------
        coding.MapGet("/tree", async (Guid companyId, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingKl, "View", ct);
            return Results.Ok(await svc.TreeAsync(ctx.RequireTenant(), companyId, ct));
        });

        var groups = coding.MapGroup("/groups");
        groups.MapPost("/", async (Guid companyId, CodingNameInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingGroups, "Create", ct);
            return Results.Ok(await svc.AddGroupAsync(ctx.RequireTenant(), companyId, req.Name, ct));
        });
        groups.MapPatch("/{id:guid}", async (Guid companyId, Guid id, CodingNameInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingGroups, "Edit", ct);
            await svc.UpdateGroupAsync(ctx.RequireTenant(), companyId, id, req.Name, ct);
            return Results.NoContent();
        });
        groups.MapDelete("/{id:guid}", async (Guid companyId, Guid id, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingGroups, "Delete", ct);
            await svc.DeleteGroupAsync(ctx.RequireTenant(), companyId, id, ct);
            return Results.NoContent();
        });

        var kl = coding.MapGroup("/kl");
        kl.MapPost("/", async (Guid companyId, CodingKlInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingKl, "Create", ct);
            return Results.Ok(await svc.AddKlAsync(ctx.RequireTenant(), companyId, req.GroupId, req.Code, req.Name, req.Nature, req.Statement, ct));
        });
        kl.MapPatch("/{id:guid}", async (Guid companyId, Guid id, CodingKlPatchInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingKl, "Edit", ct);
            await svc.UpdateKlAsync(ctx.RequireTenant(), companyId, id, req.Code, req.Name, req.Nature, req.Statement, ct);
            return Results.NoContent();
        });
        kl.MapDelete("/{id:guid}", async (Guid companyId, Guid id, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingKl, "Delete", ct);
            await svc.DeleteKlAsync(ctx.RequireTenant(), companyId, id, ct);
            return Results.NoContent();
        });

        var moin = coding.MapGroup("/moin");
        moin.MapPost("/", async (Guid companyId, CodingMoinInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin, "Create", ct);
            return Results.Ok(await svc.AddMoinAsync(ctx.RequireTenant(), companyId, req.KlCode, req.Code, req.Name, req.Nature, req.Statement, req.Temp, ct));
        });
        moin.MapPatch("/{id:guid}", async (Guid companyId, Guid id, CodingMoinPatchInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin, "Edit", ct);
            await svc.UpdateMoinAsync(ctx.RequireTenant(), companyId, id, req.Code, req.Name, req.Nature, req.Statement, req.Temp, ct);
            return Results.NoContent();
        });
        moin.MapDelete("/{id:guid}", async (Guid companyId, Guid id, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin, "Delete", ct);
            await svc.DeleteMoinAsync(ctx.RequireTenant(), companyId, id, ct);
            return Results.NoContent();
        });

        var moin2 = coding.MapGroup("/moin2");
        moin2.MapPost("/", async (Guid companyId, CodingMoin2Input req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin2, "Create", ct);
            return Results.Ok(await svc.AddMoin2Async(ctx.RequireTenant(), companyId, req.MoinCode, req.Code, req.Name, ct));
        });
        moin2.MapPatch("/{id:guid}", async (Guid companyId, Guid id, CodingMoin2PatchInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin2, "Edit", ct);
            await svc.UpdateMoin2Async(ctx.RequireTenant(), companyId, id, req.Code, req.Name, ct);
            return Results.NoContent();
        });
        moin2.MapDelete("/{id:guid}", async (Guid companyId, Guid id, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin2, "Delete", ct);
            await svc.DeleteMoin2Async(ctx.RequireTenant(), companyId, id, ct);
            return Results.NoContent();
        });

        var tafsili = coding.MapGroup("/tafsili");
        tafsili.MapPost("/", async (Guid companyId, CodingTafsiliInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingTafsili, "Create", ct);
            return Results.Ok(await svc.AddTafsiliAsync(ctx.RequireTenant(), companyId, req.MoinCode, req.Code, req.Name, req.Kind, ct));
        });
        tafsili.MapPatch("/{id:guid}", async (Guid companyId, Guid id, CodingTafsiliPatchInput req, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingTafsili, "Edit", ct);
            await svc.UpdateTafsiliAsync(ctx.RequireTenant(), companyId, id, req.Code, req.Name, req.Kind, ct);
            return Results.NoContent();
        });
        tafsili.MapDelete("/{id:guid}", async (Guid companyId, Guid id, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingTafsili, "Delete", ct);
            await svc.DeleteTafsiliAsync(ctx.RequireTenant(), companyId, id, ct);
            return Results.NoContent();
        });

        // PATCH /accounts/{code}/nature — قرارداد ۷.۵
        app.MapPatch("/api/v1/accounts/{code}/nature", async (string code, Guid companyId, string nature, CodingService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.CodingMoin, "Edit", ct);
            await svc.SetNatureAsync(ctx.RequireTenant(), companyId, code, nature, ct);
            return Results.NoContent();
        }).RequireAuthorization().WithTags("Coding");

        // ---------- ممیزی (F150) ----------
        audit.MapGet("/", async (string? action, Guid? docId, int page, int pageSize, IAuditLogReader reader, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.AuditLogPage, "View", ct);
            var (rows, total) = await reader.QueryAsync(ctx.RequireTenant(), action, docId, null, page, pageSize, ct);
            return Results.Ok(new { rows, total, page, pageSize });
        });

        audit.MapPost("/{id:long}/rollback", async (long id, RollbackService svc, IPermissionChecker perms, ITenantContext ctx, CancellationToken ct) =>
        {
            await RequireAsync(perms, ctx, FormRegistry.AuditLogPage, "Approve", ct);
            return Results.Ok(await svc.RollbackAsync(id, ct));
        });

        return app;
    }
}

public sealed record CodingNameInput(string Name);
public sealed record CodingMoin2PatchInput(string? Code, string? Name);
public sealed record CodingTafsiliPatchInput(string? Code, string? Name, string? Kind);
public sealed record CodingKlInput(string GroupId, string Code, string Name, string Nature, string Statement);
public sealed record CodingKlPatchInput(string? Code, string? Name, string? Nature, string? Statement);
public sealed record CodingMoinInput(string KlCode, string Code, string Name, string Nature, string Statement, string? Temp);
public sealed record CodingMoinPatchInput(string? Code, string? Name, string? Nature, string? Statement, string? Temp);
public sealed record CodingMoin2Input(string MoinCode, string Code, string Name);
public sealed record CodingTafsiliInput(string MoinCode, string Code, string Name, string Kind);
