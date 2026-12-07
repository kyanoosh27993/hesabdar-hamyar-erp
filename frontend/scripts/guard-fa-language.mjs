// حسابدار همیار ERP — گارد ممیزی زبان فارسی (قانون ۲۳ RULES — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۸)
// ممیزی ماشینی متن‌های کاربر-نمای سورس:
//  ۱) نویسه عربی «ي» و «ك» ممنوع — جایگزین فارسی «ی» و «ک»
//  ۲) صیغه‌های «می‌…» باید با نیم‌فاصله (ZWNJ) نوشته شوند (می شود ✗ / می‌شود ✓)
//  ۳) فهرست غلط‌های املایی پرتکرار و نگارش نادرست
// خروجی غیرصفر = شکست گیت (CI قرمز — مانند گاردهای مقدار خام و Shamsi)
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join, relative, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const SRC = join(root, 'src')

function walk(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) walk(p, files)
    else if (/\.(tsx?|css)$/.test(name)) files.push(p)
  }
  return files
}

const violations = []

/** غلط‌های املایی/نگارشی پرتکرار — مقدار: نگارش درست */
const TYPOS = [
  ['بطور', 'به‌طور'],
  ['از نظر من'],
  ['می خواهم'],
  ['می کنیم'],
  ['می شود'],
  ['می شوند'],
  ['می کند'],
  ['می کنند'],
  ['می گردد'],
  ['می باشد'],
  ['نمی شود'],
  ['نمی کند'],
  ['براه', 'به‌راه'],
  ['دنیخواست', 'درخواست'],
  ['نیخواست', 'درخواست'],
  ['خواهند دد', 'خواهند داد'],
  ['انجام بدی', 'انجام بدهی'],
  ['ثبت نمودن', 'ثبت‌کردن'],
  ['ممیزانه', 'ممیزی‌شده'],
]

for (const file of walk(SRC)) {
  const text = readFileSync(file, 'utf8')
  const lines = text.split('\n')
  lines.forEach((line, i) => {
    const ln = i + 1
    const rel = relative(root, file)
    // استثنای مشروع: خطوط نرمال‌سازی عمدی «ي/ك → ی/ک» (موتور جستجو و تست‌های آن)
    const isNormalization =
      line.includes('.replace(/') ||
      line.includes('normalizeFa') ||
      line.includes('نرمال‌سازی') ||
      line.includes('عربی') ||
      file.includes('__tests__')
    for (const ch of ['\u064A', '\u0643']) {
      const idx = line.indexOf(ch)
      if (idx !== -1 && !isNormalization) {
        violations.push(`${rel}:${ln} — نویسه عربی ممنوع («${ch === '\u064A' ? 'ي' : 'ك'}») — از «${ch === '\u064A' ? 'ی' : 'ک'}» فارسی استفاده شود: ${line.trim().slice(0, 80)}`)
        break
      }
    }
    // «می» بدون نیم‌فاصله پیش از فعل رایج
    const miNoZwnj = line.match(/(^|[^\u200c\u0600-\u06FF])می(?:\s)?(?=(شود|شوند|کند|کنند|کنیم|کنید|گردد|گردند|دِه))/)
    if (miNoZwnj) {
      violations.push(`${rel}:${ln} — «می» بدون نیم‌فاصله (ZWNJ الزامی است): ${line.trim().slice(0, 80)}`)
    }
    for (const [bad, fix] of TYPOS) {
      const idx = line.indexOf(bad)
      if (idx !== -1) {
        // فقط وقتی «غلط» واقعاً مستقل باشد؛ نه درون واژه‌ای دیگر (مثلاً «دائمی شود» ≠ «می شود»)
        const prevChar = idx > 0 ? line[idx - 1] : ' '
        const isStandalone = !/[\u0600-\u06FF\u200c]/.test(prevChar)
        if (isStandalone) {
          violations.push(`${rel}:${ln} — نگارش نادرست «${bad}»${fix ? ` — درست: «${fix}»` : ''}: ${line.trim().slice(0, 80)}`)
          break
        }
      }
    }
  })
}

if (violations.length > 0) {
  console.error(`گارد زبان فارسی: ${violations.length} تخلف — متن‌های کاربر-نمای فارسی باید روان و بی‌غلط باشند (قانون ۲۳):`)
  for (const v of violations) console.error(`  ${v}`)
  process.exit(1)
}
console.log('گارد زبان فارسی: پاک — همه متن‌های سورس مطابق قانون ۲۳ هستند')
