/**
 * ASHA home-visit checklist: deterministic danger-sign rules. No AI, no I/O.
 *
 * It never diagnoses. It flags danger signs (RED: refer now, call 108) and signs
 * the supervising ANM should review (AMBER: within 24 hours), following NHM ASHA
 * training modules 6-7 / ANC guidance, HBNC and IMNCI thresholds. It never outputs
 * a medicine dose.
 */
import { EN, type StringKey } from "./strings.en";
import ORJSON from "./strings.or.json";

const OR = ORJSON as Partial<Record<string, string>>;

export type VisitType = "anc" | "pnc" | "newborn" | "child";
export type Level = "red" | "amber" | "green";
export type Answers = Record<string, boolean | number | null | undefined>;

export type YesNoItem = { id: string; type: "yesno"; key: StringKey; en: string; or: string; flagOn: "yes" | "no" };
export type NumberItem = {
  id: string;
  type: "number";
  key: StringKey;
  en: string;
  or: string;
  unit: string;
  min: number;
  max: number;
  step: number;
};
export type Item = YesNoItem | NumberItem;

export type Flag = {
  itemId: string;
  level: Exclude<Level, "green">;
  en: string;
  or: string;
  action_en: string;
  action_or: string;
  source: string;
};
export type Result = { level: Level; flags: Flag[]; advice_en: string; advice_or: string };

export const LEVEL_RANK: Record<Level, number> = { green: 0, amber: 1, red: 2 };

export const SOURCES: Record<VisitType, string> = {
  anc: "NHM ASHA Module 6–7 · ANC danger signs",
  pnc: "NHM ASHA Module 6–7 · PNC / HBNC",
  newborn: "NHM HBNC guidelines (ASHA Module 6–7)",
  child: "IMNCI (MoHFW)",
};

/** Odia for a key; falls back to English so the page never shows a blank. */
export function tr(key: StringKey): string {
  return OR[key] || EN[key];
}

const yn = (id: string, key: StringKey, flagOn: "yes" | "no" = "yes"): YesNoItem => ({
  id,
  type: "yesno",
  key,
  en: EN[key],
  or: tr(key),
  flagOn,
});
const num = (id: string, key: StringKey, unit: string, min: number, max: number, step = 1): NumberItem => ({
  id,
  type: "number",
  key,
  en: EN[key],
  or: tr(key),
  unit,
  min,
  max,
  step,
});

export const CHECKLISTS: Record<VisitType, Item[]> = {
  anc: [
    yn("bleeding", "anc.bleeding"),
    yn("convulsions", "anc.convulsions"),
    yn("headache_vision", "anc.headache_vision"),
    yn("breathing", "anc.breathing"),
    yn("leaking", "anc.leaking"),
    yn("abdominal_pain", "anc.abdominal_pain"),
    yn("movements", "anc.movements"),
    num("temp", "anc.temp", "°C", 30, 45, 0.1),
    num("bp_sys", "anc.bp_sys", "mmHg", 50, 260),
    num("bp_dia", "anc.bp_dia", "mmHg", 30, 180),
    num("hb", "anc.hb", "g/dL", 2, 20, 0.1),
    yn("swelling", "anc.swelling"),
    yn("registered", "anc.registered", "no"),
    yn("ifa", "anc.ifa", "no"),
    num("age", "anc.age", "years", 10, 60),
    yn("prev_complication", "anc.prev_complication"),
    yn("twins", "anc.twins"),
  ],
  pnc: [
    yn("heavy_bleeding", "pnc.heavy_bleeding"),
    yn("convulsions", "anc.convulsions"),
    num("temp", "anc.temp", "°C", 30, 45, 0.1),
    yn("foul_discharge", "pnc.foul_discharge"),
    yn("headache_vision", "pnc.headache_vision"),
    yn("breathing", "anc.breathing"),
    yn("abdominal_pain", "anc.abdominal_pain"),
    yn("unconscious", "pnc.unconscious"),
    num("bp_sys", "anc.bp_sys", "mmHg", 50, 260),
    num("bp_dia", "anc.bp_dia", "mmHg", 30, 180),
    yn("swelling", "anc.swelling"),
    yn("urine_pain", "pnc.urine_pain"),
    yn("breast", "pnc.breast"),
    yn("sad", "pnc.sad"),
    yn("ifa", "anc.ifa", "no"),
    yn("home_delivery", "pnc.home_delivery"),
  ],
  newborn: [
    yn("not_feeding", "nb.not_feeding"),
    yn("convulsions", "nb.convulsions"),
    num("breaths", "nb.breaths", "/min", 5, 150),
    yn("chest_indrawing", "nb.chest_indrawing"),
    num("temp", "nb.temp", "°C", 30, 43, 0.1),
    yn("lethargic", "nb.lethargic"),
    yn("jaundice", "nb.jaundice"),
    yn("bleeding", "nb.bleeding"),
    num("weight", "nb.weight", "g", 300, 7000, 10),
    yn("cord", "nb.cord"),
    yn("pustules", "nb.pustules"),
    yn("exclusive_bf", "nb.exclusive_bf", "no"),
    yn("eyes", "nb.eyes"),
  ],
  child: [
    num("age_months", "ch.age_months", "months", 2, 59),
    yn("unable_drink", "ch.unable_drink"),
    yn("vomits_all", "ch.vomits_all"),
    yn("convulsions", "ch.convulsions"),
    yn("lethargic", "ch.lethargic"),
    yn("chest_indrawing", "ch.chest_indrawing"),
    yn("stiff_neck", "ch.stiff_neck"),
    num("breaths", "ch.breaths", "/min", 5, 150),
    yn("diarrhoea", "ch.diarrhoea"),
    yn("sunken_eyes", "ch.sunken_eyes"),
    yn("drinks_poorly", "ch.drinks_poorly"),
    yn("pinch_very_slow", "ch.pinch_very_slow"),
    yn("restless", "ch.restless"),
    yn("drinks_eagerly", "ch.drinks_eagerly"),
    yn("blood_stool", "ch.blood_stool"),
    num("fever_days", "ch.fever_days", "days", 0, 365),
    yn("rdt_positive", "ch.rdt_positive"),
    num("cough_days", "ch.cough_days", "days", 0, 365),
  ],
};

/** A usable positive number, or undefined for blank / NaN / zero / negative. */
function n(a: Answers, id: string): number | undefined {
  const v = a[id];
  return typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined;
}
const yes = (a: Answers, id: string) => a[id] === true;
const no = (a: Answers, id: string) => a[id] === false;

function flag(
  t: VisitType,
  itemId: string,
  level: "red" | "amber",
  textKey: StringKey,
  extraKey?: StringKey,
): Flag {
  const base: StringKey = level === "red" ? "action.red" : "action.amber";
  return {
    itemId,
    level,
    en: EN[textKey],
    or: tr(textKey),
    action_en: extraKey ? `${EN[base]} ${EN[extraKey]}` : EN[base],
    action_or: extraKey ? `${tr(base)} ${tr(extraKey)}` : tr(base),
    source: SOURCES[t],
  };
}

function ancFlags(a: Answers): Flag[] {
  const f: Flag[] = [];
  const red = (id: string, key: StringKey) => f.push(flag("anc", id, "red", key));
  const amber = (id: string, key: StringKey) => f.push(flag("anc", id, "amber", key));

  for (const id of ["bleeding", "convulsions", "headache_vision", "breathing", "leaking", "abdominal_pain", "movements"]) {
    if (yes(a, id)) red(id, `anc.${id}` as StringKey);
  }
  const temp = n(a, "temp");
  if (temp !== undefined && temp >= 38.0) red("temp", "anc.flag.temp");

  const sys = n(a, "bp_sys");
  const dia = n(a, "bp_dia");
  if ((sys ?? 0) >= 160 || (dia ?? 0) >= 110) red("bp", "anc.flag.bp.red");
  else if ((sys ?? 0) >= 140 || (dia ?? 0) >= 90) amber("bp", "anc.flag.bp.amber");

  const hb = n(a, "hb");
  if (hb !== undefined && hb < 7) red("hb", "anc.flag.hb.red");
  else if (hb !== undefined && hb < 11) amber("hb", "anc.flag.hb.amber");

  if (yes(a, "swelling")) amber("swelling", "anc.swelling");
  if (no(a, "registered")) amber("registered", "anc.flag.registered");
  if (no(a, "ifa")) amber("ifa", "anc.flag.ifa");
  const age = n(a, "age");
  if (age !== undefined && (age < 18 || age > 35)) amber("age", "anc.flag.age");
  if (yes(a, "prev_complication")) amber("prev_complication", "anc.prev_complication");
  if (yes(a, "twins")) amber("twins", "anc.twins");
  return f;
}

/** Mother after delivery, up to 42 days (NHM ASHA Module 6–7, PNC / HBNC). */
function pncFlags(a: Answers): Flag[] {
  const f: Flag[] = [];
  const red = (id: string, key: StringKey) => f.push(flag("pnc", id, "red", key));
  const amber = (id: string, key: StringKey) => f.push(flag("pnc", id, "amber", key));

  const RED_YN: [string, StringKey][] = [
    ["heavy_bleeding", "pnc.heavy_bleeding"],
    ["convulsions", "anc.convulsions"],
    ["foul_discharge", "pnc.foul_discharge"],
    ["headache_vision", "pnc.headache_vision"],
    ["breathing", "anc.breathing"],
    ["abdominal_pain", "anc.abdominal_pain"],
    ["unconscious", "pnc.unconscious"],
  ];
  for (const [id, key] of RED_YN) if (yes(a, id)) red(id, key);
  const temp = n(a, "temp");
  if (temp !== undefined && temp >= 38.0) red("temp", "anc.flag.temp");

  const sys = n(a, "bp_sys");
  const dia = n(a, "bp_dia");
  if ((sys ?? 0) >= 160 || (dia ?? 0) >= 110) red("bp", "anc.flag.bp.red");
  else if ((sys ?? 0) >= 140 || (dia ?? 0) >= 90) amber("bp", "anc.flag.bp.amber");

  if (yes(a, "swelling")) amber("swelling", "anc.swelling");
  if (yes(a, "urine_pain")) amber("urine_pain", "pnc.urine_pain");
  if (yes(a, "breast")) amber("breast", "pnc.breast");
  if (yes(a, "sad")) amber("sad", "pnc.sad");
  if (no(a, "ifa")) amber("ifa", "anc.flag.ifa");
  if (yes(a, "home_delivery")) amber("home_delivery", "pnc.home_delivery");
  return f;
}

function newbornFlags(a: Answers): Flag[] {
  const f: Flag[] = [];
  const red = (id: string, key: StringKey) => f.push(flag("newborn", id, "red", key));

  for (const id of ["not_feeding", "convulsions", "chest_indrawing", "lethargic", "jaundice", "bleeding"]) {
    if (yes(a, id)) red(id, `nb.${id}` as StringKey);
  }
  const br = n(a, "breaths");
  if (br !== undefined && br >= 60) red("breaths", "nb.flag.breaths");
  const temp = n(a, "temp");
  if (temp !== undefined && temp >= 37.5) red("temp", "nb.flag.temp.high");
  else if (temp !== undefined && temp < 35.5) red("temp", "nb.flag.temp.low");

  const w = n(a, "weight");
  if (w !== undefined && w < 1800) red("weight", "nb.flag.weight.red");
  else if (w !== undefined && w < 2500) f.push(flag("newborn", "weight", "amber", "nb.flag.weight.amber", "action.amber.lbw"));

  if (yes(a, "cord")) f.push(flag("newborn", "cord", "amber", "nb.cord"));
  if (yes(a, "pustules")) f.push(flag("newborn", "pustules", "amber", "nb.pustules"));
  if (no(a, "exclusive_bf")) f.push(flag("newborn", "exclusive_bf", "amber", "nb.flag.exclusive_bf"));
  if (yes(a, "eyes")) f.push(flag("newborn", "eyes", "amber", "nb.eyes"));
  return f;
}

/** IMNCI fast-breathing cut-off: 50/min under 12 months, 40/min from 12 months. Unknown age: the stricter 40. */
export function fastBreathingCutoff(ageMonths: number | undefined): number {
  return ageMonths !== undefined && ageMonths < 12 ? 50 : 40;
}

function childFlags(a: Answers): Flag[] {
  const f: Flag[] = [];
  const red = (id: string, key: StringKey) => f.push(flag("child", id, "red", key));
  const amber = (id: string, key: StringKey, extra?: StringKey) => f.push(flag("child", id, "amber", key, extra));

  for (const id of ["unable_drink", "vomits_all", "convulsions", "lethargic", "chest_indrawing", "stiff_neck"]) {
    if (yes(a, id)) red(id, `ch.${id}` as StringKey);
  }

  const diarrhoea = yes(a, "diarrhoea");
  const severe = diarrhoea && yes(a, "sunken_eyes") && (yes(a, "drinks_poorly") || yes(a, "pinch_very_slow"));
  if (severe) red("severe_dehydration", "ch.flag.severe_dehydration");
  else if (diarrhoea) {
    // IMNCI "some dehydration": two or more of these signs.
    const signs = ["restless", "sunken_eyes", "drinks_eagerly", "pinch_very_slow"].filter((id) => yes(a, id)).length;
    if (signs >= 2) amber("some_dehydration", "ch.flag.some_dehydration", "action.amber.ors");
  }

  const br = n(a, "breaths");
  if (br !== undefined && br >= fastBreathingCutoff(n(a, "age_months"))) amber("breaths", "ch.flag.breaths");
  if (yes(a, "blood_stool")) amber("blood_stool", "ch.blood_stool");
  const fever = n(a, "fever_days");
  if (fever !== undefined && fever > 7) amber("fever_days", "ch.flag.fever_days");
  if (yes(a, "rdt_positive")) amber("rdt_positive", "ch.rdt_positive", "action.amber.malaria");
  const cough = n(a, "cough_days");
  if (cough !== undefined && cough > 14) amber("cough_days", "ch.flag.cough_days", "action.amber.tb");
  return f;
}

const ADVICE: Record<VisitType, StringKey> = { anc: "advice.anc", pnc: "advice.pnc", newborn: "advice.newborn", child: "advice.child" };

export function evaluate(visitType: VisitType, answers: Answers): Result {
  const flags =
    visitType === "anc"
      ? ancFlags(answers)
      : visitType === "pnc"
        ? pncFlags(answers)
        : visitType === "newborn" ? newbornFlags(answers) : childFlags(answers);
  // Red flags first, then amber, keeping checklist order within a level.
  flags.sort((x, y) => LEVEL_RANK[y.level] - LEVEL_RANK[x.level]);
  const level: Level = flags.some((x) => x.level === "red") ? "red" : flags.length ? "amber" : "green";
  return { level, flags, advice_en: EN[ADVICE[visitType]], advice_or: tr(ADVICE[visitType]) };
}
