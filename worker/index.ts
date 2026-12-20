import type { Photo } from "../shared/types";

/**
 * GET /api/photos: visible photos, newest first, from D1. Cached at the edge until purged
 *                  (the photo scripts purge it after every change; see scripts/lib.ts).
 * GET /img/<key>:  originals and thumbnails from R2, cached forever (keys are never reused).
 * Everything else is a static asset (see cloudflare.config.ts).
 */
export default {
    async fetch(request, env, ctx): Promise<Response> {
        const { pathname } = new URL(request.url);
        if (request.method === "GET" && pathname === "/api/photos") return listPhotos(request, env, ctx);
        if (request.method === "GET" && pathname.startsWith("/img/")) {
            return serveImage(request, env, ctx, decodeURIComponent(pathname.slice("/img/".length)));
        }
        return new Response("Not found", { status: 404 });
    },
} satisfies ExportedHandler<Env>;

/** The list only changes when photos are added or edited, and that always purges this URL. */
const EDGE_TTL = 60 * 60 * 24 * 365;
// Browsers revalidate every time (the list is ~4 KB), so a purge reaches visitors immediately.
const BROWSER_CACHE_CONTROL = "public, no-cache";

async function listPhotos(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const cache = caches.default;
    // One cache entry regardless of query string or request headers.
    const key = new Request(new URL("/api/photos", request.url));
    const cached = await cache.match(key);
    if (cached) return withBrowserHeaders(cached, "HIT");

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
    const response = Response.json(photos, {
        headers: { "Cache-Control": `public, max-age=${EDGE_TTL}` },
    });
    ctx.waitUntil(cache.put(key, response.clone()));
    return withBrowserHeaders(response, "MISS");
}

function withBrowserHeaders(response: Response, status: "HIT" | "MISS"): Response {
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", BROWSER_CACHE_CONTROL);
    headers.set("X-Cache", status);
    return new Response(response.body, { headers });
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
