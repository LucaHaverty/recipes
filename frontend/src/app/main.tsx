import "@/styles/tokens.css";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { EditorPage } from "@/features/editor/EditorPage";
import { IngredientsPage } from "@/features/ingredients/IngredientsPage";
import { LibraryPage } from "@/features/library/LibraryPage";
import { RecipePage } from "@/features/recipe/RecipePage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { NotFound } from "./NotFound";
import { Shell } from "./Shell";
import { applySavedTheme } from "./theme";

applySavedTheme();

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
      { index: true, element: <LibraryPage /> },
      { path: "recipes/new", element: <EditorPage /> },
      { path: "recipes/:id", element: <RecipePage /> },
      { path: "recipes/:id/edit", element: <EditorPage /> },
      { path: "ingredients", element: <IngredientsPage /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <NotFound /> },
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
