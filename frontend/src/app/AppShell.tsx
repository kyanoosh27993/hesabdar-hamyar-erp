// حسابدار همیار ERP — AppShell (گام ۳ بند ۶۲؛ DESIGN_SYSTEM بخش ۸)
// چیدمان RTL: Topbar بالای همه؛ Right Sidebar (سمت راست) + Workspace؛ میزبان اعلان و راهنما.
import { Topbar } from '../components/Topbar'
import { Sidebar } from '../components/Sidebar'
import { Workspace } from './Workspace'
import { NotificationHost } from '../components/ui/NotificationHost'

export function AppShell() {
  return (
    <div className="hd-shell" dir="rtl" lang="fa">
      <a className="hd-visually-hidden" href="#main-content">
        پرش به محتوای اصلی
      </a>
      <Topbar />
      <div className="hd-shell-main">
        <Sidebar />
        <Workspace />
      </div>
      <NotificationHost />
    </div>
  )
}
