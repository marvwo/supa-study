import { describe, expect, it } from 'vitest';
import { addDays, dayKey, daysBetween } from './dayKey';

const berlin = 'Europe/Berlin';

describe('dayKey', () => {
  it('wechselt den Lerntag erst zur Tageswechsel-Stunde', () => {
    expect(dayKey(new Date('2026-12-09T00:30:00Z'), 4, berlin)).toBe('2026-12-08'); // 01:30 Ortszeit
    expect(dayKey(new Date('2026-12-09T02:59:00Z'), 4, berlin)).toBe('2026-12-08'); // 03:59
    expect(dayKey(new Date('2026-12-09T03:00:00Z'), 4, berlin)).toBe('2026-12-09'); // 04:00
  });

  it('Tageswechsel um Mitternacht', () => {
    expect(dayKey(new Date('2026-12-08T23:00:00Z'), 0, berlin)).toBe('2026-12-09');
  });

  it('Sommerzeit-Umstellung (29.03.2026, 02:00 → 03:00)', () => {
    // 04:30 MESZ = 02:30 UTC → neuer Tag
    expect(dayKey(new Date('2026-03-29T02:30:00Z'), 4, berlin)).toBe('2026-03-29');
    // 03:30 MESZ = 01:30 UTC → noch Vortag
    expect(dayKey(new Date('2026-03-29T01:30:00Z'), 4, berlin)).toBe('2026-03-28');
  });

  it('Winterzeit-Umstellung (25.10.2026, 03:00 → 02:00)', () => {
    // 04:00 MEZ = 03:00 UTC → neuer Tag
    expect(dayKey(new Date('2026-10-25T03:00:00Z'), 4, berlin)).toBe('2026-10-25');
    // die doppelte Stunde 02:xx gehört noch zum Vortag
    expect(dayKey(new Date('2026-10-25T00:30:00Z'), 4, berlin)).toBe('2026-10-24');
    expect(dayKey(new Date('2026-10-25T01:30:00Z'), 4, berlin)).toBe('2026-10-24');
  });

  it('andere Zeitzone, gleicher Zeitpunkt', () => {
    const t = new Date('2026-12-09T10:00:00Z');
    expect(dayKey(t, 4, 'Pacific/Auckland')).toBe('2026-12-09'); // 23:00
    expect(dayKey(t, 4, 'America/Los_Angeles')).toBe('2026-12-08'); // 02:00
  });

  it('Monats- und Jahreswechsel', () => {
    expect(dayKey(new Date('2027-01-01T01:00:00Z'), 4, berlin)).toBe('2026-12-31');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2024-03-01', -1)).toBe('2024-02-29');
    expect(daysBetween('2026-03-28', '2026-03-30')).toBe(2);
    expect(daysBetween('2026-12-09', '2026-12-02')).toBe(-7);
  });
});
