// حسابدار همیار ERP — تست موتور GridQuery v1 (قرارداد API_CONTRACTS بخش ۳؛ DEC-07)
// سناریوهای بند ۵۶ + بودجه عملکرد ADR-013 — همه در مود client روی داده نمونه برچسب‌دار.
import { executeGridQuery, normalizeFa } from '../engine'
import { computeRowActions, SAMPLE_USER_PERMISSIONS } from '../actions'
import type { DocListRow } from '../../sample/generate'
import { generateSampleDocs } from '../../sample/generate'
import { GridQueryError } from '../types'
import type { GridFilter } from '../types'

function makeRow(over: Partial<DocListRow> & { id: string }): DocListRow {
  return {
    doc_no: 1000,
    doc_date: '2026-06-15',
    doc_type: 'manual',
    status: 'Draft',
    description: 'خرید مواد اولیه از شرکت پارس',
    total_debit: '150000000',
    total_credit: '150000000',
    pre_ledger: true,
    ...over,
  }
}

const FIXTURE: DocListRow[] = [
  makeRow({ id: 'a', doc_no: 1001, description: 'خرید مواد اولیه از شرکت پارس', total_debit: '150000000', total_credit: '150000000' }),
  makeRow({ id: 'b', doc_no: 1002, description: 'فروش کالا به فروشگاه امین', doc_date: '2026-06-20', doc_type: 'sales', status: 'Finalized', total_debit: '200', total_credit: '200' }),
  makeRow({ id: 'c', doc_no: 1003, description: 'هزینه اجاره دفتر مرکزی', doc_date: '2026-05-10', doc_type: 'payment', status: 'Locked', total_debit: '300', total_credit: '300', pre_ledger: false }),
  makeRow({ id: 'd', doc_no: 1004, description: 'دریافت از مشتری شرکت پارس تجهیز', doc_date: '2026-07-01', doc_type: 'receipt', status: 'Reopened' }),
  makeRow({ id: 'e', doc_no: 1005, description: '', doc_date: '2026-06-02', total_debit: '50', total_credit: '50' }),
  makeRow({ id: 'f', doc_no: 1006, description: 'پرداخت حقوق — ي ک عربی', doc_date: '2026-06-30', total_debit: '70', total_credit: '70' }),
]

describe('۱۰ عملگر فیلتر بند ۳۵ — عیناً', () => {
  const run = (filters: GridFilter[]) =>
    executeGridQuery(FIXTURE, { page: 1, pageSize: 50, filters }).data.map((r) => r.id)

  it('contains — جستجوی جزئی متن («مواد اولیه» در شرح طولانی)', () => {
    expect(run([{ field: 'description', operator: 'contains', value: 'مواد اولیه' }])).toEqual(['a'])
  })
  it('equals / notEquals', () => {
    expect(run([{ field: 'doc_type', operator: 'equals', value: 'sales' }])).toEqual(['b'])
    expect(run([{ field: 'doc_type', operator: 'notEquals', value: 'manual' }])).toEqual(['b', 'c', 'd'])
  })
  it('startsWith / endsWith', () => {
    expect(run([{ field: 'description', operator: 'startsWith', value: 'خرید' }])).toEqual(['a'])
    expect(run([{ field: 'description', operator: 'endsWith', value: 'امین' }])).toEqual(['b'])
  })
  it('gt / lt — عددی', () => {
    expect(run([{ field: 'total_debit', operator: 'gt', value: 100 }])).toEqual(['a', 'b', 'c', 'd'])
    expect(run([{ field: 'total_debit', operator: 'lt', value: 100 }])).toEqual(['e', 'f'])
  })
  it('between — بازه شامل دو سر (تاریخ و عدد)', () => {
    expect(run([{ field: 'doc_date', operator: 'between', value: '2026-06-01', value2: '2026-06-30' }])).toEqual(['a', 'b', 'e', 'f'])
    expect(run([{ field: 'total_debit', operator: 'between', value: 50, value2: 200 }])).toEqual(['b', 'e', 'f'])
  })
  it('empty / notEmpty', () => {
    expect(run([{ field: 'description', operator: 'empty' }])).toEqual(['e'])
    expect(run([{ field: 'description', operator: 'notEmpty' }])).toEqual(['a', 'b', 'c', 'd', 'f'])
  })
  it('ترکیب چند فیلتر با AND (بند ۳۵)', () => {
    expect(
      run([
        { field: 'doc_type', operator: 'equals', value: 'manual' },
        { field: 'description', operator: 'contains', value: 'پارس' },
      ]),
    ).toEqual(['a'])
  })
  it('جستجوی سریع search روی شرح استاندارد + نرمال‌سازی فارسی (ي/ی، ك/ک، نیم‌فاصله)', () => {
    expect(normalizeFa('پرداخت ي ك')).toBe(normalizeFa('پرداخت ی ک'))
    const res = executeGridQuery(FIXTURE, { page: 1, pageSize: 50, search: 'ي' })
    expect(res.data.map((r) => r.id)).toContain('f')
  })
})

describe('مرتب‌سازی چندستونی قرارداد (max 5) و صفحه‌بندی', () => {
  it('مرتب‌سازی چندستونی — ترتیب آرایه = اولویت', () => {
    const rows = [
      makeRow({ id: '1', doc_date: '2026-06-01', doc_no: 2 }),
      makeRow({ id: '2', doc_date: '2026-06-01', doc_no: 1 }),
      makeRow({ id: '3', doc_date: '2026-05-01', doc_no: 9 }),
    ]
    const res = executeGridQuery(rows, {
      page: 1,
      pageSize: 10,
      sort: [
        { field: 'doc_date', direction: 'desc' },
        { field: 'doc_no', direction: 'asc' },
      ],
    })
    expect(res.data.map((r) => r.id)).toEqual(['2', '1', '3'])
  })
  it('صفحه‌بندی + total_count + total_pages روی مجموعه فیلترشده', () => {
    const res = executeGridQuery(FIXTURE, { page: 2, pageSize: 2, filters: [{ field: 'doc_type', operator: 'equals', value: 'manual' }] })
    expect(res.page).toEqual({ page: 2, pageSize: 2, total_count: 3, total_pages: 2 })
    expect(res.data).toHaveLength(1)
  })
  it('totals روی کل مجموعه فیلترشده — نه فقط صفحه جاری (بند ۴۶)', () => {
    const res = executeGridQuery(FIXTURE, {
      page: 1,
      pageSize: 2,
      filters: [{ field: 'doc_type', operator: 'equals', value: 'manual' }],
      totals_fields: ['total_debit', 'total_credit'],
    })
    expect(res.totals.total_debit).toBe(String(150000000 + 50 + 70))
    expect(res.totals.total_credit).toBe(String(150000000 + 50 + 70))
  })
  it('متای قرارداد — schema_version و شناسه‌های زمینه', () => {
    const res = executeGridQuery(FIXTURE, { page: 1, pageSize: 10 })
    expect(res.meta.schema_version).toBe('1.0')
    expect(res.meta.tenant_id).toBe('3f6a2c9e-1111-4aaa-8bbb-2222cccc3333')
  })
  it('مرزهای قرارداد — صفحه‌اندازه >۱۰۰۰، sort>۵، filters>۲۰ ممنوع', () => {
    expect(() => executeGridQuery(FIXTURE, { page: 1, pageSize: 1001 })).toThrow(GridQueryError)
    expect(() =>
      executeGridQuery(FIXTURE, { page: 1, pageSize: 10, sort: Array.from({ length: 6 }, (_, i) => ({ field: `f${i}`, direction: 'asc' as const })) }),
    ).toThrow(GridQueryError)
    expect(() =>
      executeGridQuery(FIXTURE, { page: 1, pageSize: 10, filters: Array.from({ length: 21 }, () => ({ field: 'x', operator: 'empty' as const })) }),
    ).toThrow(GridQueryError)
  })
})

describe('عملیات مجوزمحور ردیف — State Machine DEC-09 (بند ۳۵/۴۰)', () => {
  it('پیش‌نویس: ویرایش/حذف/تأیید مجاز', () => {
    expect(computeRowActions('Draft', SAMPLE_USER_PERMISSIONS)).toEqual(
      expect.arrayContaining(['view', 'edit', 'delete', 'confirm']),
    )
  })
  it('قطعی: بازگشایی فقط پیش از ثبت دفاتر (preLedger)', () => {
    const pre = computeRowActions('Finalized', SAMPLE_USER_PERMISSIONS, { preLedger: true })
    expect(pre).toContain('reopen')
    const post = computeRowActions('Finalized', SAMPLE_USER_PERMISSIONS, { preLedger: false })
    expect(post).not.toContain('reopen')
  })
  it('قفل: فقط مشاهده/چاپ/تاریخچه', () => {
    expect(computeRowActions('Locked', SAMPLE_USER_PERMISSIONS)).toEqual(['view', 'print', 'history'])
  })
  it('قطعی: append-only — ویرایش/حذف هرگز مجاز نیست', () => {
    const acts = computeRowActions('Finalized', SAMPLE_USER_PERMISSIONS, { preLedger: true })
    expect(acts).not.toContain('edit')
    expect(acts).not.toContain('delete')
  })
  it('قطع مجوز کاربر عملیات را حذف می‌کند (بند ۴۰)', () => {
    const perms = new Set(['view', 'print'] as const)
    expect(computeRowActions('Draft', perms)).toEqual(['view', 'print'])
    expect(computeRowActions('Finalized', new Set(['view'] as const), { preLedger: true })).toEqual(['view'])
  })
})

describe('بودجه عملکرد Grid — ADR-013 (۵۰۰۰ ردیف ≤ ۲۵۰ms)', () => {
  const docs = generateSampleDocs(5000)
  it('سورت نزولی مبلغ + فیلتر contains + search + totals زیر بودجه', () => {
    const t0 = performance.now()
    const res = executeGridQuery(docs, {
      page: 1,
      pageSize: 50,
      sort: [{ field: 'total_debit', direction: 'desc' }],
      filters: [
        { field: 'status', operator: 'notEquals', value: 'Voided' },
        { field: 'doc_date', operator: 'between', value: '2026-06-01', value2: '2026-06-30' },
        { field: 'description', operator: 'contains', value: 'مواد اولیه' },
      ],
      totals_fields: ['total_debit', 'total_credit'],
    })
    const elapsed = performance.now() - t0
    expect(res.data).toHaveLength(Math.min(50, res.page.total_count))
    expect(elapsed).toBeLessThan(250)
  })
  it('داده نمونه قطعی — seed-دار و تکرارپذیر', () => {
    const again = generateSampleDocs(5000)
    expect(again[0]).toEqual(docs[0])
    expect(docs).toHaveLength(5000)
  })
})
