import type { Photo } from "../../shared/types";

export async function fetchPhotos(): Promise<Photo[]> {
    const res = await fetch("/api/photos");
    if (!res.ok) throw new Error(`GET /api/photos failed: ${res.status}`);
    return res.json();
}
