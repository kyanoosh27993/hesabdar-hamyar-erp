// حسابدار همیار ERP — ورودی متن/عدد (کاتالوگ بخش ۹.۱۰) — حالت خطای فیلد مطابق بخش ۳.۴
import { forwardRef, useId, type InputHTMLAttributes, type ReactNode } from 'react'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  errorText?: string
  hint?: string
  suffix?: ReactNode
  /** ورودی عددی — ارقام tabular */
  numeric?: boolean
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, errorText, hint, suffix, numeric, className, id, ...rest },
  ref,
) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errId = `${inputId}-err`
  const hintId = `${inputId}-hint`
  const describedBy = [errorText ? errId : '', hint ? hintId : ''].filter(Boolean).join(' ') || undefined
  return (
    <span className="hd-field">
      {label !== undefined && (
        <label className="hd-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <span className="hd-field__control">
        <input
          ref={ref}
          id={inputId}
          className={[
            'hd-input',
            numeric ? 'hd-tabular' : '',
            errorText ? 'hd-input--error' : '',
            className ?? '',
          ]
            .filter(Boolean)
            .join(' ')}
          aria-invalid={errorText ? true : undefined}
          aria-describedby={describedBy}
          {...rest}
        />
        {suffix && <span className="hd-field__suffix">{suffix}</span>}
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
