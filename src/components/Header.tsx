import { Link } from "react-router";

export default function Header() {
    return (
        <Link
            to="/"
            className="absolute top-4 left-4 z-10 font-script text-5xl italic drop-shadow-lg"
        >
            mnpx
        </Link>
    );
}
