// حسابدار همیار ERP — ماتریس ارقام (DESIGN_SYSTEM بخش ۶.۲؛ قانون ۱ RULES)
// نمایش فارسی در UI؛ بانک/ذخیره‌سازی همیشه لاتین.

const FA_DIGITS = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹']

/** نمایش فارسی هر عدد/رشته (آرایه نمایشی — فقط لایه نمایش) */
export function toFaDigits(value: string | number): string {
  return String(value).replace(/\d/g, (d) => FA_DIGITS[Number(d)])
}

/** نرمال‌سازی ورودی کاربر به لاتین (DESIGN_SYSTEM بخش ۶.۲ — «ورودی کاربر نرمال به لاتین») */
export function toEnDigits(value: string): string {
  return value
    .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
}

/** هزارگان با جداکننده فارسی ٬ سپس ارقام فارسی — برای همه مبالغ نمایشی */
export function groupFa(value: number | string): string {
  const s = typeof value === 'number' ? Math.round(value).toString() : String(value)
  const [int, frac] = s.split('.')
  const grouped = int.replace(/\B(?=(\d{3})+(?!\d))/g, '٬')
  return toFaDigits(frac ? `${grouped}.${frac}` : grouped)
}

/** درصد نمایشی فارسی */
export function percentFa(value: number, fractionDigits = 0): string {
  return toFaDigits(value.toFixed(fractionDigits)) + '٪'
}
