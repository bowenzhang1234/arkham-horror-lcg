import { collection, type SlotLine } from "../engine/deck.ts";

const KEY = "notz-library-v1";

export interface SavedDeck {
  id: string;
  name: string;
  investigatorId: string;
  cards: SlotLine[];
  fromStarter?: string;
}

export interface LibraryFile {
  version: 1;
  owned: Record<string, number>;
  decks: SavedDeck[];
}

function printedOwned(): Record<string, number> {
  const owned: Record<string, number> = {};
  for (const card of collection()) owned[card.id] = card.quantity;
  return owned;
}

export function loadLibrary(): LibraryFile {
  const owned = printedOwned();
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { version: 1, owned, decks: [] };
    const parsed = JSON.parse(raw) as Partial<LibraryFile>;
    for (const [id, count] of Object.entries(parsed.owned ?? {})) {
      if (id in owned && typeof count === "number" && count >= 0) owned[id] = count;
    }
    const decks = Array.isArray(parsed.decks)
      ? parsed.decks.filter((deck) => deck && typeof deck.id === "string" && Array.isArray(deck.cards))
      : [];
    return { version: 1, owned, decks };
  } catch {
    return { version: 1, owned, decks: [] };
  }
}

export function saveLibrary(file: LibraryFile): void {
  localStorage.setItem(KEY, JSON.stringify(file));
}
