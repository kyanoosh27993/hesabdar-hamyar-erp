// حسابدار همیار ERP — انتخابگر حساب درختی با تفصیلی (بخش ۹.۴ DESIGN_SYSTEM؛ بند ۱۱ + فاز ۴-الف)
// درخت از کدینگ یونیک store: گروه (بدون کد) → کل ۲ رقم → معین ۶ رقم مستقل → معین۲ ۷ رقم / تفصیلی ۹ رقم.
// فقط برگ‌های «مجاز ثبت» (معینِ بی‌فرزند، معین۲، تفصیلی) قابل انتخاب‌اند؛ جستجوی زنده؛ ناوبری کیبورد.
import { useId, useMemo, useRef, useState } from 'react'
import { useDomainStore } from '../lib/domain/store'
import { postableLeavesOfMoin, moinOfKl, klOfGroup, type PostableLeaf } from '../lib/coding/coding'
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
  /** تفصیلی انتخاب‌شدهٔ ردیف — برای نمایش کامل انتخاب (اختیاری) */
  tafsilValue?: string
  /** کد و نام برگ انتخابی؛ برای برگ تفصیلی، تفصیلی به‌عنوان آرگومان سوم برمی‌گردد */
  onChange: (code: string, name: string, tafsil?: string) => void
  disabled?: boolean
  id?: string
  errorText?: string
  /** aria-label سلول جدول فرم (برچسب صفحه به‌جای برچسب بلوکی) */
  ariaLabel?: string
  testId?: string
}

interface TreeSlot {
  key: string
  /** کد نمایشی — گروه کد ندارد */
  code: string
  name: string
  /** عمق درخت برای تورفتگی — ۰ تا ۳ */
  depth: number
  /** برگ مجاز ثبت — فقط این‌ها انتخاب می‌شوند */
  leaf?: PostableLeaf
  children: TreeSlot[]
}

function buildTree(
  coding: ReturnType<typeof useDomainStore.getState>['coding'],
): TreeSlot[] {
  const roots: TreeSlot[] = []
  for (const group of coding.groups) {
    const groupSlot: TreeSlot = { key: `grp:${group.id}`, code: '', name: group.name, depth: 0, children: [] }
    for (const kl of klOfGroup(coding, group.id)) {
      const klSlot: TreeSlot = { key: `kl:${kl.code}`, code: kl.code, name: kl.name, depth: 1, children: [] }
      for (const moin of moinOfKl(coding, kl.code)) {
        const moinSlot: TreeSlot = { key: `moin:${moin.code}`, code: moin.code, name: moin.name, depth: 2, children: [] }
        for (const leaf of postableLeavesOfMoin(coding, moin.code)) {
          if (leaf.kind === 'moin') {
            // معینِ بی‌فرزند — خودش برگ مجاز ثبت است
            moinSlot.leaf = leaf
            continue
          }
          const label =
            leaf.kind === 'tafsili' ? `${moin.name} — ${leaf.name}` : `${moin.name} — ${leaf.name}`
          moinSlot.children.push({
            key: `leaf:${leaf.kind}:${leaf.tafsil ?? leaf.code}`,
            code: leaf.kind === 'tafsili' ? tafsilCodeOf(coding, moin.code, leaf.tafsil ?? '') : leaf.code,
            name: label,
            depth: 3,
            leaf,
            children: [],
          })
        }
        klSlot.children.push(moinSlot)
      }
      groupSlot.children.push(klSlot)
    }
    roots.push(groupSlot)
  }
  return roots
}

/** کد ۹ رقمی تفصیلی برای نمایش در درخت */
function tafsilCodeOf(
  coding: ReturnType<typeof useDomainStore.getState>['coding'],
  moinCode: string,
  tafsilName: string,
): string {
  const taf = coding.tafsili.find((t) => t.moinCode === moinCode && t.name === tafsilName)
  return taf?.code ?? ''
}

function filterTree(slots: TreeSlot[], q: string): TreeSlot[] {
  if (!q) return slots
  const out: TreeSlot[] = []
  for (const s of slots) {
    const hit =
      normalizeFa(s.name).includes(q) || (s.code !== '' && s.code.startsWith(toEnDigits(q)))
    const kids = filterTree(s.children, q)
    if (hit || kids.length) out.push({ ...s, children: kids })
  }
  return out
}

function flatVisible(slots: TreeSlot[], open: Set<string>): TreeSlot[] {
  const out: TreeSlot[] = []
  const walk = (list: TreeSlot[]) => {
    for (const s of list) {
      out.push(s)
      if (open.has(s.key) && s.children.length) walk(s.children)
    }
  }
  walk(slots)
  return out
}

export function AccountPicker({ label, value, tafsilValue, onChange, disabled, id, errorText, ariaLabel, testId }: AccountPickerProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const anchorRef = useRef<HTMLSpanElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)
  const listRef = useRef<HTMLDivElement>(null)
  const coding = useDomainStore((s) => s.coding)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [openKeys, setOpenKeys] = useState<Set<string>>(() => new Set())

  const tree = useMemo(() => buildTree(coding), [coding])
  const filtered = useMemo(() => filterTree(tree, normalizeFa(query)), [tree, query])
  // هنگام جستجو همه گروه‌های مسیرِ نتیجه خودکار باز می‌شوند (قواعد hooks — بی‌قید)
  const allOpen = useMemo(
    () => new Set(tree.flatMap((g) => [g.key, ...g.children.flatMap((kl) => [kl.key, ...kLeaves(kl)])])),
    [tree],
  )
  const effectiveOpen = query.trim() ? allOpen : openKeys
  const visible = useMemo(() => flatVisible(filtered, effectiveOpen), [filtered, effectiveOpen])
  const selected = useMemo(() => {
    const walk = (slots: TreeSlot[]): TreeSlot | undefined => {
      for (const s of slots) {
        if (
          s.leaf &&
          s.leaf.code === value &&
          (tafsilValue === undefined || s.leaf.tafsil === tafsilValue || (tafsilValue === '' && s.leaf.tafsil === undefined))
        )
          return s
        const hit = walk(s.children)
        if (hit) return hit
      }
      return undefined
    }
    const hit = walk(tree)
    if (!hit || !hit.leaf) return undefined
    return { code: hit.leaf.code, name: hit.name }
  }, [tree, value, tafsilValue])

  const toggleOpen = (key: string) => {
    setOpenKeys((prev) => {
      const next = new Set(prev)
      if (next.has(key)) next.delete(key)
      else next.add(key)
      return next
    })
  }

  const pick = (slot: TreeSlot) => {
    if (!slot.leaf) return
    onChange(slot.leaf.code, slot.leaf.name, slot.leaf.tafsil)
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
              const isOpen = effectiveOpen.has(slot.key)
              const selectable = slot.leaf !== undefined
              return (
                <div key={slot.key} className="hd-accpick__row" style={cssVars({ '--hd-acc-indent': slot.depth })}>
                  {hasKids ? (
                    <button
                      type="button"
                      className="hd-accpick__toggle"
                      aria-label={isOpen ? `بستن گروه ${slot.name}` : `باز کردن گروه ${slot.name}`}
                      aria-expanded={isOpen}
                      onClick={() => toggleOpen(slot.key)}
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
                      selectable ? '' : 'hd-accpick__item--group',
                      selectable && value === slot.leaf?.code ? 'hd-accpick__item--selected' : '',
                    ]
                      .filter(Boolean)
                      .join(' ')}
                    title={selectable ? 'سطح مجاز ثبت' : 'گروه — سطح غیرقابل ثبت'}
                    onClick={() => pick(slot)}
                  >
                    <bdi className="hd-isolate hd-accpick__code">{slot.code}</bdi>
                    <span className="hd-accpick__name">{slot.name}</span>
                    <span className="hd-visually-hidden">{selectable ? ' — قابل ثبت' : ' — گروه'}</span>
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

/** کلیدهای همه گره‌های میانی برای بازشدن خودکار هنگام جستجو */
function kLeaves(k: TreeSlot): string[] {
  return k.children.flatMap((m) => [m.key, ...m.children.map((l) => l.key)])
}
