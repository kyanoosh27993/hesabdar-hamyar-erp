// حسابدار همیار ERP — دیالوگ‌های دامنه سند (فاز ۳.۵ — دستور صاحب برنامه)
// SortDocsModal: مرتب‌سازی بازه‌ای بر اساس تاریخ سند (شرط ثبت دائمی)
// CopyDocModal: کپی کامل سند به سال مالی دیگر/همان
// RowsCopyModal: کپی ردیف‌های انتخابی از یک سند به سند دیگر (همان سال یا سال دیگر)
// ImportRowsPicker: درون‌ریزی ردیف‌های یک سند به فرم ثبت/ویرایش جاری
import { useMemo, useState } from 'react'
import { Modal } from '../ui/Modal'
import { Button } from '../ui/Button'
import { Select } from '../ui/Select'
import { Checkbox } from '../ui/Checkbox'
import { ShamsiDateField } from '../ShamsiDateField'
import { useDomainStore } from '../../lib/domain/store'
import { compareIso } from '../../lib/iso/iso'
import type { SortPlan } from '../../lib/domain/numbering'
import { toFaDigits, groupFa } from '../../lib/digits'
import { moneyFa } from '../../lib/money'
import { formatJalali } from '../../lib/calendar/service'
import { DOC_TYPE_LABEL } from '../../lib/labels'
import type { Doc } from '../../lib/domain/model'

/* ---------- مرتب‌سازی اسناد: پیش‌نمایش تغییرات + خروجی PDF + ثبت با تأیید کاربر ---------- */
export interface SortDocsModalProps {
  open: boolean
  onClose: () => void
  /** اگر پر باشد، پس از ثبت موفق مرتب‌سازی این سند دائمی می‌شود (شرط صاحب برنامه) */
  finalizeDocIdAfterSort?: string
  /** پیشنهاد تاریخ تا — تاریخ سند در جریان قطعی‌کردن */
  suggestedToDate?: string
}

function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function SortDocsModal({ open, onClose, finalizeDocIdAfterSort, suggestedToDate }: SortDocsModalProps) {
  const activeFyId = useDomainStore((s) => s.activeFyId)
  const fy = useDomainStore((s) => s.fys.find((f) => f.id === s.activeFyId))
  const previewSortRange = useDomainStore((s) => s.previewSortRange)
  const sortRange = useDomainStore((s) => s.sortRange)
  const finalizeDoc = useDomainStore((s) => s.finalizeDoc)
  const [from, setFrom] = useState('')
  const [to, setTo] = useState(suggestedToDate ?? '')
  const [busy, setBusy] = useState(false)
  const [preview, setPreview] = useState<SortPlan | null>(null)
  const [applied, setApplied] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const validateRange = (): boolean => {
    if (!from || !to) {
      setError('هر دو تاریخ بازه الزامی است')
      return false
    }
    if (compareIso(from, to) > 0) {
      setError('تاریخ آغاز باید پیش از تاریخ پایان باشد')
      return false
    }
    return true
  }

  /** گام ۱ — نمایش لیست تغییرات پیش از هر اعمال (دستور صاحب برنامه) */
  const showPreview = () => {
    setError(null)
    setApplied(null)
    if (!validateRange()) return
    setPreview(previewSortRange(activeFyId, from, to))
  }

  /** گام ۲ — خروجی PDF از لیست تغییرات؛ از راه چاپ/ذخیره PDF مرورگر (بدون وابستگی بیرونی) */
  const exportPdf = () => {
    if (!preview) return
    const w = window.open('', '_blank', 'width=920,height=720')
    if (!w) {
      setError('گشودن پنجره چاپ ممکن نشد — مسدودکننده پنجره‌های بازشو را غیرفعال کنید.')
      return
    }
    // HDSVG — سند مستقل چاپ است (خارج از DOM برنامه)؛ استایل آن مشمول توکن‌های برنامه نیست
    w.document.write(`<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8">
<title>پیش‌نمایش تغییرات مرتب‌سازی اسناد</title>
<style>
  body { font-family: Tahoma, 'Segoe UI', sans-serif; direction: rtl; padding: 24px; color: #111; } /* HDSVG */
  h1 { font-size: 18px; margin: 0 0 4px; } /* HDSVG */
  .meta { font-size: 12px; color: #444; margin-bottom: 16px; } /* HDSVG */
  table { width: 100%; border-collapse: collapse; font-size: 12px; } /* HDSVG */
  th, td { border: 1px solid #999; padding: 6px 8px; text-align: right; } /* HDSVG */
  th { background: #eee; } /* HDSVG */
</style></head><body>
<h1>حسابدار همیار ERP — پیش‌نمایش تغییرات مرتب‌سازی اسناد</h1>
<div class="meta">سال مالی ${escapeHtml(fy?.label ?? '')} — بازه ${escapeHtml(from)} تا ${escapeHtml(to)} — تاریخ تهیه: ${new Date().toISOString().slice(0, 10)}</div>
${buildPreviewTableHtml(preview, fy?.label ?? '')}
<p class="meta">شماره جدیدِ هر سند پس از ثبتِ تغییرات، «شماره دائمی» سند خواهد بود؛ مرتب‌سازی بر اساس تاریخ سند انجام می‌شود.</p>
</body></html>`)
    w.document.close()
    w.focus()
    w.print()
  }

  /** گام ۳ — ثبت تغییرات مرتب‌سازی پس از مرور لیست و گرفتن خروجی */
  const applySort = async () => {
    if (!validateRange()) return
    setBusy(true)
    setError(null)
    try {
      const res = sortRange(activeFyId, from, to)
      if (res.op.ok) {
        setApplied(res.op.message)
        setPreview(null)
        if (finalizeDocIdAfterSort) {
          const fin = finalizeDoc(finalizeDocIdAfterSort)
          if (fin.ok) setApplied(`${res.op.message} — و سند انتخابی به ثبت دائمی رسید`)
          else setError(fin.reason)
        }
      } else {
        setError(res.op.reason)
      }
    } finally {
      setBusy(false)
    }
  }

  const covered = fy?.sortedRanges.some((r) => from && to && compareIso(r.from, from) <= 0 && compareIso(r.to, to) >= 0)

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={finalizeDocIdAfterSort ? 'مرتب‌سازی اسناد — پیش‌نیاز ثبت دائمی' : 'مرتب‌سازی اسناد (شماره‌گذاری دائمی)'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            بستن
          </Button>
          <Button variant="secondary" onClick={showPreview} disabled={busy}>
            نمایش پیش‌نمایش تغییرات
          </Button>
          {preview && (
            <Button variant="secondary" onClick={exportPdf}>
              خروجی PDF (از راه چاپ)
            </Button>
          )}
          {preview && (
            <Button variant="primary" loading={busy} onClick={() => void applySort()}>
              ثبت تغییرات مرتب‌سازی
            </Button>
          )}
        </>
      }
    >
      <p className="hd-sort-modal__note">
        مرتب‌سازی بر اساس <b>تاریخ سند</b> انجام می‌شود (نه تاریخ ثبت). پیش از هر تغییری، لیست «شماره فعلی → شماره دائمی
        جدید» نمایش داده می‌شود؛ پس از مرور و گرفتن خروجی PDF، با انتخاب «ثبت تغییرات مرتب‌سازی» شماره‌ها دائمی می‌شوند و در
        لاگ، شماره قبلی → شماره جدید هر سند درج می‌شود. بازه‌ای که قبلاً مرتب شده و سند جدیدی در آن ثبت نشده، شماره‌هایش
        تغییر نمی‌کند.
      </p>
      <div className="hd-sort-modal__fields">
        <ShamsiDateField label="از تاریخ (شمسی)" value={from} onChange={setFrom} id="sort-from" />
        <ShamsiDateField label="تا تاریخ (شمسی)" value={to} onChange={setTo} id="sort-to" />
      </div>
      {covered && !preview && (
        <p className="hd-sort-modal__hint">
          این بازه پیش‌تر مرتب‌شده است — فقط اگر سند جدیدی در بازه ثبت شده باشد شماره‌ها دوباره چیده می‌شوند.
        </p>
      )}
      {finalizeDocIdAfterSort && !preview && (
        <p className="hd-sort-modal__hint">
          پس از ثبت موفق مرتب‌سازی، سند انتخابی از ثبت موقت به ثبت دائمی گذار می‌کند (فقط اسناد مرتب‌شده مجاز به این گذارند).
        </p>
      )}
      {error && (
        <p className="hd-form-alert" role="alert">
          {error}
        </p>
      )}
      {preview && <SortPreviewList plan={preview} fyLabel={fy?.label ?? ''} />}
      {applied && (
        <p className="hd-sort-modal__result" role="status">
          {applied}
        </p>
      )}
    </Modal>
  )
}

/** جدول پیش‌نمایش در سند PDF — هر سند: از چه شماره‌ای به چه شماره دائمی‌ای می‌رسد */
function buildPreviewTableHtml(plan: SortPlan, fyLabel: string): string {
  const currentOf = (docId: string): { no: number; docDate: string } => {
    const renum = plan.result.renumbered.find((r) => r.docId === docId)
    if (renum) return { no: renum.from, docDate: renum.docDate }
    const doc = useDomainStore.getState().docs.find((d) => d.id === docId)
    return { no: doc?.docNo ?? 0, docDate: doc?.docDate ?? '' }
  }
  const body = plan.assignments
    .map((a) => {
      const cur = currentOf(a.docId)
      const state = cur.no === a.newNo ? 'بدون تغییر' : 'تغییر می‌کند'
      return `<tr><td>${cur.no}</td><td>${a.newNo} (${state})</td><td>${cur.docDate}</td><td>${escapeHtml(fyLabel)}</td></tr>`
    })
    .join('\n')
  const summary = `<tr><td colspan="4">جمع: ${plan.result.changedCount} سند شماره‌اش تغییر می‌کند؛ ${plan.result.newlySortedCount} سند نخستین شماره دائمی خود را می‌گیرد</td></tr>`
  return `<table><thead><tr><th>شماره فعلی (موقت/دائمی)</th><th>شماره دائمی جدید</th><th>تاریخ سند</th><th>سال مالی</th></tr></thead><tbody>\n${body}\n${summary}</tbody></table>`
}

/** لیست تغییرات درون دیالوگ — پیش از ثبت */
function SortPreviewList({ plan, fyLabel }: { plan: SortPlan; fyLabel: string }) {
  if (plan.result.skippedNoNewDocs) {
    return (
      <p className="hd-sort-modal__result" role="status">
        این بازه قبلاً مرتب‌شده است و هیچ سند جدیدی در آن ثبت نشده — پس شماره هیچ سندی تغییر نمی‌کند. می‌توانید بازه را تغییر
        دهید یا مستقیماً «ثبت تغییرات مرتب‌سازی» را انتخاب کنید.
      </p>
    )
  }
  const docs = useDomainStore.getState().docs
  const items = plan.assignments.map((a) => {
    const renum = plan.result.renumbered.find((r) => r.docId === a.docId)
    const doc = docs.find((d) => d.id === a.docId)
    return {
      docId: a.docId,
      currentNo: renum ? renum.from : (doc?.docNo ?? 0),
      newNo: a.newNo,
      docDate: renum?.docDate ?? doc?.docDate ?? '',
      description: doc?.description ?? '',
      changed: renum !== undefined,
    }
  })
  return (
    <div className="hd-sort-preview" role="region" aria-label="پیش‌نمایش تغییرات شماره‌گذاری" data-testid="sort-preview">
      <table className="hd-rows-table hd-sort-preview__table">
        <thead>
          <tr>
            <th scope="col">شماره فعلی (موقت/دائمی)</th>
            <th scope="col">شماره دائمی جدید</th>
            <th scope="col">تاریخ سند</th>
            <th scope="col">شرح سند</th>
          </tr>
        </thead>
        <tbody>
          {items.map((it) => (
            <tr key={it.docId} data-changed={it.changed ? '1' : '0'}>
              <td className="hd-tabular">{toFaDigits(it.currentNo)}</td>
              <td className="hd-tabular">{toFaDigits(it.newNo)}</td>
              <td>{formatJalali(it.docDate)}</td>
              <td>{it.description || 'بدون شرح'}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hd-sort-modal__hint">
        جمع: {toFaDigits(plan.result.changedCount)} سند شماره‌اش تغییر می‌کند؛ {toFaDigits(plan.result.newlySortedCount)} سند
        نخستین شماره دائمی خود را می‌گیرد — سال مالی {fyLabel}.
      </p>
    </div>
  )
}

/* ---------- کپی کامل سند ---------- */
export interface CopyDocModalProps {
  open: boolean
  onClose: () => void
  sourceDoc: Doc | undefined
}

export function CopyDocModal({ open, onClose, sourceDoc }: CopyDocModalProps) {
  const fys = useDomainStore((s) => s.fys)
  const copyDoc = useDomainStore((s) => s.copyDoc)
  const [fyId, setFyId] = useState('')
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!sourceDoc) return null
  const run = () => {
    setError(null)
    const res = copyDoc(sourceDoc.id, fyId || sourceDoc.fyId)
    if (res.ok) {
      setResult(res.message)
    } else {
      setError(res.reason)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="کپی کامل سند"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            بستن
          </Button>
          <Button variant="primary" onClick={run}>
            کپی سند
          </Button>
        </>
      }
    >
      <p className="hd-sort-modal__note">
        کپی کامل سند شماره {toFaDigits(sourceDoc.docNo)} با تمام {toFaDigits(sourceDoc.rows.length)} ردیف به یک سند موقت
        جدید — در همین سال مالی یا سال مالی دیگر.
      </p>
      <Select
        label="سال مالی مقصد"
        aria-label="سال مالی مقصد"
        value={fyId}
        onChange={(e) => setFyId(e.target.value)}
        options={[
          { value: '', label: '— انتخاب سال مالی (پیش‌فرض: سال جاری سند) —' },
          ...fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` })),
        ]}
      />
      {error && (
        <p className="hd-form-alert" role="alert">
          {error}
        </p>
      )}
      {result && (
        <p className="hd-sort-modal__result" role="status">
          {result}
        </p>
      )}
    </Modal>
  )
}

/* ---------- کپی ردیف‌های انتخابی به سند دیگر ---------- */
export interface RowsCopyModalProps {
  open: boolean
  onClose: () => void
  sourceDocId: string
}

export function RowsCopyModal({ open, onClose, sourceDocId }: RowsCopyModalProps) {
  const doc = useDomainStore((s) => s.docById(sourceDocId))
  const docs = useDomainStore((s) => s.docs)
  const fys = useDomainStore((s) => s.fys)
  const copyRowsToDoc = useDomainStore((s) => s.copyRowsToDoc)
  const [srcFyId, setSrcFyId] = useState('')
  const [targetFyId, setTargetFyId] = useState('')
  const [targetDocId, setTargetDocId] = useState('')
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [result, setResult] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const targets = useMemo(() => {
    const fy = targetFyId || doc?.fyId || ''
    return docs.filter((d) => d.fyId === fy && d.id !== sourceDocId && (d.status === 'Draft' || d.status === 'Reopened'))
  }, [docs, targetFyId, doc?.fyId, sourceDocId])

  if (!doc) return null

  const toggleRow = (rowId: string) =>
    setPicked((prev) => {
      const next = new Set(prev)
      if (next.has(rowId)) next.delete(rowId)
      else next.add(rowId)
      return next
    })

  const run = () => {
    setError(null)
    if (!targetDocId) {
      setError('سند مقصد را انتخاب کنید')
      return
    }
    if (picked.size === 0) {
      setError('حداقل یک ردیف انتخاب کنید')
      return
    }
    const res = copyRowsToDoc(sourceDocId, targetDocId, [...picked])
    if (res.ok) {
      setResult(res.message)
      setPicked(new Set())
    } else {
      setError(res.reason)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="کپی ردیف‌های سند به سند دیگر"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            بستن
          </Button>
          <Button variant="primary" onClick={run}>
            کپی ردیف‌های انتخابی
          </Button>
        </>
      }
    >
      <p className="hd-sort-modal__note">
        ردیف‌های انتخابی سند {toFaDigits(doc.docNo)} دقیقاً به همین شکل در سند مقصد (همان سال مالی یا سال مالی دیگر)
        درج می‌شوند؛ تراز سند مقصد کنترل می‌شود.
      </p>
      <Select
        label="سال مالی مبدأ"
        aria-label="سال مالی مبدأ"
        value={srcFyId}
        onChange={(e) => setSrcFyId(e.target.value)}
        options={fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` }))}
      />
      {srcFyId && srcFyId !== doc.fyId && (
        <p className="hd-sort-modal__hint">برای کپی از سال مالی دیگر، ابتدا سند مبدأ را از فهرست اسناد همان سال باز کنید.</p>
      )}
      <Select
        label="سال مالی مقصد"
        aria-label="سال مالی مقصد کپی ردیف"
        value={targetFyId}
        onChange={(e) => {
          setTargetFyId(e.target.value)
          setTargetDocId('')
        }}
        options={[
          { value: '', label: `پیش‌فرض: سال مالی سند جاری` },
          ...fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` })),
        ]}
      />
      <Select
        label="سند مقصد (موقت/بازگشایی‌شده)"
        aria-label="سند مقصد"
        value={targetDocId}
        onChange={(e) => setTargetDocId(e.target.value)}
        options={[
          { value: '', label: '— انتخاب سند مقصد —' },
          ...targets.slice(0, 200).map((d) => ({
            value: d.id,
            label: `سند ${toFaDigits(d.docNo)} — ${DOC_TYPE_LABEL[d.type] ?? d.type} — ${d.description || 'بدون شرح'}`,
          })),
        ]}
      />
      <div className="hd-rows-copy__list" role="group" aria-label="انتخاب ردیف‌ها برای کپی">
        {doc.rows.map((r) => (
          <div key={r.id} className="hd-rows-copy__item">
            <Checkbox
              checked={picked.has(r.id)}
              onChange={() => toggleRow(r.id)}
              label={`ردیف ${toFaDigits(r.rowNo)}: ${r.accountCode} ${r.accountName} — ${
                r.debit > 0 ? `بدهکار ${groupFa(r.debit)}` : `بستانکار ${groupFa(r.credit)}`
              }`}
              id={`copy-row-${r.rowNo}`}
            />
          </div>
        ))}
      </div>
      {error && (
        <p className="hd-form-alert" role="alert">
          {error}
        </p>
      )}
      {result && (
        <p className="hd-sort-modal__result" role="status">
          {result}
        </p>
      )}
    </Modal>
  )
}

/* ---------- درون‌ریزی ردیف‌ها به فرم ثبت/ویرایش ---------- */
export interface ImportRowsPickerProps {
  open: boolean
  onClose: () => void
  /** ردیف‌های انتخاب‌شده بدون شناسه store — به فرم اضافه می‌شوند و با ذخیره سند لاگ می‌گیرند */
  onPick: (rows: { accountCode: string; accountName: string; tafsil: string; costCenter: string; project: string; debit: number; credit: number }[]) => void
}

export function ImportRowsPicker({ open, onClose, onPick }: ImportRowsPickerProps) {
  const docs = useDomainStore((s) => s.docs)
  const fys = useDomainStore((s) => s.fys)
  const [fyId, setFyId] = useState('')
  const [srcDocId, setSrcDocId] = useState('')
  const [picked, setPicked] = useState<ReadonlySet<string>>(new Set())
  const [error, setError] = useState<string | null>(null)

  const fyDocs = useMemo(
    () => docs.filter((d) => (fyId ? d.fyId === fyId : true) && d.status !== 'Locked').sort((a, b) => compareIso(a.docDate, b.docDate)),
    [docs, fyId],
  )
  const srcDoc = docs.find((d) => d.id === srcDocId)

  const run = () => {
    setError(null)
    if (!srcDoc) {
      setError('سند مبدأ را انتخاب کنید')
      return
    }
    const rows = srcDoc.rows.filter((r) => picked.has(r.id))
    if (rows.length === 0) {
      setError('حداقل یک ردیف انتخاب کنید')
      return
    }
    onPick(rows.map((r) => ({ ...r })))
    onClose()
    setPicked(new Set())
    setSrcDocId('')
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="درون‌ریزی ردیف‌ها از سند دیگر"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            انصراف
          </Button>
          <Button variant="primary" onClick={run}>
            افزودن به سند جاری
          </Button>
        </>
      }
    >
      <p className="hd-sort-modal__note">
        ردیف‌های سند مبدأ (در هر سال مالی) دقیقاً با حساب/تفصیلی/مبالغ به سند جاری افزوده می‌شوند؛ پس از ذخیره، در لاگ
        تغییرات ثبت می‌شود.
      </p>
      <Select
        label="سال مالی مبدأ"
        aria-label="سال مالی سند مبدأ"
        value={fyId}
        onChange={(e) => {
          setFyId(e.target.value)
          setSrcDocId('')
        }}
        options={[
          { value: '', label: '— همه سال‌های مالی —' },
          ...fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` })),
        ]}
      />
      <Select
        label="سند مبدأ"
        aria-label="انتخاب سند مبدأ"
        value={srcDocId}
        onChange={(e) => {
          setSrcDocId(e.target.value)
          setPicked(new Set())
        }}
        options={[
          { value: '', label: '— انتخاب سند —' },
          ...fyDocs.slice(0, 200).map((d) => ({
            value: d.id,
            label: `سند ${toFaDigits(d.docNo)} (${formatJalali(d.docDate)}) — ${d.description || 'بدون شرح'}`,
          })),
        ]}
      />
      {srcDoc && (
        <div className="hd-rows-copy__list" role="group" aria-label="انتخاب ردیف‌های سند مبدأ">
          {srcDoc.rows.map((r) => (
            <div key={r.id} className="hd-rows-copy__item">
              <Checkbox
                checked={picked.has(r.id)}
                onChange={() =>
                  setPicked((prev) => {
                    const next = new Set(prev)
                    if (next.has(r.id)) next.delete(r.id)
                    else next.add(r.id)
                    return next
                  })
                }
                label={`${r.accountCode} ${r.accountName} — ${r.debit > 0 ? `بدهکار ${moneyFa(r.debit)}` : `بستانکار ${moneyFa(r.credit)}`}`}
                id={`import-row-${r.rowNo}`}
              />
            </div>
          ))}
        </div>
      )}
      {error && (
        <p className="hd-form-alert" role="alert">
          {error}
        </p>
      )}
    </Modal>
  )
}
