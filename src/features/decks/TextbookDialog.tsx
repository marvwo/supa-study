import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { languageName } from '@/domain/languages';
import { createTextbookDecks } from '@/data/repositories/decks';
import { requestPersistentStorage } from '@/data/db';
import { useSettings } from '@/data/hooks';
import { Dialog } from '@/shared/ui/Dialog';
import { Button } from '@/shared/ui/Button';
import { Field, Input, Select } from '@/shared/ui/Field';
import { toast } from '@/shared/ui/toastStore';
import { LanguageSelect } from './LanguageSelect';

const UNIT_LABELS: Record<string, string> = {
  en: 'Unit',
  es: 'Unidad',
  fr: 'Unité',
  la: 'Lektion',
};

export function TextbookDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return open ? <TextbookForm onClose={onClose} /> : null;
}

function TextbookForm({ onClose }: { onClose: () => void }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const settings = useSettings();
  const [lang, setLang] = useState('en');
  const [grade, setGrade] = useState(String(settings?.gradeLevel ?? 5));
  const [unitLabel, setUnitLabel] = useState(UNIT_LABELS.en ?? 'Unit');
  const [unitCount, setUnitCount] = useState('6');
  const name = t('decks.textbook.deckName', { lang: languageName(lang, i18n.language), grade });

  const submit = async () => {
    const root = await createTextbookDecks({
      name,
      tgtLang: lang,
      unitLabel: unitLabel.trim() || 'Unit',
      unitCount: Number(unitCount) || 1,
    });
    void requestPersistentStorage();
    toast.success(t('decks.form.created', { name }));
    onClose();
    void navigate(`/decks/${root.id}`);
  };

  return (
    <Dialog
      open
      onClose={onClose}
      title={t('decks.textbook.title')}
      description={t('decks.textbook.description')}
      onSubmit={() => void submit()}
      footer={
        <>
          <Button onClick={onClose}>{t('common.cancel')}</Button>
          <Button type="submit" variant="primary">
            {t('decks.form.create')}
          </Button>
        </>
      }
    >
      <Field label={t('decks.form.language')}>
        {({ id }) => (
          <LanguageSelect
            id={id}
            value={lang}
            onChange={(value) => {
              setLang(value);
              setUnitLabel(UNIT_LABELS[value] ?? t('decks.textbook.unitDefault'));
            }}
          />
        )}
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label={t('decks.textbook.grade')}>
          {({ id }) => (
            <Select id={id} value={grade} onChange={(e) => setGrade(e.target.value)}>
              {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('decks.textbook.unitCount')}>
          {({ id }) => (
            <Input
              id={id}
              type="number"
              inputMode="numeric"
              min={1}
              max={30}
              value={unitCount}
              onChange={(e) => setUnitCount(e.target.value)}
            />
          )}
        </Field>
      </div>
      <Field label={t('decks.textbook.unitLabel')} hint={t('decks.textbook.unitLabelHint')}>
        {({ id, describedBy }) => (
          <Input
            id={id}
            value={unitLabel}
            maxLength={30}
            aria-describedby={describedBy}
            onChange={(e) => setUnitLabel(e.target.value)}
          />
        )}
      </Field>
      <p className="bg-sunken text-ink-soft rounded-xl p-3 text-sm">
        {t('decks.textbook.preview', {
          name,
          label: unitLabel || 'Unit',
          count: Number(unitCount) || 1,
        })}
      </p>
    </Dialog>
  );
}
