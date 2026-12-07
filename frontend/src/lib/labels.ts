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
}

export const ACTION_LABEL: Record<GridRowAction, string> = {
  view: 'مشاهده',
  edit: 'ویرایش',
  delete: 'حذف',
  print: 'چاپ',
  lock: 'قفل',
  reopen: 'بازگشایی',
  confirm: 'تأیید',
  finalize: 'قطعی‌کردن',
  copy: 'کپی',
  history: 'تاریخچه',
}

/** عملیات‌هایی که آیکن جهت‌دار ندارند — هرگز در RTL آینه نمی‌شوند (DESIGN_SYSTEM بخش ۶.۳) */
export const NON_DIRECTIONAL_ACTIONS: ReadonlySet<GridRowAction> = new Set([
  'view', 'edit', 'delete', 'print', 'lock', 'confirm', 'finalize', 'copy', 'history', 'reopen',
])

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'داشبورد', formNo: 'F00' },
  { id: 'documents', label: 'فهرست اسناد حسابداری', formNo: 'F12' },
  { id: 'doc-new', label: 'ثبت سند حسابداری', formNo: 'F11' },
  { id: 'profit-loss', label: 'گزارش سود و زیان', formNo: 'F51' },
] as const

export type NavId = (typeof NAV_ITEMS)[number]['id']

export const MODULE_TITLE: Record<NavId, string> = {
  dashboard: 'داشبورد',
  documents: 'فهرست اسناد حسابداری',
  'doc-new': 'ثبت سند حسابداری',
  'profit-loss': 'گزارش سود و زیان',
}
