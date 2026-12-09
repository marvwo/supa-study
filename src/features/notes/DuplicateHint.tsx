import { Link } from 'react-router';
import { TriangleAlert } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Deck, Note } from '@/domain/types';

export function DuplicateHint({
  duplicates,
  decks,
}: {
  duplicates: Note[];
  decks: readonly Deck[];
}) {
  const { t } = useTranslation();
  const first = duplicates[0];
  if (!first) return null;
  const deckName = decks.find((d) => d.id === first.deckId)?.name ?? '';
  return (
    <p
      role="status"
      className="bg-warn-soft text-warn flex items-start gap-2 rounded-xl px-3 py-2 text-sm"
    >
      <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
      <span>
        {t('notes.duplicate', { deck: deckName, translations: first.translations.join(', ') })}{' '}
        <Link to={`/notes/${first.id}`} className="font-semibold underline">
          {t('notes.duplicateOpen')}
        </Link>
      </span>
    </p>
  );
}
