// حسابدار همیار ERP — Modal (بخش ۹.۹ — Strong + focus-trap کامل + Esc + بازگشت فوکوس + aria-modal)
// پله‌های modal-backdrop/modal نردبان z؛ دیالوگ دومرحله‌ای قطعی‌کردن سند روی همین کامپوننت است.
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { Portal, cssVars } from './portal'
import { Button } from './Button'
import { IconX } from '../icons'

export interface ModalProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  size?: 'md' | 'lg'
}

const FOCUSABLE = 'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'

export function Modal({ open, onClose, title, children, footer, size = 'md' }: ModalProps) {
  const layerRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  const restoreRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!open) return
    restoreRef.current = document.activeElement as HTMLElement | null
    const layer = layerRef.current
    const focusables = () =>
      Array.from(layer?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(
        (el) => !el.hasAttribute('disabled') && el.getAttribute('aria-disabled') !== 'true',
      )
    const first = focusables()[0]
    ;(first ?? layer)?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onClose()
        return
      }
      if (e.key !== 'Tab') return
      const list = focusables()
      if (list.length === 0) return
      const current = document.activeElement as HTMLElement | null
      const idx = current ? list.indexOf(current) : -1
      if (e.shiftKey) {
        if (idx <= 0) {
          e.preventDefault()
          list[list.length - 1].focus()
        }
      } else if (idx === list.length - 1 || idx === -1) {
        e.preventDefault()
        list[0].focus()
      }
    }
    document.addEventListener('keydown', onKey, true)
    return () => {
      document.removeEventListener('keydown', onKey, true)
      restoreRef.current?.focus?.()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <Portal>
      <div
        className="hd-modal-backdrop"
        style={cssVars({ zIndex: 'var(--hd-z-modal-backdrop)' })}
        onMouseDown={(e) => {
          if (e.target === e.currentTarget) onClose()
        }}
        aria-hidden="true"
      />
      <div
        ref={layerRef}
        dir="rtl"
        lang="fa"
        className="hd-modal-layer"
        style={cssVars({ zIndex: 'var(--hd-z-modal)' })}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
      >
        <div className={['hd-modal', 'hd-glass-strong', size === 'lg' ? 'hd-modal--lg' : ''].filter(Boolean).join(' ')}>
          <header className="hd-modal__header">
            <h2 className="hd-modal__title" id={titleId}>
              {title}
            </h2>
            <Button variant="ghost" size="sm" aria-label="بستن گفت‌وگو" onClick={onClose} icon={<IconX />} />
          </header>
          <div className="hd-modal__body">{children}</div>
          {footer && <footer className="hd-modal__footer">{footer}</footer>}
        </div>
      </div>
    </Portal>
  )
}
