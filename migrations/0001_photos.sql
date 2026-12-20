-- Photo metadata. The files live in the R2 bucket mnpx-photos.
CREATE TABLE photos (
    slug       TEXT PRIMARY KEY,           -- stable id, used in /p/<slug> and R2 keys
    date       TEXT NOT NULL,              -- YYYY-MM-DD the photo was taken
    width      INTEGER NOT NULL,
    height     INTEGER NOT NULL,
    image_key  TEXT NOT NULL,              -- R2 key of the original
    thumb_key  TEXT NOT NULL,              -- R2 key of the 600px WebP thumbnail
    hash       TEXT NOT NULL UNIQUE,       -- short SHA-256 of the original, prevents duplicates
    archived   INTEGER NOT NULL DEFAULT 0, -- 1 = hidden from the site, files kept
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX photos_by_date ON photos (archived, date DESC);
