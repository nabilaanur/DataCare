# DataCare — Browser-Based Data Quality & Mini-BI Web App

[![Live Demo](https://img.shields.io/badge/Live%20Demo-data--care.vercel.app-00B4F0?style=flat-square&logo=vercel&logoColor=white)](https://data-care.vercel.app)
[![React](https://img.shields.io/badge/React-19-05080B?style=flat-square&logo=react&logoColor=00B4F0)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-05080B?style=flat-square&logo=vite&logoColor=00B4F0)](https://vite.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-4-05080B?style=flat-square&logo=tailwindcss&logoColor=00B4F0)](https://tailwindcss.com)

**Live Demo:** [https://data-care.vercel.app](https://data-care.vercel.app)

---

## 1. Project Description

**DataCare** is a 100% **local-first** web application designed for operations teams, data analysts, and non-technical users to audit, clean, visualize, and export messy CSV and Excel datasets in seconds.

Every step—file parsing, quality validation, duplicate/column cleanup, chart rendering, session history, and file export—runs **entirely inside the browser with no backend server**, keeping sensitive spreadsheets completely private on the user's device.

### Tech Stack

| Category | Technology |
| --- | --- |
| **Frontend Framework** | React 19 (`react`, `react-dom`) |
| **Build Tool** | Vite 8 (`vite`, `@vitejs/plugin-react`) |
| **Styling** | Tailwind CSS 4 (`tailwindcss`, `@tailwindcss/vite`) |
| **Data Visualization** | Recharts 3 (`recharts`) |
| **File Parsing & Export** | PapaParse (`papaparse`) for CSV · SheetJS (`xlsx`) for Excel (`.xlsx` / `.xls`) |
| **Chart Image Export** | `html-to-image` (high-DPI transparent PNG export) |
| **Icons** | Lucide React (`lucide-react`) |
| **Linting** | Oxlint (`oxlint`) |
| **Deployment** | Vercel |

---

## 2. Project Structure

```text
DataCare/
├── DESIGN.md                            # Design system tokens (Black/Cyan palette, Pure Black Dark Mode, WCAG AA notes)
├── index.html                           # HTML entry point, favicon, and typography setup
├── package.json                         # Dependencies and npm scripts (dev, build, lint, preview)
├── vite.config.js                       # Vite configuration (React & Tailwind CSS v4 plugins)
├── .oxlintrc.json                       # Oxlint linter configuration
├── public/                              # Static public assets served from root
│   ├── favicon.svg                      # Browser tab favicon
│   ├── logo-datacare.png                # Brand logo asset
│   └── logo-datacare-fix.png            # Primary DataCare logo rendered in UI & favicon
└── src/
    ├── main.jsx                         # React root mount wrapped in ErrorBoundary
    ├── App.jsx                          # Root state orchestrator (dataset, QC, audit trail, undo, routing, tour)
    ├── index.css                        # Global Tailwind styles, theme variables, and surface helpers
    ├── components/
    │   ├── AppShell.jsx                 # Persistent navigation rail, mobile drawer, header & theme/language toggles
    │   ├── OverviewDashboard.jsx        # Landing dropzone, sample presets, column cleanliness chart & business impact
    │   ├── DataPreviewTable.jsx         # Paginated QC audit table, inline cell edit, header selector & manual column delete
    │   ├── ColumnAuditPanel.jsx         # Duplicate/empty/constant column audit panel & removed-column Undo strip
    │   ├── AuditTrailPanel.jsx          # Collapsible Before vs After QC change log (Auto-Fix, manual edit, columns)
    │   ├── MiniBiDashboard.jsx          # Interactive chart grid with readiness banner, reset & custom chart builder
    │   ├── BiChartCard.jsx              # Individual Recharts card with Auto-Insight, inline title edit & PNG export
    │   ├── AddChartModal.jsx            # Modal to create/edit charts (type, axes, aggregation, custom hex color picker)
    │   ├── HeaderRowPreviewModal.jsx    # Preview modal for selecting custom header row from the first 10 raw rows
    │   ├── HistoryView.jsx              # Saved local session history view (15 sessions, 30-day retention, summary mode)
    │   ├── OnboardingTour.jsx           # Interactive step-by-step spotlight walkthrough across workspace views
    │   ├── ProfileModal.jsx             # Local user profile settings modal stored in localStorage
    │   ├── ToastContainer.jsx           # Auto-dismissing notification stack with pause-on-hover & Undo actions
    │   ├── DataCareLogo.jsx             # Reusable DataCare brand mark with fallback
    │   ├── ErrorBoundary.jsx            # React error boundary with bilingual recovery UI
    │   └── (legacy/optional)            # AuthPage.jsx, BusinessImpactPanel.jsx, DemoLimitModal.jsx, HistoryModal.jsx
    ├── data/
    │   ├── sampleDatasets.js            # 3 built-in demo datasets (E-Commerce SKU, Survey Data, HR Applicants)
    │   └── translations.js              # Full Indonesian (ID) and English (EN) UI copy dictionary
    └── utils/
        ├── parseDataFile.js             # CSV/Excel parser with !ref ghost-cell trimming & custom header-row builder
        ├── qcValidator.js               # Cell & row QC validation rules and Data Health Score calculation
        ├── dataCleaner.js               # 1-Click Auto-Fix engine (exact duplicates, trimming, casing, ISO dates)
        ├── columnAudit.js               # Fast early-exit detector for exact duplicate, empty, and constant columns
        ├── businessImpact.js            # Domain-aware estimator separating data facts, estimates & business actions
        ├── biChartBuilder.js            # Chart aggregation, Top-15 category capping, trend sampling & Auto-Insight logic
        ├── biChartThemes.js             # Color presets and derived palette generator for Pie/Donut charts
        ├── exportDataset.js             # Clean CSV and 2-sheet Excel (Clean_Data + QC_Audit_Summary) exporter
        ├── exportChartImage.js          # Transparent 2x PNG export helper powered by html-to-image
        ├── historyDb.js                 # Quota-safe localStorage session manager (30-day TTL, 15-session cap, summaries)
        └── localAuth.js                 # Optional client-side auth helper (unused in direct-access workspace)
```

---

## 3. Documentation

### Upload & Demo
- **CSV & Excel Support:** Drag-and-drop or browse `.csv`, `.xlsx`, and `.xls` files (up to 20 MB / 50,000 rows) with structured validation errors for unsupported formats, oversized files, or corrupted/empty inputs.
- **Custom Header Row Selector:** Uploaded files with report titles, notes, or blank rows at the top can switch their header row (Rows 1–10) directly above the table or inspect raw rows in a dedicated preview modal—automatically re-running all audits and charts.
- **3 Built-In Sample Datasets (Demo):** Instantly test workflows without uploading a file using *E-Commerce SKU Catalog*, *Survey Responses*, and *HR Applicants*.

### Data Quality Audit
- **Automated Anomaly Detection:** Flags missing required values, duplicate IDs, extra whitespace, inconsistent category casing, non-standard dates, invalid emails/phones, and numeric anomalies (e.g., `price <= 0`, `discount > 100%`, negative stock, or zero-stock `Active` SKUs).
- **Data Health Score:** Fixed operational benchmark (`≥ 90%` Ready, `70%–89%` Caution, `< 70%` Not Ready) with an automatic natural-language summary explaining the primary blockers in real time.
- **Business Impact Estimator:** Translates flagged rows into domain-aware summaries separating **Data Facts**, **Estimates** (e.g., total stock value of flagged SKUs, explicitly labeled as an estimate rather than actual loss), and **Business Actions**.

### Cleaning & Column Management
- **1-Click Auto-Fix:** Safely removes exact duplicate rows, trims leading/trailing whitespace, standardizes inconsistent casing, and normalizes mixed date formats to `YYYY-MM-DD`, while leaving critical errors and constant columns for manual review.
- **Inline Cell Editing:** Click any cell directly inside the audit table to edit values (`Enter` to save, `Esc` to cancel), with instant re-validation and score updates.
- **Duplicate & Redundant Column Audit:** Uses an O(1) 4-point fingerprint and **early-exit** row comparison to flag 100% identical columns (ignoring edge whitespace), 100% empty columns, and zero-variance constant columns—with one-click individual deletion or *Remove All Duplicate Columns*.
- **Manual Column Deletion with Undo:** Hover/focus any column header in the audit table to delete it via a confirmation dialog (protected against deleting the last remaining column). Every removal displays an **Undo** toast action and a persistent **Removed Columns** strip to restore columns and their exact values—even staying row-aligned if Auto-Fix deletes duplicate rows afterward.
- **QC Audit Trail (Before vs After):** Collapsible log tracking every Auto-Fix change, inline edit, column removal, and column restoration alongside initial-vs-current Health Score comparison and a **Restore Original** reset.

### Mini-BI & Export
- **Interactive Dashboard:** Automatically generates dataset-aware Recharts visualizations (`Bar`, `Line`, `Area`, and `Pie/Donut`) with a readiness status banner (`< 90%` caution vs `≥ 90%` ready).
- **Custom Chart Builder:** Add or edit charts with custom titles, chart types, X/Y axis labels, aggregation methods (`Count`, `Sum`, `Average`), and a freeform hex color picker with quick presets.
- **Auto-Insight & PNG Export:** Each chart includes a real-time **Auto-Insight** takeaway (top/lowest category and share of total) plus high-resolution transparent PNG export (`pixelRatio: 2`) suitable for presentations.
- **Clean Data Export:** Download cleaned datasets as `.csv` or a **2-sheet `.xlsx` workbook** (`Clean_Data` + `QC_Audit_Summary` containing the audit metrics and full change log), with a soft-warning confirmation if Health Score is still below 90%. Removed columns are automatically excluded from exports.

### Performance & UX
- **Optimized for 5,000+ Rows:**
  - *Excel Ghost-Cell Trimming:* Scans only populated cells to shrink oversized `!ref` sheet ranges before calling `sheet_to_json`, preventing browser freezes on formatted blank rows/columns.
  - *Table Pagination & Memoization:* Renders 25, 50, or 100 rows per page via `useMemo` with accurate index mapping for filtering and inline edits.
  - *Top-15 Chart Capping & Sampling:* Groups long-tail categories into *Others* beyond the top 15 and samples dense trend series (`> 100` points) for smooth tooltips and rendering.
  - *Quota-Safe Session History:* Persists up to 15 sessions for 30 days in `localStorage` with `try/catch` `QuotaExceededError` recovery and automatic *Summary-Only* storage for datasets over 1,000 rows.
- **Bilingual, Themeable & Guided:** Full **Indonesian (ID)** and **English (EN)** localization, high-contrast **Light Mode** and **Pure Black Dark Mode** (Black/Cyan palette), responsive mobile-friendly layout, React `ErrorBoundary`, and an **8-step interactive onboarding tour** (accessible anytime from the header).

---

## 4. Local Setup

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or later recommended)
- **npm** (v9 or later, bundled with Node.js)

### Installation & Running Locally

1. **Clone the repository**
   ```bash
   git clone https://github.com/naearthh/DataCare.git
   ```

2. **Navigate into the project directory**
   ```bash
   cd DataCare
   ```

3. **Install dependencies**
   ```bash
   npm install
   ```

4. **Start the local development server**
   ```bash
   npm run dev
   ```
   Open the local URL printed in your terminal (by default `http://localhost:5173/`).

5. **Build for production**
   ```bash
   npm run build
   ```
   *(Optional)* Preview the production build locally or run the linter:
   ```bash
   npm run preview
   npm run lint
   ```
