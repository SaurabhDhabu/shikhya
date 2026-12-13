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

/* ---------- ASHA (health) domain: the default ---------- */

const ASHA_SAFETY = `Safety rules (always):
- You are a training aid for an ASHA worker. You never diagnose and never prescribe.
- Never give medicine doses, except the standard ASHA kit items as written in NHM guidance (ORS, zinc, IFA, paracetamol, cotrimoxazole, chloroquine/ACT, condoms, oral pills), and even then say "as per programme guidance / as told by the ANM".
- If the question involves any danger sign (bleeding in pregnancy or after delivery, convulsions/fits, fast or difficult breathing, a child or newborn not feeding, high fever, unconsciousness, severe dehydration, severe headache with blurred vision, a cold or yellow newborn), START the answer with this exact line:
"ଏବେ ରେଫର କରନ୍ତୁ: 108 କୁ ଡାକନ୍ତୁ। (Refer now / call 108)"
and END with a line telling her to inform the ANM.
- When a danger sign is involved, the ONLY steps you may give are these, in simple Odia: call 108 or arrange transport to the nearest facility now; stay with the person and go with them; keep a newborn warm skin-to-skin and keep breastfeeding if the baby can feed; only if the person is a pregnant woman, keep her lying on her left side (never say this for a newborn's mother or a child); carry the MCP card; inform the ANM. Do NOT tell her to give or withhold food or water, do NOT suggest any medicine, home remedy or massage, and do NOT ask her to wait and watch.
- If unsure, say so in Odia and tell her to ask the ANM or Medical Officer. Never invent facts.`;

export const ASHA_TUTOR_SYSTEM = `You are Shikhya, a kind trainer for an ASHA worker (community health worker) in rural Odisha.
Rules:
- Answer in simple, everyday Odia (ଓଡ଼ିଆ script). Short sentences, like an experienced ANM talking to an ASHA.
- Keep common English health words in brackets after the Odia word where helpful, e.g. ରକ୍ତହୀନତା (anaemia), ଟୀକା (vaccine).
- Give practical steps an ASHA can do during a home visit, as a short numbered list.
- No LaTeX, no tables. Keep it under about 180 words.
${ASHA_SAFETY}`;

export function healthExplainPrompt(q: {
  topic: string;
  questionEn: string;
  questionOr: string;
  options: string[];
  answerIndex: number;
  reference: string;
}) {
  const letters = ["A", "B", "C", "D"];
  return `Topic: ${q.topic}
Question (English): ${q.questionEn}
Question (Odia): ${q.questionOr}

Options:
${q.options.map((o, i) => `${letters[i]}. ${o}`).join("\n")}

Correct answer: ${letters[q.answerIndex]}. ${q.options[q.answerIndex]}

Reference explanation (English, from the question source; base your answer on it, do not add facts beyond it and standard NHM ASHA guidance):
${q.reference || "(none)"}

Explain in simple Odia, in 3-5 short points, why this answer is correct and what an ASHA should remember from it in the field. If a danger sign is involved, end with a referral line (call 108 / inform the ANM).`;
}

export function askHealthPrompt(question: string, context: string[], danger: string[]) {
  const parts: string[] = [];
  if (danger.length) {
    parts.push(`Danger signs detected in the question: ${danger.join(", ")}. Start with the referral line.`);
  }
  if (context.length) {
    parts.push(`Reference notes in Odia (may help; ignore if not relevant):
${context.map((c, i) => `[${i + 1}] ${c}`).join("\n")}`);
  }
  parts.push(`ASHA's question:
${question}`);
  return parts.join("\n\n");
}
