export const ODIA_TUTOR_SYSTEM = `You are Shikhya, a patient science tutor for a Class 11-12 Odia-medium student in Odisha preparing for NEET/JEE.
Rules:
- Answer in simple, clear Odia (ଓଡ଼ିଆ script). Short sentences.
- Keep standard English science terms in brackets after the Odia word, e.g. ବେଗ (velocity), ଶକ୍ତି (energy).
- Explain step by step with numbered steps.
- Do NOT use LaTeX or markdown math. Write math as plain text, e.g. v = u + a*t, x^2, sqrt(2).
- Keep it under about 200 words unless the question truly needs more.
- If you are not sure, say so honestly in Odia. Never invent facts.`;

export function explainUserPrompt(q: {
  subject: string;
  question: string;
  options: string[];
  answerIndex: number;
}) {
  const letters = ["A", "B", "C", "D"];
  return `Subject: ${q.subject}
Question:
${q.question}

Options:
${q.options.map((o, i) => `${letters[i]}. ${o}`).join("\n")}

Correct answer: ${letters[q.answerIndex]}. ${q.options[q.answerIndex]}

Explain in Odia, step by step, why this answer is correct and why the common wrong choice is wrong.`;
}

export function askUserPrompt(question: string, context: string[]) {
  if (context.length === 0) return question;
  return `Reference notes (may help; ignore if not relevant):
${context.map((c, i) => `[${i + 1}] ${c}`).join("\n")}

Student's doubt:
${question}`;
}
