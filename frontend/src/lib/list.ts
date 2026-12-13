/** A copy with one item moved to another position. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

/** A copy with one item replaced, or removed when `item` is undefined. */
export const replaced = <T>(list: readonly T[], index: number, item: T | undefined): T[] =>
  list.flatMap((old, i) => (i !== index ? [old] : item === undefined ? [] : [item]));
