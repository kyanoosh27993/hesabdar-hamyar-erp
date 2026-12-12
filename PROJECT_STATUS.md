# PROJECT_STATUS — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| نسخه سند | 2.2 |
| تاریخ آخرین به‌روزرسانی | ۱۴۰۵/۰۹/۲۱ |
| نسخه محصول | 0.6.5 |
| آخرین Commit و شاهد CI | نسخه 0.6.5 — کاهش جدی حجم بسته ویندوزی به دستور/پرسش صاحب برنامه («چرا حجم exe زیاد است؟»): پروب مستقل EDB نشان داد ~۷۵٪ حجم بسته v0.6.4 یعنی pgAdmin 4 بود (۶۵۸٬۵۲۵٬۹۹۶ بایت غیرفشرده) + doc/StackBuilder/include — حذف از حمل با گارد نبودنشان در CI؛ EXE با SatelliteResourceLanguages=en و بدون PDB؛ asset دوم کوچک app-only (EXE+wwwroot+bat/README بدون PostgreSQL) برای ارتقای نصب موجود — روی کامیت `87d8de0` هر پنج workflow سبز: `phase3-ui` run `48978685582` و `status-sync` run `48978685560` و `ci-backend` run `48978685544` (build + تست‌ها سبز) و `release-source` run `48978685586` = success — ریلیز خودکار v0.6.5 منتشر شد؛ سپس زنجیره `workflow_run`: **`win-bundle` run `48978710890` = success — دو بسته به ریلیز ضمیمه شد**: `hesabdar-app-win-x64-v0.6.5.zip` = ۴۶٬۱۵۷٬۴۴۵ بایت (EXE واقعی ۵۱٬۲۵۳٬۵۳۶ بایت با سرآیند PE) و `hesabdar-win-bundle-v0.6.5.zip` = ۸۹٬۴۳۶٬۳۳۹ بایت (به‌جای ۳۴۷٬۶۵۱٬۰۰۴ بایت v0.6.4 — **۷۴/۳٪ کمتر**)؛ پراب مستقل محتوای دانلود عمومی بدون توکن: app = ۱۳ ورودی (EXE + START/STOP/DIAG + wwwroot/index.html + README-نصب) و bundle = ۱٬۷۱۹ ورودی (به‌جای ۲۳٬۸۰۴ ورودی v0.6.4؛ pgAdmin 4/doc/StackBuilder/include غایب؛ psql.exe/createdb.exe/postgres.exe/libpq.dll/postgres.bki/pg_trgm حاضر) — سبز | شاهدان نسخه 0.6.4: کامیت‌های 0.6.4 — کد و مستندات `6b8f81b` + اصلاح تریگر win-bundle `d5b22d5` — روی `6b8f81b`: `phase3-ui` run `48973313938` و `status-sync` run `48973313907` و **`ci-backend` run `48973314091` (کامپایل EnsureDatabaseAsync + ۵۵/۵۵ تست واحد + Integration سبز)** و `release-source` run `48973313950` = success — **ریلیز خودکار v0.6.4 با دو asset منتشر شد**؛ سپس زنجیره `workflow_run`: **`win-bundle` run `48973736529` (روی `d5b22d5`) = success — بسته کامل نصب آفلاین ویندوز `hesabdar-win-bundle-v0.6.4.zip` به ریلیز v0.6.4 ضمیمه شد** (۳۴۷٬۶۵۱٬۰۰۴ بایت؛ دانلود عمومی بدون توکن + پراب محتوا مستقل: ۲۳٬۸۰۴ ورودی، صفر فایل غایب از جمله psql.exe/createdb.exe، EXE واقعی ۵۱٬۲۵۷٬۹۱۰ بایت با سرآیند PE، START.bat v0.6.4 با CRLF خالص) | شاهدان پیشین: کامیت 0.6.3 `779b0f6` — هر چهار workflow سبز: `phase3-ui` run `48955118720` و `status-sync` run `48955118924` و `ci-backend` run `48955118721` و `release-source` run `48955118754` — ریلیز v0.6.3 (ZIP سورس ۸٬۹۰۳٬۷۸۰ بایت)؛ کامیت‌های 0.6.2 `6390ae0`+`677b386` — چهار شاهد روی `677b386`؛ کامیت 0.6.1 `8691db3` — `phase3-ui` run `47995903215` (۲۰۲ تست) و `status-sync` run `47995903168` و `release-source` run `47995903199`؛ `ci-backend` run `47921627281` (فاز ۴-ب) = success |
| وضعیت کل پروژه | فازهای ۰-۲ Implemented؛ فاز ۳ Tested + فاز ۳.۵ Implemented؛ فاز ۴-الف (کدینگ یونیک چهارسطحی — ADR-020 + بازطراحی نمایشی تم‌ها و کلیدهای سطر — ADR-021) Implemented با گیت ماشینی سبز (۱۹۰ تست + سه گارد + build) — تأیید بصری همه فازهای قبلی با دستور کتبی صاحب برنامه ۱۴۰۵/۰۹/۱۷ («فازهای قبلی همه دیده شده و تایید میشود»)؛ **فاز ۴-ب (Backend و endpointهای واقعی) Implemented — پذیرش کامل مراحل ۱-۶ دستور صاحب برنامه ([گزارش پذیرش](docs/reports/PHASE4B_REPORT.md))**؛ مرحله ۴ (اتصال واقعی کدینگ به API) در **0.6.1** کامل شد: لایه codingApi + write-through روی ۱۷ عملیات کدینگ + همگرایی با حقیقت PostgreSQL + ۴ تست اتصال — گیت محلی سبز **۲۰۲/۲۰۲ تست + سه گارد + build** — مبنای کامل سبز: کامپایل/Migration/RLS/تست/CI/Dockerfile + Q03 نهایی ([ADR-022](docs/phase2/decisions/ADR-022.md)) + لایسنس ماژولی تجاری ([ADR-023](docs/phase2/decisions/ADR-023.md))؛ **ریلیز سورس کامل ماشینی است** (workflow `release-source`) |

## وضعیت فازها (واژگان بند ۵۸)

| فاز | وضعیت | شاهد |
|---|---|---|
| ۰ — امکان‌سنجی محیط | Implemented | `docs/phase0/ENVIRONMENT_ASSESSMENT.md` (آزمون‌های واقعی ثبت‌شده) |
| ۱ — تحلیل نیازمندی‌ها | Implemented | اسناد `docs/phase1/` با شناسه‌های یکتا و معیار پذیرش |
| ۲ — معماری و طراحی | Implemented | اسناد `docs/phase2/` + ۱۲ ADR |
| ۳ — UI/UX و Design System | Tested (گیت ماشینی) + تأییدشده (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۷: «فازهای قبلی همه دیده شده و تایید میشود») | `docs/reports/PHASE3_REPORT.md` + `frontend/` (۱۵۸ تست سبز؛ گیت کامل پس از اصلاح F-12: exit 0) — CI `phase3-ui` run `47752387087` و run `47752576202` = success؛ بسته تأیید بصری: `docs/phase3/VISUAL_CONFIRMATION.md` (۱۰ تصویر دو تم) |
| ۴-الف — کدینگ یونیک چهارسطحی + بازطراحی نمایشی تم‌ها | Implemented (گیت ماشینی سبز) + تأییدشده (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۷: «فازهای قبلی همه دیده شده و تایید میشود») | [ADR-020](docs/phase2/decisions/ADR-020.md) + [ADR-021](docs/phase2/decisions/ADR-021.md) + `docs/phase4/PHASE4_PLAN.md` + ماژول `frontend/src/lib/coding/coding.ts` + صفحات `frontend/src/pages/CodingPages.tsx` + آزمون `frontend/src/test/domain/coding.test.ts` — گیت کامل: ۱۹۰ تست + سه گارد + build (exit 0)؛ قرارداد endpoint: بخش ۷.۶ API_CONTRACTS؛ بسته تصاویر دو تم: `docs/phase4/screenshots/` (۱۹ تصویر شامل فهرست اسناد با کلیدهای رنگی و داشبورد تم پویا) |
| ۴-ب به بعد — Backend و endpointهای واقعی | Implemented — پذیرش کامل ([گزارش پذیرش فاز ۴-ب](docs/reports/PHASE4B_REPORT.md))؛ مرحله ۴ اتصال کدینگ به API در 0.6.1 | کامیت‌های فاز ۴-ب (`8e4cf2e` بازسازی Backend + `1797cd2` Migration+RLS + `942c02a` تست‌ها/CI/Dockerfile): اسکلت ماژولار ۵ ماژول + SharedKernel (کامپایل صفر خطا/صفر هشدار)، Migration نسخه‌دار ۵ Context + سیاست RLS tenant_isolation + pg_trgm، ۵۵/۵۵ تست واحد محلی سبز، workflow `ci-backend` (build+unit+postgres:16+migrate+نقش غیرمالک+Integration+docker) run `47921627281` = success، Dockerfile چندمرحله‌ای؛ [ADR-022](docs/phase2/decisions/ADR-022.md) واحد پول (Q03 نهایی) و [ADR-023](docs/phase2/decisions/ADR-023.md) لایسنس ماژولی تجاری؛ 0.6.1: اتصال واقعی کدینگ (write-through + ۲۰۲ تست سبز) |

## وضعیت خروجی‌های تحویل اول (۱۲ آیتم بند ۶۱)

| # | خروجی | فایل | وضعیت |
|---|---|---|---|
| ۱ | گزارش امکان‌سنجی محیط | docs/phase0/ENVIRONMENT_ASSESSMENT.md | Implemented |
| ۲ | گزارش تحلیل نیازمندی‌ها | docs/phase1/ (BRD + FR + NFR) | Implemented |
| ۳ | گزارش بررسی قوانین و الزامات ایران | docs/phase1/LEGAL_TAX_REQUIREMENTS.md | Implemented |
| ۴ | سند معماری کلان | docs/phase2/ARCHITECTURE.md | Implemented |
| ۵ | نقشه ماژول‌ها و وابستگی‌ها | docs/phase2/MODULE_DEPENDENCIES.md | Implemented |
| ۶ | ERD اولیه | docs/phase2/ERD.md + docs/phase2/DATABASE_DICTIONARY.md | Implemented |
| ۷ | قراردادهای API اولیه | docs/phase2/API_CONTRACTS.md | Implemented |
| ۸ | سند Design System | docs/phase3/DESIGN_SYSTEM.md | Implemented — پیاده‌سازی: Tested |
| ۹ | برنامه طراحی چهار صفحه مرجع | docs/phase3/PHASE3_PLAN.md | Implemented — گام‌های ۱۰گانه: Tested (ماشینی) + تأییدشده (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۷: «فازهای قبلی همه دیده شده و تایید میشود») |
| ۱۰ | نقشه راه اجرایی | ROADMAP.md | Implemented |
| ۱۱ | Risk Register | docs/phase1/RISK_REGISTER.md | Implemented |
| ۱۲ | فهرست سؤالات نیازمند تأیید | docs/OPEN_QUESTIONS.md (۲۰ مورد) | Implemented |

## قوانین این سند

1. وضعیت هر قابلیت فقط یکی از شش مقدار بند ۵۸ است؛ Implemented هرگز معادل Tested/Verified اعلام نمی‌شود.
2. هیچ گذار وضعیتی بدون «شاهد» (فایل/تست/اجرای واقعی) مجاز نیست.
3. این سند پس از پایان هر فاز در همان کامیت به‌روز می‌شود (دستور کنترلی + قانون ۲۱ RULES).
4. در چت فقط اطلاع‌رسانی کوتاه می‌شود؛ مرجع رسمی وضعیت این فایل است.

## مشکلات شناخته‌شده فعلی

- ۱۸ تصمیم باز در `docs/OPEN_QUESTIONS.md` (پس از حل Q01/Q17 در ۱۴۰۵/۰۹/۱۷ با دستور ممیزی صاحب برنامه — ADR-016/017)؛ Q02-Q07 با پیش‌فرض‌های امن بند ۵۹ اجرا شده‌اند و پس از پاسخ صریح نهایی می‌شوند.
- `textSecondary` تم روشن روی bg ≈ 4.38:1 (< 4.5) — رنگ بند ۳۰ تغییر نمی‌کند؛ قاعده مصرف متن در گیت کنتراست اعمال شد (PHASE3_REPORT بخش ۸).
- صفحات «گزارش سود و زیان» و «مشاهده سند» خارج از گیت axe دو تم هستند (axe فقط ۳ صفحه) — افزودن پوشش در گام اصلاحی پس از ممیزی (بدون ورود به فاز ۴).
- تأیید بصری صفحات مرجع ۱-۴ (+ مشاهده سند) در دو تم از صاحب برنامه معلّق است — تنها آیتم غیرماشینی گیت فاز ۳؛ بسته تصاویر دو تم برای مرور آماده شد: `docs/phase3/VISUAL_CONFIRMATION.md`.
- تصمیم صاحب برنامه (۱۴۰۵/۰۹/۱۷): مخزن تا پایان انجام پروژه **Public می‌ماند** (بند ۱۰.۲ گزارش ممیزی).
- Backend وجود ندارد؛ تولید EXE/نصاب نهایی ERP تا فاز ۴+ امکان‌پذیر نیست (REPO_AUDIT بخش Release).
