// حسابدار همیار ERP — Tooltip (بخش ۹.۸) — portal با dir=rtl، پله tooltip، تأخیر کوتاه
// الزام بند ۳۵: تمام آیکن‌های عملیات Grid Tooltip دارند.
import { cloneElement, useEffect, useId, useRef, useState, isValidElement, type ReactElement, type MouseEvent as ReactMouseEvent, type KeyboardEvent as ReactKeyboardEvent } from 'react'
import { Portal, cssVars } from './portal'

export interface TooltipProps {
  label: string
  children: ReactElement
  side?: 'top' | 'bottom'
}

const SHOW_DELAY_MS = 150

interface TriggerHandlers {
  onMouseEnter?: (e: ReactMouseEvent<HTMLElement>) => void
  onMouseLeave?: (e: ReactMouseEvent<HTMLElement>) => void
  onFocus?: (e: React.FocusEvent<HTMLElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLElement>) => void
  onKeyDown?: (e: ReactKeyboardEvent<HTMLElement>) => void
  'aria-describedby'?: string
}

export function Tooltip({ label, children, side = 'top' }: TooltipProps) {
  const [visible, setVisible] = useState(false)
  const [anchor, setAnchor] = useState<HTMLElement | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tipId = useId()

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current)
    }
  }, [])

  const scheduleShow = (el: HTMLElement) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => {
      setAnchor(el)
      setVisible(true)
    }, SHOW_DELAY_MS)
  }
  const hide = () => {
    if (timer.current) clearTimeout(timer.current)
    setVisible(false)
  }

  if (!isValidElement(children)) return children

  const child = children as ReactElement<TriggerHandlers>
  const trigger = cloneElement<TriggerHandlers>(child, {
    onMouseEnter: (e) => {
      scheduleShow(e.currentTarget)
      child.props.onMouseEnter?.(e)
    },
    onMouseLeave: (e) => {
      hide()
      child.props.onMouseLeave?.(e)
    },
    onFocus: (e) => {
      scheduleShow(e.currentTarget)
      child.props.onFocus?.(e)
    },
    onBlur: (e) => {
      hide()
      child.props.onBlur?.(e)
    },
    onKeyDown: (e) => {
      if (e.key === 'Escape') hide()
      child.props.onKeyDown?.(e)
    },
    'aria-describedby': visible ? tipId : child.props['aria-describedby'],
  })

  let position = cssVars({ '--hd-tip-x': '50vw', '--hd-tip-y': '50vh' })
  if (visible && anchor) {
    const r = anchor.getBoundingClientRect()
    const x = r.left + r.width / 2
    const y = side === 'top' ? r.top : r.bottom
    position = cssVars({
      '--hd-tip-x': `${Math.round(x)}px`,
      '--hd-tip-y': `${Math.round(y)}px`,
    })
  }

  return (
    <>
      {trigger}
      {visible && (
        <Portal>
          <span id={tipId} role="tooltip" className={`hd-tooltip hd-tooltip--${side}`} style={position}>
            {label}
          </span>
        </Portal>
      )}
    </>
  )
}
