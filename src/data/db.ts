import Dexie, { type EntityTable } from 'dexie';
import type { Card, Deck, Media, Note } from '@/domain/types';

export interface ReviewLogRecord {
  id: string;
  cardId: string;
  noteId: string;
  deckId: string;
  reviewedAt: number;
  dayKey: string;
  durationMs: number;
  rating: 1 | 2 | 3 | 4;
  mode: string;
  affectsSrs: 0 | 1;
  correct: number;
  answer: string;
  before: unknown;
  after: unknown;
}

export interface DayStatsRecord {
  dayKey: string;
  reviews: number;
  newLearned: number;
  correct: number;
  timeMs: number;
  xp: number;
  goalMet: 0 | 1;
  freezeUsed: 0 | 1;
}

export interface KeyValueRecord {
  key: string;
  value: unknown;
}

export interface AchievementRecord {
  id: string;
  unlockedAt: number;
}

export class SupaStudyDB extends Dexie {
  decks!: EntityTable<Deck, 'id'>;
  notes!: EntityTable<Note, 'id'>;
  cards!: EntityTable<Card, 'id'>;
  reviewLogs!: EntityTable<ReviewLogRecord, 'id'>;
  media!: EntityTable<Media, 'id'>;
  dayStats!: EntityTable<DayStatsRecord, 'dayKey'>;
  achievements!: EntityTable<AchievementRecord, 'id'>;
  settings!: EntityTable<KeyValueRecord, 'key'>;
  meta!: EntityTable<KeyValueRecord, 'key'>;

  constructor(name = 'supa-study') {
    super(name);
    this.version(1).stores({
      decks: 'id, parentId, deletedAt, deletedBy, updatedAt',
      notes:
        'id, deckId, [deckId+deletedAt], termKey, *tags, *searchTokens, deletedAt, deletedBy, updatedAt',
      cards: 'id, noteId, deckId, [deckId+queue+due], [queue+due], deletedAt, deletedBy, updatedAt',
      reviewLogs: 'id, cardId, noteId, [deckId+reviewedAt], reviewedAt, dayKey',
      media: 'id, ownerId',
      dayStats: 'dayKey',
      achievements: 'id',
      settings: 'key',
      meta: 'key',
    });
  }
}

export const db = new SupaStudyDB();

/** Bittet den Browser, die Daten nicht automatisch zu löschen. */
export async function requestPersistentStorage(): Promise<boolean> {
  if (!navigator.storage?.persist) return false;
  if (await navigator.storage.persisted()) return true;
  return navigator.storage.persist();
}
