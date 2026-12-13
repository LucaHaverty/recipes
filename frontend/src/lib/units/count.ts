const irregular: Record<string, string> = { leaf: "leaves", loaf: "loaves", half: "halves" };
const singular = new Map(Object.entries(irregular).map(([one, many]) => [many, one]));

/** "cloves" is "clove", so the same thing is always stored one way. */
export function toSingular(word: string) {
  const known = singular.get(word);
  if (known) return known;
  if (/(ch|sh|x|ss)es$/.test(word)) return word.slice(0, -2);
  return /[^s]s$/.test(word) ? word.slice(0, -1) : word;
}

function toPlural(word: string) {
  return irregular[word] ?? (/(ch|sh|x|s)$/.test(word) ? `${word}es` : `${word}s`);
}

/** " cloves" after a number, or nothing for plain counts like "2" eggs. */
export function countLabel(unit: string, size: number) {
  if (unit === "each") return "";
  return ` ${size > 1 ? toPlural(unit) : unit}`;
}
