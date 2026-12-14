import { useEffect, useRef } from 'react'
import { AlertOctagon, AlertTriangle, Info, Undo2, X } from 'lucide-react'

const DEFAULT_DURATION_MS = 6000

function ToastItem({ toast, dismissLabel, onDismiss }) {
  const timerRef = useRef(null)
  const remainingRef = useRef(toast.duration ?? DEFAULT_DURATION_MS)
  const startedAtRef = useRef(0)

  const clearTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const startTimer = () => {
    clearTimer()
    const delay = remainingRef.current
    if (delay <= 0) {
      onDismiss(toast.id)
      return
    }
    startedAtRef.current = Date.now()
    timerRef.current = setTimeout(() => {
      onDismiss(toast.id)
    }, delay)
  }

  const pauseTimer = () => {
    if (!timerRef.current) return
    clearTimer()
    const elapsed = Date.now() - startedAtRef.current
    remainingRef.current = Math.max(0, remainingRef.current - elapsed)
  }

  useEffect(() => {
    startTimer()
    return clearTimer
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast.id])

  const isWarning = toast.type === 'warning'
  const isInfo = toast.type === 'info'

  const variantClasses = isWarning
    ? {
        card: 'border-amber-200/90 bg-white text-[#05080B] dark:border-amber-500/40 dark:bg-[#0D0E11] dark:text-white',
        bar: 'bg-amber-500',
        iconBox:
          'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25',
        title: 'text-amber-950 dark:text-amber-200',
        Icon: AlertTriangle,
      }
    : isInfo
      ? {
          card: 'border-[#00B4F0]/35 bg-white text-[#05080B] dark:border-[#00B4F0]/35 dark:bg-[#0D0E11] dark:text-white',
          bar: 'bg-[#00B4F0]',
          iconBox:
            'bg-[#E6F7FE] text-[#00759E] dark:bg-[#16181C] dark:text-[#00B4F0]',
          title: 'text-[#05080B] dark:text-white',
          Icon: Info,
        }
      : {
          card: 'border-rose-200/90 bg-white text-[#05080B] dark:border-rose-500/40 dark:bg-[#0D0E11] dark:text-white',
          bar: 'bg-rose-500',
          iconBox:
            'bg-rose-50 text-rose-700 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-300 dark:ring-rose-400/25',
          title: 'text-rose-950 dark:text-rose-200',
          Icon: AlertOctagon,
        }

  const VariantIcon = variantClasses.Icon

  return (
    <div
      role={isWarning || isInfo ? 'status' : 'alert'}
      aria-live={isWarning || isInfo ? 'polite' : 'assertive'}
      onMouseEnter={pauseTimer}
      onMouseLeave={startTimer}
      onFocus={pauseTimer}
      onBlur={startTimer}
      className={`pointer-events-auto relative flex w-full items-start gap-3 overflow-hidden rounded-xl border p-3.5 pl-4 shadow-lg shadow-black/10 backdrop-blur-sm transition-all duration-200 dark:shadow-black/60 ${variantClasses.card}`}
    >
      <span
        aria-hidden="true"
        className={`absolute top-0 bottom-0 left-0 w-1 ${variantClasses.bar}`}
      />

      <span
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${variantClasses.iconBox}`}
      >
        <VariantIcon className="h-4 w-4" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1 pr-1">
        {toast.title && (
          <p
            className={`font-heading text-xs font-bold leading-snug ${variantClasses.title}`}
          >
            {toast.title}
          </p>
        )}
        <p
          className={`text-xs leading-relaxed text-pretty text-slate-700 dark:text-slate-200 ${
            toast.title ? 'mt-0.5' : 'font-medium'
          }`}
        >
          {toast.message}
        </p>
        {toast.detail && (
          <p className="mt-1 truncate font-mono text-[11px] text-slate-500 dark:text-slate-400">
            {toast.detail}
          </p>
        )}
        {toast.action && (
          <div className="mt-2">
            <button
              type="button"
              onClick={() => {
                toast.action.onClick?.()
                onDismiss(toast.id)
              }}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#00B4F0] px-3 py-1 text-[11px] font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00B4F0]"
            >
              <Undo2 className="h-3 w-3" aria-hidden="true" />
              <span>{toast.action.label}</span>
            </button>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => onDismiss(toast.id)}
        aria-label={dismissLabel}
        className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#525E6A] transition-colors hover:bg-[#E6F7FE] hover:text-[#05080B] dark:text-[#A3ACB5] dark:hover:bg-white/10 dark:hover:text-white"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

function ToastContainer({ toasts, dismissLabel, onDismiss }) {
  if (!toasts || toasts.length === 0) return null

  return (
    <div
      aria-label="Notifications"
      className="pointer-events-none fixed top-4 right-4 z-[70] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 sm:top-5 sm:right-5"
    >
      {toasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          dismissLabel={dismissLabel}
          onDismiss={onDismiss}
        />
      ))}
    </div>
  )
}

export default ToastContainer
