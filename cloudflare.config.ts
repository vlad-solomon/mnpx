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
            // Cloudflare Access app "mnpx admin" protects /admin and /api/admin (one-time PIN,
            // allow-listed email only). The Worker re-verifies the Access token against these.
            ACCESS_TEAM_DOMAIN: bindings.text("vladsolomon.cloudflareaccess.com"),
            ACCESS_AUD: bindings.text("437ef281df18ea1f9ad033c8accd148499764c8add85d4bcdeacfee6ec47b6be"),
        },
        observability: { enabled: true },
    },
});
