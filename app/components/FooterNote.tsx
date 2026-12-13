"use client";
import { usePathname } from "next/navigation";

/** The site-wide footer line. /visit is rule-based, not AI, so it gets its own wording. */
export default function FooterNote() {
  const path = usePathname();
  if (path?.startsWith("/visit")) return <>Rule-based checklist, no AI. It does not diagnose.</>;
  return <>Training aid. AI answers can be wrong. It does not diagnose. Follow your ANM and Medical Officer.</>;
}
