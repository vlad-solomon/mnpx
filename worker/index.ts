import type { Photo } from "../shared/types";

/**
 * GET /api/photos: visible photos, newest first, from D1.
 * GET /img/<key>:  originals and thumbnails from R2, cached forever (keys are never reused).
 * Everything else is a static asset (see cloudflare.config.ts).
 */
export default {
    async fetch(request, env, ctx): Promise<Response> {
        const { pathname } = new URL(request.url);
        if (request.method === "GET" && pathname === "/api/photos") return listPhotos(env);
        if (request.method === "GET" && pathname.startsWith("/img/")) {
            return serveImage(request, env, ctx, decodeURIComponent(pathname.slice("/img/".length)));
        }
        return new Response("Not found", { status: 404 });
    },
} satisfies ExportedHandler<Env>;

async function listPhotos(env: Env): Promise<Response> {
    const { results } = await env.DB.prepare(
        `SELECT slug, width, height, image_key, thumb_key FROM photos
         WHERE archived = 0 ORDER BY date DESC, rowid ASC`,
    ).all<{ slug: string; width: number; height: number; image_key: string; thumb_key: string }>();

    const photos: Photo[] = results.map((row) => ({
        slug: row.slug,
        width: row.width,
        height: row.height,
        image: `/img/${row.image_key}`,
        thumb: `/img/${row.thumb_key}`,
    }));
    return Response.json(photos, { headers: { "Cache-Control": "public, max-age=60" } });
}

async function serveImage(request: Request, env: Env, ctx: ExecutionContext, key: string) {
    const cache = caches.default;
    const cached = await cache.match(request);
    if (cached) return cached;

    const object = await env.BUCKET.get(key);
    if (!object) return new Response("Not found", { status: 404 });

    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("ETag", object.httpEtag);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    const response = new Response(object.body, { headers });
    ctx.waitUntil(cache.put(request, response.clone()));
    return response;
}
