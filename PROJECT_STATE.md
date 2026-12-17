# PROJECT_STATE.md — StudySprint (IAIB 2026)

## Project Objective
Build **StudySprint** (*Learn. Compete. Improve.*), a complete competitive learning intelligence web application for **Ignite AI Buildathon 2026 (BUILD – Education)** using React, Vite, Recharts, Lucide React, and `localStorage`, with zero backend or authentication.

## Current Stage
**v2 Competitive Learning Platform — Verified & Deployed to Vercel**

## Deployment
- **Production URL:** `https://studysprint-sand.vercel.app`
- **Deployment URL:** `https://studysprint-9m3mt682z-indus-mi-nd-lab.vercel.app`
- **Inspector URL:** `https://vercel.com/indus-mi-nd-lab/studysprint/4SBbPNS1h281s8V1ocpMafnH5Nbo`
- **Note:** Vercel team default `vercel_authentication` deployment protection is active; disable it in Vercel Project Settings → Deployment Protection before public IAIB evaluation.

## Architecture (9 Modules)
- `Overview.jsx` — Central command centre (welcome, student display name, rolling 7d stats, competitive rank & league, smart alerts, charts, leaderboard/challenge previews, recent activity).
- `MyLearning.jsx` — Weakness Radar, sustainable Recovery Mode planner, and interactive What-If schedule simulator.
- `StudySessions.jsx` — F1 validated session form, Focus Timer, and F2–F4 searchable/filterable History with Edit Modal & Confirmed Delete.
- `Analytics.jsx` — 7d/14d trends, subject distribution, confidence comparison, week-over-week delta, streaks, and Subject Intelligence table.
- `CompetitionArena.jsx` — Ranked Leagues (`Bronze` → `Master`), Fair Capped Scoring breakdown, Friends Arena (demo cohort), and School Competitions (demo teams).
- `Leaderboards.jsx` — Top-3 Podium, Weekly vs All-Time rankings, search & league filters, highlighted live student position (clearly labelled demo peers).
- `Challenges.jsx` — 5 dynamic rolling 7-day challenges calculated from stored records.
- `Achievements.jsx` — 7 unlockable badges with progress bars and unlock toast notifications.
- `Settings.jsx` — Local profile (display name & school), weekly goal, custom subjects, exam countdown, demo session loader, and full reset.

## Services & Utilities
- `src/utils/dates.js`, `src/utils/validation.js`
- `src/services/storage.js`, `src/services/calculations.js`, `src/services/alerts.js`
- `src/services/scoring.js`, `src/services/challenges.js`, `src/services/achievements.js`, `src/services/competition.js`, `src/services/intelligence.js`
- `src/hooks/useStudySprint.js`

## Verification Results
- `npm run test:unit`: **7/7 passed**
- `npm run lint`: **0 errors**
- `npm run build`: **Passed** (`dist/` static bundle)
- `npx playwright test`: **1/1 passed** across all 9 pages, F1–F6 requirements, corrupted storage recovery, zero console errors, and `320px`, `375px`, `390px`, `768px`, `1280px` viewports.
- `graphify`: Codebase AST graph generated (`graphify-out/`, gitignored).
- `GitHub Copilot CLI`: Not installed on local machine (`copilot` shim prompted installation); execution completed directly to minimize overhead.

## Next Action
- Deploy static production build to Vercel and verify public live URL.
