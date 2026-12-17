import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, Navigate } from "react-router";
import { RouterProvider } from "react-router/dom";
import { PhotosProvider } from "./lib/PhotosContext";
import Home from "./pages/Home";
import PhotoPage from "./pages/PhotoPage";
import "./index.css";

// Entry file, never hot-reloaded as a component module.
// eslint-disable-next-line react-refresh/only-export-components
const AdminPage = lazy(() => import("./admin/AdminPage"));
const toHome = <Navigate to="/" replace />;

const router = createBrowserRouter([
    {
        path: "/",
        element: (
            <PhotosProvider>
                <Home />
            </PhotosProvider>
        ),
        children: [{ path: "p/:slug", element: <PhotoPage />, errorElement: toHome }],
    },
    {
        path: "/admin",
        element: (
            <Suspense>
                <AdminPage />
            </Suspense>
        ),
    },
    { path: "*", element: toHome },
]);

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <RouterProvider router={router} />
    </StrictMode>,
);
