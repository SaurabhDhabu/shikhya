import type { Metadata } from "next";
import { QUESTIONS } from "@/lib/questions";
import ScienceClient from "./ScienceClient";

export const metadata: Metadata = {
  title: "Science validation set · Shikhya",
  robots: { index: false },
};

/** The original SciQ science set: kept as the method-validation set behind /proof, not in the main flow. */
export default function SciencePage() {
  return <ScienceClient questions={QUESTIONS} />;
}
