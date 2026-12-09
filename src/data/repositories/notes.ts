import type { Card, CardDirection, Example, Gender, Id, Note, PartOfSpeech } from '@/domain/types';
import { CardState } from '@/domain/types';
import { cleanText, searchTokens, termKey } from '@/domain/text/normalize';
import { deriveQueue, directionsFor } from '@/domain/cards/directions';
import { newId } from '@/shared/lib/id';
import { db } from '../db';

export interface NoteInput {
  term: string;
  translations: string[];
  partOfSpeech?: PartOfSpeech | '';
  gender?: Gender | '';
  article?: string;
  plural?: string;
  examples?: Example[];
  mnemonic?: string;
  phonetic?: string;
  imageId?: Id;
  audioId?: Id;
  tags?: string[];
  flagged?: boolean;
}

export class NoteError extends Error {
  constructor(
    public readonly code: 'empty-term' | 'empty-translation' | 'deck-missing' | 'not-found',
  ) {
    super(code);
  }
}

function normalizeInput(input: NoteInput) {
  const term = cleanText(input.term);
  const translations = input.translations.map(cleanText).filter(Boolean);
  if (!term) throw new NoteError('empty-term');
  if (translations.length === 0) throw new NoteError('empty-translation');
  const examples = (input.examples ?? [])
    .map((e) => ({ text: cleanText(e.text), translation: cleanText(e.translation) }))
    .filter((e) => e.text);
  const fields = {
    term,
    termKey: termKey(term),
    translations,
    partOfSpeech: input.partOfSpeech ?? '',
    gender: input.gender ?? '',
    article: cleanText(input.article ?? ''),
    plural: cleanText(input.plural ?? ''),
    examples,
    mnemonic: (input.mnemonic ?? '').trim(),
    phonetic: cleanText(input.phonetic ?? ''),
    imageId: input.imageId ?? '',
    audioId: input.audioId ?? '',
    tags: [
      ...new Set((input.tags ?? []).map((t) => cleanText(t).toLocaleLowerCase()).filter(Boolean)),
    ],
    flagged: input.flagged ? (1 as const) : (0 as const),
  };
  return {
    ...fields,
    searchTokens: searchTokens([
      term,
      ...translations,
      fields.plural,
      fields.mnemonic,
      ...examples.flatMap((e) => [e.text, e.translation]),
      ...fields.tags,
    ]),
  };
}

function newCard(note: Note, direction: CardDirection, now: number): Card {
  return {
    id: newId(),
    noteId: note.id,
    deckId: note.deckId,
    direction,
    state: CardState.New,
    suspended: 0,
    disabled: 0,
    queue: CardState.New,
    due: now,
    memory: null,
    leitnerBox: 1,
    reps: 0,
    lapses: 0,
    lastReviewAt: 0,
    isLeech: 0,
    createdAt: now,
    updatedAt: now,
    deletedAt: 0,
    deletedBy: '',
  };
}

/**
 * Stellt sicher, dass jede Vokabel genau die Karten der gewünschten Richtungen
 * aktiv hat. Abgeschaltete Richtungen behalten ihren Lernstand (disabled = 1).
 */
export async function syncCardsForNotes(
  notes: readonly Note[],
  wanted: readonly CardDirection[],
  now = Date.now(),
): Promise<void> {
  if (notes.length === 0) return;
  const existing = await db.cards
    .where('noteId')
    .anyOf(notes.map((n) => n.id))
    .toArray();
  const byNote = new Map<Id, Card[]>();
  for (const card of existing) {
    const list = byNote.get(card.noteId) ?? [];
    list.push(card);
    byNote.set(card.noteId, list);
  }
  const puts: Card[] = [];
  for (const note of notes) {
    const cards = byNote.get(note.id) ?? [];
    for (const direction of wanted) {
      if (!cards.some((c) => c.direction === direction)) puts.push(newCard(note, direction, now));
    }
    for (const card of cards) {
      const disabled = wanted.includes(card.direction) ? 0 : 1;
      if (card.disabled !== disabled || card.deckId !== note.deckId) {
        puts.push({
          ...card,
          disabled,
          deckId: note.deckId,
          queue: deriveQueue(card.state, card.suspended, disabled),
          updatedAt: now,
        });
      }
    }
  }
  await db.cards.bulkPut(puts);
}

export async function createNote(deckId: Id, input: NoteInput, now = Date.now()): Promise<Note> {
  return db.transaction('rw', [db.decks, db.notes, db.cards], async () => {
    const deck = await db.decks.get(deckId);
    if (!deck || deck.deletedAt) throw new NoteError('deck-missing');
    const note: Note = {
      id: newId(),
      deckId,
      ...normalizeInput(input),
      createdAt: now,
      updatedAt: now,
      deletedAt: 0,
      deletedBy: '',
    };
    await db.notes.add(note);
    await syncCardsForNotes([note], directionsFor(deck.direction), now);
    return note;
  });
}

export async function updateNote(id: Id, input: NoteInput, now = Date.now()): Promise<Note> {
  return db.transaction('rw', [db.notes, db.media], async () => {
    const current = await db.notes.get(id);
    if (!current) throw new NoteError('not-found');
    const next: Note = { ...current, ...normalizeInput(input), updatedAt: now };
    await db.notes.put(next);
    // Ersetzte oder entfernte Medien aufräumen.
    const orphaned = [current.imageId, current.audioId].filter(
      (mediaId) => mediaId && mediaId !== next.imageId && mediaId !== next.audioId,
    );
    if (orphaned.length) await db.media.bulkDelete(orphaned);
    return next;
  });
}

export async function getNote(id: Id): Promise<Note | undefined> {
  return db.notes.get(id);
}

export async function listNotes(deckId: Id): Promise<Note[]> {
  const notes = await db.notes.where('[deckId+deletedAt]').equals([deckId, 0]).toArray();
  return notes.sort((a, b) => b.createdAt - a.createdAt);
}

export async function countNotes(deckId: Id): Promise<number> {
  return db.notes.where('[deckId+deletedAt]').equals([deckId, 0]).count();
}

/** Aktive Vokabeln mit gleichem Begriff (deckübergreifend). */
export async function findDuplicates(term: string, excludeId: Id = ''): Promise<Note[]> {
  const key = termKey(term);
  if (!key) return [];
  return db.notes
    .where('termKey')
    .equals(key)
    .filter((n) => n.deletedAt === 0 && n.id !== excludeId)
    .toArray();
}

export async function trashNotes(ids: readonly Id[], now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.notes, db.cards], async () => {
    for (const id of ids) {
      const mark = { deletedAt: now, deletedBy: id, updatedAt: now };
      await db.notes
        .where('id')
        .equals(id)
        .filter((n) => n.deletedAt === 0)
        .modify(mark);
      await db.cards
        .where('noteId')
        .equals(id)
        .filter((c) => c.deletedAt === 0)
        .modify(mark);
    }
  });
}

export async function setNoteFlag(id: Id, flagged: boolean, now = Date.now()): Promise<void> {
  await db.notes.update(id, { flagged: flagged ? 1 : 0, updatedAt: now });
}

/** Verschiebt Vokabeln in ein anderes Deck und gleicht die Karten an dessen Richtung an. */
export async function moveNotes(
  ids: readonly Id[],
  targetDeckId: Id,
  now = Date.now(),
): Promise<void> {
  await db.transaction('rw', [db.decks, db.notes, db.cards], async () => {
    const deck = await db.decks.get(targetDeckId);
    if (!deck || deck.deletedAt) throw new NoteError('deck-missing');
    await db.notes
      .where('id')
      .anyOf([...ids])
      .modify({ deckId: targetDeckId, updatedAt: now });
    const notes = await db.notes
      .where('id')
      .anyOf([...ids])
      .toArray();
    await syncCardsForNotes(notes, directionsFor(deck.direction), now);
  });
}
