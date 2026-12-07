# بسته تأیید بصری فاز ۴-الف — صفحات کدینگ یونیک (دو تم)

> تصاویر واقعی از اجرای `npm run dev` (Headless Chromium — agent-browser، 1440×900)؛
> تولید با `scripts/take_coding_shots.sh`. تأیید نهایی: Pending صاحب برنامه.
> اصلاحیه صاحب برنامه ۱۴۰۵/۰۹/۱۶: کد معین **۶ رقم مستقل** است (ADR-020).

## تم تیره

| # | تصویر | صفحه |
|---|---|---|
| ۱ | [dark-coding-01-groups.png](dark-coding-01-groups.png) | صفحه گروه‌ها (نقطه ورود سایدبار) — گروه بدون کد + تعداد کل + افزودن/ویرایش/حذف |
| ۲ | [dark-coding-02-kl.png](dark-coding-02-kl.png) | حساب‌های کل گروه دارایی‌ها — کد ۲ رقم، ماهیت قابل تنظیم، محل صورت مالی |
| ۳ | [dark-coding-03-kl-no-children-message.png](dark-coding-03-kl-no-children-message.png) | پیام «این حساب کل فاقد زیرشاخه (معین) است» روی کل ۱۳ |
| ۴ | [dark-coding-04-moin.png](dark-coding-04-moin.png) | حساب‌های معین کل ۱۰ — کد ۶ رقم مستقل + نوع حساب (دائمی/موقت) |
| ۵ | [dark-coding-05-moin-add-modal.png](dark-coding-05-moin-add-modal.png) | مودال «افزودن حساب معین» با کد ۶ رقم مستقل + عضویت حساب موقت |
| ۶ | [dark-coding-06-moin-no-children-message.png](dark-coding-06-moin-no-children-message.png) | پیام «این حساب معین فاقد زیرشاخه (معین۲ یا تفصیلی) است» روی معین ۱۰۰۰۰۱ |
| ۷ | [dark-coding-07-tafsili.png](dark-coding-07-tafsili.png) | حساب‌های تفصیلی معین ۱۱۰۰۰۱ — کد ۹ رقم + نوع شناور |
| ۸ | [dark-coding-08-moin2.png](dark-coding-08-moin2.png) | حساب‌های معین۲ معین ۲۰۰۰۰۱ — کد ۷ رقم |
| ۹ | [dark-coding-09-closing-preview.png](dark-coding-09-closing-preview.png) | پیش‌نمایش سند بستن حساب‌های موقت — مانده/مقصد/مبلغ با تراز تضمینی |
| ۱۰ | [dark-coding-10-account-picker.png](dark-coding-10-account-picker.png) | انتخابگر حساب درختی در فرم سند — جستجوی زنده با مسیر گروه←کل←معین |

## تم روشن

| # | تصویر | صفحه |
|---|---|---|
| ۱۱ | [light-coding-01-groups.png](light-coding-01-groups.png) | صفحه گروه‌ها |
| ۱۲ | [light-coding-02-kl.png](light-coding-02-kl.png) | حساب‌های کل گروه |
| ۱۳ | [light-coding-03-moin.png](light-coding-03-moin.png) | حساب‌های معین |
| ۱۴ | [light-coding-04-closing-preview.png](light-coding-04-closing-preview.png) | پیش‌نمایش سند بستن حساب‌های موقت |
| ۱۵ | [light-coding-05-account-picker.png](light-coding-05-account-picker.png) | انتخابگر حساب درختی با جستجوی زنده |

## چک‌لیست مرور صاحب برنامه

1. استاندارد کدینگ مطابق اصلاحیه: گروه بدون کد، کل ۲ رقم، معین **۶ رقم مستقل**، معین۲ ۷ رقم، تفصیلی ۹ رقم.
2. ناوبری drill-down از سایدبار تا سطح تفصیلی + پیام «فاقد زیرشاخه» در والد بی‌فرزند.
3. دکمه‌های افزودن/ویرایش/حذف در هر سطح + گارد حذف والد دارای زیرشاخه.
4. پیش‌نمایش سند بستن حساب‌های موقت و تراز تضمینی آن.
5. انتخابگر حساب: فقط برگ‌های مجاز ثبت قابل انتخاب‌اند.
