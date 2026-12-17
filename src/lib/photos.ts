import { createClient } from "@sanity/client";
import { createImageUrlBuilder } from "@sanity/image-url";
import type { Photo } from "../../shared/types";

const client = createClient({
    projectId: import.meta.env.VITE_SANITY_PROJECT_ID,
    dataset: import.meta.env.VITE_SANITY_DATASET,
    apiVersion: import.meta.env.VITE_API_VERSION,
    useCdn: true,
});
const builder = createImageUrlBuilder(client);

interface SanityPhoto {
    slug: { current: string };
    date: string;
    image: {
        asset: {
            _ref: string;
            metadata?: { dimensions: { width: number; height: number } };
        };
    };
}

export async function fetchPhotos(): Promise<Photo[]> {
    const rows = await client.fetch<SanityPhoto[]>(
        `*[_type == 'photo' && archived == false] | order(date desc){
            image{ asset{ _ref, "metadata": @->metadata{ dimensions } } },
            slug{ current },
            date
        }`,
    );
    return rows.map(({ slug, date, image }) => {
        const dims = image.asset.metadata?.dimensions;
        return {
            slug: slug.current,
            date,
            width: dims?.width ?? 2,
            height: dims?.height ?? 3,
            image: builder.image(image.asset._ref).url(),
            thumb: builder.image(image.asset._ref).width(400).url(),
        };
    });
}
