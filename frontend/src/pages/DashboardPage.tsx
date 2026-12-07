// حسابدار همیار ERP — صفحه مرجع ۱: داشبورد (فاز ۳.۵ — بند ۳۴)
// کارت‌های شاخص از store دامنه (شمارش واقعی اسناد به تفکیک وضعیت) + نمودارهای تحلیلی +
// فعالیت‌های اخیر از لاگ ممیزی — همه با داده نمونه برچسب‌دار؛ گلس Strong روی کارت‌ها.
import { useMemo, useState } from 'react'
import { PageFrame } from '../app/Workspace'
import { LineChart, BarChart, DonutChart, faCompactAmount, type ChartSeries } from '../components/charts/Charts'
import { getSamplePnl } from '../lib/sample/generate'
import { useDomainStore } from '../lib/domain/store'
import { DOC_STATUS_LABEL } from '../lib/labels'
import { moneyFa, displayMoney } from '../lib/money'
import { toFaDigits, percentFa } from '../lib/digits'
import { formatJalali } from '../lib/calendar/service'
import { useSessionStore } from '../store/session'
import { EmptyState } from '../components/ui/EmptyState'
import { Select } from '../components/ui/Select'

const pnl = getSamplePnl()

const STATUS_TONES = ['warning', 'info', 'success', 'muted', 'secondary'] as const

interface KpiCard {
  id: string
  title: string
  value: string
  hint?: string
}

export function DashboardPage() {
  const unit = useSessionStore((s) => s.moneyUnit)
  const docs = useDomainStore((s) => s.docs)
  const fys = useDomainStore((s) => s.fys)
  const activeFyId = useDomainStore((s) => s.activeFyId)
  const setActiveFy = useDomainStore((s) => s.setActiveFy)
  const audit = useDomainStore((s) => s.audit)
  const version = useDomainStore((s) => s.version)
  const [emptyMode, setEmptyMode] = useState(false)

  const fyDocs = useMemo(() => docs.filter((d) => d.fyId === activeFyId), [docs, activeFyId, version])
  void version

  const kpis = useMemo<KpiCard[]>(() => {
    const unitNow = useSessionStore.getState().moneyUnit
    const bank = 8_450_000_000
    const revenue = pnl.monthlyRevenue.reduce((a, b) => a + b, 0)
    const expense = pnl.monthlyExpense.reduce((a, b) => a + b, 0)
    const count = (st: string) => fyDocs.filter((d) => d.status === st).length
    const receivable = 3_120_000_000
    const payable = 2_480_000_000
    const budget = 12_000_000_000
    const today = new Date().toISOString().slice(0, 10)
    const todayDocs = fyDocs.filter((d) => d.docDate === today).length
    const sortedCount = fyDocs.filter((d) => d.sorted).length
    return [
      { id: 'bank', title: 'مانده بانک و صندوق', value: moneyFa(bank, unitNow), hint: 'نمونه — تجمیع صندوق و دو بانک' },
      { id: 'revenue', title: 'درآمد دوره', value: moneyFa(revenue, unitNow), hint: '۹ ماه اول ۱۴۰۵ (نمونه)' },
      { id: 'expense', title: 'هزینه دوره', value: moneyFa(expense, unitNow), hint: '۹ ماه اول ۱۴۰۵ (نمونه)' },
      { id: 'profit', title: 'سود و زیان دوره', value: moneyFa(revenue - expense, unitNow), hint: 'درآمد منهای هزینه (نمونه)' },
      { id: 'docs', title: 'تعداد اسناد', value: toFaDigits(fyDocs.length), hint: `سال مالی ${fys.find((f) => f.id === activeFyId)?.label ?? ''}` },
      { id: 'draft', title: 'اسناد موقت', value: toFaDigits(count('Draft') + count('Reopened')), hint: DOC_STATUS_LABEL.Draft },
      { id: 'permanent', title: 'اسناد ثبت دائمی', value: toFaDigits(count('Finalized')), hint: 'قابل قفل‌کردن (نمونه)' },
      { id: 'locked', title: 'اسناد قفل', value: toFaDigits(count('Locked')), hint: 'قفل‌شده نهایی' },
      { id: 'today', title: 'اسناد امروز', value: toFaDigits(todayDocs), hint: 'بر اساس تاریخ سند' },
      { id: 'sorted', title: 'اسناد مرتب‌شده', value: percentFa(Math.round((sortedCount / Math.max(fyDocs.length, 1)) * 100)), hint: `${toFaDigits(sortedCount)} سند با شماره دائمی` },
      { id: 'receivable', title: 'مطالبات', value: moneyFa(receivable, unitNow) },
      { id: 'payable', title: 'بدهی‌ها', value: moneyFa(payable, unitNow) },
      {
        id: 'budget',
        title: 'بودجه و عملکرد',
        value: percentFa(Math.round((revenue / budget) * 100)),
        hint: `از بودجه نمونه ${moneyFa(budget, unitNow)}`,
      },
    ]
  }, [fyDocs, fys, activeFyId])

  const revenueSeries: ChartSeries[] = [
    { label: 'درآمد', tone: 'primary', values: pnl.monthlyRevenue },
    { label: 'هزینه', tone: 'danger', values: pnl.monthlyExpense },
  ]
  const mix = pnl.expenseMix.map((m, i) => ({ label: m.label, value: m.value, tone: (['primary', 'secondary', 'info', 'muted'] as const)[i] ?? 'muted' }))

  const statusMix = useMemo(() => {
    const order: { key: keyof typeof DOC_STATUS_LABEL; tone: (typeof STATUS_TONES)[number] }[] = [
      { key: 'Draft', tone: 'warning' },
      { key: 'Approved', tone: 'info' },
      { key: 'Finalized', tone: 'success' },
      { key: 'Locked', tone: 'muted' },
      { key: 'Reopened', tone: 'secondary' },
    ]
    return order
      .map((o) => ({ label: DOC_STATUS_LABEL[o.key], value: fyDocs.filter((d) => d.status === o.key).length, tone: o.tone }))
      .filter((x) => x.value > 0)
  }, [fyDocs])

  const docCountByMonth = useMemo(() => {
    const buckets = new Array(pnl.months.length).fill(0)
    for (const d of fyDocs) {
      // سند نمونه در بازه ۱۴۰۵/۰۱..۰۹ است — توزیع بر اساس ماه شمسی نمونه (نمایشی)
      const idx = Math.min(Math.max(Number(d.docDate.slice(5, 7)) - 3, 0), buckets.length - 1)
      buckets[idx] += 1
    }
    return buckets
  }, [fyDocs])

  const recent = useMemo(() => audit.slice(-8).reverse(), [audit])

  return (
    <PageFrame
      moduleLabel="داشبورد"
      title="داشبورد"
      contentLabel="داشبورد — داده نمونه"
      toolbar={
        <>
          <Select
            aria-label="سال مالی داشبورد"
            value={activeFyId}
            onChange={(e) => setActiveFy(e.target.value)}
            options={fys.map((f) => ({ value: f.id, label: `سال مالی ${f.label}` }))}
          />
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
              <h3 className="hd-chart-card__title">وضعیت اسناد (داده زنده نمونه)</h3>
              {statusMix.length > 0 ? (
                <DonutChart items={statusMix} ariaLabel="نمودار دایره‌ای وضعیت اسناد" testId="chart-doc-status" />
              ) : (
                <EmptyState title="سندی در این سال مالی نیست" description="با ثبت اولین سند، نمودار وضعیت زنده می‌شود." />
              )}
            </article>
            <article className="hd-chart-card hd-glass-strong">
              <h3 className="hd-chart-card__title">تعداد اسناد به تفکیک ماه (داده زنده نمونه)</h3>
              <BarChart
                values={docCountByMonth}
                labels={pnl.months}
                ariaLabel="نمودار ستونی تعداد اسناد ماهانه"
                tone="primary"
                testId="chart-doc-count"
              />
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
            </article>
          </section>
          <section className="hd-chart-card hd-glass-strong hd-activity-card" aria-label="فعالیت‌های اخیر کاربران">
            <h3 className="hd-chart-card__title">فعالیت‌های اخیر (از لاگ ممیزی)</h3>
            {recent.length === 0 ? (
              <p className="hd-chart-card__foot">هنوز عملیاتی ثبت نشده است — با ثبت/ویرایش اسناد این بخش زنده می‌شود.</p>
            ) : (
              <ol className="hd-activity-list">
                {recent.map((e) => (
                  <li key={e.id} className="hd-activity-list__item">
                    <span className="hd-activity-list__meta hd-tabular">
                      {formatJalali(e.at)} — ساعت {e.at.slice(11, 19)}
                    </span>
                    <span className="hd-activity-list__text">{`${e.user} — ${e.summary}`}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </>
      )}
    </PageFrame>
  )
}
