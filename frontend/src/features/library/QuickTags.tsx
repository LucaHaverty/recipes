import { memo } from "react";
import { TagToggle } from "@/components/ui/Tag";
import { type Filters, tagState, toggleTag } from "./filters";

type Props = {
  tags: readonly { tag: string; label: string; count: number }[];
  picked: string[];
  excluded: string[];
  onChange: (change: Partial<Filters>) => void;
};

/** The tags are counted again for every letter typed, but mostly come out the same. */
const same = (a: Props, b: Props) =>
  a.picked === b.picked &&
  a.excluded === b.excluded &&
  a.onChange === b.onChange &&
  a.tags.length === b.tags.length &&
  a.tags.every(({ tag, count }, i) => tag === b.tags[i]?.tag && count === b.tags[i].count);

/** One-press tag filters under the search box. */
export const QuickTags = memo(function QuickTags({ tags, picked, excluded, onChange }: Props) {
  if (tags.length === 0) return null;
  const value = { tags: picked, not: excluded };
  return (
    // The padding keeps the scroll box from cutting off focus rings.
    <ul aria-label="Quick tags" className="-m-1 flex gap-2 overflow-x-auto p-1">
      {tags.map(({ tag, label, count }) => (
        <li key={tag} className="shrink-0">
          <TagToggle
            state={tagState(value, tag)}
            count={count}
            onClick={() => {
              onChange(toggleTag(value, tag));
            }}
          >
            {label}
          </TagToggle>
        </li>
      ))}
    </ul>
  );
}, same);
