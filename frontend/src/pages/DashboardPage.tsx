// حسابدار همیار ERP — صفحه مرجع ۱: داشبورد (گام ۷ بند ۶۲؛ بند ۳۴)
// کارت‌های پیشنهادی + نمودارهای تحلیلی — همه با داده نمونه برچسب‌دار؛ گلس Strong روی کارت‌ها.
import { useMemo } from 'react'
import { PageFrame } from '../app/Workspace'
import { LineChart, BarChart, DonutChart, faCompactAmount, type ChartSeries } from '../components/charts/Charts'
import { getSamplePnl } from '../lib/sample/generate'
import { generateSampleDocs } from '../lib/sample/generate'
import { DOC_STATUS_LABEL } from '../lib/labels'
import { moneyFa, displayMoney } from '../lib/money'
import { toFaDigits, percentFa } from '../lib/digits'
import { useSessionStore } from '../store/session'
import { EmptyState } from '../components/ui/EmptyState'
import { Select } from '../components/ui/Select'
import { useState } from 'react'

const pnl = getSamplePnl()
const DOCS = generateSampleDocs()

interface KpiCard {
  id: string
  title: string
  value: string
  hint?: string
}

function useKpis(): KpiCard[] {
  return useMemo(() => {
    const unit = useSessionStore.getState().moneyUnit
    const bank = 8_450_000_000
    const revenue = pnl.monthlyRevenue.reduce((a, b) => a + b, 0)
    const expense = pnl.monthlyExpense.reduce((a, b) => a + b, 0)
    const draft = DOCS.filter((d) => d.status === 'Draft').length
    const approvedPending = DOCS.filter((d) => d.status === 'Approved').length
    const receivable = 3_120_000_000
    const payable = 2_480_000_000
    const budget = 12_000_000_000
    return [
      { id: 'bank', title: 'مانده بانک و صندوق', value: moneyFa(bank, unit), hint: 'نمونه — تجمیع صندوق و دو بانک' },
      { id: 'revenue', title: 'درآمد دوره', value: moneyFa(revenue, unit), hint: '۹ ماه اول ۱۴۰۵ (نمونه)' },
      { id: 'expense', title: 'هزینه دوره', value: moneyFa(expense, unit), hint: '۹ ماه اول ۱۴۰۵ (نمونه)' },
      { id: 'profit', title: 'سود و زیان دوره', value: moneyFa(revenue - expense, unit), hint: 'درآمد منهای هزینه (نمونه)' },
      { id: 'docs', title: 'تعداد اسناد', value: toFaDigits(DOCS.length), hint: 'کل اسناد نمونه' },
      { id: 'draft', title: 'اسناد موقت', value: toFaDigits(draft), hint: DOC_STATUS_LABEL.Draft },
      { id: 'pending', title: 'اسناد در انتظار تأیید', value: toFaDigits(approvedPending), hint: DOC_STATUS_LABEL.Approved },
      { id: 'receivable', title: 'مطالبات', value: moneyFa(receivable, unit) },
      { id: 'payable', title: 'بدهی‌ها', value: moneyFa(payable, unit) },
      {
        id: 'budget',
        title: 'بودجه و عملکرد',
        value: percentFa(Math.round((revenue / budget) * 100)),
        hint: `از بودجه نمونه ${moneyFa(budget, unit)}`,
      },
    ]
  }, [])
}

export function DashboardPage() {
  const unit = useSessionStore((s) => s.moneyUnit)
  const kpis = useKpis()
  const [emptyMode, setEmptyMode] = useState(false)

  const revenueSeries: ChartSeries[] = [
    { label: 'درآمد', tone: 'primary', values: pnl.monthlyRevenue },
    { label: 'هزینه', tone: 'danger', values: pnl.monthlyExpense },
  ]
  const profitSeries: ChartSeries[] = [{ label: 'سود ماهانه', tone: 'success', values: pnl.monthlyProfit }]
  const mix = pnl.expenseMix.map((m, i) => ({ label: m.label, value: m.value, tone: (['primary', 'secondary', 'info', 'muted'] as const)[i] ?? 'muted' }))

  return (
    <PageFrame
      moduleLabel="داشبورد"
      title="داشبورد"
      contentLabel="داشبورد — داده نمونه"
      toolbar={
        <>
          <Select
            aria-label="حالت نمایش داشبورد (نمونه)"
            value={emptyMode ? 'empty' : 'data'}
            options={[
              { value: 'data', label: 'حالت داده (نمونه)' },
              { value: 'empty', label: 'حالت خالی (نمونه)' },
            ]}
            onChange={(e) => setEmptyMode(e.target.value === 'empty')}
          />
          <span className="hd-toolbar__note">واحد نمایش: {unit === 'rial' ? 'ریال' : 'تومان'}</span>
        </>
      }
    >
      {emptyMode ? (
        <EmptyState
          icon={<span aria-hidden="true">◎</span>}
          title="داشبورد خالی است"
          description="با ثبت اولین اسناد و تنظیم دوره مالی، کارت‌ها و نمودارها اینجا نمایش داده می‌شوند."
        />
      ) : (
        <>
          <section className="hd-kpi-grid" aria-label="کارت‌های شاخص داشبورد">
            {kpis.map((k) => (
              <article key={k.id} className="hd-kpi hd-glass-strong" aria-label={`${k.title}: ${k.value}`}>
                <h3 className="hd-kpi__title">{k.title}</h3>
                <p className="hd-kpi__value hd-tabular">{k.value}</p>
                {k.hint && <p className="hd-kpi__hint">{k.hint}</p>}
              </article>
            ))}
          </section>
          <section className="hd-chart-grid" aria-label="نمودارهای تحلیلی داشبورد">
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">روند درآمد و هزینه — ۹ ماه اول ۱۴۰۵ (نمونه)</h3>
              <LineChart series={revenueSeries} labels={pnl.months} ariaLabel="نمودار خطی روند درآمد و هزینه ماهانه" testId="chart-rev-exp" />
              <p className="hd-chart-card__foot">
                بیشترین درآمد: {faCompactAmount(Math.max(...pnl.monthlyRevenue))} — کمترین: {faCompactAmount(Math.min(...pnl.monthlyRevenue))}
              </p>
            </article>
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">سود و زیان ماهانه (نمونه)</h3>
              <BarChart values={pnl.monthlyProfit} labels={pnl.months} ariaLabel="نمودار ستونی سود ماهانه" tone="success" testId="chart-profit" />
            </article>
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">ترکیب هزینه‌ها (نمونه)</h3>
              <DonutChart items={mix} ariaLabel="نمودار دایره‌ای ترکیب هزینه‌ها" testId="chart-mix" />
            </article>
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">جریان نقدی عملیاتی (نمونه)</h3>
              <LineChart
                series={[{ label: 'جریان نقدی', tone: 'info', values: pnl.monthlyProfit.map((p, i) => p - Math.round(pnl.monthlyExpense[i] * 0.02)) }]}
                labels={pnl.months}
                ariaLabel="نمودار خطی جریان نقدی"
                testId="chart-cash"
              />
              <p className="hd-chart-card__foot">
                میانگین ماهانه: {displayMoney(Math.round(pnl.monthlyProfit.reduce((a, b) => a + b, 0) / pnl.monthlyProfit.length), unit).amount}
              </p>
            </article>
          </section>
          <section className="hd-chart-grid" aria-label="عملکرد شعب و بودجه">
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">عملکرد شعب (نمونه)</h3>
              <BarChart
                values={[4_200_000_000, 3_100_000_000, 1_800_000_000]}
                labels={['ستاد مرکزی', 'شعبه تهران', 'شعبه مشهد']}
                ariaLabel="نمودار ستونی عملکرد شعب"
                tone="primary"
                testId="chart-branches"
              />
            </article>
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">بودجه در برابر عملکرد (نمونه)</h3>
              <LineChart
                series={[
                  { label: 'بودجه تجمعی', tone: 'muted', values: pnl.months.map((_, i) => Math.round((12_000_000_000 / 9) * (i + 1))) },
                  { label: 'عملکرد تجمعی', tone: 'success', values: pnl.monthlyRevenue.map((_, i) => pnl.monthlyRevenue.slice(0, i + 1).reduce((a, b) => a + b, 0)) },
                ]}
                labels={pnl.months}
                ariaLabel="نمودار بودجه در برابر عملکرد"
                testId="chart-budget"
              />
              {profitSeries.length > 0 && <span className="hd-visually-hidden">سری سود ماهانه موجود است</span>}
            </article>
          </section>
        </>
      )}
    </PageFrame>
  )
}
