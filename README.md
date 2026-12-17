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

Local data lives in `.cloudflare/state`. Without Access configured, the admin API only
answers on localhost, so `/admin` works locally as is.

`npm run typecheck` and `npm run lint` check everything; `npm run build` does both and builds.

## Deploy

```sh
npx cf auth login  # once
npm run deploy     # builds and deploys; creates the D1 database and R2 bucket on first deploy
```

The table is created by the Worker on first request, so there is no migration step.

### Protect the admin

1. In Cloudflare Zero Trust → Access → Applications, add a self-hosted application for
   `mnpx.vladsolomon.com/admin` and `mnpx.vladsolomon.com/api/admin`, with a policy that
   allows only your email.
2. Put the team domain (`<team>.cloudflareaccess.com`) and the application's AUD tag into
   `ACCESS_TEAM_DOMAIN` and `ACCESS_AUD` in `cloudflare.config.ts`, then deploy.

Until both are set, the deployed admin API refuses every request.
