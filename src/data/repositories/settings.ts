import type { Settings } from '@/domain/types';
import { db } from '../db';

export const DEFAULT_SETTINGS: Settings = {
  theme: 'system',
  fontScale: 100,
  reducedMotion: false,
  uiLanguage: 'de',
  nativeLang: 'de',
  gradeLevel: null,
  dayRolloverHour: 4,
  dailyGoalCards: 20,
  speechRecognitionConsent: false,
  onboardingDone: false,
  lastBackupAt: 0,
};

export async function getSettings(): Promise<Settings> {
  const rows = await db.settings.toArray();
  const stored = Object.fromEntries(rows.map((r) => [r.key, r.value])) as Partial<Settings>;
  return { ...DEFAULT_SETTINGS, ...stored };
}

export async function updateSettings(patch: Partial<Settings>): Promise<void> {
  await db.settings.bulkPut(Object.entries(patch).map(([key, value]) => ({ key, value })));
}
