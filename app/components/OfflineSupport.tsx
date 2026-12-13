"use client";
import { useEffect, useState } from "react";

/**
 * Registers the offline service worker for /visit and /practice and displays
 * a bilingual banner when the phone has no network connection.
 */
export default function OfflineSupport() {
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const sync = () => setOffline(!navigator.onLine);
    sync();
    window.addEventListener("online", sync);
    window.addEventListener("offline", sync);

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Ignore registration failures in unsupported or restricted environments.
      });
    }

    return () => {
      window.removeEventListener("online", sync);
      window.removeEventListener("offline", sync);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="border-b border-accent/30 bg-amber-50 px-4 py-2 text-center text-xs sm:text-sm text-ink"
    >
      <span className="odia font-medium">
        ଅଫଲାଇନ୍ ମୋଡ୍: ଘର ପରିଦର୍ଶନ ଚେକଲିଷ୍ଟ ଓ ଅଭ୍ୟାସ କାମ କରୁଛି।
      </span>{" "}
      <span className="text-muted">
        Offline mode: Home visit checklist &amp; practice quizzes work without internet. AI doubt desk needs network.
      </span>
    </div>
  );
}
