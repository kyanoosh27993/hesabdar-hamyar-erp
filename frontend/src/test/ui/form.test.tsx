// حسابدار همیار ERP — آزمون فرم ثبت سند (گام ۹؛ Shortcut Map بخش ۱۰ DESIGN_SYSTEM؛ دیالوگ دومرحله‌ای)
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from '../../App'
import { useSessionStore } from '../../store/session'

function renderFormPage() {
  useSessionStore.setState({ page: 'doc-new' })
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <App />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  useSessionStore.setState({ page: 'doc-new', toasts: [] })
})

async function fillRow(user: ReturnType<typeof userEvent.setup>, idx: number, account: string, side: 'debit' | 'credit', amount: string) {
  await user.click(screen.getByRole('button', { name: `حساب ردیف ${toFa(idx)}` }))
  const search = screen.getByLabelText('جستجوی زنده حساب')
  await user.type(search, account)
  await user.click(screen.getAllByRole('button', { name: new RegExp(account) })[0])
  const amountInput = screen.getByLabelText(`مبلغ ${side === 'debit' ? 'بدهکار' : 'بستانکار'} ردیف ${toFa(idx)} به ریال`)
  await user.type(amountInput, amount)
}

function toFa(n: number): string {
  return String(n).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[Number(d)])
}

describe('فرم ثبت سند — رفتار UI زنده (منطق مالی Pending تا فاز ۵)', () => {
  it('جمع/اختلاف/وضعیت تراز به‌صورت UI زنده', async () => {
    const user = userEvent.setup()
    renderFormPage()
    await user.type(screen.getByLabelText('شرح سند'), 'خرید مواد اولیه از شرکت پارس')
    await fillRow(user, 1, 'مواد اولیه', 'debit', '۱٬۰۰۰٬۰۰۰')
    await fillRow(user, 2, 'بانک ملت', 'credit', '1000000')
    const totals = screen.getByTestId('journal-totals')
    await waitFor(() => expect(totals.textContent).toContain('۱٬۰۰۰٬۰۰۰'))
    expect(totals.textContent).toContain('تراز است')
  })

  it('Alt+N ردیف جدید می‌سازد و فوکوس به سلول حساب می‌رود', async () => {
    const user = userEvent.setup()
    renderFormPage()
    const before = screen.getAllByRole('button', { name: /حساب ردیف/ }).length
    await user.click(screen.getByLabelText('شرح سند')) // فوکوس داخل فرم
    await user.keyboard('{Alt>}n{/Alt}')
    await waitFor(() => expect(screen.getAllByRole('button', { name: /حساب ردیف/ }).length).toBe(before + 1))
  })

  it('Ctrl+D ردیف فعلی را کپی می‌کند', async () => {
    const user = userEvent.setup()
    renderFormPage()
    const before = screen.getAllByRole('button', { name: /حساب ردیف/ }).length
    await user.click(screen.getByLabelText('حساب ردیف ۱'))
    await user.keyboard('{Control>}d{/Control}')
    await waitFor(() => expect(screen.getAllByRole('button', { name: /حساب ردیف/ }).length).toBe(before + 1))
  })

  it('Ctrl+S پیش‌نویس با اعتبارسنجی موقت — خطای فیلد روی شرح خالی', async () => {
    const user = userEvent.setup()
    renderFormPage()
    await user.type(screen.getByLabelText('مبلغ بدهکار ردیف ۱ به ریال'), '۱۰۰')
    await user.keyboard('{Control>}s{/Control}')
    // اعتبارسنجی: شرح خالی → خطای فیلد؛ ولی ردیف ۱ بدون حساب هم خطا دارد
    await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThan(0))
    expect(screen.getAllByText(/انتخاب حساب الزامی است/).length).toBeGreaterThan(0)
  })

  it('Ctrl+Enter با سند ناتراز ممنوع است؛ با سند تراز دیالوگ دومرحله‌ای کامل', async () => {
    const user = userEvent.setup()
    renderFormPage()
    await user.type(screen.getByLabelText('شرح سند'), 'خرید مواد اولیه از شرکت پارس')
    await fillRow(user, 1, 'مواد اولیه', 'debit', '500000')
    await fillRow(user, 2, 'بانک ملت', 'credit', '400000')
    await user.keyboard('{Control>}{Enter}{/Control}')
    // فاز ۳.۵: هشدارهای متعدد (ناترازی + مغایرت ماهیت) هم‌زمان ظاهر می‌شوند
    await waitFor(() => expect(screen.getByTestId('warn-unbalanced')).toBeInTheDocument()) // ناتراز → هشدار ممنوعیت
    // اصلاح و تراز
    await user.clear(screen.getByLabelText('مبلغ بستانکار ردیف ۲ به ریال'))
    await user.type(screen.getByLabelText('مبلغ بستانکار ردیف ۲ به ریال'), '500000')
    await user.keyboard('{Control>}{Enter}{/Control}')
    const dialog = await screen.findByRole('dialog', { name: /مرحله ۱: مرور خلاصه/ })
    expect(dialog.textContent).toContain('جمع بدهکار')
    await user.click(within(dialog).getByRole('button', { name: 'ادامه به مرحله تأیید' }))
    const step2 = await screen.findByRole('dialog', { name: /مرحله ۲: تأیید صریح/ })
    await user.click(within(step2).getByRole('checkbox'))
    await user.click(within(step2).getByRole('button', { name: 'ثبت دائمی سند' }))
    // فاز ۳.۵: سند مرتب‌نشده دائمی نمی‌شود — دیالوگ مرتب‌سازی (دستور صاحب برنامه) گشوده می‌شود
    await waitFor(() => expect(screen.getByRole('dialog', { name: /پیش‌نیاز ثبت دائمی/ })).toBeInTheDocument())
  })

  it('خطای فیلد با aria-invalid و متن خطا (بخش ۳.۴ — اتکای صرف به رنگ ممنوع)', async () => {
    const user = userEvent.setup()
    renderFormPage()
    const debit = screen.getByLabelText('مبلغ بدهکار ردیف ۱ به ریال')
    await user.type(debit, 'abc۱۲')
    await user.keyboard('{Control>}s{/Control}')
    await waitFor(() => expect(debit).toHaveAttribute('aria-invalid', 'true'))
    expect(screen.getByText('مبلغ نامعتبر است')).toBeInTheDocument()
  })
})
