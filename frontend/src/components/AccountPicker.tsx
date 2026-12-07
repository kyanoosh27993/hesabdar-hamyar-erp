// حسابدار همیار ERP — انتخابگر حساب درختی با تفصیلی (بخش ۹.۴ DESIGN_SYSTEM؛ بند ۱۱)
// درخت کدینگ از داده نمونه؛ فقط سطوح «مجاز ثبت» (postable) قابل انتخاب؛ جستجوی زنده؛ ناوبری کیبورد.
import { useId, useMemo, useRef, useState } from 'react'
import { SAMPLE_ACCOUNTS, type AccountNode } from '../lib/sample/generate'
import { normalizeFa } from '../lib/gridquery/engine'
import { toEnDigits } from '../lib/digits'
import { Popover } from './ui/Popover'
import { Input } from './ui/Input'
import { cssVars } from './ui/portal'
import { IconBookOpen, IconChevronDown, IconChevronUp } from './icons'

export interface AccountPickerProps {
  label?: string
  /** کد حساب انتخاب‌شده — '' یعنی خالی */
  value: string
  onChange: (code: string, name: string) => void
  disabled?: boolean
  id?: string
  errorText?: string
  /** aria-label سلول جدول فرم (برچسب صفحه به‌جای برچسب بلوکی) */
  ariaLabel?: string
  testId?: string
}

interface TreeSlot {
  node: AccountNode
  children: TreeSlot[]
}

function buildTree(): TreeSlot[] {
  const byCode = new Map<string, TreeSlot>()
  for (const node of SAMPLE_ACCOUNTS) byCode.set(node.code, { node, children: [] })
  const roots: TreeSlot[] = []
  for (const node of SAMPLE_ACCOUNTS) {
    const slot = byCode.get(node.code)!
    if (node.level === 1) {
      roots.push(slot)
      continue
    }
    if (node.level === 2) {
      const parent = byCode.get(`${node.code.slice(0, 1)}000`)
      if (parent) parent.children.push(slot)
      else roots.push(slot)
      continue
    }
    if (node.level === 3) {
      // L3 چهاررقمی → والد = سطح دو با دو رقم اول + ۰۰ (مثال: 1101 → 1100)
      const parent = byCode.get(`${node.code.slice(0, 2)}00`)
      if (parent) parent.children.push(slot)
      else roots.push(slot)
      continue
    }
    // L4 شش‌رقمی → والد = سطح سه با چهار رقم اول (مثال: 110301 → 1103)
    const parent = byCode.get(node.code.slice(0, 4))
    if (parent) parent.children.push(slot)
    else roots.push(slot)
  }
  return roots
}

function filterTree(slots: TreeSlot[], q: string): TreeSlot[] {
  if (!q) return slots
  const out: TreeSlot[] = []
  for (const s of slots) {
    const hit = normalizeFa(s.node.name).includes(q) || s.node.code.startsWith(toEnDigits(q))
    const kids = filterTree(s.children, q)
    if (hit || kids.length) out.push({ node: s.node, children: kids })
  }
  return out
}

function flatVisible(slots: TreeSlot[], open: Set<string>): TreeSlot[] {
  const out: TreeSlot[] = []
  const walk = (list: TreeSlot[]) => {
    for (const s of list) {
      out.push(s)
      if (open.has(s.node.code) && s.children.length) walk(s.children)
    }
  }
  walk(slots)
  return out
}

export function AccountPicker({ label, value, onChange, disabled, id, errorText, ariaLabel, testId }: AccountPickerProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const anchorRef = useRef<HTMLSpanElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [openCodes, setOpenCodes] = useState<Set<string>>(() => new Set(['1000', '1100', '1101']))

  const tree = useMemo(() => buildTree(), [])
  const filtered = useMemo(() => filterTree(tree, normalizeFa(query)), [tree, query])
  // هنگام جستجو همه گروه‌های مسیرِ نتیجه خودکار باز می‌شوند (قواعد hooks — بی‌قید)
  const allOpen = useMemo(() => new Set(SAMPLE_ACCOUNTS.map((a) => a.code)), [])
  const effectiveOpen = query.trim() ? allOpen : openCodes
  const visible = useMemo(() => flatVisible(filtered, effectiveOpen), [filtered, effectiveOpen])
  const selected = SAMPLE_ACCOUNTS.find((a) => a.code === value)

  const toggleOpen = (code: string) => {
    setOpenCodes((prev) => {
      const next = new Set(prev)
      if (next.has(code)) next.delete(code)
      else next.add(code)
      return next
    })
  }

  const pick = (node: AccountNode) => {
    if (!node.postable) return
    onChange(node.code, node.name)
    setOpen(false)
    setQuery('')
  }

  const onListKey = (e: React.KeyboardEvent) => {
    const items = Array.from(listRef.current?.querySelectorAll<HTMLButtonElement>('button[data-acc]') ?? [])
    const idx = items.findIndex((el) => el === document.activeElement)
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      items[Math.min(items.length - 1, idx + 1)]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      items[Math.max(0, idx - 1)]?.focus()
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <span className="hd-field hd-accpick" ref={anchorRef}>
      {label !== undefined && (
        <label className="hd-field__label" htmlFor={inputId}>
          {label}
        </label>
      )}
      <span className="hd-field__control hd-accpick__control">
        <button
          type="button"
          id={inputId}
          data-testid={testId}
          className={['hd-accpick__btn', errorText ? 'hd-input--error' : ''].filter(Boolean).join(' ')}
          disabled={disabled}
          aria-label={ariaLabel ?? label ?? 'انتخاب حساب'}
          aria-expanded={open}
          aria-invalid={errorText ? true : undefined}
          onClick={() => {
            setOpen((o) => !o)
            window.setTimeout(() => searchRef.current?.focus(), 0)
          }}
        >
          <IconBookOpen />
          <span className="hd-accpick__value">
            {selected ? (
              <>
                <bdi className="hd-isolate">{selected.code}</bdi>
                <span> — {selected.name}</span>
              </>
            ) : (
              <span className="hd-accpick__placeholder">انتخاب حساب…</span>
            )}
          </span>
        </button>
      </span>
      {errorText && <span className="hd-field__error">{errorText}</span>}
      <Popover open={open} onClose={() => setOpen(false)} anchorRef={anchorRef} label="انتخابگر حساب درختی" role="dialog" className="hd-accpick-pop">
        <div className="hd-accpick__panel">
          <Input
            ref={searchRef}
            aria-label="جستجوی زنده حساب"
            placeholder="جستجوی نام یا کد حساب…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault()
                listRef.current?.querySelector<HTMLButtonElement>('button[data-acc]')?.focus()
              }
            }}
          />
          <div className="hd-accpick__list" ref={listRef} role="tree" aria-label="درخت کدینگ حساب" onKeyDown={onListKey}>
            {visible.length === 0 && <p className="hd-accpick__empty">حسابی با این عبارت یافت نشد.</p>}
            {visible.map((slot) => {
              const hasKids = slot.children.length > 0
              const isOpen = openCodes.has(slot.node.code)
              const indent = slot.node.level - 1
              return (
                <div key={slot.node.code} className="hd-accpick__row" style={cssVars({ '--hd-acc-indent': indent })}>
                  {hasKids ? (
                    <button
                      type="button"
                      className="hd-accpick__toggle"
                      aria-label={isOpen ? `بستن گروه ${slot.node.name}` : `باز کردن گروه ${slot.node.name}`}
                      aria-expanded={isOpen}
                      onClick={() => toggleOpen(slot.node.code)}
                    >
                      {isOpen ? <IconChevronUp /> : <IconChevronDown />}
                    </button>
                  ) : (
                    <span className="hd-accpick__toggle-spacer" aria-hidden="true" />
                  )}
                  <button
                    type="button"
                    data-acc="1"
                    className={[
                      'hd-accpick__item',
                      slot.node.postable ? '' : 'hd-accpick__item--group',
                      value === slot.node.code ? 'hd-accpick__item--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={slot.node.postable ? 'سطح مجاز ثبت' : 'گروه — سطح غیرقابل ثبت'}
                    onClick={() => pick(slot.node)}
                  >
                    <bdi className="hd-isolate hd-accpick__code">{slot.node.code}</bdi>
                    <span className="hd-accpick__name">{slot.node.name}</span>
                    <span className="hd-visually-hidden">{slot.node.postable ? ' — قابل ثبت' : ' — گروه'}</span>
                  </button>
                </div>
              )
            })}
          </div>
        </div>
      </Popover>
    </span>
  )
}
