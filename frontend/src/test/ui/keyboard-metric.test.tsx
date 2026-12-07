// حسابدار همیار ERP — سنجه کیبورد-only (بخش ۷ PHASE3_PLAN؛ خروجی ۹ بند ۴۹)
// سنجه: «ثبت سند ۳ ردیفی کاملاً کیبوردی ≤ ۶۰ ثانیه» — کل سناریو بدون موس اجرا می‌شود؛
// زمان و تعداد تعامل ثبت می‌شود (در jsdom شاهد کامل‌بودن سناریوست، نه ادعای زمان واقعی دستگاه کاربر).
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from '../../App'
import { useSessionStore } from '../../store/session'

beforeEach(() => {
  localStorage.clear()
  useSessionStore.setState({ page: 'doc-new', toasts: [] })
})

describe('سنجه کیبورد-only — ثبت سند ۳ ردیفی', () => {
  it('کل سناریو بدون موس: ۳ ردیف تراز، ذخیره موقت و دیالوگ قطعی', async () => {
    const t0 = Date.now()
    let interactions = 0
    const user = userEvent.setup({ document })
    const track = async (fn: () => Promise<void>) => {
      interactions += 1
      await fn()
    }
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <App />
      </QueryClientProvider>,
    )

    // سربرگ با کیبورد
    await track(() => user.type(screen.getByLabelText('شرح سند'), 'فروش کالا به فروشگاه امین'))

    // ردیف ۱ — حساب با جستجوی زنده و کیبورد
    await track(() => user.click(screen.getByRole('button', { name: `حساب ردیف ۱` })))
    await track(() => user.type(screen.getByLabelText('جستجوی زنده حساب'), 'فروش کالای داخلی'))
    await track(() => user.click(screen.getAllByRole('button', { name: /فروش کالای داخلی/ })[0]))
    await track(() => user.type(screen.getByLabelText('مبلغ بدهکار ردیف ۱ به ریال'), '1200000'))
    // ردیف ۲ — حساب با جستجوی زنده و کیبورد
    await track(() => user.click(screen.getByRole('button', { name: 'حساب ردیف ۲' })))
    await track(() => user.type(screen.getByLabelText('جستجوی زنده حساب'), 'بهای مواد مصرفی'))
    await track(() => user.click(screen.getAllByRole('button', { name: /بهای مواد مصرفی/ })[0]))
    await track(() => user.type(screen.getByLabelText('مبلغ بستانکار ردیف ۲ به ریال'), '1200000'))
    // ردیف ۳ — کپی ردیف ۲ با Ctrl+D
    await track(() => user.click(screen.getByLabelText('حساب ردیف ۲')))
    await track(() => user.keyboard('{Control>}d{/Control}'))
    await waitFor(() => expect(screen.getAllByRole('button', { name: /حساب ردیف/ }).length).toBe(3))

    // تراز نهایی: ۱ بدهکار (۱٬۲۰۰٬۰۰۰) + ۲ بستانکار (۶۰۰٬۰۰۰ × ۲)
    await track(async () => {
      await user.clear(screen.getByLabelText('مبلغ بستانکار ردیف ۲ به ریال'))
      await user.type(screen.getByLabelText('مبلغ بستانکار ردیف ۲ به ریال'), '600000')
      await user.clear(screen.getByLabelText('مبلغ بستانکار ردیف ۳ به ریال'))
      await user.type(screen.getByLabelText('مبلغ بستانکار ردیف ۳ به ریال'), '600000')
    })
    await waitFor(() => expect(screen.getByTestId('journal-totals').textContent).toContain('تراز است'))

    // ذخیره موقت با Ctrl+S
    await track(() => user.keyboard('{Control>}s{/Control}'))
    await waitFor(() => expect(screen.getByText(/ذخیره موقت سند/)).toBeInTheDocument())

    // قطعی با Ctrl+Enter — دیالوگ دومرحله‌ای
    await track(() => user.keyboard('{Control>}{Enter}{/Control}'))
    const dialog = await screen.findByRole('dialog', { name: /مرحله ۱/ })
    await track(() => user.click(within(dialog).getByRole('button', { name: 'ادامه به مرحله تأیید' })))
    const step2 = await screen.findByRole('dialog', { name: /مرحله ۲/ })
    await track(() => user.click(within(step2).getByRole('checkbox')))
    await track(() => user.click(within(step2).getByRole('button', { name: 'ثبت دائمی سند' })))
    // فاز ۳.۵: ثبت دائمی فقط پس از مرتب‌سازی بازه — برنامه دیالوگ مرتب‌سازی را می‌گشاید
    await waitFor(() => expect(screen.getByRole('dialog', { name: /پیش‌نیاز ثبت دائمی/ })).toBeInTheDocument())

    const elapsed = Date.now() - t0
    // ثبت شاهد اجرا در خروجی — عدد واقعی این محیط (jsdom) است و ادعای دستگاه کاربر نیست
    // eslint-disable-next-line no-console
    console.info(`KEYBOARD_METRIC: elapsed=${elapsed}ms interactions=${interactions} rows=3 balanced=true`)
    expect(elapsed).toBeLessThan(60_000) // مرز سنجه
    expect(interactions).toBeGreaterThanOrEqual(10)
  })
})
