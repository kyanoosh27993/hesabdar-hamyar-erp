// حسابدار همیار ERP — صفحه مرجع ۵: مشاهده سند (پیشنهاد R21 — ADR-015 سیاست ۳)
// نمای فقط‌خواندنی: سربرگ + ردیف‌ها + تاریخچه + پیوست + نوار وضعیت State Machine.
import { PageFrame } from '../app/Workspace'
import { Badge, type HdTone } from '../components/ui/Badge'
import { Button } from '../components/ui/Button'
import { EmptyState } from '../components/ui/EmptyState'
import { useSessionStore } from '../store/session'
import { generateSampleDocs, getSampleDocHistory, getSampleJournalRows } from '../lib/sample/generate'
import { DOC_STATUS_LABEL, ACTION_LABEL } from '../lib/labels'
import { formatJalali, formatJalaliLong } from '../lib/calendar/service'
import { groupFa, toFaDigits } from '../lib/digits'
import { computeRowActions, type DocStatus } from '../lib/gridquery/actions'
import { moneyFa } from '../lib/money'

const DOCS = generateSampleDocs()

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
  const pushToast = useSessionStore((s) => s.pushToast)

  const doc = DOCS.find((d) => d.id === viewingDocId)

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

  const rows = getSampleJournalRows(doc.id)
  const history = getSampleDocHistory(doc.id, doc)
  const actions = computeRowActions(doc.status, useSessionStore.getState().rowPermissions, { preLedger: doc.pre_ledger })
  const debit = Number(doc.total_debit)
  const credit = Number(doc.total_credit)
  const balanced = debit === credit

  return (
    <PageFrame
      moduleLabel="مشاهده سند"
      title={`مشاهده سند ${doc.doc_no}`}
      contentLabel="نمای فقط‌خواندنی سند — داده نمونه"
      toolbar={
        <>
          {actions.map((a) => (
            <Button
              key={a}
              variant={a === 'edit' ? 'primary' : 'secondary'}
              size="sm"
              onClick={() =>
                pushToast({
                  type: 'info',
                  title: `${ACTION_LABEL[a]} — رفتار نمایشی`,
                  message: 'منطق واقعی عملیات سند Pending تا فاز ۵.',
                })
              }
            >
              {ACTION_LABEL[a]}
            </Button>
          ))}
          <Button variant="ghost" size="sm" onClick={backToDocuments}>
            بازگشت به فهرست
          </Button>
        </>
      }
    >
      <section className="hd-docview hd-surface-table" aria-label="نوار وضعیت سند">
        <span className="hd-docview__status">
          نوار وضعیت: <Badge tone={STATUS_TONE[doc.status]} dot={doc.status !== 'Locked'} lock={doc.status === 'Locked'}>{DOC_STATUS_LABEL[doc.status]}</Badge>
          {doc.status === 'Finalized' && (
            <span className="hd-docview__note">
              {doc.pre_ledger ? '— قطعی؛ بازگشایی پیش از ثبت دفاتر ممکن است' : '— قطعی پس از ثبت دفاتر؛ بازگشایی ممنوع (DEC-09)'}
            </span>
          )}
        </span>
      </section>

      <section className="hd-docview hd-glass-strong" aria-label="سربرگ سند">
        <dl className="hd-docview__grid">
          <div>
            <dt>شماره سند</dt>
            <dd>
              <bdi className="hd-isolate hd-tabular">{doc.doc_no}</bdi>
            </dd>
          </div>
          <div>
            <dt>تاریخ سند</dt>
            <dd>
              {formatJalali(doc.doc_date)} <span className="hd-docview__muted">({formatJalaliLong(doc.doc_date)})</span>
            </dd>
          </div>
          <div>
            <dt>سال مالی</dt>
            <dd>۱۴۰۵ (نمونه)</dd>
          </div>
          <div>
            <dt>نوع سند</dt>
            <dd>دستی (نمونه)</dd>
          </div>
          <div className="hd-docview__wide">
            <dt>شرح سند</dt>
            <dd>{doc.description || <span className="hd-docview__muted">بدون شرح</span>}</dd>
          </div>
          <div>
            <dt>ثبت‌کننده</dt>
            <dd>کاربر نمونه</dd>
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
              <tr key={r.rowNo}>
                <td className="hd-tabular">{toFaDigits(r.rowNo)}</td>
                <td>
                  <bdi className="hd-isolate">{r.accountCode}</bdi> — {r.accountName}
                </td>
                <td>{r.tafsil}</td>
                <td>{r.costCenter}</td>
                <td>{r.project}</td>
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
        <section className="hd-docview hd-glass" aria-label="تاریخچه سند">
          <h3 className="hd-docview__panel-title">تاریخچه سند</h3>
          <ol className="hd-docview__history">
            {history.map((h, i) => (
              <li key={i}>
                <span className="hd-docview__muted">{formatJalali(h.at)}</span> — {h.who}: {h.what}
              </li>
            ))}
          </ol>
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
        جمع سند: {moneyFa(debit)} — مبالغ ذخیره‌شده به ریال (DEC-05)؛ نمایش با واحد نشست.
      </p>
    </PageFrame>
  )
}
