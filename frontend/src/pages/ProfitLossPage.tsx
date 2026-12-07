// حسابدار همیار ERP — صفحه مرجع ۴: گزارش سود و زیان (گام ۱۰ بند ۶۲؛ بند ۳۸)
// چیدمان گزارش با فیلتر دوره شمسی؛ سورت + جستجو + جمع ستون‌های عددی (معادل قانون ۵ RULES)؛
// آماده اتصال به Read Model سرور فاز ۵؛ چیدمان چاپ‌پذیر مطابق بخش ۱۲ DESIGN_SYSTEM.
import { useMemo, useState } from 'react'
import { PageFrame } from '../app/Workspace'
import { ShamsiDateField } from '../components/ShamsiDateField'
import { Select } from '../components/ui/Select'
import { Button } from '../components/ui/Button'
import { EmptyState, Skeleton } from '../components/ui/EmptyState'
import { getSamplePnl, type PnlLine } from '../lib/sample/generate'
import { displayMoney, moneyFa } from '../lib/money'
import { groupFa, percentFa } from '../lib/digits'
import { normalizeFa } from '../lib/gridquery/engine'
import { useSessionStore } from '../store/session'
import { todayIso } from '../lib/iso/iso'
import { formatJalali } from '../lib/calendar/service'
import { IconChevronUp, IconChevronDown } from '../components/icons'

type ViewMode = 'data' | 'empty' | 'loading' | 'error'
type SortDir = 'asc' | 'desc'

const pnl = getSamplePnl()

export function ProfitLossPage() {
  const moneyUnit = useSessionStore((s) => s.moneyUnit)
  const [mode, setMode] = useState<ViewMode>('data')
  const [fromIso, setFromIso] = useState('2026-03-21')
  const [toIso_, setToIso] = useState(todayIso())
  const [search, setSearch] = useState('')
  const [sortField, setSortField] = useState<{ idx: number; dir: SortDir } | null>(null)

  const colSum = useMemo(() => {
    const sums = Array.from({ length: pnl.months.length }, () => 0)
    for (const line of pnl.lines) {
      if (line.level === 1 && line.code === '5') continue // جمع هزینه در سطر جمع کل می‌آید
      line.amounts.forEach((v, i) => (sums[i] += v))
    }
    return sums
  }, [])

  const rows = useMemo(() => {
    let list = pnl.lines.filter((l) => normalizeFa(l.title).includes(normalizeFa(search)))
    if (sortField) {
      const { idx, dir } = sortField
      list = [...list].sort((a, b) => (dir === 'asc' ? a.amounts[idx] - b.amounts[idx] : b.amounts[idx] - a.amounts[idx]))
    }
    return list
  }, [search, sortField])

  const totalRevenue = pnl.monthlyRevenue.reduce((a, b) => a + b, 0)
  const totalExpense = pnl.monthlyExpense.reduce((a, b) => a + b, 0)
  const profitMargin = Math.round((totalRevenue - totalExpense) / Math.max(1, totalRevenue) * 100)

  const toggleSort = (idx: number) => {
    setSortField((cur) =>
      !cur || cur.idx !== idx ? { idx, dir: 'asc' } : cur.dir === 'asc' ? { idx, dir: 'desc' } : null,
    )
  }

  const lineClass = (line: PnlLine) =>
    line.code === '4' || line.code === '5' ? 'hd-pnl__row hd-pnl__row--total' : 'hd-pnl__row'

  return (
    <PageFrame
      moduleLabel="گزارش سود و زیان"
      title="گزارش سود و زیان"
      contentLabel="گزارش سود و زیان — داده نمونه"
      toolbar={
        <>
          <Select
            aria-label="حالت نمایش گزارش (نمونه)"
            value={mode}
            options={[
              { value: 'data', label: 'داده (نمونه)' },
              { value: 'empty', label: 'خالی' },
              { value: 'loading', label: 'بارگذاری' },
              { value: 'error', label: 'خطا' },
            ]}
            onChange={(e) => setMode(e.target.value as ViewMode)}
          />
          <ShamsiDateField label="از تاریخ" value={fromIso} onChange={setFromIso} testId="pnl-from" />
          <ShamsiDateField label="تا تاریخ" value={toIso_} onChange={setToIso} testId="pnl-to" />
          <input
            className="hd-input"
            aria-label="جستجوی عنوان سطر گزارش"
            placeholder="جستجوی عنوان…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Button variant="secondary" size="sm" onClick={() => window.print()}>
            چاپ گزارش
          </Button>
        </>
      }
    >
      {mode === 'loading' && (
        <div className="hd-pnl hd-pnl--loading" aria-live="polite" aria-busy="true">
          <Skeleton className="hd-skeleton--block" />
          <SkeletonText lines={6} />
        </div>
      )}
      {mode === 'error' && (
        <EmptyState
          icon={<span aria-hidden="true">⚠</span>}
          title="گزارش در دسترس نیست"
          description="خطای نمونه برای طراحی حالت خطا — در فاز ۵ Read Model سرور و Retry واقعی دارد."
          tone="danger"
          action={{ label: 'تلاش دوباره', onClick: () => setMode('data') }}
        />
      )}
      {mode === 'empty' && (
        <EmptyState
          title="گزارشی برای این دوره نیست"
          description="دوره مالی دیگری را انتخاب کنید یا فیلترها را پاک کنید."
        />
      )}
      {mode === 'data' && (
        <div className="hd-pnl" data-testid="pnl-table">
          <p className="hd-pnl__period">
            دوره گزارش: {formatJalali(fromIso)} تا {formatJalali(toIso_)} — داده نمونه ۹ ماه اول ۱۴۰۵
          </p>
          <table className="hd-pnl__table">
            <caption className="hd-visually-hidden">سطرهای درآمد، بهای تمام‌شده و هزینه به تفکیک ماه</caption>
            <thead>
              <tr>
                <th scope="col">سطر گزارش</th>
                {pnl.months.map((m, i) => (
                  <th scope="col" key={m} aria-sort={sortField?.idx === i ? (sortField.dir === 'asc' ? 'ascending' : 'descending') : undefined}>
                    <button type="button" className="hd-pnl__sort" onClick={() => toggleSort(i)} aria-label={`مرتب‌سازی بر اساس ${m}`}>
                      {m}
                      {sortField?.idx === i ? (
                        sortField.dir === 'asc' ? (
                          <IconChevronUp />
                        ) : (
                          <IconChevronDown />
                        )
                      ) : null}
                    </button>
                  </th>
                ))}
                <th scope="col">جمع دوره</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((line) => (
                <tr key={line.code} className={lineClass(line)}>
                  <th scope="row">
                    {line.level === 1 ? <strong>{line.title}</strong> : <span>{line.title}</span>}
                    <bdi className="hd-isolate hd-pnl__code">{line.code}</bdi>
                  </th>
                  {line.amounts.map((v, i) => (
                    <td key={i} className="hd-tabular hd-pnl__num">
                      {groupFa(displayMoney(v, moneyUnit).amount)}
                    </td>
                  ))}
                  <td className="hd-tabular hd-pnl__num hd-pnl__num--sum">{groupFa(displayMoney(line.amounts.reduce((a, b) => a + b, 0), moneyUnit).amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">جمع ستون‌های عددی</th>
                {colSum.map((v, i) => (
                  <td key={i} className="hd-tabular hd-pnl__num">
                    {groupFa(displayMoney(v, moneyUnit).amount)}
                  </td>
                ))}
                <td className="hd-tabular hd-pnl__num hd-pnl__num--sum">{groupFa(displayMoney(colSum.reduce((a, b) => a + b, 0), moneyUnit).amount)}</td>
              </tr>
              <tr className="hd-pnl__row--total">
                <th scope="row">سود و زیان دوره</th>
                <td colSpan={pnl.months.length + 1} className="hd-tabular hd-pnl__num">
                  {moneyFa(totalRevenue - totalExpense, moneyUnit)} — حاشیه سود: {percentFa(profitMargin)}
                </td>
              </tr>
            </tfoot>
          </table>
          <p className="hd-page-footnote hd-no-print">
            در فاز ۵ این گزارش به Read Model سرور متصل می‌شود؛ خروجی Excel با ستون تاریخ ISO قابل‌پردازش + ستون نمایش شمسی (Q11) در همان فاز اضافه می‌شود.
          </p>
        </div>
      )}
    </PageFrame>
  )
}

function SkeletonText({ lines }: { lines: number }) {
  return (
    <div aria-hidden="true">
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className="hd-skeleton--line" />
      ))}
    </div>
  )
}
