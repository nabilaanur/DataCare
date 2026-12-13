import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Plus,
  RotateCcw,
} from 'lucide-react'
import {
  buildDefaultChartSpecs,
  detectCategoricalColumns,
  detectNumericColumns,
} from '../utils/biChartBuilder'
import AddChartModal from './AddChartModal'
import BiChartCard from './BiChartCard'

const READINESS_THRESHOLD = 90

function MiniBiDashboard({
  dataset,
  qcReport,
  defaultChartOverrides,
  customCharts,
  isDark,
  lang,
  t,
  onSwitchToQc,
  onAddChart,
  onUpdateChart,
  onDeleteChart,
  onSaveChartTitle,
  onResetCharts,
  onCheckDownloadAllowed,
  onDownloadCompleted,
  onNotifyToast,
}) {
  const [modalState, setModalState] = useState(null)

  const copy = t.bi
  const { summary } = qcReport
  const isReady = summary.healthScore >= READINESS_THRESHOLD

  const defaultSpecs = useMemo(() => buildDefaultChartSpecs(dataset), [dataset])
  const categoricalColumns = useMemo(
    () => detectCategoricalColumns(dataset),
    [dataset],
  )
  const numericColumns = useMemo(() => detectNumericColumns(dataset), [dataset])

  const allChartSpecs = useMemo(() => {
    const mergedDefaults = defaultSpecs.map((spec) => ({
      ...spec,
      ...(defaultChartOverrides[spec.id] ?? {}),
      isDefault: true,
    }))
    return [...mergedDefaults, ...customCharts]
  }, [defaultSpecs, defaultChartOverrides, customCharts])

  const hasCustomizations =
    customCharts.length > 0 || Object.keys(defaultChartOverrides).length > 0

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
      {/* Data Readiness Banner */}
      {isReady ? (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200/90 bg-emerald-50/75 px-5 py-3.5 shadow-xs transition-colors duration-200 dark:border-emerald-500/30 dark:bg-emerald-950/35"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 ring-1 ring-emerald-200/80 dark:bg-emerald-500/20 dark:text-emerald-300 dark:ring-emerald-400/25">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-md bg-[#10B981] px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                  {copy.readyBadge}
                </span>
                <span className="font-mono text-xs font-semibold text-emerald-800 tabular-nums dark:text-emerald-300">
                  Health Score {summary.healthScore}% (≥ 90%)
                </span>
              </div>
              <p className="mt-1 text-xs text-emerald-900/85 dark:text-emerald-100/85">
                {copy.readyBannerDesc}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border border-amber-200/90 bg-amber-50/80 px-5 py-3.5 shadow-xs transition-colors duration-200 dark:border-amber-500/30 dark:bg-amber-950/35 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700 ring-1 ring-amber-200/80 dark:bg-amber-500/20 dark:text-amber-300 dark:ring-amber-400/25">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs leading-relaxed font-medium text-pretty text-amber-950/90 dark:text-amber-100/90 sm:text-[13px]">
              {copy.cautionBanner.replace(
                '{score}',
                String(summary.healthScore),
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onSwitchToQc}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 self-start rounded-xl border border-amber-300/90 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-xs transition-colors hover:bg-amber-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 dark:border-amber-500/40 dark:bg-slate-900 dark:text-amber-200 dark:hover:bg-amber-950/70 dark:focus-visible:outline-amber-400 sm:self-center"
          >
            <span>{copy.backToQcButton}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Dashboard Toolbar: Title + Count + Reset + Tambah Grafik */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-heading text-base font-bold text-slate-900 dark:text-slate-100">
            {copy.dashboardTitle}
          </h2>
          <span className="rounded-md border border-slate-200/95 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 tabular-nums shadow-xs dark:border-white/12 dark:bg-[#1E293B] dark:text-slate-200">
            {copy.chartCountBadge.replace(
              '{count}',
              allChartSpecs.length.toLocaleString(),
            )}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hasCustomizations && (
            <button
              type="button"
              onClick={onResetCharts}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200/95 bg-white px-3 py-2 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-600 dark:border-white/12 dark:bg-[#1E293B] dark:text-slate-200 dark:hover:border-white/20 dark:hover:bg-slate-800 dark:focus-visible:outline-teal-400"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.resetChartsButton}</span>
            </button>
          )}

          <button
            type="button"
            data-tour="bi-add-chart"
            onClick={() => setModalState({ mode: 'add' })}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-3.5 py-2 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:-translate-y-0.5 hover:from-[#0F766E] hover:to-[#1D4ED8] hover:shadow-md hover:shadow-[#0D9488]/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{copy.addChartButton}</span>
          </button>
        </div>
      </div>

      {/* Responsive Chart Grid (2 Default Charts + Custom Charts) */}
      <div
        data-tour="mini-bi-area"
        className="grid min-w-0 grid-cols-1 gap-4 sm:gap-5 xl:grid-cols-2"
      >
        {allChartSpecs.map((spec) => (
          <BiChartCard
            key={spec.id}
            spec={spec}
            dataset={dataset}
            qcReport={qcReport}
            isDark={isDark}
            lang={lang}
            copy={copy}
            onSaveTitle={onSaveChartTitle}
            onEditChart={(targetSpec, displayTitle) =>
              setModalState({
                mode: 'edit',
                spec: targetSpec,
                displayTitle,
              })
            }
            onDelete={onDeleteChart}
            onCheckDownloadAllowed={onCheckDownloadAllowed}
            onDownloadCompleted={onDownloadCompleted}
            onNotifyToast={onNotifyToast}
            errorCopy={t.errors}
          />
        ))}
      </div>

      {/* Add / Edit Chart Modal */}
      {modalState && (
        <AddChartModal
          initialSpec={modalState.mode === 'edit' ? modalState.spec : null}
          initialDisplayTitle={
            modalState.mode === 'edit' ? modalState.displayTitle : ''
          }
          columns={dataset.columns}
          categoricalColumns={categoricalColumns}
          numericColumns={numericColumns}
          biCopy={copy}
          errorCopy={t.errors}
          onNotifyToast={onNotifyToast}
          onClose={() => setModalState(null)}
          onSaveChart={(savedSpec) => {
            if (modalState.mode === 'edit') {
              onUpdateChart(savedSpec)
            } else {
              onAddChart(savedSpec)
            }
            setModalState(null)
          }}
        />
      )}
    </div>
  )
}

export default MiniBiDashboard
