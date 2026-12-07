// حسابدار همیار ERP — ماژول کدینگ یونیک حساب‌ها (فاز ۴-الف — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶)
// استاندارد کدینگ اصلاح‌شدهٔ صاحب برنامه (اصلاحیه «۶ رقم مستقل»):
//   گروه → بدون کد (فهرست گروه‌ها)
//   حساب کل → کد ۲ رقمی یونیک (نمونه: ۱۰، ۱۱)
//   حساب معین → کد ۶ رقمی «مستقل» یونیک — کد معین هیچ الزامی به آغاز با کد کل یا هم‌پیوندی با آن ندارد
//     و هر تغییر کد کل اثری بر کد معین ندارد (اصلاحیه صاحب برنامه: کد معین ۶ رقم مستقل است، نه ۴ رقم و نه مشتق از کل)
//   حساب معین ۲ → کد ۷ رقمی یونیک
//   حساب تفصیلی → کد ۹ رقمی یونیک
// یونیک بودن یعنی در هر سطح، هیچ دو حسابی کد یکسان نمی‌گیرند؛ اعتبارسنجی در همین ماژول و اجرا در store دامنه است.
// محل نمایش در صورت‌های مالی طبق کاتالوگ همین فایل (استاندارد حسابداری ایران: صورت وضعیت مالی / صورت سود و زیان).
// حساب موقت (درآمد، هزینه، بهای تمام‌شده) هنگام ثبت «سند بستن حساب‌های موقت» به‌طور خودکار بسته و
// به حساب «خلاصه سود و زیان دوره» یا «بهای تمام‌شده کالای فروش‌رفته» منتقل می‌شود (دستور صاحب برنامه).

import { toEnDigits, toFaDigits } from '../digits'

// ---------- ماهیت حساب ----------
/** ماهیت حساب — فقط حساب با ماهیت «هر دو» مجاز به ثبت هم بدهکار و هم بستانکار است */
export type AccountNature = 'debit' | 'credit' | 'both'

// ---------- محل نمایش در صورت‌های مالی (کاتالوگ) ----------
export type StatementId =
  | 'bs-cash'
  | 'bs-receivables'
  | 'bs-inventory'
  | 'bs-prepaid'
  | 'bs-fixed'
  | 'bs-intangible'
  | 'bs-payables-current'
  | 'bs-payables-noncurrent'
  | 'bs-tax'
  | 'bs-equity-capital'
  | 'bs-equity-reserve'
  | 'bs-retained'
  | 'bs-current-pl'
  | 'is-revenue'
  | 'is-cogs'
  | 'is-admin'
  | 'is-selling'
  | 'is-other-income'
  | 'is-other-expense'
  | 'is-tax-expense'

export type StatementKind = 'صورت وضعیت مالی' | 'صورت سود و زیان'

export interface StatementPlacement {
  id: StatementId
  statement: StatementKind
  label: string
}

/** کاتالوگ محل نمایش در صورت‌های مالی — برچسب‌های استاندارد گزارشگری مالی ایران */
export const STATEMENTS: readonly StatementPlacement[] = [
  { id: 'bs-cash', statement: 'صورت وضعیت مالی', label: 'موجودی نقد و بانک' },
  { id: 'bs-receivables', statement: 'صورت وضعیت مالی', label: 'حساب‌ها و اسناد دریافتنی' },
  { id: 'bs-inventory', statement: 'صورت وضعیت مالی', label: 'موجودی مواد و کالا' },
  { id: 'bs-prepaid', statement: 'صورت وضعیت مالی', label: 'پیش‌پرداخت‌ها' },
  { id: 'bs-fixed', statement: 'صورت وضعیت مالی', label: 'دارایی‌های ثابت مشهود' },
  { id: 'bs-intangible', statement: 'صورت وضعیت مالی', label: 'دارایی‌های نامشهود' },
  { id: 'bs-payables-current', statement: 'صورت وضعیت مالی', label: 'حساب‌های پرداختنی جاری' },
  { id: 'bs-payables-noncurrent', statement: 'صورت وضعیت مالی', label: 'حساب‌های پرداختنی غیرجاری' },
  { id: 'bs-tax', statement: 'صورت وضعیت مالی', label: 'مالیات و عوارض' },
  { id: 'bs-equity-capital', statement: 'صورت وضعیت مالی', label: 'سرمایه' },
  { id: 'bs-equity-reserve', statement: 'صورت وضعیت مالی', label: 'اندوخته‌ها' },
  { id: 'bs-retained', statement: 'صورت وضعیت مالی', label: 'سود (زیان) انباشته' },
  { id: 'bs-current-pl', statement: 'صورت وضعیت مالی', label: 'سود (زیان) دوره جاری' },
  { id: 'is-revenue', statement: 'صورت سود و زیان', label: 'درآمدهای عملیاتی' },
  { id: 'is-cogs', statement: 'صورت سود و زیان', label: 'بهای تمام‌شده کالای فروش‌رفته' },
  { id: 'is-admin', statement: 'صورت سود و زیان', label: 'هزینه‌های اداری و عمومی' },
  { id: 'is-selling', statement: 'صورت سود و زیان', label: 'هزینه‌های فروش و بازاریابی' },
  { id: 'is-other-income', statement: 'صورت سود و زیان', label: 'سایر درآمدها' },
  { id: 'is-other-expense', statement: 'صورت سود و زیان', label: 'سایر هزینه‌ها' },
  { id: 'is-tax-expense', statement: 'صورت سود و زیان', label: 'هزینه مالیات بر درآمد' },
]

export function statementLabel(id: StatementId): string {
  return STATEMENTS.find((s) => s.id === id)?.label ?? id
}

// ---------- انواع سطوح کدینگ ----------
/** گروه حساب — سطح یکم؛ طبق دستور صاحب برنامه گروه کد ندارد */
export interface GroupDef {
  id: string
  name: string
}

/** حساب کل — کد ۲ رقمی یونیک */
export interface KlAccount {
  id: string
  groupId: string
  /** کد ۲ رقمی — یونیک در سطح کل */
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
}

/** حساب موقت — هنگام ثبت سند بستن حساب‌های موقت به حساب هدف بسته می‌شود */
export type TempKind = 'profit-loss' | 'cogs'

/** حساب معین — کد ۶ رقمی «مستقل» یونیک (اصلاحیه صاحب برنامه: مستقل از کد کل) */
export interface MoinAccount {
  id: string
  klCode: string
  /** کد ۶ رقمی مستقل — یونیک در کل سطح معین؛ الزامی به آغاز با کد کل ندارد */
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
  /** عضویت در گروه حساب‌های موقت و مقصد بستن (سود و زیان / بهای تمام‌شده) */
  temp?: TempKind
}

/** حساب معین ۲ — کد ۷ رقمی یونیک؛ ماهیت و محل صورت مالی از معین والد به ارث می‌رسد */
export interface Moin2Account {
  id: string
  moinCode: string
  /** کد ۷ رقمی — یونیک در سطح معین ۲ */
  code: string
  name: string
}

/** نوع حساب تفصیلی شناور (بند ۱۱ پرامپت مادر) */
export type TafsiliKind = 'persons' | 'cost-center' | 'project' | 'branch' | 'general'

export const TAFSILI_KIND_LABEL: Record<TafsiliKind, string> = {
  persons: 'اشخاص',
  'cost-center': 'مرکز هزینه',
  project: 'پروژه',
  branch: 'شعبه',
  general: 'عمومی',
}

/** حساب تفصیلی — کد ۹ رقمی یونیک */
export interface TafsiliAccount {
  id: string
  moinCode: string
  /** کد ۹ رقمی — یونیک در سطح تفصیلی */
  code: string
  name: string
  kind: TafsiliKind
}

/** درخت کامل کدینگ — در فاز ۴ همین تایپ قرارداد endpoint سرور می‌شود (API_CONTRACTS بخش ۸) */
export interface CodingData {
  groups: GroupDef[]
  kl: KlAccount[]
  moin: MoinAccount[]
  moin2: Moin2Account[]
  tafsili: TafsiliAccount[]
}

// ---------- استاندارد طول کد ----------
export const CODE_LEN = { kl: 2, moin: 6, moin2: 7, tafsili: 9 } as const

export type CodingLevel = 'kl' | 'moin' | 'moin2' | 'tafsili'

export const LEVEL_LABEL: Record<CodingLevel, string> = {
  kl: 'حساب کل',
  moin: 'حساب معین',
  moin2: 'حساب معین ۲',
  tafsili: 'حساب تفصیلی',
}

/** نرمال‌سازی ورودی کد: ارقام فارسی → لاتین و حذف فاصله/جداکننده */
export function normalizeCodeInput(v: string): string {
  return toEnDigits(v).replace(/[\s,٬-]/g, '')
}

/** قالب کد درست است؟ فقط رقم، با طول استاندارد همان سطح */
export function isValidCodeFormat(code: string, len: number): boolean {
  return new RegExp(`^\\d{${len}}$`).test(code)
}

/** پیام خطای قالب کد — فارسی؛ null یعنی قالب درست است */
export function codeFormatError(code: string, level: CodingLevel): string | null {
  const len = CODE_LEN[level]
  if (code.length === 0) return `${LEVEL_LABEL[level]} کد ندارد — ثبت کد ${toFaDigits(len)} رقمی الزامی است`
  if (!isValidCodeFormat(code, len))
    return `کد ${LEVEL_LABEL[level]} باید ${toFaDigits(len)} رقم عددی باشد — کد واردشده: «${code}»`
  return null
}

/** پیام خطای تکراری بودن کد در سطح خود — کدینگ یونیک؛ null یعنی یکتاست */
export function duplicateCodeError(code: string, level: CodingLevel, existing: readonly string[]): string | null {
  if (existing.includes(code))
    return `کد «${code}» قبلاً برای ${LEVEL_LABEL[level]} دیگری ثبت شده است — کدینگ یونیک است و تکرار کد مجاز نیست`
  return null
}

// ---------- انتخابگرهای درخت کدینگ ----------
export function groupById(data: CodingData, id: string): GroupDef | undefined {
  return data.groups.find((g) => g.id === id)
}
export function klByCode(data: CodingData, code: string): KlAccount | undefined {
  return data.kl.find((k) => k.code === code)
}
export function moinByCode(data: CodingData, code: string): MoinAccount | undefined {
  return data.moin.find((m) => m.code === code)
}
export function moin2ByCode(data: CodingData, code: string): Moin2Account | undefined {
  return data.moin2.find((m) => m.code === code)
}

export function klOfGroup(data: CodingData, groupId: string): KlAccount[] {
  return data.kl.filter((k) => k.groupId === groupId)
}
export function moinOfKl(data: CodingData, klCode: string): MoinAccount[] {
  return data.moin.filter((m) => m.klCode === klCode)
}
export function moin2OfMoin(data: CodingData, moinCode: string): Moin2Account[] {
  return data.moin2.filter((m) => m.moinCode === moinCode)
}
export function tafsiliOfMoin(data: CodingData, moinCode: string): TafsiliAccount[] {
  return data.tafsili.filter((t) => t.moinCode === moinCode)
}

export function groupHasKl(data: CodingData, groupId: string): boolean {
  return data.kl.some((k) => k.groupId === groupId)
}
export function klHasMoin(data: CodingData, klCode: string): boolean {
  return data.moin.some((m) => m.klCode === klCode)
}
export function moinHasChildren(data: CodingData, moinCode: string): boolean {
  return data.moin2.some((m) => m.moinCode === moinCode) || data.tafsili.some((t) => t.moinCode === moinCode)
}

/** عنوان کامل حساب برای نمایش: «کل — معین» یا «معین — معین۲» */
export function accountTitle(data: CodingData, code: string): string | undefined {
  const m2 = moin2ByCode(data, code)
  if (m2) {
    const parent = moinByCode(data, m2.moinCode)
    return parent ? `${parent.name} — ${m2.name}` : m2.name
  }
  const moin = moinByCode(data, code)
  if (moin) {
    const kl = klByCode(data, moin.klCode)
    return kl ? `${kl.name} — ${moin.name}` : moin.name
  }
  const kl = klByCode(data, code)
  return kl?.name
}

/**
 * ماهیت مؤثر حساب: بازنویسی کاربر در خود گره ← بازنویسی کاربر در والد (معین/کل) ← ماهیت خود گره.
 * با این ترتیب، تغییر ماهیت حساب کل به زیرشاخه‌های معین نیز سرریز می‌شود مگر ماهیت معین صریحاً تعیین شده باشد.
 * حساب‌های بی‌ماهیت «هر دو» گرفته‌اند تا هشدار مغایرت False Positive ندهد.
 */
export function natureOfAccount(
  data: CodingData,
  code: string,
  overrides: Readonly<Record<string, AccountNature>> = {},
): AccountNature {
  if (overrides[code]) return overrides[code]
  const m2 = moin2ByCode(data, code)
  if (m2) {
    const parent = moinByCode(data, m2.moinCode)
    if (parent) {
      if (overrides[parent.code]) return overrides[parent.code]
      if (overrides[parent.klCode]) return overrides[parent.klCode]
      return parent.nature
    }
    return 'both'
  }
  const moin = moinByCode(data, code)
  if (moin) {
    if (overrides[moin.klCode]) return overrides[moin.klCode]
    return moin.nature
  }
  const kl = klByCode(data, code)
  return kl?.nature ?? 'both'
}

/** برگ‌های قابل ثبت یک معین — معینِ بی‌فرزند خودش قابل ثبت است؛ با فرزند، معین۲ یا تفصیلی (یا هر دو) قابل ثبت است */
export interface PostableLeaf {
  /** کد قابل ثبت در سند: معینِ بی‌فرزند = کد معین؛ معین۲ = کد ۷ رقمی؛ تفصیلی = کد معین + تفصیلی */
  code: string
  name: string
  /** تفصیلی انتخاب‌شده — برای تفصیلی پر می‌شود و در ردیف سند به ستون تفصیلی می‌رود */
  tafsil?: string
  kind: 'moin' | 'moin2' | 'tafsili'
}

export function postableLeavesOfMoin(data: CodingData, moinCode: string): PostableLeaf[] {
  const moin = moinByCode(data, moinCode)
  if (!moin) return []
  const m2 = moin2OfMoin(data, moinCode)
  const taf = tafsiliOfMoin(data, moinCode)
  if (m2.length === 0 && taf.length === 0)
    return [{ code: moin.code, name: moin.name, kind: 'moin' as const }]
  return [
    ...m2.map((x) => ({ code: x.code, name: x.name, kind: 'moin2' as const })),
    ...taf.map((x) => ({ code: moin.code, name: moin.name, tafsil: x.name, kind: 'tafsili' as const })),
  ]
}

/** همه برگ‌های قابل ثبت کل درخت — منبع ردیف‌های نمونه و کنترل ثبت */
export function allPostableLeaves(data: CodingData): PostableLeaf[] {
  const out: PostableLeaf[] = []
  for (const m of data.moin) out.push(...postableLeavesOfMoin(data, m.code))
  return out
}

// ---------- بستن حساب‌های موقت ----------
/** مقصد بستن هر نوع حساب موقت — دستور صاحب برنامه: سود و زیان یا بهای تمام‌شده کالای فروش‌رفته */
export const CLOSING_TARGET: Record<TempKind, { code: string; label: string }> = {
  'profit-loss': { code: '320001', label: 'خلاصه سود و زیان دوره' },
  cogs: { code: '500001', label: 'بهای تمام‌شده کالای فروش‌رفته' },
}

/** مانده حساب از ردیف‌های اسناد — بدهکار مثبت / بستانکار منفی */
export interface BalanceRow {
  accountCode: string
  debit: number
  credit: number
}

export function accountBalance(balances: readonly BalanceRow[], code: string): number {
  const b = balances.find((x) => x.accountCode === code)
  return b ? b.debit - b.credit : 0
}

export interface ClosingPlanRow {
  /** حساب موقت — ردیف صفرکردن مانده */
  tempCode: string
  tempName: string
  tempKind: TempKind
  /** حساب مقصد بستن */
  targetCode: string
  targetName: string
  /** مانده حساب موقت پیش از بستن (بدهکار مثبت) */
  balance: number
  debit: number
  credit: number
}

export interface ClosingPlan {
  rows: ClosingPlanRow[]
  /** جمع بدهکار = جمع بستانکار — سند بستن همیشه تراز است */
  total: number
}

/** محاسبه سند بستن حساب‌های موقت بدون اعمال — پیش‌نمایش اجباری پیش از ثبت (دستور صاحب برنامه) */
export function computeClosingPlan(data: CodingData, balances: readonly BalanceRow[]): ClosingPlan {
  const rows: ClosingPlanRow[] = []
  let total = 0
  for (const m of data.moin) {
    if (!m.temp) continue
    const balance = accountBalance(balances, m.code)
    if (balance === 0) continue
    const target = CLOSING_TARGET[m.temp]
    const amount = Math.abs(balance)
    // مانده بدهکاری (هزینه): حساب موقت بستانکار و مقصد بدهکار — مانده بستانکاری (درآمد): برعکس
    const tempDebit = balance < 0 ? amount : 0
    const tempCredit = balance > 0 ? amount : 0
    rows.push({
      tempCode: m.code,
      tempName: m.name,
      tempKind: m.temp,
      targetCode: target.code,
      targetName: target.label,
      balance,
      debit: tempDebit,
      credit: tempCredit,
    })
    total += amount
  }
  return { rows, total }
}

// ---------- داده اولیه نمونه (قطعی و برچسب‌دار — ADR-010/DEC-10) ----------
function g(id: string, name: string): GroupDef {
  return { id, name }
}
function k(id: string, groupId: string, code: string, name: string, nature: AccountNature, statement: StatementId): KlAccount {
  return { id, groupId, code, name, nature, statement }
}
function m(id: string, klCode: string, code: string, name: string, nature: AccountNature, statement: StatementId, temp?: TempKind): MoinAccount {
  return { id, klCode, code, name, nature, statement, temp }
}
function m2(id: string, moinCode: string, code: string, name: string): Moin2Account {
  return { id, moinCode, code, name }
}
function t(id: string, moinCode: string, code: string, name: string, kind: TafsiliKind): TafsiliAccount {
  return { id, moinCode, code, name, kind }
}

/** کدینگ نمونه چهارسطحی با کدهای مستقل — کد معین ۶ رقمی و الزامی به هم‌پیوندی با کد کل ندارد */
export const CODING_SEED: CodingData = {
  groups: [
    g('g-assets', 'دارایی‌ها'),
    g('g-liab', 'بدهی‌ها'),
    g('g-equity', 'حقوق صاحبان سهام'),
    g('g-revenue', 'درآمدها'),
    g('g-cost', 'بهای تمام‌شده و هزینه‌ها'),
  ],
  kl: [
    k('k-10', 'g-assets', '10', 'موجودی نقد و بانک', 'debit', 'bs-cash'),
    k('k-11', 'g-assets', '11', 'حساب‌ها و اسناد دریافتنی تجاری', 'debit', 'bs-receivables'),
    k('k-12', 'g-assets', '12', 'موجودی مواد و کالا', 'debit', 'bs-inventory'),
    k('k-13', 'g-assets', '13', 'پیش‌پرداخت‌ها', 'debit', 'bs-prepaid'),
    k('k-14', 'g-assets', '14', 'دارایی‌های ثابت مشهود', 'debit', 'bs-fixed'),
    k('k-20', 'g-liab', '20', 'حساب‌ها و اسناد پرداختنی تجاری', 'credit', 'bs-payables-current'),
    k('k-21', 'g-liab', '21', 'مالیات و عوارض', 'credit', 'bs-tax'),
    k('k-22', 'g-liab', '22', 'دستمزد و حقوق پرداختنی', 'credit', 'bs-payables-current'),
    k('k-30', 'g-equity', '30', 'سرمایه', 'credit', 'bs-equity-capital'),
    k('k-31', 'g-equity', '31', 'سود (زیان) انباشته', 'credit', 'bs-retained'),
    k('k-32', 'g-equity', '32', 'سود (زیان) دوره جاری', 'credit', 'bs-current-pl'),
    k('k-40', 'g-revenue', '40', 'درآمد فروش و ارائه خدمات', 'credit', 'is-revenue'),
    k('k-41', 'g-revenue', '41', 'سایر درآمدهای عملیاتی', 'credit', 'is-other-income'),
    k('k-50', 'g-cost', '50', 'بهای تمام‌شده کالای فروش‌رفته', 'debit', 'is-cogs'),
    k('k-51', 'g-cost', '51', 'هزینه‌های کارکنان', 'debit', 'is-admin'),
    k('k-52', 'g-cost', '52', 'هزینه‌های اداری و عمومی', 'debit', 'is-admin'),
    k('k-53', 'g-cost', '53', 'هزینه‌های فروش و بازاریابی', 'debit', 'is-selling'),
  ],
  moin: [
    m('m-100001', '10', '100001', 'صندوق', 'debit', 'bs-cash'),
    m('m-100002', '10', '100002', 'بانک ملت — جاری', 'debit', 'bs-cash'),
    m('m-100003', '10', '100003', 'بانک سامان — جاری', 'debit', 'bs-cash'),
    m('m-110001', '11', '110001', 'دریافتنی تجاری — اشخاص', 'debit', 'bs-receivables'),
    m('m-110002', '11', '110002', 'اسناد دریافتنی', 'debit', 'bs-receivables'),
    m('m-120001', '12', '120001', 'مواد اولیه', 'debit', 'bs-inventory'),
    m('m-120002', '12', '120002', 'کالای فروش‌رفته در انبار', 'debit', 'bs-inventory'),
    m('m-140001', '14', '140001', 'ماشین‌آلات و تجهیزات', 'debit', 'bs-fixed'),
    m('m-200001', '20', '200001', 'پرداختنی تجاری — اشخاص', 'credit', 'bs-payables-current'),
    m('m-200002', '20', '200002', 'سایر پرداختنی‌ها', 'credit', 'bs-payables-current'),
    m('m-210001', '21', '210001', 'مالیات بر ارزش افزوده', 'both', 'bs-tax'),
    m('m-210002', '21', '210002', 'مالیات عملکرد پرداختنی', 'credit', 'bs-tax'),
    m('m-220001', '22', '220001', 'حقوق و دستمزد پرداختنی', 'credit', 'bs-payables-current'),
    m('m-320001', '32', '320001', 'خلاصه سود و زیان دوره', 'credit', 'bs-current-pl'),
    m('m-400001', '40', '400001', 'فروش کالا', 'credit', 'is-revenue', 'profit-loss'),
    m('m-400002', '40', '400002', 'درآمد ارائه خدمات', 'credit', 'is-revenue', 'profit-loss'),
    m('m-410001', '41', '410001', 'درآمد متفرقه', 'credit', 'is-other-income', 'profit-loss'),
    m('m-500001', '50', '500001', 'بهای کالای فروش‌رفته دوره', 'debit', 'is-cogs'),
    m('m-500002', '50', '500002', 'بهای مواد مصرفی', 'debit', 'is-cogs', 'cogs'),
    m('m-510001', '51', '510001', 'حقوق و دستمزد', 'debit', 'is-admin', 'profit-loss'),
    m('m-510002', '51', '510002', 'بیمه تأمین اجتماعی', 'debit', 'is-admin', 'profit-loss'),
    m('m-520001', '52', '520001', 'اجاره', 'debit', 'is-admin', 'profit-loss'),
    m('m-520002', '52', '520002', 'آب، برق، گاز و تلفن', 'debit', 'is-admin', 'profit-loss'),
    m('m-520003', '52', '520003', 'ایاب و ذهاب', 'debit', 'is-admin', 'profit-loss'),
    m('m-520004', '52', '520004', 'اقلام مصرفی اداری', 'debit', 'is-admin', 'profit-loss'),
    m('m-530001', '53', '530001', 'پورسانت و کارمزد فروش', 'debit', 'is-selling', 'profit-loss'),
  ],
  moin2: [
    m2('m2-2000011', '200001', '2000011', 'تأمین‌کنندگان داخلی'),
    m2('m2-2000012', '200001', '2000012', 'تأمین‌کنندگان خارجی'),
  ],
  tafsili: [
    t('t-110001001', '110001', '110001001', 'مشتریان عمده', 'persons'),
    t('t-110001002', '110001', '110001002', 'مشتریان جزئی', 'persons'),
    t('t-200001001', '200001', '200001001', 'شرکت آریا صنعت', 'persons'),
    t('t-200001002', '200001', '200001002', 'شرکت بهسان', 'persons'),
    t('t-510001001', '510001', '510001001', 'کارکنان ستاد', 'cost-center'),
    t('t-510001002', '510001', '510001002', 'کارکنان کارگاه', 'cost-center'),
  ],
}

/** کل‌های بدون زیرشاخه در seed — برای نمایش پیام «فاقد زیرشاخه» (دستور صاحب برنامه) */
export const SAMPLE_TAFSILI_NAMES: string[] = CODING_SEED.tafsili.map((t) => t.name)
