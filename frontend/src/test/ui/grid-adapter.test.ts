// حسابدار همیار ERP — آزمون آداپتور GridQuery (بخش ۵ SPEC — قرارداد fetchGrid + تنظیمات)
import { describe, expect, it } from 'vitest'
import { createGridSource, createLocalGridSettingsAdapter, type GridSettings, type SavedFilterEntry } from '../../components/data-grid/gridQueryAdapter'
import { generateSampleDocs, computeSampleDocActions } from '../../lib/sample/generate'
import type { GridQueryRequest } from '../../lib/gridquery/types'
import type { DocListRow } from '../../lib/sample/generate'

const DOCS = generateSampleDocs(200, 42)
const fetchGrid = createGridSource<DocListRow>(DOCS, { computeActions: computeSampleDocActions })

describe('آداپتور async قرارداد GridQuery v1', () => {
  it('همان شکل Response قرارداد را برمی‌گرداند (meta/data/totals/page)', async () => {
    const req: GridQueryRequest = { page: 1, pageSize: 50, totals_fields: ['total_debit', 'total_credit'] }
    const res = await fetchGrid(req)
    expect(res.meta.schema_version).toBe('1.0')
    expect(res.page).toEqual({ page: 1, pageSize: 50, total_count: 200, total_pages: 4 })
    expect(res.data[0]).toHaveProperty('id')
    expect(Array.isArray(res.data[0].actions)).toBe(true)
    expect(res.totals.total_debit).toBeTypeOf('string')
  })
  it('sort/filters/search قراردادی در آداپتور کار می‌کند', async () => {
    const res = await fetchGrid({
      page: 1,
      pageSize: 10,
      sort: [{ field: 'doc_no', direction: 'desc' }],
      filters: [{ field: 'description', operator: 'contains', value: 'مواد اولیه' }],
    })
    expect(res.page.total_count).toBeLessThanOrEqual(200)
    expect(Number(res.data[0].doc_no)).toBeGreaterThanOrEqual(Number(res.data[res.data.length - 1].doc_no))
  })
})

describe('آداپتور تنظیمات Grid — ذخیره محلی برچسب‌دار (جایگزینی فاز ۴)', () => {
  it('ذخیره و بازیابی تنظیمات ستون‌ها', async () => {
    const adapter = createLocalGridSettingsAdapter('hd-grid:test')
    const settings: GridSettings = { columns: [{ id: 'doc_no', order: 2 }, { id: 'doc_date', order: 1 }], pageSize: 50 }
    await adapter.saveSettings(settings)
    const loaded = await adapter.loadSettings()
    expect(loaded).toEqual(settings)
  })
  it('ذخیره و بازیابی فیلترهای ذخیره‌شده', async () => {
    const adapter = createLocalGridSettingsAdapter('hd-grid:test-f')
    const list: SavedFilterEntry[] = [{ id: 'f1', name: 'اسناد پیش‌نویس', filters: [{ field: 'status', operator: 'equals', value: 'Draft' }] }]
    await adapter.saveSavedFilters(list)
    expect(await adapter.loadSavedFilters()).toEqual(list)
  })
})
