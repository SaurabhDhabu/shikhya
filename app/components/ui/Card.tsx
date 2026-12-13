import type { ComponentPropsWithoutRef, ElementType, ReactNode } from "react";

export type CardTone = "default" | "brand" | "accent" | "danger" | "muted";

const TONES: Record<CardTone, string> = {
  default: "bg-white border-line",
  brand: "bg-white border-brand/25",
  accent: "bg-white border-accent/30",
  danger: "bg-danger-soft border-danger/30",
  muted: "bg-paper border-line",
};

type CardProps<T extends ElementType> = {
  as?: T;
  tone?: CardTone;
  padded?: boolean;
  interactive?: boolean;
  className?: string;
  children: ReactNode;
} & Omit<ComponentPropsWithoutRef<T>, "as" | "className" | "children">;

/** Rounded-2xl surface with a subtle shadow. `interactive` adds a hover lift for clickable cards. */
export default function Card<T extends ElementType = "div">({
  as,
  tone = "default",
  padded = true,
  interactive = false,
  className = "",
  children,
  ...rest
}: CardProps<T>) {
  const Tag: ElementType = as ?? "div";
  const cls = [
    "rounded-2xl border shadow-card",
    TONES[tone],
    padded ? "p-5 sm:p-6" : "",
    interactive ? "transition-[box-shadow,border-color,transform] duration-200 hover:shadow-card-hover hover:-translate-y-0.5 hover:border-brand/30" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <Tag className={cls} {...rest}>
      {children}
    </Tag>
  );
}
