// حسابدار همیار ERP — Topbar (گام ۵ بند ۶۲؛ DESIGN_SYSTEM بخش ۸)
// اقلام بند ۳۳: نام شرکت، شعبه فعال، سال مالی، جستجوی سراسری، اعلان‌ها، تغییر تم،
// راهنما، پروفایل کاربر، خروج امن. سطح گلس Strong. داده شرکت/شعبه/سال مالی نمونه برچسب‌دار (DEC-10).
import { useRef, useState } from 'react'
import { PRODUCT_NAME } from '../lib/labels'
import { toFaDigits } from '../lib/digits'
import { useSessionStore, SAMPLE_USER_LABEL, SAMPLE_ROLE_LABEL } from '../store/session'
import { useThemeStore, type HdDensity } from '../theme/ThemeProvider'
import { Button } from './ui/Button'
import { Input } from './ui/Input'
import { Select } from './ui/Select'
import { Switch } from './ui/Checkbox'
import { Popover } from './ui/Popover'
import { Modal } from './ui/Modal'
import { Tooltip } from './ui/Tooltip'
import { HelpDialog } from './HelpDialog'
import {
  IconBell,
  IconSun,
  IconMoon,
  IconHelp,
  IconUser,
  IconLogOut,
  IconInfo,
} from './icons'

/** داده‌های زمینه شرکت/شعبه/سال مالی — UI-Sample-Data (DEC-10)؛ اتصال واقعی فاز ۴ */
const SAMPLE_COMPANY = 'شرکت بازرگانی نمونه'
const SAMPLE_BRANCH = 'شعبه مرکزی'
const SAMPLE_FISCAL_YEAR = toFaDigits('1405')

const SAMPLE_NOTIFICATIONS = [
  { id: 'n1', title: 'سند ۱۰۲۴ تأیید شد', detail: 'کاربر نمونه — نمونه اعلان' },
  { id: 'n2', title: 'مهلت ارسال اظهارنامه نزدیک است', detail: 'یادآور نمونه — بدون مبنای واقعی' },
  { id: 'n3', title: 'پشتیبان‌گیری شبانه انجام شد', detail: 'نمونه اعلان سیستم' },
]

/** پنل تنظیمات نمایش — تم/کاهش افکت/تراکم (بخش ۴.۳ و بخش ۷ DESIGN_SYSTEM) */
export function ThemeSettingsPanel() {
  const theme = useThemeStore((s) => s.theme)
  const setTheme = useThemeStore((s) => s.setTheme)
  const reduced = useThemeStore((s) => s.reducedEffects)
  const setReduced = useThemeStore((s) => s.setReducedEffects)
  const density = useThemeStore((s) => s.density)
  const setDensity = useThemeStore((s) => s.setDensity)
  return (
    <div className="hd-theme-panel" data-testid="theme-settings">
      <p className="hd-theme-panel__title">تنظیمات نمایش</p>
      <div className="hd-theme-panel__row">
        <span className="hd-theme-panel__label">تم تیره</span>
        <Switch checked={theme === 'dark'} onChange={(v) => setTheme(v ? 'dark' : 'light')} label="تغییر تم روشن و تیره" />
      </div>
      <div className="hd-theme-panel__row">
        <span className="hd-theme-panel__label">کاهش افکت شیشه‌ای</span>
        <Switch checked={reduced} onChange={setReduced} label="کاهش افکت (blur صفر و سطح مات)" />
      </div>
      <Select
        label="تراکم جدول"
        value={density}
        onChange={(e) => setDensity(e.target.value as HdDensity)}
        options={[
          { value: 'compact', label: 'فشرده' },
          { value: 'comfortable', label: 'راحت' },
        ]}
      />
      <p className="hd-theme-panel__hint">افکت کاهش روی دستگاه ضعیف با prefers-reduced-transparency هم خودکار فعال می‌شود.</p>
    </div>
  )
}

export function Topbar() {
  const pushToast = useSessionStore((s) => s.pushToast)
  const setHelpOpen = useSessionStore((s) => s.setHelpOpen)
  const helpOpen = useSessionStore((s) => s.helpOpen)
  const [notificationsOpen, setNotificationsOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [query, setQuery] = useState('')
  const notificationsRef = useRef<HTMLButtonElement>(null)
  const settingsRef = useRef<HTMLButtonElement>(null)
  const profileRef = useRef<HTMLButtonElement>(null)
  const theme = useThemeStore((s) => s.theme)

  return (
    <header className="hd-topbar hd-glass-strong hd-no-print" data-testid="topbar">
      <div className="hd-topbar__brand">
        <span className="hd-topbar-product">{PRODUCT_NAME}</span>
        <span className="hd-topbar-meta">
          <span>{SAMPLE_COMPANY}</span>
          <span className="hd-sample-mini">نمونه</span>
          <span aria-hidden="true">|</span>
          <span>{SAMPLE_BRANCH}</span>
          <span className="hd-sample-mini">نمونه</span>
          <span aria-hidden="true">|</span>
          <span>سال مالی {SAMPLE_FISCAL_YEAR}</span>
          <span className="hd-sample-mini">نمونه</span>
        </span>
      </div>

      <div className="hd-topbar__spacer" aria-hidden="true" />

      <form
        className="hd-topbar__search"
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          pushToast({
            type: 'info',
            title: 'جستجوی سراسری',
            message: 'در فاز ۳ فقط رفتار UI است و به endpoint واقعی فاز ۴ متصل می‌شود (UI-Sample-Data).',
          })
        }}
      >
        <Input
          aria-label="جستجوی سراسری"
          placeholder="جستجوی سراسری (نمونه)"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      </form>

      <div className="hd-topbar__actions">
        <Tooltip label="اعلان‌ها">
          <Button
            ref={notificationsRef}
            variant="ghost"
            size="sm"
            aria-label={`اعلان‌ها (${SAMPLE_NOTIFICATIONS.length} نمونه)`}
            aria-expanded={notificationsOpen}
            aria-haspopup="dialog"
            onClick={() => setNotificationsOpen((v) => !v)}
            icon={<IconBell />}
          />
        </Tooltip>

        <Tooltip label={theme === 'dark' ? 'تم تیره فعال است' : 'تم روشن فعال است'}>
          <Button
            ref={settingsRef}
            variant="ghost"
            size="sm"
            aria-label="تنظیمات نمایش و تغییر تم"
            aria-expanded={settingsOpen}
            aria-haspopup="dialog"
            onClick={() => setSettingsOpen((v) => !v)}
            icon={theme === 'dark' ? <IconMoon /> : <IconSun />}
          />
        </Tooltip>

        <Tooltip label="راهنما و میان‌برها">
          <Button
            variant="ghost"
            size="sm"
            aria-label="راهنما و میان‌برها"
            onClick={() => setHelpOpen(true)}
            icon={<IconHelp />}
          />
        </Tooltip>

        <Tooltip label="پروفایل کاربر">
          <Button
            ref={profileRef}
            variant="ghost"
            size="sm"
            aria-label="پروفایل کاربر"
            aria-expanded={profileOpen}
            aria-haspopup="dialog"
            onClick={() => setProfileOpen((v) => !v)}
            icon={<IconUser />}
          />
        </Tooltip>

        <Tooltip label="خروج امن">
          <Button
            variant="ghost"
            size="sm"
            aria-label="خروج امن"
            onClick={() => setLogoutOpen(true)}
            icon={<IconLogOut />}
          />
        </Tooltip>
      </div>

      <Popover
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        anchorRef={notificationsRef}
        label="اعلان‌های نمونه"
      >
        <ul className="hd-topbar__notifications">
          {SAMPLE_NOTIFICATIONS.map((n) => (
            <li key={n.id} className="hd-topbar__notification">
              <IconInfo className="hd-topbar__notification-icon" />
              <span>
                <span className="hd-topbar__notification-title">{n.title}</span>
                <span className="hd-topbar__notification-detail">{n.detail}</span>
              </span>
            </li>
          ))}
        </ul>
        <Button
          size="sm"
          onClick={() => {
            setNotificationsOpen(false)
            pushToast({ type: 'success', title: 'همه اعلان‌ها خوانده‌شد (نمونه)' })
          }}
        >
          علامت‌گذاری همه به‌عنوان خوانده‌شده
        </Button>
      </Popover>

      <Popover
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        anchorRef={settingsRef}
        label="تنظیمات نمایش"
      >
        <ThemeSettingsPanel />
      </Popover>

      <Popover open={profileOpen} onClose={() => setProfileOpen(false)} anchorRef={profileRef} label="پروفایل کاربر">
        <div className="hd-theme-panel">
          <p className="hd-theme-panel__title">{SAMPLE_USER_LABEL}</p>
          <p className="hd-theme-panel__hint">
            نقش: {SAMPLE_ROLE_LABEL} — مجوزها و نقش واقعی در فاز ۴ از سرویس احراز هویت خوانده می‌شود.
          </p>
        </div>
      </Popover>

      <Modal
        open={logoutOpen}
        onClose={() => setLogoutOpen(false)}
        title="خروج امن"
        footer={
          <>
            <Button variant="ghost" onClick={() => setLogoutOpen(false)}>
              انصراف
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setLogoutOpen(false)
                pushToast({
                  type: 'info',
                  title: 'خروج امن — فقط رفتار UI',
                  message: 'اتصال به سرویس نشست فاز ۴ Pending است (UI-Sample-Data).',
                })
              }}
            >
              تأیید خروج
            </Button>
          </>
        }
      >
        <p>
          با تأیید، نشست کاربر نمونه خاتمه می‌یابد. این رفتار در فاز ۳ فقط UI است و خروج واقعی با
          ابطال نشست سرور در فاز ۴ انجام می‌شود (UI-Sample-Data).
        </p>
      </Modal>

      {helpOpen && <HelpDialogHost />}
    </header>
  )
}

function HelpDialogHost() {
  const setHelpOpen = useSessionStore((s) => s.setHelpOpen)
  return (
    <Modal open onClose={() => setHelpOpen(false)} title="راهنما — میان‌برهای صفحه‌کلید" size="lg">
      <HelpDialog />
    </Modal>
  )
}
