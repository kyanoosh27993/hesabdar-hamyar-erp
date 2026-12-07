// حسابدار همیار ERP — داده نمونه فاز ۳ (ADR-010/DEC-10؛ برچسب UI-Sample-Data الزامی روی همه صفحات)
// قطعی و seed-دار (تکرارپذیر در تست‌ها). هیچ رقم/نرخ/قانون مالیاتی واقعی در این داده نیست (بند ۱۶).
// حجم ۵۰۰۰ سند برای بودجه عملکرد Grid (ADR-013: سورت/فیلتر/صفحه‌بندی ≤ ۲۵۰ms).

import type { DocStatus } from '../gridquery/actions'
import type { GridRowAction } from '../gridquery/types'
import { computeRowActions, SAMPLE_USER_PERMISSIONS } from '../gridquery/actions'

/** PRNG قطعی mulberry32 */
function mulberry32(seed: number): () => number {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface DocListRow {
  id: string
  doc_no: number
  doc_date: string // ISO میلادی (ذخیره‌سازی — DEC-06)
  doc_type: string
  status: DocStatus
  description: string
  total_debit: string
  total_credit: string
  pre_ledger: boolean
}

const DESCRIPTION_POOL = [
  'خرید مواد اولیه از شرکت پارس',
  'فروش کالا به فروشگاه امین',
  'پرداخت حقوق و دستمزد ماهانه',
  'دریافت از مشتری شرکت پارس تجهیز',
  'هزینه اجاره دفتر مرکزی',
  'خرید اقلام مصرفی اداری',
  'فروش خدمات پشتیبانی',
  'پرداخت به پیمانکار پروژه هتل آسمان',
  'هزینه آب و برق کارگاه یک',
  'تسویه حساب با شرکت آریا صنعت',
  'فروش اقلام مصرفی به شرکت بهسان',
  'وصول چک‌های دریافتی بانک ملت',
  'هزینه تعمیرات ماشین‌آلات',
  'مغایرت بانکی پایان ماه',
  'خرید ملزومات انبار',
  'پرداخت مالیات بر ارزش افزوده',
  'دریافت نقدی از مشتری',
  'هزینه ایاب و ذهاب',
  'اصلاحیه خطای تایپی سند قبلی',
  'بستن حساب موقت دوره',
  '',
  '',
]

const DOC_TYPES = ['manual', 'sales', 'purchase', 'receipt', 'payment', 'payroll', 'inventory']

const STATUS_POOL: DocStatus[] = [
  'Draft', 'Draft', 'Draft', 'Draft',
  'Approved', 'Approved', 'Approved',
  'Finalized', 'Finalized',
  'Locked',
  'Reopened',
]

/** تاریخ شمسی ۱۴۰۵/۰۱/۰۱ تا ۱۴۰۵/۰۹/۱۵ → ISO (قطعی) */
function sampleDateIso(rand: number): string {
  // کل بازه: 2026-03-21 تا 2026-12-06 (برابر ۱۴۰۵/۰۱/۰۱ تا ۱۴۰۵/۰۹/۱۵)
  const start = new Date('2026-03-21T00:00:00Z').getTime()
  const end = new Date('2026-12-06T00:00:00Z').getTime()
  const t = start + Math.floor(rand * (end - start))
  return new Date(t).toISOString().slice(0, 10)
}

export function generateSampleDocs(count = 5000, seed = 14050916): DocListRow[] {
  const rand = mulberry32(seed)
  const docs: DocListRow[] = []
  for (let i = 0; i < count; i++) {
    const amount = Math.round((1_000_000 + rand() * 4_999_000_000) / 1000) * 1000
    const status = STATUS_POOL[Math.floor(rand() * STATUS_POOL.length)]
    docs.push({
      id: `1a2b3c4d-${String(i).padStart(4, '0')}-4eee-8fff-1111aaaa2222`,
      doc_no: 1000 + i + 1,
      doc_date: sampleDateIso(rand()),
      doc_type: DOC_TYPES[Math.floor(rand() * DOC_TYPES.length)],
      status,
      description: DESCRIPTION_POOL[Math.floor(rand() * DESCRIPTION_POOL.length)],
      total_debit: String(amount),
      total_credit: String(amount), // تراز UI زنده — منطق مالی واقعی Pending تا فاز ۵
      pre_ledger: status !== 'Locked',
    })
  }
  return docs
}

/** actions ردیف مطابق State Machine (DEC-09) × مجوز کاربر نمونه */
export function computeSampleDocActions(doc: DocListRow): GridRowAction[] {
  return computeRowActions(doc.status, SAMPLE_USER_PERMISSIONS, { preLedger: doc.pre_ledger })
}

// ---------- کدینگ حساب (نمونه) ----------
/** ماهیت حساب — دستور صاحب برنامه: در زمان تعریف کدینگ و سرفصل‌ها قابل تنظیم است؛
 *  فقط حساب با ماهیت «هر دو» مجاز به ثبت هم بدهکار و هم بستانکار است */
export type AccountNature = 'debit' | 'credit' | 'both'

export interface AccountNode {
  code: string
  name: string
  level: 1 | 2 | 3 | 4
  postable: boolean
  /** ماهیت پیش‌فرض حساب — بازنویسی کاربر در store دامنه نگه داشته می‌شود */
  nature: AccountNature
}

/** کدینگ چهارسطحی نمونه (بند ۱۱) — فقط سطوح «مجاز ثبت» قابل انتخاب در فرم سند */
export const SAMPLE_ACCOUNTS: AccountNode[] = [
  { code: '1000', name: 'دارایی‌ها', level: 1, postable: false, nature: 'debit' },
  { code: '1100', name: 'دارایی جاری', level: 2, postable: false, nature: 'debit' },
  { code: '1101', name: 'موجودی نقد و بانک', level: 3, postable: false, nature: 'debit' },
  { code: '110101', name: 'صندوق', level: 4, postable: true, nature: 'debit' },
  { code: '110102', name: 'بانک ملت جاری', level: 4, postable: true, nature: 'debit' },
  { code: '110103', name: 'بانک سامان جاری', level: 4, postable: true, nature: 'debit' },
  { code: '1102', name: 'حساب‌های دریافتنی تجاری', level: 3, postable: false, nature: 'debit' },
  { code: '110201', name: 'اشخاص — فروشگاه امین', level: 4, postable: true, nature: 'debit' },
  { code: '110202', name: 'اشخاص — شرکت پارس تجهیز', level: 4, postable: true, nature: 'debit' },
  { code: '1103', name: 'موجودی مواد و کالا', level: 3, postable: false, nature: 'debit' },
  { code: '110301', name: 'مواد اولیه', level: 4, postable: true, nature: 'debit' },
  { code: '110302', name: 'کالای فروش‌رفته در انبار', level: 4, postable: true, nature: 'debit' },
  { code: '2000', name: 'بدهی‌ها', level: 1, postable: false, nature: 'credit' },
  { code: '2100', name: 'بدهی جاری', level: 2, postable: false, nature: 'credit' },
  { code: '2101', name: 'حساب‌های پرداختنی تجاری', level: 3, postable: false, nature: 'credit' },
  { code: '210101', name: 'اشخاص — آریا صنعت', level: 4, postable: true, nature: 'credit' },
  { code: '210102', name: 'اشخاص — شرکت بهسان', level: 4, postable: true, nature: 'credit' },
  { code: '2102', name: 'مالیات و عوارض', level: 3, postable: false, nature: 'credit' },
  { code: '210201', name: 'مالیات بر ارزش افزوده', level: 4, postable: true, nature: 'both' },
  { code: '4000', name: 'درآمدها', level: 1, postable: false, nature: 'credit' },
  { code: '4100', name: 'درآمد عملیاتی', level: 2, postable: false, nature: 'credit' },
  { code: '4101', name: 'درآمد فروش کالا', level: 3, postable: false, nature: 'credit' },
  { code: '410101', name: 'فروش کالای داخلی', level: 4, postable: true, nature: 'credit' },
  { code: '4102', name: 'درآمد خدمات', level: 3, postable: false, nature: 'credit' },
  { code: '410201', name: 'درآمد خدمات پشتیبانی', level: 4, postable: true, nature: 'credit' },
  { code: '5000', name: 'هزینه‌ها', level: 1, postable: false, nature: 'debit' },
  { code: '5100', name: 'بهای تمام‌شده', level: 2, postable: false, nature: 'debit' },
  { code: '5101', name: 'قیمت تمام‌شده کالای فروش‌رفته', level: 3, postable: false, nature: 'debit' },
  { code: '510101', name: 'بهای مواد مصرفی', level: 4, postable: true, nature: 'debit' },
  { code: '5200', name: 'هزینه‌های عمومی و اداری', level: 2, postable: false, nature: 'debit' },
  { code: '5201', name: 'هزینه‌های کارکنان', level: 3, postable: false, nature: 'debit' },
  { code: '520101', name: 'حقوق و دستمزد', level: 4, postable: true, nature: 'debit' },
  { code: '5202', name: 'هزینه‌های اداری', level: 3, postable: false, nature: 'debit' },
  { code: '520201', name: 'اجاره', level: 4, postable: true, nature: 'debit' },
  { code: '520202', name: 'آب، برق، گاز و تلفن', level: 4, postable: true, nature: 'debit' },
  { code: '520203', name: 'ایاب و ذهاب', level: 4, postable: true, nature: 'debit' },
]

export const SAMPLE_TAFSILI = [
  'مشتریان عمده', 'مشتریان جزئی', 'تأمین‌کنندگان داخلی', 'تأمین‌کنندگان خارجی', 'کارکنان ستاد', 'کارکنان کارگاه',
]

export const SAMPLE_COST_CENTERS = ['ستاد مرکزی', 'شعبه تهران', 'شعبه مشهد', 'کارگاه یک', 'کارگاه دو']

export const SAMPLE_PROJECTS = ['پروژه هتل آسمان', 'پروژه نرم‌افزار', 'پروژه بازسازی کارگاه', 'بدون پروژه']

// ---------- ردیف‌های سند نمونه (برای مشاهده سند/فرم) ----------
export interface JournalRowSample {
  rowNo: number
  accountCode: string
  accountName: string
  tafsil: string
  costCenter: string
  project: string
  debit: number
  credit: number
}

const POSTABLE = SAMPLE_ACCOUNTS.filter((a) => a.postable)

function hashStr(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** ردیف‌های تراز نمونه برای یک سند — قطعی از شناسه سند */
export function getSampleJournalRows(docId: string): JournalRowSample[] {
  const rand = mulberry32(hashStr(docId))
  const rowCount = 2 + Math.floor(rand() * 3)
  const amount = Math.round((500_000 + rand() * 99_500_000) / 1000) * 1000
  const rows: JournalRowSample[] = []
  let acc1 = POSTABLE[Math.floor(rand() * POSTABLE.length)]
  let acc2 = POSTABLE[Math.floor(rand() * POSTABLE.length)]
  if (acc2.code === acc1.code) acc2 = POSTABLE[(POSTABLE.indexOf(acc1) + 1) % POSTABLE.length]
  rows.push({
    rowNo: 1, accountCode: acc1.code, accountName: acc1.name,
    tafsil: SAMPLE_TAFSILI[Math.floor(rand() * SAMPLE_TAFSILI.length)],
    costCenter: SAMPLE_COST_CENTERS[Math.floor(rand() * SAMPLE_COST_CENTERS.length)],
    project: SAMPLE_PROJECTS[Math.floor(rand() * SAMPLE_PROJECTS.length)],
    debit: amount, credit: 0,
  })
  if (rowCount > 2) {
    const mid = POSTABLE[Math.floor(rand() * POSTABLE.length)]
    const part = Math.round(amount / 2 / 1000) * 1000
    rows.push({ rowNo: 2, accountCode: mid.code, accountName: mid.name, tafsil: SAMPLE_TAFSILI[Math.floor(rand() * SAMPLE_TAFSILI.length)], costCenter: SAMPLE_COST_CENTERS[Math.floor(rand() * SAMPLE_COST_CENTERS.length)], project: SAMPLE_PROJECTS[Math.floor(rand() * SAMPLE_PROJECTS.length)], debit: 0, credit: part })
    rows.push({ rowNo: 3, accountCode: acc2.code, accountName: acc2.name, tafsil: SAMPLE_TAFSILI[Math.floor(rand() * SAMPLE_TAFSILI.length)], costCenter: SAMPLE_COST_CENTERS[Math.floor(rand() * SAMPLE_COST_CENTERS.length)], project: SAMPLE_PROJECTS[Math.floor(rand() * SAMPLE_PROJECTS.length)], debit: 0, credit: amount - part })
  } else {
    rows.push({ rowNo: 2, accountCode: acc2.code, accountName: acc2.name, tafsil: SAMPLE_TAFSILI[Math.floor(rand() * SAMPLE_TAFSILI.length)], costCenter: SAMPLE_COST_CENTERS[Math.floor(rand() * SAMPLE_COST_CENTERS.length)], project: SAMPLE_PROJECTS[Math.floor(rand() * SAMPLE_PROJECTS.length)], debit: 0, credit: amount })
  }
  return rows
}

/** تاریخچه نمونه سند (برای مشاهده سند) — قطعی از شناسه سند */
export function getSampleDocHistory(_docId: string, doc: DocListRow): { at: string; who: string; what: string }[] {
  const hist = [{ at: doc.doc_date, who: 'کاربر نمونه', what: 'ایجاد سند (پیش‌نویس)' }]
  if (doc.status !== 'Draft') hist.push({ at: doc.doc_date, who: 'کاربر نمونه', what: 'تأیید سند' })
  if (doc.status === 'Finalized' || doc.status === 'Locked') hist.push({ at: doc.doc_date, who: 'کاربر نمونه', what: 'قطعی‌کردن سند' })
  if (doc.status === 'Reopened') hist.push({ at: doc.doc_date, who: 'کاربر نمونه', what: 'بازگشایی سند (پیش از ثبت دفاتر)' })
  return hist
}

// ---------- گزارش سود و زیان نمونه + سری‌های داشبورد ----------
export interface PnlLine { code: string; title: string; level: 1 | 2; amounts: number[] }
export interface PnlModel {
  months: string[]
  lines: PnlLine[]
  monthlyRevenue: number[]
  monthlyExpense: number[]
  monthlyProfit: number[]
  expenseMix: { label: string; value: number }[]
}

/** مدل گزارش سود و زیان نمونه — ۹ ماه اول ۱۴۰۵ (داده نمایشی برچسب‌دار) */
export function getSamplePnl(seed = 14050917): PnlModel {
  const rand = mulberry32(seed)
  const months = ['فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور', 'مهر', 'آبان', 'آذر']
  const monthlyRevenue: number[] = []
  const monthlyExpense: number[] = []
  for (let i = 0; i < 9; i++) {
    const rev = 800_000_000 + Math.round(rand() * 1_200_000_000)
    const exp = Math.round(rev * (0.55 + rand() * 0.3))
    monthlyRevenue.push(rev)
    monthlyExpense.push(exp)
  }
  const monthlyProfit = monthlyRevenue.map((r, i) => r - monthlyExpense[i])
  const cogs = monthlyExpense.map((e) => Math.round(e * 0.55))
  const salaries = monthlyExpense.map((e) => Math.round(e * 0.2))
  const rent = monthlyExpense.map((e) => Math.round(e * 0.1))
  const other = monthlyExpense.map((e, i) => e - cogs[i] - salaries[i] - rent[i])
  const lines: PnlLine[] = [
    { code: '4', title: 'درآمدهای عملیاتی', level: 1, amounts: monthlyRevenue },
    { code: '41', title: 'درآمد فروش کالا و خدمات', level: 2, amounts: monthlyRevenue },
    { code: '5', title: 'بهای تمام‌شده و هزینه‌ها', level: 1, amounts: monthlyExpense },
    { code: '51', title: 'بهای تمام‌شده کالای فروش‌رفته', level: 2, amounts: cogs },
    { code: '52', title: 'هزینه‌های عمومی و اداری', level: 2, amounts: monthlyExpense.map((e, i) => e - cogs[i]) },
    { code: '5201', title: 'هزینه‌های کارکنان', level: 2, amounts: salaries },
    { code: '5202', title: 'سایر هزینه‌های اداری', level: 2, amounts: monthlyExpense.map((e, i) => e - cogs[i] - salaries[i]) },
  ]
  const expenseMix = [
    { label: 'بهای تمام‌شده', value: cogs.reduce((a, b) => a + b, 0) },
    { label: 'حقوق و دستمزد', value: salaries.reduce((a, b) => a + b, 0) },
    { label: 'اجاره', value: rent.reduce((a, b) => a + b, 0) },
    { label: 'سایر هزینه‌ها', value: other.reduce((a, b) => a + b, 0) },
  ]
  return { months, lines, monthlyRevenue, monthlyExpense, monthlyProfit, expenseMix }
}
