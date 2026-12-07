// حسابدار همیار ERP — نوار ثابت برچسب داده نمونه (DEC-10 + Q13؛ PHASE3_PLAN بخش ۶)
// روی همه صفحات دارای داده نمونه رندر می‌شود؛ هیچ قابلیتی «نهایی» اعلام نمی‌شود.
import { SAMPLE_DATA_LABEL, SAMPLE_DATA_NOTE } from '../lib/labels'
import { IconInfo } from './icons'

/** تفکیک برچسب قراردادی به بخش لاتین (isolate) و بخش فارسی برای ترتیب صحیح BiDi */
export function SampleDataLabelParts() {
  const [latin, rest] = SAMPLE_DATA_LABEL.split('—')
  return (
    <>
      <bdi className="hd-isolate">{latin.trim()}</bdi>
      <span aria-hidden="true"> — </span>
      <span>{(rest ?? '').trim()}</span>
    </>
  )
}

export function SampleDataBanner() {
  return (
    <div className="hd-sample-banner hd-no-print" role="note" aria-label={SAMPLE_DATA_NOTE}>
      <IconInfo className="hd-sample-banner__icon" />
      <span className="hd-sample-banner__label">
        <SampleDataLabelParts />
      </span>
      <span className="hd-sample-banner__note">{SAMPLE_DATA_NOTE}</span>
    </div>
  )
}
