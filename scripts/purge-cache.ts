/**
 * Drops the edge-cached photo list. Run after editing the photos table by hand
 * (archiving, re-dating); the add/remove scripts do it themselves.
 *
 *   npm run photos:purge
 */
import { purgeApiCache } from "./lib.ts";

purgeApiCache();
