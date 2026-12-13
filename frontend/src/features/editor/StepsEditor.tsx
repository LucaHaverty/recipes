import { DragHandle } from "@/components/DragHandle";
import { Button } from "@/components/ui/Button";
import { Field, TextArea } from "@/components/ui/Field";
import { Panel } from "@/components/ui/Panel";
import { moved, replaced } from "@/lib/list";
import { addSteps, type Draft, type StepDraft } from "./draft";
import { QuickAdd } from "@/components/QuickAdd";
import type { Change } from "./useDraft";

type Props = {
  draft: Draft;
  change: Change;
  errors: ReadonlyMap<string, string>;
};

export function StepsEditor({ draft: { steps }, change, errors }: Props) {
  const set = (index: number, step: StepDraft | undefined) => {
    change((d) => ({ ...d, steps: replaced(d.steps, index, step) }), step && `step-${step.key}`);
  };
  return (
    <Panel title="Steps">
      <ol aria-label="Steps being edited">
        {steps.map((step, index) => (
          <li
            key={step.key}
            className="flex gap-1 border-t border-line py-3 pr-4 first:border-t-0 data-dragging:opacity-50"
          >
            <DragHandle
              label={`step ${index + 1}`}
              index={index}
              count={steps.length}
              onMove={(from, to) => {
                change((d) => ({ ...d, steps: moved(d.steps, from, to) }));
              }}
            />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <TextArea
                label={`Step ${index + 1}`}
                hideLabel
                value={step.text}
                onChange={(e) => {
                  set(index, { ...step, text: e.target.value });
                }}
              />
              <div className="grid grid-cols-[1fr_auto] items-end gap-3">
                <Field
                  label="Timer (minutes)"
                  inputMode="decimal"
                  value={step.timer}
                  error={errors.get(`timer-${step.key}`)}
                  onChange={(e) => {
                    set(index, { ...step, timer: e.target.value });
                  }}
                />
                <Button
                  variant="ghost"
                  onClick={() => {
                    set(index, undefined);
                  }}
                >
                  Remove
                </Button>
              </div>
            </div>
          </li>
        ))}
      </ol>
      <QuickAdd
        label="Add steps"
        placeholder="Bake for 12 minutes"
        help="Press Enter to add, or paste all the steps. Times become timers."
        onAdd={(text) => {
          change((d) => addSteps(d, text));
        }}
      />
    </Panel>
  );
}
