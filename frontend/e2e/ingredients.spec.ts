import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

const row = (page: Page, name: string) => page.getByRole("row", { name });
const addButton = (page: Page) => page.getByRole("button", { name: "Add", exact: true });
const save = (page: Page) => page.getByRole("button", { name: "Save", exact: true }).click();

// Both projects share one database, so each works on its own ingredients.
const onPhone = () => test.info().project.name === "phone";
const own = (name: string) => `${name} ${test.info().project.name}`;

test("filter to unverified and verify a starter ingredient", async ({ page }) => {
  const name = onPhone() ? "Honey" : "Carrot";
  await page.goto("/ingredients");
  await page.getByRole("radio", { name: "Unverified" }).click();
  await expect(page).toHaveURL(/show=unverified/);
  await page.getByRole("button", { name: `Verify ${name}` }).click();
  await expect(row(page, name)).toBeHidden();

  await page.getByRole("radio", { name: "All" }).click();
  await expect(row(page, name)).toBeVisible();
  await expect(row(page, name)).not.toContainText("Unverified");

  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByRole("button", { name: "Mark unverified" }).click();
  await expect(row(page, name)).toContainText("Unverified");
});

test("add an ingredient with only a name, then price it", async ({ page }) => {
  const name = own("Saffron");
  await page.goto("/ingredients");
  await addButton(page).click();
  await page.getByLabel("Name", { exact: true }).fill(name);
  await save(page);
  await expect(row(page, name)).toContainText("No price");
  await expect(row(page, name)).not.toContainText("Unverified");

  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByLabel("Price ($)").fill("twelve");
  await save(page);
  await expect(page.getByText("Use a number, such as 4.99")).toBeVisible();
  await page.getByLabel("Price ($)").fill("12.5");
  await page.getByLabel("For amount").fill("2");
  await page.getByLabel("Unit", { exact: true }).selectOption("g");
  await save(page);
  await expect(row(page, name)).toContainText("$12.50 for 2 g");
});

test("editing does not verify, but Save & verify does", async ({ page }) => {
  const name = onPhone() ? "Potato" : "Tomato";
  await page.goto(`/ingredients?q=${name}`);
  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await page.getByLabel("1 cup weighs (g)").fill("155");
  await save(page);
  await expect(row(page, name)).toContainText("Unverified");

  await page.getByRole("button", { name: `Edit ${name}` }).click();
  await expect(page.getByLabel("1 cup weighs (g)")).toHaveValue("155");
  await page.getByRole("button", { name: "Save & verify" }).click();
  await expect(row(page, name)).toBeVisible();
  await expect(row(page, name)).not.toContainText("Unverified");
});

test("a taken name is explained and nothing typed is lost", async ({ page }) => {
  await page.goto("/ingredients");
  await addButton(page).click();
  await page.getByLabel("Name", { exact: true }).fill("butter");
  await save(page);
  await expect(page.getByRole("alert")).toHaveText("You already have an ingredient called butter");
  await expect(page.getByLabel("Name", { exact: true })).toHaveValue("butter");
});

test("an unnamed ingredient saves, and deleting takes two taps", async ({ page }) => {
  const category = own("Mystery");
  await page.goto("/ingredients");
  await addButton(page).click();
  await page.getByLabel("Category").fill(category);
  await save(page);
  await page.getByLabel("Search ingredients").fill(category);
  const unnamed = row(page, "Unnamed ingredient");
  await expect(unnamed).toHaveCount(1);

  await page.getByRole("button", { name: "Edit Unnamed ingredient" }).click();
  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Tap again to delete" }).click();
  await expect(page.getByText("Nothing matches")).toBeVisible();
});

test("the screen looks right and is accessible", async ({ page }) => {
  const blank = {
    aliases: null,
    category: null,
    notes: null,
    density_g_per_ml: null,
    each_weight_g: null,
    default_unit_system: null,
    default_unit: null,
    price: null,
    price_per_amount: null,
    price_per_unit: null,
    price_per_base: null,
    verified: true,
    is_liquid: null,
    staple: null,
    created_by: null,
    store_id: 1,
    unavailable: null,
    used_in: 0,
  };
  const dairy = { category: "Dairy and eggs" };
  const json = [
    { ...blank, id: 1, name: null },
    { ...blank, id: 2, name: "All-purpose flour", density_g_per_ml: 0.5, verified: false },
    { ...blank, ...dairy, id: 3, name: "Butter", price: 4.5, price_per_unit: "lb" },
    { ...blank, ...dairy, id: 4, name: "Egg", price: 0.35, price_per_unit: "each" },
    { ...blank, id: 5, name: "Saffron", unavailable: true },
  ];
  await page.route("**/api/ingredients", (route) => route.fulfill({ json }));
  await page.goto("/ingredients");
  await page.getByRole("button", { name: "Edit Butter" }).click();
  await expect(page.getByLabel("Unavailable at Pasadena")).toBeVisible();
  await page.addStyleTag({ content: "nav { position: static !important }" });
  await expect(page).toHaveScreenshot("ingredients.png", { fullPage: true });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
});

test("pricing the unpriced keeps each row in place until done", async ({ page }) => {
  const names = [own("No price one"), own("No price two")];
  for (const name of names) {
    await page.goto("/ingredients");
    await page.getByRole("button", { name: "Add", exact: true }).click();
    await page.getByLabel("Name", { exact: true }).fill(name);
    await save(page);
    await expect(page.getByRole("row", { name })).toBeVisible();
  }
  await page.getByLabel("Search ingredients").fill(own("No price"));
  await page.getByRole("radio", { name: "No price" }).click();
  await page.getByRole("button", { name: "Set prices" }).click();
  const rows = page.getByRole("listitem").filter({ has: page.getByLabel("Price ($)") });
  await expect(rows).toHaveCount(2);
  await rows.first().getByLabel("Unit").selectOption("lb");
  await rows.first().getByLabel("Price ($)").fill("2");
  await rows.first().getByLabel("Price ($)").press("Enter");
  await expect(page.getByRole("heading", { name: /^1 of/ })).toBeVisible();
  await expect(rows.first()).toContainText(names[0] ?? "");
  await expect(rows.first()).toContainText("Saved");
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByRole("row", { name: names[1] })).toBeVisible();
  await expect(page.getByRole("row", { name: names[0] })).toBeHidden();
});

test("a failed load offers a retry", async ({ page }) => {
  await page.route("**/api/ingredients", (route) => route.abort());
  await page.goto("/ingredients");
  // React Query retries for a few seconds before it reports the failure.
  await expect(page.getByRole("alert")).toContainText("Could not load", { timeout: 15_000 });
  await page.unroute("**/api/ingredients");
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(row(page, "Butter")).toBeVisible();
});
