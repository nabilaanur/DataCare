import { useEffect, useId, useState } from 'react'
import { Check, LogOut, RotateCcw, User, X } from 'lucide-react'

function getInitialLetter(name) {
  const trimmed = String(name ?? '').trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase()
}

function ProfileModal({
  profile,
  sessionEmail,
  isDemoSession,
  copy,
  onClose,
  onSave,
  onReset,
  onLogout,
}) {
  const [name, setName] = useState(profile?.name ?? '')
  const [role, setRole] = useState(profile?.role ?? '')
  const nameInputId = useId()
  const roleInputId = useId()

  const trimmedName = name.trim()
  const initialLetter = getInitialLetter(trimmedName)
  const hasSavedProfile = Boolean(profile?.name)

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!trimmedName) return
    onSave({
      name: trimmedName,
      role: role.trim(),
    })
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-modal-title"
        className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white shadow-xl dark:border-slate-700 dark:bg-[#1E293B]"
      >
        {/* Header with Live Avatar Preview */}
        <div className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-5 py-4 dark:border-slate-700">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold shadow-xs transition-colors ${
                initialLetter
                  ? 'bg-gradient-to-br from-[#0D9488] to-[#2563EB] text-white'
                  : 'bg-slate-100 text-slate-500 ring-1 ring-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:ring-slate-700'
              }`}
            >
              {initialLetter ? (
                <span>{initialLetter}</span>
              ) : (
                <User className="h-4 w-4" />
              )}
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="font-heading text-base font-bold text-[#0F172A] dark:text-[#F8FAFC]"
              >
                {copy.modalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAriaLabel}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-slate-200 dark:focus-visible:outline-teal-400"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div>
            <label
              htmlFor={nameInputId}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {copy.nameLabel} <span className="text-rose-500">*</span>
            </label>
            <input
              id={nameInputId}
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              placeholder={copy.namePlaceholder}
              onChange={(event) => setName(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-400/20"
            />
          </div>

          <div>
            <label
              htmlFor={roleInputId}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {copy.roleLabel}
            </label>
            <input
              id={roleInputId}
              type="text"
              maxLength={48}
              value={role}
              placeholder={copy.rolePlaceholder}
              onChange={(event) => setRole(event.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-900 shadow-xs transition-colors focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:focus:border-teal-400 dark:focus:ring-teal-400/20"
            />
          </div>

          {/* Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {hasSavedProfile && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.resetButton}</span>
                </button>
              )}

              {onLogout && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-rose-200/90 bg-rose-50/70 px-3 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-600 dark:border-rose-500/30 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70 dark:focus-visible:outline-rose-400"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.logoutButton}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 dark:focus-visible:outline-teal-400"
              >
                {copy.cancelButton}
              </button>
              <button
                type="submit"
                disabled={!trimmedName}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:from-[#0F766E] hover:to-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.saveButton}</span>
              </button>
            </div>
          </div>

          {sessionEmail && !isDemoSession && (
            <p className="text-center font-mono text-[11px] text-slate-400 dark:text-slate-500">
              {sessionEmail}
            </p>
          )}
        </form>
      </div>
    </div>
  )
}

export default ProfileModal
