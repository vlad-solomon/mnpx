# mnpx

Black and white film photography: [mnpx.vladsolomon.com](https://mnpx.vladsolomon.com).

An endless, draggable wall of photos. One Cloudflare Worker serves it:

- **Site**: React + Vite SPA, served as static assets.
- **`GET /api/photos`**: visible photos, newest first, from the **D1** database `mnpx`.
- **`/img/*`**: originals and grid thumbnails from the **R2** bucket `mnpx-photos`, cached forever.

There's no admin. Photos are managed from this repo with the `cf` CLI (see below), and
changes are live immediately.

```
src/                  the site (gallery, photo overlay)
worker/index.ts       /api/photos (D1) and /img/* (R2)
migrations/           D1 schema
scripts/              add / remove photos
shared/types.ts       the Photo type
cloudflare.config.ts  Worker, assets, D1 + R2 bindings, custom domain
```

## Develop

```sh
npm install
npx cf auth login  # once; local dev uses the real D1 database and R2 bucket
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
npm run photos:add -- <files or folders>             # upload to R2, insert into D1
npm run photos:remove -- <slug...>                   # delete from R2 and D1
```

Dates come from EXIF; override with `--date YYYY-MM-DD`. Everything else is SQL against D1:

```sh
DB=4672b4f9-a1d5-43ba-aade-7866b1fb5111
npx cf d1 raw $DB --sql "SELECT slug, date, archived FROM photos ORDER BY date DESC"
npx cf d1 raw $DB --sql "UPDATE photos SET archived = 1 WHERE slug = ?" --params <slug>
npx cf d1 raw $DB --sql "UPDATE photos SET date = ? WHERE slug = ?" --params 2024-05-23 <slug>
```

The site picks up changes within a minute (`/api/photos` is cached for 60 seconds).
Schema changes: add a file to `migrations/`, then `npx cf d1 migrations apply $DB`.
The `manage-photos` Claude Code skill (`.claude/skills/manage-photos`) walks through all of this.
