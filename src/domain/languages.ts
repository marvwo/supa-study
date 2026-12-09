import type { LangCode } from './types';

/** Sprachen, die im Auswahlmenü zuerst erscheinen (Schulfächer zuerst). */
export const COMMON_LANGUAGES: readonly LangCode[] = [
  'en',
  'es',
  'fr',
  'la',
  'it',
  'ru',
  'pt',
  'nl',
  'pl',
  'tr',
  'ar',
  'ja',
  'zh',
  'ko',
  'el',
  'he',
  'de',
];

const RTL = new Set(['ar', 'he', 'fa', 'ur', 'yi', 'ps']);

export function isRtl(lang: LangCode): boolean {
  return RTL.has(lang.split('-')[0]?.toLowerCase() ?? '');
}

export function languageName(lang: LangCode, uiLang: string): string {
  try {
    return new Intl.DisplayNames([uiLang], { type: 'language' }).of(lang) ?? lang;
  } catch {
    return lang;
  }
}
