import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react';
import type { Deck, DeckColor, DeckDirection, Id } from '@/domain/types';
import { DECK_COLORS } from '@/domain/types';
import { buildDeckTree, descendantIds, flattenTree } from '@/domain/decks/tree';
import { languageName } from '@/domain/languages';
import { createDeck, DeckError, updateDeck } from '@/data/repositories/decks';
import { requestPersistentStorage } from '@/data/db';
import { Dialog } from '@/shared/ui/Dialog';
import { Button } from '@/shared/ui/Button';
import { Field, Input, Select, Textarea } from '@/shared/ui/Field';
import { deckColorClass } from '@/shared/ui/colors';
import { toast } from '@/shared/ui/toastStore';
import { cn } from '@/shared/lib/cn';
import { LanguageSelect } from './LanguageSelect';

interface DeckFormDialogProps {
  open: boolean;
  onClose: () => void;
  decks: readonly Deck[];
  /** Zu bearbeitendes Deck; fehlt es, wird ein neues angelegt. */
  deck?: Deck;
  defaultParentId?: Id;
  onSaved?: (deck: Deck) => void;
}

export function DeckFormDialog(props: DeckFormDialogProps) {
  // Neu mounten bei jedem Öffnen, damit das Formular frisch startet.
  return props.open ? <DeckForm {...props} /> : null;
}

function DeckForm({ onClose, decks, deck, defaultParentId = '', onSaved }: DeckFormDialogProps) {
  const { t, i18n } = useTranslation();
  const parent = decks.find((d) => d.id === (deck?.parentId ?? defaultParentId));
  const [name, setName] = useState(deck?.name ?? '');
  const [tgtLang, setTgtLang] = useState(deck?.tgtLang ?? parent?.tgtLang ?? 'en');
  const [direction, setDirection] = useState<DeckDirection>(
    deck?.direction ?? parent?.direction ?? 'both',
  );
  const [color, setColor] = useState<DeckColor>(deck?.color ?? parent?.color ?? 'teal');
  const [parentId, setParentId] = useState<Id>(deck?.parentId ?? defaultParentId);
  const [description, setDescription] = useState(deck?.description ?? '');
  const [error, setError] = useState('');

  const parentOptions = useMemo(() => {
    const excluded = deck ? new Set([deck.id, ...descendantIds(decks, deck.id)]) : new Set<Id>();
    return flattenTree(buildDeckTree(decks)).filter((n) => !excluded.has(n.deck.id));
  }, [decks, deck]);

  const lang = languageName(tgtLang, i18n.language);

  const submit = async () => {
    if (!name.trim()) {
      setError(t('decks.form.nameRequired'));
      return;
    }
    try {
      const values = { name, tgtLang, direction, color, parentId, description };
      if (deck) {
        await updateDeck(deck.id, values);
        toast.success(t('decks.form.saved'));
        onSaved?.({ ...deck, ...values });
      } else {
        const created = await createDeck(values);
        void requestPersistentStorage();
        toast.success(t('decks.form.created', { name: created.name }));
        onSaved?.(created);
      }
      onClose();
    } catch (e) {
      setError(
        e instanceof DeckError && e.code === 'cycle'
          ? t('decks.form.cycle')
          : t('errors.saveFailed'),
      );
    }
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={deck ? t('decks.form.editTitle') : t('decks.form.newTitle')}
      onSubmit={() => void submit()}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            {deck ? t('common.save') : t('decks.form.create')}
          </Button>
        </>
      }
    >
      <Field label={t('decks.form.name')} error={error || undefined}>
        {({ id, describedBy, invalid }) => (
          <Input
            id={id}
            value={name}
            autoFocus
            maxLength={80}
            placeholder={t('decks.form.namePlaceholder')}
            aria-describedby={describedBy}
            aria-invalid={invalid}
            onChange={(e) => {
              setName(e.target.value);
              setError('');
            }}
          />
        )}
      </Field>

      <Field label={t('decks.form.language')} hint={t('decks.form.languageHint')}>
        {({ id, describedBy }) => (
          <LanguageSelect id={id} value={tgtLang} onChange={setTgtLang} describedBy={describedBy} />
        )}
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-semibold">{t('decks.form.direction')}</legend>
        {(['both', 'backward', 'forward'] as const).map((value) => (
          <label
            key={value}
            className={cn(
              'flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition-colors',
              direction === value
                ? 'border-accent bg-accent-soft/50'
                : 'border-line hover:bg-sunken',
            )}
          >
            <input
              type="radio"
              name="direction"
              value={value}
              checked={direction === value}
              onChange={() => setDirection(value)}
              className="mt-1 size-4 accent-(--color-accent)"
            />
            <span>
              <span className="block font-semibold">{t(`decks.direction.${value}`, { lang })}</span>
              <span className="text-ink-soft block text-sm">
                {t(`decks.direction.${value}Hint`, { lang })}
              </span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-semibold">{t('decks.form.color')}</legend>
        <div className="flex flex-wrap gap-2">
          {DECK_COLORS.map((c) => (
            <label key={c} className="relative cursor-pointer">
              <input
                type="radio"
                name="color"
                value={c}
                checked={color === c}
                onChange={() => setColor(c)}
                className="peer sr-only"
                aria-label={t(`decks.colors.${c}`)}
              />
              <span
                className={cn(
                  'ring-offset-surface peer-focus-visible:ring-accent flex size-11 items-center justify-center rounded-full text-white ring-offset-2 peer-focus-visible:ring-3',
                  deckColorClass[c],
                  color === c && 'ring-ink ring-3',
                )}
              >
                {color === c && <Check aria-hidden className="size-5" />}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Field label={t('decks.form.parent')}>
        {({ id }) => (
          <Select id={id} value={parentId} onChange={(e) => setParentId(e.target.value)}>
            <option value="">{t('decks.form.noParent')}</option>
            {parentOptions.map(({ deck: d, depth }) => (
              <option key={d.id} value={d.id}>
                {'  '.repeat(depth)}
                {d.name}
              </option>
            ))}
          </Select>
        )}
      </Field>

      <Field label={t('decks.form.description')}>
        {({ id }) => (
          <Textarea
            id={id}
            value={description}
            maxLength={500}
            rows={2}
            onChange={(e) => setDescription(e.target.value)}
          />
        )}
      </Field>
    </Dialog>
  );
}
