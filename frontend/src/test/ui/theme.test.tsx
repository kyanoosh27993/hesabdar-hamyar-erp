// حسابدار همیار ERP — آزمون Theme System (گام ۲ بند ۶۲؛ بخش ۵ SPEC)
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ThemeProvider, useThemeStore } from '../../theme/ThemeProvider'
import { Button } from '../../components/ui/Button'

function Probe() {
  const theme = useThemeStore((s) => s.theme)
  const toggleTheme = useThemeStore((s) => s.toggleTheme)
  const reducedEffects = useThemeStore((s) => s.reducedEffects)
  const toggleReduced = useThemeStore((s) => s.toggleReducedEffects)
  const density = useThemeStore((s) => s.density)
  const setDensity = useThemeStore((s) => s.setDensity)
  return (
    <div>
      <span data-testid="probe">{`theme=${theme}|reduced=${reducedEffects}|density=${density}`}</span>
      <button type="button" data-testid="t" onClick={toggleTheme}>
        تم
      </button>
      <button type="button" data-testid="r" onClick={toggleReduced}>
        کاهش افکت
      </button>
      <button type="button" data-testid="d" onClick={() => setDensity('comfortable')}>
        تراکم
      </button>
    </div>
  )
}

beforeEach(() => {
  localStorage.clear()
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('data-effects')
  document.documentElement.removeAttribute('data-density')
})

describe('Theme Provider — سوییچ لحظه‌ای بدون رفرش (بند ۵۲)', () => {
  it('تغییر تم: data-theme روی <html> عوض می‌شود و در localStorage می‌ماند', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    )
    const initial = document.documentElement.getAttribute('data-theme')
    expect(['dark', 'light']).toContain(initial)
    await user.click(screen.getByTestId('t'))
    expect(document.documentElement.getAttribute('data-theme')).not.toBe(initial)
    expect(localStorage.getItem('hd-theme')).toBe(document.documentElement.getAttribute('data-theme'))
    expect(screen.getByTestId('probe').textContent).toContain(`theme=${document.documentElement.getAttribute('data-theme')}`)
  })

  it('حالت کاهش افکت: data-effects=reduced توکن‌محور (بخش ۴.۳)', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    )
    await user.click(screen.getByTestId('r'))
    expect(document.documentElement.getAttribute('data-effects')).toBe('reduced')
    expect(localStorage.getItem('hd-effects-reduced')).toBe('1')
  })

  it('تراکم Compact/Comfortable با ذخیره انتخاب کاربر (بخش ۷)', async () => {
    const user = userEvent.setup()
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    )
    await user.click(screen.getByTestId('d'))
    expect(document.documentElement.getAttribute('data-density')).toBe('comfortable')
    expect(localStorage.getItem('hd-density')).toBe('comfortable')
  })

  it('بازیابی از localStorage در hydrate', () => {
    localStorage.setItem('hd-theme', 'light')
    localStorage.setItem('hd-density', 'comfortable')
    render(
      <ThemeProvider>
        <Probe />
      </ThemeProvider>,
    )
    expect(document.documentElement.getAttribute('data-theme')).toBe('light')
    expect(document.documentElement.getAttribute('data-density')).toBe('comfortable')
  })
})

describe('کاتالوگ کامپوننت — حالت‌های تعامل (بخش ۳.۴)', () => {
  it('دکمه حالت disabled قابل تفکیک و بی‌اثر', async () => {
    let clicks = 0
    render(<Button disabled onClick={() => clicks++}>ذخیره</Button>)
    const btn = screen.getByRole('button', { name: 'ذخیره' })
    expect(btn).toBeDisabled()
    await userEvent.click(btn).catch(() => undefined)
    expect(clicks).toBe(0)
  })
})
