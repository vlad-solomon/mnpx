import { useLocation, useOutlet } from "react-router";
import { AnimatePresence } from "motion/react";
import { usePhotos } from "../lib/photos";
import InfiniteGallery from "../components/InfiniteGallery";
import Header from "../components/Header";

export default function Home() {
    const photos = usePhotos();
    const location = useLocation();
    const outlet = useOutlet();

    return (
        <>
            <Header />
            <InfiniteGallery photos={photos} />
            <div
                className="pointer-events-none fixed inset-0"
                style={{
                    background: "radial-gradient(circle, transparent 75%, rgba(0, 0, 0, 0.8) 100%)",
                }}
            />
            <AnimatePresence mode="wait">
                {outlet && (
                    <div key={location.pathname.startsWith("/p/") ? "photo" : location.pathname}>
                        {outlet}
                    </div>
                )}
            </AnimatePresence>
        </>
    );
}
