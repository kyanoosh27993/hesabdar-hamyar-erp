# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

## وضعیت پروژه

- **نسخه جاری:** 0.1.0
- **فاز جاری:** فازهای ۰، ۱، ۲ Implemented + برنامه تفصیلی فاز ۳ آماده — در انتظار تأیید صاحب برنامه (دستور کنترلی: منتظر تأیید بمان)
- **آخرین تحویل:** بازبینی مستقل ۵۰ ایجنت + اسناد فازهای ۰-۲ (جزئیات: [CHANGELOG](CHANGELOG.md))
- **وضعیت کامل:** [PROJECT_STATUS.md](PROJECT_STATUS.md) | **نقشه راه:** [ROADMAP.md](ROADMAP.md)

## اسناد کلیدی

| سند | مسیر |
|---|---|
| قوانین همیشگی پروژه (۲۲ قانون) | [docs/RULES.md](docs/RULES.md) |
| گزارش تجمیعی بازبینی ۵۰ ایجنت | [docs/review/AGENT_REVIEW_50.md](docs/review/AGENT_REVIEW_50.md) |
| فهرست تصمیمات نیازمند تأیید صاحب برنامه | [docs/OPEN_QUESTIONS.md](docs/OPEN_QUESTIONS.md) |
| فهرست کامل اسناد (رجیستری) | [docs/INDEX.md](docs/INDEX.md) |

## فناوری‌های مصوب (بند ۷ پرامپت مادر — نهایی پس از تأیید فاز ۲)

- Backend: C# / ASP.NET Core (Clean Architecture، Modular Monolith)
- Frontend: React + TypeScript + Design System اختصاصی (RTL کامل، تم روشن/تیره)
- Database: PostgreSQL (Multi-Tenant از ابتدا)
- زیرساخت: Docker + Reverse Proxy + CI/CD گیت‌هاب

## قواعد مشارکت

۱. قبل از هر کاری [docs/RULES.md](docs/RULES.md) را بخوانید — الزام همیشگی.
۲. هیچ قابلیت نمایشی/Mock به‌عنوان قابلیت نهایی معرفی نمی‌شود (قانون ۱ و ۲).
۳. فاز بعدی فقط پس از تکمیل و تأیید فاز قبلی شروع می‌شود (قانون ۸).
۴. وضعیت‌ها فقط با واژگان بند ۵۸ (Not Started / In Progress / Implemented / Tested / Verified / Blocked) و همیشه همراه شاهد.
