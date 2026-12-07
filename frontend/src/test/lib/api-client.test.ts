// حسابدار همیار ERP — تست آداپتور API فاز ۴-ب (بدون تغییر UI — Q21 گزینه ۱)
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiClient, ApiError, memoryTokenStore, serverUnitToDisplayUnit } from '../../lib/api/client'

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

const store = {
  current: null as { access: string; refresh: string } | null,
  get() { return this.current },
  set(t: { access: string; refresh: string } | null) { this.current = t },
}

describe('serverUnitToDisplayUnit — ADR-022', () => {
  it('IRT به tooman و هر چیز دیگر به rial نگاشت می‌شود', () => {
    expect(serverUnitToDisplayUnit('IRT')).toBe('toman')
    expect(serverUnitToDisplayUnit('IRR')).toBe('rial')
    expect(serverUnitToDisplayUnit('')).toBe('rial')
  })
})

describe('ApiClient', () => {
  beforeEach(() => { store.set(null) })
  afterEach(() => { vi.unstubAllGlobals() })

  it('ورود توکن‌ها را در store ذخیره می‌کند', async () => {
    const fetchMock = fetchSequence([
      { status: 200, body: { accessToken: 'A', refreshToken: 'R', displayName: 'کاربر', mustChangePassword: false, tenantId: 't', sessionId: 's' } },
    ])
    const client = new ApiClient('', store)
    const res = await client.login('creator', 'رمز')
    expect(res.displayName).toBe('کاربر')
    expect(store.get()).toEqual({ access: 'A', refresh: 'R' })
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('خطای ProblemDetails فارسی با کد ساخت‌یافته برمی‌گردد', async () => {
    fetchSequence([{ status: 422, body: { code: 'ERR-422-MODULE-NOT-LICENSED', message: 'قابلیت چند شرکتی خریداری نشده است — تعریف شرکت دوم نیازمند خرید ماژول «چند شرکتی» است', traceId: 'x1' } }])
    const client = new ApiClient('', store)
    store.set({ access: 'A', refresh: 'R' })
    const err = await client.createCompany({ companyCode: 'B2', title: 'شرکت دوم', currencyUnit: 'IRR' }).catch((e: unknown) => e)
    expect(err).toBeInstanceOf(ApiError)
    expect((err as ApiError).code).toBe('ERR-422-MODULE-NOT-LICENSED')
    expect((err as ApiError).message).toContain('چند شرکتی')
    expect((err as ApiError).traceId).toBe('x1')
  })

  it('روی 401 با refresh چرخشی یک‌بار تلاش مجدد می‌کند (SEC-G06)', async () => {
    const fetchMock = fetchSequence([
      { status: 401, body: { code: 'ERR-401', message: 'توکن منقضی است' } },
      { status: 200, body: { accessToken: 'A2', refreshToken: 'R2', displayName: 'کاربر', mustChangePassword: false, tenantId: 't', sessionId: 's' } },
      { status: 200, body: [{ id: 'c1', companyCode: 'A1', title: 'شرکت یک', isActive: true }] },
    ])
    const client = new ApiClient('', store)
    store.set({ access: 'A', refresh: 'R' })
    const companies = await client.listCompanies()
    expect(companies).toHaveLength(1)
    expect(store.get()).toEqual({ access: 'A2', refresh: 'R2' })
    // سه فراخوانی: اصلی 401 → refresh → تکرار اصلی
    expect(fetchMock).toHaveBeenCalledTimes(3)
  })

  it('تغییر واحد پول شرکت با PUT و ضریب ثابت ۱۰ (ADR-022)', async () => {
    const fetchMock = fetchSequence([{ status: 204, body: null }])
    const client = new ApiClient('', store)
    store.set({ access: 'A', refresh: 'R' })
    await client.setCurrencyUnit('cid-1', 'IRT')
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/v1/companies/cid-1/currency-unit')
    expect(init.method).toBe('PUT')
    expect(JSON.parse(init.body as string)).toEqual({ unit: 'IRT' })
  })

  it('گیت لایسنس: رد شرکت دوم با کد استاندارد (ADR-023)', async () => {
    fetchSequence([{ status: 422, body: { code: 'ERR-422-MODULE-NOT-LICENSED', message: 'قابلیت چند شرکتی خریداری نشده است' } }])
    const client = new ApiClient('', store)
    store.set({ access: 'A', refresh: 'R' })
    const err = await client.createCompany({ companyCode: 'A2', title: 'دوم', currencyUnit: 'IRR' }).catch((e: unknown) => e)
    expect((err as ApiError).status).toBe(422)
  })

  it('مرتب‌سازی بازه با POST قراردادی (ADR-019)', async () => {
    const fetchMock = fetchSequence([{ status: 200, body: { skippedNoNewDocs: false, changedCount: 1, renumbered: [], newlySortedCount: 1 } }])
    const client = new ApiClient('', store)
    store.set({ access: 'A', refresh: 'R' })
    const result = await client.sortRange('fy1', '2026-03-21', '2026-09-22')
    expect(result.changedCount).toBe(1)
    const [url] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toBe('/api/v1/fiscal-years/fy1/sort')
  })
})

describe('memoryTokenStore', () => {
  it('ذخیره/پاک‌سازی امن با خطای حافظه نادیده', () => {
    memoryTokenStore.set({ access: 'a', refresh: 'b' })
    expect(memoryTokenStore.get()).toEqual({ access: 'a', refresh: 'b' })
    memoryTokenStore.set(null)
    expect(memoryTokenStore.get()).toBeNull()
  })
})
