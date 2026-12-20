/** A visible photo, as GET /api/photos returns it. */
export interface Photo {
    /** Stable id used in /p/<slug> URLs. */
    slug: string;
    width: number;
    height: number;
    /** URL of the full-size image. */
    image: string;
    /** URL of the 600px-wide WebP grid thumbnail. */
    thumb: string;
}
