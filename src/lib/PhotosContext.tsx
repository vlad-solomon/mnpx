import { createContext, use, useEffect, useState, type ReactNode } from "react";
import type { Photo } from "../../shared/types";
import { fetchPhotos } from "./photos";

interface PhotosState {
    photos: Photo[];
    isLoading: boolean;
}

const PhotosContext = createContext<PhotosState>({ photos: [], isLoading: true });

export function PhotosProvider({ children }: { children: ReactNode }) {
    const [state, setState] = useState<PhotosState>({ photos: [], isLoading: true });

    useEffect(() => {
        fetchPhotos()
            .then((photos) => setState({ photos, isLoading: false }))
            .catch((error: unknown) => {
                console.error("Error fetching photos:", error);
                setState({ photos: [], isLoading: false });
            });
    }, []);

    return <PhotosContext value={state}>{children}</PhotosContext>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const usePhotos = () => use(PhotosContext);
