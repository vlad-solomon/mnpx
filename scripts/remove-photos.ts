/**
 * Removes photos for good: deletes the original and thumbnail from R2 and the row from D1,
 * then purges the cached photo list. To hide a photo instead:
 * npm run photos:edit -- <slug> --archive
 *
 *   npm run photos:remove -- <slug...>
 */
import { BUCKET, cf, purgeApiCache, query } from "./lib.ts";

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
    console.error("Usage: npm run photos:remove -- <slug...>");
    process.exit(1);
}

let removed = 0;
try {
    for (const slug of slugs) {
        const [photo] = query<{ image_key: string; thumb_key: string }>(
            "SELECT image_key, thumb_key FROM photos WHERE slug = ?",
            [slug],
        );
        if (!photo) throw new Error(`No photo with slug ${slug}`);
        // Delete the row first so the site stops listing it before the files disappear.
        query("DELETE FROM photos WHERE slug = ?", [slug]);
        removed++;
        for (const key of [photo.image_key, photo.thumb_key]) {
            cf(["r2", "objects", "delete", key, "--bucket-name", BUCKET, "--force"]);
        }
        console.log(`removed ${slug}`);
    }
} finally {
    if (removed > 0) purgeApiCache();
}
