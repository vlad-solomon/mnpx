import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
    // Personal account (vladsolomon720@gmail.com's Account).
    accountId: "dca8b5070cd7c9679a0f332dfb7d8994",
    worker: {
        name: "mnpx",
        compatibilityDate: "2026-12-17",
        entrypoint,
        domains: ["mnpx.vladsolomon.com"],
        assets: {
            notFoundHandling: "single-page-application",
            // Only the API and images hit the Worker; everything else is a static asset.
            runWorkerFirst: ["/api/*", "/img/*"],
        },
        // Local dev uses the real database and bucket, so it shows the real photos.
        env: {
            // Photo metadata. Schema in migrations/; managed with the cf CLI (see README).
            DB: bindings.d1({
                id: "4672b4f9-a1d5-43ba-aade-7866b1fb5111",
                name: "mnpx",
                dev: { remote: true },
            }),
            // Originals and grid thumbnails.
            BUCKET: bindings.r2({ name: "mnpx-photos", dev: { remote: true } }),
        },
        observability: { enabled: true },
    },
});
