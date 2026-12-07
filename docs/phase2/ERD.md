# ERD اولیه — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | ERD اولیه — آیتم ۶ بند ۶۱ پرامپت مادر |
| فاز | ۲ — معماری و طراحی سیستم |
| نسخه | 1.0 |
| تاریخ | ۱۴۰۵/۰۹/۱۶ |
| وضعیت | Implemented — در انتظار تأیید صاحب برنامه |
| مکمل‌ها | [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md) · [API_CONTRACTS.md](API_CONTRACTS.md) · [MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md) (نویسنده موازی W5 — پس از در دسترس بودن، تطبیق مرجع متقابل انجام می‌شود) |
| ورودی‌ها | پرامپت مادر (۱۸۳۳ خط) · docs/RULES.md · docs/review/AGENT_REVIEW_50.md · docs/OPEN_QUESTIONS.md · docs/phase0/ENVIRONMENT_ASSESSMENT.md |

> **یادداشت دامنه (مهم):** این سند «ERD اولیه» است (بند ۶۱). دامنه آن **هسته مشترک (Core)** است که کامل طراحی شده، به‌علاوه رزرو ستون‌ها و جداول مرجع برای ماژول‌های پیرامونی. جداول تولید، پیمانکاری، دارایی ثابت، حقوق و دستمزد و Hospitality (PMS/رستوران) در سند طراحی هر ماژول (فاز ۴ به بعد) با **مهاجرت نسخه‌دار** تکمیل می‌شوند (بند ۵۳ — تغییر مخرب بدون برنامه مهاجرت ممنوع). این سند هیچ‌گاه ادعای «کامل نهایی» ندارد.

---

## ۱. اصول طراحی پایگاه داده

| # | اصل | شرح | مرجع |
|---|---|---|---|
| ۱ | Multi-Tenant با shared-schema | همه جداول مستاجر‌دار دارای ستون `tenant_id` و ایزوله با Row Level Security پستگرس. یک Tenant شامل چند شرکت است؛ On-Premise با یک tenant پیش‌فرض راه‌اندازی می‌شود اما RLS غیرفعال نمی‌شود (یک کدبیس برای Cloud و On-Premise — بند ۴۴). | DEC-04 · Q05 · Q06 |
| ۲ | ستون‌های استاندارد اجباری | `tenant_id, company_id, fiscal_year_id, created_at, created_by, row_version` — جدول کامل در بند ۱-۲. | بند ۸ و ۵۲ |
| ۳ | واحد پایه مبالغ = ریال | همه ستون‌های مبلغ از نوع `numeric(18,0)` و بر حسب **ریال** ذخیره می‌شوند (مقیاس صفر). ستون `currency_unit` واحد قراردادی/ورودی سند را مشخص می‌کند (`IRR`/`IRT`)؛ تومان فقط لایه نمایش (×۱۰) است و هرگز ذخیره نمی‌شود. نرخ تبدیل ۱ تومان = ۱۰ ریال عیناً از بند ۱۰ پرامپت مادر است. گرد کردن: Half-Up مستند در ADR. | DEC-05 · Q03 · Q04 |
| ۴ | تاریخ: ذخیره ISO میلادی | همه تاریخ‌ها `date`/`timestamptz` به‌صورت ISO میلادی ذخیره و فقط در لایه نمایش شمسی رندر می‌شوند. تبدیل تنها در سرویس مرکزی تقویم (هیچ ماژولی تبدیل مستقل ندارد — بند ۹). داده تقویم در `calendar_years` با فلگ `OFFICIAL/ALGORITHMIC` تفکیک می‌شود. | DEC-06 |
| ۵ | Append-only برای اسناد قطعی و audit | سند در وضعیت `Finalized/Locked` و کل `audit_log` فقط‌افزایشی‌اند: `REVOKE UPDATE/DELETE` + Trigger نگهبان + ثبت هر گذار در audit. حذف فیزیکی اسناد مالی ممنوع؛ حذف فقط منطقی (`Voided`/`is_deleted`). | DEC-09 · تعارض ۷ · Q10 · RSK-09 |
| ۶ | ابعاد تراکنشی از فاز ۲ رزرو می‌شوند | ستون‌های `cost_center_id`, `project_id`, `dim_party_id` روی `journal_lines` از همین نسخه موجودند تا مهاجرت مخرب روی اسناد رخ ندهد. جداول مرجع ابعاد (`cost_centers`, `projects`) به‌صورت رزرو‌شده تعریف شده‌اند؛ مدیریت عملیاتی آن‌ها در فاز ۶ (ترتیب اصلاحی: مراکز هزینه قبل از بودجه/حقوق). | RSK-04 · توافق ۱۳ بازبینی |
| ۷ | رزرو فیلدهای مؤدیان از فاز ۲ | اینتاکد تاریخ‌دار (`item_tax_profile`)، شناسه‌های مالیاتی اشخاص، و جدول Outbox ارسال (`moadian_outbox`) از همین نسخه در ERD هستند تا پس از فاز ۶ مهاجرت مخرب نداشته باشیم. | توافق ۳ · DEC-08 · RSK-03 |
| ۸ | قاعده مالیاتی تاریخ‌دار و مستند | هیچ نرخ/قاعده مالیاتی در کد Hardcode نمی‌شود؛ نرخ‌ها فقط در `tax_rule_components` با `legal_document_id` اجباری ثبت می‌شوند و دوره اعتبار با EXCLUDE کنترل می‌شود. | بند ۱۶-۱۷ · RSK-02 |
| ۹ | نسخه‌بندی کدینگ حساب‌ها | کدینگ نسخه‌دار و ممیزی‌پذیر: `chart_versions` (نسخه) + `chart_accounts` (حساب‌های متعلق به نسخه). | بند ۱۱ |
| ۱۰ | State Machine اسناد | وضعیت سند (`Draft→Approved→Finalized→Locked`) در ستون `status` با گذارهای مجاز قراردادی (سند API_CONTRACTS، بخش ۷)؛ قطعی append-only؛ بازگشایی محدود. | DEC-09 · بند ۱۲ |

### ۱-۲. ستون‌های استاندارد اجباری

هر جدول تراکنشی/مالی این شش ستون را دارد؛ جداول مرجع سراسری (`permissions`, `plans`, `legal_documents`, `calendar_years`) فاقد `tenant_id` هستند و خارج از RLS با نقش محدودِ مدیریت پلتفرم نوشته می‌شوند.

| ستون | نوع | اجباری | شرح |
|---|---|---|---|
| `tenant_id` | uuid | بله (جداول مستاجر‌دار) | مرجع `tenants.id`؛ منبع حقیقت آن از توکن احراز هویت می‌آید، نه ورودی کاربر |
| `company_id` | uuid | بله (جداول شرکت‌محور) | مرجع `companies.id`؛ جداول سطح tenant (مثل `users`) بدون آن |
| `fiscal_year_id` | uuid | در جداول مالی/تراکنشی: بله؛ مرجع: خیر | مرجع `fiscal_years.id`؛ مبنای همه گزارش‌های دوره‌ای |
| `created_at` | timestamptz | بله | `DEFAULT now()` |
| `created_by` | uuid | خیر | `NULL` = عملیات سیستمی/مهاجرت؛ در عملیات کاربر مقدار اجباری منطقی |
| `row_version` | bigint | بله | `DEFAULT 1`؛ قفل خوش‌بینانه — به‌روزرسانی با شرط `row_version = :sent` وگرنه خطای `ERR-409-CONCURRENCY` |

ستون‌های مکملِ پیشنهادی برای جداول تغییرپذیر: `updated_at`, `updated_by`؛ و برای حذف نرم `is_deleted`/`deleted_at` (RSK-09). جداول append-only این مکمل‌ها را ندارند.

---

## ۲. نمودار ERD هسته

```mermaid
erDiagram
    tenants ||--o{ companies : "شامل شرکت‌ها"
    companies ||--o{ branches : "شامل شعب"
    companies ||--o{ fiscal_years : "سال‌های مالی"
    fiscal_years ||--o{ fiscal_periods : "دوره‌های مالی"
    tenants ||--o{ users : "کاربران"
    tenants ||--o{ roles : "نقش‌ها"
    users ||--o{ user_roles : "ترکیب کاربر/نقش"
    roles ||--o{ user_roles : "ترکیب کاربر/نقش"
    roles ||--o{ role_permissions : "مجوز نقش"
    permissions ||--o{ role_permissions : "مجوز نقش"
    users ||--o{ user_permissions : "مجوز مستقیم"
    permissions ||--o{ user_permissions : "مجوز مستقیم"
    plans ||--o{ subscriptions : "طرح اشتراک"
    tenants ||--o{ subscriptions : "اشتراک مستاجر"
    subscriptions ||--o{ license_activations : "فعال‌سازی لایسنس"
    companies ||--o{ chart_versions : "نسخه‌های کدینگ"
    chart_versions ||--o{ chart_accounts : "حساب‌ها"
    chart_accounts ||--o{ chart_accounts : "درخت والد/فرزند"
    companies ||--o{ journal_entries : "اسناد حسابداری"
    fiscal_years ||--o{ journal_entries : "سال مالی"
    journal_entries ||--o{ journal_lines : "ردیف‌های سند"
    chart_accounts ||--o{ journal_lines : "حساب ردیف"
    cost_centers |o--o{ journal_lines : "بعد مرکز هزینه"
    projects |o--o{ journal_lines : "بعد پروژه"
    parties |o--o{ journal_lines : "تفصیلی شناور"
    companies ||--o{ parties : "اشخاص"
    companies ||--o{ item_groups : "گروه کالا"
    item_groups ||--o{ items : "کالا/خدمت"
    units_of_measure ||--o{ items : "واحد پایه"
    items ||--o{ item_uom_conversions : "تبدیل واحد تاریخ‌دار"
    units_of_measure ||--o{ item_uom_conversions : "واحد مقصد"
    items ||--o{ item_tax_profile : "وضعیت مالیاتی"
    tax_rules |o--o{ item_tax_profile : "قاعده مرجع"
    companies ||--o{ tax_rules : "قواعد مالیاتی"
    tax_rules ||--o{ tax_rule_components : "اجزای نرخ"
    legal_documents ||--o{ tax_rule_components : "مبنای قانونی"
    companies ||--o{ warehouses : "انبارها"
    items ||--o{ inventory_moves : "حرکت کالا"
    warehouses ||--o{ inventory_moves : "انبار مبدا/مقصد"
    inventory_moves }o--o| journal_entries : "سند خودکار متصل"
    companies ||--o{ payment_transactions : "تراکنش خزانه"
    parties |o--o{ payment_transactions : "طرف حساب"
    payment_transactions }o--o| journal_entries : "سند خودکار متصل"
    journal_entries ||--o{ attachments : "پیوست‌ها"
    companies ||--o{ moadian_outbox : "صف ارسال مؤدیان"
    tenants ||--o{ audit_log : "رویدادهای حسابرسی"

    journal_entries {
        uuid id PK
        uuid tenant_id FK
        uuid company_id FK
        uuid fiscal_year_id FK
        bigint doc_no
        date doc_date
        text doc_type
        text status
        numeric total_debit
        numeric total_credit
        text currency_unit
    }
    journal_lines {
        uuid id PK
        uuid entry_id FK
        int line_no
        uuid account_id FK
        uuid cost_center_id FK
        uuid project_id FK
        uuid dim_party_id FK
        numeric debit
        numeric credit
    }
```

> جداول واسط RBAC (`user_roles`, `role_permissions`) و جداول رزرو (`cost_centers`, `projects`, `item_groups`, `fiscal_periods`, `calendar_years`, `item_uom_conversions`, `payment_transaction_lines`, `attachments`) بخشی از هسته‌اند؛ مدل نهایی دسترسی در `SECURITY_ARCHITECTURE.md` (فاز ۲) تثبیت می‌شود و این ERD با آن هم‌گام خواهد شد (قاعده ۳ حاکمیت اسناد در INDEX.md).

---

## ۳. جداول هسته و DDL خلاصه

> بلوک‌های زیر **DDL خلاصه**اند (فیلدهای کلیدی + constraintهای مالی). فهرست کامل فیلد با شرح فارسی در [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md). پیش‌نیازها: `CREATE EXTENSION IF NOT EXISTS pg_trgm;` و `CREATE EXTENSION IF NOT EXISTS btree_gist;` و `gen_random_uuid()` (فرض PostgreSQL ≥ 13؛ نسخه دقیق در فاز ۴ تثبیت می‌شود).

### ۳-۱. ساختار سازمانی: tenants, companies, branches, fiscal_years

```sql
CREATE TABLE tenants (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                 text NOT NULL,
  slug                 text NOT NULL,
  default_currency_unit text NOT NULL DEFAULT 'IRR',
  deployment_mode      text NOT NULL DEFAULT 'cloud',   -- cloud | on_premise (Q06)
  is_active            boolean NOT NULL DEFAULT true,
  created_at           timestamptz NOT NULL DEFAULT now(),
  row_version          bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_tenant_slug UNIQUE (slug)
);

CREATE TABLE companies (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_code  text NOT NULL,
  title         text NOT NULL,
  legal_name    text,
  national_id   text,          -- شناسه ملی (شخص حقوقی)
  economic_code text,          -- کد/شناسه مالیاتی
  registration_no text,
  address text, city text, postal_code text, phone text, email text,
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(),
  created_by    uuid, row_version bigint NOT NULL DEFAULT 1,
  updated_at    timestamptz, updated_by uuid,
  CONSTRAINT uq_company_code UNIQUE (tenant_id, company_code)
);

CREATE TABLE branches (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id   uuid NOT NULL REFERENCES tenants(id),
  company_id  uuid NOT NULL REFERENCES companies(id),
  branch_code text NOT NULL,
  title       text NOT NULL,
  is_main     boolean NOT NULL DEFAULT false,
  address text, phone text,
  is_active   boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  created_by  uuid, row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_branch_code UNIQUE (company_id, branch_code)
);

CREATE TABLE fiscal_years (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id  uuid NOT NULL REFERENCES tenants(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  title      text NOT NULL,            -- نمایش شمسی مثل «۱۴۰۵»
  start_date date NOT NULL,            -- ISO میلادی (DEC-06)
  end_date   date NOT NULL,
  status     text NOT NULL DEFAULT 'Open', -- Open | SoftClosed | Closed
  closed_at  timestamptz, closed_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  created_by uuid, row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_fy_range CHECK (end_date > start_date),
  CONSTRAINT ck_fy_status CHECK (status IN ('Open','SoftClosed','Closed')),
  CONSTRAINT uq_fy_title UNIQUE (company_id, title),
  -- دو سال مالی هم‌پوشان در یک شرکت ممنوع (btree_gist):
  CONSTRAINT ex_fy_no_overlap EXCLUDE USING gist (
    company_id WITH =,
    daterange(start_date, end_date, '[]') WITH &&
  )
);
```

### ۳-۲. دوره‌ها و تقویم (رزرو DEC-06): fiscal_periods, calendar_years

```sql
CREATE TABLE fiscal_periods (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_id    uuid NOT NULL REFERENCES companies(id),
  fiscal_year_id uuid NOT NULL REFERENCES fiscal_years(id),
  period_no     smallint NOT NULL CHECK (period_no BETWEEN 1 AND 12),
  start_date    date NOT NULL,
  end_date      date NOT NULL,
  status        text NOT NULL DEFAULT 'Open',   -- Open | SoftClosed | Closed
  CONSTRAINT ck_period_range CHECK (end_date >= start_date),
  CONSTRAINT ex_period_no_overlap EXCLUDE USING gist (
    fiscal_year_id WITH =, daterange(start_date, end_date, '[]') WITH &&
  )
);

CREATE TABLE calendar_years (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  jalali_year  int NOT NULL,
  source       text NOT NULL,        -- OFFICIAL | ALGORITHMIC (تفکیک داده رسمی از الگوریتمی)
  is_leap      boolean NOT NULL,
  year_data    jsonb NOT NULL,       -- تعطیلات رسمی/اختصاصی، مناسبت‌ها، روزهای کاری
  reference_note text,               -- مرجع داده (مثلاً مؤسسه ژئوفیزیک دانشگاه تهران)
  created_at   timestamptz NOT NULL DEFAULT now(),
  row_version  bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_cal_source CHECK (source IN ('OFFICIAL','ALGORITHMIC')),
  CONSTRAINT uq_calendar_year UNIQUE (jalali_year)
);
-- بازه پوشش ۱۳۰۴–۱۵۰۰ مطابق توافق ۶ بازبینی؛ داده رسمی سال‌های دارای اعتبار فقط از مرجع رسمی
-- تأمین می‌شود (بند ۹؛ تأمین داده رسمی در فاز ۵ — ENVIRONMENT_ASSESSMENT بخش ۴).
```

### ۳-۳. امنیت و دسترسی: users, roles, permissions, user_roles, role_permissions, user_permissions

> مدل نهایی دسترسی (نقش‌ها، سطوح شعبه، سیاست‌ها) مالک‌شده توسط `SECURITY_ARCHITECTURE.md` است؛ اینجا فقط جداول پایه.

```sql
CREATE TABLE users (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            uuid NOT NULL REFERENCES tenants(id),
  username             text NOT NULL,           -- ورودی با toEnglishDigits نرمال می‌شود (RULES ق1)
  password_hash        text NOT NULL,           -- فقط هش؛ الگوریتم داخل رشته هش (RULES ق12)
  display_name         text NOT NULL,
  email text, phone text,
  is_active            boolean NOT NULL DEFAULT true,
  is_platform_admin    boolean NOT NULL DEFAULT false,
  must_change_password boolean NOT NULL DEFAULT false,
  failed_login_count   int NOT NULL DEFAULT 0,
  locked_until         timestamptz,             -- محدودسازی تلاش ورود (بند ۴۱)
  last_login_at        timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  row_version          bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_user_username UNIQUE (tenant_id, username)
);

CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  code text NOT NULL, title text NOT NULL, description text,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_role_code UNIQUE (tenant_id, code)
);

CREATE TABLE permissions (           -- مرجع سراسری (بدون tenant_id)
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL,                -- الگوی پیشنهادی: form.F{FormNo}.{Op} یا module.action
  title text NOT NULL,
  module_code text,
  form_no text,                      -- شماره یکتای فرم (بند ۴۰؛ رجیستری در فاز ۳ تثبیت می‌شود)
  CONSTRAINT uq_permission_code UNIQUE (code)
);

CREATE TABLE user_roles (
  user_id uuid NOT NULL REFERENCES users(id),
  role_id uuid NOT NULL REFERENCES roles(id),
  granted_by uuid, granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE role_permissions (
  role_id uuid NOT NULL REFERENCES roles(id),
  permission_id uuid NOT NULL REFERENCES permissions(id),
  granted_by uuid, granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_permissions (      -- استثنا/سرریز سطح کاربر
  user_id uuid NOT NULL REFERENCES users(id),
  permission_id uuid NOT NULL REFERENCES permissions(id),
  effect text NOT NULL,              -- grant | deny (اولویت deny؛ نهایی در SECURITY_ARCHITECTURE)
  reason text, granted_by uuid,
  granted_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, permission_id),
  CONSTRAINT ck_user_perm_effect CHECK (effect IN ('grant','deny'))
);
```

### ۳-۴. کدینگ حساب‌ها (نسخه‌دار): chart_versions, chart_accounts

```sql
CREATE TABLE chart_versions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  company_id   uuid NOT NULL REFERENCES companies(id),
  version_no   int NOT NULL,
  title        text NOT NULL,
  status       text NOT NULL DEFAULT 'Draft',   -- Draft | Active | Archived
  effective_from date,
  activated_at timestamptz, activated_by uuid,
  created_at   timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version  bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_chart_version_status CHECK (status IN ('Draft','Active','Archived')),
  CONSTRAINT uq_chart_version UNIQUE (company_id, version_no)
  -- در هر لحظه فقط یک نسخه فعال: ایندکس یکتای partial
  -- CREATE UNIQUE INDEX uq_chart_one_active_ix ON chart_versions (company_id) WHERE status = 'Active';
  -- (بخش ایندکس‌های بند ۴)
);

CREATE TABLE chart_accounts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id        uuid NOT NULL REFERENCES tenants(id),
  company_id       uuid NOT NULL REFERENCES companies(id),
  chart_version_id uuid NOT NULL REFERENCES chart_versions(id),
  parent_id        uuid REFERENCES chart_accounts(id),
  code             text NOT NULL,
  title            text NOT NULL,
  level            smallint NOT NULL CHECK (level >= 1),
  nature           text NOT NULL,            -- debit | credit (ماهیت حساب)
  statement_section text,                    -- محل نمایش در صورت‌های مالی (بند ۱۱)
  is_postable      boolean NOT NULL DEFAULT false, -- کنترل سطوح مجاز ثبت
  is_control       boolean NOT NULL DEFAULT false, -- حساب کنترلی
  is_floating      boolean NOT NULL DEFAULT false, -- تفصیلی شناور
  dim_party_required        boolean NOT NULL DEFAULT false, -- ارتباط حساب با اشخاص
  dim_cost_center_required  boolean NOT NULL DEFAULT false, -- ارتباط با مراکز هزینه
  dim_project_required      boolean NOT NULL DEFAULT false, -- ارتباط با پروژه
  dim_branch_required       boolean NOT NULL DEFAULT false, -- ارتباط با شعبه
  is_active        boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version      bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_account_nature CHECK (nature IN ('debit','credit')),
  CONSTRAINT uq_account_code UNIQUE (chart_version_id, code)
);
-- والد و فرزند باید متعلق به یک chart_version باشند (Trigger/منطق اپلیکیشن).
```

### ۳-۵. اسناد حسابداری: journal_entries, journal_lines, attachments

```sql
CREATE TABLE journal_entries (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  company_id      uuid NOT NULL REFERENCES companies(id),
  fiscal_year_id  uuid NOT NULL REFERENCES fiscal_years(id),
  branch_id       uuid REFERENCES branches(id),
  doc_no          bigint NOT NULL,             -- شماره یکتا در بازه شرکت/سال
  doc_date        date NOT NULL,               -- ISO میلادی؛ نمایش شمسی در UI
  doc_type        text NOT NULL,
  status          text NOT NULL DEFAULT 'Draft',
  description     text,
  currency_unit   text NOT NULL DEFAULT 'IRR', -- IRR | IRT (بند ۱۰؛ ذخیره همیشه ریال)
  total_debit     numeric(18,0) NOT NULL DEFAULT 0,
  total_credit    numeric(18,0) NOT NULL DEFAULT 0,
  allow_unbalanced boolean NOT NULL DEFAULT false, -- ناتراز فقط سند موقت با مجوز خاص (تعارض ۶)
  source_module   text, source_doc_type text, source_doc_id text, -- سند خودکار از ماژول‌ها
  finalized_at    timestamptz, finalized_by uuid,
  locked_at       timestamptz,
  ledger_registered_at timestamptz,            -- زمان ثبت در دفاتر/ارسال؛ پس از آن بازگشایی ممنوع (تعارض ۷)
  correction_of_entry_id uuid REFERENCES journal_entries(id), -- سند اصلاحی متصل
  created_at      timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version     bigint NOT NULL DEFAULT 1,
  updated_at      timestamptz, updated_by uuid,
  CONSTRAINT ck_entry_status CHECK (status IN ('Draft','Approved','Finalized','Locked','Voided')),
  CONSTRAINT ck_entry_type CHECK (doc_type IN
    ('manual','automatic','corrective','opening','closing','closing_temp','closing_perm','adjustment')),
  CONSTRAINT ck_entry_currency CHECK (currency_unit IN ('IRR','IRT')),
  CONSTRAINT ck_entry_unbalanced CHECK (allow_unbalanced = false OR status = 'Draft'),
  -- شماره سند یکتا در بازه (شرکت، سال مالی) — الزام بند ۱۲:
  CONSTRAINT uq_entry_doc_no UNIQUE (company_id, fiscal_year_id, doc_no)
  -- تراز سند (جمع بدهکار = جمع بستانکار): منطق اپلیکیشن هنگام ثبت +
  -- Constraint Trigger دفاع دوم DEFERRABLE روی گذار به Approved/Finalized
  -- (سند ناتراز فقط Draft با allow_unbalanced و ثبت مجوز در audit — بند ۱۳/تعارض ۶)
);

CREATE TABLE journal_lines (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  company_id     uuid NOT NULL REFERENCES companies(id),
  fiscal_year_id uuid NOT NULL REFERENCES fiscal_years(id),
  entry_id       uuid NOT NULL REFERENCES journal_entries(id),
  line_no        int NOT NULL,
  account_id     uuid NOT NULL REFERENCES chart_accounts(id),  -- FK حساب اجباری
  description    text,
  cost_center_id uuid REFERENCES cost_centers(id),   -- بعد مرکز هزینه (RSK-04)
  project_id     uuid REFERENCES projects(id),       -- بعد پروژه (RSK-04)
  dim_party_id   uuid REFERENCES parties(id),        -- تفصیلی شناور مرتبط با اشخاص
  debit          numeric(18,0) NOT NULL DEFAULT 0,   -- ریال
  credit         numeric(18,0) NOT NULL DEFAULT 0,   -- ریال
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_line_side CHECK (   -- هر ردیف فقط یک سمت با مبلغ مثبت
    (debit > 0 AND credit = 0) OR (credit > 0 AND debit = 0)
  ),
  CONSTRAINT uq_line_no UNIQUE (entry_id, line_no)
);

CREATE TABLE attachments (           -- پیوست اسناد (بند ۱۲)
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id    uuid NOT NULL REFERENCES tenants(id),
  company_id   uuid REFERENCES companies(id),
  entity_type  text NOT NULL,
  entity_id    uuid NOT NULL,
  file_name    text NOT NULL,
  content_type text,
  file_size    bigint NOT NULL CHECK (file_size > 0),
  storage_key  text NOT NULL,        -- Object Storage (بند ۷)
  sha256       char(64),
  uploaded_by  uuid, uploaded_at timestamptz NOT NULL DEFAULT now(),
  is_deleted   boolean NOT NULL DEFAULT false,   -- حذف منطقی فقط قبل از قطعی شدن سند مبدأ
  row_version  bigint NOT NULL DEFAULT 1
);
```

**دو رزرو ابعاد (بدون FK فعال تا فاز ۶):**

```sql
CREATE TABLE cost_centers (  -- رزرو فاز ۲؛ مدیریت عملیاتی فاز ۶ (RSK-04، توافق ۱۳)
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  code text NOT NULL, title text NOT NULL,
  cc_type text NOT NULL DEFAULT 'cost',   -- cost | revenue (مرکز هزینه/درآمد — بند ۲۴)
  parent_id uuid REFERENCES cost_centers(id),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_cc_type CHECK (cc_type IN ('cost','revenue')),
  CONSTRAINT uq_cost_center_code UNIQUE (company_id, code)
);

CREATE TABLE projects (      -- رزرو فاز ۲؛ جزئیات پیمانکاری/Job Costing در ماژول پیمانکاری
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  code text NOT NULL, title text NOT NULL,
  parent_id uuid REFERENCES projects(id),
  start_date date, end_date date,
  status text NOT NULL DEFAULT 'planned',   -- planned | in_progress | closed | canceled
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_project_code UNIQUE (company_id, code)
);
```

### ۳-۶. اشخاص: parties

```sql
CREATE TABLE parties (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_id    uuid NOT NULL REFERENCES companies(id),
  party_code    text NOT NULL,
  party_type    text NOT NULL,     -- customer | supplier | employee | other (بند ۲۱)
  kind          text NOT NULL,     -- natural (حقیقی) | legal (حقوقی)
  title         text NOT NULL,     -- نام کامل شخص/شرکت
  national_id   text,              -- شناسه ملی؛ برای حقوقی = «شناسه ملی خریدار» مؤدیان (توافق ۳)
  economic_code text,              -- کد اقتصادی/شناسه مالیاتی
  registration_no text,
  phone text, mobile text, email text, address text, city text, postal_code text,
  default_account_id uuid REFERENCES chart_accounts(id), -- حساب مرتبط پیش‌فرض (بند ۲۱)
  is_active     boolean NOT NULL DEFAULT true,
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version   bigint NOT NULL DEFAULT 1, updated_at timestamptz, updated_by uuid,
  CONSTRAINT ck_party_type CHECK (party_type IN ('customer','supplier','employee','other')),
  CONSTRAINT ck_party_kind  CHECK (kind IN ('natural','legal')),
  CONSTRAINT uq_party_code UNIQUE (company_id, party_code)
);
```

### ۳-۷. کالا و انبار: item_groups, items, units_of_measure, item_uom_conversions, item_tax_profile, warehouses, inventory_moves

```sql
CREATE TABLE item_groups (       -- رزرو؛ تكميل گروه‌بندی در طراحی ماژول انبار
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  company_id uuid NOT NULL REFERENCES companies(id),
  code text NOT NULL, title text NOT NULL,
  parent_id uuid REFERENCES item_groups(id),
  created_at timestamptz NOT NULL DEFAULT now(), row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_item_group_code UNIQUE (company_id, code)
);

CREATE TABLE units_of_measure (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  company_id uuid,               -- NULL = واحد مشترک سطح tenant
  code text NOT NULL, title text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(), row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_uom_code UNIQUE (tenant_id, code)
);

CREATE TABLE items (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  company_id     uuid NOT NULL REFERENCES companies(id),
  item_code      text NOT NULL,
  item_name      text NOT NULL,
  item_group_id  uuid REFERENCES item_groups(id),
  item_type      text NOT NULL DEFAULT 'goods',   -- goods | service
  base_uom_id    uuid NOT NULL REFERENCES units_of_measure(id), -- واحد پایه (RSK-15)
  is_inventory_tracked boolean NOT NULL DEFAULT true,
  track_batch    boolean NOT NULL DEFAULT false,   -- بچ
  track_serial   boolean NOT NULL DEFAULT false,   -- سریال
  track_expiry   boolean NOT NULL DEFAULT false,   -- تاریخ انقضا
  reorder_level  numeric(18,3),                    -- نقطه سفارش (بند ۲۰؛ منطق در فاز ۶)
  is_active      boolean NOT NULL DEFAULT true,
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1, updated_at timestamptz, updated_by uuid,
  CONSTRAINT ck_item_type CHECK (item_type IN ('goods','service')),
  CONSTRAINT ck_item_service_no_inventory CHECK (
    item_type = 'goods' OR is_inventory_tracked = false
  ),
  CONSTRAINT uq_item_code UNIQUE (company_id, item_code)
);

CREATE TABLE item_uom_conversions (  -- ضریب تبدیل تاریخ‌دار (RSK-15)
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  item_id uuid NOT NULL REFERENCES items(id),
  uom_id uuid NOT NULL REFERENCES units_of_measure(id),
  factor numeric(18,6) NOT NULL CHECK (factor > 0),  -- مقدار بر واحد پایه
  valid_from date NOT NULL, valid_to date,
  CONSTRAINT ex_item_uom_no_overlap EXCLUDE USING gist (
    item_id WITH =, uom_id WITH =,
    daterange(valid_from, valid_to, '[)') WITH &&
  )
);

CREATE TABLE item_tax_profile (      -- وضعیت مالیاتی کالا — تاریخ‌دار (بند ۱۶، DEC-08)
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_id    uuid NOT NULL REFERENCES companies(id),
  item_id       uuid NOT NULL REFERENCES items(id),
  tax_treatment text NOT NULL,       -- exempt | zero_rate | general_rate | special_rate | levy
  tax_rule_id   uuid REFERENCES tax_rules(id),
  moadian_ids_code text,             -- اینتاکد؛ مقداردهی فقط از فهرست رسمی (RSK-02)
  valid_from    date NOT NULL,
  valid_to      date,
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version   bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_item_tax_treatment CHECK (tax_treatment IN
    ('exempt','zero_rate','general_rate','special_rate','levy')),
  CONSTRAINT ex_item_tax_no_overlap EXCLUDE USING gist (
    item_id WITH =, daterange(valid_from, valid_to, '[)') WITH &&
  )
);

CREATE TABLE warehouses (            -- انبار نوع‌دار (بند ۲۰)
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  company_id     uuid NOT NULL REFERENCES companies(id),
  warehouse_code text NOT NULL,
  title          text NOT NULL,
  warehouse_type text NOT NULL,       -- فهرست پیشنهادی: main|branch|transit|production|quarantine
  branch_id      uuid REFERENCES branches(id),
  keeper_user_id uuid REFERENCES users(id),  -- انباردار
  allow_negative_stock boolean NOT NULL DEFAULT false, -- کنترل موجودی منفی طبق سیاست
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_warehouse_code UNIQUE (company_id, warehouse_code)
);

CREATE TABLE inventory_moves (       -- رسید/حواله/انتقال/شمارش (بند ۲۰)
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  company_id     uuid NOT NULL REFERENCES companies(id),
  fiscal_year_id uuid NOT NULL REFERENCES fiscal_years(id),
  move_no        bigint NOT NULL,
  move_date      date NOT NULL,
  move_type      text NOT NULL,       -- receipt | issue | transfer | count | adjustment
  item_id        uuid NOT NULL REFERENCES items(id),
  warehouse_from_id uuid REFERENCES warehouses(id),
  warehouse_to_id   uuid REFERENCES warehouses(id),
  uom_id         uuid NOT NULL REFERENCES units_of_measure(id), -- واحد ثبت
  qty            numeric(18,3) NOT NULL,
  base_qty       numeric(18,3) NOT NULL,   -- معادل واحد پایه کالا (RSK-15)
  batch_no       text, serial_no text, expiry_date date,
  unit_cost_amount  numeric(18,0),    -- ریال (ارزش‌گذاری در فاز ۶ تکمیل می‌شود)
  total_cost_amount numeric(18,0),    -- ریال
  source_module  text, source_doc_type text, source_doc_id text,
  journal_entry_id uuid REFERENCES journal_entries(id), -- سند خودکار متصل
  status         text NOT NULL DEFAULT 'Draft',  -- Draft | Finalized | Voided
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1, updated_at timestamptz, updated_by uuid,
  CONSTRAINT ck_move_type CHECK (move_type IN ('receipt','issue','transfer','count','adjustment')),
  CONSTRAINT ck_move_qty CHECK (qty <> 0 AND base_qty <> 0),
  CONSTRAINT ck_move_status CHECK (status IN ('Draft','Finalized','Voided')),
  CONSTRAINT ck_move_warehouses CHECK (
    (move_type = 'receipt'  AND warehouse_from_id IS NULL     AND warehouse_to_id IS NOT NULL) OR
    (move_type = 'issue'    AND warehouse_from_id IS NOT NULL AND warehouse_to_id IS NULL)     OR
    (move_type = 'transfer' AND warehouse_from_id IS NOT NULL AND warehouse_to_id IS NOT NULL
                            AND warehouse_from_id <> warehouse_to_id)                          OR
    (move_type IN ('count','adjustment'))
  ),
  CONSTRAINT uq_move_no UNIQUE (company_id, fiscal_year_id, move_no)
);
-- قانون همگام‌سازی انبار (RULES ق15 — ERP-ize طبق Q01): هر افزودن/ویرایش/حذف قلم قطعی باید
-- inventory_moves را همگام کند؛ هیچ مسیر حذف/اصلاح بدون بازگشت کالا مجاز نیست.
```

### ۳-۸. مالیات و مستندات قانونی: legal_documents, tax_rules, tax_rule_components

```sql
CREATE TABLE legal_documents (       -- مرجع سراسری؛ اصل حقوقی بند ۱۷
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  law_title         text NOT NULL,        -- عنوان قانون
  article_ref       text,                 -- ماده یا بند
  issuing_authority text NOT NULL,        -- مرجع صادرکننده
  source_identifier text,                 -- لینک یا شناسه منبع
  published_date    date,                 -- تاریخ انتشار
  effective_date    date,                 -- تاریخ اجرا
  law_version       text,                 -- نسخه قانون
  validity_status   text NOT NULL DEFAULT 'pending_review',
                    -- valid | superseded | revoked | pending_review
  last_reviewed_at  timestamptz,          -- تاریخ آخرین بازبینی
  review_note       text,
  created_at        timestamptz NOT NULL DEFAULT now(),
  row_version       bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_legal_status CHECK (validity_status IN ('valid','superseded','revoked','pending_review')),
  CONSTRAINT uq_legal_doc UNIQUE (law_title, article_ref, law_version)
);

CREATE TABLE tax_rules (             -- موتور قواعد مالیاتی (بند ۱۶)
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_id    uuid NOT NULL REFERENCES companies(id),
  rule_code     text NOT NULL,
  title         text NOT NULL,
  rule_type     text NOT NULL,        -- value_added | special | levy | other
  scope_type    text NOT NULL DEFAULT 'all_items', -- all_items | item_group | item
  scope_ref_id  uuid,                 -- مرجع گروه/کالا بسته به scope_type
  valid_from    date NOT NULL,        -- تاریخ شروع اعتبار
  valid_to      date,                 -- تاریخ پایان اعتبار
  status        text NOT NULL DEFAULT 'Active',  -- Active | Superseded | Revoked
  source_legal_document_id uuid REFERENCES legal_documents(id),
  notes         text,
  created_at    timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version   bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_tax_rule_type CHECK (rule_type IN ('value_added','special','levy','other')),
  CONSTRAINT ck_tax_rule_status CHECK (status IN ('Active','Superseded','Revoked')),
  CONSTRAINT uq_tax_rule_code UNIQUE (company_id, rule_code),
  -- هم‌پوشانی دوره اعتبار قواعد هم‌نوع ممنوع (btree_gist):
  CONSTRAINT ex_tax_rule_no_overlap EXCLUDE USING gist (
    company_id WITH =,
    rule_type WITH =,
    scope_type WITH =,
    COALESCE(scope_ref_id, '00000000-0000-0000-0000-000000000000'::uuid) WITH =,
    daterange(valid_from, valid_to, '[)') WITH &&
  )
);

CREATE TABLE tax_rule_components (   -- اجزای نرخ؛ هیچ نرخی در کد وجود ندارد (RSK-02)
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id     uuid NOT NULL REFERENCES tenants(id),
  company_id    uuid NOT NULL REFERENCES companies(id),
  tax_rule_id   uuid NOT NULL REFERENCES tax_rules(id),
  component_type text NOT NULL,       -- tax | levy | penalty
  title         text NOT NULL,
  rate_pct      numeric(6,3) NOT NULL CHECK (rate_pct BETWEEN 0 AND 100), -- داده پیکربندی، نه کد
  legal_document_id uuid NOT NULL REFERENCES legal_documents(id), -- هر نرخ باید مستند قانونی داشته باشد
  is_active     boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version   bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_component_type CHECK (component_type IN ('tax','levy','penalty'))
);
```

### ۳-۹. خزانه‌داری (پایه هسته): payment_transactions, payment_transaction_lines

```sql
CREATE TABLE payment_transactions (  -- دریافت/پرداخت/انتقال وجه (بند ۱۸)
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  company_id     uuid NOT NULL REFERENCES companies(id),
  fiscal_year_id uuid NOT NULL REFERENCES fiscal_years(id),
  tx_no          bigint NOT NULL,
  tx_date        date NOT NULL,
  tx_type        text NOT NULL,        -- receipt | payment | transfer
  party_id       uuid REFERENCES parties(id),  -- برای transfer بدون طرف حساب
  total_amount   numeric(18,0) NOT NULL CHECK (total_amount > 0),  -- ریال
  currency_unit  text NOT NULL DEFAULT 'IRR',
  description    text,
  status         text NOT NULL DEFAULT 'Draft',  -- همان State Machine اسناد (DEC-09)
  journal_entry_id uuid REFERENCES journal_entries(id), -- سند خودکار متصل
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1, updated_at timestamptz, updated_by uuid,
  CONSTRAINT ck_tx_type CHECK (tx_type IN ('receipt','payment','transfer')),
  CONSTRAINT ck_tx_status CHECK (status IN ('Draft','Approved','Finalized','Locked','Voided')),
  CONSTRAINT ck_tx_currency CHECK (currency_unit IN ('IRR','IRT')),
  CONSTRAINT ck_tx_party CHECK (tx_type = 'transfer' OR party_id IS NOT NULL),
  CONSTRAINT uq_tx_no UNIQUE (company_id, fiscal_year_id, tx_no)
);

CREATE TABLE payment_transaction_lines (  -- وجه‌های چندوجهی نقد/بانک/چک
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id      uuid NOT NULL REFERENCES tenants(id),
  transaction_id uuid NOT NULL REFERENCES payment_transactions(id),
  line_no        int NOT NULL,
  face_type      text NOT NULL,          -- cash | bank | cheque_in | cheque_out | other
  treasury_id    uuid,                   -- FK به treasury_accounts پس از ساخت در فاز ۶ (رزرو)
  treasury_ref   text,
  amount         numeric(18,0) NOT NULL CHECK (amount > 0),  -- ریال
  cheque_no      text, cheque_due_date date, bank_name text, cheque_status text,
  description    text,
  created_at     timestamptz NOT NULL DEFAULT now(), created_by uuid,
  row_version    bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_face_type CHECK (face_type IN ('cash','bank','cheque_in','cheque_out','other')),
  CONSTRAINT uq_tx_line_no UNIQUE (transaction_id, line_no)
);
-- مغایرت بانکی، تنخواه، ضمانت‌نامه، چک صیادی: جداول و عملیات در طراحی ماژول خزانه‌داری
-- (فاز ۶) با مهاجرت نسخه‌دار (بند ۵۳) تکمیل می‌شوند — خارج از دامنه این ERD اولیه.
```

### ۳-۱۰. یکپارچه‌سازی مؤدیان (Outbox): moadian_outbox

```sql
CREATE TABLE moadian_outbox (        -- الگوی Outbox + Idempotency + Retry (DEC-12، توافق ۱۴)
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id       uuid NOT NULL REFERENCES tenants(id),
  company_id      uuid NOT NULL REFERENCES companies(id),
  entity_type     text NOT NULL,       -- نمونه: invoice (فهرست نهایی در طراحی فاز ۹)
  entity_id       uuid NOT NULL,
  payload         jsonb NOT NULL,      -- بار ارسالی؛ قالب نهایی پس از مستندات رسمی مؤدیان (فرض حدسی ممنوع)
  status          text NOT NULL DEFAULT 'Pending',
                  -- Pending | InFlight | Sent | Acknowledged | Failed | Blocked
  attempts        int NOT NULL DEFAULT 0,
  next_attempt_at timestamptz,
  last_attempt_at timestamptz,
  last_error_code text, last_error_message text,
  idempotency_key uuid NOT NULL,
  moadian_uid     text,                -- شناسه یکتای برگشتی سامانه (در دسترس نبودن سندباکس = Q14)
  created_at      timestamptz NOT NULL DEFAULT now(),
  row_version     bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_outbox_status CHECK (status IN
    ('Pending','InFlight','Sent','Acknowledged','Failed','Blocked')),
  CONSTRAINT uq_outbox_entity UNIQUE (tenant_id, entity_type, entity_id),
  CONSTRAINT uq_outbox_idem UNIQUE (idempotency_key)
);
-- وضعیت 'Blocked' تا تأمین دسترسی به محیط آزمایشی مؤدیان (Q14) پیش‌فرض آیتم‌های جدید است.
```

### ۳-۱۱. اشتراک و لایسنس: plans, subscriptions, license_activations

```sql
CREATE TABLE plans (                 -- مرجع سراسری
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code           text NOT NULL,
  title          text NOT NULL,
  billing_period text NOT NULL,       -- monthly | annual
  module_codes   text[] NOT NULL DEFAULT '{}', -- ماژول‌های شامل (فعال‌سازی بر اساس اشتراک بند ۵)
  max_users      int, max_companies int,
  price_amount   numeric(18,0),       -- مقداردهی با تصمیم تجاری صاحب برنامه؛ نصب پایه خالی
  currency_unit  text NOT NULL DEFAULT 'IRR',
  is_active      boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  row_version    bigint NOT NULL DEFAULT 1,
  CONSTRAINT uq_plan_code UNIQUE (code)
);

CREATE TABLE subscriptions (
  id        uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id uuid NOT NULL REFERENCES tenants(id),
  plan_id   uuid NOT NULL REFERENCES plans(id),
  start_date date NOT NULL,
  end_date   date NOT NULL,
  status    text NOT NULL DEFAULT 'Active',   -- Active | Expired | Cancelled | Suspended
  auto_renew boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(), row_version bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_sub_status CHECK (status IN ('Active','Expired','Cancelled','Suspended')),
  CONSTRAINT ck_sub_range CHECK (end_date >= start_date)
  -- فقط یک اشتراک فعال هم‌زمان: ایندکس یکتای partial
  -- CREATE UNIQUE INDEX uq_sub_one_active_ix ON subscriptions (tenant_id) WHERE status = 'Active';
);

CREATE TABLE license_activations (   -- لایسنس آفلاین On-Premise (Q09)
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id            uuid REFERENCES tenants(id),  -- On-Premise: tenant پیش‌فرض
  company_id           uuid REFERENCES companies(id),
  license_serial       text NOT NULL,
  license_key_hash     text NOT NULL,      -- HMAC (RULES ق12)؛ کلید خام ذخیره نمی‌شود
  signature_meta       jsonb,              -- متادیتای فایل activation امضاشده
  machine_fingerprint  text NOT NULL,
  issued_at            timestamptz NOT NULL,
  expires_at           timestamptz,
  grace_until          timestamptz,        -- مهلت ۳۰ روزه پس از انقضا (Q09)
  status               text NOT NULL DEFAULT 'Active',
                       -- Active | Grace | Expired | ReadOnly | Revoked
  max_seen_time        timestamptz,        -- ضد clock-rollback: زمان فقط صعودی (RSK-12)
  last_verified_at     timestamptz,
  notes                text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  row_version          bigint NOT NULL DEFAULT 1,
  CONSTRAINT ck_license_status CHECK (status IN ('Active','Grace','Expired','ReadOnly','Revoked')),
  CONSTRAINT uq_license_serial UNIQUE (license_serial, machine_fingerprint)
);
-- پس از انقضا + اتمام Grace: حالت فقط‌خواندنی برای حفظ نگهداری قانونی اسناد (تعارض ۳، Q09).
```

### ۳-۱۲. حسابرسی: audit_log

```sql
CREATE TABLE audit_log (             -- append-only (بند ۴۰: هر عملیات حساس Audit Log دارد)
  id            bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  tenant_id     uuid,                -- NULL = رویداد سطح پلتفرم
  occurred_at   timestamptz NOT NULL DEFAULT now(),
  actor_user_id uuid REFERENCES users(id),
  actor_ip      inet,
  form_no       text,                -- شماره فرم عملیات (بند ۴۰)
  operation     text NOT NULL,       -- نمونه: entry.confirm, entry.finalize, entry.reopen
  entity_type   text NOT NULL,
  entity_id     text,
  before_state  jsonb,
  after_state   jsonb,
  trace_id      text,
  reason        text,                -- دلیل اجباری برای عملیات حساس مثل بازگشایی سند قطعی
  CONSTRAINT ck_audit_operation CHECK (length(operation) > 0)
);
-- append-only: REVOKE UPDATE, DELETE + Trigger نگهبان (بخش ۵)؛ هیچ updated_at ندارد.
```

---

## ۴. قواعد ایندکس‌گذاری

| # | قاعده | الگو | مرجع |
|---|---|---|---|
| ۱ | ایندکس مرکب هم‌مقیاس | الگوی ثابت `(tenant_id, company_id, fiscal_year_id, {date/number})` برای همه جداول تراکنشی | بند ۳۵ (Server-side Filtering)، RSK-07 |
| ۲ | ایندکس جزئی وضعیت | `WHERE status <> 'Voided'` روی فهرست‌های سند؛ فقط ردیف‌های زنده اسکن می‌شوند | RSK-09 |
| ۳ | جستجوی «شامل» با pg_trgm | GIN `gin_trgm_ops` روی ستون‌های متنی هدفِ عملگر `contains` (شرح سند، نام شخص، نام کالا) — جستجوی بخشی از متن بند ۳۵ بدون فروپاشی عملکرد | بند ۳۵ · RSK-07 |
| ۴ | یکتایی‌های تجاری | همه کدهای تجاری با `UNIQUE(tenant_id/company_id, code)`؛ شماره اسناد با `UNIQUE(company_id, fiscal_year_id, doc_no)` | بند ۱۲ |
| ۵ | کنترل هم‌پوشانی دوره‌ها | `EXCLUDE USING gist` با `btree_gist` برای fiscal_years، fiscal_periods، tax_rules، item_tax_profile، item_uom_conversions | بند ۴ |
| ۶ | حسابرسی و Outbox | `audit_log(tenant_id, occurred_at DESC)`، `(entity_type, entity_id)`؛ `moadian_outbox(status, next_attempt_at) WHERE status IN ('Pending','Failed')` | بند ۴۰ · DEC-12 |

```sql
-- نمونه‌های کلیدی:
CREATE INDEX ix_jentry_scope   ON journal_entries (tenant_id, company_id, fiscal_year_id, doc_date DESC);
CREATE INDEX ix_jentry_status  ON journal_entries (tenant_id, company_id, status) WHERE status <> 'Voided';
CREATE INDEX ix_jline_account  ON journal_lines (tenant_id, company_id, fiscal_year_id, account_id);
CREATE INDEX ix_jline_entry    ON journal_lines (entry_id, line_no);
CREATE INDEX ix_jentry_desc_trgm ON journal_entries USING gin (description gin_trgm_ops);
CREATE INDEX ix_party_title_trgm ON parties       USING gin (title gin_trgm_ops);
CREATE INDEX ix_item_name_trgm   ON items         USING gin (item_name gin_trgm_ops);
CREATE UNIQUE INDEX uq_chart_one_active_ix ON chart_versions (company_id) WHERE status = 'Active';
CREATE UNIQUE INDEX uq_sub_one_active_ix   ON subscriptions (tenant_id) WHERE status = 'Active';
CREATE INDEX ix_outbox_due ON moadian_outbox (status, next_attempt_at)
  WHERE status IN ('Pending','Failed');
CREATE INDEX ix_audit_scope ON audit_log (tenant_id, occurred_at DESC);
CREATE INDEX ix_audit_entity ON audit_log (entity_type, entity_id);
```

---

## ۵. امنیت سطر: RLS و Append-only (نمونه اجرا)

```sql
-- ایزوله‌سازی مستاجر — الگوی یکسان روی همه جداول مستاجر‌دار (DEC-04):
ALTER TABLE journal_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE journal_entries FORCE ROW LEVEL SECURITY;
CREATE POLICY p_tenant_isolation ON journal_entries
  USING (tenant_id = current_setting('app.tenant_id')::uuid)
  WITH CHECK (tenant_id = current_setting('app.tenant_id')::uuid);
-- app.tenant_id فقط از توکن احراز هویت توسط لایه Application ست می‌شود؛ هیچ مسیر ورودی کاربر
-- به این متغیر وجود ندارد (بند ۴۱). نقش اپلیکیشن هیچ‌گاه BYPASSRLS ندارد.
-- مهاجرت‌ها با نقش owner (متفاوت از نقش اپلیکیشن) اجرا می‌شوند.

-- Append-only سند قطعی/قفل (DEC-09) — دفاع دیتابیسی علاوه بر منطق اپلیکیشن:
CREATE OR REPLACE FUNCTION deny_finalized_mutation() RETURNS trigger AS $$
BEGIN
  IF OLD.status IN ('Finalized','Locked') THEN
    RAISE EXCEPTION 'ERR-423-LOCKED: سند قطعی/قفل append-only است';
  END IF;
  RETURN NULL;
END $$ LANGUAGE plpgsql;

CREATE TRIGGER trg_entry_append_only
  BEFORE UPDATE OR DELETE ON journal_entries
  FOR EACH ROW EXECUTE FUNCTION deny_finalized_mutation();

REVOKE UPDATE, DELETE ON journal_entries, audit_log FROM app_role;
-- بازگشایی سند قطعی فقط پیش از ledger_registered_at با مجوز ویژه + Audit کامل (تعارض ۷)
-- و پس از ثبت دفاتر فقط «سند اصلاحی متصل» (correction_of_entry_id).
```

---

## ۶. مرز جداول ماژول‌های پیرامونی (یادداشت صریح)

این ERD اولیه **فقط هسته است**. جداول زیر عمداً در این سند وجود ندارند و در سند طراحی ماژول مربوطه (فاز ۴ به بعد) با **مهاجرت نسخه‌دار** (بند ۵۳) اضافه می‌شوند:

| دامنه | جداول آینده | مالک طراحی | نقطه اتصال به هسته (از همین نسخه رزرو شده) |
|---|---|---|---|
| تولید و پیمانکاری | BOM، دستور/سفارش تولید، مصرف مواد، WIP، صورت‌وضعیت، کسور، سپرده، ضمانت‌نامه | ماژول تولید/پیمانکاری | `journal_lines.project_id`، جدول `projects`، موتور هزینه مشترک (توافق ۴ بازبینی) |
| دارایی ثابت، حقوق و دستمزد، بودجه | دارایی‌ها، استهلاک، پرونده پرسنلی، بودجه | ماژول‌های فاز ۶ | `cost_centers`، `fiscal_periods`، قرارداد سند خودکار (API_CONTRACTS بخش ۸) |
| خزانه‌داری کامل | treasury_accounts، چک، مغایرت بانکی، تنخواه | ماژول خزانه‌داری (فاز ۶) | `payment_transactions.treasury_id` (رزرو)، `BankReconciliation` قرارداد پایه |
| Hospitality (PMS/رستوران) | اتاق‌ها، رزرو، Folio، Night Audit، میز، منو، رسپی | فاز ۷ | `parties` (مهمان)، `payment_transactions`، قرارداد سند خودکار |
| یکپارچه‌سازی‌های دیگر | Outbox درگاه پرداخت/POS | فاز ۹ | الگوی `moadian_outbox` به‌عنوان مرجع الگو تکرار می‌شود (DEC-12) |

هر افزودن جدول/تغییر ستون باید: (۱) از نظر وابستگی بررسی شود (دستور کنترلی)، (۲) در MODULE_DEPENDENCIES.md مالکیت داده ثبت شود (RSK-14)، (۳) مهاجرت نسخه‌دار با نقطه بازگشت داشته باشد (بند ۵۳).

---

## ۷. موارد باز

1. **تأیید صاحب برنامه** برای Q03/Q04 (واحد پایه ریال و گرد کردن Half-Up)، Q05/Q06 (استراتژی tenant) — این ERD با پیش‌فرض‌های امن DEC-04/DEC-05 نوشته شده و در صورت تغییر تصمیم، بازنگری ساختاری می‌شود.
2. **سیاست شماره‌گذاری اسناد** (مجاز بودن شکاف شماره در دفاتر قانونی) — در طراحی فاز ۵ با تأیید کارشناس مالیاتی تثبیت می‌شود؛ فعلاً فقط یکتایی تضمین شده است.
3. **فهرست رسمی اینتاکد و قالب payload مؤدیان** — تا دسترسی به مستندات رسمی/سندباکس (Q14) هیچ مقداری seed نمی‌شود؛ ستون‌ها رزرو هستند.
4. **فهرست نهایی warehouse_type** و `cheque_status` — در طراحی ماژول انبار/خزانه‌داری با کارشناس تثبیت می‌شود.
5. **تأمین داده رسمی تقویم** (بازه ۱۳۰۴–۱۵۰۰) — فرایند در فاز ۵ تعریف می‌شود (ENVIRONMENT_ASSESSMENT بخش ۴).
6. **تطبیق مرجع متقابل با MODULE_DEPENDENCIES.md** — پس از انتشار سند نویسنده موازی W5، ستون مالکیت داده با بخش ۶ این سند هم‌گام می‌شود (RSK-14).
7. **حجم/سیاست پیوست‌ها و رمزنگاری در حالت سکون** — در SECURITY_ARCHITECTURE.md و طراحی فاز ۴.
