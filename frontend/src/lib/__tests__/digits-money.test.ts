// حسابدار همیار ERP — تست ماتریس ارقام (DESIGN_SYSTEM بخش ۶.۲؛ قانون ۱ RULES) و فیلد مبلغ (بخش ۹.۳؛ DEC-05)
import { groupFa, percentFa, toEnDigits, toFaDigits } from '../digits'
import { displayMoney, moneyFa, parseMoneyInput, roundHalfUp } from '../money'

describe('ارقام فارسی نمایشی / لاتین بانکی', () => {
  it('toFaDigits', () => {
    expect(toFaDigits('1405/09/16')).toBe('۱۴۰۵/۰۹/۱۶')
    expect(toFaDigits(12345)).toBe('۱۲۳۴۵')
  })
  it('toEnDigits — ورودی کاربر نرمال به لاتین (ارقام فارسی و عربی)', () => {
    expect(toEnDigits('۱۴۰۵')).toBe('1405')
    expect(toEnDigits('١٢٣')).toBe('123')
  })
  it('groupFa — جداکننده هزارگان فارسی', () => {
    expect(groupFa(1234567)).toBe('۱٬۲۳۴٬۵۶۷')
    expect(groupFa('1000000')).toBe('۱٬۰۰۰٬۰۰۰')
  })
  it('percentFa', () => {
    expect(percentFa(12.4, 1)).toBe('۱۲.۴٪')
  })
})

describe('مبلغ ریال/تومان — DEC-05 (ذخیره ریال؛ تومان فقط نمایش؛ Half-Up)', () => {
  it('نمایش ریالی', () => {
    expect(displayMoney(1234567, 'rial')).toEqual({ amount: '۱٬۲۳۴٬۵۶۷', unit: 'ریال' })
  })
  it('نمایش تومانی = ریال ÷ ۱۰ با گرد کردن Half-Up', () => {
    expect(displayMoney(1234567, 'toman')).toEqual({ amount: '۱۲۳٬۴۵۷', unit: 'تومان' })
    expect(displayMoney(1000, 'toman').amount).toBe('۱۰۰')
  })
  it('moneyFa — واحد همیشه کنار مبلغ', () => {
    expect(moneyFa(2500000, 'rial')).toBe('۲٬۵۰۰٬۰۰۰ ریال')
  })
  it('roundHalfUp مستند و واحد', () => {
    expect(roundHalfUp(0.5)).toBe(1)
    expect(roundHalfUp(1.5)).toBe(2)
    expect(roundHalfUp(2.4)).toBe(2)
    expect(roundHalfUp(-0.5)).toBe(-1)
  })
  it('parseMoneyInput — ورودی فارسی/جداکننده‌دار نرمال به لاتین ریالی', () => {
    expect(parseMoneyInput('۱٬۲۳۴٬۵۶۷', 'rial')).toBe(1234567)
    expect(parseMoneyInput('2,500', 'rial')).toBe(2500)
    expect(parseMoneyInput('۱۲۳', 'toman')).toBe(1230)
    expect(parseMoneyInput('abc', 'rial')).toBeNull()
    expect(parseMoneyInput('', 'rial')).toBeNull()
  })
})
