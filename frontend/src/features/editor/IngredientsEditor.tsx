import { Pencil } from "lucide-react";
import { useState } from "react";
import { DragHandle, type DragProps } from "@/components/DragHandle";
import { IngredientRowEditor } from "@/components/IngredientRowEditor";
import { Button } from "@/components/ui/Button";
import { Checkbox } from "@/components/ui/Checkbox";
import { Field, Select } from "@/components/ui/Field";
import { Flag } from "@/components/ui/Flag";
import { Panel } from "@/components/ui/Panel";
import type { Unit } from "@/lib/api/types/Unit";
import { moved, replaced } from "@/lib/list";
import { unitNames } from "@/lib/units/units";
import { addLines, type Draft, type GroupDraft, type LineDraft } from "./draft";
import { findTarget, type Known, suggest } from "@/lib/match";
import { QuickAdd } from "@/components/QuickAdd";
import type { Change } from "./useDraft";

function linkStatus(line: LineDraft, known: readonly Known[]) {
  if (!line.name.trim()) return undefined;
  if (line.plain) return "Plain text, not priced";
  const target = line.target ?? findTarget(line.name, known);
  if (!target) return "New ingredient";
  const name = known.find((k) => k.target.kind === target.kind && k.target.id === target.id)?.name;
  return target.kind === "recipe" ? `Recipe: ${name ?? ""}` : `Linked to ${name ?? "ingredient"}`;
}

/** "1–2 tbsp olive oil, divided", from the boxes as they are. */
function summary(line: LineDraft) {
  const amount = [line.min, line.max].filter(Boolean).join("–");
  const start = [amount, line.unit, line.name || "(no name)"].filter(Boolean).join(" ");
  return [start, line.prep, line.optional && "optional"].filter(Boolean).join(", ");
}

type LineProps = {
  line: LineDraft;
  known: readonly Known[];
  drag: DragProps;
  errors: ReadonlyMap<string, string>;
  onChange: (line: LineDraft | undefined) => void;
};

/** Reads as text until it is tapped. */
function Line({ line, known, drag, errors, onChange }: LineProps) {
  const [open, setOpen] = useState(false);
  const status = linkStatus(line, known);
  const min = errors.get(`min-${line.key}`);
  const max = errors.get(`max-${line.key}`);
  if (!open) {
    return (
      <li className="flex items-start border-t border-line py-0.5 pr-2 first:border-t-0 data-dragging:opacity-50">
        <DragHandle label={line.name || "line"} {...drag} />
        <button
          type="button"
          aria-label={`Edit ${summary(line)}`}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-3 py-2 text-left"
          onClick={() => {
            setOpen(true);
          }}
        >
          <span className="min-w-0 flex-1">
            <span className="wrap-anywhere">{summary(line)}</span>
            {status === "New ingredient" && (
              <span className="block text-sm text-muted">{status}</span>
            )}
            {(min ?? max) !== undefined && <Flag tone="missing">{min ?? max}</Flag>}
          </span>
          <Pencil aria-hidden className="mr-3 size-4 shrink-0 text-muted" />
        </button>
      </li>
    );
  }
  return (
    <IngredientRowEditor
      value={line}
      onChange={(value) => {
        // A different name is no longer the thing that was picked.
        const target = value.name === line.name ? line.target : null;
        onChange({ ...line, ...value, target });
      }}
      onDone={() => {
        setOpen(false);
      }}
      onRemove={() => {
        onChange(undefined);
      }}
      drag={drag}
      suggestions={line.target || line.plain ? [] : suggest(line.name, known)}
      onPick={(picked) => {
        const found = known.find((k) => `${k.target.kind}-${k.target.id}` === picked.key);
        if (found) onChange({ ...line, name: found.name, target: found.target });
      }}
      errors={{ min, max }}
      status={status}
    >
      <Checkbox
        checked={line.optional}
        onChange={(optional) => {
          onChange({ ...line, optional });
        }}
      >
        Optional
      </Checkbox>
      <Checkbox
        checked={line.plain}
        onChange={(plain) => {
          onChange({ ...line, plain, target: null });
        }}
      >
        Plain text
      </Checkbox>
      <Select
        label="Always show in"
        value={line.override}
        onChange={(e) => {
          onChange({ ...line, override: e.target.value as Unit | "" });
        }}
      >
        <option value="">Automatic</option>
        {unitNames.map((unit) => (
          <option key={unit}>{unit}</option>
        ))}
      </Select>
    </IngredientRowEditor>
  );
}

type GroupProps = {
  group: GroupDraft;
  drag: DragProps;
  onChange: (group: GroupDraft | undefined) => void;
};

function Group({ group, drag, onChange }: GroupProps) {
  return (
    <li className="flex items-center gap-1 border-t border-line bg-raised py-1 pr-2 first:border-t-0 data-dragging:opacity-50">
      <DragHandle label={group.label || "heading"} {...drag} />
      <div className="flex-1">
        <Field
          label="Heading"
          hideLabel
          placeholder="Heading, such as For the sauce"
          value={group.label}
          onChange={(e) => {
            onChange({ ...group, label: e.target.value });
          }}
        />
      </div>
      <Button
        variant="ghost"
        onClick={() => {
          onChange(undefined);
        }}
      >
        Remove
      </Button>
    </li>
  );
}

type Props = {
  draft: Draft;
  change: Change;
  known: readonly Known[];
  errors: ReadonlyMap<string, string>;
};

export function IngredientsEditor({ draft: { rows }, change, known, errors }: Props) {
  const onMove = (from: number, to: number) => {
    change((d) => ({ ...d, rows: moved(d.rows, from, to) }));
  };
  return (
    <Panel
      title="Ingredients"
      action={
        <Button
          variant="ghost"
          onClick={() => {
            change((d) => ({
              ...d,
              rows: [...d.rows, { kind: "group", key: d.nextKey, label: "" }],
              nextKey: d.nextKey + 1,
            }));
          }}
        >
          Add heading
        </Button>
      }
    >
      <ul aria-label="Ingredient lines">
        {rows.map((row, index) => {
          const drag = { index, count: rows.length, onMove };
          const onChange = (next: LineDraft | GroupDraft | undefined) => {
            change(
              (d) => ({ ...d, rows: replaced(d.rows, index, next) }),
              next && `row-${row.key}`,
            );
          };
          return row.kind === "group" ? (
            <Group key={row.key} group={row} drag={drag} onChange={onChange} />
          ) : (
            <Line
              key={row.key}
              line={row}
              known={known}
              drag={drag}
              errors={errors}
              onChange={onChange}
            />
          );
        })}
      </ul>
      <QuickAdd
        label="Add ingredients"
        placeholder="1-2 tbsp olive oil, divided"
        help="Press Enter to add, or paste a whole list."
        onAdd={(text) => {
          change((d) => addLines(d, text));
        }}
      />
    </Panel>
  );
}
