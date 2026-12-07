// حسابدار همیار ERP — موتور GridQuery v1 (آداپتور client فاز ۳ — PHASE3_PLAN بخش ۹؛ تعارض ۸)
// قرارداد: docs/phase2/API_CONTRACTS.md بخش ۳. در فاز ۴ همین تایپ با fetch سرور جایگزین می‌شود
// بدون تغییر کامپوننت Grid. عملیات روی کل مجموعه فیلترشده محاسبه می‌شود (totals — بند ۴۶).

import { compareIso } from '../iso/iso'
import type { GridFilter, GridQueryRequest, GridQueryResponse, GridRowAction } from './types'
import { GridQueryError } from './types'

/** نرمال‌سازی متنی فارسی برای جستجوی جزئی (معادل کارکرد pg_trgm در مود client) */
export function normalizeFa(input: unknown): string {
  return String(input ?? '')
    .replace(/ي/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/\u200c/g, ' ')
    .toLowerCase()
    .trim()
}

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/

function matchesFilter(row: Record<string, unknown>, f: GridFilter): boolean {
  const raw = row[f.field]
  switch (f.operator) {
    case 'contains':
      return normalizeFa(raw).includes(normalizeFa(f.value))
    case 'equals':
      return raw === f.value
    case 'notEquals':
      return raw !== f.value
    case 'startsWith':
      return normalizeFa(raw).startsWith(normalizeFa(f.value))
    case 'endsWith':
      return normalizeFa(raw).endsWith(normalizeFa(f.value))
    case 'gt':
    case 'lt':
      return compareValues(raw, f.value, f.operator === 'gt')
    case 'between': {
      const v = raw
      const [lo, hi] = [f.value, f.value2]
      if (typeof v === 'string' && ISO_DATE_RE.test(v)) {
        return compareIso(v, String(lo)) >= 0 && compareIso(v, String(hi)) <= 0 // بازه شامل دو سر
      }
      const n = Number(v)
      return n >= Number(lo) && n <= Number(hi)
    }
    case 'empty':
      return raw === null || raw === undefined || raw === ''
    case 'notEmpty':
      return !(raw === null || raw === undefined || raw === '')
    default: {
      const _exhaustive: never = f.operator
      throw new GridQueryError('GRID_OP_UNKNOWN', 'F12', `عملگر ناشناخته: ${String(_exhaustive)}`)
    }
  }
}

function compareValues(raw: unknown, bound: unknown, greater: boolean): boolean {
  if (typeof raw === 'string' && ISO_DATE_RE.test(String(bound))) {
    return greater ? compareIso(raw, String(bound)) > 0 : compareIso(raw, String(bound)) < 0
  }
  const n = Number(raw)
  const b = Number(bound)
  return greater ? n > b : n < b
}

function multiCompare(a: Record<string, unknown>, b: Record<string, unknown>, sort: NonNullable<GridQueryRequest['sort']>): number {
  for (const s of sort) {
    const av = a[s.field]
    const bv = b[s.field]
    let cmp: number
    if (typeof av === 'number' && typeof bv === 'number') cmp = av - bv
    else if (ISO_DATE_RE.test(String(av)) && ISO_DATE_RE.test(String(bv))) cmp = compareIso(String(av), String(bv))
    else cmp = normalizeFa(av) < normalizeFa(bv) ? -1 : normalizeFa(av) > normalizeFa(bv) ? 1 : 0
    if (cmp !== 0) return s.direction === 'asc' ? cmp : -cmp
  }
  return 0
}

export interface EngineOptions<TRow extends { id: string }> {
  /** ستون جستجوی سریع (search) — قرارداد: شرح استاندارد */
  searchField?: string
  /** عملیات مجوزمحور ردیف — بند ۳۵/۴۰ (وضعیت State Machine × مجوز کاربر) */
  computeActions?: (row: TRow) => GridRowAction[]
  meta?: GridQueryResponse<TRow>['meta']
}

const SAMPLE_META = {
  schema_version: '1.0',
  tenant_id: '3f6a2c9e-1111-4aaa-8bbb-2222cccc3333',
  branch_id: '8b1d4f02-4444-4bbb-9ccc-5555dddd6666',
  fiscal_year_id: 'c25e9a71-7777-4ccc-aeee-8888ffff9999',
}

/**
 * اجرای GridQuery v1 روی مجموعه in-memory (مود client فاز ۳ — داده نمونه برچسب‌دار UI-Sample-Data).
 * اعتبارسازی مرزهای قرارداد: page≥1، pageSize≤1000، sort≤5، filters≤20.
 */
export function executeGridQuery<TRow extends { id: string }>(
  rows: readonly TRow[],
  req: GridQueryRequest,
  opts: EngineOptions<TRow> = {},
): GridQueryResponse<TRow> {
  if (!Number.isInteger(req.page) || req.page < 1) {
    throw new GridQueryError('GRID_PAGE_INVALID', 'F12', 'page باید عدد صحیح ≥ 1 باشد')
  }
  if (!Number.isInteger(req.pageSize) || req.pageSize < 1 || req.pageSize > 1000) {
    throw new GridQueryError('GRID_PAGE_SIZE_INVALID', 'F12', 'pageSize باید بین ۱ تا ۱۰۰۰ باشد (سقف قرارداد)')
  }
  if ((req.sort?.length ?? 0) > 5) {
    throw new GridQueryError('GRID_SORT_MAX', 'F12', 'حداکثر ۵ ستون مرتب‌سازی مجاز است (قرارداد)')
  }
  if ((req.filters?.length ?? 0) > 20) {
    throw new GridQueryError('GRID_FILTER_MAX', 'F12', 'حداکثر ۲۰ شرط فیلتر مجاز است (قرارداد)')
  }

  let set = rows as readonly Record<string, unknown>[]
  for (const f of req.filters ?? []) {
    set = set.filter((r) => matchesFilter(r, f))
  }
  const search = normalizeFa(req.search ?? '')
  if (search) {
    const field = opts.searchField ?? 'description'
    set = set.filter((r) => normalizeFa(r[field]).includes(search))
  }
  if (req.sort?.length) {
    const sorted = [...set]
    sorted.sort((a, b) => multiCompare(a, b, req.sort!))
    set = sorted
  }

  const total_count = set.length
  const total_pages = Math.max(1, Math.ceil(total_count / req.pageSize))
  const start = (req.page - 1) * req.pageSize
  const data = set.slice(start, start + req.pageSize) as TRow[]

  const totals: Record<string, string> = {}
  for (const field of req.totals_fields ?? []) {
    let sum = 0
    for (const r of set) {
      const v = Number(r[field])
      if (Number.isFinite(v)) sum += v
    }
    totals[field] = String(sum)
  }

  return {
    meta: opts.meta ?? SAMPLE_META,
    data: data.map((r) => ({ ...r, actions: opts.computeActions ? opts.computeActions(r as TRow) : [] })),
    totals,
    page: { page: req.page, pageSize: req.pageSize, total_count, total_pages },
  }
}
