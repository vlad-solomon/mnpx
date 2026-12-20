import { use } from "react";
import type { Photo } from "../../shared/types";

// Fetched once, as soon as the app loads.
const request: Promise<Photo[]> = fetch("/api/photos")
    .then((res) => {
        if (!res.ok) throw new Error(`GET /api/photos failed: ${res.status}`);
        return res.json() as Promise<Photo[]>;
    })
    .catch((error: unknown) => {
        console.error(error);
        return [];
    });

/** Visible photos, newest first. Suspends until loaded; wrap callers in <Suspense>. */
export const usePhotos = () => use(request);
