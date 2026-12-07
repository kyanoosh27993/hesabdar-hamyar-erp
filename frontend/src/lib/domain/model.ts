// حسابدار همیار ERP — مدل دامنه سند حسابداری (فاز ۳.۵ اصلاحی — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۸)
// لایه دامنه سمت کلاینت روی داده نمونه برچسب‌دار: وقتی Backend فاز ۴ آماده شود همین تایپ‌ها
// قرارداد endpoint می‌شوند (ADR-018) و store با fetch جایگزین می‌شود بدون تغییر UI.
// قرارداد وضعیت‌ها عیناً DEC-09 است: Draft=ثبت موقت، Approved=تأییدشده، Finalized=ثبت دائمی، Locked=قفل، Reopened=بازگشایی‌شده.
import type { DocStatus } from '../gridquery/actions'

/** سال مالی — مرتب‌سازی و شماره‌گذاری دائمی در محدوده هر سال مالی مستقل است */
export interface FiscalYear {
  id: string
  label: string
  /** بازه‌های مرتب‌شده (شماره دائمی) — دستور صاحب برنامه: مرتب‌سازی بر اساس تاریخ سند */
  sortedRanges: SortedRange[]
}

export interface SortedRange {
  from: string // ISO — کران پایین بازه تاریخ سند (شامل)
  to: string // ISO — کران بالا بازه تاریخ سند (شامل)
  /** لحظه انجام آخرین مرتب‌سازی این بازه — ملاک تشخیص «سند جدید ثبت‌شده پس از مرتب‌سازی» */
  sortedAt: string // ISO datetime
}

export interface DocRow {
  id: string
  rowNo: number
  accountCode: string
  accountName: string
  tafsil: string
  costCenter: string
  project: string
  debit: number
  credit: number
}

export interface Doc {
  id: string
  fyId: string
  /** شماره ثبت — ترتیب ورود سند به سیستم (موقت) */
  regNo: number
  /** شماره دائمی سند — پس از مرتب‌سازی بازه‌ای که سند در آن قرار دارد؛ تا پیش از آن = regNo */
  docNo: number
  /** تاریخ سند — ملاک مرتب‌سازی (نه تاریخ ثبت) — دستور صاحب برنامه */
  docDate: string // ISO
  /** لحظه ثبت سند در سیستم — برای تشخیص «سند جدید در بازه مرتب‌شده» */
  registeredAt: string // ISO datetime
  registeredBy: string
  type: string
  status: DocStatus
  description: string
  rows: DocRow[]
  /** آیا سند در یک بازه مرتب‌شده قرار گرفته است — شرط لازم گذار موقت→دائمی */
  sorted: boolean
  /** سند هنوز در دفاتر قانونی ثبت نشده (بازگشایی/اصلاح فقط تا پیش از ثبت دفاتر) */
  preLedger: boolean
}

/** نگاشت وضعیت → برچسب فارسی (منبع واحد: labels.ts — اینجا فقط نوع) */
export type MoneyUnitLabel = 'ریال' | 'تومان'

export interface SortRenumberItem {
  docId: string
  from: number
  to: number
  docDate: string
}

/** نتیجه مرتب‌سازی یک بازه — دستور صاحب برنامه بند «مرتب‌سازی اسناد» */
export interface SortRangeResult {
  /** بازه قبلاً مرتب‌شده بود و هیچ سند جدیدی در آن بازه ثبت نشده — شماره‌ها تغییر نکرد */
  skippedNoNewDocs: boolean
  /** تعداد اسنادی که شماره دائمی‌شان عوض شد */
  changedCount: number
  /** جزئیات شماره قبلی → شماره جدید (منبع لاگ) */
  renumbered: SortRenumberItem[]
  /** اسنادی که در این بازه برای اولین بار شماره دائمی گرفتند (sorted=true شدند) */
  newlySortedCount: number
}
