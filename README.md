# حسابدار همیار ERP

**Hesabdar Hamyar ERP** — نرم‌افزار ERP تجاری ایرانی (حسابداری + عمومی + Hospitality) برای بازار ایران؛ فارسی و RTL کامل، تقویم هجری شمسی، با پشتیبانی از استقرار Cloud/SaaS و On-Premise/LAN.

<!-- ERP-STATUS:BEGIN — این بلوک با PROJECT_STATUS/CHANGELOG/frontend/package.json هم‌گام است (ADR-017 — قانون ۲۲). ویرایش بیرون از این هم‌گامی ممنوع؛ گارد: scripts/check_status_sync.py -->
## وضعیت پروژه

- **نسخه جاری:** 0.3.1
- **فاز جاری:** فازهای ۰-۲ Implemented؛ فاز ۳ Tested (گیت ماشینی) + Pending (تأیید بصری صفحات مرجع توسط صاحب برنامه) — ورود به فاز ۴ نیازمند تأیید صاحب برنامه
- **آخرین تحویل:** آرشیو کامل سورس ZIP به‌صورت Release تگ `v0.3.1` (دستور صاحب برنامه — `hesabdar-erp-source-v0.3.1.zip` از `git archive`) + ضمیمه اصلی صاحب برنامه «پرامپت شروع ساخت برنامه» ([docs/attachments/](<docs/attachments/پرامپت شروع ساخت برنامه.txt>)) + بسته تأیید بصری فاز ۳ (۱۰ تصویر واقعی دو تم — [docs/phase3/VISUAL_CONFIRMATION.md](docs/phase3/VISUAL_CONFIRMATION.md)) + اصلاح F-12 + تغییر نام مخزن + ممیزی کامل مخزن — جزئیات: [docs/reports/REPO_AUDIT.md](docs/reports/REPO_AUDIT.md) | تحویل پیشین: بازبینی ۵۰ ایجنت + فازهای ۰-۲ + پیاده‌سازی UI فاز ۳ ([CHANGELOG](CHANGELOG.md))
- **شاهد CI:** workflow `phase3-ui` — run `47771087737` (کامیت ضمیمه صاحب برنامه `d7fd3fb`)، run `47769165378` (بسته تأیید بصری `f854535`)، `47759759589`، `47758252399`، `47752576202` و `47752387087` = success (۱۵۸ تست سبز) | workflow `status-sync` — run `47771087672` (sha d7fd3fb)، run `47769165400` (sha f854535)، `47759759590` و run `47758252325` = success
- **وضعیت کامل:** [PROJECT_STATUS.md](PROJECT_STATUS.md) | **نقشه راه:** [ROADMAP.md](ROADMAP.md)
<!-- ERP-STATUS:END -->

## اسناد کلیدی

| سند | مسیر |
|---|---|
| دستور کنترلی اجرای پروژه — پرامپت مادر (ضمیمه اصلی صاحب برنامه) | [docs/attachments/پرامپت شروع ساخت برنامه.txt](<docs/attachments/پرامپت شروع ساخت برنامه.txt>) |
| قوانین همیشگی پروژه (۲۲ قانون + ضمیمه A معادل‌سازی ERP) | [docs/RULES.md](docs/RULES.md) |
| گزارش تجمیعی بازبینی ۵۰ ایجنت | [docs/review/AGENT_REVIEW_50.md](docs/review/AGENT_REVIEW_50.md) |
| گزارش ممیزی مخزن | [docs/reports/REPO_AUDIT.md](docs/reports/REPO_AUDIT.md) |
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
