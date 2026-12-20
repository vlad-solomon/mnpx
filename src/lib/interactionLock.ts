/** How long opening or closing the photo overlay animates (ms). */
export const OVERLAY_DURATION = 300;

let lockedUntil = 0;

/** Freezes gallery and overlay input while the overlay animates in or out. */
export function lockInteraction(ms = OVERLAY_DURATION) {
    lockedUntil = performance.now() + ms;
}

export const isInteractionLocked = () => performance.now() < lockedUntil;
