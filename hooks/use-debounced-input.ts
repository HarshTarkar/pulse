"use client";

import { useEffect, useEffectEvent, useState } from "react";

/**
 * Keeps typing instant while only committing the value (to the URL, and so to
 * the API) once the user pauses. External changes, such as "Clear filters" or
 * the back button, replace the draft.
 */
export function useDebouncedInput(value: string, commit: (next: string) => void, delay = 300) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);

  if (value !== seen) {
    setSeen(value);
    setDraft(value);
  }

  const onPause = useEffectEvent(commit);

  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onPause(draft), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay]);

  return [draft, setDraft] as const;
}
