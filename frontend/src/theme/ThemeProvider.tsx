// حسابدار همیار ERP — Theme System (گام ۲ بند ۶۲؛ DESIGN_SYSTEM بخش ۳/۴.۳)
// store Zustand: theme/effects/density؛ اعمال روی <html> با data-theme/data-effects/data-density؛
// ذخیره در localStorage (hd-theme / hd-effects-reduced / hd-density)؛ prefers-color-scheme فقط در مقدار اولیه
// (اسکریپت ضد FOUC در index.html موجود است و همین کلیدها را می‌خواند).
import { useEffect, type ReactNode } from 'react'
import { create } from 'zustand'

export type HdTheme = 'dark' | 'light'
export type HdDensity = 'compact' | 'comfortable'

const LS_THEME = 'hd-theme'
const LS_REDUCED = 'hd-effects-reduced'
const LS_DENSITY = 'hd-density'

function readStoredTheme(): HdTheme {
  try {
    const v = localStorage.getItem(LS_THEME)
    if (v === 'dark' || v === 'light') return v
  } catch {
    /* حافظه در دسترس نیست — پیش‌فرض تیره */
  }
  try {
    if (window.matchMedia?.('(prefers-color-scheme: light)').matches) return 'light'
  } catch {
    /* matchMedia در دسترس نیست */
  }
  return 'dark'
}

function readStoredReduced(): boolean {
  try {
    const v = localStorage.getItem(LS_REDUCED)
    if (v === '1') return true
    if (v === '0') return false
    return window.matchMedia?.('(prefers-reduced-transparency: reduce)').matches === true
  } catch {
    return false
  }
}

function readStoredDensity(): HdDensity {
  try {
    const v = localStorage.getItem(LS_DENSITY)
    if (v === 'compact' || v === 'comfortable') return v
  } catch {
    /* حافظه در دسترس نیست */
  }
  return 'compact'
}

interface ThemeState {
  theme: HdTheme
  reducedEffects: boolean
  density: HdDensity
  setTheme: (t: HdTheme) => void
  toggleTheme: () => void
  setReducedEffects: (r: boolean) => void
  toggleReducedEffects: () => void
  setDensity: (d: HdDensity) => void
  /** بازخوانی از localStorage و اعمال روی <html> (پس از mount — بدون رفرش صفحه) */
  hydrateFromStorage: () => void
}

function applyThemeToDom(s: Pick<ThemeState, 'theme' | 'reducedEffects' | 'density'>): void {
  const el = document.documentElement
  el.setAttribute('data-theme', s.theme)
  if (s.reducedEffects) el.setAttribute('data-effects', 'reduced')
  else el.removeAttribute('data-effects')
  el.setAttribute('data-density', s.density)
}

function persist(key: string, value: string): void {
  try {
    localStorage.setItem(key, value)
  } catch {
    /* ذخیره ممکن نیست — فقط حالت نشست */
  }
}

export const useThemeStore = create<ThemeState>()((set, get) => ({
  theme: readStoredTheme(),
  reducedEffects: readStoredReduced(),
  density: readStoredDensity(),
  setTheme: (t) => {
    persist(LS_THEME, t)
    const next = { ...get(), theme: t }
    applyThemeToDom(next)
    set({ theme: t })
  },
  toggleTheme: () => get().setTheme(get().theme === 'dark' ? 'light' : 'dark'),
  setReducedEffects: (r) => {
    persist(LS_REDUCED, r ? '1' : '0')
    const next = { ...get(), reducedEffects: r }
    applyThemeToDom(next)
    set({ reducedEffects: r })
  },
  toggleReducedEffects: () => get().setReducedEffects(!get().reducedEffects),
  setDensity: (d) => {
    persist(LS_DENSITY, d)
    const next = { ...get(), density: d }
    applyThemeToDom(next)
    set({ density: d })
  },
  hydrateFromStorage: () => {
    const next = { theme: readStoredTheme(), reducedEffects: readStoredReduced(), density: readStoredDensity() }
    applyThemeToDom(next)
    set(next)
  },
}))

/** ارتفاع ردیف Grid بر اساس تراکم فعال — فقط توکن، با مقدار اطمینان برای محیط‌های بدون CSS */
export function gridRowHeightPx(density: HdDensity): number {
  try {
    const raw = getComputedStyle(document.documentElement).getPropertyValue('--hd-grid-row-height').trim()
    const n = Number.parseFloat(raw)
    if (Number.isFinite(n) && n > 0) return n
  } catch {
    /* getComputedStyle در دسترس نیست */
  }
  return density === 'comfortable' ? 44 : 36
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const hydrate = useThemeStore((s) => s.hydrateFromStorage)
  useEffect(() => {
    hydrate()
  }, [hydrate])
  return <>{children}</>
}
