# How to work with Claude on this repo

| Task | Model | Effort |
|---|---|---|
| Architecture, design direction | `opus` | high |
| Large or unclear feature | `opusplan` (Opus plans, Sonnet builds) | medium |
| Routine feature following a pattern | `sonnet` | medium |
| Copy, renames, small styling | `sonnet` or `haiku` | low |
| Bug that survived 2 attempts | `opus` | high, then xhigh |
| Huge multi-session work (rare) | `fable` | Claude asks you first |

Set them with `/model sonnet` and `/effort medium`. Both stick for new sessions, so check them when
you start. `/effort` is saved as high right now; medium suits most work here.

## During a session
- `/clear` between unrelated tasks. This saves the most.
- `/compact keep the failing test and the plan` when one task runs long but still needs its history.
- `/context` when replies slow down or Claude forgets things. Past about half full, compact or clear.
- `/usage` at the start of a big task and once a day.
- `/rewind` after a wrong turn, instead of arguing it back.

## Prompts that work
- **Feature:** "Build tag filters from the Library section of SPEC.md. Follow the ingredients feature.
  Done when AND, OR and exclude have tests and `scripts/check --all` passes."
- **Bug:** "Scaling 1-2 tbsp butter by 2 shows 2-2 tbsp. Expected 2-4. Failing test first."
- **UI tweak:** "In IngredientRow, show the prep note under the name on phones. Nothing else."

## Start a new session when
- The task changes, or a feature is finished and checked.
- Claude repeats a mistake you already corrected.

## Step up a model when
- Two attempts at the same problem failed. Start fresh and paste the error and what was tried.
- The work touches schema, costing or sub-recipes and you can't describe the answer yet.

## What wastes usage
- Vague asks ("make it nicer"). Name the screen, the problem and what done looks like.
- One long session for everything. Every message re-sends the history.
- Agent teams and parallel agents, for an app this size.
- Screenshots on every step. Send one when words fail.
- Pasting logs that `scripts/check` already trims.
- Asking Claude to look around the whole repo. Name the file or the SPEC section.
