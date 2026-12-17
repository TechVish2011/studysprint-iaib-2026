# StudySprint

**Turn study sessions into smarter decisions.**

StudySprint is a student study-session tracker, analytics dashboard, and revision planner built for the **Ignite AI Buildathon 2026 (IAIB 2026 — BUILD: Education)**. It runs completely in the browser without login, registration, or any backend database.

---

## Key Features

1. **Add Study Sessions (F1)**
   - Record date, subject, topic, minutes studied, and confidence rating (`1–5`).
   - Built-in validation for required fields, positive integer minutes, impossible/future dates, confidence bounds, and duplicate entry prevention.
   - Quick duration presets (`25m`, `45m`, `60m`, `90m`) and an optional built-in Focus Timer.

2. **Persistent Browser History (F2)**
   - Stores sessions and preferences in `localStorage` (`studysprint_sessions_v1`, `studysprint_settings_v1`).
   - Displays newest records first and recovers gracefully from empty or corrupted storage.

3. **Edit & Delete Any Record (F3)**
   - Edit existing sessions with pre-filled values and delete sessions behind a confirmation dialog.
   - Dashboard KPIs, charts, revision priorities, and smart alerts update immediately.

4. **Combined Search & Filtering (F4)**
   - Filter by subject, custom date range (plus a quick **Last 7 days** preset), and keyword search across subject/topic, with one-click filter clearing.

5. **Weekly Goal & Rolling 7-Day Dashboard (F5)**
   - Uses the IAIB rolling 7-day window (**today and the preceding 6 local calendar days**).
   - Tracks total hours studied, weekly target, remaining time, progress percentage, session count, weakest subject by average recorded confidence, and recent activity.
   - Interactive Recharts visualizations built strictly from stored data.

6. **Dynamic Smart Alerts (F6)**
   - **Neglected Subject Alerts:** Compares today's local date against the most recent recorded session for each subject (e.g., *"You haven't studied Science for 4 days."*), while handling subjects with zero sessions transparently.
   - **Weekly Target Alert:** Calculates remaining minutes against your actual weekly goal (e.g., *"You're 7 hours short of this week's 10h target."*).
   - **Confidence Alerts:** Highlights subjects with low average recorded confidence.

7. **Settings & Optional Lightweight Helpers**
   - Configurable weekly study-hours target and customizable subject list (defaults: Mathematics, Science, English, Social Science, Hindi, Artificial Intelligence, Other).
   - Optional Exam Countdown banner and fictional sample dataset loader for quick exploration.

---

## Tech Stack

- **Frontend:** React 19, Vite 6, Modern CSS (custom design tokens)
- **Charts:** Recharts
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (offline-ready static app)
- **Testing & Linting:** Playwright, ESLint

---

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Installation

```bash
npm install
```

### Development

```bash
npm run dev
```

### Production Build

```bash
npm run lint
npm run build
```

The static production bundle is generated in `dist/`.

### Automated End-to-End Tests

```bash
npm run test:e2e
```

---

## Deployment (Static Hosting)

StudySprint has no backend or environment secrets and builds to static files in `dist/`:

- **Vercel / Netlify:** Connect the repository, set build command to `npm run build`, and publish directory to `dist`.
- **GitHub Pages:** Deploy the `dist/` folder directly (Vite is configured with `base: './'`).

---

## Screenshots

> Add captured screenshots from desktop and mobile views after final deployment:
> - `docs/screenshots/overview-desktop.png`
> - `docs/screenshots/logger-desktop.png`
> - `docs/screenshots/analytics-desktop.png`
> - `docs/screenshots/history-mobile.png`

---

## Tool & AI Disclosure

- **Core Libraries:** React, Vite, Recharts, Lucide React, ESLint, Playwright.
- **AI & Development Tools Used:** Antigravity IDE / Gemini (architecture, implementation, and verification).
- **Privacy & Sample Data:** StudySprint uses no authentication, collects no personal data, makes no external AI API calls at runtime, and includes only fictional sample study sessions when loaded by the user.
