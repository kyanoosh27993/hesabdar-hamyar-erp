# PROJECT_STATUS — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| نسخه سند | 1.4 |
| تاریخ آخرین به‌روزرسانی | ۱۴۰۵/۰۹/۱۸ |
| نسخه محصول | 0.4.0 |
| آخرین Commit و شاهد CI | کامیت فاز ۳.۵ نسخه ۲ `9c71dda` — شاهدان موفق: `phase3-ui` run `47788962727` و `status-sync` run `47788962665` = success؛ شاهدان پیشین: commit ضمیمه اصلی صاحب برنامه `d7fd3fb` — شاهدان موفق: `phase3-ui` run `47771087737` = success و `status-sync` run `47771087672` = success (sha d7fd3fb)؛ شاهدان پیشین: commit بسته تأیید بصری و اصلاح F-12 `f854535` — `phase3-ui` run `47769165378` = success (۱۵۸ تست در CI با اصلاح F-12) و `status-sync` run `47769165400` = success؛ `phase3-ui` run `47759759589` (sha 7ffa276)، run `47752387087` (sha 36e852e)، run `47752576202` (sha ffe010e)، run `47758252399` (sha 1488d6d) و `status-sync` run `47759759590` (sha 7ffa276)، run `47758252325` (sha 1488d6d) = success |
| وضعیت کل پروژه | فازهای ۰-۲ Implemented؛ فاز ۳ Tested + فاز ۳.۵ Implemented (گیت ماشینی سبز: ۱۷۶ تست + سه گارد شامل گارد زبان فارسی + build) — بسته تأیید بصری جدید منتشر شد (`docs/phase3/VISUAL_CONFIRMATION.md`) و منتظر مرور صاحب برنامه است + پاسخ Q02-Q07 برای ورود به فاز ۴ |

## وضعیت فازها (واژگان بند ۵۸)

| فاز | وضعیت | شاهد |
|---|---|---|
| ۰ — امکان‌سنجی محیط | Implemented | `docs/phase0/ENVIRONMENT_ASSESSMENT.md` (آزمون‌های واقعی ثبت‌شده) |
| ۱ — تحلیل نیازمندی‌ها | Implemented | اسناد `docs/phase1/` با شناسه‌های یکتا و معیار پذیرش |
| ۲ — معماری و طراحی | Implemented | اسناد `docs/phase2/` + ۱۲ ADR |
| ۳ — UI/UX و Design System | Tested (گیت ماشینی) + Pending (تأیید بصری) | `docs/reports/PHASE3_REPORT.md` + `frontend/` (۱۵۸ تست سبز؛ گیت کامل پس از اصلاح F-12: exit 0) — CI `phase3-ui` run `47752387087` و run `47752576202` = success؛ بسته تأیید بصری: `docs/phase3/VISUAL_CONFIRMATION.md` (۱۰ تصویر دو تم) |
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
| ۸ | سند Design System | docs/phase3/DESIGN_SYSTEM.md | Implemented — پیاده‌سازی: Tested |
| ۹ | برنامه طراحی چهار صفحه مرجع | docs/phase3/PHASE3_PLAN.md | Implemented — گام‌های ۱۰گانه: Tested (ماشینی) + Pending (تأیید بصری) |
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
