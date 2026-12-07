# دیکشنری پایگاه داده — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | Database Dictionary — آیتم ۶ بند ۶۱ پرامپت مادر (مکمل ERD) |
| فاز | ۲ — معماری و طراحی سیستم |
| نسخه | 1.0 |
| تاریخ | ۱۴۰۵/۰۹/۱۶ |
| وضعیت | Implemented — در انتظار تأیید صاحب برنامه |
| سند مرجع ساختار | [ERD.md](ERD.md) — DDL خلاصه و constraintها |
| ورودی‌ها | پرامپت مادر · docs/review/AGENT_REVIEW_50.md · docs/OPEN_QUESTIONS.md |

> **یادداشت دامنه:** این دیکشنری «اولیه» است و فقط **جداول هسته** ERD اولیه را پوشش می‌دهد (۳۷ جدول). جداول ماژول‌های پیرامونی (تولید/پیمانکاری/خزانه کامل/Hospitality) در طراحی همان ماژول‌ها به این سند افزوده خواهند شد (فاز ۴ به بعد، مهاجرت نسخه‌دار بند ۵۳). ادعای کامل نهایی ندارد.

---

## ۱. راهنمای خواندن

| ستون جدول‌ها | معنا |
|---|---|
| فیلد | نام ستون (انگلیسی استاندارد — بند ۶۰) |
| نوع | نوع PostgreSQL |
| اجباری | «بله» = NOT NULL · «خیر» = NULLable · «شرطی» = مشروط به CHECK یا منطق |
| پیش‌فرض | مقدار DEFAULT در صورت وجود |
| شرح | شرح فارسی فیلد |
| محدودیت | CHECK / UNIQUE / FK / قواعد منطقی |

**قراردادهای مشترک (در همه جدول‌ها تکرار نمی‌شود):**

- ستون‌های استاندارد اجباری: `tenant_id, company_id, fiscal_year_id, created_at, created_by, row_version` — شرح کامل در [ERD.md بخش ۱-۲]. در جدول‌های زیر با برچسب «ستون استاندارد» ارجاع داده می‌شوند.
- همه مبالغ `numeric(18,0)` و بر حسب **ریال** (DEC-05؛ تومان فقط نمایش — Q03/Q04).
- همه تاریخ‌ها ISO میلادی؛ نمایش شمسی فقط در UI (DEC-06).
- جداول مرجع سراسری (`permissions`, `plans`, `legal_documents`, `calendar_years`) بدون `tenant_id` هستند.
- «ستون استاندارد» = ترکیب شش‌گانه فوق + مکمل‌های `updated_at/updated_by` برای جداول تغییرپذیر.

---

## ۲. ساختار سازمانی

### 2.1 tenants — مستاجر (جدول ۱ از ۳۷)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه یکتا | PK |
| name | text | بله | — | نام مستاجر | — |
| slug | text | بله | — | نامک برای آدرس‌دهی Cloud | UNIQUE |
| default_currency_unit | text | بله | 'IRR' | واحد پول پیش‌فرض نمایش (بند ۱۰) | CHECK ∈ {IRR, IRT} |
| deployment_mode | text | بله | 'cloud' | مدل استقرار مستاجر | CHECK ∈ {cloud, on_premise}؛ On-Premise یک tenant پیش‌فرض (Q06) |
| is_active | boolean | بله | true | فعال بودن مستاجر | — |
| created_at | timestamptz | بله | now() | ستون استاندارد | — |
| row_version | bigint | بله | 1 | ستون استاندارد | قفل خوش‌بینانه |

### 2.2 companies — شرکت

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه یکتا | PK |
| tenant_id | uuid | بله | — | مستاجر مالک | FK → tenants |
| company_code | text | بله | — | کد شرکت در سطح مستاجر | UNIQUE(tenant_id, company_code) |
| title | text | بله | — | عنوان تجاری | — |
| legal_name | text | خیر | — | نام قانونی ثبت‌شده | — |
| national_id | text | خیر | — | شناسه ملی شخص حقوقی | — |
| economic_code | text | خیر | — | کد اقتصادی/شناسه مالیاتی | مقداردهی از مستندات مشتری |
| registration_no | text | خیر | — | شماره ثبت شرکت | — |
| address / city / postal_code / phone / email | text | خیر | — | اطلاعات تماس و نشانی | — |
| is_active | boolean | بله | true | فعال بودن | غیرفعال‌سازی به‌جای حذف |
| ستون استاندارد | — | بله | — | tenant_id, created_at, row_version (+created_by, updated_at, updated_by) | — |

### 2.3 branches — شعبه

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه یکتا | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK → tenants / companies |
| branch_code | text | بله | — | کد شعبه | UNIQUE(company_id, branch_code) |
| title | text | بله | — | نام شعبه | — |
| is_main | boolean | بله | false | شعبه مرکزی | — |
| address / phone | text | خیر | — | نشانی و تماس | — |
| is_active | boolean | بله | true | فعال بودن | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 2.4 fiscal_years — سال مالی

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه یکتا | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| title | text | بله | — | عنوان نمایشی شمسی (مثل «۱۴۰۵») | UNIQUE(company_id, title) |
| start_date | date | بله | — | شروع سال — ISO میلادی | CHECK end_date > start_date؛ EXCLUDE هم‌پوشانی دو سال مالی هم‌شرکت |
| end_date | date | بله | — | پایان سال — ISO میلادی | — |
| status | text | بله | 'Open' | وضعیت بستن سال (بند ۱۵) | CHECK ∈ {Open, SoftClosed, Closed}؛ بستن مرحله‌ای کنترل‌شده |
| closed_at | timestamptz | خیر | — | زمان بستن قطعی | فقط در فرایند بستن سال (فاز ۵) |
| closed_by | uuid | خیر | — | تأییدکننده بستن | FK منطقی به users |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 2.5 fiscal_periods — دوره مالی ماهانه (خلاصه)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| fiscal_year_id | uuid | بله | — | سال مالی مبدأ | FK؛ EXCLUDE هم‌پوشانی دوره‌ها |
| period_no | smallint | بله | — | شماره دوره | CHECK بین ۱ تا ۱۲ |
| start_date / end_date | date | بله | — | بازه دوره (میلادی) | CHECK ترتیب |
| status | text | بله | 'Open' | کنترل ثبت در دوره | Open / SoftClosed / Closed |

### 2.6 calendar_years — تقویم سال‌ها (خلاصه — DEC-06)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| jalali_year | int | بله | — | سال شمسی | UNIQUE؛ بازه پوشش ۱۳۰۴–۱۵۰۰ (توافق ۶ بازبینی) |
| source | text | بله | — | منشأ داده | CHECK ∈ {OFFICIAL, ALGORITHMIC} — تفکیک داده رسمی از الگوریتمی (بند ۹) |
| is_leap | boolean | بله | — | کبیسه بودن | — |
| year_data | jsonb | بله | — | تعطیلات رسمی/اختصاصی، مناسبت‌ها، روزهای کاری | ساختار jsonb در فاز ۵ مستند می‌شود |
| reference_note | text | خیر | — | مرجع داده رسمی | — |

---

## ۳. امنیت و دسترسی

### 3.1 users — کاربران

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه یکتا | PK |
| tenant_id | uuid | بله | — | مستاجر | FK |
| username | text | بله | — | نام کاربری | UNIQUE(tenant_id, username)؛ ورود با `toEnglishDigits` نرمال می‌شود (RULES ق۱) |
| password_hash | text | بله | — | هش رمز عبور | فقط هش؛ هرگز رمز خام (RULES ق۱۲؛ بند ۴۱) |
| display_name | text | بله | — | نام نمایشی | — |
| email / phone | text | خیر | — | تماس | — |
| is_active | boolean | بله | true | فعال بودن | — |
| is_platform_admin | boolean | بله | false | مدیر پلتفرم (مدیریت tenant/plan) | خارج از RBAC مستاجر |
| must_change_password | boolean | بله | false | الزام تغییر رمز در ورود بعدی | سیاست رمز بند ۴۱ |
| failed_login_count | int | بله | 0 | شمار تلاش ناموفق | محدودسازی تلاش (بند ۴۱) |
| locked_until | timestamptz | خیر | — | قفل موقت حساب | — |
| last_login_at | timestamptz | خیر | — | آخرین ورود | تاریخچه ورود کامل در فاز ۴ |
| ستون استاندارد | — | بله | — | created_at, row_version | users فاقد company_id است (سطح tenant) |

### 3.2 roles — نقش‌ها

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id / tenant_id | uuid | بله | — | شناسه / مستاجر | PK / FK |
| code | text | بله | — | کد نقش | UNIQUE(tenant_id, code) |
| title | text | بله | — | نام نقش | — |
| description | text | خیر | — | توضیح | — |
| is_system | boolean | بله | false | نقش سیستمی غیرقابل حذف | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 3.3 permissions — مجوزهای ریزدانه (مرجع سراسری)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه | PK |
| code | text | بله | — | کد مجوز | UNIQUE؛ الگوی پیشنهادی `form.F{FormNo}.{Op}` |
| title | text | بله | — | شرح فارسی مجوز | — |
| module_code | text | خیر | — | ماژول مالک | — |
| form_no | text | خیر | — | شماره یکتای فرم (بند ۴۰) | رجیستری شماره فرم در فاز ۳ تثبیت می‌شود |

### 3.4 user_roles / role_permissions (خلاصه — جداول واسط)

| فیلد | نوع | اجباری | شرح |
|---|---|---|---|
| user_id / role_id / permission_id | uuid | بله | FK های ترکیبی؛ PK دوستونی؛ + `granted_by`, `granted_at` |

### 3.5 user_permissions — مجوز مستقیم/استثنای کاربر

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| user_id / permission_id | uuid | بله | — | زوج کاربر/مجوز | PK ترکیبی |
| effect | text | بله | — | نوع استثنا | CHECK ∈ {grant, deny}؛ اولویت deny (پیشنهادی — نهایی در SECURITY_ARCHITECTURE.md) |
| reason | text | خیر | — | دلیل اعطا/سلب | ثبت در audit در فاز ۴ |
| granted_by | uuid | خیر | — | اعطاکننده | — |
| granted_at | timestamptz | بله | now() | زمان اعطا | — |

---

## ۴. کدینگ حساب‌ها

### 4.1 chart_versions — نسخه‌های کدینگ

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id / tenant_id / company_id | uuid | بله | — | شناسه/مالکیت | PK / FK |
| version_no | int | بله | — | شماره نسخه کدینگ | UNIQUE(company_id, version_no)؛ نسخه‌بندی ممیزی‌پذیر (بند ۱۱) |
| title | text | بله | — | عنوان نسخه | — |
| status | text | بله | 'Draft' | وضعیت نسخه | CHECK ∈ {Draft, Active, Archived}؛ فقط یک نسخه Active هم‌زمان (ایندکس partial) |
| effective_from | date | خیر | — | تاریخ شروع اعتبار | — |
| activated_at / activated_by | timestamptz / uuid | خیر | — | زمان و عامل فعال‌سازی | ثبت در audit |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 4.2 chart_accounts — حساب‌ها

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه حساب | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| chart_version_id | uuid | بله | — | نسخه کدینگ مبدأ | FK |
| parent_id | uuid | خیر | — | حساب والد (درخت) | FK خودارجاع؛ والد باید هم‌نسخه باشد |
| code | text | بله | — | کد حساب (گروه/کل/معین/تفصیلی + سطوح بیشتر — بند ۱۱) | UNIQUE(chart_version_id, code) |
| title | text | بله | — | نام حساب | — |
| level | smallint | بله | — | سطح در درخت | CHECK ≥ 1؛ سطوح استاندارد ۴ و قابل تنظیم |
| nature | text | بله | — | ماهیت حساب | CHECK ∈ {debit, credit} |
| statement_section | text | خیر | — | محل نمایش در صورت‌های مالی | فهرست نگاشت در فاز ۵ |
| is_postable | boolean | بله | false | مجاز بودن ثبت در ردیف سند | کنترل سطوح مجاز ثبت (بند ۱۱) |
| is_control | boolean | بله | false | حساب کنترلی | — |
| is_floating | boolean | بله | false | تفصیلی شناور | در ترکیب با `dim_party_id` |
| dim_party_required | boolean | بله | false | الزام بعد اشخاص در ثبت | اعتبارسنجی هنگام ثبت سند |
| dim_cost_center_required | boolean | بله | false | الزام مرکز هزینه | — |
| dim_project_required | boolean | بله | false | الزام پروژه | — |
| dim_branch_required | boolean | بله | false | الزام شعبه | — |
| is_active | boolean | بله | true | فعال بودن | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

---

## ۵. اسناد حسابداری

### 5.1 journal_entries — اسناد حسابداری

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه سند | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| fiscal_year_id | uuid | بله | — | سال مالی سند | FK؛ مبنای همه گزارش‌ها |
| branch_id | uuid | خیر | — | شعبه ثبت‌کننده | FK |
| doc_no | bigint | بله | — | شماره یکتای سند | UNIQUE(company_id, fiscal_year_id, doc_no) — بند ۱۲ |
| doc_date | date | بله | — | تاریخ سند (ISO میلادی) | باید داخل بازه سال مالی باشد (منطق ثبت) |
| doc_type | text | بله | — | نوع سند | CHECK ∈ {manual, automatic, corrective, opening, closing, closing_temp, closing_perm, adjustment} — بند ۱۲ |
| status | text | بله | 'Draft' | وضعیت State Machine | CHECK ∈ {Draft, Approved, Finalized, Locked, Voided} — قرارداد در API_CONTRACTS بخش ۷ (DEC-09) |
| description | text | خیر | — | شرح سند | جستجوی «شامل» با pg_trgm |
| currency_unit | text | بله | 'IRR' | واحد قراردادی/ورودی سند | CHECK ∈ {IRR, IRT}؛ ذخیره مبالغ همیشه ریال (DEC-05) |
| total_debit | numeric(18,0) | بله | 0 | جمع بدهکار (ریال) | نگهداشت با منطق ثبت + Trigger تراز |
| total_credit | numeric(18,0) | بله | 0 | جمع بستانکار (ریال) | تراز = شرط گذار به Approved/Finalized (بند ۱۳) |
| allow_unbalanced | boolean | بله | false | مجوز موقت ناترازی | CHECK (allow_unbalanced=false OR status='Draft')؛ فقط با مجوز خاص و ثبت audit (تعارض ۶) |
| source_module | text | خیر | — | ماژول مولد سند خودکار | قرارداد بخش ۸ API_CONTRACTS |
| source_doc_type | text | خیر | — | نوع سند مبدأ | — |
| source_doc_id | text | خیر | — | شناسه سند مبدأ | یکتایی منطقی (source_module, source_doc_type, source_doc_id) |
| finalized_at / finalized_by | timestamptz / uuid | خیر | — | زمان/عامل قطعی‌سازی | پس از آن append-only |
| locked_at | timestamptz | خیر | — | زمان قفل | — |
| ledger_registered_at | timestamptz | خیر | — | زمان ثبت در دفاتر | پس از آن بازگشایی ممنوع؛ فقط سند اصلاحی متصل (تعارض ۷) |
| correction_of_entry_id | uuid | خیر | — | سند اصلاحی متصل به سند مبدأ | FK خودارجاع |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | row_version برای قفل خوش‌بینانه |

### 5.2 journal_lines — ردیف‌های سند

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه ردیف | PK |
| tenant_id / company_id / fiscal_year_id | uuid | بله | — | مالکیت (هم‌مقیاس سند) | FK |
| entry_id | uuid | بله | — | سند مبدأ | FK |
| line_no | int | بله | — | شماره ردیف در سند | UNIQUE(entry_id, line_no) |
| account_id | uuid | بله | — | حساب ردیف | **FK اجباری**؛ فقط حساب با `is_postable=true` (منطق ثبت — بند ۱۱) |
| description | text | خیر | — | شرح ردیف | pg_trgm |
| cost_center_id | uuid | خیر | — | بعد مرکز هزینه | FK؛ اجبار بر اساس پرچم حساب (RSK-04) |
| project_id | uuid | خیر | — | بعد پروژه | FK؛ رزرو فاز ۲ |
| dim_party_id | uuid | خیر | — | تفصیلی شناور مرتبط با اشخاص | FK |
| debit | numeric(18,0) | بله | 0 | بدهکار (ریال) | CHECK: دقیقاً یک سمت مثبت — `(debit>0 AND credit=0) OR (credit>0 AND debit=0)` |
| credit | numeric(18,0) | بله | 0 | بستانکار (ریال) | همان CHECK |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | — |

### 5.3 attachments — پیوست اسناد

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه پیوست | PK |
| tenant_id | uuid | بله | — | مستاجر | FK |
| company_id | uuid | خیر | — | شرکت (اختیاری برای پیوست‌های سطح tenant) | — |
| entity_type / entity_id | text / uuid | بله | — | مبدأ پیوست (مثلاً journal_entry) | — |
| file_name | text | بله | — | نام فایل | — |
| content_type | text | خیر | — | نوع MIME | — |
| file_size | bigint | بله | — | حجم (بایت) | CHECK > 0؛ سقف در SECURITY_ARCHITECTURE |
| storage_key | text | بله | — | کلید در Object Storage | بند ۷ |
| sha256 | char(64) | خیر | — | اثر انگشت فایل | — |
| uploaded_by / uploaded_at | uuid / timestamptz | بله / بله | now() | بارگذارنده/زمان | — |
| is_deleted | boolean | بله | false | حذف منطقی | حذف پیوست سند قطعی ممنوع (append-only) |

### 5.4 cost_centers / projects — ابعاد رزرو (خلاصه)

| جدول | فیلدهای کلیدی | یادداشت |
|---|---|---|
| cost_centers | code, title, cc_type ∈ {cost, revenue}, parent_id, is_active + استاندارد | رزرو فاز ۲ (RSK-04)؛ UNIQUE(company_id, code)؛ مدیریت عملیاتی فاز ۶ |
| projects | code, title, parent_id, start_date, end_date, status, is_active + استاندارد | جزئیات پیمانکاری/Job Costing در ماژول پیمانکاری |

---

## ۶. اشخاص

### 6.1 parties — اشخاص

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه شخص | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| party_code | text | بله | — | کد شخص | UNIQUE(company_id, party_code) |
| party_type | text | بله | — | نوع شخص | CHECK ∈ {customer, supplier, employee, other} — بند ۲۱ |
| kind | text | بله | — | شخص حقیقی/حقوقی | CHECK ∈ {natural, legal} |
| title | text | بله | — | نام کامل | جستجوی «شامل» با pg_trgm |
| national_id | text | خیر | — | شناسه ملی؛ برای حقوقی = شناسه ملی خریدار مؤدیان (رزرو توافق ۳) | — |
| economic_code | text | خیر | — | کد اقتصادی/شناسه مالیاتی | رزرو فیلد مؤدیان (DEC-08) |
| registration_no | text | خیر | — | شماره ثبت | — |
| phone / mobile / email / address / city / postal_code | text | خیر | — | تماس و نشانی | — |
| default_account_id | uuid | خیر | — | حساب تفصیلی مرتبط پیش‌فرض | FK → chart_accounts (بند ۲۱: حساب‌های مرتبط) |
| is_active | boolean | بله | true | فعال بودن | — |
| notes | text | خیر | — | توضیحات | — |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | — |

---

## ۷. کالا و انبار

### 7.1 item_groups (خلاصه)

| فیلد | نوع | اجباری | شرح |
|---|---|---|---|
| code / title / parent_id | text / text / uuid | بله/بله/خیر | گروه کالا درختی؛ UNIQUE(company_id, code) |

### 7.2 items — کالا و خدمت

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه کالا | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| item_code | text | بله | — | کد کالا | UNIQUE(company_id, item_code) |
| item_name | text | بله | — | نام کالا | pg_trgm |
| item_group_id | uuid | خیر | — | گروه کالا | FK |
| item_type | text | بله | 'goods' | نوع | CHECK ∈ {goods, service}؛ خدمت = بدون ردیابی انبار |
| base_uom_id | uuid | بله | — | **واحد پایه کالا** | FK؛ همه مقدارها معادل پایه ذخیره می‌شوند (RSK-15) |
| is_inventory_tracked | boolean | بله | true | ردیابی موجودی | — |
| track_batch / track_serial / track_expiry | boolean | بله | false | بچ / سریال / انقضا | منطق در ماژول انبار (فاز ۶) |
| reorder_level | numeric(18,3) | خیر | — | نقطه سفارش | منطق هشدار در فاز ۶ (بند ۲۰) |
| is_active | boolean | بله | true | فعال بودن | — |
| notes | text | خیر | — | توضیح | — |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | — |

### 7.3 units_of_measure — واحدهای سنجش (خلاصه)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| code / title | text | بله | — | کد/نام واحد | UNIQUE(tenant_id, code) |
| company_id | uuid | خیر | NULL | NULL = واحد مشترک سطح tenant | — |

### 7.4 item_uom_conversions — تبدیل واحد تاریخ‌دار (خلاصه)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| item_id / uom_id | uuid | بله | — | کالا/واحد مقصد | FK |
| factor | numeric(18,6) | بله | — | ضریب تبدیل به واحد پایه | CHECK > 0 |
| valid_from / valid_to | date | بله / خیر | — | دوره اعتبار ضریب | EXCLUDE هم‌پوشانی (item_id, uom_id, بازه) — RSK-15 |

### 7.5 item_tax_profile — وضعیت مالیاتی کالا (اینتاکد تاریخ‌دار)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| item_id | uuid | بله | — | کالا | FK؛ EXCLUDE هم‌پوشانی بازه اعتبار هم‌کالا |
| tax_treatment | text | بله | — | وضعیت مالیاتی | CHECK ∈ {exempt, zero_rate, general_rate, special_rate, levy} — بند ۱۶ (معاف / نرخ صفر / نرخ عمومی / نرخ ویژه / عوارض) |
| tax_rule_id | uuid | خیر | — | قاعده مرجع | FK → tax_rules |
| moadian_ids_code | text | خیر | — | اینتاکد سامانه مؤدیان | مقداردهی فقط از فهرست رسمی — هیچ مقدار در کد seed نمی‌شود (RSK-02؛ Q14) |
| valid_from / valid_to | date | بله / خیر | — | دوره اعتبار وضعیت | تاریخ‌دار بودن الزامی (DEC-08) |
| notes | text | خیر | — | توضیح | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 7.6 warehouses — انبارها (نوع‌دار)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه انبار | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| warehouse_code | text | بله | — | کد انبار | UNIQUE(company_id, warehouse_code) |
| title | text | بله | — | نام انبار | — |
| warehouse_type | text | بله | — | نوع انبار | فهرست پیشنهادی: main, branch, transit, production, quarantine — **فهرست نهایی نیازمند تأیید در طراحی انبار** |
| branch_id | uuid | خیر | — | شعبه مالک انبار | FK |
| keeper_user_id | uuid | خیر | — | انباردار | FK → users |
| allow_negative_stock | boolean | بله | false | مجوز موجودی منفی | «کنترل موجودی منفی طبق سیاست» — بند ۲۰ |
| is_active | boolean | بله | true | فعال بودن | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 7.7 inventory_moves — حرکت‌های انبار

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه حرکت | PK |
| tenant_id / company_id / fiscal_year_id | uuid | بله | — | مالکیت (اثر مالی دارد) | FK |
| move_no | bigint | بله | — | شماره حرکت | UNIQUE(company_id, fiscal_year_id, move_no) |
| move_date | date | بله | — | تاریخ حرکت (میلادی) | داخل بازه سال مالی |
| move_type | text | بله | — | نوع حرکت | CHECK ∈ {receipt, issue, transfer, count, adjustment} — بند ۲۰ |
| item_id | uuid | بله | — | کالا | FK |
| warehouse_from_id / warehouse_to_id | uuid | شرطی | — | انبار مبدا/مقصد | CHECK ترکیبی بر اساس move_type؛ انتقال: هر دو اجباری و متفاوت |
| uom_id | uuid | بله | — | واحد ثبت | FK |
| qty | numeric(18,3) | بله | — | مقدار در واحد ثبت | CHECK ≠ 0 |
| base_qty | numeric(18,3) | بله | — | مقدار معادل واحد پایه | CHECK ≠ 0؛ محاسبه با ضریب تاریخ‌دار (RSK-15) |
| batch_no / serial_no / expiry_date | text / text / date | خیر | — | بچ/سریال/انقضا | فقط برای کالاهای ردیاب‌دار |
| unit_cost_amount | numeric(18,0) | خیر | — | بهای واحد (ریال) | روش ارزش‌گذاری در فاز ۶ |
| total_cost_amount | numeric(18,0) | خیر | — | بهای کل (ریال) | — |
| source_module / source_doc_type / source_doc_id | text | خیر | — | مبدأ حرکت خودکار | قرارداد سند خودکار |
| journal_entry_id | uuid | خیر | — | سند حسابداری متصل | FK؛ اتصال تراکنش ↔ سند |
| status | text | بله | 'Draft' | وضعیت | CHECK ∈ {Draft, Finalized, Voided}؛ حذف فیزیکی ممنوع (Q10) |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | همگام‌سازی اجباری با حرکت‌ها — RULES ق۱۵ (ERP-ize طبق Q01) |

---

## ۸. مالیات و مستندات قانونی

### 8.1 legal_documents — مستندات قانونی (مرجع سراسری؛ اصل حقوقی بند ۱۷)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه مستند | PK؛ جدول بدون tenant_id (مرجع سراسری) |
| law_title | text | بله | — | عنوان قانون | UNIQUE(law_title, article_ref, law_version) |
| article_ref | text | خیر | — | ماده یا بند | — |
| issuing_authority | text | بله | — | مرجع صادرکننده | — |
| source_identifier | text | خیر | — | لینک یا شناسه منبع | — |
| published_date | date | خیر | — | تاریخ انتشار | — |
| effective_date | date | خیر | — | تاریخ اجرا | — |
| law_version | text | خیر | — | نسخه قانون | — |
| validity_status | text | بله | 'pending_review' | وضعیت اعتبار | CHECK ∈ {valid, superseded, revoked, pending_review}؛ وضعیت بدون مستند معتبر = pending_review (بند ۱۷) |
| last_reviewed_at | timestamptz | خیر | — | تاریخ آخرین بازبینی | — |
| review_note | text | خیر | — | یادداشت بازبینی | — |
| created_at / row_version | — | بله | — | ستون استاندارد (بدون tenant_id) | — |

### 8.2 tax_rules — قواعد مالیاتی

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه قاعده | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| rule_code | text | بله | — | کد قاعده | UNIQUE(company_id, rule_code) |
| title | text | بله | — | عنوان قاعده | — |
| rule_type | text | بله | — | نوع مالیات | CHECK ∈ {value_added, special, levy, other} — بند ۱۶ |
| scope_type | text | بله | 'all_items' | دامنه شمول | CHECK ∈ {all_items, item_group, item} |
| scope_ref_id | uuid | شرطی | — | مرجع گروه/کالا | اجباری وقتی scope ≠ all_items |
| valid_from / valid_to | date | بله / خیر | — | دوره اعتبار قاعده | EXCLUDE USING gist هم‌پوشانی قواعد هم‌نوع/هم‌دامنه ممنوع |
| status | text | بله | 'Active' | وضعیت | CHECK ∈ {Active, Superseded, Revoked} |
| source_legal_document_id | uuid | خیر | — | مستند قانونی مرجع | FK → legal_documents؛ اجبار مستند در سطح اجزای نرخ |
| notes | text | خیر | — | توضیح | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 8.3 tax_rule_components — اجزای نرخ

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه جزء | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| tax_rule_id | uuid | بله | — | قاعده مبدأ | FK |
| component_type | text | بله | — | نوع جزء | CHECK ∈ {tax, levy, penalty} — مالیات عادی/ویژه، عوارض، جرایم (بند ۱۶) |
| title | text | بله | — | عنوان جزء | — |
| rate_pct | numeric(6,3) | بله | — | نرخ درصدی (داده پیکربندی) | CHECK بین ۰ تا ۱۰۰؛ **هیچ نرخی در کد Hardcode نمی‌شود** (RSK-02) |
| legal_document_id | uuid | بله | — | مستند قانونی پشتیبان نرخ | **FK اجباری** — هر نرخ باید مبنای قانونی ثبت‌شده داشته باشد (بند ۱۷) |
| is_active | boolean | بله | true | فعال بودن | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

---

## ۹. خزانه‌داری (پایه هسته)

### 9.1 payment_transactions — تراکنش‌های دریافت/پرداخت/انتقال

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه تراکنش | PK |
| tenant_id / company_id / fiscal_year_id | uuid | بله | — | مالکیت | FK |
| tx_no | bigint | بله | — | شماره تراکنش | UNIQUE(company_id, fiscal_year_id, tx_no) |
| tx_date | date | بله | — | تاریخ تراکنش (میلادی) | داخل بازه سال مالی |
| tx_type | text | بله | — | نوع تراکنش | CHECK ∈ {receipt, payment, transfer} — بند ۱۸ |
| party_id | uuid | شرطی | — | طرف حساب | اجباری به‌جز transfer (CHECK) |
| total_amount | numeric(18,0) | بله | — | مبلغ کل (ریال) | CHECK > 0 |
| currency_unit | text | بله | 'IRR' | واحد قراردادی | CHECK ∈ {IRR, IRT} |
| description | text | خیر | — | شرح | pg_trgm |
| status | text | بله | 'Draft' | وضعیت State Machine | همان گذارهای سند حسابداری (DEC-09) |
| journal_entry_id | uuid | خیر | — | سند خودکار متصل | FK؛ ایجاد سند با قرارداد بخش ۸ API_CONTRACTS |
| ستون استاندارد | — | بله | — | + updated_at/updated_by | — |

### 9.2 payment_transaction_lines — وجه‌های چندوجهی

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه وجه | PK |
| tenant_id | uuid | بله | — | مستاجر | FK |
| transaction_id | uuid | بله | — | تراکنش مبدأ | FK |
| line_no | int | بله | — | شماره وجه | UNIQUE(transaction_id, line_no) |
| face_type | text | بله | — | نوع وجه | CHECK ∈ {cash, bank, cheque_in, cheque_out, other} |
| treasury_id | uuid | خیر | — | صندوق/حساب بانکی | رزرو — FK پس از ساخت treasury_accounts در فاز ۶ (بند ۵۳) |
| treasury_ref | text | خیر | — | مرجع موقت خزانه | — |
| amount | numeric(18,0) | بله | — | مبلغ وجه (ریال) | CHECK > 0؛ جمع وجه‌ها = total_amount (منطق ثبت) |
| cheque_no / cheque_due_date / bank_name / cheque_status | text / date / text / text | خیر | — | مشخصات چک | فهرست وضعیت چک در طراحی خزانه‌داری (نیازمند تأیید) |
| description | text | خیر | — | شرح وجه | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

---

## ۱۰. یکپارچه‌سازی مؤدیان

### 10.1 moadian_outbox — صف ارسال (الگوی Outbox + Idempotency + Retry)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه آیتم صف | PK |
| tenant_id / company_id | uuid | بله | — | مالکیت | FK |
| entity_type | text | بله | — | نوع رکورد مبدأ (نمونه: invoice) | UNIQUE(tenant_id, entity_type, entity_id) — جلوگیری از ارسال دوباره |
| entity_id | uuid | بله | — | شناسه رکورد مبدأ | — |
| payload | jsonb | بله | — | بار ارسالی | قالب نهایی فقط پس از مستندات رسمی مؤدیان — حدس ممنوع (بند ۱۴ دفاتر؛ Q14) |
| status | text | بله | 'Pending' | وضعیت ارسال | CHECK ∈ {Pending, InFlight, Sent, Acknowledged, Failed, Blocked}؛ 'Blocked' پیش‌فرض تا تأمین سندباکس (Q14) — State Machine وضعیت ارسال (توافق ۳) |
| attempts | int | بله | 0 | شمار تلاش | سقف تلاش/فاصله Retry در پیکربندی فاز ۹ |
| next_attempt_at / last_attempt_at | timestamptz | خیر | — | زمان‌بندی تلاش‌ها | — |
| last_error_code / last_error_message | text | خیر | — | آخرین خطا | — |
| idempotency_key | uuid | بله | — | کلید یکتای ارسال | UNIQUE — توافق ۱۴ بازبینی |
| moadian_uid | text | خیر | — | شناسه یکتای برگشتی سامانه | رزرو — بدون حدس فرمت |
| created_at / row_version | — | بله | — | ستون استاندارد | — |

---

## ۱۱. اشتراک و لایسنس

### 11.1 plans — طرح‌های اشتراک (مرجع سراسری)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه طرح | PK |
| code | text | بله | — | کد طرح | UNIQUE |
| title | text | بله | — | نام طرح | — |
| billing_period | text | بله | — | دوره صورتحساب | CHECK ∈ {monthly, annual} |
| module_codes | text[] | بله | '{}' | ماژول‌های شامل | فعال‌سازی ماژول بر اساس اشتراک/مجوز (بند ۵) |
| max_users / max_companies | int | خیر | — | سقف‌های طرح | NULL = نامحدود عملی |
| price_amount | numeric(18,0) | خیر | — | قیمت (ریال) | مقداردهی با تصمیم تجاری صاحب برنامه؛ نصب پایه خالی — هیچ قیمتی در این سند ابداع نشده |
| currency_unit | text | بله | 'IRR' | واحد قیمت | — |
| is_active | boolean | بله | true | فعال بودن | — |
| created_at / row_version | — | بله | — | ستون استاندارد | — |

### 11.2 subscriptions — اشتراک‌ها

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id / tenant_id / plan_id | uuid | بله | — | شناسه/مستاجر/طرح | FK |
| start_date / end_date | date | بله | — | بازه اشتراک | CHECK end_date ≥ start_date؛ فقط یک اشتراک Active هم‌زمان (ایندکس partial) |
| status | text | بله | 'Active' | وضعیت | CHECK ∈ {Active, Expired, Cancelled, Suspended} |
| auto_renew | boolean | بله | false | تمدید خودکار | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

### 11.3 license_activations — فعال‌سازی لایسنس On-Premise

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | uuid | بله | gen_random_uuid() | شناسه فعال‌سازی | PK |
| tenant_id / company_id | uuid | خیر | — | مستاجر/شرکت پیش‌فرض On-Premise | Q06 |
| license_serial | text | بله | — | شماره سریال لایسنس | UNIQUE(serial, machine_fingerprint) |
| license_key_hash | text | بله | — | هش کلید (HMAC) | کلید خام هرگز ذخیره نمی‌شود (RULES ق۱۲) |
| signature_meta | jsonb | خیر | — | متادیتای فایل activation امضاشده | فایل امضاشده + Grace ۳۰ روز + ضد clock-rollback (Q09) |
| machine_fingerprint | text | بله | — | اثر انگشت ماشین | — |
| issued_at | timestamptz | بله | — | زمان صدور | — |
| expires_at | timestamptz | خیر | — | زمان انقضا | سیاست مدت در تصمیم تجاری |
| grace_until | timestamptz | خیر | — | پایان مهلت ۳۰ روزه پس از انقضا | Q09 |
| status | text | بله | 'Active' | وضعیت | CHECK ∈ {Active, Grace, Expired, ReadOnly, Revoked}؛ پس از Grace = ReadOnly برای حفظ نگهداری قانونی اسناد (تعارض ۳) |
| max_seen_time | timestamptz | خیر | — | بیشینه زمان دیده‌شده | ضد clock-rollback — زمان فقط صعودی (RSK-12) |
| last_verified_at | timestamptz | خیر | — | آخرین راستی‌آزمایی | — |
| notes | text | خیر | — | توضیح | — |
| ستون استاندارد | — | بله | — | طبق قرارداد مشترک | — |

---

## ۱۲. حسابرسی

### 12.1 audit_log — لاگ حسابرسی (append-only)

| فیلد | نوع | اجباری | پیش‌فرض | شرح | محدودیت |
|---|---|---|---|---|---|
| id | bigint | بله | identity | شناسه رویداد | PK؛ GENERATED ALWAYS (عدم تغییرپذیری) |
| tenant_id | uuid | خیر | — | مستاجر رویداد | NULL = رویداد سطح پلتفرم |
| occurred_at | timestamptz | بله | now() | زمان رویداد | — |
| actor_user_id | uuid | خیر | — | عامل انسانی | NULL = عملیات سیستمی |
| actor_ip | inet | خیر | — | IP عامل | — |
| form_no | text | خیر | — | شماره فرم عملیات | بند ۴۰ |
| operation | text | بله | — | کد عملیات (نمونه: entry.finalize) | CHECK طول > 0؛ فهرست عملیات حساس بند ۴۰ |
| entity_type / entity_id | text / text | بله / خیر | — | مبدأ رویداد | ایندکس (entity_type, entity_id) |
| before_state / after_state | jsonb | خیر | — | وضعیت قبل/بعد | شاهد Audit گذارهای State Machine |
| trace_id | text | خیر | — | شناسه ردیابی درخواست | پیوند با قرارداد خطا |
| reason | text | خیر | — | دلیل عملیات | **اجباری منطقی** برای عملیات حساس مثل بازگشایی سند قطعی (تعارض ۷) |

قاعده append-only: `REVOKE UPDATE, DELETE` + Trigger نگهبان — نمونه در [ERD.md بخش ۵]. حذف/بایگانی تاریخی فقط در چارچوب Retention تاریخ‌دار (Q10 — نیازمند تأیید کارشناس حقوقی).

---

## ۱۳. موارد باز

1. جداول ماژول‌های پیرامونی (تولید/پیمانکاری، دارایی، حقوق، خزانه کامل، Hospitality) پس از طراحی ماژول به این دیکشنری افزوده می‌شوند — بند ۵۳ مهاجرت نسخه‌دار.
2. `warehouse_type` و `cheque_status`: فهرست‌های پیشنهادی — تثبیت با کارشناس در طراحی انبار/خزانه‌داری.
3. قالب `payload` و فهرست `entity_type` مؤدیان — پس از دسترسی به مستندات رسمی/سندباکس (Q14).
4. سیاست Retention و آرشیو `audit_log`/اسناد — Q10.
5. قیمت‌گذاری `plans` — تصمیم تجاری صاحب برنامه؛ در این سند مقداری ثبت نشده است.
