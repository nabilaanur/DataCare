import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BarChart3, FileSpreadsheet, Table2 } from 'lucide-react'
import AppShell from './components/AppShell'
import DataPreviewTable from './components/DataPreviewTable'
import HistoryView from './components/HistoryView'
import OnboardingTour from './components/OnboardingTour'
import OverviewDashboard from './components/OverviewDashboard'
import ProfileModal from './components/ProfileModal'
import ToastContainer from './components/ToastContainer'
import { sampleDatasets } from './data/sampleDatasets'
import { translations } from './data/translations'
import { autoFixDataset } from './utils/dataCleaner'
import { analyzeColumns } from './utils/columnAudit'
import { exportDatasetToCsv } from './utils/exportDataset'
import {
  cleanupExpiredSessions,
  clearAllSessions,
  createSessionId,
  deleteSession,
  isSummaryOnlySession,
  saveSession,
} from './utils/historyDb'
import {
  buildDatasetFromHeaderRow,
  parseDataFile,
} from './utils/parseDataFile'
import { detectPrimaryKeyColumn, validateDataset } from './utils/qcValidator'

const THEME_STORAGE_KEY = 'datacare-theme'
const LANG_STORAGE_KEY = 'datacare-lang'
const PROFILE_STORAGE_KEY = 'datacare_user_profile'
const AUTOSAVE_DEBOUNCE_MS = 2000

const EMPTY_DASHBOARD_CHARTS = {
  defaultOverrides: {},
  customCharts: [],
}

const NUMERIC_COLUMNS = new Set([
  'price',
  'discount_pct',
  'stock',
  'age',
  'satisfaction_score',
  'monthly_spend',
])

function cloneRows(rows) {
  return rows.map((row) => ({ ...row }))
}

function coerceEditedValue(column, previousValue, rawInput) {
  if (rawInput.trim() === '') return ''
  const isNumericCol =
    typeof previousValue === 'number' ||
    NUMERIC_COLUMNS.has(column.trim().toLowerCase())

  if (isNumericCol && /^-?\d+(\.\d+)?$/.test(rawInput.trim())) {
    return Number(rawInput.trim())
  }
  return rawInput
}

function readStoredTheme() {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY)
    return value === 'dark' || value === 'light' ? value : null
  } catch {
    return null
  }
}

function readStoredLang() {
  try {
    const value = localStorage.getItem(LANG_STORAGE_KEY)
    return value === 'en' || value === 'id' ? value : 'id'
  } catch {
    return 'id'
  }
}

function readStoredProfile() {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const name = typeof parsed.name === 'string' ? parsed.name.trim() : ''
    const role = typeof parsed.role === 'string' ? parsed.role.trim() : ''
    return name ? { name, role } : null
  } catch {
    return null
  }
}

function getSystemPrefersDark() {
  return (
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  )
}

function App() {
  const [storedTheme, setStoredTheme] = useState(readStoredTheme)
  const [systemDark, setSystemDark] = useState(getSystemPrefersDark)
  const [lang, setLang] = useState(readStoredLang)
  const [userProfile, setUserProfile] = useState(readStoredProfile)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [isTourOpen, setIsTourOpen] = useState(false)

  // Primary navigation views: 'overview' | 'qc' | 'bi' | 'history'
  const [activeView, setActiveView] = useState('overview')

  const [historySessions, setHistorySessions] = useState([])
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [saveStatus, setSaveStatus] = useState('idle')

  const [activeDataset, setActiveDataset] = useState(null)
  const [datasetVersion, setDatasetVersion] = useState(0)
  const [originalDataset, setOriginalDataset] = useState(null)
  const [hasModifications, setHasModifications] = useState(false)
  const [auditLogs, setAuditLogs] = useState([])
  const [removedColumns, setRemovedColumns] = useState([])
  const [dashboardCharts, setDashboardCharts] = useState(EMPTY_DASHBOARD_CHARTS)
  const [cleaningFeedback, setCleaningFeedback] = useState(null)

  const [isDragging, setIsDragging] = useState(false)
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [errorKey, setErrorKey] = useState(null)
  const [toasts, setToasts] = useState([])

  const fileInputRef = useRef(null)
  const dragDepthRef = useRef(0)
  const autoSaveTimerRef = useRef(null)
  const skipNextAutoSaveRef = useRef(false)
  const hasActiveDatasetRef = useRef(false)
  const activeDatasetRef = useRef(null)
  const removedColumnsRef = useRef([])

  const isDark = storedTheme ? storedTheme === 'dark' : systemDark
  const t = translations[lang] ?? translations.id
  const isEn = lang === 'en'

  const dismissToast = useCallback((toastId) => {
    setToasts((prev) => prev.filter((item) => item.id !== toastId))
  }, [])

  const pushToast = useCallback((toast) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
    setToasts((prev) => [...prev.slice(-3), { id, type: 'error', ...toast }])
  }, [])

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleMediaChange = (event) => setSystemDark(event.matches)
    mediaQuery.addEventListener('change', handleMediaChange)

    const handleStorageChange = (event) => {
      if (event.key === THEME_STORAGE_KEY || event.key === null) {
        setStoredTheme(readStoredTheme())
      }
      if (event.key === LANG_STORAGE_KEY || event.key === null) {
        setLang(readStoredLang())
      }
      if (event.key === PROFILE_STORAGE_KEY || event.key === null) {
        setUserProfile(readStoredProfile())
      }
    }
    window.addEventListener('storage', handleStorageChange)

    return () => {
      mediaQuery.removeEventListener('change', handleMediaChange)
      window.removeEventListener('storage', handleStorageChange)
    }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark)
    const meta = document.querySelector('meta[name="color-scheme"]')
    if (meta) {
      meta.content = storedTheme ?? 'light dark'
    }
  }, [isDark, storedTheme])

  useEffect(() => {
    document.documentElement.lang = lang
    document.title = t.documentTitle
  }, [lang, t.documentTitle])

  // Load saved workspace sessions & clean up expired (> 30 days) entries on startup
  useEffect(() => {
    let active = true
    cleanupExpiredSessions().then((sessions) => {
      if (active) {
        setHistorySessions(sessions)
      }
    })
    return () => {
      active = false
    }
  }, [])

  const handleToggleTheme = () => {
    const target = isDark ? 'light' : 'dark'
    const currentSystem = getSystemPrefersDark() ? 'dark' : 'light'

    if (target === currentSystem) {
      setStoredTheme(null)
      try {
        localStorage.removeItem(THEME_STORAGE_KEY)
      } catch {
        // Storage unavailable; keep applying theme in memory.
      }
    } else {
      setStoredTheme(target)
      try {
        localStorage.setItem(THEME_STORAGE_KEY, target)
      } catch {
        // Storage unavailable; keep applying theme in memory.
      }
    }
  }

  const handleSelectLang = (nextLang) => {
    setLang(nextLang)
    try {
      localStorage.setItem(LANG_STORAGE_KEY, nextLang)
    } catch {
      // Storage unavailable; keep selected language in memory.
    }
  }

  const handleSaveProfile = (nextProfile) => {
    setUserProfile(nextProfile)
    setIsProfileModalOpen(false)
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile))
    } catch {
      // Storage unavailable; keep profile in memory.
    }
  }

  const handleResetProfile = () => {
    setUserProfile(null)
    setIsProfileModalOpen(false)
    try {
      localStorage.removeItem(PROFILE_STORAGE_KEY)
    } catch {
      // Storage unavailable; keep cleared state in memory.
    }
  }

  useEffect(() => {
    hasActiveDatasetRef.current = Boolean(activeDataset)
    activeDatasetRef.current = activeDataset
  }, [activeDataset])

  useEffect(() => {
    removedColumnsRef.current = removedColumns
  }, [removedColumns])

  const loadFreshDataset = useCallback((dataset, targetView = 'overview') => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    const initial = {
      ...dataset,
      rows: cloneRows(dataset.rows),
    }
    skipNextAutoSaveRef.current = false
    setCurrentSessionId(createSessionId())
    setSaveStatus('saving')
    setOriginalDataset({
      ...initial,
      rows: cloneRows(initial.rows),
    })
    setActiveDataset(initial)
    setDatasetVersion((prev) => prev + 1)
    setHasModifications(false)
    setAuditLogs([])
    setRemovedColumns([])
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
    setCleaningFeedback(null)
    setErrorKey(null)
    setActiveView(targetView)
  }, [])

  const handleResumeSession = (session) => {
    if (!session) return
    if (isSummaryOnlySession(session)) {
      setActiveView('history')
      return
    }
    if (!session.currentData) return
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }

    const baseMeta = {
      id: session.presetId ?? null,
      fileName: session.fileName,
      sourceType: session.sourceType ?? 'upload',
      format: session.format ?? 'CSV',
      sheetName: session.sheetName ?? null,
      rawRows: Array.isArray(session.rawMatrix) ? session.rawMatrix : null,
      headerRowIndex:
        typeof session.headerRowIndex === 'number' ? session.headerRowIndex : 0,
    }

    const restoredRaw = {
      ...baseMeta,
      columns: [...(session.rawData?.columns ?? session.currentData.columns)],
      rows: cloneRows(session.rawData?.rows ?? session.currentData.rows),
    }

    const restoredCurrent = {
      ...baseMeta,
      columns: [...(session.currentData.columns ?? [])],
      rows: cloneRows(session.currentData.rows ?? []),
    }

    const restoredLogs = Array.isArray(session.auditLogs)
      ? session.auditLogs
      : []
    const restoredCharts = {
      defaultOverrides: session.dashboardCharts?.defaultOverrides ?? {},
      customCharts: Array.isArray(session.dashboardCharts?.customCharts)
        ? session.dashboardCharts.customCharts
        : [],
    }

    skipNextAutoSaveRef.current = true
    setCurrentSessionId(session.id)
    setOriginalDataset(restoredRaw)
    setActiveDataset(restoredCurrent)
    setDatasetVersion((prev) => prev + 1)
    setAuditLogs(restoredLogs)
    setRemovedColumns([])
    setDashboardCharts(restoredCharts)
    setHasModifications(
      restoredLogs.length > 0 ||
        restoredRaw.rows.length !== restoredCurrent.rows.length ||
        restoredRaw.columns.length !== restoredCurrent.columns.length,
    )
    setSaveStatus('saved')
    setCleaningFeedback(null)
    setErrorKey(null)
    setActiveView('overview')
  }

  const handleDeleteHistorySession = async (sessionId) => {
    try {
      await deleteSession(sessionId)
      setHistorySessions((prev) => prev.filter((item) => item.id !== sessionId))
      if (currentSessionId === sessionId) {
        setCurrentSessionId(createSessionId())
      }
    } catch {
      // Ignore storage error gracefully
    }
  }

  const handleClearAllHistory = async () => {
    try {
      await clearAllSessions()
      setHistorySessions([])
      if (activeDataset) {
        setCurrentSessionId(createSessionId())
      }
    } catch {
      // Ignore storage error gracefully
    }
  }

  const handleSelectPreset = useCallback(
    (presetId, targetView = 'overview') => {
      const preset = sampleDatasets[presetId]
      if (!preset) return

      loadFreshDataset(
        {
          id: preset.id,
          fileName: preset.fileName,
          sourceType: 'preset',
          format: 'CSV',
          sheetName: null,
          columns: preset.columns,
          rows: preset.rows,
        },
        targetView,
      )
    },
    [loadFreshDataset],
  )

  const handleProcessFile = async (file) => {
    if (!file) return
    setErrorKey(null)
    setIsLoadingFile(true)

    try {
      const result = await parseDataFile(file)
      setIsLoadingFile(false)

      if (result.errorKey) {
        setErrorKey(result.errorKey)
        pushToast({
          type: 'error',
          title: t.errors.uploadFailedTitle,
          message: t.errors[result.errorKey] ?? t.errors.parseError,
          detail: result.detail,
        })
        return
      }

      loadFreshDataset(result.dataset, 'overview')
    } catch (error) {
      setIsLoadingFile(false)
      setErrorKey('parseError')
      pushToast({
        type: 'error',
        title: t.errors.uploadFailedTitle,
        message: t.errors.parseError,
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  }

  const handleFileInputChange = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (file) {
      handleProcessFile(file)
    }
  }

  const handleTriggerUpload = () => {
    fileInputRef.current?.click()
  }

  const handleDragEnter = (event) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragOver = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (!isDragging) {
      setIsDragging(true)
    }
  }

  const handleDragLeave = (event) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) {
      setIsDragging(false)
    }
  }

  const handleDrop = (event) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)

    const file = event.dataTransfer?.files?.[0]
    if (file) {
      handleProcessFile(file)
    }
  }

  const handleResetData = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    setCurrentSessionId(null)
    setSaveStatus('idle')
    setActiveDataset(null)
    setOriginalDataset(null)
    setHasModifications(false)
    setAuditLogs([])
    setRemovedColumns([])
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
    setCleaningFeedback(null)
    setErrorKey(null)
    setActiveView('overview')
  }

  const handleAutoFix = () => {
    if (!activeDataset) return

    try {
      const { cleanedRows, stats, changes } = autoFixDataset(activeDataset)

      if (stats.totalFixes > 0) {
        setActiveDataset({
          ...activeDataset,
          rows: cleanedRows,
        })
        if (stats.duplicatesRemoved > 0 && removedColumnsRef.current.length > 0) {
          const removedRowIdxSet = new Set(
            changes
              .filter((item) => item.actionType === 'duplicate_removed')
              .map((item) => item.rowNumber - 1),
          )
          if (removedRowIdxSet.size > 0) {
            const alignedRemoved = removedColumnsRef.current.map((entry) => ({
              ...entry,
              values: entry.values.filter((_, idx) => !removedRowIdxSet.has(idx)),
            }))
            removedColumnsRef.current = alignedRemoved
            setRemovedColumns(alignedRemoved)
          }
        }
        setHasModifications(true)
        if (changes.length > 0) {
          setAuditLogs((prev) => [...changes, ...prev])
        }
        pushToast({
          type: 'info',
          title: isEn ? 'Auto-Fix applied' : 'Auto-Fix selesai',
          message: isEn
            ? `Fixed ${stats.totalFixes} standard formatting or duplicate issues.`
            : `${stats.totalFixes} masalah format dan duplikat berhasil dibersihkan.`,
        })
      }

      setCleaningFeedback({ type: 'autofix', stats })
    } catch (error) {
      pushToast({
        type: 'error',
        title: t.errors.autoFixFailedTitle,
        message: t.errors.autoFixFailedMessage,
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  }

  const handleQuickExportCsv = () => {
    if (!activeDataset) return
    try {
      const { fileName } = exportDatasetToCsv(activeDataset)
      pushToast({
        type: 'info',
        title: isEn ? 'CSV exported' : 'CSV berhasil diunduh',
        message: fileName,
      })
    } catch (error) {
      pushToast({
        type: 'error',
        title: t.errors.exportFailedTitle,
        message: t.errors.exportFailedMessage,
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  }

  const handleRestoreOriginal = () => {
    if (!originalDataset) return
    setActiveDataset({
      ...originalDataset,
      rows: cloneRows(originalDataset.rows),
    })
    setHasModifications(false)
    setAuditLogs([])
    setRemovedColumns([])
    setCleaningFeedback({ type: 'restored' })
  }

  const handleChangeHeaderRow = (nextHeaderRowIndex) => {
    const rawRows = originalDataset?.rawRows ?? activeDataset?.rawRows
    if (!Array.isArray(rawRows) || rawRows.length < 2) return
    if (nextHeaderRowIndex === (activeDataset?.headerRowIndex ?? 0)) return

    try {
      const built = buildDatasetFromHeaderRow(rawRows, nextHeaderRowIndex, {
        fallbackPrefix: lang === 'id' ? 'Kolom' : 'Column',
      })

      if (built.errorKey) {
        pushToast({
          type: 'warning',
          title: t.headerSelector.invalidRowTitle,
          message:
            built.errorKey === 'tooManyRows'
              ? t.errors.tooManyRows
              : t.headerSelector.invalidRowMessage,
        })
        return
      }

      const nextOriginal = {
        ...(originalDataset ?? activeDataset),
        columns: built.columns,
        rows: cloneRows(built.rows),
        rawRows,
        headerRowIndex: built.headerRowIndex,
      }

      setOriginalDataset(nextOriginal)
      setActiveDataset({
        ...nextOriginal,
        rows: cloneRows(built.rows),
      })
      setDatasetVersion((prev) => prev + 1)
      setHasModifications(false)
      setAuditLogs([])
      setRemovedColumns([])
      setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
      setCleaningFeedback(null)

      pushToast({
        type: 'info',
        message: t.headerSelector.updatedToast.replace(
          '{row}',
          String(built.headerRowIndex + 1),
        ),
      })
    } catch (error) {
      pushToast({
        type: 'error',
        title: t.headerSelector.invalidRowTitle,
        message: t.errors.parseError,
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  }

  const handleUpdateCell = (rowIndex, column, rawInput) => {
    if (!activeDataset || !activeDataset.rows[rowIndex]) return

    const targetRow = activeDataset.rows[rowIndex]
    const previousValue = targetRow[column]
    const coerced = coerceEditedValue(column, previousValue, rawInput)
    if (Object.is(previousValue, coerced)) {
      return
    }

    const primaryKeyCol = detectPrimaryKeyColumn(activeDataset.columns)
    const rawRecordId = primaryKeyCol ? targetRow[primaryKeyCol] : null
    const recordId =
      rawRecordId !== null &&
      rawRecordId !== undefined &&
      String(rawRecordId).trim() !== ''
        ? String(rawRecordId).trim()
        : null

    const nextRows = activeDataset.rows.map((row, idx) =>
      idx === rowIndex ? { ...row, [column]: coerced } : row,
    )

    setActiveDataset({ ...activeDataset, rows: nextRows })
    setHasModifications(true)
    setAuditLogs((prev) => [
      {
        id: `manual-${Date.now()}-${rowIndex + 1}-${column}-${prev.length}`,
        rowNumber: rowIndex + 1,
        recordId,
        column,
        beforeValue: previousValue ?? '',
        afterValue: coerced ?? '',
        source: 'manual',
        actionType: 'cell_edited',
      },
      ...prev,
    ])
  }

  const handleRestoreRemovedColumns = useCallback(
    (entryIds) => {
      const current = activeDatasetRef.current
      const storedRemoved = removedColumnsRef.current
      if (!current || !Array.isArray(entryIds) || entryIds.length === 0) return

      const idSet = new Set(entryIds)
      const toRestore = storedRemoved
        .filter((entry) => idSet.has(entry.id))
        .sort((a, b) => a.originalIndex - b.originalIndex)

      if (toRestore.length === 0) return

      const existingSet = new Set(current.columns)
      const restorable = toRestore.filter(
        (entry) => !existingSet.has(entry.column),
      )

      const nextRemoved = storedRemoved.filter((entry) => !idSet.has(entry.id))
      setRemovedColumns(nextRemoved)
      removedColumnsRef.current = nextRemoved

      if (restorable.length === 0) return

      const nextColumns = [...current.columns]
      restorable.forEach((entry) => {
        const insertAt = Math.min(
          Math.max(0, entry.originalIndex),
          nextColumns.length,
        )
        nextColumns.splice(insertAt, 0, entry.column)
      })

      const nextRows = current.rows.map((row, rowIdx) => {
        const nextRow = { ...row }
        for (let i = 0; i < restorable.length; i += 1) {
          const entry = restorable[i]
          nextRow[entry.column] =
            rowIdx < entry.values.length ? entry.values[rowIdx] : ''
        }
        return nextRow
      })

      const nextDataset = {
        ...current,
        columns: nextColumns,
        rows: nextRows,
      }

      activeDatasetRef.current = nextDataset
      setActiveDataset(nextDataset)

      const now = Date.now()
      const restoreLogs = restorable.map((entry, idx) => ({
        id: `col-restored-${now}-${idx}-${entry.column}`,
        rowNumber: null,
        recordId: null,
        column: entry.column,
        beforeValue: t.auditTrail.columnRemovedTag,
        afterValue: '',
        source: 'manual',
        actionType: 'column_restored',
      }))
      setAuditLogs((prev) => [...restoreLogs, ...prev])

      pushToast({
        type: 'info',
        message:
          restorable.length === 1
            ? t.columnAudit.restoredSingleToast.replace(
                '{column}',
                restorable[0].column,
              )
            : t.columnAudit.restoredMultipleToast.replace(
                '{count}',
                restorable.length.toLocaleString(),
              ),
      })
    },
    [pushToast, t],
  )

  const handleDeleteColumns = useCallback(
    (items) => {
      const current = activeDatasetRef.current
      if (!current || !Array.isArray(items) || items.length === 0) return

      const targets = items.filter((item) =>
        current.columns.includes(item.column),
      )
      if (targets.length === 0) return

      const toRemoveSet = new Set(targets.map((item) => item.column))
      const remainingColumns = current.columns.filter(
        (col) => !toRemoveSet.has(col),
      )

      if (remainingColumns.length === 0) {
        pushToast({
          type: 'warning',
          message: t.columnAudit.cannotDeleteLastColumn,
        })
        return
      }

      const now = Date.now()
      const removedSnapshots = targets.map((item, idx) => {
        const col = item.column
        const values = new Array(current.rows.length)
        for (let r = 0; r < current.rows.length; r += 1) {
          values[r] = current.rows[r]?.[col] ?? ''
        }
        return {
          id: `rem-col-${now}-${idx}-${col}`,
          column: col,
          originalIndex: current.columns.indexOf(col),
          values,
          reasonKind: item.reasonKind ?? 'manual',
          duplicateOf: item.duplicateOf,
          constantValue: item.value,
          removedAt: now,
        }
      })

      const nextRows = current.rows.map((row) => {
        const nextRow = {}
        for (let i = 0; i < remainingColumns.length; i += 1) {
          const col = remainingColumns[i]
          nextRow[col] = row[col]
        }
        return nextRow
      })

      const newAuditEntries = targets.map((item, idx) => {
        let beforeReason = ''
        if (item.reasonKind === 'duplicate') {
          beforeReason = t.columnAudit.reasonDuplicate.replace(
            '{duplicateOf}',
            item.duplicateOf ?? '',
          )
        } else if (item.reasonKind === 'empty') {
          beforeReason = t.columnAudit.reasonEmpty
        } else if (item.reasonKind === 'constant') {
          const valStr = String(item.value ?? '')
          const truncated =
            valStr.length > 40 ? `${valStr.slice(0, 39)}…` : valStr
          beforeReason = t.columnAudit.reasonConstant.replace(
            '{value}',
            truncated,
          )
        } else {
          beforeReason = t.columnAudit.reasonManual
        }

        return {
          id: `col-removed-${now}-${idx}-${item.column}`,
          rowNumber: null,
          recordId: null,
          column: item.column,
          beforeValue: beforeReason,
          afterValue: '',
          source: 'manual',
          actionType: 'column_removed',
        }
      })

      const nextDataset = {
        ...current,
        columns: remainingColumns,
        rows: nextRows,
      }
      activeDatasetRef.current = nextDataset
      setActiveDataset(nextDataset)

      const nextRemoved = [
        ...removedSnapshots,
        ...removedColumnsRef.current.filter(
          (entry) => !toRemoveSet.has(entry.column),
        ),
      ]
      removedColumnsRef.current = nextRemoved
      setRemovedColumns(nextRemoved)

      setHasModifications(true)
      setCleaningFeedback(null)
      setAuditLogs((prev) => [...newAuditEntries, ...prev])

      const batchIds = removedSnapshots.map((snap) => snap.id)
      const singleItem = targets[0]
      const toastMessage =
        targets.length === 1
          ? singleItem.reasonKind === 'duplicate'
            ? t.columnAudit.removedDuplicateToast.replace(
                '{column}',
                singleItem.column,
              )
            : singleItem.reasonKind === 'manual'
              ? t.columnAudit.removedManualToast.replace(
                  '{column}',
                  singleItem.column,
                )
              : t.columnAudit.removedSingleToast.replace(
                  '{column}',
                  singleItem.column,
                )
          : t.columnAudit.removedMultipleToast.replace(
              '{count}',
              targets.length.toLocaleString(),
            )

      pushToast({
        type: 'info',
        duration: 8000,
        message: toastMessage,
        action: {
          label: t.columnAudit.undoButton,
          onClick: () => handleRestoreRemovedColumns(batchIds),
        },
      })
    },
    [handleRestoreRemovedColumns, pushToast, t],
  )

  const handleAddChart = (newSpec) => {
    setDashboardCharts((prev) => ({
      ...prev,
      customCharts: [...prev.customCharts, newSpec],
    }))
  }

  const handleUpdateChart = (updatedSpec) => {
    if (updatedSpec.isDefault) {
      setDashboardCharts((prev) => ({
        ...prev,
        defaultOverrides: {
          ...prev.defaultOverrides,
          [updatedSpec.id]: updatedSpec,
        },
      }))
      return
    }
    setDashboardCharts((prev) => ({
      ...prev,
      customCharts: prev.customCharts.map((item) =>
        item.id === updatedSpec.id ? updatedSpec : item,
      ),
    }))
  }

  const handleDeleteChart = (chartId) => {
    setDashboardCharts((prev) => ({
      ...prev,
      customCharts: prev.customCharts.filter((item) => item.id !== chartId),
    }))
  }

  const handleSaveChartTitle = (chartId, nextTitle) => {
    setDashboardCharts((prev) => {
      const isCustom = prev.customCharts.some((item) => item.id === chartId)
      if (isCustom) {
        return {
          ...prev,
          customCharts: prev.customCharts.map((item) =>
            item.id === chartId ? { ...item, title: nextTitle } : item,
          ),
        }
      }
      return {
        ...prev,
        defaultOverrides: {
          ...prev.defaultOverrides,
          [chartId]: {
            ...(prev.defaultOverrides[chartId] ?? {}),
            title: nextTitle,
          },
        },
      }
    })
  }

  const handleResetCharts = () => {
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
  }

  const activeDatasetDisplayName = activeDataset
    ? activeDataset.sourceType === 'preset'
      ? (t.presets[activeDataset.id]?.label ?? activeDataset.fileName)
      : activeDataset.fileName
    : ''

  const qcReport = useMemo(
    () => (activeDataset ? validateDataset(activeDataset) : null),
    [activeDataset],
  )

  const initialQcSummary = useMemo(
    () => (originalDataset ? validateDataset(originalDataset).summary : null),
    [originalDataset],
  )
  const initialHealthScore = initialQcSummary?.healthScore ?? null

  const hasAutoFixableIssues = useMemo(
    () =>
      activeDataset ? autoFixDataset(activeDataset).stats.totalFixes > 0 : false,
    [activeDataset],
  )

  const columnAudit = useMemo(
    () => (activeDataset ? analyzeColumns(activeDataset) : null),
    [activeDataset],
  )

  const persistCurrentSession = useCallback(async () => {
    if (!activeDataset || !originalDataset || !currentSessionId || !qcReport) {
      return
    }
    setSaveStatus('saving')
    try {
      const beforeSummary = initialQcSummary ?? qcReport.summary
      const beforeIssues =
        (beforeSummary.errorCellCount ?? 0) +
        (beforeSummary.warningCellCount ?? 0)
      const afterIssues =
        (qcReport.summary.errorCellCount ?? 0) +
        (qcReport.summary.warningCellCount ?? 0)
      const issuesResolved = Math.max(0, beforeIssues - afterIssues)

      const result = await saveSession({
        id: currentSessionId,
        fileName: activeDataset.fileName,
        presetId:
          activeDataset.sourceType === 'preset' ? activeDataset.id : null,
        sourceType: activeDataset.sourceType,
        format: activeDataset.format ?? 'CSV',
        sheetName: activeDataset.sheetName ?? null,
        savedAt: Date.now(),
        rowCount: activeDataset.rows.length,
        columnCount: activeDataset.columns.length,
        healthScore: qcReport.summary.healthScore,
        beforeSummary: {
          healthScore: beforeSummary.healthScore,
          totalRows: beforeSummary.totalRows,
          totalIssues: beforeIssues,
          errorCellCount: beforeSummary.errorCellCount,
          warningCellCount: beforeSummary.warningCellCount,
        },
        afterSummary: {
          healthScore: qcReport.summary.healthScore,
          totalRows: qcReport.summary.totalRows,
          totalIssues: afterIssues,
          errorCellCount: qcReport.summary.errorCellCount,
          warningCellCount: qcReport.summary.warningCellCount,
        },
        issuesResolved,
        rawData: {
          columns: originalDataset.columns,
          rows: originalDataset.rows,
        },
        currentData: {
          columns: activeDataset.columns,
          rows: activeDataset.rows,
        },
        rawMatrix: Array.isArray(originalDataset.rawRows)
          ? originalDataset.rawRows
          : null,
        headerRowIndex:
          typeof activeDataset.headerRowIndex === 'number'
            ? activeDataset.headerRowIndex
            : 0,
        auditLogs,
        dashboardCharts,
      })

      if (result && !result.failed && result.session) {
        setHistorySessions(result.sessions)
        setSaveStatus('saved')
        if (result.downgradedToSummary) {
          pushToast({
            type: 'warning',
            message: t.history.quotaSummaryToast,
          })
        } else if (result.quotaRecovered) {
          pushToast({
            type: 'info',
            message: t.history.quotaTrimmedToast,
          })
        }
      } else {
        setSaveStatus('idle')
      }
    } catch {
      setSaveStatus('idle')
    }
  }, [
    activeDataset,
    originalDataset,
    initialQcSummary,
    currentSessionId,
    qcReport,
    auditLogs,
    dashboardCharts,
    pushToast,
    t.history.quotaSummaryToast,
    t.history.quotaTrimmedToast,
  ])

  // Debounced 2-second auto-save whenever data, audit logs, or charts change
  useEffect(() => {
    if (!activeDataset || !currentSessionId) return

    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false
      return
    }

    setSaveStatus('saving')
    autoSaveTimerRef.current = setTimeout(() => {
      persistCurrentSession()
    }, AUTOSAVE_DEBOUNCE_MS)

    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current)
        autoSaveTimerRef.current = null
      }
    }
  }, [
    activeDataset,
    currentSessionId,
    auditLogs,
    dashboardCharts,
    persistCurrentSession,
  ])

  const handleManualSaveNow = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    persistCurrentSession()
  }

  const tourSteps = useMemo(() => {
    if (isEn) {
      return [
        {
          id: 'upload',
          selector: '[data-tour="upload-zone"], [data-tour="active-toolbar"]',
          view: 'overview',
          ensureDataset: false,
          sectionLabel: 'Overview',
          title: 'Upload CSV / Excel or Pick a Sample',
          description:
            'Drop your own .csv, .xlsx, or .xls file here (processed 100% locally in your browser), or load one of the 3 sample datasets. When a dataset is open, use this top bar to return home or switch files anytime.',
        },
        {
          id: 'qcModules',
          selector: '[data-tour="qc-modules"]',
          view: 'overview',
          ensureDataset: false,
          sectionLabel: 'Overview',
          title: 'What DataCare Checks Automatically',
          description:
            'Every dataset is scanned across 4 core modules: duplicates & blanks, format/numeric anomalies, business impact estimation, and a full Before vs After QC Audit Trail.',
        },
        {
          id: 'overviewHealth',
          selector: '[data-tour="overview-health"]',
          view: 'overview',
          ensureDataset: true,
          sectionLabel: 'Overview',
          title: 'Column Cleanliness & Health Score',
          description:
            'Track the cleanliness ratio per column and your overall Data Health Score (target >= 90%). If no file was open yet, the Store Product Catalog sample is loaded automatically so you can explore live.',
        },
        {
          id: 'businessImpact',
          selector: '[data-tour="business-impact"]',
          view: 'overview',
          ensureDataset: true,
          sectionLabel: 'Overview',
          title: 'Business Impact Estimator',
          description:
            'See how dirty rows affect your operational metrics or estimated stock value before you clean or export.',
        },
        {
          id: 'qcActions',
          selector: '[data-tour="qc-actions"]',
          view: 'qc',
          ensureDataset: true,
          sectionLabel: 'Clean Data',
          title: '1-Click Auto-Fix & Clean Export',
          description:
            'Run 1-Click Auto-Fix to clean exact duplicates, extra spaces, inconsistent categories, and dates automatically, then export clean CSV or 2-sheet Excel reports.',
        },
        {
          id: 'auditTable',
          selector: '[data-tour="audit-table"]',
          view: 'qc',
          ensureDataset: true,
          sectionLabel: 'Clean Data',
          title: 'Interactive Audit Table & Inline Edit',
          description:
            'Filter critical error or warning rows, hover flagged cells to read why they failed, or click any cell directly to fix it inline. Every change is logged in the Audit Trail below.',
        },
        {
          id: 'miniBi',
          selector: '[data-tour="mini-bi-area"]',
          view: 'bi',
          ensureDataset: true,
          sectionLabel: 'Mini-BI',
          title: 'Mini-BI Charts & Auto-Insight',
          description:
            'Charts update in real time as you clean your data, complete with Auto-Insight takeaways, custom chart creation (+ Add Chart), and transparent PNG downloads.',
        },
        {
          id: 'history',
          selector: '[data-tour="nav-history"], [data-tour="nav-history-mobile"]',
          view: 'bi',
          ensureDataset: true,
          sectionLabel: 'History',
          title: 'Local Session History (30 Days)',
          description:
            'Your cleaning progress and custom charts auto-save locally in your browser. Open History anytime to resume up to 15 recent sessions.',
        },
      ]
    }

    return [
      {
        id: 'upload',
        selector: '[data-tour="upload-zone"], [data-tour="active-toolbar"]',
        view: 'overview',
        ensureDataset: false,
        sectionLabel: 'Ringkasan',
        title: 'Unggah File CSV / Excel atau Pilih Contoh',
        description:
          'Tarik dan lepas file .csv, .xlsx, atau .xls Anda di sini (diproses 100% lokal di browser), atau coba salah satu dari 3 dataset contoh. Saat dataset aktif, gunakan tombol di atas untuk kembali ke beranda atau ganti file.',
      },
      {
        id: 'qcModules',
        selector: '[data-tour="qc-modules"]',
        view: 'overview',
        ensureDataset: false,
        sectionLabel: 'Ringkasan',
        title: 'Apa yang Diperiksa DataCare?',
        description:
          'Begitu data dimuat, DataCare otomatis memeriksa 4 modul utama: duplikasi & sel kosong, validasi format & anomali angka, estimasi dampak bisnis, serta QC Audit Trail.',
      },
      {
        id: 'overviewHealth',
        selector: '[data-tour="overview-health"]',
        view: 'overview',
        ensureDataset: true,
        sectionLabel: 'Ringkasan',
        title: 'Skor Kebersihan per Kolom',
        description:
          'Pantau rasio sel bersih per kolom dan skor kesehatan data keseluruhan (target >= 90%). Jika belum ada file yang dibuka, contoh Katalog Produk Toko dimuat otomatis agar Anda bisa langsung melihat hasilnya.',
      },
      {
        id: 'businessImpact',
        selector: '[data-tour="business-impact"]',
        view: 'overview',
        ensureDataset: true,
        sectionLabel: 'Ringkasan',
        title: 'Estimasi Dampak Bisnis',
        description:
          'Lihat perkiraan risiko operasional atau nilai stok yang terdampak oleh baris bermasalah sebelum Anda membersihkan dan mengunduh data.',
      },
      {
        id: 'qcActions',
        selector: '[data-tour="qc-actions"]',
        view: 'qc',
        ensureDataset: true,
        sectionLabel: 'Perbaiki Data',
        title: '1-Click Auto-Fix & Unduh Data Bersih',
        description:
          'Klik 1-Click Auto-Fix untuk membersihkan duplikat persis, spasi berlebih, huruf kategori, dan tanggal secara otomatis, lalu unduh hasil bersihnya ke CSV atau Excel 2 sheet.',
      },
      {
        id: 'auditTable',
        selector: '[data-tour="audit-table"]',
        view: 'qc',
        ensureDataset: true,
        sectionLabel: 'Perbaiki Data',
        title: 'Tabel Audit & Edit Sel Langsung',
        description:
          'Filter baris bermasalah, arahkan kursor ke sel merah/kuning untuk melihat penyebabnya, atau klik sel mana pun untuk memperbaikinya langsung. Semua perubahan tercatat di Audit Trail di bawah tabel.',
      },
      {
        id: 'miniBi',
        selector: '[data-tour="mini-bi-area"]',
        view: 'bi',
        ensureDataset: true,
        sectionLabel: 'Mini-BI',
        title: 'Grafik Mini-BI & Auto-Insight',
        description:
          'Grafik terbentuk otomatis dan ikut diperbarui real-time saat data dibersihkan, lengkap dengan ringkasan Auto-Insight, tombol + Tambah Grafik kustom, dan unduh PNG.',
      },
      {
        id: 'history',
        selector: '[data-tour="nav-history"], [data-tour="nav-history-mobile"]',
        view: 'bi',
        ensureDataset: true,
        sectionLabel: 'Riwayat',
        title: 'Riwayat Sesi Lokal (30 Hari)',
        description:
          'Setiap pekerjaan dan grafik kustom tersimpan otomatis di browser Anda. Buka tab Riwayat kapan saja untuk melanjutkan hingga 15 sesi terakhir.',
      },
    ]
  }, [isEn])

  const handleTourStepEnter = useCallback(
    (step) => {
      if (!step) return
      if (step.ensureDataset && !hasActiveDatasetRef.current) {
        handleSelectPreset('ecommerce-sku', step.view ?? 'overview')
        return
      }
      if (step.view) {
        setActiveView(step.view)
      }
    },
    [handleSelectPreset],
  )

  const renderEmptyViewState = (targetTab) => {
    const isBi = targetTab === 'bi'
    const Icon = isBi ? BarChart3 : Table2
    return (
      <div className="space-y-5">
        <div>
          <h1 className="font-heading text-[clamp(1.75rem,2.7vw,2.25rem)] font-medium tracking-[-0.03em] text-[#0B0F14] dark:text-white">
            {isBi
              ? 'Mini-BI Dashboard'
              : isEn
                ? 'Clean & Inspect Data'
                : 'Perbaiki Data'}
          </h1>
          <p className="mt-1 text-sm text-[#3B4559] dark:text-[#CBD5E1]">
            {isBi
              ? isEn
                ? 'Load a dataset first to build automatic and custom charts.'
                : 'Muat dataset terlebih dahulu untuk membuat grafik otomatis dan custom.'
              : isEn
                ? 'Load a dataset first to inspect flagged cells and run 1-Click Auto-Fix.'
                : 'Muat dataset terlebih dahulu untuk memeriksa sel bermasalah dan menjalankan Auto-Fix.'}
          </p>
        </div>

        <div className="dc-card flex flex-col items-center justify-center rounded-3xl px-6 py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-lg font-semibold text-[#05080B] dark:text-white">
            {isEn ? 'No active dataset yet' : 'Belum ada dataset yang dibuka'}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-[#3F4954] dark:text-[#B4BCC4]">
            {isEn
              ? 'Upload your CSV or Excel file, or load a sample dataset to jump straight into this view.'
              : 'Unggah file CSV atau Excel Anda, atau buka dataset contoh untuk langsung memakai halaman ini.'}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleTriggerUpload}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#00B4F0] px-5 py-2.5 text-sm font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
            >
              <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
              <span>{t.selectFileButton}</span>
            </button>
            <button
              type="button"
              onClick={() => handleSelectPreset('ecommerce-sku', targetTab)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#05080B] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#0E1A24] dark:bg-white dark:text-[#05080B] dark:hover:bg-[#E6F7FE]"
            >
              <span>
                {isEn ? 'Open Product Catalog Sample' : 'Buka Katalog Produk'}
              </span>
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      {/* Hidden Global File Input (accessible from rail, overview, and empty states) */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,.xlsx,.xls"
        onChange={handleFileInputChange}
        className="sr-only"
        aria-label={t.selectFileButton}
      />

      <AppShell
        activeView={activeView}
        onSelectView={setActiveView}
        onGoHome={handleResetData}
        hasActiveDataset={Boolean(activeDataset)}
        activeDatasetName={activeDatasetDisplayName}
        healthScore={qcReport?.summary?.healthScore ?? null}
        historyCount={historySessions.length}
        saveStatus={saveStatus}
        onManualSaveNow={handleManualSaveNow}
        onTriggerUpload={handleTriggerUpload}
        isDark={isDark}
        onToggleTheme={handleToggleTheme}
        lang={lang}
        onSelectLang={handleSelectLang}
        userProfile={userProfile}
        onOpenProfile={() => setIsProfileModalOpen(true)}
        onOpenGuide={() => setIsTourOpen(true)}
      >
        {activeView === 'overview' && (
          <OverviewDashboard
            activeDataset={activeDataset}
            activeDatasetDisplayName={activeDatasetDisplayName}
            qcReport={qcReport}
            columnAudit={columnAudit}
            removedColumns={removedColumns}
            initialHealthScore={initialHealthScore}
            hasAutoFixableIssues={hasAutoFixableIssues}
            hasModifications={hasModifications}
            auditLogsCount={auditLogs.length}
            historySessions={historySessions}
            isDragging={isDragging}
            isLoadingFile={isLoadingFile}
            errorKey={errorKey}
            onDismissError={() => setErrorKey(null)}
            onTriggerUpload={handleTriggerUpload}
            onResetData={handleResetData}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onSelectPreset={(presetId) => handleSelectPreset(presetId, 'overview')}
            onAutoFix={handleAutoFix}
            onDeleteColumns={handleDeleteColumns}
            onRestoreRemovedColumns={handleRestoreRemovedColumns}
            onOpenQcTable={() => setActiveView('qc')}
            onOpenMiniBi={() => setActiveView('bi')}
            onOpenHistory={() => setActiveView('history')}
            onResumeSession={handleResumeSession}
            onExportCsv={handleQuickExportCsv}
            isDark={isDark}
            lang={lang}
            t={t}
          />
        )}

        {(activeView === 'qc' || activeView === 'bi') &&
          (activeDataset && qcReport ? (
            <DataPreviewTable
              key={`${datasetVersion}:${activeDataset.sourceType}:${activeDataset.id ?? activeDataset.fileName}`}
              dataset={activeDataset}
              qcReport={qcReport}
              columnAudit={columnAudit}
              removedColumns={removedColumns}
              hasAutoFixableIssues={hasAutoFixableIssues}
              displayName={activeDatasetDisplayName}
              hasModifications={hasModifications}
              auditLogs={auditLogs}
              initialQcSummary={initialQcSummary}
              initialHealthScore={initialHealthScore}
              cleaningFeedback={cleaningFeedback}
              defaultChartOverrides={dashboardCharts.defaultOverrides}
              customCharts={dashboardCharts.customCharts}
              isDark={isDark}
              lang={lang}
              t={t}
              onReset={handleResetData}
              onAutoFix={handleAutoFix}
              onRestoreOriginal={handleRestoreOriginal}
              onDismissFeedback={() => setCleaningFeedback(null)}
              onUpdateCell={handleUpdateCell}
              onDeleteColumns={handleDeleteColumns}
              onRestoreRemovedColumns={handleRestoreRemovedColumns}
              onChangeHeaderRow={handleChangeHeaderRow}
              onAddChart={handleAddChart}
              onUpdateChart={handleUpdateChart}
              onDeleteChart={handleDeleteChart}
              onSaveChartTitle={handleSaveChartTitle}
              onResetCharts={handleResetCharts}
              onCheckDownloadAllowed={() => true}
              onDownloadCompleted={() => {}}
              onNotifyToast={pushToast}
              activeTab={activeView}
              onTabChange={(nextTab) => setActiveView(nextTab)}
            />
          ) : (
            renderEmptyViewState(activeView)
          ))}

        {activeView === 'history' && (
          <HistoryView
            sessions={historySessions}
            activeSessionId={currentSessionId}
            lang={lang}
            t={t}
            onResumeSession={handleResumeSession}
            onDeleteSession={handleDeleteHistorySession}
            onClearAllSessions={handleClearAllHistory}
            onStartUpload={handleTriggerUpload}
            onLoadSample={(presetId) => handleSelectPreset(presetId, 'overview')}
          />
        )}
      </AppShell>

      {isProfileModalOpen && (
        <ProfileModal
          profile={userProfile}
          copy={t.profile}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={handleSaveProfile}
          onReset={handleResetProfile}
        />
      )}

      {isTourOpen && (
        <OnboardingTour
          steps={tourSteps}
          copy={t.onboarding}
          onStepEnter={handleTourStepEnter}
          onFinish={() => setIsTourOpen(false)}
          onSkip={() => setIsTourOpen(false)}
        />
      )}

      <ToastContainer
        toasts={toasts}
        dismissLabel={t.dismissErrorLabel}
        onDismiss={dismissToast}
      />
    </>
  )
}

export default App
