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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-xs sm:p-4"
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
        className="dc-card flex max-h-[88dvh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl text-[#05080B] dark:text-white"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10 sm:px-5 sm:py-4">
          <div className="flex min-w-0 items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]">
              <Table2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="header-preview-modal-title"
                className="font-heading text-sm font-bold text-[#05080B] dark:text-white sm:text-base"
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
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#525E6A] transition-colors hover:bg-[#E6F7FE] hover:text-[#05080B] dark:text-[#A3ACB5] dark:hover:bg-white/10 dark:hover:text-white"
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
                    className="sticky left-0 z-10 border-r border-b border-black/10 bg-[#F1F5F8] px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                  >
                    {copy.rowColumnLabel}
                  </th>
                  <th
                    scope="col"
                    className="border-r border-b border-black/10 bg-[#F1F5F8] px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#05080B] dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                  >
                    {copy.actionColumnLabel}
                  </th>
                  {Array.from({ length: visibleColCount }, (_, colIdx) => (
                    <th
                      key={colIdx}
                      scope="col"
                      className="border-r border-b border-black/10 bg-[#F1F5F8] px-3 py-2.5 font-mono text-[11px] font-semibold whitespace-nowrap text-[#3F4954] last:border-r-0 dark:border-white/10 dark:bg-[#16181C] dark:text-[#B4BCC4]"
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
                          ? 'bg-[#E6F7FE] dark:bg-[#16181C]'
                          : isLastRow
                            ? 'bg-[#F5F8FA]/80 opacity-60 dark:bg-[#0A0B0D]/70'
                            : 'cursor-pointer hover:bg-[#F5F8FA] dark:hover:bg-[#14161A]'
                      }`}
                    >
                      <td
                        className={`sticky left-0 z-10 border-r border-b border-black/8 px-3 py-2 font-mono font-semibold whitespace-nowrap tabular-nums dark:border-white/10 ${
                          isSelected
                            ? 'bg-[#D2F0FD] text-[#006D94] dark:bg-[#1E2228] dark:text-[#00B4F0]'
                            : 'bg-[#F5F8FA] text-[#3F4954] dark:bg-[#111317] dark:text-[#B4BCC4]'
                        }`}
                      >
                        {copy.rowOptionPrefix.replace(
                          '{row}',
                          String(rowIdx + 1),
                        )}
                      </td>

                      <td className="border-r border-b border-slate-200/80 px-3 py-2 whitespace-nowrap dark:border-white/10">
                        {isSelected ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-[#00B4F0] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#05080B]">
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
                            className="cursor-pointer rounded-md border border-black/15 bg-white px-2 py-0.5 text-[11px] font-semibold text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] disabled:cursor-not-allowed disabled:opacity-50 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-[#00B4F0] dark:hover:text-[#00B4F0]"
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
                                ? 'font-semibold text-[#05080B] dark:text-white'
                                : 'text-[#3F4954] dark:text-[#CBD3DB]'
                            }`}
                            title={text || undefined}
                          >
                            {text ? (
                              text
                            ) : (
                              <span className="text-slate-400 dark:text-slate-600">
                                -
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
            className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
          >
            {copy.closeButton}
          </button>
        </div>
      </div>
    </div>
  )
}

export default HeaderRowPreviewModal
