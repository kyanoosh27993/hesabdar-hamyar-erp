// حسابدار همیار ERP — صفحه لاگ تغییرات و بازگردانی (فاز ۳.۵ — قانون ۱۹ RULES: صفحه لاگ‌فایل)
// لاگ ریزدانه همه عملیات: چه کاربری، چه زمانی، چه چیزی به چه چیزی تغییر کرد؛
// ورودی‌های برگشت‌پذیر با عملیات «بازگردانی» و رعایت نکات ایمنی مالی/مالیاتی برگشت داده می‌شوند.
import { useMemo, useState } from 'react'
import { DataGrid, type GridColumn } from '../components/data-grid/DataGrid'
import { createGridSource } from '../components/data-grid/gridQueryAdapter'
import { useDomainStore } from '../lib/domain/store'
import type { AuditEntry } from '../lib/domain/audit'
import type { GridRowAction } from '../lib/gridquery/types'
import { formatJalali } from '../lib/calendar/service'
import { toFaDigits } from '../lib/digits'
import { useSessionStore } from '../store/session'
import { PageFrame } from '../app/Workspace'
import { Button } from '../components/ui/Button'
import { Modal } from '../components/ui/Modal'
import { Badge, type HdTone } from '../components/ui/Badge'

/** نگاشت نوع عملیات لاگ به رنگ semantic */
const ACTION_TONE: Record<string, HdTone> = {
  create: 'info',
  update: 'warning',
  addRow: 'info',
  deleteRow: 'danger',
  moveRow: 'secondary',
  deleteDoc: 'danger',
  restoreDoc: 'success',
  sort: 'primary',
  status: 'secondary',
  lock: 'muted',
  unlock: 'muted',
  copyIn: 'info',
  rollback: 'success',
}

interface AuditRow extends AuditEntry {
  actions: GridRowAction[]
}

function timePart(iso: string): string {
  return iso.slice(11, 19)
}

export function AuditLogPage() {
  const audit = useDomainStore((s) => s.audit)
  const version = useDomainStore((s) => s.version)
  const rollback = useDomainStore((s) => s.rollback)
  const pushToast = useSessionStore((s) => s.pushToast)
  const [rollbackTarget, setRollbackTarget] = useState<AuditRow | null>(null)

  const rows = useMemo<AuditRow[]>(
    () => [...audit].reverse().map((e) => ({ ...e, actions: e.reversible ? (['restore'] as GridRowAction[]) : [] })),
    [audit, version],
  )

  const fetchGrid = useMemo(() => createGridSource<AuditRow>(rows, {}), [rows])

  const columns: GridColumn<AuditRow>[] = [
    {
      id: 'id',
      label: 'شناسه',
      widthPx: 120,
      sortable: true,
      render: (r) => <bdi className="hd-isolate hd-tabular">{r.id}</bdi>,
      csvValue: (r) => r.id,
    },
    {
      id: 'at',
      label: 'زمان (تاریخ و ساعت)',
      widthPx: 190,
      sortable: true,
      render: (r) => (
        <span className="hd-tabular">
          {formatJalali(r.at)} — ساعت {timePart(r.at)}
        </span>
      ),
      csvValue: (r) => `${r.at}`,
    },
    { id: 'user', label: 'کاربر', widthPx: 120, sortable: true, filterable: true, filterType: 'text' },
    {
      id: 'actionLabel',
      label: 'عملیات',
      widthPx: 170,
      sortable: true,
      filterable: true,
      filterType: 'select',
      filterOptions: [...new Set(audit.map((e) => e.actionLabel))].map((label) => ({ value: label, label })),
      render: (r) => <Badge tone={ACTION_TONE[r.action] ?? 'muted'} dot={r.reversible}>{r.actionLabel}</Badge>,
    },
    {
      id: 'docNo',
      label: 'سند',
      widthPx: 100,
      sortable: true,
      render: (r) => (r.docNo > 0 ? <bdi className="hd-isolate hd-tabular">{toFaDigits(r.docNo)}</bdi> : '—'),
      csvValue: (r) => String(r.docNo),
    },
    { id: 'summary', label: 'شرح دقیق رویداد', sortable: true, filterable: true, filterType: 'text' },
  ]

  return (
    <PageFrame
      moduleLabel="لاگ تغییرات و بازگردانی"
      title="لاگ تغییرات و بازگردانی"
      contentLabel="لاگ ممیزی ریزدانه عملیات کاربران — داده نمونه"
      toolbar={
        <>
          <span className="hd-toolbar__note">
            هر تغییر دقیق ثبت می‌شود: چه چیزی از چه مقداری به چه مقداری تغییر کرد، چه ردیفی حذف/جابجا شد و شماره‌های
            مرتب‌سازی از چه شماره‌ای به چه شماره‌ای رسید
          </span>
        </>
      }
    >
      <DataGrid<AuditRow>
        columns={columns}
        fetchGrid={fetchGrid}
        onRowAction={(id, action) => {
          if (action !== 'restore') return
          const entry = rows.find((e) => e.id === id)
          if (entry) setRollbackTarget(entry)
        }}
        settingsKey="audit-log"
        ariaLabel="لاگ تغییرات"
        queryEpoch={version}
        emptyTitle="هنوز عملیاتی ثبت نشده است"
        emptyHint="با ثبت/ویرایش/حذف اسناد و مرتب‌سازی، رویدادها همین‌جا با جزئیات کامل ثبت می‌شوند."
        initialPageSize={10}
      />
      <p className="hd-page-footnote hd-no-print">
        بازگردانی با نکات ایمنی انجام می‌شود: سند قفل/ثبت‌شده در دفاتر قابل تغییر نیست؛ تراز مالی قبل از بازیابی کنترل
        می‌شود؛ شماره اشغال‌شده باعث تخصیص شماره موقت جدید و الزام مرتب‌سازی مجدد می‌گردد. ورودی‌های مرتب‌سازی (شماره‌ها)
        در این نسخه نمونه برگشت‌پذیر نیستند.
      </p>

      <Modal
        open={rollbackTarget !== null}
        onClose={() => setRollbackTarget(null)}
        title="بازگردانی تغییر — کنترل ایمنی"
        footer={
          <>
            <Button variant="secondary" onClick={() => setRollbackTarget(null)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                if (!rollbackTarget) return
                const res = rollback(rollbackTarget.id)
                pushToast({
                  type: res.ok ? 'success' : 'danger',
                  title: res.ok ? 'بازگردانی انجام شد' : 'بازگردانی انجام نشد',
                  message: res.ok ? res.message : res.reason,
                })
                setRollbackTarget(null)
              }}
            >
              اجرای بازگردانی
            </Button>
          </>
        }
      >
        {rollbackTarget && (
          <>
            <p>{rollbackTarget.summary}</p>
            {rollbackTarget.changes.length > 0 && (
              <ul className="hd-finalize-summary__list">
                {rollbackTarget.changes.map((c, i) => (
                  <li key={i}>
                    {c.field}
                    {c.rowNo !== undefined ? ` (ردیف ${toFaDigits(c.rowNo)})` : ''}: «{c.from}» → «{c.to}»
                  </li>
                ))}
              </ul>
            )}
            <p className="hd-sort-modal__hint">
              پیش از اجرا: تراز مالی کنترل می‌شود؛ سند قفل یا ثبت‌شده در دفاتر قابل بازگردانی نیست؛ اگر شماره سند حذف‌شده
              اشغال شده باشد، شماره موقت جدید تخصیص و مرتب‌سازی مجدد الزامی می‌شود.
            </p>
          </>
        )}
      </Modal>
    </PageFrame>
  )
}
