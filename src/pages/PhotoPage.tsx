import { useState } from "react";
import { Navigate, useNavigate, useParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import type { Photo } from "../../shared/types";
import { usePhotos } from "../lib/photos";
import Controls from "../components/Controls";
import { isInteractionLocked, lockInteraction, OVERLAY_DURATION } from "../lib/interactionLock";

export default function PhotoPage() {
    const { slug } = useParams();
    const navigate = useNavigate();
    const photos = usePhotos();
    const index = photos.findIndex((p) => p.slug === slug);
    const photo = photos[index];

    if (!photo) return <Navigate to="/" replace />;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: OVERLAY_DURATION / 1000, ease: "easeOut" }}
            // Clicking the backdrop itself (not the photo or the arrows) closes the overlay.
            onClick={(e) => {
                if (e.target !== e.currentTarget || isInteractionLocked()) return;
                lockInteraction();
                navigate("/");
            }}
            className="fixed inset-0 flex items-center justify-center bg-black/50 px-8 backdrop-blur-lg lg:px-20"
        >
            {/* Photos are sorted newest first: left goes back in time, right forward. */}
            <Controls older={photos[index + 1]?.slug} newer={photos[index - 1]?.slug} />
            <AnimatePresence mode="wait">
                <motion.div
                    key={photo.slug}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2, ease: "easeOut" }}
                >
                    <Frame photo={photo} />
                </motion.div>
            </AnimatePresence>
        </motion.div>
    );
}

/**
 * Sized from the photo's known dimensions, so the frame is full size before the image
 * arrives. Shows the grid thumbnail (usually already cached) until the original loads.
 */
function Frame({ photo }: { photo: Photo }) {
    const [isLoaded, setIsLoaded] = useState(false);
    const ratio = photo.width / photo.height;

    return (
        <div
            className="relative overflow-hidden rounded-md border border-white/10 bg-white/10 shadow-lg"
            style={{
                aspectRatio: `${photo.width} / ${photo.height}`,
                // As wide as the viewport allows, but never taller than it (minus 100px).
                width: `min(calc(100vw - var(--frame-gutter)), calc((100dvh - 100px) * ${ratio}))`,
            }}
        >
            <img
                src={photo.thumb}
                alt=""
                aria-hidden
                className="absolute inset-0 h-full w-full object-cover"
            />
            <img
                src={photo.image}
                alt={photo.slug}
                onLoad={() => setIsLoaded(true)}
                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ease-out"
                style={{ opacity: isLoaded ? 1 : 0 }}
            />
        </div>
    );
}
