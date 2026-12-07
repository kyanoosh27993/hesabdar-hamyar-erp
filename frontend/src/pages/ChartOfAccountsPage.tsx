// حسابدار همیار ERP — صفحه کدینگ حساب‌ها (فاز ۳.۵ نسخه ۲ — F14؛ دستور صاحب برنامه بند ماهیت حساب)
// تعریف و تنظیم ماهیت حساب‌ها (بدهکار / بستانکار / هر دو) در زمان کدینگ و سرفصل‌ها؛
// هر تغییر ماهیت در لاگ ممیزی ثبت می‌شود و بلافاصله در هشدارهای فرم سند اعمال می‌شود.
import { useMemo } from 'react'
import { DataGrid, type GridColumn } from '../components/data-grid/DataGrid'
import { createGridSource } from '../components/data-grid/gridQueryAdapter'
import { useDomainStore } from '../lib/domain/store'
import { SAMPLE_ACCOUNTS, type AccountNode, type AccountNature } from '../lib/sample/generate'
import { effectiveNature } from '../lib/domain/warnings'
import type { GridRowAction } from '../lib/gridquery/types'
import { PageFrame } from '../app/Workspace'
import { Select } from '../components/ui/Select'
import { Badge } from '../components/ui/Badge'

interface CodingRow extends AccountNode {
  /** شناسه گرید = کد حساب */
  id: string
  actions: GridRowAction[]
  levelLabel: string
  postableLabel: string
}

const NATURE_OPTIONS: { value: AccountNature; label: string }[] = [
  { value: 'debit', label: 'بدهکار' },
  { value: 'credit', label: 'بستانکار' },
  { value: 'both', label: 'هر دو (ماهیت مرکب)' },
]

export function ChartOfAccountsPage() {
  const overrides = useDomainStore((s) => s.accountNatureOverrides)
  const setAccountNature = useDomainStore((s) => s.setAccountNature)
  const version = useDomainStore((s) => s.version)

  const rows = useMemo<CodingRow[]>(
    () =>
      SAMPLE_ACCOUNTS.map((a) => ({
        ...a,
        id: a.code,
        levelLabel: `سطح ${a.level === 1 ? 'یک' : a.level === 2 ? 'دو' : a.level === 3 ? 'سه' : 'چهار'}`,
        postableLabel: a.postable ? 'مجاز ثبت' : 'گروه',
        actions: [],
      })),
    [],
  )

  const fetchGrid = useMemo(() => createGridSource<CodingRow>(rows, {}), [rows])

  const columns: GridColumn<CodingRow>[] = [
    {
      id: 'code',
      label: 'کد حساب',
      widthPx: 120,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.code}</bdi>,
      csvValue: (r) => r.code,
    },
    { id: 'name', label: 'نام حساب', sortable: true, filterable: true, filterType: 'text' },
    { id: 'levelLabel', label: 'سطح', widthPx: 110, sortable: true, filterable: true, filterType: 'select', filterOptions: [
      { value: 'سطح یک', label: 'سطح یک' },
      { value: 'سطح دو', label: 'سطح دو' },
      { value: 'سطح سه', label: 'سطح سه' },
      { value: 'سطح چهار', label: 'سطح چهار' },
    ] },
    {
      id: 'postableLabel',
      label: 'نوع سطح',
      widthPx: 120,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: [
        { value: 'مجاز ثبت', label: 'مجاز ثبت' },
        { value: 'گروه', label: 'گروه' },
      ],
      render: (r) => <Badge tone={r.postable ? 'success' : 'muted'} dot={r.postable}>{r.postableLabel}</Badge>,
    },
    {
      id: 'nature',
      label: 'ماهیت حساب (قابل تنظیم)',
      widthPx: 240,
      sortable: false,
      render: (r) =>
        r.postable ? (
          <Select
            aria-label={`ماهیت حساب ${r.code} ${r.name}`}
            value={effectiveNature(r.code, overrides)}
            options={NATURE_OPTIONS}
            onChange={(e) => setAccountNature(r.code, e.target.value as AccountNature)}
          />
        ) : (
          <span className="hd-toolbar__note">ماهیت گروه — با سرفصل تعیین می‌شود</span>
        ),
    },
  ]

  return (
    <PageFrame
      moduleLabel="کدینگ حساب‌ها"
      title="کدینگ حساب‌ها و سرفصل‌ها"
      contentLabel="کدینگ حساب‌ها — تنظیم ماهیت حساب — داده نمونه"
      toolbar={
        <>
          <span className="hd-toolbar__note">
            ماهیت هر حساب را در زمان تعریف کدینگ و سرفصل‌ها تنظیم کنید؛ حسابی که ماهیت آن بدهکار است نباید بستانکار شود و
            برعکس — فقط حسابی با ماهیت «هر دو» هر دو سمت را می‌پذیرد. هر تغییر ماهیت در لاگ تغییرات ثبت می‌شود.
          </span>
        </>
      }
    >
      <DataGrid<CodingRow>
        columns={columns}
        fetchGrid={fetchGrid}
        settingsKey="coding-accounts"
        ariaLabel="کدینگ حساب‌ها"
        queryEpoch={version}
        initialPageSize={10}
        emptyTitle="حسابی یافت نشد"
        emptyHint="فیلترها را پاک کنید."
      />
      <p className="hd-page-footnote hd-no-print">
        کدینگ چهارسطحی نمونه (بند ۱۱) — افزودن/ویرایش سرفصل‌ها و حساب‌های جدید با درخت کامل در فاز ۴ با endpoint سرور
        فعال می‌شود؛ در این نسخه، تنظیم ماهیت فعال و اثر آن در فرم ثبت سند زنده است.
      </p>
    </PageFrame>
  )
}
