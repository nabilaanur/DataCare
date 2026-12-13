import Papa from 'papaparse'
import * as XLSX from 'xlsx'

const CSV_EXTENSIONS = ['.csv']
const EXCEL_EXTENSIONS = ['.xlsx', '.xls']
const MAX_FILE_SIZE_BYTES = 20 * 1024 * 1024 // 20 MB

function getFileExtension(fileName) {
  const dotIndex = fileName.lastIndexOf('.')
  if (dotIndex === -1) return ''
  return fileName.slice(dotIndex).toLowerCase()
}

function normalizeColumns(rawHeaders) {
  const seen = new Map()
  return rawHeaders.map((header, index) => {
    const base = String(header ?? '').trim() || `Column_${index + 1}`
    const count = seen.get(base) ?? 0
    seen.set(base, count + 1)
    return count === 0 ? base : `${base}_${count + 1}`
  })
}

function parseCsvFile(file) {
  return new Promise((resolve) => {
    try {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: 'greedy',
        complete: (results) => {
          try {
            const rawFields = Array.isArray(results.meta?.fields)
              ? results.meta.fields
              : []
            const hasNamedHeader = rawFields.some(
              (field) => String(field ?? '').trim() !== '',
            )
            const rawRows = Array.isArray(results.data) ? results.data : []

            if (!hasNamedHeader || rawFields.length === 0 || rawRows.length === 0) {
              resolve({ errorKey: 'emptyFile' })
              return
            }

            const columns = normalizeColumns(rawFields)
            const rows = rawRows.map((rawRow) => {
              const record = {}
              rawFields.forEach((field, index) => {
                const colName = columns[index]
                const value = rawRow?.[field]
                record[colName] = value ?? ''
              })
              return record
            })

            resolve({
              dataset: {
                id: null,
                fileName: file.name,
                sourceType: 'upload',
                format: 'CSV',
                sheetName: null,
                columns,
                rows,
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
    const workbook = XLSX.read(buffer, { type: 'array', cellDates: false })
    const firstSheetName = workbook.SheetNames?.[0]

    if (!firstSheetName) {
      return { errorKey: 'emptyFile' }
    }

    const sheet = workbook.Sheets[firstSheetName]
    const matrix = XLSX.utils.sheet_to_json(sheet, {
      header: 1,
      defval: '',
      raw: false,
      blankrows: false,
    })

    if (!Array.isArray(matrix) || matrix.length < 2) {
      return { errorKey: 'emptyFile' }
    }

    const headerRow = Array.isArray(matrix[0]) ? matrix[0] : []
    const hasNamedHeader = headerRow.some(
      (cell) => String(cell ?? '').trim() !== '',
    )
    const colCount = Math.max(
      headerRow.length,
      ...matrix.slice(1).map((row) => (Array.isArray(row) ? row.length : 0)),
    )

    if (!hasNamedHeader || colCount === 0) {
      return { errorKey: 'emptyFile' }
    }

    const paddedHeaders = Array.from(
      { length: colCount },
      (_, idx) => headerRow[idx] ?? '',
    )
    const columns = normalizeColumns(paddedHeaders)

    const rows = matrix
      .slice(1)
      .filter(
        (row) =>
          Array.isArray(row) &&
          row.some((cell) => String(cell ?? '').trim() !== ''),
      )
      .map((row) => {
        const record = {}
        columns.forEach((colName, idx) => {
          record[colName] = row[idx] ?? ''
        })
        return record
      })

    if (rows.length === 0) {
      return { errorKey: 'emptyFile' }
    }

    const ext = getFileExtension(file.name)
    return {
      dataset: {
        id: null,
        fileName: file.name,
        sourceType: 'upload',
        format: ext === '.xls' ? 'XLS' : 'XLSX',
        sheetName: firstSheetName,
        columns,
        rows,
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
