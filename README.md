# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

<!-- ERP-STATUS:BEGIN — این بلوک با PROJECT_STATUS/CHANGELOG/frontend/package.json هم‌گام است (ADR-017 — قانون ۲۲). ویرایش بیرون از این هم‌گامی ممنوع؛ گارد: scripts/check_status_sync.py -->
## وضعیت پروژه

- **نسخه جاری:** 0.6.3
- **فاز جاری:** فازهای ۰-۲ Implemented؛ فاز ۳ Tested و فاز ۳.۵ Implemented؛ فاز ۴-الف (کدینگ یونیک چهارسطحی با کدهای مستقل — ADR-020) Implemented + بازطراحی نمایشی تم‌ها و کلیدهای سطر (ADR-021) تأییدشده — **فاز ۴-ب (Backend واقعی + PostgreSQL) Implemented — پذیرش کامل مراحل ۱-۶ دستور صاحب برنامه ([گزارش پذیرش](docs/reports/PHASE4B_REPORT.md))**: Backend ماژولار ۵ ماژول + SharedKernel، Migration ۵ Context + RLS tenant_isolation، ۵۵/۵۵ تست واحد + Integration با PostgreSQL سبز (`ci-backend` run `47921627281`)، Dockerfile، ADR-022 (واحد پول — Q03) و ADR-023 (لایسنس ماژولی تجاری)؛ **اتصال واقعی کدینگ به API در 0.6.1** (write-through با گارد تنبل آفلاین — ۲۰۲ تست سبز + سه گارد + build)
- **آخرین تحویل:** 0.6.3 — رفع «گیر کردن بی‌صدا» START.bat روی مرحله 3/4 (گزارش صاحب برنامه با تصویر و `pg.log`): زیرگام‌های مرئی step 1/3 تا 3/3 + ممنوعیت پرامپت پنهان رمز (`-w` روی psql/createdb) + صبر 240 ثانیه برای اولین اجرا + ابزار عیب‌یابی مرئی شش‌گامی [DIAG.bat](deployment/win-bundle/DIAG.bat) | تحویل پیشین: 0.6.2 — رفع خطاهای اجرای بسته نصبی ویندوز: بازنویسی START.bat/STOP.bat به ASCII خالص + CRLF بدون تغییر کدپیج (ریشه خرابی تجزیه cmd و خطای localhost:5000) + پایش آماده‌شدن پورت 5000 پیش از باز شدن مرورگر + گارد ماشینی `scripts/check_win_bundle.py` در ci-backend | تحویل پیشین‌تر: 0.6.1 — اتصال واقعی کدینگ چهارسطحی به endpointهای Backend (مرحله ۴ فاز ۴-ب): لایه codingApi + write-through ۱۷ عملیات + همگرایی با حقیقت PostgreSQL + گزارش پذیرش فاز ۴-ب | بازطراحی نمایشی ۱۴۰۵/۰۹/۱۶ — تم‌های پویا و زنده، کلیدهای رنگی توپر inline هر سطر ([ADR-021](docs/phase2/decisions/ADR-021.md)) | فاز ۴-الف — کدینگ یونیک چهارسطحی ([ADR-020](docs/phase2/decisions/ADR-020.md)) | ([CHANGELOG](CHANGELOG.md))
- **شاهد CI:** روی کامیت 0.6.3 (`779b0f6`) — `phase3-ui` run `48955118720`، `status-sync` run `48955118924`، `ci-backend` run `48955118721` (گارد win-bundle با DIAG.bat جدید) و `release-source` run `48955118754` = success — ریلیز خودکار v0.6.3 منتشر شد (ZIP سورس ۸٬۹۰۳٬۷۸۰ بایت؛ دانلود عمومی بدون توکن راستی‌آزمایی شد) | شاهدان پیشین: 0.6.2 `677b386` — `phase3-ui` run `48951834323`، `status-sync` run `48951834196`، `ci-backend` run `48951834471`، `release-source` run `48951834266`؛ 0.6.1 `8691db3` — `phase3-ui` run `47995903215` (۲۰۲ تست) و `status-sync` run `47995903168` و `release-source` run `47995903199`؛ `ci-backend` run `47921627281` (فاز ۴-ب) = success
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
