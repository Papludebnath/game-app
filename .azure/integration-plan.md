# Integration Plan

## Frontend

- Project folder: workspace root
- Framework: Expo / React Native with Expo Router
- Build command: `npx expo export --platform web`
- Dev command: `npx expo start`
- API seam: none; first release is on-device and has no backend API
- Mock data: none; diagnostics use Expo device, battery, file-system, location, network, and network-speed modules
- Routes: `/`, `/network-tools`, `/troubleshooting`, `/settings`

## Backend

- No backend service is required.
- No API routes are implemented or needed for the on-device first release.
- Health endpoint: none.

## Database

- No database or migrations.
- Explicitly require no seed data.
- Settings and history are local-only UI state unless persistence is implemented in a later phase.

## Azure Services

- None. This release is fully on-device.

## Integration Results

- **Migrations:** Not applicable. Confirmed requirements select no datastore; no SQL/PostgreSQL migration or seed files were created.
- **Backend smoke test:** Not applicable. The first release has no backend routes or health endpoint.
- **Live data:** Diagnostics use Expo device, battery, filesystem, location, and network APIs directly. Search of `src/` found no production mock client or mock-data source; Jest's `fetch` mocks remain test-only.
- **Web compatibility fix:** The overview now uses an async battery-level read and subscribes to battery changes only on native platforms, avoiding the missing web event emitter.
- **End-to-end check:** Started Expo web at `http://localhost:8081`; `/`, `/network-tools`, `/troubleshooting`, and `/settings` rendered. Backend communication is not applicable without an API.
- **Validation:** `npm test` passed (5 suites, 14 tests); `npm run lint` passed; `npx expo export --platform web` passed.
- **Known development warning:** Expo's web dev server does not serve `/sw.js`, so service-worker registration reports an unsupported MIME type. This does not block the rendered routes.

## Integration Tasks

- Replace no mock API client because no API seam exists.
- Verify Expo modules and route navigation on Android and web.
- Confirm permissions and diagnostics degrade safely when hardware or OS data is unavailable.
- Verify the settings reset/control behavior is persisted if local history is added.
- Run Expo lint and tests; run a web export.
