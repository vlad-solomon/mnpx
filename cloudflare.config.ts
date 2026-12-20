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
            // Only images hit the Worker; everything else is a static asset.
            runWorkerFirst: ["/img/*"],
        },
        env: {
            // Photos and thumbnails. Local dev reads the real bucket so the site shows real photos.
            BUCKET: bindings.r2({ name: "mnpx-photos", dev: { remote: true } }),
        },
        observability: { enabled: true },
    },
});
