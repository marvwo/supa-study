import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Deck, Id } from '@/domain/types';
import { trashDeck } from '@/data/repositories/decks';
import { restoreFromTrash } from '@/data/repositories/trash';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { toast } from '@/shared/ui/toastStore';
import { DeckFormDialog } from './DeckFormDialog';

type State =
  | { kind: 'none' }
  | { kind: 'create'; parentId: Id }
  | { kind: 'edit'; deck: Deck }
  | { kind: 'trash'; deck: Deck };

/** Gemeinsame Dialoge für Deck-Aktionen (Liste und Detailseite). */
export function useDeckDialogs(decks: readonly Deck[], onTrashed?: () => void) {
  const { t } = useTranslation();
  const [state, setState] = useState<State>({ kind: 'none' });
  const close = () => setState({ kind: 'none' });

  const confirmTrash = async (deck: Deck) => {
    close();
    await trashDeck(deck.id);
    onTrashed?.();
    toast.info(t('decks.trashed', { name: deck.name }), {
      label: t('common.undo'),
      run: () => void restoreFromTrash(deck.id),
    });
  };

  const dialogs = (
    <>
      <DeckFormDialog
        open={state.kind === 'create' || state.kind === 'edit'}
        onClose={close}
        decks={decks}
        deck={state.kind === 'edit' ? state.deck : undefined}
        defaultParentId={state.kind === 'create' ? state.parentId : ''}
      />
      <ConfirmDialog
        open={state.kind === 'trash'}
        title={t('decks.trashTitle')}
        description={state.kind === 'trash' ? t('decks.trashText', { name: state.deck.name }) : ''}
        confirmLabel={t('decks.trashConfirm')}
        danger
        onClose={close}
        onConfirm={() => state.kind === 'trash' && void confirmTrash(state.deck)}
      />
    </>
  );

  return {
    dialogs,
    create: (parentId: Id = '') => setState({ kind: 'create', parentId }),
    edit: (deck: Deck) => setState({ kind: 'edit', deck }),
    trash: (deck: Deck) => setState({ kind: 'trash', deck }),
  };
}
