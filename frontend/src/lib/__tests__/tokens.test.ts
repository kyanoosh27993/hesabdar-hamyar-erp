// حسابدار همیار ERP — گیت ۱ Design System (بخش ۱۳ DESIGN_SYSTEM): رنگ‌ها عیناً بند ۳۰
// هر مغایرت = شکست گیت. تغییر رنگ فقط از tokens.json و فقط با تأیید صاحب برنامه (بند ۳۰).
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tokens from '../../../tokens/tokens.json'

const root = resolve(import.meta.dirname, '../../..')

// جدول ۳.۲ DESIGN_SYSTEM — عیناً (بند ۳۰ پرامپت مادر)
const EXPECTED_30 = {
  dark: {
    bg: '#081426',
    bgSecondary: '#0B1C32',
    glass: 'rgba(25,55,90,0.62)',
    glassStrong: 'rgba(35,75,120,0.72)',
    border: 'rgba(160,205,255,0.28)',
    primary: '#238BFA',
    secondary: '#7557E8',
    success: '#20C7A5',
    warning: '#F4B740',
    danger: '#F15B69',
    info: '#35B9E8',
    textPrimary: '#F4F8FF',
    textSecondary: '#A9BCD5',
    surfaceTable: 'rgba(25,55,90,0.94)',
  },
  light: {
    bg: '#EEF4FC',
    bgSecondary: '#E5EDF8',
    glass: 'rgba(255,255,255,0.68)',
    glassStrong: 'rgba(255,255,255,0.86)',
    border: 'rgba(100,135,180,0.25)',
    primary: '#1769D2',
    secondary: '#7557D9',
    success: '#159B83',
    warning: '#B77A13',
    danger: '#D74455',
    info: '#168BB5',
    textPrimary: '#14253D',
    textSecondary: '#60738C',
    surfaceTable: 'rgba(255,255,255,0.95)',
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
    expect(css).toContain('--hd-color-primary: #238BFA;')
    expect(css).toContain('--hd-color-surface-table: rgba(25,55,90,0.94);')
    expect(css).toContain('--hd-color-surface-table-header: #0B1C32;')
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
