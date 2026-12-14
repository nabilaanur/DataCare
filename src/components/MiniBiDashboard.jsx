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
    const validCols = new Set(dataset?.columns ?? [])
    const mergedDefaults = defaultSpecs.map((spec) => {
      const override = defaultChartOverrides[spec.id]
      if (!override) {
        return { ...spec, isDefault: true }
      }
      const safeOverride = { ...override }
      if (
        safeOverride.categoryColumn &&
        !validCols.has(safeOverride.categoryColumn)
      ) {
        delete safeOverride.categoryColumn
      }
      if (
        safeOverride.valueColumn &&
        !validCols.has(safeOverride.valueColumn)
      ) {
        delete safeOverride.valueColumn
      }
      return {
        ...spec,
        ...safeOverride,
        isDefault: true,
      }
    })
    return [...mergedDefaults, ...customCharts]
  }, [dataset?.columns, defaultSpecs, defaultChartOverrides, customCharts])

  const hasCustomizations =
    customCharts.length > 0 || Object.keys(defaultChartOverrides).length > 0

  return (
    <div className="flex min-w-0 flex-1 flex-col gap-4 sm:gap-5">
      {/* Data Readiness Banner */}
      {isReady ? (
        <div
          role="status"
          className="dc-card flex flex-wrap items-center justify-between gap-3 rounded-3xl px-5 py-4"
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center rounded-full bg-[#E6F7FE] px-2.5 py-0.5 text-xs font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                  {copy.readyBadge}
                </span>
                <span className="font-mono text-xs font-semibold text-[#05080B] tabular-nums dark:text-white">
                  Health Score {summary.healthScore}% (≥ 90%)
                </span>
              </div>
              <p className="mt-1 text-xs text-[#475569] dark:text-[#CBD5E1]">
                {copy.readyBannerDesc}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          role="status"
          className="dc-card flex flex-col gap-3 rounded-3xl border-amber-200/80 bg-[#FFFBEB] px-5 py-4 dark:border-amber-500/30 dark:bg-[#16130A] sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-[#B45309] dark:bg-amber-500/20 dark:text-[#FBBF24]">
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            </span>
            <p className="text-xs leading-relaxed font-medium text-pretty text-[#92400E] dark:text-[#FDE68A] sm:text-[13px]">
              {copy.cautionBanner.replace(
                '{score}',
                String(summary.healthScore),
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={onSwitchToQc}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 self-start rounded-full bg-[#05080B] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#0E1A24] dark:bg-white dark:text-[#05080B] dark:hover:bg-[#E6F7FE] sm:self-center"
          >
            <span>{copy.backToQcButton}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Dashboard Toolbar: Title + Count + Reset + Tambah Grafik */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h2 className="font-heading text-lg font-semibold text-[#05080B] dark:text-white">
            {copy.dashboardTitle}
          </h2>
          <span className="rounded-full bg-white px-2.5 py-0.5 font-mono text-xs font-semibold text-[#3F4954] tabular-nums shadow-xs dark:bg-[#0D0E11] dark:text-[#B4BCC4]">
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
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.resetChartsButton}</span>
            </button>
          )}

          <button
            type="button"
            data-tour="bi-add-chart"
            onClick={() => setModalState({ mode: 'add' })}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#00B4F0] px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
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
