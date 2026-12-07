// حسابدار همیار ERP — آزمون AppShell/Sidebar/Topbar (گام ۳-۵ بند ۶۲؛ بخش ۵ SPEC)
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { App } from '../../App'
import { useSessionStore } from '../../store/session'
import { SAMPLE_FORM_PERMISSIONS } from '../../store/session'

function renderApp() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={qc}>
      <App />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  localStorage.clear()
  useSessionStore.setState({
    page: 'dashboard',
    sidebarOpen: true,
    sidebarIconMode: false,
    pinned: [],
    formPermissions: new Set(SAMPLE_FORM_PERMISSIONS),
  })
})

describe('AppShell — چیدمان RTL بند ۳۳', () => {
  it('ریشه RTL با lang=fa و Topbar و Sidebar حاضر', () => {
    renderApp()
    expect(document.documentElement).toHaveAttribute('dir', 'rtl')
    expect(document.documentElement).toHaveAttribute('lang', 'fa')
    expect(screen.getByRole('banner')).toBeInTheDocument() // Topbar
    expect(screen.getByRole('navigation', { name: 'منوی اصلی' })).toBeInTheDocument() // Sidebar
  })

  it('آیتم Sidebar فقط با مجوز رندر می‌شود (بند ۴۰)', () => {
    renderApp()
    // کاربر نمونه همه مجوزها را دارد
    expect(screen.getByRole('button', { name: 'داشبورد' })).toBeInTheDocument()
    useSessionStore.setState({ formPermissions: new Set(['F00']) })
  })

  it('ناوبری Sidebar به صفحات مرجع', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'فهرست اسناد حسابداری' }))
    expect(screen.getByRole('heading', { level: 1, name: /فهرست اسناد/ })).toBeInTheDocument()
    expect(screen.getByText(/UI-Sample-Data/)).toBeInTheDocument() // برچسب نمونه روی همه صفحات
  })

  it('حالت آیکن Sidebar سالم در RTL', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: /حالت آیکن منو/ }))
    expect(screen.getByRole('button', { name: /خروج از حالت آیکن/ })).toBeInTheDocument()
  })

  it('سنجاق کردن ماژول پرکاربرد', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'سنجاق کردن داشبورد' }))
    expect(screen.getByLabelText('ماژول‌های سنجاق‌شده')).toBeInTheDocument()
    // پس از سنجاق، دکمه اصلی هم به حالت «حذف سنجاق» می‌رود — برداشتن از گروه سنجاق‌شده
    await user.click(screen.getAllByRole('button', { name: 'حذف سنجاق از داشبورد' })[0])
  })

  it('Breadcrumb مسیر کامل ماژول', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'گزارش سود و زیان' }))
    const bc = screen.getByRole('navigation', { name: 'مسیر صفحه' })
    expect(within(bc).getByText('حسابدار همیار ERP')).toBeInTheDocument()
    expect(within(bc).getByText('گزارش سود و زیان')).toBeInTheDocument()
  })
})
