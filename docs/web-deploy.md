# Deploying the web build to Netlify

The browser build is one self-contained HTML file. Netlify serves the folder in
`netlify-upload/`, which is generated, not edited by hand.

| Thing | Value |
| --- | --- |
| Live site | <https://tubular-sable-89ae9c.netlify.app/> |
| Site ID | `3c77fae7-7796-47a5-8e9c-f410069c29b9` |
| Publish folder | `netlify-upload/` |

## One command

```powershell
npm run deploy:web
```

That runs three steps:

1. `npm run build:html` — Expo web export, then `scripts/create-single-html.cjs`
   inlines every bundle and asset into `game.html`.
2. `node scripts/prepare-netlify.cjs` — copies `game.html` to
   `netlify-upload/index.html`, copies `assets/icon.png` and
   `assets/favicon.png` (the bundle links to them as `/assets/...`), and writes
   the `/*  /index.html  200` fallback.
3. `netlify deploy --prod --dir=netlify-upload --site=<site id>`.

To build without deploying (for a manual drag-and-drop), run
`npm run build:netlify` and upload the contents of `netlify-upload/`.

## Authentication

The CLI needs a Netlify credential. Pick one:

**A. Browser login (nothing secret in the repo)**

```powershell
npx netlify login
```

Approves in the browser and stores the token in the user profile. This is the
least error-prone option on this machine.

**B. Personal access token in the environment**

Create one at <https://app.netlify.com/user/applications#personal-access-tokens>,
then for the current shell:

```powershell
$env:NETLIFY_AUTH_TOKEN = '<token>'
npm run deploy:web
```

Anything set this way only lives in that terminal. Do not put the token in
`package.json`, `netlify.toml` or a tracked file — this repository is pushed to
GitHub, and a token in history has to be revoked, not edited out.

## What is not automated

The site is a drag-and-drop project, not linked to the GitHub repository, so a
`git push` does not deploy. Two ways to change that:

1. Link the site to `Papludebnath/game-app` in Netlify (Site configuration →
   Build & deploy → Link repository). `netlify.toml` already sets
   `command = "npm run build:netlify"` and `publish = "netlify-upload"`, so the
   build works as-is. Needs a Netlify team plan that allows the repo, and the
   build has to run `npm ci` and the Expo export on Netlify's machines.
2. Keep deploying from this machine with `npm run deploy:web`.

## Agent setup (netlify.ai)

Setup followed Netlify's own agent guide, <https://netlify.ai>, on 2026-12-06:

| Step | State |
| --- | --- |
| CLI version | `27.23.0` (project devDependency; nothing installed globally) |
| Login | `netlify login` approved once, token in the OS keychain |
| Project link | `netlify link --id 3c77fae7-7796-47a5-8e9c-f410069c29b9` → linked to `tubular-sable-89ae9c` |
| Netlify skills | `netlify init` installed 16 skills under `.agents/skills/` |
| MCP server | `https://mcp.netlify.com/mcp` added to `.kombai/mcp.json` (Netlify's `add-mcp` has no Kombai target, so it was written by hand) |

The Netlify MCP server authenticates with OAuth the first time a session loads
it. It gives the agent site, deploy, environment and function operations for
this account without more CLI calls.

Deploy on every push still needs the engineer: run `npx netlify init` in a
terminal yourself, because it asks for Git provider access.

## Notes

- The free plan appends a "Powered by Netlify" badge (`/.netlify/scripts/hud`)
  to the bottom-right of every response. The tab bar reserves that strip on web
  (`WEB_BADGE_CLEARANCE` in `src/app/layout`), so the badge must not be covered
  by the tabs; the official off switch is Project configuration → General →
  Powered by Netlify badge, which is locked on the free plan.
- A brand-new Netlify site is private until visitor access is set to public;
  everything returns `401` until then.
