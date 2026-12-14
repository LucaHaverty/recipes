import { expect, type Page, test } from "@playwright/test";

// Both projects share one database, so each works on its own recipes and ingredients.
const own = (name: string) => `${name} ${test.info().project.name}`;
const save = (page: Page) => page.getByRole("button", { name: "Save", exact: true }).click();
const title = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });
const add = async (page: Page, what: "ingredients" | "steps", text: string) => {
  await page.getByLabel(`Add ${what}`).fill(text);
  await page.getByLabel(`Add ${what}`).press("Enter");
};
const line = (page: Page, name: string) =>
  page.getByRole("region", { name: "Ingredients" }).getByRole("listitem").filter({ hasText: name });

test("an untitled recipe with gaps saves without complaint", async ({ page }) => {
  await page.goto("/recipes/new");
  await add(page, "ingredients", own("enigma"));
  await save(page);
  await expect(title(page, "Untitled recipe")).toBeVisible();
  await expect(line(page, own("enigma"))).toBeVisible();
  await expect(page.getByText(`No quantity: ${own("enigma")}`)).toBeVisible();

  await page.getByRole("button", { name: "Delete" }).click();
  await page.getByRole("button", { name: "Delete for good" }).click();
  await expect(title(page, "Recipes")).toBeVisible();
});

test("write, scale, convert and cost a recipe", async ({ page }) => {
  const butter = own("margarine");
  await page.goto("/");
  await page.getByRole("link", { name: "New recipe" }).click();
  await page.getByLabel("Title").fill(own("Shortbread"));
  await page.getByLabel("Servings").fill("4");
  await page.getByLabel("Active minutes").fill("15");
  await page.getByLabel("Passive minutes").fill("45");
  await page.getByLabel("Tags").fill("baking");
  await page.getByLabel("Tags").press("Enter");
  await add(page, "ingredients", `1-2 tbsp ${butter}, softened`);
  await add(page, "ingredients", "6 tbsp sugar");
  await add(page, "ingredients", "2 cups all-purpose flour");
  await add(page, "ingredients", "salt, to taste");
  await add(page, "steps", "1. Mix.\n2. Bake for 25 minutes.");
  await expect(page.getByText("New ingredient")).toHaveCount(1);
  await save(page);

  await expect(title(page, own("Shortbread"))).toBeVisible();
  await expect(page.getByText("15 min active, 1 h total")).toBeVisible();
  await expect(line(page, butter)).toContainText("1–2 tbsp");
  await expect(line(page, "sugar")).toContainText("⅜ cup");
  await expect(line(page, "Salt")).toContainText("To taste");

  // Nothing has a price here, so the problems are folded away.
  await expect(page.getByText("No cost yet")).toBeVisible();

  await page.getByRole("radio", { name: "2×" }).click();
  await expect(line(page, butter)).toContainText("2–4 tbsp");
  await expect(page.getByLabel("Servings")).toHaveValue("8");
  await page.getByLabel("Servings").fill("6");
  await expect(line(page, "flour")).toContainText("3 cups");
  await page.reload();
  await expect(line(page, "flour")).toContainText("3 cups");
  await page.getByRole("radio", { name: "Metric" }).click();
  await expect(line(page, "flour")).toContainText("360 g");
  await page.getByRole("radio", { name: "1×" }).click();
  await expect(line(page, "flour")).toContainText("240 g");

  // The exact value is one tap away.
  await line(page, "flour").getByRole("button", { name: "240 g" }).click();
  await expect(page.getByRole("tooltip")).toContainText("Entered as 2 cups");
});

test("a sub-recipe links, expands, scales and rolls up its cost", async ({ page }) => {
  const flour = own("bread flour");
  await page.goto("/ingredients");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill(flour);
  await page.getByLabel("Price ($)").fill("2");
  await page.getByLabel("Unit", { exact: true }).selectOption("kg");
  await save(page);
  await expect(page.getByRole("row", { name: flour })).toContainText("$2.00 for 1 kg");

  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Dough"));
  await add(page, "ingredients", `600 g ${flour}`);
  await page.getByLabel("One batch makes").fill("1");
  await page.getByLabel("Batch unit").fill("kg");
  await save(page);
  await expect(title(page, own("Dough"))).toBeVisible();

  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Pizza"));
  await page.getByLabel("Servings").fill("2");
  await add(page, "ingredients", `500 g ${own("Dough")}`);
  await save(page);
  await expect(title(page, own("Pizza"))).toBeVisible();
  await expect(page.getByText("$0.60", { exact: true })).toHaveCount(2);
  await expect(page.getByText("$0.30 per serving")).toBeVisible();

  await page.getByRole("button", { name: "Show ingredients of" }).click();
  await page.getByRole("radio", { name: "Metric" }).click();
  await expect(line(page, flour).last()).toContainText("300 g");
  await page.getByRole("radio", { name: "2×" }).click();
  await expect(line(page, flour).last()).toContainText("600 g");
  await expect(page.getByText("$1.20", { exact: true }).first()).toBeVisible();

  await line(page, own("Dough"))
    .getByRole("link", { name: own("Dough") })
    .click();
  await expect(page.getByRole("heading", { name: "Used in 1 recipe" })).toBeVisible();
  await page.getByRole("link", { name: "Edit recipe" }).click();
  await add(page, "ingredients", `1 ${own("Pizza")}`);
  await save(page);
  await expect(page.getByRole("alert")).toContainText("already uses this recipe");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "Discard changes" }).click();
  await expect(title(page, own("Dough"))).toBeVisible();
});

test("verify an ingredient from the recipe that uses it", async ({ page }) => {
  const plum = own("Plum");
  await page.goto("/ingredients");
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await page.getByLabel("Name", { exact: true }).fill(plum);
  await page.getByLabel("Price ($)").fill("2");
  await page.getByLabel("For amount").fill("3");
  await page.getByLabel("Unit", { exact: true }).selectOption("each");
  await save(page);
  await page.getByRole("button", { name: `Edit ${plum}` }).click();
  await page.getByRole("button", { name: "Mark unverified" }).click();
  await expect(page.getByRole("button", { name: `Verify ${plum}` })).toBeVisible();

  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Plum tart"));
  await add(page, "ingredients", `4 ${plum}`);
  await save(page);
  const issue = page.getByRole("link", { name: `Uses unverified data: ${plum}` });
  await expect(issue).toBeVisible();
  await page.getByRole("button", { name: "Verify" }).click();
  await expect(issue).toBeHidden();

  // $2.67 is rounded, so the rest is one tap away.
  await page.getByRole("region", { name: "Cost" }).getByRole("button", { name: "$2.67" }).click();
  await expect(page.getByRole("tooltip")).toHaveText("$2.66667");
});

test("editing: rows, undo, reorder and a draft that survives", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Salad"));
  await add(page, "ingredients", "2 tomatoes");
  await add(page, "ingredients", "1 onion");
  const rows = page.getByRole("list", { name: "Ingredient lines" }).getByRole("listitem");

  await page.getByRole("button", { name: "Edit 1 onion" }).click();
  await page.getByPlaceholder("Amount").fill("to taste");
  await page.getByPlaceholder("Ingredient or recipe").fill("olive");
  await page.getByRole("option", { name: "Olive oil" }).click();
  await expect(page.getByText("Linked to Olive oil")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(rows.nth(1)).toContainText("to taste Olive oil");

  await page.getByRole("button", { name: "Move Olive oil" }).focus();
  await page.keyboard.press("ArrowUp");
  await expect(rows.nth(0)).toContainText("Olive oil");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(rows.nth(1)).toContainText("Olive oil");

  // Drag the second row above the first.
  const handle = await page.getByRole("button", { name: "Move Olive oil" }).boundingBox();
  const target = await rows.nth(0).boundingBox();
  if (!handle || !target) throw new Error("rows are not on screen");
  await page.mouse.move(handle.x + 20, handle.y + 20);
  await page.mouse.down();
  await page.mouse.move(handle.x + 20, target.y + 5, { steps: 5 });
  await page.mouse.up();
  await expect(rows.nth(0)).toContainText("Olive oil");

  await page.goto("/ingredients");
  await page.goto("/recipes/new");
  await expect(page.getByText("Picked up where you left off")).toBeVisible();
  await expect(page.getByLabel("Title")).toHaveValue(own("Salad"));
  await expect(rows.nth(0)).toContainText("Olive oil");
  await save(page);
  await expect(title(page, own("Salad"))).toBeVisible();
  await page.goto("/recipes/new");
  await expect(page.getByLabel("Title")).toHaveValue("");
});

test("undoing every change leaves no draft behind", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill("A mistake");
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("");
  await page.reload();
  await expect(page.getByLabel("Title")).toHaveValue("");
  await expect(page.getByText("Picked up where you left off")).toBeHidden();
});

test("a finger drags a row past others without scrolling the page", async ({ page }) => {
  test.skip(test.info().project.name !== "phone", "needs a touch screen");
  await page.goto("/recipes/new");
  for (const name of ["one", "two", "three", "four"]) await add(page, "ingredients", `1 ${name}`);
  const rows = page.getByRole("list", { name: "Ingredient lines" }).getByRole("listitem");
  const handle = page.getByRole("button", { name: "Move four" });
  await handle.scrollIntoViewIfNeeded();
  const from = await handle.boundingBox();
  const to = await rows.first().boundingBox();
  if (!from || !to) throw new Error("rows are not on screen");
  const scrolled = await page.evaluate(() => scrollY);

  const finger = await page.context().newCDPSession(page);
  const x = from.x + 20;
  const start = from.y + 20;
  const end = to.y + 5;
  await finger.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x, y: start }],
  });
  for (let step = 1; step <= 12; step++) {
    const y = start + ((end - start) * step) / 12;
    await finger.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y }] });
  }
  await finger.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });

  await expect(rows.first()).toContainText("four");
  await expect(rows.nth(3)).toContainText("three");
  expect(await page.evaluate(() => scrollY)).toBe(scrolled);
  await expect(page.locator("[data-dragging]")).toHaveCount(0);
});

test("photos upload, show and become the cover", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Photo"));
  const photo = await page.screenshot();
  await page.getByLabel("Add photos").setInputFiles({
    name: "photo.png",
    mimeType: "image/png",
    buffer: photo,
  });
  await page.getByPlaceholder("Caption").fill("Fresh from the oven");
  await save(page);
  await expect(page.getByRole("img", { name: "Fresh from the oven" })).toBeVisible();
});

test("find recipes by text, tags and ingredient", async ({ page }) => {
  for (const [name, tag, uses] of [
    [own("Minestrone"), "soup", "celery"],
    [own("Ramen"), "soup", "noodles"],
  ] as const) {
    await page.goto("/recipes/new");
    await page.getByLabel("Title").fill(name);
    await page.getByLabel("Tags").fill(`${tag}, ${own("find")}`);
    await add(page, "ingredients", `2 ${uses}`);
    await save(page);
    await expect(title(page, name)).toBeVisible();
  }
  const card = (name: string) => page.getByRole("article").filter({ hasText: own(name) });
  await page.goto("/");
  await page.getByLabel("Search recipes").fill(`celery ${own("find")}`);
  await expect(card("Minestrone")).toBeVisible();
  await expect(card("Ramen")).toBeHidden();

  const quick = page.getByRole("list", { name: "Quick tags" });
  await page.getByLabel("Search recipes").fill(own("find"));
  await expect(quick.getByRole("button").first()).toContainText(own("find"));
  await quick.getByRole("button", { name: own("find") }).click();
  await page.getByLabel("Search recipes").fill("");
  await expect(page.getByRole("status")).toContainText(/^2 of/);
  await quick.getByRole("button", { name: own("find") }).click();
  await expect(page.getByRole("status")).not.toContainText(/^2 of/);

  const phone = test.info().project.name === "phone";
  if (phone) await page.getByRole("button", { name: "Filters" }).click();
  await page
    .getByRole("group", { name: "Tags" })
    .getByRole("button", { name: own("find") })
    .click();
  const uses = page.getByRole("combobox", { name: "Uses ingredient" });
  await uses.selectOption("celery");
  await uses.selectOption("noodles");
  await expect(page.getByRole("button", { name: "Show 0" })).toHaveCount(phone ? 1 : 0);
  await expect(page.getByText("Nothing matches")).toBeVisible();
  await page.getByRole("button", { name: "Remove celery" }).click();
  if (phone) await page.getByRole("button", { name: "Show 1" }).click();
  await expect(card("Ramen")).toBeVisible();
  await expect(card("Minestrone")).toBeHidden();
  await page.reload();
  await expect(card("Ramen")).toBeVisible();
  await expect(page.getByRole("status")).toContainText(/^1 of/);
});

test("rate, favorite and start a timer", async ({ page }) => {
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Tea"));
  await add(page, "steps", "Steep for 3 minutes");
  await save(page);
  await page.getByRole("button", { name: "4 of 5" }).click();
  await page.getByRole("button", { name: "Favorite" }).click();
  await expect(page.getByRole("button", { name: "Favorite" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Start 3 min timer" }).click();
  const timers = page.getByRole("region", { name: "Timers" });
  await expect(timers).toContainText("2:5");
  await page.reload();
  await expect(timers).toContainText("2:5");
  await expect(page.getByRole("button", { name: "4 of 5" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await timers.getByRole("button", { name: "Stop" }).click();
  await expect(timers).toBeHidden();
});

test("a timer can still ring after the page reloads", async ({ page }) => {
  await page.addInitScript(() => {
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor() {
        super();
        document.documentElement.dataset.sound = "ready";
      }
    };
  });
  await page.goto("/recipes/new");
  await page.getByLabel("Title").fill(own("Rice"));
  await add(page, "steps", "Steam for 12 minutes");
  await save(page);
  await page.getByRole("button", { name: "Start 12 min timer" }).click();
  const ready = page.locator("html[data-sound=ready]");
  await expect(ready).toHaveCount(1);
  await page.reload();
  await expect(page.getByRole("region", { name: "Timers" })).toBeVisible();
  await expect(ready).toHaveCount(0);
  // Browsers allow sound only after a tap, and any tap will do.
  await title(page, own("Rice")).click();
  await expect(ready).toHaveCount(1);
});

test("import from a link, check it, then save", async ({ page }) => {
  const title = own("Imported soup");
  let fail = true;
  await page.route("**/api/import", (route) =>
    fail
      ? route.fulfill({ status: 422, json: { message: "That page could not be opened" } })
      : route.fulfill({
          json: {
            title,
            description: null,
            servings: 4,
            servings_unit: null,
            active_minutes: 15,
            passive_minutes: null,
            tags: [],
            lines: [`0.33333334 cup ${own("stock")}`, "1/2 tsp salt, plus more to taste"],
            steps: ["1. Simmer for 20 minutes.", "Serve."],
            image: null,
          },
        }),
  );
  await page.goto("/recipes/new");
  await page.getByLabel("Recipe link").fill("example.com/soup");
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.getByText("That page could not be opened")).toBeVisible();
  fail = false;
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.getByLabel("Title")).toHaveValue(title);
  await expect(page.getByLabel("Source")).toHaveValue("https://example.com/soup");
  await expect(page.getByLabel("Recipe link")).toBeHidden();
  await expect(page.getByRole("button", { name: `Edit 1/3 cup ${own("stock")}` })).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect(page.getByRole("button", { name: "Start 20 min timer" })).toBeVisible();
});
