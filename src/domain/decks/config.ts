import type { Deck, DeckConfig, GradeLevel, Id, RatingButtons } from '../types';
import { deckPath } from './tree';

export const DEFAULT_DECK_CONFIG: DeckConfig = {
  algorithm: 'fsrs',
  newPerDay: 15,
  reviewsPerDay: 200,
  learningSteps: [1, 10],
  relearningSteps: [10],
  desiredRetention: 0.9,
  maximumInterval: 36500,
  leechThreshold: 8,
  leechAction: 'tag',
  accentRule: 'half',
  requireArticle: false,
  ratingButtons: null,
};

/** Klasse 5–7: Einfach-Modus mit zwei Knöpfen, sonst vier. */
export function ratingButtonsForGrade(grade: GradeLevel | null): RatingButtons {
  return grade !== null && grade <= 7 ? 2 : 4;
}

/**
 * Effektive Konfiguration: Standardwerte, überschrieben entlang des Pfads
 * von der Wurzel bis zum Deck. Das am tiefsten gesetzte Feld gewinnt.
 */
export function resolveDeckConfig(decks: readonly Deck[], deckId: Id): DeckConfig {
  let config: DeckConfig = { ...DEFAULT_DECK_CONFIG };
  for (const deck of deckPath(decks, deckId)) {
    config = { ...config, ...stripUndefined(deck.config) };
  }
  return config;
}

/** Welche Felder ein Deck selbst setzt und welche es erbt. */
export function isOverridden(deck: Deck, key: keyof DeckConfig): boolean {
  return deck.config[key] !== undefined;
}

export function effectiveRatingButtons(
  config: DeckConfig,
  grade: GradeLevel | null,
): RatingButtons {
  return config.ratingButtons ?? ratingButtonsForGrade(grade);
}

function stripUndefined<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>;
}
