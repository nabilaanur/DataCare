import { detectDatasetDomain } from './businessImpact.js'
import { detectPrimaryKeyColumn } from './qcValidator.js'

const EXCLUDED_CATEGORICAL_NAMES = new Set([
  'email',
  'surel',
  'phone',
  'no_hp',
  'telepon',
  'full_name',
  'name',
  'nama',
  'product_name',
  'nama_produk',
  'date',
  'tanggal',
  'price',
  'harga',
  'stock',
  'stok',
  'discount_pct',
  'discount',
  'diskon',
  'monthly_spend',
  'age',
  'usia',
])

const EXCLUDED_NUMERIC_NAMES = new Set([
  'phone',
  'no_hp',
  'telepon',
  'date',
  'tanggal',
  'email',
  'surel',
  'sku',
  'id',
  'respondent_id',
  'applicant_id',
])

const CURRENCY_COLUMN_NAMES = new Set([
  'price',
  'harga',
  'monthly_spend',
  'revenue',
  'sales',
  'omzet',
  'salary',
  'gaji',
  'cost',
  'biaya',
  'amount',
  'total_harga',
])

const PREFERRED_CATEGORICAL_ORDER = [
  'category',
  'kategori',
  'department',
  'departemen',
  'region',
  'wilayah',
  'status',
  'stage',
  'tahap',
  'document_status',
  'dokumen',
  'satisfaction_score',
  'rating',
  'score',
  'skor',
  'grade',
  'segment',
  'channel',
  'type',
  'tipe',
  'city',
  'kota',
]

export function parseNumericValue(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN
  }
  if (value === null || value === undefined) return Number.NaN
  const str = String(value).trim()
  if (!str) return Number.NaN
  const normalized = str.replace(/,/g, '')
  const num = Number(normalized)
  return Number.isFinite(num) ? num : Number.NaN
}

export function isCurrencyColumn(columnName) {
  if (!columnName) return false
  return CURRENCY_COLUMN_NAMES.has(columnName.trim().toLowerCase())
}

function findColumn(columns, candidates) {
  const candidateSet = new Set(candidates)
  return (
    columns.find((col) => candidateSet.has(col.trim().toLowerCase())) ?? null
  )
}

const MAX_CATEGORY_ITEMS = 15
const MAX_TREND_POINTS = 100
const TARGET_SAMPLED_POINTS = 60

export const EMPTY_CATEGORY_TOKEN = '__DATACARE_EMPTY__'
export const OTHERS_CATEGORY_TOKEN = '__DATACARE_OTHERS__'

function formatCategoryKey(rawValue) {
  if (
    rawValue === null ||
    rawValue === undefined ||
    String(rawValue).trim() === ''
  ) {
    return { key: EMPTY_CATEGORY_TOKEN, label: EMPTY_CATEGORY_TOKEN, isEmpty: true }
  }
  const rawStr = String(rawValue)
  return { key: rawStr, label: rawStr, isEmpty: false }
}

export function detectNumericColumns(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const primaryKeyCol = detectPrimaryKeyColumn(columns)

  return columns.filter((col) => {
    const lower = col.trim().toLowerCase()
    if (col === primaryKeyCol || EXCLUDED_NUMERIC_NAMES.has(lower)) {
      return false
    }

    let nonEmpty = 0
    let validNum = 0

    rows.forEach((row) => {
      const raw = row[col]
      if (raw === null || raw === undefined || String(raw).trim() === '') {
        return
      }
      nonEmpty += 1
      if (!Number.isNaN(parseNumericValue(raw))) {
        validNum += 1
      }
    })

    return nonEmpty > 0 && validNum / nonEmpty >= 0.6
  })
}

export function detectCategoricalColumns(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const primaryKeyCol = detectPrimaryKeyColumn(columns)
  const totalRows = rows.length

  const candidates = []

  columns.forEach((col) => {
    const lower = col.trim().toLowerCase()
    if (col === primaryKeyCol || EXCLUDED_CATEGORICAL_NAMES.has(lower)) {
      return
    }

    const uniqueValues = new Set()
    let nonEmptyCount = 0
    let numericCount = 0

    rows.forEach((row) => {
      const raw = row[col]
      if (raw === null || raw === undefined || String(raw).trim() === '') {
        return
      }
      nonEmptyCount += 1
      uniqueValues.add(String(raw))
      if (!Number.isNaN(parseNumericValue(raw))) {
        numericCount += 1
      }
    })

    if (nonEmptyCount === 0) return

    const uniqueCount = uniqueValues.size
    const isPreferred = PREFERRED_CATEGORICAL_ORDER.includes(lower)
    const isMostlyNumeric = numericCount / nonEmptyCount >= 0.85

    const maxAllowedUnique = isPreferred
      ? Math.max(15, Math.ceil(totalRows * 0.85))
      : Math.min(15, Math.max(4, Math.floor(totalRows * 0.75)))

    if (uniqueCount > maxAllowedUnique) return
    if (isMostlyNumeric && !isPreferred && uniqueCount > 10) return

    const priorityIndex = PREFERRED_CATEGORICAL_ORDER.indexOf(lower)
    const score =
      (priorityIndex !== -1 ? 1000 - priorityIndex * 20 : 100) -
      Math.abs(uniqueCount - 5)

    candidates.push({
      column: col,
      uniqueCount,
      score,
    })
  })

  candidates.sort((a, b) => b.score - a.score)
  return candidates.map((item) => item.column)
}

/**
 * Builds the 2 default chart specs for the currently active dataset.
 */
export function buildDefaultChartSpecs(dataset) {
  const columns = dataset?.columns ?? []
  const domain = detectDatasetDomain(dataset)

  const categoryCol = findColumn(columns, ['category', 'kategori'])
  const stockCol = findColumn(columns, ['stock', 'stok'])
  const priceCol = findColumn(columns, ['price', 'harga'])
  const statusCol = findColumn(columns, ['status'])

  // Preset 1 (E-Commerce SKU) or datasets with category + stock/price
  if (domain === 'ecommerce' && categoryCol && (stockCol || priceCol)) {
    const firstSpec = {
      id: 'default-1',
      isDefault: true,
      defaultKind: stockCol ? 'ecommerce-stock' : 'ecommerce-price',
      chartType: 'bar',
      categoryColumn: categoryCol,
      aggregation: 'sum',
      valueColumn: stockCol ?? priceCol,
      xAxisLabel: '',
      yAxisLabel: '',
      chartColor: '#00B4F0',
    }

    let secondSpec
    if (statusCol) {
      secondSpec = {
        id: 'default-2',
        isDefault: true,
        defaultKind: 'ecommerce-status',
        chartType: 'donut',
        categoryColumn: statusCol,
        aggregation: 'count',
        valueColumn: null,
        xAxisLabel: '',
        yAxisLabel: '',
        chartColor: '#00B4F0',
      }
    } else {
      const otherCats = detectCategoricalColumns(dataset).filter(
        (col) => col !== categoryCol,
      )
      secondSpec =
        otherCats.length > 0
          ? {
              id: 'default-2',
              isDefault: true,
              defaultKind: 'distribution',
              chartType: 'donut',
              categoryColumn: otherCats[0],
              aggregation: 'count',
              valueColumn: null,
              xAxisLabel: '',
              yAxisLabel: '',
              chartColor: '#00B4F0',
            }
          : {
              id: 'default-2',
              isDefault: true,
              defaultKind: 'qc-status',
              fallbackKind: 'qc-status',
              chartType: 'donut',
              categoryColumn: null,
              aggregation: 'count',
              valueColumn: null,
              xAxisLabel: '',
              yAxisLabel: '',
              chartColor: '#00B4F0',
            }
    }

    return [firstSpec, secondSpec]
  }

  // Preset 2 (Survey), Preset 3 (HR), or general uploaded datasets
  const categoricalCols = detectCategoricalColumns(dataset)

  if (categoricalCols.length >= 2) {
    return [
      {
        id: 'default-1',
        isDefault: true,
        defaultKind: 'distribution',
        chartType: 'bar',
        categoryColumn: categoricalCols[0],
        aggregation: 'count',
        valueColumn: null,
        xAxisLabel: '',
        yAxisLabel: '',
        chartColor: '#00B4F0',
      },
      {
        id: 'default-2',
        isDefault: true,
        defaultKind: 'distribution',
        chartType: 'donut',
        categoryColumn: categoricalCols[1],
        aggregation: 'count',
        valueColumn: null,
        xAxisLabel: '',
        yAxisLabel: '',
        chartColor: '#00B4F0',
      },
    ]
  }

  if (categoricalCols.length === 1) {
    return [
      {
        id: 'default-1',
        isDefault: true,
        defaultKind: 'distribution',
        chartType: 'bar',
        categoryColumn: categoricalCols[0],
        aggregation: 'count',
        valueColumn: null,
        xAxisLabel: '',
        yAxisLabel: '',
        chartColor: '#00B4F0',
      },
      {
        id: 'default-2',
        isDefault: true,
        defaultKind: 'qc-status',
        fallbackKind: 'qc-status',
        chartType: 'donut',
        categoryColumn: null,
        aggregation: 'count',
        valueColumn: null,
        xAxisLabel: '',
        yAxisLabel: '',
        chartColor: '#00B4F0',
      },
    ]
  }

  return [
    {
      id: 'default-1',
      isDefault: true,
      defaultKind: 'qc-columns',
      fallbackKind: 'qc-columns',
      chartType: 'bar',
      categoryColumn: null,
      aggregation: 'count',
      valueColumn: null,
      xAxisLabel: '',
      yAxisLabel: '',
      chartColor: '#00B4F0',
    },
    {
      id: 'default-2',
      isDefault: true,
      defaultKind: 'qc-status',
      fallbackKind: 'qc-status',
      chartType: 'donut',
      categoryColumn: null,
      aggregation: 'count',
      valueColumn: null,
      xAxisLabel: '',
      yAxisLabel: '',
      chartColor: '#00B4F0',
    },
  ]
}

function buildQcStatusDistribution(qcReport) {
  const rowResults = qcReport?.rowResults ?? []
  let clean = 0
  let warningOnly = 0
  let error = 0

  for (let i = 0; i < rowResults.length; i += 1) {
    const res = rowResults[i]
    if (res.hasError) {
      error += 1
    } else if (res.hasWarning) {
      warningOnly += 1
    } else {
      clean += 1
    }
  }

  const total = rowResults.length
  return [
    { name: 'clean', rawName: 'clean', qcStatusKey: 'clean', value: clean, rowCount: clean, tone: 'clean' },
    {
      name: 'warning',
      rawName: 'warning',
      qcStatusKey: 'warning',
      value: warningOnly,
      rowCount: warningOnly,
      tone: 'warning',
    },
    { name: 'error', rawName: 'error', qcStatusKey: 'error', value: error, rowCount: error, tone: 'error' },
  ]
    .filter((item) => item.value > 0)
    .map((item) => ({
      ...item,
      sharePercent: total === 0 ? 0 : Math.round((item.value / total) * 100),
    }))
}

function buildQcIssuesPerColumn(dataset, qcReport) {
  const columns = dataset?.columns ?? []
  const rowResults = qcReport?.rowResults ?? []
  const counts = new Map()

  columns.forEach((col) => counts.set(col, 0))
  rowResults.forEach((res) => {
    Object.keys(res.cells ?? {}).forEach((col) => {
      counts.set(col, (counts.get(col) ?? 0) + 1)
    })
  })

  const sorted = Array.from(counts.entries())
    .map(([col, value]) => ({
      name: col,
      rawName: col,
      value,
      rowCount: value,
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value)

  return {
    data: sorted.slice(0, MAX_CATEGORY_ITEMS),
    totalUniqueCategories: sorted.length,
    isCappedToTop: sorted.length > MAX_CATEGORY_ITEMS,
  }
}

function downsampleSequentialSeries(items, aggregation, targetPoints) {
  const count = items.length
  if (count <= targetPoints) return items

  const bucketSize = count / targetPoints
  const sampled = []

  for (let i = 0; i < targetPoints; i += 1) {
    const start = Math.floor(i * bucketSize)
    const end =
      i === targetPoints - 1
        ? count
        : Math.max(start + 1, Math.floor((i + 1) * bucketSize))
    const slice = items.slice(start, end)
    if (slice.length === 0) continue

    const totalRows = slice.reduce((acc, item) => acc + item.rowCount, 0)
    const totalValid = slice.reduce(
      (acc, item) => acc + (item.validValueCount ?? item.rowCount),
      0,
    )
    let value
    if (aggregation === 'avg') {
      const sumAvg = slice.reduce((acc, item) => acc + item.value, 0)
      value = Math.round((sumAvg / slice.length) * 100) / 100
    } else {
      const sumVal = slice.reduce((acc, item) => acc + item.value, 0)
      value = Math.round(sumVal * 100) / 100
    }

    const first = slice[0]
    const last = slice[slice.length - 1]
    const label =
      slice.length === 1 || first.name === last.name
        ? first.name
        : `${first.name} – ${last.name}`

    sampled.push({
      name: first.name,
      rawName: label,
      isEmpty: false,
      value,
      rowCount: totalRows,
      validValueCount: totalValid,
    })
  }

  return sampled
}

function shouldSortSequentially(chartType, categoryColumn, items) {
  if (chartType !== 'line' && chartType !== 'area') return false
  const lower = String(categoryColumn ?? '').trim().toLowerCase()
  if (lower === 'date' || lower === 'tanggal') return true

  const nonEmpty = items.filter((item) => !item.isEmpty)
  if (nonEmpty.length === 0) return false
  const numericMatches = nonEmpty.filter(
    (item) => !Number.isNaN(parseNumericValue(item.rawName)),
  )
  return numericMatches.length / nonEmpty.length >= 0.75
}

/**
 * Computes chart series data in real time for any default or custom chart spec.
 * Uses language-independent sentinel tokens so UI theme/language toggles do not
 * force re-aggregation of large datasets.
 */
export function computeChartSeries(dataset, qcReport, spec) {
  if (spec.fallbackKind === 'qc-status') {
    const data = buildQcStatusDistribution(qcReport)
    return {
      data,
      excludedRows: 0,
      isCurrency: false,
      totalUniqueCategories: data.length,
      topCategoryLimit: MAX_CATEGORY_ITEMS,
      isCappedToTop: false,
      sampledFromPoints: null,
    }
  }

  if (spec.fallbackKind === 'qc-columns') {
    const res = buildQcIssuesPerColumn(dataset, qcReport)
    return {
      data: res.data,
      excludedRows: 0,
      isCurrency: false,
      totalUniqueCategories: res.totalUniqueCategories,
      topCategoryLimit: MAX_CATEGORY_ITEMS,
      isCappedToTop: res.isCappedToTop,
      sampledFromPoints: null,
    }
  }

  const rows = dataset?.rows ?? []
  const categoryCol = spec.categoryColumn
  const aggregation = spec.aggregation ?? 'count'
  const valueCol = spec.valueColumn
  const useNumericAgg =
    (aggregation === 'sum' || aggregation === 'avg') && Boolean(valueCol)

  if (!categoryCol || rows.length === 0) {
    return {
      data: [],
      excludedRows: 0,
      isCurrency: false,
      totalUniqueCategories: 0,
      topCategoryLimit: MAX_CATEGORY_ITEMS,
      isCappedToTop: false,
      sampledFromPoints: null,
    }
  }

  const buckets = new Map()
  let excludedRows = 0

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i]
    const { key, label, isEmpty } = formatCategoryKey(row[categoryCol])

    let bucket = buckets.get(key)
    if (!bucket) {
      bucket = {
        name: label,
        rawName: label,
        isEmpty,
        rowCount: 0,
        validValueCount: 0,
        sumValue: 0,
      }
      buckets.set(key, bucket)
    }

    bucket.rowCount += 1

    if (useNumericAgg) {
      const num = parseNumericValue(row[valueCol])
      // Ignore empty, NaN, or negative values so charts remain credible and unbroken
      if (!Number.isNaN(num) && num >= 0) {
        bucket.sumValue += num
        bucket.validValueCount += 1
      } else {
        excludedRows += 1
      }
    }
  }

  let items = Array.from(buckets.values()).map((bucket) => {
    let value = bucket.rowCount
    if (aggregation === 'sum' && useNumericAgg) {
      value = Math.round(bucket.sumValue * 100) / 100
    } else if (aggregation === 'avg' && useNumericAgg) {
      value =
        bucket.validValueCount > 0
          ? Math.round((bucket.sumValue / bucket.validValueCount) * 100) / 100
          : 0
    }

    return {
      name: bucket.name,
      rawName: bucket.rawName,
      isEmpty: bucket.isEmpty,
      value,
      rowCount: bucket.rowCount,
      validValueCount: bucket.validValueCount,
    }
  })

  // For avg/sum on donut, drop 0-value slices only if there are positive slices so pie renders cleanly
  if (spec.chartType === 'donut' && useNumericAgg) {
    const positiveItems = items.filter((item) => item.value > 0)
    if (positiveItems.length > 0) {
      items = positiveItems
    }
  }

  const totalUniqueCategories = items.length
  const isSequentialTrend = shouldSortSequentially(
    spec.chartType,
    categoryCol,
    items,
  )

  if (isSequentialTrend) {
    items.sort((a, b) => {
      if (a.isEmpty !== b.isEmpty) return a.isEmpty ? 1 : -1
      const numA = parseNumericValue(a.rawName)
      const numB = parseNumericValue(b.rawName)
      if (!Number.isNaN(numA) && !Number.isNaN(numB)) {
        return numA - numB
      }
      return a.rawName.localeCompare(b.rawName)
    })
  } else {
    items.sort((a, b) => {
      if (b.value !== a.value) return b.value - a.value
      return a.name.localeCompare(b.name)
    })
  }

  let isCappedToTop = false
  let sampledFromPoints = null

  if (isSequentialTrend) {
    // Smoothly downsample dense time/numeric trends (> 100 points) to ~60 buckets
    if (items.length > MAX_TREND_POINTS) {
      sampledFromPoints = items.length
      items = downsampleSequentialSeries(
        items,
        aggregation,
        TARGET_SAMPLED_POINTS,
      )
    }
  } else if (items.length > MAX_CATEGORY_ITEMS) {
    // Cap all categorical charts (Bar, Donut, categorical Line/Area) to Top 15 (+ Others for additive metrics)
    isCappedToTop = true
    if (aggregation === 'avg') {
      items = items.slice(0, MAX_CATEGORY_ITEMS)
    } else {
      const head = items.slice(0, MAX_CATEGORY_ITEMS)
      const tail = items.slice(MAX_CATEGORY_ITEMS)
      const tailValue =
        Math.round(tail.reduce((acc, item) => acc + item.value, 0) * 100) / 100
      const tailRows = tail.reduce((acc, item) => acc + item.rowCount, 0)
      items = [
        ...head,
        {
          name: OTHERS_CATEGORY_TOKEN,
          rawName: OTHERS_CATEGORY_TOKEN,
          isEmpty: false,
          isOthers: true,
          value: tailValue,
          rowCount: tailRows,
          validValueCount: tailRows,
        },
      ]
    }
  }

  const totalMetric = items.reduce(
    (acc, item) => acc + Math.max(0, item.value),
    0,
  )
  const finalData = items.map((item) => ({
    ...item,
    sharePercent:
      totalMetric === 0
        ? 0
        : Math.round((Math.max(0, item.value) / totalMetric) * 100),
  }))

  return {
    data: finalData,
    excludedRows,
    isCurrency: useNumericAgg && isCurrencyColumn(valueCol),
    totalUniqueCategories,
    topCategoryLimit: MAX_CATEGORY_ITEMS,
    isCappedToTop,
    sampledFromPoints,
  }
}
