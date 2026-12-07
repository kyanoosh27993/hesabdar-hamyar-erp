// حسابدار همیار ERP — آزمون Universal Data Grid (سناریوهای بند ۵۶؛ بخش ۵ SPEC)
import { describe, expect, it, beforeEach } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { DataGrid, type GridColumn } from '../../components/data-grid/DataGrid'
import { createGridSource } from '../../components/data-grid/gridQueryAdapter'
import { generateSampleDocs, computeSampleDocActions, type DocListRow } from '../../lib/sample/generate'
import { formatJalali } from '../../lib/calendar/service'

const DOCS = generateSampleDocs(500, 777)

function makeGrid() {
  const columns: GridColumn<DocListRow>[] = [
    { id: 'doc_no', label: 'شماره سند', sortable: true },
    { id: 'doc_date', label: 'تاریخ', sortable: true, render: (row) => formatJalali(row.doc_date) },
    { id: 'description', label: 'شرح سند', sortable: true, filterable: true, filterType: 'text' },
    { id: 'total_debit', label: 'بدهکار', numeric: true, money: true, sortable: true, filterable: true, filterType: 'number' },
  ]
  return (
    <DataGrid<DocListRow>
      columns={columns}
      fetchGrid={createGridSource<DocListRow>(DOCS, { computeActions: computeSampleDocActions })}
      totalsFields={['total_debit']}
      ariaLabel="جدول آزمون"
      settingsKey="grid-test"
      rowStatus={(row) => ({ key: row.status, tone: row.status === 'Draft' ? 'warning' : 'muted' })}
    />
  )
}

function renderGrid() {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(<QueryClientProvider client={qc}>{makeGrid()}</QueryClientProvider>)
}

beforeEach(() => {
  localStorage.clear()
})

describe('Grid — سناریوهای بند ۵۶ در مود client', () => {
  it('رندر اولیه: هدرها، شمارنده رکورد فارسی و صفحه‌بندی', async () => {
    renderGrid()
    expect(await screen.findByText('شماره سند')).toBeInTheDocument()
    await waitFor(() => expect(screen.getAllByTestId('grid-row').length).toBeGreaterThan(0))
    expect(screen.getByTestId('grid-counter')).toHaveTextContent(/از ۵۰۰/)
  })

  it('Virtual Scrolling: تعداد نود ردیف DOM ≪ کل رکوردها (هرگز بارگذاری کامل)', async () => {
    renderGrid()
    await waitFor(() => expect(screen.getAllByTestId('grid-row').length).toBeGreaterThan(0))
    expect(screen.getAllByTestId('grid-row').length).toBeLessThan(100)
  })

  it('سورت سه‌حالته صعودی/نزولی/حذف با aria-sort روی ستون', async () => {
    const user = userEvent.setup()
    renderGrid()
    const header = await screen.findByRole('button', { name: /شماره سند/ })
    await user.click(header)
    await waitFor(() => {
      expect(screen.getByRole('columnheader', { name: /شماره سند/ })).toHaveAttribute('aria-sort', 'ascending')
    })
    await user.click(header)
    await waitFor(() => {
      expect(screen.getByRole('columnheader', { name: /شماره سند/ })).toHaveAttribute('aria-sort', 'descending')
    })
    await user.click(header)
    await waitFor(() => {
      expect(screen.getByRole('columnheader', { name: /شماره سند/ })).toHaveAttribute('aria-sort', 'none')
    })
  })

  it('فیلتر ستونی contains + چیپ حذف فیلتر', async () => {
    const user = userEvent.setup()
    renderGrid()
    await screen.findAllByTestId('grid-row')
    const openFilter = screen.getAllByRole('button', { name: 'فیلتر ستون شرح سند' })[0]
    await user.click(openFilter)
    await user.type(screen.getByLabelText('مقدار فیلتر شرح سند'), 'مواد اولیه')
    await user.click(screen.getByRole('button', { name: 'اعمال فیلتر' }))
    await waitFor(() => {
      const counter = screen.getByTestId('grid-counter')
      expect(Number(counter.textContent?.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).match(/از (\d+)/)?.[1])).toBeLessThan(500)
    })
    await user.click(screen.getByRole('button', { name: 'حذف فیلتر شرح سند' }))
    await waitFor(() => expect(screen.getByTestId('grid-counter')).toHaveTextContent(/از ۵۰۰/))
  })

  it('صفحه‌بندی: تغییر اندازه صفحه و ناوبری صفحات', async () => {
    const user = userEvent.setup()
    renderGrid()
    await screen.findAllByTestId('grid-row')
    await user.selectOptions(screen.getByLabelText('تعداد ردیف هر صفحه'), '10')
    await waitFor(() => expect(screen.getByTestId('grid-counter')).toHaveTextContent('۱ تا ۱۰ از ۵۰۰'))
    await user.click(screen.getByRole('button', { name: 'صفحه بعد' }))
    await waitFor(() => expect(screen.getByTestId('grid-counter')).toHaveTextContent('۱۱ تا ۲۰ از ۵۰۰'))
  })

  it('عملیات ردیف مجوزمحور در kebab — مطابق State Machine (DEC-09)', async () => {
    const user = userEvent.setup()
    renderGrid()
    const rows = await waitFor(() => screen.getAllByTestId('grid-row'))
    await user.click(within(rows[0]).getByRole('button', { name: /عملیات ردیف/ }))
    const menu = await screen.findByRole('menu')
    const status = rows[0].getAttribute('data-status')
    expect(['Draft', 'Approved', 'Finalized', 'Locked', 'Reopened']).toContain(status)
    if (status === 'Locked') {
      expect(within(menu).queryByText('ویرایش')).not.toBeInTheDocument()
      expect(within(menu).queryByText('حذف')).not.toBeInTheDocument()
      expect(within(menu).getByText('مشاهده')).toBeInTheDocument()
    } else if (status === 'Draft') {
      expect(within(menu).getByText('ویرایش')).toBeInTheDocument()
      expect(within(menu).getByText('حذف')).toBeInTheDocument()
    } else if (status === 'Finalized') {
      expect(within(menu).queryByText('ویرایش')).not.toBeInTheDocument()
      expect(within(menu).getByText('بازگشایی')).toBeInTheDocument() // preLedger نمونه
    }
  })

  it('انتخاب چند ردیف + نوار عملیات گروهی ظاهر می‌شود', async () => {
    const user = userEvent.setup()
    renderGrid()
    await screen.findAllByTestId('grid-row')
    const checks = screen.getAllByRole('checkbox', { name: /انتخاب ردیف/ })
    await user.click(checks[0])
    await user.click(checks[1])
    expect(screen.getByTestId('bulk-bar')).toBeInTheDocument()
  })

  it('نوار زیرجمع totals روی کل مجموعه فیلترشده نمایش داده می‌شود', async () => {
    renderGrid()
    await screen.findAllByTestId('grid-row')
    expect(screen.getByTestId('grid-totals')).toBeInTheDocument()
    expect(screen.getByTestId('grid-totals').textContent).toMatch(/بدهکار:/)
  })

  it('تاریخ ستون با قالب یکنواخت شمسی رندر می‌شود', async () => {
    renderGrid()
    const row = (await screen.findAllByTestId('grid-row'))[0]
    expect(row.textContent).toMatch(/۱۴۰۵\//)
  })

  it('حالت خطای Grid با retry طراحی‌شده است', async () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
    const boom = async () => {
      throw new Error('boom')
    }
    render(
      <QueryClientProvider client={qc}>
        <DataGrid<DocListRow>
          columns={[{ id: 'doc_no', label: 'شماره سند' }]}
          fetchGrid={boom as never}
          ariaLabel="خطا"
        />
      </QueryClientProvider>,
    )
    expect(await screen.findByText('خطا در دریافت داده')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'تلاش دوباره' })).toBeInTheDocument()
  })

  it('حالت خالی با پیام «نتیجه‌ای برای فیلترها نیست»', async () => {
    const user = userEvent.setup()
    renderGrid()
    await screen.findAllByTestId('grid-row')
    const openFilter = screen.getAllByRole('button', { name: 'فیلتر ستون شرح سند' })[0]
    await user.click(openFilter)
    await user.type(screen.getByLabelText('مقدار فیلتر شرح سند'), 'عبارت‌بی‌نتیجه۹۹۹')
    await user.click(screen.getByRole('button', { name: 'اعمال فیلتر' }))
    expect(await screen.findByText('نتیجه‌ای برای فیلترها نیست')).toBeInTheDocument()
  })
})
