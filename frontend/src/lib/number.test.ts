import { expect, test } from "vitest";
import { formatNumber, parseNumber } from "./number";

test.each([
  ["", null],
  ["  ", null],
  ["4.99", 4.99],
  [".5", 0.5],
  ["5.", 5],
  ["$1,299.50", 1299.5],
  ["0", 0],
  ["-1", undefined],
  ["1.2.3", undefined],
  ["abc", undefined],
])("parseNumber(%j) is %j", (text, expected) => {
  expect(parseNumber(text)).toBe(expected);
});

test("formatNumber drops trailing zeros", () => {
  expect([120, 119.999, 0.5].map((n) => formatNumber(n))).toEqual(["120", "120", "0.5"]);
});
