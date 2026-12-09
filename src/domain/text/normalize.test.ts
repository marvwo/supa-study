import { describe, expect, it } from 'vitest';
import {
  parseTags,
  searchTokens,
  splitAnswers,
  stripAccents,
  termKey,
  tokenize,
} from './normalize';

describe('normalize', () => {
  it('entfernt Akzente, behält Buchstaben', () => {
    expect(stripAccents('¿Qué tal, señor? Müller')).toBe('¿Que tal, senor? Muller');
  });

  it('bildet Duplikat-Schlüssel ohne Groß/Klein, Akzente, Satzzeichen', () => {
    expect(termKey('  The   Dog! ')).toBe('the dog');
    expect(termKey('¿Qué?')).toBe('que');
    expect(termKey('to look forward to sth.')).toBe('to look forward to sth');
  });

  it('kommt mit Nicht-Lateinschriften zurecht', () => {
    expect(termKey('Привет!')).toBe('привет');
    expect(termKey('こんにちは')).toBe('こんにちは');
    expect(termKey('مرحبا')).toBe('مرحبا');
    expect(termKey('食べる')).toBe('食べる');
    expect(termKey('Ещё йод')).toBe('ещё йод');
    expect(termKey('مَرْحَبًا')).toBe('مرحبا');
    expect(tokenize('食べる・たべる')).toEqual(['食べる', 'たべる']);
    expect(tokenize('dog/cat, e-mail')).toEqual(['dog', 'cat', 'e', 'mail']);
  });

  it('zerlegt Antworten an Komma und Semikolon, nicht an Schrägstrich', () => {
    expect(splitAnswers('groß, hoch; lang')).toEqual(['groß', 'hoch', 'lang']);
    expect(splitAnswers('er/sie/es')).toEqual(['er/sie/es']);
    expect(splitAnswers(' , ;Haus, haus ')).toEqual(['Haus']);
  });

  it('erzeugt eindeutige Such-Tokens', () => {
    expect(searchTokens(['el perro', 'der Hund', 'Perro'])).toEqual(['el', 'perro', 'der', 'hund']);
  });

  it('normalisiert Tags', () => {
    expect(parseTags('Unit 3, Verben, unit 3')).toEqual(['unit 3', 'verben']);
  });
});
