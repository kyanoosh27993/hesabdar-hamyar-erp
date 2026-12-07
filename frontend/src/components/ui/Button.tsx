// حسابدار همیار ERP — دکمه (کاتالوگ بخش ۹.۱۰؛ سه اندازه — sm مطابق توکن button-height-sm)
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { IconSpinner } from './spinner'

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger'
export type ButtonSize = 'sm' | 'md'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  icon?: ReactNode
  loading?: boolean
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'secondary', size = 'md', icon, loading = false, children, className, disabled, type, ...rest },
  ref,
) {
  const cls = [
    'hd-btn',
    `hd-btn--${variant}`,
    `hd-btn--${size}`,
    loading ? 'hd-btn--loading' : '',
    className ?? '',
  ]
    .filter(Boolean)
    .join(' ')
  return (
    <button ref={ref} type={type ?? 'button'} className={cls} disabled={disabled || loading} {...rest}>
      {loading ? <IconSpinner /> : icon}
      {children}
    </button>
  )
})
