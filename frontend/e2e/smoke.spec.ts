import { expect, test } from "@playwright/test";

test("the app loads and reaches the database", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("status")).toContainText("Connected");
});
