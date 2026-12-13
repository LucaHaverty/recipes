import { expect, test } from "@playwright/test";

test("each store has its own prices and availability", async ({ page }) => {
  const other = `Costco ${test.info().project.name}`;
  // The runs share a database, so each needs a price the other did not leave behind.
  const butter = test.info().project.name === "app-wide-phone" ? "4.5" : "5.25";
  const price = (name: string) =>
    page.getByRole("listitem").filter({ has: page.getByRole("heading", { name, exact: true }) });

  await page.goto("/settings");
  await page.getByPlaceholder("Add a store").fill(other);
  await page.getByRole("button", { name: "Add store" }).click();
  await expect(page.getByLabel(`Rename ${other}`)).toBeVisible();

  // Price things at Pasadena, one after another.
  await page.goto("/ingredients");
  const picker = page.getByLabel("Prices from");
  await expect(picker.locator("option:checked")).toHaveText("Pasadena");
  await page.getByRole("button", { name: "Set prices" }).click();
  await price("Butter").getByLabel("Price ($)").fill(butter);
  await price("Butter").getByLabel("Unit").selectOption("lb");
  await price("Carrot").getByLabel("Unavailable at Pasadena").check();
  await expect(price("Butter")).toContainText("Saved");
  await expect(price("Carrot")).toContainText("Saved");

  // The other store starts with nothing set.
  await picker.selectOption(other);
  await expect(price("Carrot").getByLabel(`Unavailable at ${other}`)).not.toBeChecked();
  await expect(price("Butter").getByLabel("Price ($)")).toHaveValue("");
  await price("Butter").getByLabel("Price ($)").fill("3");
  await price("Butter").getByLabel("Unit").selectOption("lb");
  await price("Butter").getByLabel("Price ($)").press("Enter");
  await expect(price("Butter")).toContainText("Saved");

  // Back at Pasadena, its prices and ticks return, in the normal list too.
  await picker.selectOption("Pasadena");
  await expect(price("Butter").getByLabel("Price ($)")).toHaveValue(butter);
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("row", { name: "Butter" })).toContainText(
    `$${Number(butter).toFixed(2)} for 1 lb`,
  );
  await expect(page.getByRole("row", { name: "Carrot" })).toContainText("Unavailable");

  // Leave things as they were.
  await page.getByRole("button", { name: "Set prices" }).click();
  await price("Carrot").getByLabel("Unavailable at Pasadena").uncheck();
  await expect(price("Carrot")).toContainText("Saved");
  await page.goto("/settings");
  const row = page.getByRole("listitem").filter({ has: page.getByLabel(`Rename ${other}`) });
  await row.getByRole("button", { name: "Delete" }).click();
  await row.getByRole("button", { name: "Delete it and its prices" }).click();
  await expect(page.getByLabel(`Rename ${other}`)).toBeHidden();
});

test("the theme setting applies and is remembered", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Theme").selectOption("light");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.getByLabel("Theme").selectOption("dark");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});
