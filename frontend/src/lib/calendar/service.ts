// حسابدار همیار ERP — سرویس مرکزی تقویم (بند ۹ پرامپت مادر؛ ADR-006/DEC-06؛ DESIGN_SYSTEM بخش ۹.۲)
// تنها نقطه تغذیه ShamsiDateField و هر نمایش تاریخ در UI (گارد Shamsi — ADR-015).
// شنبه اولین روز هفته؛ تعطیلات فاز ۳ «نمونه برچسب‌دار» است (نیازمند داده رسمی — بند ۹).

import { gregorianToJalali, jalaliToGregorian, isJalaliLeap, jalaliMonthLength, isValidJalali, type JDate } from './jalali'
import { isoWeekDaySundayBased } from '../iso/iso'
import { toFaDigits } from '../digits'

export const JALALI_MONTHS = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند']
/** هفته شنبه‌محور — ترتیب ستون‌های تقویم از راست به چپ */
export const WEEK_DAYS = ['شنبه', 'یکشنبه', 'دوشنبه', 'سه‌شنبه', 'چهارشنبه', 'پنجشنبه', 'جمعه']

/** شماره روز هفته شنبه‌محور: 0=شنبه … 6=جمعه */
export function weekDayIndex(iso: string): number {
  const d = isoWeekDaySundayBased(iso) // 0=Sunday..6=Saturday
  return (d + 1) % 7 // Saturday→0, Sunday→1, …, Friday→6
}

/** ISO میلادی → تاریخ جلالی */
export function toJalali(iso: string): JDate {
  const [gy, gm, gd] = iso.split('-').map(Number)
  return gregorianToJalali(gy, gm, gd)
}

/** تاریخ جلالی → ISO میلادی (ذخیره‌سازی) */
export function toIso(jy: number, jm: number, jd: number): string {
  const g = jalaliToGregorian(jy, jm, jd)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${g.gy}-${p(g.gm)}-${p(g.gd)}`
}

/** قالب نمایشی یکنواخت شمسی: ۱۴۰۵/۰۹/۱۶ (DESIGN_SYSTEM بخش ۶.۲) */
export function formatJalali(iso: string): string {
  const { jy, jm, jd } = toJalali(iso)
  const p = (n: number) => toFaDigits(String(n).padStart(2, '0'))
  return `${toFaDigits(jy)}/${p(jm)}/${p(jd)}`
}

/** قالب بلند: ۱۶ آذر ۱۴۰۵ */
export function formatJalaliLong(iso: string): string {
  const { jy, jm, jd } = toJalali(iso)
  return `${toFaDigits(jd)} ${JALALI_MONTHS[jm - 1]} ${toFaDigits(jy)}`
}

/** ماتریس ماه برای تقویم popover — هفته‌های شنبه‌محور؛ سلول‌های خارج ماه null */
export interface CalendarCell { jy: number; jm: number; jd: number; iso: string; weekDay: number }
export function monthMatrix(jy: number, jm: number): (CalendarCell | null)[][] {
  const len = jalaliMonthLength(jy, jm)
  const firstIso = toIso(jy, jm, 1)
  const firstIdx = weekDayIndex(firstIso)
  const cells: (CalendarCell | null)[] = Array.from({ length: firstIdx }, () => null)
  for (let d = 1; d <= len; d++) {
    const iso = toIso(jy, jm, d)
    cells.push({ jy, jm, jd: d, iso, weekDay: weekDayIndex(iso) })
  }
  while (cells.length % 7 !== 0) cells.push(null)
  const weeks: (CalendarCell | null)[][] = []
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7))
  return weeks
}

/**
 * تعطیلات رسمی فاز ۳ — **داده نمونه برچسب‌دار (UI-Sample-Data)**؛ در فاز ۵ با داده رسمی
 * (تقویم OFFICIAL — DEC-06) جایگزین می‌شود. هیچ قانون مالیاتی/تعطیلی قطعی ادعا نمی‌شود.
 */
const SAMPLE_HOLIDAYS = new Set<string>([
  '2026-03-21', '2026-03-22', '2026-03-23', '2026-03-24', // نوروز ۱۴۰۵ (نمونه)
  '2026-03-30', // سیزده بدر (نمونه)
  '2026-06-03', // نمونه
  '2026-09-15', // نمونه
])

export function isSampleHoliday(iso: string): boolean {
  return SAMPLE_HOLIDAYS.has(iso)
}

export { isJalaliLeap, jalaliMonthLength, isValidJalali }
