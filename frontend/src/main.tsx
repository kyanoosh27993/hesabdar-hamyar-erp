// حسابدار همیار ERP — entry فاز ۳
// ترتیب import ها: فونت → توکن‌های تولیدی → پایه → استایل اجزا و صفحات
import { createRoot } from 'react-dom/client'
import { StrictMode } from 'react'
import { App } from './App'

import './styles/fonts.css'
import './styles/tokens.css'
import './styles/base.css'
import './theme/theme.css'
import './app/shell.css'
import './components/ui/ui.css'
import './components/data-grid/grid.css'
import './pages/pages.css'

const el = document.getElementById('root')
if (el) {
  createRoot(el).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}
