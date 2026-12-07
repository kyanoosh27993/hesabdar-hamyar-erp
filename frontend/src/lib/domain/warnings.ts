// حسابدار همیار ERP — هشدارهای مالی فرم سند و کدینگ (فاز ۳.۵ نسخه ۲ + فاز ۴-الف — دستور صاحب برنامه)
// ۱) هشدار مغایرت ماهیت حساب: حسابی که ماهیت آن بدهکار است نباید بستانکار شود و برعکس؛ فقط حساب با ماهیت «هر دو» هر دو سمت را می‌پذیرد.
//    ماهیت مؤثر از درخت کدینگ یونیک (کل → معین) با بازنویسی کاربر خوانده می‌شود — فاز ۴-الف.
// ۲) هشدار شماره سند جاافتاده و پیشنهاد ثبت سند جدید با همان شماره.
// ۳) تشخیص ثبت سند در بازه مرتب‌شده (برای هشدار پیش از ثبت و الزام مرتب‌سازی مجدد پس از آن).
import type { Doc, FiscalYear } from './model'
import type { CodingData, AccountNature } from '../coding/coding'
import { natureOfAccount } from '../coding/coding'
import { compareIso } from '../iso/iso'

export const NATURE_LABEL: Record<AccountNature, string> = {
  debit: 'بدهکار',
  credit: 'بستانکار',
  both: 'هر دو (ماهیت مرکب)',
}

/** ماهیت مؤثر حساب = بازنویسی کاربر در کدینگ، وگرنه ماهیت گره کدینگ، وگرنه ماهیت والد */
export function effectiveNature(
  data: CodingData,
  code: string,
  overrides: Readonly<Record<string, AccountNature>> = {},
): AccountNature {
  return natureOfAccount(data, code, overrides)
}

export interface NatureMismatch {
  rowNo: number
  accountCode: string
  accountName: string
  side: 'debit' | 'credit'
  nature: AccountNature
}

/** کنترل ماهیت هر ردیف — سمت مخالف ماهیت حساب، مغایرت است (دستور صاحب برنامه بند ۲) */
export function checkRowsNature(
  rows: { rowNo: number; accountCode: string; accountName: string; debit: number; credit: number }[],
  data: CodingData,
  overrides: Readonly<Record<string, AccountNature>> = {},
): NatureMismatch[] {
  const out: NatureMismatch[] = []
  for (const r of rows) {
    const nature = effectiveNature(data, r.accountCode, overrides)
    if (r.debit > 0 && nature === 'credit') out.push({ rowNo: r.rowNo, accountCode: r.accountCode, accountName: r.accountName, side: 'debit', nature })
    if (r.credit > 0 && nature === 'debit') out.push({ rowNo: r.rowNo, accountCode: r.accountCode, accountName: r.accountName, side: 'credit', nature })
  }
  return out
}

/** شماره‌های ثبت جاافتاده در بازه [کمینه..بیشینه] شماره‌های فعلی سال مالی (مثلاً پس از حذف سند) */
export function findGapNos(docs: readonly Doc[], fyId: string): number[] {
  const nos = docs.filter((d) => d.fyId === fyId).map((d) => d.regNo).sort((a, b) => a - b)
  if (nos.length === 0) return []
  const min = nos[0]
  const max = nos[nos.length - 1]
  const taken = new Set(nos)
  const gaps: number[] = []
  for (let n = min; n <= max; n++) {
    if (!taken.has(n)) gaps.push(n)
  }
  return gaps
}

/** پیشنهاد شماره ثبت سند جدید: کوچک‌ترین شماره جاافتاده، وگرنه بیشینه + ۱ (دستور صاحب برنامه بند ۱) */
export function suggestNextRegNo(docs: readonly Doc[], fyId: string): number {
  const gaps = findGapNos(docs, fyId)
  if (gaps.length > 0) return gaps[0]
  const max = Math.max(0, ...docs.filter((d) => d.fyId === fyId).map((d) => d.regNo))
  return max + 1
}

/** بازه مرتب‌شده‌ای که تاریخ سند در آن قرار دارد (برای هشدار ثبت در بازه دائمی‌شده) */
export function coveringSortedRange(fy: FiscalYear, docDate: string): FiscalYear['sortedRanges'][number] | undefined {
  return fy.sortedRanges.find((r) => compareIso(r.from, docDate) <= 0 && compareIso(r.to, docDate) >= 0)
}
