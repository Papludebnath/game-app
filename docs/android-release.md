# Android release

How a version reaches an APK: bump, build, verify, serve on the LAN, publish
to GitHub. The record of every shipped artifact lives in `builds/apk-info.json`.

## 1. Bump the version

Change both numbers in `app.json`:

| Key | What it controls |
| --- | --- |
| `expo.version` | `versionName` — what the phone's app info shows |
| `expo.android.versionCode` | `versionCode` — what installs compare |

`android/` is generated, so the numbers only reach the build after prebuild:

```powershell
npx expo prebuild --platform android --no-install
Select-String -Path android\app\build.gradle -Pattern 'versionCode|versionName'
```

Skipping this ships the previous version: a build made right after bumping
`app.json` still reported `versionCode=4 versionName=1.0.2` on 2026-12-06.

## 2. Build

```powershell
$env:JAVA_HOME='C:\Program Files\Android\Android Studio\jbr'
$env:ANDROID_HOME="$env:LOCALAPPDATA\Android\Sdk"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
Set-Location android
.\gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```

- after a prebuild the native code rebuilds: ~10 minutes
- a JS-only change rebundles without native work: ~1.5 minutes
- output: `android/app/build/outputs/apk/release/app-release.apk` (~32 MB, arm64)
- signing comes from `plugins/withLocalAndroidSigning`, which reads the
  gitignored `credentials.json`; the certificate is stable across releases, so a
  new APK installs over the previous one
- copy it to `builds/pclen-<version>-arm64.apk` (`builds/*.apk` is gitignored)

## 3. Verify before shipping

```powershell
$bt = "$env:LOCALAPPDATA\Android\Sdk\build-tools\37.0.0"
& "$bt\aapt.exe" dump badging android\app\build\outputs\apk\release\app-release.apk |
  Select-String 'package:|native-code'
& "$bt\apksigner.bat" verify --print-certs builds\pclen-<version>-arm64.apk
(Get-FileHash builds\pclen-<version>-arm64.apk -Algorithm SHA256).Hash
```

The certificate SHA-256 must stay
`ef706940a2cfc4911c17b485a9ba3ad085e0d0abfc5a669fb6ede1dcef17d115`.

## 4. Serve it on the LAN

```powershell
npm run serve:apk
```

A phone on the same Wi-Fi opens the printed `http://<lan-ip>:8765/` and taps
**Download the APK**. The server always serves the newest APK in `builds/`.
Stop it with Ctrl+C when done; it is not exposed to the internet, but anyone on
the same Wi-Fi can download while it runs.

Installing over USB instead (MIUI blocks `adb install`, so push first):

```powershell
adb push builds\pclen-<version>-arm64.apk /data/local/tmp/pclen.apk
adb shell pm install -r -t /data/local/tmp/pclen.apk
```

The phone's screen must be awake and unlocked, or MIUI answers
`INSTALL_FAILED_USER_RESTRICTED`.

## 5. Publish to GitHub

`tools/release/publish-release.ps1` creates the release and uploads the APK with
curl (step-by-step below shows what it does):

```powershell
$tok = ((("protocol=https`nhost=github.com`n`n" | git credential fill)) |
  Select-String '^password=').Line -replace '^password=',''
# POST https://api.github.com/repos/Papludebnath/game-app/releases
#   { tag_name, target_commitish: "master", name, body }
curl.exe -4 --http1.1 --data-binary "@builds\pclen-<version>-arm64.apk" -X POST `
  -H "Authorization: Bearer $tok" `
  -H "Content-Type: application/vnd.android.package-archive" `
  "https://uploads.github.com/repos/Papludebnath/game-app/releases/<id>/assets?name=pclen-<version>-arm64.apk"
```

- `-4` is required: IPv6 is broken on this network
- a 33 MB upload takes anywhere from 3 to 26 minutes; while the progress bar
  moves, let it finish — run the script from a background process, because a
  foreground terminal call is cut at 120 s
- compare the `digest` GitHub returns with the local SHA-256 instead of
  downloading the asset back
- the repo is private, so release links only open for a signed-in account with
  access
- Windows PowerShell 5.1 writes a BOM with `-Encoding UTF8`; GitHub answers
  `Problems parsing JSON`. Write the upload payload with `UTF8Encoding($false)`
  instead

## 6. Record it

Update `builds/apk-info.json`: move the previous release down, add the new
`versionCode`, bytes, SHA-256 and asset id, and commit that with the version
bump.
