// حسابدار همیار ERP — Universal Data Grid (مهم‌ترین جزء — بند ۳۵ + قرارداد GridQuery v1)
// داده از آداپتور async (fetchGrid) می‌آید — کامپوننت هرگز مستقیم موتور را صدا نمی‌زند (تعویض سرور فاز ۴ بدون تغییر).
// مرتب‌سازی سه‌حالته تک‌ستونی UI (تعارض ۸) + ۱۰ عملگر فیلتر ستونی + جستجوی سریع + kebab عملیات مجوزمحور +
// انتخاب چند و عملیات گروهی + صفحه‌بندی + زیرجمع totals + تنظیمات ستون‌ها/فیلترهای ذخیره‌شده + CSV/چاپ + Virtual Scrolling.
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useQuery, keepPreviousData } from '@tanstack/react-query'
import { useReactTable, getCoreRowModel, type ColumnDef } from '@tanstack/react-table'
import { useVirtualizer } from '@tanstack/react-virtual'
import type {
  GridFilter,
  GridFilterOperator,
  GridQueryRequest,
  GridRowAction,
  SortDirection,
} from '../../lib/gridquery/types'
import { ACTION_LABEL } from '../../lib/labels'
import { formatJalali } from '../../lib/calendar/service'
import { toFaDigits, toEnDigits, groupFa } from '../../lib/digits'
import { moneyFa } from '../../lib/money'
import { useSessionStore } from '../../store/session'
import { useThemeStore, gridRowHeightPx } from '../../theme/ThemeProvider'
import type { GridFetcher, GridSettings, SavedFilterEntry } from './gridQueryAdapter'
import { createLocalGridSettingsAdapter } from './gridQueryAdapter'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import { Select } from '../ui/Select'
import { Popover } from '../ui/Popover'
import { Tooltip } from '../ui/Tooltip'
import { EmptyState, Skeleton } from '../ui/EmptyState'
import { cssVars } from '../ui/portal'
import { statusToneVar, type HdTone } from '../ui/Badge'
import { ShamsiDateField } from '../ShamsiDateField'
import { buildCsv, dateCsvColumns, downloadCsv, type CsvColumn } from '../../lib/export/csv'
import {
  IconFilter,
  IconColumns,
  IconDownload,
  IconPrint,
  IconKebab,
  IconEye,
  IconPencil,
  IconTrash,
  IconLock,
  IconUndo,
  IconCheck,
  IconFinalize,
  IconCopy,
  IconClock,
  IconSearch,
} from '../icons'

export const GRID_OPERATOR_LABEL: Record<GridFilterOperator, string> = {
  contains: 'شامل',
  equals: 'مساوی',
  notEquals: 'مخالف',
  startsWith: 'شروع با',
  endsWith: 'پایان با',
  gt: 'بزرگ‌تر',
  lt: 'کوچک‌تر',
  between: 'بین دو مقدار',
  empty: 'خالی',
  notEmpty: 'غیرخالی',
}

const ACTION_ICON: Partial<Record<GridRowAction, typeof IconEye>> = {
  view: IconEye,
  edit: IconPencil,
  delete: IconTrash,
  print: IconPrint,
  lock: IconLock,
  reopen: IconUndo,
  confirm: IconCheck,
  finalize: IconFinalize,
  copy: IconCopy,
  history: IconClock,
  restore: IconUndo,
}

/** دستور صاحب برنامه: کلیدهای ویرایش/حذف/پرینت/لاگ مستقیم روی هر سطر — بقیه در kebab */
const INLINE_ROW_ACTIONS: readonly GridRowAction[] = ['edit', 'delete', 'print', 'history']

export type GridFilterType = 'text' | 'number' | 'date' | 'select'

export interface GridColumn<TRow extends { id: string }> {
  id: string
  label: string
  widthPx?: number
  /** ستون عددی/مبلغ — tabular + تراز انتهای خط */
  numeric?: boolean
  /** ستون مبلغ — نمایش با واحد پول نشست (ریال/تومان) */
  money?: boolean
  sortable?: boolean
  filterable?: boolean
  filterType?: GridFilterType
  filterOptions?: readonly { value: string; label: string }[]
  render?: (row: TRow) => ReactNode
  /** مقدار خام CSV (لاتین) — پیش‌فرض String(row[id]) */
  csvValue?: (row: TRow) => string
  /** ستون تاریخ — در CSV هم ستون ISO و هم ستون نمایش شمسی صادر می‌شود (Q11) */
  csvIsoDate?: boolean
}

export interface DataGridProps<TRow extends { id: string }> {
  columns: GridColumn<TRow>[]
  fetchGrid: GridFetcher<TRow>
  totalsFields?: string[]
  onRowAction?: (id: string, action: GridRowAction) => void
  bulkActions?: GridRowAction[]
  onBulkAction?: (ids: string[], action: GridRowAction) => void
  settingsKey?: string
  emptyTitle?: string
  emptyHint?: string
  ariaLabel?: string
  /** اقلام اضافی نوار ابزار (مثلاً برچسب UI-Sample-Data) */
  toolbarExtra?: ReactNode
  /** نگاشت وضعیت ردیف برای نقطه/حاشیه رنگی (DESIGN_SYSTEM بخش ۳.۴) */
  rowStatus?: (row: TRow) => { key: string; tone: HdTone } | undefined
  testId?: string
  initialPageSize?: number
  /** نسخه داده — با تغییر، کوئری Grid تازه می‌شود (همگامی با store دامنه — فاز ۳.۵) */
  queryEpoch?: string | number
}

const PAGE_SIZES = [10, 25, 50, 100]

function rawValue(row: unknown, id: string): string {
  const v = (row as Record<string, unknown>)[id]
  return v === null || v === undefined ? '' : String(v)
}

/* ---------- فرم فیلتر ستونی ---------- */
interface FilterFormProps<TRow extends { id: string }> {
  col: GridColumn<TRow>
  current: GridFilter | undefined
  onApply: (f: GridFilter) => void
  onRemove: () => void
}

function ColumnFilterForm<TRow extends { id: string }>({ col, current, onApply, onRemove }: FilterFormProps<TRow>) {
  const [operator, setOperator] = useState<GridFilterOperator>(current?.operator ?? 'contains')
  const [value, setValue] = useState(current?.value !== undefined ? String(current.value) : '')
  const [value2, setValue2] = useState(current?.value2 !== undefined ? String(current.value2) : '')
  const needsValue = operator !== 'empty' && operator !== 'notEmpty'
  const numeric = col.filterType === 'number'
  const isDate = col.filterType === 'date'
  const parseValue = (raw: string): unknown => {
    if (isDate) return raw
    if (numeric) {
      const n = Number(toEnDigits(raw).replace(/[,٬\s]/g, ''))
      return Number.isFinite(n) ? n : raw
    }
    return raw
  }
  const canApply = !needsValue || (operator === 'between' ? value !== '' && value2 !== '' : value !== '')
  return (
    <div className="hd-grid-filter-form">
      <span className="hd-grid-filter-form__row">
        <span className="hd-grid-filter-form__label">{`فیلتر ستون «${col.label}»`}</span>
        <Select
          aria-label={`عملگر فیلتر ستون ${col.label}`}
          value={operator}
          onChange={(e) => setOperator(e.target.value as GridFilterOperator)}
          options={(Object.keys(GRID_OPERATOR_LABEL) as GridFilterOperator[]).map((op) => ({
            value: op,
            label: GRID_OPERATOR_LABEL[op],
          }))}
        />
      </span>
      {needsValue && (
        <span className="hd-grid-filter-form__row">
          <span className="hd-grid-filter-form__label">{operator === 'between' ? 'مقدار از' : 'مقدار'}</span>
          {isDate ? (
            <ShamsiDateField
              label="تاریخ (شمسی)"
              value={value}
              onChange={(iso) => setValue(iso)}
            />
          ) : numeric ? (
            <Input
              aria-label={`مقدار فیلتر ${col.label}`}
              numeric
              inputMode="numeric"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={operator === 'between' ? 'از — نمونه: ۱٬۰۰۰' : 'نمونه: ۱۰۰'}
            />
          ) : col.filterType === 'select' ? (
            <Select
              aria-label={`مقدار فیلتر ${col.label}`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder='— انتخاب —'
              options={col.filterOptions ?? []}
            />
          ) : (
            <Input
              aria-label={`مقدار فیلتر ${col.label}`}
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder="نمونه: مواد اولیه"
            />
          )}
        </span>
      )}
      {needsValue && operator === 'between' && !isDate && (
        <span className="hd-grid-filter-form__row">
          <span className="hd-grid-filter-form__label">مقدار تا</span>
          <Input
            aria-label={`مقدار دوم فیلتر ${col.label}`}
            numeric={numeric}
            inputMode={numeric ? 'numeric' : undefined}
            value={value2}
            onChange={(e) => setValue2(e.target.value)}
            placeholder="تا — نمونه: ۵٬۰۰۰"
          />
        </span>
      )}
      <span className="hd-grid-filter-form__actions">
        {current && (
          <Button size="sm" variant="ghost" onClick={onRemove}>
            حذف فیلتر
          </Button>
        )}
        <Button
          size="sm"
          variant="primary"
          disabled={!canApply}
          onClick={() => {
            if (operator === 'empty' || operator === 'notEmpty') {
              onApply({ field: col.id, operator })
              return
            }
            if (operator === 'between') {
              onApply({ field: col.id, operator, value: parseValue(value), value2: parseValue(value2) })
              return
            }
            onApply({ field: col.id, operator, value: parseValue(value) })
          }}
        >
          اعمال فیلتر
        </Button>
      </span>
    </div>
  )
}

/* ---------- پنل تنظیمات ستون‌ها ---------- */
interface SettingsPanelProps<TRow extends { id: string }> {
  allColumns: GridColumn<TRow>[]
  orderedIds: string[]
  settings: GridSettings | null
  onChange: (s: GridSettings) => void
  onReset: () => void
  widthOf: (col: GridColumn<TRow>) => number
}

function ColumnSettingsPanel<TRow extends { id: string }>({
  allColumns,
  orderedIds,
  settings,
  onChange,
  onReset,
  widthOf,
}: SettingsPanelProps<TRow>) {
  const map = new Map(allColumns.map((c) => [c.id, c]))
  const colSettings = new Map((settings?.columns ?? []).map((c) => [c.id, c]))
  const move = (id: string, dir: -1 | 1) => {
    const idx = orderedIds.indexOf(id)
    const target = idx + dir
    if (idx < 0 || target < 0 || target >= orderedIds.length) return
    const next = [...orderedIds]
    const [item] = next.splice(idx, 1)
    next.splice(target, 0, item)
    onChange({
      columns: next.map((cid, i) => ({ id: cid, order: i, ...(colSettings.get(cid) ?? {}) })),
      pageSize: settings?.pageSize,
    })
  }
  return (
    <div className="hd-grid-settings" data-testid="grid-settings-panel">
      <p className="hd-theme-panel__title">تنظیمات ستون‌ها</p>
      {orderedIds.map((id, i) => {
        const col = map.get(id)
        if (!col) return null
        const hidden = colSettings.get(id)?.hidden === true
        return (
          <div key={id} className="hd-grid-settings__row">
            <input
              type="checkbox"
              className="hd-check__input"
              id={`hd-col-${id}`}
              checked={!hidden}
              aria-label={`نمایش ستون ${col.label}`}
              onChange={(e) => {
                onChange({
                  columns: orderedIds.map((cid) => ({
                    id: cid,
                    hidden: cid === id ? !e.target.checked : (colSettings.get(cid)?.hidden ?? false),
                    widthPx: colSettings.get(cid)?.widthPx,
                    order: i,
                  })),
                  pageSize: settings?.pageSize,
                })
              }}
            />
            <label className="hd-check__label" htmlFor={`hd-col-${id}`}>
              {col.label}
            </label>
            <span className="hd-grid-settings__order">
              <Button size="sm" variant="ghost" aria-label={`انتقال ستون ${col.label} به ترتیب قبل`} disabled={i === 0} onClick={() => move(id, -1)} icon={<IconUndo className="hd-flip-rtl" />} />
              <Button size="sm" variant="ghost" aria-label={`انتقال ستون ${col.label} به ترتیب بعد`} disabled={i === orderedIds.length - 1} onClick={() => move(id, 1)} icon={<IconUndo />} />
            </span>
            <Input
              className="hd-grid-settings__width"
              aria-label={`عرض ستون ${col.label} بر حسب پیکسل`}
              numeric
              inputMode="numeric"
              defaultValue={String(widthOf(col))}
              key={`w-${id}-${widthOf(col)}`}
              onBlur={(e) => {
                const n = Number(toEnDigits(e.target.value).replace(/[,٬\s]/g, ''))
                if (!Number.isFinite(n) || n <= 0) return
                onChange({
                  columns: orderedIds.map((cid) => ({
                    id: cid,
                    hidden: colSettings.get(cid)?.hidden ?? false,
                    widthPx: cid === id ? Math.round(n) : colSettings.get(cid)?.widthPx,
                    order: i,
                  })),
                  pageSize: settings?.pageSize,
                })
              }}
            />
          </div>
        )
      })}
      <div className="hd-grid-settings__actions">
        <Button size="sm" variant="ghost" onClick={onReset}>
          بازنشانی پیش‌فرض
        </Button>
      </div>
    </div>
  )
}

/* ---------- پنل فیلترهای ذخیره‌شده ---------- */
interface SavedPanelProps {
  saved: SavedFilterEntry[]
  currentFilters: GridFilter[]
  hasCurrent: boolean
  onApply: (entry: SavedFilterEntry) => void
  onDelete: (id: string) => void
  onSave: (name: string) => void
}

function SavedFiltersPanel({ saved, currentFilters, hasCurrent, onApply, onDelete, onSave }: SavedPanelProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  return (
    <div className="hd-grid-saved" data-testid="grid-saved-panel">
      <p className="hd-theme-panel__title">فیلترهای ذخیره‌شده</p>
      {saved.length === 0 && <p className="hd-theme-panel__hint">فیلتر ذخیره‌شده‌ای وجود ندارد.</p>}
      {saved.map((entry) => (
        <div key={entry.id} className="hd-grid-saved__item">
          <span className="hd-grid-saved__name">{entry.name}</span>
          <Button size="sm" onClick={() => onApply(entry)}>
            اعمال
          </Button>
          <Button size="sm" variant="ghost" aria-label={`حذف فیلتر ذخیره‌شده ${entry.name}`} onClick={() => onDelete(entry.id)}>
            حذف
          </Button>
        </div>
      ))}
      <div className="hd-grid-filter-form__row">
        <span className="hd-grid-filter-form__label">ذخیره فیلتر فعلی با نام</span>
        <Input
          aria-label="نام فیلتر ذخیره‌شده"
          value={name}
          onChange={(e) => {
            setName(e.target.value)
            setError('')
          }}
          errorText={error}
          placeholder="نمونه: اسناد دی ماه"
        />
      </div>
      <div className="hd-grid-settings__actions">
        <Button
          size="sm"
          variant="primary"
          disabled={!hasCurrent}
          onClick={() => {
            if (!name.trim()) {
              setError('نام فیلتر الزامی است')
              return
            }
            onSave(name.trim())
            setName('')
          }}
        >
          ذخیره فیلتر فعلی
        </Button>
      </div>
      {!hasCurrent && <p className="hd-theme-panel__hint">برای ذخیره، ابتدا حداقل یک فیلتر فعال کنید.</p>}
      {currentFilters.length > 0 && (
        <p className="hd-theme-panel__hint">{`${toFaDigits(currentFilters.length)} فیلتر فعال در جدول`}</p>
      )}
    </div>
  )
}

/* ---------- DataGrid ---------- */
export function DataGrid<TRow extends { id: string }>({
  columns,
  fetchGrid,
  totalsFields,
  onRowAction,
  bulkActions = ['print', 'history'],
  onBulkAction,
  settingsKey = 'hd-grid-default',
  emptyTitle,
  emptyHint,
  ariaLabel = 'جدول داده',
  toolbarExtra,
  rowStatus,
  testId,
  initialPageSize = 25,
  queryEpoch,
}: DataGridProps<TRow>) {
  const unit = useSessionStore((s) => s.moneyUnit)
  const density = useThemeStore((s) => s.density)
  const rowH = useMemo(() => gridRowHeightPx(density), [density])

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(initialPageSize)
  const [sort, setSort] = useState<{ field: string; direction: SortDirection } | null>(null)
  const [filters, setFilters] = useState<GridFilter[]>([])
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())

  const adapter = useMemo(() => createLocalGridSettingsAdapter(`hd-grid:${settingsKey}`), [settingsKey])
  const [settings, setSettingsState] = useState<GridSettings | null>(null)
  const [savedFilters, setSavedFilters] = useState<SavedFilterEntry[]>([])
  useEffect(() => {
    let live = true
    void adapter.loadSettings().then((s) => {
      if (live) setSettingsState(s)
    })
    void adapter.loadSavedFilters().then((f) => {
      if (live) setSavedFilters(f)
    })
    return () => {
      live = false
    }
  }, [adapter])
  useEffect(() => {
    if (settings?.pageSize && settings.pageSize !== pageSize) setPageSize(settings.pageSize)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings])

  const persistSettings = (next: GridSettings | null) => {
    setSettingsState(next)
    if (next) void adapter.saveSettings(next)
    else void adapter.saveSettings({ columns: [] })
  }
  const persistSaved = (list: SavedFilterEntry[]) => {
    setSavedFilters(list)
    void adapter.saveSavedFilters(list)
  }

  const request = useMemo<GridQueryRequest>(
    () => ({
      page,
      pageSize,
      sort: sort ? [sort] : undefined,
      filters: filters.length > 0 ? filters : undefined,
      search: search.trim() ? search.trim() : undefined,
      totals_fields: totalsFields && totalsFields.length > 0 ? totalsFields : undefined,
    }),
    [page, pageSize, sort, filters, search, totalsFields],
  )

  const query = useQuery({
    queryKey: ['hd-grid', settingsKey, request, queryEpoch ?? 'static'],
    queryFn: () => fetchGrid(request),
    placeholderData: keepPreviousData,
  })

  // انتخاب ردیف‌ها با تغییر درخواست پاک می‌شود (مجموعه جدید)
  useEffect(() => {
    setSelected(new Set())
  }, [request])

  /* ---------- تنظیمات ستون‌ها ---------- */
  const hiddenIds = useMemo(
    () => new Set((settings?.columns ?? []).filter((c) => c.hidden).map((c) => c.id)),
    [settings],
  )
  const orderedColumns = useMemo(() => {
    const order = (settings?.columns ?? [])
      .filter((c) => c.order !== undefined)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((c) => c.id)
    const rest = columns.map((c) => c.id).filter((id) => !order.includes(id))
    const map = new Map(columns.map((c) => [c.id, c]))
    const ids = [...order.filter((id) => map.has(id)), ...rest]
    return ids.map((id) => map.get(id)).filter((c): c is GridColumn<TRow> => c !== undefined && !hiddenIds.has(c.id))
  }, [columns, settings, hiddenIds])
  const widthOf = (col: GridColumn<TRow>): number =>
    settings?.columns.find((s) => s.id === col.id)?.widthPx ?? col.widthPx ?? (col.numeric ? 170 : 150)
  const colExpr = useMemo(() => {
    const parts = orderedColumns.map((c) => {
      if (c.money || c.numeric) return `minmax(calc(var(--hd-space-12) + var(--hd-space-6)), ${widthOf(c)}px)`
      return `${widthOf(c)}px`
    })
    return `var(--hd-space-6) ${parts.join(' ')} var(--hd-layout-grid-actions-width-px)`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderedColumns, settings])

  /* ---------- TanStack Table (مدل داده) ---------- */
  const data = query.data?.data ?? []
  const columnDefs = useMemo<ColumnDef<TRow>[]>(
    () => orderedColumns.map((c) => ({ id: c.id, accessorFn: (row) => (row as Record<string, unknown>)[c.id] })),
    [orderedColumns],
  )
  const table = useReactTable({
    data,
    columns: columnDefs,
    getCoreRowModel: getCoreRowModel(),
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
  })
  const tableRows = table.getRowModel().rows

  /* ---------- Virtual Scrolling (TanStack Virtual) ---------- */
  const scrollRef = useRef<HTMLDivElement | null>(null)
  const virtualizer = useVirtualizer({
    count: tableRows.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => rowH,
    overscan: 6,
    initialRect: { width: 1024, height: 720 },
  })
  const vItems = virtualizer.getVirtualItems()
  const totalSize = virtualizer.getTotalSize()

  /* ---------- کنش‌ها ---------- */
  const cycleSort = (colId: string) => {
    setSort((prev) => {
      if (!prev || prev.field !== colId) return { field: colId, direction: 'asc' }
      if (prev.direction === 'asc') return { field: colId, direction: 'desc' }
      return null
    })
    setPage(1)
  }

  const applyFilter = (f: GridFilter) => {
    setFilters((prev) => [...prev.filter((x) => x.field !== f.field), f])
    setPage(1)
    setFilterCol(null)
  }
  const removeFilter = (field: string) => {
    setFilters((prev) => prev.filter((x) => x.field !== field))
    setPage(1)
  }

  const pageIds = data.map((r) => r.id)
  const allPageSelected = pageIds.length > 0 && pageIds.every((id) => selected.has(id))
  const somePageSelected = pageIds.some((id) => selected.has(id))
  const toggleAllPage = () => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (allPageSelected) pageIds.forEach((id) => next.delete(id))
      else pageIds.forEach((id) => next.add(id))
      return next
    })
  }
  const toggleRow = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /* ---------- پاپ‌اورها ---------- */
  const [filterCol, setFilterCol] = useState<string | null>(null)
  const [menuRowId, setMenuRowId] = useState<string | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [savedOpen, setSavedOpen] = useState(false)
  const filterBtnRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const kebabRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const settingsBtnRef = useRef<HTMLButtonElement>(null)
  const savedBtnRef = useRef<HTMLButtonElement>(null)

  /* ---------- خروجی CSV (UTF-8 BOM + تاریخ ISO/شمسی + اعداد لاتین خام — Q11) ---------- */
  const [exporting, setExporting] = useState(false)
  const handleExport = async () => {
    setExporting(true)
    try {
      const base: GridQueryRequest = {
        page: 1,
        pageSize: 1000,
        sort: sort ? [sort] : undefined,
        filters: filters.length > 0 ? filters : undefined,
        search: search.trim() ? search.trim() : undefined,
      }
      const first = await fetchGrid(base)
      const all: TRow[] = [...first.data]
      for (let p = 2; p <= first.page.total_pages; p++) {
        const res = await fetchGrid({ ...base, page: p })
        all.push(...res.data)
      }
      const csvCols: CsvColumn<TRow>[] = []
      for (const col of orderedColumns) {
        if (col.csvIsoDate) {
          csvCols.push(
            ...dateCsvColumns<TRow>(col.label, (r) => rawValue(r, col.id)),
          )
        } else {
          csvCols.push({
            label: col.label,
            value: (r) => (col.csvValue ? col.csvValue(r) : rawValue(r, col.id)),
          })
        }
      }
      downloadCsv('hesabdar-export.csv', buildCsv(csvCols, all))
    } finally {
      setExporting(false)
    }
  }

  const total = query.data?.page.total_count ?? 0
  const totalPages = query.data?.page.total_pages ?? 1
  const start = total === 0 ? 0 : (page - 1) * pageSize + 1
  const end = Math.min(page * pageSize, total)

  const renderCell = (row: TRow, col: GridColumn<TRow>): ReactNode => {
    if (col.render) return col.render(row)
    if (col.money) return moneyFa(Number(rawValue(row, col.id) || 0), unit)
    if (col.numeric) return groupFa(Number(rawValue(row, col.id) || 0))
    return rawValue(row, col.id)
  }

  const menuRow = menuRowId ? data.find((r) => r.id === menuRowId) : undefined
  const filterColDef = filterCol ? columns.find((c) => c.id === filterCol) : undefined

  const isLoading = query.isLoading
  const isError = query.isError

  return (
    <div className="hd-grid" data-testid={testId}>
      <div className="hd-grid-toolbar">
        <span className="hd-grid-toolbar__search">
          <Input
            aria-label="جستجوی سریع در شرح"
            placeholder="جستجوی سریع در شرح…"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(1)
            }}
          />
        </span>
        {toolbarExtra}
        <span className="hd-grid-toolbar__spacer" aria-hidden="true" />
        <Tooltip label="تنظیمات ستون‌ها">
          <Button
            ref={settingsBtnRef}
            size="sm"
            variant="ghost"
            aria-label="تنظیمات ستون‌ها"
            aria-haspopup="dialog"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen((v) => !v)}
            icon={<IconColumns />}
          >
            ستون‌ها
          </Button>
        </Tooltip>
        <Tooltip label="فیلترهای ذخیره‌شده">
          <Button
            ref={savedBtnRef}
            size="sm"
            variant="ghost"
            aria-label="فیلترهای ذخیره‌شده"
            aria-haspopup="dialog"
            aria-expanded={savedOpen}
            onClick={() => setSavedOpen((v) => !v)}
            icon={<IconFilter />}
          >
            فیلترها
          </Button>
        </Tooltip>
        <Button size="sm" onClick={() => void handleExport()} loading={exporting} icon={<IconDownload />}>
          خروجی CSV
        </Button>
        <Button size="sm" onClick={() => window.print()} icon={<IconPrint />}>
          چاپ
        </Button>
      </div>

      {filters.length > 0 && (
        <div className="hd-grid-chips" aria-label="فیلترهای فعال">
          {filters.map((f) => {
            const col = columns.find((c) => c.id === f.field)
            const valueText =
              f.value === undefined
                ? ''
                : col?.filterType === 'date'
                  ? ` ${formatJalali(String(f.value))}`
                  : ` ${String(f.value)}`
            const value2Text =
              f.value2 === undefined ? '' : col?.filterType === 'date' ? ` تا ${formatJalali(String(f.value2))}` : ` تا ${String(f.value2)}`
            return (
              <span key={`${f.field}-${f.operator}`} className="hd-grid-chip" data-testid="filter-chip">
                <IconFilter className="hd-flip-rtl" />
                <span>
                  {`${col?.label ?? f.field}: ${GRID_OPERATOR_LABEL[f.operator]}${valueText}${value2Text}`}
                </span>
                <button
                  type="button"
                  className="hd-grid-chip__remove"
                  aria-label={`حذف فیلتر ${col?.label ?? f.field}`}
                  onClick={() => removeFilter(f.field)}
                >
                  ×
                </button>
              </span>
            )
          })}
        </div>
      )}

      {selected.size > 0 && (
        <div className="hd-grid-bulk" data-testid="bulk-bar" role="region" aria-label="عملیات گروهی">
          <span>{`${toFaDigits(selected.size)} ردیف انتخاب‌شده`}</span>
          {bulkActions.map((a) => (
            <Button key={a} size="sm" onClick={() => onBulkAction?.([...selected], a)}>
              {`${ACTION_LABEL[a]} گروهی`}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
            لغو انتخاب
          </Button>
        </div>
      )}

      {totalsFields && totalsFields.length > 0 && (query.data?.totals ?? null) !== null && (
        <div className="hd-grid-totals" data-testid="grid-totals" role="status" aria-label="زیرجمع کل مجموعه فیلترشده">
          {totalsFields.map((f) => {
            const col = columns.find((c) => c.id === f)
            return (
              <span key={f} className="hd-grid-totals__item">
                <span className="hd-grid-totals__label">{`${col?.label ?? f}:`}</span>
                <span>{moneyFa(Number(query.data?.totals?.[f] ?? 0), unit)}</span>
              </span>
            )
          })}
        </div>
      )}

      {isError ? (
        <EmptyState
          testId="grid-error"
          tone="danger"
          title="خطا در دریافت داده"
          description="دریافت ردیف‌ها با خطا مواجه شد — می‌توانید دوباره تلاش کنید."
          action={{ label: 'تلاش دوباره', onClick: () => void query.refetch() }}
        />
      ) : isLoading ? (
        <div className="hd-grid-table hd-surface-table" aria-label={ariaLabel}>
          <div className="hd-grid-head hd-surface-table-header">
            <div className="hd-grid-head-row" style={cssVars({ gridTemplateColumns: colExpr })}>
              {orderedColumns.map((c) => (
                <div key={c.id} role="presentation" className="hd-grid-th">
                  {c.label}
                </div>
              ))}
            </div>
          </div>
          <div className="hd-grid-scroll" role="status" aria-label="در حال بارگذاری">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="hd-grid-skeleton-row" style={cssVars({ gridTemplateColumns: colExpr })} aria-hidden="true">
                {orderedColumns.map((c) => (
                  <span key={c.id} className="hd-grid-empty-cell">
                    <Skeleton className="hd-skeleton-line" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      ) : tableRows.length === 0 ? (
        <>
          <div className="hd-grid-table hd-surface-table" aria-label={ariaLabel}>
            <div className="hd-grid-head hd-surface-table-header">
              <div className="hd-grid-head-row" style={cssVars({ gridTemplateColumns: colExpr })}>
                {orderedColumns.map((c) => (
                  <div key={c.id} role="presentation" className="hd-grid-th">
                    {c.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
          <EmptyState
            testId="grid-empty"
            icon={<IconSearch />}
            title={emptyTitle ?? 'نتیجه‌ای برای فیلترها نیست'}
            description={emptyHint ?? 'با تنظیم فعلی فیلترها و جستجو، ردیفی یافت نشد. می‌توانید فیلترها را پاک کنید.'}
            action={{
              label: 'پاک‌کردن فیلترها',
              onClick: () => {
                setFilters([])
                setSearch('')
                setSort(null)
                setPage(1)
              },
            }}
          />
        </>
      ) : (
        <div className="hd-grid-table hd-surface-table" role="table" aria-label={ariaLabel} aria-rowcount={total}>
          <div role="rowgroup" className="hd-grid-head hd-surface-table-header">
            <div role="row" className="hd-grid-head-row" style={cssVars({ gridTemplateColumns: colExpr })}>
              <div role="columnheader" className="hd-grid-th hd-grid-cell--select">
                <input
                  ref={(el) => {
                    if (el) el.indeterminate = somePageSelected && !allPageSelected
                  }}
                  type="checkbox"
                  className="hd-check__input"
                  aria-label="انتخاب همه ردیف‌های صفحه"
                  checked={allPageSelected}
                  onChange={toggleAllPage}
                />
              </div>
              {orderedColumns.map((c) => {
                const sorted = sort?.field === c.id ? sort.direction : null
                return (
                  <div
                    key={c.id}
                    role="columnheader"
                    aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
                    className={['hd-grid-th', c.numeric || c.money ? 'hd-grid-cell--numeric' : ''].filter(Boolean).join(' ')}
                  >
                    {c.sortable ? (
                      <button type="button" className="hd-grid-th__sort" onClick={() => cycleSort(c.id)}>
                        <span>{c.label}</span>
                        {sorted && (
                          <span className="hd-grid-sort-marker" aria-hidden="true">
                            {sorted === 'asc' ? '▲' : '▼'}
                          </span>
                        )}
                        <span className="hd-visually-hidden">
                          {sorted ? (sorted === 'asc' ? 'مرتب‌سازی صعودی فعال' : 'مرتب‌سازی نزولی فعال') : 'فعال‌سازی مرتب‌سازی'}
                        </span>
                      </button>
                    ) : (
                      <span>{c.label}</span>
                    )}
                    {c.filterable && (
                      <button
                        type="button"
                        ref={(el) => {
                          if (el) filterBtnRefs.current.set(c.id, el)
                        }}
                        className="hd-grid-th__filter"
                        data-active={filters.some((f) => f.field === c.id) ? 'true' : undefined}
                        aria-label={`فیلتر ستون ${c.label}`}
                        aria-haspopup="dialog"
                        aria-expanded={filterCol === c.id}
                        onClick={() => setFilterCol((prev) => (prev === c.id ? null : c.id))}
                      >
                        <IconFilter />
                      </button>
                    )}
                  </div>
                )
              })}
              <div role="columnheader" className="hd-grid-th hd-grid-cell--actions">
                عملیات
              </div>
            </div>
          </div>
          <div
            ref={scrollRef}
            role="rowgroup"
            aria-label="ردیف‌های جدول"
            className="hd-grid-scroll"
          >
            {/* F-13: بدنه مجازی با position:relative — ردیف‌های absolute باید داخل همین کانتینر لنگر شوند؛
                در غیر این صورت به viewport لنگر می‌شوند و جدول از ساختار خارج می‌شود (شاهد: تصویر فهرست اسناد). */}
            <div className="hd-grid-body" style={cssVars({ blockSize: `${Math.max(totalSize, 0)}px` })}>
            {vItems.map((vr) => {
              const row = tableRows[vr.index]?.original as (TRow & { actions: GridRowAction[] }) | undefined
              if (!row) return null
              const status = rowStatus?.(row)
              const globalIdx = (page - 1) * pageSize + vr.index + 1
              const style = cssVars({
                gridTemplateColumns: colExpr,
                insetBlockStart: `${vr.start}px`,
                ...(status ? { '--hd-row-status': statusToneVar(status.tone) } : {}),
              })
              const actions = row.actions
              return (
                <div
                  key={row.id}
                  role="row"
                  data-testid="grid-row"
                  data-status={status?.key}
                  className="hd-grid-row"
                  style={style}
                >
                  <div role="cell" className="hd-grid-cell hd-grid-cell--select">
                    <input
                      type="checkbox"
                      className="hd-check__input"
                      aria-label={`انتخاب ردیف ${toFaDigits(globalIdx)}`}
                      checked={selected.has(row.id)}
                      onChange={() => toggleRow(row.id)}
                    />
                  </div>
                  {orderedColumns.map((c) => (
                    <div
                      key={c.id}
                      role="cell"
                      className={[
                        'hd-grid-cell',
                        c.numeric || c.money ? 'hd-grid-cell--numeric hd-tabular' : '',
                      ]
                        .filter(Boolean)
                        .join(' ')}
                    >
                      {renderCell(row, c)}
                    </div>
                  ))}
                  <div role="cell" className="hd-grid-cell hd-grid-cell--actions">
                    {row.actions
                      .filter((a) => INLINE_ROW_ACTIONS.includes(a))
                      .map((a) => {
                        const Icon = ACTION_ICON[a] ?? IconEye
                        return (
                          <Tooltip key={a} label={ACTION_LABEL[a]} side="bottom">
                            <button
                              type="button"
                              className="hd-grid-icon-btn"
                              aria-label={`${ACTION_LABEL[a]} ردیف ${toFaDigits(globalIdx)}`}
                              onClick={() => onRowAction?.(row.id, a)}
                            >
                              <Icon />
                            </button>
                          </Tooltip>
                        )
                      })}
                    <Tooltip label={actions.length === 0 ? 'مطابق وضعیت سند عملیاتی مجاز نیست' : 'سایر عملیات ردیف'}>
                      <button
                        type="button"
                        ref={(el) => {
                          if (el) kebabRefs.current.set(row.id, el)
                        }}
                        className="hd-grid-icon-btn"
                        aria-label={`عملیات ردیف ${toFaDigits(globalIdx)}`}
                        aria-haspopup="menu"
                        aria-expanded={menuRowId === row.id}
                        onClick={() => setMenuRowId((prev) => (prev === row.id ? null : row.id))}
                      >
                        <IconKebab />
                      </button>
                    </Tooltip>
                  </div>
                </div>
              )
            })}
            </div>
          </div>
        </div>
      )}

      <div className="hd-grid-footer">
        <p className="hd-grid-counter" data-testid="grid-counter">
          {`نمایش ${groupFa(start)} تا ${groupFa(end)} از ${groupFa(total)}`}
        </p>
        <div className="hd-grid-pager">
          <Tooltip label="صفحه قبل">
            <Button
              size="sm"
              variant="ghost"
              aria-label="صفحه قبل"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              icon={<IconUndo className="hd-flip-rtl" />}
            />
          </Tooltip>
          <Tooltip label="صفحه بعد">
            <Button
              size="sm"
              variant="ghost"
              aria-label="صفحه بعد"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              icon={<IconUndo />}
            />
          </Tooltip>
        </div>
        <Select
          aria-label="تعداد ردیف هر صفحه"
          value={String(pageSize)}
          onChange={(e) => {
            setPageSize(Number(e.target.value))
            setPage(1)
          }}
          options={PAGE_SIZES.map((n) => ({ value: String(n), label: toFaDigits(n) }))}
        />
      </div>

      {/* پاپ‌اور فیلتر ستونی */}
      {filterColDef && (
        <Popover
          open
          onClose={() => setFilterCol(null)}
          anchorRef={{ current: filterBtnRefs.current.get(filterColDef.id) ?? null }}
          label={`فیلتر ستون ${filterColDef.label}`}
        >
          <ColumnFilterForm
            col={filterColDef}
            current={filters.find((f) => f.field === filterColDef.id)}
            onApply={applyFilter}
            onRemove={() => removeFilter(filterColDef.id)}
          />
        </Popover>
      )}

      {/* منوی kebab عملیات ردیف — مجوزمحور از actions پاسخ سرور */}
      {menuRow && (
        <Popover
          open
          onClose={() => setMenuRowId(null)}
          anchorRef={{ current: kebabRefs.current.get(menuRow.id) ?? null }}
          label="عملیات ردیف"
          role="menu"
        >
          <div className="hd-menu" role="presentation">
            {menuRow.actions.length === 0 && (
              <p className="hd-theme-panel__hint">مطابق وضعیت سند عملیاتی مجاز نیست.</p>
            )}
            {menuRow.actions.map((a) => {
              const Icon = ACTION_ICON[a] ?? IconEye
              return (
                <Tooltip key={a} label={ACTION_LABEL[a]} side="bottom">
                  <button
                    type="button"
                    role="menuitem"
                    className="hd-menu-item"
                    onClick={() => {
                      onRowAction?.(menuRow.id, a)
                      setMenuRowId(null)
                    }}
                  >
                    <Icon className="hd-menu-item__icon" />
                    <span>{ACTION_LABEL[a]}</span>
                  </button>
                </Tooltip>
              )
            })}
          </div>
        </Popover>
      )}

      {/* پنل تنظیمات ستون‌ها */}
      <Popover open={settingsOpen} onClose={() => setSettingsOpen(false)} anchorRef={settingsBtnRef} label="تنظیمات ستون‌ها">
        <ColumnSettingsPanel
          allColumns={columns}
          orderedIds={orderedColumns.map((c) => c.id)}
          settings={settings}
          widthOf={widthOf}
          onChange={(s) => persistSettings(s)}
          onReset={() => persistSettings(null)}
        />
      </Popover>

      {/* پنل فیلترهای ذخیره‌شده */}
      <Popover open={savedOpen} onClose={() => setSavedOpen(false)} anchorRef={savedBtnRef} label="فیلترهای ذخیره‌شده">
        <SavedFiltersPanel
          saved={savedFilters}
          currentFilters={filters}
          hasCurrent={filters.length > 0}
          onApply={(entry) => {
            setFilters(entry.filters)
            setPage(1)
            setSavedOpen(false)
          }}
          onDelete={(id) => persistSaved(savedFilters.filter((f) => f.id !== id))}
          onSave={(name) => {
            persistSaved([...savedFilters, { id: `sf-${Date.now()}`, name, filters }])
            setSavedOpen(false)
          }}
        />
      </Popover>
    </div>
  )
}
