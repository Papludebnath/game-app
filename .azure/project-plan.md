# Project Plan

**Status**: Integrated
**Created**: 2026-11-24
**Mode**: AUGMENT

---

## 1. Project Overview

**Goal**: Augment the existing PC Lab Expo/React Native app into an Android-first phone diagnostics experience with guided software troubleshooting, basic device-status checks, network tools, and clearly labeled security guidance.

**App Type**: SPA + API

**API Login**: Yes

**Mode**: AUGMENT

**Deployment Plan**: No deployment plan found

---

## 2. Frontend - Expo / React Native

| Component | Technology |
|-----------|------------|
| **Language** | TypeScript |
| **Framework** | Expo / React Native |
| **Package Manager** | npm |
| **Test Runner** | jest |
| **Mocking Library** | jest.mock |
| **Test Command** | npm test |
| **Orchestration** | docker-compose |

---

## 3. Services Required

| Azure Service | Role in App | Environment Variable | Default Value (Local) | Classification |
|---------------|-------------|----------------------|----------------------|----------------|
| — | No Azure services are required for the on-device first release | — | — | Not required |

---

## 4. Prerequisites

Required tools are derived from the existing Expo/React Native frontend and Android target. No Azure dependency emulator is required for the first release.

### Run

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Node.js | mobile-app | ✅ | v26.13.0 |
| npm | mobile-app | ✅ | 11.20.0 |
| Expo CLI | mobile-app | ✅ | 1.147.0 |
| Android Debug Bridge (adb) | mobile-app | ✅ | 1.0.41 |

### Debug

| Tool | Service(s) | Installed | Version |
|------|------------|-----------|---------|
| Edge or Chrome | mobile-app | ❓ | Unconfirmed |

Double-check the ❓ browser entry before starting web debugging. Android device debugging does not require Docker because the first release has no Azure dependencies or local data stores.

---

## 5. Design System & UI

**Component Library**: React Native Paper

**Style Direction**: A compact, dark, engineering-focused mobile interface with large touch targets, strong status contrast, subtle elevation, and scan-friendly cards for diagnostics.

**Typography**: System UI (Roboto on Android)

### Color Palette

| Token | Hex | Usage |
|-------|-----|-------|
| `primary` | `#19D3B4` | Diagnostics actions, active navigation, healthy-state emphasis |
| `accent` | `#61A5FF` | Network details, secondary diagnostics, informational highlights |
| `surface` | `#090C0D` | App background and main diagnostic canvas |
| `text` | `#EDF7F4` | Primary labels, values, and screen headings |
| `muted` | `#91A19D` | Captions, helper text, and inactive controls |
| `border` | `#263436` | Card borders, dividers, and input outlines |

### Pages

| Page | Route | Purpose | Layout |
|------|-------|---------|--------|
| Device Overview | `/` | Summarize battery, storage, connectivity, permissions, and next recommended action | header + hero + grid + actions |
| Network Tools | `/network-tools` | Run and review Wi-Fi, latency, and network-speed checks | header + tabs + table + actions |
| Troubleshooting | `/troubleshooting` | Guide users through specific software and connectivity problems | header + list + card-list + actions |
| Settings | `/settings` | Review privacy, on-device storage, diagnostics history, and optional cloud consent | header + form + tabs + action-bar |

### Sample Content

```
Device Overview — device status:
| Check | Value | State |
| Battery health | 82% estimated | Good |
| Storage | 42 GB free of 128 GB | Good |
| Wi-Fi | Orbit Lab 5 GHz, -48 dBm | Connected |
| Location permission | Allowed while using app | Review |

Network Tools — recent check:
| Tool | Result | State |
| Wi-Fi signal | -48 dBm | Strong |
| Latency | 18 ms | Ready |
| Download | 92.4 Mbps | Ready |
| Upload | 41.7 Mbps | Ready |

Troubleshooting — guidance:
| Problem | Priority | Outcome |
| Wi-Fi keeps disconnecting | High | Restarted network adapter |
| App permission denied | Medium | Location access guidance |
| Phone storage nearly full | Medium | Storage cleanup checklist |

Settings — privacy controls:
On-device history: Enabled · Retention: 30 days · Cloud sync: Disabled · Sign-in: Optional
```

---

## 6. Project Structure

```text
App.js
src/
  screens/
    HomeScreen.js
    DeviceOverviewScreen.tsx
    NetworkToolsScreen.tsx
    TroubleshootingScreen.tsx
    SettingsScreen.tsx
  components/
    diagnostic/
    network/
  hooks/
    useDeviceStatus.ts
    useNetworkDiagnostics.ts
  game/
    networkDiagnostics.js
    networkStatus.js
  types/
    diagnostics.ts
  utils/
    privacy.ts
assets/
app.json
package.json
```

---

## 7. Route Definitions

| # | Method | Path | Description | Request Body | Response Body | Status Codes |
|---|--------|------|-------------|--------------|---------------|--------------|
| 1 | NAVIGATE | `/` | Device Overview screen | — | Device status summary | — |
| 2 | NAVIGATE | `/network-tools` | Network and connectivity tools | — | Network test results | — |
| 3 | NAVIGATE | `/troubleshooting` | Guided software troubleshooting | — | Recommended steps | — |
| 4 | NAVIGATE | `/settings` | Privacy and app settings | — | Persisted local settings | — |

---

## 8. Next Steps

1. Run **azure-project-scaffold** to execute this plan
2. Run **azure-project-integrate** to wire the frontend to live data, smoke-test the backend, and create the migrations
3. Run **azure-debug-plan** → **azure-debug-generate** for Docker emulators and VS Code debugging
4. Run the **azure-deploy** agent when ready; it uses **azure-app-onboard** for architecture, cost estimation, IaC generation, provisioning, and health verification

## Integration Results

- The approved first release is on-device only. No backend, API endpoints, relational database, or migrations are required; no seed data was created.
- Expo modules provide the diagnostic data directly. No production mock API or mock-data layer is present.
- Fixed the overview battery check so the web build queries battery level without calling the unsupported web event listener; native platforms retain battery change updates.
- Validation passed: `npm test` (5 suites, 14 tests), `npm run lint`, and `npx expo export --platform web`.
- Browser smoke check: `/`, `/network-tools`, `/troubleshooting`, and `/settings` all render. Web-only capabilities such as storage and nearby Wi-Fi scanning report unavailable as expected.
- Backend endpoint smoke tests and frontend-to-backend request verification are not applicable because the approved release has no backend or API seam.
- Expo web development logs a service-worker registration warning because `/sw.js` is not served by the development server; it does not prevent route rendering.
