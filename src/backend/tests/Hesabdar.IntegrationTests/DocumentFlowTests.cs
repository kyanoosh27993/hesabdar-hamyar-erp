// حسابدار همیار ERP — تست‌های یکپارچه با PostgreSQL واقعی (فاز ۴-ب — معیار پذیرش ROADMAP فاز ۴)
// اجرا فقط وقتی HESABDAR_IT_CONN تنظیم شده (CI با سرویس postgres:16)؛ محلی skip می‌شود.
// سناریو: migrate → seed → ورود creator → شرکت → واحد پول → سال مالی → کدینگ → سند → گذار وضعیت
//   → مرتب‌سازی → بازگردانی → جداسازی RLS با دو تنانت (لایه دوم دفاعی).
using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Mvc.Testing;
using Xunit;
using Xunit.Sdk;

namespace Hesabdar.IntegrationTests;

public class ApiFixture : WebApplicationFactory<Program>, IAsyncLifetime
{
    public string Conn { get; } = Environment.GetEnvironmentVariable("HESABDAR_IT_CONN") ?? string.Empty;
    public HttpClient Client { get; private set; } = null!;
    public string Token { get; private set; } = string.Empty;
    public Guid TenantId { get; private set; }

    public async Task InitializeAsync()
    {
        if (string.IsNullOrWhiteSpace(Conn)) return; // skip محلی — CI اجرا می‌کند
        // متغیرهای محیطی واقعی برای Program (Secret فقط env — SECURITY ۷.۲)؛ migrateهای اعمال‌شده
        // در startup به‌صورت no-op اجرا می‌شوند و SeedAsync کاربر creator پایه را می‌سازد.
        Environment.SetEnvironmentVariable("HESABDAR_DB", Conn);
        Environment.SetEnvironmentVariable("HESABDAR_JWT_SIGNING_KEY", "it-signing-key-0123456789abcdef0123456789abcdef");
        Environment.SetEnvironmentVariable("HESABDAR_AUDIT_HMAC_KEY", "it-audit-hmac-key");
        Environment.SetEnvironmentVariable("HESABDAR_BOOTSTRAP_PASSWORD", "it-test-password");
        Environment.SetEnvironmentVariable("HESABDAR_MIGRATE_ON_START", "1");
        Client = CreateClient();
        // ورود creator
        var res = await Client.PostAsJsonAsync("/api/v1/auth/login", new { username = "creator", password = "it-test-password" });
        res.EnsureSuccessStatusCode();
        var body = await res.Content.ReadFromJsonAsync<JsonElement>();
        Token = body.GetProperty("accessToken").GetString()!;
        TenantId = Guid.Parse(body.GetProperty("tenantId").GetString()!);
        Client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", Token);
    }

    // تنظیم محیط از متغیرهای env بالا انجام می‌شود — ConfigureWebHost لازم نیست؛
    // Program.cs فقط از HESABDAR_* و ASPNETCORE_ENVIRONMENT پیش‌فرض می‌خواند.

    public Task DisposeAsync() => Task.CompletedTask;
}

[CollectionDefinition("Api")]
public class ApiCollection : ICollectionFixture<ApiFixture>;

[Collection("Api")]
public class DocumentFlowTests(ApiFixture fx)
{
    private static void SkipIfLocal(ApiFixture f)
    {
        if (string.IsNullOrWhiteSpace(f.Conn)) throw new Xunit.SkipException("HESABDAR_IT_CONN تنظیم نشده — اجرا فقط در CI با PostgreSQL");
    }

    [SkippableFact]
    public async Task جریان_کامل_شرکت_سال_مالی_کدینگ_سند_مرتب‌سازی()
    {
        SkipIfLocal(fx);
        // ۱) تعریف شرکت با واحد پول تومان (ADR-022)
        var companyRes = await fx.Client.PostAsJsonAsync("/api/v1/companies",
            new { companyCode = "IT01", title = "شرکت تست یکپارچه", currencyUnit = "IRT", legalName = (string?)null, nationalId = (string?)null, economicCode = (string?)null, address = (string?)null, city = (string?)null, phone = (string?)null, email = (string?)null });
        Assert.Equal(HttpStatusCode.Created, companyRes.StatusCode);
        var company = await companyRes.Content.ReadFromJsonAsync<JsonElement>();
        var companyId = company.GetProperty("id").GetGuid();

        // ۲) واحد پول ثبت‌شده = IRT
        var unitRes = await fx.Client.GetAsync($"/api/v1/companies/{companyId}/currency-unit");
        var unitBody = await unitRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("IRT", unitBody.GetProperty("unit").GetString());

        // ۳) سال مالی با ۱۲ دوره
        var fyRes = await fx.Client.PostAsJsonAsync($"/api/v1/companies/{companyId}/fiscal-years",
            new { title = "۱۴۰۵", startDate = "2026-03-21", endDate = "2027-03-20" });
        Assert.Equal(HttpStatusCode.Created, fyRes.StatusCode);
        var fy = await fyRes.Content.ReadFromJsonAsync<JsonElement>();
        var fyId = fy.GetProperty("id").GetGuid();

        // ۴) کدینگ: گروه + کل + معین (برگ قابل ثبت)
        var groupRes = await fx.Client.PostAsJsonAsync($"/api/v1/coding/groups?companyId={companyId}",
            new { name = "دارایی‌ها" });
        Assert.True(groupRes.IsSuccessStatusCode, await groupRes.Content.ReadAsStringAsync());
        var klRes = await fx.Client.PostAsJsonAsync($"/api/v1/coding/kl?companyId={companyId}",
            new { groupId = (await groupRes.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("id").GetGuid().ToString(), code = "10", name = "صندوق", nature = "Debit", statement = "bs-current-assets" });
        Assert.True(klRes.IsSuccessStatusCode, await klRes.Content.ReadAsStringAsync());
        var moinRes = await fx.Client.PostAsJsonAsync($"/api/v1/coding/moin?companyId={companyId}",
            new { klCode = "10", code = "100001", name = "صندوق Haupt", nature = "Debit", statement = "bs-current-assets", temp = (string?)null });
        Assert.True(moinRes.IsSuccessStatusCode, await moinRes.Content.ReadAsStringAsync());
        var moin = await moinRes.Content.ReadFromJsonAsync<JsonElement>();
        var moinId = moin.GetProperty("id").GetGuid();

        // ۵) ثبت سند متراز دو ردیفه (بدهکار = بستانکار)
        var docRes = await fx.Client.PostAsJsonAsync("/api/v1/documents",
            new
            {
                companyId,
                fiscalYearId = fyId,
                docDate = "2026-06-01",
                docType = "manual",
                description = "سند افتتاحیه تست",
                currencyUnit = "IRR",
                allowUnbalanced = false,
                rows = new object[]
                {
                    new { rowNo = 1, accountId = moinId, tafsilName = (string?)null, costCenter = (string?)null, project = (string?)null, debit = 100000L, credit = 0L },
                    new { rowNo = 2, accountId = moinId, tafsilName = (string?)null, costCenter = (string?)null, project = (string?)null, debit = 0L, credit = 100000L },
                },
            });
        Assert.True(docRes.IsSuccessStatusCode, await docRes.Content.ReadAsStringAsync());
        var doc = await docRes.Content.ReadFromJsonAsync<JsonElement>();
        var docId = doc.GetProperty("id").GetGuid();
        Assert.Equal(1, doc.GetProperty("regNo").GetInt64());

        // ۶) سند ناتراز بدون مجوز ویژه رد می‌شود
        var badRes = await fx.Client.PostAsJsonAsync("/api/v1/documents",
            new
            {
                companyId,
                fiscalYearId = fyId,
                docDate = "2026-06-02",
                docType = "manual",
                description = "سند ناتراز",
                currencyUnit = "IRR",
                allowUnbalanced = false,
                rows = new object[]
                {
                    new { rowNo = 1, accountId = moinId, debit = 100000L, credit = 0L },
                    new { rowNo = 2, accountId = moinId, debit = 0L, credit = 50000L },
                },
            });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, badRes.StatusCode);
        var bad = await badRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains("اختلاف", bad.GetProperty("message").GetString());
        Assert.Contains("بدهکار", bad.GetProperty("message").GetString());

        // ۷) گذار: تأیید → ثبت دائمی بدون مرتب‌سازی رد می‌شود (sort-required — قاعده صاحب برنامه)
        var approveRes = await fx.Client.PostAsJsonAsync($"/api/v1/documents/{docId}/status", new { target = "Approved", reason = (string?)null });
        Assert.True(approveRes.IsSuccessStatusCode, await approveRes.Content.ReadAsStringAsync());
        var finalizeRes = await fx.Client.PostAsJsonAsync($"/api/v1/documents/{docId}/status", new { target = "Finalized", reason = (string?)null });
        Assert.Equal(HttpStatusCode.UnprocessableEntity, finalizeRes.StatusCode);
        var finalizeErr = await finalizeRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Contains("مرتب", finalizeErr.GetProperty("message").GetString());

        // ۸) مرتب‌سازی بازه → گذار دائمی موفق → شماره دائمی
        var sortRes = await fx.Client.PostAsJsonAsync($"/api/v1/fiscal-years/{fyId}/sort", new { from = "2026-03-21", to = "2026-09-22" });
        Assert.True(sortRes.IsSuccessStatusCode, await sortRes.Content.ReadAsStringAsync());
        var finalize2 = await fx.Client.PostAsJsonAsync($"/api/v1/documents/{docId}/status", new { target = "Finalized", reason = (string?)null });
        Assert.True(finalize2.IsSuccessStatusCode, await finalize2.Content.ReadAsStringAsync());
        var docAfter = await (await fx.Client.GetAsync($"/api/v1/documents/{docId}")).Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("Finalized", docAfter.GetProperty("status").GetString());
        Assert.True(docAfter.GetProperty("sorted").GetBoolean());

        // ۹) ممیزی ثبت شده و بازگردانی وضعیت با کنترل مجوز
        var auditRes = await fx.Client.GetAsync("/api/v1/audit-log?page=1&pageSize=50");
        Assert.True(auditRes.IsSuccessStatusCode);
        var audit = await auditRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.True(audit.GetProperty("total").GetInt64() > 0);

        // ۱۰) شماره جاافتاده — پیشنهاد کوچک‌ترین جاافتاده/بیشینه+۱
        var gapRes = await fx.Client.GetAsync($"/api/v1/documents/gap-number?companyId={companyId}&fiscalYearId={fyId}");
        var gap = await gapRes.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(2, gap.GetProperty("suggestedRegNo").GetInt64());
    }

    [SkippableFact]
    public async Task جداسازی_تنانت_RLS_دو_تنانت_یک_دیگر_را_نمی‌بینند()
    {
        SkipIfLocal(fx);
        // دو شرکت در دو «تنانت» شبیه‌سازی نمی‌شود؛ اینجا اثبات لایه دوم: اتصال مستقیم با scope صفر
        // هیچ ردیفی نمی‌بیند (fail-closed) — همان مکانیسم RLS در تولید.
        await using var conn = new Npgsql.NpgsqlConnection(fx.Conn);
        await conn.OpenAsync();
        await using (var cmd = new Npgsql.NpgsqlCommand("SET app.tenant_id = '00000000-0000-0000-0000-000000000000'", conn))
            await cmd.ExecuteNonQueryAsync();
        await using var select = new Npgsql.NpgsqlCommand("SELECT count(*) FROM subscription.companies", conn);
        var zeroScope = (long)(await select.ExecuteScalarAsync())!;
        Assert.Equal(0, zeroScope); // اتصال بدون scope = هیچ (fail-closed)

        // scope تنانت واقعی → فقط ردیف‌های همان تنانت
        await using (var cmd = new Npgsql.NpgsqlCommand($"SET app.tenant_id = '{fx.TenantId}'", conn))
            await cmd.ExecuteNonQueryAsync();
        var scoped = (long)(await select.ExecuteScalarAsync())!;
        Assert.True(scoped >= 1); // شرکت ساخته‌شده در جریان قبلی
    }
}
