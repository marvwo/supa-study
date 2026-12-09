import { describe, expect, it } from 'vitest';
import { Queue } from '@/domain/types';
import { db } from '../db';
import {
  createDeck,
  createTextbookDecks,
  DeckError,
  listActiveDecks,
  trashDeck,
  updateDeck,
} from './decks';
import {
  createNote,
  findDuplicates,
  listNotes,
  moveNotes,
  NoteError,
  trashNotes,
  updateNote,
} from './notes';
import { saveMedia } from './media';
import {
  emptyTrash,
  listTrash,
  purgeExpiredTrash,
  purgeFromTrash,
  restoreFromTrash,
  TrashError,
} from './trash';
import { getSettings, updateSettings } from './settings';

const cardsOf = (noteId: string) => db.cards.where('noteId').equals(noteId).toArray();

describe('Decks', () => {
  it('legt Decks an und vergibt fortlaufende Positionen', async () => {
    const a = await createDeck({ name: ' Englisch ', tgtLang: 'en' });
    const b = await createDeck({ name: 'Spanisch', tgtLang: 'es' });
    expect(a.name).toBe('Englisch');
    expect(a.position).toBe(0);
    expect(b.position).toBe(1);
    await expect(createDeck({ name: '  ', tgtLang: 'en' })).rejects.toBeInstanceOf(DeckError);
  });

  it('Schulbuch-Vorlage legt Units als Unterdecks an', async () => {
    const root = await createTextbookDecks({
      name: 'Englisch Klasse 6',
      tgtLang: 'en',
      unitLabel: 'Unit',
      unitCount: 4,
    });
    const decks = await listActiveDecks();
    const units = decks
      .filter((d) => d.parentId === root.id)
      .sort((a, b) => a.position - b.position)
      .map((d) => d.name);
    expect(units).toEqual(['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4']);
  });

  it('verhindert Zyklen beim Verschieben', async () => {
    const root = await createDeck({ name: 'A', tgtLang: 'en' });
    const child = await createDeck({ name: 'B', tgtLang: 'en', parentId: root.id });
    await expect(updateDeck(root.id, { parentId: child.id })).rejects.toMatchObject({
      code: 'cycle',
    });
  });
});

describe('Vokabeln und Karten', () => {
  it('erzeugt je Lernrichtung eine Karte', async () => {
    const both = await createDeck({ name: 'Beide', tgtLang: 'en', direction: 'both' });
    const fwd = await createDeck({ name: 'Vorwärts', tgtLang: 'en', direction: 'forward' });
    const n1 = await createNote(both.id, { term: 'dog', translations: ['Hund'] });
    const n2 = await createNote(fwd.id, { term: 'cat', translations: ['Katze'] });
    expect((await cardsOf(n1.id)).map((c) => c.direction).sort()).toEqual(['backward', 'forward']);
    expect((await cardsOf(n2.id)).map((c) => c.direction)).toEqual(['forward']);
    const [card] = await cardsOf(n2.id);
    expect(card?.queue).toBe(Queue.New);
  });

  it('Richtungswechsel schaltet Karten ab und behält den Lernstand', async () => {
    const deck = await createDeck({ name: 'D', tgtLang: 'es', direction: 'both' });
    const note = await createNote(deck.id, { term: 'el perro', translations: ['der Hund'] });
    const backward = (await cardsOf(note.id)).find((c) => c.direction === 'backward');
    if (!backward) throw new Error('Karte fehlt');
    await db.cards.update(backward.id, { reps: 5, state: 2, queue: 2 });

    await updateDeck(deck.id, { direction: 'forward' });
    let cards = await cardsOf(note.id);
    const disabled = cards.find((c) => c.direction === 'backward');
    expect(disabled?.disabled).toBe(1);
    expect(disabled?.queue).toBe(Queue.Disabled);
    expect(disabled?.reps).toBe(5);

    await updateDeck(deck.id, { direction: 'both' });
    cards = await cardsOf(note.id);
    expect(cards).toHaveLength(2);
    expect(cards.find((c) => c.direction === 'backward')?.queue).toBe(Queue.Review);
  });

  it('normalisiert Eingaben und prüft Pflichtfelder', async () => {
    const deck = await createDeck({ name: 'D', tgtLang: 'en' });
    const note = await createNote(deck.id, {
      term: '  the  house ',
      translations: [' das Haus ', ''],
      tags: ['Unit 1', 'unit 1'],
      examples: [
        { text: 'My house.', translation: '' },
        { text: ' ', translation: 'x' },
      ],
    });
    expect(note.term).toBe('the house');
    expect(note.translations).toEqual(['das Haus']);
    expect(note.tags).toEqual(['unit 1']);
    expect(note.examples).toHaveLength(1);
    expect(note.searchTokens).toEqual(expect.arrayContaining(['house', 'haus', 'unit']));
    await expect(createNote(deck.id, { term: 'x', translations: [' '] })).rejects.toBeInstanceOf(
      NoteError,
    );
    await expect(createNote(deck.id, { term: ' ', translations: ['y'] })).rejects.toMatchObject({
      code: 'empty-term',
    });
  });

  it('findet Duplikate deckübergreifend, ohne gelöschte', async () => {
    const a = await createDeck({ name: 'A', tgtLang: 'es' });
    const b = await createDeck({ name: 'B', tgtLang: 'es' });
    const note = await createNote(a.id, { term: '¿Qué?', translations: ['Was?'] });
    await createNote(b.id, { term: 'que', translations: ['dass'] });
    expect(await findDuplicates('QUE')).toHaveLength(2);
    expect(await findDuplicates('que', note.id)).toHaveLength(1);
    await trashNotes([note.id]);
    expect(await findDuplicates('que')).toHaveLength(1);
  });

  it('löscht ersetzte Bilder beim Bearbeiten', async () => {
    const deck = await createDeck({ name: 'A', tgtLang: 'en' });
    const img1 = await saveMedia(new Blob(['a'], { type: 'image/webp' }), 'image');
    const img2 = await saveMedia(new Blob(['b'], { type: 'image/webp' }), 'image');
    const note = await createNote(deck.id, { term: 'a', translations: ['b'], imageId: img1.id });
    await updateNote(note.id, { term: 'a', translations: ['b'], imageId: img2.id });
    expect(await db.media.get(img1.id)).toBeUndefined();
    expect(await db.media.get(img2.id)).toBeDefined();
  });

  it('verschiebt Vokabeln und passt Karten an das Zieldeck an', async () => {
    const both = await createDeck({ name: 'A', tgtLang: 'en', direction: 'both' });
    const fwd = await createDeck({ name: 'B', tgtLang: 'en', direction: 'forward' });
    const note = await createNote(both.id, { term: 'a', translations: ['b'] });
    await moveNotes([note.id], fwd.id);
    expect(await listNotes(fwd.id)).toHaveLength(1);
    const cards = await cardsOf(note.id);
    expect(cards.every((c) => c.deckId === fwd.id)).toBe(true);
    expect(cards.find((c) => c.direction === 'backward')?.disabled).toBe(1);
  });
});

describe('Papierkorb', () => {
  it('Deck löschen nimmt Unterdecks, Vokabeln und Karten mit; Wiederherstellen holt alles zurück', async () => {
    const root = await createDeck({ name: 'Root', tgtLang: 'en' });
    const child = await createDeck({ name: 'Child', tgtLang: 'en', parentId: root.id });
    const note = await createNote(child.id, { term: 'a', translations: ['b'] });

    await trashDeck(root.id);
    expect(await listActiveDecks()).toHaveLength(0);
    expect(await listNotes(child.id)).toHaveLength(0);
    expect((await cardsOf(note.id)).every((c) => c.deletedAt > 0)).toBe(true);
    const trash = await listTrash();
    expect(trash).toHaveLength(1);
    expect(trash[0]).toMatchObject({ kind: 'deck', contains: 1 });

    await restoreFromTrash(root.id);
    expect(await listActiveDecks()).toHaveLength(2);
    expect(await listNotes(child.id)).toHaveLength(1);
    expect((await cardsOf(note.id)).every((c) => c.deletedAt === 0)).toBe(true);
  });

  it('einzeln gelöschte Vokabel bleibt gelöscht, wenn ihr Deck wiederhergestellt wird', async () => {
    const deck = await createDeck({ name: 'D', tgtLang: 'en' });
    const keep = await createNote(deck.id, { term: 'keep', translations: ['x'] });
    const gone = await createNote(deck.id, { term: 'gone', translations: ['y'] });
    await trashNotes([gone.id], 1000);
    await trashDeck(deck.id, 2000);
    await expect(restoreFromTrash(gone.id)).rejects.toBeInstanceOf(TrashError);
    await restoreFromTrash(deck.id);
    expect((await listNotes(deck.id)).map((n) => n.id)).toEqual([keep.id]);
    await restoreFromTrash(gone.id);
    expect(await listNotes(deck.id)).toHaveLength(2);
  });

  it('stellt ein Unterdeck auf oberster Ebene wieder her, wenn das Elterndeck fehlt', async () => {
    const root = await createDeck({ name: 'Root', tgtLang: 'en' });
    const child = await createDeck({ name: 'Child', tgtLang: 'en', parentId: root.id });
    await trashDeck(child.id, 1000);
    await trashDeck(root.id, 2000);
    await purgeFromTrash(root.id);
    await restoreFromTrash(child.id);
    const [restored] = await listActiveDecks();
    expect(restored).toMatchObject({ id: child.id, parentId: '' });
  });

  it('endgültiges Löschen entfernt Karten, Medien und Lernverlauf', async () => {
    const deck = await createDeck({ name: 'D', tgtLang: 'en' });
    const note = await createNote(deck.id, { term: 'a', translations: ['b'] });
    const solo = await createNote(deck.id, { term: 'c', translations: ['d'] });
    await saveMedia(new Blob(['x']), 'image', note.id);
    await db.reviewLogs.add({
      id: 'log',
      cardId: 'c',
      noteId: note.id,
      deckId: deck.id,
      reviewedAt: 1,
      dayKey: '2026-12-09',
      durationMs: 1,
      rating: 3,
      mode: 'flashcard',
      affectsSrs: 1,
      correct: 1,
      answer: '',
      before: null,
      after: null,
    });
    await trashNotes([solo.id]);
    await trashDeck(deck.id);
    await emptyTrash();
    expect(await db.decks.count()).toBe(0);
    expect(await db.notes.count()).toBe(0);
    expect(await db.cards.count()).toBe(0);
    expect(await db.media.count()).toBe(0);
    expect(await db.reviewLogs.count()).toBe(0);
  });

  it('räumt nach 30 Tagen automatisch auf', async () => {
    const deck = await createDeck({ name: 'D', tgtLang: 'en' });
    const old = await createNote(deck.id, { term: 'old', translations: ['x'] });
    const recent = await createNote(deck.id, { term: 'new', translations: ['y'] });
    const day = 86_400_000;
    await trashNotes([old.id], 1);
    await trashNotes([recent.id], 25 * day);
    expect(await purgeExpiredTrash(31 * day + 1)).toBe(1);
    expect(await db.notes.get(old.id)).toBeUndefined();
    expect(await db.notes.get(recent.id)).toBeDefined();
  });
});

describe('Einstellungen', () => {
  it('liefert Standardwerte und speichert Änderungen', async () => {
    expect((await getSettings()).dayRolloverHour).toBe(4);
    await updateSettings({ gradeLevel: 6, theme: 'dark' });
    const s = await getSettings();
    expect(s.gradeLevel).toBe(6);
    expect(s.theme).toBe('dark');
    expect(s.speechRecognitionConsent).toBe(false);
  });
});
