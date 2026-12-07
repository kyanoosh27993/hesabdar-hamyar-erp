// حسابدار همیار ERP — Checkbox و Switch (کاتالوگ بخش ۹.۱۰)
import { forwardRef, useId, type InputHTMLAttributes } from 'react'

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  errorText?: string
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  { label, className, id, ...rest },
  ref,
) {
  const autoId = useId()
  const cbId = id ?? autoId
  return (
    <span className={['hd-check', className ?? ''].filter(Boolean).join(' ')}>
      <input ref={ref} id={cbId} type="checkbox" className="hd-check__input" {...rest} />
      <label className="hd-check__label" htmlFor={cbId}>
        {label}
      </label>
    </span>
  )
})

export interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  label: string
  disabled?: boolean
  id?: string
}

export function Switch({ checked, onChange, label, disabled, id }: SwitchProps) {
  const autoId = useId()
  const sid = id ?? autoId
  return (
    <span className="hd-switch-wrap">
      <button
        id={sid}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className={['hd-switch', checked ? 'hd-switch--on' : ''].filter(Boolean).join(' ')}
        disabled={disabled}
        onClick={() => onChange(!checked)}
      >
        <span className="hd-switch__thumb" aria-hidden="true" />
      </button>
      <label className="hd-switch__label" htmlFor={sid}>
        {label}
      </label>
    </span>
  )
}
