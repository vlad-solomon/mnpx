import { useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router";
import type { AdminPhoto } from "../../shared/types";
import { deletePhoto, listPhotos, updatePhoto, uploadPhoto } from "./api";

const today = () => new Date().toISOString().slice(0, 10);

export default function AdminPage() {
    const [photos, setPhotos] = useState<AdminPhoto[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [status, setStatus] = useState<string | null>(null);

    useEffect(() => {
        listPhotos().then(setPhotos, (e: Error) => setError(e.message));
    }, []);

    async function run<T>(action: () => Promise<T>): Promise<T | undefined> {
        setError(null);
        try {
            return await action();
        } catch (e) {
            setError((e as Error).message);
        }
    }

    async function onUpload(e: FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        const files = data.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
        const date = String(data.get("date"));
        for (const [i, file] of files.entries()) {
            setStatus(`Uploading ${i + 1} of ${files.length}: ${file.name}`);
            const photo = await run(() => uploadPhoto(file, date));
            if (!photo) break;
            setPhotos((prev) => sortPhotos([photo, ...(prev ?? [])]));
        }
        setStatus(null);
        form.reset();
    }

    async function onChange(slug: string, changes: { date?: string; archived?: boolean }) {
        const updated = await run(() => updatePhoto(slug, changes));
        if (updated) {
            setPhotos((prev) => sortPhotos((prev ?? []).map((p) => (p.slug === slug ? updated : p))));
        }
    }

    async function onDelete(slug: string) {
        if (!confirm(`Delete ${slug}? This removes the image for good.`)) return;
        const ok = await run(async () => {
            await deletePhoto(slug);
            return true;
        });
        if (ok) setPhotos((prev) => (prev ?? []).filter((p) => p.slug !== slug));
    }

    return (
        <div className="h-screen overflow-y-auto p-6 select-text">
            <header className="mb-6 flex items-baseline justify-between">
                <h1 className="font-script text-4xl italic">mnpx admin</h1>
                <Link to="/" className="text-sm text-white/60 hover:text-white">
                    View site
                </Link>
            </header>

            <form
                onSubmit={onUpload}
                className="mb-6 flex flex-wrap items-end gap-4 rounded-md border border-white/10 bg-white/5 p-4"
            >
                <label className="flex flex-col gap-1 text-sm">
                    Photos (JPEG, PNG, WebP or AVIF)
                    <input
                        name="files"
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/avif"
                        multiple
                        required
                    />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                    Date taken
                    <input
                        name="date"
                        type="date"
                        defaultValue={today()}
                        required
                        className="rounded border border-white/10 bg-white/10 px-2 py-1 [color-scheme:dark]"
                    />
                </label>
                <button
                    type="submit"
                    disabled={status !== null}
                    className="rounded bg-white px-3 py-1.5 text-sm font-medium text-black disabled:opacity-50"
                >
                    Upload
                </button>
                {status && <p className="text-sm text-white/60">{status}</p>}
            </form>

            {error && (
                <p className="mb-6 rounded-md border border-red-500/40 bg-red-500/10 p-3 text-sm text-red-300">
                    {error}
                </p>
            )}

            {photos === null ? (
                !error && <p className="text-sm text-white/60">Loading…</p>
            ) : photos.length === 0 ? (
                <p className="text-sm text-white/60">No photos yet. Upload some above.</p>
            ) : (
                <>
                    <p className="mb-3 text-sm text-white/60">
                        {photos.length} photos, {photos.filter((p) => p.archived).length} archived
                    </p>
                    <ul className="grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-4">
                        {photos.map((photo) => (
                            <li
                                key={photo.slug}
                                className={`flex flex-col gap-2 rounded-md border border-white/10 bg-white/5 p-2 ${photo.archived ? "opacity-50" : ""}`}
                            >
                                <a href={photo.image} target="_blank" rel="noreferrer">
                                    <img
                                        src={photo.thumb}
                                        alt={photo.slug}
                                        className="aspect-[2/3] w-full rounded object-cover"
                                        loading="lazy"
                                    />
                                </a>
                                <span className="font-mono text-xs text-white/60">{photo.slug}</span>
                                <input
                                    type="date"
                                    defaultValue={photo.date}
                                    onBlur={(e) =>
                                        e.target.value &&
                                        e.target.value !== photo.date &&
                                        onChange(photo.slug, { date: e.target.value })
                                    }
                                    className="rounded border border-white/10 bg-white/10 px-2 py-1 text-sm [color-scheme:dark]"
                                />
                                <div className="flex items-center justify-between text-sm">
                                    <label className="flex items-center gap-2">
                                        <input
                                            type="checkbox"
                                            checked={photo.archived}
                                            onChange={(e) =>
                                                onChange(photo.slug, { archived: e.target.checked })
                                            }
                                        />
                                        Archived
                                    </label>
                                    <button
                                        type="button"
                                        onClick={() => onDelete(photo.slug)}
                                        className="text-red-400 hover:text-red-300"
                                    >
                                        Delete
                                    </button>
                                </div>
                            </li>
                        ))}
                    </ul>
                </>
            )}
        </div>
    );
}

function sortPhotos(photos: AdminPhoto[]) {
    return [...photos].sort((a, b) => b.date.localeCompare(a.date));
}
