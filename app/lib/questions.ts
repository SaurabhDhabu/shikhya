import "server-only";
import questions from "@/data/questions.json";

export type Lang = { question: string; options: [string, string, string, string] };
export type Question = {
  id: string;
  subject: "Physics" | "Chemistry" | "Biology";
  en: Lang;
  or: Lang;
  answer: 0 | 1 | 2 | 3;
};

export const QUESTIONS = questions as unknown as Question[];

export function findQuestion(id: string): Question | undefined {
  return QUESTIONS.find((q) => q.id === id);
}
