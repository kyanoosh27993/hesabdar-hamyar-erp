# CHANGELOG — حسابدار همیار ERP

تمام تغییرات قابل مشاهده این محصول در این فایل ثبت می‌شود.
قالب بر پایه Keep a Changelog؛ نسخه‌گذاری SemVer.

## [0.3.1] — ۱۴۰۵/۰۹/۱۷ — ممیزی کامل مخزن (بدون تغییر کد محصول)

### Added
- ممیزی مستقل مخزن بر اساس دستور صاحب برنامه: امنیت، هم‌گامی اسناد، ERP-ize قوانین، شواهد CI، Release و درصد پیشرفت واقعی — گزارش: `docs/reports/REPO_AUDIT.md`.
- بسته تأیید بصری فاز ۳ برای صاحب برنامه: ۱۰ اسکرین‌شات واقعی (۵ صفحه مرجع × دو تم روشن/تیره، 1440×900، Headless Chromium روی `npm run dev` واقعی) در `docs/phase3/screenshots/` + سند `docs/phase3/VISUAL_CONFIRMATION.md` — تأیید نهایی همچنان Pending صاحب برنامه.
- ADR-016 (حل Q01): اصول ۲۲گانه RULES الزامی + ERP-ize گاردهای فنی به معادل C#/React/PostgreSQL — ضمیمه A در `docs/RULES.md` نسخه 2.0.
- ADR-017 (حل Q17): الگوی هم‌گامی مستندات/انتشار این مخزن + گارد ماشینی `scripts/check_status_sync.py` و workflow جدید `.github/workflows/status-sync.yml`.
- طراحی Workflow ریلیز آینده: `docs/release/RELEASE_WORKFLOW.md` (بدون هیچ Release ساختگی؛ تا وجود Backend تولید EXE ممکن نیست).
- ضمیمه اصلی صاحب برنامه «دستور کنترلی اجرای پروژه — پرامپت شروع ساخت برنامه» به مخزن افزوده شد: `docs/attachments/` + ثبت در رجیستری `docs/INDEX.md` و جدول اسناد کلیدی README (دستور صاحب برنامه: گنجایش همه ضمائم و ارجاعات در بسته سورس).
- آرشیو کامل سورس پروژه (دستور صاحب برنامه): `hesabdar-erp-source-v0.3.1.zip` از `git archive` روی تگ `v0.3.1` — انتشار به‌صورت Release عمومی گیت‌هاب شامل سورس فاز ۳، همه اسناد (قوانین/پلن‌ها/فازها/ADR/ممیزی)، ۱۰ اسکرین‌شات دو تم و ضمیمه پرامپت مادر؛ بدون `.git`/`node_modules`/`dist` و بدون هرگونه فایل حاوی توکن.

### Changed
- تغییر نام مخزن از `-ERP` به `hesabdar-hamyar-erp` با تأیید صاحب برنامه (مورد ۱۰.۱ گزارش ممیزی) + هم‌گام‌سازی همه ارجاع‌ها و توضیح About با نسخه 0.3.1.
- README هم‌گام با وضعیت واقعی (0.1.0 → 0.3.1؛ بلوک ERP-STATUS با گارد) — رفع ایراد ممیزی.
- `docs/RULES.md` نسخه 2.0: قوانین ۱۳-۲۲ معادل ERP گرفتند (Flutter/Dart/JSH/inventory_moves/ESC-POS/pubspec → C#/React/TypeScript/PostgreSQL؛ اصول بدون حذف).
- Q01 و Q17 از `docs/OPEN_QUESTIONS.md` حذف و در ADR ثبت شدند (۱۸ تصمیم باز).
- حذف `frontend/tsconfig.tsbuildinfo` از گیت (Artifact بیلد) و افزودن `*.tsbuildinfo` به gitignore.
- شناسه‌های CI اسناد با اجرای واقعی تطبیق داده شد: run `47752387087` و run `47752576202` هر دو success؛ گیت محلی: ۱۵۸ تست سبز در ۱۳ فایل + build سبز.
- تصمیم صاحب برنامه ثبت شد: مخزن تا پایان انجام پروژه **Public می‌ماند** (بند ۱۰.۲ گزارش ممیزی).

### Fixed
- **F-12:** آیکن‌های SVG بدون intrinsic size در ۳ بافت (بنر «داده نمونه» تا ۱۱۳۰px، آیتم Sidebar تا ۱۷۲px، دکمه AccountPicker تا ۸۵px؛ کلاس `hd-accpick` هیچ قاعده CSS نداشت) — کشف از طریق تصویربرداری واقعی؛ اصلاح توکن‌محور در `shell.css` (اندازه صریح `.hd-sample-banner__icon` و `.hd-sidebar__item-icon`) و `ui.css` (قواعد فیلدی `.hd-accpick__*` مطابق الگوی `.hd-input`)؛ گیت کامل پس از اصلاح سبز (۱۵۸/۱۵۸ + گاردها + build، exit 0) و اسکن ۴ مسیر ناوبری: صفر آیکن بزرگ.

## [0.3.0] — ۱۴۰۵/۰۹/۱۷ — فاز سه: پیاده‌سازی UI/UX و Design System

### Added
- ADR-013 (پشته Frontend + بودجه عملکرد Grid)، ADR-014 (فونت آفلاین Vazirmatn — Q18)، ADR-015 (بسته سیاست‌های فاز ۳) + رجیستری مرکزی `docs/DECISIONS.md` (بند ۵۱).
- هسته قراردادی Frontend: توکن سه‌لایه عیناً بند ۳۰ + ژنراتور CSS Variables، موتور GridQuery v1، سرویس مرکزی تقویم شمسی، ماتریس ارقام/مبلغ، داده نمونه seed-دار — `frontend/`.
- لایه UI کامل: AppShell RTL (Topbar/Sidebar/Workspace)، Theme دوگانه با حالت کاهش، Universal Data Grid (بند ۳۵: سورت سه‌حالته، ۱۰ عملگر، مجوزمحوری ردیف، تنظیمات و فیلترهای ذخیره‌شده، Virtual Scrolling، CSV/چاپ)، ShamsiDateField، AccountPicker درختی، چهار صفحه مرجع بند ۳۸ + «مشاهده سند» (R21)، میزبان اعلان و دیالوگ‌ها با focus-trap.
- گیت‌های ماشینی: گارد مقدار خام، گارد Shamsi-only (ADR-015)، گیت کنتراست WCAG 2.1 AA با بدترین حالت پشت شیشه، بودجه عملکرد ۵۰۰۰ ردیف ≤ ۲۵۰ms (ADR-013)، سنجه کیبورد-only، axe-core دو تم.
- CI: `.github/workflows/phase3-ui.yml` + فونت‌های woff2/OFL در مخزن + سند SPEC پیاده‌سازی `docs/phase3/IMPLEMENTATION_SPEC.md` + گزارش پایان فاز `docs/reports/PHASE3_REPORT.md`.

### Changed
- DESIGN_SYSTEM و PHASE3_PLAN: وضعیت پیاده‌سازی گام‌های ۱۰گانه بند ۶۲ به‌روز شد (ماشینی = Tested، تأیید بصری = Pending).

### Known Issues
- همه داده‌های UI برچسب `UI-Sample-Data`؛ منطق مالی واقعی Pending تا فاز ۵ (DEC-10).
- `textSecondary` تم روشن روی bg ≈ 4.38:1 — قاعده مصرف متن اعمال شد؛ اصلاح هگز نیازمند تأیید Q15.
- Q01-Q07 و سایر آیتم‌های OPEN_QUESTIONS هنوز با «پیش‌فرض امن بند ۵۹» اجرا شده‌اند و پس از پاسخ صریح نهایی می‌شوند.

## [0.1.0] — ۱۴۰۵/۰۹/۱۶ — تحویل اول: بازبینی ۵۰ ایجنت + فازهای ۰ تا ۲ + برنامه فاز ۳

### Added
- `docs/RULES.md` — ۲۲ قانون همیشگی پروژه (الزام همه مشارکت‌کنندگان).
- بازبینی مستقل ۵۰ ایجنت در ۵ موج + گزارش تجمیعی و داوری‌شده: `docs/review/AGENT_REVIEW_50.md`.
- فاز صفر: گزارش امکان‌سنجی واقعی محیط: `docs/phase0/ENVIRONMENT_ASSESSMENT.md`.
- فاز یک: BRD، نیازمندی‌های عملیاتی (FR)، غیرعملیاتی (NFR)، الزامات قانونی و مالیاتی ایران، Risk Register، واژه‌نامه، کاتالوگ Use Case — `docs/phase1/`.
- فاز دو: سند معماری، نقشه ماژول‌ها و مالکیت داده، ERD اولیه، دیکشنری پایگاه داده، قراردادهای API اولیه، معماری امنیت، معماری استقرار، ۱۲ ADR — `docs/phase2/`.
- برنامه تفصیلی فاز ۳ + سند Design System: `docs/phase3/`.
- اسناد کنترل پروژه: README، ROADMAP، PROJECT_STATUS، OPEN_QUESTIONS (۲۰ تصمیم نیازمند تأیید)، INDEX.

### Known Issues
- ۲۰ تصمیم در OPEN_QUESTIONS در انتظار تأیید صاحب برنامه است.
- گاردهای فنی قوانین ۱۳-۲۲ RULES.md متعلق به پشته قبلی (Flutter/JSH) هستند و تا تأیید Q01/Q17 ERP-ize نشده‌اند.
- هیچ کدی نوشته نشده است (مطابق دستور کنترلی: ممنوعیت کدنویسی گسترده در این مرحله).
