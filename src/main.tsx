import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { PhotosProvider } from "./lib/PhotosContext";
import Home from "./pages/Home";
import PhotoPage from "./pages/PhotoPage";
import "./index.css";

const toHome = <Navigate to="/" replace />;

const router = createBrowserRouter([
    {
        path: "/",
        element: <Home />,
        children: [{ path: "p/:slug", element: <PhotoPage />, errorElement: toHome }],
    },
    { path: "*", element: toHome },
]);

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <PhotosProvider>
            <RouterProvider router={router} />
        </PhotosProvider>
    </StrictMode>,
);
