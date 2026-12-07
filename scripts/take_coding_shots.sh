#!/bin/bash
# اسکرین‌شات بسته تأیید بصری فاز ۴-الف — صفحات کدینگ یونیک در دو تم (دستور صاحب برنامه: تصاویر در گیت هاب)
set -e
AB="agent-browser"
OUT=/home/z/my-project/repo/docs/phase4/screenshots
mkdir -p "$OUT"

shot() { $AB screenshot "$OUT/$1.png" > /dev/null && echo "shot: $1"; }
wait_page() { $AB wait --load networkidle > /dev/null; $AB wait 800 > /dev/null; }
set_theme() { $AB storage local set hd-theme "$1" > /dev/null; $AB reload > /dev/null; wait_page; }
goto() { $AB find role button click --name "$1" > /dev/null; $AB wait 700 > /dev/null; }

# کلیک دکمه عملیات سطر گرید که کد حساب در متن سطر است (eval — find role اولین سطر را می‌زند)
click_row_action() { # $1=کد حساب $2=برچسب دکمه
  $AB eval "(() => { const row=[...document.querySelectorAll('[role=row]')].find(r=>r.textContent.includes('$1')); if(!row) return 'no-row'; const b=[...row.querySelectorAll('button')].find(x=>x.textContent.includes('$2')); if(!b) return 'no-btn'; b.click(); return 'ok' })()" > /dev/null
  $AB wait 800 > /dev/null
}

# کلیک دکمه متنی با جستجوی زیررشته (مقاوم به فلش/ZWNJ در find role)
click_text_btn() { # $1=زیررشته متن دکمه
  $AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.textContent.includes('$1')); if(!b) return 'no-btn'; b.click(); return 'ok' })()" > /dev/null
  $AB wait 700 > /dev/null
}

$AB set viewport 1440 900 > /dev/null
$AB open http://127.0.0.1:5199/ > /dev/null
wait_page

# ============================ تم تیره ============================
set_theme dark

# داشبورد و فهرست اسناد — تطابق نمونه مرجع صاحب برنامه (تم پویا + کلیدهای رنگی)
shot dark-theme-01-dashboard
goto "فهرست اسناد حسابداری"
$AB wait 800 > /dev/null
shot dark-theme-02-doclist

goto "کدینگ حساب‌ها و سرفصل‌ها"
shot dark-coding-01-groups

# drill گروه دارایی‌ها → حساب‌های کل
click_row_action "دارایی‌ها" "حساب‌های کل"
shot dark-coding-02-kl

# پیام «فاقد زیرشاخه» — کلیک معین‌های کل ۱۳ (پیش‌پرداخت‌ها بدون زیرشاخه)
click_row_action "پیش‌پرداخت‌ها" "معین‌ها"
$AB wait 500 > /dev/null
shot dark-coding-03-kl-no-children-message

# drill کل ۱۰ → حساب‌های معین
click_text_btn "بازگشت به گروه‌ها"
click_row_action "دارایی‌ها" "حساب‌های کل"
click_row_action "موجودی نقد و بانک" "معین‌ها"
shot dark-coding-04-moin

# افزودن حساب معین — مودال
$AB find role button click --name "افزودن حساب معین" > /dev/null
$AB wait 500 > /dev/null
shot dark-coding-05-moin-add-modal
click_text_btn "انصراف"

# پیام «فاقد زیرشاخه» معین — کلیک زیرشاخه‌های ۱۰۰۰۰۱ (صندوق بی‌فرزند)
click_row_action "صندوق" "زیرشاخه‌ها"
$AB wait 500 > /dev/null
shot dark-coding-06-moin-no-children-message

# مسیر معین ۱۱۰۰۰۱ (زیر کل ۱۱) → صفحه تفصیلی
click_text_btn "بازگشت به حساب‌های کل"
click_row_action "حساب‌ها و اسناد دریافتنی تجاری" "معین‌ها"
click_row_action "دریافتنی تجاری — اشخاص" "زیرشاخه‌ها"
shot dark-coding-07-tafsili

# بازگشت معین → کل ۲۰ → drill معین ۲۰۰۰۰۱ → معین۲
click_text_btn "بازگشت به حساب‌های معین"
click_text_btn "بازگشت به حساب‌های کل"
click_row_action "حساب‌ها و اسناد پرداختنی تجاری" "معین‌ها"
click_row_action "پرداختنی تجاری — اشخاص" "زیرشاخه‌ها"
shot dark-coding-08-moin2

# فهرست اسناد → پیش‌نمایش سند بستن حساب‌های موقت
goto "فهرست اسناد حسابداری"
$AB wait 800 > /dev/null
$AB find role button click --name "سند بستن حساب‌های موقت" > /dev/null
$AB wait 700 > /dev/null
shot dark-coding-09-closing-preview
click_text_btn "انصراف"

# فرم سند — انتخابگر حساب درختی جدید (با جستجوی زنده تا مسیر کامل گروه→کل→معین باز شود)
goto "ثبت سند حسابداری"
$AB wait 600 > /dev/null
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')?.includes('حساب ردیف')); b?.click(); return 'ok' })()" > /dev/null
$AB wait 600 > /dev/null
$AB find label "جستجوی زنده حساب" fill "مواد" > /dev/null 2>&1 || $AB eval "(() => { const i=[...document.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='جستجوی زنده حساب'); if(!i) return 'no-input'; const set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; set.call(i,'مواد'); i.dispatchEvent(new Event('input',{bubbles:true})); return 'ok' })()" > /dev/null
$AB wait 700 > /dev/null
shot dark-coding-10-account-picker

# ============================ تم روشن ============================
set_theme light

# داشبورد و فهرست اسناد — تطابق نمونه مرجع صاحب برنامه
shot light-theme-01-dashboard
goto "فهرست اسناد حسابداری"
$AB wait 800 > /dev/null
shot light-theme-02-doclist

goto "کدینگ حساب‌ها و سرفصل‌ها"
shot light-coding-01-groups
click_row_action "دارایی‌ها" "حساب‌های کل"
shot light-coding-02-kl
click_text_btn "بازگشت به گروه‌ها"
click_row_action "دارایی‌ها" "حساب‌های کل"
click_row_action "موجودی نقد و بانک" "معین‌ها"
shot light-coding-03-moin
goto "فهرست اسناد حسابداری"
$AB wait 800 > /dev/null
$AB find role button click --name "سند بستن حساب‌های موقت" > /dev/null
$AB wait 700 > /dev/null
shot light-coding-04-closing-preview
click_text_btn "انصراف"
goto "ثبت سند حسابداری"
$AB wait 600 > /dev/null
$AB eval "(() => { const b=[...document.querySelectorAll('button')].find(x=>x.getAttribute('aria-label')?.includes('حساب ردیف')); b?.click(); return 'ok' })()" > /dev/null
$AB wait 600 > /dev/null
$AB eval "(() => { const i=[...document.querySelectorAll('input')].find(x=>x.getAttribute('aria-label')==='جستجوی زنده حساب'); if(!i) return 'no-input'; const set=Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype,'value').set; set.call(i,'مواد'); i.dispatchEvent(new Event('input',{bubbles:true})); return 'ok' })()" > /dev/null
$AB wait 700 > /dev/null
shot light-coding-05-account-picker

echo "CODING SHOTS DONE"
