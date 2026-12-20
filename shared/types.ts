/** One entry of data/photos.json. Images live in R2 and are served at /img/<key>. */
export interface Photo {
    /** Stable id used in /p/<slug> URLs. */
    slug: string;
    /** YYYY-MM-DD the photo was taken; newest photos come first. */
    date: string;
    width: number;
    height: number;
    /** URL of the full-size image. */
    image: string;
    /** URL of the 600px-wide WebP grid thumbnail. */
    thumb: string;
    /** Short SHA-256 of the original file, so the same photo isn't added twice. */
    hash: string;
    /** Hidden from the site but kept in R2. */
    archived?: boolean;
}
