/**
 * Leitner flashcard boxes (1..5), pure. "Knew it" moves a card up one box,
 * "Still learning" sends it back to box 1. Lower boxes come up first.
 */
export type Boxes = Record<string, number>;
export const MAX_BOX = 5;

export function boxOf(boxes: Boxes, id: string): number {
  const b = boxes[id];
  return typeof b === "number" && b >= 1 ? Math.min(MAX_BOX, Math.floor(b)) : 1;
}

export function answer(boxes: Boxes, id: string, knew: boolean): Boxes {
  return { ...boxes, [id]: knew ? Math.min(MAX_BOX, boxOf(boxes, id) + 1) : 1 };
}

/** Next card: lowest box first; ties keep deck order (core terms first). Skips `lastId` when possible. */
export function nextCard(deck: string[], boxes: Boxes, lastId?: string | null): string | null {
  const pool = deck.length > 1 && lastId ? deck.filter((d) => d !== lastId) : deck;
  let best: string | null = null;
  let bestBox = Infinity;
  for (const id of pool) {
    const b = boxOf(boxes, id);
    if (b < bestBox) {
      best = id;
      bestBox = b;
    }
  }
  return best;
}

const CORE =
  /pregnan|deliver|newborn|anaemi|anemi|vaccin|immuni|diarrh|malaria|tubercul|fever|bleed|convuls|breast|hypotherm|pre-eclamp|eclamp|dehydrat|pneumon|jaundice|weight|nutrition|iron/i;
const CORE_CS = /\bORS\b|\bIFA\b/;

export function isCore(en: string): boolean {
  return CORE.test(en) || CORE_CS.test(en);
}

/** Deck order: core health terms first, then the rest (stable). */
export function orderDeck(entries: { term: string; en: string }[]): string[] {
  const core = entries.filter((e) => isCore(e.en)).map((e) => e.term);
  const rest = entries.filter((e) => !isCore(e.en)).map((e) => e.term);
  return [...core, ...rest];
}

export function mastered(boxes: Boxes, deck: string[]): number {
  return deck.filter((d) => boxOf(boxes, d) >= 3).length;
}
