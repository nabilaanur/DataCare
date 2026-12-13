# DataCare Design Direction (`DESIGN.md`)

> Reading this as: Client-side data quality & mini-BI workspace for operations, analysts, and non-technical teams, built on a high-contrast Black / Slate / Cyan / White brand system with a Pure Black Dark Mode (`#000000`), dial ENERGY 2 / RHYTHM 2 / MOTION 1.

Dial: ENERGY 2 / RHYTHM 2 / MOTION 1

---

## 1. Core Brand Palette (WCAG AA Verified)

| Role | Name | Hex | Purpose |
|---|---|---|---|
| Base | **Black** | `#05080B` / `#000000` | Primary ink (Light), Pure Black Dark Mode canvas (`#000000`), active pills, dark tooltips |
| Depth | **Slate / Carbon** | `#0E1A24` (Light depth) · `#0D0E11` / `#16181C` (Dark neutral cards) | Secondary structural surfaces; Dark Mode stays pure neutral black/carbon with zero navy cast |
| Accent | **Cyan** | `#00B4F0` (surface/bar/Dark text) · `#00759E` (Light text) | Primary click CTAs (`#00B4F0` fill + `#05080B` text), charts, progress bars, focus rings, logo glow |
| Light | **White** | `#FFFFFF` | Light Mode card surfaces, high-contrast Dark Mode text & active pills |

### Verified Contrast Pairings (`contrast-check.py`)
- Black `#05080B` on White `#FFFFFF`: **20.08:1** (PASS)
- Secondary `#3F4954` on White `#FFFFFF`: **9.16:1** (PASS)
- Black `#05080B` on Cyan `#00B4F0` CTA: **8.40:1** (PASS — never white text on `#00B4F0`)
- Deep Cyan `#00759E` on White `#FFFFFF`: **5.20:1** (PASS)
- Deep Cyan `#006D94` on Soft Cyan `#E6F7FE`: **5.28:1** (PASS)
- White `#FFFFFF` on Pure Black `#000000`: **21.00:1** (PASS)
- White `#FFFFFF` on Carbon `#0D0E11`: **19.19:1** (PASS)
- Cyan `#00B4F0` on Carbon `#0D0E11`: **8.03:1** (PASS)

---

## 2. Anti-Clash & Pure Black Dark Mode Rules

1. **Dark Mode is Pure Black, never Navy:** Dark canvas is `#000000`, top cards `#0D0E11`, inner muted blocks `#16181C`, hairline borders `rgba(255, 255, 255, 0.11)`. Zero blue/navy background washes in dark mode.
2. **Primary CTA uses Cyan `#00B4F0` + Black `#05080B` text:** Bold, legible (8.40:1), strictly one primary Cyan button per visual region.
3. **Active nav & structural controls stay monochrome:** Solid Black `#05080B` (Light) / solid White `#FFFFFF` (Dark) so navigation never competes with Cyan charts or CTAs.
4. **Charts & Progress Bars use Cyan `#00B4F0`:** Clean data uses Cyan; flagged errors use semantic Rose (`#BE123C` / `#E11D48`) and warnings use semantic Amber (`#B45309`).
