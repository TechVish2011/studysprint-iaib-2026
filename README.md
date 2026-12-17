# StudySprint

**Learn. Compete. Improve.**

StudySprint is a student learning intelligence and competitive study platform built for the **Ignite AI Buildathon 2026 (IAIB 2026 — BUILD: Education)**. It runs 100% in the browser using `localStorage` with zero login, registration, or external backend dependencies.

---

## 1. Project Introduction

Students often track raw hours without understanding *which* subjects are falling behind, *how* confident they feel on specific topics, or *how* consistent their daily habits are. StudySprint transforms plain session logging into actionable academic intelligence paired with motivating, fair competitive progression.

## 2. Problem Statement

Students preparing for exams need a fast, zero-friction tool to record study sessions, monitor rolling 7-day study targets, detect neglected or low-confidence subjects early, and stay motivated over multi-week periods—without complex account onboarding or unhealthy marathon-study incentives.

## 3. Solution Overview

StudySprint combines:
- **Personal Academic Tracking (F1–F6):** Validated session logging, persistent browser history, full edit/delete with instant recalculation, multi-filter search, rolling 7-day goal analytics, and dynamic date-aware smart alerts.
- **Academic Intelligence:** Weakness Radar, Week-over-Week comparisons, Study Streaks, practical Recovery Mode planning, and an interactive What-If Schedule Simulator.
- **Fair Competitive Learning:** Capped daily XP (`20 XP`/session up to 4/day + daily goal, challenge, consistency, and milestone bonuses), 6 Ranked Leagues (`Bronze` → `Master`), Weekly Challenges, Achievements, and clearly labelled Demonstration Leaderboards (Global, Friends, and School Teams).

---

## 4. Complete Feature List

- **Overview Command Centre:** Personal KPIs (Last 7 days total, remaining time, live competitive rank, weakest subject), Smart Alerts, Recharts activity & confidence visualizations, leaderboard & challenge previews, and recent activity.
- **My Learning:** Weakness Radar, Recovery Mode (splits remaining weekly hours across sustainable daily blocks), and interactive What-If Schedule Simulator.
- **Study Sessions (F1–F4):** Validated form (impossible/future date rejection, positive integer minutes, 1–5 confidence picker, duplicate prevention), optional Focus Timer stopwatch, and searchable/filterable History with Edit Modal and Confirmed Delete.
- **Analytics:** 7-day and 14-day daily trends, 7-day vs all-time subject distribution, confidence comparison chart, week-over-week delta, study streaks, and full Subject Intelligence table.
- **Competition Arena & Leaderboards:** Ranked Leagues (`Bronze`, `Silver`, `Gold`, `Platinum`, `Diamond`, `Master`), Fair Scoring breakdown, Friends Arena, School Competitions, Top-3 Podium, Weekly vs All-Time standings, and search/league filters.
- **Challenges & Achievements:** Dynamic weekly quests and unlockable badges driven directly by saved session records.
- **Settings:** Local display name & school label, weekly study-hours target, custom subject manager, optional exam countdown, fictional demo session loader, and full browser-storage reset.

---

## 5. Screenshots

> Deployed live preview and captured screenshots can be placed in `docs/screenshots/`:
> - `Overview` (Desktop & Mobile)
> - `Study Sessions` (Logger + Searchable History)
> - `My Learning` (Recovery Mode & What-If Simulator)
> - `Competition Arena & Leaderboards`

---

## 6. Tech Stack

- **Frontend:** React 19, Vite 6, JavaScript (ES Modules), Modern CSS with custom design tokens
- **Visualizations:** Recharts
- **Icons:** Lucide React
- **Persistence:** Browser `localStorage` (`studysprint_sessions_v1`, `studysprint_settings_v1`)
- **Testing & Quality:** Node built-in test runner (`node --test`), Playwright, ESLint

---

## 7. Installation Instructions

```bash
npm install
```

*(Note: On Windows environments with Application Control policies blocking native Rollup `.node` binaries, `package.json` uses `@rollup/wasm-node` cleanly out of the box.)*

---

## 8. Local Development Instructions

```bash
npm run dev
```

Run automated tests and linter:

```bash
npm run test:unit
npm run lint
npm run test:e2e
```

---

## 9. Build Instructions

```bash
npm run build
```

Static production assets are output to `dist/` and can be previewed locally with:

```bash
npm run preview
```

---

## 10. Browser-Storage Explanation

- All study sessions (`id`, `date`, `subject`, `topic`, `minutes`, `confidence`, `createdAt`, `updatedAt`) and settings (`studentName`, `schoolName`, `weeklyGoalHours`, `subjects`, `examCountdown`) persist locally in `localStorage`.
- On startup, `src/services/storage.js` validates every stored item and recovers gracefully from malformed or corrupted JSON without crashing, informing the user via a dismissible notice.
- All rolling 7-day calculations use local calendar dates (`YYYY-MM-DD`) via `src/utils/dates.js` to avoid UTC off-by-one shifts.

---

## 11. Demo-Data Explanation

- **Personal History Separation:** Fresh sessions start with empty personal study history so real user analytics are never mixed with fictional records unless the user explicitly clicks **Load Demo Study Sessions**.
- **Fictional Competition Profiles:** Global, Friends, and School standings in `src/services/competition.js` use clearly labelled fictional demonstration students alongside the user's real, live-computed XP and rank.

---

## 12. Tools & AI Assistance Disclosure

- **Libraries & Frameworks:** React, Vite, Recharts, Lucide React, ESLint, Playwright.
- **Development & AI Tools:** Antigravity IDE / Gemini (architecture, implementation, unit & E2E verification), `graphify` (codebase dependency mapping), and Vercel CLI (static deployment).
- **Runtime AI Usage:** Zero runtime AI API calls or external paid APIs are used by the application itself; it operates 100% offline once loaded.

---

## 13. Known Limitations

- **Single-Browser Persistence:** Without a backend or account system, study logs and XP stay local to the current browser profile and device.
- **Simulated Multiplayer:** Leaderboards, Friends Arena, and School teams represent demonstration rankings rather than live networked students.

---

## 14. Future Development Possibilities

- Optional backend sync (e.g., Supabase / Postgres + OAuth) replacing `src/services/competition.js` without rewriting UI components.
- JSON/CSV export & import for cross-device backup.
- Spaced-repetition calendar scheduling and Pomodoro audio notifications.
