function parseNumericValue(value) {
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

function findColumn(columns, candidates) {
  const candidateSet = new Set(candidates)
  return (
    columns.find((col) => candidateSet.has(col.trim().toLowerCase())) ?? null
  )
}

function hasIssueCode(rowValidation, code) {
  return Object.values(rowValidation?.cells ?? {}).some((cell) =>
    cell.issues.some((issue) => issue.code === code),
  )
}

function cellHasAnyIssue(rowValidation, column) {
  return Boolean(column && rowValidation?.cells?.[column])
}

export function detectDatasetDomain(dataset) {
  const columns = dataset?.columns ?? []
  const lowerCols = new Set(columns.map((col) => col.trim().toLowerCase()))

  const hasPrice = lowerCols.has('price') || lowerCols.has('harga')
  const hasStock = lowerCols.has('stock') || lowerCols.has('stok')

  if (dataset?.id === 'ecommerce-sku' || (hasPrice && hasStock)) {
    return 'ecommerce'
  }

  const hasSurveyCols =
    lowerCols.has('satisfaction_score') ||
    (lowerCols.has('respondent_id') &&
      (lowerCols.has('region') ||
        lowerCols.has('age') ||
        lowerCols.has('monthly_spend')))

  if (dataset?.id === 'data-survei' || hasSurveyCols) {
    return 'survey'
  }

  const hasHrCols =
    lowerCols.has('applicant_id') ||
    ((lowerCols.has('email') || lowerCols.has('surel')) &&
      (lowerCols.has('phone') ||
        lowerCols.has('no_hp') ||
        lowerCols.has('telepon')))

  if (dataset?.id === 'hr-pelamar' || hasHrCols) {
    return 'hr'
  }

  return 'general'
}

function buildEcommerceImpact(dataset, qcReport) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const rowResults = qcReport?.rowResults ?? []

  const priceCol = findColumn(columns, ['price', 'harga'])
  const stockCol = findColumn(columns, ['stock', 'stok'])
  const discountCol = findColumn(columns, ['discount_pct', 'discount', 'diskon'])
  const statusCol = findColumn(columns, ['status'])

  let promoNotReadyCount = 0
  let zeroStockActiveCount = 0
  let invalidPriceCount = 0
  let invalidDiscountCount = 0
  let negativeStockCount = 0
  let duplicateSkuCount = 0
  let estimatedStockValue = 0
  let valuedRowCount = 0
  let excludedFromValuationCount = 0

  rows.forEach((row, index) => {
    const validation = rowResults[index] ?? {
      hasError: false,
      hasWarning: false,
      hasIssues: false,
      cells: {},
    }

    const priceNum = priceCol ? parseNumericValue(row[priceCol]) : Number.NaN
    const stockNum = stockCol ? parseNumericValue(row[stockCol]) : Number.NaN
    const discountNum = discountCol
      ? parseNumericValue(row[discountCol])
      : Number.NaN
    const statusText = statusCol
      ? String(row[statusCol] ?? '')
          .trim()
          .toLowerCase()
      : ''

    const isZeroStockActive =
      stockCol !== null &&
      !Number.isNaN(stockNum) &&
      stockNum === 0 &&
      statusText === 'active'

    const isInvalidPrice =
      priceCol !== null && (Number.isNaN(priceNum) || priceNum <= 0)

    const isInvalidDiscount =
      discountCol !== null &&
      row[discountCol] !== '' &&
      row[discountCol] !== null &&
      row[discountCol] !== undefined &&
      (Number.isNaN(discountNum) || discountNum > 100 || discountNum < 0)

    const isNegativeStock =
      stockCol !== null && !Number.isNaN(stockNum) && stockNum < 0

    const isDuplicateSku = hasIssueCode(validation, 'duplicateId')

    if (isZeroStockActive) zeroStockActiveCount += 1
    if (isInvalidPrice) invalidPriceCount += 1
    if (isInvalidDiscount) invalidDiscountCount += 1
    if (isNegativeStock) negativeStockCount += 1
    if (isDuplicateSku) duplicateSkuCount += 1

    const isPromoBlocked =
      isZeroStockActive ||
      isInvalidPrice ||
      isInvalidDiscount ||
      isNegativeStock ||
      validation.hasError

    if (isPromoBlocked) {
      promoNotReadyCount += 1

      // Only sum positive numeric price * stock so negative/empty values never corrupt the estimate
      if (
        !Number.isNaN(priceNum) &&
        !Number.isNaN(stockNum) &&
        priceNum > 0 &&
        stockNum > 0
      ) {
        estimatedStockValue += priceNum * stockNum
        valuedRowCount += 1
      } else {
        excludedFromValuationCount += 1
      }
    }
  })

  const totalRows = rows.length
  const affectedPercent =
    totalRows === 0 ? 0 : Math.round((promoNotReadyCount / totalRows) * 100)

  const breakdown = []
  if (invalidPriceCount > 0) {
    breakdown.push({ key: 'invalidPrice', count: invalidPriceCount })
  }
  if (invalidDiscountCount > 0) {
    breakdown.push({ key: 'invalidDiscount', count: invalidDiscountCount })
  }
  if (zeroStockActiveCount > 0) {
    breakdown.push({ key: 'zeroStockActive', count: zeroStockActiveCount })
  }
  if (negativeStockCount > 0) {
    breakdown.push({ key: 'negativeStock', count: negativeStockCount })
  }
  if (duplicateSkuCount > 0) {
    breakdown.push({ key: 'duplicateRows', count: duplicateSkuCount })
  }

  return {
    domain: 'ecommerce',
    isClean: promoNotReadyCount === 0,
    facts: {
      affectedCount: promoNotReadyCount,
      totalCount: totalRows,
      breakdown,
    },
    estimate: {
      kind: 'currency',
      amount: estimatedStockValue,
      affectedPercent,
      valuedRowCount,
      excludedFromValuationCount,
    },
    action: {
      severity: promoNotReadyCount === 0 ? 'ready' : 'attention',
    },
  }
}

function buildSurveyImpact(dataset, qcReport) {
  const rows = dataset?.rows ?? []
  const rowResults = qcReport?.rowResults ?? []
  const summary = qcReport?.summary ?? {
    totalRows: rows.length,
    problematicRowCount: 0,
    errorCellCount: 0,
    warningCellCount: 0,
  }

  let invalidScoreRows = 0
  let missingValueRows = 0
  let duplicateRows = 0
  let formatWarningRows = 0

  rowResults.forEach((validation) => {
    if (hasIssueCode(validation, 'satisfactionOutOfRange')) {
      invalidScoreRows += 1
    }
    if (hasIssueCode(validation, 'missingValue')) {
      missingValueRows += 1
    }
    if (hasIssueCode(validation, 'duplicateId')) {
      duplicateRows += 1
    }
    if (
      hasIssueCode(validation, 'invalidDateFormat') ||
      hasIssueCode(validation, 'inconsistentText') ||
      hasIssueCode(validation, 'extraWhitespace')
    ) {
      formatWarningRows += 1
    }
  })

  const affectedCount = summary.problematicRowCount
  const totalRows = rows.length
  const affectedPercent =
    totalRows === 0 ? 0 : Math.round((affectedCount / totalRows) * 100)

  const breakdown = []
  if (invalidScoreRows > 0) {
    breakdown.push({ key: 'invalidScore', count: invalidScoreRows })
  }
  if (missingValueRows > 0) {
    breakdown.push({ key: 'missingData', count: missingValueRows })
  }
  if (duplicateRows > 0) {
    breakdown.push({ key: 'duplicateRows', count: duplicateRows })
  }
  if (formatWarningRows > 0) {
    breakdown.push({ key: 'formatInconsistency', count: formatWarningRows })
  }

  return {
    domain: 'survey',
    isClean: affectedCount === 0,
    facts: {
      affectedCount,
      totalCount: totalRows,
      breakdown,
    },
    estimate: {
      kind: 'ratio',
      affectedCount,
      totalCount: totalRows,
      affectedPercent,
    },
    action: {
      severity: affectedCount === 0 ? 'ready' : 'attention',
    },
  }
}

function buildHrImpact(dataset, qcReport) {
  const columns = dataset?.columns ?? []
  const rows = dataset?.rows ?? []
  const rowResults = qcReport?.rowResults ?? []

  const emailCol = findColumn(columns, ['email', 'surel'])
  const phoneCol = findColumn(columns, ['phone', 'no_hp', 'telepon'])
  const docCol = findColumn(columns, ['document_status', 'dokumen'])

  let affectedApplicantCount = 0
  let invalidEmailRows = 0
  let invalidPhoneRows = 0
  let incompleteDocRows = 0
  let duplicateRows = 0

  rowResults.forEach((validation) => {
    const hasEmailIssue = cellHasAnyIssue(validation, emailCol)
    const hasPhoneIssue = cellHasAnyIssue(validation, phoneCol)
    const hasDocIssue = cellHasAnyIssue(validation, docCol)
    const hasMissing = hasIssueCode(validation, 'missingValue')
    const hasDuplicate = hasIssueCode(validation, 'duplicateId')

    if (hasEmailIssue) invalidEmailRows += 1
    if (hasPhoneIssue) invalidPhoneRows += 1
    if (hasDocIssue || (!hasEmailIssue && !hasPhoneIssue && hasMissing)) {
      incompleteDocRows += 1
    }
    if (hasDuplicate) duplicateRows += 1

    if (
      hasEmailIssue ||
      hasPhoneIssue ||
      hasDocIssue ||
      validation.hasError
    ) {
      affectedApplicantCount += 1
    }
  })

  const totalRows = rows.length
  const affectedPercent =
    totalRows === 0 ? 0 : Math.round((affectedApplicantCount / totalRows) * 100)

  const breakdown = []
  if (invalidEmailRows > 0) {
    breakdown.push({ key: 'invalidEmail', count: invalidEmailRows })
  }
  if (invalidPhoneRows > 0) {
    breakdown.push({ key: 'invalidPhone', count: invalidPhoneRows })
  }
  if (incompleteDocRows > 0) {
    breakdown.push({ key: 'incompleteDoc', count: incompleteDocRows })
  }
  if (duplicateRows > 0) {
    breakdown.push({ key: 'duplicateRows', count: duplicateRows })
  }

  return {
    domain: 'hr',
    isClean: affectedApplicantCount === 0,
    facts: {
      affectedCount: affectedApplicantCount,
      totalCount: totalRows,
      breakdown,
    },
    estimate: {
      kind: 'ratio',
      affectedCount: affectedApplicantCount,
      totalCount: totalRows,
      affectedPercent,
    },
    action: {
      severity: affectedApplicantCount === 0 ? 'ready' : 'attention',
    },
  }
}

function buildGeneralImpact(dataset, qcReport) {
  const rows = dataset?.rows ?? []
  const summary = qcReport?.summary ?? {
    totalRows: rows.length,
    problematicRowCount: 0,
    errorCellCount: 0,
    warningCellCount: 0,
  }

  const affectedCount = summary.problematicRowCount
  const totalRows = rows.length
  const affectedPercent =
    totalRows === 0 ? 0 : Math.round((affectedCount / totalRows) * 100)

  const breakdown = []
  if (summary.errorCellCount > 0) {
    breakdown.push({ key: 'criticalErrors', count: summary.errorCellCount })
  }
  if (summary.warningCellCount > 0) {
    breakdown.push({ key: 'formatWarnings', count: summary.warningCellCount })
  }

  return {
    domain: 'general',
    isClean: affectedCount === 0,
    facts: {
      affectedCount,
      totalCount: totalRows,
      breakdown,
    },
    estimate: {
      kind: 'ratio',
      affectedCount,
      totalCount: totalRows,
      affectedPercent,
    },
    action: {
      severity: affectedCount === 0 ? 'ready' : 'attention',
    },
  }
}

/**
 * Calculates credible operational/business impact by separating:
 * 1. Data Facts (observed anomaly counts)
 * 2. Estimate (exposure value or affected share — never claimed as actual loss)
 * 3. Business Action (recommended operational next step)
 */
export function calculateBusinessImpact(dataset, qcReport) {
  const domain = detectDatasetDomain(dataset)

  if (domain === 'ecommerce') {
    return buildEcommerceImpact(dataset, qcReport)
  }
  if (domain === 'survey') {
    return buildSurveyImpact(dataset, qcReport)
  }
  if (domain === 'hr') {
    return buildHrImpact(dataset, qcReport)
  }
  return buildGeneralImpact(dataset, qcReport)
}
