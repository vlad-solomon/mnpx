/**
 * Removes photos for good: deletes the original and thumbnail from R2 and the row from D1.
 * To hide a photo instead, archive it (see README).
 *
 *   npm run photos:remove -- <slug...>
 */
import { BUCKET, cf, query } from "./lib.ts";

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
    console.error("Usage: npm run photos:remove -- <slug...>");
    process.exit(1);
}

for (const slug of slugs) {
    const [photo] = query<{ image_key: string; thumb_key: string }>(
        "SELECT image_key, thumb_key FROM photos WHERE slug = ?",
        [slug],
    );
    if (!photo) throw new Error(`No photo with slug ${slug}`);
    // Delete the row first so the site stops listing it before the files disappear.
    query("DELETE FROM photos WHERE slug = ?", [slug]);
    for (const key of [photo.image_key, photo.thumb_key]) {
        cf(["r2", "objects", "delete", key, "--bucket-name", BUCKET, "--force"]);
    }
    console.log(`removed ${slug}`);
}
