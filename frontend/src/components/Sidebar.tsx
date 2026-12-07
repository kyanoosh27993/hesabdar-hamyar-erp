// حسابدار همیار ERP — Right Sidebar / منوی اصلی سمت راست (گام ۴ بند ۶۲؛ DESIGN_SYSTEM بخش ۸)
// سطح گلس Strong؛ باز/بسته، حالت آیکن، زیرمنو، ماژول فعال، پین ماژول‌های پرکاربرد؛
// آیتم بدون مجوز اصلاً رندر نمی‌شود (بند ۴۰). مجوزها در فاز ۳ نمونه برچسب‌دارند.
import { useState, type ComponentType, type SVGProps } from 'react'
import { NAV_ITEMS, MODULE_TITLE, type NavId } from '../lib/labels'
import { useSessionStore } from '../store/session'
import { Tooltip } from './ui/Tooltip'
import { Button } from './ui/Button'
import {
  IconGrid,
  IconFileText,
  IconPlus,
  IconChart,
  IconBookOpen,
  IconCheckSquare,
  IconChevronDown,
  IconChevronUp,
  IconPin,
} from './icons'

const NAV_ICON: Partial<Record<NavId, ComponentType<SVGProps<SVGSVGElement>>>> = {
  dashboard: IconGrid,
  documents: IconFileText,
  'doc-new': IconPlus,
  'profit-loss': IconChart,
  'audit-log': IconBookOpen,
  coding: IconCheckSquare,
}

interface SidebarGroup {
  id: string
  label: string | null
  items: NavId[]
}

const GROUPS: SidebarGroup[] = [
  { id: 'g-core', label: null, items: ['dashboard'] },
  { id: 'g-accounting', label: 'حسابداری', items: ['documents', 'doc-new'] },
  { id: 'g-reports', label: 'گزارش‌ها', items: ['profit-loss'] },
  { id: 'g-audit', label: null, items: ['audit-log'] },
  { id: 'g-coding', label: null, items: ['coding'] },
]

export function Sidebar() {
  const page = useSessionStore((s) => s.page)
  const navigate = useSessionStore((s) => s.navigate)
  const iconMode = useSessionStore((s) => s.sidebarIconMode)
  const toggleIconMode = useSessionStore((s) => s.toggleIconMode)
  const formPermissions = useSessionStore((s) => s.formPermissions)
  const pinned = useSessionStore((s) => s.pinned)
  const togglePin = useSessionStore((s) => s.togglePin)
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(['g-accounting', 'g-reports']))

  const toggleGroup = (id: string) =>
    setOpenGroups((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const allowed = (id: NavId) => {
    const item = NAV_ITEMS.find((n) => n.id === id)
    return item ? formPermissions.has(item.formNo) : false
  }

  const renderItem = (id: NavId) => {
    const Icon = NAV_ICON[id] ?? IconFileText
    const active = page === id
    const isPinned = pinned.includes(id)
    const inner = (
      <span className="hd-sidebar__item-wrap">
        <button
          type="button"
          className="hd-sidebar__item"
          aria-current={active ? 'page' : undefined}
          onClick={() => navigate(id)}
        >
          <Icon className="hd-sidebar__item-icon" />
          <span className="hd-sidebar__label">{MODULE_TITLE[id]}</span>
        </button>
        {!iconMode && (
          <button
            type="button"
            className="hd-sidebar__pin"
            aria-pressed={isPinned}
            aria-label={isPinned ? `حذف سنجاق از ${MODULE_TITLE[id]}` : `سنجاق کردن ${MODULE_TITLE[id]}`}
            onClick={() => togglePin(id)}
          >
            <IconPin className="hd-sidebar__pin-icon" />
          </button>
        )}
      </span>
    )
    if (iconMode) {
      return (
        <Tooltip key={id} label={MODULE_TITLE[id]} side="bottom">
          {inner}
        </Tooltip>
      )
    }
    return <span key={id}>{inner}</span>
  }

  const pinnedItems = GROUPS.flatMap((g) => g.items).filter((id) => pinned.includes(id) && allowed(id))

  return (
    <nav
      className={['hd-sidebar hd-glass-strong hd-no-print', iconMode ? 'hd-sidebar--icon' : '']
        .filter(Boolean)
        .join(' ')}
      aria-label="منوی اصلی"
      data-testid="sidebar"
    >
      <div className="hd-sidebar__head">
        {!iconMode && <span className="hd-sidebar__title">{pinnedItems.length > 0 ? 'ماژول‌های سنجاق‌شده' : 'منوی اصلی'}</span>}
        <Button
          variant="ghost"
          size="sm"
          aria-label={iconMode ? 'خروج از حالت آیکن' : 'حالت آیکن منو'}
          aria-pressed={iconMode}
          onClick={toggleIconMode}
          icon={
            iconMode ? (
              <IconChevronDown className="hd-flip-rtl" />
            ) : (
              <IconChevronUp className="hd-flip-rtl" />
            )
          }
        />
      </div>

      {pinnedItems.length > 0 && (
        <div className="hd-sidebar__group" aria-label="ماژول‌های سنجاق‌شده">
          {!iconMode && <p className="hd-sidebar__group-title">سنجاق‌شده</p>}
          {pinnedItems.map(renderItem)}
        </div>
      )}

      {GROUPS.map((g) => {
        const items = g.items.filter(allowed)
        if (items.length === 0) return null
        const expanded = openGroups.has(g.id)
        return (
          <div key={g.id} className="hd-sidebar__group">
            {g.label &&
              (iconMode ? (
                <span className="hd-visually-hidden">{g.label}</span>
              ) : (
                <button
                  type="button"
                  className="hd-sidebar__item"
                  aria-expanded={expanded}
                  onClick={() => toggleGroup(g.id)}
                >
                  <span className="hd-sidebar__label">{g.label}</span>
                  <span className="hd-sidebar__item-icon" aria-hidden="true">
                    {expanded ? <IconChevronUp className="hd-flip-rtl" /> : <IconChevronDown className="hd-flip-rtl" />}
                  </span>
                </button>
              ))}
            {(expanded || !g.label) && items.map(renderItem)}
          </div>
        )
      })}
    </nav>
  )
}
