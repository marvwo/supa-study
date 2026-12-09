import type { Deck, Id, Note } from '@/domain/types';
import { db } from '../db';

export const TRASH_RETENTION_MS = 30 * 86_400_000;

export type TrashItem =
  | { kind: 'deck'; deck: Deck; contains: number }
  | { kind: 'note'; note: Note; deckName: string; deckTrashed: boolean };

export class TrashError extends Error {
  constructor(public readonly code: 'deck-trashed' | 'not-found') {
    super(code);
  }
}

/** Nur die Objekte, die direkt gelöscht wurden (nicht ihre Unterobjekte). */
export async function listTrash(): Promise<TrashItem[]> {
  const deletedDecks = await db.decks.where('deletedAt').above(0).toArray();
  const deletedNotes = await db.notes.where('deletedAt').above(0).toArray();
  const allDecks = new Map((await db.decks.toArray()).map((d) => [d.id, d]));
  const items: TrashItem[] = [];
  for (const deck of deletedDecks) {
    if (deck.deletedBy !== deck.id) continue;
    const contains = deletedNotes.filter((n) => n.deletedBy === deck.id).length;
    items.push({ kind: 'deck', deck, contains });
  }
  for (const note of deletedNotes) {
    if (note.deletedBy !== note.id) continue;
    const deck = allDecks.get(note.deckId);
    items.push({
      kind: 'note',
      note,
      deckName: deck?.name ?? '',
      deckTrashed: !deck || deck.deletedAt > 0,
    });
  }
  const time = (i: TrashItem) => (i.kind === 'deck' ? i.deck.deletedAt : i.note.deletedAt);
  return items.sort((a, b) => time(b) - time(a));
}

export async function restoreFromTrash(rootId: Id, now = Date.now()): Promise<void> {
  await db.transaction('rw', [db.decks, db.notes, db.cards], async () => {
    const rootDeck = await db.decks.get(rootId);
    if (rootDeck) {
      const parent = rootDeck.parentId ? await db.decks.get(rootDeck.parentId) : undefined;
      if (rootDeck.parentId && (!parent || parent.deletedAt > 0)) {
        await db.decks.update(rootId, { parentId: '' });
      }
    } else {
      const note = await db.notes.get(rootId);
      if (!note) throw new TrashError('not-found');
      const deck = await db.decks.get(note.deckId);
      if (!deck || deck.deletedAt > 0) throw new TrashError('deck-trashed');
    }
    const restore = { deletedAt: 0, deletedBy: '', updatedAt: now };
    await db.decks.where('deletedBy').equals(rootId).modify(restore);
    await db.notes.where('deletedBy').equals(rootId).modify(restore);
    await db.cards.where('deletedBy').equals(rootId).modify(restore);
  });
}

/** Löscht endgültig – inklusive Karten, Medien und Lernverlauf. */
export async function purgeFromTrash(rootId: Id): Promise<void> {
  await db.transaction('rw', [db.decks, db.notes, db.cards, db.media, db.reviewLogs], async () => {
    const deckIds = await db.decks.where('deletedBy').equals(rootId).primaryKeys();
    const noteIds = new Set(await db.notes.where('deletedBy').equals(rootId).primaryKeys());
    // Einzeln gelöschte Vokabeln, die in den nun endgültig gelöschten Decks lagen.
    if (deckIds.length) {
      const orphans = await db.notes.where('deckId').anyOf(deckIds).primaryKeys();
      for (const id of orphans) noteIds.add(id);
    }
    const notes = [...noteIds];
    await db.cards.where('noteId').anyOf(notes).delete();
    await db.media.where('ownerId').anyOf(notes).delete();
    await db.reviewLogs.where('noteId').anyOf(notes).delete();
    await db.notes.bulkDelete(notes);
    await db.decks.bulkDelete(deckIds);
  });
}

export async function emptyTrash(): Promise<void> {
  for (const item of await listTrash()) {
    await purgeFromTrash(item.kind === 'deck' ? item.deck.id : item.note.id);
  }
}

/** Automatische Bereinigung beim App-Start. */
export async function purgeExpiredTrash(now = Date.now()): Promise<number> {
  const expired = (await listTrash()).filter(
    (i) => now - (i.kind === 'deck' ? i.deck.deletedAt : i.note.deletedAt) > TRASH_RETENTION_MS,
  );
  for (const item of expired)
    await purgeFromTrash(item.kind === 'deck' ? item.deck.id : item.note.id);
  return expired.length;
}

/** Setzt die App vollständig zurück. */
export async function deleteAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
