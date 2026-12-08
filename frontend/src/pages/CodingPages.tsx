// حسابدار همیار ERP — صفحات کدینگ یونیک چهارسطحی (فاز ۴-الف — دستور صاحب برنامه ۱۴۰۵/۰۹/۱۶)
// ناوبری drill-down از سایدبار: گروه‌ها (بدون کد) → حساب کل (کد ۲ رقمی) → حساب معین (کد ۶ رقمی مستقل)
// → معین۲ (کد ۷ رقمی) یا تفصیلی (کد ۹ رقمی). هر سطح با دکمه‌های تعیین‌شده افزودن/ویرایش/حذف دارد؛
// کلیک روی حسابی که زیرشاخه ندارد پیام «این حساب فاقد زیرشاخه است» می‌دهد (دستور صاحب برنامه).
// هر تغییر در لاگ ممیزی ثبت می‌شود و ماهیت/محل صورت مالی در همین صفحات تنظیم می‌شود.
import { useEffect, useMemo, useState } from 'react'
import { DataGrid, type GridColumn } from '../components/data-grid/DataGrid'
import { createGridSource } from '../components/data-grid/gridQueryAdapter'
import { useDomainStore, type KlInput, type MoinInput, type TafsiliInput } from '../lib/domain/store'
import { useSessionStore } from '../store/session'
import { PageFrame } from '../app/Workspace'
import { Button } from '../components/ui/Button'
import { Input } from '../components/ui/Input'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'
import { Modal } from '../components/ui/Modal'
import {
  STATEMENTS,
  statementLabel,
  TAFSILI_KIND_LABEL,
  klOfGroup,
  moinOfKl,
  moin2OfMoin,
  tafsiliOfMoin,
  klHasMoin,
  type AccountNature,
  type StatementId,
  type TempKind,
  type TafsiliKind,
  type KlAccount,
  type MoinAccount,
  type Moin2Account,
  type TafsiliAccount,
  type GroupDef,
} from '../lib/coding/coding'
import { effectiveNature } from '../lib/domain/warnings'
import { toFaDigits } from '../lib/digits'
import type { GridRowAction } from '../lib/gridquery/types'

// ---------- گزینه‌های مشترک ----------
const NATURE_OPTIONS: { value: AccountNature; label: string }[] = [
  { value: 'debit', label: 'بدهکار' },
  { value: 'credit', label: 'بستانکار' },
  { value: 'both', label: 'هر دو (ماهیت مرکب)' },
]

const STATEMENT_OPTIONS: { value: StatementId; label: string }[] = STATEMENTS.map((s) => ({
  value: s.id,
  label: `${s.statement} — ${s.label}`,
}))

const TEMP_OPTIONS: { value: TempKind | ''; label: string }[] = [
  { value: '', label: 'دائمی — بسته نمی‌شود' },
  { value: 'profit-loss', label: 'موقت — بستن به خلاصه سود و زیان دوره' },
  { value: 'cogs', label: 'موقت — بستن به بهای تمام‌شده کالای فروش‌رفته' },
]

const TAFSILI_KIND_OPTIONS: { value: TafsiliKind; label: string }[] = (
  Object.keys(TAFSILI_KIND_LABEL) as TafsiliKind[]
).map((k) => ({ value: k, label: TAFSILI_KIND_LABEL[k] }))

function ModalFooter({ onCancel }: { onCancel: () => void }) {
  return (
    <>
      <Button variant="ghost" onClick={onCancel}>
        انصراف
      </Button>
      <Button variant="primary" type="submit">
        ذخیره
      </Button>
    </>
  )
}

/** برچسب عملیات سطر کدینگ — مستقل از GridRowAction سند */
function ActionButtons(props: {
  onDrill?: () => void
  drillLabel?: string
  onEdit: () => void
  onDelete: () => void
}) {
  return (
    <span className="hd-row-actions">
      {props.onDrill && (
        <Button variant="ghost" size="sm" onClick={props.onDrill}>
          {props.drillLabel ?? 'زیرشاخه‌ها'}
        </Button>
      )}
      <Button variant="ghost" size="sm" onClick={props.onEdit}>
        ویرایش
      </Button>
      <Button variant="ghost" size="sm" onClick={props.onDelete}>
        حذف
      </Button>
    </span>
  )
}

function useCodingPage() {
  const coding = useDomainStore((s) => s.coding)
  const nav = useDomainStore((s) => s.codingNav)
  const openCoding = useDomainStore((s) => s.openCoding)
  const overrides = useDomainStore((s) => s.accountNatureOverrides)
  const setAccountNature = useDomainStore((s) => s.setAccountNature)
  const version = useDomainStore((s) => s.version)
  const pushToast = useSessionStore((s) => s.pushToast)
  const navigate = useSessionStore((s) => s.navigate)
  // فاز ۴-ب مرحله ۴: با پیکربندی VITE_API_BASE، درخت کدینگ واقعی از endpoint + PostgreSQL بارگذاری
  // می‌شود و هر خطای سرور (قالب یکنواخت {code,message,traceId} — بند ۴۰) به‌صورت توست فارسی نمایش می‌یابد.
  const ensureCodingLoaded = useDomainStore((s) => s.ensureCodingLoaded)
  const lastServerError = useDomainStore((s) => s.lastServerError)
  useEffect(() => {
    void ensureCodingLoaded()
  }, [ensureCodingLoaded])
  useEffect(() => {
    if (lastServerError) pushToast({ type: 'danger', title: 'خطای سرور کدینگ', message: lastServerError })
  }, [lastServerError, pushToast])
  return { coding, nav, openCoding, overrides, setAccountNature, version, pushToast, navigate }
}

type OpResultLike = { ok: boolean; message?: string; reason?: string }

function useRunOp() {
  const pushToast = useSessionStore((s) => s.pushToast)
  return (op: OpResultLike, okTitle: string) => {
    if (op.ok) pushToast({ type: 'success', title: okTitle, message: op.message })
    else pushToast({ type: 'danger', title: 'انجام نشد', message: op.reason })
  }
}

// ---------- حالت ویرایشگرها ----------
interface KlEditorState {
  mode: 'add' | 'edit'
  id?: string
  groupId: string
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
}

interface MoinEditorState {
  mode: 'add' | 'edit'
  id?: string
  klCode: string
  code: string
  name: string
  nature: AccountNature
  statement: StatementId
  temp: TempKind | ''
}

interface Moin2EditorState {
  mode: 'add' | 'edit'
  id?: string
  moinCode: string
  code: string
  name: string
}

interface TafsiliEditorState {
  mode: 'add' | 'edit'
  id?: string
  moinCode: string
  code: string
  name: string
  kind: TafsiliKind
}

// ---------- صفحه گروه‌ها (نقطه ورود کدینگ — گروه کد ندارد) ----------
interface GroupRow {
  id: string
  name: string
  klCount: number
  actions: GridRowAction[]
}

export function CodingGroupsPage() {
  const { coding, version } = useCodingPage()
  const openCoding = useDomainStore((s) => s.openCoding)
  const addGroup = useDomainStore((s) => s.addGroup)
  const updateGroup = useDomainStore((s) => s.updateGroup)
  const deleteGroup = useDomainStore((s) => s.deleteGroup)
  const navigate = useSessionStore((s) => s.navigate)
  const runOp = useRunOp()
  const [editor, setEditor] = useState<{ mode: 'add' | 'edit'; id?: string; name: string } | null>(null)

  const rows = useMemo<GroupRow[]>(
    () =>
      coding.groups.map((g) => ({
        id: g.id,
        name: g.name,
        klCount: klOfGroup(coding, g.id).length,
        actions: [],
      })),
    [coding],
  )
  const fetchGrid = useMemo(() => createGridSource<GroupRow>(rows, { searchField: 'name' }), [rows])

  const drill = (row: GroupRow) => {
    openCoding({ groupId: row.id, klCode: null, moinCode: null })
    navigate('coding-kl')
  }

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editor) return
    const op = editor.mode === 'add' ? addGroup(editor.name) : updateGroup(editor.id!, editor.name)
    runOp(op, 'ثبت گروه')
    if (op.ok) setEditor(null)
  }

  const columns: GridColumn<GroupRow>[] = [
    { id: 'name', label: 'نام گروه', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'klCount',
      label: 'تعداد حساب کل',
      widthPx: 140,
      numeric: true,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{toFaDigits(r.klCount)}</bdi>,
      csvValue: (r) => String(r.klCount),
    },
    {
      id: 'ops',
      label: 'عملیات',
      widthPx: 250,
      sortable: false,
      render: (r) => (
        <ActionButtons
          drillLabel="حساب‌های کل"
          onDrill={() => drill(r)}
          onEdit={() => setEditor({ mode: 'edit', id: r.id, name: r.name })}
          onDelete={() => runOp(deleteGroup(r.id), 'حذف گروه')}
        />
      ),
    },
  ]

  return (
    <PageFrame
      moduleLabel="کدینگ حساب‌ها"
      title="کدینگ حساب‌ها و سرفصل‌ها — گروه‌ها"
      contentLabel="گروه‌های کدینگ حساب‌ها — داده نمونه"
      actions={
        <Button variant="primary" onClick={() => setEditor({ mode: 'add', name: '' })}>
          افزودن گروه
        </Button>
      }
      toolbar={
        <span className="hd-toolbar__note">
          استاندارد کدینگ یونیک (اصلاحیه صاحب برنامه): گروه بدون کد ← حساب کل با کد ۲ رقمی ← حساب معین با کد ۶ رقمی
          «مستقل» ← معین۲ با کد ۷ رقمی یا تفصیلی با کد ۹ رقمی. برای دیدن حساب‌های کل هر گروه، دکمه «حساب‌های کل» همان
          سطر را بزنید.
        </span>
      }
    >
      <DataGrid<GroupRow>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-groups"
        ariaLabel="گروه‌های کدینگ حساب‌ها"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="گروهی ثبت نشده است"
        emptyHint="با دکمه «افزودن گروه» اولین گروه کدینگ را ثبت کنید."
      />
      <p className="hd-page-footnote hd-no-print">
        گروه سطح یکم کدینگ است و طبق استاندارد کد ندارد؛ هر تغییر گروه در لاگ تغییرات ثبت می‌شود.
      </p>

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === 'add' ? 'افزودن گروه حساب' : 'ویرایش نام گروه حساب'}
        footer={<ModalFooter onCancel={() => setEditor(null)} />}
      >
        <form onSubmit={save}>
          <Input
            label="نام گروه"
            aria-label="نام گروه"
            value={editor?.name ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
        </form>
      </Modal>
    </PageFrame>
  )
}

// ---------- صفحه حساب‌های کل (کد ۲ رقمی یونیک) ----------
interface KlRow extends KlAccount {
  actions: GridRowAction[]
  hasKids: boolean
  moinCount: number
}

export function CodingKlPage() {
  const { coding, nav, openCoding, overrides, setAccountNature, version, navigate } = useCodingPage()
  const addKl = useDomainStore((s) => s.addKl)
  const updateKl = useDomainStore((s) => s.updateKl)
  const deleteKl = useDomainStore((s) => s.deleteKl)
  const addMoin = useDomainStore((s) => s.addMoin)
  const runOp = useRunOp()
  const group = coding.groups.find((g) => g.id === nav.groupId)
  const [editor, setEditor] = useState<KlEditorState | null>(null)
  const [moinEditor, setMoinEditor] = useState<MoinEditorState | null>(null)

  const rows = useMemo<KlRow[]>(
    () =>
      (nav.groupId ? klOfGroup(coding, nav.groupId) : coding.kl).map((k) => ({
        ...k,
        actions: [],
        hasKids: klHasMoin(coding, k.code),
        moinCount: moinOfKl(coding, k.code).length,
      })),
    [coding, nav.groupId],
  )
  const fetchGrid = useMemo(() => createGridSource<KlRow>(rows, { searchField: 'name' }), [rows])

  const drill = (row: KlRow) => {
    if (row.hasKids) {
      openCoding({ groupId: row.groupId, klCode: row.code, moinCode: null })
      navigate('coding-moin')
    } else {
      runOp({ ok: false, reason: `حساب کل «${row.code} ${row.name}» فاقد زیرشاخه (معین) است` }, 'زیرشاخه')
    }
  }

  const saveKl = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editor) return
    const input: KlInput = { groupId: editor.groupId, code: editor.code, name: editor.name, nature: editor.nature, statement: editor.statement }
    const op = editor.mode === 'add' ? addKl(input) : updateKl(editor.id!, input)
    runOp(op, 'ثبت حساب کل')
    if (op.ok) setEditor(null)
  }

  const saveMoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!moinEditor) return
    const input: MoinInput = {
      klCode: moinEditor.klCode,
      code: moinEditor.code,
      name: moinEditor.name,
      nature: moinEditor.nature,
      statement: moinEditor.statement,
      temp: moinEditor.temp === '' ? null : moinEditor.temp,
    }
    const op = moinEditor.mode === 'add' ? addMoin(input) : { ok: false as const, reason: 'ویرایش معین از صفحه معین انجام می‌شود' }
    runOp(op, 'ثبت حساب معین')
    if (op.ok) setMoinEditor(null)
  }

  const columns: GridColumn<KlRow>[] = [
    {
      id: 'code',
      label: 'کد کل (۲ رقم)',
      widthPx: 130,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.code}</bdi>,
      csvValue: (r) => r.code,
    },
    { id: 'name', label: 'نام حساب کل', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'nature',
      label: 'ماهیت حساب (قابل تنظیم)',
      widthPx: 220,
      sortable: false,
      render: (r) => (
        <Select
          aria-label={`ماهیت حساب کل ${r.code} ${r.name}`}
          value={effectiveNature(coding, r.code, overrides)}
          options={NATURE_OPTIONS}
          onChange={(e) => setAccountNature(r.code, e.target.value as AccountNature)}
        />
      ),
    },
    {
      id: 'statement',
      label: 'محل صورت مالی',
      widthPx: 240,
      sortable: true,
      filterable: true,
      filterType: 'text',
      render: (r) => statementLabel(r.statement),
    },
    {
      id: 'moinCount',
      label: 'زیرشاخه (معین)',
      widthPx: 150,
      sortable: true,
      render: (r) => (
        <Badge tone={r.hasKids ? 'success' : 'muted'} dot={r.hasKids}>
          {r.hasKids ? `${toFaDigits(r.moinCount)} معین` : 'فاقد زیرشاخه'}
        </Badge>
      ),
      csvValue: (r) => String(r.moinCount),
    },
    {
      id: 'ops',
      label: 'عملیات',
      widthPx: 250,
      sortable: false,
      render: (r) => (
        <ActionButtons
          drillLabel="معین‌ها"
          onDrill={() => drill(r)}
          onEdit={() =>
            setEditor({ mode: 'edit', id: r.id, groupId: r.groupId, code: r.code, name: r.name, nature: r.nature, statement: r.statement })
          }
          onDelete={() => runOp(deleteKl(r.code), 'حذف حساب کل')}
        />
      ),
    },
  ]

  return (
    <PageFrame
      moduleLabel={group ? `کدینگ حساب‌ها — گروه ${group.name}` : 'کدینگ حساب‌ها'}
      title="حساب‌های کل گروه"
      contentLabel="حساب‌های کل گروه کدینگ — داده نمونه"
      actions={
        <>
          <Button
            variant="primary"
            onClick={() =>
              setEditor({
                mode: 'add',
                groupId: nav.groupId ?? coding.groups[0]?.id ?? '',
                code: '',
                name: '',
                nature: 'debit',
                statement: 'bs-cash',
              })
            }
          >
            افزودن حساب کل
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              setMoinEditor({
                mode: 'add',
                klCode: rows[0]?.code ?? coding.kl[0]?.code ?? '',
                code: '',
                name: '',
                nature: 'debit',
                statement: 'bs-cash',
                temp: '',
              })
            }
          >
            افزودن حساب معین
          </Button>
        </>
      }
      toolbar={
        <>
          <Button variant="ghost" size="sm" onClick={() => navigate('coding-groups')}>
            → بازگشت به گروه‌ها
          </Button>
          <span className="hd-toolbar__note">
            کد حساب کل ۲ رقم و در سطح کل یونیک است؛ ماهیت و محل نمایش در صورت‌های مالی (صورت وضعیت مالی / صورت سود و
            زیان) در همین صفحه تنظیم می‌شود. کلیک روی «معین‌ها» برای حساب کلِ بدون زیرشاخه پیام «فاقد زیرشاخه» می‌دهد؛
            برای ساخت نخستین معین از دکمه «افزودن حساب معین» استفاده کنید.
          </span>
        </>
      }
    >
      <DataGrid<KlRow>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-kl"
        ariaLabel="حساب‌های کل گروه"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="حساب کل ثبت نشده است"
        emptyHint="با دکمه «افزودن حساب کل» اولین حساب کل ۲ رقمی این گروه را ثبت کنید."
      />

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === 'add' ? 'افزودن حساب کل' : 'ویرایش حساب کل'}
        footer={<ModalFooter onCancel={() => setEditor(null)} />}
      >
        <form onSubmit={saveKl}>
          <Select
            label="گروه حساب"
            aria-label="گروه حساب"
            value={editor?.groupId ?? ''}
            options={coding.groups.map((g) => ({ value: g.id, label: g.name }))}
            onChange={(e) => setEditor((s) => (s ? { ...s, groupId: e.target.value } : s))}
          />
          <Input
            label="کد حساب کل (۲ رقم — یونیک)"
            aria-label="کد حساب کل"
            value={editor?.code ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب کل"
            aria-label="نام حساب کل"
            value={editor?.name ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
          <Select
            label="ماهیت حساب"
            aria-label="ماهیت حساب"
            value={editor?.nature ?? 'debit'}
            options={NATURE_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, nature: e.target.value as AccountNature } : s))}
          />
          <Select
            label="محل نمایش در صورت‌های مالی"
            aria-label="محل نمایش در صورت‌های مالی"
            value={editor?.statement ?? 'bs-cash'}
            options={STATEMENT_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, statement: e.target.value as StatementId } : s))}
          />
        </form>
      </Modal>

      <Modal
        open={moinEditor !== null}
        onClose={() => setMoinEditor(null)}
        title="افزودن حساب معین (کد ۶ رقمی مستقل)"
        footer={<ModalFooter onCancel={() => setMoinEditor(null)} />}
      >
        <form onSubmit={saveMoin}>
          <Select
            label="حساب کل والد"
            aria-label="حساب کل والد معین"
            value={moinEditor?.klCode ?? ''}
            options={coding.kl.map((k) => {
              const grp = coding.groups.find((g) => g.id === k.groupId)
              return { value: k.code, label: `${grp?.name ?? ''} — ${k.code} ${k.name}` }
            })}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, klCode: e.target.value } : s))}
          />
          <Input
            label="کد حساب معین (۶ رقم مستقل — یونیک در کل سطح معین)"
            aria-label="کد حساب معین"
            value={moinEditor?.code ?? ''}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب معین"
            aria-label="نام حساب معین"
            value={moinEditor?.name ?? ''}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
          <Select
            label="ماهیت حساب"
            aria-label="ماهیت حساب معین"
            value={moinEditor?.nature ?? 'debit'}
            options={NATURE_OPTIONS}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, nature: e.target.value as AccountNature } : s))}
          />
          <Select
            label="محل نمایش در صورت‌های مالی"
            aria-label="محل نمایش در صورت‌های مالی معین"
            value={moinEditor?.statement ?? 'bs-cash'}
            options={STATEMENT_OPTIONS}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, statement: e.target.value as StatementId } : s))}
          />
          <Select
            label="عضویت در گروه حساب‌های موقت"
            aria-label="عضویت در گروه حساب‌های موقت"
            value={moinEditor?.temp ?? ''}
            options={TEMP_OPTIONS}
            onChange={(e) => setMoinEditor((s) => (s ? { ...s, temp: e.target.value as TempKind | '' } : s))}
          />
        </form>
      </Modal>
    </PageFrame>
  )
}

// ---------- صفحه حساب‌های معین (کد ۶ رقمی مستقل یونیک) ----------
interface MoinRow extends MoinAccount {
  actions: GridRowAction[]
  hasMoin2: boolean
  hasTafsili: boolean
}

export function CodingMoinPage() {
  const { coding, nav, openCoding, overrides, setAccountNature, version, navigate } = useCodingPage()
  const addMoin = useDomainStore((s) => s.addMoin)
  const updateMoin = useDomainStore((s) => s.updateMoin)
  const deleteMoin = useDomainStore((s) => s.deleteMoin)
  const addMoin2 = useDomainStore((s) => s.addMoin2)
  const addTafsili = useDomainStore((s) => s.addTafsili)
  const runOp = useRunOp()
  const kl = coding.kl.find((k) => k.code === nav.klCode)
  const group = kl ? coding.groups.find((g) => g.id === kl.groupId) : undefined
  const [editor, setEditor] = useState<MoinEditorState | null>(null)
  const [moin2Editor, setMoin2Editor] = useState<Moin2EditorState | null>(null)
  const [tafEditor, setTafEditor] = useState<TafsiliEditorState | null>(null)

  const rows = useMemo<MoinRow[]>(
    () =>
      (nav.klCode ? moinOfKl(coding, nav.klCode) : coding.moin).map((m) => ({
        ...m,
        actions: [],
        hasMoin2: moin2OfMoin(coding, m.code).length > 0,
        hasTafsili: tafsiliOfMoin(coding, m.code).length > 0,
      })),
    [coding, nav.klCode],
  )
  const fetchGrid = useMemo(() => createGridSource<MoinRow>(rows, { searchField: 'name' }), [rows])

  const drill = (row: MoinRow) => {
    if (row.hasMoin2 || row.hasTafsili) {
      openCoding({ klCode: row.klCode, moinCode: row.code })
      navigate(row.hasMoin2 ? 'coding-moin2' : 'coding-tafsili')
    } else {
      runOp(
        { ok: false, reason: `حساب معین «${row.code} ${row.name}» فاقد زیرشاخه (معین۲ یا تفصیلی) است — با دکمه‌های «افزودن معین۲» یا «افزودن تفصیلی» زیرشاخه بسازید` },
        'زیرشاخه',
      )
    }
  }

  const saveMoin = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editor) return
    const input: MoinInput = {
      klCode: editor.klCode,
      code: editor.code,
      name: editor.name,
      nature: editor.nature,
      statement: editor.statement,
      temp: editor.temp === '' ? null : editor.temp,
    }
    const op = editor.mode === 'add' ? addMoin(input) : updateMoin(editor.id!, input)
    runOp(op, 'ثبت حساب معین')
    if (op.ok) setEditor(null)
  }

  const saveMoin2 = (e: React.FormEvent) => {
    e.preventDefault()
    if (!moin2Editor) return
    const op = addMoin2({ moinCode: moin2Editor.moinCode, code: moin2Editor.code, name: moin2Editor.name })
    runOp(op, 'ثبت حساب معین ۲')
    if (op.ok) setMoin2Editor(null)
  }

  const saveTaf = (e: React.FormEvent) => {
    e.preventDefault()
    if (!tafEditor) return
    const op = addTafsili({ moinCode: tafEditor.moinCode, code: tafEditor.code, name: tafEditor.name, kind: tafEditor.kind })
    runOp(op, 'ثبت حساب تفصیلی')
    if (op.ok) setTafEditor(null)
  }

  const moinOptions = (nav.klCode ? moinOfKl(coding, nav.klCode) : coding.moin).map((m) => ({
    value: m.code,
    label: `${m.code} ${m.name}`,
  }))

  const columns: GridColumn<MoinRow>[] = [
    {
      id: 'code',
      label: 'کد معین (۶ رقم مستقل)',
      widthPx: 170,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.code}</bdi>,
      csvValue: (r) => r.code,
    },
    { id: 'name', label: 'نام حساب معین', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'klCode',
      label: 'کد کل والد',
      widthPx: 120,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.klCode}</bdi>,
      csvValue: (r) => r.klCode,
    },
    {
      id: 'nature',
      label: 'ماهیت حساب (قابل تنظیم)',
      widthPx: 220,
      sortable: false,
      render: (r) => (
        <Select
          aria-label={`ماهیت حساب معین ${r.code} ${r.name}`}
          value={effectiveNature(coding, r.code, overrides)}
          options={NATURE_OPTIONS}
          onChange={(e) => setAccountNature(r.code, e.target.value as AccountNature)}
        />
      ),
    },
    {
      id: 'statement',
      label: 'محل صورت مالی',
      widthPx: 220,
      sortable: true,
      render: (r) => statementLabel(r.statement),
    },
    {
      id: 'temp',
      label: 'نوع حساب',
      widthPx: 200,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: [
        { value: 'موقت', label: 'موقت' },
        { value: 'دائمی', label: 'دائمی' },
      ],
      render: (r) =>
        r.temp ? (
          <Badge tone="warning" dot>
            موقت — {r.temp === 'cogs' ? 'بهای تمام‌شده' : 'سود و زیان'}
          </Badge>
        ) : (
          <Badge tone="muted">دائمی</Badge>
        ),
    },
    {
      id: 'kids',
      label: 'زیرشاخه',
      widthPx: 150,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: [
        { value: 'معین۲', label: 'معین۲' },
        { value: 'تفصیلی', label: 'تفصیلی' },
        { value: 'فاقد زیرشاخه', label: 'فاقد زیرشاخه' },
      ],
      render: (r) => (
        <Badge tone={r.hasMoin2 || r.hasTafsili ? 'success' : 'muted'} dot={r.hasMoin2 || r.hasTafsili}>
          {r.hasMoin2 ? 'معین۲' : r.hasTafsili ? 'تفصیلی' : 'فاقد زیرشاخه'}
        </Badge>
      ),
    },
    {
      id: 'ops',
      label: 'عملیات',
      widthPx: 250,
      sortable: false,
      render: (r) => (
        <ActionButtons
          drillLabel="زیرشاخه‌ها"
          onDrill={() => drill(r)}
          onEdit={() =>
            setEditor({
              mode: 'edit',
              id: r.id,
              klCode: r.klCode,
              code: r.code,
              name: r.name,
              nature: r.nature,
              statement: r.statement,
              temp: r.temp ?? '',
            })
          }
          onDelete={() => runOp(deleteMoin(r.code), 'حذف حساب معین')}
        />
      ),
    },
  ]

  return (
    <PageFrame
      moduleLabel={kl ? `کدینگ حساب‌ها — کل ${kl.code} ${kl.name}${group ? ` (${group.name})` : ''}` : 'کدینگ حساب‌ها'}
      title="حساب‌های معین"
      contentLabel="حساب‌های معین کل کدینگ — داده نمونه"
      actions={
        <>
          <Button
            variant="primary"
            onClick={() =>
              setEditor({
                mode: 'add',
                klCode: nav.klCode ?? coding.kl[0]?.code ?? '',
                code: '',
                name: '',
                nature: 'debit',
                statement: 'bs-cash',
                temp: '',
              })
            }
          >
            افزودن حساب معین
          </Button>
          <Button
            variant="secondary"
            onClick={() => setMoin2Editor({ mode: 'add', moinCode: rows[0]?.code ?? coding.moin[0]?.code ?? '', code: '', name: '' })}
          >
            افزودن معین۲
          </Button>
          <Button
            variant="secondary"
            onClick={() =>
              setTafEditor({ mode: 'add', moinCode: rows[0]?.code ?? coding.moin[0]?.code ?? '', code: '', name: '', kind: 'persons' })
            }
          >
            افزودن تفصیلی
          </Button>
        </>
      }
      toolbar={
        <>
          <Button variant="ghost" size="sm" onClick={() => navigate('coding-kl')}>
            → بازگشت به حساب‌های کل
          </Button>
          <span className="hd-toolbar__note">
            کد حساب معین ۶ رقم و «مستقل» است (اصلاحیه صاحب برنامه ۱۴۰۵/۰۹/۱۶): یونیک بودن در کل سطح معین کنترل می‌شود و
            هیچ الزامی به آغاز با کد کل یا هم‌پیوندی با آن ندارد. حساب معینِ دارای فرزند قابل ثبت مستقیم در سند نیست و
            از میان معین۲ یا تفصیلی ثبت می‌شود؛ حساب موقت هنگام ثبت سند بستن حساب‌های موقت به‌طور خودکار بسته می‌شود.
          </span>
        </>
      }
    >
      <DataGrid<MoinRow>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-moin"
        ariaLabel="حساب‌های معین"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="حساب معین ثبت نشده است"
        emptyHint="با دکمه «افزودن حساب معین» نخستین معین ۶ رقمیِ مستقل این کل را ثبت کنید."
      />

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === 'add' ? 'افزودن حساب معین' : 'ویرایش حساب معین'}
        footer={<ModalFooter onCancel={() => setEditor(null)} />}
      >
        <form onSubmit={saveMoin}>
          <Select
            label="حساب کل والد"
            aria-label="حساب کل والد معین"
            value={editor?.klCode ?? ''}
            options={coding.kl.map((k) => {
              const grp = coding.groups.find((g) => g.id === k.groupId)
              return { value: k.code, label: `${grp?.name ?? ''} — ${k.code} ${k.name}` }
            })}
            onChange={(e) => setEditor((s) => (s ? { ...s, klCode: e.target.value } : s))}
          />
          <Input
            label="کد حساب معین (۶ رقم مستقل — یونیک در کل سطح معین)"
            aria-label="کد حساب معین"
            value={editor?.code ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب معین"
            aria-label="نام حساب معین"
            value={editor?.name ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
          <Select
            label="ماهیت حساب"
            aria-label="ماهیت حساب معین"
            value={editor?.nature ?? 'debit'}
            options={NATURE_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, nature: e.target.value as AccountNature } : s))}
          />
          <Select
            label="محل نمایش در صورت‌های مالی"
            aria-label="محل نمایش در صورت‌های مالی معین"
            value={editor?.statement ?? 'bs-cash'}
            options={STATEMENT_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, statement: e.target.value as StatementId } : s))}
          />
          <Select
            label="عضویت در گروه حساب‌های موقت"
            aria-label="عضویت در گروه حساب‌های موقت"
            value={editor?.temp ?? ''}
            options={TEMP_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, temp: e.target.value as TempKind | '' } : s))}
          />
        </form>
      </Modal>

      <Modal
        open={moin2Editor !== null}
        onClose={() => setMoin2Editor(null)}
        title="افزودن حساب معین ۲ (کد ۷ رقمی)"
        footer={<ModalFooter onCancel={() => setMoin2Editor(null)} />}
      >
        <form onSubmit={saveMoin2}>
          <Select
            label="حساب معین والد"
            aria-label="حساب معین والد معین۲"
            value={moin2Editor?.moinCode ?? ''}
            options={moinOptions}
            onChange={(e) => setMoin2Editor((s) => (s ? { ...s, moinCode: e.target.value } : s))}
          />
          <Input
            label="کد حساب معین ۲ (۷ رقم — یونیک)"
            aria-label="کد حساب معین ۲"
            value={moin2Editor?.code ?? ''}
            onChange={(e) => setMoin2Editor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب معین ۲"
            aria-label="نام حساب معین ۲"
            value={moin2Editor?.name ?? ''}
            onChange={(e) => setMoin2Editor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
        </form>
      </Modal>

      <Modal
        open={tafEditor !== null}
        onClose={() => setTafEditor(null)}
        title="افزودن حساب تفصیلی (کد ۹ رقمی)"
        footer={<ModalFooter onCancel={() => setTafEditor(null)} />}
      >
        <form onSubmit={saveTaf}>
          <Select
            label="حساب معین والد"
            aria-label="حساب معین والد تفصیلی"
            value={tafEditor?.moinCode ?? ''}
            options={moinOptions}
            onChange={(e) => setTafEditor((s) => (s ? { ...s, moinCode: e.target.value } : s))}
          />
          <Input
            label="کد حساب تفصیلی (۹ رقم — یونیک)"
            aria-label="کد حساب تفصیلی"
            value={tafEditor?.code ?? ''}
            onChange={(e) => setTafEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب تفصیلی"
            aria-label="نام حساب تفصیلی"
            value={tafEditor?.name ?? ''}
            onChange={(e) => setTafEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
          <Select
            label="نوع تفصیلی شناور"
            aria-label="نوع تفصیلی شناور"
            value={tafEditor?.kind ?? 'persons'}
            options={TAFSILI_KIND_OPTIONS}
            onChange={(e) => setTafEditor((s) => (s ? { ...s, kind: e.target.value as TafsiliKind } : s))}
          />
        </form>
      </Modal>
    </PageFrame>
  )
}

// ---------- صفحه حساب‌های معین ۲ (کد ۷ رقمی یونیک) ----------
interface Moin2Row extends Moin2Account {
  actions: GridRowAction[]
}

export function CodingMoin2Page() {
  const { coding, nav, version, navigate } = useCodingPage()
  const addMoin2 = useDomainStore((s) => s.addMoin2)
  const updateMoin2 = useDomainStore((s) => s.updateMoin2)
  const deleteMoin2 = useDomainStore((s) => s.deleteMoin2)
  const runOp = useRunOp()
  const effMoinCode = nav.moinCode ?? coding.moin2[0]?.moinCode ?? null
  const moin = coding.moin.find((m) => m.code === effMoinCode)
  const [editor, setEditor] = useState<Moin2EditorState | null>(null)

  const rows = useMemo<Moin2Row[]>(
    () => coding.moin2.filter((m2) => m2.moinCode === effMoinCode).map((m2) => ({ ...m2, actions: [] })),
    [coding, effMoinCode],
  )
  const fetchGrid = useMemo(() => createGridSource<Moin2Row>(rows, { searchField: 'name' }), [rows])

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editor || !moin) return
    const op =
      editor.mode === 'add'
        ? addMoin2({ moinCode: moin.code, code: editor.code, name: editor.name })
        : updateMoin2(editor.id!, { code: editor.code, name: editor.name })
    runOp(op, 'ثبت حساب معین ۲')
    if (op.ok) setEditor(null)
  }

  const columns: GridColumn<Moin2Row>[] = [
    {
      id: 'code',
      label: 'کد معین۲ (۷ رقم)',
      widthPx: 150,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.code}</bdi>,
      csvValue: (r) => r.code,
    },
    { id: 'name', label: 'نام حساب معین ۲', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'ops',
      label: 'عملیات',
      widthPx: 190,
      sortable: false,
      render: (r) => (
        <span className="hd-row-actions">
          <Button variant="ghost" size="sm" onClick={() => setEditor({ mode: 'edit', id: r.id, moinCode: r.moinCode, code: r.code, name: r.name })}>
            ویرایش
          </Button>
          <Button variant="ghost" size="sm" onClick={() => runOp(deleteMoin2(r.code), 'حذف حساب معین ۲')}>
            حذف
          </Button>
        </span>
      ),
    },
  ]

  return (
    <PageFrame
      moduleLabel={moin ? `کدینگ حساب‌ها — معین ${moin.code} ${moin.name}` : 'کدینگ حساب‌ها'}
      title="حساب‌های معین ۲"
      contentLabel="حساب‌های معین ۲ — داده نمونه"
      actions={
        <Button variant="primary" disabled={!moin} onClick={() => setEditor({ mode: 'add', moinCode: moin?.code ?? '', code: '', name: '' })}>
          افزودن معین۲
        </Button>
      }
      toolbar={
        <>
          <Button variant="ghost" size="sm" onClick={() => navigate('coding-moin')}>
            → بازگشت به حساب‌های معین
          </Button>
          <span className="hd-toolbar__note">
            کد حساب معین۲ ۷ رقم و یونیک است؛ ماهیت و محل صورت مالی از حساب معین والد به ارث می‌رسد و حساب معین۲ برگِ مجاز
            ثبت در سند است.
          </span>
        </>
      }
    >
      <DataGrid<Moin2Row>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-moin2"
        ariaLabel="حساب‌های معین ۲"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="حساب معین۲ ثبت نشده است"
        emptyHint="با دکمه «افزودن معین۲» نخستین معین۲ ۷ رقمی این معین را ثبت کنید."
      />

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === 'add' ? 'افزودن حساب معین ۲' : 'ویرایش حساب معین ۲'}
        footer={<ModalFooter onCancel={() => setEditor(null)} />}
      >
        <form onSubmit={save}>
          <Input
            label="کد حساب معین ۲ (۷ رقم — یونیک)"
            aria-label="کد حساب معین ۲"
            value={editor?.code ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب معین ۲"
            aria-label="نام حساب معین ۲"
            value={editor?.name ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
        </form>
      </Modal>
    </PageFrame>
  )
}

// ---------- صفحه حساب‌های تفصیلی (کد ۹ رقمی یونیک) ----------
interface TafsiliRow extends TafsiliAccount {
  actions: GridRowAction[]
  kindLabel: string
}

export function CodingTafsiliPage() {
  const { coding, nav, version, navigate } = useCodingPage()
  const addTafsili = useDomainStore((s) => s.addTafsili)
  const updateTafsili = useDomainStore((s) => s.updateTafsili)
  const deleteTafsili = useDomainStore((s) => s.deleteTafsili)
  const runOp = useRunOp()
  const effMoinCode = nav.moinCode ?? coding.tafsili[0]?.moinCode ?? null
  const moin = coding.moin.find((m) => m.code === effMoinCode)
  const [editor, setEditor] = useState<TafsiliEditorState | null>(null)

  const rows = useMemo<TafsiliRow[]>(
    () =>
      coding.tafsili
        .filter((t) => t.moinCode === effMoinCode)
        .map((t) => ({ ...t, actions: [], kindLabel: TAFSILI_KIND_LABEL[t.kind] })),
    [coding, effMoinCode],
  )
  const fetchGrid = useMemo(() => createGridSource<TafsiliRow>(rows, { searchField: 'name' }), [rows])

  const save = (e: React.FormEvent) => {
    e.preventDefault()
    if (!editor || !moin) return
    const input: TafsiliInput = { moinCode: moin.code, code: editor.code, name: editor.name, kind: editor.kind }
    const op = editor.mode === 'add' ? addTafsili(input) : updateTafsili(editor.id!, input)
    runOp(op, 'ثبت حساب تفصیلی')
    if (op.ok) setEditor(null)
  }

  const columns: GridColumn<TafsiliRow>[] = [
    {
      id: 'code',
      label: 'کد تفصیلی (۹ رقم)',
      widthPx: 150,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.code}</bdi>,
      csvValue: (r) => r.code,
    },
    { id: 'name', label: 'نام حساب تفصیلی', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'kindLabel',
      label: 'نوع تفصیلی شناور',
      widthPx: 160,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: TAFSILI_KIND_OPTIONS.map((o) => ({ value: o.label, label: o.label })),
      render: (r) => <Badge tone="muted">{r.kindLabel}</Badge>,
    },
    {
      id: 'ops',
      label: 'عملیات',
      widthPx: 190,
      sortable: false,
      render: (r) => (
        <span className="hd-row-actions">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setEditor({ mode: 'edit', id: r.id, moinCode: r.moinCode, code: r.code, name: r.name, kind: r.kind })}
          >
            ویرایش
          </Button>
          <Button variant="ghost" size="sm" onClick={() => runOp(deleteTafsili(r.code), 'حذف حساب تفصیلی')}>
            حذف
          </Button>
        </span>
      ),
    },
  ]

  return (
    <PageFrame
      moduleLabel={moin ? `کدینگ حساب‌ها — معین ${moin.code} ${moin.name}` : 'کدینگ حساب‌ها'}
      title="حساب‌های تفصیلی"
      contentLabel="حساب‌های تفصیلی — داده نمونه"
      actions={
        <Button
          variant="primary"
          disabled={!moin}
          onClick={() => setEditor({ mode: 'add', moinCode: moin?.code ?? '', code: '', name: '', kind: 'persons' })}
        >
          افزودن تفصیلی
        </Button>
      }
      toolbar={
        <>
          <Button variant="ghost" size="sm" onClick={() => navigate('coding-moin')}>
            → بازگشت به حساب‌های معین
          </Button>
          <span className="hd-toolbar__note">
            کد حساب تفصیلی ۹ رقم و یونیک است؛ تفصیلی‌ها حساب‌های شناور (اشخاص، مرکز هزینه، پروژه، شعبه) هستند و در فرم
            سند به ستون تفصیلی ردیف می‌روند.
          </span>
        </>
      }
    >
      <DataGrid<TafsiliRow>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-tafsili"
        ariaLabel="حساب‌های تفصیلی"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="حساب تفصیلی ثبت نشده است"
        emptyHint="با دکمه «افزودن تفصیلی» نخستین تفصیلی ۹ رقمی این معین را ثبت کنید."
      />

      <Modal
        open={editor !== null}
        onClose={() => setEditor(null)}
        title={editor?.mode === 'add' ? 'افزودن حساب تفصیلی' : 'ویرایش حساب تفصیلی'}
        footer={<ModalFooter onCancel={() => setEditor(null)} />}
      >
        <form onSubmit={save}>
          <Input
            label="کد حساب تفصیلی (۹ رقم — یونیک)"
            aria-label="کد حساب تفصیلی"
            value={editor?.code ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, code: e.target.value } : s))}
          />
          <Input
            label="نام حساب تفصیلی"
            aria-label="نام حساب تفصیلی"
            value={editor?.name ?? ''}
            onChange={(e) => setEditor((s) => (s ? { ...s, name: e.target.value } : s))}
          />
          <Select
            label="نوع تفصیلی شناور"
            aria-label="نوع تفصیلی شناور"
            value={editor?.kind ?? 'persons'}
            options={TAFSILI_KIND_OPTIONS}
            onChange={(e) => setEditor((s) => (s ? { ...s, kind: e.target.value as TafsiliKind } : s))}
          />
        </form>
      </Modal>
    </PageFrame>
  )
}

// استفاده از GroupDef در امضای گزینه‌های گروه — نگه‌داشتن نوع در سطح ماژول
export type { GroupDef }
