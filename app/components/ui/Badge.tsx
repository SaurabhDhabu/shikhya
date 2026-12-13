import type { ReactNode } from "react";

export type BadgeTone = "brand" | "accent" | "neutral" | "danger";

const TONES: Record<BadgeTone, string> = {
  brand: "bg-brand-soft text-brand-strong",
  accent: "bg-accent-soft text-accent",
  neutral: "bg-black/5 text-ink",
  danger: "bg-danger-soft text-danger",
};

/** Small pill label. */
export default function Badge({ tone = "brand", className = "", children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold tracking-wide ${TONES[tone]} ${className}`}>
      {children}
    </span>
  );
}
