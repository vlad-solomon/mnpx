import type { AdminPhoto, Photo } from "../shared/types";

const SCHEMA = [
    `CREATE TABLE IF NOT EXISTS photos (
        slug       TEXT PRIMARY KEY,
        date       TEXT NOT NULL,              -- YYYY-MM-DD the photo was taken
        width      INTEGER NOT NULL,
        height     INTEGER NOT NULL,
        image_key  TEXT NOT NULL,              -- R2 key of the original
        thumb_key  TEXT NOT NULL,              -- R2 key of the grid thumbnail
        archived   INTEGER NOT NULL DEFAULT 0, -- hidden from the site when 1
        created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
    )`,
    `CREATE INDEX IF NOT EXISTS photos_by_date ON photos (archived, date DESC)`,
];

let ready: Promise<unknown> | undefined;

/** Creates the schema once per isolate. One table doesn't warrant a migrations pipeline. */
export function ensureSchema(env: Env): Promise<unknown> {
    ready ??= env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql))).catch((error: unknown) => {
        ready = undefined;
        throw error;
    });
    return ready;
}

export interface PhotoRow {
    slug: string;
    date: string;
    width: number;
    height: number;
    image_key: string;
    thumb_key: string;
    archived: number;
}

export function toPhoto(row: PhotoRow): Photo {
    return {
        slug: row.slug,
        date: row.date,
        width: row.width,
        height: row.height,
        image: `/img/${row.image_key}`,
        thumb: `/img/${row.thumb_key}`,
    };
}

export function toAdminPhoto(row: PhotoRow): AdminPhoto {
    return { ...toPhoto(row), archived: row.archived === 1 };
}
