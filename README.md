# mnpx

Black and white film photography: [mnpx.vladsolomon.com](https://mnpx.vladsolomon.com).

An endless, draggable wall of photos. One Cloudflare Worker serves it:

- **Site**: React + Vite SPA, served as static assets.
- **`data/photos.json`**: the photo list (slug, date, size, image paths), bundled into the site.
- **`/img/*`**: originals and grid thumbnails from the **R2** bucket `mnpx-photos`, cached forever.

There's no admin and no API. Photos are added from this repo (see below).

```
src/                  the site (gallery, photo overlay)
worker/index.ts       serves /img/* from R2
data/photos.json      the photo list
scripts/              add / remove photos
shared/types.ts       the Photo type
cloudflare.config.ts  Worker, assets, R2 binding, custom domain
```

## Develop

```sh
npm install
npx cf auth login  # once; local dev reads images from the real R2 bucket
npm run dev
```

`npm run typecheck` and `npm run lint` check everything; `npm run build` does both and builds.

## Deploy

```sh
npm run deploy
```

Nothing deploys on push.

## Photos

```sh
npm run photos:add -- <files or folders> --dry-run   # preview slugs, dates, sizes
npm run photos:add -- <files or folders>             # upload to R2, update data/photos.json
npm run photos:remove -- <slug...>                   # delete from R2 and the list
```

Dates come from EXIF; override with `--date YYYY-MM-DD`. Hide a photo by setting
`"archived": true` in `data/photos.json`. Commit and `npm run deploy` afterwards.
The `manage-photos` Claude Code skill (`.claude/skills/manage-photos`) walks through this.
