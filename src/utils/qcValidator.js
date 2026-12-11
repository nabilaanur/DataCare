const ISO_DATE_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

const CATEGORICAL_COLUMN_NAMES = new Set([
  'category',
  'kategori',
  'region',
  'wilayah',
  'department',
  'departemen',
])

function isEmptyValue(value) {
  return value === null || value === undefined || String(value).trim() === ''
}

function parseNumericValue(value) {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : Number.NaN
  }
  const str = String(value).trim()
  if (!str) return Number.NaN
  const normalized = str.replace(/,/g, '')
  const num = Number(normalized)
  return Number.isFinite(num) ? num : Number.NaN
}

function isValidIsoCalendarDate(value) {
  const match = ISO_DATE_REGEX.exec(value)
  if (!match) return false

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  )
}

export function detectPrimaryKeyColumn(columns) {
  if (!Array.isArray(columns) || columns.length === 0) return null

  const idMatch = columns.find((col) => {
    const lower = col.trim().toLowerCase()
    return (
      lower === 'id' ||
      lower === 'sku' ||
      lower.includes('sku') ||
      /(^|[_\-\s])id($|[_\-\s])/.test(lower) ||
      lower.endsWith('_id')
    )
  })

  return idMatch ?? columns[0]
}

function toTitleCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

function isTitleCaseLike(text) {
  const words = text.split(' ').filter(Boolean)
  if (words.length === 0) return false
  return words.every(
    (word) =>
      word.charAt(0) === word.charAt(0).toUpperCase() &&
      word.slice(1) === word.slice(1).toLowerCase(),
  )
}

function buildCategoricalConsistencyMap(rows, column) {
  const groupVariants = new Map()
  let titleCaseCount = 0
  let totalNonEmpty = 0

  rows.forEach((row) => {
    const raw = row[column]
    if (isEmptyValue(raw)) return
    const trimmed = String(raw).trim()
    const collapsed = trimmed.replace(/\s+/g, ' ')
    const canonicalKey = collapsed.toLowerCase()

    totalNonEmpty += 1
    if (isTitleCaseLike(collapsed)) {
      titleCaseCount += 1
    }

    if (!groupVariants.has(canonicalKey)) {
      groupVariants.set(canonicalKey, new Map())
    }
    const counts = groupVariants.get(canonicalKey)
    counts.set(collapsed, (counts.get(collapsed) ?? 0) + 1)
  })

  const canonicalFormByKey = new Map()
  groupVariants.forEach((counts, key) => {
    let bestVariant = null
    let bestScore = -1

    counts.forEach((count, variant) => {
      // Prefer Title Case variants when counts are tied or close
      const titleBonus = isTitleCaseLike(variant) ? 0.5 : 0
      const score = count + titleBonus
      if (score > bestScore) {
        bestScore = score
        bestVariant = variant
      }
    })

    canonicalFormByKey.set(key, bestVariant ?? toTitleCase(key))
  })

  const columnPrefersTitleCase =
    totalNonEmpty >= 3 && titleCaseCount / totalNonEmpty >= 0.5

  return { canonicalFormByKey, columnPrefersTitleCase }
}

/**
 * Validates every row and cell in a loaded dataset.
 * Returns structured issue codes so the UI can translate messages dynamically.
 */
export function validateDataset(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []

  const lowerToOriginalCol = new Map()
  columns.forEach((col) => {
    const key = col.trim().toLowerCase()
    if (!lowerToOriginalCol.has(key)) {
      lowerToOriginalCol.set(key, col)
    }
  })

  const primaryKeyCol = detectPrimaryKeyColumn(columns)
  const stockCol = lowerToOriginalCol.get('stock') ?? null
  const statusCol = lowerToOriginalCol.get('status') ?? null

  // Count duplicate occurrences for primary ID/SKU column
  const idOccurrences = new Map()
  if (primaryKeyCol) {
    rows.forEach((row) => {
      const raw = row[primaryKeyCol]
      if (isEmptyValue(raw)) return
      const key = String(raw).trim().toLowerCase()
      idOccurrences.set(key, (idOccurrences.get(key) ?? 0) + 1)
    })
  }

  // Precompute consistency maps for categorical columns
  const categoricalMaps = new Map()
  columns.forEach((col) => {
    const lower = col.trim().toLowerCase()
    if (CATEGORICAL_COLUMN_NAMES.has(lower)) {
      categoricalMaps.set(col, buildCategoricalConsistencyMap(rows, col))
    }
  })

  let errorCellCount = 0
  let warningCellCount = 0
  let validRowCount = 0 // 100% free of critical errors
  let cleanRowCount = 0 // 0 errors and 0 warnings
  let problematicRowCount = 0

  const rowResults = rows.map((row) => {
    const cells = {}
    let rowErrorCells = 0
    let rowWarningCells = 0

    columns.forEach((col) => {
      const lowerCol = col.trim().toLowerCase()
      const rawValue = row[col]
      const issues = []

      // 1. General Rule: Missing Value
      if (isEmptyValue(rawValue)) {
        issues.push({ severity: 'error', code: 'missingValue' })
      } else {
        const rawStr = String(rawValue)
        const trimmed = rawStr.trim()

        // 2. General Rule: Duplicate ID / SKU
        if (col === primaryKeyCol) {
          const dupCount = idOccurrences.get(trimmed.toLowerCase()) ?? 0
          if (dupCount > 1) {
            issues.push({
              severity: 'error',
              code: 'duplicateId',
              params: { column: col, value: trimmed, count: dupCount },
            })
          }
        }

        // 3. General Rule: Leading or trailing whitespace
        if (typeof rawValue === 'string' && rawStr !== trimmed) {
          issues.push({ severity: 'warning', code: 'extraWhitespace' })
        }

        // 4. Specific E-Commerce Rules
        if (lowerCol === 'price') {
          const num = parseNumericValue(rawValue)
          if (Number.isNaN(num)) {
            issues.push({ severity: 'error', code: 'invalidNumber' })
          } else if (num <= 0) {
            issues.push({ severity: 'error', code: 'priceNonPositive' })
          }
        }

        if (lowerCol === 'discount_pct') {
          const num = parseNumericValue(rawValue)
          if (Number.isNaN(num)) {
            issues.push({ severity: 'error', code: 'invalidNumber' })
          } else if (num < 0 || num > 100) {
            issues.push({ severity: 'error', code: 'discountOutOfRange' })
          }
        }

        if (lowerCol === 'stock') {
          const num = parseNumericValue(rawValue)
          if (Number.isNaN(num)) {
            issues.push({ severity: 'error', code: 'invalidNumber' })
          } else if (num < 0) {
            issues.push({ severity: 'error', code: 'negativeStock' })
          } else if (
            num === 0 &&
            statusCol &&
            !isEmptyValue(row[statusCol]) &&
            String(row[statusCol]).trim().toLowerCase() === 'active'
          ) {
            issues.push({ severity: 'warning', code: 'zeroStockActive' })
          }
        }

        // 5. Specific Survey Rules
        if (lowerCol === 'satisfaction_score') {
          const num = parseNumericValue(rawValue)
          if (Number.isNaN(num)) {
            issues.push({ severity: 'error', code: 'invalidNumber' })
          } else if (num < 1 || num > 5) {
            issues.push({
              severity: 'error',
              code: 'satisfactionOutOfRange',
            })
          }
        }

        if (lowerCol === 'date') {
          if (!isValidIsoCalendarDate(trimmed)) {
            issues.push({ severity: 'warning', code: 'invalidDateFormat' })
          }
        }

        if (lowerCol === 'age') {
          const num = parseNumericValue(rawValue)
          if (Number.isNaN(num)) {
            issues.push({ severity: 'error', code: 'invalidNumber' })
          } else if (num <= 0 || num > 120) {
            issues.push({ severity: 'error', code: 'ageOutOfRange' })
          }
        }

        // 6. Specific HR Rules
        if (lowerCol === 'email') {
          if (!EMAIL_REGEX.test(trimmed)) {
            issues.push({ severity: 'error', code: 'invalidEmail' })
          }
        }

        if (lowerCol === 'phone') {
          if (/[a-zA-Z]/.test(trimmed)) {
            issues.push({ severity: 'error', code: 'phoneContainsLetters' })
          } else {
            const digits = trimmed.replace(/\D/g, '')
            if (digits.length < 10 || /^(\d)\1+$/.test(digits)) {
              issues.push({ severity: 'error', code: 'phoneInvalidLength' })
            }
          }
        }

        // 7. Categorical Text Consistency (category, region, department)
        if (categoricalMaps.has(col)) {
          const { canonicalFormByKey, columnPrefersTitleCase } =
            categoricalMaps.get(col)
          const collapsed = trimmed.replace(/\s+/g, ' ')
          const canonical = canonicalFormByKey.get(collapsed.toLowerCase())
          const hasMultiSpace = /\s{2,}/.test(trimmed)
          const differsFromCanonical = Boolean(
            canonical && collapsed !== canonical,
          )
          const isAllCapsAbbrev =
            columnPrefersTitleCase &&
            /^[A-Z]{2,5}$/.test(collapsed) &&
            collapsed !== canonical
          const isUnexpectedAllCapsOrLower =
            columnPrefersTitleCase &&
            collapsed.length >= 2 &&
            (collapsed === collapsed.toUpperCase() ||
              collapsed === collapsed.toLowerCase())

          if (
            hasMultiSpace ||
            differsFromCanonical ||
            isAllCapsAbbrev ||
            isUnexpectedAllCapsOrLower
          ) {
            issues.push({
              severity: 'warning',
              code:
                lowerCol === 'category' || lowerCol === 'kategori'
                  ? 'inconsistentCategory'
                  : 'inconsistentText',
              params: {
                expected:
                  differsFromCanonical && canonical
                    ? canonical
                    : toTitleCase(collapsed),
              },
            })
          }
        }
      }

      if (issues.length > 0) {
        const severity = issues.some((issue) => issue.severity === 'error')
          ? 'error'
          : 'warning'

        cells[col] = { severity, issues }

        if (severity === 'error') {
          rowErrorCells += 1
          errorCellCount += 1
        } else {
          rowWarningCells += 1
          warningCellCount += 1
        }
      }
    })

    const hasError = rowErrorCells > 0
    const hasWarning = rowWarningCells > 0
    const hasIssues = hasError || hasWarning

    if (!hasError) {
      validRowCount += 1
    }
    if (!hasIssues) {
      cleanRowCount += 1
    } else {
      problematicRowCount += 1
    }

    return {
      hasError,
      hasWarning,
      hasIssues,
      errorCellCount: rowErrorCells,
      warningCellCount: rowWarningCells,
      cells,
    }
  })

  const totalRows = rows.length
  const healthScore =
    totalRows === 0 ? 100 : Math.round((validRowCount / totalRows) * 100)

  return {
    summary: {
      totalRows,
      validRowCount,
      cleanRowCount,
      problematicRowCount,
      errorCellCount,
      warningCellCount,
      healthScore,
      primaryKeyCol,
    },
    rowResults,
    stockCol,
    statusCol,
  }
}

export function formatIssueMessage(issue, issueMessages) {
  const template = issueMessages?.[issue.code] ?? issue.code
  if (!issue.params) return template

  return Object.entries(issue.params).reduce(
    (text, [key, val]) => text.replaceAll(`{${key}}`, String(val)),
    template,
  )
}
