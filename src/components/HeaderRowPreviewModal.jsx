import { useEffect } from 'react'
import { Check, Table2, X } from 'lucide-react'
import { MAX_HEADER_CANDIDATE_ROWS } from '../utils/parseDataFile'

const MAX_PREVIEW_COLUMNS = 12

function HeaderRowPreviewModal({
  rawRows,
  selectedHeaderRowIndex,
  copy,
  onSelectHeaderRow,
  onClose,
}) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const previewRows = Array.isArray(rawRows)
    ? rawRows.slice(0, MAX_HEADER_CANDIDATE_ROWS)
    : []

  const totalRawCols = previewRows.reduce(
    (max, row) => Math.max(max, Array.isArray(row) ? row.length : 0),
    0,
  )
  const visibleColCount = Math.min(totalRawCols, MAX_PREVIEW_COLUMNS)
  const hiddenColCount = Math.max(0, totalRawCols - visibleColCount)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="header-preview-modal-title"
        className="flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200/95 bg-white text-[#0F172A] shadow-2xl dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC]"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30">
              <Table2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="header-preview-modal-title"
                className="font-heading text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC] sm:text-base"
              >
                {copy.modalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAriaLabel}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable 10-Row Preview Table */}
        <div className="flex-1 overflow-auto p-4 sm:p-5">
          <div className="w-full max-w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-white/12">
            <table className="w-full border-separate border-spacing-0 text-left text-xs">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky left-0 z-10 border-r border-b border-slate-200 bg-slate-100 px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copy.rowColumnLabel}
                  </th>
                  <th
                    scope="col"
                    className="border-r border-b border-slate-200 bg-slate-100 px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-slate-700 dark:border-white/10 dark:bg-slate-800 dark:text-slate-200"
                  >
                    {copy.actionColumnLabel}
                  </th>
                  {Array.from({ length: visibleColCount }, (_, colIdx) => (
                    <th
                      key={colIdx}
                      scope="col"
                      className="border-r border-b border-slate-200 bg-slate-100 px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-slate-600 last:border-r-0 dark:border-white/10 dark:bg-slate-800 dark:text-slate-300"
                    >
                      C{colIdx + 1}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {previewRows.map((row, rowIdx) => {
                  const isSelected = rowIdx === selectedHeaderRowIndex
                  const isLastRow = rowIdx >= rawRows.length - 1
                  const rowCells = Array.isArray(row) ? row : []

                  return (
                    <tr
                      key={rowIdx}
                      onClick={() => {
                        if (!isLastRow) {
                          onSelectHeaderRow(rowIdx)
                          onClose()
                        }
                      }}
                      className={`transition-colors ${
                        isSelected
                          ? 'bg-teal-50/90 dark:bg-[#0D9488]/20'
                          : isLastRow
                            ? 'bg-slate-50/70 opacity-60 dark:bg-slate-900/50'
                            : 'cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/60'
                      }`}
                    >
                      <td
                        className={`sticky left-0 z-10 border-r border-b border-slate-200/80 px-3 py-2 font-mono font-semibold whitespace-nowrap tabular-nums dark:border-white/10 ${
                          isSelected
                            ? 'bg-teal-100/90 text-[#0F766E] dark:bg-[#0D9488]/30 dark:text-teal-200'
                            : 'bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {copy.rowOptionPrefix.replace(
                          '{row}',
                          String(rowIdx + 1),
                        )}
                      </td>

                      <td className="border-r border-b border-slate-200/80 px-3 py-2 whitespace-nowrap dark:border-white/10">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#0D9488] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-white">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            <span>{copy.activeBadge}</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={isLastRow}
                            onClick={(event) => {
                              event.stopPropagation()
                              onSelectHeaderRow(rowIdx)
                              onClose()
                            }}
                            className="cursor-pointer rounded-md border border-slate-300/90 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 transition-colors hover:border-[#0D9488] hover:bg-teal-50 hover:text-[#0D9488] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-400 dark:hover:text-teal-300"
                          >
                            {copy.useAsHeaderButton}
                          </button>
                        )}
                      </td>

                      {Array.from({ length: visibleColCount }, (_, colIdx) => {
                        const rawVal = rowCells[colIdx]
                        const text =
                          rawVal === null || rawVal === undefined
                            ? ''
                            : String(rawVal).trim()
                        return (
                          <td
                            key={colIdx}
                            className={`max-w-[180px] truncate border-r border-b border-slate-200/70 px-3 py-2 font-mono whitespace-nowrap last:border-r-0 dark:border-white/10 ${
                              isSelected
                                ? 'font-semibold text-[#0F172A] dark:text-white'
                                : 'text-slate-700 dark:text-slate-300'
                            }`}
                            title={text || undefined}
                          >
                            {text ? (
                              text
                            ) : (
                              <span className="text-slate-400 dark:text-slate-600">
                                —
                              </span>
                            )}
                          </td>
                        )
                      })}
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {hiddenColCount > 0 && (
            <p className="mt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
              {copy.moreColumnsNote.replace(
                '{count}',
                hiddenColCount.toLocaleString(),
              )}
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex shrink-0 items-center justify-end border-t border-slate-200 px-4 py-3 dark:border-white/10 sm:px-5">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-xl border border-slate-300/90 bg-white px-4 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/15 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            {copy.closeButton}
          </button>
        </div>
      </div>
    </div>
  )
}

export default HeaderRowPreviewModal
