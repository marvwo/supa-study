import { useRef, useState } from 'react';
import { useParams } from 'react-router';
import { Undo2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { Deck, Note } from '@/domain/types';
import { isRtl, languageName } from '@/domain/languages';
import { splitAnswers } from '@/domain/text/normalize';
import { useDecks } from '@/data/hooks';
import { createNote, trashNotes } from '@/data/repositories/notes';
import { Button, IconButton } from '@/shared/ui/Button';
import { Input } from '@/shared/ui/Field';
import { LangText, PageHeader, Spinner } from '@/shared/ui/misc';
import { toast } from '@/shared/ui/toastStore';
import { NotFound } from '@/app/RouteError';
import { DuplicateHint } from './DuplicateHint';
import { useDuplicates } from './useDuplicates';

export default function QuickAddPage() {
  const { deckId = '' } = useParams();
  const { t } = useTranslation();
  const decks = useDecks();
  if (!decks) return <Spinner label={t('common.loading')} />;
  const deck = decks.find((d) => d.id === deckId);
  if (!deck) return <NotFound />;
  return <QuickAdd deck={deck} decks={decks} />;
}

function QuickAdd({ deck, decks }: { deck: Deck; decks: Deck[] }) {
  const { t, i18n } = useTranslation();
  const [term, setTerm] = useState('');
  const [answers, setAnswers] = useState('');
  const [added, setAdded] = useState<Note[]>([]);
  const termRef = useRef<HTMLInputElement>(null);
  const answerRef = useRef<HTMLInputElement>(null);
  const duplicates = useDuplicates(term);
  const fgLang = languageName(deck.tgtLang, i18n.language);
  const nativeLang = languageName(deck.srcLang, i18n.language);

  const submit = async () => {
    if (!term.trim()) {
      termRef.current?.focus();
      return;
    }
    const translations = splitAnswers(answers);
    if (translations.length === 0) {
      answerRef.current?.focus();
      return;
    }
    // Felder sofort leeren, damit schnelles Weitertippen nicht überschrieben wird.
    const savedTerm = term;
    const savedAnswers = answers;
    setTerm('');
    setAnswers('');
    termRef.current?.focus();
    try {
      const note = await createNote(deck.id, { term: savedTerm, translations });
      setAdded((list) => [note, ...list]);
    } catch {
      toast.error(t('errors.saveFailed'));
      setTerm((current) => current || savedTerm);
      setAnswers((current) => current || savedAnswers);
    }
  };

  const undo = async (note: Note) => {
    await trashNotes([note.id]);
    setAdded((list) => list.filter((n) => n.id !== note.id));
  };

  return (
    <>
      <PageHeader backTo={`/decks/${deck.id}`} title={t('notes.quickAdd')} subtitle={deck.name} />
      <p className="text-ink-soft mb-4">{t('notes.quick.intro')}</p>
      <form
        className="card flex flex-col gap-3 p-4 md:p-5"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quick-term" className="text-sm font-semibold">
              {fgLang}
            </label>
            <Input
              id="quick-term"
              ref={termRef}
              lang={deck.tgtLang}
              dir={isRtl(deck.tgtLang) ? 'rtl' : 'auto'}
              value={term}
              autoFocus
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              enterKeyHint="next"
              onChange={(e) => setTerm(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  answerRef.current?.focus();
                }
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="quick-answer" className="text-sm font-semibold">
              {nativeLang}
            </label>
            <Input
              id="quick-answer"
              ref={answerRef}
              lang={deck.srcLang}
              value={answers}
              autoComplete="off"
              enterKeyHint="done"
              aria-describedby="quick-hint"
              onChange={(e) => setAnswers(e.target.value)}
            />
          </div>
        </div>
        <DuplicateHint duplicates={duplicates} decks={decks} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p id="quick-hint" className="text-ink-faint text-sm">
            {t('notes.quick.hint')}
          </p>
          <Button type="submit" variant="primary">
            {t('notes.quick.submit')}
          </Button>
        </div>
      </form>

      <section aria-live="polite" className="mt-6">
        {added.length > 0 && (
          <>
            <h2 className="text-ink-faint mb-2 text-sm font-bold tracking-wide uppercase">
              {t('notes.quick.added', { count: added.length })}
            </h2>
            <ul className="card divide-line divide-y">
              {added.map((note) => (
                <li key={note.id} className="animate-rise flex items-center gap-2 py-1 pr-1 pl-4">
                  <span className="min-w-0 flex-1 truncate">
                    <LangText lang={deck.tgtLang} className="font-semibold">
                      {note.term}
                    </LangText>
                    <span className="text-ink-faint"> – </span>
                    <LangText lang={deck.srcLang} className="text-ink-soft">
                      {note.translations.join(', ')}
                    </LangText>
                  </span>
                  <IconButton
                    label={t('notes.quick.undo', { term: note.term })}
                    onClick={() => void undo(note)}
                  >
                    <Undo2 aria-hidden className="size-5" />
                  </IconButton>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
