// حسابدار همیار ERP — تست اتصال واقعی کدینگ به endpointهای فاز ۴-ب (مرحله ۴ دستور صاحب برنامه)
// سناریوها: بارگذاری درخت از سرور + نگاشت enumها، ایجاد با swap شناسه سرور، رد سرور = همگرایی
// با حقیقت PostgreSQL (بازخوانی درخت) + پیام فارسی، و حالت آفلاین بدون هیچ فراخوانی شبکه.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { apiConfigured, memoryTokenStore, setApiBase } from '../../lib/api/client'
import { fetchCodingTree } from '../../lib/api/codingApi'
import { useDomainStore } from '../../lib/domain/store'

function fetchSequence(responses: Array<{ status: number; body: unknown }>) {
  const mock = vi.fn()
  for (const r of responses) {
    mock.mockImplementationOnce(() =>
      Promise.resolve(new Response(r.body === null ? null : JSON.stringify(r.body), {
        status: r.status,
        headers: { 'Content-Type': 'application/json' },
      })),
    )
  }
  vi.stubGlobal('fetch', mock)
  return mock
}

const TREE = {
  groups: [{ id: 'g1', name: 'دارایی‌ها', rowVersion: 1 }],
  kl: [{ id: 'k1', groupId: 'g1', code: '10', name: 'موجودی نقد', nature: 'Debit', statement: 'bs-cash', rowVersion: 1 }],
  moin: [{ id: 'm1', klId: 'k1', klCode: '10', code: '100001', name: 'صندوق', nature: 'Both', statement: 'bs-cash', temp: 'ProfitLoss', rowVersion: 1 }],
  moin2: [{ id: 'n1', moinId: 'm1', moinCode: '100001', code: '1000011', name: 'صندوق شعبه مرکزی', rowVersion: 1 }],
  tafsili: [{ id: 't1', moinId: 'm1', moinCode: '100001', code: '100001001', name: 'بانک ملی', kind: 'Persons', rowVersion: 1 }],
}

describe('اتصال کدینگ به API واقعی — مرحله ۴ فاز ۴-ب', () => {
  beforeEach(() => {
    memoryTokenStore.set({ access: 'A', refresh: 'R' })
  })
  afterEach(() => {
    setApiBase('')
    useDomainStore.setState({ apiCompanyId: null, codingLoadedFromServer: false, lastServerError: null })
    vi.unstubAllGlobals()
  })

  it('درخت سرور به تایپ‌های دامنه با enumهای فارسی-محور نگاشت می‌شود', async () => {
    setApiBase('http://api.test')
    const mock = fetchSequence([{ status: 200, body: TREE }])
    const tree = await fetchCodingTree('c1')
    expect(mock.mock.calls[0][0]).toBe('http://api.test/api/v1/coding/tree?companyId=c1')
    expect(tree.groups[0]?.name).toBe('دارایی‌ها')
    expect(tree.kl[0]?.nature).toBe('debit')
    expect(tree.moin[0]?.nature).toBe('both')
    expect(tree.moin[0]?.temp).toBe('profit-loss')
    expect(tree.moin[0]?.klCode).toBe('10')
    expect(tree.tafsili[0]?.kind).toBe('persons')
    expect(tree.moin2[0]?.moinCode).toBe('100001')
  })

  it('حالت API: بارگذاری درخت داده نمایشی را جایگزین می‌کند و ایجاد حساب کل شناسه سرور را برمی‌گرداند', async () => {
    const mock = fetchSequence([
      { status: 200, body: TREE },
      { status: 201, body: { id: 'srv-kl-1' } },
    ])
    setApiBase('http://api.test')
    expect(apiConfigured()).toBe(true)
    useDomainStore.getState().setApiCompanyId('c1')
    await vi.waitFor(() => expect(useDomainStore.getState().codingLoadedFromServer).toBe(true))
    expect(useDomainStore.getState().coding.groups).toHaveLength(1)

    const op = useDomainStore.getState().addKl({ groupId: 'g1', code: '11', name: 'بانک‌ها', nature: 'debit', statement: 'bs-cash' })
    expect(op.ok).toBe(true)
    await vi.waitFor(() => expect(useDomainStore.getState().coding.kl.find((k) => k.code === '11')?.id).toBe('srv-kl-1'))
    const post = mock.mock.calls[1]
    expect(String(post[0])).toBe('http://api.test/api/v1/coding/kl?companyId=c1')
    expect(JSON.parse(String(post[1]?.body))).toEqual({ groupId: 'g1', code: '11', name: 'بانک‌ها', nature: 'Debit', statement: 'bs-cash' })
  })

  it('رد سرور: تغییر محلی به حقیقت PostgreSQL بازمی‌گردد و پیام فارسی سرور ثبت می‌شود', async () => {
    fetchSequence([
      { status: 200, body: TREE },
      { status: 409, body: { code: 'COD-DUP', message: 'کد «10» قبلاً ثبت شده است', traceId: 'tr-1' } },
      { status: 200, body: TREE },
    ])
    setApiBase('http://api.test')
    useDomainStore.getState().setApiCompanyId('c1')
    await vi.waitFor(() => expect(useDomainStore.getState().codingLoadedFromServer).toBe(true))

    const op = useDomainStore.getState().addGroup('گروه تکراری')
    expect(op.ok).toBe(true)
    await vi.waitFor(() => expect(useDomainStore.getState().lastServerError).toBe('کد «10» قبلاً ثبت شده است'))
    // همگرایی: حالت محلی دوباره با درخت سرور یکسان شده است (سرور هیچ گروهی برنگردانده)
    await vi.waitFor(() => expect(useDomainStore.getState().coding.groups.map((g) => g.name)).toEqual(['دارایی‌ها']))
  })

  it('حالت آفلاین: هیچ فراخوانی شبکه انجام نمی‌شود و داده نمایشی برچسب‌دار فعال می‌ماند (DEC-12)', async () => {
    const mock = fetchSequence([])
    // تخلیه میکروتسک‌های باقی‌مانده تست‌های پیشین — سپس snapshot تعداد فراخوانی‌ها
    await new Promise((r) => setTimeout(r, 10))
    const callsBefore = mock.mock.calls.length
    setApiBase('')
    useDomainStore.getState().setApiCompanyId('c1')
    const seedLen = useDomainStore.getState().coding.groups.length
    const op = useDomainStore.getState().addGroup('گروه محلی')
    expect(op.ok).toBe(true)
    await new Promise((r) => setTimeout(r, 10))
    expect(
      mock.mock.calls.slice(callsBefore).map((c) => [String(c[0]), JSON.parse(String((c[1] as RequestInit | undefined)?.body))]),
    ).toEqual([])
    expect(useDomainStore.getState().coding.groups).toHaveLength(seedLen + 1)
    expect(useDomainStore.getState().lastServerError).toBeNull()
  })
})
