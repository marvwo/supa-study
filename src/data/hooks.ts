import { useLiveQuery } from 'dexie-react-hooks';
import type { Id } from '@/domain/types';
import { db } from './db';
import { getSettings } from './repositories/settings';
import { listActiveDecks } from './repositories/decks';
import { getNote, listNotes } from './repositories/notes';
import { listTrash } from './repositories/trash';
import { getMedia } from './repositories/media';

export const useSettings = () => useLiveQuery(getSettings);
export const useDecks = () => useLiveQuery(listActiveDecks);
export const useNotes = (deckId: Id) => useLiveQuery(() => listNotes(deckId), [deckId]);
export const useNote = (id: Id) => useLiveQuery(async () => (await getNote(id)) ?? null, [id]);
export const useTrash = () => useLiveQuery(listTrash);

/** Anzahl aktiver Vokabeln je Deck (ohne Unterdecks). */
export const useNoteCounts = () =>
  useLiveQuery(async () => {
    const counts = new Map<Id, number>();
    await db.notes
      .where('deletedAt')
      .equals(0)
      .each((n) => counts.set(n.deckId, (counts.get(n.deckId) ?? 0) + 1));
    return counts;
  });

export const useTotals = () =>
  useLiveQuery(async () => ({
    decks: await db.decks.where('deletedAt').equals(0).count(),
    notes: await db.notes.where('deletedAt').equals(0).count(),
  }));

/** Daten-URL für ein gespeichertes Bild/Audio (braucht kein manuelles Freigeben). */
export function useMediaUrl(id: Id | undefined): string | undefined {
  return useLiveQuery(async () => {
    const media = id ? await getMedia(id) : undefined;
    return media ? blobToDataUrl(media.blob) : undefined;
  }, [id]);
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('read-failed'));
    reader.readAsDataURL(blob);
  });
}
