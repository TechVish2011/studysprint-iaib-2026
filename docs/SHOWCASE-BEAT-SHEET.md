# StudySprint — 210s Pro-Edited Showcase Beat Sheet (`vishnus-mind`)

- **Final Rendered Duration:** `213.61s` (`3m 34s`) — strictly within `200–225s` target
- **Structure:** **39 × ~5-second visual beats** (trimmed redundant `10_track_pick`, `25_plan_3day`, `35_real_leagues` to hit `213.61s` at pure `1.0x` natural pace)
- **Visual Rule:** Max **2–4 words per frame** — real UI screenshots (`scratch-assets/shots/*.png`) + motion graphics carry the story (*show, don't read*)
- **Core Narrative:** Indirect **ICP "Stay vs Swap"** comparisons (relatable late-night student habits vs. StudySprint OS workflows)
- **Audio Sync Standard:** Pure `1.0x` natural voice speed (zero `atempo`), 1 MP3 per beat, exact `ffprobe`-locked frame count (`0.00ms` drift).
  - Primary engine: **ElevenLabs Keshav (`kgtHcFiFHhJ3FFuaGsN7`)** via REST API (`ELEVENLABS_API_KEY=sk_...` + `ELEVENLABS_VOICE_ID`).
  - Current fallback (when `sk_...` key is not set): **`edge-tts` `en-US-BrianMultilingualNeural`** at `--rate=+0%`.

## 5-Second Beat Map (42 Beats)

| # | Window | Visual Mode | On-Screen Words (≤4) | ICP Stay vs Swap | Narration Focus |
|---|---|---|---|---|---|
| 01 | `0:00–0:05` | `time_loss` | `11:47 PM` | Stay | Late-night hook: one 5-minute lecture lie |
| 02 | `0:05–0:10` | `reels_drain` | `47 MIN GONE` | Stay | Reels, shorts, group chats steal the night |
| 03 | `0:10–0:15` | `physics_zero` | `PAGE 2` | Stay | Physics still untouched at midnight |
| 04 | `0:15–0:20` | `three_fails` | `WRONG TOOLS` | Stay | You're not lazy — your tools are blind |
| 05 | `0:20–0:25` | `stay_swap_card` | `STAY · TIMER` / `SWAP · PROOF` | Contrast | Plain timer watches you scroll Instagram |
| 06 | `0:25–0:30` | `stay_swap_card` | `STAY · 6 HRS` / `SWAP · REAL` | Contrast | Sitting six hours without proof = chair cardio |
| 07 | `0:30–0:35` | `hero_shot` | `STUDYSPRINT` / `ONE OS` | Swap | Reveal StudySprint split-screen hero |
| 08 | `0:35–0:40` | `stay_swap_card` | `STAY · SCATTERED` / `SWAP · ONE OS` | Contrast | Five apps vs one calm Student Learning OS |
| 09 | `0:40–0:45` | `google_spot` | `ONE TAP` / `GOOGLE LOGIN` | Swap | Live Google OAuth sign-in, private workspace |
| 10 | `0:45–0:50` | `track_pick` | `YOUR TRACK` | Swap | Choose Boards / JEE / NEET / Custom subjects |
| 11 | `0:50–0:55` | `shield_visual` | `SHIELD ON` | Swap | Focus Shield locks out distracting apps |
| 12 | `0:55–1:00` | `stay_swap_card` | `STAY · REELS` / `SWAP · LOCKDOWN` | Contrast | Exam Lockdown & Social Detox presets |
| 13 | `1:00–1:05` | `integrity_gauge` | `INTEGRITY 98%` | Swap | Live tab-switch detector catches every slip |
| 14 | `1:05–1:10` | `phone_wall` | `PHONE LOCKED` | Swap | Phone is the real villain — Android APK ready |
| 15 | `1:10–1:15` | `apk_badge` | `3.17 MB APK` | Swap | Real AccessibilityService blocker on Android |
| 16 | `1:15–1:20` | `stay_swap_card` | `STAY · WILLPOWER` / `SWAP · SHIELD` | Contrast | Stop fighting algorithms with willpower alone |
| 17 | `1:20–1:25` | `confidence_visual` | `10 SEC LOG` | Swap | Log subject, topic, minutes, confidence 1–5 |
| 18 | `1:25–1:30` | `ambient_studio` | `FOCUS AUDIO` | Swap | Calm brown noise & rain built right in |
| 19 | `1:30–1:35` | `stay_swap_card` | `STAY · GUESSING` / `SWAP · RATED` | Contrast | Confidence ratings reveal truth over hours |
| 20 | `1:35–1:40` | `hero_shot` | `LAST 7 DAYS` | Swap | True rolling 7-day window — zero excuses |
| 21 | `1:40–1:45` | `spotlight` | `WEAK SPOT` | Swap | Red spotlight flags weakest subject instantly |
| 22 | `1:45–1:50` | `alert_pulse` | `SMART ALERTS` | Swap | Dynamic neglected-subject & goal alerts |
| 23 | `1:50–1:55` | `stay_swap_card` | `STAY · BLIND` / `SWAP · RADAR` | Contrast | Fix weak chapters before the exam does |
| 24 | `1:55–2:00` | `ai_nodes` | `4 AI BOTS` | Swap | Planner, Tutor, Exam Strategist, Diary AI |
| 25 | `2:00–2:05` | `plan_3day` | `3-DAY PLAN` | Swap | Concrete game plan from your real logs |
| 26 | `2:05–2:10` | `sm2_cards` | `SM-2 CARDS` | Swap | Spaced repetition timed before you forget |
| 27 | `2:10–2:15` | `stay_swap_card` | `STAY · REREAD` / `SWAP · RECALL` | Contrast | Passive rereading vs active timed recall |
| 28 | `2:15–2:20` | `forecast_bars` | `PLAN FUTURE` | Swap | Compare same pace vs adjusting today |
| 29 | `2:20–2:25` | `career_chips` | `6 PATHWAYS` | Swap | Optional Gemini key + 12-month roadmaps |
| 30 | `2:25–2:30` | `kanban_fly` | `TO DO · DONE` | Swap | Kanban board drags tasks smoothly to Done |
| 31 | `2:30–2:35` | `diary_calm` | `STUDY DIARY` | Swap | Two-line daily reflection clears mental noise |
| 32 | `2:35–2:40` | `stay_swap_card` | `STAY · CHAOS` / `SWAP · CALM` | Contrast | Scattered sticky notes vs calm daily system |
| 33 | `2:40–2:45` | `heat_rise` | `84 DAYS` | Swap | Focus heatmap lights up real consistency |
| 34 | `2:45–2:50` | `leagues_climb` | `BRZ → MST` | Swap | Bronze to Master with fair capped XP |
| 35 | `2:50–2:55` | `hero_shot` | `REAL LEAGUES` | Swap | Zero fake bots — honest student progress |
| 36 | `2:55–3:00` | `stay_swap_card` | `STAY · ALONE` / `SWAP · ARENA` | Contrast | Isolated cramming vs friendly accountability |
| 37 | `3:00–3:05` | `tour_guide` | `TAP EXPLAIN` | Swap | Button-by-button interactive tutorial mode |
| 38 | `3:05–3:10` | `dark_offline` | `DARK · OFFLINE` | Swap | Crisp dark mode, PWA offline-ready storage |
| 39 | `3:10–3:15` | `stay_swap_final` | `YOUR CHOICE` | Contrast | One small swap tonight beats Monday promises |
| 40 | `3:15–3:20` | `sprint_cta` | `25 MINUTES` | Swap | Just run one honest 25-minute sprint |
| 41 | `3:20–3:25` | `url_reveal` | `STUDYSPRINT` | CTA | Visit `studysprint-os.vercel.app` today |
| 42 | `3:25–3:30` | `outro` | `VISHNU` | Credits | Vishnu Pratap Singh · GitHub · LinkedIn |
