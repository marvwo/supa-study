import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { isRtl } from '@/domain/languages';

export function EmptyState({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: ReactNode;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
      <div
        className="bg-accent-soft text-accent flex size-16 items-center justify-center rounded-2xl"
        aria-hidden
      >
        {icon}
      </div>
      <h2 className="font-display text-lg font-bold">{title}</h2>
      {text && <p className="text-ink-soft max-w-sm">{text}</p>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  backTo,
  actions,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  backTo?: string;
  actions?: ReactNode;
}) {
  const { t } = useTranslation();
  return (
    <header className="mb-5 flex items-start gap-2">
      {backTo && (
        <Link
          to={backTo}
          aria-label={t('common.back')}
          className="text-ink-soft hover:bg-sunken hover:text-ink -ml-2 inline-flex size-11 shrink-0 items-center justify-center rounded-xl"
        >
          <ArrowLeft aria-hidden className="size-5" />
        </Link>
      )}
      <div className="min-w-0 flex-1 pt-1">
        <h1 className="font-display text-2xl leading-tight font-extrabold tracking-tight break-words md:text-3xl">
          {title}
        </h1>
        {subtitle && <div className="text-ink-soft mt-1">{subtitle}</div>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </header>
  );
}

/** Fremdsprachiger Text mit korrektem lang/dir (Screenreader, RTL). */
export function LangText({
  lang,
  children,
  className,
}: {
  lang: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span lang={lang} dir={isRtl(lang) ? 'rtl' : 'auto'} className={className}>
      {children}
    </span>
  );
}

export function Spinner({ label }: { label: string }) {
  return (
    <div role="status" className="text-ink-faint flex items-center justify-center p-10">
      <span
        className="size-6 animate-spin rounded-full border-2 border-current border-t-transparent"
        aria-hidden
      />
      <span className="sr-only">{label}</span>
    </div>
  );
}

export function Badge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'bg-sunken text-ink-soft inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold',
        className,
      )}
    >
      {children}
    </span>
  );
}
