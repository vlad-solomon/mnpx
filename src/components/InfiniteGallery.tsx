import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useNavigate } from "react-router";
import type { Photo } from "../../shared/types";
import { isInteractionLocked, lockInteraction } from "../lib/interactionLock";
import { getLayout, layoutTiles, type Point } from "../lib/layout";
import PhotoCard from "./PhotoCard";

/** How far the view eases toward its target each frame (wheel scrolling). */
const EASE = 0.1;
/** Momentum kept each frame after a drag is released. */
const FRICTION = 0.95;
const MIN_VELOCITY = 0.1;
/**
 * Distance (px) from the press point after which a press becomes a drag. Until then the wall
 * doesn't move, so a slightly wobbly tap still opens the photo. Fingers need more slack.
 */
const DRAG_THRESHOLD = { mouse: 5, touch: 12 } as const;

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
    const drag = useRef<{
        start: Point;
        last: Point;
        time: number;
        threshold: number;
        isDragging: boolean;
    } | null>(null);
    const wasDrag = useRef(false);
    /** When the wall first rendered; tiles revealed shortly after get a staggered entrance. */
    const [revealStart] = useState(() => performance.now());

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
            if (isInteractionLocked()) return;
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
        if (isInteractionLocked()) return;
        const point = { x: e.clientX, y: e.clientY };
        drag.current = {
            start: point,
            last: point,
            time: performance.now(),
            threshold: e.pointerType === "mouse" ? DRAG_THRESHOLD.mouse : DRAG_THRESHOLD.touch,
            isDragging: false,
        };
        velocity.current = { x: 0, y: 0 };
        wasDrag.current = false;
    }

    function onPointerMove(e: PointerEvent) {
        const d = drag.current;
        if (!d) return;
        if (!d.isDragging) {
            // Still a tap until the pointer gets far enough from where it went down.
            if (Math.hypot(e.clientX - d.start.x, e.clientY - d.start.y) < d.threshold) return;
            d.isDragging = true;
            wasDrag.current = true;
        }

        const now = performance.now();
        const dx = e.clientX - d.last.x;
        const dy = e.clientY - d.last.y;
        const dt = now - d.time;
        if (dt > 0) velocity.current = { x: (dx / dt) * 16, y: (dy / dt) * 16 };

        target.current = { x: target.current.x + dx, y: target.current.y + dy };
        current.current = target.current;
        d.last = { x: e.clientX, y: e.clientY };
        d.time = now;
    }

    function onPointerUp() {
        drag.current = null;
    }

    function onClick(e: MouseEvent) {
        if (wasDrag.current || isInteractionLocked()) return;
        const slug = (e.target as HTMLElement).closest<HTMLElement>("[data-slug]")?.dataset.slug;
        if (!slug) return;
        lockInteraction();
        navigate(`/p/${slug}`);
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
                <PhotoCard key={tile.id} tile={tile} viewport={viewport} revealStart={revealStart} />
            ))}
        </div>
    );
}
