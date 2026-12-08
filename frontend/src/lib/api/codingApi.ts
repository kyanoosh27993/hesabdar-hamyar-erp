// حسابدار همیار ERP — لایه اتصال کدینگ چهارسطحی به endpointهای واقعی فاز ۴-ب (API_CONTRACTS بخش ۷.۶ — ADR-020)
// وقتی VITE_API_BASE تنظیم شده باشد این لایه تنها منبع حقیقت است (داده در PostgreSQL؛ Q21 گزینه ۱) و
// store دامنه «write-through» می‌شود: ابتدا به‌روزرسانی خوش‌بینانه محلی، سپس نوشتن واقعی روی سرور؛
// رد سرور = بازخوانی درخت از سرور (همگرایی با PostgreSQL) + نمایش پیام فارسی.
// بدون VITE_API_BASE هیچ فراخوانی انجام نمی‌شود — حالت آفلاین/Degraded طبق DEC-12.
import { api } from './client'
import type {
  AccountNature,
  CodingData,
  Moin2Account,
  MoinAccount,
  GroupDef,
  KlAccount,
  StatementId,
  TafsiliAccount,
  TafsiliKind,
  TempKind,
} from '../coding/coding'

// ---------- نگاشت enum سرور (PascalCase — JsonStringEnumConverter) به enumهای فرانت‌اند ----------
const NATURE_TO_API: Record<AccountNature, string> = { debit: 'Debit', credit: 'Credit', both: 'Both' }
const NATURE_FROM_API: Record<string, AccountNature> = { Debit: 'debit', Credit: 'credit', Both: 'both' }
const TEMP_TO_API: Record<TempKind, string> = { 'profit-loss': 'ProfitLoss', cogs: 'Cogs' }
const TEMP_FROM_API: Record<string, TempKind> = { ProfitLoss: 'profit-loss', Cogs: 'cogs' }
const KIND_TO_API: Record<TafsiliKind, string> = { persons: 'Persons', 'cost-center': 'CostCenter', project: 'Project', branch: 'Branch', general: 'General' }
const KIND_FROM_API: Record<string, TafsiliKind> = { Persons: 'persons', CostCenter: 'cost-center', Project: 'project', Branch: 'branch', General: 'general' }

// ---------- DTOهای سرور (JSON camelCase — قرارداد بخش ۷.۶) ----------
interface GroupServerDto { id: string; name: string; rowVersion: number }
interface KlServerDto { id: string; groupId: string; code: string; name: string; nature: string; statement: string; rowVersion: number }
interface MoinServerDto { id: string; klId: string; klCode: string; code: string; name: string; nature: string; statement: string; temp: string | null; rowVersion: number }
interface Moin2ServerDto { id: string; moinId: string; moinCode: string; code: string; name: string; rowVersion: number }
interface TafsiliServerDto { id: string; moinId: string; moinCode: string; code: string; name: string; kind: string; rowVersion: number }
interface CodingTreeServerDto { groups: GroupServerDto[]; kl: KlServerDto[]; moin: MoinServerDto[]; moin2: Moin2ServerDto[]; tafsili: TafsiliServerDto[] }

/** درخت کامل کدینگ از PostgreSQL — نگاشت به تایپ‌های دامنه frontend */
export async function fetchCodingTree(companyId: string): Promise<CodingData> {
  const t = (await api.codingTree(companyId)) as unknown as CodingTreeServerDto
  const groups: GroupDef[] = t.groups.map((g) => ({ id: g.id, name: g.name }))
  const kl: KlAccount[] = t.kl.map((k) => ({
    id: k.id, groupId: k.groupId, code: k.code, name: k.name,
    nature: NATURE_FROM_API[k.nature] ?? 'both', statement: k.statement as StatementId,
  }))
  const moin: MoinAccount[] = t.moin.map((m) => ({
    id: m.id, klCode: m.klCode, code: m.code, name: m.name,
    nature: NATURE_FROM_API[m.nature] ?? 'both', statement: m.statement as StatementId,
    ...(m.temp ? { temp: TEMP_FROM_API[m.temp] ?? 'profit-loss' } : {}),
  }))
  const moin2: Moin2Account[] = t.moin2.map((m) => ({ id: m.id, moinCode: m.moinCode, code: m.code, name: m.name }))
  const tafsili: TafsiliAccount[] = t.tafsili.map((x) => ({
    id: x.id, moinCode: x.moinCode, code: x.code, name: x.name, kind: KIND_FROM_API[x.kind] ?? 'general',
  }))
  return { groups, kl, moin, moin2, tafsili }
}

export async function createGroup(companyId: string, name: string): Promise<{ id: string }> {
  return api.codingCreate('groups', companyId, { name })
}
export async function updateGroup(companyId: string, id: string, name: string): Promise<void> {
  return api.codingUpdate('groups', companyId, id, { name })
}
export async function deleteGroup(companyId: string, id: string): Promise<void> {
  return api.codingDelete('groups', companyId, id)
}

export async function createKl(companyId: string, i: { groupId: string; code: string; name: string; nature: AccountNature; statement: StatementId }): Promise<{ id: string }> {
  return api.codingCreate('kl', companyId, { groupId: i.groupId, code: i.code, name: i.name, nature: NATURE_TO_API[i.nature], statement: i.statement })
}
export async function updateKl(companyId: string, id: string, p: { groupId?: string; code?: string; name?: string; nature?: AccountNature; statement?: StatementId }): Promise<void> {
  return api.codingUpdate('kl', companyId, id, {
    ...(p.code !== undefined ? { code: p.code } : {}),
    ...(p.name !== undefined ? { name: p.name } : {}),
    ...(p.nature !== undefined ? { nature: NATURE_TO_API[p.nature] } : {}),
    ...(p.statement !== undefined ? { statement: p.statement } : {}),
    ...(p.groupId !== undefined ? { groupId: p.groupId } : {}),
  })
}
export async function deleteKl(companyId: string, id: string): Promise<void> {
  return api.codingDelete('kl', companyId, id)
}

export async function createMoin(companyId: string, i: { klCode: string; code: string; name: string; nature: AccountNature; statement: StatementId; temp?: TempKind }): Promise<{ id: string }> {
  return api.codingCreate('moin', companyId, {
    klCode: i.klCode, code: i.code, name: i.name, nature: NATURE_TO_API[i.nature], statement: i.statement,
    ...(i.temp ? { temp: TEMP_TO_API[i.temp] } : { temp: null }),
  })
}
export async function updateMoin(companyId: string, id: string, p: { klCode?: string; code?: string; name?: string; nature?: AccountNature; statement?: StatementId; temp?: TempKind | null }): Promise<void> {
  return api.codingUpdate('moin', companyId, id, {
    ...(p.code !== undefined ? { code: p.code } : {}),
    ...(p.name !== undefined ? { name: p.name } : {}),
    ...(p.nature !== undefined ? { nature: NATURE_TO_API[p.nature] } : {}),
    ...(p.statement !== undefined ? { statement: p.statement } : {}),
    ...(p.temp !== undefined ? { temp: p.temp === null ? null : TEMP_TO_API[p.temp] } : {}),
    ...(p.klCode !== undefined ? { klCode: p.klCode } : {}),
  })
}
export async function deleteMoin(companyId: string, id: string): Promise<void> {
  return api.codingDelete('moin', companyId, id)
}

export async function createMoin2(companyId: string, i: { moinCode: string; code: string; name: string }): Promise<{ id: string }> {
  return api.codingCreate('moin2', companyId, { moinCode: i.moinCode, code: i.code, name: i.name })
}
export async function updateMoin2(companyId: string, id: string, p: { code?: string; name?: string }): Promise<void> {
  return api.codingUpdate('moin2', companyId, id, { ...(p.code !== undefined ? { code: p.code } : {}), ...(p.name !== undefined ? { name: p.name } : {}) })
}
export async function deleteMoin2(companyId: string, id: string): Promise<void> {
  return api.codingDelete('moin2', companyId, id)
}

export async function createTafsili(companyId: string, i: { moinCode: string; code: string; name: string; kind: TafsiliKind }): Promise<{ id: string }> {
  return api.codingCreate('tafsili', companyId, { moinCode: i.moinCode, code: i.code, name: i.name, kind: KIND_TO_API[i.kind] })
}
export async function updateTafsili(companyId: string, id: string, p: { code?: string; name?: string; kind?: TafsiliKind }): Promise<void> {
  return api.codingUpdate('tafsili', companyId, id, {
    ...(p.code !== undefined ? { code: p.code } : {}),
    ...(p.name !== undefined ? { name: p.name } : {}),
    ...(p.kind !== undefined ? { kind: KIND_TO_API[p.kind] } : {}),
  })
}
export async function deleteTafsili(companyId: string, id: string): Promise<void> {
  return api.codingDelete('tafsili', companyId, id)
}

/** تنظیم ماهیت حساب در کدینگ + لاگ سرور (بخش ۷.۵) */
export async function setAccountNatureOnServer(companyId: string, code: string, nature: AccountNature): Promise<void> {
  return api.codingSetNature(companyId, code, NATURE_TO_API[nature])
}
