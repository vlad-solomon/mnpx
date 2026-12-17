import { Hono } from "hono";
import { requireAccess } from "./access";
import { toAdminPhoto, type PhotoRow } from "./db";

const DATE = /^\d{4}-\d{2}-\d{2}$/;
const IMAGE_TYPES: Record<string, string> = {
    "image/jpeg": "jpg",
    "image/png": "png",
    "image/webp": "webp",
    "image/avif": "avif",
};

const admin = new Hono<{ Bindings: Env }>();
admin.use("*", requireAccess);

admin.get("/photos", async (c) => {
    const { results } = await c.env.DB.prepare(
        "SELECT * FROM photos ORDER BY date DESC, created_at DESC",
    ).all<PhotoRow>();
    return c.json(results.map(toAdminPhoto));
});

/** Multipart form: image (original), thumb (WebP made in the browser), width, height, date. */
admin.post("/photos", async (c) => {
    const form = await c.req.formData();
    const image = form.get("image");
    const thumb = form.get("thumb");
    const width = Number(form.get("width"));
    const height = Number(form.get("height"));
    const date = String(form.get("date") ?? "");

    if (!(image instanceof File) || !(thumb instanceof File)) {
        return c.json({ error: "image and thumb files are required" }, 400);
    }
    const ext = IMAGE_TYPES[image.type];
    if (!ext) return c.json({ error: `Unsupported image type: ${image.type || "unknown"}` }, 400);
    if (thumb.type !== "image/webp") return c.json({ error: "thumb must be WebP" }, 400);
    if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0) {
        return c.json({ error: "width and height must be positive integers" }, 400);
    }
    if (!DATE.test(date)) return c.json({ error: "date must be YYYY-MM-DD" }, 400);

    const slug = crypto.randomUUID().slice(0, 8);
    // A fresh suffix per upload keeps keys immutable, so /img responses can be cached forever.
    const id = `${slug}-${crypto.randomUUID().slice(0, 8)}`;
    const imageKey = `photos/${id}.${ext}`;
    const thumbKey = `thumbs/${id}.webp`;

    await Promise.all([
        c.env.BUCKET.put(imageKey, image.stream(), { httpMetadata: { contentType: image.type } }),
        c.env.BUCKET.put(thumbKey, thumb.stream(), { httpMetadata: { contentType: "image/webp" } }),
    ]);
    const row = await c.env.DB.prepare(
        `INSERT INTO photos (slug, date, width, height, image_key, thumb_key)
         VALUES (?, ?, ?, ?, ?, ?) RETURNING *`,
    )
        .bind(slug, date, width, height, imageKey, thumbKey)
        .first<PhotoRow>();
    return c.json(toAdminPhoto(row!), 201);
});

admin.patch("/photos/:slug", async (c) => {
    const body = await c.req.json<{ date?: unknown; archived?: unknown }>();
    const sets: string[] = [];
    const values: (string | number)[] = [];

    if (body.date !== undefined) {
        if (typeof body.date !== "string" || !DATE.test(body.date)) {
            return c.json({ error: "date must be YYYY-MM-DD" }, 400);
        }
        sets.push("date = ?");
        values.push(body.date);
    }
    if (body.archived !== undefined) {
        if (typeof body.archived !== "boolean") {
            return c.json({ error: "archived must be a boolean" }, 400);
        }
        sets.push("archived = ?");
        values.push(body.archived ? 1 : 0);
    }
    if (sets.length === 0) return c.json({ error: "Nothing to update" }, 400);

    const row = await c.env.DB.prepare(
        `UPDATE photos SET ${sets.join(", ")} WHERE slug = ? RETURNING *`,
    )
        .bind(...values, c.req.param("slug"))
        .first<PhotoRow>();
    if (!row) return c.json({ error: "Not found" }, 404);
    return c.json(toAdminPhoto(row));
});

admin.delete("/photos/:slug", async (c) => {
    const row = await c.env.DB.prepare("DELETE FROM photos WHERE slug = ? RETURNING *")
        .bind(c.req.param("slug"))
        .first<PhotoRow>();
    if (!row) return c.json({ error: "Not found" }, 404);
    await c.env.BUCKET.delete([row.image_key, row.thumb_key]);
    return c.body(null, 204);
});

export default admin;
