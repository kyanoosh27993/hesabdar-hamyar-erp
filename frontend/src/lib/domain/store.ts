// حسابدار همیار ERP — Store دامنه سند حسابداری (فاز ۳.۵ اصلاحی — ADR-018)
// منطق واقعی روی داده نمونه برچسب‌دار: ثبت/ویرایش/حذف سند، کپی سند و ردیف‌ها بین اسناد و سال‌های
// مالی، مرتب‌سازی بازه‌ای بر اساس تاریخ سند با شماره‌گذاری دائمی، لاگ ممیزی ریزدانه با بازگردانی
// (Rollback) و رعایت نکات ایمنی مالی/مالیاتی.
// در فاز ۴ همین اینترفیس با endpointهای ASP.NET Core جایگزین می‌شود (قرارداد API_CONTRACTS بخش ۸).
import { create } from 'zustand'
import type { Doc, DocRow, FiscalYear, SortRangeResult } from './model'
import { planSortRange, type SortPlan } from './numbering'
import { buildAuditEntry, describeChange, type AuditChange, type AuditEntry } from './audit'
import type { DocStatus } from '../gridquery/actions'
import { generateSampleDocs, getSampleJournalRows } from '../sample/generate'
import {
  CODING_SEED,
  codeFormatError,
  duplicateCodeError,
  natureOfAccount,
  accountTitle as codingAccountTitle,
  groupHasKl,
  klHasMoin,
  moinHasChildren,
  computeClosingPlan,
  type CodingData,
  type AccountNature,
  type StatementId,
  type TempKind,
  type TafsiliKind,
  type BalanceRow,
  type ClosingPlan,
} from '../coding/coding'
import { compareIso } from '../iso/iso'
import { groupFa, toFaDigits } from '../digits'
import { DOC_TYPE_LABEL, DOC_STATUS_LABEL } from '../labels'
import { NATURE_LABEL, suggestNextRegNo } from './warnings'
import { ApiError, apiConfigured } from '../api/client'
import * as codingApi from '../api/codingApi'

const SAMPLE_USER = 'کاربر نمونه'
const PRESET_SORTED_UNTIL = '2026-06-30' // پایان خرداد ۱۴۰۵ — بازه مرتب‌شده پیش‌فرض نمونه
const PRESET_SORTED_AT = '2026-07-01T10:00:00.000Z'

export type OpResult = { ok: true; message: string } | { ok: false; reason: string }

export interface SaveDocInput {
  fyId: string
  docDate: string
  type: string
  description: string
  rows: { id?: string; accountCode: string; accountName: string; tafsil: string; costCenter: string; project: string; debit: number; credit: number }[]
  /** دستور صاحب برنامه: ثبت سند جدید با کوچک‌ترین شماره جاافتاده (در صورت وجود گپ در شماره‌ها) */
  useGapNo?: boolean
}

function rowsBalanced(rows: { debit: number; credit: number }[]): boolean {
  const d = rows.reduce((a, r) => a + r.debit, 0)
  const c = rows.reduce((a, r) => a + r.credit, 0)
  return d === c && d > 0
}

// ---------- کدینگ یونیک — ورودی‌های CRUD چهارسطحی (فاز ۴-الف) ----------
export interface CodingNav {
  groupId: string | null
  klCode: string | null
  moinCode: string | null
}

export interface KlInput {
  groupId: string
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
}

export interface MoinInput {
  klCode: string
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
  /** عضویت در گروه حساب‌های موقت و مقصد بستن — null یعنی حساب دائمی */
  temp?: TempKind | null
}

export interface Moin2Input {
  moinCode: string
  code: string
  name: string
}

export interface TafsiliInput {
  moinCode: string
  code: string
  name: string
  kind: TafsiliKind
}

function rowSummary(r: DocRow): string {
  const side = r.debit > 0 ? `بدهکار ${groupFa(r.debit)}` : `بستانکار ${groupFa(r.credit)}`
  return `حساب ${r.accountCode} ${r.accountName} — ${side}`
}

/** دیف کامل سربرگ + ردیف‌ها → ریز تغییرات لاگ (حساب/مبلغ/تفصیلی/جابجایی/حذف/افزودن) */
function diffDoc(prev: Doc, next: { docDate: string; type: string; description: string; rows: DocRow[] }): AuditChange[] {
  const changes: AuditChange[] = []
  if (prev.docDate !== next.docDate) changes.push({ field: 'تاریخ سند', from: prev.docDate, to: next.docDate })
  if (prev.type !== next.type)
    changes.push({ field: 'نوع سند', from: DOC_TYPE_LABEL[prev.type] ?? prev.type, to: DOC_TYPE_LABEL[next.type] ?? next.type })
  if (prev.description !== next.description)
    changes.push({ field: 'شرح سند', from: prev.description || 'بدون شرح', to: next.description })
  const prevById = new Map(prev.rows.map((r) => [r.id, r]))
  const nextById = new Map(next.rows.map((r) => [r.id ?? '', r]))
  for (const r of prev.rows) {
    const nr = nextById.get(r.id)
    if (!nr) {
      changes.push({ field: 'حذف ردیف', rowNo: r.rowNo, from: rowSummary(r), to: '— حذف شد —' })
      continue
    }
    if (r.rowNo !== nr.rowNo) changes.push({ field: 'جابجایی سطر', rowNo: r.rowNo, from: `ردیف ${toFaDigits(r.rowNo)}`, to: `ردیف ${toFaDigits(nr.rowNo)}` })
    if (r.accountCode !== nr.accountCode)
      changes.push({ field: 'حساب', rowNo: nr.rowNo, from: `${r.accountCode} ${r.accountName}`, to: `${nr.accountCode} ${nr.accountName}` })
    if (r.tafsil !== nr.tafsil)
      changes.push({ field: 'تفصیلی', rowNo: nr.rowNo, from: r.tafsil || 'بدون تفصیلی', to: nr.tafsil || 'بدون تفصیلی' })
    if (r.costCenter !== nr.costCenter)
      changes.push({ field: 'مرکز هزینه', rowNo: nr.rowNo, from: r.costCenter || 'بدون مرکز هزینه', to: nr.costCenter || 'بدون مرکز هزینه' })
    if (r.project !== nr.project)
      changes.push({ field: 'پروژه', rowNo: nr.rowNo, from: r.project || 'بدون پروژه', to: nr.project || 'بدون پروژه' })
    if (r.debit !== nr.debit) changes.push({ field: 'مبلغ بدهکار', rowNo: nr.rowNo, from: groupFa(r.debit), to: groupFa(nr.debit) })
    if (r.credit !== nr.credit) changes.push({ field: 'مبلغ بستانکار', rowNo: nr.rowNo, from: groupFa(r.credit), to: groupFa(nr.credit) })
  }
  for (const r of next.rows) {
    if (!prevById.has(r.id ?? '')) changes.push({ field: 'افزودن ردیف', rowNo: r.rowNo, from: '— جدید —', to: rowSummary(r) })
  }
  return changes
}

let idSeq = 0
function newId(prefix: string): string {
  idSeq += 1
  return `${prefix}-${String(idSeq).padStart(6, '0')}`
}

/** داده نمونه seed-دار سال ۱۴۰۴ (کوچک — برای نمونه‌سازی کپی بین سال‌های مالی) */
function buildFy1404Docs(): Doc[] {
  const base = generateSampleDocs(40, 777)
  return base.map((d) => {
    const shifted = new Date(new Date(`${d.doc_date}T00:00:00.000Z`).getTime() - 365 * 24 * 3600 * 1000).toISOString().slice(0, 10)
    return {
      id: `fy04-${d.id}`,
      fyId: 'fy-1404',
      regNo: d.doc_no,
      docNo: d.doc_no,
      docDate: shifted,
      registeredAt: `${shifted}T12:00:00.000Z`,
      registeredBy: SAMPLE_USER,
      type: d.doc_type,
      status: d.status,
      description: d.description || 'سند نمونه سال مالی ۱۴۰۴',
      rows: getSampleJournalRows(d.id).map((r, ri) => ({ ...r, id: `fy04-${d.id}-r${ri}` })),
      sorted: false,
      preLedger: d.status !== 'Locked',
    }
  })
}

/** ساخت داده اولیه ۱۴۰۵ + اعمال مرتب‌سازی پیش‌فرض بازه فروردین تا خرداد (قاعده «بازه مرتب‌شده» قابل نمایش) */
function buildInitialState(): { fys: FiscalYear[]; docs: Doc[] } {
  const fys: FiscalYear[] = [
    { id: 'fy-1405', label: '۱۴۰۵', sortedRanges: [] },
    { id: 'fy-1404', label: '۱۴۰۴', sortedRanges: [] },
  ]
  const docs: Doc[] = generateSampleDocs().map((d) => ({
    id: d.id,
    fyId: 'fy-1405',
    regNo: d.doc_no,
    docNo: d.doc_no,
    docDate: d.doc_date,
    registeredAt: `${d.doc_date}T12:00:00.000Z`,
    registeredBy: SAMPLE_USER,
    type: d.doc_type,
    status: d.status,
    description: d.description,
    rows: getSampleJournalRows(d.id).map((r, ri) => ({ ...r, id: `${d.id}-r${ri}` })),
    sorted: false,
    preLedger: d.status !== 'Locked',
  }))
  docs.push(...buildFy1404Docs())

  const fy = fys[0]
  const plan = planSortRange(docs, fy, '2026-03-21', PRESET_SORTED_UNTIL, PRESET_SORTED_AT)
  const byId = new Map(docs.map((d) => [d.id, d]))
  for (const a of plan.assignments) {
    const doc = byId.get(a.docId)
    if (doc) {
      doc.docNo = a.newNo
      doc.sorted = true
    }
  }
  fy.sortedRanges.push(plan.range)
  return { fys, docs }
}

interface DomainState {
  fys: FiscalYear[]
  activeFyId: string
  docs: Doc[]
  audit: AuditEntry[]
  /** بازنویسی ماهیت حساب‌ها توسط کاربر در صفحه کدینگ — hand-of-code → ماهیت */
  accountNatureOverrides: Record<string, AccountNature>
  /** درخت کدینگ یونیک چهارسطحی — فاز ۴-الف (گروه بدون کد ← کل ۲ رقم ← معین ۶ رقم مستقل ← معین۲ ۷ رقم / تفصیلی ۹ رقم) */
  coding: CodingData
  /** موقعیت drill-down کدینگ: گروه → کل → معین */
  codingNav: CodingNav
  /** شرکت فعال روی سرور (فاز ۴-ب) — با پیکربندی API، کدینگ از PostgreSQL بار و نوشته می‌شود */
  apiCompanyId: string | null
  /** درخت کدینگ از سرور بارگذاری شده است؟ */
  codingLoadedFromServer: boolean
  /** آخرین خطای سرور کدینگ — پیام فارسی قالب یکنواخت {code,message,traceId} (بند ۴۰) */
  lastServerError: string | null
  openCoding: (nav: Partial<CodingNav>) => void
  /** تعیین شرکت فعال سرور + بارگذاری درخت واقعی از PostgreSQL (حالت API — مرحله ۴ دستور فاز ۴-ب) */
  setApiCompanyId: (id: string | null) => void
  ensureCodingLoaded: (force?: boolean) => Promise<void>
  addGroup: (name: string) => OpResult
  updateGroup: (id: string, name: string) => OpResult
  deleteGroup: (id: string) => OpResult
  addKl: (input: KlInput) => OpResult
  updateKl: (id: string, patch: Partial<KlInput>) => OpResult
  deleteKl: (code: string) => OpResult
  addMoin: (input: MoinInput) => OpResult
  updateMoin: (id: string, patch: Partial<MoinInput>) => OpResult
  deleteMoin: (code: string) => OpResult
  addMoin2: (input: Moin2Input) => OpResult
  updateMoin2: (id: string, patch: Partial<Moin2Input>) => OpResult
  deleteMoin2: (code: string) => OpResult
  addTafsili: (input: TafsiliInput) => OpResult
  updateTafsili: (id: string, patch: Partial<TafsiliInput>) => OpResult
  deleteTafsili: (code: string) => OpResult
  /** پیش‌نمایش سند بستن حساب‌های موقت بدون اعمال — دستور صاحب برنامه */
  previewClosing: (fyId: string) => ClosingPlan
  createClosingDoc: (fyId: string) => OpResult & { newDocId?: string }
  /** شمارنده نسخه — با هر تغییر داده صعود می‌کند تا Grid داده تازه بخواند */
  version: number
  setActiveFy: (fyId: string) => void
  setAccountNature: (code: string, nature: AccountNature) => void
  /** پیش‌نمایش مرتب‌سازی بدون اعمال — دستور صاحب برنامه: ابتدا لیست تغییرات، سپس ثبت با تأیید */
  previewSortRange: (fyId: string, from: string, to: string) => SortPlan
  docById: (id: string) => Doc | undefined
  auditOfDoc: (docId: string) => AuditEntry[]
  createDoc: (input: SaveDocInput) => Doc
  updateDoc: (id: string, patch: SaveDocInput) => OpResult
  deleteDoc: (id: string) => OpResult
  confirmDoc: (id: string) => OpResult
  finalizeDoc: (id: string) => OpResult
  lockDoc: (id: string) => OpResult
  unlockDoc: (id: string) => OpResult
  reopenDoc: (id: string) => OpResult
  sortRange: (fyId: string, from: string, to: string) => SortRangeResult & { op: OpResult }
  copyDoc: (sourceId: string, targetFyId: string) => OpResult & { newDocId?: string }
  copyRowsToDoc: (sourceId: string, targetDocId: string, rowIds: string[]) => OpResult
  rollback: (auditId: string) => OpResult
}

/** اعمال گذار وضعیت + لاگ — asRollback برای مسیر بازگردانی (بدون ثبت rollback دوم) */
function applyStatus(
  mutate: (fn: (s: DomainState) => Partial<DomainState>) => void,
  doc: Doc,
  to: DocStatus,
  asRollback = false,
): OpResult {
  const from = doc.status
  const now = new Date().toISOString()
  const updated: Doc = { ...doc, status: to }
  mutate((s) => ({
    docs: s.docs.map((d) => (d.id === doc.id ? updated : d)),
    version: s.version + 1,
    audit: [
      ...s.audit,
      buildAuditEntry({
        at: now,
        user: SAMPLE_USER,
        action: asRollback ? 'rollback' : 'status',
        docId: doc.id,
        docNo: doc.docNo,
        fyId: doc.fyId,
        summary: asRollback
          ? `بازگردانی ورودی لاگ: وضعیت سند شماره ${toFaDigits(doc.docNo)} از «${DOC_STATUS_LABEL[from]}» به «${DOC_STATUS_LABEL[to]}» برگشت`
          : `وضعیت سند شماره ${toFaDigits(doc.docNo)} از «${DOC_STATUS_LABEL[from]}» به «${DOC_STATUS_LABEL[to]}» تغییر کرد${
              to === 'Finalized' ? ' — سند ثبت دائمی شد (مجاز به قفل‌شدن)' : ''
            }${to === 'Locked' ? ' — سند قفل شد' : ''}`,
        changes: [{ field: 'وضعیت سند', from: DOC_STATUS_LABEL[from], to: DOC_STATUS_LABEL[to] }],
        reversible: !asRollback && to !== 'Locked',
        rollback: to !== 'Locked' ? { docId: doc.id, prevStatus: from } : undefined,
      }),
    ],
  }))
  return { ok: true, message: `وضعیت سند به «${DOC_STATUS_LABEL[to]}» تغییر کرد` }
}

export const useDomainStore = create<DomainState>()((set, get) => {
  const mutate = (fn: (s: DomainState) => Partial<DomainState>) => set(fn)
  const initial = buildInitialState()

  /** ثبت لاگ ممیزی کدینگ — هر افزودن/ویرایش/حذف در چهارسطح کدینگ با «از چه به چه» */
  const logCoding = (summary: string, changes: AuditChange[] = []) => {
    mutate((s) => ({
      version: s.version + 1,
      audit: [
        ...s.audit,
        buildAuditEntry({
          at: new Date().toISOString(),
          user: SAMPLE_USER,
          action: 'coding',
          docId: 'coding',
          docNo: 0,
          fyId: get().activeFyId,
          summary,
          changes,
        }),
      ],
    }))
  }

  /**
   * نوشتن از مسیر سرور (فاز ۴-ب — مرحله ۴ دستور صاحب برنامه): هر عملیات کدینگ پس از به‌روزرسانی
   * خوش‌بینانه محلی، واقعاً روی endpointهای ASP.NET Core + PostgreSQL اجرا می‌شود؛ رد سرور =
   * بازخوانی درخت از PostgreSQL (همگرایی با حقیقت سرور) + ثبت پیام فارسی خطا.
   * فقط وقتی VITE_API_BASE پیکربندی شده و شرکت سرور انتخاب شده باشد فعال است (DEC-12).
   */
  const serverCoding = {
    /** در موفقیت create، شناسه واقعی سرور جایگزین شناسه موقت محلی می‌شود؛
     *  make تنبل است — تا گارد آفلاین پاس نشده، هیچ fetchی آغاز نمی‌شود */
    run: (make: () => Promise<unknown>, apply?: (id: string) => void) => {
      if (!apiConfigured() || !get().apiCompanyId) return
      make()
        .then((dto) => {
        set(() => ({ lastServerError: null }))
        const id = (dto as { id?: string } | undefined)?.id
        if (id && apply) apply(id)
      }).catch((e: unknown) => {
        set(() => ({
          lastServerError:
            e instanceof ApiError ? e.message : 'خطای ارتباط با سرور کدینگ — تغییر محلی به حقیقت سرور بازگردانده شد',
        }))
        void get().ensureCodingLoaded(true)
      })
    },
  }
  const cid = () => get().apiCompanyId as string

  /** مانده حساب‌ها از ردیف‌های اسناد یک سال مالی — بدهکار مثبت / بستانکار منفی */
  const aggregateBalances = (docs: readonly Doc[]): BalanceRow[] => {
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

  return {
    fys: initial.fys,
    activeFyId: 'fy-1405',
    docs: initial.docs,
    audit: [],
    accountNatureOverrides: {},
    coding: structuredClone(CODING_SEED),
    codingNav: { groupId: null, klCode: null, moinCode: null },
    apiCompanyId: null,
    codingLoadedFromServer: false,
    lastServerError: null,
    version: 0,

    openCoding: (nav) => set((s) => ({ codingNav: { ...s.codingNav, ...nav } })),

    setApiCompanyId: (id) => {
      // حالت API: داده نمایشی جای خود را به حقیقت PostgreSQL می‌دهد (دستور فاز ۴-ب مرحله ۴)؛
      // در حالت آفلاین داده نمایشی برچسب‌دار طبق DEC-10/DEC-12 باقی می‌ماند.
      set((s) => ({
        apiCompanyId: id,
        codingLoadedFromServer: false,
        coding: id && apiConfigured() ? { groups: [], kl: [], moin: [], moin2: [], tafsili: [] } : s.coding,
      }))
      void get().ensureCodingLoaded()
    },

    ensureCodingLoaded: async (force = false) => {
      if (!apiConfigured() || !get().apiCompanyId) return
      if (!force && get().codingLoadedFromServer) return
      try {
        const tree = await codingApi.fetchCodingTree(get().apiCompanyId as string)
        // توجه: lastServerError اینجا پاک نمی‌شود — پیام خطای رد سرور باید تا موفقیت بعدی دیده بماند
        set(() => ({ coding: tree, codingLoadedFromServer: true }))
      } catch (e) {
        set(() => ({ lastServerError: e instanceof ApiError ? e.message : 'خطای دریافت کدینگ از سرور' }))
      }
    },

    setActiveFy: (fyId) => set((s) => ({ activeFyId: fyId, version: s.version + 1 })),

    setAccountNature: (code, nature) => {
      const prevNature = natureOfAccount(get().coding, code, get().accountNatureOverrides)
      const now = new Date().toISOString()
      const account = codingAccountTitle(get().coding, code) ?? ''
      mutate((s) => ({
        accountNatureOverrides: { ...s.accountNatureOverrides, [code]: nature },
        version: s.version + 1,
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: now,
            user: SAMPLE_USER,
            action: 'coding',
            docId: 'coding',
            docNo: 0,
            fyId: get().activeFyId,
            summary: `ماهیت حساب ${code} ${account} از «${NATURE_LABEL[prevNature]}» به «${NATURE_LABEL[nature]}» تغییر کرد`,
            changes: [{ field: 'ماهیت حساب', from: NATURE_LABEL[prevNature], to: NATURE_LABEL[nature] }],
          }),
        ],
      }))
      serverCoding.run(() => codingApi.setAccountNatureOnServer(cid(), code, nature))
    },

    // ---------- CRUD کدینگ یونیک — گروه (بدون کد) ----------
    addGroup: (name) => {
      const nm = name.trim()
      if (!nm) return { ok: false, reason: 'نام گروه الزامی است' }
      if (get().coding.groups.some((g) => g.name === nm))
        return { ok: false, reason: 'گروهی با این نام قبلاً ثبت شده است' }
      const group = { id: newId('grp'), name: nm }
      mutate((s) => ({ coding: { ...s.coding, groups: [...s.coding.groups, group] } }))
      logCoding(`گروه حساب «${nm}» در کدینگ ثبت شد (گروه طبق استاندارد کد ندارد)`)
      serverCoding.run(() => codingApi.createGroup(cid(), nm), (id) =>
        set((s) => ({ coding: { ...s.coding, groups: s.coding.groups.map((g) => (g.id === group.id ? { ...g, id } : g)) } })),
      )
      return { ok: true, message: `گروه «${nm}» ثبت شد` }
    },

    updateGroup: (id, name) => {
      const prev = get().coding.groups.find((g) => g.id === id)
      if (!prev) return { ok: false, reason: 'گروه یافت نشد' }
      const nm = name.trim()
      if (!nm) return { ok: false, reason: 'نام گروه الزامی است' }
      if (get().coding.groups.some((g) => g.id !== id && g.name === nm))
        return { ok: false, reason: 'گروهی با این نام قبلاً ثبت شده است' }
      mutate((s) => ({
        coding: { ...s.coding, groups: s.coding.groups.map((g) => (g.id === id ? { ...g, name: nm } : g)) },
      }))
      logCoding(`نام گروه حساب از «${prev.name}» به «${nm}» تغییر کرد`, [
        { field: 'نام گروه', from: prev.name, to: nm },
      ])
      serverCoding.run(() => codingApi.updateGroup(cid(), id, nm))
      return { ok: true, message: 'نام گروه ویرایش شد' }
    },

    deleteGroup: (id) => {
      const prev = get().coding.groups.find((g) => g.id === id)
      if (!prev) return { ok: false, reason: 'گروه یافت نشد' }
      if (groupHasKl(get().coding, id))
        return { ok: false, reason: 'این گروه دارای حساب کل است — ابتدا حساب‌های کل زیرمجموعه را حذف یا منتقل کنید' }
      mutate((s) => ({ coding: { ...s.coding, groups: s.coding.groups.filter((g) => g.id !== id) } }))
      logCoding(`گروه حساب «${prev.name}» از کدینگ حذف شد`)
      serverCoding.run(() => codingApi.deleteGroup(cid(), id))
      return { ok: true, message: `گروه «${prev.name}» حذف شد` }
    },

    // ---------- CRUD کدینگ یونیک — حساب کل (کد ۲ رقمی) ----------
    addKl: (input) => {
      const code = input.code.trim()
      const fmt = codeFormatError(code, 'kl')
      if (fmt) return { ok: false, reason: fmt }
      const dup = duplicateCodeError(code, 'kl', get().coding.kl.map((k) => k.code))
      if (dup) return { ok: false, reason: dup }
      if (!get().coding.groups.some((g) => g.id === input.groupId)) return { ok: false, reason: 'گروه مبدأ یافت نشد' }
      const nm = input.name.trim()
      if (!nm) return { ok: false, reason: 'نام حساب کل الزامی است' }
      const group = get().coding.groups.find((g) => g.id === input.groupId)!
      const kl = { id: newId('kl'), groupId: input.groupId, code, name: nm, nature: input.nature, statement: input.statement }
      mutate((s) => ({ coding: { ...s.coding, kl: [...s.coding.kl, kl] } }))
      logCoding(`حساب کل «${code} ${nm}» با ماهیت «${NATURE_LABEL[input.nature]}» در گروه «${group.name}» ثبت شد — محل صورت مالی: ${input.statement}`)
      serverCoding.run(() => codingApi.createKl(cid(), { groupId: input.groupId, code, name: nm, nature: input.nature, statement: input.statement }), (id) =>
        set((s) => ({ coding: { ...s.coding, kl: s.coding.kl.map((k) => (k.id === kl.id ? { ...k, id } : k)) } })),
      )
      return { ok: true, message: `حساب کل «${code} ${nm}» ثبت شد` }
    },

    updateKl: (id, patch) => {
      const prev = get().coding.kl.find((k) => k.id === id)
      if (!prev) return { ok: false, reason: 'حساب کل یافت نشد' }
      const code = (patch.code ?? prev.code).trim()
      const nm = (patch.name ?? prev.name).trim()
      if (!nm) return { ok: false, reason: 'نام حساب کل الزامی است' }
      const fmt = codeFormatError(code, 'kl')
      if (fmt) return { ok: false, reason: fmt }
      const others = get().coding.kl.filter((k) => k.id !== id).map((k) => k.code)
      const dup = duplicateCodeError(code, 'kl', others)
      if (dup) return { ok: false, reason: dup }
      const nature = patch.nature ?? prev.nature
      const statement = patch.statement ?? prev.statement
      const groupId = patch.groupId ?? prev.groupId
      mutate((s) => ({
        coding: { ...s.coding, kl: s.coding.kl.map((k) => (k.id === id ? { ...k, code, name: nm, nature, statement, groupId } : k)) },
      }))
      const changes: AuditChange[] = []
      if (prev.code !== code) changes.push({ field: 'کد حساب کل', from: prev.code, to: code })
      if (prev.name !== nm) changes.push({ field: 'نام حساب کل', from: prev.name, to: nm })
      if (prev.nature !== nature) changes.push({ field: 'ماهیت حساب کل', from: NATURE_LABEL[prev.nature], to: NATURE_LABEL[nature] })
      if (prev.statement !== statement) changes.push({ field: 'محل صورت مالی', from: prev.statement, to: statement })
      logCoding(`حساب کل «${prev.code} ${prev.name}» ویرایش شد — ${changes.map(describeChange).join('؛ ') || 'بدون تغییر محتوا'}`, changes)
      serverCoding.run(() => codingApi.updateKl(cid(), id, { code, name: nm, nature, statement, groupId }))
      return { ok: true, message: 'حساب کل ویرایش شد' }
    },

    deleteKl: (code) => {
      const prev = get().coding.kl.find((k) => k.code === code)
      if (!prev) return { ok: false, reason: 'حساب کل یافت نشد' }
      if (klHasMoin(get().coding, code))
        return { ok: false, reason: 'این حساب کل دارای زیرشاخه (معین) است — ابتدا معین‌های زیرمجموعه را حذف کنید' }
      mutate((s) => ({ coding: { ...s.coding, kl: s.coding.kl.filter((k) => k.code !== code) } }))
      logCoding(`حساب کل «${code} ${prev.name}» از کدینگ حذف شد`)
      serverCoding.run(() => codingApi.deleteKl(cid(), prev.id))
      return { ok: true, message: `حساب کل «${code} ${prev.name}» حذف شد` }
    },

    // ---------- CRUD کدینگ یونیک — حساب معین (کد ۶ رقمی مستقل) ----------
    addMoin: (input) => {
      const code = input.code.trim()
      const fmt = codeFormatError(code, 'moin')
      if (fmt) return { ok: false, reason: fmt }
      // کد معین مستقل است — یونیک بودن در کل سطح معین و بدون الزام هم‌پیوندی با کد کل کنترل می‌شود
      const dup = duplicateCodeError(code, 'moin', get().coding.moin.map((m) => m.code))
      if (dup) return { ok: false, reason: dup }
      if (!get().coding.kl.some((k) => k.code === input.klCode)) return { ok: false, reason: 'حساب کل مبدأ یافت نشد' }
      const nm = input.name.trim()
      if (!nm) return { ok: false, reason: 'نام حساب معین الزامی است' }
      const kl = get().coding.kl.find((k) => k.code === input.klCode)!
      const moin = { id: newId('moin'), klCode: input.klCode, code, name: nm, nature: input.nature, statement: input.statement, temp: input.temp ?? undefined }
      mutate((s) => ({ coding: { ...s.coding, moin: [...s.coding.moin, moin] } }))
      logCoding(
        `حساب معین «${code} ${nm}» (کد ۶ رقمی مستقل) با ماهیت «${NATURE_LABEL[input.nature]}» زیر حساب کل «${kl.code} ${kl.name}» ثبت شد${input.temp ? ' — جزو حساب‌های موقت (بسته‌شونده)' : ''}`,
      )
      serverCoding.run(() => codingApi.createMoin(cid(), { klCode: input.klCode, code, name: nm, nature: input.nature, statement: input.statement, temp: input.temp ?? undefined }), (id) =>
        set((s) => ({ coding: { ...s.coding, moin: s.coding.moin.map((m) => (m.id === moin.id ? { ...m, id } : m)) } })),
      )
      return { ok: true, message: `حساب معین «${code} ${nm}» ثبت شد` }
    },

    updateMoin: (id, patch) => {
      const prev = get().coding.moin.find((m) => m.id === id)
      if (!prev) return { ok: false, reason: 'حساب معین یافت نشد' }
      const code = (patch.code ?? prev.code).trim()
      const nm = (patch.name ?? prev.name).trim()
      if (!nm) return { ok: false, reason: 'نام حساب معین الزامی است' }
      const fmt = codeFormatError(code, 'moin')
      if (fmt) return { ok: false, reason: fmt }
      const others = get().coding.moin.filter((m) => m.id !== id).map((m) => m.code)
      const dup = duplicateCodeError(code, 'moin', others)
      if (dup) return { ok: false, reason: dup }
      const nature = patch.nature ?? prev.nature
      const statement = patch.statement ?? prev.statement
      const temp = patch.temp === undefined ? prev.temp : (patch.temp ?? undefined)
      const klCode = patch.klCode ?? prev.klCode
      mutate((s) => ({
        coding: { ...s.coding, moin: s.coding.moin.map((m) => (m.id === id ? { ...m, code, name: nm, nature, statement, temp, klCode } : m)) },
      }))
      const changes: AuditChange[] = []
      if (prev.code !== code) changes.push({ field: 'کد حساب معین', from: prev.code, to: code })
      if (prev.name !== nm) changes.push({ field: 'نام حساب معین', from: prev.name, to: nm })
      if (prev.nature !== nature) changes.push({ field: 'ماهیت حساب معین', from: NATURE_LABEL[prev.nature], to: NATURE_LABEL[nature] })
      if (prev.statement !== statement) changes.push({ field: 'محل صورت مالی', from: prev.statement, to: statement })
      if ((prev.temp ?? null) !== (temp ?? null))
        changes.push({ field: 'عضویت حساب موقت', from: prev.temp ? 'موقت' : 'دائمی', to: temp ? 'موقت' : 'دائمی' })
      logCoding(`حساب معین «${prev.code} ${prev.name}» ویرایش شد — ${changes.map(describeChange).join('؛ ') || 'بدون تغییر محتوا'}`, changes)
      serverCoding.run(() => codingApi.updateMoin(cid(), id, { code, name: nm, nature, statement, temp: temp ?? null, klCode }))
      return { ok: true, message: 'حساب معین ویرایش شد' }
    },

    deleteMoin: (code) => {
      const prev = get().coding.moin.find((m) => m.code === code)
      if (!prev) return { ok: false, reason: 'حساب معین یافت نشد' }
      if (moinHasChildren(get().coding, code))
        return { ok: false, reason: 'این حساب معین دارای زیرشاخه (معین۲ یا تفصیلی) است — ابتدا زیرشاخه‌ها را حذف کنید' }
      mutate((s) => ({ coding: { ...s.coding, moin: s.coding.moin.filter((m) => m.code !== code) } }))
      logCoding(`حساب معین «${code} ${prev.name}» از کدینگ حذف شد`)
      serverCoding.run(() => codingApi.deleteMoin(cid(), prev.id))
      return { ok: true, message: `حساب معین «${code} ${prev.name}» حذف شد` }
    },

    // ---------- CRUD کدینگ یونیک — حساب معین ۲ (کد ۷ رقمی) ----------
    addMoin2: (input) => {
      const code = input.code.trim()
      const fmt = codeFormatError(code, 'moin2')
      if (fmt) return { ok: false, reason: fmt }
      const dup = duplicateCodeError(code, 'moin2', get().coding.moin2.map((m) => m.code))
      if (dup) return { ok: false, reason: dup }
      if (!get().coding.moin.some((m) => m.code === input.moinCode)) return { ok: false, reason: 'حساب معین مبدأ یافت نشد' }
      const nm = input.name.trim()
      if (!nm) return { ok: false, reason: 'نام حساب معین ۲ الزامی است' }
      const node = { id: newId('moin2'), moinCode: input.moinCode, code, name: nm }
      mutate((s) => ({ coding: { ...s.coding, moin2: [...s.coding.moin2, node] } }))
      logCoding(`حساب معین ۲ «${code} ${nm}» (کد ۷ رقمی) زیر حساب معین «${input.moinCode}» ثبت شد`)
      serverCoding.run(() => codingApi.createMoin2(cid(), { moinCode: input.moinCode, code, name: nm }), (id) =>
        set((s) => ({ coding: { ...s.coding, moin2: s.coding.moin2.map((m) => (m.id === node.id ? { ...m, id } : m)) } })),
      )
      return { ok: true, message: `حساب معین ۲ «${code} ${nm}» ثبت شد` }
    },

    updateMoin2: (id, patch) => {
      const prev = get().coding.moin2.find((m) => m.id === id)
      if (!prev) return { ok: false, reason: 'حساب معین ۲ یافت نشد' }
      const code = (patch.code ?? prev.code).trim()
      const nm = (patch.name ?? prev.name).trim()
      if (!nm) return { ok: false, reason: 'نام حساب معین ۲ الزامی است' }
      const fmt = codeFormatError(code, 'moin2')
      if (fmt) return { ok: false, reason: fmt }
      const others = get().coding.moin2.filter((m) => m.id !== id).map((m) => m.code)
      const dup = duplicateCodeError(code, 'moin2', others)
      if (dup) return { ok: false, reason: dup }
      mutate((s) => ({
        coding: { ...s.coding, moin2: s.coding.moin2.map((m) => (m.id === id ? { ...m, code, name: nm } : m)) },
      }))
      const changes: AuditChange[] = []
      if (prev.code !== code) changes.push({ field: 'کد حساب معین ۲', from: prev.code, to: code })
      if (prev.name !== nm) changes.push({ field: 'نام حساب معین ۲', from: prev.name, to: nm })
      logCoding(`حساب معین ۲ «${prev.code} ${prev.name}» ویرایش شد — ${changes.map(describeChange).join('؛ ') || 'بدون تغییر محتوا'}`, changes)
      serverCoding.run(() => codingApi.updateMoin2(cid(), id, { code, name: nm }))
      return { ok: true, message: 'حساب معین ۲ ویرایش شد' }
    },

    deleteMoin2: (code) => {
      const prev = get().coding.moin2.find((m) => m.code === code)
      if (!prev) return { ok: false, reason: 'حساب معین ۲ یافت نشد' }
      mutate((s) => ({ coding: { ...s.coding, moin2: s.coding.moin2.filter((m) => m.code !== code) } }))
      logCoding(`حساب معین ۲ «${code} ${prev.name}» از کدینگ حذف شد`)
      serverCoding.run(() => codingApi.deleteMoin2(cid(), prev.id))
      return { ok: true, message: `حساب معین ۲ «${code} ${prev.name}» حذف شد` }
    },

    // ---------- CRUD کدینگ یونیک — حساب تفصیلی (کد ۹ رقمی) ----------
    addTafsili: (input) => {
      const code = input.code.trim()
      const fmt = codeFormatError(code, 'tafsili')
      if (fmt) return { ok: false, reason: fmt }
      const dup = duplicateCodeError(code, 'tafsili', get().coding.tafsili.map((t) => t.code))
      if (dup) return { ok: false, reason: dup }
      if (!get().coding.moin.some((m) => m.code === input.moinCode)) return { ok: false, reason: 'حساب معین مبدأ یافت نشد' }
      const nm = input.name.trim()
      if (!nm) return { ok: false, reason: 'نام حساب تفصیلی الزامی است' }
      const node = { id: newId('taf'), moinCode: input.moinCode, code, name: nm, kind: input.kind }
      mutate((s) => ({ coding: { ...s.coding, tafsili: [...s.coding.tafsili, node] } }))
      logCoding(`حساب تفصیلی «${code} ${nm}» (کد ۹ رقمی) زیر حساب معین «${input.moinCode}» ثبت شد`)
      serverCoding.run(() => codingApi.createTafsili(cid(), { moinCode: input.moinCode, code, name: nm, kind: input.kind }), (id) =>
        set((s) => ({ coding: { ...s.coding, tafsili: s.coding.tafsili.map((t) => (t.id === node.id ? { ...t, id } : t)) } })),
      )
      return { ok: true, message: `حساب تفصیلی «${code} ${nm}» ثبت شد` }
    },

    updateTafsili: (id, patch) => {
      const prev = get().coding.tafsili.find((t) => t.id === id)
      if (!prev) return { ok: false, reason: 'حساب تفصیلی یافت نشد' }
      const code = (patch.code ?? prev.code).trim()
      const nm = (patch.name ?? prev.name).trim()
      if (!nm) return { ok: false, reason: 'نام حساب تفصیلی الزامی است' }
      const fmt = codeFormatError(code, 'tafsili')
      if (fmt) return { ok: false, reason: fmt }
      const others = get().coding.tafsili.filter((t) => t.id !== id).map((t) => t.code)
      const dup = duplicateCodeError(code, 'tafsili', others)
      if (dup) return { ok: false, reason: dup }
      const kind = patch.kind ?? prev.kind
      mutate((s) => ({
        coding: { ...s.coding, tafsili: s.coding.tafsili.map((t) => (t.id === id ? { ...t, code, name: nm, kind } : t)) },
      }))
      const changes: AuditChange[] = []
      if (prev.code !== code) changes.push({ field: 'کد حساب تفصیلی', from: prev.code, to: code })
      if (prev.name !== nm) changes.push({ field: 'نام حساب تفصیلی', from: prev.name, to: nm })
      if (prev.kind !== kind) changes.push({ field: 'نوع تفصیلی', from: prev.kind, to: kind })
      logCoding(`حساب تفصیلی «${prev.code} ${prev.name}» ویرایش شد — ${changes.map(describeChange).join('؛ ') || 'بدون تغییر محتوا'}`, changes)
      serverCoding.run(() => codingApi.updateTafsili(cid(), id, { code, name: nm, kind }))
      return { ok: true, message: 'حساب تفصیلی ویرایش شد' }
    },

    deleteTafsili: (code) => {
      const prev = get().coding.tafsili.find((t) => t.code === code)
      if (!prev) return { ok: false, reason: 'حساب تفصیلی یافت نشد' }
      mutate((s) => ({ coding: { ...s.coding, tafsili: s.coding.tafsili.filter((t) => t.code !== code) } }))
      logCoding(`حساب تفصیلی «${code} ${prev.name}» از کدینگ حذف شد`)
      serverCoding.run(() => codingApi.deleteTafsili(cid(), prev.id))
      return { ok: true, message: `حساب تفصیلی «${code} ${prev.name}» حذف شد` }
    },

    // ---------- سند بستن حساب‌های موقت — پیش‌نمایش و ثبت ----------
    previewClosing: (fyId) => {
      const balances = aggregateBalances(get().docs.filter((d) => d.fyId === fyId))
      return computeClosingPlan(get().coding, balances)
    },

    createClosingDoc: (fyId) => {
      const fy = get().fys.find((f) => f.id === fyId)
      if (!fy) return { ok: false, reason: 'سال مالی یافت نشد' }
      const balances = aggregateBalances(get().docs.filter((d) => d.fyId === fyId))
      const plan = computeClosingPlan(get().coding, balances)
      if (plan.rows.length === 0)
        return { ok: false, reason: 'هیچ حساب موقتی با مانده غیرصفر یافت نشد — ثبت سند بستن لازم نیست' }
      const rows: SaveDocInput['rows'] = []
      for (const r of plan.rows) {
        // ردیف صفرکردن مانده حساب موقت
        rows.push({ accountCode: r.tempCode, accountName: r.tempName, tafsil: '', costCenter: '', project: '', debit: r.debit, credit: r.credit })
        // ردیف مقابل در حساب مقصد (خلاصه سود و زیان / بهای تمام‌شده کالای فروش‌رفته)
        rows.push({ accountCode: r.targetCode, accountName: r.targetName, tafsil: '', costCenter: '', project: '', debit: r.credit, credit: r.debit })
      }
      const docDate = new Date().toISOString().slice(0, 10)
      const doc = get().createDoc({
        fyId,
        docDate,
        type: 'closing',
        description: 'سند بستن حساب‌های موقت — انتقال مانده حساب‌های موقت به خلاصه سود و زیان دوره / بهای تمام‌شده کالای فروش‌رفته',
        rows,
      })
      logCoding(
        `سند بستن حساب‌های موقت شماره ${toFaDigits(doc.regNo)} با بستن ${toFaDigits(plan.rows.length)} حساب موقت ثبت شد — مقصد: خلاصه سود و زیان دوره / بهای تمام‌شده کالای فروش‌رفته`,
      )
      return {
        ok: true,
        message: `سند بستن حساب‌های موقت با شماره ${toFaDigits(doc.regNo)} ثبت شد (${toFaDigits(plan.rows.length)} حساب موقت بسته شد)`,
        newDocId: doc.id,
      }
    },

    previewSortRange: (fyId, from, to) => {
      const fy = get().fys.find((f) => f.id === fyId)
      if (!fy) {
        return { assignments: [], result: { skippedNoNewDocs: false, changedCount: 0, renumbered: [], newlySortedCount: 0 }, range: { from, to, sortedAt: '' } }
      }
      return planSortRange(get().docs, fy, from, to, new Date().toISOString())
    },

    docById: (id) => get().docs.find((d) => d.id === id),
    auditOfDoc: (docId) => get().audit.filter((e) => e.docId === docId),

    createDoc: (input) => {
      const fy = get().fys.find((f) => f.id === input.fyId) ?? get().fys[0]
      // دستور صاحب برنامه بند ۱: در صورت وجود شماره جاافتاده و تأیید کاربر، همان شماره به سند جدید تخصیص می‌یابد
      const gapNo = input.useGapNo ? suggestNextRegNo(get().docs, fy.id) : null
      const regNo = gapNo ?? Math.max(0, ...get().docs.filter((d) => d.fyId === fy.id).map((d) => d.regNo)) + 1
      const now = new Date().toISOString()
      const doc: Doc = {
        id: newId('doc'),
        fyId: fy.id,
        regNo,
        docNo: regNo,
        docDate: input.docDate,
        registeredAt: now,
        registeredBy: SAMPLE_USER,
        type: input.type,
        status: 'Draft',
        description: input.description,
        rows: input.rows.map((r, i) => ({ ...r, id: newId('row'), rowNo: i + 1 })),
        sorted: false,
        preLedger: true,
      }
      mutate((s) => ({
        docs: [...s.docs, doc],
        version: s.version + 1,
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: now,
            user: SAMPLE_USER,
            action: 'create',
            docId: doc.id,
            docNo: doc.docNo,
            fyId: doc.fyId,
            summary: `ثبت سند موقت با شماره ${toFaDigits(doc.regNo)}${gapNo ? ' (از شماره‌های جاافتاده — به انتخاب کاربر)' : ''} با ${toFaDigits(doc.rows.length)} ردیف — شرح: ${doc.description || 'بدون شرح'}`,
            reversible: true,
            rollback: { docId: doc.id, docSnapshot: doc },
          }),
        ],
      }))
      return doc
    },

    updateDoc: (id, patch) => {
      const prev = get().docById(id)
      if (!prev) return { ok: false, reason: 'سند یافت نشد' }
      if (prev.status === 'Locked') return { ok: false, reason: 'سند قفل است و ویرایش ممنوع است' }
      if (prev.status === 'Finalized' && !prev.preLedger)
        return { ok: false, reason: 'سند قطعی پس از ثبت دفاتر append-only است (DEC-09)' }
      if (!rowsBalanced(patch.rows)) return { ok: false, reason: 'سند ناتراز است — جمع بدهکار و بستانکار باید برابر باشد' }
      const now = new Date().toISOString()
      const nextRows: DocRow[] = patch.rows.map((r, i) => ({ ...r, id: r.id ?? newId('row'), rowNo: i + 1 }))
      const changes = diffDoc(prev, { docDate: patch.docDate, type: patch.type, description: patch.description, rows: nextRows })
      const updated: Doc = {
        ...prev,
        docDate: patch.docDate,
        type: patch.type,
        description: patch.description,
        rows: nextRows,
      }
      mutate((s) => ({
        docs: s.docs.map((d) => (d.id === id ? updated : d)),
        version: s.version + 1,
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: now,
            user: SAMPLE_USER,
            action: 'update',
            docId: id,
            docNo: prev.docNo,
            fyId: prev.fyId,
            summary:
              changes.length > 0
                ? `ویرایش سند شماره ${toFaDigits(prev.docNo)} — ${changes.map(describeChange).join('؛ ')}`
                : `ویرایش سند شماره ${toFaDigits(prev.docNo)} — بدون تغییر محتوا`,
            changes,
            reversible: true,
            rollback: {
              docId: id,
              prevHeader: { docDate: prev.docDate, description: prev.description, type: prev.type },
              prevRows: prev.rows,
            },
          }),
        ],
      }))
      return { ok: true, message: 'سند با ثبت لاگ تغییرات ذخیره شد' }
    },

    deleteDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      if (doc.status === 'Locked') return { ok: false, reason: 'سند قفل است — حذف ممنوع' }
      if (doc.status === 'Finalized' && !doc.preLedger)
        return { ok: false, reason: 'سند قطعی پس از ثبت دفاتر حذف نمی‌شود — سند معکوس در فاز ۵' }
      const now = new Date().toISOString()
      mutate((s) => ({
        docs: s.docs.filter((d) => d.id !== id),
        version: s.version + 1,
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: now,
            user: SAMPLE_USER,
            action: 'deleteDoc',
            docId: id,
            docNo: doc.docNo,
            fyId: doc.fyId,
            summary: `حذف کامل سند شماره ${toFaDigits(doc.docNo)} (${toFaDigits(doc.rows.length)} ردیف) — شرح: ${doc.description || 'بدون شرح'}`,
            reversible: true,
            rollback: { docId: id, docSnapshot: doc },
          }),
        ],
      }))
      return { ok: true, message: 'سند حذف شد و در لاگ برای بازگردانی ثبت است' }
    },

    confirmDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      if (doc.status !== 'Draft' && doc.status !== 'Reopened')
        return { ok: false, reason: 'تأیید فقط برای سند موقت/بازگشایی‌شده مجاز است' }
      return applyStatus(mutate, doc, 'Approved')
    },

    finalizeDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      if (doc.status !== 'Approved') return { ok: false, reason: 'ثبت دائمی فقط برای سند تأییدشده مجاز است' }
      // دستور صاحب برنامه: فقط اسناد مرتب‌شده از ثبت موقت به ثبت دائمی می‌روند
      if (!doc.sorted) return { ok: false, reason: 'sort-required' }
      return applyStatus(mutate, doc, 'Finalized')
    },

    lockDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      // دستور صاحب برنامه: فقط اسناد ثبت دائمی قابلیت قفل دارند
      if (doc.status !== 'Finalized') return { ok: false, reason: 'فقط سند ثبت دائمی قابلیت قفل شدن دارد' }
      return applyStatus(mutate, doc, 'Locked')
    },

    unlockDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      if (doc.status !== 'Locked') return { ok: false, reason: 'سند قفل نیست' }
      if (!doc.preLedger) return { ok: false, reason: 'قفل سندِ ثبت‌شده در دفاتر فقط با سند معکوس باز می‌شود (فاز ۵)' }
      return applyStatus(mutate, doc, 'Finalized')
    },

    reopenDoc: (id) => {
      const doc = get().docById(id)
      if (!doc) return { ok: false, reason: 'سند یافت نشد' }
      if (doc.status !== 'Finalized') return { ok: false, reason: 'بازگشایی فقط برای سند قطعی مجاز است' }
      if (!doc.preLedger) return { ok: false, reason: 'بازگشایی فقط پیش از ثبت دفاتر ممکن است (DEC-09)' }
      return applyStatus(mutate, doc, 'Reopened')
    },

    sortRange: (fyId, from, to) => {
      const fy = get().fys.find((f) => f.id === fyId)
      if (!fy)
        return { skippedNoNewDocs: false, changedCount: 0, renumbered: [], newlySortedCount: 0, op: { ok: false as const, reason: 'سال مالی یافت نشد' } }
      const now = new Date().toISOString()
      const plan = planSortRange(get().docs, fy, from, to, now)
      const result = plan.result
      const empty: SortRangeResult = { skippedNoNewDocs: false, changedCount: 0, renumbered: [], newlySortedCount: 0 }
      mutate((s) => {
        if (fyId !== s.activeFyId && !s.fys.some((f) => f.id === fyId)) return {}
        const byId = new Map(s.docs.map((d) => [d.id, d]))
        const docs = s.docs.map((d) => {
          const a = plan.assignments.find((x) => x.docId === d.id)
          return a ? { ...d, docNo: a.newNo, sorted: true } : d
        })
        void byId
        const ranges = fy.sortedRanges.filter(
          (r) => !(compareIso(r.from, plan.range.from) >= 0 && compareIso(r.to, plan.range.to) <= 0),
        )
        const fys = s.fys.map((f) =>
          f.id === fyId
            ? { ...f, sortedRanges: [...ranges, plan.range].sort((a, b) => compareIso(a.from, b.from)) }
            : f,
        )
        const summary = result.skippedNoNewDocs
          ? `مرتب‌سازی بازه ${from} تا ${to}: بازه قبلاً مرتب‌شده بود و هیچ سند جدیدی در آن بازه ثبت نشده است — شماره اسناد بدون تغییر ماند`
          : `مرتب‌سازی بازه ${from} تا ${to} بر اساس تاریخ سند انجام شد — شماره ${toFaDigits(result.changedCount)} سند تغییر کرد و شماره جدیدِ هر سند به‌عنوان شماره دائمی ثبت شد`
        return {
          docs,
          fys,
          version: s.version + 1,
          audit: [
            ...s.audit,
            buildAuditEntry({
              at: now,
              user: SAMPLE_USER,
              action: 'sort',
              docId: 'batch',
              docNo: 0,
              fyId,
              summary,
              changes: result.renumbered.map((r) => ({
                field: 'شماره سند (شماره قبلی → شماره جدید دائمی)',
                from: toFaDigits(r.from),
                to: toFaDigits(r.to),
              })),
              reversible: false,
            }),
          ],
        }
      })
      const applied: SortRangeResult = result.changedCount > 0 || result.skippedNoNewDocs ? result : empty
      return {
        ...applied,
        op: result.skippedNoNewDocs
          ? { ok: true, message: 'بازه قبلاً مرتب‌شده بود و سند جدیدی ثبت نشده — شماره‌ها بدون تغییر ماند' }
          : { ok: true, message: `${toFaDigits(result.changedCount)} سند شماره دائمی جدید گرفت` },
      }
    },

    copyDoc: (sourceId, targetFyId) => {
      const src = get().docById(sourceId)
      if (!src) return { ok: false, reason: 'سند مبدأ یافت نشد' }
      if (src.status === 'Locked') return { ok: false, reason: 'سند قفل قابل کپی نیست' }
      const fy = get().fys.find((f) => f.id === targetFyId)
      if (!fy) return { ok: false, reason: 'سال مالی مقصد یافت نشد' }
      const regNo = Math.max(0, ...get().docs.filter((d) => d.fyId === targetFyId).map((d) => d.regNo)) + 1
      const now = new Date().toISOString()
      const doc: Doc = {
        id: newId('doc'),
        fyId: targetFyId,
        regNo,
        docNo: regNo,
        docDate: src.docDate,
        registeredAt: now,
        registeredBy: SAMPLE_USER,
        type: src.type,
        status: 'Draft',
        description: `${src.description || 'بدون شرح'} (کپی از سند ${toFaDigits(src.docNo)}${targetFyId !== src.fyId ? ' — سال مالی دیگر' : ''})`,
        rows: src.rows.map((r, i) => ({ ...r, id: newId('row'), rowNo: i + 1 })),
        sorted: false,
        preLedger: true,
      }
      mutate((s) => ({
        docs: [...s.docs, doc],
        version: s.version + 1,
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: now,
            user: SAMPLE_USER,
            action: 'copyIn',
            docId: doc.id,
            docNo: doc.docNo,
            fyId: doc.fyId,
            summary: `کپی کامل سند ${toFaDigits(src.docNo)} به سند موقت جدید ${toFaDigits(doc.regNo)} در سال مالی ${fy.label} — ${toFaDigits(doc.rows.length)} ردیف`,
            changes: src.rows.map((r) => ({ field: 'کپی ردیف', rowNo: r.rowNo, from: `سند ${toFaDigits(src.docNo)}`, to: rowSummary(r) })),
            reversible: true,
            rollback: { docId: doc.id, docSnapshot: doc },
          }),
        ],
      }))
      return {
        ok: true,
        message: `سند کامل به سال مالی ${fy.label} کپی شد — سند جدید: ${toFaDigits(doc.regNo)}`,
        newDocId: doc.id,
      }
    },

    copyRowsToDoc: (sourceId, targetDocId, rowIds) => {
      const src = get().docById(sourceId)
      const target = get().docById(targetDocId)
      if (!src || !target) return { ok: false, reason: 'سند مبدأ یا مقصد یافت نشد' }
      if (src.status === 'Locked') return { ok: false, reason: 'سند قفل قابل کپی نیست' }
      if (target.status === 'Locked') return { ok: false, reason: 'سند مقصد قفل است' }
      if (target.status === 'Finalized' && !target.preLedger)
        return { ok: false, reason: 'سند مقصد قطعی و ثبت‌شده در دفاتر است' }
      const picked = src.rows.filter((r) => rowIds.includes(r.id))
      if (picked.length === 0) return { ok: false, reason: 'هیچ ردیفی انتخاب نشده است' }
      const merged: DocRow[] = [
        ...target.rows,
        ...picked.map((r, i) => ({ ...r, id: newId('row'), rowNo: target.rows.length + i + 1 })),
      ]
      if (!rowsBalanced(merged)) {
        return {
          ok: false,
          reason: 'افزودن ردیف‌ها سند مقصد را ناتراز می‌کند — ردیف‌های هم‌تراز انتخاب کنید یا مبالغ را پس از کپی اصلاح کنید',
        }
      }
      const prevRows = target.rows
      const res = get().updateDoc(targetDocId, {
        fyId: target.fyId,
        docDate: target.docDate,
        type: target.type,
        description: target.description,
        rows: merged,
      })
      if (!res.ok) return res
      mutate((s) => ({
        audit: [
          ...s.audit,
          buildAuditEntry({
            at: new Date().toISOString(),
            user: SAMPLE_USER,
            action: 'copyIn',
            docId: target.id,
            docNo: target.docNo,
            fyId: target.fyId,
            summary: `کپی ${toFaDigits(picked.length)} ردیف از سند ${toFaDigits(src.docNo)} (${
              src.fyId === target.fyId ? 'همان سال مالی' : 'سال مالی دیگر'
            }) به سند ${toFaDigits(target.docNo)}`,
            changes: picked.map((r) => ({ field: 'کپی ردیف', rowNo: r.rowNo, from: `سند ${toFaDigits(src.docNo)}`, to: rowSummary(r) })),
            reversible: true,
            rollback: { docId: target.id, prevRows },
          }),
        ],
      }))
      return { ok: true, message: `${toFaDigits(picked.length)} ردیف به سند ${toFaDigits(target.docNo)} کپی شد` }
    },

    rollback: (auditId) => {
      const entry = get().audit.find((e) => e.id === auditId)
      if (!entry) return { ok: false, reason: 'ورودی لاگ یافت نشد' }
      if (!entry.reversible || !entry.rollback) return { ok: false, reason: 'این ورودی قابل بازگردانی نیست' }
      const rb = entry.rollback
      const now = new Date().toISOString()

      if (entry.action === 'deleteDoc' || entry.action === 'create' || entry.action === 'copyIn') {
        const snapshot = rb.docSnapshot
        if (!snapshot) return { ok: false, reason: 'داده بازگردانی موجود نیست' }
        const exists = get().docById(rb.docId)
        if (entry.action === 'deleteDoc') {
          if (exists) return { ok: false, reason: 'سند هم‌اکنون موجود است' }
          if (snapshot.status === 'Finalized' && !snapshot.preLedger)
            return { ok: false, reason: 'سند حذف‌شده در دفاتر ثبت شده بود — بازیابی نیازمند سند معکوس است (فاز ۵)' }
          if (!rowsBalanced(snapshot.rows))
            return { ok: false, reason: 'بازیابی متوقف شد: سند ذخیره‌شده ناتراز است (نکته ایمنی مالی)' }
          const numberTaken = get().docs.some(
            (d) => d.fyId === snapshot.fyId && d.docNo === snapshot.docNo && d.id !== snapshot.id,
          )
          const restored: Doc = numberTaken
            ? {
                ...snapshot,
                regNo: Math.max(0, ...get().docs.filter((d) => d.fyId === snapshot.fyId).map((d) => d.regNo)) + 1,
                docNo: 0,
                sorted: false,
                status: snapshot.status === 'Locked' ? 'Finalized' : snapshot.status,
                preLedger: true,
              }
            : snapshot
          if (restored.docNo === 0) restored.docNo = restored.regNo
          mutate((s) => ({
            docs: [...s.docs, restored],
            version: s.version + 1,
            audit: [
              ...s.audit,
              buildAuditEntry({
                at: now,
                user: SAMPLE_USER,
                action: 'restoreDoc',
                docId: restored.id,
                docNo: restored.docNo,
                fyId: restored.fyId,
                summary: `بازگردانی سند حذف‌شده شماره ${toFaDigits(snapshot.docNo)}${
                  numberTaken
                    ? ` — شماره قبلی آزاد نبود؛ شماره موقت جدید ${toFaDigits(restored.regNo)} تخصیص یافت و سند نیازمند مرتب‌سازی مجدد است`
                    : ''
                } — تراز سند کنترل شد`,
                reversible: false,
              }),
            ],
          }))
          return { ok: true, message: `سند شماره ${toFaDigits(restored.docNo)} با کنترل تراز بازیابی شد` }
        }
        // بازگردانی ثبت/کپی = حذف سند تازه‌ساخته (فقط موقت)
        if (!exists) return { ok: false, reason: 'سند ساخته‌شده دیگر موجود نیست' }
        if (exists.status !== 'Draft') return { ok: false, reason: 'بازگردانی فقط برای سند موقت ممکن است' }
        const delRes = get().deleteDoc(exists.id)
        if (!delRes.ok) return delRes
        mutate((s) => ({
          audit: [
            ...s.audit,
            buildAuditEntry({
              at: now,
              user: SAMPLE_USER,
              action: 'rollback',
              docId: exists.id,
              docNo: exists.docNo,
              fyId: exists.fyId,
              summary: `بازگردانی ورودی ${entry.id}: سند ساخته‌شده شماره ${toFaDigits(exists.docNo)} حذف شد`,
              reversible: false,
            }),
          ],
        }))
        return { ok: true, message: 'بازگردانی انجام شد' }
      }

      // بازگردانی تغییرات روی سند موجود
      const doc = get().docById(rb.docId)
      if (!doc) return { ok: false, reason: 'سند دیگر موجود نیست — ابتدا سند را بازیابی کنید' }
      if (doc.status === 'Locked') return { ok: false, reason: 'سند قفل است — بازگردانی ممنوع' }
      if (doc.status === 'Finalized' && !doc.preLedger)
        return { ok: false, reason: 'سند در دفاتر ثبت شده — بازگردانی نیازمند سند معکوس است (فاز ۵)' }

      if (entry.action === 'status' && rb.prevStatus) {
        const res = applyStatus(mutate, doc, rb.prevStatus, true)
        if (!res.ok) return res
        return { ok: true, message: 'وضعیت سند به حالت قبل برگشت' }
      }

      if (entry.action === 'update' && (rb.prevHeader || rb.prevRows)) {
        const restored: SaveDocInput = {
          fyId: doc.fyId,
          docDate: rb.prevHeader?.docDate ?? doc.docDate,
          type: rb.prevHeader?.type ?? doc.type,
          description: rb.prevHeader?.description ?? doc.description,
          rows: rb.prevRows ?? doc.rows,
        }
        if (!rowsBalanced(restored.rows))
          return { ok: false, reason: 'داده قبلی ناتراز است — بازگردانی متوقف شد (نکته ایمنی مالی)' }
        const res = get().updateDoc(doc.id, restored)
        if (!res.ok) return res
        mutate((s) => ({
          audit: [
            ...s.audit,
            buildAuditEntry({
              at: now,
              user: SAMPLE_USER,
              action: 'rollback',
              docId: doc.id,
              docNo: doc.docNo,
              fyId: doc.fyId,
              summary: `بازگردانی ورودی ${entry.id}: ${
                entry.changes.map((c) => `${c.field} به مقدار قبلی «${c.from}»`).join('؛ ') || 'محتوا به حالت قبل برگشت'
              }`,
              changes: entry.changes.map((c) => ({ field: c.field, rowNo: c.rowNo, from: c.to, to: c.from })),
              reversible: false,
            }),
          ],
        }))
        return { ok: true, message: 'تغییرات به حالت اولیه برگشت (با کنترل تراز)' }
      }

      return { ok: false, reason: 'نوع ورودی برای بازگردانی پشتیبانی نمی‌شود' }
    },
  }
})
