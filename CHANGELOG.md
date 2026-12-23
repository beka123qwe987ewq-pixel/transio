# CHANGELOG — MoveKG Passenger route screen update

## Changed files

- src/pages/MapPage.tsx — route card UI, swap, reset, Android Back, route info panel, persistence sync
- src/components/MapView.tsx — route line styling (blue + dark outline, rounded caps), camera padding, removed focus popup
- src/components/PlaceBottomPanel.tsx — selected location panel
- src/context/AppContext.tsx — persistent map route state (mapRoute, origin, destination, mode, clearMapRoute)
- src/hooks/useRoutePlanner.ts — swap now rebuilds route
- src/services/routing.ts — no fabricated duration; only real service values
- src/utils/format.ts — calculateDistanceMeters helper
- src/styles/features.css — route card, route info panel, controls styles
- src/locales/ru.json, ky.json, en.json — new keys (map.pointOnMap, zoomIn/zoomOut, routes.distance, travelTime, typeStop/Poi/Favorite/Route, routeHere)
- android/app/src/main/res/values/styles.xml — transparent system bars + light icons
- android/app/src/main/res/values-night/styles.xml — dark icons for night mode
- README.md — route screen documentation

## New files

- src/components/PlaceBottomPanel.tsx
- android/app/src/main/res/values-night/styles.xml
- CHANGELOG.md

## APK

- apk/MoveKG-debug.apk (rebuilt)
