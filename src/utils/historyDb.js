const HISTORY_STORAGE_KEY = 'datacare_workspace_history'

export const SESSION_RETENTION_DAYS = 30
export const SESSION_RETENTION_MS =
  SESSION_RETENTION_DAYS * 24 * 60 * 60 * 1000
export const MAX_SAVED_SESSIONS = 15
export const SUMMARY_ONLY_ROW_THRESHOLD = 1000
const MAX_FULL_SESSION_JSON_BYTES = 400_000 // ~400 KB ceiling for full table storage
const MAX_SAMPLE_AUDIT_LOGS = 15

function isLocalStorageSupported() {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage)
  } catch {
    return false
  }
}

function isQuotaExceededError(error) {
  if (!error) return false
  return (
    error.name === 'QuotaExceededError' ||
    error.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    error.code === 22 ||
    error.code === 1014 ||
    /quota/i.test(String(error.message ?? ''))
  )
}

export function isSessionExpired(savedAt, now = Date.now()) {
  if (typeof savedAt !== 'number' || Number.isNaN(savedAt)) return true
  return now - savedAt > SESSION_RETENTION_MS
}

export function getRemainingRetentionDays(savedAt, now = Date.now()) {
  if (typeof savedAt !== 'number' || Number.isNaN(savedAt)) return 0
  const msLeft = savedAt + SESSION_RETENTION_MS - now
  if (msLeft <= 0) return 0
  return Math.min(
    SESSION_RETENTION_DAYS,
    Math.max(1, Math.ceil(msLeft / (24 * 60 * 60 * 1000))),
  )
}

export function createSessionId() {
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

export function isSummaryOnlySession(session) {
  return Boolean(
    session &&
      (session.storageMode === 'summary' ||
        !session.currentData ||
        !Array.isArray(session.currentData.rows)),
  )
}

function buildAuditSummary(session) {
  if (session.auditSummary && typeof session.auditSummary === 'object') {
    return session.auditSummary
  }
  const logs = Array.isArray(session.auditLogs) ? session.auditLogs : []
  const autoFixCount = logs.filter((entry) => entry.source === 'auto-fix').length
  const manualCount = logs.length - autoFixCount
  return {
    totalChanges: logs.length,
    autoFixCount,
    manualCount,
    sampleChanges: logs.slice(0, MAX_SAMPLE_AUDIT_LOGS),
  }
}

/**
 * Strips all raw/current table rows and `rawMatrix`, keeping only lightweight
 * audit metadata (Before vs After scores, row/column counts, issues resolved,
 * and a compact QC Audit Trail summary).
 */
export function toSummaryOnlySession(session) {
  const auditSummary = buildAuditSummary(session)
  const beforeSummary = session.beforeSummary ?? {
    healthScore: session.healthScore ?? 0,
    totalRows: session.rowCount ?? 0,
    totalIssues: 0,
    errorCellCount: 0,
    warningCellCount: 0,
  }
  const afterSummary = session.afterSummary ?? {
    healthScore: session.healthScore ?? 0,
    totalRows: session.rowCount ?? 0,
    totalIssues: 0,
    errorCellCount: 0,
    warningCellCount: 0,
  }
  const issuesResolved =
    typeof session.issuesResolved === 'number'
      ? session.issuesResolved
      : Math.max(
          0,
          (beforeSummary.totalIssues ?? 0) - (afterSummary.totalIssues ?? 0),
        )

  return {
    id: session.id,
    storageMode: 'summary',
    fileName: session.fileName,
    presetId: session.presetId ?? null,
    sourceType: session.sourceType ?? 'upload',
    format: session.format ?? 'CSV',
    sheetName: session.sheetName ?? null,
    savedAt: session.savedAt ?? Date.now(),
    rowCount: session.rowCount ?? afterSummary.totalRows ?? 0,
    columnCount:
      session.columnCount ??
      session.currentData?.columns?.length ??
      session.rawData?.columns?.length ??
      0,
    healthScore: session.healthScore ?? afterSummary.healthScore ?? 0,
    beforeSummary,
    afterSummary,
    issuesResolved,
    auditSummary,
    rawData: null,
    currentData: null,
    rawMatrix: null,
    headerRowIndex:
      typeof session.headerRowIndex === 'number' ? session.headerRowIndex : 0,
    auditLogs: [],
    dashboardCharts: session.dashboardCharts ?? {
      defaultOverrides: {},
      customCharts: [],
    },
  }
}

function estimateJsonBytes(value) {
  try {
    return JSON.stringify(value).length * 2
  } catch {
    return Infinity
  }
}

/**
 * Prepares a session record:
 * - Datasets > 1,000 rows (or exceeding safe JSON size) are stored in Summary-Only Mode
 *   without raw/current rows or `rawMatrix`.
 * - Smaller datasets (<= 1,000 rows and compact JSON) are saved in Full Mode so users
 *   can reopen and continue editing the table seamlessly.
 */
export function prepareSessionForStorage(session) {
  const now = Date.now()
  const rowCount =
    session.rowCount ?? session.currentData?.rows?.length ?? 0
  const columnCount =
    session.columnCount ??
    session.currentData?.columns?.length ??
    session.rawData?.columns?.length ??
    0
  const auditSummary = buildAuditSummary(session)

  const normalizedBase = {
    ...session,
    savedAt: session.savedAt ?? now,
    rowCount,
    columnCount,
    auditSummary,
  }

  if (rowCount > SUMMARY_ONLY_ROW_THRESHOLD) {
    return {
      record: toSummaryOnlySession(normalizedBase),
      autoSummarized: true,
    }
  }

  // First try keeping rawMatrix if small enough
  const fullWithMatrix = {
    ...normalizedBase,
    storageMode: 'full',
  }
  if (estimateJsonBytes(fullWithMatrix) <= MAX_FULL_SESSION_JSON_BYTES) {
    return { record: fullWithMatrix, autoSummarized: false }
  }

  // Drop rawMatrix first if that keeps full table within safe budget
  const fullWithoutMatrix = {
    ...fullWithMatrix,
    rawMatrix: null,
  }
  if (estimateJsonBytes(fullWithoutMatrix) <= MAX_FULL_SESSION_JSON_BYTES) {
    return { record: fullWithoutMatrix, autoSummarized: false }
  }

  // Fallback to summary-only mode if JSON payload is still too large
  return {
    record: toSummaryOnlySession(normalizedBase),
    autoSummarized: true,
  }
}

/**
 * Splits sessions into:
 * - `kept`: newest non-expired sessions up to MAX_SAVED_SESSIONS (15)
 * - `toDelete`: sessions older than 30 days or exceeding the 15-session cap
 */
export function partitionSessionsByRetention(
  allSessions,
  now = Date.now(),
  maxCount = MAX_SAVED_SESSIONS,
) {
  const valid = []
  const toDelete = []

  allSessions.forEach((session) => {
    if (!session?.id || isSessionExpired(session.savedAt, now)) {
      if (session?.id) {
        toDelete.push(session.id)
      }
    } else {
      valid.push(session)
    }
  })

  valid.sort((a, b) => (b.savedAt ?? 0) - (a.savedAt ?? 0))

  const kept = valid.slice(0, maxCount)
  const overflow = valid.slice(maxCount)
  overflow.forEach((session) => {
    toDelete.push(session.id)
  })

  return { kept, toDelete }
}

function readRawHistoryArray() {
  if (!isLocalStorageSupported()) return []
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeRawHistoryArray(sessions) {
  window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions))
}

/**
 * Cleans up expired (> 30 days) and overflow (> 15) sessions from localStorage
 * and returns the remaining sessions sorted newest-first.
 */
export async function cleanupExpiredSessions() {
  if (!isLocalStorageSupported()) return []

  const all = readRawHistoryArray()
  const { kept, toDelete } = partitionSessionsByRetention(all, Date.now())

  if (toDelete.length > 0) {
    try {
      writeRawHistoryArray(kept)
    } catch {
      // Ignore write errors during passive cleanup
    }
  }

  return kept
}

export async function listSessions() {
  return cleanupExpiredSessions()
}

/**
 * Saves a session to localStorage with:
 * - Automatic Summary-Only mode for datasets > 1,000 rows or large JSON payloads
 * - 30-day retention & 15-session cap
 * - Safe try/catch with automatic QuotaExceededError eviction & summary downgrade
 *
 * Returns `{ session, sessions, quotaRecovered, downgradedToSummary, failed }`.
 */
export async function saveSession(session) {
  if (!isLocalStorageSupported() || !session?.id) {
    return {
      session: null,
      sessions: [],
      quotaRecovered: false,
      downgradedToSummary: false,
      failed: true,
    }
  }

  const now = Date.now()
  const { record: initialRecord } = prepareSessionForStorage({
    ...session,
    savedAt: session.savedAt ?? now,
  })

  const existing = readRawHistoryArray().filter((item) => item?.id !== initialRecord.id)
  const { kept: initialList } = partitionSessionsByRetention(
    [initialRecord, ...existing],
    now,
    MAX_SAVED_SESSIONS,
  )

  // Attempt 1: Normal save
  try {
    writeRawHistoryArray(initialList)
    return {
      session: initialRecord,
      sessions: initialList,
      quotaRecovered: false,
      downgradedToSummary: false,
      failed: false,
    }
  } catch (firstError) {
    if (!isQuotaExceededError(firstError)) {
      return {
        session: null,
        sessions: existing,
        quotaRecovered: false,
        downgradedToSummary: false,
        failed: true,
      }
    }
  }

  // Attempt 2: QuotaExceededError -> evict oldest 1-2 sessions repeatedly and retry
  let candidateList = [...initialList]
  while (candidateList.length > 1) {
    const evictCount = candidateList.length > 2 ? 2 : 1
    candidateList = candidateList.slice(0, candidateList.length - evictCount)
    try {
      writeRawHistoryArray(candidateList)
      return {
        session: initialRecord,
        sessions: candidateList,
        quotaRecovered: true,
        downgradedToSummary: false,
        failed: false,
      }
    } catch (retryError) {
      if (!isQuotaExceededError(retryError)) {
        break
      }
    }
  }

  // Attempt 3: Still over quota -> downgrade incoming session to Summary-Only Mode
  const summaryRecord = toSummaryOnlySession(initialRecord)
  let summaryList = [
    summaryRecord,
    ...existing.map((item) =>
      isSummaryOnlySession(item) ? item : toSummaryOnlySession(item),
    ),
  ].slice(0, MAX_SAVED_SESSIONS)

  while (summaryList.length >= 1) {
    try {
      writeRawHistoryArray(summaryList)
      return {
        session: summaryRecord,
        sessions: summaryList,
        quotaRecovered: true,
        downgradedToSummary: true,
        failed: false,
      }
    } catch {
      if (summaryList.length === 1) break
      summaryList = summaryList.slice(0, summaryList.length - 1)
    }
  }

  return {
    session: null,
    sessions: existing,
    quotaRecovered: false,
    downgradedToSummary: false,
    failed: true,
  }
}

export async function deleteSession(id) {
  if (!isLocalStorageSupported() || !id) return false
  try {
    const remaining = readRawHistoryArray().filter((item) => item?.id !== id)
    writeRawHistoryArray(remaining)
    return true
  } catch {
    return false
  }
}

export async function clearAllSessions() {
  if (!isLocalStorageSupported()) return false
  try {
    window.localStorage.removeItem(HISTORY_STORAGE_KEY)
    return true
  } catch {
    return false
  }
}
