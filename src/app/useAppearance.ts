import { useEffect, useState } from 'react';
import { useSettings } from '@/data/hooks';
import i18n from '@/i18n';

function useSystemDark(): boolean {
  const query = '(prefers-color-scheme: dark)';
  const [dark, setDark] = useState(() => window.matchMedia?.(query).matches ?? false);
  useEffect(() => {
    const mql = window.matchMedia?.(query);
    if (!mql) return;
    const onChange = (e: MediaQueryListEvent) => setDark(e.matches);
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);
  return dark;
}

/** Überträgt Theme, Schriftgröße, Animationen und UI-Sprache auf <html>. */
export function useAppearance() {
  const settings = useSettings();
  const systemDark = useSystemDark();

  useEffect(() => {
    if (!settings) return;
    const html = document.documentElement;
    const dark = settings.theme === 'dark' || (settings.theme === 'system' && systemDark);
    html.classList.toggle('dark', dark);
    html.classList.toggle('reduce-motion', settings.reducedMotion);
    html.style.setProperty('--font-scale', String(settings.fontScale));
    html.lang = settings.uiLanguage;
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', dark ? '#121615' : '#f7f5f0');
    if (i18n.language !== settings.uiLanguage) void i18n.changeLanguage(settings.uiLanguage);
  }, [settings, systemDark]);
}
