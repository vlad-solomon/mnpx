/** A photo as the public site sees it. */
export interface Photo {
    slug: string;
    /** ISO date (YYYY-MM-DD) the photo was taken. */
    date: string;
    width: number;
    height: number;
    /** URL of the full-size image. */
    image: string;
    /** URL of the grid thumbnail. */
    thumb: string;
}

/** A photo as the admin sees it. */
export interface AdminPhoto extends Photo {
    archived: boolean;
}
