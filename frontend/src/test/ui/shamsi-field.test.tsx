// حسابدار همیار ERP — آزمون فیلد تاریخ شمسی (بخش ۹.۲ DESIGN_SYSTEM؛ گارد Shamsi — ADR-015)
import { describe, expect, it } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ShamsiDateField } from '../../components/ShamsiDateField'
import { toIso } from '../../lib/calendar/service'

function Harness({ onChange }: { onChange: (iso: string) => void }) {
  return <ShamsiDateField label="تاریخ سند (شمسی)" value="" onChange={onChange} id="dt" />
}

describe('ShamsiDateField — تنها ورودی تاریخ UI', () => {
  it('تایپ قالب شمسی با ارقام فارسی → مقدار ISO ذخیره‌سازی', async () => {
    const user = userEvent.setup()
    let got = ''
    render(<Harness onChange={(iso) => (got = iso)} />)
    const input = screen.getByLabelText('تاریخ سند (شمسی)')
    await user.click(input)
    await user.type(input, '۱۴۰۵/۰۹/۱۶')
    await user.keyboard('{Enter}')
    expect(got).toBe(toIso(1405, 9, 16))
    expect(got).toBe('2026-12-07')
  })

  it('popover تقویم: شنبه‌محور، ماه شمسی فارسی، انتخاب روز', async () => {
    const user = userEvent.setup()
    let got = ''
    render(<Harness onChange={(iso) => (got = iso)} />)
    await user.click(screen.getByLabelText('تاریخ سند (شمسی)'))
    await screen.findByRole('grid')
    expect(await screen.findByText(/آذر ۱۴۰۵/)).toBeInTheDocument()
    // سلول ۱۶ آذر ۱۴۰۵
    await user.click(screen.getByRole('gridcell', { name: '۱۶' }))
    await waitFor(() => expect(got).toBe('2026-12-07'))
  })

  it('تعطیلات نمونه برچسب‌دار (UI-Sample-Data — هرگز قانون واقعی ادعا نمی‌شود)', async () => {
    const user = userEvent.setup()
    render(<Harness onChange={() => undefined} />)
    await user.click(screen.getByLabelText('تاریخ سند (شمسی)'))
    expect(await screen.findByText(/تعطیلات: نمونه/)).toBeInTheDocument()
  })

  it('دکمه «امروز» مقدار امروز را می‌گذارد', async () => {
    const user = userEvent.setup()
    let got = ''
    render(<Harness onChange={(iso) => (got = iso)} />)
    await user.click(screen.getByLabelText('تاریخ سند (شمسی)'))
    await user.click(await screen.findByRole('button', { name: 'امروز' }))
    expect(got).not.toBe('')
  })

  it('ورودی ناتمام commit نمی‌شود و پاک می‌شود', async () => {
    const user = userEvent.setup()
    let calls = 0
    render(<Harness onChange={() => (calls++)} />)
    const input = screen.getByLabelText('تاریخ سند (شمسی)')
    await user.click(input)
    await user.type(input, '۱۴۰۵/۰۹')
    await user.keyboard('{Enter}')
    await user.click(document.body)
    expect(calls).toBe(0)
    expect(input).toHaveValue('')
  })
})
