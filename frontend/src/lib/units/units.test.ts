import { expect, test } from "vitest";
import fixture from "../../../../fixtures/units.json";
import { units } from "./units";

test("unit factors match the fixture shared with Rust", () => {
  expect(units).toEqual(fixture);
});
