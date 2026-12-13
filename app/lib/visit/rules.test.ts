import { describe, expect, it } from "vitest";
import { CHECKLISTS, LEVEL_RANK, evaluate, type Answers, type VisitType } from "./rules";
import OR from "./strings.or.json";
import { EN } from "./strings.en";

const level = (t: VisitType, a: Answers) => evaluate(t, a).level;
const flagIds = (t: VisitType, a: Answers) => evaluate(t, a).flags.map((f) => f.itemId);

describe("green when nothing is entered", () => {
  it.each(["anc", "pnc", "newborn", "child"] as VisitType[])("%s with no answers is green with advice", (t) => {
    const r = evaluate(t, {});
    expect(r.level).toBe("green");
    expect(r.flags).toHaveLength(0);
    expect(r.advice_en.length).toBeGreaterThan(10);
    expect(r.advice_or.length).toBeGreaterThan(5);
  });
});

describe("pregnancy (ANC)", () => {
  it("BP 139/89 green, 140/90 amber, 160/90 red, 150/110 red", () => {
    expect(level("anc", { bp_sys: 139, bp_dia: 89 })).toBe("green");
    expect(level("anc", { bp_sys: 140, bp_dia: 80 })).toBe("amber");
    expect(level("anc", { bp_sys: 120, bp_dia: 90 })).toBe("amber");
    expect(level("anc", { bp_sys: 140, bp_dia: 90 })).toBe("amber");
    expect(level("anc", { bp_sys: 159, bp_dia: 109 })).toBe("amber");
    expect(level("anc", { bp_sys: 160, bp_dia: 90 })).toBe("red");
    expect(level("anc", { bp_sys: 150, bp_dia: 110 })).toBe("red");
  });
  it("BP gives one flag, not both a red and an amber", () => {
    const r = evaluate("anc", { bp_sys: 170, bp_dia: 115 });
    expect(r.flags.filter((f) => f.itemId === "bp")).toHaveLength(1);
  });
  it("Hb 6.9 red, 7 amber, 10.9 amber, 11 green", () => {
    expect(level("anc", { hb: 6.9 })).toBe("red");
    expect(level("anc", { hb: 7 })).toBe("amber");
    expect(level("anc", { hb: 10.9 })).toBe("amber");
    expect(level("anc", { hb: 11 })).toBe("green");
  });
  it("fever 37.9 green, 38.0 red", () => {
    expect(level("anc", { temp: 37.9 })).toBe("green");
    expect(level("anc", { temp: 38.0 })).toBe("red");
  });
  it("age 17 amber, 18 and 35 green, 36 amber", () => {
    expect(level("anc", { age: 17 })).toBe("amber");
    expect(level("anc", { age: 18 })).toBe("green");
    expect(level("anc", { age: 35 })).toBe("green");
    expect(level("anc", { age: 36 })).toBe("amber");
  });
  it.each(["bleeding", "convulsions", "headache_vision", "breathing", "leaking", "abdominal_pain", "movements"])(
    "%s = yes is red",
    (id) => expect(level("anc", { [id]: true })).toBe("red"),
  );
  it.each(["swelling", "prev_complication", "twins"])("%s = yes is amber", (id) =>
    expect(level("anc", { [id]: true })).toBe("amber"),
  );
  it("registered / IFA flag only when answered no", () => {
    expect(level("anc", { registered: true, ifa: true })).toBe("green");
    expect(level("anc", { registered: false })).toBe("amber");
    expect(level("anc", { ifa: false })).toBe("amber");
  });
});

describe("mother after delivery (PNC)", () => {
  it("fever 37.9 green, 38.0 red", () => {
    expect(level("pnc", { temp: 37.9 })).toBe("green");
    expect(level("pnc", { temp: 38.0 })).toBe("red");
  });
  it("BP 139/89 green, 140/x amber, x/90 amber, 159/109 amber, 160/x red, x/110 red", () => {
    expect(level("pnc", { bp_sys: 139, bp_dia: 89 })).toBe("green");
    expect(level("pnc", { bp_sys: 140, bp_dia: 70 })).toBe("amber");
    expect(level("pnc", { bp_sys: 120, bp_dia: 90 })).toBe("amber");
    expect(level("pnc", { bp_sys: 159, bp_dia: 109 })).toBe("amber");
    expect(level("pnc", { bp_sys: 160, bp_dia: 80 })).toBe("red");
    expect(level("pnc", { bp_sys: 130, bp_dia: 110 })).toBe("red");
    expect(evaluate("pnc", { bp_sys: 170, bp_dia: 120 }).flags.filter((f) => f.itemId === "bp")).toHaveLength(1);
  });
  it.each(["heavy_bleeding", "convulsions", "foul_discharge", "headache_vision", "breathing", "abdominal_pain", "unconscious"])(
    "%s = yes is red",
    (id) => expect(level("pnc", { [id]: true })).toBe("red"),
  );
  it.each(["swelling", "urine_pain", "breast", "sad", "home_delivery"])("%s = yes is amber", (id) =>
    expect(level("pnc", { [id]: true })).toBe("amber"),
  );
  it("IFA flags only when answered no; source is PNC", () => {
    expect(level("pnc", { ifa: true })).toBe("green");
    const r = evaluate("pnc", { ifa: false });
    expect(r.level).toBe("amber");
    expect(r.flags[0].source).toBe("NHM ASHA Module 6–7 · PNC / HBNC");
  });
  it("red beats amber", () => {
    expect(level("pnc", { sad: true, heavy_bleeding: true })).toBe("red");
  });
});

describe("newborn (HBNC)", () => {
  it("temperature 35.4 red, 35.5 green, 37.4 green, 37.5 red", () => {
    expect(level("newborn", { temp: 35.4 })).toBe("red");
    expect(level("newborn", { temp: 35.5 })).toBe("green");
    expect(level("newborn", { temp: 37.4 })).toBe("green");
    expect(level("newborn", { temp: 37.5 })).toBe("red");
  });
  it("weight 1799 red, 1800 amber, 2499 amber, 2500 green", () => {
    expect(level("newborn", { weight: 1799 })).toBe("red");
    expect(level("newborn", { weight: 1800 })).toBe("amber");
    expect(level("newborn", { weight: 2499 })).toBe("amber");
    expect(level("newborn", { weight: 2500 })).toBe("green");
  });
  it("breathing 59 green, 60 red", () => {
    expect(level("newborn", { breaths: 59 })).toBe("green");
    expect(level("newborn", { breaths: 60 })).toBe("red");
  });
  it.each(["not_feeding", "convulsions", "chest_indrawing", "lethargic", "jaundice", "bleeding"])(
    "%s = yes is red",
    (id) => expect(level("newborn", { [id]: true })).toBe("red"),
  );
  it.each(["cord", "pustules", "eyes"])("%s = yes is amber", (id) =>
    expect(level("newborn", { [id]: true })).toBe("amber"),
  );
  it("exclusive breastfeeding: no is amber, yes is green", () => {
    expect(level("newborn", { exclusive_bf: false })).toBe("amber");
    expect(level("newborn", { exclusive_bf: true })).toBe("green");
  });
});

describe("sick child 2 months to 5 years (IMNCI)", () => {
  it("fast breathing at 6 months: 49 green, 50 amber", () => {
    expect(level("child", { age_months: 6, breaths: 49 })).toBe("green");
    expect(level("child", { age_months: 6, breaths: 50 })).toBe("amber");
  });
  it("fast breathing at 24 months: 39 green, 40 amber", () => {
    expect(level("child", { age_months: 24, breaths: 39 })).toBe("green");
    expect(level("child", { age_months: 24, breaths: 40 })).toBe("amber");
  });
  it("age 11 months uses 50, age 12 months uses 40", () => {
    expect(level("child", { age_months: 11, breaths: 45 })).toBe("green");
    expect(level("child", { age_months: 12, breaths: 45 })).toBe("amber");
  });
  it("breathing with no age uses the stricter 40 cut-off", () => {
    expect(level("child", { breaths: 39 })).toBe("green");
    expect(level("child", { breaths: 40 })).toBe("amber");
  });
  it.each(["unable_drink", "vomits_all", "convulsions", "lethargic", "chest_indrawing", "stiff_neck"])(
    "%s = yes is red",
    (id) => expect(level("child", { [id]: true })).toBe("red"),
  );
  it("severe dehydration: diarrhoea + sunken eyes + (drinks poorly or pinch very slow) is red", () => {
    expect(level("child", { diarrhoea: true, sunken_eyes: true, drinks_poorly: true })).toBe("red");
    expect(level("child", { diarrhoea: true, sunken_eyes: true, pinch_very_slow: true })).toBe("red");
    expect(flagIds("child", { diarrhoea: true, sunken_eyes: true, drinks_poorly: true })).not.toContain("some_dehydration");
  });
  it("sunken eyes + drinks poorly without diarrhoea is not the dehydration flag", () => {
    expect(flagIds("child", { sunken_eyes: true, drinks_poorly: true })).not.toContain("severe_dehydration");
  });
  it("some dehydration: diarrhoea + two of restless / sunken eyes / drinks eagerly is amber", () => {
    expect(level("child", { diarrhoea: true, restless: true, drinks_eagerly: true })).toBe("amber");
    expect(level("child", { diarrhoea: true, sunken_eyes: true, restless: true })).toBe("amber");
    expect(level("child", { diarrhoea: true, restless: true })).toBe("green");
    expect(level("child", { diarrhoea: true })).toBe("green");
  });
  it("fever 7 days green, 8 days amber; cough 14 days green, 15 days amber", () => {
    expect(level("child", { fever_days: 7 })).toBe("green");
    expect(level("child", { fever_days: 8 })).toBe("amber");
    expect(level("child", { cough_days: 14 })).toBe("green");
    expect(level("child", { cough_days: 15 })).toBe("amber");
  });
  it.each(["blood_stool", "rdt_positive"])("%s = yes is amber", (id) =>
    expect(level("child", { [id]: true })).toBe("amber"),
  );
});

describe("actions and safety wording", () => {
  const everything: Record<VisitType, Answers> = {
    anc: Object.fromEntries(CHECKLISTS.anc.map((i) => [i.id, i.type === "yesno" ? i.flagOn === "yes" : 1])),
    pnc: Object.fromEntries(CHECKLISTS.pnc.map((i) => [i.id, i.type === "yesno" ? i.flagOn === "yes" : 1])),
    newborn: Object.fromEntries(CHECKLISTS.newborn.map((i) => [i.id, i.type === "yesno" ? i.flagOn === "yes" : 1])),
    child: {
      ...Object.fromEntries(CHECKLISTS.child.map((i) => [i.id, i.type === "yesno" ? i.flagOn === "yes" : 100])),
      age_months: 6,
    },
  };
  it.each(["anc", "pnc", "newborn", "child"] as VisitType[])("%s: every red says 108, every amber says ANM within 24 h", (t) => {
    const r = evaluate(t, everything[t]);
    expect(r.level).toBe("red");
    for (const f of r.flags) {
      expect(f.source.length).toBeGreaterThan(2);
      expect(f.or.length).toBeGreaterThan(0);
      expect(f.action_or.length).toBeGreaterThan(0);
      if (f.level === "red") expect(f.action_en).toMatch(/108/);
      if (f.level === "red") expect(f.action_or).toMatch(/108/);
      if (f.level === "amber") expect(f.action_en).toMatch(/ANM within 24 hours/);
      if (f.level === "amber") expect(f.action_or).toMatch(/24/);
    }
  });
  it("never mentions a dose (mg, ml, tablets per day)", () => {
    for (const s of Object.values(EN)) expect(s).not.toMatch(/\b\d+\s?(mg|ml|mcg)\b/i);
  });
  it("every English string has an Odia translation", () => {
    for (const k of Object.keys(EN)) expect((OR as Record<string, string>)[k], k).toBeTruthy();
  });
  it("ignores blank or impossible numbers", () => {
    expect(level("anc", { hb: Number.NaN, bp_sys: -5, temp: undefined })).toBe("green");
    expect(level("newborn", { weight: 0 })).toBe("green");
  });
});

describe("property: adding a flag never lowers the level", () => {
  // Small deterministic PRNG so failures reproduce.
  function rng(seed: number) {
    return () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
  }
  const NUM_RANGE: Record<string, [number, number]> = {
    bp_sys: [90, 190], bp_dia: [50, 130], hb: [4, 14], temp: [34, 40], age: [14, 45],
    weight: [1200, 4000], breaths: [20, 80], age_months: [2, 59], fever_days: [0, 20], cough_days: [0, 30],
  };
  function randomAnswers(t: VisitType, r: () => number): Answers {
    const a: Answers = {};
    for (const it of CHECKLISTS[t]) {
      if (r() < 0.4) continue;
      if (it.type === "yesno") a[it.id] = r() < 0.5;
      else {
        const [lo, hi] = NUM_RANGE[it.id] ?? [0, 100];
        a[it.id] = Math.round((lo + r() * (hi - lo)) * 10) / 10;
      }
    }
    return a;
  }
  it.each(["anc", "pnc", "newborn", "child"] as VisitType[])("%s: setting any yes/no sign to its danger value never lowers the level", (t) => {
    const r = rng(42 + t.length);
    for (let n = 0; n < 400; n++) {
      const base = randomAnswers(t, r);
      const before = LEVEL_RANK[level(t, base)];
      for (const it of CHECKLISTS[t]) {
        if (it.type !== "yesno") continue;
        const after = LEVEL_RANK[level(t, { ...base, [it.id]: it.flagOn === "yes" })];
        expect(after).toBeGreaterThanOrEqual(before);
      }
    }
  });
  it.each(["anc", "pnc", "newborn", "child"] as VisitType[])("%s: level always equals the worst flag", (t) => {
    const r = rng(7 + t.length);
    for (let n = 0; n < 400; n++) {
      const res = evaluate(t, randomAnswers(t, r));
      const worst = Math.max(0, ...res.flags.map((f) => LEVEL_RANK[f.level]));
      expect(LEVEL_RANK[res.level]).toBe(worst);
    }
  });
});
