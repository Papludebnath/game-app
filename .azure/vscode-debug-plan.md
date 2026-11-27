# Azure Debug Plan

> This plan is the source of truth for generating the
> VS Code debug setup in this workspace.
>
> **Status:** Implemented
> **Execution Mode:** Guided
> **Created:** 2026-11-25T00:48:59.9276088+05:30
> **Last Updated:** 2026-11-25T00:56:36.7334108+05:30
>
> <!-- Guided Mode (default) - hand-holds the user through review and approval before generating. -->

---

## Prerequisites

| Tool / Extension | Category | Service(s) | Installed | Version |
|------------------|----------|------------|-----------|---------|
| Node.js | Runtime | pc-lab | ✅ | 26.13.0 |
| npm | Package manager | pc-lab | ✅ | 11.20.0 |
| Expo CLI | CLI | pc-lab | ✅ | 58.1.19 |
| Chrome | Browser | pc-lab | ✅ | 158.0.8127.37 |
| Android SDK / ADB | Android tooling | pc-lab | ✅ | android-37.0; build-tools 37.0.0; ADB 1.0.41 |
| JDK | Runtime | pc-lab | ✅ | 25.0.4 (Android Studio JBR) |

> No unconfirmed prerequisites. ADB is installed in the Android SDK but is not on the current shell PATH; Android tooling can use the SDK location at `%LOCALAPPDATA%\Android\Sdk`.

---

## Debug Configurations

Each checked row produces a VS Code debug configuration in `.vscode/launch.json`.

| Generate | Debug Config Name | Service Label | Service Root | Project Type | Runtime | Version | Azure Dependencies |
|----------|--------------------|---------------|--------------|--------------|---------|---------|---------------------|
| [x] | PC Lab (Expo) | PC Lab | ./ | frontend-spa | node-js | 26.13.0 | — |

<details>
<summary>Project Type Descriptions</summary>

| Project Type | Description |
|-------------|-------------|
| frontend-spa | Expo Router React Native app with web SPA routes and an Android native target. |

</details>

---

## Orchestrator

| Orchestrator | Container Runtime | Compose Command | Description |
|-------------|-------------------|-----------------|-------------|
| Not required | Not required | — | No Azure dependencies or local emulator containers are used. |

---

## Emulators

| Dependent Service | Emulator | Purpose |
|-------------------|----------|---------|
| — | None | The app uses on-device Expo modules and has no Azure service dependencies. |

---

## Architecture Diagram

The Expo development server launches the app for browser-based web debugging or an Android device/emulator using the local Android SDK and Gradle wrapper.

```mermaid
graph LR
    APP["PC Lab<br/>Expo development server"] -->|"web debugging"| CHROME["Chrome<br/>web app"]
    APP -->|"Android debugging"| ANDROID["Android device or emulator<br/>local SDK and Gradle"]
```

---

## Convenience Scripts

No additional convenience scripts are required. Existing `package.json` scripts provide `npm start`, `npm run web`, `npm run android`, `npm test`, and `npm run lint`.

---

## Debug Configuration Checklist

Debug Configuration Checklist:
✅ PC Lab (Expo) — Metro started; `http://localhost:8081` returned HTTP 200.

> ⚠️ LIMITED SUPPORT: Expo/Expo Router web has no dedicated framework entry in the approved frontend-spa reference; generated a best-effort Expo CLI task and Chrome launch configuration.
> ✅ Final teardown — Expo listener on port 8081 stopped; port 8081 released.
