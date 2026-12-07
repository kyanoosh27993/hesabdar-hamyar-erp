// حسابدار همیار ERP — پورتال مشترک (DESIGN_SYSTEM بخش ۶.۳)
// هر لایه شناور (Tooltip/Popover/Modal/Toast) به body منتقل می‌شود و dir="rtl" + lang="fa" حمل می‌کند.
import { createPortal } from 'react-dom'
import type { ReactNode } from 'react'

export function Portal({ children }: { children: ReactNode }) {
  return createPortal(
    <div dir="rtl" lang="fa" data-hd-portal="true">
      {children}
    </div>,
    document.body,
  )
}

/** تبدیل متغیرهای CSS سفارشی به style معتبر React (فقط توکن‌ها در مقدار) */
export function cssVars(obj: Record<string, string | number>): React.CSSProperties {
  return obj as unknown as React.CSSProperties
}
