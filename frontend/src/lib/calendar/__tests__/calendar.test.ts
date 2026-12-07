// حسابدار همیار ERP — تست سرویس مرکزی تقویم (بند ۹؛ ADR-006؛ DESIGN_SYSTEM بخش ۹.۲)
import {
  gregorianToJalali,
  isJalaliLeap,
  jalaliMonthLength,
  jalaliToGregorian,
  isValidJalali,
} from '../jalali'
import { formatJalali, formatJalaliLong, monthMatrix, toIso, toJalali, weekDayIndex } from '../service'

describe('تبدیل هسته جلالی (الگوریتم استاندارد)', () => {
  it('۱۴۰۵/۰۱/۰۱ = ۲۰۲۶-۰۳-۲۱ (Nowruz ۱۴۰۵)', () => {
    const g = jalaliToGregorian(1405, 1, 1)
    expect(`${g.gy}-${String(g.gm).padStart(2, '0')}-${String(g.gd).padStart(2, '0')}`).toBe('2026-03-21')
  })
  it('۲۰۲۶-۱۲-۰۷ → ۱۴۰۵/۰۹/۱۶ (امروز سند پروژه)', () => {
    expect(gregorianToJalali(2026, 12, 7)).toEqual({ jy: 1405, jm: 9, jd: 16 })
  })
  it('رفت‌وبرگشت رفتاری روی بازه گسترده — تبدیل فقط از سرویس مرکزی', () => {
    for (let d = new Date('2024-01-01T00:00:00Z').getTime(); d <= new Date('2030-12-31T00:00:00Z').getTime(); d += 86400000 * 11) {
      const iso = new Date(d).toISOString().slice(0, 10)
      const j = toJalali(iso)
      expect(isValidJalali(j.jy, j.jm, j.jd)).toBe(true)
      expect(toIso(j.jy, j.jm, j.jd)).toBe(iso)
    }
  })
})

describe('سال کبیسه و طول ماه (بند ۹ — سال کبیسه)', () => {
  it('۱۴۰۳ کبیسه است — اسفند ۳۰ روز', () => {
    expect(isJalaliLeap(1403)).toBe(true)
    expect(jalaliMonthLength(1403, 12)).toBe(30)
    expect(isValidJalali(1403, 12, 30)).toBe(true)
  })
  it('۱۴۰۴ کبیسه نیست — اسفند ۲۹ روز', () => {
    expect(isJalaliLeap(1404)).toBe(false)
    expect(jalaliMonthLength(1404, 12)).toBe(29)
    expect(isValidJalali(1404, 12, 30)).toBe(false)
  })
  it('الگوی شناخته‌شده سال‌های کبیسه ۱۳۹۹ و ۱۴۰۸', () => {
    expect(isJalaliLeap(1399)).toBe(true)
    expect(isJalaliLeap(1408)).toBe(true)
  })
  it('شش ماه اول همیشه ۳۱ روز (بند ۹)', () => {
    for (let m = 1; m <= 6; m++) expect(jalaliMonthLength(1405, m)).toBe(31)
    for (let m = 7; m <= 11; m++) expect(jalaliMonthLength(1405, m)).toBe(30)
  })
})

describe('قالب نمایشی یکنواخت ۱۴۰۵/۰۹/۱۶ (DESIGN_SYSTEM بخش ۶.۲)', () => {
  it('formatJalali با ارقام فارسی و صفر پیشرو', () => {
    expect(formatJalali('2026-12-07')).toBe('۱۴۰۵/۰۹/۱۶')
  })
  it('formatJalaliLong «۱۶ آذر ۱۴۰۵»', () => {
    expect(formatJalaliLong('2026-12-07')).toBe('۱۶ آذر ۱۴۰۵')
  })
})

describe('تقویم شنبه‌محور (بند ۹ — شروع هفته شنبه)', () => {
  it('۲۰۲۶-۰۳-۲۱ (۱۴۰۵/۰۱/۰۱) شنبه است', () => {
    expect(weekDayIndex('2026-03-21')).toBe(0)
  })
  it('۲۰۲۶-۱۲-۰۷ دوشنبه است', () => {
    expect(weekDayIndex('2026-12-07')).toBe(2)
  })
  it('ماتریس آذر ۱۴۰۵ — ردیف اول با null شروع می‌شود و طول سطرها ۷ است', () => {
    const weeks = monthMatrix(1405, 9)
    expect(weeks[0][0]).toBeNull() // ۱۴۰۵/۰۹/۰۱ یکشنبه است
    expect(weeks[0][1]).toEqual(expect.objectContaining({ jd: 1, jm: 9, jy: 1405 }))
    for (const w of weeks) expect(w).toHaveLength(7)
    const cells = weeks.flat().filter(Boolean) as { jd: number }[]
    expect(cells).toHaveLength(30)
  })
})
