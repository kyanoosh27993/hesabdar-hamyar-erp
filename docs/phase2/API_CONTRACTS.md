# قراردادهای API اولیه — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | قراردادهای API اولیه — آیتم ۷ بند ۶۱ پرامپت مادر (Contract-first بند ۵۲) |
| فاز | ۲ — معماری و طراحی سیستم |
| نسخه | 1.0 |
| تاریخ | ۱۴۰۵/۰۹/۱۶ |
| وضعیت | Implemented — در انتظار تأیید صاحب برنامه |
| مکمل‌ها | [ERD.md](ERD.md) · [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md) · [MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md) (نویسنده موازی W5) · [ARCHITECTURE.md](ARCHITECTURE.md) |
| ورودی‌ها | پرامپت مادر (بندهای ۳۵، ۴۰، ۵۲) · docs/review/AGENT_REVIEW_50.md (DEC-07، توافق ۹ و ۱۴، تعارض ۸) · docs/OPEN_QUESTIONS.md |

> **یادداشت دامنه:** این سند «قراردادهای API اولیه» است (بند ۶۱): **هسته مشترک کامل تعریف شده** و گروه‌های endpoint ماژول‌های پیرامونی (تولید/پیمانکاری، خزانه کامل، Hospitality) در طراحی همان ماژول‌ها با همین قواعد تکمیل می‌شوند. قراردادهای زیر قبل از پیاده‌سازی تثبیت می‌شوند (بند ۵۲) و هر تغییر نیازمند بررسی وابستگی است (دستور کنترلی).

---

## ۱. اصول قرارداد

| # | اصل | شرح | مرجع |
|---|---|---|---|
| ۱ | REST + OpenAPI | همه endpointها با OpenAPI 3.1 مستند و قابل تولید Client هستند؛ این سند سه قرارداد نمونه کامل دارد و بقیه گروه‌ها در جدول بخش ۵ تعریف‌اند | بند ۵۲ |
| ۲ | نسخه‌بندی additive | پایه `/api/v1`؛ تغییرات فقط **افزودنی** (فیلد اختیاری جدید، endpoint جدید). هر تغییر شکست‌دهنده = نسخه `/api/v2` + ADR + بررسی وابستگی | بند ۵۲-۵۳ |
| ۳ | احراز هویت Bearer | توکن دسته کوتاه‌عمر JWT + Refresh Token با چرخش؛ کنتکست فعال (شرکت/شعبه/سال مالی) از توکن خوانده می‌شود، نه از ورودی کاربر | بند ۴۱ |
| ۴ | Idempotency-Key | همه POSTهای ایجادکننده سند مالی هدر `Idempotency-Key: <uuid>` الزامی دارند؛ تکرار همان کلید = بازگشت همان نتیجه؛ همان کلید با بدنه متفاوت = خطای `ERR-409-IDEMPOTENCY` | توافق ۱۴ بازبینی |
| ۵ | فیلدهای رزرو پاسخ | هر پاسخ موفق شامل بلوک `meta` با `schema_version, tenant_id, branch_id, fiscal_year_id` است؛ Client موظف به خواندن `schema_version` برای سازگاری آینده است | بند ۵۲ |
| ۶ | خطای یکنواخت | همه خطاها با قالب ProblemDetails سفارشی (بخش ۳) — پیام عدم دسترسی همیشه شماره فرم و کد خطا دارد | بند ۴۰ |
| ۷ | مجوز سمت سرور | مخفی‌کردن دکمه در Frontend جایگزین کنترل Backend نیست؛ هر endpoint مجوز لازم خود را اعمال و هر پاسخ فهرستی، `actions[]` مجوزمحور ردیف را محاسبه می‌کند | بند ۴۰ |
| ۸ | Grid سرور-سمت | همه فهرست‌ها با GridQuery v1 (بخش ۴)؛ فیلتر/سورت/جستجو/صفحه‌بندی روی سرور، هیچ بارگذاری کامل رکوردها در مرورگر ممنوع | بند ۳۵ |
| ۹ | Trace پذیری | هدر `X-Trace-Id` (یا تولید سرور) در پاسخ و در `trace_id` خطاها و audit_log بازتاب می‌یابد | بند ۴۰ |
| ۱۰ | عدد در بانک انگلیسی | اعداد در UI فارسی، در بانک/API انگلیسی؛ ورودی کاربر با `toEnglishDigits` نرمال می‌شود | RULES ق۱ · Q01 |

**پاکت پاسخ استاندارد v1:**

```json
{
  "meta": {
    "schema_version": "1.0",
    "tenant_id": "3f6a2c9e-…",
    "branch_id": "8b1d4f02-…",
    "fiscal_year_id": "c25e9a71-…"
  },
  "data": { }
}
```

**مبالغ در JSON:** مبلغ به‌صورت **رشته عددی** (`"100000000"`) بر حسب ریال ارسال می‌شود تا از خطای دقت اعشاری در تجزیه JSON جلوگیری شود (`numeric(18,0)` از مرز امن عدد صحیح JavaScript بزرگ‌تر است).

---

## ۲. قرارداد خطای یکنواخت (ProblemDetails سفارشی — بند ۴۰)

بدنه خطا مطابق RFC 9457 (ProblemDetails) با فیلدهای افزوده `error_code` و `form_no`:

```json
{
  "type": "https://api.hesabdar-hamyar.ir/errors/forbidden",
  "title": "عدم دسترسی",
  "status": 403,
  "detail": "مجوز قطعی‌کردن سند را ندارید.",
  "instance": "/api/v1/journal-entries/c25e9a71-…/finalize",
  "error_code": "ERR-403-F12-Finalize",
  "form_no": "F12",
  "trace_id": "tr-20260601-000123",
  "field_errors": []
}
```

**خانواده کدهای خطا:**

| الگوی error_code | معنا | HTTP | مرجع |
|---|---|---|---|
| `ERR-400-VAL-{Field}` | خطای اعتبارسنجی فیلد | 400 | بند ۱۳ (هشدار دقیق و قابل فهم) |
| `ERR-401-AUTH` | عدم احراز هویت / توکن نامعتبر | 401 | بند ۴۱ |
| `ERR-403-F{FormNo}-{Op}` | **عدم دسترسی — شماره فرم + عملیات** (Op ∈ View/Create/Edit/Delete/Print/Confirm/Finalize/Lock/Reopen/Export) | 403 | بند ۴۰ |
| `ERR-404-FOUND` | رکورد یافت نشد | 404 | — |
| `ERR-409-CONCURRENCY` | تعارض `row_version` (قفل خوش‌بینانه) | 409 | ستون استاندارد ERD |
| `ERR-409-IDEMPOTENCY` | همان Idempotency-Key با بدنه متفاوت | 409 | اصل ۴ |
| `ERR-409-STATE` | گذار غیرمجاز State Machine سند | 409 | DEC-09 · بخش ۷ |
| `ERR-422-UNBALANCED` | سند ناتراز بدون مجوز ثبت | 422 | بند ۱۳ · تعارض ۶ |
| `ERR-423-LOCKED` | منبع قفل (سند Finalized/Locked یا دوره بسته) | 423 | تعارض ۷ |
| `ERR-500-INTERNAL` | خطای داخلی — بدون افشای اطلاعات حساس | 500 | بند ۴۱ |

> `FormNo` در `ERR-403-F{FormNo}-{Op}` از **رجیستری شماره فرم‌ها** می‌آید که در فاز ۳ تثبیت می‌شود؛ در این سند مقدار `F12` صرفاً نمونه است.

---

## ۳. GridQuery v1 (DEC-07 — تثبیت‌شده در فاز ۲)

مشخصات عمومی موتور جدول داده Universal Data Grid (بند ۳۵). قرارداد از همین نسخه پایدار است؛ **پیاده‌سازی مرتب‌سازی چندستونی از فاز ۴** انجام می‌شود (تعارض ۸) — قرارداد از ابتدا کامل تعریف می‌شود تا فاز ۳ بدون Mock بسازد (توافق ۹ بازبینی).

### ۳-۱. بدنه درخواست

| فیلد | نوع | اجباری | شرح |
|---|---|---|---|
| `page` | integer ≥ 1 | بله | شماره صفحه (پیش‌فرض ۱) |
| `pageSize` | integer 1..1000 | بله | تعداد رکورد صفحه — **سقف ۱۰۰۰** |
| `sort[]` | آرایه | خیر | مرتب‌سازی چندستونی؛ حداکثر ۵ ستون؛ ترتیب آرایه = اولویت |
| `sort[].field` | string | بله | نام ستون قابل مرتب‌سازی (فهرست مجاز از سمت سرور اعتبارسنجی می‌شود) |
| `sort[].direction` | enum | بله | `asc` \| `desc` |
| `filters[]` | آرایه | خیر | فیلتر مستقل هر ستون؛ حداکثر ۲۰ شرط؛ ترکیب با AND |
| `filters[].field` | string | بله | نام ستون |
| `filters[].operator` | enum | بله | یکی از ۱۰ عملگر بند ۳۵ |
| `filters[].value` / `value2` | any | شرطی | مقدار؛ `between` هر دو را می‌خواهد؛ `empty/notEmpty` بدون مقدار |
| `search` | string | خیر | جستجوی سریع «شامل» روی ستون شرح استاندارد — اجرا با pg_trgm |
| `totals_fields[]` | آرایه از string | خیر | ستون‌های عددی درخواست‌شده برای زیرجمع سمت سرور (بند ۴۶) |

**۱۰ عملگر فیلتر (بند ۳۵ — عیناً):**

| عملگر | معنا | مقدار لازم | یادداشت پیاده‌سازی |
|---|---|---|---|
| `contains` | شامل | value | روی ستون‌های متنی هدف (شرح سند/نام) با **pg_trgm GIN** — جستجوی «مواد اولیه» باید سند با شرح «خرید مواد اولیه از شرکت پارس» را بیابد |
| `equals` | مساوی | value | تطبیق دقیق بر نوع واقعی داده |
| `notEquals` | مخالف | value | — |
| `startsWith` | شروع با | value | — |
| `endsWith` | پایان با | value | — |
| `gt` | بزرگ‌تر | value | عدد/تاریخ/مبلغ |
| `lt` | کوچک‌تر | value | عدد/تاریخ/مبلغ |
| `between` | بین دو مقدار | value و value2 | بازه شامل دو سر برای تاریخ/عدد |
| `empty` | خالی | ندارد | IS NULL یا رشته خالی |
| `notEmpty` | غیرخالی | ندارد | — |

### ۳-۲. بدنه پاسخ

| فیلد | شرح |
|---|---|
| `meta` | فیلدهای رزرو: `schema_version, tenant_id, branch_id, fiscal_year_id` |
| `data[]` | رکوردهای صفحه؛ هر ردیف شامل `id` و آرایه `actions[]` (عملیات مجوزمحور ردیف — بند ۳۵/۴۰) |
| `totals` | تجمیع سمت سرور **روی کل مجموعه فیلترشده** (نه فقط صفحه جاری) برای زیرجمع گزارش‌ها؛ کلیدها بر اساس `totals_fields` درخواست |
| `page` | `page, pageSize, total_count, total_pages` |

مقادیر مجاز `actions[]`: `view, edit, delete, print, lock, reopen, confirm, finalize, copy, history` — سرور با توجه به مجوز کاربر و وضعیت State Machine هر ردیف محاسبه می‌کند.

### ۳-۳. JSON Schema

```json
{
  "$schema": "https://json-schema.org/draft/2020-12/schema",
  "$id": "https://api.hesabdar-hamyar.ir/schemas/grid-query-v1.json",
  "title": "GridQuery v1",
  "type": "object",
  "required": ["page", "pageSize"],
  "properties": {
    "page":     { "type": "integer", "minimum": 1, "default": 1 },
    "pageSize": { "type": "integer", "minimum": 1, "maximum": 1000, "default": 50 },
    "sort": {
      "type": "array", "maxItems": 5,
      "items": {
        "type": "object", "required": ["field", "direction"],
        "properties": {
          "field":     { "type": "string" },
          "direction": { "enum": ["asc", "desc"] }
        }
      }
    },
    "filters": {
      "type": "array", "maxItems": 20,
      "items": {
        "type": "object", "required": ["field", "operator"],
        "properties": {
          "field":    { "type": "string" },
          "operator": { "enum": ["contains","equals","notEquals","startsWith","endsWith","gt","lt","between","empty","notEmpty"] },
          "value":    {},
          "value2":   {}
        }
      }
    },
    "search":        { "type": "string", "maxLength": 200 },
    "totals_fields": { "type": "array", "items": { "type": "string" } }
  }
}
```

### ۳-۴. مثال درخواست/پاسخ (فهرست اسناد حسابداری)

درخواست:

```json
{
  "page": 1,
  "pageSize": 50,
  "sort": [
    { "field": "doc_date", "direction": "desc" },
    { "field": "doc_no",   "direction": "desc" }
  ],
  "filters": [
    { "field": "status",      "operator": "notEquals", "value": "Voided" },
    { "field": "doc_date",    "operator": "between",   "value": "2026-06-01", "value2": "2026-06-30" },
    { "field": "description", "operator": "contains",  "value": "مواد اولیه" }
  ],
  "search": "خرید",
  "totals_fields": ["total_debit", "total_credit"]
}
```

پاسخ:

```json
{
  "meta": {
    "schema_version": "1.0",
    "tenant_id": "3f6a2c9e-1111-4aaa-8bbb-2222cccc3333",
    "branch_id": "8b1d4f02-4444-4bbb-9ccc-5555dddd6666",
    "fiscal_year_id": "c25e9a71-7777-4ccc-aeee-8888ffff9999"
  },
  "data": [
    {
      "id": "1a2b3c4d-0000-4eee-8fff-1111aaaa2222",
      "doc_no": 1201,
      "doc_date": "2026-06-15",
      "doc_type": "manual",
      "status": "Draft",
      "description": "خرید مواد اولیه از شرکت پارس",
      "total_debit": "150000000",
      "total_credit": "150000000",
      "actions": ["view", "edit", "delete", "confirm", "print", "copy", "history"]
    }
  ],
  "totals": { "total_debit": "4820000000", "total_credit": "4820000000" },
  "page": { "page": 1, "pageSize": 50, "total_count": 254, "total_pages": 6 }
}
```

---

## ۴. گروه‌های endpoint هسته (/api/v1)

> مجوزها با الگوی پیشنهادی `form.F{FormNo}.{Op}` نشان داده شده‌اند؛ رجیستری شماره فرم‌ها و مدل نهایی RBAC در فاز ۳/`SECURITY_ARCHITECTURE.md` تثبیت می‌شود. ستون «وضعیت قرارداد»: **پایه** = قرارداد کامل در این سند؛ **رزرو** = مسیر و معنا تعریف شده، جزئیات در طراحی فاز بعد تثبیت می‌شود.

### ۴-۱. Auth

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| POST | `/auth/login` | ورود (username/password؛ نرمال‌سازی اعداد) — خروجی access + refresh | عمومی (با Rate Limit بند ۴۱) | پایه |
| POST | `/auth/refresh` | تمدید توکن با چرخش refresh | توکن معتبر | پایه |
| POST | `/auth/logout` | ابطال نشست | توکن معتبر | پایه |
| GET | `/auth/me` | پروفایل + فهرست مجوزهای مؤثر + context فعال | توکن معتبر | پایه |
| PUT | `/auth/context` | انتخاب شرکت/شعبه/سال مالی فعال (بازتولید توکن با claims) | توکن معتبر | پایه |

### ۴-۲. Companies / Branches / FiscalYears

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/companies` | فهرست شرکت‌ها (GridQuery) | form.F01.View | پایه |
| POST / PUT | `/companies`, `/companies/{id}` | ایجاد/ویرایش شرکت | form.F01.Create/Edit | پایه |
| GET | `/branches` | فهرست شعب (GridQuery) | form.F02.View | پایه |
| POST / PUT / DELETE | `/branches/{id}` | مدیریت شعبه — حذف فقط منطقی | form.F02.* | پایه |
| GET / POST | `/fiscal-years` | فهرست/ایجاد سال مالی | form.F03.* | پایه |
| POST | `/fiscal-years/{id}/close` | فرایند مرحله‌ای بستن سال مالی | form.F03.Close | رزرو — قرارداد تفصیلی در فاز ۵ (بند ۱۵) |

### ۴-۳. Accounts (کدینگ حساب‌ها)

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/chart-versions` | فهرست نسخه‌های کدینگ (GridQuery) | form.F04.View | پایه |
| POST | `/chart-versions` و `/chart-versions/{id}/activate` | ایجاد نسخه / فعال‌سازی نسخه | form.F04.* | پایه |
| GET | `/accounts/tree?chart_version_id=` | درخت حساب‌ها | form.F05.View | پایه |
| GET | `/accounts` | فهرست حساب‌ها (GridQuery + pg_trgm) | form.F05.View | پایه |
| POST / PUT | `/accounts` | ایجاد/ویرایش حساب (کنترل والد هم‌نسخه) | form.F05.Create/Edit | پایه |
| GET | `/accounts/search?q=` | جستجوی سریع برای فرم سند | form.F05.View | پایه |

### ۴-۴. JournalEntries (اسناد — State Machine بخش ۷)

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/journal-entries` | فهرست اسناد (GridQuery + totals زیرجمع) | form.F12.View | پایه |
| POST | `/journal-entries` | ثبت سند (Idempotency-Key الزامی) | form.F12.Create | **نمونه کامل OpenAPI — بخش ۵** |
| GET / PUT | `/journal-entries/{id}` | مشاهده/ویرایش (فقط Draft/Approved) | form.F12.View/Edit | پایه |
| DELETE | `/journal-entries/{id}` | حذف **منطقی** (فقط Draft → Voided؛ حذف فیزیکی ممنوع) | form.F12.Delete | پایه |
| POST | `/journal-entries/{id}/validate` | اعتبارسنجی بدون تغییر وضعیت (پیش‌نمایش نتیجه) | form.F12.View | پایه |
| POST | `/journal-entries/{id}/confirm` | گذار به Approved | form.F12.Confirm | پایه |
| POST | `/journal-entries/{id}/finalize` | گذار به Finalized (قطعی — append-only) | form.F12.Finalize | **نمونه کامل OpenAPI — بخش ۵** |
| POST | `/journal-entries/{id}/reopen` | بازگشایی (محدود — جدول گذارهای بخش ۷) | form.F12.Reopen | پایه |
| POST | `/journal-entries/{id}/lock` | قفل سند | form.F12.Lock | پایه |
| GET | `/journal-entries/{id}/history` | تاریخچه تغییرات از audit_log | form.F12.View + History | پایه |
| GET / POST | `/journal-entries/{id}/attachments` | پیوست سند | form.F12.View/Create | پایه |

### ۴-۵. Parties / Items / Warehouses / Moves

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET / POST / PUT | `/parties`… | CRUD اشخاص (GridQuery + pg_trgm) | form.F21.* | پایه |
| GET | `/items`, `/items/{id}/tax-profile` | کالاها و وضعیت مالیاتی تاریخ‌دار | form.F22.* | پایه |
| POST / PUT | `/items`… | مدیریت کالا (واحد پایه، تبدیل تاریخ‌دار) | form.F22.* | پایه |
| GET / POST / PUT / DELETE | `/warehouses`… | مدیریت انبار نوع‌دار — حذف منطقی | form.F23.* | پایه |
| GET | `/inventory-moves` | فهرست حرکت‌های انبار (GridQuery) | form.F24.View | پایه |
| POST | `/inventory-moves` | رسید/حواله/انتقال/شمارش + اتصال سند خودکار | form.F24.Create | پایه |

### ۴-۶. Payments / Receipts (چندوجهی)

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/payments` | فهرست دریافت/پرداخت/انتقال (GridQuery) | form.F31.View | پایه |
| POST | `/payments` | ثبت تراکنش چندوجهی (نقد/بانک/چک — Idempotency-Key) | form.F31.Create | پایه |
| POST | `/payments/{id}/finalize` | قطعی‌سازی + تولید سند خودکار متصل | form.F31.Finalize | پایه |
| GET | `/payments/{id}/journal-entry` | مشاهده سند حسابداری متصل | form.F31.View | پایه |
| GET | `/bank-reconciliation/summary` | خلاصه مغایرت بانکی | form.F32.View | رزرو — جداول و عملیات کامل در طراحی خزانه‌داری (فاز ۶) |

### ۴-۷. TaxRules (فقط مدیریت مستند)

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/tax-rules` | فهرست قواعد و اجزا (GridQuery) | form.F41.View | پایه |
| POST / PUT | `/tax-rules`… | تعریف/ویرایش قاعده — `legal_document_id` اجباری در اجزای نرخ | form.F41.* | پایه |
| POST | `/tax-rules/{id}/revoke` | لغو قاعده (بدون حذف؛ تاریخ‌دار) | form.F41.Revoke | پایه |

> قواعد مالیاتی فقط **مدیریت مستند** هستند: هیچ نرخ/ماده‌ای ابداع یا در کد Hardcode نمی‌شود و هر نرخ به مستند قانونی ثبت‌شده متصل است (بند ۱۶-۱۷؛ RSK-02 — نیازمند تأیید کارشناسی برای هر مقدار پیکربندی).

### ۴-۸. Reports

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/reports/journal-daybook` | دفتر روزنامه (فیلتر سال مالی + بازه) | form.F51.View | پایه |
| GET | `/reports/general-ledger` | دفتر کل | form.F51.View | پایه |
| GET | `/reports/subsidiary-ledger` | دفتر معین (با ابعاد تفصیلی/مرکز هزینه/پروژه) | form.F51.View | پایه |
| GET | `/reports/account-ledger` | گردش حساب | form.F51.View | پایه |
| GET | `/reports/trial-balance` | تراز آزمایشی (با پارامترهای سال مالی) | form.F51.View | **نمونه کامل OpenAPI — بخش ۵** |
| GET | `/reports/profit-loss` | سود و زیان | form.F52.View | پایه |
| GET | `/reports/balance-sheet` | ترازنامه (ماتریس ۴ صورت مالی) | form.F52.View | رزرو — فاز ۵ |
| همه | `?format=json\|xlsx\|pdf` | خروجی Excel/PDF/چاپ سمت سرور | + Export | پایه — تاریخ Excel: ستون ISO + ستون نمایش شمسی (Q11 — نیازمند تأیید) |

### ۴-۹. Outbox / Integration

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/integration/outbox` | وضعیت صف ارسال مؤدیان (GridQuery) | مجوز مدیریت یکپارچه‌سازی | پایه |
| POST | `/integration/outbox/{id}/retry` | تلاش مجدد آیتم خطا | همان مجوز | پایه |

> تا تأمین دسترسی به سندباکس مؤدیان، ارسال در وضعیت `Blocked` می‌ماند (Q14) — قرارداد وضعیت‌ها کامل است اما **هیچ ادعای عملیاتی‌بودن اتصال وجود ندارد**.

### ۴-۱۰. Subscriptions / License

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| POST | `/license/activate` | فعال‌سازی لایسنس On-Premise (فایل امضاشده؛ Idempotency) | نقش نصب/سوپروایزر | پایه |
| GET | `/license/status` | وضعیت لایسنس (Active/Grace/Expired/ReadOnly) | توکن معتبر | پایه |
| GET / POST | `/subscriptions` | مدیریت اشتراک مستاجر (Cloud) | نقش پلتفرم | پایه |

### ۴-۱۱. Audit

| متد | مسیر | شرح | مجوز | وضعیت |
|---|---|---|---|---|
| GET | `/audit-log` | جستجوی رویدادهای حسابرسی (GridQuery) | مجوز ویژه Audit | پایه |

---

## ۵. سه قرارداد نمونه کامل (OpenAPI 3.1)

```yaml
openapi: 3.1.0
info:
  title: حسابدار همیار ERP — Core API v1 (نمونه قرارداد اولیه)
  version: 1.0.0
  description: |
    سه endpoint نمونه با قرارداد کامل: ثبت سند، قطعی‌سازی سند، تراز آزمایشی.
    مبالغ به‌صورت رشته عددی بر حسب ریال (numeric(18,0) پایه).
servers:
  - url: /api/v1
tags:
  - name: JournalEntries
  - name: Reports
security:
  - bearerAuth: []

paths:
  /journal-entries:
    post:
      tags: [JournalEntries]
      summary: ثبت سند حسابداری جدید
      description: >
        ایجاد سند در وضعیت Draft. هر دو هدر Idempotency-Key الزامی است.
        سند ناتراز فقط با allow_unbalanced=true و مجوز ویژه ثبت می‌شود (بند ۱۳/تعارض ۶).
      operationId: createJournalEntry
      parameters:
        - $ref: '#/components/parameters/IdempotencyKey'
      requestBody:
        required: true
        content:
          application/json:
            schema:
              $ref: '#/components/schemas/JournalEntryCreateRequest'
            example:
              fiscal_year_id: "c25e9a71-7777-4ccc-aeee-8888ffff9999"
              doc_date: "2026-06-15"
              doc_type: "manual"
              description: "خرید مواد اولیه از شرکت پارس"
              currency_unit: "IRR"
              lines:
                - line_no: 1
                  account_id: "aa11bb22-1111-4111-8111-1111aaa11111"
                  description: "خرید مواد اولیه"
                  debit: "150000000"
                  credit: "0"
                - line_no: 2
                  account_id: "aa11bb22-2222-4222-8222-2222aaa22222"
                  description: "بدهی به تأمین‌کننده"
                  debit: "0"
                  credit: "150000000"
      responses:
        '201':
          description: سند ایجاد شد
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/JournalEntryCreatedResponse'
        '400':
          description: اعتبارسنجی ناموفق
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/validation"
                title: "خطای اعتبارسنجی"
                status: 400
                detail: "مبالغ ردیف‌ها نامعتبر است."
                error_code: "ERR-400-VAL-lines"
                form_no: "F12"
                trace_id: "tr-20260615-000041"
                field_errors:
                  - field: "lines[1].credit"
                    error_code: "ERR-400-VAL-credit"
                    message: "مبلغ بستانکار باید رشته عددی غیرمنفی باشد."
        '401':
          description: عدم احراز هویت
          content: { application/json: { schema: { $ref: '#/components/schemas/ProblemDetails' } } }
        '403':
          description: عدم دسترسی (بند ۴۰)
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/forbidden"
                title: "عدم دسترسی"
                status: 403
                detail: "مجوز ایجاد سند حسابداری را ندارید."
                error_code: "ERR-403-F12-Create"
                form_no: "F12"
                trace_id: "tr-20260615-000042"
        '409':
          description: تعارض Idempotency
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/conflict"
                title: "تعارض درخواست تکراری"
                status: 409
                detail: "این Idempotency-Key قبلاً با بدنه متفاوت استفاده شده است."
                error_code: "ERR-409-IDEMPOTENCY"
                form_no: "F12"
                trace_id: "tr-20260615-000043"
        '422':
          description: سند ناتراز بدون مجوز
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/unbalanced"
                title: "سند ناتراز"
                status: 422
                detail: "جمع بدهکار و بستانکار برابر نیست؛ اختلاف 50،000 ریال."
                error_code: "ERR-422-UNBALANCED"
                form_no: "F12"
                trace_id: "tr-20260615-000044"
        '500':
          description: خطای داخلی (بدون افشای جزئیات)
          content: { application/json: { schema: { $ref: '#/components/schemas/ProblemDetails' } } }

  /journal-entries/{id}/finalize:
    post:
      tags: [JournalEntries]
      summary: قطعی‌سازی سند (گذار Approved → Finalized)
      description: >
        گذار به وضعیت Finalized طبق State Machine (DEC-09). پس از موفقیت، سند append-only است
        و هر تغییر آن فقط با سند اصلاحی متصل ممکن است. شرط‌ها: تراز کامل، validate موفق، دوره باز.
      operationId: finalizeJournalEntry
      parameters:
        - name: id
          in: path
          required: true
          schema: { type: string, format: uuid }
      responses:
        '200':
          description: گذار انجام شد
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/StateTransitionResponse'
              example:
                meta:
                  schema_version: "1.0"
                  tenant_id: "3f6a2c9e-1111-4aaa-8bbb-2222cccc3333"
                  branch_id: "8b1d4f02-4444-4bbb-9ccc-5555dddd6666"
                  fiscal_year_id: "c25e9a71-7777-4ccc-aeee-8888ffff9999"
                data:
                  id: "1a2b3c4d-0000-4eee-8fff-1111aaaa2222"
                  previous_status: "Approved"
                  status: "Finalized"
                  finalized_at: "2026-06-15T09:41:22Z"
                  audit_log_id: "90123"
        '403':
          description: عدم دسترسی به عملیات قطعی‌سازی
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/forbidden"
                title: "عدم دسترسی"
                status: 403
                detail: "مجوز قطعی‌کردن سند را ندارید."
                error_code: "ERR-403-F12-Finalize"
                form_no: "F12"
                trace_id: "tr-20260615-000045"
        '409':
          description: گذار غیرمجاز از وضعیت جاری
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/state"
                title: "گذار وضعیت غیرمجاز"
                status: 409
                detail: "سند در وضعیت Draft است؛ ابتدا باید تأیید شود."
                error_code: "ERR-409-STATE"
                form_no: "F12"
                trace_id: "tr-20260615-000046"
        '422':
          description: اعتبارسنجی تراز/دوره ناموفق
          content: { application/json: { schema: { $ref: '#/components/schemas/ProblemDetails' } } }
        '423':
          description: سند Locked یا دوره مالی بسته است
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/locked"
                title: "منبع قفل است"
                status: 423
                detail: "سند قفل شده است."
                error_code: "ERR-423-LOCKED"
                form_no: "F12"
                trace_id: "tr-20260615-000047"

  /reports/trial-balance:
    get:
      tags: [Reports]
      summary: تراز آزمایشی
      description: >
        تراز آزمایشی سال مالی با سطح تجمیع انتخابی (بند ۱۴).
        تاریخ‌ها ISO میلادی؛ نمایش شمسی فقط در UI (DEC-06).
      operationId: getTrialBalance
      parameters:
        - name: fiscal_year_id
          in: query
          required: true
          schema: { type: string, format: uuid }
        - name: from
          in: query
          required: false
          schema: { type: string, format: date }
          description: شروع بازه (پیش‌فرض: ابتدای سال مالی)
        - name: to
          in: query
          required: false
          schema: { type: string, format: date }
        - name: level
          in: query
          required: false
          schema: { type: integer, minimum: 1, maximum: 6, default: 4 }
          description: سطح تجمیع کدینگ (گروه/کل/معین/تفصیلی — بند ۱۱)
        - name: format
          in: query
          required: false
          schema: { type: string, enum: [json, xlsx, pdf], default: json }
      responses:
        '200':
          description: تراز آزمایشی متوازن یا با اختلاف گزارش‌شده
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/TrialBalanceResponse'
              example:
                meta:
                  schema_version: "1.0"
                  tenant_id: "3f6a2c9e-1111-4aaa-8bbb-2222cccc3333"
                  branch_id: "8b1d4f02-4444-4bbb-9ccc-5555dddd6666"
                  fiscal_year_id: "c25e9a71-7777-4ccc-aeee-8888ffff9999"
                data:
                  fiscal_year_id: "c25e9a71-7777-4ccc-aeee-8888ffff9999"
                  from: "2026-06-01"
                  to: "2026-06-30"
                  level: 4
                  rows:
                    - account_id: "aa11bb22-3333-4333-8333-3333aaa33333"
                      code: "1101"
                      title: "بانک (نمونه)"
                      level: 4
                      opening_debit: "500000000"
                      opening_credit: "0"
                      period_debit: "150000000"
                      period_credit: "20000000"
                      closing_debit: "630000000"
                      closing_credit: "0"
                  totals:
                    sum_debit: "630000000"
                    sum_credit: "630000000"
                    difference: "0"
                page: null
        '400':
          description: پارامتر نامعتبر (مثلاً سال مالی متعلق به شرکت دیگر)
          content: { application/json: { schema: { $ref: '#/components/schemas/ProblemDetails' } } }
        '403':
          description: عدم دسترسی به گزارش
          content:
            application/json:
              schema:
                $ref: '#/components/schemas/ProblemDetails'
              example:
                type: "https://api.hesabdar-hamyar.ir/errors/forbidden"
                title: "عدم دسترسی"
                status: 403
                detail: "مجوز مشاهده گزارش تراز آزمایشی را ندارید."
                error_code: "ERR-403-F51-View"
                form_no: "F51"
                trace_id: "tr-20260615-000048"

components:
  securitySchemes:
    bearerAuth:
      type: http
      scheme: bearer
      bearerFormat: JWT
  parameters:
    IdempotencyKey:
      name: Idempotency-Key
      in: header
      required: true
      schema: { type: string, format: uuid }
      description: کلید یکتای درخواست برای تضمین عدم تکرار ثبت سند مالی
  schemas:
    Meta:
      type: object
      description: فیلدهای رزرو همه پاسخ‌ها (بند ۵۲)
      required: [schema_version, tenant_id, branch_id, fiscal_year_id]
      properties:
        schema_version: { type: string, example: "1.0" }
        tenant_id:      { type: string, format: uuid }
        branch_id:      { type: string, format: uuid }
        fiscal_year_id: { type: string, format: uuid }
    ProblemDetails:
      type: object
      description: قالب خطای یکنواخت (RFC 9457 + error_code/form_no — بند ۴۰)
      required: [type, title, status, error_code]
      properties:
        type:    { type: string, format: uri }
        title:   { type: string }
        status:  { type: integer }
        detail:  { type: string }
        instance: { type: string, format: uri-reference }
        error_code: { type: string, example: "ERR-403-F12-Finalize" }
        form_no:    { type: string, example: "F12" }
        trace_id:   { type: string }
        field_errors:
          type: array
          items:
            type: object
            properties:
              field: { type: string }
              error_code: { type: string }
              message: { type: string }
    MoneyAmount:
      type: string
      pattern: '^[0-9]+$'
      description: مبلغ ریال به‌صورت رشته عددی (numeric(18,0))
    JournalEntryLineInput:
      type: object
      required: [line_no, account_id, debit, credit]
      properties:
        line_no:         { type: integer, minimum: 1 }
        account_id:      { type: string, format: uuid, description: حساب با is_postable=true }
        description:     { type: string, maxLength: 500 }
        cost_center_id:  { type: string, format: uuid, nullable: true }
        project_id:      { type: string, format: uuid, nullable: true }
        dim_party_id:    { type: string, format: uuid, nullable: true }
        debit:  { $ref: '#/components/schemas/MoneyAmount' }
        credit: { $ref: '#/components/schemas/MoneyAmount' }
    JournalEntryCreateRequest:
      type: object
      required: [fiscal_year_id, doc_date, doc_type, lines]
      properties:
        fiscal_year_id: { type: string, format: uuid }
        branch_id:      { type: string, format: uuid, nullable: true }
        doc_date:       { type: string, format: date, description: ISO میلادی }
        doc_type:       { type: string, enum: [manual, automatic, corrective, opening, closing, closing_temp, closing_perm, adjustment], default: manual }
        description:    { type: string, maxLength: 1000 }
        currency_unit:  { type: string, enum: [IRR, IRT], default: IRR, description: واحد قراردادی؛ ذخیره همیشه ریال (DEC-05) }
        allow_unbalanced: { type: boolean, default: false, description: فقط سند موقت با مجوز خاص (تعارض ۶) }
        source_module:   { type: string, nullable: true }
        source_doc_type: { type: string, nullable: true }
        source_doc_id:   { type: string, nullable: true }
        lines:
          type: array
          minItems: 2
          items: { $ref: '#/components/schemas/JournalEntryLineInput' }
    JournalEntryCreatedResponse:
      type: object
      required: [meta, data]
      properties:
        meta: { $ref: '#/components/schemas/Meta' }
        data:
          type: object
          properties:
            id:            { type: string, format: uuid }
            doc_no:        { type: integer, format: int64 }
            status:        { type: string, enum: [Draft] }
            total_debit:   { $ref: '#/components/schemas/MoneyAmount' }
            total_credit:  { $ref: '#/components/schemas/MoneyAmount' }
            difference:    { $ref: '#/components/schemas/MoneyAmount' }
    StateTransitionResponse:
      type: object
      required: [meta, data]
      properties:
        meta: { $ref: '#/components/schemas/Meta' }
        data:
          type: object
          properties:
            id:              { type: string, format: uuid }
            previous_status: { type: string, enum: [Draft, Approved, Finalized, Locked] }
            status:          { type: string, enum: [Draft, Approved, Finalized, Locked] }
            finalized_at:    { type: string, format: date-time, nullable: true }
            audit_log_id:    { type: string, description: شاهد Audit گذار }
    TrialBalanceRow:
      type: object
      properties:
        account_id:     { type: string, format: uuid }
        code:           { type: string, description: "کد حساب (نمونه — کدینگ واقعی هر شرکت در chart_versions)" }
        title:          { type: string }
        level:          { type: integer }
        opening_debit:  { $ref: '#/components/schemas/MoneyAmount' }
        opening_credit: { $ref: '#/components/schemas/MoneyAmount' }
        period_debit:   { $ref: '#/components/schemas/MoneyAmount' }
        period_credit:  { $ref: '#/components/schemas/MoneyAmount' }
        closing_debit:  { $ref: '#/components/schemas/MoneyAmount' }
        closing_credit: { $ref: '#/components/schemas/MoneyAmount' }
    TrialBalanceResponse:
      type: object
      required: [meta, data]
      properties:
        meta: { $ref: '#/components/schemas/Meta' }
        data:
          type: object
          properties:
            fiscal_year_id: { type: string, format: uuid }
            from: { type: string, format: date, nullable: true }
            to:   { type: string, format: date, nullable: true }
            level: { type: integer }
            rows:
              type: array
              items: { $ref: '#/components/schemas/TrialBalanceRow' }
            totals:
              type: object
              properties:
                sum_debit:  { $ref: '#/components/schemas/MoneyAmount' }
                sum_credit: { $ref: '#/components/schemas/MoneyAmount' }
                difference: { $ref: '#/components/schemas/MoneyAmount' }
```

> سایر endpointهای بخش ۴ در فاز ۳/۴ با همین الگو (schemas + examples + کدهای خطای بخش ۲) به مستند OpenAPI نهایی افزوده می‌شوند؛ کدهای حساب/مبالغ در مثال‌ها «داده نمونه»اند و هیچ کدینگ قطعی‌ای در این سند ابداع نشده است (DEC-10).

---

## ۶. قرارداد State Machine سند (DEC-09 — بند ۱۲)

**وضعیت‌ها:** `Draft` (پیش‌نویس) → `Approved` (تأییدشده) → `Finalized` (قطعی) → `Locked` (قفل)؛ به‌علاوه `Voided` (ابطال منطقی — فقط از Draft).

**قواعد کلی:** قطعی append-only است (ERD بخش ۵)؛ هر گذار رویداد audit با before/after ثبت می‌کند؛ سند ناتراز هرگز وارد گذار تأیید/قطعی نمی‌شود (تعارض ۶)؛ حذف فیزیکی اسناد ممنوع (Q10).

| # | گذار | عملیات API | مجوز لازم | شرایط گذار | شاهد Audit |
|---|---|---|---|---|---|
| ۱ | Draft → Approved | `POST /{id}/confirm` | `form.F{FormNo}.Confirm` | تراز کامل (بند ۱۳)؛ عدم `allow_unbalanced`؛ دوره مالی Open؛ اعتبارسنجی ابعاد الزامی حساب‌ها | audit_log(operation=`entry.confirm`) + reason اختیاری |
| ۲ | Approved → Finalized | `POST /{id}/finalize` | `form.F{FormNo}.Finalize` | تراز کامل؛ validate موفق؛ دوره مالی Open | audit + ثبت `finalized_at/by` |
| ۳ | Finalized → Locked | `POST /{id}/lock` | `form.F{FormNo}.Lock` | — | audit + ثبت `locked_at` |
| ۴ | Approved → Draft | `POST /{id}/reopen` | `form.F{FormNo}.Reopen` | دوره مالی Open | audit |
| ۵ | Finalized → Draft | `POST /{id}/reopen` | **مجوز ویژه بازگشایی سند قطعی** + reason اجباری | **فقط پیش از `ledger_registered_at`** (تعارض ۷)؛ پس از ثبت دفاتر ممنوع — فقط سند اصلاحی متصل | audit با `reason` اجباری + before/after کامل |
| ۶ | Draft → Voided | `DELETE /{id}` | `form.F{FormNo}.Delete` | فقط پیش‌نویس؛ حذف منطقی | audit |
| ۷ | Locked → * | — | **ممنوع از مسیر عمومی** | فقط فرایند مرحله‌ای بازیابی کنترل‌شده بستن سال مالی (بند ۱۵ — طراحی فاز ۵) | audit در چارچوب همان فرایند |

**قید مکمل:** گذار روی سندِ متعلق به سال مالی `SoftClosed/Closed` یا دوره بسته، با خطای `ERR-423-LOCKED` رد می‌شود؛ ویرایش سند Draft/Approved با تعارض `row_version` کنترل می‌شود (`ERR-409-CONCURRENCY`).

---

## ۷. قرارداد سند خودکار از ماژول‌ها (بند ۱۲ — توافق ۴ بازبینی)

هیچ ماژولی منطق حسابداری را تکرار نمی‌کند و مستقیماً ردیف سند دستکاری نمی‌کند؛ اثر مالی هر ماژول فقط از مسیر قرارداد زیر به هسته می‌رسد:

1. **منبع سند:** هر سند خودکار با سه‌گانه `(source_module, source_doc_type, source_doc_id)` ثبت می‌شود؛ این سه‌گانه یکتایی منطقی دارد تا ثبت دوباره رخ ندهد (مکمل Idempotency-Key).
2. **نوع سند:** سند خودکار با `doc_type='automatic'` و قرارداد State Machine یکسان ایجاد می‌شود — ماژول‌ها حق میان‌بر زدن گذارها را ندارند.
3. **اتصال تراکنش:** جدول مبدأ ستون اتصال به سند دارد (`payment_transactions.journal_entry_id`, `inventory_moves.journal_entry_id`)؛ قرارداد endpointهای اتصال (`GET /payments/{id}/journal-entry`) از همین قاعده پیروی می‌کند.
4. **Outbox برای بیرونی:** هر اثر بیرونی (ارسال به مؤدیان، درگاه پرداخت، POS) فقط از الگوی Outbox + Idempotency + Retry (جدول `moadian_outbox` به‌عنوان مرجع الگو — DEC-12) خارج می‌شود؛ هیچ فراخوانی بیرونی هم‌زمان با تراکنش مالی انجام نمی‌گیرد.

| منبع سند | نوع سند تولیدی | اتصال تراکنش | Outbox بیرونی |
|---|---|---|---|
| خزانه‌داری (`payment_transactions`) | `automatic` — دریافت/پرداخت/انتقال | `payment_transactions.journal_entry_id` | مؤدیان (صورتحساب مرتبط — فاز ۹) |
| انبار (`inventory_moves`) | `automatic` — رسید/حواله/انتقال/شمارش | `inventory_moves.journal_entry_id` | ندارد |
| خرید و فروش (فاز ۶) | `automatic` — فاکتور/برگشت | جدول فاکتور (طراحی ماژول) → سند | مؤدیان — صورتحساب الکترونیکی |
| Hospitality (فاز ۷) | `automatic` — Night Audit/Folio تسویه | Folio (طراحی ماژول) → سند | ندارد |

---

## ۷.۵ قراردادهای افزوده فاز ۳.۵ (ADR-018/019 — پیاده‌سازی client در `lib/domain/`؛ endpoint فاز ۴)

> این بخش افزوده ADR-018/019 است؛ تایپ‌های `frontend/src/lib/domain/` عیناً همین قرارداد را حمل می‌کنند
> و در فاز ۴ با endpointهای ASP.NET Core جایگزین می‌شوند (بدون تغییر UI).

| endpoint | متد | کارکرد | قرارداد |
|---|---|---|---|
| `/api/v1/documents/sort-preview` | POST | پیش‌نمایش تغییرات مرتب‌سازی بازه (بدون اعمال) — ورودی: `fyId, from, to`؛ خروجی: `SortRangeResult` + فهرست «شماره فعلی → شماره دائمی جدید» | `lib/domain/numbering.ts` — `planSortRange` |
| `/api/v1/fiscal-years/{fyId}/sort` | POST | اعمال مرتب‌سازی بر اساس تاریخ سند + تخصیص شماره دائمی + ورودی لاگ «شماره قبلی → جدید» | `store.ts — sortRange` |
| `/api/v1/audit-log` | GET | لاگ ریزدانه عملیات (کاربر/زمان/عملیات/سند/ریز تغییرات از→به) با فیلتر | `lib/domain/audit.ts` — `AuditEntry` |
| `/api/v1/audit-log/{id}/rollback` | POST | بازگردانی ورودی برگشت‌پذیر با نکات ایمنی (قفل/دفاتر/تراز/شماره اشغال‌شده) | `store.ts — rollback` |
| `/api/v1/accounts/{code}/nature` | PATCH | تنظیم ماهیت حساب (debit/credit/both) در کدینگ + لاگ | `store.ts — setAccountNature` |
| `/api/v1/documents/{id}/copy` | POST | کپی کامل سند به سال مالی مقصد (سند موقت جدید) | `store.ts — copyDoc` |
| `/api/v1/documents/{id}/rows-copy` | POST | کپی ردیف‌های انتخابی به سند مقصد (کنترل تراز مقصد) | `store.ts — copyRowsToDoc` |
| `/api/v1/documents/gap-number` | GET | شماره‌های جاافتاده و پیشنهاد شماره ثبت سند جدید | `lib/domain/warnings.ts` |

نکات: قواعد وضعیت (ثبت دائمی فقط برای اسناد مرتب‌شده؛ قفل فقط برای ثبت دائمی) باید سمت سرور نیز کنترل
شود؛ بازگردانی ورودی‌های مرتب‌سازی در فاز ۵ با کنترل دفاتر باز می‌شود (ADR-019 بند ۴).

---

## ۷.۶ قراردادهای کدینگ یونیک چهارسطحی (ADR-020 — پیاده‌سازی client در `lib/coding/` + store؛ endpoint فاز ۴)

> استاندارد اصلاح‌شدهٔ صاحب برنامه ۱۴۰۵/۰۹/۱۶: گروه بدون کد ← کل ۲ رقم ← معین **۶ رقم مستقل** (بدون
> الزام هم‌پیوندی با کد کل) ← معین۲ ۷ رقم ← تفصیلی ۹ رقم؛ یونیک بودن در هر سطح. تایپ‌های مرجع:
> `frontend/src/lib/coding/coding.ts` (`CodingData`, `KlAccount`, `MoinAccount`, `Moin2Account`,
> `TafsiliAccount`) — endpointها همین قرارداد را حمل می‌کنند.

| endpoint | متد | کارکرد | قرارداد |
|---|---|---|---|
| `/api/v1/coding/tree` | GET | درخت کامل کدینگ (گروه‌ها/کل/معین/معین۲/تفصیلی) با ماهیت و محل صورت مالی | `coding.ts — CodingData` |
| `/api/v1/coding/groups` | POST/PATCH/DELETE | افزودن/ویرایش/حذف گروه (بدون کد؛ حذف با گارد «دارای کل») | `store.ts — addGroup/updateGroup/deleteGroup` |
| `/api/v1/coding/kl` | POST/PATCH/DELETE | CRUD حساب کل با کد ۲ رقمی یونیک + اعتبارسنجی قالب/یونیک سمت سرور | `store.ts — addKl/updateKl/deleteKl` |
| `/api/v1/coding/moin` | POST/PATCH/DELETE | CRUD حساب معین با کد ۶ رقمی **مستقل** یونیک در کل سطح معین | `store.ts — addMoin/updateMoin/deleteMoin` |
| `/api/v1/coding/moin2` | POST/PATCH/DELETE | CRUD حساب معین۲ با کد ۷ رقمی یونیک | `store.ts — addMoin2/updateMoin2/deleteMoin2` |
| `/api/v1/coding/tafsili` | POST/PATCH/DELETE | CRUD حساب تفصیلی با کد ۹ رقمی یونیک + نوع شناور | `store.ts — addTafsili/updateTafsili/deleteTafsili` |
| `/api/v1/coding/closing-preview` | GET | پیش‌نمایش بستن حساب‌های موقت: مانده هر حساب موقت + حساب مقصد (سود و زیان/بهای تمام‌شده) | `coding.ts — computeClosingPlan` |
| `/api/v1/coding/closing-doc` | POST | ثبت سند بستن حساب‌های موقت (سند تراز با نوع closing) + لاگ | `store.ts — createClosingDoc` |

نکات: همه تغییرات کدینگ باید در audit با دیف «از چه به چه» ثبت شوند؛ حذف والد دارای زیرشاخه و تکرار
کد در هر سطح سمت سرور نیز رد می‌شود؛ معینِ دارای فرزند غیرقابل ثبت در سند است (برگ‌ها: معین بی‌فرزند/
معین۲/تفصیلی).

---

## ۸. قواعد تغییر قرارداد (دستور کنترلی + بند ۵۲)

1. هر تغییر روی API، Database یا قراردادهای بین ماژول‌ها باید **قبل از اجرا** از نظر وابستگی بررسی شود؛ تعارض گزارش می‌شود و خودسرانه حل نمی‌گردد.
2. تغییرات additive مجاز؛ هر تغییر شکست‌دهنده نیازمند `/api/v2` + ADR + مهاجرت نسخه‌دار (بند ۵۳).
3. هم‌گامی کامیت واحد (INDEX.md قاعده ۳): تغییر API_CONTRACTS → به‌روزرسانی MODULE_DEPENDENCIES و DATABASE_DICTIONARY در همان PR.
4. قراردادهای Hospitality/تولید در طراحی ماژول همان دامنه تثبیت می‌شوند و در این سند پیش‌بینی نشده‌اند — افزودن آن‌ها نیز مشمول همین قواعد است.
5. هیچ endpoint قراردادی نباید بدون مجوز سمت سرور و ثبت audit منتشر شود (بند ۴۰).

---

## ۹. موارد باز

1. **رجیستری شماره فرم‌ها** (`F{FormNo}`) و فهرست نهایی مجوزها — تثبیت در فاز ۳ (SECURITY_ARCHITECTURE/Design System).
2. **سیاست مدت عمر توکن‌ها، سقف Rate Limit و جزئیات چرخش Refresh** — در SECURITY_ARCHITECTURE.md؛ در این سند عددی ابداع نشده است.
3. **قرارداد تفصیلی بستن سال مالی** (`/fiscal-years/{id}/close`) — فاز ۵ طبق بند ۱۵.
4. **قالب payload مؤدیان و عملیات‌های Outbox** — پس از دسترسی به مستندات رسمی/سندباکس (Q14)؛ تا آن زمان وضعیت قرارداد `Blocked` است.
5. **خروجی دفاتر الکترونیکی و طب۴** — فقط پس از بررسی مستندات رسمی معتبر (بند ۱۴: فرمت را حدس نزن)؛ در این سند مسیر `format` رزرو شده است.
6. **پیاده‌سازی مرتب‌سازی چندستونی GridQuery** — قرارداد از فاز ۲ پایدار، اجرا از فاز ۴ (تعارض ۸).
7. **تطبیق مرجع متقابل با MODULE_DEPENDENCIES.md** — پس از انتشار سند W5، ستون مالکیت/وضعیت گروه‌های endpoint با آن هم‌گام می‌شود.
