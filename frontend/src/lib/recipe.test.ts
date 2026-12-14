import { expect, test } from "vitest";
import type { CostRange } from "./api/types/CostRange";
import type { Settings } from "./api/types/Settings";
import { showCost } from "./recipe";

const settings: Settings = {
  store_id: 1,
  unit_system: "imperial",
  currency: "USD",
  theme: "dark",
  range_cost: "range",
  rounding_tolerance: 0.05,
  cups_from_tbsp: 4,
  exact_digits: 5,
};
const middle: Settings = { ...settings, range_cost: "midpoint" };

test.each<[CostRange, Settings, number, string, string | undefined]>([
  [{ low: 0.6, high: 0.6 }, settings, 1, "$0.60", undefined],
  [{ low: 0.1 + 0.2, high: 0.3 }, settings, 1, "$0.30", undefined],
  [{ low: 2 / 3, high: 2 / 3 }, settings, 1, "$0.67", "$0.66667"],
  [{ low: 2 / 3, high: 2 / 3 }, settings, 3, "$2.00", undefined],
  [{ low: 1, high: 1.375 }, settings, 1, "$1.00–$1.38", "$1.00–$1.375"],
  [{ low: 1, high: 2 }, middle, 1, "$1.50", "$1.00–$2.00"],
])("%j shows its exact cost only when rounded", (cost, using, scale, display, exact) => {
  expect(showCost(cost, using, scale)).toEqual(exact ? { display, exact: [exact] } : { display });
});
