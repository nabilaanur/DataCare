import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, Compass, X } from 'lucide-react'

const SPOTLIGHT_PADDING = 8
const POPOVER_GAP = 14

function findTargetElement(selector) {
  if (!selector || typeof document === 'undefined') return null
  const parts = selector
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  for (const part of parts) {
    const matches = document.querySelectorAll(part)
    for (const el of matches) {
      const rect = el.getBoundingClientRect()
      if (rect.width > 0 && rect.height > 0) {
        return el
      }
    }
  }
  return null
}

function OnboardingTour({ steps, copy, onStepEnter, onFinish, onSkip }) {
  const [currentIndex, setCurrentIndex] = useState(0)
  const [targetRect, setTargetRect] = useState(null)
  const [popoverSize, setPopoverSize] = useState({ width: 372, height: 248 })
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

  // Notify parent when step becomes active (auto-load sample / switch views)
  useEffect(() => {
    if (!currentStep) return
    onStepEnter?.(currentStep, safeIndex)
  }, [currentStep, safeIndex, onStepEnter])

  // Scroll target smoothly into view after DOM settles (after auto-load / view switch)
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

    const immediateEl = findTargetElement(currentStep.selector)
    if (immediateEl) {
      scrollAndMeasure()
    }
    const settleTimer1 = setTimeout(scrollAndMeasure, 220)
    const settleTimer2 = setTimeout(scheduleMeasure, 480)
    const settleTimer3 = setTimeout(scheduleMeasure, 760)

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

  const goToStep = useCallback(
    (targetIdx) => {
      const clamped = Math.max(0, Math.min(targetIdx, steps.length - 1))
      const nextStep = steps[clamped]
      if (nextStep && !findTargetElement(nextStep.selector)) {
        setTargetRect(null)
      }
      setCurrentIndex(clamped)
    },
    [steps],
  )

  const handleNext = useCallback(() => {
    if (isLast) {
      onFinish()
    } else {
      goToStep(safeIndex + 1)
    }
  }, [goToStep, isLast, onFinish, safeIndex])

  const handleBack = useCallback(() => {
    goToStep(safeIndex - 1)
  }, [goToStep, safeIndex])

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
  const popoverWidth = Math.min(380, viewport.width - viewportMargin * 2)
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
      {/* Click-blocking backdrop */}
      <div
        aria-hidden="true"
        onClick={onSkip}
        className={`fixed inset-0 z-[9998] transition-opacity duration-200 ${
          spotlight ? 'bg-transparent' : 'bg-black/70 backdrop-blur-[1px]'
        }`}
      />

      {/* Spotlight Cutout Frame around Active Section */}
      {spotlight && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed z-[9998] rounded-3xl ring-2 ring-[#00B4F0] transition-all duration-250 ease-out"
          style={{
            top: `${spotlight.top}px`,
            left: `${spotlight.left}px`,
            width: `${spotlight.width}px`,
            height: `${spotlight.height}px`,
            boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.72)',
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
        className="fixed z-[9999] max-h-[calc(100dvh-24px)] overflow-y-auto rounded-3xl border border-black/12 bg-white text-[#05080B] shadow-2xl shadow-black/25 transition-all duration-200 dark:border-white/15 dark:bg-[#0D0E11] dark:text-white dark:shadow-black/80"
      >
        {/* Top Progress Bar */}
        <div
          aria-hidden="true"
          className="h-1 w-full bg-black/8 dark:bg-white/10"
        >
          <div
            className="h-full bg-[#00B4F0] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="p-4 sm:p-5">
          {/* Header Row: Step Counter + Section Tag + Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E6F7FE] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#006D94] tabular-nums dark:bg-[#16181C] dark:text-[#00B4F0]">
                <Compass className="h-3 w-3" aria-hidden="true" />
                <span>
                  {safeIndex + 1} / {steps.length}
                </span>
              </span>
              {currentStep.sectionLabel && (
                <span className="rounded-full bg-[#F1F5F8] px-2.5 py-0.5 text-[11px] font-medium text-[#3F4954] dark:bg-[#14161A] dark:text-[#B4BCC4]">
                  {currentStep.sectionLabel}
                </span>
              )}
            </div>

            <button
              type="button"
              onClick={onSkip}
              aria-label={copy.closeAriaLabel}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Step Title & Guidance Text */}
          <h3
            id="onboarding-tour-title"
            className="font-heading mt-3 text-base font-semibold tracking-tight text-[#05080B] dark:text-white"
          >
            {currentStep.title}
          </h3>
          <p
            id="onboarding-tour-desc"
            className="mt-1.5 text-xs leading-relaxed text-pretty text-[#3F4954] dark:text-[#CBD3DB]"
          >
            {currentStep.description}
          </p>

          {/* Clickable Step Dots */}
          <div
            className="mt-4 flex items-center gap-1.5"
            role="tablist"
            aria-label={copy.triggerLabel}
          >
            {steps.map((step, idx) => {
              const isCurrent = idx === safeIndex
              return (
                <button
                  key={step.id}
                  type="button"
                  role="tab"
                  aria-selected={isCurrent}
                  aria-label={`${idx + 1}. ${step.title}`}
                  onClick={() => goToStep(idx)}
                  className={`h-2 cursor-pointer rounded-full transition-all duration-200 ${
                    isCurrent
                      ? 'w-6 bg-[#00B4F0]'
                      : idx < safeIndex
                        ? 'w-2 bg-[#05080B]/45 hover:bg-[#00B4F0] dark:bg-white/50'
                        : 'w-2 bg-black/15 hover:bg-black/35 dark:bg-white/20 dark:hover:bg-white/40'
                  }`}
                />
              )
            })}
          </div>

          {/* Footer Navigation Controls */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3.5 dark:border-white/10">
            <button
              type="button"
              onClick={onSkip}
              className="cursor-pointer rounded-full px-2.5 py-1.5 text-xs font-semibold text-[#3F4954] transition-colors hover:bg-[#F1F5F8] hover:text-[#05080B] dark:text-[#B4BCC4] dark:hover:bg-white/10 dark:hover:text-white"
            >
              {copy.skipButton}
            </button>

            <div className="flex items-center gap-2">
              {!isFirst && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex min-h-[36px] cursor-pointer items-center gap-1 rounded-full border border-black/12 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#F1F5F8] dark:border-white/15 dark:bg-[#14161A] dark:text-white dark:hover:bg-[#1C1F24]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.backButton}</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleNext}
                className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full bg-[#00B4F0] px-4 py-1.5 text-xs font-semibold text-[#05080B] transition-colors hover:bg-[#1AC1F7]"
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
