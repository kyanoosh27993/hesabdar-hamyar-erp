# VISUAL_CONFIRMATION — بسته تأیید بصری فاز ۳ برای صاحب برنامه

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | بسته شواهد بصری برای تأیید صاحب برنامه (مورد ۱۰.۳ گزارش ممیزی) |
| تاریخ | ۱۴۰۵/۰۹/۱۷ |
| مخزن | `kyanoosh27993/hesabdar-hamyar-erp` |
| وضعیت تأیید بصری | **Pending — نتیجه فقط با تأیید خود صاحب برنامه اعلام می‌شود؛ ممیز و ایجنت حق تأیید جایگزین ندارند** |

> این اسناد و تصاویر فقط «شاهد برای مرور»اند؛ هیچ وضعیتی به Verified تغییر نکرده است. پس از مرور، پاسخ خود را (صفحه به صفحه یا کلی) اعلام کنید تا در PROJECT_STATUS/ROADMAP با شاهد ثبت شود.

## ۱. تصاویر — ۵ صفحه مرجع × دو تم (۱۰ تصویر)

| # | صفحه | تم روشن | تم تیره |
|---|---|---|---|
| ۱ | داشبورد | [01-dashboard-light.png](screenshots/01-dashboard-light.png) | [06-dashboard-dark.png](screenshots/06-dashboard-dark.png) |
| ۲ | فهرست اسناد حسابداری | [02-document-list-light.png](screenshots/02-document-list-light.png) | [07-document-list-dark.png](screenshots/07-document-list-dark.png) |
| ۳ | ثبت سند حسابداری | [03-journal-entry-form-light.png](screenshots/03-journal-entry-form-light.png) | [08-journal-entry-form-dark.png](screenshots/08-journal-entry-form-dark.png) |
| ۴ | گزارش سود و زیان | [04-profit-loss-light.png](screenshots/04-profit-loss-light.png) | [09-profit-loss-dark.png](screenshots/09-profit-loss-dark.png) |
| ۵ | مشاهده سند (R21 — از عملیات ردیف «مشاهده») | [05-document-view-light.png](screenshots/05-document-view-light.png) | [10-document-view-dark.png](screenshots/10-document-view-dark.png) |

همه تصاویر در همین پوشه `docs/phase3/screenshots/` هستند و در خود گیت‌هاب قابل مشاهده‌اند.

## ۲. شرایط تولید (شاهد واقعی، نه رندر دستی)

| مشخصه | مقدار |
|---|---|
| ابعاد نمایه | 1440×900 (دسکتاپ استاندارد) |
| مرورگر | Headless Chromium (agent-browser/Playwright) |
| سرویس | `npm run dev` واقعی (Vite 7) روی همین سورس کامیت جاری |
| تم روشن/تیره | کلید رسمی برنامه `localStorage.hd-theme` = `light` / `dark` (همان مکانیزم Topbar — دستکاری CSS نشده) |
| زبان/جهت | فارسی، RTL کامل (همان پیش‌فرض index.html) |
| داده | داده نمونه seed-دار با برچسب UI-Sample-Data (DEC-10) — طبق قانون، هیچ داده واقعی |
| گیت پس از تصویربرداری | `npm run gate` کامل: سبز — ۱۵۸/۱۵۸ تست در ۱۳ فایل + گارد مقدار خام + گارد Shamsi + tsc strict + build (exit 0) |

## ۳. چک‌لیست پیشنهادی مرور شما (هر صفحه × هر تم)

- خوانایی متن و کنتراست در دو تم (معیار WCAG AA — گیت ماشینی فقط ۳ صفحه داشبورد/فهرست/فرم را پوشش می‌دهد؛ دو صفحه دیگر مرور چشمی شما لازم است — F-06).
- جهت‌درستی RTL، ارقام فارسی/جدایی ارقام و تاریخ شمسی (ماتریس ارقام).
- چیدمان Sidebar/Topbar/Breadcrumb/نوار ابزار و جدول‌ها در عرض 1440.
- آیکن‌ها و برچسب‌های عملیات ردیف (kebab) در فهرست اسناد.
- نوار «داده نمونه» (UI-Sample-Data) که باید روی همه صفحات دیده شود.

## ۴. یافته مرور داخلی پیش از تصویربرداری — F-12 (اصلاح شد)

در نخستین تصویربرداری، آیکن‌های SVG بدون intrinsic size در سه بافت تا عرض کانتینر کش می‌آمدند و صفحه را می‌پوشاندند (آیکن بنر «داده نمونه» تا ۱۱۳۰px، آیکن آیتم Sidebar تا ۱۷۲px، آیکن دکمه AccountPicker تا ۸۵px) — ریشه: کلاس `hd-accpick` هیچ قاعده CSS نداشت و `hd-icon` اندازه پیش‌فرض سراسری نداشت. اصلاح حداقلی توکن‌محور (بدون قابلیت جدید): اندازه صریح `.hd-sample-banner__icon` و `.hd-sidebar__item-icon` در `shell.css` + قواعد فیلدی `.hd-accpick__*` مطابق الگوی `.hd-input` در `ui.css`. گیت کامل پس از اصلاح سبز ماند (۱۵۸/۱۵۸) و اسکن هر ۴ مسیر ناوبری صفر آیکن بزرگ نشان داد؛ تصاویر بالا پس از اصلاح گرفته شده‌اند.

> تصمیم‌های بازِ مرتبط: تأیید بصری این بسته (۱۰.۳) و گام اصلاحی F-06/F-08 همچنان در انتظار پاسخ شماست (بخش ۱۰ گزارش ممیزی).
