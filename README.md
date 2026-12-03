# HB Mission Mode

An interactive replica of a Salesforce Private Wealth demo org: customers complete a real change request
themselves, mostly by asking Agentforce, inside an explorable world with guardrails.

- `app/` — the sandbox (React + Salesforce Lightning Design System). `npm ci && npm run build`.
- `scan/` — read-only scan of the demo org into `app/src/data/world.json`.
- `capture/` — turns the real screen recording into interactive builder scenes.
- `sf-telemetry/` — Salesforce package: Mission_Event__c, public Apex REST endpoint, Site, permission sets,
  reports and the Mission Mode Usage dashboard.
- `qa/` — playthrough script, screenshots and the facilitator guide.

All data is fictional. Agentforce replies are replays of a real recorded session. Nothing touches a real org.

## Live site
https://ewdalton122-lgtm.github.io/husch-blackwell-mission-mode/

Add `?ref=<campaign>` to tag sessions in the analytics, e.g. `?ref=husch-blackwell`.

## Deploying the analytics package to another org
Replace `YOUR_ADMIN_USERNAME@example.com` in `sf-telemetry/.../sites/` and `.../dashboards/` with that org's admin
username, deploy `sf-telemetry/force-app`, assign the **Mission Mode Telemetry (Guest)** permission set to the
site's guest user, then set `VITE_TELEMETRY_URL` in `app/.env.production` to the new site's
`/services/apexrest/mission/events` URL and rebuild.

## Optional: auto-rebuild on push
`docs/pages-workflow.yml.example` is a ready-made GitHub Actions workflow that rebuilds the site and republishes
`gh-pages` on every push to `main`. To use it, copy it to `.github/workflows/pages.yml` from your own GitHub
session (connected apps aren't allowed to add workflows).
