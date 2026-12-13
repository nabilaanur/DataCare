import { useEffect, useId, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AlertOctagon,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Columns3,
  Database,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Filter,
  GitCompareArrows,
  History,
  Lightbulb,
  PencilLine,
  RotateCcw,
  Rows3,
  ShieldCheck,
  Sparkles,
  Table2,
  X,
} from 'lucide-react'
import { formatIssueMessage } from '../utils/qcValidator'
import { calculateBusinessImpact } from '../utils/businessImpact'
import {
  exportDatasetToCsv,
  exportDatasetToExcel,
} from '../utils/exportDataset'
import {
  MAX_HEADER_CANDIDATE_ROWS,
  buildHeaderRowPreviewText,
} from '../utils/parseDataFile'
import AuditTrailPanel from './AuditTrailPanel'
import BusinessImpactPanel from './BusinessImpactPanel'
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
      scoreText: 'text-[#10B981] dark:text-[#34D399]',
      badge:
        'bg-[#10B981]/10 text-[#047857] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399] dark:ring-[#10B981]/30',
      bar: 'bg-[#10B981]',
      iconBox:
        'bg-[#10B981]/10 text-[#059669] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399] dark:ring-[#10B981]/30',
      adviceBox:
        'border-[#10B981]/30 bg-[#10B981]/[0.06] dark:border-[#10B981]/25 dark:bg-[#10B981]/10',
      adviceTitle: 'text-[#065F46] dark:text-[#6EE7B7]',
      adviceText: 'text-[#064E3B]/90 dark:text-emerald-100/85',
      adviceIcon: 'text-[#10B981] dark:text-[#34D399]',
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
  const beforeTotalIssues =
    beforeSummary.errorCellCount + beforeSummary.warningCellCount
  const currentTotalIssues = summary.errorCellCount + summary.warningCellCount
  const issuesDelta = currentTotalIssues - beforeTotalIssues
  const beforeAfterCopy = t.export.beforeAfterCard
  const healthTheme = getHealthTheme(summary.healthScore)
  const gapToTarget = Math.max(0, READINESS_THRESHOLD - summary.healthScore)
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

  const businessImpact = useMemo(
    () => calculateBusinessImpact(dataset, qcReport),
    [dataset, qcReport],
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
        label: `${t.headerSelector.rowOptionPrefix.replace('{row}', String(idx + 1))} — ${snippet}`,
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
    <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
      {/* Back to Home Bar */}
      <div>
        <button
          type="button"
          onClick={onReset}
          className="group inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-teal-500/60 dark:hover:bg-slate-800 dark:hover:text-teal-300 dark:focus-visible:outline-teal-400"
        >
          <ArrowLeft
            className="h-3.5 w-3.5 transition-transform duration-150 group-hover:-translate-x-0.5"
            aria-hidden="true"
          />
          <span>{t.backToHomeButton}</span>
        </button>
      </div>

      {/* Dataset Summary Header Card */}
      <section
        aria-label={displayName}
        className="flex min-w-0 flex-col gap-3.5 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:p-5"
      >
        <div className="flex min-w-0 items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30">
            {dataset.sourceType === 'preset' ? (
              <Database className="h-5 w-5" aria-hidden="true" />
            ) : (
              <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30">
                {dataset.sourceType === 'preset'
                  ? t.datasetSourcePreset
                  : t.datasetSourceUpload}
              </span>
              {dataset.format && (
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {dataset.format}
                </span>
              )}
              {dataset.sheetName && (
                <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                  {t.sheetLabel}: {dataset.sheetName}
                </span>
              )}
            </div>

            <h1 className="font-heading mt-1.5 truncate text-lg font-bold tracking-tight text-[#0F172A] dark:text-slate-100 sm:text-xl">
              {displayName}
            </h1>

            {dataset.sourceType === 'preset' && (
              <p className="mt-0.5 truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                {dataset.fileName}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 sm:shrink-0">
          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/70">
            <Rows3
              className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {totalRows.toLocaleString()}
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {t.rowsLabel}
            </span>
          </div>

          <div className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-950/70">
            <Columns3
              className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {totalCols.toLocaleString()}
            </span>
            <span className="text-slate-600 dark:text-slate-400">
              {t.columnsLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-teal-300 hover:bg-teal-50/50 hover:text-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-teal-500/60 dark:hover:bg-slate-700 dark:hover:text-white dark:focus-visible:outline-teal-400"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.resetDataButton}</span>
          </button>
        </div>
      </section>

      {/* Workspace Navigation Tabs: QC Workspace | Mini-BI Dashboard */}
      <div
        data-tour="mini-bi-export"
        role="tablist"
        aria-label={t.tabs.groupLabel}
        className="inline-flex w-full flex-wrap items-center gap-1.5 self-start rounded-2xl border border-slate-200/95 bg-white p-1.5 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:w-auto"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'qc'}
          onClick={() => setActiveTab('qc')}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] sm:flex-initial ${
            activeTab === 'qc'
              ? 'bg-[#0D9488] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
          }`}
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          <span>{t.tabs.qcWorkspace}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'bi'}
          onClick={() => {
            setTooltip(null)
            setEditingCell(null)
            setActiveTab('bi')
          }}
          className={`inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] sm:flex-initial ${
            activeTab === 'bi'
              ? 'bg-[#0D9488] text-white shadow-xs'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
          }`}
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          <span>{t.tabs.miniBiDashboard}</span>
          <span
            className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
              activeTab === 'bi'
                ? 'bg-white/20 text-white'
                : summary.healthScore >= READINESS_THRESHOLD
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300'
            }`}
          >
            {summary.healthScore}%
          </span>
        </button>
      </div>

      {activeTab === 'bi' ? (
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
      ) : (
        <>
          {/* KPI Summary Section: Data Health Score Hero + 3 Core Metric Cards */}
      <section aria-label="Data Health KPI Summary" className="space-y-3.5">
        {/* Hero Card: Data Health Score + Fixed 90% Threshold + Recommended Action */}
        <article
          data-tour="health-score"
          className="grid min-w-0 grid-cols-1 gap-4 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:p-5 lg:grid-cols-12 lg:items-center"
        >
          {/* Left: Score, Transparent Formula & Fixed 90% Threshold Bar */}
          <div className="min-w-0 space-y-3 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${healthTheme.iconBox}`}
                >
                  <Activity className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100">
                  {t.kpi.healthScoreLabel}
                </h2>
              </div>

              <span
                className={`rounded-md px-2.5 py-0.5 font-mono text-xs font-semibold ${healthTheme.badge}`}
              >
                {t.kpi[healthTheme.statusKey]}
              </span>
            </div>

            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p
                  className={`font-mono text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl ${healthTheme.scoreText}`}
                >
                  {summary.healthScore}%
                </p>
                {gapToTarget > 0 ? (
                  <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {t.kpi.readinessGap.replace('{gap}', String(gapToTarget))}
                  </p>
                ) : (
                  <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    {t.kpi.readinessMet}
                  </p>
                )}
              </div>

              <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-300">
                {t.kpi.healthScoreFormula
                  .replace('{valid}', summary.validRowCount.toLocaleString())
                  .replace('{total}', summary.totalRows.toLocaleString())}
              </p>

              {/* Compact Auto-Generated Reason Summary Directly Beneath Health Score */}
              <div
                className={`mt-2.5 flex items-start gap-2 rounded-xl border px-3 py-2 text-xs leading-relaxed transition-colors duration-200 ${
                  summary.healthScore >= READINESS_THRESHOLD
                    ? 'border-[#10B981]/25 bg-[#10B981]/[0.07] text-[#065F46] dark:border-[#10B981]/30 dark:bg-[#10B981]/12 dark:text-emerald-200'
                    : summary.healthScore >= CAUTION_THRESHOLD
                      ? 'border-amber-200/90 bg-amber-50/75 text-amber-950 dark:border-amber-500/30 dark:bg-amber-950/35 dark:text-amber-100'
                      : 'border-rose-200/90 bg-rose-50/75 text-rose-950 dark:border-rose-500/30 dark:bg-rose-950/35 dark:text-rose-100'
                }`}
              >
                {summary.healthScore >= READINESS_THRESHOLD ? (
                  <CheckCircle2
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981] dark:text-[#34D399]"
                    aria-hidden="true"
                  />
                ) : summary.healthScore >= CAUTION_THRESHOLD ? (
                  <AlertTriangle
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                ) : (
                  <AlertOctagon
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600 dark:text-rose-400"
                    aria-hidden="true"
                  />
                )}
                <p className="font-medium text-pretty">{healthScoreReason}</p>
              </div>
            </div>

            {/* Progress Bar with Fixed 90% Vertical Marker */}
            <div className="space-y-1.5 pt-0.5">
              <div className="relative pt-4">
                <span
                  style={{ left: `${READINESS_THRESHOLD}%` }}
                  className="pointer-events-none absolute top-0 -translate-x-1/2 font-mono text-[10px] font-semibold text-slate-600 dark:text-slate-300"
                >
                  {READINESS_THRESHOLD}%
                </span>
                <div className="relative h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${healthTheme.bar}`}
                    style={{ width: `${summary.healthScore}%` }}
                  />
                  <span
                    aria-hidden="true"
                    style={{ left: `${READINESS_THRESHOLD}%` }}
                    className="absolute -top-0.5 -bottom-0.5 w-0.5 -translate-x-1/2 rounded-full bg-slate-900/80 dark:bg-slate-100/90"
                  />
                </div>
              </div>

              <p className="text-xs font-medium text-slate-600 dark:text-slate-300">
                {t.kpi.readinessTarget}
              </p>
            </div>
          </div>

          {/* Right: Dynamic Recommended Action Box */}
          <div
            className={`flex h-full min-w-0 flex-col justify-center rounded-xl border p-4 transition-colors duration-200 lg:col-span-5 ${healthTheme.adviceBox}`}
          >
            <div className="flex items-center gap-2">
              {healthTheme.tier === 'ready' ? (
                <CheckCircle2
                  className={`h-4 w-4 shrink-0 ${healthTheme.adviceIcon}`}
                  aria-hidden="true"
                />
              ) : (
                <Lightbulb
                  className={`h-4 w-4 shrink-0 ${healthTheme.adviceIcon}`}
                  aria-hidden="true"
                />
              )}
              <p
                className={`font-heading text-xs font-bold tracking-wide uppercase ${healthTheme.adviceTitle}`}
              >
                {t.kpi.recommendedActionTitle}
              </p>
            </div>
            <p
              className={`mt-2 text-xs leading-relaxed text-pretty sm:text-[13px] ${healthTheme.adviceText}`}
            >
              {recommendedAdvice}
            </p>
          </div>
        </article>

        {/* 3 Core Metric Cards */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {/* KPI 2: Total & Valid Rows */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.kpi.totalValidLabel}
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 ring-1 ring-teal-200/80 dark:bg-teal-500/15 dark:text-teal-300 dark:ring-teal-400/25">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5">
              <p className="font-mono text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-slate-100 sm:text-3xl">
                {summary.validRowCount.toLocaleString()}
              </p>
              <span className="font-mono text-sm font-medium text-slate-600 tabular-nums dark:text-slate-300">
                / {summary.totalRows.toLocaleString()}
              </span>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-1 text-[11px]">
              <span className="text-slate-600 dark:text-slate-300">
                {t.kpi.validRowsSub
                  .replace('{valid}', summary.validRowCount.toLocaleString())
                  .replace('{total}', summary.totalRows.toLocaleString())}
              </span>
              <span className="font-mono font-medium text-teal-700 dark:text-teal-300">
                {t.kpi.cleanRowsSub.replace(
                  '{clean}',
                  summary.cleanRowCount.toLocaleString(),
                )}
              </span>
            </div>
          </article>

          {/* KPI 3: Critical Errors */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.kpi.criticalErrorsLabel}
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25">
                <AlertOctagon className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <p
              className={`font-mono mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
                summary.errorCellCount > 0
                  ? 'text-rose-700 dark:text-rose-400'
                  : 'text-[#10B981] dark:text-[#34D399]'
              }`}
            >
              {summary.errorCellCount.toLocaleString()}
            </p>

            <p className="mt-3 text-[11px] text-slate-600 dark:text-slate-300">
              {t.kpi.criticalErrorsDesc}
            </p>
          </article>

          {/* KPI 4: Warnings */}
          <article className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25">
            <div className="flex items-start justify-between gap-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                {t.kpi.warningsLabel}
              </p>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
              </span>
            </div>

            <p
              className={`font-mono mt-2.5 text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl ${
                summary.warningCellCount > 0
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-[#10B981] dark:text-[#34D399]'
              }`}
            >
              {summary.warningCellCount.toLocaleString()}
            </p>

            <p className="mt-3 text-[11px] text-slate-600 dark:text-slate-300">
              {t.kpi.warningsDesc}
            </p>
          </article>
        </div>
      </section>

      {/* Business Impact Estimator Panel */}
      <BusinessImpactPanel
        impact={businessImpact}
        hasAutoFixableIssues={hasAutoFixableIssues}
        lang={lang}
        t={t}
      />

      {/* Data Cleaning Action Bar */}
      <section
        data-tour="autofix-export"
        aria-label={t.cleaning.autoFixButton}
        className="flex min-w-0 flex-col gap-3 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:px-5 sm:py-3.5 md:flex-row md:items-center md:justify-between"
      >
        <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={() => {
              setEditingCell(null)
              setTooltip(null)
              setExportFeedback(null)
              onAutoFix()
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#0F766E] hover:to-[#1D4ED8] hover:shadow-md hover:shadow-[#0D9488]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <Sparkles className="h-3.5 w-3.5 text-white" aria-hidden="true" />
            <span>{t.cleaning.autoFixButton}</span>
          </button>

          <button
            type="button"
            disabled={!hasModifications}
            onClick={() => {
              setEditingCell(null)
              setTooltip(null)
              setExportFeedback(null)
              onRestoreOriginal()
            }}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-300/90 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-slate-400 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-500 dark:border-white/15 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-white/25 dark:hover:bg-slate-700 dark:hover:text-white dark:focus-visible:outline-teal-400 dark:disabled:border-white/10 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400"
          >
            <History className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.cleaning.restoreOriginalButton}</span>
          </button>

          {/* Export Clean Data Dropdown */}
          <div ref={exportMenuRef} className="relative">
            <button
              type="button"
              aria-haspopup="menu"
              aria-expanded={isExportMenuOpen}
              onClick={() => setIsExportMenuOpen((prev) => !prev)}
              className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-teal-200/90 bg-teal-50/75 px-3.5 py-2 text-xs font-semibold text-[#0D9488] shadow-xs transition-all duration-150 hover:border-teal-300 hover:bg-teal-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-teal-500/35 dark:bg-[#0D9488]/20 dark:text-teal-200 dark:hover:bg-[#0D9488]/30"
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
                className="absolute left-0 z-30 mt-2 w-[min(18rem,calc(100vw-2.5rem))] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg dark:border-white/12 dark:bg-slate-900"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleRequestExport('csv')}
                  className="flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-600 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300">
                    <FileText className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.export.downloadCsvTitle}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                      {t.export.downloadCsvDesc}
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  onClick={() => handleRequestExport('xlsx')}
                  className="mt-1 flex w-full cursor-pointer items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-600 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400"
                >
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                    <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="min-w-0">
                    <span className="block text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {t.export.downloadExcelTitle}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-500 dark:text-slate-400">
                      {t.export.downloadExcelDesc}
                    </span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Status Feedback (Export Success / Auto-Fix / Inline Edit Hint) */}
        {exportFeedback ? (
          <div
            role="status"
            className="inline-flex items-center justify-between gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <span className="font-semibold">
                {t.export.successNotice.replace(
                  '{fileName}',
                  exportFeedback.fileName,
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setExportFeedback(null)}
              aria-label={t.cleaning.dismissNoticeLabel}
              className="cursor-pointer rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : cleaningFeedback ? (
          <div
            role="status"
            className={`inline-flex items-center justify-between gap-2.5 rounded-xl border px-3 py-1.5 text-xs ${
              cleaningFeedback.type === 'autofix' &&
              cleaningFeedback.stats.totalFixes > 0
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-200'
            }`}
          >
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              <CheckCircle2
                className="h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              {cleaningFeedback.type === 'restored' ? (
                <span className="font-medium">{t.cleaning.restoredNotice}</span>
              ) : cleaningFeedback.stats.totalFixes > 0 ? (
                <>
                  <span className="font-semibold">
                    {t.cleaning.autoFixSuccess.replace(
                      '{total}',
                      cleaningFeedback.stats.totalFixes.toLocaleString(),
                    )}
                  </span>
                  {autoFixParts.length > 0 && (
                    <span className="font-mono text-[11px] opacity-85">
                      ({autoFixParts.join(' · ')})
                    </span>
                  )}
                </>
              ) : (
                <span className="font-medium">
                  {t.cleaning.autoFixNoChanges}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onDismissFeedback}
              aria-label={t.cleaning.dismissNoticeLabel}
              className="cursor-pointer rounded-md p-0.5 opacity-70 transition-opacity hover:opacity-100"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <PencilLine
              className="h-3.5 w-3.5 shrink-0 text-teal-600 dark:text-teal-400"
              aria-hidden="true"
            />
            <span>{t.cleaning.inlineEditHint}</span>
          </div>
        )}
      </section>

      {/* Permanent Before vs After (Ready to Download) Summary Card */}
      <section
        data-tour="before-after"
        aria-labelledby="before-after-download-heading"
        className="min-w-0 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:px-5 sm:py-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-white/10">
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30">
              <GitCompareArrows className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <h2
              id="before-after-download-heading"
              className="font-heading text-xs font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-sm"
            >
              {beforeAfterCopy.title}
            </h2>
          </div>

          <span
            className={`rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
              summary.healthScore >= READINESS_THRESHOLD
                ? 'bg-[#10B981]/12 text-[#047857] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]'
                : hasModifications
                  ? 'bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30'
                  : 'bg-slate-100 text-slate-700 ring-1 ring-slate-300/80 dark:bg-slate-800 dark:text-slate-200 dark:ring-white/12'
            }`}
          >
            {summary.healthScore >= READINESS_THRESHOLD
              ? beforeAfterCopy.statusReady
              : hasModifications
                ? beforeAfterCopy.statusUpdated.replace(
                    '{count}',
                    auditLogs.length.toLocaleString(),
                  )
                : beforeAfterCopy.statusOriginal}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Column 1: Data Health Score (Before -> After) */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/95 bg-slate-50 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/85">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {beforeAfterCopy.healthScoreLabel}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {beforeHealthScore}%
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span
                  className={`text-base font-bold ${
                    summary.healthScore >= READINESS_THRESHOLD
                      ? 'text-[#10B981] dark:text-[#34D399]'
                      : 'text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  {summary.healthScore}%
                </span>
              </div>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                  scoreDelta > 0
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
                    : scoreDelta < 0
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
                      : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {scoreDelta > 0
                  ? `+${scoreDelta}%`
                  : scoreDelta < 0
                    ? `${scoreDelta}%`
                    : beforeAfterCopy.unchangedLabel}
              </span>
            </div>
          </div>

          {/* Column 2: Row Count (Before -> After) */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/95 bg-slate-50 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/85">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {beforeAfterCopy.rowsLabel}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {beforeTotalRows.toLocaleString()}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span className="text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                  {summary.totalRows.toLocaleString()}
                </span>
              </div>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                  rowsRemovedCount > 0
                    ? 'bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30'
                    : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {rowsRemovedCount > 0
                  ? beforeAfterCopy.rowsRemovedLabel.replace(
                      '{count}',
                      rowsRemovedCount.toLocaleString(),
                    )
                  : beforeAfterCopy.unchangedLabel}
              </span>
            </div>
          </div>

          {/* Column 3: Total Issues (Before -> After) */}
          <div className="flex flex-col justify-between rounded-xl border border-slate-200/95 bg-slate-50 px-3.5 py-2.5 dark:border-white/10 dark:bg-[#0F172A]/85">
            <p className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
              {beforeAfterCopy.totalIssuesLabel}
            </p>
            <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 font-mono tabular-nums">
                <span className="text-sm font-medium text-slate-600 dark:text-slate-300">
                  {beforeTotalIssues.toLocaleString()}
                </span>
                <ArrowRight
                  className="h-3.5 w-3.5 text-slate-400 dark:text-slate-400"
                  aria-hidden="true"
                />
                <span
                  className={`text-base font-bold ${
                    currentTotalIssues === 0
                      ? 'text-[#10B981] dark:text-[#34D399]'
                      : 'text-[#0F172A] dark:text-[#F8FAFC]'
                  }`}
                >
                  {currentTotalIssues.toLocaleString()}
                </span>
              </div>
              <span
                className={`rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold tabular-nums ${
                  currentTotalIssues === 0 || issuesDelta < 0
                    ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
                    : issuesDelta > 0
                      ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
                      : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {currentTotalIssues === 0
                  ? beforeAfterCopy.issuesZeroLabel
                  : issuesDelta < 0
                    ? beforeAfterCopy.issuesFixedLabel.replace(
                        '{count}',
                        Math.abs(issuesDelta).toLocaleString(),
                      )
                    : issuesDelta > 0
                      ? beforeAfterCopy.issuesAddedLabel.replace(
                          '{count}',
                          issuesDelta.toLocaleString(),
                        )
                      : beforeAfterCopy.unchangedLabel}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* Scrollable Data Audit Table Card */}
      <section
        data-tour="audit-table"
        aria-labelledby="preview-table-heading"
        className="flex min-w-0 max-w-full flex-1 flex-col overflow-hidden rounded-2xl border border-slate-200/95 bg-white shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25"
      >
        {/* Table Header & Quick Filters */}
        <div className="flex flex-col gap-3 border-b border-slate-200 px-4 py-3.5 dark:border-white/10 sm:px-5 sm:py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <Table2
                className="h-4 w-4 text-teal-600 dark:text-teal-400"
                aria-hidden="true"
              />
              <h2
                id="preview-table-heading"
                className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100"
              >
                {t.previewSectionTitle}
              </h2>
            </div>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {t.previewSectionHint}
            </p>
          </div>

          {/* Filter Buttons */}
          <div
            role="group"
            aria-label={t.filters.groupLabel}
            className="inline-flex w-full flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50/90 p-1 dark:border-slate-800 dark:bg-slate-950/70 sm:w-auto"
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
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                    isSelected
                      ? 'bg-[#0D9488] text-white shadow-xs'
                      : 'text-slate-600 hover:bg-white hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  <span>{option.label}</span>
                  <span
                    className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] tabular-nums ${
                      isSelected
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-200/80 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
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
          <div className="flex flex-col gap-2.5 border-b border-slate-200 bg-slate-50/90 px-4 py-3 transition-colors duration-200 dark:border-white/10 dark:bg-[#0F172A]/80 sm:flex-row sm:items-center sm:justify-between sm:px-5">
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
                className="w-full min-w-0 flex-1 cursor-pointer truncate rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 font-mono text-xs text-slate-800 shadow-2xs transition-colors hover:border-[#0D9488]/60 focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-slate-100 dark:hover:border-teal-400/50 dark:focus:border-teal-400"
              >
                {headerRowOptions.map((opt) => (
                  <option
                    key={opt.index}
                    value={opt.index}
                    className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
                  >
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              onClick={() => setIsHeaderPreviewOpen(true)}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 self-start rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#0D9488]/55 hover:bg-teal-50/50 hover:text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/15 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:border-teal-400/55 dark:hover:bg-slate-800 dark:hover:text-teal-300 sm:self-auto"
            >
              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.headerSelector.previewButton}</span>
            </button>
          </div>
        )}

        {visibleEntries.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center px-6 py-16 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400">
              <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <p className="font-heading mt-3 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {t.filters.emptyFilteredTitle}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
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
            className="max-h-[min(560px,62dvh)] w-full max-w-full overflow-x-auto overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-teal-600 dark:focus-visible:outline-teal-400"
          >
            <table className="w-full border-separate border-spacing-0 text-left text-sm">
              <thead>
                <tr>
                  <th
                    scope="col"
                    className="sticky top-0 left-0 z-30 border-r border-b border-slate-200 bg-slate-100 px-3.5 py-3 text-right font-mono text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-300"
                  >
                    {t.rowNumberHeader}
                  </th>
                  {dataset.columns.map((column) => (
                    <th
                      key={column}
                      scope="col"
                      className="sticky top-0 z-20 border-r border-b border-slate-200 bg-slate-100 px-4 py-3 font-mono text-xs font-semibold whitespace-nowrap text-slate-700 last:border-r-0 dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {column}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {visibleEntries.map(({ row, rowIndex, validation }) => (
                  <tr
                    key={rowIndex}
                    className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 border-r border-b border-slate-100 px-3.5 py-2.5 text-right font-mono text-xs font-medium tabular-nums transition-colors dark:border-slate-800/80 ${
                        validation.hasError
                          ? 'bg-rose-50/80 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'
                          : validation.hasWarning
                            ? 'bg-amber-50/80 text-amber-700 dark:bg-amber-950/40 dark:text-amber-300'
                            : 'bg-slate-50 text-slate-500 dark:bg-slate-900 dark:text-slate-400'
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
                            className="border-r border-b border-teal-400 bg-white p-1 whitespace-nowrap last:border-r-0 dark:border-teal-500 dark:bg-slate-950"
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
                              className="w-full min-w-[120px] rounded-md bg-white px-2.5 py-1.5 font-mono text-[13px] text-[#0F172A] tabular-nums ring-2 ring-[#0D9488] outline-none dark:bg-[#0F172A] dark:text-slate-100 dark:ring-[#06B6D4]"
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
                                    —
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
                          className="border-r border-b border-slate-100 p-0 whitespace-pre text-slate-800 last:border-r-0 dark:border-slate-800/80 dark:text-slate-200"
                        >
                          <button
                            type="button"
                            onClick={() =>
                              startEditingCell(rowIndex, column, value)
                            }
                            className="block w-full cursor-text px-4 py-2.5 text-left font-mono text-[13px] tabular-nums transition-colors hover:bg-[#0D9488]/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0D9488] dark:hover:bg-slate-800/70 dark:focus-visible:outline-[#06B6D4]"
                          >
                            {isEmpty ? (
                              <span
                                className="font-mono text-xs text-slate-400 dark:text-slate-600"
                                aria-label={t.emptyCellLabel}
                              >
                                —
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
          <div className="flex flex-col gap-3 border-t border-slate-200 bg-slate-50/90 px-4 py-3 text-xs text-slate-600 dark:border-white/10 dark:bg-[#0F172A]/80 dark:text-slate-300 sm:flex-row sm:items-center sm:justify-between sm:px-5">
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
                  className="cursor-pointer rounded-lg border border-slate-300/90 bg-white px-2.5 py-1 font-mono text-xs font-semibold text-slate-800 shadow-2xs transition-colors focus:border-[#0D9488] focus:ring-2 focus:ring-[#0D9488]/20 focus:outline-none dark:border-white/15 dark:bg-[#1E293B] dark:text-slate-100"
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option
                      key={size}
                      value={size}
                      className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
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
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#0D9488]/50 hover:bg-teal-50/40 hover:text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-white/15 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:border-teal-400/50 dark:hover:bg-slate-800 dark:disabled:border-white/10 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-500"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.pagination.previousButton}</span>
              </button>

              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => handleGoToPage(safePage + 1)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-[#0D9488]/50 hover:bg-teal-50/40 hover:text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400 dark:border-white/15 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:border-teal-400/50 dark:hover:bg-slate-800 dark:disabled:border-white/10 dark:disabled:bg-slate-800/60 dark:disabled:text-slate-500"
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
              ? 'border-rose-200 bg-white/95 text-slate-900 dark:border-rose-500/40 dark:bg-slate-900/95 dark:text-slate-100'
              : 'border-amber-200 bg-white/95 text-slate-900 dark:border-amber-500/40 dark:bg-slate-900/95 dark:text-slate-100'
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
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
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-slate-900"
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
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus-visible:outline-teal-400"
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
