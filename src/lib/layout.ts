import type { Photo } from "../../shared/types";

export interface Layout {
    columnWidth: number;
    gap: number;
}

export interface Point {
    x: number;
    y: number;
}

export interface Tile {
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    photo: Photo;
}

const JITTER_RANGE = 30;
const COLUMN_PRIME = 3571;
const JITTER_COL_MULTIPLIER = 17;
const JITTER_ROW_MULTIPLIER = 23;
/** Extra columns/rows computed beyond the viewport so tiles are ready before they scroll in. */
const COLUMN_BUFFER = 4;
const ROW_BUFFER = 16;

export function getLayout(viewportWidth: number): Layout {
    if (viewportWidth < 640) return { columnWidth: 200, gap: 2 };
    if (viewportWidth < 1024) return { columnWidth: 240, gap: 5 };
    return { columnWidth: 280, gap: 10 };
}

/** Modulo that stays positive for negative numbers. */
const mod = (n: number, m: number) => ((n % m) + m) % m;

/**
 * Lays out an endless masonry wall of photos and returns only the tiles that
 * intersect the viewport. Each column cycles through all photos starting at a
 * different, deterministic offset, and each tile gets a small deterministic
 * height jitter so rows don't line up.
 */
export function layoutTiles(
    photos: Photo[],
    offset: Point,
    { columnWidth, gap }: Layout,
    viewport: { width: number; height: number },
): Tile[] {
    const count = photos.length;
    if (count === 0) return [];

    const baseHeights = photos.map((p) => (columnWidth * p.height) / p.width);
    const avgHeight = baseHeights.reduce((sum, h) => sum + h, 0) / count;

    const numColumns = Math.ceil(viewport.width / (columnWidth + gap)) + COLUMN_BUFFER * 2;
    const startCol = Math.floor(-offset.x / (columnWidth + gap)) - COLUMN_BUFFER;
    const rowsPerColumn = Math.ceil(viewport.height / avgHeight) + ROW_BUFFER * 2;

    const tiles: Tile[] = [];

    for (let col = startCol; col < startCol + numColumns; col++) {
        const colOffset = (mod(col, count) + ((Math.abs(col) * COLUMN_PRIME) % count)) % count;
        const photoIndexAt = (row: number) => (mod(row, count) + colOffset) % count;
        const heightAt = (row: number) => {
            const seed = col * JITTER_COL_MULTIPLIER + row * JITTER_ROW_MULTIPLIER;
            return baseHeights[photoIndexAt(row)]! + (seed % JITTER_RANGE) - JITTER_RANGE / 2;
        };

        const visibleStartY = -offset.y - viewport.height * 1.5;
        const startRow = Math.floor(visibleStartY / (avgHeight + gap)) - ROW_BUFFER;

        // Y position of startRow, measured from row 0 at y = 0.
        let y = 0;
        if (startRow >= 0) {
            for (let row = 0; row < startRow; row++) y += heightAt(row) + gap;
        } else {
            for (let row = -1; row >= startRow; row--) y -= heightAt(row) + gap;
        }

        const x = col * (columnWidth + gap) + offset.x;

        for (let row = startRow; row < startRow + rowsPerColumn; row++) {
            const height = heightAt(row);
            const screenY = y + offset.y;

            if (
                x + columnWidth >= -gap &&
                x <= viewport.width + gap &&
                screenY + height >= -gap &&
                screenY <= viewport.height + gap
            ) {
                tiles.push({
                    id: `${col}-${row}`,
                    x,
                    y: screenY,
                    width: columnWidth,
                    height,
                    photo: photos[photoIndexAt(row)]!,
                });
            }

            y += height + gap;
            if (screenY > viewport.height + gap && row > startRow + rowsPerColumn / 2) break;
        }
    }

    return tiles;
}
