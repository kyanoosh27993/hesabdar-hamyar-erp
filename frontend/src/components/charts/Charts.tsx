// حسابدار همیار ERP — نمودارهای SVG توکن‌محور (گام ۷ بند ۶۲؛ DESIGN_SYSTEM بخش ۴.۱ کارت داشبورد)
// همه رنگ‌ها از توکن‌های semantic؛ ارقام فارسی + tabular-nums؛ role="img" + aria-label فارسی؛
// هر خط هندسه SVG با کامنت HDSVG علامت‌گذاری شده (معافیت گارد مقدار خام).
import { useId } from 'react'
import type { HdTone } from '../ui/Badge'
import { groupFa, toFaDigits, percentFa } from '../../lib/digits'

const TONE_VAR: Record<HdTone, string> = {
  primary: 'var(--hd-color-primary)',
  secondary: 'var(--hd-color-secondary)',
  success: 'var(--hd-color-success)',
  warning: 'var(--hd-color-warning)',
  danger: 'var(--hd-color-danger)',
  info: 'var(--hd-color-info)',
  muted: 'var(--hd-color-text-secondary)',
}

function strokeStyle(tone: HdTone): React.CSSProperties {
  return { stroke: TONE_VAR[tone], fill: 'none' }
}

function fillStyle(tone: HdTone): React.CSSProperties {
  return { fill: TONE_VAR[tone] }
}

const TEXT_STYLE: React.CSSProperties = {
  fill: 'var(--hd-color-text-secondary)',
  fontSize: 'var(--hd-font-table)',
}

/** نمایش فشرده مبالغ محورها — ارقام فارسی */
export function faCompactAmount(value: number): string {
  const abs = Math.abs(value)
  if (abs >= 1e9) return `${toFaDigits((value / 1e9).toFixed(1)).replace('.', '٫')} میلیارد`
  if (abs >= 1e6) return `${toFaDigits(Math.round(value / 1e6))} میلیون`
  return groupFa(value)
}

export interface ChartSeries {
  label: string
  values: number[]
  tone: HdTone
}

export function ChartLegend({ series }: { series: { label: string; tone: HdTone }[] }) {
  return (
    <ul className="hd-chart-legend">
      {series.map((s) => (
        <li key={s.label} className="hd-chart-legend__item">
          <span className="hd-chart-legend__chip" style={fillStyle(s.tone)} aria-hidden="true" />
          <span className="hd-chart-legend__label">{s.label}</span>
        </li>
      ))}
    </ul>
  )
}

export interface LineChartProps {
  series: ChartSeries[]
  labels: string[]
  ariaLabel: string
  testId?: string
}

export function LineChart({ series, labels, ariaLabel, testId }: LineChartProps) {
  const titleId = useId()
  const w = 360
  const h = 150
  const padX = 34
  const padTop = 8
  const padBottom = 24
  const innerW = w - padX - 8
  const innerH = h - padTop - padBottom
  const all = series.flatMap((s) => s.values)
  const max = Math.max(...all, 1)
  const count = labels.length
  const xAt = (i: number) => padX + (innerW * i) / Math.max(count - 1, 1)
  const yAt = (v: number) => padTop + innerH - (innerH * v) / max
  const ticks = [0, max / 2, max]
  return (
    <figure className="hd-chart" data-testid={testId}>
      <svg
        viewBox="0 0 360 150"
        role="img"
        aria-labelledby={titleId}
        className="hd-chart__svg hd-tabular"
      >
        <title id={titleId}>{ariaLabel}</title>
        {ticks.map((t, i) => (
          <g key={i}>
            {/* HDSVG */} <line x1={padX} x2={w - 8} y1={yAt(t)} y2={yAt(t)} style={{ stroke: 'var(--hd-color-border)' }} strokeWidth={1} />
            {/* HDSVG */} <text x={padX - 4} y={yAt(t) + 3} textAnchor="end" style={TEXT_STYLE}>
              {faCompactAmount(t)}
            </text>
          </g>
        ))}
        {series.map((s) => {
          const points = s.values.map((v, i) => `${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ')
          return (
            <g key={s.label}>
              {/* HDSVG */} <polyline points={points} style={strokeStyle(s.tone)} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              {s.values.map((v, i) => (
                /* HDSVG */ <circle key={i} cx={xAt(i)} cy={yAt(v)} r={2.4} style={fillStyle(s.tone)}>
                  <title>{`${s.label} — ${labels[i]}: ${groupFa(v)}`}</title>
                </circle>
              ))}
            </g>
          )
        })}
        {labels.map((l, i) => (
          <g key={l}>
            {/* HDSVG */} <text x={xAt(i)} y={h - 8} textAnchor="middle" style={TEXT_STYLE}>
              {i % 2 === 0 ? l : ''}
            </text>
          </g>
        ))}
      </svg>
      <figcaption className="hd-visually-hidden">{ariaLabel}</figcaption>
      <ChartLegend series={series} />
    </figure>
  )
}

export interface BarChartProps {
  values: number[]
  labels: string[]
  ariaLabel: string
  tone?: HdTone
  testId?: string
}

export function BarChart({ values, labels, ariaLabel, tone = 'primary', testId }: BarChartProps) {
  const titleId = useId()
  const w = 360
  const h = 150
  const padX = 34
  const padTop = 8
  const padBottom = 24
  const innerW = w - padX - 8
  const innerH = h - padTop - padBottom
  const max = Math.max(...values, 1)
  const count = values.length
  const slot = innerW / Math.max(count, 1)
  const barW = slot * 0.55
  const zeroY = padTop + innerH
  return (
    <figure className="hd-chart" data-testid={testId}>
      <svg viewBox="0 0 360 150" role="img" aria-labelledby={titleId} className="hd-chart__svg hd-tabular">
        <title id={titleId}>{ariaLabel}</title>
        {[0, max / 2, max].map((t, i) => (
          <g key={i}>
            {/* HDSVG */} <line x1={padX} x2={w - 8} y1={zeroY - (innerH * t) / max} y2={zeroY - (innerH * t) / max} style={{ stroke: 'var(--hd-color-border)' }} strokeWidth={1} />
            {/* HDSVG */} <text x={padX - 4} y={zeroY - (innerH * t) / max + 3} textAnchor="end" style={TEXT_STYLE}>
              {faCompactAmount(t)}
            </text>
          </g>
        ))}
        {values.map((v, i) => {
          const barH = (innerH * v) / max
          return (
            /* HDSVG */ <rect
              key={i}
              x={padX + slot * i + (slot - barW) / 2}
              y={zeroY - barH}
              width={barW}
              height={barH}
              rx={2}
              style={fillStyle(tone)}
            >
              <title>{`${labels[i]}: ${groupFa(v)}`}</title>
            </rect>
          )
        })}
        {labels.map((l, i) => (
          /* HDSVG */ <text key={l} x={padX + slot * i + slot / 2} y={h - 8} textAnchor="middle" style={TEXT_STYLE}>
            {i % 2 === 0 ? l : ''}
          </text>
        ))}
      </svg>
      <figcaption className="hd-visually-hidden">{ariaLabel}</figcaption>
    </figure>
  )
}

export interface DonutItem {
  label: string
  value: number
  tone: HdTone
}

export function DonutChart({ items, ariaLabel, testId }: { items: DonutItem[]; ariaLabel: string; testId?: string }) {
  const titleId = useId()
  const total = items.reduce((a, b) => a + b.value, 0) || 1
  const r = 42
  const c = 2 * Math.PI * r
  let acc = 0
  return (
    <figure className="hd-chart hd-chart--donut" data-testid={testId}>
      <svg viewBox="0 0 110 110" role="img" aria-labelledby={titleId} className="hd-chart__svg hd-tabular">
        <title id={titleId}>{ariaLabel}</title>
        {/* HDSVG */} <circle cx="55" cy="55" r={r} style={{ stroke: 'var(--hd-color-bg-secondary)', fill: 'none' }} strokeWidth={14} />
        {items.map((it) => {
          const frac = it.value / total
          const dash = `${(c * frac).toFixed(2)} ${(c * (1 - frac)).toFixed(2)}`
          const offset = (-c * acc).toFixed(2)
          acc += frac
          return (
            /* HDSVG */ <circle
              key={it.label}
              cx="55"
              cy="55"
              r={r}
              style={strokeStyle(it.tone)}
              strokeWidth={14}
              strokeDasharray={dash}
              strokeDashoffset={offset}
              transform="rotate(-90 55 55)"
            >
              <title>{`${it.label}: ${percentFa(frac * 100, 1)}`}</title>
            </circle>
          )
        })}
        {/* HDSVG */} <text x="55" y="52" textAnchor="middle" style={{ ...TEXT_STYLE, fill: 'var(--hd-color-text-primary)' }}>
          {faCompactAmount(total)}
        </text>
        {/* HDSVG */} <text x="55" y="66" textAnchor="middle" style={TEXT_STYLE}>
          جمع دوره
        </text>
      </svg>
      <figcaption className="hd-visually-hidden">{ariaLabel}</figcaption>
      <ul className="hd-chart-legend">
        {items.map((it) => (
          <li key={it.label} className="hd-chart-legend__item">
            <span className="hd-chart-legend__chip" style={fillStyle(it.tone)} aria-hidden="true" />
            <span className="hd-chart-legend__label">{`${it.label} — ${percentFa((it.value / total) * 100, 1)}`}</span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
