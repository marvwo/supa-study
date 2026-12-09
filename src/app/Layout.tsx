import { NavLink, Outlet, ScrollRestoration } from 'react-router';
import { Home, Library, Settings } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Toaster } from '@/shared/ui/toast';
import { UpdatePrompt } from './UpdatePrompt';

const NAV = [
  { to: '/', key: 'nav.home', icon: Home, end: true },
  { to: '/decks', key: 'nav.decks', icon: Library, end: false },
  { to: '/settings', key: 'nav.settings', icon: Settings, end: false },
] as const;

export function Layout() {
  const { t } = useTranslation();
  return (
    <div className="min-h-dvh md:flex">
      <a
        href="#main"
        className="bg-accent text-on-accent sr-only z-50 rounded-lg px-4 py-2 focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        {t('nav.skip')}
      </a>

      {/* Seitenleiste ab Tablet */}
      <nav
        aria-label={t('nav.label')}
        className="border-line bg-surface/60 sticky top-0 hidden h-dvh w-60 shrink-0 flex-col gap-1 border-r p-4 md:flex"
      >
        <Brand />
        <ul className="mt-6 flex flex-col gap-1">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-11 items-center gap-3 rounded-xl px-3 font-semibold transition-colors',
                    isActive
                      ? 'bg-accent-soft text-accent-strong'
                      : 'text-ink-soft hover:bg-sunken hover:text-ink',
                  )
                }
              >
                <Icon aria-hidden className="size-5" />
                {t(key)}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <div className="min-w-0 flex-1">
        <main
          id="main"
          className="mx-auto w-full max-w-3xl px-4 pt-5 pb-28 md:px-8 md:pt-10 md:pb-12"
        >
          <Outlet />
        </main>
      </div>

      {/* Tab-Leiste auf dem Handy, in Daumenreichweite */}
      <nav
        aria-label={t('nav.label')}
        className="safe-bottom border-line bg-surface/95 fixed inset-x-0 bottom-0 z-40 border-t backdrop-blur md:hidden"
      >
        <ul className="mx-auto flex max-w-md">
          {NAV.map(({ to, key, icon: Icon, end }) => (
            <li key={to} className="flex-1">
              <NavLink
                to={to}
                end={end}
                className={({ isActive }) =>
                  cn(
                    'flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-semibold',
                    isActive ? 'text-accent' : 'text-ink-faint',
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={cn(
                        'flex h-8 w-14 items-center justify-center rounded-full transition-colors',
                        isActive && 'bg-accent-soft',
                      )}
                    >
                      <Icon aria-hidden className="size-5" />
                    </span>
                    {t(key)}
                  </>
                )}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>

      <Toaster />
      <UpdatePrompt />
      <ScrollRestoration />
    </div>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-2 px-2 pt-1">
      <img src="/icons/logo.svg" alt="" className="size-8" />
      <span className="font-display text-lg font-extrabold tracking-tight">supa-study</span>
    </div>
  );
}
