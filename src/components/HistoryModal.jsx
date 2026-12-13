import { useEffect, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Clock,
  Columns3,
  Database,
  FileSpreadsheet,
  FileText,
  GitCompareArrows,
  History,
  Info,
  Lock,
  PencilLine,
  Rows3,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react'
import {
  MAX_SAVED_SESSIONS,
  getRemainingRetentionDays,
  isSummaryOnlySession,
} from '../utils/historyDb'
import DataCareLogo from './DataCareLogo'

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
    return 'bg-[#10B981]/12 text-[#047857] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399] dark:ring-[#10B981]/30'
  }
  if (score >= 70) {
    return 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
  }
  return 'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
}

function HistoryModal({
  sessions,
  activeSessionId,
  initialSummarySession = null,
  isDemoMode,
  lang,
  t,
  onClose,
  onResumeSession,
  onDeleteSession,
  onClearAllSessions,
  onGoToAuth,
}) {
  const [isConfirmingClear, setIsConfirmingClear] = useState(false)
  const [inspectedSummary, setInspectedSummary] = useState(
    initialSummarySession,
  )
  const copy = t.history

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        if (inspectedSummary) {
          setInspectedSummary(null)
        } else {
          onClose()
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [inspectedSummary, onClose])

  const renderSummaryDetailView = (session) => {
    const title =
      session.sourceType === 'preset' && session.presetId
        ? (t.presets[session.presetId]?.label ?? session.fileName)
        : session.fileName
    const remainingDays = getRemainingRetentionDays(session.savedAt)
    const before = session.beforeSummary ?? {
      healthScore: session.healthScore ?? 0,
      totalRows: session.rowCount ?? 0,
      totalIssues: 0,
    }
    const after = session.afterSummary ?? {
      healthScore: session.healthScore ?? 0,
      totalRows: session.rowCount ?? 0,
      totalIssues: 0,
    }
    const scoreDelta = (after.healthScore ?? 0) - (before.healthScore ?? 0)
    const issuesResolved =
      typeof session.issuesResolved === 'number'
        ? session.issuesResolved
        : Math.max(0, (before.totalIssues ?? 0) - (after.totalIssues ?? 0))
    const auditSummary = session.auditSummary ?? {
      totalChanges: 0,
      autoFixCount: 0,
      manualCount: 0,
      sampleChanges: [],
    }

    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={() => setInspectedSummary(null)}
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-200/70 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{copy.backToListButton}</span>
        </button>

        {/* Info Banner: Summary-Only Mode Explanation */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200/90 bg-amber-50/85 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-500/35 dark:bg-amber-950/35 dark:text-amber-100">
          <Info
            className="mt-0.5 h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400"
            aria-hidden="true"
          />
          <p className="text-pretty">{copy.summaryInfoBanner}</p>
        </div>

        {/* File Header Card */}
        <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-xs dark:border-white/12 dark:bg-[#1E293B]">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="rounded-md bg-amber-50 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                  {copy.summaryOnlyBadge}
                </span>
                {session.format && (
                  <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10.5px] font-medium text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300">
                    {session.format}
                  </span>
                )}
              </div>
              <h3 className="font-heading mt-2 truncate text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {title}
              </h3>
              <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                <Clock className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span>{formatSessionTimestamp(session.savedAt, lang)}</span>
                <span>·</span>
                <span>
                  {copy.remainingDays.replace('{days}', String(remainingDays))}
                </span>
              </p>
            </div>

            <span
              className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${getScoreBadgeClasses(after.healthScore ?? session.healthScore)}`}
            >
              {after.healthScore ?? session.healthScore}%
            </span>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 tabular-nums dark:border-white/10 dark:bg-[#0F172A]/80 dark:text-slate-300">
              <Rows3
                className="h-3 w-3 text-[#0D9488] dark:text-teal-400"
                aria-hidden="true"
              />
              {copy.rowsCount.replace(
                '{count}',
                (session.rowCount ?? 0).toLocaleString(),
              )}
            </span>
            {session.columnCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 tabular-nums dark:border-white/10 dark:bg-[#0F172A]/80 dark:text-slate-300">
                <Columns3
                  className="h-3 w-3 text-[#0D9488] dark:text-teal-400"
                  aria-hidden="true"
                />
                {copy.colsCount.replace(
                  '{count}',
                  session.columnCount.toLocaleString(),
                )}
              </span>
            )}
          </div>
        </div>

        {/* Before vs After Summary */}
        <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-xs dark:border-white/12 dark:bg-[#1E293B]">
          <div className="flex items-center gap-2">
            <GitCompareArrows
              className="h-4 w-4 text-[#0D9488] dark:text-teal-400"
              aria-hidden="true"
            />
            <h4 className="font-heading text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {copy.beforeAfterHeading}
            </h4>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <div className="rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/80">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {t.export.beforeAfterCard.healthScoreLabel}
              </p>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">
                  {before.healthScore}%
                </span>
                <ArrowRight
                  className="h-3 w-3 text-slate-400"
                  aria-hidden="true"
                />
                <span className="text-[#0F172A] dark:text-white">
                  {after.healthScore}%
                </span>
              </div>
              {scoreDelta !== 0 && (
                <p
                  className={`mt-0.5 font-mono text-[10.5px] font-semibold ${
                    scoreDelta > 0
                      ? 'text-[#059669] dark:text-[#34D399]'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/80">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {t.export.beforeAfterCard.rowsLabel}
              </p>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-sm font-bold tabular-nums">
                <span className="text-slate-500 dark:text-slate-400">
                  {(before.totalRows ?? 0).toLocaleString()}
                </span>
                <ArrowRight
                  className="h-3 w-3 text-slate-400"
                  aria-hidden="true"
                />
                <span className="text-[#0F172A] dark:text-white">
                  {(after.totalRows ?? 0).toLocaleString()}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200/90 bg-slate-50 px-3 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/80">
              <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                {copy.issuesResolvedLabel}
              </p>
              <p className="font-mono mt-1 text-base font-bold text-[#059669] tabular-nums dark:text-[#34D399]">
                {issuesResolved.toLocaleString()}
              </p>
              <p className="mt-0.5 font-mono text-[10.5px] text-slate-500 dark:text-slate-400">
                {(before.totalIssues ?? 0).toLocaleString()} →{' '}
                {(after.totalIssues ?? 0).toLocaleString()}
              </p>
            </div>
          </div>
        </div>

        {/* QC Audit Trail Summary */}
        <div className="rounded-2xl border border-slate-200/95 bg-white p-4 shadow-xs dark:border-white/12 dark:bg-[#1E293B]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-heading text-xs font-bold text-[#0F172A] dark:text-[#F8FAFC]">
              {copy.auditSummaryHeading}
            </h4>
            <div className="flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
              <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 px-2 py-0.5 font-semibold text-[#0D9488] dark:bg-[#0D9488]/20 dark:text-teal-300">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {t.auditTrail.autoFixCountLabel.replace(
                  '{count}',
                  (auditSummary.autoFixCount ?? 0).toLocaleString(),
                )}
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                <PencilLine className="h-3 w-3" aria-hidden="true" />
                {t.auditTrail.manualCountLabel.replace(
                  '{count}',
                  (auditSummary.manualCount ?? 0).toLocaleString(),
                )}
              </span>
            </div>
          </div>

          {Array.isArray(auditSummary.sampleChanges) &&
          auditSummary.sampleChanges.length > 0 ? (
            <ul className="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1">
              {auditSummary.sampleChanges.map((entry) => (
                <li
                  key={entry.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1.5 font-mono text-[11px] dark:border-white/10 dark:bg-[#0F172A]/80"
                >
                  <span className="font-semibold text-slate-700 dark:text-slate-200">
                    #{entry.rowNumber} · {entry.column}
                  </span>
                  <span className="truncate text-slate-600 dark:text-slate-300">
                    {String(entry.beforeValue ?? '—')} →{' '}
                    <span className="font-semibold text-[#059669] dark:text-[#34D399]">
                      {entry.actionType === 'duplicate_removed'
                        ? t.auditTrail.duplicateRemovedTag
                        : String(entry.afterValue ?? '—')}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-300">
              {copy.noChangesLogged}
            </p>
          )}
        </div>
      </div>
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/55 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="history-modal-title"
        className="flex h-dvh w-full max-w-lg flex-col border-l border-slate-200 bg-[#F4F7FA] shadow-2xl dark:border-white/12 dark:bg-[#090F1E]"
      >
        {/* Drawer Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 bg-white px-5 py-4 dark:border-white/10 dark:bg-[#1E293B]">
          <div className="flex items-start gap-3">
            <DataCareLogo className="h-9 w-9" />
            <div>
              <div className="flex items-center gap-2">
                <h2
                  id="history-modal-title"
                  className="font-heading text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {inspectedSummary ? copy.summaryViewTitle : copy.modalTitle}
                </h2>
                <span className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums dark:border-white/12 dark:bg-[#0F172A] dark:text-slate-200">
                  {sessions.length}/{MAX_SAVED_SESSIONS}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAriaLabel}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Session List or Summary Detail Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {isDemoMode ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300">
                <Lock className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="font-heading mt-4 text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                {t.auth.demo.historyLockedTitle}
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
                {t.auth.demo.historyLockedDesc}
              </p>
              <button
                type="button"
                onClick={onGoToAuth}
                className="mt-5 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all hover:from-[#0F766E] hover:to-[#1D4ED8]"
              >
                <span>{t.auth.demo.modalPrimaryCta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : inspectedSummary ? (
            renderSummaryDetailView(inspectedSummary)
          ) : sessions.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center px-6 py-12 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-200/80 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                <History className="h-6 w-6" aria-hidden="true" />
              </div>
              <p className="font-heading mt-4 text-sm font-bold text-[#0F172A] dark:text-slate-100">
                {copy.emptyTitle}
              </p>
              <p className="mt-1.5 max-w-xs text-xs leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
                {copy.emptyMessage}
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {sessions.map((session) => {
                const isCurrent = session.id === activeSessionId
                const summaryOnly = isSummaryOnlySession(session)
                const remainingDays = getRemainingRetentionDays(session.savedAt)
                const title =
                  session.sourceType === 'preset' && session.presetId
                    ? (t.presets[session.presetId]?.label ?? session.fileName)
                    : session.fileName
                const customChartCount =
                  session.dashboardCharts?.customCharts?.length ?? 0
                const auditCount =
                  session.auditSummary?.totalChanges ??
                  session.auditLogs?.length ??
                  0

                return (
                  <li
                    key={session.id}
                    className={`rounded-2xl border p-4 shadow-xs transition-colors ${
                      isCurrent
                        ? 'border-[#0D9488]/60 bg-teal-50/60 dark:border-teal-400/50 dark:bg-[#0D9488]/15'
                        : 'border-slate-200/95 bg-white hover:border-slate-300 dark:border-white/12 dark:bg-[#1E293B] dark:hover:border-white/20'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-2.5">
                        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300">
                          {session.sourceType === 'preset' ? (
                            <Database className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <FileSpreadsheet
                              className="h-4 w-4"
                              aria-hidden="true"
                            />
                          )}
                        </span>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-heading truncate text-sm font-bold text-[#0F172A] dark:text-slate-100">
                              {title}
                            </p>
                            {isCurrent && (
                              <span className="rounded-md bg-[#0D9488]/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0D9488] dark:bg-[#06B6D4]/15 dark:text-[#22D3EE]">
                                {copy.activeSessionBadge}
                              </span>
                            )}
                            {summaryOnly && (
                              <span className="rounded-md bg-amber-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                                {copy.summaryOnlyBadge}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                            <Clock
                              className="h-3 w-3 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              {formatSessionTimestamp(session.savedAt, lang)}
                            </span>
                          </p>
                        </div>
                      </div>

                      <span
                        className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${getScoreBadgeClasses(session.healthScore)}`}
                      >
                        {session.healthScore}%
                      </span>
                    </div>

                    {/* Metadata Pills */}
                    <div className="mt-3 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                      <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-700 tabular-nums dark:border-white/10 dark:bg-[#0F172A]/85 dark:text-slate-300">
                        <Rows3
                          className="h-3 w-3 text-[#0D9488] dark:text-[#06B6D4]"
                          aria-hidden="true"
                        />
                        {copy.rowsCount.replace(
                          '{count}',
                          (session.rowCount ?? 0).toLocaleString(),
                        )}
                      </span>
                      <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 text-slate-600 tabular-nums dark:border-white/10 dark:bg-[#0F172A]/85 dark:text-slate-300">
                        {copy.remainingDays.replace(
                          '{days}',
                          String(remainingDays),
                        )}
                      </span>
                      {auditCount > 0 && (
                        <span className="rounded-md bg-[#0D9488]/10 px-2 py-0.5 font-medium text-[#0D9488] tabular-nums dark:bg-[#0D9488]/20 dark:text-[#2DD4BF]">
                          {copy.auditChangesPill.replace(
                            '{count}',
                            auditCount.toLocaleString(),
                          )}
                        </span>
                      )}
                      {customChartCount > 0 && (
                        <span className="rounded-md bg-[#06B6D4]/10 px-2 py-0.5 font-medium text-[#0891B2] tabular-nums dark:bg-[#06B6D4]/20 dark:text-[#22D3EE]">
                          {copy.customChartsPill.replace(
                            '{count}',
                            customChartCount.toLocaleString(),
                          )}
                        </span>
                      )}
                    </div>

                    {/* Card Actions */}
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-200/80 pt-3 dark:border-white/10">
                      {summaryOnly ? (
                        <button
                          type="button"
                          onClick={() => setInspectedSummary(session)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-amber-300/90 bg-amber-50/90 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-2xs transition-colors hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:border-amber-500/40 dark:bg-amber-500/15 dark:text-amber-200 dark:hover:bg-amber-500/25"
                        >
                          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{copy.viewSummaryButton}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onResumeSession(session)}
                          className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-[#0F766E] hover:to-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
                        >
                          <span>{copy.openButton}</span>
                          <ArrowUpRight
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => onDeleteSession(session.id)}
                        aria-label={copy.deleteAriaLabel}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:text-slate-300 dark:hover:border-rose-500/30 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{copy.deleteButton}</span>
                      </button>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        {/* Footer with Clear All Confirmation */}
        {!isDemoMode && !inspectedSummary && sessions.length > 0 && (
          <div className="shrink-0 border-t border-slate-200 bg-white px-5 py-3.5 dark:border-white/10 dark:bg-[#1E293B]">
            {isConfirmingClear ? (
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-rose-700 dark:text-rose-300">
                  <AlertTriangle
                    className="h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{copy.clearConfirmMessage}</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsConfirmingClear(false)}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-white/12 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                  >
                    {copy.clearConfirmCancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsConfirmingClear(false)
                      onClearAllSessions()
                    }}
                    className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 dark:bg-rose-500 dark:text-slate-950 dark:hover:bg-rose-400"
                  >
                    {copy.clearConfirmYes}
                  </button>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setIsConfirmingClear(true)}
                className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-rose-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:border-rose-500/30 dark:bg-slate-900 dark:text-rose-300 dark:hover:bg-rose-950/50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.clearAllButton}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

export default HistoryModal
