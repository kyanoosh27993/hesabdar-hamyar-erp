/// <reference types="vite/client" />
// حسابدار همیار ERP — آداپتور API فاز ۴-ب (API_CONTRACTS بخش ۲-۹؛ بند ۵۲ قرارداد محور)
// جایگزینی store محلی با endpointهای واقعی بدون تغییر UI (Q21 گزینه ۱) — همین لایه در فاز بعد
// به store وصل می‌شود؛ تا فعال‌شدن VITE_API_BASE هیچ رفتار موجود UI عوض نمی‌شود.
// خطا با قالب یکنواخت {code,message,traceId} (بند ۴۰/۴۱) — پیام فارسی مستقیم از سرور.

export interface ApiProblem {
  code: string
  message: string
  traceId?: string
  status: number
}

export class ApiError extends Error implements ApiProblem {
  code: string
  traceId?: string
  status: number

  constructor(problem: ApiProblem) {
    super(problem.message)
    this.name = 'ApiError'
    this.code = problem.code
    this.traceId = problem.traceId
    this.status = problem.status
  }
}

export interface LoginResponse {
  accessToken: string
  refreshToken: string
  displayName: string
  mustChangePassword: boolean
  tenantId: string
  sessionId: string
}

export interface CompanyDto {
  id: string
  companyCode: string
  title: string
  isActive: boolean
}

export interface FiscalYearDto {
  id: string
  companyId: string
  title: string
  startDate: string
  endDate: string
  status: string
}

const BASE = (import.meta.env?.VITE_API_BASE as string | undefined) ?? ''

function authHeaders(token?: string): HeadersInit {
  return token ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' } : { 'Content-Type': 'application/json' }
}

/** مپ واحد پول سرور (IRR/IRT) به واحد نمایشی money.ts (rial/toman) — ADR-022 */
export function serverUnitToDisplayUnit(unit: string): 'rial' | 'toman' {
  return unit === 'IRT' ? 'toman' : 'rial'
}

/**
 * Client یکنواخت API — همه فراخوانی‌ها با خطای ApiError فارسی.
 * refresh خودکار یک‌بار روی 401 با Refresh Token چرخشی (SEC-G06)؛ تکرار خطا = رد نهایی.
 */
export class ApiClient {
  constructor(
    private baseUrl: string = BASE,
    private store: { get: () => { access: string; refresh: string } | null; set: (t: { access: string; refresh: string } | null) => void } = memoryTokenStore,
  ) {}

  /** پیکربندی پویای پایه — برای تست‌ها و بوت‌استرپ؛ در تولید فقط VITE_API_BASE ملاک است */
  setBase(url: string): void {
    this.baseUrl = url
  }

  /** endpoint سرور پیکربندی شده؟ خالی = حالت آفلاین/Degraded (DEC-12) — store محلی ملاک است */
  get configured(): boolean {
    return this.baseUrl !== ''
  }

  private async request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
    const tokens = this.store.get()
    const res = await fetch(this.baseUrl + path, {
      method,
      headers: authHeaders(tokens?.access),
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (res.status === 401 && retry && tokens?.refresh) {
      const refreshed = await this.raw<LoginResponse>('POST', '/api/v1/auth/refresh', { refreshToken: tokens.refresh })
      this.store.set({ access: refreshed.accessToken, refresh: refreshed.refreshToken })
      return this.request<T>(method, path, body, false)
    }
    if (!res.ok) throw await this.toProblem(res)
    if (res.status === 204) return undefined as T
    return (await res.json()) as T
  }

  private async raw<T>(method: string, path: string, body?: unknown): Promise<T> {
    const tokens = this.store.get()
    const res = await fetch(this.baseUrl + path, {
      method,
      headers: authHeaders(tokens?.access),
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (!res.ok) throw await this.toProblem(res)
    return (await res.json()) as T
  }

  private async toProblem(res: Response): Promise<ApiError> {
    let body: Record<string, unknown> = {}
    try { body = (await res.json()) as Record<string, unknown> } catch { /* بدنه غیر JSON — پیام عمومی */ }
    return new ApiError({
      code: (body.code as string) ?? `ERR-${res.status}`,
      message: (body.message as string) ?? 'خطای ارتباط با سرور — دوباره تلاش کنید',
      traceId: body.traceId as string | undefined,
      status: res.status,
    })
  }

  // ---------- Auth (API_CONTRACTS بخش ۴-۱) ----------
  async login(username: string, password: string): Promise<LoginResponse> {
    const result = await this.raw<LoginResponse>('POST', '/api/v1/auth/login', { username, password })
    this.store.set({ access: result.accessToken, refresh: result.refreshToken })
    return result
  }

  async logout(): Promise<void> {
    const tokens = this.store.get()
    if (tokens?.refresh) await this.raw('POST', '/api/v1/auth/logout', { refreshToken: tokens.refresh }).catch(() => undefined)
    this.store.set(null)
  }

  me(): Promise<Record<string, unknown>> { return this.request('GET', '/api/v1/auth/me') }
  setContext(companyId: string | null, fiscalYearId: string | null): Promise<{ accessToken: string; companyId: string | null; fiscalYearId: string | null }> {
    return this.request('PUT', '/api/v1/auth/context', { companyId, fiscalYearId })
  }

  // ---------- شرکت‌ها + واحد پول (ADR-022) ----------
  listCompanies(): Promise<CompanyDto[]> { return this.request('GET', '/api/v1/companies') }
  createCompany(input: Record<string, unknown>): Promise<{ id: string; companyCode: string; title: string; currencyUnit: string }> {
    return this.request('POST', '/api/v1/companies', input)
  }
  getCurrencyUnit(companyId: string): Promise<{ unit: string }> {
    return this.request('GET', `/api/v1/companies/${companyId}/currency-unit`)
  }
  setCurrencyUnit(companyId: string, unit: 'IRR' | 'IRT'): Promise<void> {
    return this.request('PUT', `/api/v1/companies/${companyId}/currency-unit`, { unit })
  }

  // ---------- سال‌های مالی ----------
  listFiscalYears(companyId: string): Promise<FiscalYearDto[]> {
    return this.request('GET', `/api/v1/companies/${companyId}/fiscal-years`)
  }
  createFiscalYear(companyId: string, title: string, startDate: string, endDate: string): Promise<{ id: string; title: string }> {
    return this.request('POST', `/api/v1/companies/${companyId}/fiscal-years`, { title, startDate, endDate })
  }

  // ---------- لایسنس (ADR-023) ----------
  licenseStatus(): Promise<Record<string, unknown>> { return this.request('GET', '/api/v1/license/status') }
  activateLicense(payloadJson: string): Promise<{ serial: string; modules: string[]; status: string }> {
    return this.request('POST', '/api/v1/license/activate', { payloadJson })
  }

  // ---------- کدینگ (بخش ۷.۶) ----------
  codingTree(companyId: string): Promise<Record<string, unknown>> {
    return this.request('GET', `/api/v1/coding/tree?companyId=${encodeURIComponent(companyId)}`)
  }

  codingCreate(level: 'groups' | 'kl' | 'moin' | 'moin2' | 'tafsili', companyId: string, body: Record<string, unknown>): Promise<{ id: string }> {
    return this.request('POST', `/api/v1/coding/${level}?companyId=${encodeURIComponent(companyId)}`, body)
  }

  codingUpdate(level: 'groups' | 'kl' | 'moin' | 'moin2' | 'tafsili', companyId: string, id: string, body: Record<string, unknown>): Promise<void> {
    return this.request('PATCH', `/api/v1/coding/${level}/${id}?companyId=${encodeURIComponent(companyId)}`, body)
  }

  codingDelete(level: 'groups' | 'kl' | 'moin' | 'moin2' | 'tafsili', companyId: string, id: string): Promise<void> {
    return this.request('DELETE', `/api/v1/coding/${level}/${id}?companyId=${encodeURIComponent(companyId)}`)
  }

  codingSetNature(companyId: string, code: string, nature: string): Promise<void> {
    return this.request('PATCH', `/api/v1/accounts/${encodeURIComponent(code)}/nature?companyId=${encodeURIComponent(companyId)}&nature=${encodeURIComponent(nature)}`)
  }

  // ---------- اسناد (بخش ۷.۵) ----------
  createDoc(doc: Record<string, unknown>): Promise<Record<string, unknown>> { return this.request('POST', '/api/v1/documents', doc) }
  updateDoc(id: string, doc: Record<string, unknown>): Promise<Record<string, unknown>> { return this.request('PUT', `/api/v1/documents/${id}`, doc) }
  deleteDoc(id: string, reason?: string): Promise<void> {
    return this.request('DELETE', `/api/v1/documents/${id}?reason=${encodeURIComponent(reason ?? '')}`)
  }
  changeDocStatus(id: string, target: string, reason?: string): Promise<{ previousStatus: string; status: string }> {
    return this.request('POST', `/api/v1/documents/${id}/status`, { target, reason })
  }
  queryDocs(companyId: string, fiscalYearId: string, grid: Record<string, unknown>): Promise<Record<string, unknown>> {
    return this.request('POST', `/api/v1/documents/query?companyId=${encodeURIComponent(companyId)}&fiscalYearId=${encodeURIComponent(fiscalYearId)}`, grid)
  }
  sortRange(fiscalYearId: string, from: string, to: string): Promise<Record<string, unknown>> {
    return this.request('POST', `/api/v1/fiscal-years/${fiscalYearId}/sort`, { from, to })
  }
  auditLog(page = 1, pageSize = 50, action?: string): Promise<{ rows: unknown[]; total: number }> {
    const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize), ...(action ? { action } : {}) })
    return this.request('GET', `/api/v1/audit-log?${q.toString()}`)
  }
  rollbackAudit(id: number): Promise<{ ok: boolean; message: string }> {
    return this.request('POST', `/api/v1/audit-log/${id}/rollback`)
  }
}

/** ذخیره توکن در حافظه نشست — accessToken کوتاه‌عمر؛ refreshToken در sessionStorage (SEC ۳.۱) */
const sessionKey = 'hesabdar.tokens'
export const memoryTokenStore = {
  get(): { access: string; refresh: string } | null {
    try {
      const raw = sessionStorage.getItem(sessionKey)
      return raw ? (JSON.parse(raw) as { access: string; refresh: string }) : null
    } catch { return null }
  },
  set(t: { access: string; refresh: string } | null): void {
    try {
      if (t) sessionStorage.setItem(sessionKey, JSON.stringify(t))
      else sessionStorage.removeItem(sessionKey)
    } catch { /* حافظه در دسترس نیست — نادیده */ }
  },
}

export const api = new ApiClient()

/** تنظیم پویای پایه API — فقط برای تست‌ها/بوت‌استرپ؛ در حالت عادی VITE_API_BASE ملاک است */
export function setApiBase(url: string): void {
  api.setBase(url)
}

/** آیا آداپتور API پیکربندی شده است؟ (خالی = حالت آفلاین store محلی) */
export function apiConfigured(): boolean {
  return api.configured
}
