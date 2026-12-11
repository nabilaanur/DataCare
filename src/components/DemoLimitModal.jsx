import { useEffect } from 'react'
import { ArrowRight, Lock, X } from 'lucide-react'
import { DEMO_MAX_AUTOFIX, DEMO_MAX_DOWNLOAD } from '../utils/localAuth'
import DataCareLogo from './DataCareLogo'

function DemoLimitModal({ reason, demoUsage, copy, onClose, onGoToAuth }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const description =
    reason === 'autofix'
      ? copy.modalDescAutoFix
      : reason === 'download'
        ? copy.modalDescDownload
        : copy.modalDescCompleted

  const usedAutoFix = Math.min(DEMO_MAX_AUTOFIX, demoUsage.autoFixCount)
  const usedDownload = Math.min(DEMO_MAX_DOWNLOAD, demoUsage.downloadCount)

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="demo-limit-modal-title"
        className="w-full max-w-md overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl dark:border-slate-700 dark:bg-[#1E293B]"
      >
        {/* Top Accent Strip */}
        <div
          aria-hidden="true"
          className="h-1.5 w-full bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#10B981]"
        />

        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <DataCareLogo className="h-11 w-11" />
              <div>
                <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
                  {copy.bannerBadge}
                </span>
                <h2
                  id="demo-limit-modal-title"
                  className="font-heading mt-1 text-lg font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
                >
                  {copy.modalTitle}
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={copy.modalCloseButton}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <p className="mt-3.5 text-sm leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
            {description}
          </p>

          {/* Compact Quota Usage Summary */}
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-center dark:border-slate-700 dark:bg-[#0F172A]/70">
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                {copy.quotaAutoFixLabel}
              </p>
              <p className="font-mono mt-1 text-sm font-semibold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
                {usedAutoFix}/{DEMO_MAX_AUTOFIX}
              </p>
            </div>
            <div className="border-x border-[#E2E8F0] dark:border-slate-700">
              <p className="text-[10px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                {copy.quotaDownloadLabel}
              </p>
              <p className="font-mono mt-1 text-sm font-semibold text-[#0F172A] tabular-nums dark:text-[#F8FAFC]">
                {usedDownload}/{DEMO_MAX_DOWNLOAD}
              </p>
            </div>
            <div>
              <p className="text-[10px] font-semibold text-slate-500 uppercase dark:text-slate-400">
                {copy.quotaHistoryLabel}
              </p>
              <p className="mt-1 inline-flex items-center justify-center gap-1 font-mono text-xs font-semibold text-sky-700 dark:text-sky-300">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>{copy.quotaLockedValue}</span>
              </p>
            </div>
          </div>

          {/* Actions */}
          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-slate-700 dark:bg-slate-800 dark:text-[#F8FAFC] dark:hover:bg-slate-700"
            >
              {copy.modalCloseButton}
            </button>

            <button
              type="button"
              onClick={onGoToAuth}
              className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-5 py-2.5 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:from-[#0F766E] hover:to-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
            >
              <span>{copy.modalPrimaryCta}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DemoLimitModal
