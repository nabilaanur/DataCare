import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CalendarCheck2,
  Check,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  CopyCheck,
  Database,
  Download,
  FileSpreadsheet,
  GitCompareArrows,
  Info,
  Rows3,
  ScanSearch,
  ShieldCheck,
  ShoppingBag,
  Table2,
  TrendingUp,
  UploadCloud,
  Users,
  Wand2,
  X,
} from 'lucide-react'
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { sampleDatasets } from '../data/sampleDatasets'
import { calculateBusinessImpact } from '../utils/businessImpact'
import { isSummaryOnlySession } from '../utils/historyDb'
import ColumnAuditPanel from './ColumnAuditPanel'

const PRESET_CARDS = [
  {
    id: 'ecommerce-sku',
    icon: ShoppingBag,
    surfaceLight: 'bg-[#E6F7FE] hover:bg-[#D4F0FC]',
    surfaceDark: 'dark:bg-[#14161A] dark:hover:bg-[#1C1F24]',
  },
  {
    id: 'data-survei',
    icon: ClipboardList,
    surfaceLight: 'bg-[#F1F5F8] hover:bg-[#E4ECF2]',
    surfaceDark: 'dark:bg-[#14161A] dark:hover:bg-[#1C1F24]',
  },
  {
    id: 'hr-pelamar',
    icon: Users,
    surfaceLight: 'bg-[#ECF6FA] hover:bg-[#DCEEF6]',
    surfaceDark: 'dark:bg-[#14161A] dark:hover:bg-[#1C1F24]',
  },
]

const QC_MODULES = [
  { id: 'duplicates-missing', icon: CopyCheck },
  { id: 'format-anomaly', icon: ScanSearch },
  { id: 'business-impact', icon: TrendingUp },
  { id: 'audit-trail', icon: GitCompareArrows },
]

function formatRupiah(amount, lang) {
  const locale = lang === 'en' ? 'en-US' : 'id-ID'
  return `Rp ${new Intl.NumberFormat(locale, {
    maximumFractionDigits: 0,
  }).format(Math.round(amount || 0))}`
}

function getScoreBadge(score) {
  if (score >= 90) {
    return {
      cls: 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]',
    }
  }
  if (score >= 70) {
    return {
      cls: 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]',
    }
  }
  return {
    cls: 'bg-[#FFF1F2] text-[#BE123C] dark:bg-[#230E14] dark:text-[#FDA4AF]',
  }
}

function OverviewChartTooltip({ active, payload, label, isEn }) {
  if (!active || !payload?.length) return null
  const item = payload[0]?.payload
  if (!item) return null

  return (
    <div className="rounded-2xl bg-[#05080B] px-3.5 py-2.5 text-xs text-white shadow-lg dark:bg-white dark:text-[#05080B]">
      <p className="font-semibold">{item.fullColumn ?? label}</p>
      <div className="mt-1 flex items-center gap-3 font-mono tabular-nums">
        <span>
          {isEn ? 'Clean' : 'Bersih'}:{' '}
          <strong className="text-[#00B4F0] dark:text-[#00759E]">
            {item.cleanPct}%
          </strong>
        </span>
        <span>
          {isEn ? 'Issues' : 'Masalah'}: <strong>{item.issueCount}</strong>
        </span>
      </div>
    </div>
  )
}

function OverviewDashboard({
  activeDataset,
  activeDatasetDisplayName,
  qcReport,
  columnAudit,
  removedColumns = [],
  initialHealthScore,
  hasAutoFixableIssues,
  hasModifications,
  auditLogsCount,
  historySessions,
  isDragging,
  isLoadingFile,
  errorKey,
  onDismissError,
  onTriggerUpload,
  onResetData,
  onDragEnter,
  onDragOver,
  onDragLeave,
  onDrop,
  onSelectPreset,
  onAutoFix,
  onDeleteColumns,
  onRestoreRemovedColumns,
  onOpenQcTable,
  onOpenMiniBi,
  onOpenHistory,
  onResumeSession,
  onExportCsv,
  isDark,
  lang,
  t,
}) {
  const [isSwitcherOpen, setIsSwitcherOpen] = useState(false)
  const switcherRef = useRef(null)
  const isEn = lang === 'en'
  const activePresetId =
    activeDataset?.sourceType === 'preset' ? activeDataset.id : null

  useEffect(() => {
    if (!isSwitcherOpen) return
    const handleOutsideClick = (event) => {
      if (switcherRef.current && !switcherRef.current.contains(event.target)) {
        setIsSwitcherOpen(false)
      }
    }
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setIsSwitcherOpen(false)
      }
    }
    window.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isSwitcherOpen])

  const businessImpact = useMemo(() => {
    if (!activeDataset || !qcReport) return null
    return calculateBusinessImpact(activeDataset, qcReport)
  }, [activeDataset, qcReport])

  const columnChartData = useMemo(() => {
    if (!activeDataset || !qcReport) return []
    const totalRows = activeDataset.rows.length || 1
    return activeDataset.columns.slice(0, 12).map((col) => {
      let issueCount = 0
      qcReport.rowResults.forEach((res) => {
        if (res.cells[col]) {
          issueCount += 1
        }
      })
      const cleanPct = Math.max(
        0,
        Math.round(((totalRows - issueCount) / totalRows) * 100),
      )
      return {
        column: col.length > 13 ? `${col.slice(0, 12)}…` : col,
        fullColumn: col,
        cleanPct,
        issuePct: 100 - cleanPct,
        issueCount,
      }
    })
  }, [activeDataset, qcReport])

  const qualityChecklist = useMemo(() => {
    if (!activeDataset || !qcReport) return []
    const totalRows = activeDataset.rows.length || 1
    const totalCells = totalRows * (activeDataset.columns.length || 1)

    let missingCells = 0
    let duplicateRows = 0
    let formatWarningCells = 0
    const validRows = qcReport.summary.validRowCount

    qcReport.rowResults.forEach((res) => {
      let rowHasDup = false
      Object.values(res.cells).forEach((cell) => {
        cell.issues.forEach((issue) => {
          if (issue.code === 'missingValue') missingCells += 1
          if (issue.code === 'duplicateId') rowHasDup = true
          if (
            issue.code === 'extraWhitespace' ||
            issue.code === 'invalidDateFormat' ||
            issue.code === 'inconsistentCategory' ||
            issue.code === 'inconsistentText'
          ) {
            formatWarningCells += 1
          }
        })
      })
      if (rowHasDup) duplicateRows += 1
    })

    const pct = (clean, total) =>
      total === 0 ? 100 : Math.max(0, Math.min(100, Math.round((clean / total) * 100)))

    return [
      {
        id: 'completeness',
        icon: Rows3,
        label: isEn ? 'Filled cells (no blanks)' : 'Kelengkapan sel (tanpa kosong)',
        detail:
          missingCells === 0
            ? isEn
              ? 'All cells filled'
              : 'Semua sel terisi'
            : isEn
              ? `${missingCells} empty cells`
              : `${missingCells} sel kosong`,
        percent: pct(totalCells - missingCells, totalCells),
      },
      {
        id: 'uniqueness',
        icon: CopyCheck,
        label: isEn ? 'Unique primary IDs / SKUs' : 'Keunikan ID / SKU utama',
        detail:
          duplicateRows === 0
            ? isEn
              ? 'No duplicate records'
              : 'Tidak ada duplikat'
            : isEn
              ? `${duplicateRows} duplicate rows`
              : `${duplicateRows} baris duplikat`,
        percent: pct(totalRows - duplicateRows, totalRows),
      },
      {
        id: 'formatting',
        icon: CalendarCheck2,
        label: isEn ? 'Format, date & category consistency' : 'Kerapian format, tanggal & kategori',
        detail:
          formatWarningCells === 0
            ? isEn
              ? 'Standardized format'
              : 'Format sudah seragam'
            : isEn
              ? `${formatWarningCells} format warnings`
              : `${formatWarningCells} peringatan format`,
        percent: pct(totalCells - formatWarningCells, totalCells),
      },
      {
        id: 'validity',
        icon: ShieldCheck,
        label: isEn ? 'Rows passing critical QC rules' : 'Baris bebas error kritis',
        detail:
          validRows === totalRows
            ? isEn
              ? 'All rows valid'
              : 'Semua baris valid'
            : isEn
              ? `${totalRows - validRows} rows need manual fix`
              : `${totalRows - validRows} baris perlu cek manual`,
        percent: pct(validRows, totalRows),
      },
    ]
  }, [activeDataset, qcReport, isEn])

  const recentSessions = historySessions.slice(0, 3)
  const score = qcReport?.summary?.healthScore ?? 0
  const scoreDelta =
    initialHealthScore !== null ? score - initialHealthScore : 0
  const scoreTheme = getScoreBadge(score)
  const breakdownLabels = t.businessImpact?.breakdown ?? {}

  // =========================================================================
  // STATE A: INITIAL DASHBOARD (NO ACTIVE DATASET)
  // =========================================================================
  if (!activeDataset) {
    return (
      <div className="space-y-5 sm:space-y-6">
        <div>
          <h1 className="font-heading text-[clamp(1.75rem,2.7vw,2.25rem)] leading-tight font-medium tracking-[-0.03em] text-[#05080B] dark:text-white">
            {isEn ? 'DataCare Dashboard' : 'Dashboard DataCare'}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#3F4954] dark:text-[#B4BCC4]">
            {isEn
              ? 'Inspect messy CSV or Excel files, fix standard errors in one click, estimate business impact, and build charts locally in your browser.'
              : 'Periksa file CSV atau Excel yang berantakan, bersihkan error standar dalam satu klik, ukur dampak bisnisnya, lalu ubah jadi grafik langsung di browser.'}
          </p>
        </div>

        {errorKey && (
          <div
            role="alert"
            className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-[#FFF1F2] px-4 py-3 text-sm text-[#BE123C] dark:border-rose-500/30 dark:bg-[#230E14] dark:text-[#FDA4AF]"
          >
            <div className="flex items-start gap-2.5">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.errors[errorKey] ?? t.errors.parseError}</span>
            </div>
            <button
              type="button"
              onClick={onDismissError}
              aria-label={t.dismissErrorLabel}
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-rose-200/60 dark:hover:bg-rose-900/50"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* LEFT 7 COLS: Upload Dropzone + Compact 3 Sample Datasets */}
          <section
            data-tour="upload-zone"
            aria-labelledby="upload-card-heading"
            onDragEnter={onDragEnter}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            className={`dc-card flex flex-col justify-between rounded-3xl p-5 transition-colors sm:p-6 lg:col-span-7 ${
              isDragging ? 'ring-2 ring-[#00B4F0]' : ''
            }`}
          >
            <div>
              <div>
                <h2
                  id="upload-card-heading"
                  className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
                >
                  {t.uploadTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                  {t.uploadSubtitle}
                </p>
              </div>

              {/* Dropzone */}
              <div
                className={`mt-4 flex flex-col items-center justify-center rounded-2xl border border-dashed px-5 py-8 text-center transition-colors ${
                  isDragging
                    ? 'border-[#00B4F0] bg-[#E6F7FE]/70 dark:bg-[#16181C]'
                    : 'border-black/15 bg-[#F5F8FA] dark:border-white/15 dark:bg-[#14161A]'
                }`}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#05080B] text-[#00B4F0] dark:bg-[#000000] dark:ring-1 dark:ring-white/15">
                  <UploadCloud className="h-5 w-5" aria-hidden="true" />
                </div>

                <p className="mt-3.5 text-base font-semibold text-[#05080B] dark:text-white">
                  {isDragging ? t.dropActivePrompt : t.dropTitle}
                </p>
                <p className="mt-1 max-w-md text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                  {t.dropDescription}
                </p>

                {/* Primary Cyan CTA with Black Text (8.40:1 WCAG AA PASS) */}
                <div className="mt-5">
                  <button
                    type="button"
                    disabled={isLoadingFile}
                    onClick={onTriggerUpload}
                    className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#00B4F0] px-6 py-2.5 text-sm font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7] disabled:opacity-60"
                  >
                    <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                    <span>{isLoadingFile ? t.loadingFile : t.selectFileButton}</span>
                  </button>
                </div>
              </div>

              {/* Compact 3 Sample Datasets Strip */}
              <div data-tour="sample-presets" className="mt-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-[#05080B] dark:text-white">
                    {isEn
                      ? 'Or try a ready-made sample dataset:'
                      : 'Atau langsung coba dengan dataset contoh:'}
                  </p>
                  <span className="font-mono text-[11px] text-[#596470] dark:text-[#A1A8B0]">
                    3 {isEn ? 'samples' : 'contoh'}
                  </span>
                </div>

                <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  {PRESET_CARDS.map(({ id, icon: Icon, surfaceLight, surfaceDark }) => {
                    const presetData = sampleDatasets[id]
                    const presetCopy = t.presets[id]
                    const rowCount = presetData?.rows?.length ?? 0

                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onSelectPreset(id)}
                        className={`group flex flex-col justify-between rounded-2xl border border-transparent p-3.5 text-left transition-colors duration-150 dark:border-white/8 ${surfaceLight} ${surfaceDark}`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#05080B] text-white dark:bg-[#000000] dark:text-[#00B4F0] dark:ring-1 dark:ring-white/15">
                              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                            <ArrowRight
                              className="h-3.5 w-3.5 text-[#05080B] opacity-55 transition-transform group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-white"
                              aria-hidden="true"
                            />
                          </div>
                          <p className="font-heading mt-2.5 text-sm font-semibold text-[#05080B] dark:text-white">
                            {presetCopy.label}
                          </p>
                          <p className="mt-0.5 text-[11.5px] leading-snug text-[#3F4954] dark:text-[#B4BCC4]">
                            {presetCopy.description}
                          </p>
                        </div>
                        <span className="mt-3 font-mono text-[11px] font-medium text-[#3F4954] tabular-nums dark:text-[#A1A8B0]">
                          {rowCount} {t.rowsLabel.toLowerCase()} · CSV
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3.5 text-xs text-[#3F4954] dark:border-white/10 dark:text-[#B4BCC4]">
              <span className="inline-flex items-center gap-1.5">
                <Info className="h-3.5 w-3.5 text-[#00759E] dark:text-[#00B4F0]" aria-hidden="true" />
                <span>
                  {isEn
                    ? 'Max 20 MB / 50,000 rows · Header row adjustable after upload'
                    : 'Maks. 20 MB / 50.000 baris · Baris header bisa diatur setelah unggah'}
                </span>
              </span>
              <span className="font-mono text-[11px] font-medium text-[#05080B] dark:text-white">
                .CSV · .XLSX · .XLS
              </span>
            </div>
          </section>

          {/* RIGHT 5 COLS: "Apa yang Diperiksa DataCare?" */}
          <section
            data-tour="qc-modules"
            aria-labelledby="qc-modules-heading"
            className="dc-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-5"
          >
            <div>
              <div>
                <h2
                  id="qc-modules-heading"
                  className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
                >
                  {t.qcInfoTitle}
                </h2>
                <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                  {isEn
                    ? 'Four automated checks run the moment your data loads'
                    : 'Empat modul pemeriksaan yang berjalan otomatis begitu data dimuat'}
                </p>
              </div>

              <ul className="mt-5 space-y-4">
                {QC_MODULES.map(({ id, icon: Icon }) => {
                  const cap = t.qcCapabilities[id]
                  return (
                    <li key={id} className="flex items-start gap-3.5">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#05080B] text-white dark:bg-[#16181C] dark:text-[#00B4F0]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <p className="font-heading text-sm font-semibold text-[#05080B] dark:text-white">
                          {cap.title}
                        </p>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#3F4954] dark:text-[#B4BCC4]">
                          {cap.detail}
                        </p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>

            <div className="mt-5 rounded-2xl bg-[#F5F8FA] p-4 dark:bg-[#14161A]">
              <p className="text-xs font-semibold text-[#05080B] dark:text-white">
                {isEn ? 'Auto-Fix vs Manual Review' : 'Auto-Fix vs Perbaikan Manual'}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#3F4954] dark:text-[#B4BCC4]">
                {isEn
                  ? '1-Click Auto-Fix safely cleans exact duplicate IDs, extra whitespace, inconsistent category casing, and mixed date formats. Critical errors (negative prices, invalid emails, blanks) are flagged for your review.'
                  : '1-Click Auto-Fix membersihkan duplikat ID, spasi berlebih, huruf kategori tak seragam, dan format tanggal secara aman. Error kritis (harga negatif, email salah, sel kosong) ditandai agar Anda verifikasi.'}
              </p>
            </div>
          </section>
        </div>

        {/* Recent Sessions Strip */}
        {recentSessions.length > 0 && (
          <section
            aria-labelledby="recent-sessions-heading"
            className="dc-card rounded-3xl p-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2
                  id="recent-sessions-heading"
                  className="font-heading text-base font-semibold text-[#05080B] dark:text-white"
                >
                  {isEn ? 'Resume Recent Work' : 'Lanjutkan Pekerjaan Terakhir'}
                </h2>
                <p className="text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                  {isEn
                    ? 'Auto-saved in this browser for up to 30 days'
                    : 'Tersimpan otomatis di browser hingga 30 hari'}
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenHistory}
                className="rounded-full border border-black/12 px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#EBF6FB] dark:border-white/15 dark:text-white dark:hover:bg-white/10"
              >
                {isEn ? `View all (${historySessions.length})` : `Lihat semua (${historySessions.length})`}
              </button>
            </div>

            <div className="mt-3.5 grid grid-cols-1 gap-3 md:grid-cols-3">
              {recentSessions.map((session) => {
                const label =
                  session.sourceType === 'preset' && session.presetId
                    ? (t.presets[session.presetId]?.label ?? session.fileName)
                    : session.fileName
                const summaryOnly = isSummaryOnlySession(session)

                return (
                  <button
                    key={session.id}
                    type="button"
                    onClick={() => onResumeSession(session)}
                    className="flex items-center justify-between gap-3 rounded-2xl bg-[#F5F8FA] p-3.5 text-left transition-colors hover:bg-[#E6F7FE] dark:bg-[#14161A] dark:hover:bg-[#1C1F24]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-[#00759E] dark:bg-[#000000] dark:text-[#00B4F0]">
                        {session.sourceType === 'preset' ? (
                          <Database className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <FileSpreadsheet className="h-4 w-4" aria-hidden="true" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#05080B] dark:text-white">
                          {label}
                        </p>
                        <p className="text-[11px] text-[#3F4954] dark:text-[#A1A8B0]">
                          {(session.rowCount ?? 0).toLocaleString()} {t.rowsLabel.toLowerCase()}
                          {summaryOnly ? ` · ${t.history.summaryOnlyBadge}` : ''}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 font-mono text-sm font-semibold text-[#05080B] tabular-nums dark:text-[#00B4F0]">
                      {session.healthScore ?? 0}%
                    </span>
                  </button>
                )
              })}
            </div>
          </section>
        )}
      </div>
    )
  }

  // =========================================================================
  // STATE B: ACTIVE DATASET DASHBOARD (FULL-WIDTH, DATASET BAR HIDDEN)
  // =========================================================================
  return (
    <div className="space-y-5 sm:space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div data-tour="active-toolbar" className="mb-2 flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetData}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? 'Back to Upload' : 'Kembali ke Beranda'}</span>
            </button>

            <button
              type="button"
              disabled={isLoadingFile}
              onClick={onTriggerUpload}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-[#00B4F0]/35 bg-[#E6F7FE] px-3.5 py-1.5 text-xs font-semibold text-[#006D94] transition-colors hover:bg-[#D2F0FD] dark:border-[#00B4F0]/30 dark:bg-[#16181C] dark:text-[#00B4F0] dark:hover:bg-[#1E2228]"
            >
              <UploadCloud className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isEn ? 'Upload New File' : 'Unggah File Baru'}</span>
            </button>

            <div ref={switcherRef} className="relative">
              <button
                type="button"
                aria-expanded={isSwitcherOpen}
                aria-haspopup="menu"
                onClick={() => setIsSwitcherOpen((prev) => !prev)}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:border-white/15 dark:bg-[#0D0E11] dark:text-[#B4BCC4] dark:hover:bg-[#1C1F24]"
              >
                <Database className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isEn ? 'Switch Sample' : 'Ganti Contoh'}</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${isSwitcherOpen ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>

              {isSwitcherOpen && (
                <div
                  role="menu"
                  className="dc-card absolute left-0 z-20 mt-2 w-64 rounded-2xl p-1.5"
                >
                  {PRESET_CARDS.map(({ id, icon: Icon }) => {
                    const presetCopy = t.presets[id]
                    const isSelected = activePresetId === id
                    return (
                      <button
                        key={id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setIsSwitcherOpen(false)
                          onSelectPreset(id)
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-xl px-3 py-2 text-left text-xs transition-colors ${
                          isSelected
                            ? 'bg-[#E6F7FE] font-semibold text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
                            : 'text-[#05080B] hover:bg-[#F5F8FA] dark:text-white dark:hover:bg-white/8'
                        }`}
                      >
                        <span className="flex items-center gap-2 truncate">
                          <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span className="truncate">{presetCopy.label}</span>
                        </span>
                        {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          <h1 className="font-heading text-[clamp(1.75rem,2.7vw,2.25rem)] leading-tight font-medium tracking-[-0.03em] text-[#05080B] dark:text-white">
            {activeDatasetDisplayName}
          </h1>
          <p className="mt-1 text-sm text-[#3F4954] dark:text-[#B4BCC4]">
            {activeDataset.rows.length.toLocaleString()} {t.rowsLabel.toLowerCase()} ·{' '}
            {activeDataset.columns.length} {t.columnsLabel.toLowerCase()} ·{' '}
            {isEn ? 'Processed locally in your browser.' : 'Diproses lokal di browser Anda.'}
          </p>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {hasAutoFixableIssues && (
            <button
              type="button"
              onClick={onAutoFix}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#00B4F0] px-5 py-2 text-sm font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
            >
              <Wand2 className="h-4 w-4" aria-hidden="true" />
              <span>{isEn ? '1-Click Auto-Fix' : 'Perbaiki Otomatis'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenQcTable}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-[#05080B] px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0E1A24] dark:bg-white dark:text-[#05080B] dark:hover:bg-[#E6F7FE]"
          >
            <Table2 className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? 'Open Table' : 'Buka Tabel'}</span>
          </button>
          <button
            type="button"
            onClick={onExportCsv}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-black/12 bg-white px-4 py-2 text-sm font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:hover:bg-[#1C1F24]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{isEn ? 'Export CSV' : 'Unduh CSV'}</span>
          </button>
        </div>
      </div>

      {errorKey && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-[#FFF1F2] px-4 py-3 text-sm text-[#BE123C] dark:border-rose-500/30 dark:bg-[#230E14] dark:text-[#FDA4AF]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.errors[errorKey] ?? t.errors.parseError}</span>
          </div>
          <button
            type="button"
            onClick={onDismissError}
            aria-label={t.dismissErrorLabel}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full hover:bg-rose-200/60 dark:hover:bg-rose-900/50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Full-Width 12-Col Active Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          data-tour="overview-health"
          aria-labelledby="health-chart-heading"
          className="dc-card rounded-3xl p-5 sm:p-6 lg:col-span-8"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2.5">
                <h2
                  id="health-chart-heading"
                  className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
                >
                  {isEn ? 'Column Cleanliness Score' : 'Skor Kebersihan per Kolom'}
                </h2>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold tabular-nums ${scoreTheme.cls}`}
                >
                  {score}%
                  {hasModifications && scoreDelta !== 0 && (
                    <span>
                      ({scoreDelta > 0 ? `+${scoreDelta}%` : `${scoreDelta}%`})
                    </span>
                  )}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                {isEn
                  ? `${qcReport.summary.validRowCount} of ${qcReport.summary.totalRows} rows free of critical errors · ${qcReport.summary.errorCellCount} errors, ${qcReport.summary.warningCellCount} warnings.`
                  : `${qcReport.summary.validRowCount} dari ${qcReport.summary.totalRows} baris bebas error kritis · ${qcReport.summary.errorCellCount} error, ${qcReport.summary.warningCellCount} peringatan.`}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenMiniBi}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#E6F7FE] hover:text-[#006D94] dark:border-white/15 dark:bg-[#16181C] dark:text-[#00B4F0] dark:hover:bg-[#1E2228]"
            >
              <span>{isEn ? 'Open Mini-BI' : 'Buka Mini-BI'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-4 h-[230px] w-full min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={columnChartData}
                margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="dcCyanFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#00B4F0" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#00B4F0" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="dcIssueFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#E11D48" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#E11D48" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke={isDark ? 'rgba(255,255,255,0.1)' : 'rgba(5,8,11,0.07)'}
                />
                <XAxis
                  dataKey="column"
                  tick={{
                    fill: isDark ? '#B4BCC4' : '#3F4954',
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(val) => `${val}%`}
                  tick={{
                    fill: isDark ? '#8E96A0' : '#596470',
                    fontSize: 11,
                  }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  content={<OverviewChartTooltip isEn={isEn} />}
                  cursor={{
                    stroke: '#00B4F0',
                    strokeWidth: 1,
                    strokeDasharray: '3 3',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="cleanPct"
                  stroke="#00B4F0"
                  strokeWidth={2.2}
                  fill="url(#dcCyanFill)"
                  activeDot={{ r: 5, fill: '#05080B', stroke: '#00B4F0', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="issuePct"
                  stroke="#E11D48"
                  strokeWidth={1.75}
                  fill="url(#dcIssueFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
            <div className="flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#00B4F0]" aria-hidden="true" />
                {isEn ? 'Clean cells (%)' : 'Sel bersih (%)'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-[#E11D48]" aria-hidden="true" />
                {isEn ? 'Flagged cells (%)' : 'Sel bermasalah (%)'}
              </span>
            </div>
            {auditLogsCount > 0 && (
              <span className="font-mono text-xs font-medium text-[#00759E] dark:text-[#00B4F0]">
                {isEn
                  ? `${auditLogsCount} changes recorded`
                  : `${auditLogsCount} perubahan tercatat`}
              </span>
            )}
          </div>
        </section>

        {/* Business Impact Card (4 cols) */}
        <section
          data-tour="business-impact"
          aria-labelledby="business-impact-heading"
          className="dc-card flex flex-col justify-between rounded-3xl p-5 sm:p-6 lg:col-span-4"
        >
          {businessImpact && (
            <div>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2
                    id="business-impact-heading"
                    className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
                  >
                    {isEn ? 'Business Impact' : 'Dampak Bisnis'}
                  </h2>
                  <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                    {businessImpact.isClean
                      ? isEn
                        ? 'No operational risk detected'
                        : 'Tidak ada risiko operasional terdeteksi'
                      : isEn
                        ? 'Estimated exposure from flagged rows'
                        : 'Estimasi eksposur dari baris bermasalah'}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                    businessImpact.isClean
                      ? 'bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]'
                      : 'bg-[#FFFBEB] text-[#B45309] dark:bg-[#1C1709] dark:text-[#FBBF24]'
                  }`}
                >
                  {businessImpact.isClean
                    ? isEn
                      ? 'Ready'
                      : 'Siap'
                    : isEn
                      ? 'Needs review'
                      : 'Perlu cek'}
                </span>
              </div>

              <div className="mt-4 rounded-2xl bg-[#F5F8FA] p-4 dark:bg-[#14161A]">
                <p className="text-xs font-medium text-[#3F4954] dark:text-[#B4BCC4]">
                  {businessImpact.estimate.kind === 'currency'
                    ? isEn
                      ? 'Estimated stock value affected'
                      : 'Estimasi nilai stok terdampak'
                    : isEn
                      ? 'Affected records share'
                      : 'Proporsi data terdampak'}
                </p>
                <p className="mt-1 font-mono text-2xl font-semibold text-[#05080B] tabular-nums dark:text-white">
                  {businessImpact.estimate.kind === 'currency'
                    ? formatRupiah(businessImpact.estimate.amount, lang)
                    : `${businessImpact.facts.affectedCount} / ${businessImpact.facts.totalCount} (${businessImpact.estimate.affectedPercent}%)`}
                </p>
              </div>

              {businessImpact.facts.breakdown.length > 0 ? (
                <ul className="mt-4 divide-y divide-black/8 dark:divide-white/10">
                  {businessImpact.facts.breakdown.slice(0, 4).map((item) => (
                    <li
                      key={item.key}
                      className="flex items-center justify-between gap-3 py-2.5 text-xs"
                    >
                      <span className="font-medium text-[#3F4954] dark:text-[#B4BCC4]">
                        {breakdownLabels[item.key] ?? item.key}
                      </span>
                      <span className="font-mono text-sm font-semibold text-[#05080B] tabular-nums dark:text-white">
                        {item.count.toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-[#E6F7FE] px-4 py-3 text-xs font-medium text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {isEn
                      ? 'Dataset is clean and ready for reporting or export.'
                      : 'Dataset bersih dan siap dipakai untuk laporan atau ekspor.'}
                  </span>
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {/* Column Audit (Duplicate & Redundant Columns + Undo Removed) */}
      <ColumnAuditPanel
        columnAudit={columnAudit}
        totalColumns={activeDataset.columns.length}
        removedColumns={removedColumns}
        t={t}
        onDeleteColumns={onDeleteColumns}
        onRestoreRemovedColumns={onRestoreRemovedColumns}
      />

      {/* Bottom Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section
          aria-labelledby="checklist-card-heading"
          className="dc-card rounded-3xl p-5 sm:p-6 lg:col-span-7"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2
                id="checklist-card-heading"
                className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
              >
                {isEn ? 'Quality Checklist' : 'Checklist Kualitas'}
              </h2>
              <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                {isEn
                  ? 'Track cleanliness across 4 core QC pillars'
                  : 'Pantau kebersihan di 4 pilar QC utama'}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenQcTable}
              className="rounded-full border border-black/12 px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#E6F7FE] hover:text-[#006D94] dark:border-white/15 dark:text-[#00B4F0] dark:hover:bg-[#1C1F24]"
            >
              {isEn ? 'Fix in Table' : 'Perbaiki di Tabel'}
            </button>
          </div>

          <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {qualityChecklist.map((item) => {
              const Icon = item.icon
              const barColor =
                item.percent >= 90
                  ? 'bg-[#00B4F0]'
                  : item.percent >= 70
                    ? 'bg-[#0E1A24] dark:bg-white'
                    : 'bg-[#E11D48]'
              return (
                <li
                  key={item.id}
                  className="flex items-center gap-3 rounded-2xl bg-[#F5F8FA] p-3.5 dark:bg-[#14161A]"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#05080B] text-white dark:bg-[#000000] dark:text-[#00B4F0] dark:ring-1 dark:ring-white/12">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="truncate text-xs font-semibold text-[#05080B] dark:text-white">
                        {item.label}
                      </p>
                      <span className="shrink-0 font-mono text-sm font-semibold text-[#05080B] tabular-nums dark:text-white">
                        {item.percent}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-black/10 dark:bg-white/12">
                      <div
                        className={`h-full rounded-full transition-all duration-150 ${barColor}`}
                        style={{ width: `${item.percent}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-[#3F4954] dark:text-[#A1A8B0]">
                      {item.detail}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>

        <section
          data-tour="qc-modules"
          aria-labelledby="active-qc-modules-heading"
          className="dc-card rounded-3xl p-5 sm:p-6 lg:col-span-5"
        >
          <h2
            id="active-qc-modules-heading"
            className="font-heading text-lg font-semibold text-[#05080B] dark:text-white"
          >
            {t.qcInfoTitle}
          </h2>

          <ul className="mt-4 space-y-3">
            {QC_MODULES.map(({ id, icon: Icon }) => {
              const cap = t.qcCapabilities[id]
              return (
                <li key={id} className="flex items-start gap-3">
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E6F7FE] text-[#006D94] dark:bg-[#16181C] dark:text-[#00B4F0]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#05080B] dark:text-white">
                      {cap.title}
                    </p>
                    <p className="mt-0.5 text-xs text-[#3F4954] dark:text-[#B4BCC4]">
                      {cap.detail}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      </div>
    </div>
  )
}

export default OverviewDashboard
