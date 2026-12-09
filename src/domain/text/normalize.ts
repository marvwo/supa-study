/**
 * Entfernt diakritische Zeichen dort, wo sie Akzente bzw. Vokalzeichen sind
 * (é → e, ñ → n, ά → α, arabische/hebräische Vokalzeichen).
 * In anderen Schriften gehören sie zum Buchstaben und bleiben erhalten:
 * japanisch べ ≠ へ, russisch й ≠ и.
 */
export function stripAccents(input: string): string {
  return input
    .normalize('NFD')
    .replace(/([\p{Script=Latin}\p{Script=Greek}\p{Script=Arabic}\p{Script=Hebrew}])\p{M}+/gu, '$1')
    .normalize('NFC');
}

/** Vereinheitlicht Leerraum und Unicode-Form. */
export function cleanText(input: string): string {
  return input.normalize('NFC').replace(/\s+/gu, ' ').trim();
}

/**
 * Schlüssel zur Duplikaterkennung: klein, ohne Akzente, ohne Satzzeichen.
 * "  The Dog! " → "the dog", "¿Qué?" → "que".
 */
export function termKey(term: string): string {
  return stripAccents(cleanText(term).toLocaleLowerCase())
    .replace(/[^\p{L}\p{N}\s]/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
}

/** Zerlegt Text in normalisierte Wörter für die Volltextsuche (Satzzeichen trennen). */
export function tokenize(text: string): string[] {
  return stripAccents(cleanText(text).toLocaleLowerCase())
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter((t) => t.length > 0);
}

/** Eindeutige Such-Tokens aus allen übergebenen Feldern. */
export function searchTokens(fields: readonly string[]): string[] {
  const set = new Set<string>();
  for (const field of fields) for (const token of tokenize(field)) set.add(token);
  return [...set];
}

/**
 * Teilt eine Eingabe wie "groß, hoch; lang" in einzelne Antworten.
 * Komma und Semikolon trennen; Schrägstriche bleiben erhalten ("he/she").
 */
export function splitAnswers(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of input.split(/[;,]/u)) {
    const cleaned = cleanText(part);
    const key = cleaned.toLocaleLowerCase();
    if (cleaned && !seen.has(key)) {
      seen.add(key);
      result.push(cleaned);
    }
  }
  return result;
}

/** Zerlegt eine Tag-Eingabe ("Unit 3, verben") in normalisierte Tags. */
export function parseTags(input: string): string[] {
  return splitAnswers(input).map((t) => t.toLocaleLowerCase());
}
