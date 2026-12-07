// حسابدار همیار ERP — راهنما / Shortcut Map فرم سند (بخش ۱۰ DESIGN_SYSTEM — پیشنهاد R21)
// فهرست کامل میان‌برها؛ یادآوری: میان‌برها مستقل از چیدمان کیبورد فارسی/انگلیسی کار می‌کنند.
import { PRODUCT_NAME } from '../lib/labels'

const SHORTCUTS: { keys: string[]; action: string; note: string }[] = [
  {
    keys: ['Enter'],
    action: 'پرش به سلول بعدی جدول ردیف‌ها',
    note: 'در سلول آخر ردیف، ردیف جدید ساخته نمی‌شود (جداسازی با Alt+N).',
  },
  {
    keys: ['Alt', 'N'],
    action: 'افزودن ردیف جدید',
    note: 'فوکوس به سلول حساب ردیف تازه منتقل می‌شود.',
  },
  {
    keys: ['Ctrl', 'D'],
    action: 'کپی ردیف فعلی',
    note: 'مقادیر به ردیف جدید کپی می‌شود تا ویرایش شود.',
  },
  {
    keys: ['Ctrl', 'S'],
    action: 'ذخیره موقت سند (پیش‌نویس)',
    note: 'اعتبارسنجی موقت؛ سند در وضعیت پیش‌نویس باقی می‌ماند.',
  },
  {
    keys: ['Ctrl', 'Enter'],
    action: 'قطعی‌کردن سند — دیالوگ دومرحله‌ای',
    note: 'مرحله ۱ مرور خلاصه جمع‌ها؛ مرحله ۲ تأیید صریح. فقط با مجوز قطعی‌کردن.',
  },
  {
    keys: ['Esc'],
    action: 'بستن گفت‌وگوها و پنل‌های شناور',
    note: 'همه پنل‌های شناور با Esc بسته می‌شوند.',
  },
]

export function HelpDialog() {
  return (
    <div className="hd-help">
      <p className="hd-help__intro">
        میان‌برهای صفحه‌کلید {PRODUCT_NAME} — مستقل از چیدمان کیبورد فارسی یا انگلیسی کار می‌کنند.
      </p>
      <table className="hd-help__table">
        <thead>
          <tr>
            <th scope="col">میان‌بر</th>
            <th scope="col">عمل</th>
            <th scope="col">یادداشت</th>
          </tr>
        </thead>
        <tbody>
          {SHORTCUTS.map((s) => (
            <tr key={s.keys.join('+')}>
              <td>
                <span className="hd-kbd-group" aria-label={s.keys.join(' و ')}>
                  {s.keys.map((k) => (
                    <kbd key={k} className="hd-kbd">
                      {k}
                    </kbd>
                  ))}
                </span>
              </td>
              <td>{s.action}</td>
              <td className="hd-help__note">{s.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hd-help__footnote">
        وضعیت فاز ۳: رفتار UI روی داده نمونه (UI-Sample-Data)؛ منطق مالی واقعی Pending تا فاز ۵ است.
      </p>
    </div>
  )
}
