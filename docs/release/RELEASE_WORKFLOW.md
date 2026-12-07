# RELEASE_WORKFLOW — Pipeline انتشار «حسابدار همیار ERP» (الگوی مصوب + اجرای ماشینی فعال)

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | طراحی Workflow ریلیز (خروجی ممیزی مخزن ۱۴۰۵/۰۹/۱۷) — به‌روزشده با فعال‌سازی ریلیز خودکار سورس |
| نسخه | 1.2 |
| وضعیت | بخش ۳ (ریلیز سورس کامل) از ۱۴۰۵/۰۹/۱۶ **ماشینی و فعال است** (`release-source.yml`)؛ بخش‌های ۱ و ۲ (EXE/Backend) همچنان طراحی آینده — هیچ نسخه‌ای بدون Build موفق و تست معتبر ساخته نمی‌شود |
| مرجع | ADR-017 (بند ۳) · قانون ۲۱ نسخه ERP · بند ۵۷ پرامپت مادر (Release Gate) |

## وضعیت فعلی (۱۴۰۵/۰۹/۱۶ — به‌روزشده)

- GitHub Releases منتشرشده: **v0.3.1** (دستی، دستور صاحب برنامه — بسته ZIP سورس فاز ۳) و از این نقطه به بعد **خودکار**.
- **ریلیز خودکار فعال:** workflow `release-source.yml` با هر push به main بررسی می‌کند که آیا تگ `v<نسخه package.json>` منتشر شده است؛ اگر نباشد: تگ از همان commit ساخته می‌شود، `git archive` سورس کامل ZIP می‌شود، **گیت اسکن توکن** اجرا می‌شود و GitHub Release با یادداشت‌های اتوکشیده از CHANGELOG منتشر می‌شود — قاعده «در پایان هر گام آرشیو نسخه‌دار جدید» دیگر به حافظه اجراکننده واگذار نیست و ماشینی اعمال می‌شود (پاسخ به تخلف گزارش‌شده صاحب برنامه در ۱۴۰۵/۰۹/۱۶: سه گام ۰.۴.۰/۰.۵.۰/۰.۵.۱ بدون ریلیز مانده بود و کاربر اطلاعات قدیمی v0.3.1 را در صفحه Releases می‌دید).
- **Backend وجود ندارد (فاز ۴ Not Started) → تولید EXE/نصاب نهایی ERP در وضعیت فعلی امکان‌پذیر نیست.** هر ادعای EXE پیش از وجود Backend، ادعای دروغ است (قانون ۱ و ۲). هر Release فعلی «آرشیو سورس» است، نه Release محصول.
- Artifact قابل تست فعلی: `frontend-dist` (خروجی `vite build`) در هر اجرای موفق workflow `phase3-ui` — retention ۷ روز؛ فقط شاهد گیت است، **Release نیست**.
- توضیح About مخزن در همان workflow با نسخه جاری هم‌گام می‌شود تا اطلاعات قدیمی در صفحه مخزن نمایش داده نشود.

## طراحی Workflowهای انتشار (فاز ۴+)

### 0. `release-source.yml` — ریلیز خودکار سورس کامل (فعال — از ۱۴۰۵/۰۹/۱۶)
- تریگر: هر push به main (+ اجرای دستی).
- منطق: تگ `vX.Y.Z` (نسخه `frontend/package.json`) موجود است → هیچ کاری نمی‌کند؛ نیست → تگ از همان commit، ZIP از `git archive --prefix=hesabdar-hamyar-erp-X.Y.Z/`، گیت اسکن توکن (`scripts/scan_source_tokens.py`)، یادداشت از `scripts/build_release_notes.py` (تمام بخش‌های CHANGELOG پس از تگ قبلی) و انتشار Release با پیوست ZIP + هم‌گام‌سازی About مخزن.
- گیت‌ها: صفر نشانه واقعی در بسته؛ ورودی CHANGELOG `[X.Y.Z]` موجود (قرارداد صریح اسکریپت یادداشت)؛ تگ منتشرشده هرگز جابجا/حذف نمی‌شود.
- اسکریپت‌های پشتیبان: `scripts/make_source_zip.sh`، `scripts/scan_source_tokens.py`، `scripts/build_release_notes.py`.

### 1. `release-frontend.yml` — Artifact قابل تست Frontend (از فاز ۴)
- تریگر: تگ `v*` یا دستی.
- گیت‌ها: `npm run gate` کامل (توکن‌ها + دو گارد + ۱۵۸+ تست + tsc strict + build) — سبز یا قطع انتشار.
- خروجی: `dist` به‌صورت Artifact نسخه‌دار (`frontend-vX.Y.Z.zip`) + `hesabdar-erp-source-vX.Y.Z.zip` از `git archive` همان تگ (قانون ۲۱).

### 2. `release-backend.yml` — پس از وجود Backend (فاز ۴+)
- تریگر: تگ `v*`.
- گیت‌ها: `dotnet test` روی PostgreSQL واقعی (CI service) سبز + مهاجرت EF Core روی بانک خالی و بانک نمونه سبز + اسکن پارامتری‌بودن SQL.
- خروجی: ایمیج Docker نسخه‌دار (`ghcr.io/kyanoosh27993/hesabdar-erp-api:X.Y.Z`) + Artifact انتشار On-Premise.
- **تا تکمیل این گیت‌ها، هیچ EXE/Installer «نهایی ERP» تولید یا عرضه نمی‌شود.**

### 3. `github-release.yml` — ساخت GitHub Release رسمی (از اولین تگ واقعی)
- تریگر: پس از سبز بودن workflowهای ۱ و ۲ روی همان تگ.
- محتوا: تگ `vX.Y.Z` + یادداشت‌های اتوکشیده از `CHANGELOG.md` + پیوست‌ها: سورس زیپ‌شده + Artifactهای سبزشده.
- ممنوعیت: Release با ورودی قرمز، Artifact جعلی/نمایشی، یا نسخه‌ای که در CHANGELOG ثبت نشده.

## چک‌لیست گیت ریلیز (بند ۵۷ — خلاصه الزامات قبل از هر تگ)

1. `npm run gate` سبز (Frontend) و تست‌های Backend سبز روی PostgreSQL واقعی.
2. گارد `status-sync` سبز — README/PROJECT_STATUS/CHANGELOG/package.json هم‌گام.
3. ورودی `[X.Y.Z]` در CHANGELOG با شمار تست سبز ثبت شده باشد.
4. شاهد CI (شناسه run موفق) در PROJECT_STATUS ثبت شده باشد.
5. تگ فقط از commit سبز؛ حذف/جابجایی تگ منتشرشده ممنوع.
