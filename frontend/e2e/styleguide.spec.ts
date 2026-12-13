import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // The saved theme arrives with the settings and would undo the choice made here.
  await page.goto("/styleguide");
  await page.waitForFunction(() => localStorage.getItem("theme") !== null);
  await page.getByRole("heading", { name: "Styleguide" }).waitFor();
});

for (const theme of ["Dark", "Light"]) {
  test(`${theme.toLowerCase()} theme looks right and is accessible`, async ({ page }) => {
    await page.getByRole("radio", { name: theme }).click();
    await expect(page.locator("html")).toHaveCSS("color-scheme", theme.toLowerCase());
    // A sticky nav would cover the middle of a full-page screenshot.
    await page.addStyleTag({ content: "nav { position: static !important }" });
    await expect(page).toHaveScreenshot(`styleguide-${theme.toLowerCase()}.png`, {
      fullPage: true,
    });
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes[0]?.html}`)).toEqual([]);
  });
}

test("nothing scrolls sideways", async ({ page }) => {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra).toBeLessThanOrEqual(0);
});

test("a rounded amount shows its exact value on tap, hover and focus", async ({ page }, {
  project,
}) => {
  const amount = page.getByRole("button", { name: "8 oz" });
  const tip = page.getByRole("tooltip");

  if (project.name === "phone") {
    await amount.tap();
    await expect(tip).toContainText("7.9366 oz");
    await amount.tap();
    await expect(tip).toBeHidden();
    await amount.tap();
    await expect(tip).toBeVisible();
    await page.getByRole("heading", { name: "Styleguide" }).tap();
    await expect(tip).toBeHidden();
  } else {
    await amount.hover();
    await expect(tip).toContainText("Entered as 225 g");
    await expect(page).toHaveScreenshot("exact-value.png", {
      clip: { x: 0, y: 100, width: 640, height: 400 },
    });
    await amount.click();
    await expect(tip).toBeVisible();
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
    await page.getByRole("link", { name: "Tomato sauce" }).focus();
    await page.keyboard.press("Tab");
    await expect(tip).toContainText("7.9366 oz");
    await page.keyboard.press("Escape");
    await expect(tip).toBeHidden();
  }
});
