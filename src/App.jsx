import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowUpRight,
  ChevronRight,
  ClipboardList,
  Clock,
  CloudCheck,
  CopyCheck,
  Database,
  FileSpreadsheet,
  GitCompareArrows,
  Globe,
  HelpCircle,
  History,
  Info,
  Loader2,
  Lock,
  LogOut,
  Moon,
  Pencil,
  Rows3,
  Save,
  ScanSearch,
  ShoppingBag,
  Sparkles,
  Sun,
  Trash2,
  TrendingUp,
  UploadCloud,
  User,
  Users,
  X,
} from 'lucide-react'
import AuthPage from './components/AuthPage'
import DataCareLogo from './components/DataCareLogo'
import DataPreviewTable from './components/DataPreviewTable'
import DemoLimitModal from './components/DemoLimitModal'
import HistoryModal from './components/HistoryModal'
import OnboardingTour from './components/OnboardingTour'
import ProfileModal from './components/ProfileModal'
import ToastContainer from './components/ToastContainer'
import { sampleDatasets } from './data/sampleDatasets'
import { translations } from './data/translations'
import { autoFixDataset } from './utils/dataCleaner'
import {
  cleanupExpiredSessions,
  clearAllSessions,
  createSessionId,
  deleteSession,
  getRemainingRetentionDays,
  isSummaryOnlySession,
  saveSession,
} from './utils/historyDb'
import {
  DEMO_MAX_AUTOFIX,
  DEMO_MAX_DOWNLOAD,
  DEMO_USAGE_STORAGE_KEY,
  SESSION_STORAGE_KEY,
  incrementDemoUsage,
  logoutLocalSession,
  readCurrentSession,
  readDemoUsage,
  startDemoSession,
  syncSessionDisplayName,
} from './utils/localAuth'
import {
  buildDatasetFromHeaderRow,
  parseDataFile,
} from './utils/parseDataFile'
import { detectPrimaryKeyColumn, validateDataset } from './utils/qcValidator'

const THEME_STORAGE_KEY = 'datacare-theme'
const LANG_STORAGE_KEY = 'datacare-lang'
const PROFILE_STORAGE_KEY = 'datacare_user_profile'
const ONBOARDING_STORAGE_KEY = 'datacare_onboarding_done'
const AUTOSAVE_DEBOUNCE_MS = 2000

const EMPTY_DASHBOARD_CHARTS = {
  defaultOverrides: {},
  customCharts: [],
}

function formatRecentDate(timestamp, lang) {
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

function getScoreBadgeClass(score) {
  if (score >= 90) {
    return 'bg-[#10B981]/12 text-[#047857] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399] dark:ring-[#10B981]/30'
  }
  if (score >= 70) {
    return 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
  }
  return 'bg-rose-50 text-rose-800 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25'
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

const PRESET_DATASETS = [
  {
    id: 'ecommerce-sku',
    icon: ShoppingBag,
    iconClasses:
      'bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-[#0D9488]/35',
  },
  {
    id: 'data-survei',
    icon: ClipboardList,
    iconClasses:
      'bg-blue-50 text-[#2563EB] ring-1 ring-blue-200/80 dark:bg-[#2563EB]/20 dark:text-sky-300 dark:ring-[#2563EB]/35',
  },
  {
    id: 'hr-pelamar',
    icon: Users,
    iconClasses:
      'bg-emerald-50 text-[#059669] ring-1 ring-emerald-200/80 dark:bg-[#10B981]/20 dark:text-emerald-300 dark:ring-[#10B981]/35',
  },
]

const QC_CAPABILITIES = [
  {
    id: 'duplicates-missing',
    icon: CopyCheck,
  },
  {
    id: 'format-anomaly',
    icon: ScanSearch,
  },
  {
    id: 'business-impact',
    icon: TrendingUp,
  },
  {
    id: 'audit-trail',
    icon: GitCompareArrows,
  },
]

function App() {
  const [storedTheme, setStoredTheme] = useState(readStoredTheme)
  const [systemDark, setSystemDark] = useState(getSystemPrefersDark)
  const [lang, setLang] = useState(readStoredLang)
  const [authSession, setAuthSession] = useState(readCurrentSession)
  const [demoUsage, setDemoUsage] = useState(readDemoUsage)
  const [demoLimitReason, setDemoLimitReason] = useState(null)
  const [userProfile, setUserProfile] = useState(readStoredProfile)
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false)
  const [historySessions, setHistorySessions] = useState([])
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [initialHistorySummary, setInitialHistorySummary] = useState(null)
  const [currentSessionId, setCurrentSessionId] = useState(null)
  const [saveStatus, setSaveStatus] = useState('idle')
  const [activeDataset, setActiveDataset] = useState(null)
  const [datasetVersion, setDatasetVersion] = useState(0)
  const [originalDataset, setOriginalDataset] = useState(null)
  const [hasModifications, setHasModifications] = useState(false)
  const [auditLogs, setAuditLogs] = useState([])
  const [dashboardCharts, setDashboardCharts] = useState(EMPTY_DASHBOARD_CHARTS)
  const [cleaningFeedback, setCleaningFeedback] = useState(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isLoadingFile, setIsLoadingFile] = useState(false)
  const [errorKey, setErrorKey] = useState(null)
  const [toasts, setToasts] = useState([])
  const [workspaceTab, setWorkspaceTab] = useState('qc')
  const [tourState, setTourState] = useState({
    isOpen: false,
    runKey: 0,
  })

  const fileInputRef = useRef(null)
  const dragDepthRef = useRef(0)
  const autoSaveTimerRef = useRef(null)
  const demoCompleteTimerRef = useRef(null)
  const skipNextAutoSaveRef = useRef(false)

  const isDark = storedTheme ? storedTheme === 'dark' : systemDark
  const isDemoMode = Boolean(authSession?.isDemo)
  const t = translations[lang] ?? translations.id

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
      if (event.key === SESSION_STORAGE_KEY || event.key === null) {
        setAuthSession(readCurrentSession())
      }
      if (event.key === DEMO_USAGE_STORAGE_KEY || event.key === null) {
        setDemoUsage(readDemoUsage())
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

  useEffect(() => {
    return () => {
      if (demoCompleteTimerRef.current) {
        clearTimeout(demoCompleteTimerRef.current)
      }
    }
  }, [])

  // Auto-cleanup sessions older than 30 days & load workspace history on startup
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
    const updatedSession = syncSessionDisplayName(nextProfile.name)
    if (updatedSession) {
      setAuthSession(updatedSession)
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

  const handleAuthSuccess = (session) => {
    setAuthSession(session)
    setDemoLimitReason(null)
    if (session?.name && !session.isDemo) {
      const nextProfile = {
        name: session.name,
        role: userProfile?.role ?? '',
      }
      setUserProfile(nextProfile)
      try {
        localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(nextProfile))
      } catch {
        // Ignore storage error gracefully
      }
    }
  }

  const handleStartDemoMode = () => {
    const demoSession = startDemoSession(userProfile?.name ?? '')
    setDemoUsage(readDemoUsage())
    setDemoLimitReason(null)
    setAuthSession(demoSession)
  }

  const handleLogout = () => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    if (demoCompleteTimerRef.current) {
      clearTimeout(demoCompleteTimerRef.current)
      demoCompleteTimerRef.current = null
    }
    logoutLocalSession()
    setAuthSession(null)
    setDemoLimitReason(null)
    setIsProfileModalOpen(false)
    setIsHistoryModalOpen(false)
    setCurrentSessionId(null)
    setSaveStatus('idle')
    setActiveDataset(null)
    setOriginalDataset(null)
    setHasModifications(false)
    setAuditLogs([])
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
    setCleaningFeedback(null)
    setErrorKey(null)
  }

  const scheduleDemoCompletionModal = (nextUsage) => {
    if (
      nextUsage.autoFixCount >= DEMO_MAX_AUTOFIX &&
      nextUsage.downloadCount >= DEMO_MAX_DOWNLOAD
    ) {
      if (demoCompleteTimerRef.current) {
        clearTimeout(demoCompleteTimerRef.current)
      }
      demoCompleteTimerRef.current = setTimeout(() => {
        setDemoLimitReason('completed')
      }, 450)
    }
  }

  const handleCheckDownloadAllowed = () => {
    if (!isDemoMode) return true
    if (demoUsage.downloadCount >= DEMO_MAX_DOWNLOAD) {
      setDemoLimitReason('download')
      return false
    }
    return true
  }

  const handleDownloadCompleted = () => {
    if (!isDemoMode) return
    const nextUsage = incrementDemoUsage('download')
    setDemoUsage(nextUsage)
    scheduleDemoCompletionModal(nextUsage)
  }

  const loadFreshDataset = (dataset) => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current)
      autoSaveTimerRef.current = null
    }
    const initial = {
      ...dataset,
      rows: cloneRows(dataset.rows),
    }
    skipNextAutoSaveRef.current = false
    setCurrentSessionId(isDemoMode ? null : createSessionId())
    setSaveStatus(isDemoMode ? 'idle' : 'saving')
    setOriginalDataset({
      ...initial,
      rows: cloneRows(initial.rows),
    })
    setActiveDataset(initial)
    setDatasetVersion((prev) => prev + 1)
    setHasModifications(false)
    setAuditLogs([])
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
    setCleaningFeedback(null)
    setErrorKey(null)
    setWorkspaceTab('qc')
  }

  const handleResumeSession = (session) => {
    if (!session) return
    if (isSummaryOnlySession(session)) {
      setInitialHistorySummary(session)
      setIsHistoryModalOpen(true)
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
    setDashboardCharts(restoredCharts)
    setHasModifications(
      restoredLogs.length > 0 ||
        restoredRaw.rows.length !== restoredCurrent.rows.length,
    )
    setSaveStatus('saved')
    setCleaningFeedback(null)
    setErrorKey(null)
    setIsHistoryModalOpen(false)
  }

  const handleDeleteHistorySession = async (sessionId) => {
    try {
      await deleteSession(sessionId)
      setHistorySessions((prev) => prev.filter((item) => item.id !== sessionId))
      if (currentSessionId === sessionId) {
        setCurrentSessionId(createSessionId())
      }
    } catch {
      // Ignore IndexedDB error gracefully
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
      // Ignore IndexedDB error gracefully
    }
  }

  const handleSelectPreset = (presetId) => {
    const preset = sampleDatasets[presetId]
    if (!preset) return

    loadFreshDataset({
      id: preset.id,
      fileName: preset.fileName,
      sourceType: 'preset',
      format: 'CSV',
      sheetName: null,
      columns: preset.columns,
      rows: preset.rows,
    })
  }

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

      loadFreshDataset(result.dataset)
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
    setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
    setCleaningFeedback(null)
    setErrorKey(null)
    setWorkspaceTab('qc')
  }

  const handleAutoFix = () => {
    if (!activeDataset) return

    if (isDemoMode && demoUsage.autoFixCount >= DEMO_MAX_AUTOFIX) {
      setDemoLimitReason('autofix')
      return
    }

    try {
      const { cleanedRows, stats, changes } = autoFixDataset(activeDataset)

      if (stats.totalFixes > 0) {
        setActiveDataset({
          ...activeDataset,
          rows: cleanedRows,
        })
        setHasModifications(true)
        if (changes.length > 0) {
          setAuditLogs((prev) => [...changes, ...prev])
        }
        if (isDemoMode) {
          const nextUsage = incrementDemoUsage('autoFix')
          setDemoUsage(nextUsage)
          scheduleDemoCompletionModal(nextUsage)
        }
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

  const handleRestoreOriginal = () => {
    if (!originalDataset) return
    setActiveDataset({
      ...originalDataset,
      rows: cloneRows(originalDataset.rows),
    })
    setHasModifications(false)
    setAuditLogs([])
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

  const activePresetId =
    activeDataset?.sourceType === 'preset' ? activeDataset.id : null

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

  const persistCurrentSession = useCallback(async () => {
    if (
      isDemoMode ||
      !activeDataset ||
      !originalDataset ||
      !currentSessionId ||
      !qcReport
    ) {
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
    isDemoMode,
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

  // Debounced 2-second auto-save whenever data, audit logs, or charts change (disabled in Demo Mode)
  useEffect(() => {
    if (isDemoMode || !activeDataset || !currentSessionId) return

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
    isDemoMode,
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

  const hasActiveDataset = Boolean(activeDataset)
  const hasActiveDatasetRef = useRef(hasActiveDataset)
  useEffect(() => {
    hasActiveDatasetRef.current = hasActiveDataset
  }, [hasActiveDataset])

  // Auto-start full 10-step onboarding tour once for first-time users
  useEffect(() => {
    if (!authSession) return
    let isDone = false
    try {
      isDone = window.localStorage.getItem(ONBOARDING_STORAGE_KEY) === 'true'
    } catch {
      isDone = false
    }
    if (isDone) return

    const timer = setTimeout(() => {
      setTourState((prev) =>
        prev.isOpen ? prev : { isOpen: true, runKey: prev.runKey + 1 },
      )
    }, 380)

    return () => clearTimeout(timer)
  }, [authSession])

  const handleOpenTour = () => {
    setTourState((prev) => ({
      isOpen: true,
      runKey: prev.runKey + 1,
    }))
  }

  const handleCompleteTour = () => {
    try {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true')
    } catch {
      // Ignore storage errors
    }
    setTourState((prev) => ({ ...prev, isOpen: false }))
  }

  const handleTourStepEnter = useCallback((step) => {
    if (!step) return
    if (step.requiresDataset && !hasActiveDatasetRef.current) {
      const preset = sampleDatasets['ecommerce-sku']
      if (preset) {
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current)
          autoSaveTimerRef.current = null
        }
        const initial = {
          id: preset.id,
          fileName: preset.fileName,
          sourceType: 'preset',
          format: 'CSV',
          sheetName: null,
          columns: preset.columns,
          rows: cloneRows(preset.rows),
        }
        skipNextAutoSaveRef.current = false
        setCurrentSessionId(isDemoMode ? null : createSessionId())
        setSaveStatus(isDemoMode ? 'idle' : 'saving')
        setOriginalDataset({
          ...initial,
          rows: cloneRows(initial.rows),
        })
        setActiveDataset(initial)
        setDatasetVersion((prev) => prev + 1)
        setHasModifications(false)
        setAuditLogs([])
        setDashboardCharts(EMPTY_DASHBOARD_CHARTS)
        setCleaningFeedback(null)
        setErrorKey(null)
        hasActiveDatasetRef.current = true
      }
    }
    if (step.targetTab) {
      setWorkspaceTab(step.targetTab)
    }
  }, [isDemoMode])

  const allTourSteps = useMemo(() => {
    const stepCopy = t.onboarding.steps
    return [
      {
        id: 'upload',
        selector: '[data-tour="upload-area"]',
        title: stepCopy.upload.title,
        description: stepCopy.upload.description,
        requiresDataset: false,
      },
      {
        id: 'sampleDatasets',
        selector: '[data-tour="preset-sidebar"]',
        title: stepCopy.sampleDatasets.title,
        description: stepCopy.sampleDatasets.description,
        requiresDataset: false,
      },
      {
        id: 'healthScore',
        selector: '[data-tour="health-score"]',
        title: stepCopy.healthScore.title,
        description: stepCopy.healthScore.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'businessImpact',
        selector: '[data-tour="business-impact"]',
        title: stepCopy.businessImpact.title,
        description: stepCopy.businessImpact.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'autoFixExport',
        selector: '[data-tour="autofix-export"]',
        title: stepCopy.autoFixExport.title,
        description: stepCopy.autoFixExport.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'beforeAfter',
        selector: '[data-tour="before-after"]',
        title: stepCopy.beforeAfter.title,
        description: stepCopy.beforeAfter.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'auditTable',
        selector: '[data-tour="audit-table"]',
        title: stepCopy.auditTable.title,
        description: stepCopy.auditTable.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'auditTrail',
        selector: '[data-tour="audit-trail"]',
        title: stepCopy.auditTrail.title,
        description: stepCopy.auditTrail.description,
        requiresDataset: true,
        targetTab: 'qc',
      },
      {
        id: 'miniBi',
        selector: '[data-tour="mini-bi-area"]',
        title: stepCopy.miniBi.title,
        description: stepCopy.miniBi.description,
        requiresDataset: true,
        targetTab: 'bi',
      },
      {
        id: 'autoInsightAddChart',
        selector: '[data-tour="bi-auto-insight"], [data-tour="bi-add-chart"]',
        title: stepCopy.autoInsightAddChart.title,
        description: stepCopy.autoInsightAddChart.description,
        requiresDataset: true,
        targetTab: 'bi',
      },
      {
        id: 'history',
        selector: '[data-tour="sidebar-history"]',
        title: stepCopy.history.title,
        description: stepCopy.history.description,
        requiresDataset: false,
      },
    ]
  }, [t.onboarding.steps])

  const recentSessions = historySessions.slice(0, 3)

  if (!authSession) {
    return (
      <AuthPage
        isDark={isDark}
        lang={lang}
        t={t}
        onToggleTheme={handleToggleTheme}
        onSelectLang={handleSelectLang}
        onAuthSuccess={handleAuthSuccess}
        onStartDemo={handleStartDemoMode}
      />
    )
  }

  const displayProfileName =
    userProfile?.name ||
    (!authSession.isDemo ? authSession.name : '') ||
    ''

  return (
    <div className="grid min-h-dvh w-full max-w-full grid-cols-1 overflow-x-clip bg-[#F4F7FA] text-[#0F172A] transition-colors duration-200 dark:bg-[#090F1E] dark:text-[#F8FAFC] md:grid-cols-[280px_minmax(0,1fr)] lg:grid-cols-[292px_minmax(0,1fr)]">
      {/* Left Sidebar */}
      <aside
        aria-label={t.sidebarAriaLabel}
        className="flex min-w-0 flex-col border-b border-slate-200 bg-white text-slate-700 shadow-sm transition-colors duration-200 dark:border-slate-800/90 dark:bg-[#0B1120] dark:text-slate-300 dark:shadow-none md:sticky md:top-0 md:h-dvh md:overflow-y-auto md:overscroll-contain md:border-r md:border-b-0"
      >
        {/* Brand & Status */}
        <div className="border-b border-slate-200 px-4 py-5 transition-colors duration-200 dark:border-slate-800/90 sm:px-6 sm:py-6">
          <button
            type="button"
            onClick={handleResetData}
            aria-label={t.brandHomeAriaLabel}
            className="group flex w-full cursor-pointer items-center gap-3 rounded-xl px-1.5 py-1.5 text-left transition-colors duration-150 hover:bg-slate-100/80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:hover:bg-slate-800/70"
          >
            <DataCareLogo />
            <div className="min-w-0">
              <p className="font-heading text-lg font-bold tracking-tight text-slate-900 transition-colors duration-200 dark:text-white">
                Data
                <span className="text-[#0D9488] transition-colors group-hover:text-[#2563EB] dark:text-[#14B8A6] dark:group-hover:text-sky-400">
                  Care
                </span>
              </p>
              <p className="text-[11px] leading-snug text-slate-600 transition-colors duration-200 dark:text-slate-400">
                {t.brandSubtitle}
              </p>
            </div>
          </button>

          <div className="mt-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-teal-200/90 bg-teal-50/75 px-2.5 py-1 font-mono text-[11px] font-medium tracking-wide text-[#0F766E] transition-colors duration-200 dark:border-[#10B981]/30 dark:bg-[#10B981]/10 dark:text-[#34D399]">
              <span
                className="h-1.5 w-1.5 rounded-full bg-[#0D9488] dark:bg-[#10B981]"
                aria-hidden="true"
              />
              {t.statusBadge}
            </span>
          </div>

          {/* Local Profile Greeting & History Button Row */}
          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsProfileModalOpen(true)}
              aria-label={t.profile.editProfileAriaLabel}
              title={
                userProfile?.role
                  ? `${userProfile.name} · ${userProfile.role}`
                  : t.profile.editProfileAriaLabel
              }
              className="group flex min-w-0 flex-1 cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2 text-left transition-all duration-150 hover:border-[#0D9488]/60 hover:bg-teal-50/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-slate-800 dark:bg-slate-800/55 dark:hover:border-[#0D9488]/60 dark:hover:bg-slate-800"
            >
              <div className="flex min-w-0 items-center gap-2">
                {displayProfileName ? (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0D9488] to-[#2563EB] text-xs font-bold text-white shadow-xs"
                  >
                    {displayProfileName.charAt(0).toUpperCase()}
                  </span>
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-[#0D9488] ring-1 ring-slate-200 transition-colors group-hover:text-[#0F766E] dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700 dark:group-hover:text-teal-300"
                  >
                    <User className="h-3.5 w-3.5" />
                  </span>
                )}

                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-600 dark:text-slate-200">
                    {t.profile.greetingPrefix}{' '}
                    <span className="text-slate-900 dark:text-white">
                      {displayProfileName || t.profile.guestName}
                    </span>
                  </p>
                  {userProfile?.role ? (
                    <p className="truncate text-[11px] text-slate-600 dark:text-slate-400">
                      {userProfile.role}
                    </p>
                  ) : authSession.isDemo ? (
                    <p className="truncate text-[11px] font-medium text-[#2563EB] dark:text-sky-300">
                      {t.auth.demoBadge}
                    </p>
                  ) : (
                    !displayProfileName && (
                      <p className="truncate text-[11px] font-medium text-[#0D9488] group-hover:text-[#0F766E] dark:text-teal-400/90 dark:group-hover:text-teal-300">
                        {t.profile.setNameCta}
                      </p>
                    )
                  )}
                </div>
              </div>

              <Pencil
                className="h-3.5 w-3.5 shrink-0 text-slate-500 opacity-75 transition-all duration-150 group-hover:text-[#0D9488] group-hover:opacity-100 dark:text-slate-500 dark:opacity-60 dark:group-hover:text-teal-300"
                aria-hidden="true"
              />
            </button>

            {/* History Drawer Button */}
            <button
              type="button"
              data-tour="sidebar-history"
              onClick={() => {
                setInitialHistorySummary(null)
                setIsHistoryModalOpen(true)
              }}
              aria-label={t.history.openAriaLabel}
              title={t.history.openAriaLabel}
              className="relative inline-flex h-[46px] shrink-0 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-slate-700 transition-all duration-150 hover:border-[#0D9488]/60 hover:bg-teal-50/40 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-slate-800 dark:bg-slate-800/55 dark:text-slate-300 dark:hover:border-teal-500/55 dark:hover:bg-slate-800 dark:hover:text-white"
            >
              <History
                className="h-4 w-4 text-[#0D9488] dark:text-teal-400"
                aria-hidden="true"
              />
              <span className="text-[10px] leading-none font-semibold">
                {t.history.buttonLabel}
              </span>
              {!isDemoMode && historySessions.length > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#0D9488] px-1 font-mono text-[10px] font-semibold text-white tabular-nums ring-2 ring-white dark:ring-[#0B1120]">
                  {historySessions.length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Preset Menu */}
        <nav
          data-tour="preset-sidebar"
          aria-labelledby="preset-nav-heading"
          className="flex-1 px-4 py-5 sm:py-6"
        >
          <div className="mb-3 px-2">
            <div className="flex items-center justify-between gap-2">
              <h2
                id="preset-nav-heading"
                className="font-heading text-xs font-semibold tracking-wide text-slate-700 dark:text-slate-300"
              >
                {t.presetsHeading}
              </h2>
              <span className="font-mono text-[11px] font-semibold text-slate-500 dark:text-slate-400">
                {PRESET_DATASETS.length}
              </span>
            </div>
            <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
              {t.presetsSubtitle}
            </p>
          </div>

          <ul className="space-y-2">
            {PRESET_DATASETS.map(({ id, icon: Icon, iconClasses }) => {
              const presetCopy = t.presets[id]
              const isActive = activePresetId === id

              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => handleSelectPreset(id)}
                    aria-current={isActive ? 'true' : undefined}
                    className={`group flex w-full cursor-pointer items-start gap-3 rounded-xl border px-3 py-3 text-left transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] ${
                      isActive
                        ? 'border-[#0D9488] bg-teal-50/75 ring-1 ring-[#0D9488]/25 dark:border-[#0D9488]/80 dark:bg-[#0D9488]/15 dark:ring-[#0D9488]/30'
                        : 'border-slate-200 bg-slate-50 hover:border-[#0D9488]/50 hover:bg-teal-50/40 dark:border-transparent dark:bg-slate-800/45 dark:hover:border-slate-700/80 dark:hover:bg-slate-800/90'
                    }`}
                  >
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${iconClasses}`}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center justify-between gap-2">
                        <span
                          className={`font-heading block truncate text-sm font-semibold transition-colors ${
                            isActive
                              ? 'text-slate-900 dark:text-white'
                              : 'text-slate-800 group-hover:text-slate-900 dark:text-slate-100 dark:group-hover:text-white'
                          }`}
                        >
                          {presetCopy.label}
                        </span>
                        {isActive && (
                          <span className="shrink-0 rounded-md bg-[#0D9488]/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#0F766E] ring-1 ring-[#0D9488]/30 dark:bg-[#0D9488]/25 dark:text-teal-300 dark:ring-teal-400/30">
                            {t.activePresetBadge}
                          </span>
                        )}
                      </span>
                      <span
                        className={`mt-1 block whitespace-normal text-xs leading-snug ${
                          isActive
                            ? 'text-slate-700 dark:text-slate-300'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {presetCopy.description}
                      </span>
                    </span>
                    {!isActive && (
                      <ChevronRight
                        className="h-4 w-4 shrink-0 self-center text-slate-400 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#0D9488] dark:text-slate-500 dark:group-hover:text-teal-400"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                </li>
              )
            })}
          </ul>
        </nav>

        {/* Sidebar Footer */}
        <div className="mt-auto border-t border-slate-200 px-4 py-3.5 transition-colors duration-200 dark:border-slate-800/90 sm:px-6 sm:py-4">
          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
            <Lock
              className="h-3.5 w-3.5 shrink-0 text-[#0D9488] dark:text-teal-400"
              aria-hidden="true"
            />
            <span>{t.sidebarFooter}</span>
          </div>
        </div>
      </aside>

      {/* Main Right Canvas */}
      <main className="bg-datacare-glow flex min-w-0 flex-col bg-[#F4F7FA] px-3.5 py-5 transition-colors duration-200 dark:bg-[#090F1E] sm:px-8 sm:py-8 lg:px-10 lg:py-10 xl:px-14">
        <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-1 flex-col gap-5 sm:gap-7">
          {/* Top Bar with Auto-Save Status, Language & Theme Switches */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <p className="font-mono text-[11px] font-medium tracking-wide break-words text-[#0D9488] dark:text-teal-400 sm:text-xs">
                {t.workspaceEyebrow}
              </p>

              {!isDemoMode && activeDataset && saveStatus !== 'idle' && (
                <button
                  type="button"
                  onClick={handleManualSaveNow}
                  title={t.history.saveNowTitle}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                    saveStatus === 'saving'
                      ? 'border-amber-200 bg-amber-50/80 text-amber-800 dark:border-amber-500/30 dark:bg-amber-950/40 dark:text-amber-300'
                      : 'border-[#10B981]/30 bg-[#10B981]/10 text-[#047857] hover:bg-[#10B981]/15 dark:border-[#10B981]/30 dark:bg-[#10B981]/15 dark:text-[#34D399]'
                  }`}
                >
                  {saveStatus === 'saving' ? (
                    <>
                      <Loader2
                        className="h-3 w-3 animate-spin"
                        aria-hidden="true"
                      />
                      <span>{t.history.savingLabel}</span>
                    </>
                  ) : (
                    <>
                      <CloudCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t.history.autoSavedLabel}</span>
                    </>
                  )}
                </button>
              )}

              {!isDemoMode && activeDataset && saveStatus === 'saving' && (
                <button
                  type="button"
                  onClick={handleManualSaveNow}
                  title={t.history.saveNowTitle}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 shadow-xs transition-colors hover:border-[#0D9488]/50 hover:text-[#0D9488] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:border-[#06B6D4]/50 dark:hover:text-[#06B6D4]"
                >
                  <Save className="h-3 w-3" aria-hidden="true" />
                  <span>{t.history.saveNowButton}</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Onboarding Tour Reopen Button (?) */}
              <button
                type="button"
                onClick={handleOpenTour}
                aria-label={t.onboarding.triggerAriaLabel}
                title={t.onboarding.triggerTooltip}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/95 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-[#0D9488]/50 hover:bg-teal-50/50 hover:text-[#0D9488] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/12 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:border-teal-400/50 dark:hover:bg-slate-800 dark:hover:text-teal-300 sm:px-3"
              >
                <HelpCircle
                  className="h-4 w-4 text-[#0D9488] dark:text-teal-400"
                  aria-hidden="true"
                />
                <span className="hidden sm:inline">
                  {t.onboarding.triggerLabel}
                </span>
              </button>

              {/* Language Switcher */}
              <div
                role="group"
                aria-label={t.languageSwitcherLabel}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200/95 bg-white p-1 shadow-xs transition-colors duration-150 dark:border-white/12 dark:bg-[#1E293B]"
              >
                <Globe
                  className="mr-0.5 ml-1.5 h-3.5 w-3.5 text-slate-500 dark:text-slate-400"
                  aria-hidden="true"
                />
                <button
                  type="button"
                  onClick={() => handleSelectLang('id')}
                  aria-pressed={lang === 'id'}
                  className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                    lang === 'id'
                      ? 'bg-[#0D9488] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  ID
                </button>
                <span
                  aria-hidden="true"
                  className="text-xs text-slate-300 dark:text-slate-600"
                >
                  |
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectLang('en')}
                  aria-pressed={lang === 'en'}
                  className={`cursor-pointer rounded-lg px-2 py-1 font-mono text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] ${
                    lang === 'en'
                      ? 'bg-[#0D9488] text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F172A] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-[#F8FAFC]'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Theme Switcher */}
              <button
                type="button"
                onClick={handleToggleTheme}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/95 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-[#0D9488]/50 hover:bg-slate-50 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/12 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:border-teal-400/50 dark:hover:bg-slate-800 sm:gap-2 sm:px-3.5"
              >
                {isDark ? (
                  <>
                    <Sun
                      className="h-4 w-4 text-amber-400"
                      aria-hidden="true"
                    />
                    <span>{t.themeToLight}</span>
                  </>
                ) : (
                  <>
                    <Moon
                      className="h-4 w-4 text-[#0D9488]"
                      aria-hidden="true"
                    />
                    <span>{t.themeToDark}</span>
                  </>
                )}
              </button>

              {/* Logout Button */}
              <button
                type="button"
                onClick={handleLogout}
                aria-label={t.auth.logoutAriaLabel}
                title={t.auth.logoutAriaLabel}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/95 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-all duration-150 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:border-white/12 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:hover:border-rose-500/50 dark:hover:bg-rose-950/50 dark:hover:text-rose-300 sm:px-3"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.auth.logoutButton}</span>
              </button>
            </div>
          </div>

          {/* Mode Demo Quota Indicator Banner (Soft Teal/Blue in Light, Subtle Slate in Dark) */}
          {isDemoMode && (
            <div
              role="status"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-teal-200/90 bg-gradient-to-r from-teal-50/95 via-sky-50/90 to-white px-4 py-2.5 shadow-sm shadow-slate-900/[0.03] dark:border-white/12 dark:from-[#1E293B] dark:via-[#1E293B]/95 dark:to-[#1E293B]"
            >
              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0D9488] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  <Sparkles className="h-3 w-3" aria-hidden="true" />
                  <span>{t.auth.demo.bannerBadge}</span>
                </span>
                <span className="font-mono text-xs font-medium text-slate-700 tabular-nums dark:text-slate-200">
                  {t.auth.demo.bannerQuota
                    .replace(
                      '{autoFix}',
                      String(
                        Math.max(0, DEMO_MAX_AUTOFIX - demoUsage.autoFixCount),
                      ),
                    )
                    .replace(
                      '{download}',
                      String(
                        Math.max(
                          0,
                          DEMO_MAX_DOWNLOAD - demoUsage.downloadCount,
                        ),
                      ),
                    )}
                </span>
              </div>

              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-all hover:from-[#0F766E] hover:to-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <span>{t.auth.demo.bannerCta}</span>
              </button>
            </div>
          )}

          {activeDataset && qcReport ? (
            <DataPreviewTable
              key={`${datasetVersion}:${activeDataset.sourceType}:${activeDataset.id ?? activeDataset.fileName}`}
              dataset={activeDataset}
              qcReport={qcReport}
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
              onChangeHeaderRow={handleChangeHeaderRow}
              onAddChart={handleAddChart}
              onUpdateChart={handleUpdateChart}
              onDeleteChart={handleDeleteChart}
              onSaveChartTitle={handleSaveChartTitle}
              onResetCharts={handleResetCharts}
              onCheckDownloadAllowed={handleCheckDownloadAllowed}
              onDownloadCompleted={handleDownloadCompleted}
              onNotifyToast={pushToast}
              activeTab={workspaceTab}
              onTabChange={setWorkspaceTab}
            />
          ) : (
            <div className="my-auto flex min-w-0 flex-col gap-6 sm:gap-8">
              {/* Welcome Header */}
              <header className="space-y-2">
                <h1 className="font-heading text-2xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] sm:text-3xl">
                  {t.welcomeTitle}
                </h1>
                <p className="max-w-2xl text-sm text-pretty text-slate-700 dark:text-slate-300 sm:text-base">
                  {t.welcomeDescription}
                </p>
              </header>

              {/* Asymmetric 7:5 Bento Grid */}
              <div className="grid min-w-0 grid-cols-1 gap-5 sm:gap-6 lg:grid-cols-12">
                {/* Left Bento Card: Compact CSV / Excel Upload (7 cols) */}
                <section
                  data-tour="upload-area"
                  aria-labelledby="upload-card-heading"
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/95 bg-white p-5 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 lg:col-span-7 sm:p-7"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h2
                          id="upload-card-heading"
                          className="font-heading text-base font-bold text-slate-900 dark:text-slate-100"
                        >
                          {t.uploadTitle}
                        </h2>
                        <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                          {t.uploadSubtitle}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          .csv
                        </span>
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          .xlsx
                        </span>
                        <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
                          .xls
                        </span>
                      </div>
                    </div>

                    {/* Hidden File Input */}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={handleFileInputChange}
                      className="sr-only"
                      aria-label={t.selectFileButton}
                    />

                    {/* Compact Drag-and-Drop Zone */}
                    <div
                      onDragEnter={handleDragEnter}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      onDrop={handleDrop}
                      className={`mt-5 flex flex-col items-center justify-center rounded-xl border border-dashed px-5 py-9 text-center transition-colors duration-200 ${
                        isDragging
                          ? 'border-[#0D9488] bg-teal-50/70 dark:border-teal-400 dark:bg-teal-950/50'
                          : 'border-slate-300 bg-slate-50 hover:border-[#0D9488]/70 hover:bg-teal-50/35 dark:border-white/15 dark:bg-[#0F172A]/85 dark:hover:border-teal-400/70 dark:hover:bg-teal-950/35'
                      }`}
                    >
                      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
                        <UploadCloud className="h-6 w-6" aria-hidden="true" />
                      </div>

                      <p className="font-heading mt-4 text-base font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {isDragging ? t.dropActivePrompt : t.dropTitle}
                      </p>
                      <p className="mt-1 max-w-sm text-xs text-pretty text-slate-600 dark:text-slate-300">
                        {t.dropDescription}
                      </p>

                      <div className="mt-5">
                        <button
                          type="button"
                          disabled={isLoadingFile}
                          onClick={() => fileInputRef.current?.click()}
                          className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-200 hover:-translate-y-0.5 hover:from-[#0F766E] hover:to-[#1D4ED8] hover:shadow-md hover:shadow-[#0D9488]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-wait disabled:opacity-70"
                        >
                          <FileSpreadsheet
                            className="h-4 w-4"
                            aria-hidden="true"
                          />
                          {isLoadingFile ? t.loadingFile : t.selectFileButton}
                        </button>
                      </div>
                    </div>

                    {errorKey && (
                      <div
                        role="alert"
                        className="mt-4 flex items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-200"
                      >
                        <div className="flex items-start gap-2">
                          <AlertCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                            aria-hidden="true"
                          />
                          <span>{t.errors[errorKey]}</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setErrorKey(null)}
                          aria-label={t.dismissErrorLabel}
                          className="cursor-pointer rounded-md p-0.5 text-rose-600 transition-colors hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                    {/* Compact Data Format Guide Info Box */}
                    <div
                      aria-labelledby="format-guide-heading"
                      className="mt-4 rounded-xl border border-slate-200/95 bg-slate-50 px-4 py-3.5 text-xs transition-colors duration-200 dark:border-white/10 dark:bg-[#0F172A]/85"
                    >
                      <div className="flex items-center gap-2">
                        <Info
                          className="h-3.5 w-3.5 shrink-0 text-[#0D9488] dark:text-teal-400"
                          aria-hidden="true"
                        />
                        <h3
                          id="format-guide-heading"
                          className="font-heading text-xs font-semibold text-[#0F172A] dark:text-slate-100"
                        >
                          {t.formatGuide.title}
                        </h3>
                      </div>

                      <ul className="mt-2 space-y-1.5 pl-0.5 text-[11.5px] leading-relaxed text-slate-700 dark:text-slate-300">
                        {t.formatGuide.items.map((item) => (
                          <li key={item.label} className="flex items-start gap-2">
                            <span
                              aria-hidden="true"
                              className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-slate-500 dark:bg-slate-400"
                            />
                            <span className="text-pretty">
                              <strong className="font-semibold text-[#0F172A] dark:text-slate-100">
                                {item.label}:
                              </strong>{' '}
                              {item.text}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Compact Spec Strip */}
                  <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-4 text-xs text-slate-600 dark:border-white/10 dark:text-slate-300">
                    <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300">
                      {t.specEncoding}
                    </span>
                    <span className="font-medium text-[#0D9488] dark:text-teal-400">
                      {t.privacyNote}
                    </span>
                  </div>
                </section>

                {/* Right Bento Card: QC Capabilities Info Panel (5 cols) */}
                <section
                  aria-labelledby="qc-info-heading"
                  className="flex flex-col rounded-2xl border border-slate-200/95 border-t-2 border-t-[#0D9488] bg-gradient-to-b from-[#0D9488]/[0.05] via-white to-white p-5 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:border-t-teal-400 dark:from-[#0D9488]/12 dark:via-[#1E293B] dark:to-[#1E293B] dark:shadow-md dark:shadow-black/25 lg:col-span-5 sm:p-6"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2
                      id="qc-info-heading"
                      className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                    >
                      {t.qcInfoTitle}
                    </h2>
                    <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
                      {t.qcModuleBadge}
                    </span>
                  </div>

                  <ul className="mt-5 space-y-4">
                    {QC_CAPABILITIES.map(({ id, icon: Icon }) => {
                      const capabilityCopy = t.qcCapabilities[id]
                      return (
                        <li key={id} className="flex items-start gap-3">
                          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <p className="font-heading text-sm font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                              {capabilityCopy.title}
                            </p>
                            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                              {capabilityCopy.detail}
                            </p>
                          </div>
                        </li>
                      )
                    })}
                  </ul>
                </section>
              </div>

              {/* Landing Page Section: Resume Recent Work (Max 3 Sessions, Hidden in Demo Mode) */}
              {!isDemoMode && recentSessions.length > 0 && (
                <section
                  aria-labelledby="recent-work-heading"
                  className="rounded-2xl border border-slate-200/95 bg-white p-5 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:p-6"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
                        <History className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div>
                        <h2
                          id="recent-work-heading"
                          className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
                        >
                          {t.history.recentHeading}
                        </h2>
                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {t.history.recentSubtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setInitialHistorySummary(null)
                        setIsHistoryModalOpen(true)
                      }}
                      className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:border-[#0D9488]/50 hover:bg-teal-50 hover:text-[#0D9488] dark:border-slate-700 dark:bg-[#0F172A]/70 dark:text-[#F8FAFC] dark:hover:border-teal-400/50 dark:hover:text-teal-300"
                    >
                      <span>
                        {t.history.viewAllButton.replace(
                          '{count}',
                          String(historySessions.length),
                        )}
                      </span>
                      <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-3">
                    {recentSessions.map((session) => {
                      const remainingDays = getRemainingRetentionDays(
                        session.savedAt,
                      )
                      const summaryOnly = isSummaryOnlySession(session)
                      const label =
                        session.sourceType === 'preset' && session.presetId
                          ? (t.presets[session.presetId]?.label ??
                            session.fileName)
                          : session.fileName

                      return (
                        <article
                          key={session.id}
                          className="flex flex-col justify-between rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 transition-all duration-150 hover:border-[#0D9488]/50 hover:bg-white dark:border-slate-700 dark:bg-[#0F172A]/60 dark:hover:border-teal-400/50 dark:hover:bg-[#0F172A]"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex min-w-0 items-center gap-2">
                                {session.sourceType === 'preset' ? (
                                  <Database
                                    className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-teal-400"
                                    aria-hidden="true"
                                  />
                                ) : (
                                  <FileSpreadsheet
                                    className="h-4 w-4 shrink-0 text-[#0D9488] dark:text-teal-400"
                                    aria-hidden="true"
                                  />
                                )}
                                <p className="font-heading truncate text-sm font-bold text-[#0F172A] dark:text-[#F8FAFC]">
                                  {label}
                                </p>
                              </div>

                              <span
                                className={`shrink-0 rounded-md px-2 py-0.5 font-mono text-xs font-semibold tabular-nums ${getScoreBadgeClass(session.healthScore)}`}
                              >
                                {session.healthScore}%
                              </span>
                            </div>

                            <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-300">
                              <Clock
                                className="h-3 w-3 shrink-0"
                                aria-hidden="true"
                              />
                              <span>
                                {formatRecentDate(session.savedAt, lang)}
                              </span>
                            </p>

                            <div className="mt-2.5 flex flex-wrap items-center gap-1.5 font-mono text-[11px]">
                              <span className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-slate-700 tabular-nums dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-300">
                                <Rows3
                                  className="h-3 w-3 text-[#0D9488] dark:text-teal-400"
                                  aria-hidden="true"
                                />
                                {t.history.rowsCount.replace(
                                  '{count}',
                                  (session.rowCount ?? 0).toLocaleString(),
                                )}
                              </span>
                              <span className="rounded-md border border-[#E2E8F0] bg-white px-2 py-0.5 text-slate-600 tabular-nums dark:border-slate-700 dark:bg-[#1E293B] dark:text-slate-400">
                                {t.history.remainingDays.replace(
                                  '{days}',
                                  String(remainingDays),
                                )}
                              </span>
                              {summaryOnly && (
                                <span className="rounded-md bg-amber-50 px-2 py-0.5 font-semibold text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25">
                                  {t.history.summaryOnlyBadge}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#E2E8F0] pt-3 dark:border-slate-700">
                            <button
                              type="button"
                              onClick={() => handleResumeSession(session)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[#0D9488] px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-[#0F766E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
                            >
                              <span>
                                {summaryOnly
                                  ? t.history.viewSummaryButton
                                  : t.history.openButton}
                              </span>
                              <ArrowUpRight
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                handleDeleteHistorySession(session.id)
                              }
                              aria-label={t.history.deleteAriaLabel}
                              title={t.history.deleteAriaLabel}
                              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-500 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </button>
                          </div>
                        </article>
                      )
                    })}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      </main>

      {isProfileModalOpen && (
        <ProfileModal
          profile={
            userProfile ??
            (displayProfileName ? { name: displayProfileName, role: '' } : null)
          }
          sessionEmail={authSession.email}
          isDemoSession={Boolean(authSession.isDemo)}
          copy={t.profile}
          onClose={() => setIsProfileModalOpen(false)}
          onSave={handleSaveProfile}
          onReset={handleResetProfile}
          onLogout={handleLogout}
        />
      )}

      {isHistoryModalOpen && (
        <HistoryModal
          key={initialHistorySummary?.id ?? 'list'}
          sessions={historySessions}
          activeSessionId={currentSessionId}
          initialSummarySession={initialHistorySummary}
          isDemoMode={isDemoMode}
          lang={lang}
          t={t}
          onClose={() => {
            setIsHistoryModalOpen(false)
            setInitialHistorySummary(null)
          }}
          onResumeSession={handleResumeSession}
          onDeleteSession={handleDeleteHistorySession}
          onClearAllSessions={handleClearAllHistory}
          onGoToAuth={handleLogout}
        />
      )}

      {demoLimitReason && (
        <DemoLimitModal
          reason={demoLimitReason}
          demoUsage={demoUsage}
          copy={t.auth.demo}
          onClose={() => setDemoLimitReason(null)}
          onGoToAuth={handleLogout}
        />
      )}

      <ToastContainer
        toasts={toasts}
        dismissLabel={t.dismissErrorLabel}
        onDismiss={dismissToast}
      />

      {tourState.isOpen && (
        <OnboardingTour
          key={tourState.runKey}
          steps={allTourSteps}
          copy={t.onboarding}
          onStepEnter={handleTourStepEnter}
          onFinish={handleCompleteTour}
          onSkip={handleCompleteTour}
        />
      )}
    </div>
  )
}

export default App
