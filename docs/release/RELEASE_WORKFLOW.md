# RELEASE_WORKFLOW — طراحی Pipeline انتشار «حسابدار همیار ERP» (طراحی آینده — بدون اجرای فعلی)

| مشخصه | مقدار |
|---|---|
| محصول | حسابدار همیار ERP |
| نوع سند | طراحی Workflow ریلیز (خروجی ممیزی مخزن ۱۴۰۵/۰۹/۱۷) |
| نسخه | 1.0 |
| وضعیت | طراحی مصوب برای مراحل آینده — **هیچ Release/Tag فعلی وجود ندارد و هیچ نسخه‌ای بدون Build موفق و تست معتبر ساخته نمی‌شود** |
| مرجع | ADR-017 (بند ۳) · قانون ۲۱ نسخه ERP · بند ۵۷ پرامپت مادر (Release Gate) |

## وضعیت فعلی (ممیزی ۱۴۰۵/۰۹/۱۷)

- GitHub Releases: **۰** · Tags: **۰** — صحیح؛ هیچ نسخه ساختگی/نمایشی ساخته نشده است.
- **Backend وجود ندارد (فاز ۴ Not Started) → تولید EXE/نصاب نهایی ERP در وضعیت فعلی امکان‌پذیر نیست.** هر ادعای EXE پیش از وجود Backend، ادعای دروغ است (قانون ۱ و ۲).
- Artifact قابل تست فعلی: `frontend-dist` (خروجی `vite build`) در هر اجرای موفق workflow `phase3-ui` — retention ۷ روز؛ فقط شاهد گیت است، **Release نیست**.
- این سند فقط طراحی است؛ پیاده‌سازی workflowهای زیر با شروع فاز ۴ (Backend) آغاز می‌شود.

## طراحی Workflowهای انتشار (فاز ۴+)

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
