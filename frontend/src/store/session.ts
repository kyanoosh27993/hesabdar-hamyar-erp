// حسابدار همیار ERP — store نشست (بند ۳۳؛ PHASE3_PLAN گام ۳-۵)
// ناوبری داخلی بدون router خارجی؛ حالت Sidebar؛ مجوز نمونه فرم‌ها؛ واحد پول نمایشی؛ میزبان Toast.
// مجوزها/نقش «کاربر نمونه» برچسب‌دار UI-Sample-Data است — RBAC واقعی فاز ۴ از /auth/me می‌آید.
import { create } from 'zustand'
import type { MoneyUnit } from '../lib/money'
import { SAMPLE_USER_PERMISSIONS } from '../lib/gridquery/actions'
import type { GridRowAction } from '../lib/gridquery/types'
import type { NavId, CodingPageId } from '../lib/labels'

/** صفحات فاز ۳ — چهار صفحه مرجع + «مشاهده سند» (پیشنهاد R21) + صفحات drill-down کدینگ یونیک (فاز ۴-الف) */
export type AppPage = NavId | 'doc-view' | CodingPageId

export type ToastType = 'info' | 'success' | 'warning' | 'danger'

export interface ToastItem {
  id: number
  type: ToastType
  title: string
  message?: string
}

/** مجوز فرم‌های نمونه — مطابق الگوی form.F{FormNo} (بند ۴۰) — F13: لاگ تغییرات، F14: کدینگ */
export const SAMPLE_FORM_PERMISSIONS = ['F00', 'F11', 'F12', 'F51', 'F13', 'F14']

export const SAMPLE_USER_LABEL = 'کاربر نمونه'
export const SAMPLE_ROLE_LABEL = 'حسابدار (UI-Sample-Data)'

interface SessionState {
  page: AppPage
  viewingDocId: string | null
  /** سند در حال ویرایش در فرم ثبت/ویرایش — null یعنی ثبت سند جدید */
  editingDocId: string | null
  sidebarOpen: boolean
  sidebarIconMode: boolean
  pinned: string[]
  moneyUnit: MoneyUnit
  formPermissions: Set<string>
  rowPermissions: ReadonlySet<GridRowAction>
  helpOpen: boolean
  toasts: ToastItem[]
  navigate: (page: AppPage) => void
  openDoc: (docId: string) => void
  openDocForEdit: (docId: string) => void
  backToDocuments: () => void
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  toggleIconMode: () => void
  togglePin: (id: string) => void
  setMoneyUnit: (unit: MoneyUnit) => void
  setFormPermissions: (forms: string[]) => void
  hasFormPermission: (formNo: string) => boolean
  setHelpOpen: (open: boolean) => void
  pushToast: (t: Omit<ToastItem, 'id'>) => void
  dismissToast: (id: number) => void
}

let toastSeq = 0

export const useSessionStore = create<SessionState>()((set, get) => ({
  page: 'dashboard',
  viewingDocId: null,
  editingDocId: null,
  sidebarOpen: true,
  sidebarIconMode: false,
  pinned: [],
  moneyUnit: 'rial',
  formPermissions: new Set(SAMPLE_FORM_PERMISSIONS),
  rowPermissions: SAMPLE_USER_PERMISSIONS,
  helpOpen: false,
  toasts: [],
  navigate: (page) =>
    set({ page, viewingDocId: page === 'doc-view' ? get().viewingDocId : null, editingDocId: null }),
  openDoc: (docId) => set({ page: 'doc-view', viewingDocId: docId, editingDocId: null }),
  openDocForEdit: (docId) => set({ page: 'doc-new', viewingDocId: null, editingDocId: docId }),
  backToDocuments: () => set({ page: 'documents', viewingDocId: null, editingDocId: null }),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  toggleIconMode: () => set((s) => ({ sidebarIconMode: !s.sidebarIconMode })),
  togglePin: (id) =>
    set((s) => ({ pinned: s.pinned.includes(id) ? s.pinned.filter((p) => p !== id) : [...s.pinned, id] })),
  setMoneyUnit: (unit) => set({ moneyUnit: unit }),
  setFormPermissions: (forms) => set({ formPermissions: new Set(forms) }),
  hasFormPermission: (formNo) => get().formPermissions.has(formNo),
  setHelpOpen: (open) => set({ helpOpen: open }),
  pushToast: (t) => {
    toastSeq += 1
    const id = toastSeq
    set((s) => ({ toasts: [...s.toasts.slice(-4), { ...t, id }] }))
  },
  dismissToast: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))
