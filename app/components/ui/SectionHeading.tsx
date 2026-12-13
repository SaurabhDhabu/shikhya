import type { ReactNode } from "react";

type Props = {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  id?: string;
  /** h1 for page titles, h2 (default) for sections. */
  level?: 1 | 2;
  align?: "left" | "center";
  tone?: "brand" | "accent";
  className?: string;
};

/** Eyebrow + heading + optional description, with one consistent type scale across pages. */
export default function SectionHeading({ eyebrow, title, description, id, level = 2, align = "left", tone = "brand", className = "" }: Props) {
  const H = level === 1 ? "h1" : "h2";
  const size = level === 1 ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl";
  const center = align === "center" ? "text-center mx-auto items-center" : "";
  return (
    <div className={`flex max-w-2xl flex-col gap-2 ${center} ${className}`}>
      {eyebrow && (
        <p className={`text-xs font-semibold uppercase tracking-[0.12em] ${tone === "accent" ? "text-accent" : "text-brand"}`}>{eyebrow}</p>
      )}
      <H id={id} className={`${size} font-semibold leading-tight tracking-tight text-ink text-balance`}>
        {title}
      </H>
      {description && <div className="text-base text-muted leading-relaxed">{description}</div>}
    </div>
  );
}
