// حسابدار همیار ERP — آداپتور GridQuery (بند ۳۵ + قرارداد GridQuery v1 — API_CONTRACTS بخش ۳)
// fetchGrid = wrapper async با setTimeout(0) روی executeGridQuery (مود client فاز ۳ — داده نمونه برچسب‌دار).
// کامپوننت Grid هرگز مستقیم موتور را صدا نمی‌زند تا تعویض endpoint سرور فاز ۴ بدون تغییر باشد.
// GridSettingsAdapter: ذخیره محلی برچسب‌دار UI-Sample-Data؛ مقصد قراردادی فاز ۴ = endpoint سرور با همین تایپ.
import { executeGridQuery } from '../../lib/gridquery/engine'
import type { GridFilter, GridQueryRequest, GridQueryResponse, GridRowAction } from '../../lib/gridquery/types'

export type GridFetcher<TRow extends { id: string }> = (
  req: GridQueryRequest,
) => Promise<GridQueryResponse<TRow>>

export interface GridSourceOptions<TRow extends { id: string }> {
  /** عملیات مجوزمحور ردیف — قابل تزریق (پیش‌فرض فاز ۳: computeSampleDocActions) */
  computeActions?: (row: TRow) => GridRowAction[]
  /** ستون جستجوی سریع — قرارداد: شرح استاندارد */
  searchField?: string
}

export function createGridSource<TRow extends { id: string }>(
  rows: readonly TRow[],
  opts: GridSourceOptions<TRow> = {},
): GridFetcher<TRow> {
  return async (req: GridQueryRequest): Promise<GridQueryResponse<TRow>> => {
    await new Promise((resolve) => setTimeout(resolve, 0))
    return executeGridQuery(rows, req, {
      computeActions: opts.computeActions,
      searchField: opts.searchField ?? 'description',
    })
  }
}

/* ---------- تنظیمات Grid (بخش ۹.۱ — ترتیب/عرض/نمایش ستون‌ها + فیلترهای ذخیره‌شده) ---------- */

export interface GridColumnSetting {
  id: string
  hidden?: boolean
  widthPx?: number
  order?: number
}

export interface GridSettings {
  columns: GridColumnSetting[]
  pageSize?: number
}

export interface SavedFilterEntry {
  id: string
  name: string
  filters: GridFilter[]
}

export interface GridSettingsAdapter {
  loadSettings(): Promise<GridSettings | null>
  saveSettings(settings: GridSettings): Promise<void>
  loadSavedFilters(): Promise<SavedFilterEntry[]>
  saveSavedFilters(list: SavedFilterEntry[]): Promise<void>
}

/**
 * آداپتور محلی تنظیمات Grid — ذخیره در localStorage با کلید برچسب‌دار.
 * قرارداد تایپ‌ها عیناً قرارداد endpoint فاز ۴ است؛ تعویض مقصد بدون تغییر Grid انجام می‌شود.
 */
export function createLocalGridSettingsAdapter(storageKey: string): GridSettingsAdapter {
  const read = <T>(suffix: string): T | null => {
    try {
      const raw = localStorage.getItem(`${storageKey}:${suffix}`)
      return raw ? (JSON.parse(raw) as T) : null
    } catch {
      return null
    }
  }
  const write = (suffix: string, value: unknown): void => {
    try {
      localStorage.setItem(`${storageKey}:${suffix}`, JSON.stringify(value))
    } catch {
      /* حافظه در دسترس نیست — تنظیمات فقط نشست */
    }
  }
  return {
    loadSettings: async () => read<GridSettings>('settings'),
    saveSettings: async (settings) => write('settings', settings),
    loadSavedFilters: async () => read<SavedFilterEntry[]>('filters') ?? [],
    saveSavedFilters: async (list) => write('filters', list),
  }
}
