// حسابدار همیار ERP — گارد Shamsi-only UI (ADR-015 سیاست ۲؛ معادل ERP قانون ۱۳ RULES؛ Q20)
// نمایش تاریخ در UI فقط شمسی است؛ فرمت‌گذاری میلادی نمایشی در src ممنوع.
// استثنا: لایه ISO ذخیره‌سازی/Excel (DEC-06 + Q11) و سرویس تقویم و تست‌ها.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')

const ALLOW_FILES = [
  /src[\\/]lib[\\/]iso[\\/]/,
  /src[\\/]lib[\\/]calendar[\\/]/,
  /src[\\/]lib[\\/]export[\\/]/,
  /\.test\.(ts|tsx)$/,
  /src[\\/]test[\\/]/,
]

const FORBIDDEN = [
  [/ca-gregory/, 'تقویم میلادی در UI ممنوع (Shamsi-only — ADR-015)'],
  [/toLocaleDateString\(\s*['"`]en/, 'فرمت‌گذاری میلادی نمایشی ممنوع — از سرویس تقویم مرکزی استفاده شود'],
  [/toLocaleString\(\s*['"`]en/, 'فرمت‌گذاری میلادی نمایشی ممنوع'],
  [/Intl\.DateTimeFormat\(\s*['"`]en/, 'فرمت‌گذاری میلادی نمایشی ممنوع'],
  [/\bnew Date\([^)]*\)\.toDateString\(\)/, 'نمایش تاریخ با Date میلادی ممنوع'],
]

function* walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    const st = statSync(p)
    if (st.isDirectory()) yield* walk(p)
    else yield p
  }
}

const offenders = []
for (const file of walk(join(root, 'src'))) {
  const rel = relative(root, file)
  if (!['.ts', '.tsx'].includes(extname(file))) continue
  if (ALLOW_FILES.some((re) => re.test(rel))) continue
  const src = readFileSync(file, 'utf8')
  src.split('\n').forEach((line, i) => {
    for (const [re, msg] of FORBIDDEN) {
      if (re.test(line)) offenders.push(`${rel}:${i + 1} — ${msg}: ${line.trim().slice(0, 120)}`)
    }
  })
}

if (offenders.length) {
  console.error(`گارد Shamsi: ${offenders.length} تخلف — نمایش تاریخ در UI فقط شمسی است:`)
  for (const o of offenders) console.error('  ' + o)
  process.exit(1)
}
console.log('گارد Shamsi: سبز — هیچ فرمت‌گذاری میلادی نمایشی در UI نیست.')
