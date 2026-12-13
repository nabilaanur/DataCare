export const DEFAULT_CHART_COLOR = '#00B4F0'

export const PRESET_CHART_COLORS = [
  { id: 'cyan', hex: '#00B4F0' },
  { id: 'slate', hex: '#0E1A24' },
  { id: 'black', hex: '#05080B' },
  { id: 'sky', hex: '#00759E' },
  { id: 'amber', hex: '#D97706' },
  { id: 'rose', hex: '#E11D48' },
  { id: 'neutral', hex: '#64748B' },
]

const FULL_HEX_REGEX = /^#([0-9A-Fa-f]{6})$/
const SHORT_HEX_REGEX = /^#([0-9A-Fa-f]{3})$/

export function normalizeHexColor(input) {
  if (typeof input !== 'string') return null
  const trimmed = input.trim()
  const withHash = trimmed.startsWith('#') ? trimmed : `#${trimmed}`

  if (FULL_HEX_REGEX.test(withHash)) {
    return withHash.toUpperCase()
  }

  const shortMatch = SHORT_HEX_REGEX.exec(withHash)
  if (shortMatch) {
    const [r, g, b] = shortMatch[1].split('')
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase()
  }

  return null
}

export function resolveChartColor(color) {
  return normalizeHexColor(color) ?? DEFAULT_CHART_COLOR
}

function hexToRgb(hex) {
  const clean = resolveChartColor(hex).slice(1)
  return {
    r: Number.parseInt(clean.slice(0, 2), 16),
    g: Number.parseInt(clean.slice(2, 4), 16),
    b: Number.parseInt(clean.slice(4, 6), 16),
  }
}

function rgbToHsl(r, g, b) {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const delta = max - min

  let h = 0
  let s = 0
  const l = (max + min) / 2

  if (delta !== 0) {
    s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min)
    if (max === rn) {
      h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60
    } else if (max === gn) {
      h = ((bn - rn) / delta + 2) * 60
    } else {
      h = ((rn - gn) / delta + 4) * 60
    }
  }

  return { h, s: s * 100, l: l * 100 }
}

function hslToHex(h, s, l) {
  const hue = ((h % 360) + 360) % 360
  const sat = Math.min(100, Math.max(0, s)) / 100
  const light = Math.min(100, Math.max(0, l)) / 100

  const c = (1 - Math.abs(2 * light - 1)) * sat
  const x = c * (1 - Math.abs(((hue / 60) % 2) - 1))
  const m = light - c / 2

  let r1 = 0
  let g1 = 0
  let b1 = 0

  if (hue < 60) {
    r1 = c
    g1 = x
  } else if (hue < 120) {
    r1 = x
    g1 = c
  } else if (hue < 180) {
    g1 = c
    b1 = x
  } else if (hue < 240) {
    g1 = x
    b1 = c
  } else if (hue < 300) {
    r1 = x
    b1 = c
  } else {
    r1 = c
    b1 = x
  }

  const toHex = (val) =>
    Math.round((val + m) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase()

  return `#${toHex(r1)}${toHex(g1)}${toHex(b1)}`
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value))
}

/**
 * Generates 7 harmonious, clearly distinguishable tonal & analogous variations
 * derived from the user's chosen base hex color for Pie / Donut charts.
 */
export function generateDonutPalette(baseHex) {
  const normalized = resolveChartColor(baseHex)
  const { r, g, b } = hexToRgb(normalized)
  const { h, s, l } = rgbToHsl(r, g, b)

  // Neutral / near-gray base colors use clean lightness steps across cool slate tones
  if (s < 12) {
    const baseHue = s < 3 ? 215 : h
    const baseSat = Math.max(s, 14)
    return [
      normalized,
      hslToHex(baseHue, baseSat, clamp(l + 18, 56, 72)),
      hslToHex(baseHue, baseSat, clamp(l - 14, 24, 38)),
      hslToHex(baseHue, baseSat + 4, clamp(l + 30, 68, 82)),
      hslToHex(baseHue, baseSat + 6, clamp(l + 8, 44, 58)),
      hslToHex(baseHue, baseSat, clamp(l - 22, 18, 30)),
      hslToHex(baseHue, baseSat + 8, clamp(l + 24, 62, 76)),
    ]
  }

  const vividSat = clamp(s, 42, 86)
  const baseLight = clamp(l, 32, 58)

  return [
    normalized,
    hslToHex(h + 22, clamp(vividSat - 4, 38, 84), clamp(baseLight + 14, 48, 66)),
    hslToHex(h - 24, clamp(vividSat - 2, 40, 84), clamp(baseLight + 6, 40, 58)),
    hslToHex(h + 46, clamp(vividSat - 8, 36, 80), clamp(baseLight + 20, 56, 74)),
    hslToHex(h - 12, clamp(vividSat + 4, 44, 88), clamp(baseLight - 12, 24, 42)),
    hslToHex(h + 12, clamp(vividSat - 10, 34, 78), clamp(baseLight + 26, 62, 80)),
    hslToHex(h - 42, clamp(vividSat - 6, 38, 82), clamp(baseLight + 12, 46, 64)),
  ]
}
