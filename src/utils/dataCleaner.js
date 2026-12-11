import { detectPrimaryKeyColumn } from './qcValidator.js'

const ISO_DATE_REGEX = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/

const CATEGORICAL_COLUMNS = new Set([
  'category',
  'kategori',
  'region',
  'wilayah',
  'department',
  'departemen',
])

const DATE_COLUMNS = new Set(['date', 'tanggal'])

const MONTH_MAP = {
  jan: 1,
  january: 1,
  januari: 1,
  feb: 2,
  february: 2,
  februari: 2,
  mar: 3,
  march: 3,
  maret: 3,
  apr: 4,
  april: 4,
  may: 5,
  mei: 5,
  jun: 6,
  june: 6,
  juni: 6,
  jul: 7,
  july: 7,
  juli: 7,
  aug: 8,
  august: 8,
  agu: 8,
  agt: 8,
  agustus: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  okt: 10,
  oktober: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
  des: 12,
  desember: 12,
}

function pad2(num) {
  return String(num).padStart(2, '0')
}

function buildIsoDateIfValid(year, month, day) {
  if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return null
  }
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return `${year}-${pad2(month)}-${pad2(day)}`
}

function normalizeDateToIso(rawValue) {
  const trimmed = String(rawValue).trim()
  if (!trimmed || ISO_DATE_REGEX.test(trimmed)) {
    return null
  }

  // 1. YYYY.MM.DD or YYYY/MM/DD
  let match = /^(\d{4})[./](\d{1,2})[./](\d{1,2})$/.exec(trimmed)
  if (match) {
    return buildIsoDateIfValid(
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
    )
  }

  // 2. DD/MM/YYYY or MM/DD/YYYY (slash separated — defaults to DD/MM/YYYY)
  match = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed)
  if (match) {
    const first = Number(match[1])
    const second = Number(match[2])
    const year = Number(match[3])
    if (second > 12 && first <= 12) {
      return buildIsoDateIfValid(year, first, second)
    }
    return buildIsoDateIfValid(year, second, first)
  }

  // 3. DD-MM-YYYY or MM-DD-YYYY (hyphen separated)
  match = /^(\d{1,2})-(\d{1,2})-(\d{4})$/.exec(trimmed)
  if (match) {
    const first = Number(match[1])
    const second = Number(match[2])
    const year = Number(match[3])
    if (first > 12 && second <= 12) {
      return buildIsoDateIfValid(year, second, first)
    }
    if (second > 12 && first <= 12) {
      return buildIsoDateIfValid(year, first, second)
    }
    return buildIsoDateIfValid(year, first, second)
  }

  // 4. "4 Nov 2026" or "11 November 2026"
  match = /^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/.exec(trimmed)
  if (match) {
    const day = Number(match[1])
    const month = MONTH_MAP[match[2].toLowerCase()]
    const year = Number(match[3])
    if (month) {
      return buildIsoDateIfValid(year, month, day)
    }
  }

  // 5. "Nov 4, 2026" or "November 11 2026"
  match = /^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/.exec(trimmed)
  if (match) {
    const month = MONTH_MAP[match[1].toLowerCase()]
    const day = Number(match[2])
    const year = Number(match[3])
    if (month) {
      return buildIsoDateIfValid(year, month, day)
    }
  }

  return null
}

function toTitleCase(text) {
  return text
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

/**
 * Safely auto-fixes formatting & duplication issues without touching critical
 * numeric/email/missing-value errors that require manual user judgment.
 */
export function autoFixDataset(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const primaryKeyCol = detectPrimaryKeyColumn(columns)

  const seenIds = new Set()
  let removedDuplicates = 0
  let trimmedCells = 0
  let standardizedCategories = 0
  let standardizedDates = 0
  let modifiedCells = 0

  const cleanedRows = []
  const changes = []
  const batchId = Date.now()

  rows.forEach((row, index) => {
    const rowNumber = index + 1
    const rawPrimaryId = primaryKeyCol ? row[primaryKeyCol] : null
    const recordId =
      rawPrimaryId !== null &&
      rawPrimaryId !== undefined &&
      String(rawPrimaryId).trim() !== ''
        ? String(rawPrimaryId).trim()
        : null

    // 1. Deduplicate by primary ID/SKU column (keep first occurrence)
    if (primaryKeyCol && recordId !== null) {
      const normalizedKey = recordId.toLowerCase()
      if (seenIds.has(normalizedKey)) {
        removedDuplicates += 1
        changes.push({
          id: `autofix-dup-${batchId}-${rowNumber}-${changes.length}`,
          rowNumber,
          recordId,
          column: primaryKeyCol,
          beforeValue: recordId,
          afterValue: null,
          source: 'auto-fix',
          actionType: 'duplicate_removed',
        })
        return
      }
      seenIds.add(normalizedKey)
    }

    const nextRow = { ...row }

    columns.forEach((col) => {
      const lowerCol = col.trim().toLowerCase()
      const rawValue = nextRow[col]

      if (rawValue === null || rawValue === undefined || rawValue === '') {
        return
      }

      if (typeof rawValue !== 'string') {
        return
      }

      let current = rawValue
      let cellChanged = false
      let didTrim = false
      let didStandardizeCategory = false
      let didStandardizeDate = false

      // 2. Trim leading/trailing whitespace on all text cells
      const trimmed = current.trim()
      if (trimmed !== current) {
        current = trimmed
        trimmedCells += 1
        cellChanged = true
        didTrim = true
      }

      // 3. Standardize Title Case & collapse internal extra spaces on categorical columns
      if (CATEGORICAL_COLUMNS.has(lowerCol) && current !== '') {
        const collapsed = current.replace(/\s+/g, ' ')
        const titled = toTitleCase(collapsed)
        if (titled !== current) {
          current = titled
          standardizedCategories += 1
          cellChanged = true
          didStandardizeCategory = true
        }
      }

      // 4. Standardize dates to YYYY-MM-DD
      if (DATE_COLUMNS.has(lowerCol) && current !== '') {
        const isoDate = normalizeDateToIso(current)
        if (isoDate && isoDate !== current) {
          current = isoDate
          standardizedDates += 1
          cellChanged = true
          didStandardizeDate = true
        }
      }

      if (cellChanged) {
        nextRow[col] = current
        modifiedCells += 1
        const actionType = didStandardizeDate
          ? 'date_standardized'
          : didStandardizeCategory
            ? 'category_standardized'
            : didTrim
              ? 'whitespace_trimmed'
              : 'cell_edited'

        changes.push({
          id: `autofix-cell-${batchId}-${rowNumber}-${col}-${changes.length}`,
          rowNumber,
          recordId,
          column: col,
          beforeValue: rawValue,
          afterValue: current,
          source: 'auto-fix',
          actionType,
        })
      }
    })

    cleanedRows.push(nextRow)
  })

  return {
    cleanedRows,
    changes,
    stats: {
      totalFixes:
        removedDuplicates +
        trimmedCells +
        standardizedCategories +
        standardizedDates,
      removedDuplicates,
      trimmedCells,
      standardizedCategories,
      standardizedDates,
      modifiedCells,
    },
  }
}
