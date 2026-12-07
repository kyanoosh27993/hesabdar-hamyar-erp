// حسابدار همیار ERP — ژنراتور CSS Variables از tokens.json (ADR-013؛ DESIGN_SYSTEM بخش ۳.۳)
// قاعده: CSS تولیدی هرگز دستی ویرایش نمی‌شود؛ تنها منبع حقیقت tokens/tokens.json است.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tokens = JSON.parse(readFileSync(resolve(root, 'tokens/tokens.json'), 'utf8'))

/** جایگزینی آلفا در رشته rgba(...) */
function setAlpha(rgba, alpha) {
  const m = rgba.match(/^rgba\((\d+),\s*(\d+),\s*(\d+),\s*[\d.]+\)$/)
  if (!m) throw new Error(`setAlpha: ورودی rgba نامعتبر: ${rgba}`)
  return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${alpha})`
}

function pascalToKebab(s) {
  return s.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase()
}

const P = tokens.primitive
const semDark = tokens.semantic['theme.dark']
const semLight = tokens.semantic['theme.light']

const lines = []
lines.push('/* ---------- تولیدی خودکار از tokens/tokens.json — ویرایش دستی ممنوع ---------- */')
lines.push('/* حسابدار همیار ERP — Design Tokens (ADR-013، DESIGN_SYSTEM بخش ۳) */')
lines.push('')

// لایه Primitive — بدون معنا؛ متغیرهای پایه
lines.push(':root {')
lines.push(`  --hd-space-unit: ${P.spacingUnit}px;`)
P.spaceScale.forEach((v, i) => lines.push(`  --hd-space-${i + 1}: ${v}px;`))
for (const [k, v] of Object.entries(P.radius)) lines.push(`  --hd-radius-${pascalToKebab(k)}: ${v}px;`)
lines.push(`  --hd-glass-blur: ${P.glass.blurInitialPx}px;`)
lines.push(`  --hd-glass-blur-max: ${P.glass.blurMaxPx ?? P.glass.blurInitialPx}px;`)
lines.push(`  --hd-glass-radius: ${P.radius.glass}px;`)
lines.push(`  --hd-glass-highlight-alpha: ${P.glass.highlightAlpha};`)
lines.push(`  --hd-glass-saturation: ${P.glass.saturation ?? 1};`)
lines.push(`  --hd-glass-brightness: ${P.glass.brightness ?? 1};`)
lines.push(`  --hd-glass-shine-alpha: ${P.glass.shineAlpha ?? 0};`)
lines.push(`  --hd-glass-inner-glow-alpha: ${P.glass.innerGlowAlpha ?? 0};`)
for (const [k, v] of Object.entries(P.zIndex)) lines.push(`  --hd-z-${pascalToKebab(k)}: ${v};`)
lines.push(`  --hd-font-table: ${P.typography.fontTable}px;`)
lines.push(`  --hd-font-body: ${P.typography.fontBody}px;`)
lines.push(`  --hd-font-subtitle: ${P.typography.fontSubtitle}px;`)
lines.push(`  --hd-font-title: ${P.typography.fontTitle}px;`)
lines.push(`  --hd-font-metric: ${P.typography.fontMetric}px;`)
lines.push(`  --hd-line-height-body: ${P.typography.lineHeightBody};`)
lines.push(`  --hd-grid-header-height: ${P.density.headerHeightPx}px;`)
lines.push(`  --hd-button-height-sm: ${P.density.buttonHeightSmMinPx}px;`)
lines.push(`  --hd-button-height-sm-max: ${P.density.buttonHeightSmMaxPx}px;`)
lines.push(`  --hd-button-height-md: ${P.button?.heightMdPx ?? P.density.buttonHeightSmMaxPx + 4}px;`)
lines.push(`  --hd-cell-padding-x: ${P.density.cellPaddingXPx}px;`)
lines.push(`  --hd-sidebar-width-expanded: ${tokens.component.sidebar.widthExpandedPx}px;`)
lines.push(`  --hd-sidebar-width-icon: ${tokens.component.sidebar.widthIconPx}px;`)
lines.push(`  --hd-topbar-height: ${tokens.component.topbar.heightPx}px;`)
lines.push(`  --hd-doc-status-dot: ${tokens.component.docView.statusDotSizePx}px;`)
// توکن‌های چیدمان صفحات (component layer)
for (const [k, v] of Object.entries(tokens.component.layout)) lines.push(`  --hd-layout-${pascalToKebab(k)}: ${v}px;`)
// تراکم — مقادیر هر دو حالت از JSON
lines.push(`  --hd-grid-row-height-compact: ${P.density.rowHeightCompactPx}px;`)
lines.push(`  --hd-grid-row-height-comfortable: ${P.density.rowHeightComfortablePx}px;`)
lines.push(`  --hd-cell-padding-y-compact: ${P.density.cellPaddingYCompactPx}px;`)
lines.push(`  --hd-cell-padding-y-comfortable: ${P.density.cellPaddingYComfortablePx}px;`)
// توکن‌های چاپ (بخش ۱۲ DESIGN_SYSTEM — مستقل از تم/گلس)
for (const [k, v] of Object.entries(P.color)) {
  if (k.startsWith('print')) lines.push(`  --hd-print-${pascalToKebab(k.replace('print', ''))}: ${v};`)
}
lines.push('}')
lines.push('')

// لایه Semantic — per-theme
for (const [theme, sem] of [['dark', semDark], ['light', semLight]]) {
  lines.push(`:root[data-theme="${theme}"] {`)
  for (const [k, v] of Object.entries(sem)) lines.push(`  --hd-color-${pascalToKebab(k)}: ${v};`)
  lines.push(`  --hd-shadow-1: ${P.shadow[theme].s1};`)
  lines.push(`  --hd-shadow-2: ${P.shadow[theme].s2};`)
  lines.push(`  --hd-shadow-3: ${P.shadow[theme].s3};`)
  lines.push(`  --hd-glass-surface: var(--hd-color-glass);`)
  lines.push(`  --hd-glass-surface-strong: var(--hd-color-glass-strong);`)
  lines.push('}')
  lines.push('')
}

// تراکم فعال — پیش‌فرض compact (بخش ۷ DESIGN_SYSTEM)
lines.push(':root[data-density="compact"] {')
lines.push('  --hd-grid-row-height: var(--hd-grid-row-height-compact);')
lines.push('  --hd-cell-padding-y: var(--hd-cell-padding-y-compact);')
lines.push('}')
lines.push(':root[data-density="comfortable"] {')
lines.push('  --hd-grid-row-height: var(--hd-grid-row-height-comfortable);')
lines.push('  --hd-cell-padding-y: var(--hd-cell-padding-y-comfortable);')
lines.push('}')
lines.push('')

// حالت کاهش افکت (DESIGN_SYSTEM بخش ۴.۳) — توکن‌محور نه استایل موازی
lines.push(':root[data-effects="reduced"] {')
lines.push('  --hd-glass-blur: 0px;')
lines.push('}')
lines.push('')

for (const theme of ['dark', 'light']) {
  const sel = theme === 'dark' ? ':root[data-theme="dark"][data-effects="reduced"]' : ':root[data-theme="light"][data-effects="reduced"]'
  const g = theme === 'dark' ? semDark.glass : semLight.glass
  const gs = theme === 'dark' ? semDark.glassStrong : semLight.glassStrong
  lines.push(`${sel} {`)
  lines.push(`  --hd-color-glass: ${setAlpha(g, P.glass.reducedSurfaceAlpha)};`)
  lines.push(`  --hd-color-glass-strong: ${setAlpha(gs, P.glass.reducedSurfaceAlpha)};`)
  lines.push(`  --hd-glass-surface: var(--hd-color-glass);`)
  lines.push(`  --hd-glass-surface-strong: var(--hd-color-glass-strong);`)
  lines.push(`  --hd-shadow-1: 0 1px 3px rgba(0,0,0,0.12);`)
  lines.push(`  --hd-shadow-2: 0 1px 3px rgba(0,0,0,0.14);`)
  lines.push(`  --hd-shadow-3: 0 2px 6px rgba(0,0,0,0.16);`)
  lines.push(`  --hd-glass-highlight-alpha: 0;`)
  lines.push(`  --hd-glass-shine-alpha: 0;`)
  lines.push(`  --hd-glass-inner-glow-alpha: 0;`)
  lines.push(`  --hd-glass-saturation: 1;`)
  lines.push(`  --hd-glass-brightness: 1;`)
  lines.push('}')
  lines.push('')
}

// اعتبارسازی ساختاری خروجی (گیت بخش ۱۳ DESIGN_SYSTEM — ردیف ۱ در تست tokens انجام می‌شود)
const out = lines.join('\n') + '\n'
const destDir = resolve(root, 'src/styles')
mkdirSync(destDir, { recursive: true })
writeFileSync(resolve(destDir, 'tokens.css'), out)
console.log(`tokens.css تولید شد — ${out.split('\n').length} خط`)
