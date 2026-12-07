# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

<!-- ERP-STATUS:BEGIN — این بلوک با PROJECT_STATUS/CHANGELOG/frontend/package.json هم‌گام است (ADR-017 — قانون ۲۲). ویرایش بیرون از این هم‌گامی ممنوع؛ گارد: scripts/check_status_sync.py -->
## وضعیت پروژه

- **نسخه جاری:** 0.6.0
- **فاز جاری:** فازهای ۰-۲ Implemented؛ فاز ۳ Tested و فاز ۳.۵ Implemented؛ فاز ۴-الف (کدینگ یونیک چهارسطحی با کدهای مستقل — ADR-020) Implemented + بازطراحی نمایشی تم‌ها و کلیدهای سطر (ADR-021 — تم پویا و زنده مطابق نمونه مرجع صاحب برنامه) با گیت ماشینی سبز (۱۹۰ تست + سه گارد شامل گارد زبان فارسی + build) + تأییدشده (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۷) — **فاز ۴-ب (Backend واقعی) In Progress با مبنای کامل سبز**: اسکلت ماژولار ۵ ماژول + SharedKernel (کامپایل صفر خطا/هشدار)، Migration ۵ Context + RLS tenant_isolation، ۵۵/۵۵ تست واحد محلی + Integration با PostgreSQL در CI (`ci-backend`)، Dockerfile، ADR-022 (واحد پول — Q03) و ADR-023 (لایسنس ماژولی تجاری)؛ آداپتور API فرانت‌اند با UI بدون تغییر (۱۹۸ تست سبز)
- **آخرین تحویل:** بازطراحی نمایشی ۱۴۰۵/۰۹/۱۶ — تم‌های پویا و زنده (اورورای متحرک، هاله لبه گلس، پالت جدید دو تم)، کلیدهای رنگی توپر inline هر سطر با ستون عملیات چسبان (بدون kebab)، قرص‌های وضعیت توپر با آیکن قفل ([ADR-021](docs/phase2/decisions/ADR-021.md)) | تحویل پیشین: فاز ۴-الف — کدینگ یونیک چهارسطحی: گروه بدون کد ← کل ۲ رقم ← معین ۶ رقم «مستقل» (اصلاحیه صاحب برنامه) ← معین۲ ۷ رقم ← تفصیلی ۹ رقم؛ پنج صفحه drill-down با CRUD و پیام «فاقد زیرشاخه»؛ سند بستن حساب‌های موقت با پیش‌نمایش و تراز تضمینی ([ADR-020](docs/phase2/decisions/ADR-020.md) + [پلان فاز ۴-الف](docs/phase4/PHASE4_PLAN.md)) | ([CHANGELOG](CHANGELOG.md))
- **شاهد CI:** workflow `phase3-ui` run `47824063710` (کامیت بازطراحی نمایشی `59c2716`، ۱۹۰ تست سبز) و workflow `status-sync` run `47824063690` (sha 59c2716) = success | شاهدان پیشین: `phase3-ui` run `47809914361` (کامیت فاز ۴-الف `c5a7667`) و `status-sync` run `47809914357` = success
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
