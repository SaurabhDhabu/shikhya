import type { Metadata } from "next";
import { QUESTIONS } from "@/lib/questions";
import PracticeClient from "./PracticeClient";

export const metadata: Metadata = { title: "Practice · Shikhya" };

export default function PracticePage() {
  return <PracticeClient questions={QUESTIONS} />;
}
