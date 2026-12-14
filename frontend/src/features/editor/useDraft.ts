import { useEffect, useState } from "react";
import type { Draft } from "./draft";

/** Typing in one box without a longer pause than this undoes as one change. */
const PAUSE = 800;
const MOST_UNDO = 100;

type Kept = { draft: Draft; basedOn: string };
type State = { now: Draft; past: Draft[]; typing: string | undefined; changedAt: number };

/** Pass `typing`, a name for the box, when the change is one keystroke of many. */
export type Change = (update: (draft: Draft) => Draft, typing?: string) => void;

const storageKey = (name: string) => `draft-${name}`;

function readKept(name: string): Kept | undefined {
  try {
    const text = localStorage.getItem(storageKey(name));
    return text === null ? undefined : (JSON.parse(text) as Kept);
  } catch {
    return undefined;
  }
}

/**
 * The recipe being edited. Every change is kept in this browser until it is saved or discarded, so
 * closing the page loses nothing and the saved recipe is never touched.
 * `loadedVersion` is kept with it, so a draft of an older version can be pointed out.
 */
export function useDraft(name: string, loaded: Draft, loadedVersion: string) {
  const [kept] = useState(() => readKept(name));
  // A refetch while editing must not move the starting point.
  const [{ saved, basedOn }] = useState({ saved: loaded, basedOn: loadedVersion });
  const [state, setState] = useState<State>(() => ({
    now: kept?.draft ?? saved,
    past: [],
    typing: undefined,
    changedAt: 0,
  }));
  const { now } = state;
  const changed = now !== saved;
  const base = kept?.basedOn ?? basedOn;

  useEffect(() => {
    if (!changed) {
      // Everything was undone, so there is nothing left to come back to.
      localStorage.removeItem(storageKey(name));
      return;
    }
    try {
      localStorage.setItem(
        storageKey(name),
        JSON.stringify({ draft: now, basedOn: base } satisfies Kept),
      );
    } catch {
      // Full or blocked storage: editing still works, it just cannot survive a reload.
    }
  }, [name, now, changed, base]);

  const change: Change = (update, typing) => {
    const at = Date.now();
    setState((s) => {
      const next = update(s.now);
      if (next === s.now) return s;
      const more = typing !== undefined && typing === s.typing && at - s.changedAt < PAUSE;
      const past = more ? s.past : [...s.past, s.now].slice(-MOST_UNDO);
      return { now: next, past, typing, changedAt: at };
    });
  };
  const undo = () => {
    setState((s) => {
      const previous = s.past.at(-1);
      return previous ? { ...s, now: previous, past: s.past.slice(0, -1), typing: undefined } : s;
    });
  };
  const forget = () => {
    localStorage.removeItem(storageKey(name));
  };
  return {
    draft: now,
    changed,
    change,
    undo,
    canUndo: state.past.length > 0,
    forget,
    restored: kept !== undefined,
    outdated: kept !== undefined && base !== basedOn,
  };
}
