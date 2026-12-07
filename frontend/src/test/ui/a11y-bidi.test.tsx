// حسابدار همیار ERP — آزمون دسترس‌پذیری (axe-core دو تم) و BiDi/ارقام (بخش ۶.۲-۶.۳ DESIGN_SYSTEM)
import { describe, expect, it, beforeEach } from 'vitest'
import { render, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import axe from 'axe-core'
import { App } from '../../App'
import { useThemeStore } from '../../theme/ThemeProvider'
import { useSessionStore } from '../../store/session'

function renderApp() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <App />
    </QueryClientProvider>,
  )
}

async function runAxe(): Promise<axe.AxeResults> {
  await waitFor(() => expect(document.querySelector('.hd-shell')).toBeInTheDocument())
  // jsdom: قواعد مبتنی بر layout/رنگ خاموش می‌شوند — قواعد ساختاری فعال؛ گیت کنتراست جدا اجرا شده است
  const results = await axe.run(document.body, {
    rules: {
      'color-contrast': { enabled: false },
    },
  })
  return results
}

function criticalViolations(results: axe.AxeResults) {
  return results.violations.filter((v) => v.impact === 'critical' || v.impact === 'serious')
}

beforeEach(() => {
  localStorage.clear()
})

describe('دسترسی‌پذیری WCAG 2.1 AA — axe-core در دو تم (Q15)', () => {
  for (const theme of ['dark', 'light'] as const) {
    it(`صفحه داشبورد — تم ${theme}: صفر violation critical/serious`, async () => {
      useThemeStore.getState().setTheme(theme)
      useSessionStore.setState({ page: 'dashboard' })
      const { unmount } = renderApp()
      const results = await runAxe()
      expect(criticalViolations(results)).toEqual([])
      unmount()
    })

    it(`صفحه فهرست اسناد — تم ${theme}: صفر violation critical/serious`, async () => {
      useThemeStore.getState().setTheme(theme)
      useSessionStore.setState({ page: 'documents' })
      const { unmount } = renderApp()
      const results = await runAxe()
      expect(criticalViolations(results)).toEqual([])
      unmount()
    })

    it(`فرم ثبت سند — تم ${theme}: صفر violation critical/serious`, async () => {
      useThemeStore.getState().setTheme(theme)
      useSessionStore.setState({ page: 'doc-new' })
      const { unmount } = renderApp()
      const results = await runAxe()
      expect(criticalViolations(results)).toEqual([])
      unmount()
    })
  }
})

describe('BiDi و ماتریس ارقام (بخش ۶.۲) — صفحه فهرست اسناد', () => {
  it('شماره سند لاتین داخل bdi isolate و تاریخ شمسی با ارقام فارسی', async () => {
    useSessionStore.setState({ page: 'documents' })
    renderApp()
    await waitFor(() => {
      const isolates = document.querySelectorAll('bdi.hd-isolate')
      expect(isolates.length).toBeGreaterThan(0)
    })
    const bodyHtml = document.body.innerHTML
    expect(bodyHtml).not.toMatch(/toLocaleDateString\('en/)
    expect(bodyHtml).toContain('۱۴۰۵/')
  })

  it('مبالغ با جداکننده هزارگان فارسی و tabular', async () => {
    useSessionStore.setState({ page: 'documents' })
    renderApp()
    await waitFor(() => {
      const tabular = document.querySelectorAll('.hd-tabular')
      expect(tabular.length).toBeGreaterThan(0)
    })
    // ارقام فارسی در بدنه Grid
    const row = document.querySelector('[data-testid="grid-row"]')
    expect(row?.textContent ?? '').toMatch(/[۰-۹]/)
  })
})
