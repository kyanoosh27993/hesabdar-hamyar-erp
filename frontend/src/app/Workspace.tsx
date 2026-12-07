// حسابدار همیار ERP — Workspace (بند ۳۳): Breadcrumb + PageHeader + Toolbar Strong + MainContent
// هر صفحه مرجع از PageFrame استفاده می‌کند؛ ناوبری داخلی با store نشست (بدون router خارجی).
import type { ReactNode } from 'react'
import { PRODUCT_NAME } from '../lib/labels'
import { useSessionStore } from '../store/session'
import { SampleDataBanner } from '../components/SampleDataBanner'
import { DashboardPage } from '../pages/DashboardPage'
import { DocumentListPage } from '../pages/DocumentListPage'
import { JournalEntryFormPage } from '../pages/JournalEntryFormPage'
import { ProfitLossPage } from '../pages/ProfitLossPage'
import { DocumentViewPage } from '../pages/DocumentViewPage'
import { AuditLogPage } from '../pages/AuditLogPage'
import {
  CodingGroupsPage,
  CodingKlPage,
  CodingMoinPage,
  CodingMoin2Page,
  CodingTafsiliPage,
} from '../pages/CodingPages'

export interface PageFrameProps {
  /** عنوان ماژول برای breadcrumb */
  moduleLabel: string
  /** عنوان صفحه در PageHeader */
  title: string
  /** کنش‌های اصلی صفحه */
  actions?: ReactNode
  /** محتوای نوار ابزار سطح صفحه (گلس Strong) */
  toolbar?: ReactNode
  /** aria-label برای ناحیه محتوا */
  contentLabel?: string
  children: ReactNode
}

export function PageFrame({ moduleLabel, title, actions, toolbar, contentLabel, children }: PageFrameProps) {
  const navigate = useSessionStore((s) => s.navigate)
  return (
    <>
      <nav className="hd-breadcrumb" aria-label="مسیر صفحه">
        <button type="button" className="hd-breadcrumb__link" onClick={() => navigate('dashboard')}>
          {PRODUCT_NAME}
        </button>
        <span aria-hidden="true">/</span>
        <span className="hd-breadcrumb__current" aria-current="page">
          {moduleLabel}
        </span>
      </nav>
      <div className="hd-page-header">
        <h1 className="hd-page-title">{title}</h1>
        {actions && <div className="hd-page-actions hd-no-print">{actions}</div>}
      </div>
      {toolbar && (
        <div className="hd-toolbar hd-glass-strong hd-no-print" role="region" aria-label="نوار ابزار صفحه">
          {toolbar}
        </div>
      )}
      <SampleDataBanner />
      <div className="hd-page-content" aria-label={contentLabel ?? title}>
        <div className="hd-print-head" aria-hidden="false">
          <h2 className="hd-print-head__title">{title}</h2>
          <p className="hd-print-head__meta">{PRODUCT_NAME}</p>
        </div>
        {children}
      </div>
    </>
  )
}

export function Workspace() {
  const page = useSessionStore((s) => s.page)
  return (
    <main className="hd-workspace" id="main-content">
      {page === 'dashboard' && <DashboardPage />}
      {page === 'documents' && <DocumentListPage />}
      {page === 'doc-new' && <JournalEntryFormPage />}
      {page === 'profit-loss' && <ProfitLossPage />}
      {page === 'doc-view' && <DocumentViewPage />}
      {page === 'audit-log' && <AuditLogPage />}
      {(page === 'coding' || page === 'coding-groups') && <CodingGroupsPage />}
      {page === 'coding-kl' && <CodingKlPage />}
      {page === 'coding-moin' && <CodingMoinPage />}
      {page === 'coding-moin2' && <CodingMoin2Page />}
      {page === 'coding-tafsili' && <CodingTafsiliPage />}
    </main>
  )
}
