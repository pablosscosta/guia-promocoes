import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";

import { AppProviders } from "./AppProviders";
import { createQueryClient } from "./queryClient";
import { routes } from "./routes";
import "./styles.css";

const root = document.getElementById("root");
if (root === null) {
  throw new Error("Element #root not found in index.html.");
}

createRoot(root).render(
  <StrictMode>
    <AppProviders client={createQueryClient()}>
      <RouterProvider router={createBrowserRouter(routes)} />
    </AppProviders>
  </StrictMode>,
);
