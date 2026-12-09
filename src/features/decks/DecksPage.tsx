import { useMemo, useState } from 'react';
import { BookOpen, Library, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { buildDeckTree } from '@/domain/decks/tree';
import { useDecks, useNoteCounts } from '@/data/hooks';
import { Button } from '@/shared/ui/Button';
import { Menu } from '@/shared/ui/Menu';
import { EmptyState, PageHeader, Spinner } from '@/shared/ui/misc';
import { DeckTree } from './DeckTree';
import { TextbookDialog } from './TextbookDialog';
import { useDeckDialogs } from './useDeckDialogs';

export function DecksPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const decks = useDecks();
  const counts = useNoteCounts();
  const [textbookOpen, setTextbookOpen] = useState(false);
  const { dialogs, create, edit, trash } = useDeckDialogs(decks ?? []);
  const tree = useMemo(() => buildDeckTree(decks ?? []), [decks]);

  return (
    <>
      <PageHeader
        title={t('decks.title')}
        actions={
          <>
            <Button
              variant="primary"
              icon={<Plus aria-hidden className="size-5" />}
              onClick={() => create()}
            >
              <span className="hidden sm:inline">{t('decks.new')}</span>
              <span className="sm:hidden">{t('decks.newShort')}</span>
            </Button>
            <Menu
              label={t('common.moreActions')}
              items={[
                {
                  label: t('decks.textbook.title'),
                  icon: <BookOpen aria-hidden className="size-4" />,
                  onSelect: () => setTextbookOpen(true),
                },
                {
                  label: t('trash.title'),
                  icon: <Trash2 aria-hidden className="size-4" />,
                  onSelect: () => void navigate('/trash'),
                },
              ]}
            />
          </>
        }
      />

      {!decks || !counts ? (
        <Spinner label={t('common.loading')} />
      ) : decks.length === 0 ? (
        <EmptyState
          icon={<Library className="size-8" />}
          title={t('decks.emptyTitle')}
          text={t('decks.emptyText')}
          action={
            <>
              <Button variant="primary" onClick={() => setTextbookOpen(true)}>
                {t('decks.textbook.title')}
              </Button>
              <Button onClick={() => create()}>{t('decks.new')}</Button>
            </>
          }
        />
      ) : (
        <DeckTree
          nodes={tree}
          counts={counts}
          onCreateChild={create}
          onEdit={edit}
          onTrash={trash}
        />
      )}

      {dialogs}
      <TextbookDialog open={textbookOpen} onClose={() => setTextbookOpen(false)} />
    </>
  );
}
