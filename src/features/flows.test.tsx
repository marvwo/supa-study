import { describe, expect, it, vi } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import { renderApp } from '@/test/renderApp';
import { createDeck } from '@/data/repositories/decks';
import { createNote, listNotes } from '@/data/repositories/notes';
import { db } from '@/data/db';

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [false, () => undefined],
    offlineReady: [false, () => undefined],
    updateServiceWorker: async () => undefined,
  }),
}));

describe('Abläufe', () => {
  it('legt ein Deck über den Dialog an', async () => {
    const { user } = renderApp('/decks');
    await user.click(await screen.findByRole('button', { name: /^Neu/ }));
    const dialog = await screen.findByRole('dialog', { name: 'Neues Deck' });
    await user.type(within(dialog).getByLabelText('Name'), 'Unit 1 – Hello');
    await user.selectOptions(within(dialog).getByLabelText('Sprache, die du lernst'), 'es');
    await user.click(within(dialog).getByRole('radio', { name: /^Deutsch → Spanisch/ }));
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }));

    expect(await screen.findByRole('link', { name: /Unit 1 – Hello/ })).toBeInTheDocument();
    const [deck] = await db.decks.toArray();
    expect(deck).toMatchObject({ name: 'Unit 1 – Hello', tgtLang: 'es', direction: 'backward' });
  });

  it('verlangt einen Namen', async () => {
    const { user } = renderApp('/decks');
    await user.click(await screen.findByRole('button', { name: /^Neu/ }));
    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Anlegen' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(
      'Bitte gib dem Deck einen Namen.',
    );
    expect(await db.decks.count()).toBe(0);
  });

  it('Schnelleingabe: Wort, Enter, Bedeutungen, Enter', async () => {
    const deck = await createDeck({ name: 'Unit 1', tgtLang: 'en' });
    const { user } = renderApp(`/decks/${deck.id}/add`);
    const term = await screen.findByLabelText('Englisch');
    await user.type(term, 'big{Enter}');
    expect(screen.getByLabelText('Deutsch')).toHaveFocus();
    await user.keyboard('groß, dick{Enter}');
    await waitFor(async () => expect(await listNotes(deck.id)).toHaveLength(1));
    expect(term).toHaveFocus();
    expect(term).toHaveValue('');
    const [note] = await listNotes(deck.id);
    expect(note?.translations).toEqual(['groß', 'dick']);
    expect(await screen.findByText('1 Vokabel hinzugefügt')).toBeInTheDocument();
  });

  it('warnt vor Duplikaten', async () => {
    const deck = await createDeck({ name: 'Unit 1', tgtLang: 'en' });
    await createNote(deck.id, { term: 'house', translations: ['Haus'] });
    const { user } = renderApp(`/decks/${deck.id}/add`);
    await user.type(await screen.findByLabelText('Englisch'), 'House');
    expect(await screen.findByText(/Gibt es schon in „Unit 1“/)).toBeInTheDocument();
  });

  it('Vokabel-Editor: Pflichtfelder, Speichern & nächste', async () => {
    const deck = await createDeck({ name: 'Unidad 1', tgtLang: 'es' });
    const { user } = renderApp(`/decks/${deck.id}/notes/new`);
    const save = await screen.findByRole('button', { name: 'Speichern & nächste' });
    await user.click(save);
    expect(await screen.findByText('Bitte gib das Wort ein.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Wort auf Spanisch'), 'el perro');
    await user.type(screen.getByLabelText('Übersetzung 1'), 'der Hund');
    await user.click(save);
    await waitFor(async () => expect(await listNotes(deck.id)).toHaveLength(1));
    expect(screen.getByLabelText('Wort auf Spanisch')).toHaveValue('');
    expect(screen.getByLabelText('Wort auf Spanisch')).toHaveAttribute('lang', 'es');
  });

  it('Deck-Seite listet und durchsucht Vokabeln', async () => {
    const deck = await createDeck({ name: 'Unit 2', tgtLang: 'en' });
    await createNote(deck.id, { term: 'apple', translations: ['Apfel'] });
    await createNote(deck.id, { term: 'banana', translations: ['Banane'] });
    const { user } = renderApp(`/decks/${deck.id}`);
    expect(await screen.findByRole('heading', { name: /Unit 2/ })).toBeInTheDocument();
    expect(await screen.findByText('2 Vokabeln')).toBeInTheDocument();
    expect(await screen.findByText('banana')).toBeInTheDocument();
    await user.type(screen.getByRole('searchbox', { name: 'Vokabeln durchsuchen' }), 'apf');
    await waitFor(() => expect(screen.queryByText('banana')).not.toBeInTheDocument());
    expect(screen.getByText('apple')).toBeInTheDocument();
    await user.clear(screen.getByRole('searchbox'));
    await user.type(screen.getByRole('searchbox'), 'kiwi');
    expect(await screen.findByText('Nichts gefunden')).toBeInTheDocument();
  });

  it('unbekannte Seite zeigt „nicht gefunden“', async () => {
    renderApp('/gibt-es-nicht');
    expect(await screen.findByText('Seite nicht gefunden')).toBeInTheDocument();
  });
});
