/**
 * Zentrale Domänentypen von supa-study.
 *
 * Konventionen (wegen IndexedDB):
 * - `deletedAt`: 0 = aktiv, sonst epoch ms. IndexedDB kann `null` nicht indizieren.
 * - `parentId`: '' = oberste Ebene.
 * - Boolesche Werte als 0 | 1, damit sie indizierbar sind.
 */

export type Id = string;
export type Flag = 0 | 1;

/** BCP-47-Sprachcode, z. B. 'de', 'en', 'es', 'ja', 'ar'. */
export type LangCode = string;

/** forward = Fremdsprache → Muttersprache, backward = Muttersprache → Fremdsprache. */
export type CardDirection = 'forward' | 'backward';
export type DeckDirection = CardDirection | 'both';

export type Algorithm = 'fsrs' | 'leitner';
export type AccentRule = 'strict' | 'half' | 'ignore';
export type RatingButtons = 2 | 4;
export type LeechAction = 'tag' | 'suspend';

export interface DeckConfig {
  algorithm: Algorithm;
  newPerDay: number;
  reviewsPerDay: number;
  /** Lernschritte in Minuten für neue Karten. */
  learningSteps: number[];
  /** Lernschritte in Minuten für vergessene Karten. */
  relearningSteps: number[];
  /** Zielbehaltensrate 0.7–0.99. */
  desiredRetention: number;
  /** Maximales Intervall in Tagen. */
  maximumInterval: number;
  leechThreshold: number;
  leechAction: LeechAction;
  accentRule: AccentRule;
  requireArticle: boolean;
  /** null = automatisch nach Klassenstufe (5–7 → 2 Knöpfe). */
  ratingButtons: RatingButtons | null;
}

/** Soft-Delete-Felder, gemeinsam für Papierkorb und spätere Sync-Tombstones. */
export interface Deletable {
  deletedAt: number;
  /** Id des Objekts, dessen Löschung dieses Objekt mitgelöscht hat ('' = aktiv). */
  deletedBy: Id;
}

export interface Timestamps {
  createdAt: number;
  updatedAt: number;
}

export interface Deck extends Deletable, Timestamps {
  id: Id;
  parentId: Id;
  name: string;
  description: string;
  color: DeckColor;
  position: number;
  srcLang: LangCode;
  tgtLang: LangCode;
  direction: DeckDirection;
  /** Nur gesetzte Felder überschreiben die Werte des Elterndecks. */
  config: Partial<DeckConfig>;
  /** Lerntag (YYYY-MM-DD) des nächsten Vokabeltests, '' = keiner. */
  examDate: string;
}

export const DECK_COLORS = [
  'teal',
  'sky',
  'indigo',
  'violet',
  'rose',
  'orange',
  'amber',
  'lime',
  'slate',
] as const;
export type DeckColor = (typeof DECK_COLORS)[number];

export type PartOfSpeech =
  | 'noun'
  | 'verb'
  | 'adjective'
  | 'adverb'
  | 'pronoun'
  | 'preposition'
  | 'conjunction'
  | 'numeral'
  | 'interjection'
  | 'phrase'
  | 'other';

export type Gender = 'm' | 'f' | 'n' | 'mf';

export interface Example {
  text: string;
  translation: string;
}

/** Eine Vokabel (Inhalt). Aus ihr entstehen 1–2 Karten (Lernrichtungen). */
export interface Note extends Deletable, Timestamps {
  id: Id;
  deckId: Id;
  term: string;
  /** Normalisierter Begriff zur Duplikaterkennung. */
  termKey: string;
  translations: string[];
  partOfSpeech: PartOfSpeech | '';
  gender: Gender | '';
  article: string;
  plural: string;
  examples: Example[];
  mnemonic: string;
  phonetic: string;
  imageId: Id;
  audioId: Id;
  tags: string[];
  flagged: Flag;
  searchTokens: string[];
}

/** FSRS-Zustände (identisch zu ts-fsrs State). */
export const CardState = { New: 0, Learning: 1, Review: 2, Relearning: 3 } as const;
export type CardState = (typeof CardState)[keyof typeof CardState];

/** Index-Queue: der Lernzustand, oder negativ wenn die Karte nicht abgefragt wird. */
export const Queue = { ...CardState, Suspended: -1, Disabled: -2 } as const;
export type Queue = (typeof Queue)[keyof typeof Queue];

export interface MemoryState {
  model: string;
  state: unknown;
}

export interface Card extends Deletable, Timestamps {
  id: Id;
  noteId: Id;
  deckId: Id;
  direction: CardDirection;
  state: CardState;
  suspended: Flag;
  /** 1 = Richtung im Deck abgeschaltet (Zustand bleibt erhalten). */
  disabled: Flag;
  /** Abgeleitet aus state/suspended/disabled, nur für den Index. */
  queue: Queue;
  due: number;
  memory: MemoryState | null;
  leitnerBox: number;
  reps: number;
  lapses: number;
  lastReviewAt: number;
  isLeech: Flag;
}

export type MediaKind = 'image' | 'audio';

export interface Media {
  id: Id;
  ownerId: Id;
  kind: MediaKind;
  mime: string;
  blob: Blob;
  bytes: number;
  createdAt: number;
}

export type ThemeSetting = 'system' | 'light' | 'dark';
export type GradeLevel = 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;

export interface Settings {
  theme: ThemeSetting;
  /** Schriftskalierung in Prozent. */
  fontScale: 90 | 100 | 112 | 125;
  reducedMotion: boolean;
  uiLanguage: 'de' | 'en';
  nativeLang: LangCode;
  gradeLevel: GradeLevel | null;
  /** Stunde (0–23), zu der ein neuer Lerntag beginnt. */
  dayRolloverHour: number;
  dailyGoalCards: number;
  /** Einwilligung zur Spracherkennung (Audio verlässt das Gerät). */
  speechRecognitionConsent: boolean;
  onboardingDone: boolean;
  lastBackupAt: number;
}
