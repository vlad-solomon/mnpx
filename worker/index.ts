import { Hono } from "hono";
import admin from "./admin";
import { ensureSchema, toPhoto, type PhotoRow } from "./db";

const app = new Hono<{ Bindings: Env }>();

app.use("/api/*", async (c, next) => {
    await ensureSchema(c.env);
    await next();
});

app.get("/api/photos", async (c) => {
    const { results } = await c.env.DB.prepare(
        "SELECT * FROM photos WHERE archived = 0 ORDER BY date DESC, created_at DESC",
    ).all<PhotoRow>();
    c.header("Cache-Control", "public, max-age=60");
    return c.json(results.map(toPhoto));
});

app.route("/api/admin", admin);

// Image keys are unique per upload and never rewritten, so responses can be cached forever.
app.get("/img/:key{.+}", async (c) => {
    const cache = caches.default;
    const cached = await cache.match(c.req.raw);
    if (cached) return cached;

    const object = await c.env.BUCKET.get(c.req.param("key"));
    if (!object) return c.notFound();
    const headers = new Headers();
    object.writeHttpMetadata(headers);
    headers.set("ETag", object.httpEtag);
    headers.set("Cache-Control", "public, max-age=31536000, immutable");
    const response = new Response(object.body, { headers });
    c.executionCtx.waitUntil(cache.put(c.req.raw, response.clone()));
    return response;
});

export default app;
