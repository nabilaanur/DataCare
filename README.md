<div align="center">

<img src="public/logo-datacare-fix.png" alt="DataCare logo" width="68" />

# DataCare — Browser-Based Data Quality & Mini-BI Web App

<code>https://data-care.vercel.app</code>

[Live Demo](https://data-care.vercel.app) · [Preview](#preview) · [Project Description](#project-description) · [Documentation](#documentation) · [Project Structure](#project-structure) · [Local Setup](#local-setup) · [FAQ](#faq)

[![Live Demo](https://img.shields.io/badge/demo-live-00B4F0?style=flat-square&logo=vercel&logoColor=white)](https://data-care.vercel.app)
[![React](https://img.shields.io/badge/React-19-05080B?style=flat-square&logo=react&logoColor=00B4F0)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-05080B?style=flat-square&logo=vite&logoColor=00B4F0)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-4-05080B?style=flat-square&logo=tailwindcss&logoColor=00B4F0)](https://tailwindcss.com)
[![Oxlint](https://img.shields.io/badge/linter-Oxlint-05080B?style=flat-square)](https://oxc.rs)

</div>

---

**DataCare** is a 100% **local-first** web app for auditing, cleaning, visualizing, and exporting messy CSV and Excel files directly in your browser. There is no backend server and no file upload—everything stays on your device. It fixes repetitive formatting issues in one click, shows which rows affect business metrics, builds quick presentation-ready charts, and exports clean CSV or 2-sheet Excel files. Critical errors and constant columns are flagged instead of silently deleted, so judgment stays with you.

<br>

## Preview

Follow the core workflow from upload to chart. Click any image to view it full size.

| **1. Upload or pick a sample** | **2. Overview & business impact** |
| :--- | :--- |
| <a href="assets/previews/01-landing.png"><img src="assets/previews/01-landing.png" alt="DataCare landing page with CSV and Excel upload dropzone, three built-in sample datasets, and four automated quality checks" width="100%"></a> | <a href="assets/previews/02-overview.png"><img src="assets/previews/02-overview.png" alt="DataCare active dataset overview showing 40 percent column cleanliness score area chart and business impact estimate card" width="100%"></a> |
| Drop a `.csv`, `.xlsx`, or `.xls` file, or open one of 3 built-in demo datasets. | Check cleanliness per column and estimated exposure before editing a single cell. |

| **3. Audit table & inline editing** | **4. Mini-BI & auto-insight** |
| :--- | :--- |
| <a href="assets/previews/03-audit-table.png"><img src="assets/previews/03-audit-table.png" alt="DataCare audit table highlighting duplicate SKUs and invalid prices in red, formatting warnings in amber, with pagination and collapsible QC Audit Trail" width="100%"></a> | <a href="assets/previews/04-mini-bi.png"><img src="assets/previews/04-mini-bi.png" alt="DataCare Mini-BI dashboard displaying interactive cyan bar chart with hover tooltip, PNG export action, and automatic insight summary" width="100%"></a> |
| Red marks critical errors; amber marks warnings. Click any cell to edit, and track changes below. | Charts update in real time as you clean, complete with an Auto-Insight line and PNG download. |

<sub>Screenshots show the Indonesian Light Mode interface. DataCare also supports full English (EN) and Pure Black Dark Mode.</sub>

<br>

## Project Description

### How it works

1. **Upload:** Load your own `.csv` / `.xlsx` / `.xls` file (up to 20 MB / 50,000 rows), pick a custom header row if the sheet has title rows on top, or click a sample dataset.
2. **Audit:** DataCare checks duplicates, blank cells, format errors, and numeric outliers, then calculates a **Data Health Score** and a **Business Impact** estimate.
3. **Clean:** Run **1-Click Auto-Fix** for standard noise, edit critical cells directly in the table, or remove duplicate/redundant columns with **Undo**.
4. **Visualize & Export:** Inspect charts in **Mini-BI** (or download them as transparent PNGs) and export your cleaned data to `.csv` or `.xlsx`.

### Tech stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| UI | React 19 (`react`, `react-dom`) | Component-based workspace and state management |
| Build | Vite 8 (`vite`, `@vitejs/plugin-react`) | Fast local dev server and production bundling |
| Styling | Tailwind CSS 4 (`@tailwindcss/vite`) | Layout, responsive design, Light & Pure Black Dark Mode |
| Charts | Recharts 3 (`recharts`) | Interactive Bar, Line, Area, and Pie/Donut charts |
| Files | PapaParse · SheetJS (`xlsx`) | Browser-side CSV and Excel parsing and export |
| Images | `html-to-image` | High-resolution (2x) transparent PNG chart downloads |
| Icons | Lucide React (`lucide-react`) | Consistent UI icons |
| Linting | Oxlint (`oxlint`) | Fast static checks |
| Hosting | Vercel | Static deployment at [data-care.vercel.app](https://data-care.vercel.app) |

<br>

## Documentation

### Core features

| Area | What it does |
| :--- | :--- |
| **Upload & Demo** | Drag-and-drop CSV/Excel with format & size validation, custom header-row selector (Rows 1–10 with raw preview), and 3 sample datasets (*E-Commerce SKU*, *Survey*, *HR Applicants*). |
| **Data Quality Audit** | Flags missing values, duplicate IDs, extra spaces, inconsistent casing, mixed dates, invalid emails/phones, and numeric anomalies (`price <= 0`, `discount > 100%`, negative stock). |
| **Data Health Score** | Fixed readiness benchmark: `>= 90%` Ready, `70%–89%` Caution, `< 70%` Not Ready—paired with a plain-language reason listing the main blockers. |
| **Business Impact** | Separates **Data Facts**, **Estimates** (labeled as estimates, never actual financial loss), and **Business Actions** tailored to the dataset type. |
| **Cleaning & Columns** | **1-Click Auto-Fix**, inline table editing (`Enter` save / `Esc` cancel), fast **early-exit** duplicate/empty/constant column audit, manual column delete with confirmation & **Undo** (stays row-aligned after Auto-Fix), and collapsible **QC Audit Trail (Before vs After)**. |
| **Mini-BI & Export** | Auto-generated charts, custom chart builder (type, axis labels, `Count`/`Sum`/`Average`, freeform hex color picker), real-time **Auto-Insight**, transparent 2x PNG download, and export to `.csv` or 2-sheet `.xlsx` (`Clean_Data` + `QC_Audit_Summary`). |
| **UX & Localization** | Bilingual **ID / EN**, Light Mode & Pure Black Dark Mode, responsive mobile layout, React `ErrorBoundary`, and an **8-step interactive onboarding tour**. |

### Built for large files (5,000+ rows)

- **Excel ghost-cell trimming:** Scans only populated cells to shrink oversized `!ref` sheet ranges before parsing, avoiding browser freezes on blank formatted rows.
- **Table pagination:** Renders 25, 50, or 100 rows per page using `useMemo`, while keeping filters and inline edits mapped to original row indexes.
- **Top-15 chart caps:** Combines long-tail categories into *Others* beyond the top 15 and lightly samples trend charts over 100 points.
- **Quota-safe history:** Saves up to 15 recent sessions for 30 days in `localStorage` with `QuotaExceededError` recovery; datasets over 1,000 rows are saved in lightweight *Summary-Only* mode.

### Auto-Fix vs. manual review

| Handled by 1-Click Auto-Fix | Left for manual review |
| :--- | :--- |
| Exact duplicate rows | Critical missing values |
| Leading and trailing whitespace | Negative/zero prices or discounts `> 100%` |
| Inconsistent category capitalization | Invalid emails or phone numbers |
| Mixed date formats (normalized to `YYYY-MM-DD`) | Duplicate, empty, or constant columns (via Column Audit / header delete) |

<br>

## Project Structure

```text
DataCare/
├── assets/previews/     # README preview screenshots (01-landing to 04-mini-bi)
├── public/              # Static assets (favicon and DataCare logo)
├── src/
│   ├── components/      # UI views, modals, table, charts, and layout shell
│   ├── data/            # 3 sample datasets and ID/EN translations
│   ├── utils/           # Parsing, QC rules, Auto-Fix, column audit, charts, export, history
│   ├── App.jsx          # Main state orchestrator (dataset, QC, undo, audit trail, routing)
│   ├── main.jsx         # React entry point wrapped in ErrorBoundary
│   └── index.css        # Tailwind CSS v4 styles and theme tokens
├── DESIGN.md            # Color palette, dark mode rules, and contrast checks
├── index.html           # Root HTML document
├── package.json         # Dependencies and npm scripts
└── vite.config.js       # Vite configuration
```

<details>
<summary>View all files inside <code>src/</code></summary>

```text
src/
├── components/
│   ├── AddChartModal.jsx          # Create/edit custom charts and pick hex colors
│   ├── AppShell.jsx               # Navigation bar, mobile drawer, theme & language toggles
│   ├── AuditTrailPanel.jsx        # Collapsible Before vs After QC change log
│   ├── BiChartCard.jsx            # Chart card with Auto-Insight, inline title & PNG export
│   ├── ColumnAuditPanel.jsx       # Duplicate/empty/constant column panel & Undo strip
│   ├── DataCareLogo.jsx           # Brand logo with fallback
│   ├── DataPreviewTable.jsx       # Paginated table, inline edit, header selector & column delete
│   ├── ErrorBoundary.jsx          # Bilingual fallback screen for unexpected runtime errors
│   ├── HeaderRowPreviewModal.jsx  # Preview first 10 raw rows to choose a header row
│   ├── HistoryView.jsx            # Saved local sessions (15 max, 30-day retention)
│   ├── MiniBiDashboard.jsx        # Chart grid, readiness banner & reset controls
│   ├── OnboardingTour.jsx         # 8-step interactive spotlight walkthrough
│   ├── OverviewDashboard.jsx      # Upload dropzone, demo cards, cleanliness chart & impact
│   ├── ProfileModal.jsx           # Local profile name/role saved in localStorage
│   └── ToastContainer.jsx         # Notification stack with pause-on-hover & Undo button
├── data/
│   ├── sampleDatasets.js          # E-Commerce SKU, Survey, and HR Applicants presets
│   └── translations.js            # Complete Indonesian (ID) and English (EN) copy
└── utils/
    ├── biChartBuilder.js          # Chart aggregation, Top-15 cap, sampling & Auto-Insight
    ├── biChartThemes.js           # Preset colors and derived Pie/Donut palettes
    ├── businessImpact.js          # Domain-aware impact estimator
    ├── columnAudit.js             # Fast early-exit duplicate, empty & constant column detector
    ├── dataCleaner.js             # 1-Click Auto-Fix engine
    ├── exportChartImage.js        # Transparent 2x PNG exporter (html-to-image)
    ├── exportDataset.js           # Clean CSV & 2-sheet Excel exporter
    ├── historyDb.js               # Quota-safe localStorage history manager
    ├── parseDataFile.js           # CSV/Excel parser with ghost-cell trimming & header builder
    └── qcValidator.js             # Cell/row validation rules and Data Health Score formula
```

</details>

<br>

## Local Setup

**Prerequisites:** [Node.js](https://nodejs.org/) 18+ and npm 9+.

```bash
# 1. Clone the repository
git clone https://github.com/naearthh/DataCare.git

# 2. Enter the project folder
cd DataCare

# 3. Install dependencies
npm install

# 4. Start the local dev server (default: http://localhost:5173/)
npm run dev
```

To build for production:

```bash
npm run build
```

Optional commands from `package.json`: `npm run preview` (serve the production build locally) and `npm run lint` (run Oxlint).

<br>

## FAQ

**Is my data uploaded to a server?**
No. Parsing, validation, cleaning, charting, history, and export all run locally inside your browser.

**Why didn't 1-Click Auto-Fix bring my score to 100%?**
Auto-Fix only touches safe, reversible formatting noise and exact duplicates. Missing values, negative prices, or invalid emails require human judgment, so DataCare highlights them for manual review.

**What happens if I delete the wrong column?**
Click **Undo** in the notification toast or click the column pill inside the **Removed columns** bar to restore it with its original values.

<hr>

<p align="center"><em>“DataCare runs in your browser, not on a server.<br>
It clears the repetitive noise and leaves judgment calls to you.”</em></p>

<hr>
