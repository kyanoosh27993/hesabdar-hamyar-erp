// حسابدار همیار ERP — موتور مرتب‌سازی اسناد و شماره‌گذاری دائمی (دستور صاحب برنامه — بند مرتب‌سازی)
// قواعد عیناً از دستور صاحب برنامه:
//  ۱) مرتب‌سازی فقط بر اساس «تاریخ سند» انجام می‌شود، نه تاریخ ثبت در سیستم.
//  ۲) بازه قبلاً مرتب‌شده فقط وقتی دوباره مرتب می‌شود که سند جدیدی در همان بازه ثبت شده باشد؛
//     در غیر این صورت شماره اسناد بدون تغییر می‌ماند.
//  ۳) شماره جدیدِ پس از مرتب‌سازی، «شماره دائمی» سند می‌شود و در لاگ، شماره قبلی → شماره جدید ثبت می‌شود.
//  ۴) فقط اسناد مرتب‌شده مجاز به گذار «ثبت موقت → ثبت دائمی» هستند (قواعد وضعیت در actions.ts).
//  ۵) اسناد قفل‌شده از بازشماره‌گیری مستثنا هستند و شماره خود را حفظ می‌کنند.

import type { Doc, FiscalYear, SortRangeResult, SortRenumberItem } from './model'
import { compareIso } from '../iso/iso'

/** مرتب‌سازی پایدار بر اساس تاریخ سند (+ تساوی: لحظه ثبت، سپس شماره ثبت) */
function byDocDate(a: Doc, b: Doc): number {
  const d = compareIso(a.docDate, b.docDate)
  if (d !== 0) return d
  const t = a.registeredAt.localeCompare(b.registeredAt)
  if (t !== 0) return t
  return a.regNo - b.regNo
}

/** آیا بازه درخواستی داخل یک بازه مرتب‌شده موجود پوشش داده می‌شود؟ */
function coveringRange(fy: FiscalYear, from: string, to: string): FiscalYear['sortedRanges'][number] | undefined {
  return fy.sortedRanges.find((r) => compareIso(r.from, from) <= 0 && compareIso(r.to, to) >= 0)
}

/** آیا در بازه، سندی پس از sortedAtِ پوشش ثبت شده است؟ (ملاک: لحظه ثبت در سیستم) */
function hasNewDocsSince(docs: readonly Doc[], from: string, to: string, sinceIso: string): boolean {
  return docs.some(
    (d) =>
      compareIso(d.docDate, from) >= 0 &&
      compareIso(d.docDate, to) <= 0 &&
      d.status !== 'Locked' &&
      d.registeredAt > sinceIso,
  )
}

export interface SortPlan {
  assignments: { docId: string; newNo: number }[]
  result: SortRangeResult
  /** بازه پوشش‌دهنده (اگر موجود) برای ادغام در fy.sortedRanges */
  range: { from: string; to: string; sortedAt: string }
}

/**
 * برنامه مرتب‌سازی بازه [from, to] — تابع خالص (بدون اثر جانبی) تا در store اعمال و لاگ شود.
 * شماره‌گذاری: مجموعه شماره‌های فعلیِ اسنادِ در بازه (غیرقفل) بین همان اسناد بر اساس تاریخ سند
 * بازتوزیع می‌شود؛ اسناد بیرون بازه و اسناد قفل‌شده هیچ تغییری نمی‌کنند (بدون تداخل شماره).
 */
export function planSortRange(
  docs: readonly Doc[],
  fy: FiscalYear,
  from: string,
  to: string,
  nowIso: string,
): SortPlan {
  const inRange = docs.filter((d) => d.fyId === fy.id && compareIso(d.docDate, from) >= 0 && compareIso(d.docDate, to) <= 0)
  const cover = coveringRange(fy, from, to)

  // قاعده ۲ — بازه مرتب‌شده بدون سند جدید: بدون تغییر شماره‌ها
  if (cover && !hasNewDocsSince(docs, from, to, cover.sortedAt)) {
    return {
      assignments: [],
      result: { skippedNoNewDocs: true, changedCount: 0, renumbered: [], newlySortedCount: 0 },
      range: { from: cover.from, to: cover.to, sortedAt: cover.sortedAt },
    }
  }

  const renumberable = inRange.filter((d) => d.status !== 'Locked').sort(byDocDate)
  const numberPool = renumberable.map((d) => d.docNo).sort((a, b) => a - b)

  const assignments = renumberable.map((doc, i) => ({ docId: doc.id, newNo: numberPool[i] }))
  const renumbered: SortRenumberItem[] = []
  assignments.forEach((a, i) => {
    const doc = renumberable[i]
    if (doc.docNo !== a.newNo) {
      renumbered.push({ docId: a.docId, from: doc.docNo, to: a.newNo, docDate: doc.docDate })
    }
  })

  const newlySorted = renumberable.filter((d) => !d.sorted).length
  return {
    assignments,
    result: {
      skippedNoNewDocs: false,
      changedCount: renumbered.length,
      renumbered,
      newlySortedCount: newlySorted,
    },
    range: { from: cover?.from ?? from, to: cover?.to ?? to, sortedAt: nowIso },
  }
}
