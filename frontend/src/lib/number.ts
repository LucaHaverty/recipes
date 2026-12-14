/** Reads what someone typed: "" is null, "$1,299.50" is 1299.5, and nonsense is undefined. */
export function parseNumber(text: string): number | null | undefined {
  const plain = text.replace(/[$,\s]/g, "");
  if (plain === "") return null;
  return /^(\d+\.?\d*|\.\d+)$/.test(plain) ? Number(plain) : undefined;
}

/** At most `decimals` places, without trailing zeros. */
export const formatNumber = (value: number, decimals = 2) => String(+value.toFixed(decimals));

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
export const formatMoney = (value: number) => money.format(value);

/** With up to `decimals` places instead of whole cents. */
export const formatExactMoney = (value: number, decimals: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: decimals,
  }).format(value);
