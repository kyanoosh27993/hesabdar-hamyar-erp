// حسابدار همیار ERP — لایه ISO ذخیره‌سازی/تبادل (ADR-006/DEC-06 + Q11)
// تاریخ ذخیره‌سازی همیشه ISO میلادی است؛ نمایش فقط از سرویس تقویم مرکزی (Shamsi — ADR-015).
// این لایه تنها جای مجاز فرمت ISO در src است (گارد Shamsi — استثنای مستند).

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/

export function isValidIso(value: string): boolean {
  if (!ISO_RE.test(value)) return false
  const d = new Date(value + 'T00:00:00Z')
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

/** تاریخ امروز به ISO — منبع: ساعت سیستم کاربر */
export function todayIso(): string {
  return new Date().toISOString().slice(0, 10)
}

/** مقایسه رشته ISO بدون ساخت Date (fast path فیلترها) */
export function compareIso(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0
}

export function addDaysIso(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00Z')
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** شماره روز هفته ISO: 0=یکشنبه..6=شنبه (برای تقویم شنبه‌محور نگاشت می‌شود) */
export function isoWeekDaySundayBased(iso: string): number {
  return new Date(iso + 'T00:00:00Z').getUTCDay()
}
