# TRANSIO

Android-first public transport navigation starter for Kyrgyzstan.

## Current status

- [x] React + TypeScript + Vite foundation
- [x] Capacitor Android configuration
- [x] MapLibre interactive map
- [x] OpenStreetMap stop discovery through Overpass API
- [x] Bishkek and Kara-Balta initial map areas
- [x] Russian, Kyrgyz and English interface
- [x] Light/dark theme
- [x] Saved stops in local storage
- [x] GitHub Actions debug APK workflow
- [ ] Verified local GTFS feed integration
- [ ] Real-time vehicle GPS integration
- [ ] Public transport journey planner

## Important data note

Stops are fetched from OpenStreetMap at runtime. Coverage and tagging may be incomplete.
This starter does not claim that live bus positions or verified public-transport timetables are available.
No fictional vehicles or timetables are displayed.

## Local development

Requirements: Node.js 20 and Android SDK for local Android builds.

```bash
npm install
npm run dev
```

## Android build

```bash
npm install
npm run build
npx cap add android
npx cap sync android
cd android
./gradlew assembleDebug
```

APK output:

`android/app/build/outputs/apk/debug/app-debug.apk`

## GitHub Actions

Every push to `main` runs `.github/workflows/android-build.yml` and uploads `TRANSIO.apk` as an artifact.

Pushing a tag such as `v0.1.0` runs the release workflow and publishes the APK in GitHub Releases.

## Map data and attribution

MapLibre renders the map using the OpenFreeMap Liberty style by default.
Stop discovery uses OpenStreetMap data through public Overpass API instances.
Keep attribution visible and follow each provider's usage policies. Public endpoints have rate limits and are not guaranteed service-level APIs.
