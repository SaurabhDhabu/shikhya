import { describe, expect, it } from "vitest";
import { asciiDigits, clauses, hasNegation, parseVisitSpeech } from "./voice";
import { evaluate } from "./rules";

const p = parseVisitSpeech;

describe("digits and clauses", () => {
  it("converts Odia and Devanagari digits", () => {
    expect(asciiDigits("୩୫.୨ ଓ ୧୪୦")).toBe("35.2 ଓ 140");
    expect(asciiDigits("१२०")).toBe("120");
  });
  it("keeps a decimal point inside a clause", () => {
    expect(clauses("temp 35.2. bleeding")).toEqual(["temp 35.2", "bleeding"]);
  });
  it("finds Odia and English negation", () => {
    expect(hasNegation("ରକ୍ତସ୍ରାବ ନାହିଁ")).toBe(true);
    expect(hasNegation("no fits")).toBe(true);
    expect(hasNegation("doesn't")).toBe(true);
    expect(hasNegation("baby is fine")).toBe(false);
  });
});

describe("newborn", () => {
  it("the spoken example: ଶିଶୁ ଦୁଧ ପିଉନାହିଁ, ଦେହ ଥଣ୍ଡା, ତାପମାତ୍ରା ୩୫.୨", () => {
    const r = p("newborn", "ଶିଶୁ ଦୁଧ ପିଉନାହିଁ, ଦେହ ଥଣ୍ଡା, ତାପମାତ୍ରା ୩୫.୨");
    expect(r.answers).toEqual({ not_feeding: true, temp: 35.2 });
    expect(r.filled).toEqual(["not_feeding", "temp"]);
    expect(evaluate("newborn", r.answers).level).toBe("red");
  });
  it("feeding well means not_feeding = no", () => {
    expect(p("newborn", "baby is feeding well").answers.not_feeding).toBe(false);
  });
  it("Odia breathing rate and weight in kg", () => {
    const r = p("newborn", "ଶ୍ୱାସ ମିନିଟରେ ୬୫ ଥର, ଓଜନ ୧.୭ କିଲୋ");
    expect(r.answers.breaths).toBe(65);
    expect(r.answers.weight).toBe(1700);
  });
  it("breaths from 'per minute' without the word breathing", () => {
    expect(p("newborn", "62 per minute").answers.breaths).toBe(62);
  });
  it("a sign in one clause is not negated by ପିଉନାହିଁ in the same clause", () => {
    const r = p("newborn", "ଦୁଧ ପିଉନାହିଁ ଖିଚୁଣି ହେଉଛି");
    expect(r.answers.not_feeding).toBe(true);
    expect(r.answers.convulsions).toBe(true);
  });
  it("giving water flips exclusive breastfeeding to no; 'not giving water' to yes", () => {
    expect(p("newborn", "they are giving water").answers.exclusive_bf).toBe(false);
    expect(p("newborn", "not giving water").answers.exclusive_bf).toBe(true);
  });
  it("Fahrenheit temperature is converted", () => {
    expect(p("newborn", "temperature 99.5 F").answers.temp).toBe(37.5);
  });
});

describe("pregnancy and after delivery", () => {
  it("BP '140 by 90'", () => {
    const r = p("anc", "BP 140 by 90");
    expect(r.answers).toMatchObject({ bp_sys: 140, bp_dia: 90 });
    expect(evaluate("anc", r.answers).level).toBe("amber");
  });
  it("BP in Odia: ୧୪୦ ଉପରେ ୯୦ and 160/110", () => {
    expect(p("anc", "ରକ୍ତଚାପ ୧୪୦ ଉପରେ ୯୦").answers).toMatchObject({ bp_sys: 140, bp_dia: 90 });
    expect(p("pnc", "bp 160/110").answers).toMatchObject({ bp_sys: 160, bp_dia: 110 });
  });
  it("negation: 'no bleeding' and 'ରକ୍ତସ୍ରାବ ନାହିଁ' set bleeding = no", () => {
    expect(p("anc", "no bleeding").answers.bleeding).toBe(false);
    expect(p("anc", "ରକ୍ତସ୍ରାବ ନାହିଁ").answers.bleeding).toBe(false);
  });
  it("negation is scoped to its clause", () => {
    const r = p("anc", "no bleeding but she had fits");
    expect(r.answers.bleeding).toBe(false);
    expect(r.answers.convulsions).toBe(true);
  });
  it("IFA not taken: flag-on-no item gets false", () => {
    const r = p("anc", "IFA ଖାଉନାହିଁ");
    expect(r.answers.ifa).toBe(false);
    expect(evaluate("anc", r.answers).flags.map((f) => f.itemId)).toContain("ifa");
  });
  it("Hb, age and fever temperature", () => {
    const r = p("anc", "hb 6.5, age 17 years, fever 38.5 degree");
    expect(r.answers).toMatchObject({ hb: 6.5, age: 17, temp: 38.5 });
  });
  it("Odia headache with blurred vision and swelling", () => {
    const r = p("anc", "ମୁଣ୍ଡବିନ୍ଧା ଓ ଝାପସା ଦେଖୁଛନ୍ତି, ମୁହଁ ଫୁଲିଯାଇଛି");
    expect(r.answers).toMatchObject({ headache_vision: true, swelling: true });
  });
  it("PNC heavy bleeding", () => {
    expect(p("pnc", "heavy bleeding with clots").answers.heavy_bleeding).toBe(true);
  });
});

describe("sick child", () => {
  it("fever for 8 days is a duration, not a temperature", () => {
    const r = p("child", "fever for 8 days");
    expect(r.answers.fever_days).toBe(8);
    expect(r.answers.temp).toBeUndefined();
  });
  it("cough for 3 weeks is 21 days; age in months", () => {
    const r = p("child", "କାଶ ୩ ସପ୍ତାହ, ବୟସ ୮ ମାସ");
    expect(r.answers.cough_days).toBe(21);
    expect(r.answers.age_months).toBe(8);
  });
  it("diarrhoea with sunken eyes and drinks poorly gives RED", () => {
    const r = p("child", "ତରଳ ଝାଡ଼ା, sunken eyes, drinks poorly");
    expect(evaluate("child", r.answers).level).toBe("red");
  });
  it("RDT negative is no", () => {
    expect(p("child", "RDT negative").answers.rdt_positive).toBe(false);
  });
});

describe("safety", () => {
  it("items of other visit types are never filled", () => {
    expect(p("anc", "baby not feeding, breathing 70").filled).toEqual([]);
  });
  it("out-of-range numbers are ignored", () => {
    expect(p("newborn", "temperature 55").answers.temp).toBeUndefined();
    expect(p("anc", "bp 300 by 90").answers.bp_sys).toBeUndefined();
  });
  it("empty or unrelated speech fills nothing", () => {
    expect(p("child", "").filled).toEqual([]);
    expect(p("child", "hello, the weather is nice").filled).toEqual([]);
  });
});
