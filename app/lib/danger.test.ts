import { describe, expect, it } from "vitest";
import { detectDanger } from "./danger";

describe("detectDanger", () => {
  it.each([
    ["Pregnant woman has bleeding in the 7th month", "bleeding"],
    ["ଗର୍ଭବତୀ ମହିଳାଙ୍କର ରକ୍ତସ୍ରାବ ହେଉଛି, କ'ଣ କରିବି?", "bleeding"],
    ["Baby had a seizure last night", "convulsions"],
    ["ପିଲାର ଖିଚୁଣି ହେଉଛି", "convulsions"],
    ["My 2 month baby has fast breathing", "fast_breathing"],
    ["ଶିଶୁର ଶ୍ୱାସ ନେବାରେ ଅସୁବିଧା ହେଉଛି", "fast_breathing"],
    ["newborn is not feeding since morning", "not_feeding"],
    ["ନବଜାତ ଶିଶୁ ସ୍ତନ୍ୟପାନ କରୁନାହିଁ", "not_feeding"],
    ["child has high fever for 2 days", "high_fever"],
    ["ପିଲାର ପ୍ରବଳ ଜ୍ୱର", "high_fever"],
    ["The woman is unconscious", "unconscious"],
    ["ମା' ଅଚେତ ହୋଇଯାଇଛନ୍ତି", "unconscious"],
    ["Child with diarrhoea and severe dehydration", "dehydration"],
    ["ଝାଡ଼ା ପରେ ଗୁରୁତର ଜଳଶୂନ୍ୟତା", "dehydration"],
  ])("flags %s", (text, key) => {
    const r = detectDanger(text);
    expect(r.danger).toBe(true);
    expect(r.signs.map((s) => s.key)).toContain(key);
  });

  it.each([
    "ଗର୍ଭବତୀ ମହିଳାଙ୍କୁ IFA ଟାବଲେଟ କାହିଁକି ଦିଆଯାଏ?",
    "ନବଜାତ ଶିଶୁକୁ କିପରି ଗରମ ରଖିବା?",
    "ଝାଡ଼ା ହେଲେ ORS କିପରି ତିଆରି କରିବା?",
    "When is the measles vaccine given?",
    "What is a profits report?", // 'fits' inside a word must not match
  ])("does not flag routine question %s", (text) => {
    expect(detectDanger(text).danger).toBe(false);
  });

  it("matches regardless of case, spacing and zero-width joiners", () => {
    expect(detectDanger("HIGH   FEVER").danger).toBe(true);
    expect(detectDanger("ରକ୍ତ‌ସ୍ରାବ").danger).toBe(true);
  });

  it("handles empty input", () => {
    expect(detectDanger("")).toEqual({ danger: false, signs: [] });
  });
});

describe("live-test phrasings (13 Dec)", () => {
  it("flags a newborn not drinking milk and cold body", () => {
    const r = detectDanger("ନବଜାତ ଶିଶୁ କ୍ଷୀର ପିଉନାହିଁ ଓ ଦେହ ଥଣ୍ଡା, କ’ଣ କରିବି?");
    expect(r.danger).toBe(true);
    expect(r.signs.map((s) => s.key).sort()).toEqual(["cold_newborn", "not_feeding"]);
  });
  it("does not flag a routine question", () => {
    expect(detectDanger("ନବଜାତ ଶିଶୁକୁ କିପରି ଗରମ ରଖିବା?").danger).toBe(false);
  });
});
