import { describe, expect, test } from "vitest";
import type { Unit } from "@/lib/api/types/Unit";
import { type Amount, type DisplayOptions, type Facts, showAmount } from "./display";
import { unitInfo } from "./units";

const options: DisplayOptions = {
  view: "default",
  system: "imperial",
  tolerance: 0.05,
  cupsFromTbsp: 4,
  digits: 5,
};
const unknown: Facts = {
  density: null,
  eachWeight: null,
  isLiquid: false,
  defaultUnit: null,
  defaultSystem: null,
};
const flour = { ...unknown, density: 0.5 };

type Extra = {
  facts?: Partial<Facts>;
  options?: Partial<DisplayOptions>;
  override?: Unit;
  scale?: number;
};
function show(entered: [number, string] | [number, string, number], extra: Extra = {}) {
  const [min, unit, max] = entered;
  const { kind, base } = unitInfo(unit);
  const amount: Amount = { min: min * base, max: max === undefined ? null : max * base, kind };
  return showAmount(
    amount,
    { enteredUnit: unit, override: extra.override ?? null },
    { ...unknown, ...extra.facts },
    { ...options, ...extra.options },
    extra.scale,
  );
}
const text = (...args: Parameters<typeof show>) => show(...args).display;

describe("imperial volume", () => {
  test.each<[[number, string], string]>([
    [[0.125, "tsp"], "⅛ tsp"],
    [[0.75, "tsp"], "¾ tsp"],
    [[2.5, "tsp"], "2½ tsp"],
    [[3, "tsp"], "1 tbsp"],
    [[4, "tsp"], "4 tsp"],
    [[3, "tbsp"], "3 tbsp"],
    [[4, "tbsp"], "¼ cup"],
    [[5, "tbsp"], "5 tbsp"],
    [[6, "tbsp"], "⅜ cup"],
    [[80, "ml"], "⅓ cup"],
    [[100, "ml"], "6½ tbsp"],
    [[250, "ml"], "1 cup"],
    [[1, "l"], "4⅛ cups"],
    [[0.1, "ml"], "0.02 tsp"],
  ])("%j is %s", (entered, expected) => {
    expect(text(entered)).toBe(expected);
  });

  test("the switch to cups is a setting", () => {
    expect(text([6, "tbsp"], { options: { cupsFromTbsp: 8 } })).toBe("6 tbsp");
  });
  test("a strict tolerance steps down a unit, then falls back to decimals", () => {
    const strict = { options: { tolerance: 0.01 } };
    expect(text([100, "ml"], strict)).toBe("0.42 cup");
    expect(text([75, "ml"], strict)).toBe("5 tbsp");
    expect(text([250, "ml"], strict)).toBe("1.04 cups");
  });
});

describe("imperial weight", () => {
  test.each<[[number, string], string]>([
    [[225, "g"], "8 oz"],
    [[15.5, "oz"], "15½ oz"],
    [[15.8, "oz"], "15¾ oz"],
    [[15.9, "oz"], "1 lb"],
    [[16, "oz"], "1 lb"],
    [[18, "oz"], "1 lb 2 oz"],
    [[500, "g"], "1 lb 1½ oz"],
    [[31.9, "oz"], "2 lb"],
    [[0.3, "oz"], "0.3 oz"],
  ])("%j is %s", (entered, expected) => {
    expect(text(entered)).toBe(expected);
  });
});

describe("metric", () => {
  const metric: Extra = { options: { view: "metric" } };
  test.each<[[number, string], string]>([
    [[1, "lb"], "454 g"],
    [[999, "g"], "999 g"],
    [[1000, "g"], "1 kg"],
    [[1250, "g"], "1.25 kg"],
    [[0.25, "oz"], "7.1 g"],
    [[1, "cup"], "240 ml"],
    [[5, "cup"], "1.2 l"],
  ])("%j is %s", (entered, expected) => {
    expect(text(entered, metric)).toBe(expected);
  });

  test("2 cups of flour are 240 g, but a liquid stays in ml", () => {
    expect(text([2, "cup"], { ...metric, facts: flour })).toBe("240 g");
    expect(text([2, "cup"], { ...metric, facts: { ...flour, isLiquid: true } })).toBe("480 ml");
  });
});

describe("which unit wins", () => {
  test("line, then ingredient unit, then ingredient system, then setting", () => {
    const facts: Facts = { ...flour, defaultUnit: "g", defaultSystem: "metric" };
    expect(text([1, "cup"], { facts, override: "tbsp" })).toBe("16 tbsp");
    expect(text([1, "cup"], { facts })).toBe("120 g");
    expect(text([1, "lb"], { facts: { defaultSystem: "metric" } })).toBe("454 g");
    expect(text([240, "ml"], { facts: { defaultSystem: "auto" } })).toBe("1 cup");
  });
  test("the page toggle overrides all of them", () => {
    const facts: Facts = { ...flour, defaultUnit: "g", defaultSystem: "metric" };
    const imperial: Extra = { facts, override: "ml", options: { view: "imperial" } };
    expect(text([1, "cup"], imperial)).toBe("1 cup");
  });
});

describe("missing facts", () => {
  test("stays in the entered unit and names what to add", () => {
    expect(show([2, "cup"], { override: "g" })).toEqual({ display: "2 cups", missing: "density" });
    const eggs = show([2, "each"], { override: "g" });
    expect(eggs).toEqual({ display: "2", missing: "eachWeight" });
  });
  test("count converts through weight", () => {
    expect(text([2, "each"], { override: "g", facts: { eachWeight: 50 } })).toBe("100 g");
    const egg = { eachWeight: 50, density: 1 };
    expect(text([240, "ml"], { override: "each", facts: egg })).toBe("4¾");
  });
});

describe("ranges", () => {
  test.each<[[number, string, number], Extra, string]>([
    [[1, "tbsp", 2], {}, "1–2 tbsp"],
    [[1, "tbsp", 2], { scale: 2 }, "2–4 tbsp"],
    [[1, "tbsp", 2], { scale: 4 }, "¼–½ cup"],
    [[1, "tsp", 3], {}, "1–3 tsp"],
    [[1, "lb", 1.5], {}, "1–1½ lb"],
    [[1, "lb", 1.5], { options: { view: "metric" } }, "454–680 g"],
    [[2, "clove", 3], {}, "2–3 cloves"],
  ])("%j with %j is %s", (entered, extra, expected) => {
    // 1 tbsp would be ¼ cup's worth only when both ends fit, so ends always share a unit.
    expect(text(entered, extra)).toBe(expected);
  });
});

describe("counts", () => {
  test("labels agree with the number", () => {
    expect(text([1, "clove"])).toBe("1 clove");
    expect(text([1, "clove"], { scale: 2 })).toBe("2 cloves");
    expect(text([6, "leaf"])).toBe("6 leaves");
    expect(text([1, "leaf"], { scale: 0.5 })).toBe("½ leaf");
    expect(text([3, "each"])).toBe("3");
  });
});

describe("exact values", () => {
  test("appear only when the display is rounded or converted", () => {
    expect(show([500, "g"], { options: { view: "metric" } }).exact).toBeUndefined();
    expect(show([0.5, "cup"]).exact).toBeUndefined();
    expect(show([1.125, "lb"], {}).exact).toBeUndefined();
    expect(show([225, "g"]).exact).toEqual(["7.9366 oz", "225 g", "Entered as 225 g"]);
    expect(show([6, "tbsp"]).exact).toEqual(["0.375 cup", "90 ml", "Entered as 6 tbsp"]);
  });
  test("cover both ends of a range and say how it was scaled", () => {
    const { display, exact } = show([1, "cup", 2], { scale: 1.03 });
    expect(display).toBe("1–2 cups");
    expect(exact).toEqual([
      "1.03–2.06 cups",
      "247.2–494.4 ml",
      "Entered as 1–2 cups, scaled ×1.03",
    ]);
  });
  test("round trip to the canonical amount", () => {
    const exact = show([209.8152, "ml"], { options: { digits: 8 } }).exact?.[0];
    expect(Number.parseFloat(exact ?? "") * 240).toBeCloseTo(209.8152, 4);
  });
});
