/**
 * Deterministic danger-sign check for the ASHA doubt desk. No AI.
 * If a question mentions an NHM danger sign, the UI shows a "Refer now / call 108"
 * banner regardless of what the model says. Errs on the side of referring.
 */
export type DangerSign = { key: string; en: string; or: string; words: string[] };

export const DANGER_SIGNS: DangerSign[] = [
  {
    key: "bleeding",
    en: "Bleeding (in pregnancy or after delivery)",
    or: "ରକ୍ତସ୍ରାବ",
    words: ["bleeding", "haemorrhage", "hemorrhage", "pph", "ରକ୍ତସ୍ରାବ", "ରକ୍ତ ସ୍ରାବ", "ରକ୍ତ ପଡ଼ୁଛି", "ରକ୍ତ ବାହାରୁଛି", "ରକ୍ତ ଯାଉଛି"],
  },
  {
    key: "convulsions",
    en: "Convulsions / fits",
    or: "ଖିଚୁଣି / ଝଟକା",
    words: ["convulsion", "seizure", "fits", "eclampsia", "ଖିଚୁଣି", "ଝଟକା", "ମିର୍ଗୀ", "ଖିଞ୍ଚି", "ଦାନ୍ତି ଲାଗିବା"],
  },
  {
    key: "fast_breathing",
    en: "Fast or difficult breathing",
    or: "ଶୀଘ୍ର / କଷ୍ଟକର ଶ୍ୱାସ",
    words: [
      "fast breathing", "rapid breathing", "difficulty breathing", "difficult breathing", "breathless", "chest indrawing",
      "ଶୀଘ୍ର ଶ୍ୱାସ", "ଶୀଘ୍ର ନିଶ୍ୱାସ", "ଦ୍ରୁତ ଶ୍ୱାସ", "ଜୋରରେ ଶ୍ୱାସ", "ଜୋରରେ ନିଶ୍ୱାସ", "ଶ୍ୱାସ ନେବାରେ ଅସୁବିଧା", "ଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ଛାତି ଭିତରକୁ ଯିବା",
    ],
  },
  {
    key: "not_feeding",
    en: "Not feeding / unable to drink",
    or: "ଖାଉ ନାହିଁ / ସ୍ତନ୍ୟପାନ କରୁ ନାହିଁ",
    words: [
      "not feeding", "unable to feed", "not breastfeeding", "unable to drink", "not sucking", "stopped feeding",
      "ସ୍ତନ୍ୟପାନ କରୁନାହିଁ", "ସ୍ତନ୍ୟପାନ କରୁ ନାହିଁ", "କ୍ଷୀର ଖାଉନାହିଁ", "କ୍ଷୀର ଖାଉ ନାହିଁ", "କ୍ଷୀର ଚୁଚୁମୁନି", "ଖାଇ ପାରୁନାହିଁ", "ପିଇ ପାରୁନାହିଁ", "ଖାଉନାହିଁ", "ଖାଉ ନାହିଁ", "ପିଉନାହିଁ", "ପିଉ ନାହିଁ", "ପିଉନି", "ଖାଉନି", "ଦୁଧ ଖାଉନି", "ଦୁଧ ପିଉନି", "ପିଇବାକୁ ମନା",
    ],
  },
  {
    key: "high_fever",
    en: "High fever",
    or: "ପ୍ରବଳ ଜ୍ୱର",
    words: ["high fever", "very high temperature", "ପ୍ରବଳ ଜ୍ୱର", "ଅଧିକ ଜ୍ୱର", "ବହୁତ ଜ୍ୱର", "ତୀବ୍ର ଜ୍ୱର", "ଭୀଷଣ ଜ୍ୱର"],
  },
  {
    key: "unconscious",
    en: "Unconscious / very drowsy",
    or: "ଅଚେତ / ବେହୋସ",
    words: ["unconscious", "not waking", "unresponsive", "lethargic", "fainted", "ଅଚେତ", "ବେହୋସ", "ଚେତା ନାହିଁ", "ଚେତନା ହରାଇ", "ସଂଜ୍ଞାହୀନ"],
  },
  {
    key: "dehydration",
    en: "Severe dehydration",
    or: "ଗୁରୁତର ଜଳଶୂନ୍ୟତା",
    words: ["severe dehydration", "sunken eyes", "ଗୁରୁତର ଜଳଶୂନ୍ୟତା", "ଜଳଶୂନ୍ୟତା", "ଆଖି ପଶିଯିବା", "ଆଖି ଭିତରକୁ ପଶି"],
  },
  {
    key: "severe_headache",
    en: "Severe headache with blurred vision (pregnancy)",
    or: "ତୀବ୍ର ମୁଣ୍ଡବିନ୍ଧା ସହ ଝାପସା ଦେଖା",
    words: ["blurred vision", "severe headache", "ଝାପସା ଦେଖା", "ତୀବ୍ର ମୁଣ୍ଡବିନ୍ଧା"],
  },
  {
    key: "cold_newborn",
    en: "Newborn cold to touch / yellow palms and soles",
    or: "ଶିଶୁ ଥଣ୍ଡା / ହାତପାପୁଲି ହଳଦିଆ",
    words: ["hypothermia", "cold to touch", "yellow palms", "yellow soles", "ଥଣ୍ଡା ପଡ଼ିଯାଇଛି", "ଥଣ୍ଡା ହୋଇଯାଇଛି", "ଦେହ ଥଣ୍ଡା", "ଶରୀର ଥଣ୍ଡା", "ହାତ ଗୋଡ଼ ଥଣ୍ଡା", "ହାତପାପୁଲି ହଳଦିଆ", "ପାଦ ତଳି ହଳଦିଆ"],
  },
];

/** NFD + lower-case + no zero-width joiners + single spaces, so ଡ଼ variants and spacing match. */
export function normalise(s: string): string {
  return s.normalize("NFD").toLowerCase().replace(/[​-‍﻿]/g, "").replace(/\s+/g, " ");
}

const INDEX = DANGER_SIGNS.map((d) => ({ d, words: d.words.map(normalise) }));

/** English keywords match at a word start; Odia keywords match as substrings (Odia suffixes attach). */
function hit(text: string, word: string): boolean {
  if (/^[\x00-\x7f]+$/.test(word)) {
    const re = new RegExp(`(^|[^a-z])${word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`);
    return re.test(text);
  }
  return text.includes(word);
}

export function detectDanger(text: string): { danger: boolean; signs: { key: string; en: string; or: string }[] } {
  const t = normalise(text ?? "");
  const signs = INDEX.filter(({ words }) => words.some((w) => hit(t, w))).map(({ d }) => ({ key: d.key, en: d.en, or: d.or }));
  return { danger: signs.length > 0, signs };
}

export const REFERRAL_OR = "ଏବେ ରେଫର କରନ୍ତୁ: 108 କୁ ଡାକନ୍ତୁ କିମ୍ବା ନିକଟସ୍ଥ ସ୍ୱାସ୍ଥ୍ୟ କେନ୍ଦ୍ରକୁ ନେଇଯାନ୍ତୁ। ANM କୁ ଜଣାନ୍ତୁ।";
export const REFERRAL_EN = "Refer now: call 108 or take her/the child to the nearest health facility. Inform the ANM.";
