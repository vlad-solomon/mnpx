import { useEffect } from "react";
import { Link, useNavigate } from "react-router";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { motion } from "motion/react";
import { isInteractionLocked, lockInteraction } from "../lib/interactionLock";

const buttonClass =
    "fixed top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded border border-white/10 bg-white/10 shadow-md";

export default function Controls({ older, newer }: { older?: string; newer?: string }) {
    const navigate = useNavigate();

    useEffect(() => {
        function onKeyDown({ key }: KeyboardEvent) {
            if (key === "ArrowLeft" && older) navigate(`/p/${older}`);
            if (key === "ArrowRight" && newer) navigate(`/p/${newer}`);
            if (key === "Escape" && !isInteractionLocked()) {
                lockInteraction();
                navigate("/");
            }
        }
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [older, newer, navigate]);

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3, delay: 0.3, ease: "easeOut" }}
            className="fixed z-10 hidden lg:block"
        >
            {older && (
                <Link to={`/p/${older}`} className={`${buttonClass} left-5`} aria-label="Older photo">
                    <ChevronLeft className="size-4" />
                </Link>
            )}
            {newer && (
                <Link to={`/p/${newer}`} className={`${buttonClass} right-5`} aria-label="Newer photo">
                    <ChevronRight className="size-4" />
                </Link>
            )}
        </motion.div>
    );
}
