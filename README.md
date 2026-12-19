# StudySprint — Student Learning OS

**Turn every study sprint into measurable mastery.**

StudySprint is a browser-first, offline-capable Student Learning OS combining rolling 7-day study analytics, Focus Shield distraction blocking, SM-2 spaced-repetition flashcards, a personal Study Diary & Kanban Task Manager, 4 personalized AI Study Bots, and real-user competitive leagues.

**Live Production App:** https://studysprint-os.vercel.app

---

## Key Modules & Capabilities

| Module | What It Delivers |
|---|---|
| **4-Step Welcome Experience** | Split-screen StudySprint intro with vertical focus reel (`IntroFlow.jsx`), brand reveal, optional 36s narrated walkthrough, and Firebase-backed account login gate. |
| **Command Centre (`Overview`)** | Rolling 7-day study hours, weekly target progress, remaining time, weakest subject radar, dynamic neglected-subject & goal alerts, and `⌘K` / `Ctrl+K` Command Palette. |
| **Study Sessions & Focus Shield** | Full CRUD session logging with validation, duplicate prevention, offline Web Audio Focus Studio (`brown`, `rain`, `pulse`), and **Focus Shield App Blocker** (`FocusModePanel.jsx`). |
| **Android App & App Blocker (`android-app/`)** | Native Android Kotlin WebView + `AccessibilityService` (`FocusBlockerService.kt`) that blocks distracting apps (`Instagram`, `YouTube`, `WhatsApp`, `Snapchat`, etc.) during active sprints, plus PWA install (`manifest.webmanifest`). |
| **Diary & Task Manager (`DiaryAndTasks`)** | Priority tasks with **List View** and **Kanban Board** (`To Do`, `Doing`, `Done`), plus daily mood & reflection journaling. |
| **My Learning (`MyLearning`)** | **4 Personalized AI Bots** (Planner, Concept Tutor, Exam Strategist, Diary & Habit) with 1-click `+ Add to Tasks` & `Start 25m Sprint` actions, plus **SM-2 Spaced Repetition Flashcards**. |
| **Analytics (`Analytics`)** | 7-day & 14-day trends, subject time & confidence charts, **12-Week Focus Heatmap**, **5-Axis Learning DNA Radar**, Recovery Mode, and What-If Simulator. |
| **Competition Arena & Leaderboards** | Fair daily-capped XP scoring, Bronze → Master league progression, weekly challenges, achievement badges, and opt-in shared student standings. |
| **Plan Your Future (`PlanYourFuture`)** | AI Student Insights & 4–8 week trajectory forecasts (Gemini 2.5 Flash API key + transparent local fallback), ranked career pathways with 12-month roadmaps, and AI Career Mentor. |
| **Interactive Tutorial & Explain Mode** | Step-by-step guided tour, narrated live walkthrough (`public/studysprint-tutorial.mp4`), and tap/hover **Explain Any Button (`?`)** stepper mode. |

---

## Direct Android APK & Media Suite

- **Direct Android APK Download:** [`public/downloads/StudySprint-FocusShield.apk`](public/downloads/StudySprint-FocusShield.apk) (`3.17 MB`, compiled via GitHub Actions with `AccessibilityService` app blocking for Instagram, YouTube, WhatsApp & games).
- **Flagship 2m 48s Student Hook Video:** [`output/studysprint-showcase.mp4`](output/studysprint-showcase.mp4) (`167.95s`, real screenshots, 0.00ms A/V drift, ambient music + narration).
- **Focus Shield & Android App Ad:** [`output/studysprint-focus-ad.mp4`](output/studysprint-focus-ad.mp4) (`29.52s`, real Focus Shield + Android mobile captures).
- **Learning OS Demo Ad:** [`output/studysprint-learning-os-demo.mp4`](output/studysprint-learning-os-demo.mp4) (`34.29s`, real Dashboard/AI Bots/Analytics/Leagues captures).
- **Narrated Live Walkthrough:** [`public/studysprint-tutorial.mp4`](public/studysprint-tutorial.mp4) (`36.79s`).

---

## Tech Stack & Architecture

- **Frontend:** React 19, Vite 6, Recharts, Lucide React, Modern CSS (`Light` & `Dark` themes, `100dvh` mobile support)
- **Authentication & persistence:** Firebase Authentication (email/password and Google) with private Firestore study data, local-device cache, legacy local-data migration, and opt-in leaderboard profiles. Firebase configuration is required to enable account sign-in and cloud sync.
- **AI services:** The Vercel API route requires the server-only `GEMINI_API_KEY`; when unavailable, the UI explicitly identifies its local fallback.
- **Mobile / Android:** PWA (`public/manifest.webmanifest`) + native Kotlin `AccessibilityService` project (`android-app/`) + GitHub Actions APK build workflow (`.github/workflows/build-apk.yml`)
- **Testing & QA:** Node built-in unit tests (`tests/calculations.test.mjs`), ESLint, and Playwright E2E (`tests/studysprint.spec.js`)

```text
├── android-app/                  # Native Android WebView + AccessibilityService app blocker
├── .github/workflows/            # Automated Android APK CI build workflow
├── docs/                         # Multi-AI audit, offload log, and quality report
├── output/                       # Standalone student motivational video
├── public/
│   ├── clips/                    # 4 motivational sprint reels + posters
│   ├── manifest.webmanifest      # Installable Android/Desktop PWA manifest
│   └── studysprint-tutorial.mp4  # Narrated live walkthrough (36.79s)
├── scripts/                      # Walkthrough & motivational video generation scripts
├── src/
│   ├── components/               # AI bots, charts, focus shield, intro flow, flashcards
│   ├── hooks/                    # Centralized state & derived calculations (useStudySprint)
│   ├── pages/                    # Overview, MyLearning, StudySessions, DiaryAndTasks, Analytics, Arena, Leaderboards, Settings
│   ├── services/                 # Storage, calculations, alerts, scoring, SM-2 flashcards, Web Audio
│   └── utils/                    # Local date utilities & input validation
└── tests/                        # Unit tests & Playwright E2E suite
```

---

## Local Development & Verification

```bash
# Install dependencies
npm install

# Run unit tests
npm run test:unit

# Lint codebase
npm run lint

# Run production build
npm run build

# Run Playwright E2E tests
npx playwright test
```

The authenticated full-platform Playwright flow is skipped unless `STUDYSPRINT_E2E_FIREBASE_TEST=true` is set and the app is built against a dedicated Firebase test project. Never run account-creation tests against production.

## Firebase & Vercel Setup

Follow [the Firebase and Vercel setup guide](docs/VERCEL_AND_FIREBASE_SETUP.md) before deploying account sign-in, cloud sync, or live AI.

The browser Firebase settings use `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID`. Set `GEMINI_API_KEY` as a server-only Vercel variable; never expose it with a `VITE_` prefix. Leaderboard entries are shared only when a user opts in. Current client-computed scores are not tamper-proof and should not be used for prizes or high-stakes ranking.

### Building the Android Focus Shield APK

The native Android app blocker source lives in `android-app/`. Because it uses Android's `AccessibilityService` + Gradle:
- Trigger the **Build StudySprint Android APK** workflow in GitHub Actions (`.github/workflows/build-apk.yml`), or open `android-app/` in Android Studio and run **Build → Build APK(s)**.
- Place the compiled APK at `public/downloads/StudySprint-FocusShield.apk` to enable 1-click APK downloads directly from the StudySprint Focus Shield panel.

---

## Documentation & Quality Reports

- [Multi-AI Audit (`docs/VISHNUS-MIND-AUDIT.md`)](docs/VISHNUS-MIND-AUDIT.md)
- [OpenCode Offload Log (`docs/OFFLOAD-EXECUTION.md`)](docs/OFFLOAD-EXECUTION.md)
- [Independent Agent-as-Judge Quality Report (`docs/FINAL-QUALITY-REPORT.md`)](docs/FINAL-QUALITY-REPORT.md)

---

## AI & Tooling Disclosure

Built by **Vishnu Pratap Singh** ([LinkedIn](https://www.linkedin.com/in/vishverse7) · [GitHub](https://github.com/TechVish2011)) for **Ignite AI Buildathon (IAIB) 2026** using React, Vite, Recharts, Lucide, Playwright, FFmpeg, Edge TTS, and AI-assisted engineering workflows (Antigravity, ChatGPT, Gemini, Arena.ai). All analytics, XP, and leaderboard calculations run deterministically on real user records stored in the browser.
