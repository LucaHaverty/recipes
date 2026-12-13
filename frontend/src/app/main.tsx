import "@/styles/tokens.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { Home } from "./Home";
import { Shell } from "./Shell";

const router = createBrowserRouter([
  {
    element: <Shell />,
    children: [
      {
        path: "styleguide",
        lazy: async () => ({
          Component: (await import("@/features/styleguide/Styleguide")).Styleguide,
        }),
      },
      { path: "*", element: <Home /> },
    ],
  },
]);
const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={new QueryClient()}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
