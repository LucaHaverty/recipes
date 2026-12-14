import { Pencil, Plus } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Link } from "react-router";
import { CostSummary } from "@/components/CostSummary";
import { IngredientRow, IngredientRowSkeleton } from "@/components/IngredientRow";
import { IngredientRowEditor } from "@/components/IngredientRowEditor";
import { Rating } from "@/components/Rating";
import { RecipeCard, RecipeCardSkeleton } from "@/components/RecipeCard";
import { Button } from "@/components/ui/Button";
import { Field, Select, TextArea } from "@/components/ui/Field";
import { Flag } from "@/components/ui/Flag";
import { Message } from "@/components/ui/Message";
import { Panel } from "@/components/ui/Panel";
import { Segmented } from "@/components/ui/Segmented";
import { Picked, Tag, TagToggle } from "@/components/ui/Tag";
import pizza from "./pizza.svg";

const noop = () => undefined;
const themes = [
  { value: "dark", label: "Dark" },
  { value: "light", label: "Light" },
] as const;
const scales = [
  { value: "half", label: "×½" },
  { value: "one", label: "×1" },
  { value: "two", label: "×2" },
  { value: "custom", label: "Custom" },
] as const;

const edit = (what: string) => (
  <Button variant="ghost" size="icon" aria-label={`Edit ${what}`}>
    <Pencil aria-hidden className="size-4" />
  </Button>
);
const addPrice = (
  <>
    Missing price:{" "}
    <Link to="/ingredients" className="underline">
      Parmesan
    </Link>
  </>
);

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
    </section>
  );
}
const Wrap = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-wrap items-center gap-3">{children}</div>
);

/** Every shared component in every state. Screenshot-tested, so keep the content fixed. */
export function Styleguide() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [scale, setScale] = useState<(typeof scales)[number]["value"]>("one");
  const [line, setLine] = useState({
    min: "1",
    max: "2",
    unit: "tbsp",
    name: "Olive oil",
    prep: "divided",
  });
  const [rating, setRating] = useState<number | null>(4);

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-title font-semibold">Styleguide</h1>
        <Segmented
          label="Theme"
          options={themes}
          value={theme}
          onChange={(next) => {
            setTheme(next);
            document.documentElement.dataset.theme = next;
          }}
        />
      </div>

      <Group title="Recipe">
        <div className="grid items-start gap-4 lg:grid-cols-2 lg:gap-6">
          <Panel title="Ingredients" action={edit("ingredients")}>
            <ul>
              <IngredientRow
                name="Pizza dough"
                quantity={{ display: "500 g" }}
                to="/"
                cost="$0.92"
              />
              <IngredientRow
                name="Tomato sauce"
                quantity={{ display: "⅔ cup", exact: ["0.67628 cup", "Entered as 160 ml"] }}
                to="/"
                cost="$1.10"
              />
              <IngredientRow
                name="Mozzarella"
                quantity={{ display: "8 oz", exact: ["7.9366 oz", "Entered as 225 g"] }}
                prep="torn"
                cost="$3.48"
              />
              <IngredientRow
                name="Olive oil"
                quantity={{ display: "1–2 tbsp" }}
                prep="divided"
                cost="$0.19–0.38"
                flag={{ tone: "unverified", text: "Uses unverified data" }}
              />
              <IngredientRow
                name="Parmesan"
                quantity={{ display: "1 oz" }}
                prep="finely grated"
                cost="–"
                flag={{ tone: "missing", text: "Missing price" }}
              />
              <IngredientRow name="Flaky salt" quantity={{ display: "To taste" }} />
              <IngredientRow name="A line with no amount" />
            </ul>
          </Panel>
          <div className="flex flex-col gap-4 lg:gap-6">
            <Panel title="Ingredients, editing" action={edit("ingredients")}>
              <ul>
                <IngredientRow name="Basil" quantity={{ display: "6 leaves" }} />
                <IngredientRowEditor
                  value={line}
                  onChange={setLine}
                  onDone={noop}
                  drag={{ index: 1, count: 3, onMove: noop }}
                  suggestions={[]}
                  onPick={noop}
                  onRemove={noop}
                  status="Linked to Olive oil"
                />
                <IngredientRowEditor
                  value={{ min: "some", max: "", unit: "", name: "", prep: "" }}
                  onChange={noop}
                  onDone={noop}
                  drag={{ index: 2, count: 3, onMove: noop }}
                  suggestions={[]}
                  onPick={noop}
                  onRemove={noop}
                  errors={{ min: "Use a number" }}
                />
              </ul>
            </Panel>
            <Segmented label="Scale" options={scales} value={scale} onChange={setScale} />
            <CostSummary
              total={{ display: "$6.48", exact: ["$6.47812"] }}
              perServing={{ display: "$1.62", exact: ["$1.61953"] }}
            />
            <CostSummary
              total={{ display: "$6.29" }}
              perServing={{ display: "$1.57" }}
              issues={[
                { tone: "missing", text: addPrice },
                {
                  tone: "unverified",
                  text: "Uses unverified data: Olive oil",
                  action: <Button>Verify</Button>,
                },
              ]}
            />
            <CostSummary
              issues={["Butter", "Flour", "Salt", "Yeast"].map((name) => ({
                tone: "missing",
                text: `Missing price: ${name}`,
              }))}
            />
            <Rating value={rating} onChange={setRating} />
            <div className="flex flex-wrap gap-2">
              <TagToggle state="off" count={4} onClick={noop}>
                dinner
              </TagToggle>
              <TagToggle state="on" count={2} onClick={noop}>
                italian
              </TagToggle>
              <TagToggle state="not" count={1} onClick={noop}>
                spicy
              </TagToggle>
              <Picked what="Remove" onRemove={noop}>
                Garlic
              </Picked>
            </div>
          </div>
        </div>
      </Group>

      <Group title="Panel states">
        <div className="grid items-start gap-4 lg:grid-cols-3 lg:gap-6">
          <Panel title="Loading">
            <ul aria-busy>
              <IngredientRowSkeleton />
              <IngredientRowSkeleton />
              <IngredientRowSkeleton />
            </ul>
          </Panel>
          <Panel title="Empty">
            <Message
              title="No ingredients yet"
              action={
                <Button>
                  <Plus aria-hidden className="size-4" />
                  Add ingredient
                </Button>
              }
            >
              Type a line such as “1-2 tbsp olive oil, divided”.
            </Message>
          </Panel>
          <Panel title="Error">
            <Message
              tone="error"
              title="Could not load ingredients"
              action={<Button>Try again</Button>}
            >
              The server did not respond.
            </Message>
          </Panel>
        </div>
      </Group>

      <Group title="Recipe cards">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-6">
          <RecipeCard
            to="/"
            title="Weeknight pizza"
            image={{ small: pizza, full: pizza }}
            time="1 h 55 min"
            cost="$1.62 per serving"
            favorite
            tags={["italian", "weeknight"]}
          />
          <RecipeCard
            to="/"
            title="Pizza dough that rests overnight in the fridge"
            image={{ small: pizza, full: pizza }}
            time="9 h"
            cost="$0.23 per serving"
            costIncomplete
            tags={["basics"]}
          />
          <RecipeCard to="/" title="Untitled recipe" />
          <RecipeCardSkeleton />
        </div>
      </Group>

      <Group title="Buttons">
        {(["default", "primary", "ghost"] as const).map((variant) => (
          <Wrap key={variant}>
            <Button variant={variant}>Save</Button>
            <Button variant={variant} data-show="hover">
              Hover
            </Button>
            <Button variant={variant} data-show="focus">
              Focus
            </Button>
            <Button variant={variant} busy>
              Saving
            </Button>
            <Button variant={variant} disabled>
              Disabled
            </Button>
            {edit(variant)}
          </Wrap>
        ))}
      </Group>

      <Group title="Fields">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Name" defaultValue="All-purpose flour" />
          <Field label="Price" placeholder="4.99" data-show="focus" />
          <Field
            label="Alias"
            defaultValue="Plain flour"
            error="Another ingredient has this name."
          />
          <Field label="Category" defaultValue="Baking" disabled />
          <Select label="Unit" defaultValue="lb">
            <option>g</option>
            <option>lb</option>
          </Select>
          <TextArea label="Notes" defaultValue={"1 cup is 120 g.\nSift before measuring."} />
        </div>
      </Group>

      <Group title="Flags and tags">
        <Wrap>
          <Flag tone="missing">Missing density: Flour</Flag>
          <Flag tone="unverified">Uses unverified data</Flag>
          <Tag>italian</Tag>
          <Tag>vegetarian</Tag>
        </Wrap>
      </Group>
    </div>
  );
}
