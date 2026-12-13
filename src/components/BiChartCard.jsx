import { memo, useId, useMemo, useRef, useState } from 'react'
import {
  Activity,
  AreaChart as AreaChartIcon,
  BarChart3,
  Download,
  Info,
  Lightbulb,
  Loader2,
  Pencil,
  PieChart as PieChartIcon,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  EMPTY_CATEGORY_TOKEN,
  OTHERS_CATEGORY_TOKEN,
  computeChartSeries,
} from '../utils/biChartBuilder'
import {
  generateDonutPalette,
  resolveChartColor,
} from '../utils/biChartThemes'
import {
  exportNodeToPng,
  sanitizeExportFileName,
} from '../utils/exportChartImage'

const RADIAN = Math.PI / 180
const CARTESIAN_CHART_MARGIN = { top: 28, right: 24, bottom: 48, left: 28 }

function formatMetricValue(value, isCurrency, lang) {
  const locale = lang === 'en' ? 'en-US' : 'id-ID'
  const formatted = new Intl.NumberFormat(locale, {
    maximumFractionDigits: 2,
  }).format(value)
  return isCurrency ? `Rp ${formatted}` : formatted
}

function formatCompactNumber(value, isCurrency, lang) {
  const locale = lang === 'en' ? 'en-US' : 'id-ID'
  const abs = Math.abs(value)
  if (abs >= 1_000_000_000) {
    const scaled = (value / 1_000_000_000).toFixed(1).replace(/\.0$/, '')
    return lang === 'en' ? `${scaled}B` : `${scaled} M`
  }
  if (abs >= 1_000_000) {
    const scaled = (value / 1_000_000).toFixed(1).replace(/\.0$/, '')
    return lang === 'en' ? `${scaled}M` : `${scaled} jt`
  }
  if (isCurrency && abs >= 1_000) {
    const scaled = (value / 1_000).toFixed(0)
    return lang === 'en' ? `${scaled}k` : `${scaled} rb`
  }
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(
    value,
  )
}

function formatDisplayLabel(rawName) {
  const str = String(rawName ?? '')
  return str !== str.trim() ? `"${str}"` : str
}

function buildAutoInsight({ data, aggregation, isCurrency, lang, insightCopy }) {
  if (!Array.isArray(data) || data.length === 0) {
    return insightCopy.empty
  }

  if (data.length === 1) {
    const only = data[0]
    return insightCopy.singleCategory
      .replace('{label}', formatDisplayLabel(only.rawName ?? only.name))
      .replace('{value}', formatMetricValue(only.value, isCurrency, lang))
  }

  let topItem = data[0]
  let lowestItem = data[0]
  let total = 0

  data.forEach((item) => {
    const val = Number(item.value) || 0
    total += Math.max(0, val)
    if (val > (Number(topItem.value) || 0)) {
      topItem = item
    }
    if (val < (Number(lowestItem.value) || 0)) {
      lowestItem = item
    }
  })

  if (Number(topItem.value) === Number(lowestItem.value)) {
    return insightCopy.allEqual
      .replace('{count}', data.length.toLocaleString())
      .replace('{value}', formatMetricValue(topItem.value, isCurrency, lang))
  }

  const topLabel = formatDisplayLabel(topItem.rawName ?? topItem.name)
  const topValue = formatMetricValue(topItem.value, isCurrency, lang)
  const lowLabel = formatDisplayLabel(lowestItem.rawName ?? lowestItem.name)
  const lowValue = formatMetricValue(lowestItem.value, isCurrency, lang)

  const canComputeShare = aggregation !== 'avg' && total > 0
  if (canComputeShare) {
    const rawPct = ((Number(topItem.value) || 0) / total) * 100
    const formattedPct =
      rawPct >= 10
        ? String(Math.round(rawPct))
        : rawPct.toFixed(1).replace(/\.0$/, '')
    return insightCopy.withShare
      .replace('{topLabel}', topLabel)
      .replace('{topValue}', topValue)
      .replace('{topPercent}', formattedPct)
      .replace('{lowLabel}', lowLabel)
      .replace('{lowValue}', lowValue)
  }

  return insightCopy.withoutShare
    .replace('{topLabel}', topLabel)
    .replace('{topValue}', topValue)
    .replace('{lowLabel}', lowLabel)
    .replace('{lowValue}', lowValue)
}

function ChartTypeIcon({ chartType, className }) {
  switch (chartType) {
    case 'donut':
      return <PieChartIcon className={className} aria-hidden="true" />
    case 'line':
      return <Activity className={className} aria-hidden="true" />
    case 'area':
      return <AreaChartIcon className={className} aria-hidden="true" />
    default:
      return <BarChart3 className={className} aria-hidden="true" />
  }
}

function resolveDefaultChartTitle(spec, copy) {
  if (spec.defaultKind === 'ecommerce-stock') {
    return copy.ecommerceStockChartTitle
  }
  if (spec.defaultKind === 'ecommerce-price') {
    return copy.ecommercePriceChartTitle
  }
  if (spec.defaultKind === 'ecommerce-status') {
    return copy.ecommerceStatusChartTitle
  }
  if (spec.fallbackKind === 'qc-columns') {
    return copy.qcColumnsChartTitle
  }
  if (spec.fallbackKind === 'qc-status') {
    return copy.qcStatusChartTitle
  }
  if (spec.defaultKind === 'distribution' && spec.categoryColumn) {
    return copy.distributionByColumnTitle.replace(
      '{column}',
      spec.categoryColumn,
    )
  }
  if (spec.aggregation === 'sum' && spec.valueColumn) {
    return copy.autoTitleSum
      .replace('{value}', spec.valueColumn)
      .replace('{category}', spec.categoryColumn)
  }
  if (spec.aggregation === 'avg' && spec.valueColumn) {
    return copy.autoTitleAvg
      .replace('{value}', spec.valueColumn)
      .replace('{category}', spec.categoryColumn)
  }
  return copy.autoTitleCount.replace('{category}', spec.categoryColumn ?? '')
}

function resolveChartSubtitle(spec, copy) {
  if (spec.fallbackKind === 'qc-columns') {
    return copy.qcColumnsChartSubtitle
  }
  if (spec.fallbackKind === 'qc-status') {
    return copy.qcStatusChartSubtitle
  }
  if (spec.aggregation === 'sum' && spec.valueColumn) {
    return copy.subtitleSum
      .replace('{category}', spec.categoryColumn)
      .replace('{value}', spec.valueColumn)
  }
  if (spec.aggregation === 'avg' && spec.valueColumn) {
    return copy.subtitleAvg
      .replace('{category}', spec.categoryColumn)
      .replace('{value}', spec.valueColumn)
  }
  return copy.subtitleCount.replace('{category}', spec.categoryColumn ?? '')
}

function resolveXAxisLabel(spec, copy) {
  if (spec.xAxisLabel && spec.xAxisLabel.trim()) {
    return spec.xAxisLabel.trim()
  }
  if (spec.fallbackKind === 'qc-columns') {
    return copy.autoXAxisQcColumn
  }
  return spec.categoryColumn ?? ''
}

function resolveYAxisLabel(spec, copy) {
  if (spec.yAxisLabel && spec.yAxisLabel.trim()) {
    return spec.yAxisLabel.trim()
  }
  if (spec.fallbackKind === 'qc-columns') {
    return copy.flaggedCellsLabel
  }
  if (spec.aggregation === 'sum' && spec.valueColumn) {
    return copy.autoYAxisSum.replace('{value}', spec.valueColumn)
  }
  if (spec.aggregation === 'avg' && spec.valueColumn) {
    return copy.autoYAxisAvg.replace('{value}', spec.valueColumn)
  }
  return copy.autoYAxisCount
}

function CustomChartTooltip({
  active,
  payload,
  spec,
  isCurrency,
  lang,
  copy,
}) {
  if (!active || !payload || payload.length === 0) return null
  const entry = payload[0]?.payload
  if (!entry) return null

  const metricLabel =
    spec.fallbackKind === 'qc-columns'
      ? copy.flaggedCellsLabel
      : spec.aggregation === 'sum' && spec.valueColumn
        ? `${copy.sumLabel} (${spec.valueColumn})`
        : spec.aggregation === 'avg' && spec.valueColumn
          ? `${copy.avgLabel} (${spec.valueColumn})`
          : copy.recordsLabel

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 px-3.5 py-2.5 text-xs shadow-lg backdrop-blur-xs dark:border-slate-700 dark:bg-slate-900/95">
      <p className="font-heading font-bold whitespace-pre text-slate-900 dark:text-slate-100">
        {formatDisplayLabel(entry.rawName ?? entry.name)}
      </p>
      <div className="mt-1.5 space-y-1 font-mono text-[11px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-slate-500 dark:text-slate-400">
            {metricLabel}:
          </span>
          <span className="font-semibold text-teal-700 tabular-nums dark:text-teal-300">
            {formatMetricValue(entry.value, isCurrency, lang)}
            {spec.chartType === 'donut' &&
            typeof entry.sharePercent === 'number'
              ? ` (${entry.sharePercent}%)`
              : ''}
          </span>
        </div>

        {(spec.aggregation === 'sum' || spec.aggregation === 'avg') &&
          typeof entry.rowCount === 'number' && (
            <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-1 dark:border-slate-800">
              <span className="text-slate-500 dark:text-slate-400">
                {copy.recordsLabel}:
              </span>
              <span className="font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                {entry.rowCount.toLocaleString()}
              </span>
            </div>
          )}
      </div>
    </div>
  )
}

function createDonutSliceLabelRenderer(isCurrency, lang) {
  return function renderCustomizedLabel(props) {
    const cx = Number(props.cx)
    const cy = Number(props.cy)
    const midAngle = Number(props.midAngle)
    const innerRadius = Number(props.innerRadius)
    const outerRadius = Number(props.outerRadius)

    if (
      Number.isNaN(cx) ||
      Number.isNaN(cy) ||
      Number.isNaN(midAngle) ||
      Number.isNaN(innerRadius) ||
      Number.isNaN(outerRadius)
    ) {
      return null
    }

    const rawPercent =
      typeof props.percent === 'number'
        ? props.percent > 1
          ? props.percent / 100
          : props.percent
        : 0
    const pct = Math.round(rawPercent * 100)
    if (pct <= 0) return null

    const radius = innerRadius + (outerRadius - innerRadius) * 0.5
    const x = cx + radius * Math.cos(-midAngle * RADIAN)
    const y = cy + radius * Math.sin(-midAngle * RADIAN)

    // Narrow slices (< 8%) display percentage only to prevent overflowing/overlapping text
    if (rawPercent < 0.08) {
      return (
        <text
          x={x}
          y={y}
          fill="#FFFFFF"
          textAnchor="middle"
          dominantBaseline="central"
          fontSize={11}
          fontWeight="600"
          pointerEvents="none"
          style={{
            textShadow: '0 1px 2px rgba(15, 23, 42, 0.5)',
          }}
        >
          {`${pct}%`}
        </text>
      )
    }

    const displayName = formatDisplayLabel(props.name ?? props.payload?.name)
    const numericVal = Number(props.value ?? props.payload?.value ?? 0)
    const compactVal = formatCompactNumber(numericVal, isCurrency, lang)
    const isMediumSlice = rawPercent < 0.14
    const nameFontSize = isMediumSlice ? 10.5 : 12
    const valFontSize = isMediumSlice ? 10 : 11

    return (
      <text
        x={x}
        y={y}
        fill="#FFFFFF"
        textAnchor="middle"
        dominantBaseline="central"
        fontWeight="600"
        pointerEvents="none"
        style={{
          textShadow: '0 1px 2px rgba(15, 23, 42, 0.5)',
        }}
      >
        <tspan x={x} dy="-0.4em" fontSize={nameFontSize} fontWeight="700">
          {displayName}
        </tspan>
        <tspan
          x={x}
          dy="1.3em"
          fontSize={valFontSize}
          fontWeight="600"
          fillOpacity={0.95}
        >
          {`${compactVal} (${pct}%)`}
        </tspan>
      </text>
    )
  }
}

function BiChartCard({
  spec,
  dataset,
  qcReport,
  isDark,
  lang,
  copy,
  onSaveTitle,
  onEditChart,
  onDelete,
  onCheckDownloadAllowed,
  onDownloadCompleted,
  onNotifyToast,
  errorCopy,
}) {
  const [isEditingTitle, setIsEditingTitle] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [isDownloading, setIsDownloading] = useState(false)
  const cardRef = useRef(null)
  const skipBlurRef = useRef(false)
  const areaGradientId = useId()

  const displayedTitle = spec.title || resolveDefaultChartTitle(spec, copy)
  const subtitle = resolveChartSubtitle(spec, copy)
  const xAxisTitle = resolveXAxisLabel(spec, copy)
  const yAxisTitle = resolveYAxisLabel(spec, copy)

  // Heavy aggregation is memoized strictly against dataset, qcReport, and spec
  // so theme/language/UI toggles never re-scan large datasets.
  const rawSeries = useMemo(
    () => computeChartSeries(dataset, qcReport, spec),
    [dataset, qcReport, spec],
  )

  const data = useMemo(
    () =>
      rawSeries.data.map((item) => {
        if (item.qcStatusKey) {
          const translated = copy.qcStatus[item.qcStatusKey] ?? item.name
          return { ...item, name: translated, rawName: translated }
        }
        if (item.name === EMPTY_CATEGORY_TOKEN) {
          return { ...item, name: copy.emptyCategory, rawName: copy.emptyCategory }
        }
        if (item.name === OTHERS_CATEGORY_TOKEN) {
          return {
            ...item,
            name: copy.othersCategory,
            rawName: copy.othersCategory,
          }
        }
        return item
      }),
    [rawSeries.data, copy.emptyCategory, copy.othersCategory, copy.qcStatus],
  )

  const {
    excludedRows,
    isCurrency,
    totalUniqueCategories,
    topCategoryLimit,
    isCappedToTop,
    sampledFromPoints,
  } = rawSeries
  const seriesColor = resolveChartColor(spec.chartColor)
  const donutPalette = useMemo(
    () => generateDonutPalette(seriesColor),
    [seriesColor],
  )

  const donutLabelRenderer = useMemo(
    () => createDonutSliceLabelRenderer(isCurrency, lang),
    [isCurrency, lang],
  )

  const autoInsightText = useMemo(
    () =>
      buildAutoInsight({
        data,
        aggregation: spec.aggregation,
        isCurrency,
        lang,
        insightCopy: copy.autoInsight,
      }),
    [data, spec.aggregation, isCurrency, lang, copy.autoInsight],
  )

  const donutCenterSummary = useMemo(() => {
    if (data.length === 0) return { label: copy.sumLabel, value: '0' }
    if (spec.aggregation === 'avg') {
      const avg =
        data.reduce((acc, item) => acc + item.value, 0) / data.length
      return {
        label: copy.avgLabel,
        value: formatCompactNumber(
          Math.round(avg * 100) / 100,
          isCurrency,
          lang,
        ),
      }
    }
    const total = data.reduce((acc, item) => acc + item.value, 0)
    return {
      label: copy.sumLabel,
      value: formatCompactNumber(total, isCurrency, lang),
    }
  }, [data, spec.aggregation, isCurrency, lang, copy.sumLabel, copy.avgLabel])

  // Pivot-Chart crisp styling (Light & Dark Mode — Deep Indigo #0F172A in Light)
  const gridStroke = isDark ? '#334155' : '#CBD5E1'
  const axisStroke = isDark ? '#94A3B8' : '#64748B'
  const tickFill = isDark ? '#E2E8F0' : '#334155'
  const axisLabelFill = isDark ? '#F1F5F9' : '#0F172A'
  const dataLabelFill = isDark ? '#F1F5F9' : '#0F172A'
  const cursorFill = isDark
    ? 'rgba(148, 163, 184, 0.1)'
    : 'rgba(15, 23, 42, 0.05)'

  const startEditTitle = () => {
    skipBlurRef.current = false
    setDraftTitle(displayedTitle)
    setIsEditingTitle(true)
  }

  const commitTitle = () => {
    const trimmed = draftTitle.trim()
    setIsEditingTitle(false)
    if (trimmed && trimmed !== displayedTitle) {
      onSaveTitle(spec.id, trimmed)
    }
  }

  const cancelEditTitle = () => {
    skipBlurRef.current = true
    setIsEditingTitle(false)
  }

  const handleTitleKeyDown = (event) => {
    if (event.key === 'Enter') {
      event.preventDefault()
      skipBlurRef.current = true
      commitTitle()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      cancelEditTitle()
    }
  }

  const handleTitleBlur = () => {
    if (skipBlurRef.current) {
      skipBlurRef.current = false
      return
    }
    commitTitle()
  }

  const handleDownloadPng = async () => {
    if (!cardRef.current || isDownloading) return
    if (onCheckDownloadAllowed && !onCheckDownloadAllowed()) {
      return
    }
    setIsDownloading(true)
    try {
      await exportNodeToPng(cardRef.current, {
        fileName: `${sanitizeExportFileName(displayedTitle)}.png`,
        pixelRatio: 2,
      })
      onDownloadCompleted?.()
    } catch (error) {
      onNotifyToast?.({
        type: 'error',
        title: errorCopy?.exportPngFailedTitle,
        message: errorCopy?.exportPngFailedMessage,
        detail: error?.message ? String(error.message) : undefined,
      })
    } finally {
      setIsDownloading(false)
    }
  }

  // Keep full X-axis category labels intact without ellipsis truncation
  const maxLabelLength = useMemo(
    () =>
      data.reduce(
        (maxLen, item) => Math.max(maxLen, String(item.name ?? '').length),
        0,
      ),
    [data],
  )
  const needsAngledTicks = data.length > 4 || maxLabelLength > 10
  const xAxisHeight = needsAngledTicks
    ? Math.min(96, Math.max(60, Math.round(maxLabelLength * 4.3)))
    : 34

  const formatDataLabel = (val) => {
    if (val === null || val === undefined || Number.isNaN(Number(val))) {
      return ''
    }
    return formatCompactNumber(Number(val), isCurrency, lang)
  }

  const isDenseTrend =
    (spec.chartType === 'line' || spec.chartType === 'area') && data.length > 24

  const xAxisConfig = {
    dataKey: 'name',
    tickFormatter: (val) => formatDisplayLabel(val),
    interval: isDenseTrend ? 'preserveStartEnd' : 0,
    angle: needsAngledTicks ? -30 : 0,
    textAnchor: needsAngledTicks ? 'end' : 'middle',
    height: xAxisHeight,
    tick: { fill: tickFill, fontSize: 11, fontWeight: 500 },
    axisLine: { stroke: axisStroke, strokeWidth: 1.25 },
    tickLine: { stroke: axisStroke, strokeWidth: 1 },
    label: xAxisTitle
      ? {
          value: xAxisTitle,
          position: 'bottom',
          offset: 16,
          fill: axisLabelFill,
          fontSize: 12,
          fontWeight: 600,
        }
      : undefined,
  }

  const yAxisConfig = {
    width: 68,
    allowDecimals: spec.aggregation === 'avg',
    tickFormatter: (val) => formatCompactNumber(val, isCurrency, lang),
    tick: { fill: tickFill, fontSize: 11, fontWeight: 500 },
    axisLine: { stroke: axisStroke, strokeWidth: 1.25 },
    tickLine: { stroke: axisStroke, strokeWidth: 1 },
    label: yAxisTitle
      ? {
          value: yAxisTitle,
          angle: -90,
          position: 'insideLeft',
          dx: -16,
          style: {
            textAnchor: 'middle',
            fill: axisLabelFill,
            fontSize: 12,
            fontWeight: 600,
          },
        }
      : undefined,
  }

  return (
    <section
      ref={cardRef}
      aria-label={displayedTitle}
      className="group/card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 data-[transparent-export=true]:overflow-visible data-[transparent-export=true]:border-0 data-[transparent-export=true]:bg-transparent data-[transparent-export=true]:shadow-none data-[transparent-export=true]:outline-none data-[transparent-export=true]:ring-0 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 dark:data-[transparent-export=true]:border-0 dark:data-[transparent-export=true]:bg-transparent dark:data-[transparent-export=true]:shadow-none sm:p-5 [&_.recharts-surface]:outline-none [&_.recharts-wrapper]:outline-none"
    >
      {/* Card Header with Inline Editable Title & Action Controls */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 flex-1 items-start gap-2.5">
          <span
            data-export-ignore="card"
            className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ring-1 ring-black/5 dark:ring-white/10"
            style={{
              backgroundColor: `${seriesColor}18`,
              color: seriesColor,
            }}
          >
            <ChartTypeIcon chartType={spec.chartType} className="h-4 w-4" />
          </span>

          <div className="min-w-0 flex-1">
            {isEditingTitle ? (
              <div className="space-y-1">
                <input
                  type="text"
                  autoFocus
                  value={draftTitle}
                  onChange={(event) => setDraftTitle(event.target.value)}
                  onKeyDown={handleTitleKeyDown}
                  onBlur={handleTitleBlur}
                  aria-label={copy.editTitleAriaLabel}
                  className="font-heading w-full rounded-lg border border-teal-500 bg-white px-2.5 py-1 text-sm font-bold text-slate-900 ring-2 ring-teal-500/25 outline-none dark:border-teal-400 dark:bg-slate-950 dark:text-slate-100 dark:ring-teal-400/25"
                />
                <p className="font-mono text-[10px] text-slate-400 dark:text-slate-500">
                  {copy.inlineTitleHint}
                </p>
              </div>
            ) : (
              <div className="group flex items-center gap-1.5">
                <h3
                  onClick={startEditTitle}
                  className="font-heading cursor-pointer truncate text-sm font-bold text-slate-900 transition-colors hover:text-teal-700 group-data-[transparent-export=true]/card:overflow-visible group-data-[transparent-export=true]/card:whitespace-normal dark:text-slate-100 dark:hover:text-teal-300"
                >
                  {displayedTitle}
                </h3>
                <button
                  type="button"
                  data-export-ignore="all"
                  onClick={startEditTitle}
                  aria-label={copy.editTitleAriaLabel}
                  title={copy.editTitleAriaLabel}
                  className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 dark:text-slate-500 dark:hover:bg-slate-800 dark:hover:text-teal-300 dark:focus-visible:outline-teal-400"
                >
                  <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <p className="mt-0.5 truncate text-xs text-slate-600 group-data-[transparent-export=true]/card:overflow-visible group-data-[transparent-export=true]/card:whitespace-normal dark:text-slate-300">
              {subtitle}
            </p>
            {isCappedToTop && (
              <p className="mt-1 font-mono text-[11px] font-medium text-[#0D9488] dark:text-teal-300">
                {copy.topCategoriesNotice
                  .replace('{limit}', String(topCategoryLimit))
                  .replace('{total}', totalUniqueCategories.toLocaleString())}
              </p>
            )}
            {sampledFromPoints && (
              <p className="mt-1 font-mono text-[11px] font-medium text-[#0D9488] dark:text-teal-300">
                {copy.sampledTrendNotice
                  .replace('{shown}', data.length.toLocaleString())
                  .replace('{total}', sampledFromPoints.toLocaleString())}
              </p>
            )}
          </div>
        </div>

        {/* Action Buttons — Excluded Automatically During PNG Capture */}
        <div
          data-export-ignore="all"
          className="flex shrink-0 items-center gap-1"
        >
          <button
            type="button"
            onClick={() => onEditChart(spec, displayedTitle)}
            aria-label={copy.editChartAriaLabel}
            title={copy.editChartAriaLabel}
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors hover:border-slate-200 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 dark:text-slate-500 dark:hover:border-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200 dark:focus-visible:outline-teal-400"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={isDownloading}
            onClick={handleDownloadPng}
            aria-label={
              isDownloading ? copy.downloadingLabel : copy.downloadChartAriaLabel
            }
            title={
              isDownloading ? copy.downloadingLabel : copy.downloadChartAriaLabel
            }
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors hover:border-teal-200 hover:bg-teal-50 hover:text-teal-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-teal-600 disabled:cursor-wait disabled:opacity-60 dark:text-slate-500 dark:hover:border-teal-500/30 dark:hover:bg-teal-950/50 dark:hover:text-teal-300 dark:focus-visible:outline-teal-400"
          >
            {isDownloading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>

          {!spec.isDefault && (
            <button
              type="button"
              onClick={() => onDelete(spec.id)}
              aria-label={copy.deleteChartAriaLabel}
              title={copy.deleteChartAriaLabel}
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-slate-400 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-rose-600 dark:text-slate-500 dark:hover:border-rose-500/30 dark:hover:bg-rose-950/50 dark:hover:text-rose-400 dark:focus-visible:outline-rose-400"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* Chart Area */}
      {data.length === 0 ? (
        <div className="flex h-80 flex-col items-center justify-center text-center text-xs text-slate-500 dark:text-slate-400">
          {copy.noChartData}
        </div>
      ) : spec.chartType === 'donut' ? (
        <div className="relative mt-3 h-[340px] w-full min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                innerRadius="42%"
                outerRadius="85%"
                paddingAngle={2}
                stroke="none"
                labelLine={false}
                label={donutLabelRenderer}
                isAnimationActive={false}
              >
                {data.map((entry, idx) => (
                  <Cell
                    key={`${entry.name}-${idx}`}
                    fill={donutPalette[idx % donutPalette.length]}
                  />
                ))}
              </Pie>
              <Tooltip
                content={
                  <CustomChartTooltip
                    spec={spec}
                    isCurrency={isCurrency}
                    lang={lang}
                    copy={copy}
                  />
                }
              />
            </PieChart>
          </ResponsiveContainer>

          {/* Compact Total Summary Inside Donut Center */}
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-2 text-center">
            <span className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              {donutCenterSummary.label}
            </span>
            <span className="font-mono mt-0.5 text-xl font-semibold tracking-tight text-[#0F172A] tabular-nums dark:text-slate-100 sm:text-2xl">
              {donutCenterSummary.value}
            </span>
          </div>
        </div>
      ) : (
        <div
          className={`mt-3 w-full min-w-0 ${
            needsAngledTicks ? 'h-[360px]' : 'h-[330px]'
          }`}
        >
          <ResponsiveContainer width="100%" height="100%">
            {spec.chartType === 'line' ? (
              <LineChart data={data} margin={CARTESIAN_CHART_MARGIN}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridStroke}
                />
                <XAxis {...xAxisConfig} />
                <YAxis {...yAxisConfig} />
                <Tooltip
                  content={
                    <CustomChartTooltip
                      spec={spec}
                      isCurrency={isCurrency}
                      lang={lang}
                      copy={copy}
                    />
                  }
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke={seriesColor}
                  strokeWidth={2.5}
                  dot={
                    isDenseTrend
                      ? false
                      : { r: 4, fill: seriesColor, strokeWidth: 0 }
                  }
                  activeDot={{ r: 5, fill: seriesColor }}
                  animationDuration={isDenseTrend ? 0 : 350}
                >
                  {!isDenseTrend && (
                    <LabelList
                      dataKey="value"
                      position="top"
                      offset={10}
                      formatter={formatDataLabel}
                      style={{
                        fill: dataLabelFill,
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                </Line>
              </LineChart>
            ) : spec.chartType === 'area' ? (
              <AreaChart data={data} margin={CARTESIAN_CHART_MARGIN}>
                <defs>
                  <linearGradient
                    id={areaGradientId}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop
                      offset="5%"
                      stopColor={seriesColor}
                      stopOpacity={isDark ? 0.42 : 0.3}
                    />
                    <stop
                      offset="95%"
                      stopColor={seriesColor}
                      stopOpacity={0.02}
                    />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridStroke}
                />
                <XAxis {...xAxisConfig} />
                <YAxis {...yAxisConfig} />
                <Tooltip
                  content={
                    <CustomChartTooltip
                      spec={spec}
                      isCurrency={isCurrency}
                      lang={lang}
                      copy={copy}
                    />
                  }
                />
                <Area
                  type="monotone"
                  dataKey="value"
                  stroke={seriesColor}
                  strokeWidth={2.5}
                  fill={`url(#${areaGradientId})`}
                  activeDot={{ r: 5, fill: seriesColor }}
                  animationDuration={isDenseTrend ? 0 : 350}
                >
                  {!isDenseTrend && (
                    <LabelList
                      dataKey="value"
                      position="top"
                      offset={10}
                      formatter={formatDataLabel}
                      style={{
                        fill: dataLabelFill,
                        fontSize: 11,
                        fontWeight: 600,
                      }}
                    />
                  )}
                </Area>
              </AreaChart>
            ) : (
              <BarChart data={data} margin={CARTESIAN_CHART_MARGIN}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={gridStroke}
                />
                <XAxis {...xAxisConfig} />
                <YAxis {...yAxisConfig} />
                <Tooltip
                  cursor={{ fill: cursorFill }}
                  content={
                    <CustomChartTooltip
                      spec={spec}
                      isCurrency={isCurrency}
                      lang={lang}
                      copy={copy}
                    />
                  }
                />
                <Bar
                  dataKey="value"
                  fill={seriesColor}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={44}
                  animationDuration={350}
                >
                  <LabelList
                    dataKey="value"
                    position="top"
                    offset={8}
                    formatter={formatDataLabel}
                    style={{
                      fill: dataLabelFill,
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  />
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      )}

      {/* Auto-Insight Summary Box */}
      <div
        data-tour="bi-auto-insight"
        data-export-ignore="card"
        className="mt-3 flex items-start gap-2.5 rounded-xl border border-slate-200/95 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed transition-colors duration-200 dark:border-white/10 dark:bg-[#0F172A]/85"
      >
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30">
          <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <p className="min-w-0 flex-1 text-pretty text-slate-700 dark:text-slate-200">
          <span className="mr-1.5 font-semibold text-[#0F172A] dark:text-white">
            {copy.autoInsight.label}:
          </span>
          <span>{autoInsightText}</span>
        </p>
      </div>

      {excludedRows > 0 && (
        <p
          data-export-ignore="card"
          className="mt-3 flex items-start gap-1.5 border-t border-slate-100 pt-3 text-[11px] text-slate-500 dark:border-slate-800 dark:text-slate-400"
        >
          <Info
            className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400 dark:text-slate-500"
            aria-hidden="true"
          />
          <span>
            {copy.excludedInvalidNote.replace(
              '{count}',
              excludedRows.toLocaleString(),
            )}
          </span>
        </p>
      )}
    </section>
  )
}

export default memo(BiChartCard)
