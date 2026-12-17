import type { AdminPhoto } from "../../shared/types";

const THUMB_WIDTH = 600;

async function request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`/api/admin${path}`, init);
    if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? `${res.status} ${res.statusText}`);
    }
    return (res.status === 204 ? undefined : await res.json()) as T;
}

export const listPhotos = () => request<AdminPhoto[]>("/photos");

export const updatePhoto = (slug: string, changes: { date?: string; archived?: boolean }) =>
    request<AdminPhoto>(`/photos/${slug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(changes),
    });

export const deletePhoto = (slug: string) =>
    request<void>(`/photos/${slug}`, { method: "DELETE" });

/** Reads the image's size and makes the grid thumbnail in the browser, then uploads both. */
export async function uploadPhoto(file: File, date: string): Promise<AdminPhoto> {
    const bitmap = await createImageBitmap(file);
    const { width, height } = bitmap;
    const scale = Math.min(1, THUMB_WIDTH / width);
    const canvas = new OffscreenCanvas(Math.round(width * scale), Math.round(height * scale));
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    bitmap.close();
    const thumb = await canvas.convertToBlob({ type: "image/webp", quality: 0.85 });

    const form = new FormData();
    form.set("image", file);
    form.set("thumb", new File([thumb], "thumb.webp", { type: "image/webp" }));
    form.set("width", String(width));
    form.set("height", String(height));
    form.set("date", date);
    return request<AdminPhoto>("/photos", { method: "POST", body: form });
}
