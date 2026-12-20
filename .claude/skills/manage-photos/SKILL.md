---
name: manage-photos
description: Add, hide, re-date or remove photos on the mnpx site. Use when the user has new photos (files, a folder, or an archive in ~/Downloads) or wants to change, hide or delete photos.
---

# Managing mnpx photos

There's no admin. Photo metadata lives in the D1 database `mnpx`, and the files in the R2 bucket
`mnpx-photos`. The site reads them through the Worker (`/api/photos`, `/img/*`). No commit or
deploy is needed for photo changes. Work directly on `main` for any code changes.

**Caching:** `/api/photos` is cached at the edge until purged. Every change to the `photos`
table must be followed by a purge. The `photos:*` scripts purge for you; if you ever run SQL
that changes rows yourself, finish with `npm run photos:purge`.

`cf` must be signed in (`npx cf auth login`). The scripts target the personal account themselves;
for manual `cf` commands set `CLOUDFLARE_ACCOUNT_ID=dca8b5070cd7c9679a0f332dfb7d8994`.
Database ID: `4672b4f9-a1d5-43ba-aade-7866b1fb5111`.

## Add photos

1. **Get the files.** Extract an archive into its own new, empty folder next to it, e.g.
   `mkdir ~/Downloads/<name> && unar -q -o ~/Downloads/<name> -D ~/Downloads/<name>.rar`
   (`unar` handles RAR; Homebrew's `7zz` can't). Only JPEG, PNG, WebP and AVIF are picked up.
2. **Dry run** and show the user the result:
   `npm run photos:add -- <files or folders> --dry-run`
   It prints each file's slug, date and size. Dates come from EXIF capture time; if a file has
   none, or the user wants another date, pass `--date YYYY-MM-DD` (applies to every file in
   that run, so run once per date). Files already in D1 (same contents) are skipped.
3. **Upload**: the same command without `--dry-run`. Per photo it uploads the original and a
   600px WebP thumbnail to R2, then inserts the row.
4. **Verify**: `curl -s https://mnpx.vladsolomon.com/api/photos` lists the new slugs, and a new
   thumb URL returns 200.

## Change photos

```sh
npm run photos:edit -- <slug...> --archive            # hide, files kept
npm run photos:edit -- <slug...> --unarchive          # show again
npm run photos:edit -- <slug...> --date YYYY-MM-DD    # re-date
```

To look things up: `npx cf d1 raw $DB --sql "SELECT slug, date, archived FROM photos ORDER BY date DESC"`.
For anything the scripts don't cover, pass values with `--params` (never pasted into the SQL;
D1 allows at most 100 per statement) and run `npm run photos:purge` afterwards.
Order on the site is `date DESC`, then insertion order (`rowid`).

## Remove a photo for good

`npm run photos:remove -- <slug...>` deletes the row and both files. This can't be undone, so
confirm the slugs with the user first. Archiving is the reversible option.

## Notes

- Slugs are random and permanent: they're in `/p/<slug>` URLs and image keys. Don't change them.
- Image keys are never reused, so `/img/*` is cached forever. To replace a photo, remove it and
  add the new file (it gets a new slug).
- Schema changes: add `migrations/000N_*.sql`, apply with `npx cf d1 migrations apply $DB`, and
  update `worker/index.ts` and the scripts. That part needs a commit and `npm run deploy`.
