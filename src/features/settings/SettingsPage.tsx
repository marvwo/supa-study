import { useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { ChevronRight, HardDrive, ShieldCheck, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { GradeLevel, Settings, ThemeSetting } from '@/domain/types';
import { ratingButtonsForGrade } from '@/domain/decks/config';
import { useSettings } from '@/data/hooks';
import { updateSettings } from '@/data/repositories/settings';
import { deleteAllData } from '@/data/repositories/trash';
import { requestPersistentStorage } from '@/data/db';
import { Button } from '@/shared/ui/Button';
import { ConfirmDialog } from '@/shared/ui/ConfirmDialog';
import { Field, Input, Select } from '@/shared/ui/Field';
import { PageHeader, Spinner } from '@/shared/ui/misc';
import { toast } from '@/shared/ui/toastStore';
import { cn } from '@/shared/lib/cn';

export default function SettingsPage() {
  const { t } = useTranslation();
  const settings = useSettings();
  if (!settings) return <Spinner label={t('common.loading')} />;
  return <SettingsView settings={settings} />;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mb-8">
      <h2 className="text-ink-faint mb-2 text-sm font-bold tracking-wide uppercase">{title}</h2>
      <div className="card flex flex-col gap-5 p-4 md:p-5">{children}</div>
    </section>
  );
}

function Segmented<T extends string | number>({
  legend,
  value,
  options,
  onChange,
}: {
  legend: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-semibold">{legend}</legend>
      <div className="bg-sunken flex flex-wrap gap-1 rounded-2xl p-1">
        {options.map((o) => (
          <label key={String(o.value)} className="flex-1">
            <input
              type="radio"
              className="peer sr-only"
              checked={value === o.value}
              onChange={() => onChange(o.value)}
            />
            <span
              className={cn(
                'text-ink-soft peer-focus-visible:outline-accent flex min-h-11 cursor-pointer items-center justify-center rounded-xl px-3 text-sm font-semibold whitespace-nowrap peer-focus-visible:outline-3',
                value === o.value && 'bg-surface text-ink shadow-sm',
              )}
            >
              {o.label}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Switch({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4">
      <span>
        <span className="block font-semibold">{label}</span>
        {hint && <span className="text-ink-faint block text-sm">{hint}</span>}
      </span>
      <input
        type="checkbox"
        role="switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden
        className="bg-line peer-checked:bg-accent peer-focus-visible:outline-accent relative h-7 w-12 shrink-0 rounded-full transition-colors peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 after:absolute after:top-1 after:left-1 after:size-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5"
      />
    </label>
  );
}

interface StorageInfo {
  persisted: boolean;
  usage: number;
}

async function readStorageInfo(): Promise<StorageInfo | null> {
  if (!navigator.storage?.estimate) return null;
  const [estimate, persisted] = await Promise.all([
    navigator.storage.estimate(),
    navigator.storage.persisted?.() ?? Promise.resolve(false),
  ]);
  return { persisted, usage: estimate.usage ?? 0 };
}

function useStorageInfo() {
  const [info, setInfo] = useState<StorageInfo | null>(null);
  useEffect(() => {
    let alive = true;
    void readStorageInfo().then((value) => {
      if (alive) setInfo(value);
    });
    return () => {
      alive = false;
    };
  }, []);
  const refresh = async () => setInfo(await readStorageInfo());
  return { info, refresh };
}

function SettingsView({ settings }: { settings: Settings }) {
  const { t, i18n } = useTranslation();
  const set = (patch: Partial<Settings>) => void updateSettings(patch);
  const { info, refresh } = useStorageInfo();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleteText, setDeleteText] = useState('');
  const deleteWord = t('settings.data.deleteWord');
  const mb = (bytes: number) =>
    new Intl.NumberFormat(i18n.language, { maximumFractionDigits: 1 }).format(bytes / 1_048_576);

  return (
    <>
      <PageHeader title={t('settings.title')} />

      <Section title={t('settings.appearance.title')}>
        <Segmented<ThemeSetting>
          legend={t('settings.appearance.theme')}
          value={settings.theme}
          onChange={(theme) => set({ theme })}
          options={[
            { value: 'system', label: t('settings.appearance.system') },
            { value: 'light', label: t('settings.appearance.light') },
            { value: 'dark', label: t('settings.appearance.dark') },
          ]}
        />
        <Segmented<Settings['fontScale']>
          legend={t('settings.appearance.fontSize')}
          value={settings.fontScale}
          onChange={(fontScale) => set({ fontScale })}
          options={[
            { value: 90, label: t('settings.appearance.fontSmall') },
            { value: 100, label: t('settings.appearance.fontNormal') },
            { value: 112, label: t('settings.appearance.fontLarge') },
            { value: 125, label: t('settings.appearance.fontXl') },
          ]}
        />
        <Switch
          label={t('settings.appearance.reducedMotion')}
          hint={t('settings.appearance.reducedMotionHint')}
          checked={settings.reducedMotion}
          onChange={(reducedMotion) => set({ reducedMotion })}
        />
        <Segmented<Settings['uiLanguage']>
          legend={t('settings.appearance.language')}
          value={settings.uiLanguage}
          onChange={(uiLanguage) => set({ uiLanguage })}
          options={[
            { value: 'de', label: 'Deutsch' },
            { value: 'en', label: 'English' },
          ]}
        />
      </Section>

      <Section title={t('settings.learning.title')}>
        <Field
          label={t('settings.learning.grade')}
          hint={
            ratingButtonsForGrade(settings.gradeLevel) === 2
              ? t('settings.learning.gradeHintSimple')
              : t('settings.learning.gradeHintFull')
          }
        >
          {({ id, describedBy }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              value={settings.gradeLevel ?? ''}
              onChange={(e) =>
                set({ gradeLevel: e.target.value ? (Number(e.target.value) as GradeLevel) : null })
              }
            >
              <option value="">{t('settings.learning.gradeNone')}</option>
              {[5, 6, 7, 8, 9, 10, 11, 12, 13].map((g) => (
                <option key={g} value={g}>
                  {t('settings.learning.gradeN', { n: g })}
                </option>
              ))}
            </Select>
          )}
        </Field>
        <Field label={t('settings.learning.rollover')} hint={t('settings.learning.rolloverHint')}>
          {({ id, describedBy }) => (
            <Select
              id={id}
              aria-describedby={describedBy}
              value={settings.dayRolloverHour}
              onChange={(e) => set({ dayRolloverHour: Number(e.target.value) })}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((h) => (
                <option key={h} value={h}>
                  {`${String(h).padStart(2, '0')}:00`}
                </option>
              ))}
            </Select>
          )}
        </Field>
      </Section>

      <Section title={t('settings.data.title')}>
        <p className="text-ink-soft flex items-start gap-3">
          <ShieldCheck aria-hidden className="text-good mt-0.5 size-5 shrink-0" />
          {t('settings.data.local')}
        </p>
        {info && (
          <div className="flex flex-wrap items-center gap-3">
            <HardDrive aria-hidden className="text-ink-faint size-5" />
            <p className="flex-1 text-sm">
              {t('settings.data.usage', { used: mb(info.usage) })}
              <br />
              <span className={info.persisted ? 'text-good' : 'text-warn'}>
                {info.persisted ? t('settings.data.persisted') : t('settings.data.notPersisted')}
              </span>
            </p>
            {!info.persisted && (
              <Button
                size="sm"
                onClick={async () => {
                  const ok = await requestPersistentStorage();
                  await refresh();
                  if (ok) toast.success(t('settings.data.persisted'));
                  else toast.info(t('settings.data.persistDenied'));
                }}
              >
                {t('settings.data.persist')}
              </Button>
            )}
          </div>
        )}
        <Link
          to="/trash"
          className="hover:bg-sunken -mx-2 flex min-h-11 items-center gap-3 rounded-xl px-2 font-semibold"
        >
          <Trash2 aria-hidden className="text-ink-faint size-5" />
          <span className="flex-1">{t('trash.title')}</span>
          <ChevronRight aria-hidden className="text-ink-faint size-5" />
        </Link>
        <div className="border-line border-t pt-4">
          <Button variant="danger" onClick={() => setConfirmDelete(true)}>
            {t('settings.data.deleteAll')}
          </Button>
        </div>
      </Section>

      <p className="text-ink-faint text-center text-sm">
        supa-study {__APP_VERSION__} · {t('settings.about')}
      </p>

      <ConfirmDialog
        open={confirmDelete}
        title={t('settings.data.deleteAllTitle')}
        description={t('settings.data.deleteAllText')}
        confirmLabel={t('settings.data.deleteAll')}
        danger
        confirmDisabled={deleteText.trim().toLocaleUpperCase() !== deleteWord.toLocaleUpperCase()}
        onClose={() => {
          setConfirmDelete(false);
          setDeleteText('');
        }}
        onConfirm={async () => {
          await deleteAllData();
          localStorage.clear();
          window.location.assign('/');
        }}
      >
        <Field label={t('settings.data.deleteType', { word: deleteWord })}>
          {({ id }) => (
            <Input
              id={id}
              value={deleteText}
              autoComplete="off"
              onChange={(e) => setDeleteText(e.target.value)}
            />
          )}
        </Field>
      </ConfirmDialog>
    </>
  );
}
