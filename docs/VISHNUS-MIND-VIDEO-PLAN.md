# StudySprint — Visual-First Video Plan (`vishnus-mind` + `vishnucontent-idea` + Colab)

## 1. Root Cause of Previous Sync & Voice Issue
- Previous cut (`068681a`) used `en-IN-PrabhatNeural` post-processed with FFmpeg `atempo=1.32`, which caused rushed/unnatural pacing and shifted visual cue timing.
- **Fix:** Removed `atempo` completely. Switched to **`en-US-BrianMultilingualNeural`** at pure natural speed (`--rate=+0%`), trimmed copy to punchy 1–2 sentence beats per scene so total runtime lands naturally around **2m 15s – 2m 45s**, and locked every scene's frame count directly to its exact `ffprobe` audio duration (`0.00ms` drift).

## 2. VishThink (`vishnucontent-idea`) Visual-First Rule
- Max **2–4 words per frame** — zero paragraphs to read.
- Motion graphics + real StudySprint screenshots carry the story (*show, don't read*).
- Fixed `10_future_forecast` green bar height (`4.2/5` label no longer touches header).

## 3. Google Colab & OpenCode Offload Status
- **Google Colab:** Added reproducible notebook [studysprint_showcase_render.ipynb](file:///c:/Users/Vishnu/Desktop/IAIB%20buildathon/colab/studysprint_showcase_render.ipynb) for cloud TTS generation / GPU rendering without consuming local CPU.
- **OpenCode (`opencode.cmd`):** Prior non-interactive runs (`1.19.6`) stalled on this Windows session (logged in `docs/OFFLOAD-EXECUTION.md`); script edit & render executed locally with direct FFprobe/QC verification to avoid wasting time or loops.
- **ElevenLabs Keshav:** Optional env hook (`ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID`) remains wired in `scripts/make-visual-showcase.mjs` whenever a key is supplied.
