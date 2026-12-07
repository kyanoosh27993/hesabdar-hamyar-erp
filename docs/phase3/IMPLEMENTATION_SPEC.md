# SPEC پیاده‌سازی لایه UI فاز ۳ — حسابدار همیار ERP

| مشخصه | مقدار |
|---|---|
| مخاطب | ایجنت پیاده‌ساز لایه UI (فاز ۳) |
| مبنای الزام | [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md) + [PHASE3_PLAN.md](PHASE3_PLAN.md) بخش ۴-۹ + [API_CONTRACTS.md بخش ۳](../phase2/API_CONTRACTS.md) + [ADR-013/015](../phase2/decisions/) |
| وضعیت هسته قراردادی | کامیت‌شده و سبز: توکن‌ها، ژنراتور، گاردها، GridQuery، تقویم، ارقام/مبلغ، داده نمونه، ۱۱۲ تست |
| قاعده طلایی | **هیچ مقدار استایل خام**؛ فقط توکن‌های `--hd-*`. هیچ تاریخ میلادی نمایشی. همه داده‌ها برچسب `UI-Sample-Data`. هیچ قابلیتی «نهایی» اعلام نمی‌شود |

---

## ۱. دارایی‌های موجود (بازسازی ممنوع — فقط مصرف)

مسیرها نسبت به `frontend/`:

| دارایی | صادرات کلیدی |
|---|---|
| `tokens/tokens.json` | منبع حقیقت — فقط با ژنراتور مصرف می‌شود |
| `src/styles/tokens.css` (تولیدی) | متغیرهای `--hd-*`؛ دو تم؛ `data-effects="reduced"`؛ `data-density` |
| `src/styles/base.css` | کلاس‌های `hd-glass`، `hd-glass-strong`، `hd-surface-table`، `hd-surface-table-header`، `hd-tabular`، `hd-isolate`، `hd-flip-rtl`، `hd-visually-hidden`، `hd-skeleton`، قواعد چاپ |
| `src/styles/fonts.css` | @font-face Vazirmatn — import آن قبل از base.css |
| `src/lib/digits.ts` | `toFaDigits, toEnDigits, groupFa, percentFa` |
| `src/lib/money.ts` | `displayMoney(rial,unit), moneyFa, parseMoneyInput, roundHalfUp, MoneyUnit` |
| `src/lib/iso/iso.ts` | `isValidIso, todayIso, compareIso, addDaysIso, isoWeekDaySundayBased` |
| `src/lib/calendar/jalali.ts` | هسته تبدیل (مستند گارد Shamsi) |
| `src/lib/calendar/service.ts` | `formatJalali(iso)→'۱۴۰۵/۰۹/۱۶', formatJalaliLong, monthMatrix(jy,jm), weekDayIndex, toJalali, toIso, JALALI_MONTHS, WEEK_DAYS, isSampleHoliday` |
| `src/lib/gridquery/types.ts` | `GridQueryRequest/Response, GridSortKey, GridFilter, GridRowAction, GridQueryError` |
| `src/lib/gridquery/engine.ts` | `executeGridQuery(rows, req, opts?)` — اعتبارسازی مرزهای قرارداد داخلی است |
| `src/lib/gridquery/actions.ts` | `STATUS_RULES, computeRowActions(status, perms, {preLedger}), SAMPLE_USER_PERMISSIONS, DocStatus` |
| `src/lib/labels.ts` | `PRODUCT_NAME, SAMPLE_DATA_LABEL, SAMPLE_DATA_NOTE, DOC_STATUS_LABEL, DOC_TYPE_LABEL, ACTION_LABEL, NAV_ITEMS, MODULE_TITLE, NON_DIRECTIONAL_ACTIONS` |
| `src/lib/sample/generate.ts` | `generateSampleDocs(5000), computeSampleDocActions, SAMPLE_ACCOUNTS, SAMPLE_TAFSILI, SAMPLE_COST_CENTERS, SAMPLE_PROJECTS, JournalRowSample, getSampleJournalRows(docId), getSampleDocHistory, getSamplePnl(), PnlModel, DocListRow` |

## ۲. معماری فایل‌های موردساخت (فقط این لیست؛ فایل اضافه اگر ضروری با توضیح)

```
src/main.tsx                        — entry: import fonts.css, tokens.css, base.css; ThemeProvider + App
src/App.tsx                         — QueryClientProvider + AppShell + ناوبری داخلی (بدون router خارجی)
src/theme/ThemeProvider.tsx         — store Zustand: theme/effects/density؛ data-theme/effects/density روی <html>؛ ذخیره localStorage (hd-theme/hd-effects-reduced/hd-density)؛ prefers-color-scheme فقط در مقدار اولیه (اسکریپت ضد FOUC در index.html موجود است)
src/theme/theme.css                 — استایل ThemeProvider/Switch تم (توکن‌محور)
src/store/session.ts                — Zustand: ناوبری فعال (NavId)، حالت Sidebar، نقش نمونه، واحد پول نمایشی (rial پیش‌فرض)، میزبان Toast
src/app/AppShell.tsx                — چیدمان بند ۳۳: Topbar بالای همه؛ Right Sidebar (سمت راست) + Workspace
src/app/Workspace.tsx               — Breadcrumb + PageHeader + Toolbar (گلس Strong) + MainContent
src/components/Sidebar.tsx          — Strong؛ باز/بسته، حالت آیکن، زیرمنو، ماژول فعال، پین، رندر فقط با مجوز
src/components/Topbar.tsx           — Strong؛ اقلام بند ۳۳ (شرکت/شعبه/سال مالی با برچسب نمونه، جستجوی سراسری UI، اعلان‌ها، تغییر تم، راهنما، پروفایل، خروج امن)
src/components/HelpDialog.tsx       — Shortcut Map بخش ۱۰ DESIGN_SYSTEM
src/components/ui/*.tsx             — Button(3 اندازه؛ sm=var(--hd-button-height-sm))، Input، Select، Checkbox، Switch، Badge/چیپ وضعیت (نقطه رنگی + متن اصلی + bg-secondary)، Skeleton، EmptyState، Tooltip (portal dir=rtl، پله tooltip)، Popover/Dropdown (portal، پله popover)، Modal (Strong + focus-trap + Esc + بازگشت فوکوس + aria-modal)، NotificationHost/Toast (پله notification، aria-live) + ui.css واحد توکن‌محور
src/components/SampleDataBanner.tsx — نوار ثابت برچسب داده نمونه (SAMPLE_DATA_NOTE)
src/components/charts/Charts.tsx    — SVG توکن‌محور: LineChart، BarChart، DonutChart؛ ارقام فارسی + tabular-nums؛ role="img" + aria-label فارسی؛ HDSVG comment برای هر خط هندسه
src/components/data-grid/DataGrid.tsx     — جدول عمومی (شرح پایین)
src/components/data-grid/grid.css         — استایل Grid (بدنه مات hd-surface-table، هدر مات کامل، sticky پله z)
src/components/data-grid/gridQueryAdapter.ts — آداپتور async: fetchGrid(req) → Promise<Response> با setTimeout(0) روی executeGridQuery + computeActions قابل تزریق؛ ذخیره تنظیمات GridSettingsAdapter (localStorage برچسب‌دار؛ قرارداد endpoint فاز ۴)
src/components/ShamsiDateField.tsx  — input فرمت ۱۴۰۵/۰۹/۱۶ (نمایش فارسی، مقدار ISO)، popover تقویم (monthMatrix، شنبه‌محور، ناوبری کیبورد، تعطیلات نمونه با رنگ، دکمه «امروز»)
src/components/AccountPicker.tsx    — انتخابگر درختی کدینگ از SAMPLE_ACCOUNTS (سطح‌ها با توگی، فقط postable قابل انتخاب)، جستجوی زنده، popover Standard، ناوبری کیبورد
src/pages/DashboardPage.tsx         — گام ۷ بند ۶۲
src/pages/DocumentListPage.tsx      — گام ۸
src/pages/JournalEntryFormPage.tsx  — گام ۹
src/pages/ProfitLossPage.tsx        — گام ۱۰
src/pages/DocumentViewPage.tsx      — پیشنهاد R21 (فقط‌خواندنی)
src/pages/pages.css                 — استایل صفحات (توکن‌محور)
src/test/ui/*.test.tsx              — تست‌های بخش ۶ این SPEC
.github/workflows/phase3-ui.yml     — CI (در ریشه مخزن)
frontend/README.md                  — راهنمای اجرا/تست + وضعیت فاز ۳
```

## ۳. DataGrid — قرارداد دقیق (مهم‌ترین جزء؛ بند ۳۵ + GridQuery v1)

- داده از `gridQueryAdapter` می‌آید (`fetchGrid(request)` async) — کامپوننت هرگز مستقیم `executeGridQuery` صدا نمی‌زند تا جایگزینی سرور فاز ۴ بدون تغییر باشد. state سرور با TanStack Query.
- ستون‌ها: تعریف `GridColumn {id,label,widthPx?,numeric?,sortable?,filterable?,render?}`؛ رندر عددی: `hd-tabular` + `groupFa` + isolate برای کدها/شماره‌ها (`hd-isolate` با `bdi`)؛ تاریخ: `formatJalali`.
- مرتب‌سازی: کلیک هدر = asc → desc → حذف؛ نشانگر (▲/▼ + ترتیب) روی ستون فعال؛ درخواست فقط یک کلید sort می‌فرستد (پیاده‌سازی UI تک‌ستونی از فاز ۳؛ قرارداد کامل در تایپ‌ها موجود — تعارض ۸).
- فیلتر ستونی: هر ستون filterable → popover با انتخاب عملگر از ۱۰ عملگر (برچسب فارسی: شامل/مساوی/مخالف/شروع با/پایان با/بزرگ‌تر/کوچک‌تر/بین/خالی/غیرخالی) + ورودی مقدار (عددی→parse، تاریخ→ShamsiDateField که ISO می‌فرستد)؛ نمایش چیپ فیلتر فعال با حذف.
- جستجوی سریع سراسری → `search`.
- عملیات ردیف: kebab-menu از `actions[ردیف]` پاسخ؛ آیتم با `ACTION_LABEL` + Tooltip؛ کلیک operation → رویداد `onRowAction(id, action)`.
- انتخاب چند + نوار عملیات گروهی (چاپ/تاریخچه — عملیات مشترک مجاز).
- صفحه‌بندی: اندازه‌های ۱۰/۲۵/۵۰/۱۰۰؛ شمارنده «نمایش ۱-۵۰ از ۲٬۵۴۳» با ارقام فارسی؛ دکمه‌های RTL.
- زیرجمع `totals` پاسخ نوار بالای Grid (ریال/تومان مطابق واحد session).
- تنظیمات ستون: پنل نمایش/مخفی + جابه‌جایی ترتیب (دکمه‌های کیبوردی) + عرض (ورودی عددی کوچک)؛ ذخیره با GridSettingsAdapter.
- فیلترهای ذخیره‌شده: ذخیره/اعمال/حذف با نام فارسی.
- Virtual Scrolling: TanStack Virtual؛ روی ۵۰۰۰ ردیف فقط پنجره‌ی قابل‌مشاهده در DOM.
- حالت‌ها: Skeleton بارگذاری، EmptyState (فارسی + کنش «پاک‌کردن فیلترها»)، خطا (پیام + retry).
- خروجی: CSV (UTF-8 BOM؛ ستون تاریخ ISO قابل‌پردازش + ستون نمایش شمسی — Q11؛ اعداد لاتین خام) با آداپتور export؛ دکمه «چاپ/پیش‌نمایش» → window.print با قواعد چاپ base.css؛ **PDF فارسی سرورسمت در فاز ۴+ است — هیچ دکمه‌ای ادعای PDF نمی‌کند.**
- برچسب UI-Sample-Data روی Toolbar صفحه فهرست.

## ۴. صفحات مرجع — الزامات اختصاصی

1. **DashboardPage:** کارت‌های KPI (مانده بانک و صندوق، درآمد دوره، هزینه دوره، سود و زیان، تعداد اسناد، اسناد موقت، در انتظار تأیید، مطالبات، بدهی‌ها، بودجه و عملکرد) با گلس Strong + `moneyFa` + metric؛ نمودارها از `getSamplePnl()`؛ حالت خالی طراحی‌شده (سوییچ demo در Toolbar).
2. **DocumentListPage:** Grid روی `generateSampleDocs()`؛ ستون‌ها: شماره (isolate لاتین)، تاریخ (شمسی)، نوع، شرح، وضعیت (نقطه رنگی نگاشت `statusMapping` + حاشیه راست ردیف با همان رنگ + متن برچسب)، بدهکار، بستانکار؛ عملیات ردیف از `computeSampleDocActions`؛ عمل «مشاهده» → DocumentViewPage.
3. **JournalEntryFormPage:** سربرگ (شماره نمونه isolate + کپی، ShamsiDateField، سال مالی نمونه، نوع سند Select، شرح، وضعیت Badge، ثبت‌کننده)؛ جدول ردیف‌ها (AccountPicker، تفصیلی Select، مرکز هزینه، پروژه، بدهکار، بستانکار با parseMoneyInput/displayMoney)؛ نوار زنده جمع بدهکار/بستانکار/اختلاف/وضعیت تراز (تراز = اختلاف صفر)؛ میان‌برها: Enter (ردیف/سلول بعد)، Alt+N (ردیف جدید + فوکوس حساب)، Ctrl+D (کپی ردیف)، Ctrl+S (ذخیره موقت → Toast «پیش‌نویس»)، Ctrl+Enter (دیالوگ دومرحله‌ای قطعی: مرحله ۱ خلاصه جمع‌ها — مرحله ۲ تأیید صریح؛ فقط‌UI)؛ اعتبارسنجی zod با حالت خطای فیلد (aria-invalid + aria-describedby + متن خطا)؛ دکمه پیش‌نمایش چاپ.
4. **ProfitLossPage:** فیلتر دوره (دو ShamsiDateField + انتخاب ماه شمسی)؛ جدول سلسله‌مراتبی درآمد/بهای تمام‌شده/هزینه/سود با جمع‌ها؛ سورت ستون‌ها + جستجوی عنوان + جمع ستون‌های عددی (معادل قانون ۵ RULES)؛ چیدمان چاپ‌پذیر؛ حالت‌های خالی/بارگذاری/خطا.
5. **DocumentViewPage:** فقط‌خواندنی؛ نوار وضعیت State Machine + سربرگ + جدول ردیف‌ها (from getSampleJournalRows) + تاریخچه (getSampleDocHistory) + پیوست‌ها (EmptyState نمونه) + عملیات مجاز وضعیت (غیرفعال با Tooltip دلیل).

همه صفحات: داخل AppShell، Breadcrumb «حسابدار همیار ERP / ماژول»، SampleDataBanner، عنوان PageHeader، Toolbar Strong.

## ۵. تست‌های UI الزامی (`src/test/ui/`)

| فایل | پوشش |
|---|---|
| theme.test.tsx | سوییچ تم لحظه‌ای (data-theme عوض می‌شود بدون رفرش)، ذخیره/بازیابی localStorage، حالت کاهش (data-effects)، density |
| shell.test.tsx | AppShell RTL؛ آیتم Sidebar فقط با مجوز؛ Toolbar؛ breadcrumb؛ Toggle آیکن |
| grid.test.tsx | سورت سه‌حالته + نشانگر؛ فیلتر contains/between/empty؛ چیپ فیلتر؛ صفحه‌بندی + شمارنده؛ kebab عملیات مجوزمحور (قفل بدون ویرایش)؛ انتخاب چند + نوار گروهی؛ زیرجمع totals؛ Virtual: تعداد نود ردیف DOM ≪ 5000 |
| grid-engine-adapter.test.tsx | آداپتور: fetchGrid async همان Response قرارداد؛ تنظیمات Grid ذخیره/بازیابی |
| shamsi-date.test.tsx | تایپ «۱۴۰۵/۰۹/۱۶»؛ popover تقویم؛ شنبه‌محور؛ انتخاب تاریخ → مقدار ISO صحیح؛ نرمال‌سازی ارقام |
| form.test.tsx | Alt+N ردیف جدید؛ Ctrl+D کپی؛ Ctrl+S Toast پیش‌نویس؛ Ctrl+Enter دیالوگ دومرحله‌ای کامل؛ جمع/اختلاف زنده؛ خطای فیلد |
| keyboard-metric.test.tsx | سنجه «ثبت سند ۳ ردیفی کاملاً کیبوردی»: کل سناریو با user-event بدون موس سبز شود؛ زمان اجرا و تعداد تعامل در خروجی ثبت شود (متغیر env ثبت، نه ادعای واقعی ۶۰s) |
| a11y.test.tsx | axe-core روی Dashboard/Grid/فرم در دو تم: صفر violation critical/serious |
| bidi.test.tsx | شماره سند داخل `bdi` isolate؛ ارقام فارسی گروه‌بندی؛ تاریخ شمسی قالب یکنواخت |

قواعد تست: RTL Testing Library؛ بدون snapshot تصویری (jsdom) — ادعاهای دو تم فقط روی attribute/CSS متغیرها؛ هر تست ساختار تمیز (cleanup خودکار).

## ۶. قواعد سخت (شکست = بازنویسی)

1. فقط مقدار از توکن `--hd-*`؛ گارد `npm run guard:raw` (خطای ≥2px، هگز، rgb/hsl، left/right فیزیکی، z-index خام) باید سبز بماند. هندسه SVG چارت فقط با کامنت `/* HDSVG */` در همان خط.
2. گارد `npm run guard:shamsi` سبز بماند — فرمت میلادی نمایشی ممنوع؛ ISO فقط در `lib/iso` و آداپتور export.
3. هر Tooltip/Popover/Modal/Toast به portal منتقل می‌شود و `dir="rtl"` حمل می‌کند.
4. آیکن‌های جهت‌دار فقط با `hd-flip-rtl` آینه شوند؛ عملیات‌ها (`NON_DIRECTIONAL_ACTIONS`) هرگز.
5. هیچ `alert/confirm/prompt` مرورگر؛ همه دیالوگ‌ها Modal خود پروژه.
6. هیچ وابستگی جدیدی به package.json اضافه نشود (فهرست فعلی کافی است). نصب دوباره لازم نیست.
7. هیچ فایل خارج از مسیرهای بخش ۲ و هیچ دستکاری تست‌های موجود (`src/lib/__tests__`، `src/lib/gridquery/__tests__`، `src/lib/calendar/__tests__`).
8. متن‌های فارسی روان و فنی؛ اعداد فارسی نمایشی؛ هیچ لحن نمایشی/ادعای قابلیت نهایی.
9. z-index فقط از پله‌های `--hd-z-*`.
10. focus-visible روی همه اجزای تعاملی؛ focus-trap واقعی در Modal؛ aria-label فارسی برای آیکن‌ها.

## ۷. تعریف اتمام (DoD)

1. `npm run gate` در `frontend/` **کامل سبز**: tokens → guard:raw → guard:shamsi → vitest (همه تست‌ها، قدیمی و جدید) → tsc -b → vite build.
2. بودجه عملکرد: تست ۵۰۰۰ ردیف ≤ ۲۵۰ms سبز بماند (نباید دستکاری شود).
3. `npm run dev` بدون خطای کنسول بالا می‌آید (بدون نیاز به اعمال — فقط build کافی است؛ dev اجرا نشود چون سرور پس‌زمینه مجاز نیست).
4. گزارش نهایی ایجنت: فهرست فایل‌های ساخته‌شده، خروجی نهایی gate (تعداد تست‌ها)، هر انحراف آگاهانه از SPEC با دلیل.
5. **هیچ commit/push توسط ایجنت انجام نشود** — فقط فایل‌ها.

## ۸. ریسک‌های شناخته‌شده (راهکار اجباری)

- P3-R1: بدنه Grid بدون blur/backdrop — فقط `hd-surface-table` (آلفا 0.94/0.95)؛ Strong فقط Sidebar/Topbar/Modal/کارت/Toolbar.
- P3-R3: portal ها dir=rtl را حمل می‌کنند (تست bidi).
- P3-R4: مقدار خام در هر فایل جدید → گارد می‌گیرد؛ قبل از پایان، gate اجرا و رفع کنید.
- jsdom: backdrop-filter/blur محاسبه نمی‌شود — تست‌ها attribute/class محور باشند نه استایل محاسبه‌شده.
- TanStack Virtual در jsdom بدون اندازه واقعی — برای تست virtual از اندازه‌های mock (стаб resize در setup موجود) و ارزیابی تعداد نود استفاده کنید.
