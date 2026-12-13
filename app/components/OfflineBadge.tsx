"use client";
import { useOnline } from "@/lib/online";

/** Header strip shown only while offline. Text, not colour alone. */
export default function OfflineBadge() {
  const online = useOnline();
  if (online) return null;
  return (
    <div role="status" className="border-t border-amber-300 bg-amber-50 text-amber-950">
      <p className="max-w-3xl mx-auto px-4 py-1.5 text-sm">
        <span className="font-semibold">Offline · <span className="odia">ଅଫଲାଇନ</span></span>
        <span className="text-amber-900"> · The checklist and practice still work.</span>
      </p>
    </div>
  );
}
