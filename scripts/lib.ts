import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

export const BUCKET = "mnpx-photos";
export const DATABASE_ID = "4672b4f9-a1d5-43ba-aade-7866b1fb5111";
const ACCOUNT_ID = "dca8b5070cd7c9679a0f332dfb7d8994";
const ZONE = "vladsolomon.com";
const API_URL = "https://mnpx.vladsolomon.com/api/photos";
const ROOT = fileURLToPath(new URL("..", import.meta.url));

/** Runs the project's cf CLI against the personal account and returns stdout. */
export function cf(args: string[]): string {
    return execFileSync(`${ROOT}node_modules/.bin/cf`, args, {
        cwd: ROOT,
        env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID },
        stdio: ["ignore", "pipe", "inherit"],
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
    });
}

/** Runs one SQL statement against the production D1 database and returns its rows as objects. */
export function query<T = Record<string, unknown>>(sql: string, params: (string | number)[] = []): T[] {
    const args = ["d1", "raw", DATABASE_ID, "--sql", sql];
    if (params.length > 0) args.push("--params", ...params.map(String));
    const out = cf(args);
    const [result] = JSON.parse(out.slice(out.indexOf("["))) as {
        results: { columns: string[]; rows: unknown[][] };
        success: boolean;
    }[];
    if (!result?.success) throw new Error(`D1 query failed: ${sql}`);
    const { columns, rows } = result.results;
    return rows.map((row) => Object.fromEntries(columns.map((c, i) => [c, row[i]])) as T);
}

/**
 * Drops the cached photo list everywhere. The Worker caches /api/photos at the edge
 * indefinitely, so every change to the photos table must end with this.
 */
export function purgeApiCache() {
    cf(["cache", "purge", "--zone", ZONE, "--body", JSON.stringify({ files: [API_URL] }), "--force"]);
    console.log("purged the cached photo list");
}
