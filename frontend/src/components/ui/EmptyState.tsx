// حسابدار همیار ERP — Skeleton بارگذاری و EmptyState (بخش ۹.۷ DESIGN_SYSTEM)
import type { ReactNode } from 'react'
import { Button } from './Button'

export function Skeleton({ className }: { className?: string }) {
  return <span className={['hd-skeleton hd-skeleton-block', className ?? ''].filter(Boolean).join(' ')} aria-hidden="true" />
}

export function SkeletonText({ lines = 3 }: { lines?: number }) {
  return (
    <span className="hd-skeleton-text" aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="hd-skeleton-line" />
      ))}
    </span>
  )
}

export interface EmptyStateProps {
  icon?: ReactNode
  title: string
  description?: string
  action?: { label: string; onClick: () => void; disabled?: boolean }
  tone?: 'default' | 'danger'
  /** شناسه برای تست */
  testId?: string
}

export function EmptyState({ icon, title, description, action, tone = 'default', testId }: EmptyStateProps) {
  return (
    <div
      data-testid={testId}
      className={['hd-empty', tone === 'danger' ? 'hd-empty--danger' : ''].filter(Boolean).join(' ')}
      role="status"
    >
      {icon && <span className="hd-empty__icon" aria-hidden="true">{icon}</span>}
      <p className="hd-empty__title">{title}</p>
      {description && <p className="hd-empty__description">{description}</p>}
      {action && (
        <Button variant={tone === 'danger' ? 'secondary' : 'primary'} size="sm" onClick={action.onClick} disabled={action.disabled}>
          {action.label}
        </Button>
      )}
    </div>
  )
}
