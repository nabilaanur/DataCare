import Papa from 'papaparse'
import * as XLSX from 'xlsx'

const CSV_EXTENSIONS = ['.csv']
const EXCEL_EXTENSIONS = ['.xlsx', '.xls']
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB
const MAX_EFFECTIVE_ROWS = 50_000
export const MAX_HEADER_CANDIDATE_ROWS = 10

function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return fileName.slice(dotIndex).toLowerCase()
}

function isNonEmptyCellText(value) {
  return value !== null && value !== undefined && String(value).trim() !== ''
}

function hasNonEmptySheetCell(cell) {
  if (!cell || typeof cell !== 'object') return false
  if (cell.t === 'z') return false
  const val = cell.v !== undefined ? cell.v : cell.w
  if (val === undefined || val === null) return false
  if (typeof val === 'string') return val.trim() !== ''
  return true
}

function normalizeColumns(rawHeaders, fallbackPrefix = 'Column') {
  const seen = new Map()
  return rawHeaders.map((header, index) => {
    const base = String(header ?? '').trim() || `${fallbackPrefix}_${index + 1}`
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}_${count + 1}`
  })
}

function trimTrailingEmptyRows(matrix) {
  if (!Array.isArray(matrix)) return []
  let lastNonEmpty = -1
  for (let i = matrix.length - 1; i >= 0; i -= 1) {
    const row = matrix[i]
    if (Array.isArray(row) && row.some(isNonEmptyCellText)) {
      lastNonEmpty = i
      break
    }
  }
  return lastNonEmpty === -1 ? [] : matrix.slice(0, lastNonEmpty + 1)
}

/**
 * Builds structured `{ columns, rows, headerRowIndex }` from a 2D raw row matrix
 * starting at the chosen `headerRowIndex` (0-based, default 0 = Row 1).
 * Empty header cells receive unique fallback names (`Column_1`, ...), duplicate
 * headers receive `_2`, `_3` suffixes, and completely empty rows/columns are removed.
 */
export function buildDatasetFromHeaderRow(
  rawRows,
  headerRowIndex = 0,
  options = {},
) {
  const fallbackPrefix = options.fallbackPrefix ?? 'Column'

  if (!Array.isArray(rawRows) || rawRows.length === 0) {
    return { errorKey: 'emptyFile' }
  }

  const safeHeaderIndex = Math.max(
    0,
    Math.min(Number(headerRowIndex) || 0, rawRows.length - 1),
  )

  const headerRow = Array.isArray(rawRows[safeHeaderIndex])
    ? rawRows[safeHeaderIndex]
    : []
  const nonEmptyDataRows = []
  let maxColCount = headerRow.length

  for (let i = safeHeaderIndex + 1; i < rawRows.length; i += 1) {
    const row = rawRows[i]
    if (!Array.isArray(row)) continue
    let rowHasValue = false
    for (let c = 0; c < row.length; c += 1) {
      if (isNonEmptyCellText(row[c])) {
        rowHasValue = true
        break
      }
    }
    if (!rowHasValue) continue
    if (row.length > maxColCount) {
      maxColCount = row.length
    }
    nonEmptyDataRows.push(row)
  }

  if (nonEmptyDataRows.length === 0) {
    return { errorKey: 'emptyFile' }
  }

  if (nonEmptyDataRows.length > MAX_EFFECTIVE_ROWS) {
    return {
      errorKey: 'tooManyRows',
      detail: `${nonEmptyDataRows.length.toLocaleString()} / ${MAX_EFFECTIVE_ROWS.toLocaleString()}`,
    }
  }

  // Keep only columns that have a header OR at least one non-empty data cell
  const activeColIndices = []
  for (let c = 0; c < maxColCount; c += 1) {
    if (isNonEmptyCellText(headerRow[c])) {
      activeColIndices.push(c)
      continue
    }
    let colHasData = false
    for (let r = 0; r < nonEmptyDataRows.length; r += 1) {
      if (isNonEmptyCellText(nonEmptyDataRows[r][c])) {
        colHasData = true
        break
      }
    }
    if (colHasData) {
      activeColIndices.push(c)
    }
  }

  if (activeColIndices.length === 0) {
    return { errorKey: 'emptyFile' }
  }

  const filteredHeaders = activeColIndices.map((idx) => headerRow[idx] ?? '')
  const columns = normalizeColumns(filteredHeaders, fallbackPrefix)

  const rows = nonEmptyDataRows.map((row) => {
    const record = {}
    for (let i = 0; i < columns.length; i += 1) {
      record[columns[i]] = row[activeColIndices[i]] ?? ''
    }
    return record
  })

  return {
    columns,
    rows,
    headerRowIndex: safeHeaderIndex,
  }
}

/**
 * Generates concise preview snippets for up to the first 10 raw rows so users
 * can immediately identify the real header row in the dropdown selector.
 */
export function buildHeaderRowPreviewText(row, emptyRowLabel = '(empty row)') {
  if (!Array.isArray(row)) return emptyRowLabel
  const nonEmptyCells = []
  for (let i = 0; i < row.length; i += 1) {
    const text = String(row[i] ?? '').trim()
    if (text !== '') {
      nonEmptyCells.push(text)
    }
    if (nonEmptyCells.length >= 5) break
  }
  if (nonEmptyCells.length === 0) return emptyRowLabel
  const joined = nonEmptyCells.join(', ')
  return joined.length > 68 ? `${joined.slice(0, 65)}...` : joined
}

function findInitialHeaderRowIndex(rawRows) {
  if (!Array.isArray(rawRows) || rawRows.length === 0) return 0
  // Default to Row 1 (index 0) whenever it has content; otherwise pick the first populated row within the top 10
  if (Array.isArray(rawRows[0]) && rawRows[0].some(isNonEmptyCellText)) {
    return 0
  }
  const limit = Math.min(rawRows.length, MAX_HEADER_CANDIDATE_ROWS)
  for (let i = 1; i < limit; i += 1) {
    if (Array.isArray(rawRows[i]) && rawRows[i].some(isNonEmptyCellText)) {
      return i
    }
  }
  return 0
}

/**
 * Scans only actual populated cell keys in a SheetJS worksheet (ignoring `!` metadata
 * and blank/formatted ghost cells), updates `sheet['!ref']` to the true data bounds,
 * and returns compact metadata to prevent `sheet_to_json` from looping millions of empty cells.
 */
function trimSheetRange(sheet) {
  let minRow = Infinity
  let maxRow = -1
  let minCol = Infinity
  let maxCol = -1
  const populatedRows = new Set()
  const populatedCols = new Set()

  for (const key in sheet) {
    if (!Object.prototype.hasOwnProperty.call(sheet, key)) continue
    if (key.charCodeAt(0) === 33) continue // Skip `!ref`, `!merges`, `!cols`, etc.

    const cell = sheet[key]
    if (!hasNonEmptySheetCell(cell)) continue

    let decoded
    try {
      decoded = XLSX.utils.decode_cell(key)
    } catch {
      continue
    }

    const { r, c } = decoded
    if (r < minRow) minRow = r
    if (r > maxRow) maxRow = r
    if (c < minCol) minCol = c
    if (c > maxCol) maxCol = c
    populatedRows.add(r)
    populatedCols.add(c)
  }

  if (maxRow < minRow || maxCol < minCol) {
    return {
      isEmpty: true,
      effectiveDataRowCount: 0,
      rowSpan: 0,
      populatedRows,
      populatedCols,
      startRow: 0,
      minRow: 0,
      maxRow: -1,
      minCol: 0,
      maxCol: -1,
    }
  }

  // Keep starting row at 0 when data begins near the top so "Row 1..10" align with actual Excel row numbers
  const startRow = minRow <= 20 ? 0 : minRow
  const trimmedRange = {
    s: { r: startRow, c: minCol },
    e: { r: maxRow, c: maxCol },
  }
  sheet['!ref'] = XLSX.utils.encode_range(trimmedRange)

  return {
    isEmpty: false,
    effectiveDataRowCount: Math.max(0, populatedRows.size - 1),
    rowSpan: maxRow - startRow,
    populatedRows,
    populatedCols,
    startRow,
    minRow,
    maxRow,
    minCol,
    maxCol,
  }
}

/**
 * Fallback extractor when a sheet has a stray cell very far down (huge rowSpan)
 * despite having <= MAX_EFFECTIVE_ROWS populated rows. Reads only populated coordinates.
 */
function extractSparseMatrix(sheet, populatedRows, populatedCols) {
  const sortedRows = Array.from(populatedRows).sort((a, b) => a - b)
  const sortedCols = Array.from(populatedCols).sort((a, b) => a - b)

  return sortedRows.map((r) =>
    sortedCols.map((c) => {
      const addr = XLSX.utils.encode_cell({ r, c })
      const cell = sheet[addr]
      if (!hasNonEmptySheetCell(cell)) return ''
      return cell.w !== undefined ? String(cell.w) : String(cell.v ?? '')
    }),
  )
}

function parseCsvFile(file) {
  return new Promise((resolve) => {
    try {
      Papa.parse(file, {
        header: false,
        skipEmptyLines: false,
        complete: (results) => {
          try {
            const rawMatrix = trimTrailingEmptyRows(
              Array.isArray(results.data) ? results.data : [],
            )

            if (rawMatrix.length < 2) {
              resolve({ errorKey: 'emptyFile' })
              return
            }

            const initialHeaderIndex = findInitialHeaderRowIndex(rawMatrix)
            const built = buildDatasetFromHeaderRow(
              rawMatrix,
              initialHeaderIndex,
            )
            if (built.errorKey) {
              resolve(built)
              return
            }

            resolve({
              dataset: {
                id: null,
                fileName: file.name,
                sourceType: 'upload',
                format: 'CSV',
                sheetName: null,
                columns: built.columns,
                rows: built.rows,
                rawRows: rawMatrix,
                headerRowIndex: built.headerRowIndex,
              },
            })
          } catch (error) {
            resolve({
              errorKey: 'parseError',
              detail: error?.message ? String(error.message) : undefined,
            })
          }
        },
        error: (error) => {
          resolve({
            errorKey: 'parseError',
            detail: error?.message ? String(error.message) : undefined,
          })
        },
      })
    } catch (error) {
      resolve({
        errorKey: 'parseError',
        detail: error?.message ? String(error.message) : undefined,
      })
    }
  })
}

async function parseExcelFile(file) {
  try {
    const buffer = await file.arrayBuffer()
    const workbook = XLSX.read(buffer, {
      type: 'array',
      cellDates: false,
      cellStyles: false,
      cellHTML: false,
      cellNF: false,
      cellFormula: false,
      sheetStubs: false,
    })
    const firstSheetName = workbook.SheetNames?.[0]

    if (!firstSheetName) {
      return { errorKey: 'emptyFile' }
    }

    const sheet = workbook.Sheets[firstSheetName]
    if (!sheet) {
      return { errorKey: 'emptyFile' }
    }

    // 1. Trim `!ref` to real populated cells BEFORE calling `sheet_to_json`
    const bounds = trimSheetRange(sheet)
    if (bounds.isEmpty || bounds.effectiveDataRowCount === 0) {
      return { errorKey: 'emptyFile' }
    }

    // 2. Abort early before materializing huge tables (> 50,000 rows)
    if (bounds.effectiveDataRowCount > MAX_EFFECTIVE_ROWS) {
      return {
        errorKey: 'tooManyRows',
        detail: `${bounds.effectiveDataRowCount.toLocaleString()} / ${MAX_EFFECTIVE_ROWS.toLocaleString()}`,
      }
    }

    // 3. Convert trimmed range safely (preserve blank rows inside header region so row indices match Excel)
    const matrix =
      bounds.rowSpan > MAX_EFFECTIVE_ROWS
        ? extractSparseMatrix(sheet, bounds.populatedRows, bounds.populatedCols)
        : XLSX.utils.sheet_to_json(sheet, {
            header: 1,
            defval: '',
            raw: false,
            blankrows: true,
          })

    const rawMatrix = trimTrailingEmptyRows(matrix)
    if (rawMatrix.length < 2) {
      return { errorKey: 'emptyFile' }
    }

    const initialHeaderIndex = findInitialHeaderRowIndex(rawMatrix)
    const built = buildDatasetFromHeaderRow(rawMatrix, initialHeaderIndex)
    if (built.errorKey) {
      return built
    }

    const ext = getFileExtension(file.name)
    return {
      dataset: {
        id: null,
        fileName: file.name,
        sourceType: 'upload',
        format: ext === '.xls' ? 'XLS' : 'XLSX',
        sheetName: firstSheetName,
        columns: built.columns,
        rows: built.rows,
        rawRows: rawMatrix,
        headerRowIndex: built.headerRowIndex,
      },
    }
  } catch (error) {
    return {
      errorKey: 'parseError',
      detail: error?.message ? String(error.message) : undefined,
    }
  }
}

export async function parseDataFile(file) {
  if (!file) {
    return { errorKey: 'parseError' }
  }

  const ext = getFileExtension(file.name)
  const isCsv = CSV_EXTENSIONS.includes(ext)
  const isExcel = EXCEL_EXTENSIONS.includes(ext)

  if (!isCsv && !isExcel) {
    return { errorKey: 'unsupportedFormat' }
  }

  if (typeof file.size === 'number' && file.size > MAX_FILE_SIZE_BYTES) {
    return { errorKey: 'fileTooLarge' }
  }

  if (isCsv) {
    return parseCsvFile(file)
  }

  return parseExcelFile(file)
}
