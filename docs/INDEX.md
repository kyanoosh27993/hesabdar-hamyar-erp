# INDEX — رجیستری اسناد حسابدار همیار ERP

مرجع فهرست‌دهی و ردیابی همه اسناد پروژه. هر سند جدید باید در همین جدول ثبت شود.

## ماتریس ردیابی تحویل اول (بند ۶۱)

| # | خروجی الزامی بند ۶۱ | سند تحویلی |
|---|---|---|
| ۱ | گزارش امکان‌سنجی محیط | [phase0/ENVIRONMENT_ASSESSMENT.md](phase0/ENVIRONMENT_ASSESSMENT.md) |
| ۲ | گزارش تحلیل نیازمندی‌ها | [phase1/BUSINESS_REQUIREMENTS.md](phase1/BUSINESS_REQUIREMENTS.md) · [phase1/FUNCTIONAL_REQUIREMENTS.md](phase1/FUNCTIONAL_REQUIREMENTS.md) · [phase1/NON_FUNCTIONAL_REQUIREMENTS.md](phase1/NON_FUNCTIONAL_REQUIREMENTS.md) |
| ۳ | گزارش بررسی قوانین و الزامات ایران | [phase1/LEGAL_TAX_REQUIREMENTS.md](phase1/LEGAL_TAX_REQUIREMENTS.md) |
| ۴ | سند معماری کلان | [phase2/ARCHITECTURE.md](phase2/ARCHITECTURE.md) |
| ۵ | نقشه ماژول‌ها و وابستگی‌ها | [phase2/MODULE_DEPENDENCIES.md](phase2/MODULE_DEPENDENCIES.md) |
| ۶ | ERD اولیه | [phase2/ERD.md](phase2/ERD.md) · [phase2/DATABASE_DICTIONARY.md](phase2/DATABASE_DICTIONARY.md) |
| ۷ | قراردادهای API اولیه | [phase2/API_CONTRACTS.md](phase2/API_CONTRACTS.md) |
| ۸ | سند Design System | [phase3/DESIGN_SYSTEM.md](phase3/DESIGN_SYSTEM.md) |
| ۹ | برنامه طراحی چهار صفحه مرجع | [phase3/PHASE3_PLAN.md](phase3/PHASE3_PLAN.md) |
| ۱۰ | نقشه راه اجرایی | [../ROADMAP.md](../ROADMAP.md) |
| ۱۱ | Risk Register | [phase1/RISK_REGISTER.md](phase1/RISK_REGISTER.md) |
| ۱۲ | فهرست سؤالات نیازمند تأیید | [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) |
| ۱۳ | SPEC پیاده‌سازی فاز ۳ | [phase3/IMPLEMENTATION_SPEC.md](phase3/IMPLEMENTATION_SPEC.md) |
| ۱۴ | گزارش پایان فاز ۳ | [reports/PHASE3_REPORT.md](reports/PHASE3_REPORT.md) |
| ۱۵ | گزارش ممیزی مخزن | [reports/REPO_AUDIT.md](reports/REPO_AUDIT.md) |
| ۱۶ | طراحی Workflow ریلیز آینده | [release/RELEASE_WORKFLOW.md](release/RELEASE_WORKFLOW.md) |

## رجیستری کامل اسناد

| سند | مسیر | خروجی فاز | وضعیت |
|---|---|---|---|
| دستور کنترلی اجرای پروژه — پرامپت مادر (ضمیمه اصلی صاحب برنامه) | [attachments/پرامپت شروع ساخت برنامه.txt](<attachments/پرامپت شروع ساخت برنامه.txt>) | ورودی پروژه | مرجع اصلی — الزامی |
| قوانین همیشگی پروژه (نسخه 2.0 — اصول + ضمیمه A معادل ERP) | RULES.md | — | الزامی |
| بازبینی ۵۰ ایجنت (تجمیع) | review/AGENT_REVIEW_50.md | ۰-۲ | Implemented |
| امکان‌سنجی محیط | phase0/ENVIRONMENT_ASSESSMENT.md | ۰ | Implemented |
| نیازمندی‌های کسب‌وکار | phase1/BUSINESS_REQUIREMENTS.md | ۱ | Implemented |
| نیازمندی‌های عملیاتی | phase1/FUNCTIONAL_REQUIREMENTS.md | ۱ | Implemented |
| نیازمندی‌های غیرعملیاتی | phase1/NON_FUNCTIONAL_REQUIREMENTS.md | ۱ | Implemented |
| الزامات قانونی و مالیاتی ایران | phase1/LEGAL_TAX_REQUIREMENTS.md | ۱ | Implemented |
| Risk Register | phase1/RISK_REGISTER.md | ۱ | Implemented |
| واژه‌نامه | phase1/GLOSSARY.md | ۱ | Implemented |
| کاتالوگ Use Case | phase1/USE_CASE_CATALOG.md | ۱ | Implemented |
| سند معماری | phase2/ARCHITECTURE.md | ۲ | Implemented |
| نقشه ماژول‌ها و مالکیت داده | phase2/MODULE_DEPENDENCIES.md | ۲ | Implemented |
| ERD اولیه | phase2/ERD.md | ۲ | Implemented |
| دیکشنری پایگاه داده | phase2/DATABASE_DICTIONARY.md | ۲ | Implemented |
| قراردادهای API | phase2/API_CONTRACTS.md | ۲ | Implemented |
| معماری امنیت | phase2/SECURITY_ARCHITECTURE.md | ۲ | Implemented |
| معماری استقرار | phase2/DEPLOYMENT_ARCHITECTURE.md | ۲ | Implemented |
| ADRها (۲۱ تصمیم — از جمله ADR-016/017 حل Q01/Q17، ADR-018/019 فاز ۳.۵، ADR-020 کدینگ یونیک و ADR-021 تم پویا) | phase2/decisions/ADR-*.md | ۲-۴ | Implemented |
| رجیستری مرکزی تصمیمات | DECISIONS.md | ۲-۳ | Implemented (بند ۵۱) |
| سند Design System | phase3/DESIGN_SYSTEM.md | ۳ | Implemented — پیاده‌سازی: Tested (گیت ماشینی) |
| برنامه تفصیلی فاز ۳ | phase3/PHASE3_PLAN.md | ۳ | Implemented — گام‌های ۱۰گانه: Tested/Pending |
| SPEC پیاده‌سازی فاز ۳ | phase3/IMPLEMENTATION_SPEC.md | ۳ | Implemented |
| گزارش پایان فاز ۳ | reports/PHASE3_REPORT.md | ۳ | Implemented |
| گزارش ممیزی مخزن (دستور ممیزی ۱۴۰۵/۰۹/۱۷) | reports/REPO_AUDIT.md | ممیزی | Implemented |
| بسته تأیید بصری فاز ۳/۳.۵ (تصاویر دو تم + چک‌لیست مرور) | phase3/VISUAL_CONFIRMATION.md | ۳-۳.۵ | Implemented — تأیید نهایی: Pending صاحب برنامه |
| پلان فاز ۳.۵ — نگاشت دستورهای صاحب برنامه | phase3/PHASE35_OWNER_REVISION_PLAN.md | ۳.۵ | Implemented (گیت ماشینی) + تأییدشده (صاحب برنامه ۱۴۰۵/۰۹/۱۷) |
| ADR-018 (لایه دامنه + لاگ/بازگردانی) و ADR-019 (هشدارها/ماهیت/پیش‌نمایش مرتب‌سازی/قانون ۲۳) | phase2/decisions/ADR-018.md + phase2/decisions/ADR-019.md | ۳.۵ | Implemented |
| پلان فاز ۴-الف — کدینگ یونیک چهارسطحی (دستور صاحب برنامه + اصلاحیه ۶ رقم مستقل) | phase4/PHASE4_PLAN.md | ۴-الف | Implemented (گیت ماشینی سبز) |
| بسته تأیید بصری صفحات کدینگ (دو تم) | phase4/screenshots/ | ۴-الف | Implemented — تأیید نهایی: Pending صاحب برنامه |
| کدینگ یونیک در قرارداد API | phase2/API_CONTRACTS.md (بخش ۷.۶) | ۴-الف | Implemented (قرارداد client — endpoint فاز ۴) |
| طراحی Workflow ریلیز آینده | release/RELEASE_WORKFLOW.md | ممیزی | Implemented (طراحی — اجرا در فاز ۴+) |
| گارد هم‌گامی اسناد | ../scripts/check_status_sync.py + ../.github/workflows/status-sync.yml | ممیزی | Implemented (ADR-017) |
| گارد اسکریپت‌های ویندوز (bat: فقط-ASCII + CRLF) | ../scripts/check_win_bundle.py + ../.github/workflows/ci-backend.yml | ۴-ب | Implemented (رفع ریشه خطای START.bat — 0.6.2) |
| کد Frontend فاز ۳ + لایه دامنه ۳.۵ + کدینگ یونیک ۴-الف | ../frontend/ | ۳-۴ | Implemented (۱۸۸ تست + سه گارد + CI) |
| CI فاز ۳ | ../.github/workflows/phase3-ui.yml | ۳ | Implemented |
| نقشه راه | ../ROADMAP.md | ۰-۲ | Implemented |
| وضعیت پروژه | ../PROJECT_STATUS.md | — | زنده |
| تصمیمات نیازمند تأیید | OPEN_QUESTIONS.md | — | زنده |
| گزارش‌های پایان فاز | reports/phaseX.md | هر فاز | ۳ منتشر شد |

## قواعد حاکمیت اسناد

1. قالب سربرگ همه اسناد: جدول مشخصه (محصول، نوع، نسخه، تاریخ، وضعیت) + وضعیت فقط با واژگان بند ۵۸.
2. تک‌منبع حقیقت: داده فقط در سند مالکش ذخیره و در سایر اسناد لینک می‌شود؛ تکرار ممنوع.
3. هم‌گامی کامیت واحد: تغییر API_CONTRACTS ← به‌روزرسانی MODULE_DEPENDENCIES/DATABASE_DICTIONARY در همان PR؛ تغییر معماری ← ADR جدید؛ پایان فاز ← ROADMAP + PROJECT_STATUS + CHANGELOG.
4. DECISIONS/ADR: هر تصمیم معماری در `phase2/decisions/ADR-*.md` ثبت و در فهرست ADRها ایندکس می‌شود.
5. اصطلاحات: فارسی برای توضیحات؛ نام کلاس/API/جدول انگلیسی استاندارد (بند ۶۰)؛ واژه‌نامه رسمی: [phase1/GLOSSARY.md](phase1/GLOSSARY.md).
