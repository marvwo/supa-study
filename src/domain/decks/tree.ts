import type { Deck, Id } from '../types';

export interface DeckNode {
  deck: Deck;
  children: DeckNode[];
  depth: number;
}

const byPosition = (a: Deck, b: Deck) =>
  a.position - b.position || a.name.localeCompare(b.name, 'de', { numeric: true });

/** Baut aus einer flachen Liste einen sortierten Baum. Waisen landen oben. */
export function buildDeckTree(decks: readonly Deck[]): DeckNode[] {
  const ids = new Set(decks.map((d) => d.id));
  const childrenOf = new Map<Id, Deck[]>();
  for (const deck of decks) {
    const parent = deck.parentId && ids.has(deck.parentId) ? deck.parentId : '';
    const list = childrenOf.get(parent) ?? [];
    list.push(deck);
    childrenOf.set(parent, list);
  }
  const build = (parentId: Id, depth: number, seen: Set<Id>): DeckNode[] =>
    (childrenOf.get(parentId) ?? [])
      .filter((d) => !seen.has(d.id))
      .sort(byPosition)
      .map((deck) => {
        const nextSeen = new Set(seen).add(deck.id);
        return { deck, depth, children: build(deck.id, depth + 1, nextSeen) };
      });
  return build('', 0, new Set());
}

/** Alle Nachfahren-Ids (ohne das Deck selbst). */
export function descendantIds(decks: readonly Deck[], rootId: Id): Id[] {
  const result: Id[] = [];
  const stack = [rootId];
  const seen = new Set<Id>([rootId]);
  while (stack.length > 0) {
    const current = stack.pop();
    for (const deck of decks) {
      if (deck.parentId === current && !seen.has(deck.id)) {
        seen.add(deck.id);
        result.push(deck.id);
        stack.push(deck.id);
      }
    }
  }
  return result;
}

/** Pfad von der Wurzel bis zum Deck (inklusive). */
export function deckPath(decks: readonly Deck[], deckId: Id): Deck[] {
  const byId = new Map(decks.map((d) => [d.id, d]));
  const path: Deck[] = [];
  const seen = new Set<Id>();
  let current = byId.get(deckId);
  while (current && !seen.has(current.id)) {
    seen.add(current.id);
    path.unshift(current);
    current = current.parentId ? byId.get(current.parentId) : undefined;
  }
  return path;
}

/** true, wenn `deckId` unter `newParentId` verschoben einen Zyklus erzeugen würde. */
export function wouldCreateCycle(decks: readonly Deck[], deckId: Id, newParentId: Id): boolean {
  if (!newParentId) return false;
  if (newParentId === deckId) return true;
  return descendantIds(decks, deckId).includes(newParentId);
}

/** Summe eines Zählers über das Deck und alle Unterdecks. */
export function totalCount(node: DeckNode, counts: ReadonlyMap<Id, number>): number {
  return node.children.reduce(
    (sum, child) => sum + totalCount(child, counts),
    counts.get(node.deck.id) ?? 0,
  );
}

/** Flache Liste in Baumreihenfolge, z. B. für Auswahllisten. */
export function flattenTree(nodes: readonly DeckNode[]): DeckNode[] {
  return nodes.flatMap((node) => [node, ...flattenTree(node.children)]);
}
