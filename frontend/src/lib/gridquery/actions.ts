// حسابدار همیار ERP — عملیات مجوزمحور ردیف بر اساس State Machine سند (DEC-09/ADR-009؛ بند ۳۵ و ۴۰)
// قاعده: actions[ردیف] = قواعد وضعیت ∩ مجوز کاربر؛ بازگشایی سند قطعی فقط پیش از ثبت دفاتر.
// مجموعه مجوز نمونه «کاربر نمونه UI-Sample-Data» است — RBAC واقعی فاز ۴ از /auth/me می‌آید.

import type { GridRowAction } from './types'

export type DocStatus = 'Draft' | 'Approved' | 'Finalized' | 'Locked' | 'Reopened'

/** قواعد وضعیت → عملیات مجاز (DEC-09 + دستور صاحب برنامه ۱۴۰۵/۰۹/۱۸:
 *  قفل فقط برای سند ثبت دائمی؛ گذار موقت→دائمی در store با گارد «مرتب‌شده بودن» کنترل می‌شود) */
export const STATUS_RULES: Record<DocStatus, GridRowAction[]> = {
  Draft: ['view', 'edit', 'delete', 'confirm', 'print', 'copy', 'history'],
  Approved: ['view', 'finalize', 'print', 'copy', 'history'],
  Finalized: ['view', 'lock', 'reopen', 'print', 'copy', 'history'], // reopen فقط preLedger؛ lock فقط دائمی
  Locked: ['view', 'print', 'history'],
  Reopened: ['view', 'edit', 'delete', 'confirm', 'print', 'copy', 'history'],
}

export const ALL_ACTIONS: GridRowAction[] = ['view', 'edit', 'delete', 'print', 'lock', 'reopen', 'confirm', 'finalize', 'copy', 'history']

export interface RowActionContext {
  preLedger?: boolean // سند قطعی هنوز در دفاتر ثبت نشده است
  sorted?: boolean // سند در بازه مرتب‌شده قرار گرفته (شرط ثبت دائمی — فاز ۳.۵)
}

/**
 * محاسبه عملیات ردیف: قواعد وضعیت ∩ مجوز کاربر (+ شرط preLedger برای بازگشایی).
 * permissions: مجموعه مجوزهای مؤثر کاربر (فاز ۳: کاربر نمونه با همه مجوزها).
 */
export function computeRowActions(
  status: DocStatus,
  permissions: ReadonlySet<GridRowAction>,
  ctx: RowActionContext = {},
): GridRowAction[] {
  const allowed = STATUS_RULES[status].filter((a) => permissions.has(a))
  if (allowed.includes('reopen') && status === 'Finalized' && ctx.preLedger !== true) {
    return allowed.filter((a) => a !== 'reopen')
  }
  return allowed
}

/** مجوزهای کاربر نمونه فاز ۳ (برچسب UI-Sample-Data) */
export const SAMPLE_USER_PERMISSIONS: ReadonlySet<GridRowAction> = new Set(ALL_ACTIONS)
