import { useState, type KeyboardEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { Plus, Trash2, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Deck, Example, Gender, Note, PartOfSpeech } from '@/domain/types';
import { languageName } from '@/domain/languages';
import { parseTags } from '@/domain/text/normalize';
import { useDecks, useNote } from '@/data/hooks';
import {
  createNote,
  NoteError,
  trashNotes,
  updateNote,
  type NoteInput,
} from '@/data/repositories/notes';
import { assignMediaOwner } from '@/data/repositories/media';
import { restoreFromTrash } from '@/data/repositories/trash';
import { Button, IconButton } from '@/shared/ui/Button';
import { Field, Input, Select, Textarea } from '@/shared/ui/Field';
import { PageHeader, Spinner } from '@/shared/ui/misc';
import { toast } from '@/shared/ui/toastStore';
import { NotFound } from '@/app/RouteError';
import { isRtl } from '@/domain/languages';
import { DuplicateHint } from './DuplicateHint';
import { ImageField } from './ImageField';
import { useDuplicates } from './useDuplicates';

const PARTS_OF_SPEECH: PartOfSpeech[] = [
  'noun',
  'verb',
  'adjective',
  'adverb',
  'pronoun',
  'preposition',
  'conjunction',
  'numeral',
  'interjection',
  'phrase',
  'other',
];
const GENDERS: Gender[] = ['m', 'f', 'n', 'mf'];

interface FormState {
  term: string;
  translations: string[];
  partOfSpeech: PartOfSpeech | '';
  gender: Gender | '';
  article: string;
  plural: string;
  phonetic: string;
  examples: Example[];
  mnemonic: string;
  tags: string;
  flagged: boolean;
  imageId: string;
}

const emptyForm = (): FormState => ({
  term: '',
  translations: [''],
  partOfSpeech: '',
  gender: '',
  article: '',
  plural: '',
  phonetic: '',
  examples: [],
  mnemonic: '',
  tags: '',
  flagged: false,
  imageId: '',
});

const fromNote = (n: Note): FormState => ({
  term: n.term,
  translations: n.translations.length ? n.translations : [''],
  partOfSpeech: n.partOfSpeech,
  gender: n.gender,
  article: n.article,
  plural: n.plural,
  phonetic: n.phonetic,
  examples: n.examples,
  mnemonic: n.mnemonic,
  tags: n.tags.join(', '),
  flagged: n.flagged === 1,
  imageId: n.imageId,
});

const toInput = (f: FormState): NoteInput => ({ ...f, tags: parseTags(f.tags) });

export default function NoteEditorPage() {
  const { deckId, noteId } = useParams();
  const { t } = useTranslation();
  const decks = useDecks();
  const note = useNote(noteId ?? '');

  if (!decks || (noteId && note === undefined)) return <Spinner label={t('common.loading')} />;
  const editing = noteId ? note : null;
  if (noteId && (!editing || editing.deletedAt)) return <NotFound />;
  const deck = decks.find((d) => d.id === (editing?.deckId ?? deckId));
  if (!deck) return <NotFound />;
  return <NoteEditor key={editing?.id ?? 'new'} deck={deck} decks={decks} note={editing ?? null} />;
}

function NoteEditor({ deck, decks, note }: { deck: Deck; decks: Deck[]; note: Note | null }) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [form, setForm] = useState<FormState>(() => (note ? fromNote(note) : emptyForm()));
  const [errors, setErrors] = useState<{ term?: string; translation?: string }>({});
  const [saving, setSaving] = useState(false);
  const [detailsOpen, setDetailsOpen] = useState(() => Boolean(note && hasDetails(note)));
  const duplicates = useDuplicates(form.term, note?.id ?? '');
  const fgLang = languageName(deck.tgtLang, i18n.language);
  const nativeLang = languageName(deck.srcLang, i18n.language);
  const deckUrl = `/decks/${deck.id}`;

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));

  const save = async (andNext: boolean) => {
    const nextErrors = {
      term: form.term.trim() ? undefined : t('notes.errors.term'),
      translation: form.translations.some((x) => x.trim())
        ? undefined
        : t('notes.errors.translation'),
    };
    setErrors(nextErrors);
    if (nextErrors.term || nextErrors.translation) {
      document.getElementById(nextErrors.term ? 'note-term' : 'note-translation-0')?.focus();
      return;
    }
    setSaving(true);
    try {
      if (note) {
        await updateNote(note.id, toInput(form));
        if (form.imageId) await assignMediaOwner([form.imageId], note.id);
        toast.success(t('notes.saved'));
        void navigate(deckUrl);
      } else {
        const created = await createNote(deck.id, toInput(form));
        if (form.imageId) await assignMediaOwner([form.imageId], created.id);
        toast.success(t('notes.created', { term: created.term }));
        if (andNext) {
          setForm(emptyForm());
          setDetailsOpen(false);
          document.getElementById('note-term')?.focus();
        } else {
          void navigate(deckUrl);
        }
      }
    } catch (e) {
      toast.error(e instanceof NoteError ? t(`notes.errors.${e.code}`) : t('errors.saveFailed'));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!note) return;
    await trashNotes([note.id]);
    toast.info(t('notes.trashed', { term: note.term }), {
      label: t('common.undo'),
      run: () => void restoreFromTrash(note.id),
    });
    void navigate(deckUrl);
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      void save(!note);
    }
  };

  const dir = isRtl(deck.tgtLang) ? 'rtl' : 'auto';

  return (
    <>
      <PageHeader
        backTo={deckUrl}
        title={note ? t('notes.editTitle') : t('notes.newTitle')}
        subtitle={deck.name}
        actions={
          note && (
            <IconButton label={t('notes.delete')} onClick={() => void remove()}>
              <Trash2 aria-hidden className="size-5" />
            </IconButton>
          )
        }
      />
      <form
        noValidate
        onKeyDown={onKeyDown}
        onSubmit={(e) => {
          e.preventDefault();
          void save(!note);
        }}
        className="flex flex-col gap-5"
      >
        <div className="card flex flex-col gap-4 p-4 md:p-5">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="note-term" className="text-sm font-semibold">
              {t('notes.fields.term', { lang: fgLang })}
            </label>
            <Input
              id="note-term"
              lang={deck.tgtLang}
              dir={dir}
              value={form.term}
              autoFocus={!note}
              autoCapitalize="off"
              autoComplete="off"
              spellCheck={false}
              aria-invalid={Boolean(errors.term)}
              aria-describedby={errors.term ? 'note-term-error' : undefined}
              onChange={(e) => set('term', e.target.value)}
              className="text-lg"
            />
            {errors.term && (
              <p id="note-term-error" role="alert" className="text-bad text-sm font-medium">
                {errors.term}
              </p>
            )}
            <DuplicateHint duplicates={duplicates} decks={decks} />
          </div>

          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1.5 text-sm font-semibold">
              {t('notes.fields.translations', { lang: nativeLang })}
            </legend>
            {form.translations.map((value, i) => (
              <div key={i} className="flex gap-1">
                <Input
                  id={`note-translation-${i}`}
                  lang={deck.srcLang}
                  value={value}
                  aria-label={t('notes.fields.translationN', { n: i + 1 })}
                  aria-invalid={i === 0 && Boolean(errors.translation)}
                  onChange={(e) =>
                    set(
                      'translations',
                      form.translations.map((x, j) => (j === i ? e.target.value : x)),
                    )
                  }
                />
                {form.translations.length > 1 && (
                  <IconButton
                    label={t('notes.removeTranslation', { n: i + 1 })}
                    onClick={() =>
                      set(
                        'translations',
                        form.translations.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <X aria-hidden className="size-5" />
                  </IconButton>
                )}
              </div>
            ))}
            {errors.translation && (
              <p role="alert" className="text-bad text-sm font-medium">
                {errors.translation}
              </p>
            )}
            <div>
              <Button
                size="sm"
                variant="ghost"
                icon={<Plus aria-hidden className="size-4" />}
                onClick={() => set('translations', [...form.translations, ''])}
              >
                {t('notes.addTranslation')}
              </Button>
            </div>
            <p className="text-ink-faint text-sm">{t('notes.translationsHint')}</p>
          </fieldset>
        </div>

        <details
          open={detailsOpen}
          onToggle={(e) => setDetailsOpen(e.currentTarget.open)}
          className="card group p-4 md:p-5"
        >
          <summary className="-m-2 flex min-h-11 cursor-pointer items-center rounded-xl p-2 font-semibold">
            {t('notes.moreDetails')}
          </summary>
          <div className="mt-4 flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label={t('notes.fields.partOfSpeech')}>
                {({ id }) => (
                  <Select
                    id={id}
                    value={form.partOfSpeech}
                    onChange={(e) => set('partOfSpeech', e.target.value as PartOfSpeech | '')}
                  >
                    <option value="">{t('common.none')}</option>
                    {PARTS_OF_SPEECH.map((p) => (
                      <option key={p} value={p}>
                        {t(`notes.pos.${p}`)}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label={t('notes.fields.phonetic')}>
                {({ id }) => (
                  <Input
                    id={id}
                    value={form.phonetic}
                    placeholder="/ˈhaʊs/"
                    onChange={(e) => set('phonetic', e.target.value)}
                  />
                )}
              </Field>
            </div>

            {form.partOfSpeech === 'noun' && (
              <div className="grid gap-4 sm:grid-cols-3">
                <Field label={t('notes.fields.article')}>
                  {({ id }) => (
                    <Input
                      id={id}
                      lang={deck.tgtLang}
                      value={form.article}
                      placeholder={t('notes.articlePlaceholder')}
                      onChange={(e) => set('article', e.target.value)}
                    />
                  )}
                </Field>
                <Field label={t('notes.fields.gender')}>
                  {({ id }) => (
                    <Select
                      id={id}
                      value={form.gender}
                      onChange={(e) => set('gender', e.target.value as Gender | '')}
                    >
                      <option value="">{t('common.none')}</option>
                      {GENDERS.map((g) => (
                        <option key={g} value={g}>
                          {t(`notes.gender.${g}`)}
                        </option>
                      ))}
                    </Select>
                  )}
                </Field>
                <Field label={t('notes.fields.plural')}>
                  {({ id }) => (
                    <Input
                      id={id}
                      lang={deck.tgtLang}
                      value={form.plural}
                      onChange={(e) => set('plural', e.target.value)}
                    />
                  )}
                </Field>
              </div>
            )}

            <fieldset className="flex flex-col gap-3">
              <legend className="mb-1.5 text-sm font-semibold">{t('notes.fields.examples')}</legend>
              {form.examples.map((ex, i) => (
                <div key={i} className="bg-sunken flex gap-1 rounded-xl p-2">
                  <div className="flex flex-1 flex-col gap-2">
                    <Input
                      lang={deck.tgtLang}
                      dir={dir}
                      value={ex.text}
                      aria-label={t('notes.exampleText', { n: i + 1, lang: fgLang })}
                      placeholder={t('notes.exampleTextPlaceholder', { lang: fgLang })}
                      onChange={(e) =>
                        set(
                          'examples',
                          form.examples.map((x, j) =>
                            j === i ? { ...x, text: e.target.value } : x,
                          ),
                        )
                      }
                    />
                    <Input
                      lang={deck.srcLang}
                      value={ex.translation}
                      aria-label={t('notes.exampleTranslation', { n: i + 1 })}
                      placeholder={t('notes.exampleTranslationPlaceholder')}
                      onChange={(e) =>
                        set(
                          'examples',
                          form.examples.map((x, j) =>
                            j === i ? { ...x, translation: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </div>
                  <IconButton
                    label={t('notes.removeExample', { n: i + 1 })}
                    onClick={() =>
                      set(
                        'examples',
                        form.examples.filter((_, j) => j !== i),
                      )
                    }
                  >
                    <X aria-hidden className="size-5" />
                  </IconButton>
                </div>
              ))}
              <div>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Plus aria-hidden className="size-4" />}
                  onClick={() => set('examples', [...form.examples, { text: '', translation: '' }])}
                >
                  {t('notes.addExample')}
                </Button>
              </div>
            </fieldset>

            <Field label={t('notes.fields.mnemonic')} hint={t('notes.mnemonicHint')}>
              {({ id, describedBy }) => (
                <Textarea
                  id={id}
                  rows={2}
                  value={form.mnemonic}
                  aria-describedby={describedBy}
                  onChange={(e) => set('mnemonic', e.target.value)}
                />
              )}
            </Field>

            <Field label={t('notes.fields.tags')} hint={t('notes.tagsHint')}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  value={form.tags}
                  aria-describedby={describedBy}
                  onChange={(e) => set('tags', e.target.value)}
                />
              )}
            </Field>

            <ImageField imageId={form.imageId} onChange={(id) => set('imageId', id)} />

            <label className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={form.flagged}
                onChange={(e) => set('flagged', e.target.checked)}
                className="size-5 accent-(--color-accent)"
              />
              <span>
                <span className="font-semibold">{t('notes.fields.flagged')}</span>
                <span className="text-ink-faint block text-sm">{t('notes.flaggedHint')}</span>
              </span>
            </label>
          </div>
        </details>

        <div className="border-line bg-paper sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 -mx-4 flex justify-end gap-2 border-t px-4 py-3 md:bottom-0 md:mx-0 md:border-t-0 md:px-0">
          <Button className="hidden sm:inline-flex" onClick={() => void navigate(deckUrl)}>
            {t('common.cancel')}
          </Button>
          {!note && (
            <Button
              className="flex-1 sm:flex-none"
              onClick={() => void save(false)}
              disabled={saving}
            >
              {t('notes.saveAndClose')}
            </Button>
          )}
          <Button type="submit" variant="primary" className="flex-1 sm:flex-none" disabled={saving}>
            {note ? t('common.save') : t('notes.saveAndNext')}
          </Button>
        </div>
        <p className="text-ink-faint hidden text-right text-sm md:block">
          {t('notes.shortcutHint')}
        </p>
      </form>
    </>
  );
}

function hasDetails(n: Note): boolean {
  return Boolean(
    n.partOfSpeech ||
    n.plural ||
    n.phonetic ||
    n.examples.length ||
    n.mnemonic ||
    n.tags.length ||
    n.imageId ||
    n.flagged,
  );
}
