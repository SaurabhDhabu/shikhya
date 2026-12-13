import "server-only";
import raw from "@/data/health_questions.json";
import type { Lang } from "@/lib/questions";

/** 300 ASHA-level MCQs (MedMCQA, translated to Odia with Adaption). */
export type HealthQuestion = {
  id: string;
  topic: string;
  topic_en: string;
  topic_or: string;
  en: Lang;
  or: Lang;
  answer: 0 | 1 | 2 | 3;
  explanation_en: string;
  source: string;
};

export const HEALTH_QUESTIONS = raw as unknown as HealthQuestion[];

export function findHealthQuestion(id: string): HealthQuestion | undefined {
  return HEALTH_QUESTIONS.find((q) => q.id === id);
}

export type Topic = { key: string; en: string; or: string; count: number };

/** Topics in first-seen order with their question counts (all counts come from the data file). */
export const HEALTH_TOPICS: Topic[] = (() => {
  const m = new Map<string, Topic>();
  for (const q of HEALTH_QUESTIONS) {
    const t = m.get(q.topic) ?? { key: q.topic, en: q.topic_en, or: q.topic_or, count: 0 };
    t.count++;
    m.set(q.topic, t);
  }
  return [...m.values()];
})();

/** Plain-text explanation (MedMCQA explanations carry stray HTML). */
export function cleanExplanation(s: string, max = 1500): string {
  return s
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max);
}
