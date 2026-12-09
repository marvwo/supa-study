import { useState } from 'react';
import { Folder, RotateCcw, Trash2, WholeWord } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useTrash } from '@/data/hooks';
import {
  emptyTrash,
  purgeFromTrash,
  restoreFromTrash,
  TRASH_RETENTION_MS,
  TrashError,
  type TrashItem,
} from '@/data/repositories/trash';
import { Button, IconButton } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { EmptyState, PageHeader, Spinner } from '@/shared/ui/misc';
import { toast } from '@/shared/ui/toastStore';

const itemId = (item: TrashItem) => (item.kind === 'deck' ? item.deck.id : item.note.id);
const itemName = (item: TrashItem) => (item.kind === 'deck' ? item.deck.name : item.note.term);
const deletedAt = (item: TrashItem) =>
  item.kind === 'deck' ? item.deck.deletedAt : item.note.deletedAt;

export default function TrashPage() {
  const { t, i18n } = useTranslation();
  const items = useTrash();
  const [confirm, setConfirm] = useState<TrashItem | 'all' | null>(null);
  const days = Math.round(TRASH_RETENTION_MS / 86_400_000);
  const dateFormat = new Intl.DateTimeFormat(i18n.language, { dateStyle: 'medium' });

  const restore = async (item: TrashItem) => {
    try {
      await restoreFromTrash(itemId(item));
      toast.success(t('trash.restored', { name: itemName(item) }));
    } catch (e) {
      toast.error(
        e instanceof TrashError && e.code === 'deck-trashed'
          ? t('trash.deckTrashed')
          : t('errors.saveFailed'),
      );
    }
  };

  const purge = async () => {
    if (confirm === 'all') await emptyTrash();
    else if (confirm) await purgeFromTrash(itemId(confirm));
    setConfirm(null);
    toast.success(t('trash.purged'));
  };

  return (
    <>
      <PageHeader
        backTo="/decks"
        title={t('trash.title')}
        subtitle={t('trash.retention', { days })}
        actions={
          items && items.length > 0 ? (
            <Button variant="ghost" onClick={() => setConfirm('all')}>
              {t('trash.empty')}
            </Button>
          ) : undefined
        }
      />
      {!items ? (
        <Spinner label={t('common.loading')} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Trash2 className="size-8" />}
          title={t('trash.emptyTitle')}
          text={t('trash.emptyText')}
        />
      ) : (
        <ul className="card divide-line divide-y">
          {items.map((item) => (
            <li key={itemId(item)} className="flex items-center gap-3 py-2 pr-2 pl-4">
              {item.kind === 'deck' ? (
                <Folder aria-hidden className="text-ink-faint size-5 shrink-0" />
              ) : (
                <WholeWord aria-hidden className="text-ink-faint size-5 shrink-0" />
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{itemName(item)}</p>
                <p className="text-ink-faint truncate text-sm">
                  {item.kind === 'deck'
                    ? t('trash.deckInfo', { count: item.contains })
                    : t('trash.noteInfo', { deck: item.deckName })}
                  {' · '}
                  {t('trash.deletedOn', { date: dateFormat.format(deletedAt(item)) })}
                </p>
              </div>
              <IconButton
                label={t('trash.restoreItem', { name: itemName(item) })}
                onClick={() => void restore(item)}
              >
                <RotateCcw aria-hidden className="size-5" />
              </IconButton>
              <IconButton
                label={t('trash.purgeItem', { name: itemName(item) })}
                onClick={() => setConfirm(item)}
              >
                <Trash2 aria-hidden className="text-bad size-5" />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={confirm !== null}
        title={confirm === 'all' ? t('trash.emptyConfirmTitle') : t('trash.purgeConfirmTitle')}
        description={t('trash.purgeConfirmText')}
        confirmLabel={t('trash.purgeConfirm')}
        danger
        onClose={() => setConfirm(null)}
        onConfirm={() => void purge()}
      />
    </>
  );
}
