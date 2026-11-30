"use client";

import { useCallback, useSyncExternalStore } from "react";

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

/**
 * A boolean persisted in localStorage. useSyncExternalStore renders `false` on
 * the server and swaps to the stored value after hydration without mismatches.
 */
export function useStoredFlag(key: string) {
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) === "1",
    () => false,
  );
  const toggle = useCallback(() => {
    localStorage.setItem(key, localStorage.getItem(key) === "1" ? "0" : "1");
    listeners.forEach((l) => l());
  }, [key]);
  return [value, toggle] as const;
}
