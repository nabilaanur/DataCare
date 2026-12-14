import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  AlertOctagon,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  History,
  PencilLine,
  RotateCcw,
  Table2,
  Trash2,
  Wand2,
  X,
} from 'lucide-react'
import { formatIssueMessage } from '../utils/qcValidator'
import {
  exportDatasetToCsv,
  exportDatasetToExcel,
} from '../utils/exportDataset'
import {
  MAX_HEADER_CANDIDATE_ROWS,
  buildHeaderRowPreviewText,
} from '../utils/parseDataFile'
import AuditTrailPanel from './AuditTrailPanel'
import ColumnAuditPanel from './ColumnAuditPanel'
import HeaderRowPreviewModal from './HeaderRowPreviewModal'
import MiniBiDashboard from './MiniBiDashboard'

const PAGE_SIZE_OPTIONS = [25, 50, 100]
const DEFAULT_PAGE_SIZE = 50
const READINESS_THRESHOLD = 90
const CAUTION_THRESHOLD = 70

function getHealthTheme(score) {
  if (score >= READINESS_THRESHOLD) {
    return {
      tier: 'ready',
      statusKey: 'healthReady',
      scoreText: 'text-[#00759E] dark:text-[#00B4F0]',
      badge:
        'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]',
      bar: 'bg-[#00B4F0]',
      iconBox:
        'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]',
      adviceBox:
        'border-[#00B4F0]/25 bg-[#E6F7FE]/60 dark:border-[#00B4F0]/25 dark:bg-[#14161A]',
      adviceTitle: 'text-[#006D94] dark:text-[#00B4F0]',
      adviceText: 'text-[#3F4954] dark:text-[#B4BCC4]',
      adviceIcon: 'text-[#00759E] dark:text-[#00B4F0]',
    }
  }
  if (score >= CAUTION_THRESHOLD) {
    return {
      tier: 'caution',
      statusKey: 'healthCaution',
      scoreText: 'text-amber-700 dark:text-amber-400',
      badge:
        'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
      bar: 'bg-amber-500',
      iconBox:
        'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
      adviceBox:
        'border-amber-200/90 bg-amber-50/70 dark:border-amber-500/25 dark:bg-amber-950/30',
      adviceTitle: 'text-amber-900 dark:text-amber-200',
      adviceText: 'text-amber-900/85 dark:text-amber-100/85',
      adviceIcon: 'text-amber-600 dark:text-amber-400',
    }
  }
  return {
    tier: 'not-ready',
    statusKey: 'healthNotReady',
    scoreText: 'text-rose-700 dark:text-rose-400',
    badge:
      'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
    bar: 'bg-rose-500',
    iconBox:
      'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
    adviceBox:
      'border-rose-200/90 bg-rose-50/70 dark:border-rose-500/25 dark:bg-rose-950/30',
    adviceTitle: 'text-rose-900 dark:text-rose-200',
    adviceText: 'text-rose-900/85 dark:text-rose-100/85',
    adviceIcon: 'text-rose-600 dark:text-rose-400',
  }
}

function formatNaturalList(items, conjunction) {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} ${conjunction} ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, ${conjunction} ${items[items.length - 1]}`
}

function buildHealthScoreReason({
  healthScore,
  threshold,
  rowResults,
  kpiCopy,
}) {
  if (healthScore >= threshold) {
    return kpiCopy.reasonReady.replace('{target}', String(threshold))
  }

  let missingCount = 0
  let duplicateRowCount = 0
  let formatAnomalyCount = 0

  rowResults.forEach((rowResult) => {
    let rowHasDuplicate = false
    Object.values(rowResult.cells).forEach((cell) => {
      let hasFormatAnomaly = false
      cell.issues.forEach((issue) => {
        if (issue.code === 'missingValue') {
          missingCount += 1
        } else if (issue.code === 'duplicateId') {
          rowHasDuplicate = true
        } else {
          hasFormatAnomaly = true
        }
      })
      if (hasFormatAnomaly) {
        formatAnomalyCount += 1
      }
    })
    if (rowHasDuplicate) {
      duplicateRowCount += 1
    }
  })

  const parts = []
  if (missingCount > 0) {
    const template =
      missingCount === 1 && kpiCopy.reasonMissingSingular
        ? kpiCopy.reasonMissingSingular
        : kpiCopy.reasonMissing
    parts.push(template.replace('{count}', missingCount.toLocaleString()))
  }
  if (duplicateRowCount > 0) {
    const template =
      duplicateRowCount === 1 && kpiCopy.reasonDuplicatesSingular
        ? kpiCopy.reasonDuplicatesSingular
        : kpiCopy.reasonDuplicates
    parts.push(template.replace('{count}', duplicateRowCount.toLocaleString()))
  }
  if (formatAnomalyCount > 0) {
    const template =
      formatAnomalyCount === 1 && kpiCopy.reasonFormatAnomaliesSingular
        ? kpiCopy.reasonFormatAnomaliesSingular
        : kpiCopy.reasonFormatAnomalies
    parts.push(template.replace('{count}', formatAnomalyCount.toLocaleString()))
  }

  if (parts.length === 0) {
    return kpiCopy.reasonReady.replace('{target}', String(threshold))
  }

  const joined = formatNaturalList(parts, kpiCopy.reasonConjunction)
  return kpiCopy.reasonNotReadyPrefix.replace('{reasons}', joined)
}

function getRecommendedAdvice({
  healthScore,
  errorCellCount,
  hasAutoFixableIssues,
  kpiCopy,
}) {
  if (healthScore >= READINESS_THRESHOLD) {
    return kpiCopy.adviceReady
  }
  if (healthScore >= CAUTION_THRESHOLD) {
    return kpiCopy.adviceCaution
  }
  if (!hasAutoFixableIssues && errorCellCount > 0) {
    return kpiCopy.adviceNotReadyManual.replace(
      '{errors}',
      errorCellCount.toLocaleString(),
    )
  }
  return kpiCopy.adviceNotReadyAutoFix
}

function buildAutoFixBreakdown(stats, cleaningCopy) {
  const parts = []
  if (stats.removedDuplicates > 0) {
    parts.push(
      cleaningCopy.detailDuplicates.replace('{count}', stats.removedDuplicates),
    )
  }
  if (stats.trimmedCells > 0) {
    parts.push(
      cleaningCopy.detailTrimmed.replace('{count}', stats.trimmedCells),
    )
  }
  if (stats.standardizedCategories > 0) {
    parts.push(
      cleaningCopy.detailCategories.replace(
        '{count}',
        stats.standardizedCategories,
      ),
    )
  }
  if (stats.standardizedDates > 0) {
    parts.push(
      cleaningCopy.detailDates.replace('{count}', stats.standardizedDates),
    )
  }
  return parts
}

function DataPreviewTable({
  dataset,
  qcReport,
  columnAudit,
  removedColumns = [],
  hasAutoFixableIssues,
  displayName,
  hasModifications,
  auditLogs,
  initialQcSummary,
  initialHealthScore,
  cleaningFeedback,
  defaultChartOverrides,
  customCharts,
  isDark,
  lang,
  t,
  onReset,
  onAutoFix,
  onRestoreOriginal,
  onDismissFeedback,
  onUpdateCell,
  onDeleteColumns,
  onRestoreRemovedColumns,
  onChangeHeaderRow,
  onAddChart,
  onUpdateChart,
  onDeleteChart,
  onSaveChartTitle,
  onResetCharts,
  onCheckDownloadAllowed,
  onDownloadCompleted,
  onNotifyToast,
  activeTab: controlledActiveTab,
  onTabChange,
}) {
  const [internalActiveTab, setInternalActiveTab] = useState('qc')
  const activeTab = controlledActiveTab ?? internalActiveTab
  const setActiveTab = onTabChange ?? setInternalActiveTab
  const [filterMode, setFilterMode] = useState('all')
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE)
  const [currentPage, setCurrentPage] = useState(1)
  const [tooltip, setTooltip] = useState(null)
  const [editingCell, setEditingCell] = useState(null)
  const [draftValue, setDraftValue] = useState('')
  const [isExportMenuOpen, setIsExportMenuOpen] = useState(false)
  const [pendingExportFormat, setPendingExportFormat] = useState(null)
  const [exportFeedback, setExportFeedback] = useState(null)
  const [isHeaderPreviewOpen, setIsHeaderPreviewOpen] = useState(false)
  const [pendingDeleteColumn, setPendingDeleteColumn] = useState(null)

  const closeTimerRef = useRef(null)
  const skipNextBlurCommitRef = useRef(false)
  const exportMenuRef = useRef(null)
  const tableScrollRef = useRef(null)
  const tooltipId = useId()
  const pageSizeSelectId = useId()
  const headerRowSelectId = useId()

  const { summary, rowResults } = qcReport
  const totalRows = summary.totalRows
  const totalCols = dataset.columns.length
  const beforeSummary = initialQcSummary ?? summary
  const beforeHealthScore = beforeSummary.healthScore
  const scoreDelta = summary.healthScore - beforeHealthScore
  const beforeTotalRows = beforeSummary.totalRows
  const rowsRemovedCount = Math.max(0, beforeTotalRows - summary.totalRows)
  const beforeAfterCopy = t.export.beforeAfterCard
  const healthTheme = getHealthTheme(summary.healthScore)
  const recommendedAdvice = getRecommendedAdvice({
    healthScore: summary.healthScore,
    errorCellCount: summary.errorCellCount,
    hasAutoFixableIssues,
    kpiCopy: t.kpi,
  })

  const healthScoreReason = useMemo(
    () =>
      buildHealthScoreReason({
        healthScore: summary.healthScore,
        threshold: READINESS_THRESHOLD,
        rowResults,
        kpiCopy: t.kpi,
      }),
    [summary.healthScore, rowResults, t.kpi],
  )

  const canSelectHeaderRow =
    dataset.sourceType === 'upload' &&
    Array.isArray(dataset.rawRows) &&
    dataset.rawRows.length > 1 &&
    Boolean(onChangeHeaderRow)

  const currentHeaderRowIndex =
    typeof dataset.headerRowIndex === 'number' ? dataset.headerRowIndex : 0

  const headerRowOptions = useMemo(() => {
    if (!canSelectHeaderRow) return []
    const maxOptions = Math.min(
      MAX_HEADER_CANDIDATE_ROWS,
      dataset.rawRows.length - 1,
    )
    return Array.from({ length: maxOptions }, (_, idx) => {
      const snippet = buildHeaderRowPreviewText(
        dataset.rawRows[idx],
        t.headerSelector.emptyRowLabel,
      )
      return {
        index: idx,
        label: `${t.headerSelector.rowOptionPrefix.replace('{row}', String(idx + 1))}: ${snippet}`,
      }
    })
  }, [
    canSelectHeaderRow,
    dataset.rawRows,
    t.headerSelector.emptyRowLabel,
    t.headerSelector.rowOptionPrefix,
  ])

  // Dismiss tooltip on Escape (WCAG 1.4.13 Dismissible)
  useEffect(() => {
    if (!tooltip) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setTooltip(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [tooltip])

  useEffect(() => {
    return () => {
      if (closeTimerRef.current) {
        clearTimeout(closeTimerRef.current)
      }
    }
  }, [])

  // Close export dropdown on outside click or Escape
  useEffect(() => {
    if (!isExportMenuOpen) return
    const handlePointerDown = (event) => {
      if (
        exportMenuRef.current &&
        !exportMenuRef.current.contains(event.target)
      ) {
        setIsExportMenuOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsExportMenuOpen(false)
      }
    }
    window.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isExportMenuOpen])

  // Close soft-warning export modal on Escape
  useEffect(() => {
    if (!pendingExportFormat) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPendingExportFormat(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pendingExportFormat])

  // Close manual column delete confirmation modal on Escape
  useEffect(() => {
    if (!pendingDeleteColumn) return
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setPendingDeleteColumn(null)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [pendingDeleteColumn])

  const filteredEntries = useMemo(() => {
    const entries = dataset.rows.map((row, index) => ({
      row,
      rowIndex: index,
      validation: rowResults[index],
    }))

    if (filterMode === 'issues') {
      return entries.filter((entry) => entry.validation.hasIssues)
    }
    if (filterMode === 'clean') {
      return entries.filter((entry) => !entry.validation.hasIssues)
    }
    return entries
  }, [dataset.rows, rowResults, filterMode])

  const totalPages = Math.max(1, Math.ceil(filteredEntries.length / pageSize))
  const safePage = Math.min(currentPage, totalPages)
  const pageStartIndex = (safePage - 1) * pageSize
  const pageEndIndex = Math.min(filteredEntries.length, pageStartIndex + pageSize)

  const visibleEntries = useMemo(
    () => filteredEntries.slice(pageStartIndex, pageStartIndex + pageSize),
    [filteredEntries, pageStartIndex, pageSize],
  )

  const handleGoToPage = (nextPage) => {
    const clamped = Math.min(Math.max(1, nextPage), totalPages)
    setTooltip(null)
    setEditingCell(null)
    setCurrentPage(clamped)
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0
    }
  }

  const handleChangePageSize = (nextSize) => {
    setTooltip(null)
    setEditingCell(null)
    setPageSize(nextSize)
    setCurrentPage(1)
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0
    }
  }

  const cancelTooltipClose = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current)
      closeTimerRef.current = null
    }
  }

  const scheduleTooltipClose = () => {
    cancelTooltipClose()
    closeTimerRef.current = setTimeout(() => {
      setTooltip(null)
    }, 120)
  }

  const openTooltipForElement = (element, cellKey, cellValidation) => {
    if (editingCell) return
    cancelTooltipClose()
    const rect = element.getBoundingClientRect()
    const placeBelow = rect.top < 120
    const centerX = rect.left + rect.width / 2
    const clampedX = Math.min(Math.max(centerX, 156), window.innerWidth - 156)

    setTooltip({
      cellKey,
      severity: cellValidation.severity,
      issues: cellValidation.issues,
      left: clampedX,
      top: placeBelow ? rect.bottom + 8 : rect.top - 8,
      placeBelow,
    })
  }

  const startEditingCell = (rowIndex, column, currentValue) => {
    cancelTooltipClose()
    setTooltip(null)
    skipNextBlurCommitRef.current = false
    setEditingCell({ rowIndex, column })
    setDraftValue(
      currentValue === null || currentValue === undefined
        ? ''
        : String(currentValue),
    )
  }

  const commitCellEdit = () => {
    if (!editingCell) return
    const { rowIndex, column } = editingCell
    const nextValue = draftValue
    setEditingCell(null)
    onUpdateCell(rowIndex, column, nextValue)
  }

  const cancelCellEdit = () => {
    skipNextBlurCommitRef.current = true
    setEditingCell(null)
  }

  const handleEditKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      skipNextBlurCommitRef.current = true
      commitCellEdit()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancelCellEdit()
    }
  }

  const handleEditBlur = () => {
    if (skipNextBlurCommitRef.current) {
      skipNextBlurCommitRef.current = false
      return
    }
    commitCellEdit()
  }

  const executeExport = (format) => {
    try {
      const result =
        format === 'xlsx'
          ? exportDatasetToExcel({
              dataset,
              displayName,
              qcReport,
              initialHealthScore,
              auditLogs,
              t,
            })
          : exportDatasetToCsv(dataset)

      setPendingExportFormat(null)
      setExportFeedback({ fileName: result.fileName })
      onDownloadCompleted?.()
    } catch (error) {
      setPendingExportFormat(null)
      onNotifyToast?.({
        type: 'error',
        title: t.errors.exportFailedTitle,
        message: t.errors.exportFailedMessage.replace(
          '{format}',
          format === 'xlsx' ? '.XLSX' : '.CSV',
        ),
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  }

  const handleRequestExport = (format) => {
    setIsExportMenuOpen(false)
    if (onCheckDownloadAllowed && !onCheckDownloadAllowed()) {
      return
    }
    if (summary.healthScore < READINESS_THRESHOLD) {
      setPendingExportFormat(format)
      return
    }
    executeExport(format)
  }

  const filterOptions = [
    { id: 'all', label: t.filters.all, count: summary.totalRows },
    {
      id: 'issues',
      label: t.filters.issues,
      count: summary.problematicRowCount,
    },
    { id: 'clean', label: t.filters.clean, count: summary.cleanRowCount },
  ]

  const autoFixParts =
    cleaningFeedback?.type === 'autofix'
      ? buildAutoFixBreakdown(cleaningFeedback.stats, t.cleaning)
      : []

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-5">
      {activeTab === 'bi' ? (
        <>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <h1 className="font-heading text-[clamp(1.75rem,2.7vw,2.25rem)] leading-tight font-medium tracking-[-0.03em] text-[#05080B] dark:text-white">
                Mini-BI Dashboard
              </h1>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
                {displayName} · {totalRows.toLocaleString()} {t.rowsLabel.toLowerCase()} · {totalCols} {t.columnsLabel.toLowerCase()}
              </p>
            </div>
          </div>

          <MiniBiDashboard
            dataset={dataset}
            qcReport={qcReport}
            defaultChartOverrides={defaultChartOverrides}
            customCharts={customCharts}
            isDark={isDark}
            lang={lang}
            t={t}
            onSwitchToQc={() => setActiveTab('qc')}
            onAddChart={onAddChart}
            onUpdateChart={onUpdateChart}
            onDeleteChart={onDeleteChart}
            onSaveChartTitle={onSaveChartTitle}
            onResetCharts={onResetCharts}
            onCheckDownloadAllowed={onCheckDownloadAllowed}
            onDownloadCompleted={onDownloadCompleted}
            onNotifyToast={onNotifyToast}
          />
        </>
      ) : (
        <>
          {/* Clean Page Header & Primary Cleaning Actions */}
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2.5">
                <h1 className="font-heading truncate text-[clamp(1.75rem,2.7vw,2.25rem)] leading-tight font-medium tracking-[-0.03em] text-[#05080B] dark:text-white">
                  {displayName}
                </h1>
                <span
                  className={`inline-flex items-center rounded-full px-3 py-1 font-mono text-xs font-semibold tabular-nums ${healthTheme.badge}`}
                >
                  {summary.healthScore}% · {t.kpi[healthTheme.statusKey]}
                </span>
              </div>
              <p className="mt-1 text-sm text-[#475569] dark:text-[#CBD5E1]">
                {totalRows.toLocaleString()} {t.rowsLabel.toLowerCase()} · {totalCols} {t.columnsLabel.toLowerCase()}
                {dataset.sheetName ? ` · ${t.sheetLabel}: ${dataset.sheetName}` : ''} · {healthScoreReason}
              </p>
            </div>

            <div data-tour="qc-actions" className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setEditingCell(null)
                  setTooltip(null)
                  setExportFeedback(null)
                  onAutoFix()
                }}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-[#00B4F0] px-5 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
              >
                <Wand2 className="h-4 w-4" aria-hidden="true" />
                <span>{t.cleaning.autoFixButton}</span>
              </button>

              {hasModifications && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCell(null)
                    setTooltip(null)
                    setExportFeedback(null)
                    onRestoreOriginal()
                  }}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
                >
                  <History className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.cleaning.restoreOriginalButton}</span>
                </button>
              )}

              {/* Export Clean Data Dropdown */}
              <div ref={exportMenuRef} className="relative">
                <button
                  type="button"
                  aria-haspopup="menu"
                  aria-expanded={isExportMenuOpen}
                  onClick={() => setIsExportMenuOpen((prev) => !prev)}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#05080B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0E1A24] dark:bg-white dark:text-[#05080B] dark:hover:bg-[#E6F7FE]"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.export.buttonLabel}</span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 transition-transform duration-150 ${
                      isExportMenuOpen ? 'rotate-180' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>

                {isExportMenuOpen && (
                  <div
                    role="menu"
                    aria-label={t.export.menuAriaLabel}
                    className="dc-card absolute right-0 z-30 mt-2 w-[min(18rem,calc(100vw-2rem))] overflow-hidden rounded-2xl p-1.5"
                  >
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleRequestExport('csv')}
                      className="flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#F6F9FC] dark:hover:bg-white/8"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#05080B] dark:text-white">
                          {t.export.downloadCsvTitle}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                          {t.export.downloadCsvDesc}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => handleRequestExport('xlsx')}
                      className="mt-1 flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-[#F6F9FC] dark:hover:bg-white/8"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#F1F5F8] text-[#05080B] dark:bg-[#16181C] dark:text-white">
                        <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-xs font-semibold text-[#05080B] dark:text-white">
                          {t.export.downloadExcelTitle}
                        </span>
                        <span className="mt-0.5 block text-[11px] text-[#475569] dark:text-[#CBD5E1]">
                          {t.export.downloadExcelDesc}
                        </span>
                      </span>
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={onReset}
                aria-label={t.resetDataButton}
                title={t.resetDataButton}
                className="inline-flex h-[42px] w-[42px] items-center justify-center rounded-full border border-black/12 bg-white text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:border-white/15 dark:bg-[#0D0E11] dark:text-[#B4BCC4] dark:hover:bg-[#1C1F24] dark:hover:text-white"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          {/* Flat Single-Surface Summary Strip (Before/After, Errors, and Advice) */}
          <section
            aria-label={beforeAfterCopy.title}
            className="dc-card rounded-3xl px-5 py-4"
          >
            <div className="grid grid-cols-1 gap-4 divide-y divide-black/6 dark:divide-white/10 md:grid-cols-4 md:divide-x md:divide-y-0">
              <div className="flex flex-col justify-center">
                <p className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                  {beforeAfterCopy.healthScoreLabel}
                </p>
                <div className="mt-1 flex items-center gap-2 font-mono tabular-nums">
                  <span className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                    {beforeHealthScore}%
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
                  <span className="text-xl font-semibold text-[#05080B] dark:text-white">
                    {summary.healthScore}%
                  </span>
                  {scoreDelta !== 0 && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        scoreDelta > 0
                          ? 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
                          : 'bg-[#FFF1F2] text-[#BE123C] dark:bg-[#2B121B] dark:text-[#FDA4AF]'
                      }`}
                    >
                      {scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`}
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-3 md:pt-0 md:pl-5">
                <p className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                  {t.kpi.criticalErrorsLabel}
                </p>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span
                    className={`text-xl font-semibold ${
                      summary.errorCellCount > 0
                        ? 'text-[#BE123C] dark:text-[#FDA4AF]'
                        : 'text-[#00759E] dark:text-[#00B4F0]'
                    }`}
                  >
                    {summary.errorCellCount.toLocaleString()}
                  </span>
                  <span className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                    · {summary.warningCellCount.toLocaleString()} {t.kpi.warningsLabel.toLowerCase()}
                  </span>
                </div>
              </div>

              <div className="pt-3 md:pt-0 md:pl-5">
                <p className="text-xs font-medium text-[#475569] dark:text-[#CBD5E1]">
                  {beforeAfterCopy.rowsLabel}
                </p>
                <div className="mt-1 flex items-baseline gap-2 font-mono tabular-nums">
                  <span className="text-xl font-semibold text-[#05080B] dark:text-white">
                    {summary.totalRows.toLocaleString()}
                  </span>
                  {rowsRemovedCount > 0 ? (
                    <span className="text-xs font-medium text-[#00759E] dark:text-[#00B4F0]">
                      (-{rowsRemovedCount} dup)
                    </span>
                  ) : (
                    <span className="text-xs text-[#475569] dark:text-[#CBD5E1]">
                      ({summary.validRowCount} valid)
                    </span>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center pt-3 md:pt-0 md:pl-5">
                <p className="text-xs leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
                  {recommendedAdvice}
                </p>
              </div>
            </div>

            {/* Inline Status Feedback (Export / Auto-Fix) */}
            {(exportFeedback || cleaningFeedback) && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3 text-xs dark:border-white/10">
                <div className="flex items-center gap-2 text-[#006D94] dark:text-[#00B4F0]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  {exportFeedback ? (
                    <span className="font-semibold">
                      {t.export.successNotice.replace(
                        '{fileName}',
                        exportFeedback.fileName,
                      )}
                    </span>
                  ) : cleaningFeedback?.type === 'restored' ? (
                    <span className="font-medium text-[#05080B] dark:text-white">
                      {t.cleaning.restoredNotice}
                    </span>
                  ) : cleaningFeedback?.stats?.totalFixes > 0 ? (
                    <span className="font-semibold">
                      {t.cleaning.autoFixSuccess.replace(
                        '{total}',
                        cleaningFeedback.stats.totalFixes.toLocaleString(),
                      )}
                      {autoFixParts.length > 0 && (
                        <span className="ml-1.5 font-mono font-normal opacity-85">
                          ({autoFixParts.join(' · ')})
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="font-medium text-[#475569] dark:text-[#CBD5E1]">
                      {t.cleaning.autoFixNoChanges}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setExportFeedback(null)
                    onDismissFeedback()
                  }}
                  aria-label={t.cleaning.dismissNoticeLabel}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[#475569] hover:bg-[#F1F5F9] dark:text-[#CBD5E1] dark:hover:bg-white/10"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </section>

          {/* Column Audit Panel (Duplicate & Redundant Columns + Undo Removed) */}
          <ColumnAuditPanel
            columnAudit={columnAudit}
            totalColumns={totalCols}
            removedColumns={removedColumns}
            t={t}
            onDeleteColumns={(items) => {
              setEditingCell(null)
              setTooltip(null)
              setExportFeedback(null)
              onDeleteColumns?.(items)
            }}
            onRestoreRemovedColumns={(ids) => {
              setEditingCell(null)
              setTooltip(null)
              setExportFeedback(null)
              onRestoreRemovedColumns?.(ids)
            }}
          />

          {/* Scrollable Data Audit Table Card (Primary Focal Point) */}
          <section
            data-tour="audit-table"
            aria-labelledby="preview-table-heading"
            className="dc-card flex min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-3xl"
          >
            {/* Table Header & Quick Filters */}
            <div className="flex flex-col gap-3 border-b border-black/8 px-5 py-4 dark:border-white/10 lg:flex-row lg:items-center lg:justify-between">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <Table2
                    className="h-4 w-4 text-[#00759E] dark:text-[#00B4F0]"
                    aria-hidden="true"
                  />
                  <h2
                    id="preview-table-heading"
                    className="font-heading text-base font-semibold text-[#05080B] dark:text-white"
                  >
                    {t.previewSectionTitle}
                  </h2>
                </div>
                <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                  <PencilLine className="h-3.5 w-3.5 shrink-0 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
                  <span>{t.cleaning.inlineEditHint}</span>
                </p>
              </div>

          {/* Filter Buttons */}
          <div
            role="group"
            aria-label={t.filters.groupLabel}
            className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-xl border border-black/10 bg-[#F5F8FA] p-1 dark:border-white/12 dark:bg-[#14161A] sm:w-auto"
          >
            <Filter
              className="mr-0.5 ml-1.5 h-3.5 w-3.5 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            {filterOptions.map((option) => {
              const isSelected = filterMode === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  onClick={() => {
                    setTooltip(null)
                    setEditingCell(null)
                    setFilterMode(option.id)
                    setCurrentPage(1)
                  }}
                  aria-pressed={isSelected}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#05080B] text-white dark:bg-white dark:text-[#05080B]'
                      : 'text-[#3F4954] hover:bg-white hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white'
                  }`}
                >
                  <span>{option.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      isSelected
                        ? 'bg-[#00B4F0] text-[#05080B]'
                        : 'bg-[#E6F7FE] text-[#006D94] dark:bg-white/12 dark:text-white'
                    }`}
                  >
                    {option.count.toLocaleString()}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Header Row Selector Strip (Uploaded CSV/Excel files only, right above table header) */}
        {canSelectHeaderRow && (
          <div className="flex flex-col gap-2.5 border-b border-black/8 bg-[#F5F8FA] px-4 py-3 transition-colors duration-150 dark:border-white/10 dark:bg-[#14161A] sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2.5">
              <label
                htmlFor={headerRowSelectId}
                className="shrink-0 text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {t.headerSelector.label}
              </label>
              <select
                id={headerRowSelectId}
                value={currentHeaderRowIndex}
                onChange={(event) => {
                  setTooltip(null)
                  setEditingCell(null)
                  onChangeHeaderRow(Number(event.target.value))
                }}
                className="w-full min-w-0 flex-1 cursor-pointer truncate rounded-xl border border-black/15 bg-white px-3 py-1.5 font-mono text-xs text-[#05080B] transition-colors hover:border-[#00B4F0] focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white"
              >
                {headerRowOptions.map((opt) => (
                  <option
                    key={opt.index}
                    value={opt.index}
                    className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setIsHeaderPreviewOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-[#00B4F0] dark:hover:bg-[#16181C] dark:hover:text-[#00B4F0] sm:self-auto"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.headerSelector.previewButton}</span>
            </button>
          </div>
        )}

        {visibleEntries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#F1F5F8] text-[#3F4954] dark:bg-[#16181C] dark:text-[#B4BCC4]">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-heading mt-3 text-sm font-semibold text-[#05080B] dark:text-white">
              {t.filters.emptyFilteredTitle}
            </p>
            <p className="mt-1 text-xs text-[#596470] dark:text-[#A1A8B0]">
              {t.filters.emptyFilteredHint}
            </p>
          </div>
        ) : (
          <div
            ref={tableScrollRef}
            tabIndex={0}
            role="region"
            aria-labelledby="preview-table-heading"
            onScroll={() => setTooltip(null)}
            className="max-h-[min(560px,62dvh)] w-full max-w-full overflow-x-auto overflow-y-auto overscroll-contain"
          >
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-0 left-0 z-30 border-r border-b border-black/10 bg-[#F1F5F8] px-3.5 py-3 text-right font-mono text-xs font-semibold text-[#3F4954] dark:border-white/10 dark:bg-[#16181C] dark:text-[#B4BCC4]"
                  >
                    {t.rowNumberHeader}
                  </th>
                  {dataset.columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="group/col sticky top-0 z-20 border-r border-b border-black/10 bg-[#F1F5F8] px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-[#05080B] last:border-r-0 dark:border-white/10 dark:bg-[#16181C] dark:text-[#E5E8EC]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span>{column}</span>
                        {totalCols > 1 && onDeleteColumns && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCell(null)
                              setTooltip(null)
                              setPendingDeleteColumn(column)
                            }}
                            aria-label={t.columnAudit.manualDeleteAriaLabel.replace(
                              '{column}',
                              column,
                            )}
                            title={t.columnAudit.manualDeleteTooltip.replace(
                              '{column}',
                              column,
                            )}
                            className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-[#596470] opacity-70 transition-all duration-150 hover:bg-[#FFF1F2] hover:text-[#BE123C] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#BE123C] dark:text-[#A1A8B0] dark:hover:bg-[#2B121B] dark:hover:text-[#FDA4AF] sm:opacity-0 sm:group-hover/col:opacity-100"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleEntries.map(({ row, rowIndex, validation }) => (
                  <tr
                    key={rowIndex}
                    className="group transition-colors hover:bg-[#F5F8FA] dark:hover:bg-[#14161A]"
                  >
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 border-r border-b border-black/6 px-3.5 py-2.5 text-right font-mono text-xs font-medium tabular-nums transition-colors dark:border-white/8 ${
                        validation.hasError
                          ? 'bg-rose-50/80 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          : validation.hasWarning
                            ? 'bg-amber-50/80 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'bg-[#F5F8FA] text-[#596470] dark:bg-[#111317] dark:text-[#A1A8B0]'
                      }`}
                    >
                      {rowIndex + 1}
                    </th>

                    {dataset.columns.map((column) => {
                      const value = row[column]
                      const isEmpty =
                        value === '' || value === null || value === undefined
                      const cellValidation = validation.cells[column]
                      const cellKey = `${rowIndex}:${column}`
                      const isEditing =
                        editingCell?.rowIndex === rowIndex &&
                        editingCell?.column === column

                      if (isEditing) {
                        return (
                          <td
                            key={column}
                            className="border-r border-b border-[#00B4F0] bg-white p-1 whitespace-nowrap last:border-r-0 dark:bg-[#0D0E11]"
                          >
                            <input
                              type="text"
                              autoFocus
                              value={draftValue}
                              onChange={(event) =>
                                setDraftValue(event.target.value)
                              }
                              onKeyDown={handleEditKeyDown}
                              onBlur={handleEditBlur}
                              aria-label={t.cleaning.editCellAriaLabel
                                .replace('{column}', column)
                                .replace('{row}', String(rowIndex + 1))}
                              className="w-full min-w-[120px] rounded-md bg-white px-2.5 py-1.5 font-mono text-[13px] text-[#05080B] tabular-nums ring-2 ring-[#00B4F0] outline-none dark:bg-[#000000] dark:text-white"
                            />
                          </td>
                        )
                      }

                      if (cellValidation) {
                        const isError = cellValidation.severity === 'error'
                        const isTooltipActive = tooltip?.cellKey === cellKey

                        return (
                          <td
                            key={column}
                            className={`border-r border-b p-0 whitespace-pre last:border-r-0 ${
                              isError
                                ? 'border-rose-200/80 bg-rose-50/90 text-rose-950 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-100'
                                : 'border-amber-200/80 bg-amber-50/90 text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/35 dark:text-amber-100'
                            }`}
                          >
                            <button
                              type="button"
                              aria-describedby={
                                isTooltipActive ? tooltipId : undefined
                              }
                              onClick={() =>
                                startEditingCell(rowIndex, column, value)
                              }
                              onMouseEnter={(event) =>
                                openTooltipForElement(
                                  event.currentTarget,
                                  cellKey,
                                  cellValidation,
                                )
                              }
                              onMouseLeave={scheduleTooltipClose}
                              onFocus={(event) =>
                                openTooltipForElement(
                                  event.currentTarget,
                                  cellKey,
                                  cellValidation,
                                )
                              }
                              onBlur={scheduleTooltipClose}
                              className={`flex w-full cursor-text items-center justify-between gap-2 px-4 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 ${
                                isError
                                  ? 'hover:bg-rose-100/80 focus-visible:outline-rose-600 dark:hover:bg-rose-950/75 dark:focus-visible:outline-rose-400'
                                  : 'hover:bg-amber-100/80 focus-visible:outline-amber-600 dark:hover:bg-amber-950/65 dark:focus-visible:outline-amber-400'
                              }`}
                            >
                              <span className="font-mono text-[13px] tabular-nums">
                                {isEmpty ? (
                                  <span
                                    className="font-mono text-xs opacity-70"
                                    aria-label={t.emptyCellLabel}
                                  >
                                    -
                                  </span>
                                ) : (
                                  String(value)
                                )}
                              </span>
                              {isError ? (
                                <AlertOctagon
                                  className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                                  aria-hidden="true"
                                />
                              ) : (
                                <AlertTriangle
                                  className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          </td>
                        )
                      }

                      return (
                        <td
                          key={column}
                          className="border-r border-b border-black/6 p-0 whitespace-pre text-[#05080B] last:border-r-0 dark:border-white/8 dark:text-[#E5E8EC]"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              startEditingCell(rowIndex, column, value)
                            }
                            className="block w-full cursor-text px-4 py-2.5 text-left font-mono text-[13px] tabular-nums transition-colors hover:bg-[#E6F7FE]/70 dark:hover:bg-white/8"
                          >
                            {isEmpty ? (
                              <span
                                className="font-mono text-xs text-slate-400 dark:text-slate-600"
                                aria-label={t.emptyCellLabel}
                              >
                                -
                              </span>
                            ) : (
                              String(value)
                            )}
                          </button>
                        </td>
                      )
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {filteredEntries.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-black/8 bg-[#F5F8FA] px-4 py-3 text-xs text-[#3F4954] dark:border-white/10 dark:bg-[#14161A] dark:text-[#B4BCC4] sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <div className="inline-flex items-center gap-2">
                <label
                  htmlFor={pageSizeSelectId}
                  className="font-medium text-slate-600 dark:text-slate-300"
                >
                  {t.pagination.rowsPerPageLabel}
                </label>
                <select
                  id={pageSizeSelectId}
                  value={pageSize}
                  onChange={(event) =>
                    handleChangePageSize(Number(event.target.value))
                  }
                  className="cursor-pointer rounded-lg border border-black/15 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option
                      key={size}
                      value={size}
                      className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                    >
                      {size}
                    </option>
                  ))}
                </select>
              </div>

              <p className="font-mono text-[11.5px] text-slate-600 tabular-nums dark:text-slate-300">
                {t.pagination.summary
                  .replace('{page}', safePage.toLocaleString())
                  .replace('{totalPages}', totalPages.toLocaleString())
                  .replace('{start}', (pageStartIndex + 1).toLocaleString())
                  .replace('{end}', pageEndIndex.toLocaleString())
                  .replace('{total}', filteredEntries.length.toLocaleString())}
              </p>
            </div>

            <div className="flex items-center gap-2 self-end sm:self-auto">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => handleGoToPage(safePage - 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-[#00B4F0] dark:hover:bg-[#16181C]"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.pagination.previousButton}</span>
              </button>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => handleGoToPage(safePage + 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:border-[#00B4F0] hover:bg-[#E6F7FE] hover:text-[#006D94] disabled:cursor-not-allowed disabled:opacity-45 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:border-[#00B4F0] dark:hover:bg-[#16181C]"
              >
                <span>{t.pagination.nextButton}</span>
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </section>

      {/* Collapsible QC Audit Trail Panel */}
      <AuditTrailPanel
        auditLogs={auditLogs}
        initialHealthScore={initialHealthScore}
        currentHealthScore={summary.healthScore}
        t={t}
      />
        </>
      )}

      {/* Accessible Non-Clipped Floating Tooltip (WCAG 1.4.13) */}
      {tooltip && (
        <div
          id={tooltipId}
          role="tooltip"
          onMouseEnter={cancelTooltipClose}
          onMouseLeave={scheduleTooltipClose}
          style={{
            left: `${tooltip.left}px`,
            top: `${tooltip.top}px`,
          }}
          className={`fixed z-50 w-72 -translate-x-1/2 rounded-xl border p-3 shadow-lg backdrop-blur-sm ${
            tooltip.placeBelow ? 'translate-y-0' : '-translate-y-full'
          } ${
            tooltip.severity === 'error'
              ? 'border-rose-200 bg-white/95 text-[#05080B] dark:border-rose-500/40 dark:bg-[#0D0E11]/95 dark:text-white'
              : 'border-amber-200 bg-white/95 text-[#05080B] dark:border-amber-500/40 dark:bg-[#0D0E11]/95 dark:text-white'
          }`}
        >
          <div className="flex items-center gap-1.5">
            {tooltip.severity === 'error' ? (
              <AlertOctagon
                className="h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                aria-hidden="true"
              />
            ) : (
              <AlertTriangle
                className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
            )}
            <span
              className={`font-mono text-[11px] font-semibold uppercase tracking-wide ${
                tooltip.severity === 'error'
                  ? 'text-rose-700 dark:text-rose-300'
                  : 'text-amber-700 dark:text-amber-300'
              }`}
            >
              {t.severity[tooltip.severity]}
            </span>
          </div>

          <ul className="mt-1.5 space-y-1 text-xs leading-snug text-slate-700 dark:text-slate-300">
            {tooltip.issues.map((issue, idx) => (
              <li
                key={`${issue.code}-${idx}`}
                className="flex items-start gap-1.5"
              >
                <span
                  aria-hidden="true"
                  className={`mt-1.5 h-1 w-1 shrink-0 rounded-full ${
                    issue.severity === 'error'
                      ? 'bg-rose-500'
                      : 'bg-amber-500'
                  }`}
                />
                <span>{formatIssueMessage(issue, t.qcMessages)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Soft Warning Confirmation Dialog when Data Health Score < 90% */}
      {pendingExportFormat && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setPendingExportFormat(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="export-soft-warning-title"
            className="dc-card w-full max-w-md rounded-3xl p-5"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3
                  id="export-soft-warning-title"
                  className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100"
                >
                  {t.export.warningTitle}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
                  {t.export.warningMessage
                    .replace('{score}', String(summary.healthScore))
                    .replace(
                      '{format}',
                      pendingExportFormat === 'xlsx' ? '.XLSX' : '.CSV',
                    )}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingExportFormat(null)}
                className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
              >
                {t.export.warningCancelButton}
              </button>
              <button
                type="button"
                onClick={() => executeExport(pendingExportFormat)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-amber-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:bg-amber-500 dark:text-slate-950 dark:hover:bg-amber-400 dark:focus-visible:outline-amber-400"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {t.export.warningProceedButton.replace(
                    '{format}',
                    pendingExportFormat === 'xlsx' ? '.XLSX' : '.CSV',
                  )}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Manual Column Delete Confirmation Dialog */}
      {pendingDeleteColumn && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-xs"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setPendingDeleteColumn(null)
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-column-confirm-title"
            className="dc-card w-full max-w-md rounded-3xl p-5"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#FFF1F2] text-[#BE123C] ring-1 ring-rose-200/80 dark:bg-[#2B121B] dark:text-[#FDA4AF] dark:ring-rose-500/30">
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 flex-1">
                <h3
                  id="delete-column-confirm-title"
                  className="font-heading text-sm font-bold text-[#05080B] dark:text-white"
                >
                  {t.columnAudit.confirmDeleteTitle.replace(
                    '{column}',
                    pendingDeleteColumn,
                  )}
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-pretty text-[#3F4954] dark:text-[#B4BCC4]">
                  {t.columnAudit.confirmDeleteMessage.replace(
                    '{column}',
                    pendingDeleteColumn,
                  )}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingDeleteColumn(null)}
                className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
              >
                {t.columnAudit.confirmCancelButton}
              </button>
              <button
                type="button"
                onClick={() => {
                  const colToDelete = pendingDeleteColumn
                  setPendingDeleteColumn(null)
                  setExportFeedback(null)
                  onDeleteColumns?.([
                    {
                      column: colToDelete,
                      reasonKind: 'manual',
                    },
                  ])
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#BE123C] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#9F1239] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#BE123C] dark:bg-[#E11D48] dark:hover:bg-[#BE123C]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.columnAudit.confirmDeleteButton}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* First 10 Raw Rows Preview Modal for Header Row Selection */}
      {isHeaderPreviewOpen && canSelectHeaderRow && (
        <HeaderRowPreviewModal
          rawRows={dataset.rawRows}
          selectedHeaderRowIndex={currentHeaderRowIndex}
          copy={t.headerSelector}
          onSelectHeaderRow={(idx) => {
            setTooltip(null)
            setEditingCell(null)
            onChangeHeaderRow(idx)
          }}
          onClose={() => setIsHeaderPreviewOpen(false)}
        />
      )}
    </div>
  )
}

export default DataPreviewTable
