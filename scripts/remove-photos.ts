/**
 * Removes photos for good: deletes the original and thumbnail from R2 and the entry
 * from data/photos.json. To hide a photo instead, set "archived": true in the JSON.
 *
 *   npm run photos:remove -- <slug...>
 */
import { BUCKET, cf, keyOf, readPhotos, writePhotos } from "./lib.ts";

const slugs = process.argv.slice(2);
if (slugs.length === 0) {
    console.error("Usage: npm run photos:remove -- <slug...>");
    process.exit(1);
}

let photos = await readPhotos();
for (const slug of slugs) {
    const photo = photos.find((p) => p.slug === slug);
    if (!photo) throw new Error(`No photo with slug ${slug}`);
    for (const url of [photo.image, photo.thumb]) {
        cf(["r2", "objects", "delete", keyOf(url), "--bucket-name", BUCKET, "--force"]);
    }
    photos = photos.filter((p) => p !== photo);
    await writePhotos(photos);
    console.log(`removed ${slug}`);
}
console.log("\nCommit data/photos.json and run npm run deploy.");
