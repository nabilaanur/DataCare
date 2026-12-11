export const USERS_STORAGE_KEY = 'datacare_users'
export const SESSION_STORAGE_KEY = 'datacare_current_session'
export const DEMO_USAGE_STORAGE_KEY = 'datacare_demo_usage'

export const DEMO_MAX_AUTOFIX = 1
export const DEMO_MAX_DOWNLOAD = 1

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function simpleClientHash(password) {
  let hash = 2166136261
  for (let i = 0; i < password.length; i += 1) {
    hash ^= password.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return `dc_${(hash >>> 0).toString(16).padStart(8, '0')}_${password.length}`
}

export function readStoredUsers() {
  try {
    const raw = localStorage.getItem(USERS_STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function writeStoredUsers(users) {
  try {
    localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users))
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function readCurrentSession() {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object' || !parsed.id) return null
    return parsed
  } catch {
    return null
  }
}

function writeCurrentSession(session) {
  try {
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Ignore storage errors gracefully
  }
}

export function registerLocalUser({ name, email, password }) {
  const trimmedName = String(name ?? '').trim()
  const normalizedEmail = String(email ?? '').trim().toLowerCase()
  const rawPassword = String(password ?? '')

  if (!trimmedName) {
    return { errorKey: 'nameRequired' }
  }
  if (!EMAIL_REGEX.test(normalizedEmail)) {
    return { errorKey: 'invalidEmail' }
  }
  if (rawPassword.length < 6) {
    return { errorKey: 'passwordTooShort' }
  }

  const users = readStoredUsers()
  const exists = users.some(
    (user) => String(user.email ?? '').toLowerCase() === normalizedEmail,
  )
  if (exists) {
    return { errorKey: 'emailAlreadyExists' }
  }

  const newUser = {
    id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: trimmedName,
    email: normalizedEmail,
    passwordHash: simpleClientHash(rawPassword),
    createdAt: Date.now(),
  }

  writeStoredUsers([...users, newUser])

  const session = {
    id: newUser.id,
    name: newUser.name,
    email: newUser.email,
    isDemo: false,
    loggedInAt: Date.now(),
  }
  writeCurrentSession(session)

  return { session }
}

export function loginLocalUser({ email, password }) {
  const normalizedEmail = String(email ?? '').trim().toLowerCase()
  const rawPassword = String(password ?? '')

  if (!EMAIL_REGEX.test(normalizedEmail) || !rawPassword) {
    return { errorKey: 'invalidCredentials' }
  }

  const users = readStoredUsers()
  const matched = users.find(
    (user) =>
      String(user.email ?? '').toLowerCase() === normalizedEmail &&
      user.passwordHash === simpleClientHash(rawPassword),
  )

  if (!matched) {
    return { errorKey: 'invalidCredentials' }
  }

  const session = {
    id: matched.id,
    name: matched.name,
    email: matched.email,
    isDemo: false,
    loggedInAt: Date.now(),
  }
  writeCurrentSession(session)

  return { session }
}

export function startDemoSession(existingProfileName = '') {
  const session = {
    id: 'demo-session',
    name: existingProfileName || 'Guest',
    email: 'demo@datacare.local',
    isDemo: true,
    loggedInAt: Date.now(),
  }
  writeCurrentSession(session)
  return session
}

export function syncSessionDisplayName(nextName) {
  const trimmed = String(nextName ?? '').trim()
  const current = readCurrentSession()
  if (!current || !trimmed) return current

  const updatedSession = {
    ...current,
    name: trimmed,
  }
  writeCurrentSession(updatedSession)

  if (!current.isDemo) {
    const users = readStoredUsers()
    const nextUsers = users.map((user) =>
      user.id === current.id ? { ...user, name: trimmed } : user,
    )
    writeStoredUsers(nextUsers)
  }

  return updatedSession
}

export function logoutLocalSession() {
  try {
    localStorage.removeItem(SESSION_STORAGE_KEY)
  } catch {
    // Ignore storage errors gracefully
  }
}

export function readDemoUsage() {
  try {
    const raw = localStorage.getItem(DEMO_USAGE_STORAGE_KEY)
    if (!raw) return { autoFixCount: 0, downloadCount: 0 }
    const parsed = JSON.parse(raw)
    return {
      autoFixCount:
        typeof parsed?.autoFixCount === 'number' && parsed.autoFixCount >= 0
          ? parsed.autoFixCount
          : 0,
      downloadCount:
        typeof parsed?.downloadCount === 'number' && parsed.downloadCount >= 0
          ? parsed.downloadCount
          : 0,
    }
  } catch {
    return { autoFixCount: 0, downloadCount: 0 }
  }
}

export function incrementDemoUsage(field) {
  const current = readDemoUsage()
  const next = {
    ...current,
    autoFixCount:
      field === 'autoFix' ? current.autoFixCount + 1 : current.autoFixCount,
    downloadCount:
      field === 'download' ? current.downloadCount + 1 : current.downloadCount,
  }
  try {
    localStorage.setItem(DEMO_USAGE_STORAGE_KEY, JSON.stringify(next))
  } catch {
    // Ignore storage errors gracefully
  }
  return next
}
