import { useState } from "react";
import type { Tile } from "../lib/layout";

/** Tiles mounted within this long of the first render take part in the entrance. */
const REVEAL_WINDOW = 1500;
/** How long the entrance sweeps from the top-left corner to the bottom-right one. */
const REVEAL_SPREAD = 700;

interface Props {
    tile: Tile;
    viewport: { width: number; height: number };
    /** performance.now() when the wall first rendered. */
    revealStart: number;
}

export default function PhotoCard({ tile, viewport, revealStart }: Props) {
    // On first load, each tile gets a slot along a diagonal sweep; tiles that appear later
    // (while panning) just fade in as soon as their image loads.
    const [revealAt] = useState(() => {
        if (performance.now() - revealStart > REVEAL_WINDOW) return 0;
        const progress = (tile.x + tile.y) / (viewport.width + viewport.height);
        return revealStart + Math.min(Math.max(progress, 0), 1) * REVEAL_SPREAD;
    });
    // null until the thumbnail loads, then how long to wait before showing it.
    const [delay, setDelay] = useState<number | null>(null);
    const isVisible = delay !== null;

    return (
        <div
            data-slug={tile.photo.slug}
            className="absolute cursor-pointer overflow-hidden rounded border border-white/10 bg-white/10 shadow-md select-none"
            style={{
                left: tile.x,
                top: tile.y,
                width: tile.width,
                height: tile.height,
                opacity: isVisible ? 1 : 0,
                transform: isVisible ? "scale(1)" : "scale(0.97)",
                transition: "opacity 600ms ease-out, transform 600ms ease-out",
                transitionDelay: `${delay ?? 0}ms`,
            }}
        >
            <img
                src={tile.photo.thumb}
                alt={tile.photo.slug}
                className="pointer-events-none h-full w-full object-cover"
                loading="lazy"
                draggable={false}
                onLoad={() => setDelay(Math.max(0, revealAt - performance.now()))}
            />
        </div>
    );
}
