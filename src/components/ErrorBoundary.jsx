import { Component } from 'react'
import { AlertOctagon, ChevronDown, RotateCw } from 'lucide-react'
import { translations } from '../data/translations'
import DataCareLogo from './DataCareLogo'

const LANG_STORAGE_KEY = 'datacare-lang'

function getActiveLanguage() {
  try {
    const stored = window.localStorage.getItem(LANG_STORAGE_KEY)
    if (stored === 'en' || stored === 'id') {
      return stored
    }
    const docLang = document.documentElement?.lang
    if (docLang === 'en' || docLang === 'id') {
      return docLang
    }
  } catch {
    // Ignore storage access errors
  }
  return 'id'
}

class ErrorBoundary extends Component {
  constructor(props) {
    super(props)
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    }
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      error,
    }
  }

  componentDidCatch(error, errorInfo) {
    this.setState({ errorInfo })
    console.error('[DataCare ErrorBoundary]', error, errorInfo)
  }

  handleReload = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
      showDetails: false,
    })
    if (typeof window !== 'undefined' && window.location) {
      window.location.reload()
    }
  }

  handleToggleDetails = () => {
    this.setState((prev) => ({ showDetails: !prev.showDetails }))
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children
    }

    const lang = getActiveLanguage()
    const copy = translations[lang]?.errorBoundary ?? {
      title: lang === 'en' ? 'Something Went Wrong' : 'Terjadi Kesalahan Teknis',
      description:
        lang === 'en'
          ? 'The app encountered an unexpected issue while rendering this view. Your original file on your device remains safe.'
          : 'Aplikasi mengalami kendala tak terduga saat memproses tampilan ini. Data asli di perangkat Anda tetap aman.',
      reloadButton: lang === 'en' ? 'Reload App' : 'Muat Ulang Aplikasi',
      detailsToggleShow:
        lang === 'en' ? 'Show Technical Details' : 'Lihat Detail Teknis',
      detailsToggleHide:
        lang === 'en' ? 'Hide Technical Details' : 'Sembunyikan Detail Teknis',
      unknownError:
        lang === 'en'
          ? 'An unexpected runtime error occurred.'
          : 'Terjadi kesalahan runtime yang tidak diketahui.',
    }

    const errorMessage =
      this.state.error?.message ||
      (this.state.error ? String(this.state.error) : copy.unknownError)
    const componentStack = this.state.errorInfo?.componentStack?.trim()

    return (
      <div className="bg-datacare-glow flex min-h-dvh items-center justify-center bg-[#F4F7FA] px-4 py-10 text-[#0F172A] transition-colors duration-200 dark:bg-[#090F1E] dark:text-[#F8FAFC]">
        <div
          role="alert"
          className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200/95 bg-white shadow-xl shadow-slate-900/5 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-slate-950/50"
        >
          {/* Subtle top accent bar */}
          <div
            aria-hidden="true"
            className="h-1.5 w-full bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-rose-500"
          />

          <div className="p-6 sm:p-8">
            {/* Brand Header */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <DataCareLogo className="h-8 w-8" />
                <span className="font-heading text-base font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                  Data
                  <span className="text-[#0D9488] dark:text-[#14B8A6]">
                    Care
                  </span>
                </span>
              </div>

              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600 ring-1 ring-rose-200/80 dark:bg-rose-500/15 dark:text-rose-400 dark:ring-rose-500/30">
                <AlertOctagon className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
            </div>

            {/* Title & Reassuring Description */}
            <div className="mt-5">
              <h1 className="font-heading text-xl font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
                {copy.title}
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-pretty text-slate-600 dark:text-slate-300">
                {copy.description}
              </p>
            </div>

            {/* Primary Reload Action */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-[#0F766E] hover:to-[#1D4ED8] hover:shadow-md hover:shadow-[#0D9488]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <RotateCw className="h-4 w-4" aria-hidden="true" />
                <span>{copy.reloadButton}</span>
              </button>
            </div>

            {/* Collapsible Technical Details */}
            <div className="mt-6 border-t border-[#E2E8F0] pt-4 dark:border-slate-700/80">
              <button
                type="button"
                onClick={this.handleToggleDetails}
                aria-expanded={this.state.showDetails}
                className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:text-slate-400 dark:hover:text-slate-200"
              >
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    this.state.showDetails ? 'rotate-180' : ''
                  }`}
                  aria-hidden="true"
                />
                <span>
                  {this.state.showDetails
                    ? copy.detailsToggleHide
                    : copy.detailsToggleShow}
                </span>
              </button>

              {this.state.showDetails && (
                <div className="mt-3 max-h-44 overflow-auto rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-3 font-mono text-[11px] leading-relaxed text-rose-700 dark:border-slate-700 dark:bg-[#0F172A] dark:text-rose-300">
                  <p className="font-semibold break-words">{errorMessage}</p>
                  {componentStack && (
                    <pre className="mt-2 whitespace-pre-wrap text-[10.5px] text-slate-500 dark:text-slate-400">
                      {componentStack}
                    </pre>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }
}

export default ErrorBoundary
