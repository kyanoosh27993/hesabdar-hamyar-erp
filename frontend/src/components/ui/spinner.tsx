// حسابدار همیار ERP — اسپینر بارگذاری (توکن‌محور)
import type { SVGProps } from 'react'

export function IconSpinner(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      className={['hd-icon hd-icon-spin', props.className].filter(Boolean).join(' ')}
    >
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeOpacity="0.25" strokeWidth={2.4} />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" />
    </svg>
  )
}
