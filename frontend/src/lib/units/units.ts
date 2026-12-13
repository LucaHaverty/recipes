import type { Unit } from "@/lib/api/types/Unit";

export type Kind = "weight" | "volume" | "count";
export type System = "metric" | "imperial";

/** `base` = how many g, ml or items one unit is. Tested against `fixtures/units.json`, like Rust. */
export const units: Record<Unit, { kind: Kind; base: number }> = {
  g: { kind: "weight", base: 1 },
  kg: { kind: "weight", base: 1000 },
  oz: { kind: "weight", base: 28.349523125 },
  lb: { kind: "weight", base: 453.59237 },
  ml: { kind: "volume", base: 1 },
  l: { kind: "volume", base: 1000 },
  tsp: { kind: "volume", base: 5 },
  tbsp: { kind: "volume", base: 15 },
  cup: { kind: "volume", base: 240 },
  each: { kind: "count", base: 1 },
};

export const unitNames = Object.keys(units) as Unit[];

const isUnit = (name: string | null | undefined): name is Unit => name != null && name in units;

/** Anything that is not a known unit, such as "clove" or "can", is something you count. */
export const unitInfo = (name: string | null | undefined) =>
  isUnit(name) ? units[name] : units.each;
