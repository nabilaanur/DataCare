import { Columns3, Copy, Layers, RotateCcw, Trash2, Undo2 } from 'lucide-react'

function truncatePreview(value, maxLen = 40) {
  const str = String(value ?? '')
  if (str.length <= maxLen) return str
  return `${str.slice(0, maxLen - 1)}…`
}

function ColumnAuditPanel({
  columnAudit,
  totalColumns,
  removedColumns = [],
  t,
  onDeleteColumns,
  onRestoreRemovedColumns,
}) {
  const totalFindings = columnAudit?.totalFindings ?? 0
  const hasRemoved = removedColumns.length > 0

  if (totalFindings === 0 && !hasRemoved) {
    return null
  }

  const copy = t.columnAudit
  const exactDuplicates = columnAudit?.exactDuplicates ?? []
  const emptyColumns = columnAudit?.emptyColumns ?? []
  const constantColumns = columnAudit?.constantColumns ?? []

  const canDeleteSingle = totalColumns > 1
  const canDeleteAllDuplicates =
    exactDuplicates.length > 1 && totalColumns - exactDuplicates.length >= 1

  const handleDeleteAllDuplicates = () => {
    if (!canDeleteAllDuplicates || !onDeleteColumns) return
    onDeleteColumns(
      exactDuplicates.map((item) => ({
        column: item.column,
        reasonKind: 'duplicate',
        duplicateOf: item.duplicateOf,
      })),
    )
  }

  return (
    <section
      aria-labelledby="column-audit-heading"
      className="dc-card min-w-0 overflow-hidden rounded-3xl"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-black/8 px-5 py-4 dark:border-white/10 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-start gap-3">
          <span
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
              totalFindings > 0
                ? 'bg-[#FFFBEB] text-[#B45309] ring-1 ring-amber-200/80 dark:bg-[#1C1709] dark:text-[#FBBF24] dark:ring-amber-500/25'
                : 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
            }`}
          >
            <Columns3 className="h-4 w-4" aria-hidden="true" />
          </span>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2
                id="column-audit-heading"
                className="font-heading text-base font-semibold text-[#05080B] dark:text-white"
              >
                {copy.title}
              </h2>
              {totalFindings > 0 && (
                <span className="rounded-full bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] ring-1 ring-amber-200/80 tabular-nums dark:bg-[#1C1709] dark:text-[#FBBF24] dark:ring-amber-500/25">
                  {copy.findingsBadge.replace(
                    '{count}',
                    totalFindings.toLocaleString(),
                  )}
                </span>
              )}
              {hasRemoved && (
                <span className="rounded-full bg-[#E6F7FE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#006D94] tabular-nums dark:bg-[#16181C] dark:text-[#00B4F0]">
                  {copy.removedBadge.replace(
                    '{count}',
                    removedColumns.length.toLocaleString(),
                  )}
                </span>
              )}
            </div>
            <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
              {totalFindings > 0 ? copy.subtitle : copy.removedOnlySubtitle}
            </p>
          </div>
        </div>

        {exactDuplicates.length > 1 && (
          <button
            type="button"
            disabled={!canDeleteAllDuplicates}
            onClick={handleDeleteAllDuplicates}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full bg-[#BE123C] px-4 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#9F1239] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-[#E11D48] dark:hover:bg-[#BE123C] sm:self-center"
          >
            <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>
              {copy.removeAllDuplicatesButton.replace(
                '{count}',
                exactDuplicates.length.toLocaleString(),
              )}
            </span>
          </button>
        )}
      </div>

      {/* Findings List */}
      {totalFindings > 0 && (
        <ul className="max-h-72 divide-y divide-black/6 overflow-y-auto overscroll-contain px-5 py-1 dark:divide-white/8">
          {exactDuplicates.map((item) => (
            <li
              key={`dup-${item.column}`}
              className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFF1F2] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#BE123C] dark:bg-[#2B121B] dark:text-[#FDA4AF]">
                  <Copy className="h-3 w-3" aria-hidden="true" />
                  {copy.duplicateBadge}
                </span>
                <p className="min-w-0 break-words text-[#05080B] dark:text-[#E5E8EC]">
                  {copy.duplicateText
                    .replace('{column}', item.column)
                    .replace('{duplicateOf}', item.duplicateOf)}
                </p>
              </div>

              <button
                type="button"
                disabled={!canDeleteSingle}
                onClick={() =>
                  onDeleteColumns?.([
                    {
                      column: item.column,
                      reasonKind: 'duplicate',
                      duplicateOf: item.duplicateOf,
                    },
                  ])
                }
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-rose-200/90 bg-[#FFF1F2] px-3 py-1 text-xs font-semibold text-[#BE123C] transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45 dark:border-rose-500/30 dark:bg-[#2B121B] dark:text-[#FDA4AF] dark:hover:bg-rose-950/80 sm:self-center"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.removeDuplicateButton}</span>
              </button>
            </li>
          ))}

          {emptyColumns.map((item) => (
            <li
              key={`empty-${item.column}`}
              className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F1F5F8] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#3F4954] dark:bg-[#16181C] dark:text-[#B4BCC4]">
                  <Layers className="h-3 w-3" aria-hidden="true" />
                  {copy.emptyBadge}
                </span>
                <p className="min-w-0 break-words text-[#05080B] dark:text-[#E5E8EC]">
                  {copy.emptyText.replace('{column}', item.column)}
                </p>
              </div>

              <button
                type="button"
                disabled={!canDeleteSingle}
                onClick={() =>
                  onDeleteColumns?.([
                    {
                      column: item.column,
                      reasonKind: 'empty',
                    },
                  ])
                }
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-black/12 bg-white px-3 py-1 text-xs font-semibold text-[#05080B] transition-colors hover:border-rose-300 hover:bg-[#FFF1F2] hover:text-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-rose-500/40 dark:hover:bg-[#2B121B] dark:hover:text-[#FDA4AF] sm:self-center"
              >
                <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.removeColumnButton}</span>
              </button>
            </li>
          ))}

          {constantColumns.map((item) => {
            const previewVal = truncatePreview(item.value)
            return (
              <li
                key={`const-${item.column}`}
                className="flex flex-col gap-2.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#FFFBEB] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]">
                    <Layers className="h-3 w-3" aria-hidden="true" />
                    {copy.constantBadge}
                  </span>
                  <p
                    title={String(item.value ?? '')}
                    className="min-w-0 break-words text-[#05080B] dark:text-[#E5E8EC]"
                  >
                    {copy.constantText
                      .replace('{column}', item.column)
                      .replace('{value}', previewVal)}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={!canDeleteSingle}
                  onClick={() =>
                    onDeleteColumns?.([
                      {
                        column: item.column,
                        reasonKind: 'constant',
                        value: item.value,
                      },
                    ])
                  }
                  className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-black/12 bg-white px-3 py-1 text-xs font-semibold text-[#05080B] transition-colors hover:border-rose-300 hover:bg-[#FFF1F2] hover:text-[#BE123C] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-rose-500/40 dark:hover:bg-[#2B121B] dark:hover:text-[#FDA4AF] sm:self-center"
                >
                  <Trash2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.removeColumnButton}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}

      {/* Removed Columns (Persistent Undo Strip) */}
      {hasRemoved && (
        <div
          className={`flex flex-col gap-2.5 bg-[#F5F8FA] px-5 py-3 dark:bg-[#14161A] sm:flex-row sm:items-center sm:justify-between ${
            totalFindings > 0 ? 'border-t border-black/8 dark:border-white/10' : ''
          }`}
        >
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-[#3F4954] dark:text-[#B4BCC4]">
              {copy.removedListLabel}
            </span>
            {removedColumns.map((entry) => (
              <button
                key={entry.id}
                type="button"
                onClick={() => onRestoreRemovedColumns?.([entry.id])}
                title={copy.restoreColumnTooltip.replace(
                  '{column}',
                  entry.column,
                )}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-black/12 bg-white px-2.5 py-1 font-mono text-[11px] font-medium text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] dark:border-white/15 dark:bg-[#0D0E11] dark:text-[#E5E8EC] dark:hover:border-[#00B4F0] dark:hover:bg-[#16181C] dark:hover:text-[#00B4F0]"
              >
                <Undo2 className="h-3 w-3 shrink-0" aria-hidden="true" />
                <span className="max-w-[160px] truncate">{entry.column}</span>
              </button>
            ))}
          </div>

          {removedColumns.length > 1 && (
            <button
              type="button"
              onClick={() =>
                onRestoreRemovedColumns?.(removedColumns.map((item) => item.id))
              }
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-full border border-black/12 bg-white px-3 py-1 text-xs font-semibold text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-[#00B4F0] dark:hover:bg-[#16181C] dark:hover:text-[#00B4F0] sm:self-center"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              <span>{copy.restoreAllButton}</span>
            </button>
          )}
        </div>
      )}
    </section>
  )
}

export default ColumnAuditPanel
