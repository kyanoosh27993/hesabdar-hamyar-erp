# نقشه ماژول‌ها، وابستگی‌ها و مالکیت داده (Module Dependency Map) — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | نقشه ماژول‌ها و وابستگی‌ها — خروجی ۵ فاز ۲ (بند ۴۹ پرامپت مادر) |
| فاز | دو — معماری و طراحی سیستم |
| نسخه | 1.0 |
| تاریخ | ۱۴۰۵/۰۹/۱۶ |
| وضعیت | Implemented — در انتظار تأیید صاحب برنامه |
| ورودی‌ها | پرامپت مادر (بندهای ۶، ۵۰، ۵۲، ۵۳) + [review/AGENT_REVIEW_50.md](../review/AGENT_REVIEW_50.md) (RSK-14) + [ARCHITECTURE.md](ARCHITECTURE.md) |
| معیار تأیید فاز ۲ | «وابستگی‌ها، مالکیت داده‌ها و قراردادهای ارتباطی روشن باشند» (بند ۴۹) |

> این سند **تک‌منبع حقیقتِ مالکیت داده** است (قاعده ۲ [INDEX.md](../INDEX.md))؛ سند معماری و
> قراردادها فقط به همین سند ارجاع می‌دهند. هر تغییر این جدول باید هم‌زمان در همان PR با
> [API_CONTRACTS.md](API_CONTRACTS.md) و [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md) هم‌گام شود.

---

## ۱. هدف

پاسخ روشن به سه پرسش برای هر ماژول، پیش از شروع هر توسعه (بند ۵۲): مالک داده کیست؟ چه کسی مصرف‌کننده است؟
قرارداد ارتباط چیست؟ هدف نهایی: جلوگیری از «دو منبع حقیقت» (RSK-14)، جلوگیری از اتصال مستقیم و
بی‌قاعده ماژول‌ها به دیتابیس یکدیگر (بند ۵۲) و پرهیز از وابستگی دوری.

## ۲. قواعد مالکیت داده (بند ۵۲)

1. برای هر ماژول **مالک مشخص** تعیین شده است؛ مالک یگانه نویسنده داده‌های حوزه خود است.
2. **یک منبع واحد حقیقت** برای هر نوع داده وجود دارد؛ داده در سند/سرویس مالکش زندگی می‌کند و
   سایر ماژول‌ها فقط از طریق قرارداد عمومی آن را می‌خوانند.
3. «از اتصال مستقیم و بی‌قاعده ماژول‌ها به دیتابیس یکدیگر جلوگیری می‌شود» (بند ۵۲).
4. «قراردادها قبل از پیاده‌سازی تثبیت می‌شوند» (بند ۵۲) — تغییر قرارداد = بررسی وابستگی (بخش ۶) + ثبت ADR.
5. **دو بعد تفکیک مستقل‌اند:**
   - **بعد ماژول:** هر ماژول schema اختصاصی خود را دارد و فقط به schema خود دسترسی مستقیم دارد (بخش ۷).
   - **بعد تنانت:** همه جدول‌های مشترک دارای `tenant_id` با Row-Level Security PostgreSQL هستند
     (shared-schema + RLS — DEC-04؛ [ADR-004](decisions/ADR-004.md))؛ این بعد جایگزین تفکیک ماژولی نیست.
6. سرویس‌های مرکزی تکراری ایجاد نمی‌شوند؛ منطق تاریخ/پول/مالیات/مجوز/وضعیت سند فقط در
   SharedKernel است ([ARCHITECTURE.md — بخش ۵](ARCHITECTURE.md#۵-سرویس‌های-مرکزی-sharedkernel-بند-۵۲)).

---

## ۳. جدول مالکیت ماژول‌ها (ماژول → مالک داده → مصرف‌کننده → قرارداد)

نام schemaها پیشنهادی است و نسخه نهایی در [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md) قطعی می‌شود.

| ماژول | Schema پیشنهادی | مالکِ داده (بند ۵۲) | مصرف‌کننده‌های اصلی | قرارداد عمومی |
|---|---|---|---|---|
| Identity & Access | `identity` | کاربران، گروه‌ها، نقش‌ها، سیاست‌های دسترسی، نشست‌ها، تاریخچه ورود، **Audit Log** | همه ماژول‌ها | `IPermissionChecker`، `IAuditWriter` |
| Fiscal Calendar | `fiscal_calendar` | `calendar_years` (۱۳۰۴–۱۵۰۰، فلگ OFFICIAL/ALGORITHMIC)، تعطیلات و مناسبت‌ها، روزهای کاری، سال/دوره مالی | Document & Journal، TaxRules، Payroll، همه ماژول‌های تاریخ‌محور | `IFiscalPeriodService`؛ تبدیل تاریخ فقط DateService |
| Currency | `currency` | تنظیمات واحد پول (ریال/تومان)، قاعده گرد کردن مستند | همه ماژول‌های مالی | `IMoneyService` |
| TaxRules | `tax_rules` | قواعد مالیات تاریخ‌دار (نوع/نرخ/اعتبار/گروه کالا/اینتاکد/معافیت/عوارض)، مستندات قانونی بند ۱۷ | Purchasing & Sales، Document & Journal، Payroll، Hospitality | `ITaxRulesService` |
| Parties (اشخاص) | `parties` | اشخاص حقیقی/حقوقی، تماس/نشانی، شناسه‌های مالیاتی، حساب‌های مرتبط، مانده/گردش | Purchasing & Sales، Treasury، Payroll، Production & Contracting، Hospitality | `IPartyRegistry` |
| Document & Journal (هسته مالی) | `ledger` | کدینگ چهارسطحی نسخه‌دار، تفصیلی شناور/کنترلی، اسناد و ردیف‌ها، وضعیت‌های State Machine، دفاتر قانونی | Treasury، Purchasing & Sales، Inventory، Fixed Assets، Payroll، Production & Contracting، Hospitality، Reporting | `IAutoJournalPoster`، `ILedgerQuery`، `IJournalEntryLifecycle` |
| Treasury | `treasury` | صندوق/بانک/حساب بانکی، دریافت/پرداخت، چک دریافتی/پرداختی، مغایرت بانکی، تنخواه، **ضمانت‌نامه**، **PaymentTransaction** | Purchasing & Sales، Hospitality، Production & Contracting، Integrations | قرارداد `PaymentTransaction v1`، `ITreasuryGuaranteeQuery` |
| Purchasing & Sales | `sales` | درخواست/سفارش/فاکتور خرید و فروش، برگشت‌ها، تخفیف، وضعیت ارسال مؤدیانیِ سند فروش | Inventory، Parties، Treasury، Document & Journal، Integrations | `ISalesInvoiceService`؛ GridQuery v1 |
| Inventory | `inventory` | کالا، گروه کالا، واحد سنجش/چند واحدی، انبارها، رسید/حواله/انتقال/شمارش/انبارگردانی، سریال/بچ/انقضا، نقطه سفارش، ارزش‌گذاری، **مواد اولیه و رسپی** | Purchasing & Sales، Production & Contracting، Hospitality، Reporting | `IItemCatalog`، `IStockService` |
| Fixed Assets | `fixed_assets` | دارایی، گروه‌بندی، محل استقرار، مسئول دارایی، استهلاک، انتقال، تعمیرات، فروش/اسقاط | Document & Journal، Reporting | `IFixedAssetService` |
| Payroll | `payroll` | پرونده پرسنلی (پسوند شخص)، قرارداد، احکام، حضور/مرخصی، اضافه‌کاری، کسورات، مزایا، بیمه، فیش حقوقی | Parties (شخص پایه)، Document & Journal، TaxRules | `IPayrollService` |
| Budget & Dimensions | `dimensions` | مراکز هزینه/درآمد، پروژه، بودجه سالانه/ماهانه، تخصیص، انحراف بودجه | Document & Journal (بُعد ردیف سند)، Payroll، Production & Contracting، Reporting | `IDimensionResolver` |
| Production & Contracting | `production` | BOM، دستور/سفارش تولید، مصرف مواد، نیم‌ساخته، **WIP**، بهای تمام‌شده، Job/Project/Contract Accounting، صورت‌وضعیت، کسور، سپرده پیمان | Inventory (مواد/رسپی)، Parties (پیمانکار)، Treasury (سپرده/ضمانت‌نامه)، Reporting | `IProductionService`، `ICostEngine` |
| Hospitality (PMS & Restaurant) | `hospitality` | اتاق/نوع/نرخ/ظرفیت/وضعیت، رزرو، پذیرش/خروج، **پرونده مهمان و اقامت**، Guest Folio، Housekeeping، Maintenance، میز/سفارش/منو، Night Audit | Parties (ثبت مهمان)، Inventory (رسپی/مواد)، Treasury (پیش‌پرداخت/تسویه)، Document & Journal | `IPmsService`، `IFolioService` |
| Subscription & Licensing | `subscription` | Tenant، شرکت، شعبه، اشتراک، مجوز خریداری‌شده، فایل لایسنس امضاشده، Entitlement | همه ماژول‌ها فقط از طریق PermissionService؛ Presentation | `IEntitlementService` |
| Reporting | `reporting` | Read Modelهای فقط‌خواندنی، Snapshot مانده‌ها (RSK-07)، تعریف گزارش/الگو، تنظیمات ExportEngine | Dashboard، Universal Data Grid، Budget & Dimensions (عملکرد واقعی)، AI Assistant | `IReportQuery`؛ GridQuery v1 |
| Integrations | `integrations` | رکورد **Outbox**، وضعیت فنی ارسال/دریافت، تنظیمات آداپتورها (Moadian/Payment/POS)، رسید درگاه/POS | Purchasing & Sales (وضعیت ارسال سند)، Treasury، Worker Host | `IOutboxWriter` (SharedKernel)، آداپتورها |
| AI Assistant | `ai_assistant` | لاگ تعامل AI، پیشنهادها، فیدبک کاربر | Presentation، Reporting | `IAiAssistantService`؛ مجوزهای `ai.*` |

> تفکیک‌های مرزی مهم:
> - «کارکنان»: رکورد پایه شخص مالکِ **Parties** است؛ پسوند پرسنلی (قرارداد، احکام، حضور) مالکِ **Payroll**.
> - «ضمانت‌نامه پیمان»: موجودی ضمانت‌نامه مالکِ **Treasury** است؛ سپرده/کسور پیمان مالکِ **Production & Contracting**.
> - «وضعیت پرداخت»: تراکنش مالی (`PaymentTransaction`) مالکِ **Treasury** است؛ وضعیت فنی اتصال به درگاه/POS مالکِ **Integrations**.

---

## ۴. داده‌های مشترک با «مالک واحد»

این ردیف‌ها پاسخ ریسک RSK-14 (مالکیت داده بین ماژول‌ها → دو منبع حقیقت) هستند:

| داده مشترک | مالک واحد | چرا مالک واحد | مصرف‌کنندگان | قرارداد/قاعده |
|---|---|---|---|---|
| **ضمانت‌نامه** | Treasury | موجودی ضمانت‌نامه ذاتاً موجودی خزانه است؛ ماژول‌های دیگر فقط ارجاع می‌دهند | Production & Contracting (پیمان)، Purchasing & Sales، Reporting | `ITreasuryGuaranteeQuery` |
| **مهمان (پرونده اقامت)** | Hospitality / PMS | چرخه اقامت و Night Audit در PMS است؛ **رکورد پایه شخص با ثبت در اشخاص** و پیوند یکتا | Reporting، AI Assistant | `IPartyRegistry` + پیوند `guest → party_id` |
| **مواد اولیه و رسپی** | Inventory | منبع حقیقت موجودی و واحد پایه کالا؛ رسپی تخصصی‌سازیِ ساختار مصرف است (توافق د-۴) و واحد پایه + ضریب تبدیل تاریخ‌دار دارد (RSK-15) | Hospitality/Restaurant، Production & Contracting (BOM) | `IItemCatalog` + `ICostEngine` مشترک |
| **WIP (کالای در جریان ساخت)** | Production & Contracting | مانده WIP فقط در بستر دستور تولید معنا دارد | Document & Journal (سند بهای تمام‌شده)، Reporting | `IWipLedgerQuery` |
| **PaymentTransaction** | Treasury | هر ورود/خروج وجه یک تراکنش خزانه است؛ درگاه/POS فقط وضعیت فنی اتصال را نگه می‌دارند | Integrations، Purchasing & Sales، Hospitality | قرارداد `PaymentTransaction v1` |
| کالا | Inventory | یک منبع واحد حقیقت برای گروه/واحد/وضعیت مالیاتی کالا | همه ماژول‌های تجاری | `IItemCatalog`؛ وضعیت مالیاتی از `ITaxRulesService` |
| شخص پایه | Parties | مشتری/تأمین‌کننده/کارمند/مهمان همه یک شخص با پسوندهای ماژولارند | همه | `IPartyRegistry` |
| ابعاد تحلیلی (مرکز هزینه/درآمد/پروژه) | Budget & Dimensions | «یک منبع واحد حقیقت برای هر نوع داده» (بند ۵۲)؛ ابعاد از فاز ۲ در ERD رزرو شده‌اند (RSK-04) | Document & Journal، Payroll، Production & Contracting | `IDimensionResolver` |
| سند مالی و وضعیت آن | Document & Journal | «منطق حسابداری در چند ماژول تکرار نشود» (بند ۵۲)؛ گذار وضعیت فقط DocumentStateService | همه ماژول‌های مالی | `IAutoJournalPoster`، `IJournalEntryLifecycle` |
| رکورد Outbox | Integrations | الگوی واحد Outbox + Idempotency + Retry برای همه خروجی‌های بیرونی (توافق ۱۴؛ ADR-012) | همه تولیدکنندگان پیام بیرونی | `IOutboxWriter` در همان تراکنش تولید رکورد |
| Audit Log | Identity & Access | «تمام عملیات حساس باید Audit Log داشته باشند» (بند ۴۰) | همه ماژول‌ها (فقط نوشتن از طریق `IAuditWriter`؛ خواندن با مجوز) | `IAuditWriter` |
| لاگ تعامل AI | AI Assistant | «خروجی AI باید قابل توضیح و قابل ردیابی باشد» (بند ۴۵) | Reporting، Audit | `IAiAssistantService` |

---

## ۵. نمودار وابستگی ماژول‌ها (بدون چرخه)

جهت فلش: `A --> B` یعنی **A از قرارداد عمومی B استفاده می‌کند** (وابستگی یک‌طرفه؛ B از A بی‌خبر است).
همه ماژول‌ها به SharedKernel نیز وابسته‌اند؛ برای خوانایی رسم نشده است. هیچ مسیر چرخه‌ای در این نمودار وجود ندارد.

```mermaid
flowchart BT
    SK["SharedKernel — سرویس‌های مرکزی بند ۵۲"]

    subgraph CORE["لایه Core ERP — بند ۵"]
        ID["Identity & Access"]
        FC["Fiscal Calendar"]
        CUR["Currency"]
        TAX["TaxRules"]
        PAR["Parties — اشخاص"]
        DIM["Budget & Dimensions"]
        DOC["Document & Journal — هسته مالی"]
    end

    subgraph GEN["ماژول‌های عمومی ERP — بند ۵"]
        TRE["Treasury"]
        PS["Purchasing & Sales"]
        INV["Inventory"]
        FA["Fixed Assets"]
        PAY["Payroll"]
        PROD["Production & Contracting"]
    end

    subgraph HOS["Hospitality Modules — بند ۵"]
        HMS["PMS & Restaurant"]
    end

    subgraph TOP["سرویس‌های بالادستی و عرضی"]
        SUB["Subscription & Licensing"]
        RPT["Reporting — Read Model"]
        INT["Integrations"]
        AI["AI Assistant"]
    end

    TAX --> FC
    DOC --> FC
    DOC --> CUR
    DOC --> TAX
    DOC --> DIM
    DOC --> ID
    TRE --> DOC
    PS --> DOC
    PS --> TRE
    PS --> INV
    PS --> PAR
    PS --> TAX
    INV --> DOC
    FA --> DOC
    PAY --> DOC
    PAY --> PAR
    PAY --> DIM
    PROD --> DOC
    PROD --> INV
    PROD --> PAR
    PROD --> DIM
    PROD --> TRE
    HMS --> DOC
    HMS --> INV
    HMS --> PAR
    HMS --> TRE
    DIM --> RPT
    SUB --> ID
    INT --> DOC
    INT --> TRE
    INT --> PS
    AI --> RPT
    AI --> ID
```

نکات طراحی نمودار:

- **Document & Journal (هسته مالی)** فقط به Core وابسته است؛ هیچ ماژولی هسته مالی را از پایین‌دست
  خود نمی‌کند — «هیچ ماژولی نباید به شکل مستقل و ناسازگار با هسته توسعه داده شود» (قانون ۶ بند ۲).
- **Reporting** وابستگی کدی به ماژول‌های کسب‌وکار ندارد؛ فقط از Read Modelها با نقش فقط‌خواندنی
  می‌خواند (تفسیر Reporting در [ADR-002](decisions/ADR-002.md)) — به همین دلیل `DIM --> RPT`
  چرخه نمی‌سازد.
- **Subscription & Licensing** مستقیماً مصرف‌کننده قرارداد ماژول‌های دیگر نیست؛ اعمال Entitlement از
  طریق PermissionService مرکزی انجام می‌شود ([ARCHITECTURE.md — بخش ۲.۲](ARCHITECTURE.md)).
- **Integrations** بالادستی است و هیچ ماژولی مستقیماً به آن وابسته نیست؛ تولیدکننده‌ها فقط با
  `IOutboxWriter` (SharedKernel) رکورد می‌نویسند.
- Reporting و AI Assistant به جداول دیگر **فقط‌خواندنی** دسترسی دارند (استثنای بند ۷).

---

## ۶. قواعد تغییر قراردادهای مشترک (دستور کنترلی)

«هر تغییری که روی API، Database، Design System، Shared Components یا قراردادهای بین ماژول‌ها اثر
می‌گذارد باید قبل از اجرا از نظر وابستگی بررسی شود» (دستور کنترلی؛ بند ۵۲؛ بند ۹ قانون‌های غیرقابل
مذاکره). چک‌لیست الزامی پیش از هر تغییر:

- [ ] ۱. قرارداد API فعلی در [API_CONTRACTS.md](API_CONTRACTS.md) بررسی شده است.
- [ ] ۲. وابستگی ماژول‌ها با بخش ۵ همین سند (نمودار بدون چرخه) بررسی شده است.
- [ ] ۳. مالکیت داده با بخش ۳ و ۴ همین سند بررسی شده است (تغییر مالک = ADR الزامی).
- [ ] ۴. Migrationهای موجود بررسی شده‌اند؛ «تغییرات مخرب بدون برنامه مهاجرت ممنوع» (بند ۵۳).
- [ ] ۵. کامپوننت‌های مشترک موجود بررسی شده‌اند (ممنوعیت تکرار سرویس/منطق — بند ۵۲).
- [ ] ۶. تست‌های مرتبط (unit/integration/architecture) شناسایی و به‌روز شده‌اند.

قواعد تکمیلی:

- تغییر قرارداد عمومی هر ماژول = **بررسی وابستگی + هم‌گامی در یک PR** (API_CONTRACTS +
  MODULE_DEPENDENCIES + DATABASE_DICTIONARY — قاعده ۳ [INDEX.md](../INDEX.md)) + در صورت اثر
  معماری، **ADR جدید** (قانون ۱۵).
- «تعارض میان دو نیازمندی» = گزارش به [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md)، نه حل خودسرانه (دستور کنترلی).
- Migrationها نسخه‌بندی می‌شوند و هر ماژول Migration مستقل خود را دارد (بند ۵۳؛ بخش ۷).

## ۷. گارد معماری پیشنهادی

گاردهای زیر از فاز ۴ با **تست معماری در `ci-backend`** اعمال می‌شوند (ابزار دقیق — مانند
NetArchTest/ArchUnitNET — در فاز ۴ پس از بررسی انتخاب می‌شود؛ در فاز ۲ فقط قاعده ثبت شده است):

| شناسه | گارد | مبنا |
|---|---|---|
| G1 | **ممنوعیت Project Reference متقابل** بین پروژه‌های ماژول‌ها؛ گراف ارجاع باید DAG باشد (بدون چرخه) | بند ۶ (مرزبندی ماژولار)؛ RSK-14 |
| G2 | ماژول مصرف‌کننده فقط به پروژه **`Contracts`** ماژول مالک ارجاع می‌دهد؛ ارجاع به Domain/Application/Infrastructure ماژول دیگر ممنوع | بخش ۳.۲ ARCHITECTURE؛ ADR-003 |
| G3 | **دسترسی هر ماژول فقط به schema خود**؛ برای هر ماژول نقش پایگاه داده جداگانه تعریف می‌شود؛ استثنای فقط‌خواندنی: Reporting و AI Assistant روی Read Modelها | بند ۵۲؛ DEC-04 (RLS مستقل از بعد ماژول) |
| G4 | ممنوعیت اتصال مستقیم ماژول‌ها به دیتابیس یکدیگر؛ خواندن داده مالک‌دیگر فقط از قرارداد عمومی | بند ۵۲ (صراحت متن) |
| G5 | هر ماژول Migration مستقل دارد؛ تغییر مخرب فقط با برنامه مهاجرت و نقطه بازگشت (بند ۵۳) | بند ۵۳؛ قانون ۱۷ |
| G6 | ممنوعیت تکرار منطق تاریخ/پول/مالیات/مجوز/وضعیت سند؛ هر تخلف در تست معماری قرمز می‌شود | بند ۵۲؛ توافق ۴ |
| G7 | همه جدول‌های چندتنانتی باید `tenant_id` داشته باشند و RLS فعال باشد؛ تست CI نمونه‌ای از نشت بین‌تنانتی را می‌گزراند | DEC-04؛ بند ۴۱ |

نقش‌های پایگاه داده (پیش‌نویس؛ نهایی در فاز ۴): `app.<module>.rw` به‌ازای هر ماژول + `app.reporting.ro`
+ `app.ai.ro` + `app.owner` فقط برای Migration.

---

## ۸. وضعیت

این نقشه Implemented است (نه Tested/Verified — بند ۵۸)؛ اعمال ماشینی گاردهای بخش ۷ به فاز ۴
موکول است و پیش از آن، بخش ۶ به‌صورت دستی در هر PR اجرا می‌شود. تغییرهای آتی این سند بدون
چک‌لیست بخش ۶ مجاز نیست.
