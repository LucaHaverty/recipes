import { useState } from "react";
import { ErrorText } from "@/components/ErrorText";
import { ShoppingAmounts } from "@/components/ShoppingAmounts";
import { Button, LinkButton } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Sheet } from "@/components/ui/Sheet";
import { Skeleton } from "@/components/ui/Skeleton";
import { useShoppingChoices, useShopRecipe } from "@/lib/api/shopping";
import type { ShoppingChoice } from "@/lib/api/types/ShoppingChoice";

const key = (choice: ShoppingChoice) =>
  `${choice.ingredient_id ?? choice.name ?? ""}-${String(choice.optional)}`;

const sections = [
  { title: "Needed", has: (c: ShoppingChoice) => !c.staple && !c.optional },
  { title: "Optional", has: (c: ShoppingChoice) => !c.staple && c.optional },
  { title: "Staples you may have already", has: (c: ShoppingChoice) => c.staple },
];

/** Puts the ingredients at the scale on screen on the shopping list, after a look at which. */
export function AddToList({ id, scale }: { id: number; scale: number }) {
  const [open, setOpen] = useState(false);
  // Only what was changed: needed things start ticked, optional things and staples do not.
  const [changed, setChanged] = useState<ReadonlyMap<string, boolean>>(new Map());
  const { data: choices, error } = useShoppingChoices({ id, scale }, open);
  const add = useShopRecipe();
  const picked = (c: ShoppingChoice) => changed.get(key(c)) ?? !(c.staple || c.optional);
  const count = choices?.filter(picked).length ?? 0;

  return (
    <span className="flex items-center print:hidden">
      {add.isSuccess && !open && (
        <LinkButton to="/shopping" variant="ghost">
          Added, see list
        </LinkButton>
      )}
      <Sheet
        title="Add to list"
        open={open}
        onOpenChange={(next) => {
          if (next) {
            setChanged(new Map());
            add.reset();
          }
          setOpen(next);
        }}
        trigger={
          // Stays mounted, so closing can hand the focus back to it.
          <Button variant="ghost" hidden={add.isSuccess}>
            Add to shopping list
          </Button>
        }
        action={
          <Button
            variant="primary"
            busy={add.isPending}
            disabled={count === 0}
            onClick={() => {
              const leave_out = (choices ?? [])
                .filter((c) => !picked(c))
                .map(({ ingredient_id, name, optional }) => ({ ingredient_id, name, optional }));
              add.mutate(
                { id, scale, leave_out },
                {
                  onSuccess: () => {
                    setOpen(false);
                  },
                },
              );
            }}
          >
            Add {count === 1 ? "1 item" : `${count} items`}
          </Button>
        }
      >
        <div className="flex flex-col gap-4 p-4">
          <ErrorText error={add.error ?? error} />
          {!choices && !error && <Skeleton width="half" />}
          {sections.map(({ title, has }) => {
            const members = choices?.filter(has) ?? [];
            if (members.length === 0) return null;
            return (
              <div key={title} role="group" aria-label={title}>
                <h3 className="text-sm text-muted">{title}</h3>
                {members.map((choice) => (
                  <Checkbox
                    key={key(choice)}
                    checked={picked(choice)}
                    onChange={(checked) => {
                      setChanged(new Map(changed).set(key(choice), checked));
                    }}
                  >
                    <span>
                      <ShoppingAmounts item={choice} />
                      {choice.name ?? "Unnamed ingredient"}
                    </span>
                  </Checkbox>
                ))}
              </div>
            );
          })}
        </div>
      </Sheet>
    </span>
  );
}
