import { useEffect, useId, useState } from 'react'
import { Check, RotateCcw, User, X } from 'lucide-react'

function getInitialLetter(name) {
  const trimmed = String(name ?? '').trim()
  if (!trimmed) return ''
  return trimmed.charAt(0).toUpperCase()
}

function ProfileModal({ profile, copy, onClose, onSave, onReset }) {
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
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
        className="dc-card w-full max-w-md rounded-3xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-black/8 px-6 py-5 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div
              aria-hidden="true"
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                initialLetter
                  ? 'bg-[#05080B] text-white dark:bg-[#00B4F0] dark:text-[#05080B]'
                  : 'bg-[#F1F5F8] text-[#05080B] dark:bg-[#16181C] dark:text-white'
              }`}
            >
              {initialLetter ? <span>{initialLetter}</span> : <User className="h-4 w-4" />}
            </div>
            <div>
              <h2
                id="profile-modal-title"
                className="font-heading text-base font-semibold text-[#05080B] dark:text-white"
              >
                {copy.modalTitle}
              </h2>
              <p className="mt-0.5 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {copy.modalSubtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAriaLabel}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div>
            <label
              htmlFor={nameInputId}
              className="block text-xs font-semibold text-[#05080B] dark:text-white"
            >
              {copy.nameLabel} <span className="text-[#BE123C] dark:text-[#FDA4AF]">*</span>
            </label>
            <input
              id={nameInputId}
              type="text"
              autoFocus
              maxLength={40}
              value={name}
              placeholder={copy.namePlaceholder}
              onChange={(event) => setName(event.target.value)}
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white dark:focus:border-[#00B4F0]"
            />
          </div>

          <div>
            <label
              htmlFor={roleInputId}
              className="block text-xs font-semibold text-[#05080B] dark:text-white"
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
              className="mt-1.5 min-h-[44px] w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white dark:focus:border-[#00B4F0]"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-black/8 pt-4 dark:border-white/10">
            <div>
              {hasSavedProfile && (
                <button
                  type="button"
                  onClick={onReset}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-black/12 px-3.5 py-2 text-xs font-semibold text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:border-white/15 dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.resetButton}</span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#14161A] dark:text-white dark:hover:bg-[#1C1F24]"
              >
                {copy.cancelButton}
              </button>
              <button
                type="submit"
                disabled={!trimmedName}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#00B4F0] px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7] disabled:opacity-50"
              >
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.saveButton}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

export default ProfileModal
