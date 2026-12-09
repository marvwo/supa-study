import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { BookOpen, Library, Plus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { buildDeckTree, totalCount } from '@/domain/decks/tree';
import { languageName } from '@/domain/languages';
import { useDecks, useNoteCounts, useTotals } from '@/data/hooks';
import { Button } from '@/shared/ui/Button';
import { EmptyState, PageHeader, Spinner } from '@/shared/ui/misc';
import { deckColorClass } from '@/shared/ui/colors';
import { cn } from '@/shared/lib/cn';
import { TextbookDialog } from '@/features/decks/TextbookDialog';
import { useDeckDialogs } from '@/features/decks/useDeckDialogs';

function greetingKey(hour: number) {
  if (hour < 11) return 'home.greeting.morning';
  if (hour < 17) return 'home.greeting.day';
  return 'home.greeting.evening';
}

export function HomePage() {
  const { t, i18n } = useTranslation();
  const decks = useDecks();
  const counts = useNoteCounts();
  const totals = useTotals();
  const [textbookOpen, setTextbookOpen] = useState(false);
  const { dialogs, create } = useDeckDialogs(decks ?? []);
  const tree = useMemo(() => buildDeckTree(decks ?? []), [decks]);
  const [hour] = useState(() => new Date().getHours());

  if (!decks || !counts || !totals) return <Spinner label={t('common.loading')} />;

  return (
    <>
      <PageHeader title={t(greetingKey(hour))} subtitle={t('home.subtitle')} />
      {decks.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={<BookOpen className="size-8" />}
            title={t('home.emptyTitle')}
            text={t('home.emptyText')}
            action={
              <>
                <Button variant="primary" onClick={() => setTextbookOpen(true)}>
                  {t('decks.textbook.title')}
                </Button>
                <Button onClick={() => create()}>{t('decks.new')}</Button>
              </>
            }
          />
        </div>
      ) : (
        <>
          <dl className="mb-8 grid grid-cols-2 gap-3">
            <div className="card p-4">
              <dt className="text-ink-faint text-sm font-semibold">{t('home.totalWords')}</dt>
              <dd className="font-display text-3xl font-extrabold">
                {totals.notes.toLocaleString(i18n.language)}
              </dd>
            </div>
            <div className="card p-4">
              <dt className="text-ink-faint text-sm font-semibold">{t('home.totalDecks')}</dt>
              <dd className="font-display text-3xl font-extrabold">
                {totals.decks.toLocaleString(i18n.language)}
              </dd>
            </div>
          </dl>
          <section aria-labelledby="home-decks">
            <div className="mb-2 flex items-center justify-between">
              <h2
                id="home-decks"
                className="text-ink-faint text-sm font-bold tracking-wide uppercase"
              >
                {t('home.yourDecks')}
              </h2>
              <Link
                to="/decks"
                className="text-accent flex min-h-11 items-center gap-1 px-2 text-sm font-semibold"
              >
                <Library aria-hidden className="size-4" />
                {t('home.allDecks')}
              </Link>
            </div>
            <ul className="grid gap-3 sm:grid-cols-2">
              {tree.map((node) => (
                <li key={node.deck.id}>
                  <Link
                    to={`/decks/${node.deck.id}`}
                    className="card hover:border-accent flex h-full flex-col gap-1 p-4 transition-colors"
                  >
                    <span className="flex items-center gap-2">
                      <span
                        aria-hidden
                        className={cn('size-3 rounded-full', deckColorClass[node.deck.color])}
                      />
                      <span className="font-display truncate text-lg font-bold">
                        {node.deck.name}
                      </span>
                    </span>
                    <span className="text-ink-faint text-sm">
                      {languageName(node.deck.tgtLang, i18n.language)} ·{' '}
                      {t('decks.wordCount', { count: totalCount(node, counts) })}
                    </span>
                  </Link>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => create()}
                  className="border-line text-ink-soft hover:border-accent hover:text-accent flex h-full min-h-20 w-full items-center justify-center gap-2 rounded-(--radius-card) border-2 border-dashed font-semibold"
                >
                  <Plus aria-hidden className="size-5" />
                  {t('decks.new')}
                </button>
              </li>
            </ul>
          </section>
        </>
      )}
      {dialogs}
      <TextbookDialog open={textbookOpen} onClose={() => setTextbookOpen(false)} />
    </>
  );
}
