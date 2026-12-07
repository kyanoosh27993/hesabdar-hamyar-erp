// حسابدار همیار ERP — Popover/Dropdown (بخش ۴.۱ — سطح Standard گلس؛ portal با dir=rtl؛ پله popover)
// بستن با Esc / کلیک بیرون؛ بازگشت فوکوس به عنصر فراخوان؛ موقعیت با متغیرهای runtime (بدون مقدار خام).
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { Portal, cssVars } from './portal'

export interface PopoverProps {
  open: boolean
  onClose: () => void
  /** عنصر مرجع موقعیت (anchor) */
  anchorRef: RefObject<HTMLElement | null>
  children: ReactNode
  /** برچسب دسترس‌پذیری پنل */
  label: string
  role?: 'dialog' | 'menu' | 'listbox'
  /** برآورد عرض برای گیر نیفتادن در لبه — مقدار واقعی پس از mount سنجیده می‌شود */
  className?: string
}

export function Popover({ open, onClose, anchorRef, children, label, role = 'dialog', className }: PopoverProps) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState<{ top: number; inlineStart: number } | null>(null)

  useLayoutEffect(() => {
    if (!open) {
      setPos(null)
      return
    }
    const compute = () => {
      const a = anchorRef.current
      const w = wrapRef.current
      if (!a) return
      const r = a.getBoundingClientRect()
      const innerW = window.innerWidth
      const innerH = window.innerHeight
      const width = w?.offsetWidth ?? 0
      const height = w?.offsetHeight ?? 0
      // در RTL، inline-start سمت راست است — لبه راست پنل با لبه راست anchor هم‌تراز می‌شود
      let inlineStart = innerW - r.right
      if (width > 0) inlineStart = Math.max(8, Math.min(inlineStart, innerW - width - 8))
      let top = r.bottom
      if (height > 0 && top + height > innerH - 8) {
        top = Math.max(8, r.top - height - 8)
      }
      setPos({ top: Math.round(top), inlineStart: Math.round(inlineStart) })
    }
    compute()
    // پس از mount عرض واقعی مشخص می‌شود — یک بازمحاسبه
    const raf = requestAnimationFrame(compute)
    return () => cancelAnimationFrame(raf)
  }, [open, anchorRef])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        anchorRef.current?.focus()
      }
    }
    const onDown = (e: MouseEvent) => {
      const t = e.target as Node
      if (wrapRef.current?.contains(t)) return
      if (anchorRef.current?.contains(t)) return
      onClose()
    }
    document.addEventListener('keydown', onKey, true)
    document.addEventListener('mousedown', onDown, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      document.removeEventListener('mousedown', onDown, true)
    }
  }, [open, onClose, anchorRef])

  if (!open) return null

  const style = pos
    ? cssVars({
        '--hd-pop-y': `${pos.top}px`,
        '--hd-pop-x': `${pos.inlineStart}px`,
        '--hd-pop-ready': 'visible',
      })
    : cssVars({ '--hd-pop-ready': 'hidden' })

  return (
    <Portal>
      <div
        ref={wrapRef}
        className={['hd-pop-layer', className ?? ''].filter(Boolean).join(' ')}
        role={role}
        aria-label={label}
        style={style}
      >
        {children}
      </div>
    </Portal>
  )
}
