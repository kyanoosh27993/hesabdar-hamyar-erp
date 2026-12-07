// حسابدار همیار ERP — گیت ۱ Design System (بخش ۱۳ DESIGN_SYSTEM): رنگ‌ها عیناً بند ۳۰
// هر مغایرت = شکست گیت. تغییر رنگ فقط از tokens.json و فقط با تأیید صاحب برنامه (بند ۳۰).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tokens from '../../../tokens/tokens.json'

const root = resolve(import.meta.dirname, '../../..')

// جدول ۳.۲ DESIGN_SYSTEM — به‌روزرسانی با دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶ (تطابق تم‌ها با نمونه مرجع شیشه‌ای پویا)
const EXPECTED_30 = {
  dark: {
    bg: '#071224',
    bgSecondary: '#0B1D3A',
    glass: 'rgba(24,54,92,0.62)',
    glassStrong: 'rgba(34,72,118,0.74)',
    border: 'rgba(150,198,255,0.32)',
    primary: '#2E9BFF',
    secondary: '#8B5CF6',
    success: '#12D6A2',
    warning: '#FFB020',
    danger: '#FF5470',
    info: '#38C6F4',
    textPrimary: '#F5F9FF',
    textSecondary: '#A9BDD8',
    surfaceTable: 'rgba(24,52,90,0.96)',
  },
  light: {
    bg: '#E9F1FD',
    bgSecondary: '#DCE8FA',
    glass: 'rgba(255,255,255,0.66)',
    glassStrong: 'rgba(255,255,255,0.86)',
    border: 'rgba(120,155,200,0.30)',
    primary: '#146FD6',
    secondary: '#6D4FE0',
    success: '#0B8C72',
    warning: '#B3770C',
    danger: '#D23B52',
    info: '#0F84AE',
    textPrimary: '#12233C',
    textSecondary: '#5A6D88',
    surfaceTable: 'rgba(255,255,255,0.96)',
  },
}

const dark = tokens.semantic['theme.dark'] as Record<string, string>
const light = tokens.semantic['theme.light'] as Record<string, string>

describe('گیت ۱ — رنگ‌های بند ۳۰ عیناً', () => {
  for (const [key, expected] of Object.entries(EXPECTED_30.dark)) {
    it(`dark.${key} = ${expected}`, () => {
      expect(dark[key]).toBe(expected)
    })
  }
  for (const [key, expected] of Object.entries(EXPECTED_30.light)) {
    it(`light.${key} = ${expected}`, () => {
      expect(light[key]).toBe(expected)
    })
  }
})

describe('توکن‌های مکمل semantic — مشتق بدون رنگ جدید (بخش ۳.۲)', () => {
  it('هدر جدول مات کامل = bgSecondary بدون آلفا', () => {
    expect(dark.surfaceTableHeader).toBe(EXPECTED_30.dark.bgSecondary)
    expect(light.surfaceTableHeader).toBe(EXPECTED_30.light.bgSecondary)
  })
  it('آلفای مؤثر بدنه Grid ≥ 0.92 (توافق R22/R25)', () => {
    const aDark = Number(dark.surfaceTable.match(/,\s*([\d.]+)\)$/)?.[1])
    const aLight = Number(light.surfaceTable.match(/,\s*([\d.]+)\)$/)?.[1])
    expect(aDark).toBeGreaterThanOrEqual(0.92)
    expect(aLight).toBeGreaterThanOrEqual(0.92)
  })
  it('textOnAccent از رنگ‌های موجود مشتق است', () => {
    expect(dark.textOnAccent).toBe(EXPECTED_30.dark.bg)
    expect(light.textOnAccent).toBe('#FFFFFF')
  })
  it('نگاشت وضعیت State Machine به رنگ semantic (DEC-09 × بخش ۳.۴)', () => {
    const map = tokens.semantic.statusMapping as Record<string, string>
    expect(map).toEqual({ Draft: 'warning', Approved: 'info', Finalized: 'success', Locked: 'textSecondary', Reopened: 'secondary' })
  })
})

describe('بازه‌های بند ۳۱ گلس و بازه‌های بند ۳۶ تراکم', () => {
  const g = tokens.primitive.glass
  it('Blur در بازه ۱۸-۲۴px و مقدار اولیه ۲۰', () => {
    expect(g.blurInitialPx).toBe(20)
    expect(g.blurRangePx).toEqual([18, 24])
  })
  it('Border opacity حدود ۲۰-۳۵٪ و مقدار اولیه هم‌راستا با آلفای بند ۳۰', () => {
    expect(g.borderOpacityRange).toEqual([0.2, 0.35])
  })
  it('Radius بازه ۱۲-۱۸px و مقدار اولیه ۱۴', () => {
    expect(g.radiusRangePx).toEqual([12, 18])
    expect(tokens.primitive.radius.glass).toBe(14)
  })
  it('تراکم Compact: سطر ۳۶-۴۰، هدر ۴۲، دکمه ۲۸-۳۰، padding ۸-۱۰', () => {
    const d = tokens.primitive.density
    expect(d.rowHeightCompactPx).toBe(36)
    expect(d.rowHeightComfortablePx).toBeGreaterThanOrEqual(36)
    expect(d.headerHeightPx).toBe(42)
    expect(d.buttonHeightSmMinPx).toBe(28)
    expect(d.buttonHeightSmMaxPx).toBe(30)
    expect(d.cellPaddingXPx).toBe(10)
  })
  it('فونت جدول حداقل 13px برای داده مالی (یادداشت الزامی بازبینی)', () => {
    expect(tokens.primitive.typography.fontTable).toBe(13)
  })
})

describe('خروجی تولیدی tokens.css (بخش ۳.۳ — ویرایش دستی ممنوع)', () => {
  const css = readFileSync(resolve(root, 'src/styles/tokens.css'), 'utf8')
  it('سازگار با data-theme دوگانه', () => {
    expect(css).toContain(':root[data-theme="dark"]')
    expect(css).toContain(':root[data-theme="light"]')
  })
  it('حاوی توکن‌های کلیدی semantic', () => {
    expect(css).toContain('--hd-color-primary: #2E9BFF;')
    expect(css).toContain('--hd-color-surface-table: rgba(24,52,90,0.96);')
    expect(css).toContain('--hd-color-surface-table-header: #0B1D3A;')
    // توکن‌های افزوده دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶ (تم پویا + قرص‌های توپر)
    expect(css).toContain('--hd-color-aurora-d:')
    expect(css).toContain('--hd-color-accent-glow:')
    expect(css).toContain('--hd-color-text-on-warning:')
  })
  it('حاوی حالت کاهش افکت توکن‌محور (بخش ۴.۳)', () => {
    expect(css).toContain(':root[data-effects="reduced"]')
    expect(css).toContain('--hd-glass-blur: 0px;')
    expect(css).toMatch(/data-theme="dark"\]\[data-effects="reduced"\]/)
    expect(css).toMatch(/data-theme="light"\]\[data-effects="reduced"\]/)
  })
  it('حاوی تراکم دوگانه و توکن‌های چاپ', () => {
    expect(css).toContain(':root[data-density="compact"]')
    expect(css).toContain(':root[data-density="comfortable"]')
    expect(css).toContain('--hd-print-bg: #FFFFFF;')
  })
  it('حاوی نردبان z-index کامل (بخش ۳.۴)', () => {
    for (const z of ['content', 'sticky-grid-header', 'sticky-toolbar', 'sidebar', 'topbar', 'popover', 'modal-backdrop', 'modal', 'notification', 'tooltip']) {
      expect(css).toContain(`--hd-z-${z}:`)
    }
  })
})
