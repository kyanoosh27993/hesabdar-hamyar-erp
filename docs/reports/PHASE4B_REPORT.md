# PHASE4B_REPORT — گزارش پذیرش فاز ۴-ب: Backend واقعی + PostgreSQL + اتصال کدینگ

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | گزارش پذیرش فاز ۴-ب — مبنای دستور «دستور شروع فاز ۴-ب — توسعه واقعی Backend» |
| نسخه محصول در این گزارش | 0.6.1 |
| تاریخ | ۱۴۰۵/۰۹/۱۷ |
| معیار پذیرش ROADMAP فاز ۴ | «Build، Migration، اجرا، ورود کاربر و تست امنیت اولیه در CI موفق» — **کامل و سبز** |
| مرجع قراردادها | [API_CONTRACTS بخش ۷.۵/۷.۶](../phase2/API_CONTRACTS.md) · [SECURITY_ARCHITECTURE](../phase2/SECURITY_ARCHITECTURE.md) · [ADR-022](../phase2/decisions/ADR-022.md) · [ADR-023](../phase2/decisions/ADR-023.md) · RULES نسخه ۲ |

> قاعده گزارش: هر ادعا فقط با شاهد اجرای واقعی (کامیت، اجرای CI یا اجرای محلی مستندشده) ثبت می‌شود؛ هیچ قابلیت Mock به‌عنوان قابلیت واقعی معرفی نشده است (بند «هیچ قابلیت Mock را به‌عنوان قابلیت واقعی معرفی نکن»).

---

## مرحله ۱ — پیش‌نیازها (بررسی وضعیت و تصمیمات)

| مورد | وضعیت | شاهد |
|---|---|---|
| آخرین Commit و اسناد | دریافت و بررسی کامل: README، PROJECT_STATUS، ROADMAP، RULES ۲، API_CONTRACTS، ARCHITECTURE، SECURITY، ERD، PHASE4_PLAN، OPEN_QUESTIONS، ۲۳ ADR | کامیت پایه `e13c063` و سپس زنجیره فاز ۴-ب `8e4cf2e → … → ecdce93 → 272ebe8` |
| Q03 (واحد پول) | **تعیین تکلیف نهایی با دستور کتبی صاحب برنامه** — انتخاب آزاد ریال/تومان با ضریب ثابت ۱۰ و تغییر بدون محدودیت | [ADR-022](../phase2/decisions/ADR-022.md) |
| Q05 (Multi-Tenant) | پیش‌فرض امن مصوب ADR-004: shared-schema + ستون tenant_id + RLS سمت PostgreSQL — در فاز ۴-ب دقیقاً همین پیاده شد (سیاست `tenant_isolation`) | [ADR-004](../phase2/decisions/ADR-004.md) + Migrationهای TenantRls |
| Q06 (مدل Tenant/شرکت) | Tenant شامل چند شرکت؛ On-Premise با Tenant پیش‌فرض — مطابق ADR-004 | همان بالا |
| Q07 (سگمنت اول) | هسته مالی SME اول — بدون تغییر در این فاز | ROADMAP |
| تأیید صاحب برنامه برای تصمیمات پرریسک | ADR-022 و ADR-023 هر دو «پذیرفته‌شده — دستور صاحب برنامه»؛ Q05/Q06 همان پیش‌فرض امن مصوب فاز ۲ را ادامه دادند (بدون تغییر ساختاری جدید) | OPEN_QUESTIONS نسخه جاری |
| قراردادهای فاز ۲ مرجع قرار گرفت | endpointهای کدینگ عیناً بخش ۷.۶ و اسناد بخش ۷.۵ پیاده شدند | DocumentJournalEndpoints + lib/api/client.ts |

## مرحله ۲ — ایجاد Backend (ماژولار مونولیت)

| مورد | شرح | شاهد |
|---|---|---|
| ساختار Solution | `src/backend/HesabdarHamyar.sln` — پنج ماژول Domain-Driven (SubscriptionLicensing، IdentityAccess، FiscalCalendar، Currency، DocumentJournal) هر یک با لایه‌های Domain/Contracts/Application/Infrastructure/Presentation + SharedKernel + Api.Host | درخت مخزن؛ کامپایل صفر خطا/صفر هشدار در CI و محلی |
| Database | PostgreSQL 16 + EF Core 8 + Npgsql 8 با `UseSnakeCaseNamingConvention` | ci-backend step «Migrate as owner» |
| Migrations نسخه‌دار | InitialCreate + TenantRls برای هر ۵ Context با dotnet-ef 8.0.11 | فایل‌های Migration در هر ماژول + اجرای «از دیتابیس خالی» |
| RLS جداسازی Tenant | سیاست `tenant_isolation` روی همه جداول مستأجردار؛ `SET app.tenant_id` روی هر اتصال با TenantScopeConnectionInterceptor (fail-closed: بدون scope = صفر ردیف) | Migrationهای TenantRls + تست Integration «اتصال بدون scope» |
| Authentication | Argon2id (پارامترهای OWASP)، JWT ۱۵ دقیقه، Refresh چرخشی با Reuse Detection و ابطال زنجیره، قفل تدریجی بعد از ۵ تلاش ناموفق، Rate limit ورود | IdentityEndpoints + AuthService |
| Authorization | RBAC deny-by-default با کلیدهای `form.F{No}.{Op}`؛ ادمین سیستم همه کلیدها؛ scope عملیاتی (tenant/company/fiscal-year) روی نشست سرور با `PUT /auth/context` | IPermissionChecker + Integration (ورود creator) |
| Audit Logging | ممیزی append-only با زنجیره HMAC؛ endpoint خواندن و بازگردانی با مجوز | AuditLogReader + RollbackService |
| Tenant Management | شرکت‌ها، واحد پول (ADR-022)، سال مالی ۱۲ دوره‌ای، لایسنس ماژولی تجاری (ADR-023) | SubscriptionEndpoints + Currency module |
| Secrets | فقط env (`HESABDAR_JWT_SIGNING_KEY`، `HESABDAR_AUDIT_HMAC_KEY`، `HESABDAR_BOOTSTRAP_PASSWORD`) — در هیچ فایلی نیستند | Program.cs + اسکن توکن بسته ریلیز |

## مرحله ۳ — زیرساخت و امنیت

موارد دستور، همگی پیاده/مستند شدند: احراز هویت واقعی (بند بالا)؛ مدیریت کاربران و نقش‌ها؛ کنترل دسترسی سمت سرور (deny-by-default + دفاع دوم RLS)؛ جداسازی داده Tenantها؛ ثبت رویدادهای حساس (زنجیره HMAC)؛ مدیریت تراکنش‌ها (SaveChanges در Transaction — سناریوی سند و رد ناتراز در Integration)؛ اعتبارسنجی ورودی‌ها (DataAnnotations/دستی در سرویس‌ها + پیام فارسی یکنواخت)؛ مدیریت خطا و Logging (ProblemDetails سفارشی `{code,message,traceId}` — بند ۴۰/۴۱ قرارداد)؛ مدیریت تنظیمات و Secrets (فقط env)؛ Migration نسخه‌بندی‌شده (۵ Context)؛ Backup و Recovery Strategy (سند مصوب [DEPLOYMENT_ARCHITECTURE بخش ۵ و ۷](../phase2/DEPLOYMENT_ARCHITECTURE.md): پشتیبان‌گیری خودکار زمان‌بندی‌شده + دستی با هشدار دومرحله‌ای قانون ۹ + Recovery Drill فصلی — Release Gate «امکان Backup/Restore»).

## مرحله ۴ — اتصال واقعی کدینگ حساب‌ها (تکمیل در نسخه 0.6.1)

**سمت سرور (0.6.0):** endpointهای کامل بخش ۷.۶ — `GET /api/v1/coding/tree`، CRUD کامل `groups/kl/moin/moin2/tafsili` (POST/PATCH/DELETE)، `PATCH /api/v1/accounts/{code}/nature`، closing-preview — با کنترل یونیک بودن سطح‌محور (کل ۲ رقم، معین ۶ رقم «مستقل»، معین۲ ۷ رقم، تفصیلی ۹ رقم)، گارد حذف والد دارای زیرشاخه، ماهیت، مجاز بودن ثبت در برگ‌ها و ثبت تاریخچه در ممیزی — همه روی PostgreSQL.

**سمت Frontend (0.6.1 — این نسخه):** لایه `lib/api/codingApi.ts` (نگاشت کامل DTO و enum سرور ↔ دامنه) + write-through خوش‌بینانه در store دامنه روی هر ۱۷ عملیات کدینگ + بارگذاری درخت واقعی از endpoint در صفحات کدینگ:

- با پیکربندی `VITE_API_BASE`، داده نمایشی جای خود را به **حقیقت PostgreSQL** می‌دهد (دستور: «داده‌های نمونه و Store نمایشی نباید منبع اصلی داده باقی بمانند») و هر عملیات افزودن/ویرایش/حذف/ماهیت واقعاً روی API اجرا می‌شود؛ شناسه واقعی سرور پس از create جایگزین شناسه موقت محلی می‌شود.
- رد سرور (یونیک بودن و گاردهای سمت سرور) = بازخوانی درخت از PostgreSQL (همگرایی) + توست فارسی با پیام قالب یکنواخت سرور.
- بدون `VITE_API_BASE` هیچ فراخوانی شبکه‌ای انجام نمی‌شود (حالت Degraded/Offline طبق DEC-12) — با گارد تنبل؛ تست «آفلاین بدون fetch» این را ماشینی تضمین می‌کند.
- شاهد: ۴ تست جدید اتصال + گیت کامل محلی **۲۰۲/۲۰۲ تست + سه گارد + tsc strict + build** (exit 0) — فایل `src/test/lib/coding-api.test.ts`.
- باگ کشف‌شده و رفع‌شده در همین نسخه: ارزیابی زودهنگام promise در write-through باعث آغاز fetch در حالت آفلاین می‌شد (تست آفلاین آن را گرفت).

## مرحله ۵ — تست و پذیرش (شواهد واقعی)

| نوع تست | دامنه | شاهد |
|---|---|---|
| Unit | ۵۵ تست (SharedKernel + سرویس‌های ماژول‌ها) | `dotnet test` محلی: Passed 55/55؛ و در CI |
| Integration با PostgreSQL واقعی | ورود creator → شرکت با واحد پول → سال مالی ۱۲ دوره → کدینگ گروه/کل/معین → سند متراز → رد سند ناتراز (۴۲۲) → رد ثبت دائمی بدون مرتب‌سازی → مرتب‌سازی بازه → ثبت دائمی → ممیزی → شماره جاافتاده؛ جداسازی RLS با اتصال بدون scope = صفر ردیف | `ci-backend` run `47921627281` = **success** + اجرای محلی mirror کامل (migrate مالک از DB خالی → GRANT → اجرا با نقش غیرمالک): **۲/۲ سبز** |
| Migration از دیتابیس خالی | `dotnet ef database update` برای هر ۵ Context روی DB خالی — هر پنج «Done.» | اجرای محلی mirror (۱۴۰۵/۰۹/۱۷) و گام CI |
| امنیت و مجوزها + جداسازی Tenant + تراکنش/Rollback | تحت نقش غیرمالک `hesabdar_app` (RLS واقعی — مالک RLS را دور می‌زد) | همان اجرای Integration |
| APIها و اتصال Frontend به Backend | ۴ تست قرارداد اتصال کدینگ (نگاشت، create با swap شناسه، رد سرور/همگرایی، آفلاین بدون شبکه) | گیت محلی ۲۰۲/۲۰۲ |
| Build موفق Backend و Frontend | dotnet build صفر خطا/صفر هشدار + vite build | CI (backend و phase3-ui) + محلی |
| اجرا و ورود کاربر در CI | startup migrate + seed + `/auth/login` creator | معیار پذیرش ROADMAP — ci-backend سبز |

## مرحله ۶ — مدیریت GitHub

| مورد | شاهد |
|---|---|
| Commit و Push واقعی | زنجیره فاز ۴-ب: `8e4cf2e → 1797cd2 → 942c02a → 568d638 → اصلاحات CI → 20d46c9 → ecdce93 → 272ebe8` + کامیت 0.6.1 این گزارش |
| شناسه‌های CI | `ci-backend` run `47921627281` = success (روی `ecdce93`)؛ روی `272ebe8`: `phase3-ui` run `47922551160`، `status-sync` run `47922551010`، `release-source` run `47922550996` = success |
| ریلیز خودکار سورس کامل | v0.5.1 و **v0.6.0** با بسته ZIP سورس کامل منتشر شدند (workflow release-source) — v0.6.1 با همین مکانیزم پس از push این نسخه ساخته می‌شود |
| مستندات به‌روز | PROJECT_STATUS، ROADMAP، CHANGELOG، README، OPEN_QUESTIONS، ADR-022/023 هم‌گام (گارد status-sync سبز) |
| درصد پیشرفت | فاز ۴ (زیرساخت و هسته نرم‌افزار): **Implemented — پذیرش ROADMAP کامل**. کل نقشه راه: فازهای ۰-۴ تکمیل؛ فازهای ۵ (گزارش‌ها)، ۶ (ماژول‌های عملیاتی)، ۷ (دفاتر/طبقه‌بندی)، ۸ (مؤدیان/POS)، ۹ (استقرار/نصاب) پیش روی محصول — بر مبنای قابلیت واقعی تست‌شده، تخمین کل مسیر ≈ ۳۵٪ (هسته مالی + زیرساخت آماده، ماژول‌های عملیاتی و استقرار باقی است) |

## موارد باز نیازمند پاسخ/تأیید صاحب برنامه (شفاف — بدون پنهان‌کاری)

1. **Q05/Q06/Q07 نهایی:** پیاده‌سازی با پیش‌فرض‌های امن مصوب جلو رفت؛ اگر گزینه دیگری می‌خواهید (مثلاً schema-per-tenant)، قبل از فاز ۵ اعلام کنید.
2. **Q21 — مهاجرت داده واقعی کدینگ شما:** اتصال واقعی آماده است؛ زمان‌بندی واردات کدینگ و داده واقعی شرکت شما با اعلان شما انجام می‌شود (Wizard واردات — گزینه ۲ Q21).
3. **UI ورود (login):** آداپتور auth کامل است (login/refresh/logout/context در client.ts + endpointهای سرور سبز در Integration)؛ اتصال صفحه ورود UI به آن در گام بعدی محصول قرار دارد — فعلاً در UI متصل نشده و همین‌طور صادقانه ثبت می‌شود، نه به‌عنوان قابلیت UI آماده.
4. **EXE/نصاب:** مطابق RELEASE_WORKFLOW منوط به فاز ۹ (استقرار) است؛ هر ادعای نصاب الان ادعای دروغ است و داده نشده است.
