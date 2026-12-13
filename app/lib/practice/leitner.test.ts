import { describe, expect, it } from "vitest";
import { answer, boxOf, isCore, nextCard, orderDeck, MAX_BOX } from "./leitner";

describe("leitner", () => {
  it("knew moves up one box, capped", () => {
    let b = {};
    for (let i = 0; i < 10; i++) b = answer(b, "x", true);
    expect(boxOf(b, "x")).toBe(MAX_BOX);
    expect(boxOf(answer({}, "x", true), "x")).toBe(2);
  });
  it("still learning resets to box 1", () => {
    expect(boxOf(answer({ x: 4 }, "x", false), "x")).toBe(1);
  });
  it("next card is lowest box, deck order on ties, skips last", () => {
    expect(nextCard(["a", "b", "c"], { a: 3, b: 2, c: 2 })).toBe("b");
    expect(nextCard(["a", "b"], {}, "a")).toBe("b");
    expect(nextCard(["a"], {}, "a")).toBe("a");
    expect(nextCard([], {})).toBeNull();
  });
  it("core filter and ordering", () => {
    expect(isCore("Anemia")).toBe(true);
    expect(isCore("ORS")).toBe(true);
    expect(isCore("Disorders")).toBe(false);
    expect(orderDeck([{ term: "x", en: "Hygiene" }, { term: "y", en: "Fever" }])).toEqual(["y", "x"]);
  });
});
