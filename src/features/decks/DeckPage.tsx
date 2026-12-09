import { useDeferredValue, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { useWindowVirtualizer } from '@tanstack/react-virtual';
import {
  FolderPlus,
  Keyboard,
  Pencil,
  Plus,
  Search,
  SearchX,
  Star,
  Trash2,
  WholeWord,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Deck, Note } from '@/domain/types';
import { buildDeckTree, deckPath, totalCount } from '@/domain/decks/tree';
import { languageName } from '@/domain/languages';
import { termKey } from '@/domain/text/normalize';
import { useDecks, useNoteCounts, useNotes } from '@/data/hooks';
import { setNoteFlag } from '@/data/repositories/notes';
import { ButtonLink } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Field';
import { Menu } from '@/shared/ui/Menu';
import { EmptyState, LangText, PageHeader, Spinner } from '@/shared/ui/misc';
import { deckColorClass } from '@/shared/ui/colors';
import { NotFound } from '@/app/RouteError';
import { cn } from '@/shared/lib/cn';
import { useDeckDialogs } from './useDeckDialogs';

export function DeckPage() {
  const { deckId = '' } = useParams();
  const { t } = useTranslation();
  const decks = useDecks();
  const deck = decks?.find((d) => d.id === deckId);

  if (!decks) return <Spinner label={t('common.loading')} />;
  if (!deck) return <NotFound />;
  return <DeckView key={deck.id} deck={deck} decks={decks} />;
}

function DeckView({ deck, decks }: { deck: Deck; decks: Deck[] }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const notes = useNotes(deck.id);
  const counts = useNoteCounts();
  const path = deckPath(decks, deck.id);
  const parent = path.at(-2);
  const { dialogs, create, edit, trash } = useDeckDialogs(decks, () =>
    navigate(parent ? `/decks/${parent.id}` : '/decks'),
  );
  const subdecks = useMemo(
    () =>
      buildDeckTree(decks).flatMap(function find(n): (typeof n)[] {
        return n.deck.id === deck.id ? n.children : n.children.flatMap(find);
      }),
    [decks, deck.id],
  );
  const lang = languageName(deck.tgtLang, i18n.language);

  return (
    <>
      {path.length > 1 && (
        <nav aria-label={t('decks.breadcrumb')} className="text-ink-faint mb-1 text-sm">
          <ol className="flex flex-wrap items-center gap-1">
            {path.slice(0, -1).map((d) => (
              <li key={d.id} className="after:ml-1 after:content-['/']">
                <Link to={`/decks/${d.id}`} className="hover:text-ink rounded hover:underline">
                  {d.name}
                </Link>
              </li>
            ))}
          </ol>
        </nav>
      )}
      <PageHeader
        backTo={parent ? `/decks/${parent.id}` : '/decks'}
        title={
          <span className="flex items-center gap-3">
            <span
              aria-hidden
              className={cn('size-3.5 shrink-0 rounded-full', deckColorClass[deck.color])}
            />
            {deck.name}
          </span>
        }
        subtitle={
          <>
            {t(`decks.direction.${deck.direction}`, { lang })}
            {deck.description && <p className="text-ink-faint mt-1">{deck.description}</p>}
          </>
        }
        actions={
          <Menu
            label={t('common.moreActions')}
            items={[
              {
                label: t('common.edit'),
                icon: <Pencil aria-hidden className="size-4" />,
                onSelect: () => edit(deck),
              },
              {
                label: t('decks.addSubdeck'),
                icon: <FolderPlus aria-hidden className="size-4" />,
                onSelect: () => create(deck.id),
              },
              {
                label: t('decks.trashConfirm'),
                icon: <Trash2 aria-hidden className="size-4" />,
                onSelect: () => trash(deck),
                danger: true,
              },
            ]}
          />
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        <ButtonLink
          to={`/decks/${deck.id}/notes/new`}
          variant="primary"
          icon={<Plus aria-hidden className="size-5" />}
        >
          {t('notes.add')}
        </ButtonLink>
        <ButtonLink to={`/decks/${deck.id}/add`} icon={<Keyboard aria-hidden className="size-5" />}>
          {t('notes.quickAdd')}
        </ButtonLink>
      </div>

      {subdecks.length > 0 && counts && (
        <section aria-labelledby="subdecks" className="mb-8">
          <h2
            id="subdecks"
            className="text-ink-faint mb-2 text-sm font-bold tracking-wide uppercase"
          >
            {t('decks.subdecks')}
          </h2>
          <ul className="grid gap-2 sm:grid-cols-2">
            {subdecks.map((node) => (
              <li key={node.deck.id}>
                <Link
                  to={`/decks/${node.deck.id}`}
                  className="card hover:border-accent flex min-h-14 items-center gap-3 px-4 py-3"
                >
                  <span
                    aria-hidden
                    className={cn('size-3 rounded-full', deckColorClass[node.deck.color])}
                  />
                  <span className="min-w-0 flex-1 truncate font-semibold">{node.deck.name}</span>
                  <span className="text-ink-faint text-sm">
                    {t('decks.wordCount', { count: totalCount(node, counts) })}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="words">
        <h2 id="words" className="text-ink-faint mb-2 text-sm font-bold tracking-wide uppercase">
          {t('notes.listTitle', { count: notes?.length ?? 0 })}
        </h2>
        {!notes ? (
          <Spinner label={t('common.loading')} />
        ) : notes.length === 0 ? (
          <div className="card">
            <EmptyState
              icon={<WholeWord className="size-8" />}
              title={t('notes.emptyTitle')}
              text={t('notes.emptyText')}
              action={
                <>
                  <ButtonLink to={`/decks/${deck.id}/notes/new`} variant="primary">
                    {t('notes.add')}
                  </ButtonLink>
                  <ButtonLink to={`/decks/${deck.id}/add`}>{t('notes.quickAdd')}</ButtonLink>
                </>
              }
            />
          </div>
        ) : (
          <NoteList notes={notes} deck={deck} />
        )}
      </section>
      {dialogs}
    </>
  );
}

function NoteList({ notes, deck }: { notes: Note[]; deck: Deck }) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const filtered = useMemo(() => {
    const tokens = termKey(deferred).split(' ').filter(Boolean);
    if (tokens.length === 0) return notes;
    return notes.filter((n) =>
      tokens.every((tok) => n.searchTokens.some((s) => s.startsWith(tok))),
    );
  }, [notes, deferred]);

  // Callback-Ref als State: Abstand der Liste zum Seitenanfang für den Fenster-Virtualisierer.
  const [listEl, setListEl] = useState<HTMLUListElement | null>(null);
  const virtualizer = useWindowVirtualizer({
    count: filtered.length,
    estimateSize: () => 68,
    overscan: 8,
    scrollMargin: listEl ? listEl.getBoundingClientRect().top + window.scrollY : 0,
  });

  return (
    <>
      <div className="relative mb-3">
        <Search
          aria-hidden
          className="text-ink-faint pointer-events-none absolute top-1/2 left-3.5 size-5 -translate-y-1/2"
        />
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('notes.searchPlaceholder')}
          aria-label={t('notes.searchLabel')}
          className="pl-11"
        />
      </div>
      {filtered.length === 0 ? (
        <EmptyState icon={<SearchX className="size-8" />} title={t('notes.noResults')} />
      ) : (
        <ul
          ref={setListEl}
          className="card relative overflow-hidden"
          style={{ height: virtualizer.getTotalSize() }}
          aria-label={t('notes.listLabel')}
        >
          {virtualizer.getVirtualItems().map((item) => {
            const note = filtered[item.index];
            if (!note) return null;
            return (
              <li
                key={note.id}
                data-index={item.index}
                ref={virtualizer.measureElement}
                className="border-line absolute inset-x-0 top-0 flex items-center border-b last:border-b-0"
                style={{
                  transform: `translateY(${item.start - virtualizer.options.scrollMargin}px)`,
                }}
              >
                <Link to={`/notes/${note.id}`} className="hover:bg-sunken min-w-0 flex-1 px-4 py-3">
                  <LangText lang={deck.tgtLang} className="block truncate font-semibold">
                    {note.article ? `${note.article} ` : ''}
                    {note.term}
                  </LangText>
                  <LangText lang={deck.srcLang} className="text-ink-soft block truncate text-sm">
                    {note.translations.join(', ')}
                  </LangText>
                </Link>
                <button
                  type="button"
                  onClick={() => void setNoteFlag(note.id, !note.flagged)}
                  aria-pressed={note.flagged === 1}
                  aria-label={t('notes.flagFor', { term: note.term })}
                  className="hover:bg-sunken mr-1 inline-flex size-11 items-center justify-center rounded-xl"
                >
                  <Star
                    aria-hidden
                    className={cn(
                      'size-5',
                      note.flagged ? 'fill-amber-400 text-amber-500' : 'text-ink-faint',
                    )}
                  />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
