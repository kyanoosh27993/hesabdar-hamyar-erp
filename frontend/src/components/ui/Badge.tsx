// حسابدار همیار ERP — Badge/چیپ وضعیت (نگاشت رنگ بخش ۳.۴ — نقطه رنگی + متن؛ رنگ هرگز تنها نشانه نیست)
import type { CSSProperties, ReactNode } from 'react'
import { cssVars } from './portal'
import { IconLock } from '../icons'

export type HdTone = 'primary' | 'secondary' | 'success' | 'warning' | 'danger' | 'info' | 'muted'

export interface BadgeProps {
  tone: HdTone
  children: ReactNode
  /** نمایش نقطه رنگی پیش از متن */
  dot?: boolean
  /** برای وضعیت «قفل» آیکن قفل به‌جای نقطه (نگاشت بخش ۳.۴) */
  lock?: boolean
  className?: string
  title?: string
}

const TONE_VAR: Record<HdTone, string> = {
  primary: 'var(--hd-color-primary)',
  secondary: 'var(--hd-color-secondary)',
  success: 'var(--hd-color-success)',
  warning: 'var(--hd-color-warning)',
  danger: 'var(--hd-color-danger)',
  info: 'var(--hd-color-info)',
  muted: 'var(--hd-color-text-secondary)',
}

export function Badge({ tone, children, dot = false, lock = false, className, title }: BadgeProps) {
  return (
    <span
      className={['hd-badge', `hd-badge--${tone}`, className ?? ''].filter(Boolean).join(' ')}
      title={title}
      style={cssVars({ '--hd-badge-tone': TONE_VAR[tone] })}
    >
      {lock && <IconLock className="hd-badge__icon" />}
      {dot && !lock && <span className="hd-badge__dot" aria-hidden="true" />}
      <span className="hd-badge__text">{children}</span>
    </span>
  )
}

/** رنگ نقطه وضعیت سند به توکن semantic — نگاشت DESIGN_SYSTEM بخش ۳.۴ */
export function statusToneVar(tone: HdTone): string {
  return TONE_VAR[tone]
}

export function BadgeGroup({ children }: { children: ReactNode }) {
  return <span className="hd-badge-group">{children}</span>
}

export type { CSSProperties }
