# Facebook Login and App Events

The app uses [`react-native-fbsdk-next`](https://github.com/thebergamo/react-native-fbsdk-next)
through its Expo config plugin. That package wraps Meta's Android and iOS SDKs,
so the same code gives both **Facebook Login** and **App Events**.

`expo-facebook` is not used: it was deprecated in SDK 45 and removed in SDK 46.

## What is already wired

| Piece | File |
| --- | --- |
| Plugin config and App ID | `app.json` (`plugins` → `react-native-fbsdk-next`, `extra.facebook.appId`) |
| Native bridge (login, session, logout) | `src/facebook/facebookAuth.native.js` |
| Web + fallback bridge | `src/facebook/facebookAuth.js` |
| App Events bridge | `src/facebook/facebookEvents.native.js` / `facebookEvents.js` |
| Session context | `src/facebook/FacebookAuthProvider.js` |
| Settings card | `src/components/FacebookAccountSection.js` |
| Home header chip | `src/components/FacebookAccountChip.js` |
| Facebook page button | `src/facebook/facebookPage.js`, `FACEBOOK_PAGE_URL` in `src/facebook/facebookConfig.js` |

Metro resolves `*.native.js` on Android and iOS and the plain `.js` file on web,
which keeps Meta's native SDK out of the `game.html` single-file build.

## Placeholder values that must change

The real credentials are already in place:

```json
"appID": "1048412411614233",
"clientToken": "22045d404a004f8290485bf9a81381bd",
"scheme": "fb1048412411614233"
```

The App ID lives in **two** places: the plugin entry in `app.json` (used by the
native build) and `FACEBOOK_APP_ID` in `src/facebook/facebookConfig.js` (used by
the app UI). Change both. If you swap to a different Meta app, update `scheme`
to `fb<new App ID>` as well.

## 1. Create the Meta app

1. Open <https://developers.facebook.com/apps/> and create an app of type
   **Consumer** (or "Authenticate and request data from users with Facebook
   Login").
2. Add the **Android** platform under *App settings → Basic*:
   - Google Play package name: `com.pclen.radiolab`
   - Default activity class name: `com.pclen.radiolab.MainActivity`
3. Copy the **App ID** and the **Client token** (*App settings → Basic*, the
   client token is under *Advanced*).

## 2. Register the signing key hashes

Facebook rejects the login dialog if the key hash does not match. The hashes for
this project's keystores, generated on 2026-12-06, are:

| Build | Key hash |
| --- | --- |
| Debug (`android/app/debug.keystore`) | `Xo8WBi6jzSxKDVR4drqm84yr9iU=` |
| Release (`credentials/android/keystore.jks`, alias `b802fa1d2eda73f542cc1527d38fbaed`) | `BDD1cdS+9yxm6Pj52b90xntb5Qs=` |

Regenerate them if either keystore is replaced, using the commands below.

Debug keystore (Windows PowerShell, openssl from Git for Windows):

```powershell
keytool -exportcert -alias androiddebugkey -keystore "$env:USERPROFILE\.android\debug.keystore" -storepass android -keypass android | openssl sha1 -binary | openssl base64
```

Release keystore (`builds/credentials.json` holds the alias and passwords):

```powershell
keytool -exportcert -alias <alias> -keystore <path-to.keystore> -storepass <pass> | openssl sha1 -binary | openssl base64
```

Paste the debug hash into *Android → Key hashes* and add the release hash as a
second entry. If the app ships through Google Play, also add the Play App
Signing certificate hash, which differs from the upload key.

## 3. Apply the config

1. Replace the three placeholder values in `app.json` (plugin) and
   `extra.facebook.appId` (UI).
2. Regenerate the native project so the plugin writes its manifest and
   `strings.xml` entries:

   ```powershell
   npx expo prebuild --platform android
   ```

3. Rebuild. The existing APK in `builds/` does **not** contain the SDK:

   ```powershell
   npx expo run:android
   # or
   npx eas-cli@latest build --profile preview --platform android
   ```

A JavaScript reload is not enough: the SDK is native code.

## 4. iOS (when needed)

Add the iOS platform in the Meta app with bundle identifier `com.pclen.radiolab`,
then set `ios.bundleIdentifier` in `app.json`, add `iosUrlScheme: "fb<APP_ID>"`
is handled by the plugin's `scheme`, and run `npx expo prebuild --platform ios`.
`advertiserIDCollectionEnabled` stays `false` unless ATT consent is implemented.

## Events that are logged

| Event | When | Parameters |
| --- | --- | --- |
| `pclab_spin_started` | `Start spin` pressed | `starting_score`, `tool_energy` |
| `pclab_spin_finished` | spin timer ends or every particle is collected | `score`, `spin_number`, `company_match` |
| `pclab_facebook_sign_in` | login succeeds | — |
| `pclab_facebook_sign_out` | sign out | — |

Automatic install/session events stay **off** (`autoLogAppEventsEnabled: false`)
so the only thing that leaves the device is the explicit events listed above.
Flip it to `true` only if you accept automatic logging.

## Turning events off

Settings → **Facebook account** carries a **Share usage with Facebook** switch.
It defaults to on, is stored on the device in AsyncStorage under the key
`pclab.facebookEvents`, and every log call checks it
(`src/facebook/facebookEventConsent.js`). Turning it off stops the spin events
**and** the sign-in/sign-out events, and drops the SDK's analytics user id.

Signing out of Facebook does not stop the events — only this switch does. The
switch is hidden in the browser build, which has no Facebook SDK and sends
nothing.

`public_profile` is the only permission requested. `email` needs App Review;
add it to `FACEBOOK_LOGIN_PERMISSIONS` in `src/facebook/facebookConfig.js` after
review is granted.

## Visit page button

Settings → **Facebook account** ends with **Visit Facebook page**, which opens
<https://www.facebook.com/mondebnath300gmailcom>. The value lives in
`FACEBOOK_PAGE_URL` in `src/facebook/facebookConfig.js`, which takes either a
full link or just the handle (`pclab` becomes `https://www.facebook.com/pclab`).
An empty value hides the button, so a build without a page never links to a dead
profile. The phone opens the link through `Linking`, which prefers the installed
Facebook app; the web build opens a new tab so the running game is not replaced.
The button is independent of sign-in and shows in the browser build too.

## Login behavior on Android

`FACEBOOK_ANDROID_LOGIN_BEHAVIOR` in `src/facebook/facebookConfig.js` is set to
`'web_only'`, so the login runs in a Chrome Custom Tab and returns through
`fb<APP_ID>://authorize`. This was chosen after testing on a phone whose
Facebook app was signed out: `native_with_fallback` handed the flow to the
Facebook app, which showed its own "log in / approve from another device" screens
and finished without returning a token (the FacebookActivity window died with no
result). `web_only` also reuses an existing Chrome session, so a user already
logged in on the web only has to tap "Continue as …".

Switch the constant to `'native_with_fallback'` once you want the faster native
dialog; it needs the Facebook app installed and signed in on the device.

## Verifying

- Meta **Events Manager → Test Events** shows `pclab_*` events within seconds
  of a spin once a real App ID is in place.
- Settings → **Facebook account** shows the signed-in name and avatar; signing
  out clears the token and the analytics user id.
- The web build stays unaffected: `npm run build:html` must still produce
  `game.html`, and Settings → Facebook account shows the "runs in the installed
  app" note there.

## Version bumps

`app.json` (`version`, `android.versionCode`) only reaches the APK through
`npx expo prebuild --platform android --no-install`. The generated
`android/app/build.gradle` keeps the previous numbers until that runs, so a
release built straight after editing `app.json` ships the old versionCode.
