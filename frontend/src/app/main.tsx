import "@/styles/tokens.css";
import { QueryClientProvider } from "@tanstack/react-query";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { EditorPage } from "@/features/editor/EditorPage";
import { IngredientsPage } from "@/features/ingredients/IngredientsPage";
import { LibraryPage } from "@/features/library/LibraryPage";
import { RecipePage } from "@/features/recipe/RecipePage";
import { CookPage } from "@/features/recipe/CookPage";
import { SettingsPage } from "@/features/settings/SettingsPage";
import { ShoppingPage } from "@/features/shopping/ShoppingPage";
import { Gate } from "./Gate";
import { NotFound } from "./NotFound";
import { client } from "./queryClient";
import { Shell } from "./Shell";
import { applySavedTheme } from "./theme";

applySavedTheme();

const router = createBrowserRouter([
  {
    element: <Gate />,
    children: [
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
          { path: "recipes/:id/cook", element: <CookPage /> },
          { path: "shopping", element: <ShoppingPage /> },
          { path: "ingredients", element: <IngredientsPage /> },
          { path: "settings", element: <SettingsPage /> },
          { path: "*", element: <NotFound /> },
        ],
      },
    ],
  },
]);
const root = document.getElementById("root");
if (!root) throw new Error("index.html has no #root");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={client}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
