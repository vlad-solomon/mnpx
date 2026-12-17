import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useNavigate } from "react-router";
import type { Photo } from "../../shared/types";
import { getLayout, layoutTiles, type Point } from "../lib/layout";
import PhotoCard from "./PhotoCard";

/** How far the view eases toward its target each frame (wheel scrolling). */
const EASE = 0.1;
/** Momentum kept each frame after a drag is released. */
const FRICTION = 0.95;
const MIN_VELOCITY = 0.1;
/** Pointer travel (px) after which a press counts as a drag, not a click. */
const DRAG_THRESHOLD = 5;

export default function InfiniteGallery({ photos }: { photos: Photo[] }) {
    const containerRef = useRef<HTMLDivElement>(null);
    const navigate = useNavigate();

    const [layout, setLayout] = useState(() => getLayout(window.innerWidth));
    const [viewport, setViewport] = useState(() => ({
        width: window.innerWidth,
        height: window.innerHeight,
    }));
    const [offset, setOffset] = useState<Point>(() => ({ x: layout.gap, y: layout.gap }));

    // Animation state lives in refs so the frame loop never re-subscribes.
    const current = useRef(offset);
    const target = useRef(offset);
    const velocity = useRef<Point>({ x: 0, y: 0 });
    const drag = useRef<{ last: Point; time: number; distance: number } | null>(null);
    const wasDrag = useRef(false);

    useEffect(() => {
        const container = containerRef.current!;
        let frame = 0;

        function tick() {
            const v = velocity.current;
            if (!drag.current && (Math.abs(v.x) > MIN_VELOCITY || Math.abs(v.y) > MIN_VELOCITY)) {
                // Momentum after a drag: move directly, no easing.
                target.current = { x: target.current.x + v.x, y: target.current.y + v.y };
                current.current = target.current;
                velocity.current = { x: v.x * FRICTION, y: v.y * FRICTION };
            } else {
                const c = current.current;
                const t = target.current;
                current.current = { x: c.x + (t.x - c.x) * EASE, y: c.y + (t.y - c.y) * EASE };
            }
            setOffset((prev) =>
                Math.abs(prev.x - current.current.x) < 0.01 &&
                Math.abs(prev.y - current.current.y) < 0.01
                    ? prev
                    : current.current,
            );
            frame = requestAnimationFrame(tick);
        }

        function onWheel(e: WheelEvent) {
            e.preventDefault();
            velocity.current = { x: 0, y: 0 };
            target.current = { x: target.current.x - e.deltaX, y: target.current.y - e.deltaY };
        }

        function onResize() {
            setLayout(getLayout(window.innerWidth));
            setViewport({ width: window.innerWidth, height: window.innerHeight });
        }

        frame = requestAnimationFrame(tick);
        container.addEventListener("wheel", onWheel, { passive: false });
        window.addEventListener("resize", onResize);
        return () => {
            cancelAnimationFrame(frame);
            container.removeEventListener("wheel", onWheel);
            window.removeEventListener("resize", onResize);
        };
    }, []);

    function onPointerDown(e: PointerEvent) {
        drag.current = { last: { x: e.clientX, y: e.clientY }, time: performance.now(), distance: 0 };
        velocity.current = { x: 0, y: 0 };
        wasDrag.current = false;
    }

    function onPointerMove(e: PointerEvent) {
        const d = drag.current;
        if (!d) return;
        const now = performance.now();
        const dx = e.clientX - d.last.x;
        const dy = e.clientY - d.last.y;
        const dt = now - d.time;
        if (dt > 0) velocity.current = { x: (dx / dt) * 16, y: (dy / dt) * 16 };

        target.current = { x: target.current.x + dx, y: target.current.y + dy };
        current.current = target.current;

        d.distance += Math.hypot(dx, dy);
        if (d.distance > DRAG_THRESHOLD) wasDrag.current = true;
        d.last = { x: e.clientX, y: e.clientY };
        d.time = now;
    }

    function onPointerUp() {
        drag.current = null;
    }

    function onClick(e: MouseEvent) {
        if (wasDrag.current) return;
        const slug = (e.target as HTMLElement).closest<HTMLElement>("[data-slug]")?.dataset.slug;
        if (slug) navigate(`/p/${slug}`);
    }

    const tiles = layoutTiles(photos, offset, layout, viewport);

    return (
        <div
            ref={containerRef}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerLeave={onPointerUp}
            onPointerCancel={onPointerUp}
            onClick={onClick}
            className="relative h-full w-full cursor-grab touch-none overflow-hidden select-none active:cursor-grabbing"
        >
            {tiles.map((tile) => (
                <PhotoCard key={tile.id} tile={tile} />
            ))}
        </div>
    );
}
