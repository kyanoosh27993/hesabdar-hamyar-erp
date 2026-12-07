// حسابدار همیار ERP — سازنده CSV با UTF-8 BOM (Q11؛ DESIGN_SYSTEM بخش ۱۲ بند ۵)
// خروجی: ستون تاریخ ISO قابل‌پردازش + ستون نمایش شمسی جداگانه؛ اعداد لاتین خام (بانک/ذخیره‌سازی — قانون ۱).
// این فایل استثنای مستند گارد Shamsi است (src/lib/export — همان قاعده آداپتور export قرارداد).
import { formatJalali } from '../calendar/service'

export interface CsvColumn<TRow> {
  /** عنوان ستون در سطر سرصفحه */
  label: string
  /** مقدار خام سلول — اعداد لاتین و تاریخ ISO از همین‌جا می‌آیند */
  value: (row: TRow) => string
}

function escapeCell(raw: string): string {
  const v = raw ?? ''
  return `"${String(v).replace(/"/g, '""')}"`
}

/** ساخت محتوای CSV: BOM + سرصفحه فارسی + ردیف‌ها (CRLF) */
export function buildCsv<TRow>(columns: CsvColumn<TRow>[], rows: readonly TRow[]): string {
  const head = columns.map((c) => escapeCell(c.label)).join(',')
  const body = rows.map((r) => columns.map((c) => escapeCell(c.value(r))).join(',')).join('\r\n')
  return `\uFEFF${head}\r\n${body}\r\n`
}

/**
 * ستون‌های تاریخ: هم ستون ISO (قابل پردازش در Excel — Q11) و هم ستون نمایش شمسی.
 * ورودی مقدار ISO میلادی ذخیره‌سازی است (DEC-06) و خروجی نمایشی شمسی از سرویس مرکزی تقویم می‌آید.
 */
export function dateCsvColumns<TRow>(
  label: string,
  getIso: (row: TRow) => string,
): CsvColumn<TRow>[] {
  return [
    { label: `${label} (ISO)`, value: (r) => getIso(r) },
    { label: `${label} (شمسی)`, value: (r) => formatJalali(getIso(r)) },
  ]
}

/** دانلود سمت مرورگر — فاز ۳ فقط کلاینت؛ فایل‌نام شمسی از سرویس تقویم */
export function downloadCsv(filename: string, content: string): void {
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
