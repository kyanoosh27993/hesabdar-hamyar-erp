# حسابدار همیار ERP — Frontend فاز ۳

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| فاز | ۳ — طراحی UI/UX و Design System (پیاده‌سازی) |
| پشته | Vite 7 + React 19 + TypeScript strict + TanStack Table/Virtual/Query + react-hook-form + zod + Zustand + CSS Variables توکن‌محور — ADR-013 |
| وضعیت | Implemented/Tested (مود client با داده نمونه برچسب‌دار UI-Sample-Data) — منطق مالی واقعی Pending تا فاز ۵ |

> **هشدار صادقانه (قانون ۱ و ۲ RULES):** همه داده‌ها در این فاز «نمونه» هستند و هر صفحه نوار
> برچسب `UI-Sample-Data` دارد. هیچ قابلیت این فاز «قابلیت نهایی» نیست؛ ثبت مالی، تراز سروری،
> قطعی، دفاتر و بستن سال در فاز ۵ می‌آیند.

## اجرا

```bash
cd frontend
npm install       # یا npm ci
npm run dev       # اجرای توسعه
npm run gate      # گیت کامل: tokens → guard:raw → guard:shamsi → vitest → tsc → build
npm test          # ۱۵۸+ تست (واحد/یکپارچگی/دسترس‌پذیری)
npm run build     # خروجی production در dist/
```

## ساختار

- `tokens/tokens.json` — منبع حقیقت توکن‌ها (بند ۳۰ عیناً)؛ CSS تولیدی با `npm run tokens`
- `src/styles/` — fonts (Vazirmatn آفلاین ADR-014) + base (کلاس‌های گلس/مات/isolate) + tokens تولیدی
- `src/lib/` — GridQuery v1 (engine + آداپتور async)، سرویس مرکزی تقویم شمسی، ماتریس ارقام/مبلغ، داده نمونه seed-دار
- `src/components/data-grid/` — Universal Data Grid (بند ۳۵): سورت سه‌حالته، ۱۰ عملگر، مجوزمحوری ردیف، تنظیمات، Virtual Scrolling، CSV/چاپ
- `src/components/` + `src/app/` — AppShell/Sidebar/Topbar/Modal/Tooltip/Popover/Notification (RTL، گلس طبق ماتریس بخش ۴)
- `src/pages/` — چهار صفحه مرجع بند ۳۸ + «مشاهده سند» (R21)
- `scripts/` — build-tokens + دو گارد (مقدار خام، Shamsi-only) — بخشی از گیت CI

## گیت‌های ماشینی (فاز ۳)

1. توکن‌ها عیناً بند ۳۰ (`tokens.test.ts` — گیت ۱ DESIGN_SYSTEM)
2. کنتراست WCAG 2.1 AA شامل بدترین حالت پشت شیشه (`contrast.test.ts` — گیت ۴)
3. گارد مقدار خام و گارد Shamsi (قاعده مصرف توکن + ADR-015)
4. بودجه عملکرد Grid: ۵۰۰۰ ردیف ≤ ۲۵۰ms (`engine.test.ts` — ADR-013)
5. سنجه کیبورد-only ثبت سند ۳ ردیفی (`keyboard-metric.test.tsx`)
6. axe-core در دو تم — صفر violation critical/serious (`a11y-bidi.test.tsx`)

CI: `.github/workflows/phase3-ui.yml` — همه گیت‌ها روی هر push به main اجرا می‌شوند (قانون ۱۲: گذار وضعیت فقط با شناسه اجرای معتبر).
