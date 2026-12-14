/**
 * Fast duplicate & redundant column detection optimized for large datasets (5,000+ rows).
 *
 * - Exact Duplicate Columns: Uses a lightweight 4-part fingerprint
 *   (nonEmptyCount + row[0] + row[mid] + row[last]) to bucket candidate columns in O(1),
 *   followed by an immediate early-exit row scan that stops at the very first differing
 *   cell (ignoring leading/trailing whitespace).
 * - Redundant Columns: Detects 100% empty columns and zero-variance constant columns
 *   (only 1 unique non-empty value across all populated rows) in a single pass.
 */
function normalizeCell(value) {
  if (value === null || value === undefined) return ''
  return String(value).trim()
}

export function analyzeColumns(dataset) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const rowCount = rows.length

  if (columns.length === 0 || rowCount === 0) {
    return {
      exactDuplicates: [],
      emptyColumns: [],
      constantColumns: [],
      totalFindings: 0,
    }
  }

  const midIdx = Math.floor(rowCount / 2)
  const lastIdx = rowCount - 1

  const emptyColumns = []
  const constantColumns = []
  const fingerprintBuckets = new Map()

  // Single pass per column for empty/constant detection + O(1) duplicate bucketing
  for (let c = 0; c < columns.length; c += 1) {
    const col = columns[c]
    let nonEmptyCount = 0
    let firstNonEmpty = null
    let hasSecondDistinct = false

    for (let r = 0; r < rowCount; r += 1) {
      const val = normalizeCell(rows[r]?.[col])
      if (val === '') continue

      nonEmptyCount += 1
      if (firstNonEmpty === null) {
        firstNonEmpty = val
      } else if (!hasSecondDistinct && val !== firstNonEmpty) {
        hasSecondDistinct = true
      }
    }

    if (nonEmptyCount === 0) {
      emptyColumns.push({
        column: col,
        kind: 'empty',
        nonEmptyCount: 0,
        totalRows: rowCount,
      })
      continue
    }

    if (!hasSecondDistinct) {
      constantColumns.push({
        column: col,
        kind: 'constant',
        value: firstNonEmpty,
        nonEmptyCount,
        totalRows: rowCount,
      })
    }

    // Build quick fingerprint to avoid comparing obviously different columns
    const fp = `${nonEmptyCount}\u0000${normalizeCell(rows[0]?.[col])}\u0000${normalizeCell(rows[midIdx]?.[col])}\u0000${normalizeCell(rows[lastIdx]?.[col])}`
    let bucket = fingerprintBuckets.get(fp)
    if (!bucket) {
      bucket = []
      fingerprintBuckets.set(fp, bucket)
    }
    bucket.push(col)
  }

  // Exact duplicate check only within matching fingerprint buckets, with early-exit
  const exactDuplicates = []
  const matchedAsDuplicate = new Set()

  fingerprintBuckets.forEach((bucketCols) => {
    if (bucketCols.length < 2) return

    for (let i = 0; i < bucketCols.length; i += 1) {
      const colA = bucketCols[i]
      if (matchedAsDuplicate.has(colA)) continue

      for (let j = i + 1; j < bucketCols.length; j += 1) {
        const colB = bucketCols[j]
        if (matchedAsDuplicate.has(colB)) continue

        let isIdentical = true
        for (let r = 0; r < rowCount; r += 1) {
          const row = rows[r]
          if (normalizeCell(row?.[colA]) !== normalizeCell(row?.[colB])) {
            isIdentical = false
            break // Early-exit on first mismatch
          }
        }

        if (isIdentical) {
          matchedAsDuplicate.add(colB)
          exactDuplicates.push({
            column: colB,
            duplicateOf: colA,
            kind: 'duplicate',
          })
        }
      }
    }
  })

  // Avoid double-reporting a column as constant if it's already listed as an exact duplicate
  const filteredConstants = constantColumns.filter(
    (item) => !matchedAsDuplicate.has(item.column),
  )

  return {
    exactDuplicates,
    emptyColumns,
    constantColumns: filteredConstants,
    totalFindings:
      exactDuplicates.length + emptyColumns.length + filteredConstants.length,
  }
}
