# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

<!-- ERP-STATUS:BEGIN — این بلوک با PROJECT_STATUS/CHANGELOG/frontend/package.json هم‌گام است (ADR-017 — قانون ۲۲). ویرایش بیرون از این هم‌گامی ممنوع؛ گارد: scripts/check_status_sync.py -->
## وضعیت پروژه

- **نسخه جاری:** 0.5.0
- **فاز جاری:** فازهای ۰-۲ Implemented؛ فاز ۳ Tested و فاز ۳.۵ Implemented؛ فاز ۴-الف (کدینگ یونیک چهارسطحی با کدهای مستقل — ADR-020) Implemented (گیت ماشینی سبز: ۱۸۸ تست + سه گارد شامل گارد زبان فارسی + build) + Pending (تأیید بصری صاحب برنامه) — فاز ۴-ب (Backend و endpointهای واقعی) بعدی است
- **آخرین تحویل:** فاز ۴-الف — کدینگ یونیک چهارسطحی: گروه بدون کد ← کل ۲ رقم ← معین ۶ رقم «مستقل» (اصلاحیه صاحب برنامه) ← معین۲ ۷ رقم ← تفصیلی ۹ رقم؛ پنج صفحه drill-down با CRUD و پیام «فاقد زیرشاخه»؛ سند بستن حساب‌های موقت با پیش‌نمایش و تراز تضمینی؛ AccountPicker روی درخت کدینگ ([ADR-020](docs/phase2/decisions/ADR-020.md) + [پلان فاز ۴-الف](docs/phase4/PHASE4_PLAN.md)) | تحویل پیشین: فاز ۳.۵ — لایه دامنه سند، لاگ ممیزی با بازگردانی، مرتب‌سازی با شماره دائمی و پیش‌نمایش PDF، سه هشدار مالی، گلس‌مورفیزم واقعی و قانون ۲۳ ([پلان فاز ۳.۵](docs/phase3/PHASE35_OWNER_REVISION_PLAN.md)) + آرشیو سورس `v0.3.1` + بسته تأیید بصری فاز ۳ ([docs/phase3/VISUAL_CONFIRMATION.md](docs/phase3/VISUAL_CONFIRMATION.md)) — جزئیات: [docs/reports/REPO_AUDIT.md](docs/reports/REPO_AUDIT.md) | ([CHANGELOG](CHANGELOG.md))
- **شاهد CI:** گیت محلی فاز ۴-الف کامل سبز (۱۸۸ تست + سه گارد + build، exit 0)؛ شاهد CI پس از push در کامیت «ثبت شاهد CI» ثبت می‌شود (ADR-017 بند ۴) — شاهدان پیشین: workflow `phase3-ui` run `47788962727` (کامیت فاز ۳.۵ `9c71dda`) و workflow `status-sync` run `47788962665` = success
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
