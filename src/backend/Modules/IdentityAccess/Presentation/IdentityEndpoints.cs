// حسابدار همیار ERP — Identity & Access — Presentation: احراز هویت (API_CONTRACTS بخش ۴-۱)
// ورود با Rate Limit (SEC-G08)؛ JWT کوتاه‌عمر + Refresh چرخشی؛ PUT /auth/context انتخاب scope روی نشست.
using Hesabdar.Modules.IdentityAccess.Application;
using Hesabdar.SharedKernel;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Routing;

namespace Hesabdar.Modules.IdentityAccess.Presentation;

public static class IdentityEndpoints
{
    public static IEndpointRouteBuilder MapIdentityEndpoints(this IEndpointRouteBuilder app)
    {
        var auth = app.MapGroup("/api/v1/auth").WithTags("Auth");

        auth.MapPost("/login", async (LoginRequest req, AuthService svc, CancellationToken ct) =>
        {
            var result = await svc.LoginAsync(req.Username, req.Password, ct);
            return Results.Ok(new
            {
                accessToken = result.AccessToken,
                refreshToken = result.RefreshToken,
                displayName = result.DisplayName,
                mustChangePassword = result.MustChangePassword,
                tenantId = result.TenantId,
                sessionId = result.SessionId,
            });
        }).RequireRateLimiting("login");

        auth.MapPost("/refresh", async (RefreshRequest req, AuthService svc, CancellationToken ct) =>
        {
            var result = await svc.RefreshAsync(req.RefreshToken, ct);
            return Results.Ok(new { accessToken = result.AccessToken, refreshToken = result.RefreshToken, displayName = result.DisplayName });
        });

        auth.MapPost("/logout", async (RefreshRequest req, AuthService svc, CancellationToken ct) =>
        {
            await svc.LogoutAsync(req.RefreshToken, ct);
            return Results.NoContent();
        });

        auth.MapGet("/me", async (ITenantContext ctx, AuthService svc, CancellationToken ct) =>
            Results.Ok(await svc.MeAsync(ctx.UserId!.Value, ctx.SessionId!.Value, ct)))
            .RequireAuthorization();

        auth.MapPut("/context", async (ContextRequest req, ITenantContext ctx, AuthService svc, CancellationToken ct) =>
        {
            var result = await svc.SetContextAsync(ctx.UserId!.Value, ctx.SessionId!.Value, req.CompanyId, req.FiscalYearId, ct);
            return Results.Ok(new { accessToken = result.AccessToken, companyId = result.CompanyId, fiscalYearId = result.FiscalYearId });
        }).RequireAuthorization();

        return app;
    }
}

public sealed record LoginRequest(string Username, string Password);
public sealed record RefreshRequest(string RefreshToken);
public sealed record ContextRequest(Guid? CompanyId, Guid? FiscalYearId);
