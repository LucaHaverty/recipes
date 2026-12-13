import { expect, test } from "@playwright/test";

test("the app loads and reaches the database", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Recipes" })).toBeVisible();
  await expect(page.getByRole("alert")).toBeHidden();
});

test("a wrong address says so", async ({ page }) => {
  await page.goto("/nowhere");
  await expect(page.getByText("There is nothing here")).toBeVisible();
});
