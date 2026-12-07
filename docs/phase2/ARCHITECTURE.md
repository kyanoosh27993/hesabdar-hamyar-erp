# سند معماری کلان (Software Architecture Document) — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | سند معماری کلان — خروجی ۱ فاز ۲ (بند ۴۹ پرامپت مادر) |
| فاز | دو — معماری و طراحی سیستم |
| نسخه | 1.0 |
| تاریخ | ۱۴۰۵/۰۹/۱۶ |
| وضعیت | Implemented — در انتظار تأیید صاحب برنامه |
| ورودی‌ها | پرامپت مادر (۱۸۳۳ خط) + [RULES.md](../RULES.md) + [review/AGENT_REVIEW_50.md](../review/AGENT_REVIEW_50.md) + [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) + [phase0/ENVIRONMENT_ASSESSMENT.md](../phase0/ENVIRONMENT_ASSESSMENT.md) |
| معیار تأیید فاز ۲ | «وابستگی‌ها، مالکیت داده‌ها و قراردادهای ارتباطی روشن باشند» (بند ۴۹) |

> تک‌منبع حقیقت (قاعده ۲ [INDEX.md](../INDEX.md)): مالکیت داده و وابستگی ماژول‌ها فقط در
> [MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md)، قراردادهای ارتباطی فقط در
> [API_CONTRACTS.md](API_CONTRACTS.md) و استقرار فقط در
> [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md) ثبت می‌شود؛ این سند فقط به آن‌ها ارجاع می‌دهد.

---

## ۱. هدف و محدوده

این سند معماری کلان محصول «حسابدار همیار ERP» را تثبیت می‌کند: سبک معماری، مدل لایه‌ها، فهرست
ماژول‌ها و مسئولیت هر یک، سرویس‌های مرکزی، جریان‌های مرجع، انتخاب‌های فنی و ساختار
Solution/Repository. این سند هیچ کد اجرایی تولید نمی‌کند؛ فاز ۲ صرفاً طراحی و قرارداد است
(بند ۶۱: «در این مرحله کدنویسی گسترده ممنوع است»).

مبنای هر تصمیم: پرامپت مادر + تجمیع بازبینی ۵۰ ایجنت ([AGENT_REVIEW_50.md](../review/AGENT_REVIEW_50.md))
+ ۱۲ ADR ثبت‌شده در [decisions/INDEX.md](decisions/INDEX.md). هیچ رقم، نرخ یا ماده قانونی در این
سند اختراع نشده است؛ هر قاعده قانونی تاریخ‌دار به ماژول TaxRules و اسناد فاز ۱ ارجاع می‌شود (بند ۱۷).

---

## ۲. دید کلان معماری

### ۲.۱ Modular Monolith با استخراج تدریجی (بند ۶)

سبک معماری این محصول **Modular Monolith با قابلیت استخراج تدریجی سرویس‌ها در آینده** است.

- «در ابتدا از معماری Microservices افراطی استفاده نشود» (بند ۶) — و قانون ۱۴ پرامپت مادر نیز
  از ایجاد Microserviceهای متعدد بدون نیاز واقعی منع می‌کند.
- ساختار باید **مرزبندی ماژولار** داشته باشد و وابستگی بین ماژول‌ها **از طریق قراردادهای مشخص**
  انجام شود (بند ۶) — نه با اتصال مستقیم به داده یا کد داخلی ماژول دیگر (بند ۵۲).
- «استخراج تدریجی» یعنی هر ماژول از روز اول با مرز روشن (مالکیت داده + قرارداد عمومی + schema
  اختصاصی — [MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md)) طراحی می‌شود تا در آینده، اگر
  مقیاس یا استقرار ایجاب کرد، یک ماژول بدون بازطراحی بتواند به سرویس مستقل تبدیل شود. تصمیم
  امروز، استخراج نیست؛ فقط آماده‌سازی برای آن.

### ۲.۲ سه لایه کسب‌وکار (بند ۵)

محصول دارای سه لایه اصلی کسب‌وکار است که از یک زیرساخت مشترک و یک هسته مالی واحد استفاده می‌کنند
(«هر دو گروه باید از یک هسته مالی و زیرساخت مشترک استفاده کنند» — بند ۴):

| لایه کسب‌وکار | محتوا | ماژول‌های این سند |
|---|---|---|
| **Core ERP** | هسته مشترک مالی، کاربران، تنظیمات، امنیت و زیرساخت (بند ۵) | Identity & Access، Fiscal Calendar، Currency، TaxRules، Parties، Document & Journal (هسته مالی)، Subscription & Licensing |
| **General Business Modules** | ماژول‌های عمومی ERP (بند ۵) | Treasury، Purchasing & Sales، Inventory، Fixed Assets، Payroll، Budget & Dimensions، Production & Contracting، Reporting، Integrations، AI Assistant |
| **Hospitality Modules** | ماژول‌های اختصاصی هتلداری و رستوران (بند ۵) | PMS & Restaurant |

فعال‌سازی ماژول‌ها بر اساس **نوع اشتراک، مجوز خریداری‌شده و سطح دسترسی** انجام می‌شود (بند ۵)؛
ساز‌و‌کار واحد آن `IEntitlementService` (لایسنس × RBAC) در ماژول Subscription & Licensing است
و اعمال آن فقط از طریق PermissionService مرکزی انجام می‌گیرد (بخش ۵ همین سند).

### ۲.۳ پرهیز از پیچیدگی بی‌دلیل

از معماری بی‌دلیل پیچیده و وابستگی‌های غیرضروری پرهیز می‌شود (قانون ۱۳)؛ برای هر وظیفه واحد از
چند فناوری مشابه استفاده نمی‌شود (بند ۷). به همین دلیل لایه‌های هشت‌گانه پیشنهادی بند ۶ به یک مدل
چهارلایه‌ی ماژولار تجمیع شده‌اند (بخش ۳) و انتخاب‌های فنی بخش ۷ با همین معیار انجام شده‌اند.

---

## ۳. مدل لایه‌ها (DEC-03 / ADR-002 / ADR-003)

### ۳.۱ تجمیع لایه‌های هشت‌گانه بند ۶

بازبینی ۵۰ ایجنت (توافق ۲) و داوری مدیر فنی (DEC-03) تصریح می‌کند که هشت «لایه» بند ۶ در مقیاس
این محصول باید به مدل **«۴ لایه (Domain / Application / Infrastructure / Presentation) +
ماژول‌های عمودی + SharedKernel»** تجمیع شود. تفسیر کامل هر هشت مفهوم بند ۶ در [ADR-002](decisions/ADR-002.md)
باز شده و اینجا خلاصه می‌شود:

| مفهوم بند ۶ | مکان‌یابی در معماری نهایی |
|---|---|
| Presentation Layer | پروژه `Presentation` هر ماژول (Endpointهای API) + اپلیکیشن React/TypeScript |
| Application Layer | پروژه `Application` هر ماژول (ارکستراسیون Use Case، اعتبارسنجی ورودی، تراکنش) |
| Domain Layer | پروژه `Domain` هر ماژول (Entity/Aggregate/State Machine/قواعد کسب‌وکار) |
| Infrastructure Layer | پروژه `Infrastructure` هر ماژول (Persistence، Gatewayها) + Hostهای اجرا |
| **Integration Layer** | لایه اجرایی جداگانه **نیست**؛ آداپتورهای بیرونی (MoadianGateway/PaymentGateway/POS) در `Infrastructure` ماژول Integrations با الگوی واحد Outbox + Idempotency + Retry (توافق ۱۴؛ ADR-002/ADR-012) |
| **Reporting Layer** | لایه اجرایی جداگانه **نیست**؛ **Read Model سمت خواندن** (CQRS خفیف) در ماژول Reporting؛ فقط‌خواندنی |
| **Background Processing** | **Worker Host** — همان کدبیس با فرایند اجرای جداگانه اجراکننده Jobهای Quartz.NET؛ در On-Premise سرویس ویندوز/systemd، در Cloud کانتینر Worker |
| **Security Layer** | دغدغه **عرضی (cross-cutting)**؛ Middleware احراز هویت/مجوزدهی + PermissionService مرکزی + Row-Level Security + Audit Log — نه لایه‌ای با کد ایزوله؛ جزئیات در [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) |

### ۳.۲ قواعد وابستگی لایه‌ها

```mermaid
flowchart TB
    P["Presentation (هر ماژول + اپ React)"]
    A["Application (هر ماژول)"]
    D["Domain (هر ماژول)"]
    I["Infrastructure (هر ماژول) + Hostها"]
    SK["SharedKernel — قراردادها و سرویس‌های مرکزی"]
    C["Contracts — قرارداد عمومی هر ماژول"]
    P --> A
    A --> D
    A --> C
    I --> A
    I --> D
    C --> D
    P --> SK
    A --> SK
    D --> SK
    I --> SK
```

- Domain به هیچ لایه‌ای وابسته نیست (فقط به SharedKernel برای نوع‌های پایه).
- ماژول مصرف‌کننده فقط به پروژه **Contracts** ماژول مالک ارجاع می‌دهد؛ هیچ ارجاع دیگری مجاز نیست
  ([MODULE_DEPENDENCIES.md — گارد معماری](MODULE_DEPENDENCIES.md#۷-گارد-معماری-پیشنهادی)).
- Infrastructure وابستگی رو به داخل دارد (پیاده‌سازی قراردادهای Application/Domain).

### ۳.۳ ماژول‌های عمودی (Vertical Modules)

هر ماژول یک برش عمودی کامل از هر چهار لایه است و به‌ازای هر ماژول پنج پروژه تعریف می‌شود
(الگوی ثابت — ADR-003):

```text
Hesabdar.Modules.<M>.Domain          ← Entity/Aggregate/State Machine/قواعد
Hesabdar.Modules.<M>.Application     ← Command/Query/Use Case/Validation
Hesabdar.Modules.<M>.Contracts       ← DTO/IIntegrationEvent/Interfaceهای عمومی (بدون وابستگی)
Hesabdar.Modules.<M>.Infrastructure  ← EF Core DbContext ماژول، آداپتورها، پیاده‌سازی قراردادها
Hesabdar.Modules.<M>.Presentation    ← Endpointهای API ماژول
```

مالکیت داده هر ماژول و مصرف‌کنندگان قراردادهای آن فقط در
[MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md) ثبت شده است.

---

## ۴. ماژول‌های محصول (۱۸ ماژول)

فهرست کامل ماژول‌ها در سه لایه کسب‌وکار بند ۵. هر ماژول از قراردادهای مشترک بخش ۵.۲ استفاده می‌کند
و هیچ منطق حسابداری/تاریخ/پول/مالیات/مجوز را تکرار نمی‌کند (بند ۵۲).

| # | ماژول | لایه کسب‌وکار | مسئولیت (مبنای پرامپت مادر) | قراردادهای عمومی کلیدی |
|---|---|---|---|---|
| ۱ | **Identity & Access** | Core | کاربران، گروه‌ها، نقش‌ها، شعب/شرکت‌های مجاز، سیاست‌های دسترسی، نشست‌ها، تاریخچه ورود، محدودیت دستگاه (بند ۳۹)؛ مجوزهای ریزدانه با شماره فرم یکتا و پیام عدم دسترسی دارای کد خطا (بند ۴۰)؛ Audit Log همه عملیات حساس (بند ۴۰، ۴۱) | `IPermissionChecker`، `IAuditWriter` |
| ۲ | **Fiscal Calendar** | Core | تقویم هجری شمسی ایران با کبیسه و تعطیلات رسمی/اختصاصی، روزهای کاری، تقویم‌های کاری متفاوت، بازه زمانی و سال مالی (بند ۹)؛ بازه ۱۳۰۴–۱۵۰۰ با فلگ OFFICIAL/ALGORITHMIC و تفکیک داده رسمی از پیش‌بینی‌شده (توافق ۶؛ ADR-006) | `IFiscalPeriodService`؛ تبدیل فقط از طریق DateService |
| ۳ | **Currency** | Core | انتخاب واحد پول (ریال/تومان)، واحد پایه ذخیره‌سازی = ریال، تبدیل فقط در لایه نمایش (×۱۰)، قاعده گرد کردن مستند و واحد (بند ۱۰؛ DEC-05؛ ADR-005) | `IMoneyService` (از طریق SharedKernel) |
| ۴ | **TaxRules** | Core | Tax Rules Engine: نوع مالیات، نرخ، تاریخ شروع/پایان اعتبار، گروه کالا و خدمت، اینتاکد، معافیت/نرخ صفر/نرخ عمومی/نرخ ویژه/عوارض (بند ۱۶)؛ هیچ نرخی Hardcode نمی‌شود؛ اصل حقوقی بند ۱۷ (عنوان قانون، ماده، مرجع، تاریخ اجرا، نسخه، وضعیت اعتبار) | `ITaxRulesService` (از طریق SharedKernel) |
| ۵ | **Parties (اشخاص)** | Core | مشتری، تأمین‌کننده، کارکنان (رکورد پایه)، اشخاص حقیقی/حقوقی، اطلاعات تماس و نشانی، شناسه‌های مالیاتی، حساب‌های مرتبط، مانده و گردش حساب (بند ۲۱) | `IPartyRegistry` |
| ۶ | **Document & Journal (هسته مالی)** | Core | کدینگ چهارسطحی قابل‌توسعه با نسخه‌بندی و ممیزی، تفصیلی شناور، حساب کنترلی، ارتباط حساب با اشخاص/مرکز هزینه/پروژه/شعبه (بند ۱۱)؛ سند دستی/خودکار، سند موقت/قطعی/اصلاحی/افتتاحیه/اختتامیه/تعدیلی، State Machine، شماره یکتا، کنترل تراز (بند ۱۲–۱۳)؛ دفاتر قانونی و خروجی مالیاتی با مطالعه مستندات رسمی — قالب حدس زده نمی‌شود (بند ۱۴)؛ بستن سال مرحله‌ای (بند ۱۵) | `IAutoJournalPoster`، `ILedgerQuery`، `IJournalEntryLifecycle` |
| ۷ | **Treasury** | General | صندوق، بانک، حساب بانکی، دریافت/پرداخت، چک دریافتی/پرداختی، انتقال وجه، مغایرت بانکی، تنخواه، **ضمانت‌نامه**، گردش نقدینگی، مدیریت سررسیدها (بند ۱۸)؛ مالک واحد `PaymentTransaction` (RSK-14) | قرارداد `PaymentTransaction v1`، `ITreasuryGuaranteeQuery` |
| ۸ | **Purchasing & Sales** | General | چرخه کامل خرید (درخواست، سفارش، فاکتور، برگشت) و فروش (درخواست، پیش‌فاکتور، سفارش، فاکتور، برگشت)، تخفیف، مالیات، تسویه (بند ۱۹)؛ تولید رکورد Outbox برای صورتحساب الکترونیکی در همان تراکنش (DEC-08؛ ADR-008) | `ISalesInvoiceService`؛ GridQuery v1 |
| ۹ | **Inventory** | General | کالا، گروه کالا، واحد سنجش/چند واحدی، انبارها، رسید/حواله/انتقال/شمارش/انبارگردانی، سریال/بچ/تاریخ انقضا، نقطه سفارش، ارزش‌گذاری موجودی، کنترل موجودی منفی طبق سیاست (بند ۲۰)؛ **مواد اولیه و رسپی** (مالکیت واحد — RSK-14؛ توافق د-۴: رسپی = تخصصی‌سازی BOM) | `IItemCatalog`، `IStockService` |
| ۱۰ | **Fixed Assets** | General | تعریف دارایی و گروه‌بندی، محل استقرار، مسئول دارایی، استهلاک، انتقال، تعمیرات، فروش، اسقاط، سود و زیان فروش دارایی (بند ۲۲)؛ مدل استهلاک دفتری/مالیاتی مطابق ADR و تأیید کارشناس (RSK-08) | `IFixedAssetService` |
| ۱۱ | **Payroll** | General | پرونده پرسنلی (پسوند شخص)، قرارداد و احکام، حضور و غیاب، مرخصی، اضافه‌کاری، کسورات، مزایا، بیمه، مالیات حقوق، محاسبه حقوق، فیش حقوقی، سند حسابداری حقوق، خروجی‌های قانونی (بند ۲۳)؛ همه نرخ‌ها و معافیت‌ها فقط از TaxRules تاریخ‌دار | `IPayrollService` |
| ۱۲ | **Budget & Dimensions** | General | مرکز هزینه/درآمد، پروژه به‌عنوان بُعد تحلیلی، بودجه سالانه/ماهانه، تخصیص، عملکرد واقعی (از Read Model Reporting)، انحراف بودجه، تحلیل سودآوری (بند ۲۴)؛ ابعاد از فاز ۲ در مدل داده رزرو شده‌اند (RSK-04؛ توافق ۱۳: اصلاح ترتیب فاز ۶ — ابعاد قبل از بودجه و حقوق) | `IDimensionResolver` |
| ۱۳ | **Production & Contracting** | General | BOM، دستور تولید، سفارش تولید، مصرف مواد، نیم‌ساخته، کالای ساخته‌شده، هزینه مواد/دستمزد/سربار، بهای تمام‌شده، **WIP** (مالکیت واحد — RSK-14)، Job Costing، Project Accounting، Contract Accounting، صورت‌وضعیت، کسور، سپرده، ضمانت‌نامه (ارجاع به خزانه)، سودآوری پروژه (بند ۲۵)؛ موتور هزینه مشترک با رستوران/پیمانکاری (توافق د-۴) | `IProductionService`، `ICostEngine` |
| ۱۴ | **Hospitality (PMS & Restaurant)** | Hospitality | PMS: اتاق/نوع/نرخ/ظرفیت/وضعیت، رزرو، پذیرش، خروج، تمدید، جابه‌جایی، پرونده مهمان، تاریخچه اقامت؛ رزرو آنلاین با درگاه پرداخت (بند ۲۶)؛ Guest Folio (شارژ، تسویه، انتقال هزینه، فاکتور)؛ Housekeeping؛ Maintenance؛ **Night Audit** (RSK-13)؛ رستوران: میز، سفارش، منو، KDS، رسپی (از انبار)، بهای تمام‌شده غذا، ضایعات؛ PDA/Android؛ POS فقط از طریق Integrations (بند ۲۷) | `IPmsService`، `IFolioService` |
| ۱۵ | **Subscription & Licensing** | Core | Tenant، شرکت، شعبه، اشتراک، مجوز خریداری‌شده (بند ۵، ۴۲)؛ فایل لایسنس آفلاین امضاشده با دوره مهلت و ضد clock-rollback (Q09)؛ `IEntitlementService` واحد (لایسنس × RBAC — توافق د-۴) | `IEntitlementService` |
| ۱۶ | **Reporting** | General | Read Modelهای فقط‌خواندنی، گزارش‌های استاندارد و سفارشی، فیلتر/گروه‌بندی/زیرجمع/نمودار، ExportEngine واحد (توافق د-۴)، خروجی Excel/PDF/چاپ با الزامات بند ۴۷–۴۸ (تاریخ قابل پردازش — Q11)، ذخیره الگو، دسترسی بر اساس نقش (بند ۴۶) | `IReportQuery`؛ GridQuery v1 |
| ۱۷ | **Integrations** | General | آداپتورهای MoadianGateway، PaymentGateway، POS بانکی (پروتکل‌ها/SDKهای رسمی و مجاز؛ بدون فرض پروتکل یکسان بانک‌ها — بند ۲۷)؛ مالک رکورد Outbox و وضعیت فنی اتصال؛ الگوی واحد Outbox + Idempotency + Retry؛ آداپتور Configuration-Driven برای حفظ یک کدبیس (بند ۴۴؛ توافق ۱۴)؛ محیط آزمایشی مؤدیان/بانک اول: Q14 | `IOutboxWriter` (از طریق SharedKernel)، آداپتورها |
| ۱۸ | **AI Assistant** | General | دستیار فارسی: جستجوی هوشمند، تحلیل اسناد، کشف مغایرت (نسخه اول با قواعد قطعی و آمار ساده، بدون ML — توافق ۱۱)، پیشنهاد حساب/مرکز هزینه، تحلیل روند هزینه و جریان نقدی، هشدار سررسید، پاسخ به پرسش‌های مدیریتی (بند ۴۵)؛ اعداد فقط با کد قطعی، LLM فقط روایت؛ AI هرگز بدون تأیید مجاز کاربر سند قطعی یا عملیات حساس ایجاد نمی‌کند؛ خروجی قابل توضیح و ردیابی؛ لاگ تعامل و مجوزهای `ai.*` (توافق ۱۱)؛ سیاست Deployment-aware (Q08)؛ دستیار آفلاین از نسخه اول (قانون ۸ RULES) | `IAiAssistantService`؛ مجوزهای `ai.*` |

### ۴.۱ قراردادهای مشترک بین ماژول‌ها

این قراردادها در فاز ۲ در [API_CONTRACTS.md](API_CONTRACTS.md) تثبیت می‌شوند و «قراردادها قبل از
پیاده‌سازی تثبیت می‌شوند» (بند ۵۲): GridQuery v1 (DEC-07)، قرارداد سند خودکار
(`IAutoJournalPoster`)، State Machine سند (`DocumentStateService` — ADR-009)، قرارداد
`PaymentTransaction v1`، قرارداد Outbox (`IOutboxWriter` — ADR-012)، فیلدهای صورتحساب
الکترونیکی (DEC-08)، `IEntitlementService`، `IDimensionResolver`، `IPartyRegistry`،
`IItemCatalog`.

---

## ۵. سرویس‌های مرکزی SharedKernel (بند ۵۲)

«تاریخ، ارز، مالیات، مجوزها و وضعیت اسناد باید سرویس‌های مرکزی داشته باشند» (بند ۵۲)؛
«سرویس‌های مشترک تکراری ایجاد نشود» و «منطق حسابداری در چند ماژول تکرار نشود». SharedKernel
شامل نوع‌های پایه، قراردادهای عرضی و پیاده‌سازی سرویس‌های زیر است:

| سرویس مرکزی | مسئولیت | مالک داده پشت سرویس | قاعده حاکم |
|---|---|---|---|
| **DateService** | همه تبدیل‌های شمسی/میلادی، سال کبیسه، تعطیلات، دوره مالی؛ «تمام تبدیل‌های تاریخ باید در یک سرویس مرکزی انجام شوند؛ هیچ ماژولی نباید تبدیل تاریخ را به‌صورت مستقل پیاده‌سازی کند» (بند ۹) | Fiscal Calendar | ADR-006؛ ذخیره ISO میلادی، نمایش شمسی فقط لایه نمایش |
| **MoneyService** | واحد پایه مبالغ (ریال، numeric با مقیاس صفر)، گرد کردن Half-Up مستند، جلوگیری از اختلاط ریال/تومان، تبدیل فقط در لایه نمایش (بند ۱۰) | Currency | DEC-05؛ ADR-005 (Q03، Q04) |
| **TaxRulesService** | محاسبه مالیات فقط از قواعد تاریخ‌دار؛ «مالیات نباید Hardcode شود» (بند ۱۶) | TaxRules | بند ۱۷ اصل حقوقی؛ «نیازمند تأیید کارشناسی» برای هر قاعده بدون مستند معتبر |
| **PermissionService** | مجوزهای ریزدانه سرور-محور برای هر فرم/عملیات با شماره فرم یکتا؛ «مخفی کردن دکمه در Frontend جایگزین کنترل سمت Backend نیست» (بند ۴۰)؛ ترکیب Entitlement (لایسنس) با RBAC | Identity & Access + Subscription & Licensing | قانون ۱۴ RULES (اکانت سازنده/مدیر همه دسترسی‌ها)؛ [SECURITY_ARCHITECTURE.md](SECURITY_ARCHITECTURE.md) |
| **DocumentStateService** | گذارهای وضعیت سند به‌صورت State Machine؛ «وضعیت‌های سند باید به‌صورت State Machine مشخص شوند» (بند ۱۲) | Document & Journal | DEC-09؛ ADR-009 (قطعی append-only، بازگشایی محدود) |

قراردادهای عرضی تکمیلی در SharedKernel: `IAuditWriter` (نوشتن Audit Log — مالک داده Identity & Access)
و `IOutboxWriter` (نوشتن رکورد Outbox در همان تراکنش — مالک داده Integrations؛ ADR-012).

---

## ۶. جریان‌های مرجع (Reference Flows)

پنج جریان مرجع که صحت معماری را در عمل نشان می‌دهند. همه جریان‌ها از قراردادهای بخش ۵.۱ استفاده
می‌کنند و «هیچ داده مالی بدون کنترل تراکنش، اعتبارسنجی و ثبت سابقه تغییرات دستکاری نمی‌شود» (قانون ۱۷).

### ۶.۱ ثبت سند دستی

1. کاربر در فرم ثبت سند (Presentation) `CreateJournalEntry` می‌فرستد.
2. Application: اعتبارسنجی FluentValidation (تراز، حساب مجاز ثبت — بند ۱۱، دوره مالی باز از Fiscal Calendar).
3. Domain: Aggregate سند با وضعیت «پیش‌نویس» ساخته می‌شود؛ شماره یکتا از مولد شماره ماژول Document & Journal.
4. کنترل تراز با MoneyService؛ تاریخ با DateService؛ ابعاد ردیف با `IDimensionResolver` (بند ۳۷).
5. ذخیره فقط در schema ماژول `ledger`؛ ثبت Audit از طریق `IAuditWriter`.
6. سند موقت ناتراز فقط با مجوز خاص و هشدار ممکن است (بند ۱۳؛ تعارض ۶ داوری‌شده).

### ۶.۲ سند خودکار از انبار (هم‌تراکنش + Outbox برای بیرونی)

1. تأیید حواله/رسید انبار در ماژول Inventory (بند ۲۰).
2. Inventory از طریق قرارداد `IAutoJournalPoster` ماژول Document & Journal سند خودکار متصل می‌سازد
   (SourceType=Inventory، SourceId) — **در همان تراکنش پایگاه داده**؛ ACID تضمین می‌کند یا هر دو
   (حرکت انبار + سند) ثبت می‌شوند یا هیچ‌کدام (قانون ۱۷؛ بند ۵۲).
3. اگر این رویداد مصرف‌کننده بیرونی دارد (مثلاً صورتحساب الکترونیکی فاکتور فروش مرتبط)، رکورد
   **Outbox در همان تراکنش** با `IOutboxWriter` نوشته می‌شود (ADR-008، ADR-012).
4. Worker Host پس از Commit، رکورد Outbox را مصرف و به آداپتور مربوط می‌سپارد (Idempotency + Retry).

### ۶.۳ قطعی‌سازی سند

1. مجوز «قطعی‌کردن» از PermissionService با شماره فرم (بند ۴۰).
2. کنترل‌های قطعی: تراز کامل، دوره مالی باز، نبود ردیف نامعتبر (بند ۱۲: «ثبت قطعی باید کنترل‌های لازم را اجرا کند»).
3. گذار وضعیت فقط از طریق DocumentStateService: پیش‌نویس → تأیید → **قطعی**؛ قطعی **append-only** است
   و «سند قطعی نباید به شکل غیرمجاز و بدون سابقه قابل تغییر باشد» (بند ۱۲؛ ADR-009).
4. بازگشایی سند قطعی فقط پیش از ثبت دفاتر، با مجوز ویژه و Audit کامل؛ پس از ثبت دفاتر فقط سند
   اصلاحی متصل (تعارض ۷ داوری‌شده؛ ADR-009).
5. رویداد دامنه `DocumentFinalized` → به‌روزرسانی Read Modelها (Reporting) + Audit.

### ۶.۴ بستن سال مالی

فرایند کنترل‌شده و مرحله‌ای دقیقاً مطابق ده گام بند ۱۵: بررسی کامل بودن اسناد؛ بررسی اسناد موقت؛
کنترل مغایرت‌ها؛ بررسی حساب‌های موقت؛ محاسبه سود و زیان؛ سند بستن حساب‌های موقت؛ سند بستن حساب‌های
دائم؛ سند اختتامیه؛ ایجاد سال مالی جدید (Fiscal Calendar)؛ سند افتتاحیه؛ کنترل تطبیق مانده‌ها.
- کل فرایند یک Workflow در لایه Application است با **پیش‌نمایش، اعتبارسنجی، تأیید مجاز، ثبت ممیزی
  و قابلیت بازیابی کنترل‌شده** (بند ۱۵)؛ «بستن سال مالی با یک عملیات غیرقابل بازگشت و بدون کنترل
  انجام نمی‌شود».
- خروجی دفاتر الکترونیکی/طب۴ فقط پس از مطالعه مستندات رسمی و «نیازمند تأیید کارشناسی» (بند ۱۴؛ RSK-02).

### ۶.۵ ارسال مؤدیان: آفلاین → آنلاین

1. فاکتور فروش قطعی در Purchasing & Sales؛ رکورد Outbox با payload صورتحساب الکترونیکی **در همان
   تراکنش** قطعی‌سازی نوشته می‌شود (DEC-08).
2. **در حالت Offline/Degraded** رکورد در صف محلی با وضعیت Pending می‌ماند و UI وضعیت را شفاف نشان
   می‌دهد؛ هیچ ارسالی blocking روی مسیر ثبت سند انجام نمی‌شود (ADR-012).
3. پس از بازگشت اتصال، Worker Host رکورد را با Idempotency-Key و Retry با فاصله به
   MoadianGateway می‌سپارد (توافق ۱۴).
4. پاسخ مرجع (شماره رسید) در وضعیت فنی ارسال (ماژول Integrations) ثبت و به سند فروش متصل می‌شود؛
   «وضعیت ارسال» کسب‌وکاریِ خود سند در State Machine سند ردیابی می‌شود (توافق ۳).
5. تا تأمین محیط آزمایشی مؤدیان، Gateway وضعیت «Blocked — محیط در دسترس نیست» دارد (Q14؛ قانون ۱۲:
   ادعای اتصال بدون اجرای واقعی ممنوع).

---

## ۷. انتخاب‌های فنی (DEC-11 / ADR-011)

| انتخاب | دلیل | ریسک و مهار |
|---|---|---|
| **CQRS خفیف بدون MediatR** (بدون dispatcher مرکزی) | قانون ۱۳ (پرهیز از پیچیدگی بی‌دلیل)؛ ریسک لایسنس MediatR v13 (تعارض ۱ داوری‌شده)؛ سادگی On-Premise | نیاز به انضباط داخلی در محل Command/Query Handlerها؛ مهار با الگوی ثابت پروژه‌ها و تست معماری از فاز ۴ |
| **FluentValidation** | استاندارد دات‌نت برای Validation (بند ۷)؛ پیام‌های فارسی و ترکیب با مجوزهای شماره‌فرم | ریسک پایین |
| **Serilog + OpenTelemetry** | Structured Logging (بند ۷)؛ sink فایل پایه برای آفلاین واقعی (بخش ۸ DEPLOYMENT_ARCHITECTURE)؛ sink ابری/collector فقط در Cloud اختیاری | حجم فایل لاگ در On-Premise → سیاست rotation/retention مستند در فاز ۴ |
| **Quartz.NET** | Background Jobs (بند ۷)؛ اجرای درون‌برنامه‌ای بدون سرویس بیرونی — سازگار با On-Premise آفلاین | اجرای چند实例 در Cloud → قفل توزیع‌شده/انتخاب رهبر ساده در فاز ۹ |
| **EF Core** (تأیید نهایی در فاز ۴) | ORM بومی برای PostgreSQL با Migration کنترل‌شده (بند ۷) | عملکرد Grid روی داده حجیم (RSK-07) → Read Model با SQL بهینه (pg_trgm) در سمت خواندن؛ تأیید نهایی ORM پس از اولین Migration موفق در CI |
| **PostgreSQL** | بند ۷؛ service container در CI (توافق ۱۰: تست مالی روی PostgreSQL واقعی، نه Mock Repository) | نهایی‌سازی نسخه در فاز ۴ (بدون ادعای اجرا تا آن زمان — قانون ۱۲) |
| **React + TypeScript + RTL** | بند ۷؛ پشتیبانی کامل RTL و Design System (بندهای ۲۸–۳۶) | پیاده‌سازی از فاز ۳ با داده آزمایشی برچسب‌خورده (DEC-10) |

نهایی‌شدن هر انتخاب فقط با شاهد اجرای CI معتبر است؛ هرگز وضعیت Implemented معادل Tested یا
Verified معرفی نمی‌شود (بند ۵۸؛ قانون ۱۲).

---

## ۸. ساختار Solution و Repository (بند ۵۰)

ساختار «قابل فهم، ماژولار و مستند» بر اساس نمونه بند ۵۰ و معماری همین سند. درخت کامل:

```text
hesabdar-hamyar-erp/
├── docs/                                  ← مطابق ساختار فعلی مخزن
│   ├── phase0/ phase1/ phase2/ phase3/    ← اسناد فازها (phase2/decisions/ = ADRها)
│   ├── requirements/ architecture/ database/ api/ ui-ux/ legal/ testing/
│   └── decisions/                         ← فهرست ADRها (INDEX از phase2/decisions ارجاع می‌دهد)
├── src/
│   ├── backend/
│   │   ├── HesabdarHamyar.sln
│   │   ├── src/
│   │   │   ├── Hesabdar.SharedKernel/            ← نوع‌های پایه + سرویس‌های مرکزی بخش ۵
│   │   │   ├── Modules/                          ← ۱۸ ماژول عمودی با الگوی پنج‌پروژه‌ای بخش ۳.۳
│   │   │   │   ├── IdentityAccess/               (Domain/Application/Contracts/Infrastructure/Presentation)
│   │   │   │   ├── FiscalCalendar/
│   │   │   │   ├── Currency/
│   │   │   │   ├── TaxRules/
│   │   │   │   ├── Parties/
│   │   │   │   ├── DocumentJournal/
│   │   │   │   ├── Treasury/
│   │   │   │   ├── PurchasingSales/
│   │   │   │   ├── Inventory/
│   │   │   │   ├── FixedAssets/
│   │   │   │   ├── Payroll/
│   │   │   │   ├── BudgetDimensions/
│   │   │   │   ├── ProductionContracting/
│   │   │   │   ├── Hospitality/
│   │   │   │   ├── SubscriptionLicensing/
│   │   │   │   ├── Reporting/
│   │   │   │   ├── Integrations/
│   │   │   │   └── AiAssistant/
│   │   │   ├── Hesabdar.Api.Host/                ← ASP.NET Core (Presentation ترکیبی)
│   │   │   └── Hesabdar.Worker.Host/             ← Worker Host (Quartz.NET — بخش ۳.۱)
│   │   └── tests/                                ← unit / integration / architecture
│   ├── frontend/
│   │   ├── apps/web/                             ← React + TypeScript + RTL + PWA در صورت تناسب (بند ۷)
│   │   └── packages/
│   │       ├── design-system/                    ← Design Tokens و کامپوننت‌ها (فاز ۳)
│   │       ├── api-client/                       ← ساخته‌شده از قراردادهای API_CONTRACTS
│   │       └── shared-utils/                     ← شامل تبدیل اعداد و تاریخ نمایشی (فقط نمایش)
│   ├── shared/                                   ← OpenAPI و قراردادهای مشترک Backend/Frontend
│   └── integrations/                             ← سورس آداپتورهای MoadianGateway/PaymentGateway/POS
├── tests/
│   ├── unit/  integration/  e2e/  security/  performance/
├── deployment/
│   ├── cloud/  on-premise/  docker/              ← اعتبارسنجی docker فقط در CI (فاز صفر)
│   └── scripts/
├── .github/workflows/                            ← ci-backend.yml، ci-frontend.yml، release.yml
├── scripts/                                      ← ابزارهای نگهداری و sync مستندات
├── README.md  PROJECT_STATUS.md  ROADMAP.md  CHANGELOG.md
└── (اسناد کنترل پروژه بند ۵۱: ARCHITECTURE، MODULE_DEPENDENCIES، API_CONTRACTS،
    DATABASE_SCHEMA، DESIGN_SYSTEM، TEST_STRATEGY، SECURITY_POLICY، DECISIONS)
```

- محل دقیق Migrationها، نام schemaها و جدول‌ها در فاز ۲ در [DATABASE_DICTIONARY.md](DATABASE_DICTIONARY.md)
  و [ERD.md](ERD.md) قطعی می‌شود (بند ۵۰: «ساختار نهایی را بر اساس معماری تأییدشده تنظیم کن»).
- قوانین Git: بند ۵۳ (Branch پایدار، Commit کوچک قابل ردیابی، تست پیش از Merge، Migration نسخه‌دار،
  نقطه بازگشت پیش از تغییرات مهم).

---

## ۹. ADRهای مرتبط

هر تصمیم معماری مهم باید در ADR ثبت شود (قانون ۱۵). دوازده ADR فاز ۲ در
[decisions/INDEX.md](decisions/INDEX.md) ایندکس شده‌اند:

| ADR | موضوع | ارتباط با این سند |
|---|---|---|
| ADR-001 | دامنه اولین تحویل = بند ۶۱ (Q02) | محدوده همین تحویل |
| ADR-002 | پشته فناوری + CI-only + **تفسیر کامل لایه‌های بند ۶** | بخش ۲، ۳، ۷ |
| ADR-003 | ۴ لایه + ماژول‌های عمودی + SharedKernel | بخش ۳ |
| ADR-004 | Multi-Tenant: shared-schema + tenant_id + RLS؛ Tenant چندشرکتی (Q05، Q06) | بخش ۲.۲؛ DEPLOYMENT |
| ADR-005 | واحد پایه پول = ریال؛ گرد کردن Half-Up (Q03، Q04) | بخش ۵ MoneyService |
| ADR-006 | مدل تقویم: فلگ OFFICIAL/ALGORITHMIC؛ ذخیره ISO؛ نمایش شمسی (Q20) | بخش ۵ DateService |
| ADR-007 | تثبیت قرارداد GridQuery v1 در فاز ۲ | بخش ۴.۱ |
| ADR-008 | آماده‌سازی مؤدیان در فاز ۲ + Outbox؛ Gateway فاز ۹ (Q14) | بخش ۶.۵ |
| ADR-009 | State Machine سند و حفاظت دفاتر قانونی | بخش ۵، ۶.۳ |
| ADR-010 | فاز ۳ با داده آزمایشی برچسب‌خورده | بخش ۷ |
| ADR-011 | CQRS خفیف، FluentValidation، Serilog+OTel، Quartz.NET، EF Core | بخش ۷ |
| ADR-012 | سه حالت Online/Degraded/Offline + Outbox برای همه خروجی‌های بیرونی | بخش ۶.۲، ۶.۵؛ DEPLOYMENT |

---

## ۱۰. معیار پذیرش فاز ۲

معیار تأیید بند ۴۹: «وابستگی‌ها، مالکیت داده‌ها و قراردادهای ارتباطی روشن باشند». عملیاتی‌سازی:

- [ ] هر یک از ۱۸ ماژول: مالک داده مشخص، schema اختصاصی، قراردادهای عمومی تعریف‌شده —
      [MODULE_DEPENDENCIES.md](MODULE_DEPENDENCIES.md) بخش ۳ و ۴.
- [ ] نمودار وابستگی ماژول‌ها **بدون چرخه** (DAG) و قواعد ارجاع فقط به Contracts — بخش ۵ همان سند.
- [ ] قراردادهای مشترک فاز ۲ (GridQuery v1، سند خودکار، State Machine سند، PaymentTransaction v1،
      Outbox، فیلدهای مؤدیان) در [API_CONTRACTS.md](API_CONTRACTS.md) تثبیت شده باشند (توافق د-۱).
- [ ] دوازده ADR با قالب استاندارد ثبت و ایندکس شده باشند — [decisions/INDEX.md](decisions/INDEX.md).
- [ ] موارد پرریسک با «پیشنهاد پیش‌فرض امن + ارجاع Qxx + برچسب نیازمند تأیید» ثبت شده و هیچ‌کدام
      خودسرانه حل نشده باشند — [OPEN_QUESTIONS.md](../OPEN_QUESTIONS.md) (دستور کنترلی: تعارض گزارش شود، حذف نشود).
- [ ] هیچ کد اجرایی در این فاز تولید نشده باشد (بند ۶۱؛ فقط اسناد طراحی).
- [ ] معماری استقرار یک‌کدبیسه برای Cloud و On-Premise مستند باشد —
      [DEPLOYMENT_ARCHITECTURE.md](DEPLOYMENT_ARCHITECTURE.md) (بندهای ۴۲–۴۴).

> وضعیت این سند «Implemented» است و معادل Tested/Verified نیست (بند ۵۸)؛ گذار وضعیت‌ها پس از
> تأیید صاحب برنامه و شواهد بررسی انجام می‌شود.
