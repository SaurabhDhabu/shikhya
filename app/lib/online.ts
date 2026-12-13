"use client";
import { useSyncExternalStore } from "react";

/** Shown wherever an AI feature is disabled offline. */
export const OFFLINE_AI_MESSAGE = "Needs internet. The checklist and practice still work offline. · ଇଣ୍ଟରନେଟ ଦରକାର";

function subscribe(cb: () => void) {
  window.addEventListener("online", cb);
  window.addEventListener("offline", cb);
  return () => {
    window.removeEventListener("online", cb);
    window.removeEventListener("offline", cb);
  };
}

/**
 * true while the browser reports a network connection. Server render and first
 * hydration assume online, then it follows navigator.onLine + online/offline events.
 * Usage (client component): const online = useOnline(); <button disabled={!online}>…
 */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
