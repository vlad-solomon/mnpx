/**
 * Adds photos to the site: uploads each original and a 600px WebP thumbnail to R2,
 * then records it in data/photos.json. Commit and deploy afterwards.
 *
 *   npm run photos:add -- <files or folders...> [--date YYYY-MM-DD] [--dry-run]
 *
 * The date defaults to the photo's EXIF capture date. Photos already in the list
 * (same file contents) are skipped.
 */
import { createHash, randomUUID } from "node:crypto";
import { mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, extname, join } from "node:path";
import { parseArgs } from "node:util";
import exifReader from "exif-reader";
import sharp from "sharp";
import type { Photo } from "../shared/types.ts";
import { BUCKET, cf, readPhotos, writePhotos } from "./lib.ts";

const TYPES: Record<string, { ext: string; mime: string }> = {
    ".jpg": { ext: "jpg", mime: "image/jpeg" },
    ".jpeg": { ext: "jpg", mime: "image/jpeg" },
    ".png": { ext: "png", mime: "image/png" },
    ".webp": { ext: "webp", mime: "image/webp" },
    ".avif": { ext: "avif", mime: "image/avif" },
};
const THUMB_WIDTH = 600;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { date: { type: "string" }, "dry-run": { type: "boolean", default: false } },
});
const dryRun = values["dry-run"];
if (values.date && !DATE.test(values.date)) throw new Error("--date must be YYYY-MM-DD");
if (positionals.length === 0) {
    console.error("Usage: npm run photos:add -- <files or folders...> [--date YYYY-MM-DD] [--dry-run]");
    process.exit(1);
}

async function collect(path: string): Promise<string[]> {
    if (!(await stat(path)).isDirectory()) return [path];
    const entries = (await readdir(path)).filter((f) => !f.startsWith(".")).sort();
    return (await Promise.all(entries.map((f) => collect(join(path, f))))).flat();
}

const files = (await Promise.all(positionals.map(collect)))
    .flat()
    .filter((f) => extname(f).toLowerCase() in TYPES);
if (files.length === 0) throw new Error("No JPEG, PNG, WebP or AVIF files found");

const photos = await readPhotos();
const known = new Set(photos.map((p) => p.hash));
const tmp = await mkdtemp(join(tmpdir(), "mnpx-"));
const added: Photo[] = [];

try {
    for (const file of files) {
        const original = await readFile(file);
        const hash = createHash("sha256").update(original).digest("hex").slice(0, 16);
        if (known.has(hash)) {
            console.log(`skip   ${basename(file)} (already added)`);
            continue;
        }

        const image = sharp(original);
        const meta = await image.metadata();
        // EXIF orientations 5-8 rotate by 90°, which swaps the displayed width and height.
        const swap = (meta.orientation ?? 1) >= 5;
        const width = swap ? meta.height : meta.width;
        const height = swap ? meta.width : meta.height;

        const taken = meta.exif ? exifReader(meta.exif).Photo?.DateTimeOriginal : undefined;
        const date = values.date ?? taken?.toISOString().slice(0, 10);
        if (!date) throw new Error(`${file}: no EXIF capture date; pass --date YYYY-MM-DD`);

        const { ext, mime } = TYPES[extname(file).toLowerCase()]!;
        const slug = randomUUID().slice(0, 8);
        const photo: Photo = {
            slug,
            date,
            width,
            height,
            image: `/img/photos/${slug}.${ext}`,
            thumb: `/img/thumbs/${slug}.webp`,
            hash,
        };
        console.log(`${dryRun ? "would" : "add  "} ${basename(file)} -> ${slug} ${date} ${width}x${height}`);
        if (dryRun) continue;

        const thumbPath = join(tmp, `${slug}.webp`);
        await writeFile(
            thumbPath,
            await image.rotate().resize({ width: THUMB_WIDTH }).webp({ quality: 85 }).toBuffer(),
        );
        cf(["r2", "objects", "put", `photos/${slug}.${ext}`, "--bucket-name", BUCKET, "--file", file, "--content-type", mime]);
        cf(["r2", "objects", "put", `thumbs/${slug}.webp`, "--bucket-name", BUCKET, "--file", thumbPath, "--content-type", "image/webp"]);

        added.push(photo);
        known.add(hash);
        // Save after every upload so an interrupted run never leaves orphaned files.
        await writePhotos([...photos, ...added]);
    }
} finally {
    await rm(tmp, { recursive: true, force: true });
}

console.log(dryRun ? "\nDry run: nothing uploaded." : `\nAdded ${added.length} photo(s). Commit data/photos.json and run npm run deploy.`);
