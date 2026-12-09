interface WallClock {
  year: number;
  month: number;
  day: number;
  hour: number;
}

function wallClock(now: Date, timeZone?: string): WallClock {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(now);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((p) => p.type === type)?.value ?? 0);
  return { year: get('year'), month: get('month'), day: get('day'), hour: get('hour') };
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Lerntag als "YYYY-MM-DD". Ein Lerntag beginnt zur Tageswechsel-Stunde
 * (Standard 04:00) nach der Uhr vor Ort. Wer um 01:30 lernt, lernt also
 * noch für den Vortag. Weil mit der Uhrzeit vor Ort gerechnet wird, ist das
 * Ergebnis auch in Nächten mit Zeitumstellung korrekt.
 */
export function dayKey(now: Date, rolloverHour: number, timeZone?: string): string {
  const clock = wallClock(now, timeZone);
  // Kalenderrechnung in UTC, damit keine weitere Zeitzone hineinspielt.
  const date = new Date(Date.UTC(clock.year, clock.month - 1, clock.day));
  if (clock.hour < rolloverHour) date.setUTCDate(date.getUTCDate() - 1);
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}-${pad(date.getUTCDate())}`;
}

/** Anzahl Kalendertage zwischen zwei Lerntagen (b − a). */
export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(`${b}T00:00:00Z`) - Date.parse(`${a}T00:00:00Z`)) / 86_400_000);
}

/** Verschiebt einen Lerntag um n Tage. */
export function addDays(key: string, n: number): string {
  const date = new Date(`${key}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
