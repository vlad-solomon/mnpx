import { Navigate, useParams } from "react-router";
import { AnimatePresence, motion } from "motion/react";
import { usePhotos } from "../lib/PhotosContext";
import Controls from "../components/Controls";

export default function PhotoPage() {
    const { slug } = useParams();
    const { photos } = usePhotos();
    const index = photos.findIndex((p) => p.slug === slug);
    const photo = photos[index];

    if (!photo) return <Navigate to="/" replace />;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: "none" }}
            transition={{ duration: 0.3, ease: "easeOut" }}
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
                    className="overflow-hidden rounded-md border border-white/10 bg-white/10 shadow-lg"
                >
                    <img src={photo.image} alt={photo.slug} className="max-h-[calc(100vh-100px)]" />
                </motion.div>
            </AnimatePresence>
        </motion.div>
    );
}
