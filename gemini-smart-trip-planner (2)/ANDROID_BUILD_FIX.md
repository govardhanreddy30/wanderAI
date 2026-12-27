# WanderAI Android build notes

## Requirements
- Android Studio (current stable)
- JDK 17 (select the embedded JDK 17 in Android Studio if available)
- Android SDK Platform 34 and Build Tools installed through SDK Manager

## First build
1. Extract the ZIP to a short local path, for example `C:\WanderAI`. Do not open the ZIP directly.
2. Open the extracted project folder (the folder containing `settings.gradle`) in Android Studio.
3. Set **Gradle JDK** to JDK 17: Settings → Build, Execution, Deployment → Build Tools → Gradle.
4. Let Android Studio sync and download Gradle 8.2 and dependencies.
5. Select the `app` run configuration and run on an emulator or Android phone with USB debugging enabled.

## Fix for `Could not load compiled classes for initialization script ijInit*.gradle from cache`
This error is usually an Android Studio/Gradle initialization-script cache problem, not a Kotlin source-code error.
1. Close Android Studio completely.
2. In Windows File Explorer, open `%USERPROFILE%\.gradle\caches` and delete the `8.2\scripts` folder if it exists. If the error remains, rename the entire `caches` folder to `caches_old` (Gradle will recreate it; dependencies may need to download again).
3. Open `%LOCALAPPDATA%\Temp` and delete temporary files whose names start with `ijInit` and end in `.gradle`, if present.
4. Reopen Android Studio, choose **File → Sync Project with Gradle Files**, then **Build → Clean Project** and **Build → Rebuild Project**.

## Firebase configuration
The Android app includes Firebase Auth dependencies, but the ZIP intentionally does not include private Firebase configuration. The Google Services Gradle plugin is now applied only if `app/google-services.json` exists. Without that file, the app should build and use its local sign-in fallback. To enable Firebase authentication, obtain your own `google-services.json` from Firebase Console for Android package `com.travelapp.ai` and place it at `app/google-services.json`. Never share this file publicly.

## Backend / web app
The repository also contains a Node.js/TypeScript server and a Vite frontend. Open a terminal in the project root and run:

```bash
npm install
copy .env.example .env
npm run dev
```

Fill `.env` with your own API credentials before using integrations that require them. Do not commit `.env`. The Android app is a separate native module; starting the Node server does not install the Android app.
