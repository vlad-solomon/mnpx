import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import type { Photo } from "../shared/types.ts";

export const BUCKET = "mnpx-photos";
const ACCOUNT_ID = "dca8b5070cd7c9679a0f332dfb7d8994";
const ROOT = fileURLToPath(new URL("..", import.meta.url));
const PHOTOS_JSON = `${ROOT}data/photos.json`;

export async function readPhotos(): Promise<Photo[]> {
    return JSON.parse(await readFile(PHOTOS_JSON, "utf8")) as Photo[];
}

/** Writes the list newest first. The sort is stable, so photos from one day keep their order. */
export async function writePhotos(photos: Photo[]) {
    const sorted = [...photos].sort((a, b) => b.date.localeCompare(a.date));
    await writeFile(PHOTOS_JSON, JSON.stringify(sorted, null, 4) + "\n");
}

/** Runs the project's cf CLI against the personal account. */
export function cf(args: string[]) {
    execFileSync(`${ROOT}node_modules/.bin/cf`, args, {
        cwd: ROOT,
        env: { ...process.env, CLOUDFLARE_ACCOUNT_ID: ACCOUNT_ID },
        stdio: ["ignore", "ignore", "inherit"],
    });
}

/** "/img/photos/abc.jpg" -> "photos/abc.jpg" */
export const keyOf = (url: string) => url.replace(/^\/img\//, "");
