# StudySprint — `vishnus-mind` Multi-AI Website Audit

**Target:** `https://studysprint-sand.vercel.app` (React 19 + Vite 6 + Recharts + `localStorage`)  
**Auditors Consulted:**
1. **ChatGPT (`Anti gravity executor`)** — `https://chatgpt.com` (Verified)
2. **Gemini Neon (`Anti gravity assister`)** — `https://gemini.google.com/u/2/app/889e27a03c7d7ae9` (Verified)
3. **Arena.ai (Assistant A & Assistant B)** — `https://arena.ai/c/01a2849a-f7ae-7241-81e6-0f24e58f5905` (Verified)

---

## 1. Each Auditor's Findings

### ChatGPT (`Anti gravity executor`)
- **Hook:** Strong particle base, but needs emotional payoff and a live preview of the dashboard/AI personalities before signup.
- **UX/UI Gaps:** Disconnected tools (needs a unified Command Centre); AI bots need distinct identities, accent colors, and suggested prompts; analytics needs a weekly heatmap.
- **Top Features:** Smart Kanban Workspace, Flashcards + Spaced Repetition, Focus Studio with ambient audio, Learning DNA, and Light/Dark theme personalization.

### Gemini Neon (`Anti gravity assister`)
- **Architecture & UX:** Client-side `localStorage` + upfront login gate creates conversion friction; `localStorage` needs JSON Export/Import backup to prevent data-loss fear; Recharts SVGs need `role="img"` + `aria-label` accessibility.
- **Top Features:** Spaced Repetition Flashcards (SM-2) with "Due Today" count, Learning DNA radar visualization, Web Audio API procedural Ambient Focus Audio, JSON Export/Import with `schemaVersion`.
- **Mobile:** Use `100dvh`, touch-friendly tooltips, and clean bottom navigation.

### Arena.ai (Assistant A & Assistant B)
- **Hook:** Transform the landing page from feature-list promises to an experienced hook (`PANIC → PLAN → SPRINT → PROOF` transformation strip, interactive micro-demo, and live leaderboard/momentum showcase).
- **Dashboard:** Unify under a "Today" Command Centre, add `⌘K` Command Palette, 12-week Focus Heatmap, AI bot action chips (`Add to Tasks`, `Start 25m Sprint`), and connect Diary ↔ Tasks.

---

## 2. Commonly Identified Problems & Priority Ranking

| Priority | Gap Identified | Consensus Auditors | Implemented Fix |
|---|---|---|---|
| **P0** | Landing page feels static/promise-only before login | ChatGPT, Gemini Neon, Arena.ai | Added `PANIC → PLAN → SPRINT → PROOF` strip, interactive 60s micro-demo, and Momentum Reels (`clip-1..4.mp4`) |
| **P0** | Modules feel separate rather than one unified OS | ChatGPT, Arena.ai | Added `⌘K` Command Palette, "Today" Command Centre, and AI Bot action chips (`+ Add Task`, `Start 25m Sprint`) |
| **P1** | Missing high-retention daily study tools | ChatGPT, Gemini Neon, Arena.ai | Added SM-2 Flashcards (`src/services/flashcards.js`), 12-week Focus Heatmap, Learning DNA Radar, Kanban Board, and Web Audio Focus Studio |
| **P1** | `localStorage` data-loss anxiety & theme lock-in | ChatGPT, Gemini Neon | Added JSON Backup Export/Import in Settings and Light/Dark theme toggle |
| **P1** | Accessibility & mobile polish | Gemini Neon, ChatGPT | Added `aria-label` summaries on charts, `100dvh` mobile support, and `prefers-reduced-motion` guards |

---

## 3. Verification Evidence
- All fixes verified via `npm run test:unit`, `npm run lint`, `npm run build`, Playwright E2E across `320px`–`1280px` viewports, and live Vercel deployment checks at `https://studysprint-sand.vercel.app`.
