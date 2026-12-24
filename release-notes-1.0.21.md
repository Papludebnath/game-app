# PC Lab 1.0.21 (versionCode 23)

Android build for the Redmi Note 9 Pro (arm64-v8a). Installed over 1.0.20.

## What changed

- **Spin sound tuned**: the drone and the om are thinner and sharper
  (DRONE_GAIN 0.38 with brighter upper partials, OM_GAIN 1.34 with the om
  panned opposite the sweep, PIN_GAIN 0.8); the boom is louder
  (BOOM_GAIN 1.75 -> 2.45); the ear-to-ear sweep holds the left ear 1 s
  longer per 5 s cycle (left 3 s, right 2 s).
- **Opening spring ping**: a bright metallic spring "bwoing" rings out right
  when the spin sound starts, then snaps quickly into the drone
  (SPRING_BASE_HZ 1320, fast pitch/gain flutter, ~1.1 s ring).
- **Spin sound playback**: the 180 s spin loop now plays only while the
  auto-spin timer runs, starts at the loop position matching the time left,
  and stops when the tab is hidden or the spin ends (`expo-audio`).
- **Settings / Facebook**: `getFacebookPageUrl` no longer treats an explicit
  `null` as the default page.
- Release record: `builds/apk-info.json` updated for v1.0.21.

## Build

- file: `pclen-1.0.21-arm64.apk` (50,581,264 bytes)
- SHA-256: `A084AC289E385AF8359A883F3D7832A234E0A6CE78B03564258024F3E7E0B0E5`
- signing certificate SHA-256: `ef706940a2cfc4911c17b485a9ba3ad085e0d0abfc5a669fb6ede1dcef17d115`
- command: `npx expo prebuild --platform android --no-install && .\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a`