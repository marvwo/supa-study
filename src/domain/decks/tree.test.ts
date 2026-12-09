import { describe, expect, it } from 'vitest';
import type { Deck } from '../types';
import {
  buildDeckTree,
  deckPath,
  descendantIds,
  flattenTree,
  totalCount,
  wouldCreateCycle,
} from './tree';
import {
  DEFAULT_DECK_CONFIG,
  effectiveRatingButtons,
  ratingButtonsForGrade,
  resolveDeckConfig,
} from './config';

let pos = 0;
function deck(id: string, parentId = '', extra: Partial<Deck> = {}): Deck {
  return {
    id,
    parentId,
    name: id,
    description: '',
    color: 'teal',
    position: pos++,
    srcLang: 'de',
    tgtLang: 'en',
    direction: 'both',
    config: {},
    examDate: '',
    createdAt: 0,
    updatedAt: 0,
    deletedAt: 0,
    deletedBy: '',
    ...extra,
  };
}

const decks = [
  deck('en'),
  deck('u1', 'en'),
  deck('u2', 'en'),
  deck('s1', 'u1'),
  deck('es'),
  deck('orphan', 'gone'),
];

describe('Deck-Baum', () => {
  it('baut einen Baum, Waisen landen oben', () => {
    const tree = buildDeckTree(decks);
    expect(tree.map((n) => n.deck.id)).toEqual(['en', 'es', 'orphan']);
    expect(tree[0]?.children.map((n) => n.deck.id)).toEqual(['u1', 'u2']);
    expect(flattenTree(tree).map((n) => `${n.deck.id}:${n.depth}`)).toEqual([
      'en:0',
      'u1:1',
      's1:2',
      'u2:1',
      'es:0',
      'orphan:0',
    ]);
  });

  it('sortiert Geschwister nach Position, dann natürlich nach Name', () => {
    const tree = buildDeckTree([
      deck('a', '', { name: 'Unit 10', position: 0 }),
      deck('b', '', { name: 'Unit 2', position: 0 }),
    ]);
    expect(tree.map((n) => n.deck.name)).toEqual(['Unit 2', 'Unit 10']);
  });

  it('übersteht Zyklen in kaputten Daten', () => {
    const broken = [deck('x', 'y'), deck('y', 'x')];
    expect(() => buildDeckTree(broken)).not.toThrow();
    expect(deckPath(broken, 'x').length).toBe(2);
  });

  it('findet Nachfahren und Pfad', () => {
    expect(descendantIds(decks, 'en').sort()).toEqual(['s1', 'u1', 'u2']);
    expect(deckPath(decks, 's1').map((d) => d.id)).toEqual(['en', 'u1', 's1']);
  });

  it('erkennt Zyklen beim Verschieben', () => {
    expect(wouldCreateCycle(decks, 'en', 's1')).toBe(true);
    expect(wouldCreateCycle(decks, 'en', 'en')).toBe(true);
    expect(wouldCreateCycle(decks, 'u1', 'u2')).toBe(false);
    expect(wouldCreateCycle(decks, 'u1', '')).toBe(false);
  });

  it('summiert Vokabeln über Unterdecks', () => {
    const [en] = buildDeckTree(decks);
    const counts = new Map([
      ['en', 1],
      ['u1', 2],
      ['s1', 3],
    ]);
    expect(en && totalCount(en, counts)).toBe(6);
  });
});

describe('Deck-Konfiguration', () => {
  it('vererbt entlang des Pfads, das tiefste Deck gewinnt', () => {
    const list = [
      deck('root', '', { config: { newPerDay: 5, accentRule: 'strict' } }),
      deck('child', 'root', { config: { newPerDay: 20 } }),
    ];
    const config = resolveDeckConfig(list, 'child');
    expect(config.newPerDay).toBe(20);
    expect(config.accentRule).toBe('strict');
    expect(config.desiredRetention).toBe(DEFAULT_DECK_CONFIG.desiredRetention);
  });

  it('Einfach-Modus für Klasse 5–7', () => {
    expect(ratingButtonsForGrade(5)).toBe(2);
    expect(ratingButtonsForGrade(7)).toBe(2);
    expect(ratingButtonsForGrade(8)).toBe(4);
    expect(ratingButtonsForGrade(null)).toBe(4);
    expect(effectiveRatingButtons({ ...DEFAULT_DECK_CONFIG, ratingButtons: 4 }, 5)).toBe(4);
  });
});
