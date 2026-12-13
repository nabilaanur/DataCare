import { useEffect, useId, useState } from 'react'
import {
  Activity,
  AlertTriangle,
  AreaChart as AreaChartIcon,
  BarChart3,
  Check,
  Lock,
  PieChart as PieChartIcon,
  Plus,
  Save,
  X,
} from 'lucide-react'
import {
  DEFAULT_CHART_COLOR,
  PRESET_CHART_COLORS,
  normalizeHexColor,
  resolveChartColor,
} from '../utils/biChartThemes'

const NUMERIC_AGGREGATIONS = new Set(['sum', 'avg', 'min', 'max'])

const CHART_TYPE_OPTIONS = [
  { id: 'bar', icon: BarChart3 },
  { id: 'donut', icon: PieChartIcon },
  { id: 'line', icon: Activity },
  { id: 'area', icon: AreaChartIcon },
]

const RAINBOW_WHEEL_STYLE = {
  background:
    'conic-gradient(from 0deg, #ef4444, #f59e0b, #eab308, #22c55e, #06b6d4, #3b82f6, #8b5cf6, #ec4899, #ef4444)',
}

function buildSuggestedTitle({ categoryColumn, aggregation, valueColumn }, biCopy) {
  if (!categoryColumn) return ''
  if (aggregation === 'sum' && valueColumn) {
    return biCopy.autoTitleSum
      .replace('{value}', valueColumn)
      .replace('{category}', categoryColumn)
  }
  if (aggregation === 'avg' && valueColumn) {
    return biCopy.autoTitleAvg
      .replace('{value}', valueColumn)
      .replace('{category}', categoryColumn)
  }
  return biCopy.autoTitleCount.replace('{category}', categoryColumn)
}

function buildSuggestedYAxisLabel({ aggregation, valueColumn }, biCopy) {
  if (aggregation === 'sum' && valueColumn) {
    return biCopy.autoYAxisSum.replace('{value}', valueColumn)
  }
  if (aggregation === 'avg' && valueColumn) {
    return biCopy.autoYAxisAvg.replace('{value}', valueColumn)
  }
  return biCopy.autoYAxisCount
}

function AddChartModal({
  initialSpec = null,
  initialDisplayTitle = '',
  columns,
  categoricalColumns,
  numericColumns,
  biCopy,
  errorCopy,
  onNotifyToast,
  onClose,
  onSaveChart,
}) {
  const isEditMode = Boolean(initialSpec)
  const fallbackCategory = categoricalColumns[0] ?? columns[0] ?? ''
  const fallbackValueCol = numericColumns[0] ?? ''
  const hasNumeric = numericColumns.length > 0
  const initialColor = resolveChartColor(
    initialSpec?.chartColor ?? DEFAULT_CHART_COLOR,
  )

  const [chartType, setChartType] = useState(initialSpec?.chartType ?? 'bar')
  const [categoryColumn, setCategoryColumn] = useState(
    initialSpec?.categoryColumn ?? fallbackCategory,
  )
  const [aggregation, setAggregation] = useState(
    initialSpec?.aggregation ?? 'count',
  )
  const [valueColumn, setValueColumn] = useState(
    initialSpec?.valueColumn ?? fallbackValueCol,
  )
  const [chartColor, setChartColor] = useState(initialColor)
  const [hexInput, setHexInput] = useState(initialColor)
  const [xAxisLabel, setXAxisLabel] = useState(initialSpec?.xAxisLabel ?? '')
  const [yAxisLabel, setYAxisLabel] = useState(initialSpec?.yAxisLabel ?? '')
  const [customTitle, setCustomTitle] = useState(
    isEditMode ? initialSpec?.title || initialDisplayTitle : '',
  )
  const [hasManualTitle, setHasManualTitle] = useState(isEditMode)

  const titleInputId = useId()
  const colorInputId = useId()
  const hexInputId = useId()
  const categorySelectId = useId()
  const aggregationSelectId = useId()
  const valueSelectId = useId()
  const xAxisInputId = useId()
  const yAxisInputId = useId()

  const copy = biCopy.builder
  const suggestedTitle = buildSuggestedTitle(
    { categoryColumn, aggregation, valueColumn },
    biCopy,
  )
  const effectiveTitle = hasManualTitle ? customTitle : suggestedTitle
  const needsValueColumn = NUMERIC_AGGREGATIONS.has(aggregation)
  const showAxisInputs = chartType !== 'donut'

  const suggestedXAxis = categoryColumn || biCopy.autoXAxisQcColumn
  const suggestedYAxis = buildSuggestedYAxisLabel(
    { aggregation, valueColumn },
    biCopy,
  )

  const isPresetColor = PRESET_CHART_COLORS.some(
    (preset) => preset.hex.toUpperCase() === chartColor.toUpperCase(),
  )

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  const selectHexColor = (hex) => {
    const normalized = resolveChartColor(hex)
    setChartColor(normalized)
    setHexInput(normalized)
  }

  const handleHexTextChange = (raw) => {
    const cleaned = raw.replace(/[^#0-9a-fA-F]/g, '').slice(0, 7)
    setHexInput(cleaned)
    const normalized = normalizeHexColor(cleaned)
    if (normalized) {
      setChartColor(normalized)
    }
  }

  const handleHexBlur = () => {
    const normalized = normalizeHexColor(hexInput)
    if (normalized) {
      setChartColor(normalized)
      setHexInput(normalized)
    } else {
      setHexInput(chartColor)
    }
  }

  const handleAggregationChange = (nextAgg) => {
    setAggregation(nextAgg)
    if (NUMERIC_AGGREGATIONS.has(nextAgg) && !hasNumeric) {
      onNotifyToast?.({
        type: 'warning',
        title: errorCopy?.chartWarningTitle,
        message:
          errorCopy?.noNumericForAggregation ?? copy.noNumericColumnsHint,
      })
    }
  }

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!categoryColumn) return
    if (needsValueColumn && (!hasNumeric || !valueColumn)) {
      onNotifyToast?.({
        type: 'warning',
        title: errorCopy?.chartWarningTitle,
        message:
          errorCopy?.noNumericForAggregation ?? copy.noNumericColumnsHint,
      })
      return
    }

    const finalTitle = effectiveTitle.trim() || suggestedTitle
    const finalColor = normalizeHexColor(hexInput) ?? chartColor

    const nextSpec = {
      ...(initialSpec ?? {}),
      id:
        initialSpec?.id ??
        `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      isDefault: Boolean(initialSpec?.isDefault),
      fallbackKind: undefined,
      title: finalTitle,
      chartType,
      categoryColumn,
      aggregation,
      valueColumn: needsValueColumn ? valueColumn : null,
      xAxisLabel: xAxisLabel.trim(),
      yAxisLabel: yAxisLabel.trim(),
      chartColor: finalColor,
    }

    onSaveChart(nextSpec)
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
        aria-labelledby="add-chart-modal-title"
        className="dc-card flex max-h-[90dvh] w-full max-w-xl flex-col overflow-hidden rounded-3xl"
      >
        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-white/10">
          <div>
            <h2
              id="add-chart-modal-title"
              className="font-heading text-base font-bold text-slate-900 dark:text-slate-100"
            >
              {isEditMode ? copy.editModalTitle : copy.modalTitle}
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
              {isEditMode ? copy.editModalSubtitle : copy.modalSubtitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={copy.closeAriaLabel}
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#525E6A] transition-colors hover:bg-[#E6F7FE] hover:text-[#05080B] dark:text-[#A3ACB5] dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Form Body */}
        <form
          onSubmit={handleSubmit}
          className="flex-1 space-y-4 overflow-y-auto p-5"
        >
          {/* Chart Title */}
          <div>
            <label
              htmlFor={titleInputId}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {copy.titleLabel}
            </label>
            <input
              id={titleInputId}
              type="text"
              value={effectiveTitle}
              placeholder={copy.titlePlaceholder}
              onChange={(event) => {
                setCustomTitle(event.target.value)
                setHasManualTitle(event.target.value.trim().length > 0)
              }}
              className="mt-1.5 w-full rounded-xl border border-black/15 bg-white px-3.5 py-2 text-sm text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
            />
          </div>

          {/* Chart Type Selector */}
          <div>
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {copy.chartTypeLabel}
            </span>
            <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {CHART_TYPE_OPTIONS.map(({ id, icon: TypeIcon }) => {
                const isSelected = chartType === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setChartType(id)}
                    aria-pressed={isSelected}
                    className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-all duration-150 ${
                      isSelected
                        ? 'border-[#00B4F0] bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
                        : 'border-black/10 bg-[#F5F8FA] text-[#3F4954] hover:border-[#00B4F0]/50 hover:bg-[#E6F7FE]/60 hover:text-[#05080B] dark:border-white/10 dark:bg-[#14161A] dark:text-[#B4BCC4] dark:hover:border-white/25 dark:hover:text-white'
                    }`}
                  >
                    <TypeIcon className="h-4 w-4" aria-hidden="true" />
                    <span>{copy.types[id]}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Canva-Style Free Color Picker: Rainbow Wheel + Hex Input + 7 Quick Swatches */}
          <div className="rounded-2xl bg-[#F5F8FA] p-3.5 dark:bg-[#14161A]">
            <span className="block text-xs font-semibold text-slate-700 dark:text-slate-200">
              {copy.colorPickerLabel}
            </span>

            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {/* Rainbow Color Wheel Button wrapping native <input type="color"> */}
              <label
                htmlFor={colorInputId}
                title={copy.customColorAriaLabel}
                className={`relative inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full p-0.5 shadow-xs transition-transform hover:scale-105 ${
                  !isPresetColor
                    ? 'ring-2 ring-[#00B4F0] ring-offset-2 ring-offset-white dark:ring-offset-[#0D0E11]'
                    : ''
                }`}
                style={RAINBOW_WHEEL_STYLE}
              >
                <span className="flex h-full w-full items-center justify-center rounded-full bg-white/90 text-[#05080B] shadow-inner dark:bg-[#0D0E11]/90 dark:text-white">
                  <Plus className="h-4 w-4 stroke-[2.5]" aria-hidden="true" />
                </span>
                <input
                  id={colorInputId}
                  type="color"
                  value={chartColor}
                  aria-label={copy.customColorAriaLabel}
                  onChange={(event) => selectHexColor(event.target.value)}
                  className="sr-only"
                />
              </label>

              {/* Short Hex Input with Live Swatch Dot */}
              <div className="relative flex w-32 items-center">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-2.5 h-4 w-4 rounded-full border border-black/10 shadow-xs dark:border-white/15"
                  style={{ backgroundColor: chartColor }}
                />
                <input
                  id={hexInputId}
                  type="text"
                  value={hexInput}
                  maxLength={7}
                  spellCheck={false}
                  aria-label={copy.hexInputAriaLabel}
                  placeholder="#00B4F0"
                  onChange={(event) => handleHexTextChange(event.target.value)}
                  onBlur={handleHexBlur}
                  className="w-full rounded-lg border border-black/15 bg-white py-1.5 pr-2.5 pl-8 font-mono text-xs font-semibold uppercase text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
                />
              </div>

              <span
                aria-hidden="true"
                className="hidden h-6 w-px bg-black/10 dark:bg-white/15 sm:block"
              />

              {/* 7 Quick Preset Color Swatches */}
              <div className="flex flex-wrap items-center gap-2">
                {PRESET_CHART_COLORS.map((preset) => {
                  const isSelected =
                    preset.hex.toUpperCase() === chartColor.toUpperCase()
                  const label = biCopy.colorPresets[preset.id] ?? preset.hex
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => selectHexColor(preset.hex)}
                      aria-label={`${label} (${preset.hex})`}
                      aria-pressed={isSelected}
                      title={`${label} (${preset.hex})`}
                      className={`inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-black/10 transition-transform hover:scale-110 dark:border-white/15 ${
                        isSelected
                          ? 'scale-105 ring-2 ring-[#05080B] ring-offset-2 ring-offset-white dark:ring-white dark:ring-offset-[#0D0E11]'
                          : ''
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    >
                      {isSelected && (
                        <Check
                          className="h-3.5 w-3.5 stroke-[2.75] text-white drop-shadow-xs"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  )
                })}
              </div>
            </div>

            <p className="mt-2 text-[11px] text-slate-600 dark:text-slate-300">
              {chartType === 'donut'
                ? copy.donutColorHint
                : copy.colorPickerHint}
            </p>
          </div>

          {/* Category Column (X-Axis / Label) */}
          <div>
            <label
              htmlFor={categorySelectId}
              className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
            >
              {copy.categoryColumnLabel}
            </label>
            <select
              id={categorySelectId}
              value={categoryColumn}
              onChange={(event) => setCategoryColumn(event.target.value)}
              className="mt-1.5 w-full cursor-pointer rounded-xl border border-black/15 bg-white px-3.5 py-2 font-mono text-xs text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
            >
              {columns.map((col) => (
                <option
                  key={col}
                  value={col}
                  className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                >
                  {col}
                </option>
              ))}
            </select>
          </div>

          {/* Aggregation & Value Column Grid */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor={aggregationSelectId}
                className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
              >
                {copy.aggregationLabel}
              </label>
              <select
                id={aggregationSelectId}
                value={aggregation}
                onChange={(event) =>
                  handleAggregationChange(event.target.value)
                }
                className="mt-1.5 w-full cursor-pointer rounded-xl border border-black/15 bg-white px-3.5 py-2 text-xs text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
              >
                <option
                  value="count"
                  className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                >
                  {copy.aggregations.count}
                </option>
                <option
                  value="sum"
                  className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                >
                  {copy.aggregations.sum}
                </option>
                <option
                  value="avg"
                  className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                >
                  {copy.aggregations.avg}
                </option>
              </select>
            </div>

            <div>
              <label
                htmlFor={valueSelectId}
                className={`flex items-center gap-1.5 text-xs font-semibold ${
                  needsValueColumn && hasNumeric
                    ? 'text-slate-700 dark:text-slate-200'
                    : 'text-slate-500 dark:text-slate-300'
                }`}
              >
                <span>{copy.valueColumnLabel}</span>
                {!needsValueColumn && (
                  <Lock className="h-3 w-3 shrink-0" aria-hidden="true" />
                )}
              </label>
              <div
                title={!needsValueColumn ? copy.valueColumnHintCount : undefined}
                className="mt-1.5"
              >
                <select
                  id={valueSelectId}
                  value={valueColumn}
                  disabled={!needsValueColumn || !hasNumeric}
                  onChange={(event) => setValueColumn(event.target.value)}
                  className="w-full cursor-pointer rounded-xl border border-black/15 bg-white px-3.5 py-2 font-mono text-xs text-[#05080B] transition-colors focus:border-[#00B4F0] disabled:cursor-not-allowed disabled:bg-[#F5F8FA] disabled:text-[#596470] dark:border-white/15 dark:bg-[#14161A] dark:text-white dark:disabled:border-white/10 dark:disabled:bg-[#000000] dark:disabled:text-[#8E96A0]"
                >
                  {hasNumeric ? (
                    numericColumns.map((col) => (
                      <option
                        key={col}
                        value={col}
                        className="bg-white text-[#05080B] dark:bg-[#14161A] dark:text-white"
                      >
                        {col}
                      </option>
                    ))
                  ) : (
                    <option
                      value=""
                      className="bg-white text-[#3F4954] dark:bg-[#14161A] dark:text-[#B4BCC4]"
                    >
                      -
                    </option>
                  )}
                </select>
              </div>
            </div>
          </div>

          {!needsValueColumn ? (
            <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-slate-600 dark:text-slate-300">
              <Lock
                className="mt-0.5 h-3 w-3 shrink-0 text-slate-500 dark:text-slate-400"
                aria-hidden="true"
              />
              <span>{copy.valueColumnHintCount}</span>
            </p>
          ) : (
            !hasNumeric && (
              <div
                role="status"
                className="flex items-start gap-2 rounded-xl border border-amber-200/90 bg-amber-50/85 px-3 py-2 text-xs text-amber-900 dark:border-amber-500/35 dark:bg-amber-950/40 dark:text-amber-200"
              >
                <AlertTriangle
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
                <span>
                  {errorCopy?.noNumericForAggregation ??
                    copy.noNumericColumnsHint}
                </span>
              </div>
            )
          )}

          {/* Optional Custom X & Y Axis Labels (for Bar, Line, Area Charts) */}
          {showAxisInputs && (
            <div className="space-y-2 rounded-xl border border-black/10 bg-[#F5F8FA] p-3.5 dark:border-white/10 dark:bg-[#14161A]">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor={xAxisInputId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {copy.xAxisLabel}
                  </label>
                  <input
                    id={xAxisInputId}
                    type="text"
                    value={xAxisLabel}
                    placeholder={suggestedXAxis}
                    onChange={(event) => setXAxisLabel(event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
                  />
                </div>

                <div>
                  <label
                    htmlFor={yAxisInputId}
                    className="block text-xs font-semibold text-slate-700 dark:text-slate-200"
                  >
                    {copy.yAxisLabel}
                  </label>
                  <input
                    id={yAxisInputId}
                    type="text"
                    value={yAxisLabel}
                    placeholder={suggestedYAxis}
                    onChange={(event) => setYAxisLabel(event.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-black/15 bg-white px-3 py-1.5 text-xs text-[#05080B] transition-colors focus:border-[#00B4F0] dark:border-white/15 dark:bg-[#14161A] dark:text-white"
                  />
                </div>
              </div>
              <p className="text-[11px] text-slate-600 dark:text-slate-300">
                {copy.axisLabelHint}
              </p>
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 border-t border-black/8 pt-4 dark:border-white/10">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-full border border-black/15 bg-white px-4 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
            >
              {copy.cancelButton}
            </button>
            <button
              type="submit"
              disabled={!categoryColumn || (needsValueColumn && !valueColumn)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-[#00B4F0] px-5 py-2 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7] disabled:opacity-50"
            >
              {isEditMode ? (
                <>
                  <Save className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.saveButton}</span>
                </>
              ) : (
                <>
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.submitButton}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default AddChartModal
