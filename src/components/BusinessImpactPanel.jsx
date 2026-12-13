import {
  Calculator,
  CheckCircle2,
  ClipboardCheck,
  Compass,
  Info,
  TrendingUp,
} from 'lucide-react'

function formatCurrencyIdr(amount, lang) {
  const locale = lang === 'en' ? 'en-US' : 'id-ID'
  return `Rp ${new Intl.NumberFormat(locale).format(Math.round(amount))}`
}

function BusinessImpactPanel({ impact, hasAutoFixableIssues, lang, t }) {
  const copy = t.impact
  const domainCopy = copy[impact.domain] ?? copy.general
  const isClean = impact.isClean

  const factHeadline = isClean
    ? domainCopy.factClean
    : domainCopy.factHeadline.replace(
        '{count}',
        impact.facts.affectedCount.toLocaleString(),
      )

  const actionText = isClean
    ? domainCopy.actionClean
    : hasAutoFixableIssues
      ? domainCopy.actionAutoFix
      : domainCopy.actionManual

  const ecommerceValuationNote =
    impact.estimate.kind === 'currency'
      ? isClean
        ? domainCopy.valuationNoteClean
        : impact.estimate.valuedRowCount > 0 &&
            impact.estimate.excludedFromValuationCount > 0
          ? domainCopy.valuationNote
              .replace(
                '{valued}',
                impact.estimate.valuedRowCount.toLocaleString(),
              )
              .replace(
                '{excluded}',
                impact.estimate.excludedFromValuationCount.toLocaleString(),
              )
          : impact.estimate.valuedRowCount === 0 &&
              impact.estimate.excludedFromValuationCount > 0
            ? domainCopy.valuationNoteAllExcluded.replace(
                '{excluded}',
                impact.estimate.excludedFromValuationCount.toLocaleString(),
              )
            : null
      : null

  return (
    <section
      data-tour="business-impact"
      aria-labelledby="business-impact-heading"
      className="min-w-0 rounded-2xl border border-slate-200/95 bg-white p-4 shadow-sm shadow-slate-900/[0.04] transition-colors duration-200 dark:border-white/12 dark:bg-[#1E293B] dark:shadow-md dark:shadow-black/25 sm:p-5"
    >
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 pb-3.5 dark:border-white/10">
        <div className="flex items-center gap-2.5">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              isClean
                ? 'bg-[#10B981]/12 text-[#059669] ring-1 ring-[#10B981]/30 dark:bg-[#10B981]/20 dark:text-[#34D399]'
                : 'bg-teal-50 text-[#0D9488] ring-1 ring-teal-200/80 dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-500/30'
            }`}
          >
            {isClean ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <TrendingUp className="h-4 w-4" aria-hidden="true" />
            )}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <h2
              id="business-impact-heading"
              className="font-heading text-sm font-bold text-slate-900 dark:text-slate-100"
            >
              {copy.title}
            </h2>
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">
              {copy.domainBadge[impact.domain] ?? copy.domainBadge.general}
            </span>
          </div>
        </div>

        <span
          className={`rounded-md px-2.5 py-0.5 font-mono text-[11px] font-semibold ${
            isClean
              ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200/80 dark:bg-emerald-500/15 dark:text-emerald-300 dark:ring-emerald-400/25'
              : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200/80 dark:bg-amber-500/15 dark:text-amber-300 dark:ring-amber-400/25'
          }`}
        >
          {isClean ? copy.statusReady : copy.statusAttention}
        </span>
      </div>

      {/* 3 Credible Pillars: Data Facts | Estimate | Business Action */}
      <div className="mt-4 grid grid-cols-1 gap-3 lg:grid-cols-3">
        {/* Pillar 1: Fakta Data */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/95 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#0F172A]/85">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
              <ClipboardCheck
                className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400"
                aria-hidden="true"
              />
              <span>{copy.pillarFacts}</span>
            </div>

            <p
              className={`mt-2 text-xs leading-relaxed font-semibold text-pretty sm:text-[13px] ${
                isClean
                  ? 'text-emerald-800 dark:text-emerald-300'
                  : 'text-slate-900 dark:text-slate-100'
              }`}
            >
              {factHeadline}
            </p>
          </div>

          {impact.facts.breakdown.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-1.5">
              {impact.facts.breakdown.map((item) => (
                <li
                  key={item.key}
                  className="rounded-md border border-slate-200/90 bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-slate-700 dark:border-slate-700/80 dark:bg-slate-900 dark:text-slate-300"
                >
                  {(copy.breakdown[item.key] ?? item.key).replace(
                    '{count}',
                    item.count.toLocaleString(),
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Pillar 2: Estimasi */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200/95 bg-slate-50 p-3.5 dark:border-white/10 dark:bg-[#0F172A]/85">
          <div>
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wide text-slate-600 uppercase dark:text-slate-300">
              <Calculator
                className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                aria-hidden="true"
              />
              <span>{copy.pillarEstimate}</span>
            </div>

            {impact.estimate.kind === 'currency' ? (
              <div className="mt-2">
                <p
                  className={`font-mono text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${
                    isClean || impact.estimate.amount === 0
                      ? 'text-[#10B981] dark:text-[#34D399]'
                      : 'text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  {formatCurrencyIdr(impact.estimate.amount, lang)}
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {domainCopy.estimateLabel}
                </p>
                {ecommerceValuationNote && (
                  <p className="mt-1 text-[11px] leading-snug text-slate-500 dark:text-slate-400">
                    {ecommerceValuationNote}
                  </p>
                )}
              </div>
            ) : (
              <div className="mt-2">
                <p
                  className={`font-mono text-xl font-semibold tracking-tight tabular-nums sm:text-2xl ${
                    isClean
                      ? 'text-[#10B981] dark:text-[#34D399]'
                      : 'text-[#0F172A] dark:text-slate-100'
                  }`}
                >
                  {impact.estimate.affectedPercent}%
                </p>
                <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  {domainCopy.estimateLabel
                    .replace(
                      '{affected}',
                      impact.estimate.affectedCount.toLocaleString(),
                    )
                    .replace(
                      '{total}',
                      impact.estimate.totalCount.toLocaleString(),
                    )}
                </p>
              </div>
            )}
          </div>

          <p className="mt-3 flex items-start gap-1.5 border-t border-slate-200 pt-2 text-[11px] leading-snug text-slate-600 dark:border-white/10 dark:text-slate-300">
            <Info
              className="mt-0.5 h-3 w-3 shrink-0 text-slate-400 dark:text-slate-500"
              aria-hidden="true"
            />
            <span>
              {impact.estimate.kind === 'currency'
                ? copy.disclaimerCurrency
                : copy.disclaimerRatio}
            </span>
          </p>
        </div>

        {/* Pillar 3: Tindakan Bisnis */}
        <div
          className={`flex flex-col justify-between rounded-xl border p-3.5 transition-colors duration-200 ${
            isClean
              ? 'border-[#10B981]/30 bg-[#10B981]/[0.07] dark:border-[#10B981]/30 dark:bg-[#10B981]/12'
              : 'border-teal-200/80 bg-teal-50/55 dark:border-teal-500/30 dark:bg-[#0D9488]/12'
          }`}
        >
          <div>
            <div
              className={`flex items-center gap-1.5 text-[11px] font-bold tracking-wide uppercase ${
                isClean
                  ? 'text-[#047857] dark:text-[#34D399]'
                  : 'text-[#0D9488] dark:text-teal-300'
              }`}
            >
              <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{copy.pillarAction}</span>
            </div>

            <p
              className={`mt-2 text-xs leading-relaxed text-pretty sm:text-[13px] ${
                isClean
                  ? 'text-emerald-950/85 dark:text-emerald-100/90'
                  : 'text-slate-800 dark:text-slate-200'
              }`}
            >
              {actionText}
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export default BusinessImpactPanel
