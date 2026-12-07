// حسابدار همیار ERP — صفحه مرجع ۲: فهرست اسناد حسابداری (گام ۸ بند ۶۲؛ بند ۳۸)
// Grid کامل روی قرارداد GridQuery v1 با داده نمونه برچسب‌دار؛ وضعیت ردیف مطابق نگاشت DESIGN_SYSTEM بخش ۳.۴.
import { useMemo } from 'react'
import { DataGrid, type GridColumn } from '../components/data-grid/DataGrid'
import { createGridSource } from '../components/data-grid/gridQueryAdapter'
import { computeSampleDocActions, type DocListRow } from '../lib/sample/generate'
import { generateSampleDocs } from '../lib/sample/generate'
import { DOC_STATUS_LABEL, DOC_TYPE_LABEL, ACTION_LABEL } from '../lib/labels'
import type { DocStatus } from '../lib/gridquery/actions'
import { formatJalali } from '../lib/calendar/service'
import { toFaDigits } from '../lib/digits'
import { useSessionStore, type ToastType } from '../store/session'
import { PageFrame } from '../app/Workspace'
import { Badge, type HdTone } from '../components/ui/Badge'

const DOCS = generateSampleDocs()

/** نگاشت وضعیت State Machine (DEC-09) به رنگ semantic — عیناً بخش ۳.۴ DESIGN_SYSTEM */
const STATUS_TONE: Record<DocStatus, HdTone> = {
  Draft: 'warning',
  Approved: 'info',
  Finalized: 'success',
  Locked: 'muted',
  Reopened: 'secondary',
}

const DOC_TYPE_OPTIONS = Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label }))

export function DocumentListPage() {
  const openDoc = useSessionStore((s) => s.openDoc)
  const pushToast = useSessionStore((s) => s.pushToast)

  const fetchGrid = useMemo(() => createGridSource<DocListRow>(DOCS, { computeActions: computeSampleDocActions }), [])

  const onRowAction = (id: string, action: string) => {
    if (action === 'view') {
      openDoc(id)
      return
    }
    // منطق واقعی عملیات (تأیید/قطعی/چاپ سرور) Pending تا فاز ۵ — اعلان صادقانه
    const type: ToastType = action === 'delete' ? 'warning' : 'info'
    pushToast({
      type,
      title: `${ACTION_LABEL[action as never] ?? action} — سند ${id.slice(0, 8)}`,
      message: 'در فاز ۳ عملکرد نمایشی با داده نمونه است؛ منطق مالی واقعی Pending تا فاز ۵.',
    })
  }

  const columns: GridColumn<DocListRow>[] = [
    {
      id: 'doc_no',
      label: 'شماره سند',
      widthPx: 120,
      sortable: true,
      render: (row) => (
        <bdi className="hd-isolate hd-tabular" title="شماره سند از سرویس شماره‌گذاری (نمونه)">
          {row.doc_no}
        </bdi>
      ),
      csvValue: (row) => String(row.doc_no),
    },
    {
      id: 'doc_date',
      label: 'تاریخ',
      widthPx: 120,
      sortable: true,
      filterable: true,
      filterType: 'date',
      render: (row) => formatJalali(row.doc_date),
      csvIsoDate: true,
    },
    {
      id: 'doc_type',
      label: 'نوع سند',
      widthPx: 130,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: DOC_TYPE_OPTIONS,
      render: (row) => DOC_TYPE_LABEL[row.doc_type] ?? row.doc_type,
    },
    { id: 'description', label: 'شرح سند', sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'status',
      label: 'وضعیت',
      widthPx: 150,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: (Object.keys(DOC_STATUS_LABEL) as DocStatus[]).map((s) => ({ value: s, label: DOC_STATUS_LABEL[s] })),
      render: (row) => (
        <Badge tone={STATUS_TONE[row.status]} dot={row.status !== 'Locked'} lock={row.status === 'Locked'}>
          {DOC_STATUS_LABEL[row.status]}
        </Badge>
      ),
    },
    {
      id: 'total_debit',
      label: 'بدهکار',
      widthPx: 170,
      numeric: true,
      money: true,
      sortable: true,
      filterable: true,
      filterType: 'number',
    },
    {
      id: 'total_credit',
      label: 'بستانکار',
      widthPx: 170,
      numeric: true,
      money: true,
      sortable: true,
      filterable: true,
      filterType: 'number',
    },
  ]

  return (
    <PageFrame
      moduleLabel="فهرست اسناد حسابداری"
      title="فهرست اسناد حسابداری"
      contentLabel="فهرست اسناد حسابداری — داده نمونه"
      toolbar={
        <span className="hd-toolbar__note">داده نمونه برچسب‌دار — عملکرد واقعی Grid بر مبنای قرارداد GridQuery v1</span>
      }
    >
      <DataGrid<DocListRow>
        columns={columns}
        fetchGrid={fetchGrid}
        totalsFields={['total_debit', 'total_credit']}
        onRowAction={onRowAction}
        bulkActions={['print', 'history']}
        onBulkAction={(ids, action) =>
          pushToast({
            type: 'info',
            title: `عملیات گروهی «${ACTION_LABEL[action]}» روی ${toFaDigits(ids.length)} سند`,
            message: 'رفتار نمایشی با داده نمونه — منطق واقعی فاز ۵.',
          })
        }
        settingsKey="docs-list"
        ariaLabel="فهرست اسناد حسابداری"
        rowStatus={(row) => ({ key: row.status, tone: STATUS_TONE[row.status] })}
        emptyTitle="سندی یافت نشد"
        emptyHint="فیلترها را پاک کنید یا سند تازه‌ای ثبت کنید."
      />
      <p className="hd-page-footnote hd-no-print">
        سنجه‌های این صفحه: سورت سه‌حالته، ۱۰ عملگر فیلتر، صفحه‌بندی، مجوزمحوری ردیف، ذخیره تنظیمات و Virtual Scrolling — مطابق سناریوهای بند ۵۶.
      </p>
    </PageFrame>
  )
}
