import type { Deck, DeckColor, DeckConfig, DeckDirection, Id, LangCode } from '@/domain/types';
import { descendantIds, wouldCreateCycle } from '@/domain/decks/tree';
import { directionsFor } from '@/domain/cards/directions';
import { newId } from '@/shared/lib/id';
import { db } from '../db';
import { syncCardsForNotes } from './notes';

export interface DeckInput {
  name: string;
  parentId?: Id;
  description?: string;
  color?: DeckColor;
  srcLang?: LangCode;
  tgtLang: LangCode;
  direction?: DeckDirection;
  config?: Partial<DeckConfig>;
  examDate?: string;
}

export class DeckError extends Error {
  constructor(public readonly code: 'cycle' | 'not-found' | 'empty-name') {
    super(code);
  }
}

export async function listActiveDecks(): Promise<Deck[]> {
  return db.decks.where('deletedAt').equals(0).toArray();
}

export async function getDeck(id: Id): Promise<Deck | undefined> {
  return db.decks.get(id);
}

export async function createDeck(input: DeckInput, now = Date.now()): Promise<Deck> {
  const name = input.name.trim();
  if (!name) throw new DeckError('empty-name');
  const parentId = input.parentId ?? '';
  const siblings = await db.decks.where('parentId').equals(parentId).toArray();
  const deck: Deck = {
    id: newId(),
    parentId,
    name,
    description: input.description?.trim() ?? '',
    color: input.color ?? 'teal',
    position: siblings.reduce((max, d) => Math.max(max, d.position + 1), 0),
    srcLang: input.srcLang ?? 'de',
    tgtLang: input.tgtLang,
    direction: input.direction ?? 'both',
    config: input.config ?? {},
    examDate: input.examDate ?? '',
    createdAt: now,
    updatedAt: now,
    deletedAt: 0,
    deletedBy: '',
  };
  await db.decks.add(deck);
  return deck;
}

/**
 * Legt eine Schulbuch-Struktur an, z. B. "Englisch Klasse 6" mit "Unit 1" bis "Unit 6".
 */
export async function createTextbookDecks(input: {
  name: string;
  tgtLang: LangCode;
  unitLabel: string;
  unitCount: number;
  parentId?: Id;
}): Promise<Deck> {
  return db.transaction('rw', db.decks, async () => {
    const root = await createDeck({
      name: input.name,
      tgtLang: input.tgtLang,
      parentId: input.parentId ?? '',
    });
    const count = Math.max(1, Math.min(30, Math.round(input.unitCount)));
    for (let i = 1; i <= count; i++) {
      await createDeck({
        name: `${input.unitLabel} ${i}`,
        tgtLang: input.tgtLang,
        parentId: root.id,
      });
    }
    return root;
  });
}

export type DeckPatch = Partial<
  Pick<
    Deck,
    | 'name'
    | 'description'
    | 'color'
    | 'srcLang'
    | 'tgtLang'
    | 'direction'
    | 'config'
    | 'examDate'
    | 'parentId'
    | 'position'
  >
>;

export async function updateDeck(id: Id, patch: DeckPatch, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.decks, db.notes, db.cards], async () => {
    const deck = await db.decks.get(id);
    if (!deck) throw new DeckError('not-found');
    if (patch.name !== undefined && !patch.name.trim()) throw new DeckError('empty-name');
    if (patch.parentId !== undefined && patch.parentId !== deck.parentId) {
      const all = await listActiveDecks();
      if (wouldCreateCycle(all, id, patch.parentId)) throw new DeckError('cycle');
    }
    const next: Deck = {
      ...deck,
      ...patch,
      name: patch.name?.trim() ?? deck.name,
      updatedAt: now,
    };
    await db.decks.put(next);
    if (patch.direction && patch.direction !== deck.direction) {
      const notes = await db.notes.where('[deckId+deletedAt]').equals([id, 0]).toArray();
      await syncCardsForNotes(notes, directionsFor(patch.direction), now);
    }
  });
}

/** Verschiebt ein Deck samt Unterdecks und Vokabeln in den Papierkorb. */
export async function trashDeck(id: Id, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.decks, db.notes, db.cards], async () => {
    const all = await listActiveDecks();
    const ids = [id, ...descendantIds(all, id)];
    const mark = { deletedAt: now, deletedBy: id, updatedAt: now };
    await db.decks.where('id').anyOf(ids).modify(mark);
    const notes = await db.notes
      .where('deckId')
      .anyOf(ids)
      .filter((n) => n.deletedAt === 0)
      .primaryKeys();
    await db.notes.where('id').anyOf(notes).modify(mark);
    await db.cards.where('noteId').anyOf(notes).modify(mark);
  });
}
