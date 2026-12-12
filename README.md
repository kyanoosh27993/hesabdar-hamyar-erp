# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

<!-- ERP-STATUS:BEGIN — این بلوک با PROJECT_STATUS/CHANGELOG/frontend/package.json هم‌گام است (ADR-017 — قانون ۲۲). ویرایش بیرون از این هم‌گامی ممنوع؛ گارد: scripts/check_status_sync.py -->
## وضعیت پروژه

- **نسخه جاری:** 0.6.5
- **فاز جاری:** فازهای ۰-۲ Implemented؛ فاز ۳ Tested و فاز ۳.۵ Implemented؛ فاز ۴-الف (کدینگ یونیک چهارسطحی با کدهای مستقل — ADR-020) Implemented + بازطراحی نمایشی تم‌ها و کلیدهای سطر (ADR-021) تأییدشده — **فاز ۴-ب (Backend واقعی + PostgreSQL) Implemented — پذیرش کامل مراحل ۱-۶ دستور صاحب برنامه ([گزارش پذیرش](docs/reports/PHASE4B_REPORT.md))**: Backend ماژولار ۵ ماژول + SharedKernel، Migration ۵ Context + RLS tenant_isolation، ۵۵/۵۵ تست واحد + Integration با PostgreSQL سبز (`ci-backend` run `47921627281`)، Dockerfile، ADR-022 (واحد پول — Q03) و ADR-023 (لایسنس ماژولی تجاری)؛ **اتصال واقعی کدینگ به API در 0.6.1** (write-through با گارد تنبل آفلاین — ۲۰۲ تست سبز + سه گارد + build)
- **آخرین تحویل:** 0.6.5 — کاهش جدی حجم بسته ویندوزی (پرسش صاحب برنامه «چرا حجم exe زیاد است؟»): پروب مستقل نشان داد ~۷۵٪ حجم بسته v0.6.4 یعنی pgAdmin 4 بود (۶۵۸ مگابایت غیرفشرده، بی‌کاربرد برای سرور) + doc/StackBuilder/include — از حمل PostgreSQL حذف شدند (بسته کامل: ۳۳۲ → حدود ۹۰ مگابایت) + asset دوم کوچک `hesabdar-app-win-x64-vX.Y.Z.zip` (~۵۰ مگابایت، فقط برنامه بدون PostgreSQL — برای ارتقای نصب موجود، پاسخ به «EXE را کاملاً فشرده و زیپ‌شده تحویل بده») + EXE بدون اسمبلی‌های زبانی/PDB + گارد CI نبودن حمل‌های ممنوع | تحویل پیشین: 0.6.4 — رفع وابستگی بسته آفلاین به psql.exe (گزارش DIAG صاحب برنامه) + `EnsureDatabaseAsync` در Backend + workflow جدید [win-bundle](.github/workflows/win-bundle.yml): انتشار بسته نصب آفلاین ویندوز به‌عنوان asset هر ریلیز — پاسخ به «چرا فایل exe در گیت‌هاب ریلز نشده؟» | تحویل پیشین‌تر: 0.6.3 — رفع «گیر کردن بی‌صدا» START.bat روی مرحله 3/4: زیرگام‌های مرئی + ممنوعیت پرامپت پنهان رمز (`-w`) + صبر 240 ثانیه + ابزار عیب‌یابی مرئی شش‌گامی [DIAG.bat](deployment/win-bundle/DIAG.bat) | 0.6.2 — بازنویسی START.bat/STOP.bat به ASCII خالص + CRLF + پایش آماده‌شدن پورت 5000 + گارد ماشینی `scripts/check_win_bundle.py` | 0.6.1 — اتصال واقعی کدینگ چهارسطحی به endpointهای Backend | ([CHANGELOG](CHANGELOG.md))
- **شاهد CI:** روی کامیت 0.6.5 (`87d8de0`) هر پنج workflow سبز — `phase3-ui` run `48978685582`، `status-sync` run `48978685560`، `ci-backend` run `48978685544`، `release-source` run `48978685586` و `win-bundle` run `48978710890` = success — ریلیز v0.6.5 با سه asset منتشر شد: سورس ۸٬۹۱۲٬۹۶۶ بایت + **بسته کامل ویندوز ۸۹٬۴۳۶٬۳۳۹ بایت (۳۳۲ → ۸۹ مگابایت؛ ۷۴/۳٪ کمتر)** + **بسته کوچک فقط‌برنامه ۴۶٬۱۵۷٬۴۴۵ بایت**؛ دانلود عمومی بدون توکن و پراب مستقل محتوا سبز (bundle: ۱٬۷۱۹ ورودی بدون pgAdmin/doc/StackBuilder/include و با psql.exe/createdb.exe/pg_trgm؛ app: EXE ۵۱٬۲۵۳٬۵۳۶ بایت با سرآیند PE + batها + wwwroot) | شاهدان 0.6.4: روی کامیت‌های 0.6.4 (`6b8f81b` کد + `d5b22d5` اصلاح تریگر) — `phase3-ui` run `48973313938`، `status-sync` run `48973313907`، `ci-backend` run `48973314091` (کامپایل `EnsureDatabaseAsync` + تست‌ها سبز) و `release-source` run `48973313950` = success — ریلیز خودکار v0.6.4 منتشر شد و **workflow جدید `win-bundle` run `48973736529` = success — بسته کامل نصب آفلاین ویندوز (`hesabdar-win-bundle-v0.6.4.zip`، ۳۳۲ مگابایت) به ریلیز ضمیمه شد؛ دانلود عمومی و کامل‌بودن محتوا (psql.exe/createdb.exe حاضر) راستی‌آزمایی شد** | شاهدان پیشین: 0.6.3 `779b0f6` — `phase3-ui` run `48955118720`، `status-sync` run `48955118924`، `ci-backend` run `48955118721`، `release-source` run `48955118754`؛ 0.6.2 `677b386` — چهار شاهد؛ 0.6.1 `8691db3` — `phase3-ui` run `47995903215` (۲۰۲ تست) و `status-sync` run `47995903168` و `release-source` run `47995903199`؛ `ci-backend` run `47921627281` (فاز ۴-ب) = success
- **وضعیت کامل:** [PROJECT_STATUS.md](PROJECT_STATUS.md) | **نقشه راه:** [ROADMAP.md](ROADMAP.md)
<!-- ERP-STATUS:END -->

## اسناد کلیدی

| سند | مسیر |
|---|---|
| دستور کنترلی اجرای پروژه — پرامپت مادر (ضمیمه اصلی صاحب برنامه) | [docs/attachments/پرامپت شروع ساخت برنامه.txt](<docs/attachments/پرامپت شروع ساخت برنامه.txt>) |
| قوانین همیشگی پروژه (۲۳ قانون + ضمیمه A معادل‌سازی ERP) | [docs/RULES.md](docs/RULES.md) |
| ADR-020 — کدینگ یونیک چهارسطحی با کدهای مستقل (فاز ۴-الف) | [docs/phase2/decisions/ADR-020.md](docs/phase2/decisions/ADR-020.md) |
| پلان فاز ۴-الف — کدینگ یونیک | [docs/phase4/PHASE4_PLAN.md](docs/phase4/PHASE4_PLAN.md) |
| گزارش تجمیعی بازبینی ۵۰ ایجنت | [docs/review/AGENT_REVIEW_50.md](docs/review/AGENT_REVIEW_50.md) |
| گزارش ممیزی مخزن | [docs/reports/REPO_AUDIT.md](docs/reports/REPO_AUDIT.md) |
| پلان فاز ۳.۵ — دستورهای صاحب برنامه | [docs/phase3/PHASE35_OWNER_REVISION_PLAN.md](docs/phase3/PHASE35_OWNER_REVISION_PLAN.md) |
| فهرست تصمیمات نیازمند تأیید صاحب برنامه | [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) |
| فهرست کامل اسناد (رجیستری) | [docs/INDEX.md](docs/INDEX.md) |

## فناوری‌های مصوب (بند ۷ پرامپت مادر — نهایی پس از تأیید فاز ۲)

- Backend: C# / ASP.NET Core (Clean Architecture، Modular Monolith) — هنوز پیاده‌سازی نشده (فاز ۴)
- Frontend: React + TypeScript + Design System اختصاصی (RTL کامل، تم روشن/تیره) — فاز ۳: Tested (گیت ماشینی)
- Database: PostgreSQL (Multi-Tenant از ابتدا) — هنوز پیاده‌سازی نشده (فاز ۴)
- زیرساخت: Docker + Reverse Proxy + CI/CD گیت‌هاب

## قواعد مشارکت

۱. قبل از هر کاری [docs/RULES.md](docs/RULES.md) را بخوانید — الزام همیشگی (نسخه 2.0: اصول + معادل‌های ERP الزامی).
۲. هیچ قابلیت نمایشی/Mock به‌عنوان قابلیت نهایی معرفی نمی‌شود (قانون ۱ و ۲).
۳. فاز بعدی فقط پس از تکمیل و تأیید فاز قبلی شروع می‌شود (قانون ۸).
۴. وضعیت‌ها فقط با واژگان بند ۵۸ (Not Started / In Progress / Implemented / Tested / Verified / Blocked) و همیشه همراه شاهد.
۵. مجموعه «همراهِ سورس» (PROJECT_STATUS/CHANGELOG/ROADMAP/ARCHITECTURE/INDEX) در همان کامیت به‌روز و بلافاصله push می‌شود — گارد `status-sync` ناهم‌خوانی را قرمز می‌کند (ADR-017).
