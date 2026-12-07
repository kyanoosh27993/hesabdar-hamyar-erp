// حسابدار همیار ERP — صفحه مرجع ۲: فهرست اسناد حسابداری (فاز ۳.۵ — اتصال به store دامنه)
// کلیدهای مستقیم هر سطر (ویرایش/حذف/چاپ/تاریخچه/قفل/کپی)، سال مالی، مرتب‌سازی بازه‌ای و
// نگاشت وضعیت مطابق DESIGN_SYSTEM بخش ۳.۴؛ داده از store دامنه (نسخه‌دار — UI-Sample-Data).
import { useMemo, useState } from 'react'
import { DataGrid, type GridColumn } from '../components/data-grid/DataGrid'
import { createGridSource } from '../components/data-grid/gridQueryAdapter'
import { useDomainStore } from '../lib/domain/store'
import { computeRowActions, type DocStatus } from '../lib/gridquery/actions'
import type { GridRowAction } from '../lib/gridquery/types'
import type { Doc } from '../lib/domain/model'
import { DOC_STATUS_LABEL, DOC_TYPE_LABEL, ACTION_LABEL } from '../lib/labels'
import { formatJalali } from '../lib/calendar/service'
import { toFaDigits, groupFa } from '../lib/digits'
import { useSessionStore, type ToastType } from '../store/session'
import { PageFrame } from '../app/Workspace'
import { Badge, type HdTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { Select } from '../components/ui/Select'
import { Modal } from '../components/ui/Modal'
import { SortDocsModal, CopyDocModal } from '../components/domain/modals'

/** نگاشت وضعیت State Machine (DEC-09) به رنگ semantic — عیناً بخش ۳.۴ DESIGN_SYSTEM */
const STATUS_TONE: Record<DocStatus, HdTone> = {
  Draft: 'warning',
  Approved: 'info',
  Finalized: 'success',
  Locked: 'muted',
  Reopened: 'secondary',
}

export function DocumentListPage() {
  const docs = useDomainStore((s) => s.docs)
  const fys = useDomainStore((s) => s.fys)
  const activeFyId = useDomainStore((s) => s.activeFyId)
  const setActiveFy = useDomainStore((s) => s.setActiveFy)
  const version = useDomainStore((s) => s.version)
  const deleteDoc = useDomainStore((s) => s.deleteDoc)
  const confirmDoc = useDomainStore((s) => s.confirmDoc)
  const finalizeDoc = useDomainStore((s) => s.finalizeDoc)
  const lockDoc = useDomainStore((s) => s.lockDoc)
  const reopenDoc = useDomainStore((s) => s.reopenDoc)

  const openDoc = useSessionStore((s) => s.openDoc)
  const openDocForEdit = useSessionStore((s) => s.openDocForEdit)
  const navigate = useSessionStore((s) => s.navigate)
  const pushToast = useSessionStore((s) => s.pushToast)
  const previewClosing = useDomainStore((s) => s.previewClosing)
  const createClosingDoc = useDomainStore((s) => s.createClosingDoc)

  const [sortOpen, setSortOpen] = useState(false)
  const [closingOpen, setClosingOpen] = useState(false)
  const [copySourceId, setCopySourceId] = useState<string | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<Doc | null>(null)
  /** سندی که پس از مرتب‌سازی باید دائمی شود (گارد sort-required) */
  const [pendingFinalizeId, setPendingFinalizeId] = useState<string | null>(null)
  const [suggestedToDate, setSuggestedToDate] = useState<string | undefined>(undefined)
  /** پیش‌نمایش سند بستن حساب‌های موقت — فقط وقتی مودال باز است محاسبه می‌شود */
  const closingPlan = useMemo(
    () => (closingOpen ? previewClosing(activeFyId) : null),
    [closingOpen, activeFyId, version, docs, previewClosing],
  )

  const fyDocs = useMemo(() => docs.filter((d) => d.fyId === activeFyId), [docs, activeFyId])

  const computeActions = useMemo(
    () =>
      (row: Doc): GridRowAction[] =>
        computeRowActions(row.status, useSessionStore.getState().rowPermissions, { preLedger: row.preLedger, sorted: row.sorted }),
    [],
  )

  const toast = (type: ToastType, title: string, message?: string) => pushToast({ type, title, message })

  const runAction = (id: string, action: GridRowAction) => {
    const doc = docs.find((d) => d.id === id)
    if (!doc) return
    switch (action) {
      case 'view':
        openDoc(id)
        return
      case 'edit':
        openDocForEdit(id)
        return
      case 'delete':
        setDeleteTarget(doc)
        return
      case 'confirm': {
        const res = confirmDoc(id)
        toast(res.ok ? 'success' : 'warning', res.ok ? 'سند تأیید شد' : 'تأیید ممکن نیست', res.ok ? res.message : res.reason)
        return
      }
      case 'finalize': {
        const res = finalizeDoc(id)
        if (res.ok) {
          toast('success', 'سند به ثبت دائمی رسید', res.message)
          return
        }
        if (res.reason === 'sort-required') {
          // دستور صاحب برنامه: ابتدا مرتب‌سازی مجدد بازه تا تاریخ سند، سپس ثبت دائمی
          setSuggestedToDate(doc.docDate)
          setPendingFinalizeId(id)
          setSortOpen(true)
          toast('info', 'مرتب‌سازی پیش‌نیاز ثبت دائمی است', 'ابتدا مرتب‌سازی اسناد تا تاریخ سند انجام شود؛ سپس سند دائمی می‌شود.')
          return
        }
        toast('warning', 'ثبت دائمی ممکن نیست', res.reason)
        return
      }
      case 'lock': {
        const res = lockDoc(id)
        toast(res.ok ? 'success' : 'warning', res.ok ? 'سند قفل شد' : 'قفل ممکن نیست', res.ok ? res.message : res.reason)
        return
      }
      case 'reopen': {
        const res = reopenDoc(id)
        toast(res.ok ? 'success' : 'warning', res.ok ? 'سند بازگشایی شد' : 'بازگشایی ممکن نیست', res.ok ? res.message : res.reason)
        return
      }
      case 'copy':
        setCopySourceId(id)
        return
      case 'print':
        toast('info', `چاپ سند ${toFaDigits(doc.docNo)}`, 'پیش‌نمایش چاپ در صفحه مشاهده سند با داده کامل ارائه می‌شود.')
        openDoc(id)
        return
      case 'history':
        navigate('audit-log')
        toast('info', 'لاگ تغییرات', `تاریخچه کامل عملیات در صفحه «لاگ تغییرات و بازگردانی» — جستجو با شماره سند ${toFaDigits(doc.docNo)}.`)
        return
      default:
        toast('info', `${ACTION_LABEL[action]} — سند ${toFaDigits(doc.docNo)}`)
    }
  }

  type DocRowTotal = Doc & { total_debit: number; total_credit: number }

  const columns: GridColumn<DocRowTotal>[] = [
    {
      id: 'docNo',
      label: 'شماره سند (دائمی)',
      widthPx: 140,
      sortable: true,
      render: (row) => (
        <bdi className="hd-isolate hd-tabular" title={row.sorted ? 'شماره دائمی پس از مرتب‌سازی' : 'شماره ثبت موقت — پس از مرتب‌سازی دائمی می‌شود'}>
          {row.docNo}
        </bdi>
      ),
      csvValue: (row) => String(row.docNo),
    },
    {
      id: 'regNo',
      label: 'شماره ثبت',
      widthPx: 110,
      sortable: true,
      render: (row) => <bdi className="hd-isolate hd-tabular">{row.regNo}</bdi>,
      csvValue: (row) => String(row.regNo),
    },
    {
      id: 'docDate',
      label: 'تاریخ سند',
      widthPx: 120,
      sortable: true,
      filterable: true,
      filterType: 'date',
      render: (row) => formatJalali(row.docDate),
      csvIsoDate: true,
    },
    {
      id: 'type',
      label: 'نوع سند',
      widthPx: 120,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: Object.entries(DOC_TYPE_LABEL).map(([value, label]) => ({ value, label })),
      render: (row) => DOC_TYPE_LABEL[row.type] ?? row.type,
    },
    {
      id: 'description',
      label: 'شرح سند',
      sortable: true,
      filterable: true,
      filterType: 'text',
    },
    {
      id: 'status',
      label: 'وضعیت',
      widthPx: 150,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: (Object.keys(DOC_STATUS_LABEL) as DocStatus[]).map((s) => ({ value: s, label: DOC_STATUS_LABEL[s] })),
      render: (row) => (
        <Badge
          tone={STATUS_TONE[row.status]}
          dot={row.status !== 'Locked' && row.status !== 'Finalized'}
          lock={row.status === 'Locked' || row.status === 'Finalized'}
        >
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
      csvValue: (row) => String(row.rows.reduce((a, r) => a + r.debit, 0)),
    },
    {
      id: 'total_credit',
      label: 'بستانکار',
      widthPx: 170,
      numeric: true,
      money: true,
      sortable: true,
      csvValue: (row) => String(row.rows.reduce((a, r) => a + r.credit, 0)),
    },
  ]

  // مقادیر محاسباتی بدهکار/بستانکار از ردیف‌های واقعی سند (Grid روی فیلد مشتق کار می‌کند)
  const fyDocsWithTotals: DocRowTotal[] = useMemo(
    () =>
      fyDocs.map((d) => ({
        ...d,
        total_debit: d.rows.reduce((a, r) => a + r.debit, 0),
        total_credit: d.rows.reduce((a, r) => a + r.credit, 0),
      })),
    [fyDocs],
  )

  const fetchGrid = useMemo(() => createGridSource<DocRowTotal>(fyDocsWithTotals, { computeActions }), [fyDocsWithTotals, computeActions])

  const deleteTargetWithTotals = deleteTarget ? fyDocsWithTotals.find((d) => d.id === deleteTarget.id) ?? deleteTarget : null

  return (
    <PageFrame
      moduleLabel="فهرست اسناد حسابداری"
      title="فهرست اسناد حسابداری"
      contentLabel="فهرست اسناد حسابداری — داده نمونه"
      toolbar={
        <>
          <Select
            aria-label="سال مالی"
            value={activeFyId}
            onChange={(e) => setActiveFy(e.target.value)}
            options={fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` }))}
          />
          <Button size="sm" variant="secondary" onClick={() => setSortOpen(true)}>
            مرتب‌سازی اسناد (شماره‌گذاری دائمی)
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setClosingOpen(true)}>
            سند بستن حساب‌های موقت
          </Button>
          <Button size="sm" variant="primary" onClick={() => navigate('doc-new')}>
            ثبت سند جدید
          </Button>
          <span className="hd-toolbar__note">
            مرتب‌سازی سه‌حالته سرستون‌ها، فیلتر و جستجوی هر ستون و کلیدهای عملیات هر سطر فعال است؛ مرتب‌سازی اسناد بر اساس تاریخ سند انجام می‌شود
          </span>
        </>
      }
    >
      <DataGrid<DocRowTotal>
        columns={columns}
        fetchGrid={fetchGrid}
        totalsFields={['total_debit', 'total_credit']}
        onRowAction={runAction}
        bulkActions={['print', 'history', 'copy']}
        onBulkAction={(ids, action) => {
          if (action === 'copy') {
            toast('info', 'کپی گروهی', 'کپی گروهی اسناد در فاز ۴ با endpoint سرور فعال می‌شود — کپی تک‌سند اکنون فعال است.')
            return
          }
          toast('info', `عملیات گروهی «${ACTION_LABEL[action]}» روی ${toFaDigits(ids.length)} سند`, 'رفتار نمایشی با داده نمونه — منطق گروهی واقعی فاز ۵.')
        }}
        settingsKey="docs-list"
        ariaLabel="فهرست اسناد حسابداری"
        rowStatus={(row) => ({ key: row.status, tone: STATUS_TONE[row.status] })}
        queryEpoch={version}
        emptyTitle="سندی یافت نشد"
        emptyHint="فیلترها را پاک کنید یا سند تازه‌ای ثبت کنید."
      />
      <p className="hd-page-footnote hd-no-print">
        قواعد وضعیت: فقط اسناد مرتب‌شده از ثبت موقت به ثبت دائمی می‌روند و فقط اسناد دائمی قابلیت قفل دارند — حذف سند در
        لاگ ثبت و با «بازگردانی» برگشت‌پذیر است.
      </p>

      <SortDocsModal
        open={sortOpen}
        onClose={() => {
          setSortOpen(false)
          setPendingFinalizeId(null)
        }}
        finalizeDocIdAfterSort={pendingFinalizeId ?? undefined}
        suggestedToDate={suggestedToDate}
      />
      <CopyDocModal open={copySourceId !== null} onClose={() => setCopySourceId(null)} sourceDoc={docs.find((d) => d.id === copySourceId)} />
      {/* سند بستن حساب‌های موقت — پیش‌نمایش اجباری پیش از ثبت (فاز ۴-الف — دستور صاحب برنامه) */}
      <Modal
        open={closingOpen}
        onClose={() => setClosingOpen(false)}
        title="سند بستن حساب‌های موقت — پیش‌نمایش"
        size="lg"
        footer={
          <>
            <Button variant="ghost" onClick={() => setClosingOpen(false)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              disabled={(closingPlan?.rows.length ?? 0) === 0}
              onClick={() => {
                const res = createClosingDoc(activeFyId)
                toast(res.ok ? 'success' : 'danger', res.ok ? 'سند بستن ثبت شد' : 'ثبت ممکن نیست', res.ok ? res.message : res.reason)
                if (res.ok) setClosingOpen(false)
              }}
            >
              ثبت سند بستن حساب‌های موقت
            </Button>
          </>
        }
      >
        <p className="hd-sort-modal__hint">
          حساب‌های موقت (درآمد، بهای تمام‌شده و هزینه‌ها) با ثبت این سند به‌طور خودکار بسته و مانده‌شان به حساب «خلاصه سود
          و زیان دوره» یا «بهای تمام‌شده کالای فروش‌رفته» منتقل می‌شود. سند با تاریخ امروز در وضعیت ثبت موقت ساخته می‌شود
          و پیش از ثبت دائمی، مرتب‌سازی بازه لازم است.
        </p>
        {closingPlan === null ? (
          <p>در حال محاسبه مانده حساب‌ها…</p>
        ) : closingPlan.rows.length === 0 ? (
          <p>هیچ حساب موقتی با مانده غیرصفر یافت نشد — ثبت سند بستن در این سال مالی لازم نیست.</p>
        ) : (
          <div className="hd-closing-preview__scroll">
            <table className="hd-rows-table">
              <caption className="hd-visually-hidden">
                پیش‌نمایش بستن حساب‌های موقت: حساب موقت، مقصد بستن، مانده و مبلغ بستن
              </caption>
              <thead>
                <tr>
                  <th scope="col">حساب موقت</th>
                  <th scope="col">مقصد بستن</th>
                  <th scope="col">مانده پیش از بستن</th>
                  <th scope="col">مبلغ بستن</th>
                </tr>
              </thead>
              <tbody>
                {closingPlan.rows.map((r) => (
                  <tr key={r.tempCode}>
                    <td>
                      <bdi className="hd-isolate hd-tabular">{r.tempCode}</bdi> {r.tempName}
                    </td>
                    <td>
                      <bdi className="hd-isolate hd-tabular">{r.targetCode}</bdi> {r.targetName}
                    </td>
                    <td className="hd-tabular">
                      {groupFa(Math.abs(r.balance))} {r.balance > 0 ? '(بدهکار)' : '(بستانکار)'}
                    </td>
                    <td className="hd-tabular">{groupFa(Math.abs(r.balance))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {closingPlan !== null && closingPlan.rows.length > 0 && (
          <p className="hd-sort-modal__hint hd-tabular">
            جمع مبلغ بستن: {groupFa(closingPlan.total)} — تراز سند تضمینی است (هر حساب موقت با ردیف مقابل در حساب مقصد
            بسته می‌شود).
          </p>
        )}
      </Modal>
      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="حذف سند — هشدار دومرحله‌ای"
        footer={
          <>
            <Button variant="secondary" onClick={() => setDeleteTarget(null)}>
              انصراف
            </Button>
            <Button
              variant="danger"
              onClick={() => {
                if (!deleteTarget) return
                const res = deleteDoc(deleteTarget.id)
                toast(res.ok ? 'warning' : 'danger', res.ok ? 'سند حذف شد' : 'حذف ممکن نیست', res.ok ? `${res.message} — بازگردانی از صفحه لاگ تغییرات` : res.reason)
                setDeleteTarget(null)
              }}
            >
              حذف قطعی سند
            </Button>
          </>
        }
      >
        <p>
          سند شماره <bdi className="hd-isolate hd-tabular">{toFaDigits(deleteTargetWithTotals?.docNo ?? 0)}</bdi> —{' '}
          {deleteTargetWithTotals?.description || 'بدون شرح'} با {toFaDigits(deleteTargetWithTotals?.rows.length ?? 0)} ردیف حذف
          شود؟
        </p>
        <p className="hd-sort-modal__hint">
          حذف در لاگ تغییرات با کاربر/لحظه ثبت می‌شود و با عملیات «بازگردانی» در صفحه لاگ قابل برگشت است (با کنترل تراز و
          قواعد مالی).
        </p>
      </Modal>
    </PageFrame>
  )
}
