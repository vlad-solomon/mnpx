import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./worker/index.ts" with { type: "cf-worker" };

export default defineConfig({
    worker: {
        name: "mnpx",
        compatibilityDate: "2026-12-17",
        entrypoint,
        assets: {
            notFoundHandling: "single-page-application",
            // Only API and image routes hit the Worker; everything else is a static asset.
            runWorkerFirst: ["/api/*", "/img/*"],
        },
        env: {
            DB: bindings.d1({ name: "mnpx" }),
            BUCKET: bindings.r2({ name: "mnpx-photos" }),
            // Cloudflare Access protects /admin and /api/admin. Fill in after creating the Access app.
            ACCESS_TEAM_DOMAIN: bindings.text(""),
            ACCESS_AUD: bindings.text(""),
        },
        observability: { enabled: true },
    },
});
