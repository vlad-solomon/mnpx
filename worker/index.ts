/**
 * Serves /img/<key> from R2. Everything else is a static asset (see cloudflare.config.ts).
 * Keys are never reused, so responses are cached forever.
 */
export default {
    async fetch(request, env, ctx): Promise<Response> {
        const url = new URL(request.url);
        if (request.method !== "GET" || !url.pathname.startsWith("/img/")) {
            return new Response("Not found", { status: 404 });
        }

        const cache = caches.default;
        const cached = await cache.match(request);
        if (cached) return cached;

        const object = await env.BUCKET.get(decodeURIComponent(url.pathname.slice("/img/".length)));
        if (!object) return new Response("Not found", { status: 404 });

        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set("ETag", object.httpEtag);
        headers.set("Cache-Control", "public, max-age=31536000, immutable");
        const response = new Response(object.body, { headers });
        ctx.waitUntil(cache.put(request, response.clone()));
        return response;
    },
} satisfies ExportedHandler<Env>;
