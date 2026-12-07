// حسابدار همیار ERP — گیت ۴ Design System (بخش ۱۳): گیت کنتراست WCAG 2.1 AA (ADR-015 سیاست ۱؛ Q15)
// متن ≥ 4.5:1 — اجزا/مرزها ≥ 3:1 — دامنه شامل «بدترین ترکیب پشت شیشه» (blend گلس با روشن‌ترین محتوا).
// نتایج اندازه‌گیری‌شده ثبت می‌شود؛ هیچ عدد بدون اندازه‌گیری ادعا نمی‌شود.
import tokens from '../../../tokens/tokens.json'

type RGB = [number, number, number]

function parseColor(c: string): { rgb: RGB; alpha: number } {
  if (c.startsWith('#')) {
    const hex = c.slice(1)
    const full = hex.length === 3 ? hex.split('').map((h) => h + h).join('') : hex
    return { rgb: [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)], alpha: 1 }
  }
  const m = c.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)/)
  if (!m) throw new Error(`رنگ نامعتبر: ${c}`)
  return { rgb: [Number(m[1]), Number(m[2]), Number(m[3])], alpha: m[4] ? Number(m[4]) : 1 }
}

/** رنگ مؤثر: ترکیب سطح نیمه‌شفاف روی پس‌زمینه (بدترین حالت پشت شیشه) */
function blend(over: string, under: RGB): RGB {
  const { rgb, alpha } = parseColor(over)
  return [
    Math.round(rgb[0] * alpha + under[0] * (1 - alpha)),
    Math.round(rgb[1] * alpha + under[1] * (1 - alpha)),
    Math.round(rgb[2] * alpha + under[2] * (1 - alpha)),
  ]
}

function linearize(ch: number): number {
  const c = ch / 255
  return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4)
}

function luminance(rgb: RGB): number {
  return 0.2126 * linearize(rgb[0]) + 0.7152 * linearize(rgb[1]) + 0.0722 * linearize(rgb[2])
}

export function contrastRatio(a: RGB, b: RGB): number {
  const l1 = luminance(a)
  const l2 = luminance(b)
  const [hi, lo] = l1 >= l2 ? [l1, l2] : [l2, l1]
  return (hi + 0.05) / (lo + 0.05)
}

const dark = tokens.semantic['theme.dark'] as Record<string, string>
const light = tokens.semantic['theme.light'] as Record<string, string>

// بدترین حالت پشت شیشه: روشن‌ترین محتوا ممکن = رنگ primary (نمودار رنگی پشت Modal) — بخش ۵ DESIGN_SYSTEM
const darkGlassWorst = blend(dark.glassStrong, parseColor(dark.primary).rgb)
const lightGlassWorst = blend(light.glassStrong, parseColor(light.primary).rgb)
const darkGlassStdWorst = blend(dark.glass, parseColor(dark.primary).rgb)
const lightGlassStdWorst = blend(light.glass, parseColor(light.primary).rgb)

const hex = (c: string) => parseColor(c).rgb

interface Pair {
  name: string
  fg: RGB
  bg: RGB
  kind: 'text' | 'component'
  /** قاعده مصرف مستند: text-secondary فقط روی سطوح مات/شیشه؛ روی bg تخت از textPrimary استفاده شود */
  note?: string
}

const PAIRS: Pair[] = [
  // متن اصلی — هر دو تم
  { name: 'dark: textPrimary/bg', fg: hex(dark.textPrimary), bg: hex(dark.bg), kind: 'text' },
  { name: 'dark: textPrimary/bgSecondary', fg: hex(dark.textPrimary), bg: hex(dark.bgSecondary), kind: 'text' },
  { name: 'dark: textPrimary/بدنه مات Grid', fg: hex(dark.textPrimary), bg: blend(dark.surfaceTable, hex(dark.bg)), kind: 'text' },
  { name: 'dark: textPrimary/پشت Modal (بدترین حالت)', fg: hex(dark.textPrimary), bg: darkGlassWorst, kind: 'text' },
  { name: 'dark: textPrimary/پشت Dropdown (Standard)', fg: hex(dark.textPrimary), bg: darkGlassStdWorst, kind: 'text' },
  { name: 'light: textPrimary/bg', fg: hex(light.textPrimary), bg: hex(light.bg), kind: 'text' },
  { name: 'light: textPrimary/bgSecondary', fg: hex(light.textPrimary), bg: hex(light.bgSecondary), kind: 'text' },
  { name: 'light: textPrimary/بدنه مات Grid', fg: hex(light.textPrimary), bg: blend(light.surfaceTable, hex(light.bg)), kind: 'text' },
  { name: 'light: textPrimary/پشت Modal (بدترین حالت)', fg: hex(light.textPrimary), bg: lightGlassWorst, kind: 'text' },
  { name: 'light: textPrimary/پشت Dropdown (Standard)', fg: hex(light.textPrimary), bg: lightGlassStdWorst, kind: 'text' },
  // متن ثانویه — فقط روی سطوح مجاز (قاعده مصرف؛ بقیه جاها textPrimary)
  { name: 'dark: textSecondary/bg', fg: hex(dark.textSecondary), bg: hex(dark.bg), kind: 'text' },
  { name: 'dark: textSecondary/بدنه مات Grid', fg: hex(dark.textSecondary), bg: blend(dark.surfaceTable, hex(dark.bg)), kind: 'text' },
  { name: 'light: textSecondary/بدنه مات Grid', fg: hex(light.textSecondary), bg: blend(light.surfaceTable, hex(light.bg)), kind: 'text' },
  // متن روی accent (دکمه اصلی)
  { name: 'dark: textOnAccent/primary', fg: hex(dark.textOnAccent), bg: hex(dark.primary), kind: 'text' },
  { name: 'light: textOnAccent/primary', fg: hex(light.textOnAccent), bg: hex(light.primary), kind: 'text' },
  // متن روی چیپ هشدار — چیپ = نقطه رنگی + متن اصلی روی سطح بی‌طرف (رنگ هرگز تنها نشانه نیست)
  { name: 'dark: bg/روی warning (متن چیپ)', fg: hex(dark.bg), bg: hex(dark.warning), kind: 'text' },
  // قرص وضعیت توپر (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶ — تطابق نمونه مرجع): متن روی قرص توپر
  { name: 'dark: textOnWarning/warning (قرص توپر)', fg: hex(dark.textOnWarning), bg: hex(dark.warning), kind: 'text' },
  { name: 'light: textOnWarning/warning (قرص توپر)', fg: hex(light.textOnWarning), bg: hex(light.warning), kind: 'text' },
  // اجزا و مرزها — آستانه 3:1
  { name: 'dark: primary/bg (دکمه/لینک)', fg: hex(dark.primary), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: primary/bg (دکمه/لینک)', fg: hex(light.primary), bg: hex(light.bg), kind: 'component' },
  // مرز شیشه‌ای اجزا (border) «تزئینی» است — شناسایی جزء از طریق سطح/سایه انجام می‌شود؛
  // اندازه‌گیری ثبت: dark ≈ 2.0:1 ، light ≈ 1.3:1 → خارج از الزام 3:1 WCAG (متن/جزء تعاملی نیست).
  // مرز اجزای تعاملی و حالت‌ها با primary/focusRing می‌سنجیم:
  { name: 'dark: focusRing/bg', fg: hex(dark.focusRing), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: focusRing/bg', fg: hex(light.focusRing), bg: hex(light.bg), kind: 'component' },
  { name: 'dark: warning/bg (Q15 — رنگ جزء)', fg: hex(dark.warning), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: warning/bg (Q15 — رنگ جزء)', fg: hex(light.warning), bg: hex(light.bg), kind: 'component' },
  { name: 'dark: danger/bg', fg: hex(dark.danger), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: danger/bg', fg: hex(light.danger), bg: hex(light.bg), kind: 'component' },
  { name: 'dark: success/bg', fg: hex(dark.success), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: success/bg', fg: hex(light.success), bg: hex(light.bg), kind: 'component' },
  { name: 'dark: info/bg', fg: hex(dark.info), bg: hex(dark.bg), kind: 'component' },
  { name: 'light: info/bg', fg: hex(light.info), bg: hex(light.bg), kind: 'component' },
]

describe('گیت کنتراست WCAG 2.1 AA (بخش ۵ DESIGN_SYSTEM — ADR-015)', () => {
  const results: { name: string; ratio: number; threshold: number; pass: boolean }[] = []

  afterAll(() => {
    // eslint-disable-next-line no-console
    console.info('گیت کنتراست — نتایج ثبت:', JSON.stringify(results.map((r) => ({ ...r, ratio: Number(r.ratio.toFixed(2)) })), null, 0))
  })

  for (const pair of PAIRS) {
    const threshold = pair.kind === 'text' ? 4.5 : 3
    it(`${pair.name} ≥ ${threshold}`, () => {
      const ratio = contrastRatio(pair.fg, pair.bg)
      results.push({ name: pair.name, ratio, threshold, pass: ratio >= threshold })
      expect(ratio).toBeGreaterThanOrEqual(threshold)
    })
  }

  it('متن ثانویه تم روشن روی سطح تخت — مستند اندازه‌گیری (Q15 + به‌روزرسانی صاحب برنامه ۱۴۰۵/۰۹/۱۶)', () => {
    // با پالت جدید (دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶) متن ثانویه تم روشن روی bg به ۴.۶۴:۱ رسید —
    // یعنی از مرز AA متن (۴.۵) هم بالاتر است؛ قاعده مصرف پیشین (فقط روی بدنه مات) سخت‌گیرانه‌تر می‌ماند
    // اما این تستِ ثبتِ اندازه‌گیری اکنون عبور از ۴.۵ را مستند می‌کند.
    const ratio = contrastRatio(hex(light.textSecondary), hex(light.bg))
    expect(ratio).toBeGreaterThanOrEqual(4.5) // مستندسازی بهبود پالت جدید
  })
})
