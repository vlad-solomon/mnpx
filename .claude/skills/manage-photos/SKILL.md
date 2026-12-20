---
name: manage-photos
description: Add, hide or remove photos on the mnpx site. Use when the user has new photos (files, a folder, or an archive in ~/Downloads) or wants a photo hidden or deleted.
---

# Managing mnpx photos

There's no admin or API. The photo list is `data/photos.json` (bundled into the site) and the
files live in the R2 bucket `mnpx-photos`, served at `/img/*`. Changes go live only after a
commit and `npm run deploy`. Work directly on `main`.

`cf` must be signed in (`npx cf auth login`). The scripts target the personal account themselves.

## Add photos

1. **Get the files.** Extract an archive into its own new, empty folder next to it, e.g.
   `mkdir ~/Downloads/<name> && unar -q -o ~/Downloads/<name> -D ~/Downloads/<name>.rar`
   (`unar` handles RAR; Homebrew's `7zz` can't). Only JPEG, PNG, WebP and AVIF are picked up.
2. **Dry run** and show the user the result:
   `npm run photos:add -- <files or folders> --dry-run`
   It prints each file's slug, date and size. Dates come from EXIF capture time; if a file has
   none, or the user wants another date, pass `--date YYYY-MM-DD` (applies to every file in
   that run, so run once per date). Files already in the list (same contents) are skipped.
3. **Upload**: the same command without `--dry-run`. It uploads the original and a 600px WebP
   thumbnail per photo, and saves `data/photos.json` after each one.
4. **Check** with `npm run dev` (it reads the real bucket), or `npm run build` at minimum.
5. **Commit** `data/photos.json` on `main` ("Add N photos from <date>"), push, `npm run deploy`.
6. Verify: `curl -s -o /dev/null -w "%{http_code}" https://mnpx.vladsolomon.com<thumb path>`
   returns 200 for a new photo.

## Hide a photo

Set `"archived": true` on its entry in `data/photos.json`, commit, deploy. The files stay in R2;
remove the flag to bring it back.

## Remove a photo for good

`npm run photos:remove -- <slug...>` deletes both files from R2 and the entry from the JSON.
This can't be undone, so confirm the slugs with the user first. Then commit, push, deploy.

## Notes

- Slugs are random and permanent: they're in `/p/<slug>` URLs and image keys. Don't rename them.
- Image keys are never reused, so `/img/*` is cached forever. To replace a photo, remove it
  and add the new file (it gets a new slug).
- The list is sorted newest first; photos from the same day keep the order they were added in.
