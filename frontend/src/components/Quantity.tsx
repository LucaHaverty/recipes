import { Hint } from "@/components/ui/Hint";

export type QuantityText = {
  /** Rounded for reading, such as "⅜ cup". */
  display: string;
  /** Shown on hover or tap. Leave out when the display is already exact. */
  exact?: readonly string[];
};

export function Quantity({ display, exact }: QuantityText) {
  if (!exact) return display;
  return <Hint lines={exact}>{display}</Hint>;
}
