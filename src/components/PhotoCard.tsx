import { useState } from "react";
import type { Tile } from "../lib/layout";

export default function PhotoCard({ tile }: { tile: Tile }) {
    const [isLoaded, setIsLoaded] = useState(false);

    return (
        <div
            data-slug={tile.photo.slug}
            className="absolute cursor-pointer overflow-hidden rounded border border-white/10 bg-white/10 shadow-md select-none"
            style={{
                left: tile.x,
                top: tile.y,
                width: tile.width,
                height: tile.height,
                opacity: isLoaded ? 1 : 0,
                transform: isLoaded ? "scale(1)" : "scale(0.95)",
                transition: "opacity 500ms ease-out, transform 500ms ease-out",
            }}
        >
            <img
                src={tile.photo.thumb}
                alt={tile.photo.slug}
                className="pointer-events-none h-full w-full object-cover"
                loading="lazy"
                draggable={false}
                onLoad={() => setIsLoaded(true)}
            />
        </div>
    );
}
