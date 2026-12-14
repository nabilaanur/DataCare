import Papa from 'papaparse'
import * as XLSX from 'xlsx'

function getLocalIsoDateStamp() {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function getCleanExportFileName(format) {
  const ext = format === 'xlsx' ? 'xlsx' : 'csv'
  return `DataCare_Clean_${getLocalIsoDateStamp()}.${ext}`
}

export function buildCleanCsvContent(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []

  const orderedRows = rows.map((row) =>
    columns.map((col) => {
      const value = row[col]
      return value === null || value === undefined ? '' : value
    }),
  )

  return Papa.unparse({
    fields: columns,
    data: orderedRows,
  })
}

export function exportDatasetToCsv(dataset) {
  const fileName = getCleanExportFileName('csv')
  const csvBody = buildCleanCsvContent(dataset)
  // Prefix UTF-8 BOM so Excel on Windows preserves special characters cleanly
  const blob = new Blob([`\uFEFF${csvBody}`], {
    type: 'text/csv;charset=utf-8;',
  })

  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)

  return { fileName }
}

function calculateColumnWidths(matrix, minWidth = 12, maxWidth = 42) {
  const colWidths = []
  matrix.forEach((row) => {
    row.forEach((cell, colIndex) => {
      const len = String(cell ?? '').length + 2
      colWidths[colIndex] = Math.max(colWidths[colIndex] ?? minWidth, len)
    })
  })
  return colWidths.map((wch) => ({ wch: Math.min(maxWidth, wch) }))
}

export function buildAuditSummaryMatrix({
  dataset,
  displayName,
  qcReport,
  initialHealthScore,
  auditLogs,
  t,
}) {
  const exportCopy = t.export
  const auditCopy = t.auditTrail
  const summary = qcReport?.summary ?? {
    totalRows: dataset?.rows?.length ?? 0,
    validRowCount: 0,
    errorCellCount: 0,
    warningCellCount: 0,
    healthScore: 0,
  }

  const startScore = initialHealthScore ?? summary.healthScore
  const delta = summary.healthScore - startScore
  const deltaText = delta > 0 ? `+${delta}%` : `${delta}%`
  const autoFixCount = auditLogs.filter((log) => log.source === 'auto-fix').length
  const manualCount = auditLogs.length - autoFixCount

  const matrix = [
    [exportCopy.summaryTitle, ''],
    [exportCopy.summaryDatasetLabel, displayName || dataset?.fileName || '-'],
    [exportCopy.summaryExportDateLabel, getLocalIsoDateStamp()],
    [
      exportCopy.summaryRowsColsLabel,
      `${summary.totalRows} / ${(dataset?.columns ?? []).length}`,
    ],
    [exportCopy.summaryInitialScoreLabel, `${startScore}%`],
    [exportCopy.summaryCurrentScoreLabel, `${summary.healthScore}%`],
    [exportCopy.summaryScoreDeltaLabel, deltaText],
    [
      exportCopy.summaryTotalChangesLabel,
      `${auditLogs.length} (${autoFixCount} ${auditCopy.sources.autoFix}, ${manualCount} ${auditCopy.sources.manual})`,
    ],
    [exportCopy.summaryRemainingErrorsLabel, summary.errorCellCount],
    [exportCopy.summaryRemainingWarningsLabel, summary.warningCellCount],
    [],
    [
      exportCopy.auditColumns.row,
      exportCopy.auditColumns.column,
      exportCopy.auditColumns.before,
      exportCopy.auditColumns.after,
      exportCopy.auditColumns.source,
    ],
  ]

  if (auditLogs.length === 0) {
    matrix.push([exportCopy.noAuditChangesRow, '', '', '', ''])
  } else {
    auditLogs.forEach((entry) => {
      const isColumnAction =
        entry.actionType === 'column_removed' ||
        entry.actionType === 'column_restored'
      const rowLabel = isColumnAction
        ? auditCopy.columnScopeTag
        : entry.recordId
          ? `#${entry.rowNumber} · ${entry.recordId}`
          : `#${entry.rowNumber}`
      const beforeText =
        entry.beforeValue === null ||
        entry.beforeValue === undefined ||
        entry.beforeValue === ''
          ? auditCopy.emptyValueTag
          : String(entry.beforeValue)
      const afterText =
        entry.actionType === 'duplicate_removed'
          ? auditCopy.duplicateRemovedTag
          : entry.actionType === 'column_removed'
            ? auditCopy.columnRemovedTag
            : entry.actionType === 'column_restored'
              ? auditCopy.columnRestoredTag
              : entry.afterValue === null ||
                  entry.afterValue === undefined ||
                  entry.afterValue === ''
                ? auditCopy.emptyValueTag
                : String(entry.afterValue)
      const sourceText =
        entry.source === 'auto-fix'
          ? auditCopy.sources.autoFix
          : auditCopy.sources.manual

      matrix.push([rowLabel, entry.column, beforeText, afterText, sourceText])
    })
  }

  return matrix
}

export function buildCleanExcelWorkbook({
  dataset,
  displayName,
  qcReport,
  initialHealthScore,
  auditLogs,
  t,
}) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const exportCopy = t.export

  // Sheet 1: Clean_Data
  const cleanMatrix = [
    columns,
    ...rows.map((row) =>
      columns.map((col) => {
        const val = row[col]
        return val === null || val === undefined ? '' : val
      }),
    ),
  ]
  const cleanSheet = XLSX.utils.aoa_to_sheet(cleanMatrix)
  cleanSheet['!cols'] = calculateColumnWidths(cleanMatrix)

  // Sheet 2: QC_Audit_Summary
  const summaryMatrix = buildAuditSummaryMatrix({
    dataset,
    displayName,
    qcReport,
    initialHealthScore,
    auditLogs,
    t,
  })
  const summarySheet = XLSX.utils.aoa_to_sheet(summaryMatrix)
  summarySheet['!cols'] = calculateColumnWidths(summaryMatrix, 16, 48)

  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(
    workbook,
    cleanSheet,
    exportCopy.sheetCleanData || 'Clean_Data',
  )
  XLSX.utils.book_append_sheet(
    workbook,
    summarySheet,
    exportCopy.sheetAuditSummary || 'QC_Audit_Summary',
  )

  return workbook
}

export function exportDatasetToExcel(params) {
  const fileName = getCleanExportFileName('xlsx')
  const workbook = buildCleanExcelWorkbook(params)
  XLSX.writeFile(workbook, fileName)
  return { fileName }
}
