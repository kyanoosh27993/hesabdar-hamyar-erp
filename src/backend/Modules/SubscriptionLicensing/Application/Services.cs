// حسابدار همیار ERP — Subscription & Licensing — Application (بند ۵؛ Q09 پیش‌فرض امن؛ تصمیم صاحب برنامه)
// EntitlementService: منبع واحد فعال‌سازی ماژول‌ها (اشتراک فعال ∪ لایسنس HMAC معتبر).
// LicenseService: راستی‌آزمایی فایل activation امضاشده با HMAC-SHA256 (Q09) + ضد clock-rollback (RSK-12).
using Hesabdar.Modules.Currency.Contracts;
using Hesabdar.Modules.SubscriptionLicensing.Contracts;
using Hesabdar.Modules.SubscriptionLicensing.Domain;
using Hesabdar.Modules.SubscriptionLicensing.Infrastructure;
using Hesabdar.SharedKernel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace Hesabdar.Modules.SubscriptionLicensing.Application;

public class EntitlementService(SubscriptionDbContext db, ILogger<EntitlementService> logger) : IEntitlementService
{
    public async Task<bool> HasModuleAsync(Guid tenantId, string moduleCode, CancellationToken ct = default)
    {
        if (ModuleKeys.CoreAlwaysOn.Contains(moduleCode)) return true;
        var now = DateTime.UtcNow;
        // طرح‌ها و لایسنس‌ها ابتدا ماده‌سازی می‌شوند (داده کوچک) — سازگار با همه providerها
        var planModules = (await db.Subscriptions
            .Where(s => s.TenantId == tenantId && s.Status == "Active" && s.EndDate >= DateOnly.FromDateTime(now))
            .Join(db.Plans, s => s.PlanId, p => p.Id, (s, p) => p)
            .ToListAsync(ct))
            .SelectMany(p => p.ModuleCodes)
            .ToList();
        if (planModules.Contains(moduleCode))
        {
            logger.LogDebug("ماژول {Module} برای تنانت {Tenant} از اشتراک فعال است", moduleCode, tenantId);
            return true;
        }
        var licenseModules = (await db.LicenseActivations
            .Where(l => l.TenantId == tenantId
                && (l.Status == "Active" || l.Status == "Grace")
                && (l.ExpiresAt == null || l.ExpiresAt >= now))
            .ToListAsync(ct))
            .SelectMany(l => l.ModuleCodes)
            .ToList();
        var allowed = licenseModules.Contains(moduleCode);
        if (!allowed) logger.LogInformation("ماژول {Module} برای تنانت {Tenant} فعال نیست — عملیات مصرف‌کننده رد می‌شود (Entitlement)", moduleCode, tenantId);
        return allowed;
    }

    public async Task<IReadOnlyList<string>> ActiveModulesAsync(Guid tenantId, CancellationToken ct = default)
    {
        var now = DateTime.UtcNow;
        var planModules = (await db.Subscriptions
            .Where(s => s.TenantId == tenantId && s.Status == "Active" && s.EndDate >= DateOnly.FromDateTime(now))
            .Join(db.Plans, s => s.PlanId, p => p.Id, (s, p) => p)
            .ToListAsync(ct))
            .SelectMany(p => p.ModuleCodes)
            .ToList();
        var licenseModules = (await db.LicenseActivations
            .Where(l => l.TenantId == tenantId
                && (l.Status == "Active" || l.Status == "Grace")
                && (l.ExpiresAt == null || l.ExpiresAt >= now))
            .ToListAsync(ct))
            .SelectMany(l => l.ModuleCodes)
            .ToList();
        return ModuleKeys.CoreAlwaysOn.Union(planModules).Union(licenseModules).Distinct().ToList();
    }

    public Task<int?> MaxCompaniesAsync(Guid tenantId, CancellationToken ct = default) =>
        db.Subscriptions
            .Where(s => s.TenantId == tenantId && s.Status == "Active")
            .Join(db.Plans, s => s.PlanId, p => p.Id, (s, p) => p.MaxCompanies)
            .FirstOrDefaultAsync(ct);
}

/// <summary>پیاده‌سازی ICompanyDirectory — بدون افشای schema subscription به ماژول دیگر (گارد G4)</summary>
public class CompanyDirectory(SubscriptionDbContext db) : ICompanyDirectory
{
    public Task<bool> ExistsAsync(Guid tenantId, Guid companyId, CancellationToken ct = default) =>
        db.Companies.AnyAsync(c => c.TenantId == tenantId && c.Id == companyId && c.IsActive, ct);

    public Task<int> CountAsync(Guid tenantId, CancellationToken ct = default) =>
        db.Companies.CountAsync(c => c.TenantId == tenantId && c.IsActive, ct);
}

/// <summary>
/// سرویس شرکت‌ها — تعریف شرکت با انتخاب واحد پول (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۷ — ADR-022) و
/// گیت لایسنس «قابلیت چند شرکتی»: بدون خرید ماژول multi_company فقط یک شرکت مجاز است.
/// </summary>
public class CompanyService(
    SubscriptionDbContext db,
    IEntitlementService entitlement,
    ICurrencySettings currency,
    ITenantContext ctx,
    IAuditWriter audit,
    ILogger<CompanyService> logger)
{
    public const string FormNo = FormRegistry.CompaniesPage;

    public async Task<Company> CreateAsync(CreateCompanyInput input, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var count = await db.Companies.CountAsync(c => c.TenantId == tenantId && c.IsActive, ct);
        if (count >= 1 && !await entitlement.HasModuleAsync(tenantId, ModuleKeys.MultiCompany, ct))
            throw new BusinessRuleException("ERR-422-MODULE-NOT-LICENSED",
                "قابلیت چند شرکتی خریداری نشده است — تعریف شرکت دوم نیازمند خرید ماژول «چند شرکتی» است");
        var planMax = await entitlement.MaxCompaniesAsync(tenantId, ct);
        if (planMax is > 0 && count >= planMax)
            throw new BusinessRuleException("ERR-422-PLAN-LIMIT",
                $"سقف شرکت‌های طرح اشتراک پر شده است (سقف: {planMax})");

        var code = input.CompanyCode.Trim();
        if (code.Length == 0) throw new BusinessRuleException("ERR-422-CODE", "کد شرکت الزامی است");
        if (await db.Companies.AnyAsync(c => c.TenantId == tenantId && c.CompanyCode == code, ct))
            throw new BusinessRuleException("ERR-422-CODE-DUP", "شرکتی با این کد قبلاً ثبت شده است");

        var company = new Company
        {
            TenantId = tenantId,
            CompanyCode = code,
            Title = input.Title.Trim(),
            LegalName = input.LegalName,
            NationalId = input.NationalId,
            EconomicCode = input.EconomicCode,
            Address = input.Address,
            City = input.City,
            Phone = input.Phone,
            Email = input.Email,
            CreatedBy = ctx.UserId!.Value,
        };
        db.Companies.Add(company);
        await db.SaveChangesAsync(ct);

        // واحد پول انتخابی کاربر — در همان نقطه تعریف شرکت (ADR-022؛ مالک داده: ماژول Currency)
        await currency.SetUnitAsync(company.Id, input.CurrencyUnit, ct);

        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormNo, "company.create",
            "company", company.Id.ToString(), null, new { company.CompanyCode, company.Title, unit = input.CurrencyUnit },
            ctx.TraceId, null,
            $"شرکت «{company.Title}» با کد {company.CompanyCode} و واحد پول {(input.CurrencyUnit == "IRR" ? "ریال" : "تومان")} تعریف شد"), ct);
        logger.LogInformation("شرکت {Code} برای تنانت {Tenant} ایجاد شد", company.CompanyCode, tenantId);
        return company;
    }

    public async Task UpdateAsync(Guid id, UpdateCompanyInput input, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var company = await db.Companies.FirstOrDefaultAsync(c => c.TenantId == tenantId && c.Id == id, ct)
            ?? throw new NotFoundException();
        var before = new { company.Title, company.NationalId, company.EconomicCode, company.Address, company.City, company.Phone, company.Email };
        company.Title = input.Title?.Trim() ?? company.Title;
        company.NationalId = input.NationalId ?? company.NationalId;
        company.EconomicCode = input.EconomicCode ?? company.EconomicCode;
        company.Address = input.Address ?? company.Address;
        company.City = input.City ?? company.City;
        company.Phone = input.Phone ?? company.Phone;
        company.Email = input.Email ?? company.Email;
        company.UpdatedAt = DateTime.UtcNow;
        company.UpdatedBy = ctx.UserId;
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormNo, "company.update",
            "company", id.ToString(), before, new { company.Title, company.NationalId, company.EconomicCode, company.Address, company.City, company.Phone, company.Email },
            ctx.TraceId, null, $"اطلاعات شرکت «{company.Title}» ویرایش شد"), ct);
    }

    public async Task<IReadOnlyList<Company>> ListAsync(CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        return await db.Companies.Where(c => c.TenantId == tenantId && c.IsActive)
            .OrderBy(c => c.CompanyCode).ToListAsync(ct);
    }
}

public record CreateCompanyInput(
    string CompanyCode, string Title, string CurrencyUnit,
    string? LegalName, string? NationalId, string? EconomicCode,
    string? Address, string? City, string? Phone, string? Email);

public record UpdateCompanyInput(
    string? Title, string? NationalId, string? EconomicCode,
    string? Address, string? City, string? Phone, string? Email);

/// <summary>
/// سرویس لایسنس آفلاین — راستی‌آزمایی فایل activation امضاشده HMAC-SHA256 (Q09 پیش‌فرض امن).
/// ساختار فایل (JSON): { "serial": "...", "modules": ["multi_company", ...], "expiresAt": null | ISO, "issuedAt": ISO, "signature": base64 }
/// امضا روی رشته canonical «serial|modules(مرتب‌شده و با کاما)|issuedAt|expiresAt» با کلید HMAC پیکربندی.
/// ضد clock-rollback (RSK-12): max_seen_time فقط صعودی؛ رکورد قبلی همان serial باطل می‌شود.
/// </summary>
public class LicenseService(SubscriptionDbContext db, ITenantContext ctx, IAuditWriter audit)
{
    public const string FormNo = FormRegistry.LicensePage;

    public async Task<LicenseActivation> ActivateAsync(string payloadJson, string hmacKey, CancellationToken ct)
    {
        var tenantId = ctx.RequireTenant();
        var parsed = ParseLicense(payloadJson);
        var canonical = Canonical(parsed.Serial, parsed.Modules, parsed.IssuedAt, parsed.ExpiresAt);
        var expected = ComputeHmac(canonical, hmacKey);
        if (!string.Equals(parsed.Signature, expected, StringComparison.OrdinalIgnoreCase))
            throw new BusinessRuleException("ERR-422-LICENSE-SIGN",
                "امضای فایل لایسنس معتبر نیست — لایسنس رد شد");

        var now = DateTime.UtcNow;
        var previous = await db.LicenseActivations
            .Where(l => l.TenantId == tenantId && l.LicenseSerial == parsed.Serial && l.Status == "Active")
            .ToListAsync(ct);
        foreach (var prev in previous)
        {
            prev.Status = "Revoked";
            prev.LastVerifiedAt = now;
        }

        // ضد clock-rollback (RSK-12): ساعت دیده‌شده در سطح تنانت فقط صعودی است؛
        // نخستین فعال‌سازی هر تنانت با زمان صدور خودش مبنا می‌شود (لایسنس قانونی صادرشده در گذشته مجاز است).
        var tenantMaxSeen = await db.LicenseActivations
            .Where(l => l.TenantId == tenantId)
            .ToListAsync(ct);
        var maxSeen = tenantMaxSeen.Count > 0
            ? tenantMaxSeen.Max(l => l.MaxSeenTime ?? l.IssuedAt)
            : parsed.IssuedAt;
        if (parsed.IssuedAt < maxSeen.AddMinutes(-5))
            throw new BusinessRuleException("ERR-422-LICENSE-CLOCK",
                "زمان صدور لایسنس از آخرین زمان ثبت‌شده سیستم عقب‌تر است — احتمال تغییر ساعت سیستم؛ لایسنس رد شد (RSK-12)");

        var activation = new LicenseActivation
        {
            TenantId = tenantId,
            LicenseSerial = parsed.Serial,
            LicenseKeyHash = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(parsed.Signature))),
            ModuleCodes = parsed.Modules,
            IssuedAt = parsed.IssuedAt,
            ExpiresAt = parsed.ExpiresAt,
            GraceUntil = parsed.ExpiresAt?.AddDays(30),
            Status = "Active",
            MaxSeenTime = new[] { DateTime.UtcNow, maxSeen, parsed.ExpiresAt ?? DateTime.MinValue }.Max(),
            LastVerifiedAt = now,
        };
        db.LicenseActivations.Add(activation);
        await db.SaveChangesAsync(ct);
        await audit.WriteAsync(new AuditEventWrite(
            tenantId, ctx.UserId, ctx.RemoteIp, FormNo, "license.activate",
            "license_activation", activation.Id.ToString(), null,
            new { serial = parsed.Serial, modules = parsed.Modules, expiresAt = parsed.ExpiresAt },
            ctx.TraceId, null,
            $"لایسنس با سریال «{parsed.Serial}» و {parsed.Modules.Length} ماژول فعال‌سازی شد"), ct);
        return activation;
    }

    public async Task<object> StatusAsync(Guid tenantId, CancellationToken ct)
    {
        var active = await db.LicenseActivations
            .Where(l => l.TenantId == tenantId && l.Status != "Revoked")
            .OrderByDescending(l => l.IssuedAt).FirstOrDefaultAsync(ct);
        var now = DateTime.UtcNow;
        if (active is not null)
        {
            if (active.ExpiresAt is { } exp && exp < now && active.GraceUntil is { } grace && grace >= now)
                active.Status = "Grace";
            else if (active.ExpiresAt is { } exp2 && exp2 < now && (active.GraceUntil == null || active.GraceUntil < now))
                active.Status = "ReadOnly";
        }
        await db.SaveChangesAsync(ct);
        var companies = await db.Companies.CountAsync(c => c.TenantId == tenantId && c.IsActive, ct);
        return new
        {
            serial = active?.LicenseSerial,
            modules = active?.ModuleCodes ?? [],
            status = active?.Status ?? "None",
            expiresAt = active?.ExpiresAt,
            graceUntil = active?.GraceUntil,
            companyCount = companies,
        };
    }

    public static string Canonical(string serial, string[] modules, DateTime issuedAt, DateTime? expiresAt) =>
        $"{serial}|{string.Join(",", modules.OrderBy(m => m, StringComparer.Ordinal))}|{issuedAt:O}|{expiresAt?.ToString("O") ?? "-"}";

    public static string ComputeHmac(string canonical, string key)
    {
        using var h = new System.Security.Cryptography.HMACSHA256(System.Text.Encoding.UTF8.GetBytes(key));
        return Convert.ToHexString(h.ComputeHash(System.Text.Encoding.UTF8.GetBytes(canonical)));
    }

    public sealed record ParsedLicense(string Serial, string[] Modules, DateTime IssuedAt, DateTime? ExpiresAt, string Signature);

    public static ParsedLicense ParseLicense(string json)
    {
        System.Text.Json.JsonDocument doc;
        try { doc = System.Text.Json.JsonDocument.Parse(json); }
        catch (System.Text.Json.JsonException) { throw new BusinessRuleException("ERR-422-LICENSE-FORMAT", "قالب فایل لایسنس معتبر نیست"); }
        using var d = doc;
        var root = d.RootElement;
        var serial = root.TryGetProperty("serial", out var s) ? s.GetString() : null;
        var sig = root.TryGetProperty("signature", out var g) ? g.GetString() : null;
        if (string.IsNullOrWhiteSpace(serial) || string.IsNullOrWhiteSpace(sig))
            throw new BusinessRuleException("ERR-422-LICENSE-FORMAT", "شماره سریال یا امضای لایسنس یافت نشد");
        var modules = root.TryGetProperty("modules", out var m) && m.ValueKind == System.Text.Json.JsonValueKind.Array
            ? m.EnumerateArray().Select(x => x.GetString() ?? "").Where(x => x.Length > 0).ToArray()
            : [];
        var issuedAt = root.TryGetProperty("issuedAt", out var i) && DateTime.TryParse(i.GetString(), null, System.Globalization.DateTimeStyles.RoundtripKind, out var i2) ? i2 : DateTime.UtcNow;
        DateTime? expiresAt = null;
        if (root.TryGetProperty("expiresAt", out var e) && e.ValueKind == System.Text.Json.JsonValueKind.String && e.GetString() is { } es && DateTime.TryParse(es, null, System.Globalization.DateTimeStyles.RoundtripKind, out var e2))
            expiresAt = e2;
        return new ParsedLicense(serial, modules, issuedAt, expiresAt, sig);
    }
}
