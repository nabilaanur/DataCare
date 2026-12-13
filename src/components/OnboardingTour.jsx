import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Sparkles, X } from 'lucide-react'

const SPOTLIGHT_PADDING = 8
const POPOVER_GAP = 14

function findTargetElement(selector) {
  if (!selector || typeof document === 'undefined') return null
  const parts = selector
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const part of parts) {
    const el = document.querySelector(part)
    if (el) return el
  }
  return null
}

function OnboardingTour({ steps, copy, onStepEnter, onFinish, onSkip }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [targetRect, setTargetRect] = useState(null)
  const [popoverSize, setPopoverSize] = useState({ width: 356, height: 224 })
  const [viewport, setViewport] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }))
  const popoverRef = useRef(null)

  const safeIndex = Math.min(currentIndex, Math.max(0, steps.length - 1))
  const currentStep = steps[safeIndex]
  const isFirst = safeIndex === 0
  const isLast = safeIndex === steps.length - 1

  const measureTarget = useCallback(() => {
    if (!currentStep) return
    const element = findTargetElement(currentStep.selector)
    if (!element) {
      setTargetRect(null)
      return
    }
    const rect = element.getBoundingClientRect()
    if (rect.width === 0 && rect.height === 0) {
      setTargetRect(null)
      return
    }
    setTargetRect({
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      bottom: rect.bottom,
      right: rect.right,
    })
  }, [currentStep])

  // Notify parent when step becomes active (auto-load Preset #1 / switch tabs)
  useEffect(() => {
    if (!currentStep) return
    onStepEnter?.(currentStep, safeIndex)
  }, [currentStep, safeIndex, onStepEnter])

  // Scroll target smoothly into view after DOM settles (e.g. 250ms after auto-load/tab switch)
  useEffect(() => {
    if (!currentStep) return

    let frameId = null
    let hasScrolled = false

    const scheduleMeasure = () => {
      if (frameId !== null) cancelAnimationFrame(frameId)
      frameId = requestAnimationFrame(() => {
        setViewport({
          width: window.innerWidth,
          height: window.innerHeight,
        })
        measureTarget()
      })
    }

    const scrollAndMeasure = () => {
      const element = findTargetElement(currentStep.selector)
      if (element && !hasScrolled) {
        hasScrolled = true
        element.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
          inline: 'nearest',
        })
      }
      scheduleMeasure()
    }

    // Immediate measure if target is already in DOM, plus 250ms settle for auto-load/tab switch
    const immediateEl = findTargetElement(currentStep.selector)
    if (immediateEl) {
      scrollAndMeasure()
    }
    const settleTimer1 = setTimeout(scrollAndMeasure, 250)
    const settleTimer2 = setTimeout(scheduleMeasure, 520)
    const settleTimer3 = setTimeout(scheduleMeasure, 800)

    window.addEventListener('scroll', scheduleMeasure, true)
    window.addEventListener('resize', scheduleMeasure)

    return () => {
      if (frameId !== null) cancelAnimationFrame(frameId)
      clearTimeout(settleTimer1)
      clearTimeout(settleTimer2)
      clearTimeout(settleTimer3)
      window.removeEventListener('scroll', scheduleMeasure, true)
      window.removeEventListener('resize', scheduleMeasure)
    }
  }, [currentStep, measureTarget])

  // Measure rendered popover dimensions for accurate clamping
  useLayoutEffect(() => {
    if (!popoverRef.current) return
    const rect = popoverRef.current.getBoundingClientRect()
    if (rect.width > 0 && rect.height > 0) {
      setPopoverSize((prev) =>
        Math.abs(prev.width - rect.width) > 2 ||
        Math.abs(prev.height - rect.height) > 2
          ? { width: rect.width, height: rect.height }
          : prev,
      )
    }
  }, [safeIndex, currentStep?.description, viewport.width])

  const handleNext = useCallback(() => {
    if (isLast) {
      onFinish()
    } else {
      const nextStep = steps[Math.min(safeIndex + 1, steps.length - 1)]
      if (nextStep && !findTargetElement(nextStep.selector)) {
        setTargetRect(null)
      }
      setCurrentIndex((prev) => Math.min(prev + 1, steps.length - 1))
    }
  }, [isLast, onFinish, safeIndex, steps])

  const handleBack = useCallback(() => {
    const prevStep = steps[Math.max(safeIndex - 1, 0)]
    if (prevStep && !findTargetElement(prevStep.selector)) {
      setTargetRect(null)
    }
    setCurrentIndex((prev) => Math.max(prev - 1, 0))
  }, [safeIndex, steps])

  // Keyboard navigation: Esc to skip, Left/Right arrows to step
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onSkip()
      } else if (event.key === 'ArrowRight') {
        event.preventDefault()
        handleNext()
      } else if (event.key === 'ArrowLeft' && !isFirst) {
        event.preventDefault()
        handleBack()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleBack, handleNext, isFirst, onSkip])

  if (!currentStep) return null

  const viewportMargin = viewport.width < 480 ? 12 : 16

  // Compute spotlight cutout clamped softly to viewport
  const spotlight = targetRect
    ? (() => {
        const rawTop = targetRect.top - SPOTLIGHT_PADDING
        const rawLeft = targetRect.left - SPOTLIGHT_PADDING
        const rawRight = targetRect.right + SPOTLIGHT_PADDING
        const rawBottom = targetRect.bottom + SPOTLIGHT_PADDING

        const top = Math.max(4, rawTop)
        const left = Math.max(4, rawLeft)
        const right = Math.min(viewport.width - 4, rawRight)
        const bottom = Math.min(viewport.height - 4, rawBottom)

        const width = Math.max(0, right - left)
        const height = Math.max(0, bottom - top)
        return width > 8 && height > 8 ? { top, left, width, height } : null
      })()
    : null

  // Compute popover placement without ever overflowing desktop or mobile viewport
  const popoverWidth = Math.min(368, viewport.width - viewportMargin * 2)
  const popoverHeight = Math.min(
    popoverSize.height,
    viewport.height - viewportMargin * 2,
  )

  let popoverTop = Math.max(
    viewportMargin,
    (viewport.height - popoverHeight) / 2,
  )
  let popoverLeft = Math.max(
    viewportMargin,
    (viewport.width - popoverWidth) / 2,
  )

  if (spotlight) {
    const spotlightBottom = spotlight.top + spotlight.height
    const spaceBelow = viewport.height - spotlightBottom
    const spaceAbove = spotlight.top

    if (spaceBelow >= popoverHeight + POPOVER_GAP + viewportMargin) {
      popoverTop = spotlightBottom + POPOVER_GAP
    } else if (spaceAbove >= popoverHeight + POPOVER_GAP + viewportMargin) {
      popoverTop = spotlight.top - popoverHeight - POPOVER_GAP
    } else {
      // Target is tall — anchor neatly near bottom of viewport for easy reading
      popoverTop = Math.max(
        viewportMargin,
        viewport.height - popoverHeight - viewportMargin,
      )
    }

    const centeredLeft = spotlight.left + spotlight.width / 2 - popoverWidth / 2
    popoverLeft = Math.min(
      Math.max(centeredLeft, viewportMargin),
      viewport.width - popoverWidth - viewportMargin,
    )
  }

  const progressPct = Math.round(((safeIndex + 1) / steps.length) * 100)

  return (
    <div
      className="fixed inset-0 z-[9998]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-tour-title"
      aria-describedby="onboarding-tour-desc"
    >
      {/* Click-blocking backdrop (dimmed automatically by spotlight box-shadow, or full tint when centered) */}
      <div
        aria-hidden="true"
        onClick={onSkip}
        className={`fixed inset-0 z-[9998] transition-opacity duration-200 ${
          spotlight ? 'bg-transparent' : 'bg-slate-950/65 backdrop-blur-[1px]'
        }`}
      />

      {/* Spotlight Cutout Frame around Active Section */}
      {spotlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[9998] rounded-2xl ring-2 ring-[#0D9488] transition-all duration-250 ease-out dark:ring-teal-400"
          style={{
            top: `${spotlight.top}px`,
            left: `${spotlight.left}px`,
            width: `${spotlight.width}px`,
            height: `${spotlight.height}px`,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.62)',
          }}
        />
      )}

      {/* Guided Popover Card */}
      <div
        ref={popoverRef}
        style={{
          top: `${popoverTop}px`,
          left: `${popoverLeft}px`,
          width: `${popoverWidth}px`,
        }}
        className="fixed z-[9999] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-2xl border border-slate-200/95 bg-white text-[#0F172A] shadow-2xl shadow-slate-950/30 transition-all duration-200 dark:border-white/15 dark:bg-[#1E293B] dark:text-[#F8FAFC] dark:shadow-slate-950/80"
      >
        {/* Top Progress Bar */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-slate-100 dark:bg-slate-800"
        >
          <div
            className="h-full bg-gradient-to-r from-[#0D9488] via-[#2563EB] to-[#10B981] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-5">
          {/* Header Row: Step Counter + Close */}
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#0D9488] ring-1 ring-teal-200/80 tabular-nums dark:bg-[#0D9488]/20 dark:text-teal-300 dark:ring-teal-400/25">
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>
                {safeIndex + 1} / {steps.length}
              </span>
            </span>

            <button
              type="button"
              onClick={onSkip}
              aria-label={copy.closeAriaLabel}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Step Title & Guidance Text */}
          <h3
            id="onboarding-tour-title"
            className="font-heading mt-3 text-sm font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]"
          >
            {currentStep.title}
          </h3>
          <p
            id="onboarding-tour-desc"
            className="mt-1.5 text-xs leading-relaxed text-pretty text-slate-700 dark:text-slate-200"
          >
            {currentStep.description}
          </p>

          {/* Footer Navigation Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3.5 dark:border-white/10">
            <button
              type="button"
              onClick={onSkip}
              className="cursor-pointer rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#0F172A] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#0D9488] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {copy.skipButton}
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-xs transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488] dark:border-white/12 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.backButton}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-transparent bg-gradient-to-r from-[#0D9488] to-[#2563EB] px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm shadow-[#0D9488]/25 transition-all duration-150 hover:from-[#0F766E] hover:to-[#1D4ED8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0D9488]"
              >
                <span>{isLast ? copy.finishButton : copy.nextButton}</span>
                {isLast ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OnboardingTour
