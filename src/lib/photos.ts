import type { Photo } from "../../shared/types";
import all from "../../data/photos.json";

/** Visible photos, newest first. The list is bundled with the site; data/photos.json is the source of truth. */
export const photos: Photo[] = (all as Photo[]).filter((p) => !p.archived);
