/**
 * "Speak the visit": turns what the ASHA said (Odia or English transcript from /api/stt)
 * into checklist answers. Pure and deterministic: fixed keyword lists, digit conversion
 * and simple negation. No AI decides anything; the ASHA checks every auto-filled item.
 */
import { CHECKLISTS, type VisitType } from "./rules";

export type VoiceAnswers = Record<string, boolean | number>;
export type VoiceResult = { answers: VoiceAnswers; filled: string[] };

/** yes: phrases meaning the item is present. no: phrases meaning it is absent. Negation flips either. */
type Words = { yes: string[]; no?: string[] };

const NOT_FEEDING = [
  "not feeding", "unable to feed", "not breastfeeding", "unable to drink", "not able to drink", "not drinking",
  "not sucking", "poor sucking", "sucking poorly", "stopped feeding",
  "ସ୍ତନ୍ୟପାନ କରୁନାହିଁ", "ସ୍ତନ୍ୟପାନ କରୁ ନାହିଁ", "କ୍ଷୀର ଖାଉନାହିଁ", "କ୍ଷୀର ଖାଉ ନାହିଁ", "କ୍ଷୀର ଚୁଚୁମୁନି",
  "ଖାଇ ପାରୁନାହିଁ", "ପିଇ ପାରୁନାହିଁ", "ଖାଉନାହିଁ", "ଖାଉ ନାହିଁ", "ପିଉନାହିଁ", "ପିଉ ନାହିଁ", "ପିଉନି", "ଖାଉନି",
  "ଚୁଚୁମୁନି", "ପିଇବାକୁ ମନା",
];
const FEEDING_OK = ["feeding well", "breastfeeding well", "drinking well", "sucking well", "ଦୁଧ ପିଉଛି", "ଦୁଧ ଖାଉଛି", "ଭଲରେ ପିଉଛି", "ସ୍ତନ୍ୟପାନ କରୁଛି"];
const CONVULSIONS = ["convulsion", "seizure", "fits", "fitting", "eclampsia", "ଖିଚୁଣି", "ଝଟକା", "ମିର୍ଗୀ", "ଖିଞ୍ଚି", "ଦାନ୍ତି ଲାଗି"];
const LETHARGIC = ["lethargic", "unconscious", "drowsy", "not waking", "unresponsive", "fainted", "ଅଚେତ", "ବେହୋସ", "ଚେତା ନାହିଁ", "ସଂଜ୍ଞାହୀନ", "ନିସ୍ତେଜ"];
const BLEEDING = ["bleeding", "blood loss", "haemorrhage", "hemorrhage", "ରକ୍ତସ୍ରାବ", "ରକ୍ତ ସ୍ରାବ", "ରକ୍ତ ପଡ଼ୁଛି", "ରକ୍ତ ବାହାରୁଛି", "ରକ୍ତ ଯାଉଛି"];
const CHEST = ["chest indrawing", "chest in-drawing", "chest in drawing", "ଛାତି ଭିତରକୁ", "ଛାତି ପଶୁଛି", "ଛାତି ପଶିଯାଉଛି"];
const BREATHING = [
  "difficulty breathing", "difficult breathing", "difficulty in breathing", "breathless", "short of breath", "shortness of breath",
  "ଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ଶ୍ୱାସ ନେବାରେ ଅସୁବିଧା", "ନିଶ୍ୱାସ ନେବାରେ କଷ୍ଟ", "ଶ୍ୱାସ କଷ୍ଟ", "ଶ୍ୱାସକଷ୍ଟ",
];
const ABDOMEN = ["abdominal pain", "stomach pain", "belly pain", "pain in the abdomen", "pain in abdomen", "ପେଟ ବିନ୍ଧା", "ପେଟବିନ୍ଧା", "ପେଟ ଯନ୍ତ୍ରଣା", "ପେଟରେ ଯନ୍ତ୍ରଣା"];
const HEADACHE = ["severe headache", "headache", "blurred vision", "blurry vision", "ମୁଣ୍ଡବିନ୍ଧା", "ମୁଣ୍ଡ ବିନ୍ଧା", "ଝାପସା"];

export const VOICE_WORDS: Record<string, Words> = {
  // pregnancy / after delivery
  bleeding: { yes: BLEEDING },
  heavy_bleeding: { yes: [...BLEEDING, "clots", "ଅଧିକ ରକ୍ତ"] },
  convulsions: { yes: CONVULSIONS },
  headache_vision: { yes: HEADACHE },
  breathing: { yes: BREATHING },
  leaking: { yes: ["water leaking", "leaking water", "water broke", "waters broke", "ପାଣି ବାହାରୁଛି", "ପାଣି ଯାଉଛି", "ପାଣି ଭାଙ୍ଗିଛି"] },
  abdominal_pain: { yes: ABDOMEN },
  movements: {
    yes: ["baby not moving", "no movement", "less movement", "movements reduced", "reduced movement", "movement stopped", "ହଲଚଲ କମ", "ହଲଚଲ ନାହିଁ", "ହଲୁନାହିଁ", "ହଲୁନି"],
    no: ["moving well", "movement normal", "movements normal", "ହଲଚଲ ଠିକ", "ଭଲରେ ହଲୁଛି"],
  },
  swelling: { yes: ["face swelling", "swelling of face", "swollen face", "swollen hands", "hand swelling", "oedema", "edema", "ମୁହଁ ଫୁଲି", "ହାତ ଫୁଲି", "ଦେହ ଫୁଲି", "ମୁହଁ ଫୁଲା", "ହାତ ଫୁଲା"] },
  registered: { yes: ["registered", "registration", "ପଞ୍ଜୀକୃତ", "ପଞ୍ଜୀକରଣ", "ରେଜିଷ୍ଟ୍ରେସନ", "ରେଜିଷ୍ଟର"] },
  ifa: { yes: ["ifa", "iron tablet", "iron folic", "ଆଇରନ ଟାବଲେଟ", "ଆଇରନ୍ ଟାବଲେଟ", "ଆଇଏଫଏ", "ଲୌହ ବଟିକା"] },
  prev_complication: { yes: ["previous caesarean", "previous cesarean", "caesarean", "cesarean", "c-section", "c section", "stillbirth", "ସିଜେରିଆନ", "ଅପରେସନରେ ପିଲା", "ମୃତ ଶିଶୁ"] },
  twins: { yes: ["twins", "twin pregnancy", "ଯାଆଁଳା", "ଯମଜ"] },
  foul_discharge: { yes: ["foul smelling discharge", "foul-smelling discharge", "foul discharge", "smelly discharge", "bad smell", "ଦୁର୍ଗନ୍ଧ"] },
  unconscious: { yes: LETHARGIC },
  urine_pain: { yes: ["burning urine", "burning when passing urine", "pain while passing urine", "burning micturition", "ପରିସ୍ରା ଜଳା", "ପରିସ୍ରାରେ ଜଳା", "ପରିସ୍ରା ବେଳେ ଜଳା", "ପରିସ୍ରା କଲାବେଳେ ଯନ୍ତ୍ରଣା"] },
  breast: { yes: ["breast pain", "breast swollen", "swollen breast", "breast red", "ସ୍ତନ ଯନ୍ତ୍ରଣା", "ସ୍ତନ ଫୁଲି", "ସ୍ତନ ଲାଲ"] },
  sad: { yes: ["very sad", "depressed", "crying a lot", "ଦୁଃଖୀ", "ମନ ଦୁଃଖ", "ମନ ଖରାପ"] },
  home_delivery: { yes: ["home delivery", "delivered at home", "delivery at home", "ଘରେ ପ୍ରସବ", "ଘରେ ଡେଲିଭେରି"] },
  // newborn
  not_feeding: { yes: NOT_FEEDING, no: FEEDING_OK },
  chest_indrawing: { yes: CHEST },
  lethargic: { yes: LETHARGIC },
  jaundice: { yes: ["jaundice", "yellow", "ହଳଦିଆ", "କାମଳ", "ଜଣ୍ଡିସ"] },
  cord: { yes: ["cord red", "cord pus", "pus from cord", "cord infection", "ନାଭି ପାଚି", "ନାଭିରୁ ପୂଜ", "ନାଭି ଲାଲ"], no: ["cord clean", "cord dry", "ନାଭି ସଫା", "ନାଭି ଶୁଖିଲା"] },
  pustules: { yes: ["pustules", "boils", "pus on skin", "ଫୋଟକା", "ଫୁଟକା"] },
  exclusive_bf: {
    yes: ["only breast milk", "exclusive breastfeeding", "exclusively breastfed", "only breastfeeding", "କେବଳ ମା କ୍ଷୀର", "କେବଳ ମାଆ କ୍ଷୀର", "କେବଳ ସ୍ତନ୍ୟପାନ"],
    no: ["giving water", "gives water", "formula", "cow milk", "honey", "ପାଣି ଦେଉଛନ୍ତି", "ପାଣି ପିଆଉଛନ୍ତି", "ଗାଈ କ୍ଷୀର", "ମହୁ"],
  },
  eyes: { yes: ["eye discharge", "swollen eyes", "eyes swollen", "sticky eyes", "ଆଖି ଫୁଲି", "ଆଖିରୁ ପୂଜ"] },
  // sick child
  unable_drink: { yes: NOT_FEEDING, no: FEEDING_OK },
  vomits_all: { yes: ["vomits everything", "vomiting everything", "vomits all", "ସବୁ ବାନ୍ତି", "ଯାହା ଖାଉଛି ବାନ୍ତି"] },
  stiff_neck: { yes: ["stiff neck", "neck stiffness", "neck stiff", "ବେକ ଟାଣ", "ବେକ ଶକ୍ତ"] },
  diarrhoea: { yes: ["diarrhoea", "diarrhea", "loose stool", "loose motion", "ତରଳ ଝାଡ଼ା", "ପତଳା ଝାଡ଼ା", "ଝାଡ଼ା"] },
  sunken_eyes: { yes: ["sunken eyes", "eyes sunken", "ଆଖି ପଶିଯାଇଛି", "ଆଖି ଭିତରକୁ ପଶି", "ଆଖି ପଶି"] },
  drinks_poorly: { yes: ["drinks poorly", "drinking poorly", "drinks very little", "ପାଣି କମ ପିଉଛି"] },
  pinch_very_slow: { yes: ["pinch goes back very slowly", "skin pinch very slow", "pinch very slow", "very slow skin pinch", "ଚମଡ଼ା ଧୀରେ"] },
  restless: { yes: ["restless", "irritable", "ଅସ୍ଥିର", "ଚିଡ଼ଚିଡ଼ା"] },
  drinks_eagerly: { yes: ["drinks eagerly", "very thirsty", "thirsty", "ଶୋଷ", "ଆଗ୍ରହରେ ପିଉଛି"] },
  blood_stool: { yes: ["blood in stool", "blood in the stool", "bloody stool", "ଝାଡ଼ାରେ ରକ୍ତ", "ମଳରେ ରକ୍ତ"] },
  rdt_positive: { yes: ["rdt positive", "malaria positive", "ମ୍ୟାଲେରିଆ ପଜିଟିଭ", "ଆରଡିଟି ପଜିଟିଭ"], no: ["rdt negative", "malaria negative", "ମ୍ୟାଲେରିଆ ନେଗେଟିଭ"] },
};

const ODIA_ZERO = 0x0b66;
const DEVANAGARI_ZERO = 0x0966;

/** Odia (୦-୯) and Devanagari (०-९) digits to ASCII 0-9. */
export function asciiDigits(s: string): string {
  return s.replace(/[୦-୯०-९]/g, (c) => {
    const code = c.charCodeAt(0);
    return String(code - (code >= ODIA_ZERO ? ODIA_ZERO : DEVANAGARI_ZERO));
  });
}

/** Lower-case, NFD, ASCII digits, one Odia wa (ଵ→ୱ), no zero-width joiners, "35 point 2" → "35.2". */
export function normaliseSpeech(s: string): string {
  return asciiDigits(s ?? "")
    .normalize("NFD")
    .toLowerCase()
    .replace(/ଵ/g, "ୱ")
    .replace(/[​-‍﻿]/g, "")
    .replace(/(\d)\s*(?:point|ପଏଣ୍ଟ|ଦଶମିକ)\s*(\d)/g, "$1.$2")
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, " ")
    .trim();
}

const norm = (w: string) => normaliseSpeech(w);
const isAscii = (w: string) => /^[\x00-\x7f]+$/.test(w);
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Every [start, end) where the keyword occurs. English at word boundaries, Odia as a substring (suffixes attach). */
function spans(text: string, word: string): [number, number][] {
  const out: [number, number][] = [];
  if (isAscii(word)) {
    const re = new RegExp(`(^|[^a-z])(${esc(word)})(?![a-z])`, "g");
    for (let m = re.exec(text); m; m = re.exec(text)) {
      const s = m.index + m[1].length;
      out.push([s, s + m[2].length]);
      re.lastIndex = s + m[2].length;
    }
  } else {
    for (let i = text.indexOf(word); i >= 0; i = text.indexOf(word, i + word.length)) out.push([i, i + word.length]);
  }
  return out;
}

const NEG_EN = /(^|[^a-z])(no|not|never|nahi|nahin|none|without|negative|denies)(?![a-z])|n't/;
const NEG_OR = /ନାହ|ନୁହ|ନେଗେଟିଭ|(^|\s)ନା(\s|$)|[ୁଉ]ନି(\s|$)|ମନା/;
export function hasNegation(text: string): boolean {
  return NEG_EN.test(text) || NEG_OR.test(text);
}

/** Split into clauses on punctuation and "and/but/ଏବଂ/କିନ୍ତୁ/ଓ"; a decimal point is kept. */
export function clauses(text: string): string[] {
  return text
    .split(/[,;!?।|\n]|\.(?!\d)|\s(?:and|but|also|ଏବଂ|କିନ୍ତୁ|ଓ|ଆଉ)\s/)
    .map((c) => c.trim())
    .filter(Boolean);
}

type Num = { v: number; unit: string; start: number; end: number };
const UNIT_RE =
  /^\s*(°\s*f|°\s*c|°|degrees?|ଡିଗ୍ରୀ|ଡିଗ୍ରି|fahrenheit|ଫାରେନହାଇଟ|celsius|days?|ଦିନ|weeks?|ସପ୍ତାହ|months?|ମାସ|years?|yrs?|ବର୍ଷ|kgs?|kilos?|କିଲୋ|କେଜି|grams?|gm|g(?![a-z])|ଗ୍ରାମ|\/\s*min|per minute|a minute|ମିନିଟ)/;
function unitOf(raw: string): string {
  if (!raw) return "";
  if (/f|ଫାରେନ/.test(raw)) return "f";
  if (/°|degree|ଡିଗ୍ରୀ|ଡିଗ୍ରି|^c$|celsius/.test(raw)) return "deg";
  if (/day|ଦିନ/.test(raw)) return "days";
  if (/week|ସପ୍ତାହ/.test(raw)) return "weeks";
  if (/month|ମାସ/.test(raw)) return "months";
  if (/year|yr|ବର୍ଷ/.test(raw)) return "years";
  if (/kg|kilo|କିଲୋ|କେଜି/.test(raw)) return "kg";
  if (/gram|gm|^g$|ଗ୍ରାମ/.test(raw)) return "g";
  if (/min|ମିନିଟ/.test(raw)) return "permin";
  return "";
}
function numbers(c: string): Num[] {
  const out: Num[] = [];
  const re = /\d+(?:\.\d+)?/g;
  for (let m = re.exec(c); m; m = re.exec(c)) {
    const end = m.index + m[0].length;
    const u = UNIT_RE.exec(c.slice(end));
    // check "c" alone only right after the number, so "35.2 c" works but "38 cough" does not
    let raw = u ? u[1].replace(/\s+/g, "") : "";
    if (!raw && /^\s*c(?![a-z])/.test(c.slice(end))) raw = "c";
    out.push({ v: Number(m[0]), unit: unitOf(raw), start: m.index, end });
  }
  return out;
}

const has = (c: string, words: string[]) => words.some((w) => spans(c, norm(w)).length > 0);
const KW = {
  temp: ["temp", "temperature", "fever", "degree", "°", "ତାପମାତ୍ରା", "ତାପ", "ଟେମ୍ପରେଚର", "ଟେମ୍ପେରେଚର", "ଜ୍ୱର", "ଡିଗ୍ରୀ", "ଡିଗ୍ରି"],
  breaths: ["breath", "breaths", "breathing", "respiratory", "respiration", "ଶ୍ୱାସ", "ନିଶ୍ୱାସ", "ପ୍ରଶ୍ୱାସ"],
  hb: ["hb", "haemoglobin", "hemoglobin", "ହିମୋଗ୍ଲୋବିନ", "ଏଚବି"],
  weight: ["weight", "wt", "weighs", "ଓଜନ"],
  age: ["age", "aged", "old", "ବୟସ"],
  fever: ["fever", "ଜ୍ୱର"],
  cough: ["cough", "coughing", "କାଶ", "କାଶି"],
  bp: ["bp", "blood pressure", "ରକ୍ତଚାପ", "ବିପି"],
};
const BP_RE = /(\d{2,3})\s*(?:\/|by|over|upon|on|ଉପରେ|ବାଇ|ବାଏ|ବାୟ)\s*(\d{2,3})(?!\d)/;

const round1 = (x: number) => Math.round(x * 10) / 10;

function readNumbers(c: string, ids: Set<string>, out: VoiceAnswers) {
  let text = c;
  if (ids.has("bp_sys")) {
    const m = BP_RE.exec(text);
    if (m) {
      const sys = Number(m[1]);
      const dia = Number(m[2]);
      if (sys >= 50 && sys <= 260 && dia >= 30 && dia <= 180 && sys > dia) {
        out.bp_sys = sys;
        out.bp_dia = dia;
        text = text.slice(0, m.index) + " ".repeat(m[0].length) + text.slice(m.index + m[0].length);
      }
    }
  }
  const nums = numbers(text);
  const take = (n: Num) => nums.splice(nums.indexOf(n), 1);
  const durationDays = (n: Num) => (n.unit === "weeks" ? n.v * 7 : n.unit === "days" ? n.v : undefined);

  // durations first, so "fever for 8 days" is not read as a temperature
  for (const n of [...nums]) {
    const d = durationDays(n);
    if (d === undefined) continue;
    if (ids.has("cough_days") && has(text, KW.cough)) out.cough_days = d;
    else if (ids.has("fever_days") && has(text, KW.fever)) out.fever_days = d;
    else continue;
    take(n);
  }
  if (ids.has("temp")) {
    const hint = has(text, KW.temp);
    for (const n of [...nums]) {
      if (n.unit && n.unit !== "deg" && n.unit !== "f") continue;
      if (!hint && !n.unit) continue;
      let v: number | undefined;
      if (n.unit === "f" || (n.v >= 86 && n.v <= 113)) v = n.v >= 86 && n.v <= 113 ? round1(((n.v - 32) * 5) / 9) : undefined;
      else if (n.v >= 30 && n.v <= 45) v = n.v;
      if (v !== undefined) {
        out.temp = v;
        take(n);
        break;
      }
    }
  }
  if (ids.has("breaths")) {
    const hint = has(text, KW.breaths);
    const n = nums.find((x) => (x.unit === "permin" || (hint && !x.unit)) && x.v >= 5 && x.v <= 150 && Number.isInteger(x.v));
    if (n) {
      out.breaths = n.v;
      take(n);
    }
  }
  if (ids.has("hb") && has(text, KW.hb)) {
    const n = nums.find((x) => (!x.unit || x.unit === "g") && x.v >= 2 && x.v <= 20);
    if (n) {
      out.hb = n.v;
      take(n);
    }
  }
  if (ids.has("weight")) {
    const hint = has(text, KW.weight);
    const n = nums.find((x) => x.unit === "kg" || x.unit === "g" || (hint && !x.unit));
    if (n) {
      const g = n.unit === "kg" || (!n.unit && n.v < 10) ? Math.round(n.v * 1000) : n.v;
      if (g >= 300 && g <= 7000) {
        out.weight = g;
        take(n);
      }
    }
  }
  if (ids.has("age_months")) {
    const n = nums.find((x) => x.unit === "months" || (x.unit === "years" && has(text, KW.age.concat(["child", "ପିଲା", "ଶିଶୁ"]))));
    if (n) {
      const m = n.unit === "years" ? n.v * 12 : n.v;
      if (m >= 2 && m <= 59) {
        out.age_months = m;
        take(n);
      }
    }
  }
  if (ids.has("age")) {
    const hint = has(text, KW.age);
    const n = nums.find((x) => x.unit === "years" || (hint && !x.unit));
    if (n && n.v >= 10 && n.v <= 60) {
      out.age = n.v;
      take(n);
    }
  }
}

/**
 * Map a spoken description to checklist answers for this visit type.
 * Only items that appear in CHECKLISTS[type] are filled; numbers outside the item's
 * range are ignored. Later clauses win over earlier ones.
 */
export function parseVisitSpeech(type: VisitType, transcript: string): VoiceResult {
  const items = CHECKLISTS[type];
  const ids = new Set(items.map((i) => i.id));
  const yesno = items.filter((i) => i.type === "yesno" && VOICE_WORDS[i.id]);
  const answers: VoiceAnswers = {};

  for (const c of clauses(normaliseSpeech(transcript))) {
    // Find every keyword of this visit's items, then strip them all before looking for negation,
    // so "ପିଉନାହିଁ" (itself a sign) does not negate a different sign in the same clause.
    const hits: { id: string; sense: boolean; span: [number, number] }[] = [];
    for (const it of yesno) {
      const w = VOICE_WORDS[it.id];
      for (const [list, sense] of [[w.yes, true], [w.no ?? [], false]] as const) {
        for (const word of list) for (const sp of spans(c, norm(word))) hits.push({ id: it.id, sense, span: sp });
      }
    }
    let rest = c;
    for (const h of hits) rest = rest.slice(0, h.span[0]) + " ".repeat(h.span[1] - h.span[0]) + rest.slice(h.span[1]);
    const negated = hasNegation(rest);
    for (const it of yesno) {
      const mine = hits.filter((h) => h.id === it.id);
      if (!mine.length) continue;
      const sense = mine.some((h) => h.sense) ? true : false; // a "present" phrase wins over an "absent" one
      answers[it.id] = negated ? !sense : sense;
    }
    readNumbers(c, ids, answers);
  }

  // Clamp to each number item's range.
  for (const it of items) {
    if (it.type !== "number" || !(it.id in answers)) continue;
    const v = answers[it.id] as number;
    if (!(v >= it.min && v <= it.max)) delete answers[it.id];
  }
  return { answers, filled: items.map((i) => i.id).filter((id) => id in answers) };
}
