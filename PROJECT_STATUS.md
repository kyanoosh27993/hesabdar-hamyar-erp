# PROJECT_STATUS — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| نسخه سند | 1.0 |
| تاریخ آخرین به‌روزرسانی | ۱۴۰۵/۰۹/۱۶ |
| نسخه محصول | 0.1.0 |
| وضعیت کل پروژه | فازهای ۰-۲ Implemented — در انتظار تأیید صاحب برنامه برای ورود به فاز ۳ |

## وضعیت فازها (واژگان بند ۵۸)

| فاز | وضعیت | شاهد |
|---|---|---|
| ۰ — امکان‌سنجی محیط | Implemented | `docs/phase0/ENVIRONMENT_ASSESSMENT.md` (آزمون‌های واقعی ثبت‌شده) |
| ۱ — تحلیل نیازمندی‌ها | Implemented | اسناد `docs/phase1/` با شناسه‌های یکتا و معیار پذیرش |
| ۲ — معماری و طراحی | Implemented | اسناد `docs/phase2/` + ۱۲ ADR |
| ۳ — UI/UX | Not Started | برنامه تفصیلی در `docs/phase3/PHASE3_PLAN.md` |
| ۴-۱۰ | Not Started | ROADMAP.md |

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
| ۸ | سند Design System | docs/phase3/DESIGN_SYSTEM.md | Implemented |
| ۹ | برنامه طراحی چهار صفحه مرجع | docs/phase3/PHASE3_PLAN.md | Implemented |
| ۱۰ | نقشه راه اجرایی | ROADMAP.md | Implemented |
| ۱۱ | Risk Register | docs/phase1/RISK_REGISTER.md | Implemented |
| ۱۲ | فهرست سؤالات نیازمند تأیید | docs/OPEN_QUESTIONS.md (۲۰ مورد) | Implemented |

## قوانین این سند

1. وضعیت هر قابلیت فقط یکی از شش مقدار بند ۵۸ است؛ Implemented هرگز معادل Tested/Verified اعلام نمی‌شود.
2. هیچ گذار وضعیتی بدون «شاهد» (فایل/تست/اجرای واقعی) مجاز نیست.
3. این سند پس از پایان هر فاز در همان کامیت به‌روز می‌شود (دستور کنترلی + قانون ۲۱ RULES).
4. در چت فقط اطلاع‌رسانی کوتاه می‌شود؛ مرجع رسمی وضعیت این فایل است.

## مشکلات شناخته‌شده فعلی

- ۲۰ تصمیم در `docs/OPEN_QUESTIONS.md` در انتظار تأیید صاحب برنامه است — فاز ۳ تا پاسخ آیتم‌های Q01-Q07 آغاز نمی‌شود.
- قوانین ۱۳-۲۲ `RULES.md` گاردهای فنی محصول قبلی (JSH/Flutter) را ارجاع می‌دهند — ERP-ize در انتظار تأیید Q01/Q17.
