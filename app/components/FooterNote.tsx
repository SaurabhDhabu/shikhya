"use client";
import { usePathname } from "next/navigation";

/** The site-wide footer line. /visit is rule-based, not AI, so it gets its own wording. */
export default function FooterNote() {
  const path = usePathname();
  if (path?.startsWith("/visit")) return <>Rule-based checklist, no AI. It does not diagnose.</>;
  return <>Explanations are AI-generated; check with your teacher.</>;
}
