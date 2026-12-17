# PROJECT_STATE.md — StudySprint (IAIB 2026)

## Project Objective
Build a complete, production-quality StudySprint MVP for **Ignite AI Buildathon 2026 (BUILD – Education)** using React, Vite, Recharts, Lucide icons, and `localStorage`, with no backend or authentication.

## Current Stage
**MVP Complete & Verified (Phases 1–10)**

## Architecture
- `src/utils/dates.js` — Local-timezone safe `YYYY-MM-DD` date parsing, impossible-date rejection, integer day difference, and IAIB rolling 7-day window (`today` and preceding 6 days).
- `src/utils/validation.js` — Session, duplicate submission, weekly goal, and custom subject validation.
- `src/services/storage.js` — Centralized `localStorage` persistence (`studysprint_sessions_v1`, `studysprint_settings_v1`) with corruption recovery and fictional sample data generator.
- `src/services/calculations.js` — Rolling 7-day totals, subject breakdown, weakest-subject calculation (with tie & insufficient-data handling), daily trends, and revision priorities.
- `src/services/alerts.js` — Dynamic neglected-subject date alerts, weekly goal remaining-time alerts, and low-confidence alerts.
- `src/hooks/useStudySprint.js` — Unified state & derived metrics hook keeping all pages, charts, and alerts synchronized.
- `src/pages/` — `Overview.jsx`, `StudyLogger.jsx`, `Analytics.jsx`, `RevisionCentre.jsx`, `History.jsx`, `Settings.jsx`.
- `src/components/` — `AppShell.jsx`, `SessionForm.jsx`, `SessionEditModal.jsx`, `SmartAlertsPanel.jsx`, `DailyTrendChart.jsx`, `SubjectDistributionChart.jsx`, `ConfidenceBySubjectChart.jsx`, `ConfirmModal.jsx`, `EmptyState.jsx`, `ConfidenceBadge.jsx`.

## Completed Tasks
- **TASK-01 (`COMPLETED`)**: Project setup, ESLint, Vite (`@rollup/wasm-node` for Windows Smart App Control compatibility), `.gitignore`, favicon.
- **TASK-02 (`COMPLETED`)**: Core date/validation utilities, `localStorage` service, centralized 7-day calculations, and smart alerts.
- **TASK-03 (`COMPLETED`)**: Design tokens, dark navy sidebar + mobile bottom nav layout, and reusable components.
- **TASK-04 (`COMPLETED`)**: All 6 application modules (`Overview`, `StudyLogger` + Focus Timer, `Analytics`, `RevisionCentre`, `History` + search/filters/edit/delete, `Settings` + goal/subjects/exam countdown/sample data).
- **TASK-05 (`COMPLETED`)**: Unit tests (`tests/calculations.test.mjs`), ESLint, Vite production build, and Playwright E2E suite (`tests/studysprint.spec.js`) across desktop, tablet, and mobile widths (`320px`, `375px`, `390px`, `768px`, `1280px`).
- **TASK-06 (`COMPLETED`)**: `README.md` and `PROJECT_STATE.md`.

## Decisions & Environment Notes
- Used `"rollup": "npm:@rollup/wasm-node@^4.71.1"` in `package.json` because Windows Application Control blocks `@rollup/rollup-win32-x64-msvc` native `.node` binaries.
- Configured Playwright (`playwright.config.js`) to run against installed Google Chrome (`channel: 'chrome'`) on `vite preview`.
- No external AI API calls or authentication exist inside the StudySprint application.

## Known Issues
- None blocking. `README.md` includes a Screenshots section ready to be populated once deployed publicly.

## Next Action
1. Review the app locally (`npm run dev` or `npm run preview`), capture screenshots for `README.md`, and authorize GitHub push / Vercel or Netlify static deployment (plus optional milestone report to ChatGPT `Anti gravity executor`).
