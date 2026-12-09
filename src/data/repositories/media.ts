import type { Id, Media, MediaKind } from '@/domain/types';
import { newId } from '@/shared/lib/id';
import { db } from '../db';

export async function saveMedia(blob: Blob, kind: MediaKind, ownerId: Id = ''): Promise<Media> {
  const media: Media = {
    id: newId(),
    ownerId,
    kind,
    mime: blob.type,
    blob,
    bytes: blob.size,
    createdAt: Date.now(),
  };
  await db.media.add(media);
  return media;
}

export async function getMedia(id: Id): Promise<Media | undefined> {
  return db.media.get(id);
}

export async function assignMediaOwner(ids: readonly Id[], ownerId: Id): Promise<void> {
  await db.media.where('id').anyOf(ids.filter(Boolean)).modify({ ownerId });
}

/** Löscht Medien ohne Besitzer, die älter als eine Stunde sind (abgebrochene Eingaben). */
export async function purgeOrphanMedia(now = Date.now()): Promise<number> {
  return db.media
    .where('ownerId')
    .equals('')
    .filter((m) => now - m.createdAt > 3_600_000)
    .delete();
}
