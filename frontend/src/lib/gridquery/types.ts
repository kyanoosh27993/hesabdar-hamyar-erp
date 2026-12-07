// حسابدار همیار ERP — قرارداد GridQuery v1 (مالک سند: docs/phase2/API_CONTRACTS.md بخش ۳؛ DEC-07/ADR-007)
// این تایپ‌ها عیناً JSON Schema قرارداد هستند؛ آداپتور client فاز ۳ و سرور فاز ۴ هر دو همین تایپ را می‌شناسند.

export type SortDirection = 'asc' | 'desc'

export interface GridSortKey {
  field: string
  direction: SortDirection
}

/** ۱۰ عملگر بند ۳۵ — عیناً */
export type GridFilterOperator =
  | 'contains'
  | 'equals'
  | 'notEquals'
  | 'startsWith'
  | 'endsWith'
  | 'gt'
  | 'lt'
  | 'between'
  | 'empty'
  | 'notEmpty'

export interface GridFilter {
  field: string
  operator: GridFilterOperator
  value?: unknown
  value2?: unknown
}

export interface GridQueryRequest {
  page: number // ≥1
  pageSize: number // 1..1000
  sort?: GridSortKey[] // حداکثر ۵
  filters?: GridFilter[] // حداکثر ۲۰ — ترکیب AND
  search?: string // جستجوی «شامل» روی ستون شرح استاندارد
  totals_fields?: string[] // زیرجمع سمت سرور روی کل مجموعه فیلترشده
}

/** مقادیر مجاز actions[] — عیناً قرارداد (نسخه ۱.۱: افزوده restore — بازگردانی ورودی لاگ) */
export type GridRowAction =
  | 'view'
  | 'edit'
  | 'delete'
  | 'print'
  | 'lock'
  | 'reopen'
  | 'confirm'
  | 'finalize'
  | 'copy'
  | 'history'
  | 'restore'

export interface GridMeta {
  schema_version: string
  tenant_id: string
  branch_id: string
  fiscal_year_id: string
}

export interface GridPage {
  page: number
  pageSize: number
  total_count: number
  total_pages: number
}

export interface GridQueryResponse<TRow extends { id: string }> {
  meta: GridMeta
  data: (TRow & { actions: GridRowAction[] })[]
  totals: Record<string, string>
  page: GridPage
}

/** خطای قرارداد — پیام با کد خطا (الزام بند ۴۰: شماره فرم و کد خطا) */
export class GridQueryError extends Error {
  constructor(
    public readonly code: string,
    public readonly formNo: string,
    message: string,
  ) {
    super(`${message} [${code}]`)
    this.name = 'GridQueryError'
  }
}
