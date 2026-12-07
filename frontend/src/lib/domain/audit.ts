// حسابدار همیار ERP — لاگ ممیزی دقیق (دستور صاحب برنامه بند «لاگ فایل بسیار دقیق»)
// هر ورودی لاگ باید دقیقاً نشان دهد چه کاربری، در چه تاریخی و ساعتی، چه چیزی را به چه چیزی تغییر داده
// (حساب فلان به حساب فلان، مبلغ فلان به مبلغ فلان، تفضیلی فلان به تفضیلی فلان، حذف ردیف/سند، جابجایی شماره‌ها)
// و برای هر ورودیِ برگشت‌پذیر داده بازگردانی (rollback) نگه داشته می‌شود با رعایت نکات ایمنی مالی/مالیاتی.

import type { Doc, DocRow } from './model'

export type AuditAction =
  | 'create' // ثبت سند جدید
  | 'update' // ویرایش سربرگ/ردیف‌ها
  | 'addRow' // افزودن ردیف
  | 'deleteRow' // حذف ردیف از سند
  | 'moveRow' // جابجایی سطر بالا/پایین
  | 'deleteDoc' // حذف کامل سند
  | 'restoreDoc' // بازیابی سند حذف‌شده
  | 'sort' // مرتب‌سازی اسناد و تخصیص شماره دائمی
  | 'status' // گذار وضعیت (تأیید / موقت→دائمی / بازگشایی)
  | 'lock' // قفل‌کردن سند دائمی
  | 'unlock' // بازکردن قفل
  | 'copyIn' // کپی سند کامل یا ردیف‌های انتخابی از سند دیگر
  | 'rollback' // بازگردانی یک ورودی لاگ قبلی
  | 'coding' // تغییر ماهیت حساب در کدینگ

export const AUDIT_ACTION_LABEL: Record<AuditAction, string> = {
  create: 'ثبت سند',
  update: 'ویرایش سند',
  addRow: 'افزودن ردیف',
  deleteRow: 'حذف ردیف',
  moveRow: 'جابجایی سطر',
  deleteDoc: 'حذف سند',
  restoreDoc: 'بازیابی سند حذف‌شده',
  sort: 'مرتب‌سازی اسناد',
  status: 'تغییر وضعیت سند',
  lock: 'قفل‌کردن سند',
  unlock: 'بازکردن قفل سند',
  copyIn: 'کپی از سند دیگر',
  rollback: 'بازگردانی تغییر',
  coding: 'کدینگ حساب‌ها',
}

/** یک تغییر اتمی: از چه مقداری به چه مقداری (برچسب فارسی مقادیر در summary) */
export interface AuditChange {
  /** نام فیلد فارسی — نمونه: «حساب»، «مبلغ بدهکار»، «تفصیلی»، «شرح سند»، «شماره سند» */
  field: string
  /** شماره ردیف سند اگر تغییر متعلق به یک ردیف است */
  rowNo?: number
  from: string
  to: string
}

/** داده بازگردانی — عکس دقیق عملیات با نکات ایمنی (بخش ایمنی در store.ts) */
export interface RollbackData {
  docId: string
  /** سند کامل پیش از عملیات — برای بازیابی حذف کامل سند */
  docSnapshot?: Doc
  /** وضعیت پیش از گذار وضعیت */
  prevStatus?: Doc['status']
  /** سربرگ پیش از ویرایش */
  prevHeader?: { docDate?: string; description?: string; type?: string }
  /** ردیف‌های کامل پیش از ویرایش ردیف‌ها */
  prevRows?: DocRow[]
  /** ردیف حذف‌شده و جایگاه آن */
  deletedRow?: { row: DocRow; position: number }
  /** جابجایی سطر: مبنای بازگشت (from/to شماره ردیف) */
  movedRow?: { rowId: string; fromRowNo: number; toRowNo: number }
}

export interface AuditEntry {
  id: string
  /** لحظه دقیق عملیات — ISO datetime */
  at: string
  user: string
  action: AuditAction
  /** برچسب فارسی عملیات */
  actionLabel: string
  docId: string
  /** شماره سند در لحظه ثبت لاگ */
  docNo: number
  fyId: string
  /** جمله فارسی کاملِ رویداد */
  summary: string
  /** ریز تغییرات from→to */
  changes: AuditChange[]
  /** آیا این ورودی قابلیت بازگردانی دارد */
  reversible: boolean
  rollback?: RollbackData
}

let seq = 0

export function makeAuditId(): string {
  seq += 1
  return `AUD-${String(seq).padStart(6, '0')}`
}

/** ساخت ورودی لاگ با برچسب فارسی — کاربر و لحظه از فراخوان می‌آید */
export function buildAuditEntry(input: {
  at: string
  user: string
  action: AuditAction
  docId: string
  docNo: number
  fyId: string
  summary: string
  changes?: AuditChange[]
  reversible?: boolean
  rollback?: RollbackData
}): AuditEntry {
  return {
    id: makeAuditId(),
    at: input.at,
    user: input.user,
    action: input.action,
    actionLabel: AUDIT_ACTION_LABEL[input.action],
    docId: input.docId,
    docNo: input.docNo,
    fyId: input.fyId,
    summary: input.summary,
    changes: input.changes ?? [],
    reversible: input.reversible ?? false,
    rollback: input.rollback,
  }
}

/** جمله استاندارد تغییر مقداری — «حساب «الف» به «ب» تغییر کرد» */
export function describeChange(c: AuditChange): string {
  const row = c.rowNo !== undefined ? ` (ردیف ${c.rowNo})` : ''
  return `${c.field}${row} از «${c.from}» به «${c.to}» تغییر کرد`
}
