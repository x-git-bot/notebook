# Android APK (Capacitor)
The GitHub workflow (`.github/workflows/apk.yml`, copy of `apk.yml.txt`) builds a debug APK in the cloud (no Android Studio needed).
Run it from GitHub > Actions > Build Android APK > Run workflow, then download `JobInsights-APK`.

- The app opens your Vercel site (`server.url` in `capacitor.config.json`), so deploying new web files updates the app. Bump the number in `sw.js`.
- `MainActivity.java` is copied into the generated project. It keeps the page inside the safe area (status bar, camera notch, gesture bar) and lifts it above the keyboard on every Android version.
- Phone back button: goes back one screen, press twice at Home to exit.
- debug.keystore (add your own fixed one) keeps the same signature so new builds install over the old app.
