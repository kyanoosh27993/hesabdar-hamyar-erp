// حسابدار همیار ERP — فیلد مبلغ ریال/تومان (DESIGN_SYSTEM بخش ۹.۳؛ ADR-005/DEC-05)
// ذخیره = ریال (عدد صحیح)؛ تومان فقط لایه نمایش (۱۰۰۰ ریال = ۱۰۰ تومان)؛
// گرد کردن Half-Up مستند و واحد؛ اختلاط ریال/تومان در یک نما ممنوع.

import { groupFa, toEnDigits } from './digits'

export type MoneyUnit = 'rial' | 'toman'

export const UNIT_LABEL: Record<MoneyUnit, string> = { rial: 'ریال', toman: 'تومان' }

/** گرد کردن Half-Up — قاعده مستند واحد (DEC-05) */
export function roundHalfUp(value: number): number {
  return Math.sign(value) * Math.round(Math.abs(value) + Number.EPSILON)
}

/**
 * نمایش مبلغ ذخیره‌شده ریالی در واحد انتخابی.
 * رشته خروجی با ارقام فارسی و جداکننده ٬ است؛ واحد همیشه کنار مبلغ نشان داده می‌شود.
 */
export function displayMoney(rial: number, unit: MoneyUnit): { amount: string; unit: string } {
  if (!Number.isFinite(rial)) return { amount: '—', unit: UNIT_LABEL[unit] }
  const amount = unit === 'rial' ? rial : roundHalfUp(rial / 10)
  return { amount: groupFa(amount), unit: UNIT_LABEL[unit] }
}

/** نمایش رشته‌ای کامل «مبلغ + واحد» برای کارت‌ها و گزارش‌ها */
export function moneyFa(rial: number, unit: MoneyUnit = 'rial'): string {
  const { amount, unit: u } = displayMoney(rial, unit)
  return `${amount} ${u}`
}

/**
 * ورودی کاربر → عدد صحیح ریال ذخیره‌سازی.
 * ورودی همیشه در واحد نمایش فعلی تایپ می‌شود؛ نرمال به لاتین (بخش ۶.۲).
 */
export function parseMoneyInput(raw: string, unit: MoneyUnit): number | null {
  const cleaned = toEnDigits(raw).replace(/[,٬\s]/g, '')
  if (cleaned === '' || !/^-?\d+(\.\d+)?$/.test(cleaned)) return null
  const n = Number(cleaned)
  const rial = unit === 'rial' ? n : n * 10
  return roundHalfUp(rial)
}
