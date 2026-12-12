// حسابدار همیار ERP — Api.Host — ترکیب‌کننده ماژول‌ها (Presentation ترکیبی — ARCHITECTURE بخش ۸)
// JWT + Rate Limit + ProblemDetails یکنواخت + Serilog + seed پایه + Swagger.
// قواعد امنیتی: Secret فقط از env (SECURITY ۷.۲)؛ deny-by-default؛ fail-closed برای scope تنانت.
using System.Text;
using Hesabdar.Modules.Currency.Contracts;
using Hesabdar.Modules.Currency.Infrastructure;
using Hesabdar.Modules.DocumentJournal.Application;
using Hesabdar.Modules.DocumentJournal.Infrastructure;
using Hesabdar.Modules.DocumentJournal.Presentation;
using Hesabdar.Modules.FiscalCalendar.Contracts;
using Hesabdar.Modules.FiscalCalendar.Infrastructure;
using Hesabdar.Modules.IdentityAccess.Application;
using Hesabdar.Modules.IdentityAccess.Contracts;
using Hesabdar.Modules.IdentityAccess.Infrastructure;
using Hesabdar.Modules.IdentityAccess.Presentation;
using Hesabdar.Modules.SubscriptionLicensing.Application;
using Hesabdar.Modules.SubscriptionLicensing.Contracts;
using Hesabdar.Modules.SubscriptionLicensing.Infrastructure;
using Hesabdar.Modules.SubscriptionLicensing.Presentation;
using Hesabdar.SharedKernel;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Diagnostics;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using Serilog;

var builder = WebApplication.CreateBuilder(args);

// ---------- Serilog (ADR-011 — Structured Logging با sink فایل پایه برای آفلاین واقعی) ----------
builder.Host.UseSerilog((ctx, cfg) => cfg
    .Enrich.FromLogContext()
    .WriteTo.Console()
    .WriteTo.File(Path.Combine(ctx.Configuration["Serilog:LogPath"] ?? "logs", "hesabdar-.log"),
        rollingInterval: RollingInterval.Day, retainedFileCountLimit: 30));

// ---------- Contextها (Multi-Tenant: shared-schema + tenant_id + RLS — ADR-004) ----------
// هر اتصال با TenantScopeConnectionInterceptor به scope نشست مقید می‌شود (لایه دوم دفاعی RLS).
var connectionString = Environment.GetEnvironmentVariable("HESABDAR_DB")
    ?? builder.Configuration.GetConnectionString("Default")
    ?? "Host=localhost;Database=hesabdar;Username=postgres;Password=postgres";
static Action<IServiceProvider, DbContextOptionsBuilder> Pg(string cs) => (sp, o) => o.UseNpgsql(cs).UseSnakeCaseNamingConvention()
    .AddInterceptors(new TenantScopeConnectionInterceptor(sp.GetRequiredService<ITenantContext>()));
builder.Services.AddDbContext<IdentityDbContext>(Pg(connectionString));
builder.Services.AddDbContext<SubscriptionDbContext>(Pg(connectionString));
builder.Services.AddDbContext<FiscalCalendarDbContext>(Pg(connectionString));
builder.Services.AddDbContext<CurrencyDbContext>(Pg(connectionString));
builder.Services.AddDbContext<LedgerDbContext>(Pg(connectionString));

// ---------- Context عرضی (scope عملیاتی) + قراردادها ----------
builder.Services.AddScoped<ITenantContext, SessionTenantContext>();
builder.Services.AddScoped<IAuditWriter, AuditWriter>();
builder.Services.AddScoped<IPermissionChecker, PermissionService>();
builder.Services.AddScoped<IEntitlementService, EntitlementService>();
builder.Services.AddScoped<ICompanyDirectory, CompanyDirectory>();
builder.Services.AddScoped<IFiscalPeriodService, FiscalPeriodService>();
builder.Services.AddScoped<ISortedRangeStore, FiscalYearService.SortedRangeStore>();
builder.Services.AddScoped<ICurrencySettings, CurrencySettingsService>();
builder.Services.AddScoped<IAuditLogReader, AuditLogReader>();

// ---------- سرویس‌های Application ----------
builder.Services.AddScoped<AuthService>();
builder.Services.AddScoped<PermissionService>();
builder.Services.AddScoped<CompanyService>();
builder.Services.AddScoped<LicenseService>();
builder.Services.AddScoped<FiscalYearService>();
builder.Services.AddScoped<IFiscalYearService, FiscalYearService>();
builder.Services.AddScoped<CodingService>();
builder.Services.AddScoped<DocumentService>();
builder.Services.AddScoped<RollbackService>();

// ---------- احراز هویت JWT (کوتاه‌عمر — SECURITY بخش ۳.۱) ----------
var jwtKey = Environment.GetEnvironmentVariable("HESABDAR_JWT_SIGNING_KEY")
    ?? (builder.Environment.IsDevelopment() ? "dev-only-signing-key-0123456789abcdef" : null)
    ?? throw new InvalidOperationException("HESABDAR_JWT_SIGNING_KEY تنظیم نشده است");
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(o =>
    {
        o.MapInboundClaims = false; // claims عیناً sub/sid/tid می‌مانند — middleware scope از همین کلیدها می‌خواند
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = "hesabdar-erp",
            ValidateAudience = true,
            ValidAudience = "hesabdar-erp-clients",
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateLifetime = true,
            ClockSkew = TimeSpan.FromSeconds(30),
        };
    });
builder.Services.AddAuthorization();
builder.Services.AddHttpContextAccessor();

// ---------- Rate Limit ورود (SEC-G08 — پارامترهای پیش‌فرض امن؛ تثبیت با ADR فاز ۴) ----------
builder.Services.AddRateLimiter(o =>
{
    o.RejectionStatusCode = 429;
    o.AddFixedWindowLimiter("login", f =>
    {
        f.Window = TimeSpan.FromMinutes(1);
        f.PermitLimit = 10;
        f.QueueLimit = 0;
    });
});

// ---------- ProblemDetails یکنواخت (API_CONTRACTS بخش ۲) + Swagger ----------
builder.Services.AddProblemDetails();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();
// قرارداد فرانت‌اند: وضعیت‌ها و ماهیت‌ها به‌صورت رشته («Draft»، «Debit»، …) — نه عدد
builder.Services.ConfigureHttpJsonOptions(o => o.SerializerOptions.Converters.Add(
    new System.Text.Json.Serialization.JsonStringEnumConverter()));

var app = builder.Build();

// ---------- ProblemDetails یکنواخت — کد خطای ساخت‌یافته بدون افشای جزئیات (بند ۴۱) ----------
app.UseExceptionHandler(errorApp => errorApp.Run(async httpContext =>
{
    var feature = httpContext.Features.Get<IExceptionHandlerFeature>();
    var (status, code, message) = feature?.Error switch
    {
        ForbiddenException f => (403, f.ErrorCode, f.Message),
        Microsoft.AspNetCore.Http.BadHttpRequestException => (400, "ERR-400-BAD-REQUEST", "درخواست نامعتبر است — پارامترهای الزامی ارسال نشده‌اند"),
        BusinessRuleException b => (422, b.Code, b.Message),
        ConcurrencyException => (409, "ERR-409-CONCURRENCY", "رکورد توسط کاربر دیگری تغییر کرده است؛ صفحه را بازخوانی کنید"),
        NotFoundException => (404, "ERR-404-NOT-FOUND", "رکورد موردنظر یافت نشد"),
        _ => (500, "ERR-500-INTERNAL", "خطای داخلی سرور — با شناسه پیگیری به پشتیبانی گزارش کنید"),
    };
    httpContext.Response.StatusCode = status;
    await httpContext.Response.WriteAsJsonAsync(new { code, message, traceId = httpContext.TraceIdentifier });
}));

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseSerilogRequestLogging();

// سرو رابط کاربری از پوشه wwwroot کنار فایل اجرایی — بسته نصبی فاز ۴-ب (EXE ویندوزی):
// اگر wwwroot موجود باشد، UI ساخته‌شده frontend مستقیماً از همین سرور سرو می‌شود (نصب تک‌موردی آفلاین).
var wwwroot = Path.Combine(app.Environment.ContentRootPath, "wwwroot");
if (Directory.Exists(wwwroot))
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
}

app.UseAuthentication();
app.UseAuthorization();
app.UseRateLimiter();

// ---------- scope تنانت از نشست سرور — سپس endpointها (deny-by-default) ----------
app.UseMiddleware<TenantContextMiddleware>();
app.MapIdentityEndpoints();
app.MapSubscriptionEndpoints();
app.MapDocumentJournalEndpoints();

// SPA fallback — مسیرهای سمت کلاینت به index.html برگردند (فقط وقتی UI کنار سرور توزیع شده)
if (Directory.Exists(wwwroot))
    app.MapFallbackToFile("index.html");

// ---------- Migration در آغاز (قابل خاموش‌کردن برای نصب دستی — Migration نسخه‌دار بند ۵۳) ----------
// پیش از مهاجرت: ساخت خودکار پایگاه‌داده در صورت نبود (۰.۶.۴) — بسته نصبی آفلاین دیگر به
// psql.exe/createdb.exe وابسته نیست (گزارش DIAG صاحب برنامه: این دو در pgsql\bin نصب او غایب بودند).
if (Environment.GetEnvironmentVariable("HESABDAR_MIGRATE_ON_START") == "1")
{
    await EnsureDatabaseAsync(connectionString);
    await MigrateAsync(app.Services);
    await SeedAsync(app.Services);
}

app.Run();

static async Task MigrateAsync(IServiceProvider sp)
{
    using var scope = sp.CreateScope();
    await scope.ServiceProvider.GetRequiredService<IdentityDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<SubscriptionDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<FiscalCalendarDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<CurrencyDbContext>().Database.MigrateAsync();
    await scope.ServiceProvider.GetRequiredService<LedgerDbContext>().Database.MigrateAsync();
}

/// <summary>
/// ساخت خودکار پایگاه‌داده برنامه در صورت نبود (۰.۶.۴) — از اتصال به پایگاه‌داده پیش‌فرض postgres.
/// ریشه: بسته نصبی ویندوزی کاربر psql.exe/createdb.exe را نداشت و START.bat در مرحله 1/3 بی‌صدا
/// می‌مانست (خطای فرمان با 2>nul پنهان می‌شد). از این پس برنامه خودش پایگاه‌داده را می‌سازد
/// و بسته آفلاین حتی بدون psql.exe کار می‌کند. CREATE DATABASE خارج از تراکنش اجرا می‌شود.
/// </summary>
static async Task EnsureDatabaseAsync(string connectionString)
{
    var name = new Npgsql.NpgsqlConnectionStringBuilder(connectionString).Database ?? "hesabdar";
    var b = new Npgsql.NpgsqlConnectionStringBuilder(connectionString) { Database = "postgres", Pooling = false };
    try
    {
        using var conn = new Npgsql.NpgsqlConnection(b.ConnectionString);
        await conn.OpenAsync();
        using (var exists = conn.CreateCommand())
        {
            exists.CommandText = "SELECT 1 FROM pg_database WHERE datname = @name";
            exists.Parameters.AddWithValue("name", name);
            if (await exists.ExecuteScalarAsync() is not null) return; // از قبل هست — کاری نکن
        }
        using (var create = conn.CreateCommand())
        {
            create.CommandText = $"CREATE DATABASE \"{name}\"";
            await create.ExecuteNonQueryAsync();
        }
        Console.WriteLine($"[hesabdar] database '{name}' was missing - created automatically.");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[hesabdar] ERROR: cannot check/create database '{name}': {ex.Message}");
        throw;
    }
}

/// <summary>
/// Seed پایه — «نصب پایه خالی» (DATABASE_DICTIONARY): فقط tenant پیش‌فرض On-Premise (ADR-004 بند ۳)،
/// ادمین سیستم با رمز از env (قانون ۱۴ — creator/manager همه دسترسی‌ها) و نقش‌های سیستمی؛
/// هیچ داده نمونه مالی و هیچ قیمتی seed نمی‌شود (DEC-10).
/// </summary>
static async Task SeedAsync(IServiceProvider sp)
{
    using var scope = sp.CreateScope();
    var identity = scope.ServiceProvider.GetRequiredService<IdentityDbContext>();
    var subscription = scope.ServiceProvider.GetRequiredService<SubscriptionDbContext>();

    var password = Environment.GetEnvironmentVariable("HESABDAR_BOOTSTRAP_PASSWORD")
        ?? throw new InvalidOperationException("HESABDAR_BOOTSTRAP_PASSWORD تنظیم نشده است (رمز اولیه ادمین نباید در سورس باشد)");

    var tenant = await subscription.Tenants.FirstOrDefaultAsync(t => t.Slug == "default");
    if (tenant is null)
    {
        tenant = new Hesabdar.Modules.SubscriptionLicensing.Domain.Tenant { Name = "نصب پیش‌فرض", Slug = "default", DeploymentMode = "on_premise" };
        subscription.Tenants.Add(tenant);
        await subscription.SaveChangesAsync();
    }

    if (!await identity.Roles.AnyAsync(r => r.TenantId == tenant.Id && r.Code == "creator"))
    {
        identity.Roles.Add(new Hesabdar.Modules.IdentityAccess.Domain.Role { TenantId = tenant.Id, Code = "creator", Title = "سازنده", IsSystem = true });
        identity.Roles.Add(new Hesabdar.Modules.IdentityAccess.Domain.Role { TenantId = tenant.Id, Code = "manager", Title = "مدیر", IsSystem = true });
        await identity.SaveChangesAsync();
    }

    if (!await identity.Users.AnyAsync(u => u.TenantId == tenant.Id && u.Username == "creator"))
    {
        // مرجع اشیاء تازه‌ساخته نگه داشته می‌شود — پرس‌وجوی DB پیش از SaveChanges کاربر تازه را نمی‌بیند
        var creatorUser = new Hesabdar.Modules.IdentityAccess.Domain.User
        {
            TenantId = tenant.Id,
            Username = "creator",
            PasswordHash = PasswordHasher.Hash(password),
            DisplayName = "کاربر سازنده",
            MustChangePassword = true,
        };
        identity.Users.Add(creatorUser);
        var creatorRole = await identity.Roles.FirstAsync(r => r.TenantId == tenant.Id && r.Code == "creator");
        identity.UserRoles.Add(new Hesabdar.Modules.IdentityAccess.Domain.UserRole { UserId = creatorUser.Id, RoleId = creatorRole.Id, TenantId = tenant.Id });
        await identity.SaveChangesAsync();
    }
}

/// <summary>
/// TenantContext — scope عملیاتی درخواست از نشست سرور (SECURITY بخش ۳.۱ و ۵)؛
/// نبود نشست معتبر برای endpointهای محافظت‌شده = fail-closed.
/// </summary>
public sealed class SessionTenantContext : ITenantContext
{
    public Guid? TenantId { get; private set; }
    public Guid? CompanyId { get; private set; }
    public Guid? FiscalYearId { get; private set; }
    public Guid? UserId { get; private set; }
    public Guid? SessionId { get; private set; }
    public string? UserName { get; private set; }
    public bool IsSystemAdmin { get; private set; }
    public string TraceId { get; private set; } = string.Empty;
    public string? RemoteIp { get; private set; }

    public void Set(Guid tenantId, Guid? companyId, Guid? fiscalYearId, Guid userId, string userName, bool isSystemAdmin, string? remoteIp, Guid? sessionId = null)
    {
        TenantId = tenantId;
        CompanyId = companyId;
        FiscalYearId = fiscalYearId;
        UserId = userId;
        UserName = userName;
        IsSystemAdmin = isSystemAdmin;
        RemoteIp = remoteIp;
        SessionId = sessionId;
    }

    public Guid RequireTenant() => TenantId
        ?? throw new BusinessRuleException("ERR-401-SCOPE", "نشست معتبر با scope تنانت یافت نشد — عملیات رد شد (fail-closed)");

    public void SetTrace(string traceId, string? remoteIp)
    {
        TraceId = traceId;
        RemoteIp = remoteIp;
    }
}

/// <summary>پر کردن scope از JWT در ابتدای هر درخواست احرازشده</summary>
public sealed class TenantContextMiddleware(RequestDelegate next)
{
    public async Task InvokeAsync(HttpContext http, ITenantContext ctx, IdentityDbContext db)
    {
        ctx.SetTrace(http.TraceIdentifier, http.Connection.RemoteIpAddress?.ToString());
        if (http.User.Identity?.IsAuthenticated == true)
        {
            var userId = Guid.TryParse(http.User.FindFirst("sub")?.Value, out var u) ? u : Guid.Empty;
            var sessionId = Guid.TryParse(http.User.FindFirst("sid")?.Value, out var s) ? s : Guid.Empty;
            var tenantId = Guid.TryParse(http.User.FindFirst("tid")?.Value, out var t) ? t : Guid.Empty;
            if (userId != Guid.Empty && tenantId != Guid.Empty && sessionId != Guid.Empty)
            {
                var session = await db.Sessions.AsNoTracking().FirstOrDefaultAsync(x => x.Id == sessionId && x.UserId == userId && x.IsActive);
                if (session is not null)
                {
                    var user = await db.Users.AsNoTracking().FirstAsync(x => x.Id == userId);
                    var isAdmin = user.IsPlatformAdmin
                        || await db.UserRoles.Where(ur => ur.UserId == userId)
                            .Join(db.Roles, ur => ur.RoleId, r => r.Id, (ur, r) => r.Code)
                            .AnyAsync(code => code == "creator" || code == "manager");
                    ctx.Set(tenantId, session.CompanyId, session.FiscalYearId, userId, user.DisplayName, isAdmin,
                        http.Connection.RemoteIpAddress?.ToString(), session.Id);
                }
            }
        }
        await next(http);
    }
}

// قابل‌دسترس برای WebApplicationFactory در تست‌های یکپارچه (Microsoft.AspNetCore.Mvc.Testing)
public partial class Program;
