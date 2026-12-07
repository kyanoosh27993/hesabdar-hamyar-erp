// حسابدار همیار ERP — انتخابگر (Select بومی با استایل توکن‌محور)
import { forwardRef, useId, type ReactNode, type SelectHTMLAttributes } from 'react'

export interface SelectOption {
  value: string
  label: string
  disabled?: boolean
}

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string
  options: readonly SelectOption[]
  errorText?: string
  hint?: string
  placeholder?: string
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { label, options, errorText, hint, placeholder, className, id, ...rest },
  ref,
) {
  const autoId = useId()
  const selectId = id ?? autoId
  const errId = `${selectId}-err`
  const hintId = `${selectId}-hint`
  const describedBy = [errorText ? errId : '', hint ? hintId : ''].filter(Boolean).join(' ') || undefined
  return (
    <span className="hd-field">
      {label !== undefined && (
        <label className="hd-field__label" htmlFor={selectId}>
          {label}
        </label>
      )}
      <span className="hd-field__control">
        <select
          ref={ref}
          id={selectId}
          className={['hd-select', errorText ? 'hd-input--error' : '', className ?? ''].filter(Boolean).join(' ')}
          aria-invalid={errorText ? true : undefined}
          aria-describedby={describedBy}
          {...rest}
        >
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      </span>
      {hint && (
        <span className="hd-field__hint" id={hintId}>
          {hint}
        </span>
      )}
      {errorText && (
        <span className="hd-field-error" id={errId} role="alert">
          <span aria-hidden="true">⚠</span> {errorText}
        </span>
      )}
    </span>
  )
})

/** گزینه‌های کمکی با ReactNode (برای رندر خاص) */
export function OptionNode({ children }: { children: ReactNode }) {
  return <>{children}</>
}
