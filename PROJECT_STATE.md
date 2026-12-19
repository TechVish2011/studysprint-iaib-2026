# StudySprint Project State

## Objective

StudySprint is a React/Vite study-planning and focus application for Ignite AI Buildathon 2026. Its web app includes study tracking, analytics, a Focus Shield, AI study tools, and competitive leaderboards; the Android app wraps the web experience and provides a native AccessibilityService.

## Current Architecture

- **Authentication:** Firebase Authentication for email/password and Google sign-in. Authentication is disabled until all required Firebase web settings are configured.
- **Study data:** Firestore stores per-user study data, protected by `firestore.rules`; `localStorage` remains the device cache and supports migration from legacy local accounts.
- **Leaderboards:** Firestore-backed, opt-in public profiles. Scores are computed on the client and are not independently verified.
- **AI Coach:** `api/ai-coach.js` requires the server-only `GEMINI_API_KEY` Vercel environment variable. The app identifies when it uses its local fallback.
- **Offline web app:** `public/sw.js` uses network-first navigation with a cached app-shell fallback and does not cache API responses.
- **Android:** `android-app/` includes the native focus-shield bridge, Google Credential Manager sign-in, WebView back navigation, JavaScript dialogs, and offline error handling.

## Vercel Deployment

- **Project:** `studysprint`
- **Production URL:** `https://studysprint-os.vercel.app`
- **Other configured domain:** `https://studysprint-sand.vercel.app`
- **Last inspected production source:** `master` at `92a4f6479bb5ccf911c35e37c8964023653ca503`.
- The changes in this branch have not been deployed to production.
- The fixes are pushed to `techvish2011-studysprint-vercel-fixes`, but no Vercel preview was found for that branch. The Vercel project record currently has no linked Git repository, so the push did not start a preview deployment.
- The last environment inspection found `VITE_GOOGLE_CLIENT_ID`, but no Firebase web settings or `GEMINI_API_KEY`. The old Google Identity Services variable is no longer used by the app.

## Configuration Required Before Production

1. Create or select a Firebase project; enable Email/Password and Google providers, create a Firestore database, and authorize `studysprint-os.vercel.app` and other intended domains.
2. Set `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, and `VITE_FIREBASE_APP_ID` in the required Vercel environments, then redeploy.
3. Set `GEMINI_API_KEY` directly in Vercel as a server-only variable; do not use a `VITE_` prefix.
4. Deploy `firestore.rules` to the selected Firebase project.
5. For Android Google sign-in, register package `com.studysprint.focus` with the correct signing fingerprints and provide the Google web client ID to the Android Gradle property `googleWebClientId`.
6. Exercise the Google OAuth flow from the deployed site and from the Android app. Google Console authorized origins, Firebase authorized domains, and Android signing configuration must match the actual deployment/build.

See [docs/VERCEL_AND_FIREBASE_SETUP.md](docs/VERCEL_AND_FIREBASE_SETUP.md) for the setup steps.

## Scope Notes

- The prior audit's claim that the focus-shield JavaScript bridge was unused is outdated: `FocusModePanel.jsx` calls `window.StudySprintAndroid`.
- No `scratch-*` directories were present during the initial repository inspection.
- Do not describe the branch changes as live until the required Firebase and Gemini configuration is in place and the deployment is verified.
