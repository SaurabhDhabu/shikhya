import type { Metadata } from "next";
import { HEALTH_QUESTIONS, HEALTH_TOPICS } from "@/lib/health";
import Footer from "@/components/Footer";
import PracticeClient, { type PracticeQ } from "./PracticeClient";

export const metadata: Metadata = {
  title: "Practice · Shikhya for ASHAs",
  description: "Adaptive Odia micro-training for ASHA workers: the next question comes from your weakest topic.",
};

export default function PracticePage() {
  // Ship only what the client needs (the English reference explanation stays on the server).
  const questions: PracticeQ[] = HEALTH_QUESTIONS.map(({ id, topic, en, or, answer }) => ({ id, topic, en, or, answer }));
  return (
    <>
      <PracticeClient questions={questions} topics={HEALTH_TOPICS} />
      <Footer />
    </>
  );
}
