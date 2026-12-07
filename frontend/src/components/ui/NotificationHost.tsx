// حسابدار همیار ERP — میزبان اعلان/Toast (بخش ۹.۶ — پله notification؛ aria-live؛ RTL)
import { useEffect } from 'react'
import { useSessionStore, type ToastItem, type ToastType } from '../../store/session'
import { cssVars } from './portal'
import { IconInfo, IconCheck, IconAlert, IconX } from '../icons'

const AUTO_DISMISS_MS = 5000

const TYPE_ICON: Record<ToastType, typeof IconInfo> = {
  info: IconInfo,
  success: IconCheck,
  warning: IconAlert,
  danger: IconAlert,
}

const TYPE_ROLE: Record<ToastType, 'status' | 'alert'> = {
  info: 'status',
  success: 'status',
  warning: 'alert',
  danger: 'alert',
}

function Toast({ toast }: { toast: ToastItem }) {
  const dismiss = useSessionStore((s) => s.dismissToast)
  useEffect(() => {
    const t = setTimeout(() => dismiss(toast.id), AUTO_DISMISS_MS)
    return () => clearTimeout(t)
  }, [dismiss, toast.id])
  const Icon = TYPE_ICON[toast.type]
  return (
    <li className={`hd-toast hd-toast--${toast.type}`} role={TYPE_ROLE[toast.type]}>
      <Icon className="hd-toast__icon" />
      <span className="hd-toast__content">
        <span className="hd-toast__title">{toast.title}</span>
        {toast.message && <span className="hd-toast__message">{toast.message}</span>}
      </span>
      <button
        type="button"
        className="hd-toast__close"
        aria-label="بستن اعلان"
        onClick={() => dismiss(toast.id)}
      >
        <IconX />
      </button>
    </li>
  )
}

export function NotificationHost() {
  const toasts = useSessionStore((s) => s.toasts)
  return (
    <div
      className="hd-notifications"
      style={cssVars({ zIndex: 'var(--hd-z-notification)' })}
      dir="rtl"
      lang="fa"
    >
      <div role="region" aria-label="اعلان‌ها" className="hd-notifications__region">
        <div aria-live="polite" className="hd-notifications__live">
          {toasts.length > 0 && (
            <ul className="hd-notifications__list">
              {toasts.map((t) => (
                <Toast key={t.id} toast={t} />
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
