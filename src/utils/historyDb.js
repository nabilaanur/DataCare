const DB_NAME = 'datacare_history_db'
const DB_VERSION = 1
const STORE_NAME = 'sessions'

export const SESSION_RETENTION_DAYS = 30
export const SESSION_RETENTION_MS =
  SESSION_RETENTION_DAYS * 24 * 60 * 60 * 1000
export const MAX_SAVED_SESSIONS = 10

function isIndexedDbSupported() {
  return typeof window !== 'undefined' && 'indexedDB' in window
}

function openHistoryDb() {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbSupported()) {
      reject(new Error('IndexedDB is not supported in this environment.'))
      return
    }

    const request = window.indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' })
        store.createIndex('savedAt', 'savedAt', { unique: false })
      }
    }

    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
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

/**
 * Splits sessions into:
 * - `kept`: newest non-expired sessions up to MAX_SAVED_SESSIONS (10)
 * - `toDelete`: sessions older than 30 days or exceeding the 10-session cap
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

/**
 * Deletes sessions older than 30 days (and any overflow beyond 10 sessions)
 * from IndexedDB and returns the remaining sessions sorted newest-first.
 */
export async function cleanupExpiredSessions() {
  if (!isIndexedDbSupported()) return []

  try {
    const db = await openHistoryDb()
    const now = Date.now()

    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite')
      const store = tx.objectStore(STORE_NAME)
      const getAllReq = store.getAll()
      let keptSessions = []

      getAllReq.onsuccess = () => {
        const all = Array.isArray(getAllReq.result) ? getAllReq.result : []
        const { kept, toDelete } = partitionSessionsByRetention(all, now)
        keptSessions = kept
        toDelete.forEach((id) => store.delete(id))
      }

      getAllReq.onerror = () => reject(getAllReq.error)

      tx.oncomplete = () => resolve(keptSessions)
      tx.onerror = () => reject(tx.error)
    })
  } catch {
    return []
  }
}

export async function listSessions() {
  return cleanupExpiredSessions()
}

/**
 * Saves a session and automatically trims expired (> 30 days) or oldest
 * overflow sessions so IndexedDB always retains at most 10 newest sessions.
 */
export async function saveSession(session) {
  if (!isIndexedDbSupported() || !session?.id) return null

  const db = await openHistoryDb()
  const now = Date.now()
  const record = {
    ...session,
    savedAt: session.savedAt ?? now,
  }

  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    const store = tx.objectStore(STORE_NAME)

    store.put(record)
    const getAllReq = store.getAll()

    getAllReq.onsuccess = () => {
      const all = Array.isArray(getAllReq.result) ? getAllReq.result : []
      const { toDelete } = partitionSessionsByRetention(all, now)
      toDelete.forEach((id) => store.delete(id))
    }

    getAllReq.onerror = () => reject(getAllReq.error)
    tx.oncomplete = () => resolve(record)
    tx.onerror = () => reject(tx.error)
  })
}

export async function deleteSession(id) {
  if (!isIndexedDbSupported() || !id) return false

  const db = await openHistoryDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).delete(id)

    tx.oncomplete = () => resolve(true)
    tx.onerror = () => reject(tx.error)
  })
}

export async function clearAllSessions() {
  if (!isIndexedDbSupported()) return false

  const db = await openHistoryDb()
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite')
    tx.objectStore(STORE_NAME).clear()

    tx.oncomplete = () => resolve(true)
    tx.onerror = () => reject(tx.error)
  })
}
