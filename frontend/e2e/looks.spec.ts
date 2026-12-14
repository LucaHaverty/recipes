import AxeBuilder from "@axe-core/playwright";
import { expect, type Page, test } from "@playwright/test";

// Fixed data, so these screenshots only change when the design does.
const cost = {
  total: { low: 6.29, high: 6.48 },
  per_serving: { low: 1.57, high: 1.62 },
  optional: null,
  incomplete: true,
  issues: [
    { tone: "missing", message: "Missing price: Parmesan", ingredient_id: 4, recipe_id: null },
    {
      tone: "unverified",
      message: "Uses unverified data: Olive oil",
      ingredient_id: 3,
      recipe_id: null,
    },
  ],
  active_minutes: 45,
  passive_minutes: 610,
};
const recipe = {
  id: 1,
  title: "Weeknight pizza",
  description: "Thin, crisp and quick once the dough is made.",
  notes: "Freezes well.\n\n- Use a **hot** stone\n- Rest the dough",
  source: "https://www.example.com/pizza",
  rating: 4,
  is_favorite: true,
  servings: 4,
  servings_unit: null,
  yield_qty: null,
  yield_kind: null,
  yield_unit: null,
  density_g_per_ml: null,
  active_minutes: 25,
  passive_minutes: 90,
  tags: ["dinner", "italian"],
  images: [],
  created_at: "2026-01-02T00:00:00Z",
  updated_at: "2026-01-02T00:00:00Z",
  created_by: 2,
  author: "sam",
  cost,
};
const blank = {
  recipe_id: 1,
  ingredient_id: null,
  sub_recipe_id: null,
  free_text: null,
  name: null,
  group_label: null,
  prep_note: null,
  optional: null,
  qty_mode: "exact",
  qty_min: null,
  qty_max: null,
  entered_unit: null,
  display_override: null,
  density_g_per_ml: null,
  each_weight_g: null,
  is_liquid: null,
  default_unit: null,
  default_unit_system: null,
  cost: null,
  issues: [],
  batches: null,
};
const lines = [
  {
    ...blank,
    sub_recipe_id: 2,
    name: "Pizza dough",
    qty_min: 500,
    entered_unit: "g",
    cost: { low: 0.92, high: 0.92 },
    batches: 0.5,
  },
  {
    ...blank,
    ingredient_id: 2,
    name: "Mozzarella",
    prep_note: "torn",
    qty_min: 225,
    entered_unit: "g",
    cost: { low: 3.48, high: 3.48 },
  },
  {
    ...blank,
    ingredient_id: 3,
    name: "Olive oil",
    prep_note: "divided",
    qty_mode: "range",
    qty_min: 15,
    qty_max: 30,
    entered_unit: "tbsp",
    cost: { low: 0.19, high: 0.38 },
    issues: [cost.issues[1]],
  },
  {
    ...blank,
    ingredient_id: 4,
    name: "Parmesan",
    group_label: "To finish",
    prep_note: "finely grated",
    qty_min: 28.35,
    entered_unit: "oz",
    issues: [cost.issues[0]],
  },
  {
    ...blank,
    ingredient_id: 5,
    name: "Flaky salt",
    group_label: "To finish",
    qty_mode: "to_taste",
  },
];
const steps = [
  { text: "Heat the oven to 250 °C with a stone inside.", timer_minutes: 45, is_passive: true },
  { text: "Stretch the dough, then add sauce and cheese.", timer_minutes: null, is_passive: null },
];
const others = [
  {
    ...recipe,
    id: 2,
    title: "Pizza dough",
    tags: ["basics", "cuisine:italian"],
    rating: null,
    is_favorite: false,
    cost: { ...cost, incomplete: false, issues: [] },
  },
  {
    ...recipe,
    id: 3,
    title: null,
    tags: [],
    is_favorite: false,
    cost: {
      ...cost,
      total: { low: 0, high: 0 },
      per_serving: null,
      active_minutes: 0,
      passive_minutes: 0,
    },
  },
];
const summary = (r: object) => ({ ...r, line_names: [], ingredient_ids: [] });

async function check(page: Page, name: string) {
  // Bars that stick to the screen would cover the middle of a full-page screenshot.
  await page.addStyleTag({ content: "nav, footer { position: static !important }" });
  await expect(page).toHaveScreenshot(`${name}.png`, { fullPage: true });
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(extra).toBeLessThanOrEqual(0);
}

test.beforeEach(async ({ page }) => {
  await page.route("**/api/recipes", (route) =>
    route.fulfill({ json: [recipe, ...others].map(summary) }),
  );
  await page.route("**/api/recipes/1", (route) =>
    route.fulfill({ json: { ...recipe, lines, steps, used_in: [{ id: 3, title: null }] } }),
  );
  await page.route("**/api/ingredients", (route) => route.fulfill({ json: [] }));
});

test("library", async ({ page }) => {
  await page.goto("/?tag=dinner&not=basics&any=1");
  await expect(page.getByRole("article")).toHaveCount(1);
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(3);
  await check(page, "library");
});

test("recipe", async ({ page }) => {
  await page.goto("/recipes/1");
  await expect(page.getByLabel("Prices from")).toContainText("Pasadena");
  await check(page, "recipe");
});

test("adding to the shopping list", async ({ page }) => {
  const choice = {
    ids: [0],
    ingredient_id: 2,
    name: "Mozzarella",
    category: "Dairy",
    amounts: [{ kind: "weight", min: 225, max: 225, entered_unit: "g" }],
    recipes: ["Weeknight pizza"],
    checked: false,
    unavailable: false,
    density_g_per_ml: null,
    each_weight_g: null,
    is_liquid: null,
    default_unit: null,
    default_unit_system: null,
    optional: false,
    staple: false,
  };
  await page.route("**/api/shopping/recipes/1?scale=1", (route) =>
    route.fulfill({
      json: [
        choice,
        { ...choice, ingredient_id: 6, name: "Basil", amounts: [], optional: true },
        {
          ...choice,
          ingredient_id: 3,
          name: "Olive oil",
          amounts: [{ kind: "volume", min: 15, max: 30, entered_unit: "tbsp" }],
          staple: true,
        },
      ],
    }),
  );
  await page.goto("/recipes/1");
  await page.getByRole("button", { name: "Add to shopping list" }).click();
  await expect(page.getByRole("button", { name: "Add 1 item" })).toBeVisible();
  await expect(page).toHaveScreenshot("add-to-list.png");
  const { violations } = await new AxeBuilder({ page }).include("[role=dialog]").analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
});

test("editor", async ({ page }) => {
  await page.goto("/recipes/1/edit");
  await page.getByRole("button", { name: /^Edit .*Olive oil/ }).click();
  await check(page, "editor");
});

test("cook mode", async ({ page }) => {
  await page.goto("/recipes/1/cook");
  await page.getByRole("checkbox", { name: "Step 1 done" }).check();
  await check(page, "cook");
});

test("shopping list", async ({ page }) => {
  const item = {
    ids: [1],
    ingredient_id: 1,
    name: "Flour",
    category: "Baking",
    amounts: [{ kind: "weight", min: 1120, max: 1240, entered_unit: "g" }],
    recipes: ["Pizza dough", "Weeknight pizza"],
    checked: false,
    unavailable: false,
    density_g_per_ml: null,
    each_weight_g: null,
    is_liquid: null,
    default_unit: null,
    default_unit_system: null,
  };
  const json = [
    item,
    { ...item, ids: [2], name: "Saffron", category: "Spices", amounts: [], unavailable: true },
    { ...item, ids: [3], name: "Foil", category: null, amounts: [], recipes: [] },
    { ...item, ids: [4], name: "Salt", category: "Baking", amounts: [], checked: true },
  ];
  await page.route("**/api/shopping", (route) => route.fulfill({ json }));
  await page.goto("/shopping");
  await expect(page.getByText("Unavailable at Pasadena")).toBeVisible();
  await expect(page.getByLabel("Shopping at")).toContainText("Pasadena");
  await check(page, "shopping");
});

test("fast changes to search and filters are all kept on a slow device", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("article")).toHaveCount(3);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 20 });
  await page.getByLabel("Search recipes").pressSequentially("pizza dough");
  await expect(page.getByLabel("Search recipes")).toHaveValue("pizza dough");
  await page.evaluate(() => {
    // Two filters in the same instant, before the page has drawn the first.
    const boxes = document.querySelectorAll<HTMLInputElement>("input[type=checkbox]");
    for (const box of boxes) box.click();
  });
  await expect(page).toHaveURL(/q=pizza\+dough&favorite=1&costed=1/);
  // The dough is not a favorite.
  await expect(page.getByText("Nothing matches")).toBeVisible();
});

test("settings", async ({ page }) => {
  await page.route("**/api/stores", (route) =>
    route.fulfill({ json: [{ id: 1, name: "Pasadena" }] }),
  );
  await page.route("**/api/backups", (route) =>
    route.fulfill({ json: { enabled: true, latest: "2026-03-01T08:30:00", failed: true } }),
  );
  await page.route("**/api/tags", (route) =>
    route.fulfill({ json: [{ id: 1, name: "dinner", used_in: 3 }] }),
  );
  await page.goto("/settings");
  await expect(page.getByText("Last backup: March 1, 2026 at 8:30 AM")).toBeVisible();
  await expect(page.getByText("3 recipes")).toBeVisible();
  await expect(page.getByLabel("Rename Pasadena")).toBeVisible();
  await check(page, "settings");
});

test("a standard account sees everything but changes only its own", async ({ page }) => {
  let id = 3;
  await page.route("**/api/session", (route) =>
    route.fulfill({
      json: {
        password_needed: true,
        logged_in: true,
        account: { id, username: "guest", admin: false },
      },
    }),
  );
  await page.goto("/recipes/1");
  await expect(page.getByText("Added by sam")).toBeVisible();
  await expect(page.getByRole("img", { name: "Rated 4 of 5" })).toBeVisible();
  await expect(page.getByText("Uses unverified data: Olive oil")).toBeVisible();
  for (const name of ["Favorite", "4 of 5", "Delete", "Verify"]) {
    await expect(page.getByRole("button", { name })).toBeHidden();
  }
  await expect(page.getByRole("link", { name: "Edit recipe" })).toBeHidden();
  await expect(page.getByLabel("Prices from")).toBeDisabled();
  await check(page, "recipe-of-somebody-else");
  await page.goto("/recipes/1/edit");
  await expect(page.getByText("This is not your recipe")).toBeVisible();
  await page.getByRole("link", { name: "Make your own copy" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Weeknight pizza (copy)");

  const ingredient = {
    ...blank,
    id: 1,
    name: "Olive oil",
    aliases: null,
    category: null,
    notes: null,
    verified: false,
    staple: null,
    store_id: 1,
    price: null,
    price_per_amount: null,
    price_per_unit: null,
    price_per_base: null,
    unavailable: null,
    created_by: 1,
    used_in: 0,
  };
  await page.route("**/api/ingredients", (route) =>
    route.fulfill({ json: [ingredient, { ...ingredient, id: 2, name: "Sumac", created_by: 3 }] }),
  );
  await page.goto("/ingredients?edit=1");
  await page.getByRole("button", { name: "Edit Sumac" }).click();
  await expect(page.getByRole("form", { name: "Edit Sumac" })).toBeVisible();
  for (const name of ["Edit Olive oil", "Save & verify", "Delete", "Verify Olive oil"]) {
    await expect(page.getByRole("button", { name })).toBeHidden();
  }
  await expect(page.getByRole("button", { name: "Set prices" })).toBeHidden();
  await page.goto("/settings");
  await expect(page.getByText("only an admin can change them")).toBeVisible();
  await expect(page.getByLabel("Theme")).toBeHidden();

  // The recipe's own author.
  id = 2;
  await page.goto("/recipes/1");
  await expect(page.getByRole("link", { name: "Edit recipe" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete" })).toBeVisible();
  await expect(page.getByText("Added by sam")).toBeHidden();
});

test("log in when the app has accounts, and again when it has been a while", async ({ page }) => {
  let logged_in = false;
  let sent: unknown;
  await page.route("**/api/session", async (route) => {
    const request = route.request();
    if (request.method() === "GET") {
      const account = logged_in ? { id: 1, username: "cook", admin: true } : null;
      return route.fulfill({ json: { password_needed: true, logged_in, account } });
    }
    sent = request.postDataJSON();
    logged_in = request.method() === "POST" && (sent as { password: string }).password === "right";
    return logged_in || request.method() === "DELETE"
      ? route.fulfill({ status: 204 })
      : route.fulfill({
          status: 422,
          json: { message: "That username and password do not match" },
        });
  });
  await page.goto("/settings");
  await page.getByLabel("Username").fill("cook");
  await page.getByLabel("Password").fill("wrong");
  await page.getByLabel("Password").press("Enter");
  await expect(page.getByText("That username and password do not match")).toBeVisible();
  await expect(page.getByRole("navigation")).toBeHidden();
  await check(page, "login");
  expect(sent).toEqual({ username: "cook", password: "wrong", remember: false });
  await page.getByLabel("Password").fill("right");
  await page.getByLabel("Keep me logged in").check();
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  expect(sent).toEqual({ username: "cook", password: "right", remember: true });
  await expect(page.getByText("cook", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();

  logged_in = true;
  await page.reload();
  await expect(page.getByRole("heading", { level: 1, name: "Settings" })).toBeVisible();
  // The session runs out while the page is open.
  logged_in = false;
  await page.route("**/api/shopping", (route) =>
    route.fulfill({ status: 401, json: { message: "Log in to continue" } }),
  );
  await page.getByRole("link", { name: "Shopping" }).click();
  await expect(page.getByLabel("Password")).toBeVisible();
});
