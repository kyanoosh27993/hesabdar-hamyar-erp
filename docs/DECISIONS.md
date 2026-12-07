# DECISIONS — رجیستری مرکزی تصمیمات معماری — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | رجیستری مرکزی تصمیمات (بند ۵۱ پرامپت مادر + قاعده ایندکس ADR) |
| نسخه | 1.2 |
| تاریخ | ۱۴۰۵/۰۹/۱۷ |
| وضعیت | Implemented — هم‌گام با پوشه [phase2/decisions/](phase2/decisions/) |

> قاعده: هر ADR جدید هم‌زمان در این رجیستری و [phase2/decisions/INDEX.md](phase2/decisions/INDEX.md) ثبت می‌شود؛ شماره‌گذاری پیوسته؛ بازنویسی ADR پذیرفته‌شده ممنوع (اصلاح = ADR جدید با وضعیت «جاگزین‌شده» در ADR قبلی).

## رجیستری ADR-001 تا ADR-019

| ADR | عنوان کوتاه | وضعیت | سؤال باز مرتبط |
|---|---|---|---|
| [ADR-001](phase2/decisions/ADR-001.md) | دامنه اولین تحویل بر مبنای بند ۶۱ | پیش‌فرض امن | Q02 |
| [ADR-002](phase2/decisions/ADR-002.md) | پشته فناوری پایه + سیاست CI-only | پیش‌فرض امن | Q16 |
| [ADR-003](phase2/decisions/ADR-003.md) | چهار لایه + ماژول‌های عمودی + SharedKernel | پیش‌فرض امن | — |
| [ADR-004](phase2/decisions/ADR-004.md) | Multi-Tenant: shared-schema + tenant_id + RLS | پیش‌فرض امن | Q05، Q06 |
| [ADR-005](phase2/decisions/ADR-005.md) | واحد پایه پول = ریال؛ تومان نمایشی؛ گرد کردن Half-Up | پیش‌فرض امن | Q03، Q04 |
| [ADR-006](phase2/decisions/ADR-006.md) | مدل تقویم OFFICIAL/ALGORITHMIC؛ ذخیره ISO؛ نمایش شمسی | پیش‌فرض امن | Q20 |
| [ADR-007](phase2/decisions/ADR-007.md) | تثبیت قرارداد GridQuery v1 در فاز ۲ | پیش‌فرض امن | — |
| [ADR-008](phase2/decisions/ADR-008.md) | آماده‌سازی مؤدیان در فاز ۲ + Outbox؛ Gateway فاز ۹ | پیش‌فرض امن | Q14 |
| [ADR-009](phase2/decisions/ADR-009.md) | State Machine سند و حفاظت دفاتر قانونی | پیش‌فرض امن | — |
| [ADR-010](phase2/decisions/ADR-010.md) | فاز ۳ با داده آزمایشی برچسب‌خورده | پیش‌فرض امن | — |
| [ADR-011](phase2/decisions/ADR-011.md) | CQRS خفیف، FluentValidation، Serilog+OTel، Quartz.NET، EF Core | پیش‌فرض امن | — |
| [ADR-012](phase2/decisions/ADR-012.md) | سه حالت Online/Degraded/Offline + Outbox خروجی‌های بیرونی | پیش‌فرض امن | Q09، Q14 |
| [ADR-013](phase2/decisions/ADR-013.md) | پشته Frontend فاز ۳ + بودجه عملکرد Grid (۲۵۰ms) | پیش‌فرض امن — آغاز فاز ۳ | — |
| [ADR-014](phase2/decisions/ADR-014.md) | فونت آفلاین Vazirmatn woff2 (OFL) در مخزن | پیش‌فرض امن | Q18 |
| [ADR-015](phase2/decisions/ADR-015.md) | بسته سیاست‌های اجرای فاز ۳ (WCAG AA، Shamsi گارددار، مشاهده سند، UI-Sample-Data، مرز RULES) | پیش‌فرض امن | Q15‌، Q20 — (Q01/Q17 به ADR-016/017 منتقل شد) |
| [ADR-016](phase2/decisions/ADR-016.md) | دامنه RULES: اصول ۲۲‌گانه الزامی + ERP-ize گاردها (ضمیمه A) | پذیرفته‌شده — مصوب ممیزی صاحب برنامه | **Q01 — تعیین تکلیف شد** |
| [ADR-017](phase2/decisions/ADR-017.md) | الگوی هم‌گامی مستندات/انتشار این مخزن + گارد status-sync | پذیرفته‌شده — مصوب ممیزی صاحب برنامه | **Q17 — تعیین تکلیف شد** |
| [ADR-018](phase2/decisions/ADR-018.md) | لایه دامنه سند سمت کلاینت + صفحه لاگ ممیزی با بازگردانی + قواعد وضعیت صاحب برنامه | پذیرفته‌شده — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۸ | فاز ۳.۵ |
| [ADR-019](phase2/decisions/ADR-019.md) | سه هشدار مالی + ماهیت حساب در کدینگ + پیش‌نمایش مرتب‌سازی با PDF + قانون ۲۳ ممیزی زبان فارسی | پذیرفته‌شده — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۸ | فاز ۳.۵ نسخه ۲ |

## راهنمای استفاده ایجنت‌ها

- قبل از هر تغییر روی API/Database/Design System/قراردادهای بین‌ماژولی: ADR مرتبط همین جدول را بخوانید (دستور کنترلی — بررسی وابستگی).
- هر تعارض نیازمندی: به [OPEN_QUESTIONS.md](OPEN_QUESTIONS.md) ارجاع دهید، خودسرانه حل نکنید.
- تصمیم جدید یا تغییر تصمیم: ADR جدید + ثبت هم‌زمان اینجا و INDEX؛ هیچ تصمیمی خارج از این رجیستری معتبر نیست.
