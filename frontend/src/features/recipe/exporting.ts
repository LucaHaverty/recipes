import type { RecipeDetail } from "@/lib/api/types/RecipeDetail";
import { displayOptions, groupLines, lineName, recipeTitle, showLine } from "@/lib/recipe";

/** A recipe as Markdown, with amounts as they were entered. */
export function toMarkdown(recipe: RecipeDetail) {
  const out = [`# ${recipeTitle(recipe)}`];
  if (recipe.description) out.push(recipe.description);
  const facts = [
    recipe.servings !== null && `Makes: ${recipe.servings} ${recipe.servings_unit ?? "servings"}`,
    recipe.active_minutes !== null && `Active: ${recipe.active_minutes} min`,
    recipe.passive_minutes !== null && `Passive: ${recipe.passive_minutes} min`,
    recipe.source !== null && `Source: ${recipe.source}`,
    recipe.tags.length > 0 && `Tags: ${recipe.tags.join(", ")}`,
  ].filter((fact) => fact !== false);
  if (facts.length > 0) out.push(facts.map((fact) => `- ${fact}`).join("\n"));

  if (recipe.lines.length > 0) out.push("## Ingredients");
  for (const group of groupLines(recipe.lines)) {
    if (group.label !== null) out.push(`### ${group.label}`);
    const lines = group.lines.map((line) => {
      const amount = showLine(line, displayOptions(undefined))?.display;
      const prep = line.prep_note !== null && `, ${line.prep_note}`;
      const optional = line.optional === true && " (optional)";
      return `- ${[amount, lineName(line)].filter(Boolean).join(" ")}${prep || ""}${optional || ""}`;
    });
    out.push(lines.join("\n"));
  }
  if (recipe.steps.length > 0) {
    out.push("## Steps", recipe.steps.map((s, i) => `${i + 1}. ${s.text ?? ""}`).join("\n"));
  }
  if (recipe.notes) out.push("## Notes", recipe.notes);
  return `${out.join("\n\n")}\n`;
}

function download(recipe: RecipeDetail, extension: string, type: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = `${recipeTitle(recipe).replace(/[^\p{L}\p{N} -]/gu, "")}.${extension}`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export const downloadMarkdown = (recipe: RecipeDetail) => {
  download(recipe, "md", "text/markdown", toMarkdown(recipe));
};

export const downloadJson = (recipe: RecipeDetail) => {
  download(recipe, "json", "application/json", JSON.stringify(recipe, null, 2));
};
