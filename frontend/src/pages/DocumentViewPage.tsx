// حسابدار همیار ERP — صفحه مرجع ۵: مشاهده سند (فاز ۳.۵ — اتصال به store دامنه)
// نمای فقط‌خواندنی + عملیات واقعی (چاپ، کپی کامل سند، کپی ردیف‌ها به سند دیگر، قفل/بازگشایی) +
// تاریخچه واقعی از لاگ ممیزی (هر تغییر with کاربر/زمان).
import { useState } from 'react'
import { PageFrame } from '../app/Workspace'
import { Badge, type HdTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { useSessionStore } from '../store/session'
import { useDomainStore } from '../lib/domain/store'
import { DOC_STATUS_LABEL, DOC_TYPE_LABEL, ACTION_LABEL } from '../lib/labels'
import { formatJalali, formatJalaliLong } from '../lib/calendar/service'
import { groupFa, toFaDigits } from '../lib/digits'
import { computeRowActions, type DocStatus } from '../lib/gridquery/actions'
import { moneyFa } from '../lib/money'
import { CopyDocModal, RowsCopyModal } from '../components/domain/modals'
import type { GridRowAction } from '../lib/gridquery/types'

const STATUS_TONE: Record<DocStatus, HdTone> = {
  Draft: 'warning',
  Approved: 'info',
  Finalized: 'success',
  Locked: 'muted',
  Reopened: 'secondary',
}

export function DocumentViewPage() {
  const viewingDocId = useSessionStore((s) => s.viewingDocId)
  const backToDocuments = useSessionStore((s) => s.backToDocuments)
  const openDocForEdit = useSessionStore((s) => s.openDocForEdit)
  const pushToast = useSessionStore((s) => s.pushToast)
  const doc = useDomainStore((s) => s.docs.find((d) => d.id === viewingDocId))
  const audit = useDomainStore((s) => s.audit)
  const version = useDomainStore((s) => s.version)
  const confirmDoc = useDomainStore((s) => s.confirmDoc)
  const finalizeDoc = useDomainStore((s) => s.finalizeDoc)
  const lockDoc = useDomainStore((s) => s.lockDoc)
  const reopenDoc = useDomainStore((s) => s.reopenDoc)
  const [copyOpen, setCopyOpen] = useState(false)
  const [rowsCopyOpen, setRowsCopyOpen] = useState(false)

  if (!doc) {
    return (
      <PageFrame moduleLabel="مشاهده سند" title="مشاهده سند">
        <EmptyState
          title="سندی برای نمایش انتخاب نشده است"
          description="از فهرست اسناد یک سند را با عملیات «مشاهده» باز کنید."
          action={{ label: 'رفتن به فهرست اسناد', onClick: backToDocuments }}
        />
      </PageFrame>
    )
  }

  const rows = doc.rows
  const history = audit.filter((e) => e.docId === doc.id).slice(-12).reverse()
  const actions = computeRowActions(doc.status, useSessionStore.getState().rowPermissions, {
    preLedger: doc.preLedger,
    sorted: doc.sorted,
  })
  void version
  const debit = rows.reduce((a, r) => a + r.debit, 0)
  const credit = rows.reduce((a, r) => a + r.credit, 0)
  const balanced = debit === credit

  const runAction = (a: GridRowAction) => {
    switch (a) {
      case 'edit':
        openDocForEdit(doc.id)
        return
      case 'confirm': {
        const res = confirmDoc(doc.id)
        pushToast({ type: res.ok ? 'success' : 'danger', title: res.ok ? 'سند تأیید شد' : 'تأیید ممکن نیست', message: res.ok ? res.message : res.reason })
        return
      }
      case 'finalize': {
        const res = finalizeDoc(doc.id)
        if (res.ok) {
          pushToast({ type: 'success', title: 'سند به ثبت دائمی رسید', message: res.message })
          return
        }
        pushToast({
          type: res.reason === 'sort-required' ? 'info' : 'danger',
          title: res.reason === 'sort-required' ? 'مرتب‌سازی پیش‌نیاز ثبت دائمی است' : 'ثبت دائمی ممکن نیست',
          message:
            res.reason === 'sort-required'
              ? 'از فهرست اسناد، «مرتب‌سازی اسناد» تا تاریخ این سند را اجرا کنید؛ سپس ثبت دائمی انجام می‌شود.'
              : res.reason,
        })
        return
      }
      case 'lock': {
        const res = lockDoc(doc.id)
        pushToast({ type: res.ok ? 'success' : 'danger', title: res.ok ? 'سند قفل شد' : 'قفل ممکن نیست', message: res.ok ? res.message : res.reason })
        return
      }
      case 'reopen': {
        const res = reopenDoc(doc.id)
        pushToast({ type: res.ok ? 'success' : 'danger', title: res.ok ? 'سند بازگشایی شد' : 'بازگشایی ممکن نیست', message: res.ok ? res.message : res.reason })
        return
      }
      case 'print':
        window.print()
        return
      case 'copy':
        setCopyOpen(true)
        return
      case 'history':
        pushToast({ type: 'info', title: 'تاریخچه سند', message: 'تاریخچه کامل در پایین همین صفحه از لاگ ممیزی خوانده می‌شود.' })
        return
      default:
        pushToast({ type: 'info', title: ACTION_LABEL[a] })
    }
  }

  return (
    <PageFrame
      moduleLabel="مشاهده سند"
      title={`مشاهده سند ${toFaDigits(doc.docNo)}`}
      contentLabel="نمای فقط‌خواندنی سند — داده نمونه"
      toolbar={
        <>
          {actions.map((a) => (
            <Button
              key={a}
              variant={a === 'edit' ? 'primary' : a === 'copy' ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => runAction(a)}
            >
              {a === 'copy' ? 'کپی کامل سند' : ACTION_LABEL[a]}
            </Button>
          ))}
          {(doc.status === 'Draft' || doc.status === 'Reopened') && (
            <Button variant="secondary" size="sm" onClick={() => setRowsCopyOpen(true)}>
              کپی ردیف‌ها به سند دیگر
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={backToDocuments}>
            بازگشت به فهرست
          </Button>
        </>
      }
    >
      <section className="hd-docview hd-surface-table" aria-label="نوار وضعیت سند">
        <span className="hd-docview__status">
          نوار وضعیت: <Badge tone={STATUS_TONE[doc.status]} dot={doc.status !== 'Locked'} lock={doc.status === 'Locked'}>{DOC_STATUS_LABEL[doc.status]}</Badge>
          <span className="hd-docview__note">
            {doc.status === 'Finalized' && (doc.preLedger ? '— قطعی؛ بازگشایی پیش از ثبت دفاتر ممکن است' : '— قطعی پس از ثبت دفاتر؛ بازگشایی ممنوع (DEC-09)')}
            {doc.status === 'Locked' && '— سند قفل است (فقط سند ثبت دائمی قفل می‌شود)'}
            {doc.status !== 'Finalized' && doc.status !== 'Locked' && (doc.sorted ? '— در بازه مرتب‌شده قرار دارد' : '— هنوز مرتب نشده؛ برای ثبت دائمی ابتدا مرتب‌سازی لازم است')}
          </span>
        </span>
      </section>

      <section className="hd-docview hd-glass-strong" aria-label="سربرگ سند">
        <dl className="hd-docview__grid">
          <div>
            <dt>شماره سند ({doc.sorted ? 'دائمی' : 'موقت'})</dt>
            <dd>
              <bdi className="hd-isolate hd-tabular">{toFaDigits(doc.docNo)}</bdi>
            </dd>
          </div>
          <div>
            <dt>شماره ثبت</dt>
            <dd>
              <bdi className="hd-isolate hd-tabular">{toFaDigits(doc.regNo)}</bdi>
            </dd>
          </div>
          <div>
            <dt>تاریخ سند</dt>
            <dd>
              {formatJalali(doc.docDate)} <span className="hd-docview__muted">({formatJalaliLong(doc.docDate)})</span>
            </dd>
          </div>
          <div>
            <dt>سال مالی</dt>
            <dd>{doc.fyId === 'fy-1405' ? '۱۴۰۵' : '۱۴۰۴'} (نمونه)</dd>
          </div>
          <div>
            <dt>نوع سند</dt>
            <dd>{DOC_TYPE_LABEL[doc.type] ?? doc.type}</dd>
          </div>
          <div className="hd-docview__wide">
            <dt>شرح سند</dt>
            <dd>{doc.description || <span className="hd-docview__muted">بدون شرح</span>}</dd>
          </div>
          <div>
            <dt>ثبت‌کننده</dt>
            <dd>{doc.registeredBy}</dd>
          </div>
          <div>
            <dt>وضعیت تراز</dt>
            <dd>{balanced ? 'تراز است' : 'ناتراز'}</dd>
          </div>
        </dl>
      </section>

      <section aria-label="ردیف‌های سند">
        <table className="hd-rows-table hd-docview__rows">
          <caption className="hd-visually-hidden">ردیف‌های سند به همراه حساب، تفصیلی، مرکز هزینه، پروژه و مبالغ</caption>
          <thead>
            <tr>
              <th scope="col">#</th>
              <th scope="col">حساب</th>
              <th scope="col">تفصیلی</th>
              <th scope="col">مرکز هزینه</th>
              <th scope="col">پروژه</th>
              <th scope="col">بدهکار</th>
              <th scope="col">بستانکار</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td className="hd-tabular">{toFaDigits(r.rowNo)}</td>
                <td>
                  <bdi className="hd-isolate">{r.accountCode}</bdi> — {r.accountName}
                </td>
                <td>{r.tafsil || '—'}</td>
                <td>{r.costCenter || '—'}</td>
                <td>{r.project || '—'}</td>
                <td className="hd-tabular hd-pnl__num">{r.debit > 0 ? groupFa(r.debit) : ''}</td>
                <td className="hd-tabular hd-pnl__num">{r.credit > 0 ? groupFa(r.credit) : ''}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" colSpan={5}>
                جمع کل
              </th>
              <td className="hd-tabular hd-pnl__num">{groupFa(debit)}</td>
              <td className="hd-tabular hd-pnl__num">{groupFa(credit)}</td>
            </tr>
          </tfoot>
        </table>
      </section>

      <div className="hd-docview__panels">
        <section className="hd-docview hd-glass" aria-label="تاریخچه سند از لاگ ممیزی">
          <h3 className="hd-docview__panel-title">تاریخچه سند (لاگ ممیزی)</h3>
          {history.length === 0 ? (
            <p className="hd-docview__note">برای این سند هنوز رویدادی در لاگ ثبت نشده است.</p>
          ) : (
            <ol className="hd-docview__history">
              {history.map((h) => (
                <li key={h.id}>
                  <span className="hd-docview__muted">
                    {formatJalali(h.at)} — ساعت {h.at.slice(11, 19)}
                  </span>{' '}
                  — {h.user} — {h.summary}
                </li>
              ))}
            </ol>
          )}
        </section>
        <section className="hd-docview hd-glass" aria-label="پیوست‌های سند">
          <h3 className="hd-docview__panel-title">پیوست‌های سند</h3>
          <EmptyState
            title="پیوستی ثبت نشده است"
            description="بارگذاری پیوست (تصویر مدرک و سند اسکن‌شده) در فازهای بعدی از دامنه محصول است."
          />
        </section>
      </div>

      <p className="hd-page-footnote hd-no-print">
        جمع سند: {moneyFa(debit)} — مبالغ ذخیره‌شده به ریال (DEC-05)؛ نمایش با واحد نشست. چاپ با دکمه «چاپ» همین نوار
        انجام می‌شود.
      </p>

      <CopyDocModal open={copyOpen} onClose={() => setCopyOpen(false)} sourceDoc={doc} />
      <RowsCopyModal open={rowsCopyOpen} onClose={() => setRowsCopyOpen(false)} sourceDocId={doc.id} />
    </PageFrame>
  )
}
