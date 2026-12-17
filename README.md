# mnpx

Black and white film photography — [mnpx.vladsolomon.com](https://mnpx.vladsolomon.com).

An endless, draggable wall of photos. One Cloudflare Worker serves everything:

- **Site** — React + Vite SPA, served as static assets.
- **`/api/photos`** — visible photos, newest first, from **D1**.
- **`/img/*`** — originals and grid thumbnails from **R2**, cached forever (keys never change).
- **`/admin`** — upload, date, archive and delete photos. Protected by Cloudflare Access.

```
src/          the site (gallery, photo overlay) and src/admin
worker/       the Worker: public API, admin API, Access check, D1 schema
shared/       types shared by both
cloudflare.config.ts   Worker, assets and bindings
```

## Develop

```sh
npm install
npm run dev        # site, API and admin on one port, local D1 + R2
```

Local data lives in `.cloudflare/state`. The Access check is skipped on localhost, so
`/admin` works locally without logging in.

`npm run typecheck` and `npm run lint` check everything; `npm run build` does both and builds.

## Deploy

```sh
npx cf auth login  # once
npm run deploy     # builds and deploys; creates the D1 database and R2 bucket on first deploy
```

The table is created by the Worker on first request, so there is no migration step.

### Admin access

The Access application **mnpx admin** (Zero Trust → Access → Applications) covers
`mnpx.vladsolomon.com/admin` and `mnpx.vladsolomon.com/api/admin`. Login is a one-time PIN
sent by email, and only the allow-listed address gets in; change who has access in that
application's policy.

The Worker also verifies the Access token itself, using `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD`
in `cloudflare.config.ts`. If the Access app is ever recreated, update the AUD there.
