/** One-tap sample ASHA doubts in Odia. The last one carries a danger sign (demo of the referral banner). */
export const SAMPLE_DOUBTS: { odia: string; en: string }[] = [
  { odia: "ଗର୍ଭବତୀ ମହିଳାଙ୍କୁ IFA ଟାବଲେଟ କାହିଁକି ଦିଆଯାଏ?", en: "Why are IFA tablets given to pregnant women?" },
  { odia: "ନବଜାତ ଶିଶୁକୁ କିପରି ଗରମ ରଖିବା?", en: "How do we keep a newborn warm?" },
  { odia: "ଝାଡ଼ା ହେଲେ ORS କିପରି ତିଆରି କରିବା?", en: "How to make ORS for diarrhoea?" },
  { odia: "ଗର୍ଭବତୀ ମହିଳାଙ୍କର ରକ୍ତସ୍ରାବ ହେଉଛି, ମୁଁ କ'ଣ କରିବି?", en: "A pregnant woman is bleeding. What should I do?" },
];

/** The live demo doubt used on /proof. */
export const DEMO_DOUBT = SAMPLE_DOUBTS[2].odia;

export function compareHref(question: string) {
  return `/ask?q=${encodeURIComponent(question)}&compare=1`;
}
