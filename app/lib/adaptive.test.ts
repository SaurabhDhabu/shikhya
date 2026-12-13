import { describe, expect, it } from "vitest";
import { pickNext, rankTopics, record, type QLite, type Stats } from "./adaptive";

const Q: QLite[] = [
  { id: "a1", topic: "anc" },
  { id: "a2", topic: "anc" },
  { id: "m1", topic: "malaria" },
  { id: "m2", topic: "malaria" },
  { id: "n1", topic: "newborn" },
];
// rng that never explores (first call >= 0.2), then returns 0 for picks.
const seq = (...v: number[]) => {
  let i = 0;
  return () => v[Math.min(i++, v.length - 1)];
};
const NO_EXPLORE = () => seq(0.9, 0);

describe("pickNext", () => {
  it("chooses the weakest topic by accuracy", () => {
    const stats: Stats = {
      anc: { correct: 4, attempted: 5 },
      malaria: { correct: 1, attempted: 5 },
      newborn: { correct: 3, attempted: 5 },
    };
    expect(pickNext(Q, stats, { rng: NO_EXPLORE() })?.topic).toBe("malaria");
  });

  it("tries untried topics before any tried topic, even a weak one", () => {
    const stats: Stats = { anc: { correct: 0, attempted: 3 }, malaria: { correct: 0, attempted: 1 } };
    expect(pickNext(Q, stats, { rng: NO_EXPLORE() })?.topic).toBe("newborn");
  });

  it("breaks accuracy ties by fewest attempts", () => {
    const stats: Stats = {
      anc: { correct: 1, attempted: 2 },
      malaria: { correct: 2, attempted: 4 },
      newborn: { correct: 5, attempted: 5 },
    };
    expect(rankTopics(["anc", "malaria", "newborn"], stats)).toEqual(["anc", "malaria", "newborn"]);
  });

  it("never repeats the same question back-to-back", () => {
    const only = [{ id: "n1", topic: "newborn" }, { id: "a1", topic: "anc" }];
    const stats: Stats = { anc: { correct: 5, attempted: 5 } };
    // newborn is weakest (untried) but n1 was just shown, so it must move on.
    for (let r = 0; r < 1; r += 0.05) {
      expect(pickNext(only, stats, { lastId: "n1", rng: () => r })?.id).toBe("a1");
    }
  });

  it("is deterministic with an injected RNG", () => {
    const stats: Stats = { anc: { correct: 1, attempted: 2 } };
    const a = pickNext(Q, stats, { rng: seq(0.1, 0.5) });
    const b = pickNext(Q, stats, { rng: seq(0.1, 0.5) });
    expect(a).toEqual(b);
  });

  it("explores a random question 20% of the time", () => {
    const stats: Stats = {
      anc: { correct: 0, attempted: 5 },
      malaria: { correct: 5, attempted: 5 },
      newborn: { correct: 5, attempted: 5 },
    };
    // rng 0.1 < 0.2 → explore; then 0.99 → last question in pool (newborn)
    expect(pickNext(Q, stats, { rng: seq(0.1, 0.99) })?.id).toBe("n1");
    // rng 0.5 → exploit weakest (anc)
    expect(pickNext(Q, stats, { rng: seq(0.5, 0.99) })?.topic).toBe("anc");
  });

  it("prefers unseen questions inside the weakest topic", () => {
    const stats: Stats = { anc: { correct: 0, attempted: 1 }, malaria: { correct: 1, attempted: 1 }, newborn: { correct: 1, attempted: 1 } };
    expect(pickNext(Q, stats, { seen: ["a1"], rng: NO_EXPLORE() })?.id).toBe("a2");
  });

  it("returns null on an empty set", () => {
    expect(pickNext([], {}, {})).toBeNull();
  });
});

describe("record", () => {
  it("counts correct and attempted without mutating", () => {
    const s0: Stats = {};
    const s1 = record(s0, "anc", true);
    const s2 = record(s1, "anc", false);
    expect(s0).toEqual({});
    expect(s2.anc).toEqual({ correct: 1, attempted: 2 });
  });
});
