import { expect, type Page, test } from "@playwright/test";

const own = (name: string) => `${name} ${test.info().project.name}`;
const item = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: own(name) });

async function makeRecipe(page: Page, title: string, lines: string) {
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Add ingredients").fill(lines);
  await page.getByLabel("Add ingredients").press("Enter");
  await page.getByLabel("Add steps").fill("Chop\nFry for 5 minutes");
  await page.getByLabel("Add steps").press("Enter");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
}

test("recipes combine on the shopping list, which syncs ticks", async ({ page, context }) => {
  await makeRecipe(page, own("Stew"), `300 g ${own("swede")}\n2 ${own("leek")}`);
  await page.getByRole("radio", { name: "2×" }).click();
  await page.getByRole("button", { name: "Add to shopping list" }).click();
  await page.getByRole("button", { name: "Add 2 items" }).click();
  await page.getByRole("link", { name: "Added, see list" }).click();
  await expect(item(page, "leek")).toContainText(`4 ${own("leek")}`);
  await page.getByLabel("Add to the list").fill(`1 lb ${own("swede")}\n${own("foil")}`);
  await page.getByLabel("Add to the list").press("Enter");
  // 600 g and 1 lb.
  await expect(item(page, "swede")).toContainText("2 lb 5 oz");
  // Tapping the amount explains it, and does not tick it off.
  await item(page, "swede").getByRole("button").click();
  await expect(page.getByRole("tooltip")).toContainText("1053");
  await expect(item(page, "swede").getByRole("checkbox")).not.toBeChecked();
  await page.keyboard.press("Escape");
  await expect(item(page, "swede")).toContainText(`For ${own("Stew")}`);

  const other = await context.newPage();
  await other.goto("/shopping");
  // Ticking moves it to another panel, so the box that was clicked is gone afterwards.
  await item(page, "foil").getByRole("checkbox").click();
  await expect(item(page, "foil").getByRole("checkbox")).toBeChecked();
  await expect(item(other, "foil").getByRole("checkbox")).toBeChecked({ timeout: 10_000 });
});

test("choosing what goes on the list: optional things and staples", async ({ page }) => {
  await makeRecipe(
    page,
    own("Curry"),
    `1 lb ${own("okra")}\n2 ${own("lime")}, optional\n1 tsp ${own("cumin")}\n3 ${own("chard")}`,
  );
  await page.goto("/ingredients");
  await page.getByRole("button", { name: `Edit ${own("cumin")}` }).click();
  await page.getByLabel("Staple, so leave it off").check();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("row", { name: own("cumin") })).toContainText("staple");

  await page.goto("/");
  await page.getByRole("link", { name: own("Curry") }).click();
  const open = page.getByRole("button", { name: "Add to shopping list" });
  await open.click();
  const dialog = page.getByRole("dialog");
  const box = (group: string, name: string) =>
    dialog.getByRole("group", { name: group }).getByRole("checkbox", { name: own(name) });
  await expect(box("Needed", "okra")).toBeChecked();
  await expect(box("Optional", "lime")).not.toBeChecked();
  await expect(box("Staples", "cumin")).not.toBeChecked();
  await box("Optional", "lime").check();
  await dialog.getByRole("button", { name: "Cancel" }).click();

  // Cancelling forgets the ticks.
  await open.click();
  await expect(box("Optional", "lime")).not.toBeChecked();
  await box("Staples", "cumin").check();
  await box("Needed", "chard").uncheck();
  await dialog.getByRole("button", { name: "Add 2 items" }).click();
  await page.getByRole("link", { name: "Added, see list" }).click();
  await expect(item(page, "okra")).toBeVisible();
  await expect(item(page, "cumin")).toBeVisible();
  await expect(item(page, "lime")).toBeHidden();
  await expect(item(page, "chard")).toBeHidden();
});

test("cook mode ticks things off and remembers them", async ({ page }) => {
  await makeRecipe(
    page,
    own("Stir fry"),
    `2 ${own("shallot")}\n1 ${own("chili")}, sliced, optional`,
  );
  await page.getByRole("radio", { name: "3×" }).click();
  await page.getByRole("link", { name: "Cook" }).click();
  await expect(item(page, "shallot")).toContainText(`6 ${own("shallot")}`);
  await expect(item(page, "chili")).toContainText("sliced (optional)");
  await item(page, "shallot").getByRole("checkbox").check();
  await page.getByRole("checkbox", { name: "Step 1 done" }).check();
  await page.reload();
  await expect(page.getByRole("checkbox", { name: "Step 1 done" })).toBeChecked();
  await expect(page.getByRole("checkbox", { name: "Step 2 done" })).not.toBeChecked();
  await page.getByRole("button", { name: "Start 5 min timer" }).click();
  await expect(page.getByRole("region", { name: "Timers" })).toContainText("4:5");
  await page.getByRole("link", { name: "Stop cooking" }).click();
  await expect(page.getByRole("radio", { name: "3×" })).toBeChecked();
});

test("merge a duplicate ingredient and rename a tag", async ({ page }) => {
  await makeRecipe(page, own("Pilaf"), `2 ${own("spring onion")}\n1 ${own("scallion")}`);
  await page.goto("/ingredients");
  await page.getByRole("button", { name: `Edit ${own("spring onion")}` }).click();
  await page.getByLabel("Same as another ingredient?").selectOption(own("scallion"));
  await page.getByRole("button", { name: "Merge into it" }).click();
  await page.getByRole("button", { name: "Merge, cannot be undone" }).click();
  await expect(page.getByRole("row", { name: own("spring onion") })).toBeHidden();
  await page.goto("/");
  await page.getByRole("link", { name: own("Pilaf") }).click();
  await expect(item(page, "scallion")).toHaveCount(2);

  await page.getByRole("link", { name: "Edit recipe" }).click();
  await page.getByLabel("Tags").fill(own("rice"));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("link", { name: own("rice") })).toBeVisible();
  await page.goto("/settings");
  await page.getByLabel(`Rename ${own("rice")}`).fill(own("grains"));
  await page.getByRole("button", { name: "Rename" }).click();
  await expect(page.getByLabel(`Rename ${own("grains")}`)).toBeVisible();
});
