// حسابدار همیار ERP — برچسب‌های فارسی مشترک (منبع واحد متن‌های وضعیت/عملیات/نوع سند)
// همه متن‌های UI از همین فایل می‌آیند؛ رشته فارسی پراکنده در کامپوننت‌ها ممنوع نیست اما برچسب‌های قراردادی فقط اینجا.

import type { DocStatus } from './gridquery/actions'
import type { GridRowAction } from './gridquery/types'

export const PRODUCT_NAME = 'حسابدار همیار ERP'
export const SAMPLE_DATA_LABEL = 'UI-Sample-Data — داده نمونه نمایشی'
export const SAMPLE_DATA_NOTE =
  'این صفحه با داده نمونه نمایشی اجرا می‌شود (ADR-010/DEC-10)؛ منطق مالی واقعی Pending تا فاز ۵ است و هیچ قابلیت نهایی‌ای ادعا نمی‌شود.'

export const DOC_STATUS_LABEL: Record<DocStatus, string> = {
  Draft: 'پیش‌نویس',
  Approved: 'تأییدشده',
  Finalized: 'قطعی',
  Locked: 'قفل',
  Reopened: 'بازگشایی‌شده',
}

export const DOC_TYPE_LABEL: Record<string, string> = {
  manual: 'دستی',
  sales: 'فروش',
  purchase: 'خرید',
  receipt: 'دریافت',
  payment: 'پرداخت',
  payroll: 'حقوق و دستمزد',
  inventory: 'انبار',
  closing: 'بستن حساب‌های موقت',
}

export const ACTION_LABEL: Record<GridRowAction, string> = {
  view: 'مشاهده',
  edit: 'ویرایش',
  delete: 'حذف',
  print: 'چاپ',
  lock: 'قفل',
  reopen: 'بازگشایی',
  confirm: 'تأیید',
  finalize: 'ثبت دائمی',
  copy: 'کپی',
  history: 'تاریخچه',
  restore: 'بازگردانی',
}

/** عملیات‌هایی که آیکن جهت‌دار ندارند — هرگز در RTL آینه نمی‌شوند (DESIGN_SYSTEM بخش ۶.۳) */
export const NON_DIRECTIONAL_ACTIONS: ReadonlySet<GridRowAction> = new Set([
  'view', 'edit', 'delete', 'print', 'lock', 'confirm', 'finalize', 'copy', 'history', 'reopen', 'restore',
])

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'داشبورد', formNo: 'F00' },
  { id: 'documents', label: 'فهرست اسناد حسابداری', formNo: 'F12' },
  { id: 'doc-new', label: 'ثبت سند حسابداری', formNo: 'F11' },
  { id: 'profit-loss', label: 'گزارش سود و زیان', formNo: 'F51' },
  { id: 'audit-log', label: 'لاگ تغییرات و بازگردانی', formNo: 'F13' },
  { id: 'coding', label: 'کدینگ حساب‌ها و سرفصل‌ها', formNo: 'F14' },
] as const

export type NavId = (typeof NAV_ITEMS)[number]['id']

export const MODULE_TITLE: Record<NavId, string> = {
  dashboard: 'داشبورد',
  documents: 'فهرست اسناد حسابداری',
  'doc-new': 'ثبت سند حسابداری',
  'profit-loss': 'گزارش سود و زیان',
  'audit-log': 'لاگ تغییرات و بازگردانی',
  coding: 'کدینگ حساب‌ها و سرفصل‌ها',
}

// ---------- صفحات drill-down کدینگ یونیک (فاز ۴-الف) ----------
/** صفحه گروه‌ها نقطه ورود است؛ کل/معین/معین۲/تفصیلی با drill-down از سطرها باز می‌شوند */
export const CODING_PAGES = ['coding-groups', 'coding-kl', 'coding-moin', 'coding-moin2', 'coding-tafsili'] as const

export type CodingPageId = (typeof CODING_PAGES)[number]

export const CODING_PAGE_TITLE: Record<CodingPageId, string> = {
  'coding-groups': 'کدینگ حساب‌ها و سرفصل‌ها — گروه‌ها',
  'coding-kl': 'کدینگ حساب‌ها — حساب‌های کل',
  'coding-moin': 'کدینگ حساب‌ها — حساب‌های معین',
  'coding-moin2': 'کدینگ حساب‌ها — حساب‌های معین ۲',
  'coding-tafsili': 'کدینگ حساب‌ها — حساب‌های تفصیلی',
}
