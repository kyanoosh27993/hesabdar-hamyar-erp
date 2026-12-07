// حسابدار همیار ERP — گارد «ممنوعیت مقدار خام» (DESIGN_SYSTEM بخش ۱ قاعده ۱ + بخش ۱۳ گیت ۲)
// هیچ رنگ/فاصله/اندازه خام در کامپوننت‌ها مجاز نیست؛ هر مقدار فقط از توکن --hd-* خوانده می‌شود.
// استثناها: توکن‌های تولیدی، فونت‌ها، تست‌ها، مقادیر مجاز 0/1px/100%، هندسه SVG چارت (stroke=1, viewBox) با کامنت HDSVG.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, extname, resolve } from 'node:path'

const root = resolve(import.meta.dirname, '..')

const ALLOW_FILES = [
  /src[\\/]styles[\\/]tokens\.css$/,
  /src[\\/]styles[\\/]fonts\.css$/,
  /src[\\/]assets[\\/]fonts[\\/]/,
  /\.test\.(ts|tsx)$/,
  /src[\\/]test[\\/]/,
  /tokens[\\/]tokens\.json$/,
]
const ALLOW_SVG_COMMENT = /HDSVG/

const HEX = /#[0-9a-fA-F]{3,8}\b/
const FUNC = /\b(rgb|rgba|hsl|hsla)\s*\(/
const UNITS = /(?<![\w."'-])(?:\d*\.\d+|\d{2,})(?:px|rem|em)\b/ // 1px/0px مجاز؛ ≥2px خام ممنوع
const PHYSICAL = [
  /(?<![-\w.])(left|right|margin-left|margin-right|padding-left|padding-right)\s*:/,
  /(?<![-\w.])text-align\s*:\s*(left|right)\b/,
  /textAlign\s*:\s*['"](?:left|right)['"]/,
  /float\s*:\s*(?:left|right)\b/,
]
const ZRAW = [/z-index\s*:\s*\d+/, /zIndex\s*:\s*\d+/]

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
  if (!['.ts', '.tsx', '.css'].includes(extname(file))) continue
  if (ALLOW_FILES.some((re) => re.test(rel))) continue
  const src = readFileSync(file, 'utf8')
  src.split('\n').forEach((line, i) => {
    if (ALLOW_SVG_COMMENT.test(line)) return
    const rule =
      (HEX.test(line) && 'رنگ هگز خام') ||
      (FUNC.test(line) && 'تابع رنگ خام rgb/hsl') ||
      (UNITS.test(line) && 'اندازه خام px/em/rem (فقط 0/1px مجاز)') ||
      (PHYSICAL.some((re) => re.test(line)) && 'خاصیت فیزیکی left/right (خواص منطقی الزامی)') ||
      (ZRAW.some((re) => re.test(line)) && 'z-index خام (نردبان توکن الزامی)')
    if (rule) offenders.push(`${rel}:${i + 1} — ${rule}: ${line.trim().slice(0, 120)}`)
  })
}

if (offenders.length) {
  console.error(`گارد مقدار خام: ${offenders.length} تخلف — همه مقادیر باید از توکن‌های --hd-* بیایند:`)
  for (const o of offenders) console.error('  ' + o)
  process.exit(1)
}
console.log('گارد مقدار خام: سبز — هیچ مقدار خام در کامپوننت‌ها نیست.')
