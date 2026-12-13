/** One-tap sample doubts in Odia. The first one is the demo's live example. */
export const PHOTOSYNTHESIS_DOUBT = "ପ୍ରକାଶ ସଂଶ୍ଳେଷଣ କ'ଣ?";

export const SAMPLE_DOUBTS: { odia: string; en: string }[] = [
  { odia: PHOTOSYNTHESIS_DOUBT, en: "What is photosynthesis?" },
  { odia: "ନିଉଟନ୍‌ଙ୍କ ଦ୍ୱିତୀୟ ଗତି ନିୟମ (Newton's second law) ବୁଝାନ୍ତୁ।", en: "Explain Newton's second law" },
  { odia: "ଅମ୍ଳ (acid) ଓ କ୍ଷାର (base) ମଧ୍ୟରେ ପାର୍ଥକ୍ୟ କ'ଣ?", en: "Acid vs base" },
];

export function compareHref(question: string) {
  return `/ask?q=${encodeURIComponent(question)}&compare=1`;
}
