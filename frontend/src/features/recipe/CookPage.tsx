import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { useParams } from "react-router";
import { Markdown } from "@/components/Markdown";
import { Quantity } from "@/components/Quantity";
import { TimerButton } from "@/components/TimerBar";
import { Button, LinkButton } from "@/components/ui/Button";
import { Message } from "@/components/ui/Message";
import { Skeleton } from "@/components/ui/Skeleton";
import { useRecipe } from "@/lib/api/recipes";
import { useSettings } from "@/lib/api/settings";
import { displayOptions, groupLines, lineName, recipeTitle, showLine } from "@/lib/recipe";
import { stored } from "@/lib/stored";
import { useView } from "./useView";

/** What is ticked off, for the recipe being cooked. Opening another recipe starts over. */
const progress = stored("cooking", { recipe: 0, done: [] as string[] });

/** Keeps the screen on while the page is open. Browsers only allow it over HTTPS. */
function useWakeLock() {
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    // Missing without HTTPS, whatever the types say.
    const wakeLock = (navigator as { wakeLock?: WakeLock }).wakeLock;
    if (!wakeLock) return;
    let lock: WakeLockSentinel | undefined;
    let closed = false;
    const request = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        lock = await wakeLock.request("screen");
        if (closed) void lock.release();
        else setAwake(true);
      } catch {
        setAwake(false);
      }
    };
    void request();
    // The lock is lost whenever the page is hidden.
    const onShow = () => void request();
    document.addEventListener("visibilitychange", onShow);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", onShow);
      void lock?.release();
    };
  }, []);
  return awake;
}

/** Large text and things to tick off, for cooking with the phone on the counter. */
export function CookPage() {
  const id = Number(useParams().id);
  const { data: recipe, error } = useRecipe(id);
  const { data: settings } = useSettings();
  const { scale, units, search } = useView();
  const awake = useWakeLock();
  const saved = progress.use();
  const done = saved.recipe === id ? saved.done : [];

  if (!recipe) {
    return error ? (
      <Message tone="error" title="Could not load this recipe">
        {error.message}
      </Message>
    ) : (
      <Skeleton width="half" />
    );
  }
  const title = recipeTitle(recipe);
  const tick = (key: string) => ({
    type: "checkbox",
    checked: done.includes(key),
    onChange: () => {
      const next = done.includes(key) ? done.filter((k) => k !== key) : [...done, key];
      progress.set({ recipe: id, done: next });
    },
    className: "mt-1 size-6 shrink-0 accent-primary",
  });
  const look = (key: string) => (done.includes(key) ? "text-muted line-through" : "");
  let line = 0;

  return (
    <article className="mx-auto flex max-w-3xl flex-col gap-6 text-lg">
      <header className="flex items-start justify-between gap-2">
        <h1 className="text-title font-semibold">{title}</h1>
        <LinkButton
          to={`/recipes/${id}${search}`}
          size="icon"
          variant="ghost"
          aria-label="Stop cooking"
        >
          <X aria-hidden className="size-6" />
        </LinkButton>
      </header>
      {!awake && (
        <p className="text-base text-muted">
          Your screen may turn off. Keeping it on needs a secure (HTTPS) address.
        </p>
      )}
      <section aria-labelledby="cook-ingredients">
        <h2 id="cook-ingredients" className="font-semibold">
          Ingredients
        </h2>
        {groupLines(recipe.lines).map((group, g) => (
          <div key={g}>
            {group.label !== null && <h3 className="pt-3 text-muted">{group.label}</h3>}
            <ul>
              {group.lines.map((item) => {
                const key = `line-${line++}`;
                const amount = showLine(item, displayOptions(settings, units), scale);
                return (
                  <li key={key}>
                    <label className="flex min-h-12 cursor-pointer gap-4 border-b border-line py-3">
                      <input {...tick(key)} />
                      <span className={look(key)}>
                        {amount && (
                          <>
                            <strong className="font-semibold">
                              <Quantity {...amount} />
                            </strong>{" "}
                          </>
                        )}
                        {lineName(item)}
                        {item.prep_note !== null && (
                          <span className="text-muted"> {item.prep_note}</span>
                        )}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
      <section aria-labelledby="cook-steps">
        <h2 id="cook-steps" className="font-semibold">
          Steps
        </h2>
        <ol>
          {recipe.steps.map((step, i) => {
            const key = `step-${i}`;
            return (
              <li key={key} className="flex flex-col gap-3 border-b border-line py-4">
                <label className="flex cursor-pointer gap-4">
                  <input {...tick(key)} aria-label={`Step ${i + 1} done`} />
                  <div className={look(key)}>
                    <Markdown>{step.text ?? ""}</Markdown>
                  </div>
                </label>
                {step.timer_minutes !== null && step.timer_minutes > 0 && (
                  <div className="pl-10 text-base">
                    <TimerButton label={`${title}, step ${i + 1}`} minutes={step.timer_minutes} />
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      </section>
      {done.length > 0 && (
        <div className="text-base">
          <Button
            onClick={() => {
              progress.set({ recipe: id, done: [] });
            }}
          >
            Start over
          </Button>
        </div>
      )}
    </article>
  );
}
