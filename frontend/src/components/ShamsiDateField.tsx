// حسابدار همیار ERP — فیلد تاریخ شمسی (بخش ۹.۲ DESIGN_SYSTEM؛ بند ۹ پرامپت مادر)
// تنها ورودی تاریخ UI؛ فقط از سرویس مرکزی تقویم تغذیه می‌شود (Shamsi-only — ADR-015).
// نمایش با ارقام فارسی در قالب یکنواخت ۱۴۰۵/۰۹/۱۶؛ مقدار داخلی ISO میلادی (DEC-06).
import { useEffect, useId, useRef, useState } from 'react'
import {
  JALALI_MONTHS,
  WEEK_DAYS,
  formatJalali,
  isSampleHoliday,
  monthMatrix,
  toIso,
  toJalali,
} from '../lib/calendar/service'
import { toEnDigits, toFaDigits } from '../lib/digits'
import { todayIso } from '../lib/iso/iso'
import { Popover } from './ui/Popover'
import { Button } from './ui/Button'
import { cssVars } from './ui/portal'
import { IconCalendar, IconChevronDown, IconChevronUp } from './icons'

export interface ShamsiDateFieldProps {
  label?: string
  /** مقدار ISO میلادی — '' یعنی خالی */
  value: string
  /** تغییر با مقدار ISO (ذخیره‌سازی) */
  onChange: (iso: string) => void
  disabled?: boolean
  id?: string
  errorText?: string
  testId?: string
}

interface Cursor {
  jy: number
  jm: number
  jd: number
}

function parseShamsiTyped(raw: string): Cursor | null {
  const cleaned = toEnDigits(raw).replace(/[^\d]/g, '/')
  const m = cleaned.match(/^(\d{4})\/(\d{1,2})\/(\d{1,2})$/)
  if (!m) return null
  const jy = Number(m[1])
  const jm = Number(m[2])
  const jd = Number(m[3])
  if (jm < 1 || jm > 12 || jd < 1) return null
  return { jy, jm, jd }
}

export function ShamsiDateField({ label, value, onChange, disabled, id, errorText, testId }: ShamsiDateFieldProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const errId = `${inputId}-err`
  const anchorRef = useRef<HTMLSpanElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [view, setView] = useState<Cursor>(() => (value ? toJalali(value) : toJalali(todayIso())))
  const [cursor, setCursor] = useState<Cursor>(() => (value ? toJalali(value) : toJalali(todayIso())))

  useEffect(() => {
    if (!open) setTyped('')
  }, [open])

  const weeks = monthMatrix(view.jy, view.jm)

  const select = (c: Cursor) => {
    setView(c)
    setCursor(c)
    onChange(toIso(c.jy, c.jm, c.jd))
    setOpen(false)
    inputRef.current?.focus()
  }

  const commitTyped = () => {
    const c = parseShamsiTyped(typed)
    if (c) select(c)
    else setTyped('')
  }

  const moveCursor = (dRow: number, dCol: number) => {
    const weeks2 = monthMatrix(view.jy, view.jm)
    let r = -1
    let col = -1
    weeks2.forEach((week, ri) =>
      week.forEach((cell, ci) => {
        if (cell && cell.jd === cursor.jd) {
          r = ri
          col = ci
        }
      }),
    )
    if (r === -1) return
    const step = () => {
      col += dCol
      r += dRow
      if (col < 0) {
        col = 6
        r -= 1
      }
      if (col > 6) {
        col = 0
        r += 1
      }
    }
    step()
    while (r >= 0 && r < weeks2.length && (!weeks2[r] || !weeks2[r][col])) step()
    if (r < 0 || r >= weeks2.length) return
    const target = weeks2[r][col]
    if (target) setCursor({ jy: view.jy, jm: view.jm, jd: target.jd })
  }

  const onGridKey = (e: React.KeyboardEvent) => {
    switch (e.key) {
      case 'ArrowRight':
        e.preventDefault()
        moveCursor(0, -1) // RTL: راست = روز قبل
        break
      case 'ArrowLeft':
        e.preventDefault()
        moveCursor(0, 1)
        break
      case 'ArrowDown':
        e.preventDefault()
        moveCursor(1, 0)
        break
      case 'ArrowUp':
        e.preventDefault()
        moveCursor(-1, 0)
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        select(cursor)
        break
      default:
        break
    }
  }

  return (
    <span className="hd-field hd-datefield" ref={anchorRef}>
      {label !== undefined && (
        <label className="hd-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <span className="hd-field__control hd-datefield__control">
        <input
          ref={inputRef}
          id={inputId}
          data-testid={testId}
          className={['hd-input', errorText ? 'hd-input--error' : ''].filter(Boolean).join(' ')}
          inputMode="numeric"
          placeholder={toFaDigits('----/--/--')}
          disabled={disabled}
          value={open ? typed : value ? formatJalali(value) : ''}
          aria-invalid={errorText ? true : undefined}
          aria-describedby={errorText ? errId : undefined}
          onChange={(e) => setTyped(toEnDigits(e.target.value))}
          onFocus={() => setOpen(true)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commitTyped()
            }
          }}
          onBlur={() => {
            window.setTimeout(() => commitTyped(), 0)
          }}
          aria-label={label}
        />
        <Button
          variant="ghost"
          size="sm"
          className="hd-datefield__btn"
          aria-label="باز کردن تقویم شمسی"
          aria-expanded={open}
          disabled={disabled}
          icon={<IconCalendar />}
          onClick={() => {
            setOpen((o) => !o)
            inputRef.current?.focus()
          }}
        />
      </span>
      {errorText && (
        <span className="hd-field__error" id={errId}>
          {errorText}
        </span>
      )}
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} label="تقویم شمسی" role="dialog" className="hd-cal-pop">
        <div className="hd-cal" onKeyDown={onGridKey} style={cssVars({})}>
          <header className="hd-cal__head">
            <Button
              variant="ghost"
              size="sm"
              aria-label="ماه قبل"
              icon={<IconChevronDown />}
              onClick={() =>
                setView((v) => (v.jm === 1 ? { jy: v.jy - 1, jm: 12, jd: 1 } : { jy: v.jy, jm: v.jm - 1, jd: Math.min(v.jd, 31) }))
              }
            />
            <span className="hd-cal__title" aria-live="polite">
              {JALALI_MONTHS[view.jm - 1]} {toFaDigits(view.jy)}
            </span>
            <Button
              variant="ghost"
              size="sm"
              aria-label="ماه بعد"
              icon={<IconChevronUp />}
              onClick={() =>
                setView((v) => (v.jm === 12 ? { jy: v.jy + 1, jm: 1, jd: 1 } : { jy: v.jy, jm: v.jm + 1, jd: Math.min(v.jd, 31) }))
              }
            />
          </header>
          <div className="hd-cal__grid" role="grid" aria-label={`تقویم ${JALALI_MONTHS[view.jm - 1]} ${toFaDigits(view.jy)}`}>
            <div role="row" className="hd-cal__week">
              {WEEK_DAYS.map((d) => (
                <span key={d} role="columnheader" className="hd-cal__day hd-cal__day--name">
                  {d.slice(0, 1)}
                  <span className="hd-visually-hidden">{d}</span>
                </span>
              ))}
            </div>
            {weeks.map((week, ri) => (
              <div key={ri} role="row" className="hd-cal__week">
                {week.map((cell, ci) => {
                  if (!cell) {
                    return (
                      <span key={ci} role="gridcell" className="hd-cal__day hd-cal__day--empty" aria-hidden="true" />
                    )
                  }
                  const iso = toIso(cell.jy, cell.jm, cell.jd)
                  const holiday = isSampleHoliday(iso)
                  const selected = value === iso
                  const focused = cursor.jd === cell.jd
                  return (
                    <button
                      key={ci}
                      type="button"
                      role="gridcell"
                      aria-selected={selected}
                      className={[
                        'hd-cal__day',
                        holiday ? 'hd-cal__day--holiday' : '',
                        selected ? 'hd-cal__day--selected' : '',
                        focused ? 'hd-cal__day--cursor' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                      title={holiday ? 'تعطیل (داده نمونه — UI-Sample-Data)' : undefined}
                      onClick={() => select({ jy: view.jy, jm: view.jm, jd: cell.jd })}
                    >
                      {toFaDigits(cell.jd)}
                    </button>
                  )
                })}
              </div>
            ))}
          </div>
          <footer className="hd-cal__foot">
            <Button size="sm" variant="ghost" onClick={() => select(toJalali(todayIso()))}>
              امروز
            </Button>
            <span className="hd-cal__hint">تعطیلات: نمونه (UI-Sample-Data)</span>
          </footer>
        </div>
      </Popover>
    </span>
  )
}
