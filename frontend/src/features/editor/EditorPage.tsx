import { useNavigate, useParams, useSearchParams } from "react-router";
import { Undo2 } from "lucide-react";
import { useMemo } from "react";
import { ErrorText } from "@/components/ErrorText";
import { Button, LinkButton } from "@/components/ui/Button";
import { ConfirmButton } from "@/components/ui/ConfirmButton";
import { Field, TextArea } from "@/components/ui/Field";
import { Flag } from "@/components/ui/Flag";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Skeleton } from "@/components/ui/Skeleton";
import { useIngredients } from "@/lib/api/ingredients";
import { useRecipe, useRecipes, useSaveRecipe } from "@/lib/api/recipes";
import { useViewer } from "@/lib/api/session";
import { readUnit, unitWords } from "@/lib/units/parse";
import { unitInfo } from "@/lib/units/units";
import { type Draft, emptyDraft, findErrors, toCopy, toDraft, toInput } from "./draft";
import { ImportPanel } from "./ImportPanel";
import { IngredientsEditor } from "./IngredientsEditor";
import { findTarget, knownNames } from "@/lib/match";
import { PhotosEditor } from "./PhotosEditor";
import { StepsEditor } from "./StepsEditor";
import { TagsEditor } from "./TagsEditor";
import { useDraft } from "./useDraft";

/** `/recipes/new`, `/recipes/new?from=3` to copy, and `/recipes/3/edit`. */
export function EditorPage() {
  const params = useParams();
  const [search] = useSearchParams();
  const id = params.id === undefined ? undefined : Number(params.id);
  const copied = search.get("from");
  const source = id ?? (copied === null ? undefined : Number(copied));
  const { data: recipe, error, isFetchedAfterMount } = useRecipe(source);
  const { canEdit } = useViewer();

  if (source === undefined) {
    return <Editor key="new" id={undefined} name="new" saved={emptyDraft} basedOn="" />;
  }
  if (error && !recipe) {
    return (
      <Message
        tone="error"
        title="Could not load this recipe"
        action={<LinkButton to="/">All recipes</LinkButton>}
      >
        {error.message}
      </Message>
    );
  }
  // Wait for the latest version, so editing never starts from an old copy.
  if (!recipe || !isFetchedAfterMount) return <Skeleton width="half" />;
  if (id !== undefined && !canEdit(recipe)) {
    return (
      <Message
        title="This is not your recipe"
        action={<LinkButton to={`/recipes/new?from=${id}`}>Make your own copy</LinkButton>}
      >
        Only whoever added it, or an admin, can change it.
      </Message>
    );
  }
  return id === undefined ? (
    <Editor
      key={`copy-${source}`}
      id={undefined}
      name={`copy-${source}`}
      saved={toCopy(recipe)}
      basedOn=""
    />
  ) : (
    <Editor
      key={id}
      id={id}
      name={String(id)}
      saved={toDraft(recipe)}
      basedOn={recipe.updated_at}
    />
  );
}

type TextKey = {
  [K in keyof Draft]: Draft[K] extends string ? K : never;
}[keyof Draft];

type Props = { id: number | undefined; name: string; saved: Draft; basedOn: string };

function Editor({ id, name, saved, basedOn }: Props) {
  const editing = useDraft(name, saved, basedOn);
  const { draft, change } = editing;
  const save = useSaveRecipe();
  const navigate = useNavigate();
  const { data: ingredients } = useIngredients();
  const { data: recipes } = useRecipes();
  const known = useMemo(
    () => knownNames(ingredients ?? [], recipes ?? [], id),
    [ingredients, recipes, id],
  );
  const allTags = useMemo(
    () => [...new Set((recipes ?? []).flatMap((r) => r.tags))].sort(),
    [recipes],
  );
  const errors = useMemo(() => findErrors(draft), [draft]);
  const back = id === undefined ? "/" : `/recipes/${id}`;

  const bind = (key: TextKey) => ({
    value: draft[key],
    error: errors.get(key),
    onChange: (e: { target: { value: string } }) => {
      const { value } = e.target;
      change((d) => ({ ...d, [key]: value }), key);
    },
  });
  const yieldKind = unitInfo(readUnit(draft.yieldUnit.trim())?.unit).kind;

  const submit = () => {
    const input = toInput(draft, (typed) => findTarget(typed, known));
    save.mutate(
      { id, input },
      {
        onSuccess: (recipe) => {
          editing.forget();
          void navigate(`/recipes/${recipe.id}`, { replace: true });
        },
      },
    );
  };

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <h1 className="text-title font-semibold">
        {id === undefined ? "New recipe" : "Edit recipe"}
      </h1>
      {editing.restored && (
        <div role="status">
          {editing.outdated ? (
            <Flag tone="unverified">
              These are unsaved changes to an older version. Saving replaces the newer one.
            </Flag>
          ) : (
            <p className="text-muted">Picked up where you left off. Nothing is saved yet.</p>
          )}
        </div>
      )}
      <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          {name === "new" && !editing.changed && (
            <ImportPanel
              onImport={(imported) => {
                change(() => imported);
              }}
            />
          )}
          <Panel title="Recipe">
            <div className="flex flex-col gap-4 p-4">
              <Field label="Title" {...bind("title")} />
              <TextArea label="Description" {...bind("description")} />
              <TagsEditor
                value={draft.tags}
                all={allTags}
                onChange={(tags) => {
                  change((d) => ({ ...d, tags }));
                }}
              />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Servings" {...bind("servings")} />
                <Field label="Served as" placeholder="servings" {...bind("servingsUnit")} />
                <Field label="Active minutes" inputMode="decimal" {...bind("active")} />
                <Field label="Passive minutes" inputMode="decimal" {...bind("passive")} />
              </div>
              <Field label="Source" placeholder="Link or book" {...bind("source")} />
            </div>
          </Panel>
          <IngredientsEditor draft={draft} change={change} known={known} errors={errors} />
        </div>
        <div className="flex min-w-0 flex-col gap-4 lg:gap-6">
          <StepsEditor draft={draft} change={change} errors={errors} />
          <Panel title="Notes">
            <div className="p-4">
              <TextArea label="Notes" hideLabel rows={3} {...bind("notes")} />
            </div>
          </Panel>
          <PhotosEditor draft={draft} change={change} />
          <Panel title="Use in other recipes">
            <div className="flex flex-col gap-3 p-4">
              <p className="text-muted">What one batch makes, so another recipe can use some.</p>
              <div className="grid grid-cols-2 gap-3">
                <Field label="One batch makes" {...bind("yieldAmount")} />
                <Field
                  label="Batch unit"
                  list="yield-units"
                  autoCapitalize="none"
                  autoComplete="off"
                  {...bind("yieldUnit")}
                />
              </div>
              <datalist id="yield-units">
                {unitWords.map((unit) => (
                  <option key={unit} value={unit} />
                ))}
              </datalist>
              {yieldKind !== "count" && (
                <Field
                  label={
                    yieldKind === "weight" ? "The same batch in cups" : "The same batch in grams"
                  }
                  {...bind("yieldOther")}
                />
              )}
            </div>
          </Panel>
        </div>
      </div>
      <footer className="sticky bottom-14 -mx-4 flex flex-col gap-2 border-t border-line bg-surface p-3 lg:bottom-0 lg:mx-0 lg:rounded-md lg:border">
        <ErrorText error={save.error} />
        {errors.size > 0 && (
          <Flag tone="missing">
            {errors.size === 1 ? "1 box is not a number" : `${errors.size} boxes are not numbers`}{" "}
            and will be saved as empty
          </Flag>
        )}
        <div className="flex gap-2">
          <Button
            variant="primary"
            busy={save.isPending}
            // Names cannot be linked before these arrive.
            disabled={!ingredients || !recipes}
            onClick={submit}
          >
            Save
          </Button>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Undo"
            disabled={!editing.canUndo}
            onClick={editing.undo}
          >
            <Undo2 aria-hidden className="size-5" />
          </Button>
          <div className="ml-auto">
            {editing.changed ? (
              <ConfirmButton
                confirm="Discard changes"
                onConfirm={() => {
                  editing.forget();
                  void navigate(back);
                }}
              >
                Cancel
              </ConfirmButton>
            ) : (
              <LinkButton to={back} variant="ghost">
                Cancel
              </LinkButton>
            )}
          </div>
        </div>
      </footer>
    </div>
  );
}
