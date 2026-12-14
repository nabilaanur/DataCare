import { useState } from 'react'
import {
  ArrowLeft,
  ArrowUpRight,
  Clock,
  Columns3,
  Database,
  FileSpreadsheet,
  GitCompareArrows,
  History,
  Info,
  PencilLine,
  Rows3,
  Trash2,
  Wand2,
} from 'lucide-react'
import {
  MAX_SAVED_SESSIONS,
  getRemainingRetentionDays,
  isSummaryOnlySession,
} from '../utils/historyDb'

function formatSessionTimestamp(timestamp, lang) {
  try {
    const locale = lang === 'en' ? 'en-US' : 'id-ID'
    return new Intl.DateTimeFormat(locale, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}

function getScoreBadgeClasses(score) {
  if (score >= 90) {
    return 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
  }
  if (score >= 70) {
    return 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]'
  }
  return 'bg-[#FFF1F2] text-[#BE123C] dark:bg-[#230E14] dark:text-[#FDA4AF]'
}

function HistoryView({
  sessions,
  activeSessionId,
  lang,
  t,
  onResumeSession,
  onDeleteSession,
  onClearAllSessions,
  onStartUpload,
  onLoadSample,
}) {
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const [inspectedSummary, setInspectedSummary] = useState(null)
  const copy = t.history
  const isEn = lang === 'en'

  const handleOpenItem = (session) => {
    if (isSummaryOnlySession(session)) {
      setInspectedSummary(session)
      return
    }
    onResumeSession(session)
  }

  if (inspectedSummary) {
    const title =
      inspectedSummary.sourceType === 'preset' && inspectedSummary.presetId
        ? (t.presets[inspectedSummary.presetId]?.label ?? inspectedSummary.fileName)
        : inspectedSummary.fileName
    const remainingDays = getRemainingRetentionDays(inspectedSummary.savedAt)
    const before = inspectedSummary.beforeSummary ?? {
      healthScore: inspectedSummary.healthScore ?? 0,
      totalRows: inspectedSummary.rowCount ?? 0,
      totalIssues: 0,
    }
    const after = inspectedSummary.afterSummary ?? {
      healthScore: inspectedSummary.healthScore ?? 0,
      totalRows: inspectedSummary.rowCount ?? 0,
      totalIssues: 0,
    }
    const scoreDelta = (after.healthScore ?? 0) - (before.healthScore ?? 0)
    const issuesResolved =
      typeof inspectedSummary.issuesResolved === 'number'
        ? inspectedSummary.issuesResolved
        : Math.max(0, (before.totalIssues ?? 0) - (after.totalIssues ?? 0))
    const auditSummary = inspectedSummary.auditSummary ?? {
      totalChanges: 0,
      autoFixCount: 0,
      manualCount: 0,
      sampleChanges: [],
    }

    return (
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <button
              type="button"
              onClick={() => setInspectedSummary(null)}
              className="mb-2 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] shadow-xs transition-colors hover:bg-[#F1F5F8] dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.backToListButton}</span>
            </button>
            <h1 className="font-heading text-2xl font-medium tracking-tight text-[#05080B] dark:text-white sm:text-3xl">
              {title}
            </h1>
          </div>
          <span
            className={`rounded-full px-3.5 py-1.5 font-mono text-sm font-semibold tabular-nums ${getScoreBadgeClasses(inspectedSummary.healthScore ?? 0)}`}
          >
            {inspectedSummary.healthScore ?? 0}%
          </span>
        </div>

        <div className="dc-card space-y-5 rounded-3xl p-5 sm:p-6">
          <div className="flex items-start gap-3 rounded-2xl bg-[#FFFBEB] px-4 py-3 text-xs leading-relaxed text-[#B45309] dark:bg-[#271E0D] dark:text-[#FBBF24]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <p>{copy.summaryInfoBanner}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-[#475569] dark:text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              {formatSessionTimestamp(inspectedSummary.savedAt, lang)}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Rows3 className="h-3.5 w-3.5 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
              {copy.rowsCount.replace('{count}', (inspectedSummary.rowCount ?? 0).toLocaleString())}
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono">
              <Columns3 className="h-3.5 w-3.5 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
              {copy.colsCount.replace('{count}', (inspectedSummary.columnCount ?? 0).toLocaleString())}
            </span>
            <span className="font-mono">
              {copy.remainingDays.replace('{days}', String(remainingDays))}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-[#F5F8FA] p-4 dark:bg-[#14161A]">
              <p className="text-xs font-medium text-[#3F4954] dark:text-[#B4BCC4]">
                {t.beforeAfter?.beforeLabel ?? (isEn ? 'Before' : 'Sebelum')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#05080B] tabular-nums dark:text-white">
                {before.healthScore ?? 0}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#E6F7FE] p-4 dark:bg-[#16181C]">
              <p className="text-xs font-medium text-[#006D94] dark:text-[#00B4F0]">
                {t.beforeAfter?.afterLabel ?? (isEn ? 'After' : 'Sesudah')}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#05080B] tabular-nums dark:text-white">
                {after.healthScore ?? 0}%
                {scoreDelta !== 0 && (
                  <span className="ml-2 text-sm text-[#00759E] dark:text-[#00B4F0]">
                    ({scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`})
                  </span>
                )}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F5F8FA] p-4 dark:bg-[#14161A]">
              <p className="text-xs font-medium text-[#3F4954] dark:text-[#B4BCC4]">
                {copy.issuesResolvedLabel}
              </p>
              <p className="mt-1 font-mono text-2xl font-semibold text-[#05080B] tabular-nums dark:text-white">
                {issuesResolved.toLocaleString()}
              </p>
            </div>
          </div>

          <div className="border-t border-black/10 pt-4 dark:border-white/10">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-semibold text-[#05080B] dark:text-white">
                <GitCompareArrows className="h-4 w-4 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
                {copy.auditSummaryHeading}
              </h2>
              <div className="flex items-center gap-2 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                <span className="inline-flex items-center gap-1 font-mono">
                  <Wand2 className="h-3.5 w-3.5 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
                  {auditSummary.autoFixCount} Auto-Fix
                </span>
                <span className="inline-flex items-center gap-1 font-mono">
                  <PencilLine className="h-3.5 w-3.5 text-[#05080B] dark:text-white" aria-hidden="true" />
                  {auditSummary.manualCount} Manual
                </span>
              </div>
            </div>

            {auditSummary.sampleChanges?.length > 0 ? (
              <ul className="mt-3 divide-y divide-black/6 dark:divide-white/8">
                {auditSummary.sampleChanges.map((entry, idx) => (
                  <li
                    key={entry.id ?? idx}
                    className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                  >
                    <span className="font-mono text-[#05080B] dark:text-white">
                      {entry.actionType === 'column_removed' ||
                      entry.actionType === 'column_restored'
                        ? `${t.auditTrail.columnScopeTag} · ${entry.column}`
                        : `#${entry.rowNumber} · ${entry.column}`}
                    </span>
                    <span className="text-[#475569] dark:text-[#CBD5E1]">
                      {String(entry.beforeValue ?? '(kosong)')} →{' '}
                      <strong className="font-semibold text-[#00759E] dark:text-[#00B4F0]">
                        {entry.actionType === 'duplicate_removed'
                          ? t.auditTrail.duplicateRemovedTag
                          : entry.actionType === 'column_removed'
                            ? t.auditTrail.columnRemovedTag
                            : entry.actionType === 'column_restored'
                              ? t.auditTrail.columnRestoredTag
                              : String(entry.afterValue ?? '(kosong)')}
                      </strong>
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {copy.noChangesLogged}
              </p>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-medium tracking-tight text-[#05080B] dark:text-white sm:text-3xl">
            {copy.modalTitle}
          </h1>
          <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
            {copy.modalSubtitle} ({sessions.length}/{MAX_SAVED_SESSIONS})
          </p>
        </div>

        {sessions.length > 0 && (
          <div className="flex items-center gap-2">
            {isConfirmingClear ? (
              <div className="flex flex-wrap items-center gap-2 rounded-full bg-[#FFF1F2] px-3.5 py-1.5 text-xs dark:bg-[#2B121B]">
                <span className="font-medium text-[#BE123C] dark:text-[#FDA4AF]">
                  {copy.clearConfirmMessage}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirmingClear(false)
                    onClearAllSessions()
                  }}
                  className="rounded-full bg-[#BE123C] px-3 py-1 font-semibold text-white hover:bg-[#9F1239]"
                >
                  {copy.clearConfirmYes}
                </button>
                <button
                  type="button"
                  onClick={() => setIsConfirmingClear(false)}
                  className="rounded-full bg-white px-3 py-1 font-semibold text-[#05080B] hover:bg-[#F1F5F8] dark:bg-[#14161A] dark:text-white dark:hover:bg-[#1C1F24]"
                >
                  {copy.clearConfirmCancel}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingClear(true)}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-[#FFF1F2] dark:border-white/15 dark:bg-[#14161A] dark:text-[#FDA4AF] dark:hover:bg-[#230E14]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.clearAllButton}</span>
              </button>
            )}
          </div>
        )}
      </div>

      {/* Empty State (R-27: explains why & gives clear next action) */}
      {sessions.length === 0 ? (
        <div className="dc-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]">
            <History className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#05080B] dark:text-white">
            {copy.emptyTitle}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#3F4954] dark:text-[#B4BCC4]">
            {copy.emptyMessage}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onStartUpload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#00B4F0] px-5 py-2.5 text-sm font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>{t.selectFileButton}</span>
            </button>
            <button
              type="button"
              onClick={() => onLoadSample('ecommerce-sku')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#05080B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E1A24] dark:bg-white dark:text-[#05080B] dark:hover:bg-[#E6F7FE]"
            >
              <span>{isEn ? 'Try Product Catalog' : 'Coba Katalog Produk'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {sessions.map((session) => {
            const isActive = session.id === activeSessionId
            const summaryOnly = isSummaryOnlySession(session)
            const remainingDays = getRemainingRetentionDays(session.savedAt)
            const label =
              session.sourceType === 'preset' && session.presetId
                ? (t.presets[session.presetId]?.label ?? session.fileName)
                : session.fileName

            return (
              <article
                key={session.id}
                className={`dc-card flex flex-col justify-between rounded-3xl p-5 transition-colors ${
                  isActive ? 'ring-2 ring-[#00B4F0]' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#05080B] text-white dark:bg-[#16181C] dark:text-[#00B4F0]">
                        {session.sourceType === 'preset' ? (
                          <Database className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <h2 className="truncate text-sm font-semibold text-[#05080B] dark:text-white">
                          {label}
                        </h2>
                        <p className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                          {formatSessionTimestamp(session.savedAt, lang)}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 font-mono text-xs font-semibold tabular-nums ${getScoreBadgeClasses(session.healthScore ?? 0)}`}
                    >
                      {session.healthScore ?? 0}%
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-[#475569] dark:text-[#CBD5E1]">
                    <span className="rounded-lg bg-[#F5F8FA] px-2.5 py-1 font-mono tabular-nums dark:bg-[#14161A]">
                      {copy.rowsCount.replace('{count}', (session.rowCount ?? 0).toLocaleString())}
                    </span>
                    <span className="rounded-lg bg-[#F5F8FA] px-2.5 py-1 font-mono tabular-nums dark:bg-[#14161A]">
                      {copy.remainingDays.replace('{days}', String(remainingDays))}
                    </span>
                    {isActive && (
                      <span className="rounded-lg bg-[#E6F7FE] px-2.5 py-1 font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                        {copy.activeSessionBadge}
                      </span>
                    )}
                    {summaryOnly && (
                      <span className="rounded-lg bg-[#FFFBEB] px-2.5 py-1 font-semibold text-[#B45309] dark:bg-[#271E0D] dark:text-[#FBBF24]">
                        {copy.summaryOnlyBadge}
                      </span>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-black/8 pt-3.5 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => handleOpenItem(session)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#00B4F0] px-4 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
                  >
                    <span>
                      {summaryOnly ? copy.viewSummaryButton : copy.openButton}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onDeleteSession(session.id)}
                    aria-label={`${copy.deleteAriaLabel}: ${label}`}
                    title={copy.deleteAriaLabel}
                    className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#FFF1F2] hover:text-[#BE123C] dark:text-[#94A3B8] dark:hover:bg-[#2B121B] dark:hover:text-[#FDA4AF]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default HistoryView
