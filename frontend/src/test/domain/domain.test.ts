// حسابدار همیار ERP — آزمون لایه دامنه (فاز ۳.۵ — سناریوهای دستور صاحب برنامه)
// پوشش: مرتب‌سازی بر اساس تاریخ سند، قاعده «بازه مرتب‌شده بدون سند جدید»، گارد ثبت دائمی و قفل،
// لاگ ریزدانه (از چه به چه)، بازگردانی با نکات ایمنی، کپی سند/ردیف بین سال‌های مالی، شماره جاافتاده،
// ماهیت حساب و هشدار مغایرت.
import { describe, expect, it, beforeEach } from 'vitest'
import { planSortRange } from '../../lib/domain/numbering'
import { useDomainStore, type SaveDocInput } from '../../lib/domain/store'
import { checkRowsNature, findGapNos, suggestNextRegNo, coveringSortedRange, effectiveNature } from '../../lib/domain/warnings'
import { CODING_SEED } from '../../lib/coding/coding'
import { toFaDigits } from '../../lib/digits'
import type { Doc, FiscalYear } from '../../lib/domain/model'

function makeDoc(over: Partial<Doc> & Pick<Doc, 'id' | 'docNo' | 'docDate' | 'registeredAt'>): Doc {
  return {
    fyId: 'fy-1405',
    regNo: over.docNo,
    type: 'manual',
    status: 'Draft',
    description: 'سند آزمون',
    rows: [
      { id: 'r1', rowNo: 1, accountCode: '100001', accountName: 'صندوق', tafsil: '', costCenter: '', project: '', debit: 1000, credit: 0 },
      { id: 'r2', rowNo: 2, accountCode: '400001', accountName: 'فروش کالا', tafsil: '', costCenter: '', project: '', debit: 0, credit: 1000 },
    ],
    sorted: false,
    preLedger: true,
    registeredBy: 'کاربر آزمون',
    ...over,
  }
}

const EMPTY_FY: FiscalYear = { id: 'fy-1405', label: '۱۴۰۵', sortedRanges: [] }

describe('موتور مرتب‌سازی — planSortRange', () => {
  it('مرتب‌سازی بر اساس تاریخ سند انجام می‌شود نه تاریخ ثبت در سیستم', () => {
    const docs = [
      makeDoc({ id: 'a', docNo: 10, docDate: '2026-05-10', registeredAt: '2026-09-01T08:00:00Z' }),
      makeDoc({ id: 'b', docNo: 11, docDate: '2026-04-01', registeredAt: '2026-09-02T08:00:00Z' }),
    ]
    const plan = planSortRange(docs, EMPTY_FY, '2026-01-01', '2026-12-31', '2026-09-03T08:00:00Z')
    const order = plan.assignments.map((a) => a.docId)
    expect(order).toEqual(['b', 'a']) // سند با تاریخ خرداد، شماره کوچک‌تر می‌گیرد
    expect(plan.assignments[0].newNo).toBe(10)
    expect(plan.assignments[1].newNo).toBe(11)
    expect(plan.result.renumbered).toHaveLength(2)
  })

  it('بازه قبلاً مرتب‌شده بدون سند جدید — شماره‌ها تغییر نمی‌کند (قاعده صاحب برنامه)', () => {
    const fy: FiscalYear = { id: 'fy-1405', label: '۱۴۰۵', sortedRanges: [{ from: '2026-03-21', to: '2026-06-30', sortedAt: '2026-07-01T10:00:00Z' }] }
    const docs = [
      makeDoc({ id: 'a', docNo: 1, docDate: '2026-04-05', registeredAt: '2026-04-05T12:00:00Z' }),
      makeDoc({ id: 'b', docNo: 2, docDate: '2026-05-05', registeredAt: '2026-05-05T12:00:00Z' }),
    ]
    const plan = planSortRange(docs, fy, '2026-03-21', '2026-06-30', '2026-09-03T08:00:00Z')
    expect(plan.result.skippedNoNewDocs).toBe(true)
    expect(plan.assignments).toHaveLength(0)
  })

  it('بازه مرتب‌شده با سند جدید ثبت‌شده در بازه — دوباره مرتب می‌شود', () => {
    const fy: FiscalYear = { id: 'fy-1405', label: '۱۴۰۵', sortedRanges: [{ from: '2026-03-21', to: '2026-06-30', sortedAt: '2026-07-01T10:00:00Z' }] }
    const docs = [
      makeDoc({ id: 'a', docNo: 1, docDate: '2026-05-05', registeredAt: '2026-04-06T12:00:00Z' }),
      makeDoc({ id: 'c', docNo: 3, docDate: '2026-04-01', registeredAt: '2026-08-01T12:00:00Z' }), // جدید پس از sortedAt
    ]
    const plan = planSortRange(docs, fy, '2026-03-21', '2026-06-30', '2026-09-03T08:00:00Z')
    expect(plan.result.skippedNoNewDocs).toBe(false)
    expect(plan.assignments).toHaveLength(2)
    expect(plan.assignments.map((a) => a.docId)).toEqual(['c', 'a']) // ترتیب تاریخی
    expect(plan.assignments[0].newNo).toBe(1)
    expect(plan.assignments[1].newNo).toBe(3)
    expect(plan.result.changedCount).toBe(2)
  })

  it('سند قفل‌شده از بازشماره‌گیری مستثنا است و شماره‌ها بدون تداخل می‌مانند', () => {
    const docs = [
      makeDoc({ id: 'a', docNo: 5, docDate: '2026-05-10', registeredAt: '2026-05-10T12:00:00Z', status: 'Locked' }),
      makeDoc({ id: 'b', docNo: 6, docDate: '2026-04-01', registeredAt: '2026-04-01T12:00:00Z' }),
    ]
    const plan = planSortRange(docs, EMPTY_FY, '2026-01-01', '2026-12-31', '2026-09-03T08:00:00Z')
    expect(plan.assignments).toHaveLength(1) // فقط سند غیرقفل
    expect(plan.assignments[0]).toEqual({ docId: 'b', newNo: 6 }) // از مجموعه شماره‌های موجودِ بازه
  })
})

describe('هشدارهای مالی — warnings', () => {
  it('مغایرت ماهیت: حساب بدهکارِ ماهیت در سمت بستانکار خطا می‌دهد', () => {
    const rows = [
      { rowNo: 1, accountCode: '100001', accountName: 'صندوق', debit: 0, credit: 500 }, // صندوق بدهکارِ ماهیت است
      { rowNo: 2, accountCode: '400001', accountName: 'فروش کالا', debit: 0, credit: 500 }, // درآمد بستانکار — درست
      { rowNo: 3, accountCode: '210001', accountName: 'مالیات بر ارزش افزوده', debit: 500, credit: 0 }, // ماهیت «هر دو» — درست
    ]
    const out = checkRowsNature(rows, CODING_SEED)
    expect(out).toHaveLength(1)
    expect(out[0]).toMatchObject({ rowNo: 1, side: 'credit', nature: 'debit' })
  })

  it('شماره جاافتاده: گپ پس از حذف سند شناسایی و پیشنهاد می‌شود', () => {
    const docs = [
      makeDoc({ id: 'a', docNo: 1, docDate: '2026-04-01', registeredAt: '2026-04-01T12:00:00Z' }),
      makeDoc({ id: 'b', docNo: 3, docDate: '2026-04-02', registeredAt: '2026-04-02T12:00:00Z' }),
    ]
    expect(findGapNos(docs, 'fy-1405')).toEqual([2])
    expect(suggestNextRegNo(docs, 'fy-1405')).toBe(2)
    expect(suggestNextRegNo([docs[0]], 'fy-1405')).toBe(2) // بدون گپ → بیشینه + ۱
  })

  it('تشخیص بازه مرتب‌شده برای تاریخ سند + بازنویسی ماهیت کاربر', () => {
    const fy: FiscalYear = { id: 'fy-1405', label: '۱۴۰۵', sortedRanges: [{ from: '2026-03-21', to: '2026-06-30', sortedAt: '2026-07-01T10:00:00Z' }] }
    expect(coveringSortedRange(fy, '2026-04-10')).toBeDefined()
    expect(coveringSortedRange(fy, '2026-07-10')).toBeUndefined()
    expect(effectiveNature(CODING_SEED, '100001', { '100001': 'both' })).toBe('both')
    expect(effectiveNature(CODING_SEED, '400001', {})).toBe('credit')
  })
})

describe('Store دامنه — چرخه کامل سند', () => {
  const initial = useDomainStore.getState()

  beforeEach(() => {
    useDomainStore.setState({
      docs: [...initial.docs],
      fys: initial.fys.map((f) => ({ ...f, sortedRanges: [...f.sortedRanges] })),
      audit: [],
      accountNatureOverrides: {},
      coding: structuredClone(CODING_SEED),
      codingNav: { groupId: null, klCode: null, moinCode: null },
      activeFyId: 'fy-1405',
      version: initial.version,
    })
  })

  const balancedInput: SaveDocInput = {
    fyId: 'fy-1405',
    docDate: '2026-12-05',
    type: 'manual',
    description: 'سند آزمونی برای چرخه',
    rows: [
      { accountCode: '100001', accountName: 'صندوق', tafsil: '', costCenter: '', project: '', debit: 0, credit: 1000 },
      { accountCode: '500002', accountName: 'بهای مواد مصرفی', tafsil: '', costCenter: '', project: '', debit: 1000, credit: 0 },
    ],
  }

  it('ثبت سند جدید با شماره جاافتاده (بند ۱ دستور صاحب برنامه)', () => {
    const s = useDomainStore.getState()
    const victim = s.docs.find((d) => d.fyId === 'fy-1405')!
    const del = useDomainStore.getState().deleteDoc(victim.id)
    expect(del.ok).toBe(true)
    const gapNo = suggestNextRegNo(useDomainStore.getState().docs, 'fy-1405')
    const created = useDomainStore.getState().createDoc({ ...balancedInput, useGapNo: true })
    expect(created.regNo).toBe(gapNo)
  })

  it('ویرایش سند — لاگ ریزدانه «از چه به چه» برای حساب و مبلغ', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    const updated: SaveDocInput = {
      ...balancedInput,
      description: 'شرح اصلاح‌شده',
      rows: [
        // همان ردیف‌های سند (همان شناسه) — فقط حساب و مبالغ تغییر می‌کند
        { id: created.rows[0].id, accountCode: '100002', accountName: 'بانک ملت — جاری', tafsil: '', costCenter: '', project: '', debit: 0, credit: 2500 },
        { id: created.rows[1].id, accountCode: '500002', accountName: 'بهای مواد مصرفی', tafsil: '', costCenter: '', project: '', debit: 2500, credit: 0 },
      ],
    }
    const res = useDomainStore.getState().updateDoc(created.id, updated)
    expect(res.ok).toBe(true)
    const entry = useDomainStore.getState().audit.find((e) => e.docId === created.id && e.action === 'update')!
    expect(entry.summary).toContain('حساب')
    expect(entry.summary).toContain('از «100001 صندوق» به «100002 بانک ملت — جاری»')
    expect(entry.summary).toContain('مبلغ بدهکار')
    expect(entry.reversible).toBe(true)
  })

  it('ثبت دائمی سند مرتب‌نشده ممنوع است و با مرتب‌سازی بازه ممکن می‌شود', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    useDomainStore.getState().confirmDoc(created.id)
    const fin1 = useDomainStore.getState().finalizeDoc(created.id)
    expect(fin1.ok).toBe(false)
    if (fin1.ok) throw new Error('نباید موفق می‌شد')
    expect(fin1.reason).toBe('sort-required')
    const sortRes = useDomainStore.getState().sortRange('fy-1405', created.docDate, created.docDate)
    expect(sortRes.op.ok).toBe(true)
    const fin2 = useDomainStore.getState().finalizeDoc(created.id)
    expect(fin2.ok).toBe(true)
    // قفل فقط برای سند ثبت دائمی — و پس از دائمی شدن مجاز
    const lock = useDomainStore.getState().lockDoc(created.id)
    expect(lock.ok).toBe(true)
    const doc = useDomainStore.getState().docById(created.id)!
    expect(doc.status).toBe('Locked')
  })

  it('قفل سند غیردائمی ممنوع است (فقط سند ثبت دائمی قفل می‌شود)', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    const res = useDomainStore.getState().lockDoc(created.id)
    expect(res.ok).toBe(false)
    if (res.ok) throw new Error('نباید موفق می‌شد')
    expect(res.reason).toContain('ثبت دائمی')
  })

  it('مرتب‌سازی: لاگ شماره قبلی → شماره دائمی جدید + اسناد مرتب‌شده علامت می‌خورند', () => {
    // تاریخ میانی سال — تا سند جدید در میانه ترتیب تاریخی قرار گیرد و شماره‌اش واقعاً تغییر کند
    const created = useDomainStore.getState().createDoc({ ...balancedInput, docDate: '2026-08-15' })
    const beforeNo = created.docNo
    const res = useDomainStore.getState().sortRange('fy-1405', '2026-01-01', '2026-12-31')
    expect(res.op.ok).toBe(true)
    const entry = useDomainStore.getState().audit.filter((e) => e.action === 'sort').at(-1)!
    expect(entry.summary).toContain('تاریخ سند')
    expect(res.changedCount).toBeGreaterThan(0)
    const faNo = toFaDigits(beforeNo)
    const doc = useDomainStore.getState().docById(created.id)!
    expect(entry.changes.some((c) => c.from === faNo)).toBe(true)
    expect(doc.docNo).not.toBe(beforeNo)
    expect(doc.sorted).toBe(true)
  })

  it('بازه مرتب‌شده بدون سند جدید — پیام «بدون تغییر شماره‌ها» (قاعده صاحب برنامه)', () => {
    const res1 = useDomainStore.getState().sortRange('fy-1405', '2026-12-05', '2026-12-06')
    expect(res1.op.ok).toBe(true)
    const res2 = useDomainStore.getState().sortRange('fy-1405', '2026-12-05', '2026-12-06')
    expect(res2.skippedNoNewDocs).toBe(true)
    expect(res2.op.ok).toBe(true)
    if (!res2.op.ok) throw new Error('نباید ناموفق می‌شد')
    expect(res2.op.message).toContain('بدون تغییر')
  })

  it('حذف سند و بازگردانی آن با کنترل تراز و شماره اشغال‌شده', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    const no = created.docNo
    useDomainStore.getState().deleteDoc(created.id)
    expect(useDomainStore.getState().docById(created.id)).toBeUndefined()
    // ورودی حذف در لاگ — قابل بازگردانی
    const delEntry = useDomainStore.getState().audit.find((e) => e.action === 'deleteDoc' && e.docId === created.id)!
    expect(delEntry.reversible).toBe(true)
    const res = useDomainStore.getState().rollback(delEntry.id)
    expect(res.ok).toBe(true)
    const restored = useDomainStore.getState().docById(created.id)!
    expect(restored.docNo).toBe(no)
    expect(restored.rows).toHaveLength(2)
  })

  it('بازگردانی ویرایش — مقادیر به حالت اولیه برمی‌گردد', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    useDomainStore.getState().updateDoc(created.id, { ...balancedInput, description: 'شرح دوم' })
    const updEntry = useDomainStore.getState().audit.find((e) => e.docId === created.id && e.action === 'update')!
    const res = useDomainStore.getState().rollback(updEntry.id)
    expect(res.ok).toBe(true)
    const doc = useDomainStore.getState().docById(created.id)!
    expect(doc.description).toBe(balancedInput.description)
  })

  it('کپی کامل سند به سال مالی دیگر + کپی ردیف‌ها به سند دیگر با کنترل تراز', () => {
    const created = useDomainStore.getState().createDoc(balancedInput)
    const copy = useDomainStore.getState().copyDoc(created.id, 'fy-1404')
    expect(copy.ok).toBe(true)
    const copied = useDomainStore.getState().docById(copy.newDocId!)!
    expect(copied.fyId).toBe('fy-1404')
    expect(copied.rows).toHaveLength(2)
    expect(copied.status).toBe('Draft')
    // کپی هر دو ردیف سند مبدأ به سند مقصد — تراز حفظ می‌شود
    const target = useDomainStore.getState().createDoc({ ...balancedInput, description: 'مقصد ردیف‌ها' })
    const res = useDomainStore.getState().copyRowsToDoc(created.id, target.id, [created.rows[0].id, created.rows[1].id])
    expect(res.ok).toBe(true)
    const tdoc = useDomainStore.getState().docById(target.id)!
    expect(tdoc.rows).toHaveLength(4)
    // کپی تک‌ردیف، سند مقصد را ناتراز می‌کند → عملیات رد می‌شود
    const target2 = useDomainStore.getState().createDoc({ ...balancedInput, description: 'مقصد ناتراز' })
    const res2 = useDomainStore.getState().copyRowsToDoc(created.id, target2.id, [created.rows[0].id])
    expect(res2.ok).toBe(false)
    if (res2.ok) throw new Error('نباید موفق می‌شد')
    expect(res2.reason).toContain('ناتراز')
  })

  it('سند ناتراز ذخیره نمی‌شود (نکته ایمنی مالی)', () => {
    const res = useDomainStore.getState().updateDoc('doc-none', {
      ...balancedInput,
      rows: [{ accountCode: '100001', accountName: 'صندوق', tafsil: '', costCenter: '', project: '', debit: 500, credit: 0 }],
    })
    expect(res.ok).toBe(false)
  })

  it('تغییر ماهیت حساب در کدینگ — در لاگ ثبت و در کنترل ماهیت اعمال می‌شود', () => {
    useDomainStore.getState().setAccountNature('100001', 'both')
    const entry = useDomainStore.getState().audit.find((e) => e.action === 'coding')!
    expect(entry.summary).toContain('ماهیت حساب 100001')
    expect(entry.summary).toContain('از «بدهکار» به')
    expect(useDomainStore.getState().accountNatureOverrides['100001']).toBe('both')
  })
})
