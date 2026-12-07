// حسابدار همیار ERP — آزمون کدینگ یونیک حساب‌ها (فاز ۴-الف — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶)
// پوشش استاندارد اصلاح‌شده: کل ۲ رقم، معین ۶ رقم «مستقل» (بدون الزام هم‌پیوندی با کد کل)،
// معین۲ ۷ رقم، تفصیلی ۹ رقم؛ یونیک بودن در هر سطح؛ CRUD چهارسطحی با گارد زیرشاخه و لاگ ممیزی؛
// برگ‌های مجاز ثبت؛ ماهیت با سرریز والد؛ و سند بستن حساب‌های موقت با پیش‌نمایش و تراز تضمینی.
import { describe, expect, it, beforeEach } from 'vitest'
import {
  CODING_SEED,
  CODE_LEN,
  codeFormatError,
  duplicateCodeError,
  isValidCodeFormat,
  normalizeCodeInput,
  accountTitle,
  natureOfAccount,
  postableLeavesOfMoin,
  allPostableLeaves,
  computeClosingPlan,
  type BalanceRow,
} from '../../lib/coding/coding'
import { useDomainStore } from '../../lib/domain/store'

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

describe('استاندارد کد یونیک — طول و قالب', () => {
  it('طول کد هر سطح: کل ۲ / معین ۶ / معین۲ ۷ / تفصیلی ۹', () => {
    expect(CODE_LEN).toEqual({ kl: 2, moin: 6, moin2: 7, tafsili: 9 })
    expect(isValidCodeFormat('10', CODE_LEN.kl)).toBe(true)
    expect(isValidCodeFormat('101', CODE_LEN.kl)).toBe(false)
    // اصلاحیه صاحب برنامه: کد معین ۶ رقم مستقل است — نه ۴ رقم و نه ۵ رقم و نه مشتق از کل
    expect(isValidCodeFormat('100001', CODE_LEN.moin)).toBe(true)
    expect(isValidCodeFormat('10001', CODE_LEN.moin)).toBe(false)
    expect(isValidCodeFormat('100001', 5)).toBe(false)
    expect(isValidCodeFormat('2000011', CODE_LEN.moin2)).toBe(true)
    expect(isValidCodeFormat('200001', CODE_LEN.moin2)).toBe(false)
    expect(isValidCodeFormat('110001001', CODE_LEN.tafsili)).toBe(true)
    expect(isValidCodeFormat('11000101', CODE_LEN.tafsili)).toBe(false)
  })

  it('پیام خطای قالب فارسی و نرمال‌سازی ارقام فارسی', () => {
    expect(codeFormatError('123', 'kl')).toContain('۲ رقم')
    expect(codeFormatError('10001', 'moin')).toContain('۶ رقم')
    expect(codeFormatError('', 'tafsili')).toContain('۹ رقم')
    expect(codeFormatError('100001', 'moin')).toBeNull()
    expect(normalizeCodeInput('۱۰۰۰۰۲')).toBe('100002')
    expect(normalizeCodeInput('۱۰۰٬۰۰۲')).toBe('100002')
  })

  it('یونیک بودن در هر سطح — تکرار کد ممنوع', () => {
    expect(duplicateCodeError('10', 'kl', ['10', '11'])).toContain('یونیک')
    expect(duplicateCodeError('99', 'kl', ['10', '11'])).toBeNull()
    expect(duplicateCodeError('100001', 'moin', ['100001', '100002'])).not.toBeNull()
  })

  it('استقلال کد معین از کد کل — هر کد ۶ رقمیِ یکتای دیگری مجاز است', () => {
    // کد ۹۹۹۹۹۹ با هیچ کد کل هم‌پیوند نیست ولی قالب معین درست است (مستقل — اصلاحیه صاحب برنامه)
    expect(codeFormatError('999999', 'moin')).toBeNull()
    const op = useDomainStore.getState().addMoin({
      klCode: '10',
      code: '999999',
      name: 'حساب معین آزمون مستقل',
      nature: 'debit',
      statement: 'bs-cash',
    })
    expect(op.ok).toBe(true)
    expect(useDomainStore.getState().coding.moin.some((m) => m.code === '999999')).toBe(true)
  })
})

describe('درخت کدینگ — عنوان، ماهیت و برگ‌های مجاز ثبت', () => {
  it('عنوان کامل حساب از مسیر والد', () => {
    expect(accountTitle(CODING_SEED, '100001')).toBe('موجودی نقد و بانک — صندوق')
    expect(accountTitle(CODING_SEED, '2000011')).toBe('پرداختنی تجاری — اشخاص — تأمین‌کنندگان داخلی')
  })

  it('ماهیت: گره، ارث از والد و سرریز بازنویسی کل به معین', () => {
    expect(natureOfAccount(CODING_SEED, '100001')).toBe('debit')
    expect(natureOfAccount(CODING_SEED, '400001')).toBe('credit')
    expect(natureOfAccount(CODING_SEED, '210001')).toBe('both') // ماهیت مرکب — مالیات ارزش افزوده
    expect(natureOfAccount(CODING_SEED, '2000011')).toBe('credit') // معین۲ از معین والد
    // بازنویسی کاربر در حساب کل به زیرشاخه معین سرریز می‌شود
    expect(natureOfAccount(CODING_SEED, '100001', { '10': 'credit' })).toBe('credit')
    // بازنویسی صریح معین از سرریز کل بالاتر است
    expect(natureOfAccount(CODING_SEED, '100001', { '10': 'credit', '100001': 'both' })).toBe('both')
  })

  it('برگ‌های مجاز ثبت: معین بی‌فرزند خودش، دارای معین۲ → معین۲، دارای تفصیلی → تفصیلی', () => {
    const moinLeaf = postableLeavesOfMoin(CODING_SEED, '100001')
    expect(moinLeaf).toHaveLength(1)
    expect(moinLeaf[0]).toMatchObject({ code: '100001', kind: 'moin' })

    const m2Leaf = postableLeavesOfMoin(CODING_SEED, '200001')
    // معین با هر دو نوع زیرشاخه: برگ‌های معین۲ و تفصیلی هر دو قابل ثبت‌اند
    expect(m2Leaf.filter((l) => l.kind === 'moin2').map((l) => l.code)).toEqual(['2000011', '2000012'])
    expect(m2Leaf.filter((l) => l.kind === 'tafsili').map((l) => l.tafsil)).toEqual(['شرکت آریا صنعت', 'شرکت بهسان'])

    const tafLeaf = postableLeavesOfMoin(CODING_SEED, '110001')
    expect(tafLeaf.every((l) => l.kind === 'tafsili')).toBe(true)
    expect(tafLeaf[0]?.tafsil).toBe('مشتریان عمده')
    // کد قابل ثبتِ برگ تفصیلی، کد معین است و تفصیلی به ستون تفصیلی سند می‌رود
    expect(tafLeaf[0]?.code).toBe('110001')

    const names = allPostableLeaves(CODING_SEED).map((l) => l.name)
    expect(names).toContain('مواد اولیه')
    expect(names).toContain('بانک ملت — جاری')
    // معینِ دارای فرزند دیگر خودش برگ نیست — فقط برگ‌های معین۲/تفصیلی آن قابل ثبت‌اند
    expect(allPostableLeaves(CODING_SEED).some((l) => l.kind === 'moin' && l.code === '110001')).toBe(false)
    expect(allPostableLeaves(CODING_SEED).some((l) => l.kind === 'moin' && l.code === '200001')).toBe(false)
  })
})

describe('CRUD چهارسطحی کدینگ در store — گارد زیرشاخه و لاگ ممیزی', () => {
  it('گروه: افزودن، ویرایش با لاگ «از چه به چه» و گارد حذف گروه دارای کل', () => {
    const s = useDomainStore.getState()
    const add = s.addGroup('گروه آزمون')
    expect(add.ok).toBe(true)
    const grp = useDomainStore.getState().coding.groups.find((g) => g.name === 'گروه آزمون')!
    const upd = useDomainStore.getState().updateGroup(grp.id, 'گروه آزمون ۲')
    expect(upd.ok).toBe(true)
    const entry = useDomainStore.getState().audit.at(-1)!
    expect(entry.summary).toContain('از «گروه آزمون» به «گروه آزمون ۲»')
    // گروه دارای کل قابل حذف نیست
    const assets = useDomainStore.getState().coding.groups.find((g) => g.id === 'g-assets')!
    const delGuard = useDomainStore.getState().deleteGroup(assets.id)
    expect(delGuard.ok).toBe(false)
    if (delGuard.ok) throw new Error('نباید موفق می‌شد')
    expect(delGuard.reason).toContain('دارای حساب کل')
    const delEmpty = useDomainStore.getState().deleteGroup(grp.id)
    expect(delEmpty.ok).toBe(true)
  })

  it('حساب کل: کد ۲ رقمی یونیک — قالب غلط و تکراری رد می‌شود', () => {
    const s = useDomainStore.getState()
    expect(s.addKl({ groupId: 'g-assets', code: '123', name: 'کل غلط', nature: 'debit', statement: 'bs-cash' }).ok).toBe(false)
    expect(s.addKl({ groupId: 'g-assets', code: '10', name: 'کل تکراری', nature: 'debit', statement: 'bs-cash' }).ok).toBe(false)
    const op = s.addKl({ groupId: 'g-assets', code: '15', name: 'حقوق دریافتنی', nature: 'debit', statement: 'bs-receivables' })
    expect(op.ok).toBe(true)
    const entry = useDomainStore.getState().audit.at(-1)!
    expect(entry.action).toBe('coding')
    expect(entry.summary).toContain('حساب کل «15 حقوق دریافتنی»')
  })

  it('حساب معین: کد ۶ رقمی مستقل یونیک + ویرایش با دیف لاگ + گارد حذف دارای زیرشاخه', () => {
    const s = useDomainStore.getState()
    expect(s.addMoin({ klCode: '10', code: '10001', name: 'معین غلط', nature: 'debit', statement: 'bs-cash' }).ok).toBe(false)
    expect(s.addMoin({ klCode: '10', code: '100001', name: 'تکراری', nature: 'debit', statement: 'bs-cash' }).ok).toBe(false)
    const op = s.addMoin({ klCode: '10', code: '100004', name: 'تنخواه گردان', nature: 'debit', statement: 'bs-cash' })
    expect(op.ok).toBe(true)
    const moin = useDomainStore.getState().coding.moin.find((m) => m.code === '100004')!
    const upd = useDomainStore.getState().updateMoin(moin.id, { name: 'تنخواه گردان — ستاد' })
    expect(upd.ok).toBe(true)
    const entry = useDomainStore.getState().audit.at(-1)!
    expect(entry.summary).toContain('از «تنخواه گردان» به «تنخواه گردان — ستاد»')
    // معین دارای تفصیلی حذف نمی‌شود
    const delGuard = useDomainStore.getState().deleteMoin('110001')
    expect(delGuard.ok).toBe(false)
    if (delGuard.ok) throw new Error('نباید موفق می‌شد')
    expect(delGuard.reason).toContain('دارای زیرشاخه')
    // پس از حذف تفصیلی، معین حذف‌پذیر می‌شود
    expect(useDomainStore.getState().deleteTafsili('110001001').ok).toBe(true)
    expect(useDomainStore.getState().deleteTafsili('110001002').ok).toBe(true)
    expect(useDomainStore.getState().deleteMoin('110001').ok).toBe(true)
  })

  it('معین۲ و تفصیلی: قالب ۷ و ۹ رقم و یونیک بودن', () => {
    const s = useDomainStore.getState()
    expect(s.addMoin2({ moinCode: '200001', code: '200001', name: 'کوتاه', }).ok).toBe(false)
    expect(s.addMoin2({ moinCode: '200001', code: '2000011', name: 'تکراری' }).ok).toBe(false)
    expect(s.addMoin2({ moinCode: '200001', code: '2000013', name: 'تأمین‌کنندگان دولتی' }).ok).toBe(true)
    expect(s.addTafsili({ moinCode: '510001', code: '510001', name: 'کوتاه', kind: 'persons' }).ok).toBe(false)
    expect(s.addTafsili({ moinCode: '510001', code: '510001003', name: 'کارکنان شعبه کرج', kind: 'persons' }).ok).toBe(true)
  })
})

describe('سند بستن حساب‌های موقت — پیش‌نمایش، تراز تضمینی و صفرشدن مانده‌ها', () => {
  function balancesOf(docs: { rows: { accountCode: string; debit: number; credit: number }[] }[]): BalanceRow[] {
    const map = new Map<string, BalanceRow>()
    for (const d of docs) {
      for (const r of d.rows) {
        const b = map.get(r.accountCode) ?? { accountCode: r.accountCode, debit: 0, credit: 0 }
        b.debit += r.debit
        b.credit += r.credit
        map.set(r.accountCode, b)
      }
    }
    return [...map.values()]
  }

  it('بستن حساب‌های موقت به خلاصه سود و زیان / بهای تمام‌شده — تراز و صفرشدن مانده', () => {
    const s = useDomainStore.getState()
    const plan1 = s.previewClosing('fy-1405')
    const salesBefore = plan1.rows.find((r) => r.tempCode === '400001')?.balance ?? 0
    // سند آزمون: هزینه حقوق بدهکار ۱٬۰۰۰ + فروش بستانکار ۱٬۵۰۰ + صندوق بدهکار ۵۰۰ (تراز)
    const created = s.createDoc({
      fyId: 'fy-1405',
      docDate: '2026-12-05',
      type: 'manual',
      description: 'سند آزمون بستن حساب‌های موقت',
      rows: [
        { accountCode: '510001', accountName: 'حقوق و دستمزد', tafsil: '', costCenter: '', project: '', debit: 1000, credit: 0 },
        { accountCode: '400001', accountName: 'فروش کالا', tafsil: '', costCenter: '', project: '', debit: 0, credit: 1500 },
        { accountCode: '100001', accountName: 'صندوق', tafsil: '', costCenter: '', project: '', debit: 500, credit: 0 },
      ],
    })
    expect(created.rows).toHaveLength(3)
    const plan2 = s.previewClosing('fy-1405')
    const salesAfter = plan2.rows.find((r) => r.tempCode === '400001')?.balance ?? 0
    expect(salesAfter).toBe(salesBefore - 1500) // فروش بستانکار شد → مانده بدهکار کم شد
    expect(plan2.rows.find((r) => r.tempCode === '100001')).toBeUndefined() // صندوق موقت نیست
    // محاسبه مستقل با computeClosingPlan روی مانده‌های فعلی — ردیف هر حساب موقت مقابل مقصد تراز است
    const balances = balancesOf(useDomainStore.getState().docs.filter((d) => d.fyId === 'fy-1405'))
    const planPure = computeClosingPlan(useDomainStore.getState().coding, balances)
    for (const r of planPure.rows) {
      const amount = Math.abs(r.balance)
      if (r.balance > 0) expect(r.credit).toBe(amount)
      else expect(r.debit).toBe(amount)
    }
    // ثبت سند بستن
    const res = s.createClosingDoc('fy-1405')
    expect(res.ok).toBe(true)
    const doc = useDomainStore.getState().docs.find((d) => d.id === res.newDocId)!
    expect(doc.type).toBe('closing')
    expect(doc.status).toBe('Draft')
    const debit = doc.rows.reduce((a, r) => a + r.debit, 0)
    const credit = doc.rows.reduce((a, r) => a + r.credit, 0)
    expect(debit).toBe(credit)
    expect(debit).toBeGreaterThan(0)
    // مانده همه حساب‌های موقت پس از بستن صفر است → پیش‌نمایش بعدی خالی و ثبت دوم رد می‌شود
    const plan3 = useDomainStore.getState().previewClosing('fy-1405')
    expect(plan3.rows).toHaveLength(0)
    const res2 = useDomainStore.getState().createClosingDoc('fy-1405')
    expect(res2.ok).toBe(false)
    if (res2.ok) throw new Error('نباید موفق می‌شد')
    expect(res2.reason).toContain('هیچ حساب موقتی')
    // لاگ ممیزی بستن
    const entry = useDomainStore.getState().audit.at(-1)!
    expect(entry.summary).toContain('بستن حساب‌های موقت')
  })
})
