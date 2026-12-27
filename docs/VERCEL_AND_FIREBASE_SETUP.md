# Firebase and Vercel Setup

This project uses Firebase Authentication for real identity verification and Firestore for per-user cloud sync (`users/{uid}/private/study-data` and opt-in `leaderboards/{uid}`). Vercel hosts the web app (`studysprint` → `studysprint-os.vercel.app`) and both server-side AI API routes (`/api/ai-coach` and `/api/study-ai`). The repository changes alone do not configure external Firebase or Vercel projects.

## 1. Configure Firebase

1. Create or select a Firebase project and register a Web app.
2. In **Authentication → Sign-in method**, enable **Email/Password** and **Google**.
3. In **Authentication → Settings → Authorized domains**, add every hostname that should support sign-in, including `studysprint-os.vercel.app` and any Vercel preview hostnames you intend to use.
4. Create a Firestore database.
5. Deploy the repository's `firestore.rules` to that Firebase project. For example, with Firebase CLI installed and the project selected:

   ```sh
   firebase deploy --only firestore:rules
   ```

6. Copy the Firebase Web app's API key, Auth domain, project ID, and App ID. These are public client configuration values, not service-account credentials.

## 2. Configure Vercel Environment Variables

In the `studysprint` Vercel project, add these values to the environments that should support authentication, including Production and Preview as appropriate:

| Variable | Value source | Exposure |
|---|---|---|
| `VITE_FIREBASE_API_KEY` | Firebase Web app configuration | Public browser config |
| `VITE_FIREBASE_AUTH_DOMAIN` | Firebase Web app configuration | Public browser config |
| `VITE_FIREBASE_PROJECT_ID` | Firebase project | Public browser config |
| `VITE_FIREBASE_APP_ID` | Firebase Web app configuration | Public browser config |
| `GEMINI_API_KEY` | Google AI Studio / Gemini API key | Server only; never prefix with `VITE_` |

Save changes and create a new deployment so Vite builds with the Firebase settings. The AI API route reads `GEMINI_API_KEY` at runtime. Never paste secrets into source files, commits, or chat.

The old `VITE_GOOGLE_CLIENT_ID` variable supported the previous client-side Google Identity Services flow and is not used by the Firebase web sign-in implementation.

The current Vercel project has no linked Git repository, and the pushed fixes branch did not produce a preview deployment. In Vercel **Project Settings → Git**, connect the intended GitHub repository and confirm the production branch before relying on automatic preview/production deployments. Do not change the production branch to the feature branch as a shortcut.

## 3. Android Google Sign-In

The Android project uses Credential Manager to obtain a Google ID token, then Firebase Auth verifies the resulting credential. Register Android package `com.studysprint.focus` in the Firebase/Google configuration, add the correct SHA-1 signing fingerprints for debug and release builds, and set the matching Google web client ID in the local Gradle property `googleWebClientId`. Do not commit signing keys or private credentials.

## 4. Privacy and Leaderboard Integrity

Study data is scoped to the signed-in Firebase UID by `firestore.rules`. Leaderboard sharing is preselected at signup and can be unchecked before creating an account or changed afterward in Settings. Signing in to an existing account never changes its sharing preference. Shared data contains the display name, school, and calculated score fields—not email, diary entries, or session history.

Leaderboard scores are computed by the client and can be altered by a determined user. Do not treat them as independently verified or use them for prizes or other high-stakes decisions without moving scoring to a trusted server.

## 5. Verify the Deployment

1. Confirm the production build has all four `VITE_FIREBASE_*` values and that the deployment is READY.
2. Test email/password registration and login, Google sign-in, logout, and sign-in again.
3. Add a study record, sign in on a second browser/device, and confirm private data syncs.
4. Create one account with sharing selected and another with it unchecked. Verify only the first profile appears, then disable it and sign in again to confirm it stays private.
5. Test the AI Coach and confirm the API response is live Gemini rather than a local fallback.
6. Test the Android package with actual debug/release signing and Accessibility permission. Google OAuth must be tested separately in Chrome and Android.
