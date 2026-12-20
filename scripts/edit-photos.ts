/**
 * Archives, unarchives or re-dates photos, then purges the cached photo list.
 *
 *   npm run photos:edit -- <slug...> --archive
 *   npm run photos:edit -- <slug...> --unarchive
 *   npm run photos:edit -- <slug...> --date YYYY-MM-DD
 */
import { parseArgs } from "node:util";
import { purgeApiCache, query } from "./lib.ts";

const { values, positionals: slugs } = parseArgs({
    allowPositionals: true,
    options: {
        archive: { type: "boolean", default: false },
        unarchive: { type: "boolean", default: false },
        date: { type: "string" },
    },
});

const sets: string[] = [];
const params: (string | number)[] = [];
if (values.archive && values.unarchive) throw new Error("Pass --archive or --unarchive, not both");
if (values.archive || values.unarchive) {
    sets.push("archived = ?");
    params.push(values.archive ? 1 : 0);
}
if (values.date !== undefined) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(values.date)) throw new Error("--date must be YYYY-MM-DD");
    sets.push("date = ?");
    params.push(values.date);
}
if (slugs.length === 0 || sets.length === 0) {
    console.error("Usage: npm run photos:edit -- <slug...> (--archive | --unarchive) [--date YYYY-MM-DD]");
    process.exit(1);
}

let changed = 0;
try {
    for (const slug of slugs) {
        const [row] = query<{ slug: string }>(
            `UPDATE photos SET ${sets.join(", ")} WHERE slug = ? RETURNING slug`,
            [...params, slug],
        );
        if (!row) throw new Error(`No photo with slug ${slug}`);
        changed++;
        console.log(`updated ${slug}`);
    }
} finally {
    if (changed > 0) purgeApiCache();
}
