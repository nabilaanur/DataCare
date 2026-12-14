import { useId, useState } from 'react'
import {
  ArrowRight,
  ChevronDown,
  GitCompareArrows,
  History,
  PencilLine,
  Trash2,
  Undo2,
  Wand2,
} from 'lucide-react'

function formatDisplayValue(value, emptyLabel) {
  if (value === null || value === undefined || value === '') {
    return { isEmpty: true, text: emptyLabel }
  }
  const str = String(value)
  const hasEdgeSpace = str !== str.trim()
  return {
    isEmpty: false,
    hasEdgeSpace,
    text: str,
  }
}

function AuditTrailPanel({
  auditLogs,
  initialHealthScore,
  currentHealthScore,
  t,
}) {
  const [isOpen, setIsOpen] = useState(false)
  const contentId = useId()
  const copy = t.auditTrail

  const totalChanges = auditLogs.length
  const autoFixCount = auditLogs.filter(
    (entry) => entry.source === 'auto-fix',
  ).length
  const manualCount = totalChanges - autoFixCount
  const scoreDelta =
    initialHealthScore !== null && initialHealthScore !== undefined
      ? currentHealthScore - initialHealthScore
      : 0

  const deltaLabel =
    scoreDelta > 0
      ? `+${scoreDelta}%`
      : scoreDelta < 0
        ? `${scoreDelta}%`
        : '0%'

  const deltaBadgeClass =
    scoreDelta > 0
      ? 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
      : scoreDelta < 0
        ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
        : 'bg-[#F1F5F8] text-[#3F4954] ring-1 ring-black/10 dark:bg-[#16181C] dark:text-[#B4BCC4] dark:ring-white/12'

  return (
    <section
      data-tour="audit-trail"
      aria-labelledby="audit-trail-heading"
      className="dc-card min-w-0 overflow-hidden rounded-3xl"
    >
      {/* Collapsible Header Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-controls={contentId}
        aria-label={isOpen ? copy.toggleCollapseLabel : copy.toggleExpandLabel}
        className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#F5F7FC] dark:hover:bg-white/5 sm:px-5 sm:py-4"
      >
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]">
            <GitCompareArrows className="h-4 w-4" aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="audit-trail-heading"
                className="font-heading text-sm font-bold text-[#05080B] dark:text-white"
              >
                {copy.title}
              </h2>
              <span
                className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                  totalChanges > 0
                    ? 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
                    : 'bg-[#F1F5F8] text-[#3F4954] ring-1 ring-black/10 dark:bg-[#16181C] dark:text-[#B4BCC4] dark:ring-white/12'
                }`}
              >
                {copy.changesBadge.replace(
                  '{count}',
                  totalChanges.toLocaleString(),
                )}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {copy.subtitle}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {totalChanges > 0 && initialHealthScore !== null && (
            <span className="hidden items-center gap-1.5 rounded-lg border border-black/10 bg-[#F5F8FA] px-2.5 py-1 font-mono text-xs font-semibold text-[#05080B] tabular-nums dark:border-white/12 dark:bg-[#14161A] dark:text-white sm:inline-flex">
              <span>{initialHealthScore}%</span>
              <ArrowRight
                className="h-3 w-3 text-slate-400 dark:text-slate-500"
                aria-hidden="true"
              />
              <span>{currentHealthScore}%</span>
              <span
                className={`ml-0.5 rounded px-1.5 py-0.5 text-[10px] ${deltaBadgeClass}`}
              >
                {deltaLabel}
              </span>
            </span>
          )}

          <ChevronDown
            className={`h-4 w-4 shrink-0 text-slate-500 transition-transform duration-200 dark:text-slate-400 ${
              isOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </div>
      </button>

      {/* Collapsible Content */}
      {isOpen && (
        <div
          id={contentId}
          className="border-t border-black/8 dark:border-white/10"
        >
          {totalChanges === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F8] text-[#3F4954] dark:bg-[#16181C] dark:text-[#B4BCC4]">
                <History className="h-5 w-5" aria-hidden="true" />
              </div>
              <p className="font-heading mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
                {copy.emptyTitle}
              </p>
              <p className="mt-1 max-w-md text-xs leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
                {copy.emptyMessage}
              </p>
            </div>
          ) : (
            <div className="space-y-4 p-4 sm:p-5">
              {/* Before vs After Summary Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex flex-col justify-between rounded-2xl bg-[#F5F8FA] px-4 py-3 dark:bg-[#14161A]">
                  <p className="text-[11px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                    {copy.totalChangesLabel}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-2xl font-semibold tracking-tight text-[#05080B] tabular-nums dark:text-white">
                      {totalChanges.toLocaleString()}
                    </p>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {autoFixCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F7FE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                          <Wand2 className="h-3 w-3" aria-hidden="true" />
                          {copy.autoFixCountLabel.replace(
                            '{count}',
                            autoFixCount.toLocaleString(),
                          )}
                        </span>
                      )}
                      {manualCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
                          <PencilLine className="h-3 w-3" aria-hidden="true" />
                          {copy.manualCountLabel.replace(
                            '{count}',
                            manualCount.toLocaleString(),
                          )}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex flex-col justify-between rounded-2xl bg-[#F5F8FA] px-4 py-3 dark:bg-[#14161A]">
                  <p className="text-[11px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
                    {copy.healthScoreCompareLabel}
                  </p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-xl font-semibold text-slate-500 tabular-nums dark:text-slate-400">
                      {initialHealthScore ?? currentHealthScore}%
                    </span>
                    <ArrowRight
                      className="h-4 w-4 text-slate-400 dark:text-slate-500"
                      aria-hidden="true"
                    />
                    <span className="font-mono text-2xl font-semibold text-[#05080B] tabular-nums dark:text-white">
                      {currentHealthScore}%
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${deltaBadgeClass}`}
                    >
                      {deltaLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Change History Table */}
              <div className="max-h-80 w-full max-w-full overflow-x-auto overflow-y-auto overscroll-contain rounded-xl border border-black/10 dark:border-white/10">
                <table className="w-full border-separate border-spacing-0 text-left text-xs">
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className="sticky top-0 z-10 border-r border-b border-black/10 bg-[#F1F5F8] px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                      >
                        {copy.columns.rowOrId}
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 z-10 border-r border-b border-black/10 bg-[#F1F5F8] px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                      >
                        {copy.columns.columnName}
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 z-10 border-r border-b border-black/10 bg-[#F1F5F8] px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                      >
                        {copy.columns.before}
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 z-10 border-r border-b border-black/10 bg-[#F1F5F8] px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                      >
                        {copy.columns.after}
                      </th>
                      <th
                        scope="col"
                        className="sticky top-0 z-10 border-b border-black/10 bg-[#F1F5F8] px-3.5 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                      >
                        {copy.columns.source}
                      </th>
                    </tr>
                  </thead>

                  <tbody>
                    {auditLogs.map((entry) => {
                      const isAutoFix = entry.source === 'auto-fix'
                      const isDuplicateRemoved =
                        entry.actionType === 'duplicate_removed'
                      const isColumnRemoved =
                        entry.actionType === 'column_removed'
                      const isColumnRestored =
                        entry.actionType === 'column_restored'
                      const isColumnAction = isColumnRemoved || isColumnRestored
                      const beforeDisplay = formatDisplayValue(
                        entry.beforeValue,
                        copy.emptyValueTag,
                      )
                      const afterDisplay = formatDisplayValue(
                        entry.afterValue,
                        copy.emptyValueTag,
                      )

                      return (
                        <tr
                          key={entry.id}
                          className="transition-colors hover:bg-[#F5F8FA] dark:hover:bg-[#14161A]"
                        >
                          {/* Row / ID */}
                          <td className="border-r border-b border-black/6 px-3.5 py-2.5 font-mono whitespace-nowrap text-[#3F4954] tabular-nums dark:border-white/8 dark:text-[#CBD3DB]">
                            {isColumnAction ? (
                              <span className="inline-flex items-center rounded-full bg-[#FFFBEB] px-2.5 py-0.5 font-sans text-[11px] font-semibold text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]">
                                {copy.columnScopeTag}
                              </span>
                            ) : (
                              <>
                                <span className="font-semibold text-[#05080B] dark:text-white">
                                  #{entry.rowNumber}
                                </span>
                                {entry.recordId && (
                                  <span className="ml-1.5 text-slate-500 dark:text-[#8E96A0]">
                                    · {entry.recordId}
                                  </span>
                                )}
                              </>
                            )}
                          </td>

                          {/* Column */}
                          <td className="border-r border-b border-black/6 px-3.5 py-2.5 whitespace-nowrap dark:border-white/8">
                            <span className="rounded-md bg-[#F1F5F8] px-2 py-0.5 font-mono text-[11px] font-medium text-[#05080B] dark:bg-[#16181C] dark:text-[#E5E8EC]">
                              {entry.column}
                            </span>
                          </td>

                          {/* Before */}
                          <td className="border-r border-b border-black/6 px-3.5 py-2.5 font-mono whitespace-pre dark:border-white/8">
                            {beforeDisplay.isEmpty ? (
                              <span className="text-slate-400 italic dark:text-[#78818C]">
                                {beforeDisplay.text}
                              </span>
                            ) : (
                              <span
                                className={`inline-block rounded px-1.5 py-0.5 text-rose-800 dark:text-rose-300 ${
                                  beforeDisplay.hasEdgeSpace
                                    ? 'bg-rose-50 ring-1 ring-rose-200/80 dark:bg-rose-950/50 dark:ring-rose-500/30'
                                    : 'bg-rose-50/70 dark:bg-rose-950/35'
                                }`}
                              >
                                {beforeDisplay.hasEdgeSpace
                                  ? `"${beforeDisplay.text}"`
                                  : beforeDisplay.text}
                              </span>
                            )}
                          </td>

                          {/* After */}
                          <td className="border-r border-b border-black/6 px-3.5 py-2.5 font-mono whitespace-pre dark:border-white/8">
                            {isDuplicateRemoved || isColumnRemoved ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-2 py-0.5 font-sans text-[11px] font-semibold text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
                                <Trash2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {isColumnRemoved
                                  ? copy.columnRemovedTag
                                  : copy.duplicateRemovedTag}
                              </span>
                            ) : isColumnRestored ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F7FE] px-2 py-0.5 font-sans text-[11px] font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                                <Undo2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {copy.columnRestoredTag}
                              </span>
                            ) : afterDisplay.isEmpty ? (
                              <span className="text-slate-400 italic dark:text-[#78818C]">
                                {afterDisplay.text}
                              </span>
                            ) : (
                              <span className="inline-block rounded bg-[#E6F7FE] px-1.5 py-0.5 text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                                {afterDisplay.hasEdgeSpace
                                  ? `"${afterDisplay.text}"`
                                  : afterDisplay.text}
                              </span>
                            )}
                          </td>

                          {/* Source */}
                          <td className="border-b border-black/6 px-3.5 py-2.5 whitespace-nowrap dark:border-white/8">
                            {isAutoFix ? (
                              <span className="inline-flex items-center gap-1 rounded-md bg-[#E6F7FE] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                                <Wand2
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {copy.sources.autoFix}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-md bg-sky-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-sky-800 ring-1 ring-sky-200/80 dark:bg-sky-500/15 dark:text-sky-300 dark:ring-sky-400/25">
                                <PencilLine
                                  className="h-3 w-3"
                                  aria-hidden="true"
                                />
                                {copy.sources.manual}
                              </span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default AuditTrailPanel
