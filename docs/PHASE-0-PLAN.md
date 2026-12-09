# supa-study: Phase 0, Plan

Stand: 09.12.2026 · Status: **wartet auf Freigabe**

Zielgruppe: Gymnasium Niedersachsen, Klasse 5–13. Lernsprachen zuerst Englisch und Spanisch, technisch jedes Sprachpaar.

---

## 1. Was die Zielgruppe für das Produkt bedeutet

Die Altersspanne reicht von 10 bis 19 Jahren, und die Nutzer sind meist minderjährig. Daraus folgen diese Entscheidungen:

| Thema                                              | Entscheidung                                                                                                                                                                                                                                                                  |
| -------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Datenschutz (DSGVO, Minderjährige)**             | Kein Konto, kein Tracking, keine Analytics, keine Drittanbieter-Fonts oder CDNs. Alles liegt auf dem Gerät. Funktionen, die Daten das Gerät verlassen lassen (Spracherkennung, später KI), sind **standardmäßig aus** und brauchen eine verständliche Einwilligung.           |
| **Schulrealität: Vokabeltest am Freitag**          | Neu vorgeschlagen: **Testtermin pro Deck**. Ist ein Termin gesetzt, plant die App so, dass bis dahin jede Karte mindestens einmal sicher gewusst wurde (Prüfungs-Boost). Danach läuft FSRS normal weiter. Das ist für Schüler oft der wichtigste Grund, überhaupt zu lernen.  |
| **Schultest-Format**                               | Abgefragt wird meist Deutsch → Fremdsprache, schriftlich. Deshalb ist „Eintippen“ der Standardmodus für die Richtung Deutsch → Fremdsprache.                                                                                                                                  |
| **Benotung im Testmodus**                          | Notenskala 1–6 (Sek. I) oder 0–15 Punkte (Oberstufe). Die Skala wird anhand der Klassenstufe aus dem Onboarding vorbelegt und ist umstellbar. Die Notengrenzen sind einstellbar, weil Schulen sie unterschiedlich festlegen.                                                  |
| **Struktur wie im Schulbuch**                      | Decks lassen sich beliebig verschachteln, z. B. _Englisch → Klasse 6 → Unit 3 → Station 2_. Eine Deck-Vorlage „Schulbuch“ legt diese Ebenen mit einem Klick an.                                                                                                               |
| **Jüngere Schüler (Kl. 5–7)**                      | **Einfach-Modus** mit 2 Bewertungsknöpfen („Gewusst“ / „Nicht gewusst“, intern Good/Again) statt 4. Ab Klasse 8 werden standardmäßig 4 Knöpfe gezeigt. Umschaltbar.                                                                                                           |
| **Englisch-Besonderheiten bei der Antwortprüfung** | Britische und amerikanische Schreibweise gelten beide (colour/color, ‑ise/‑ize), „to“ vor Verben ist optional, sb/sth/jdn/etw werden normalisiert, Langformen und Kurzformen gelten beide.                                                                                    |
| **Spanisch-Besonderheiten**                        | Bildschirm-Tasten für á é í ó ú ñ ü ¿ ¡. Akzentfehler sind einstellbar: _falsch_, _halb richtig_ (Standard, mit Hinweis) oder _ignorieren_. Artikel el/la werden geprüft, wenn das Deck es verlangt.                                                                          |
| **Lehrwerks-Vokabeln**                             | Die Wortlisten der Verlage (z. B. Access, Green Line, ¡Vamos! ¡Adelante!) sind urheberrechtlich geschützt. Ich liefere sie **nicht** mit. Stattdessen gibt es **eigene thematische Starter-Decks** (Grundwortschatz A1/A2) und bequeme Importwege (CSV, Text einfügen, Anki). |

---

## 2. Technische Entscheidungen und Abweichungen vom Prompt

Geprüfte Versionen (npm, Stand heute): React 19.3, Vite 8.4, Tailwind 4.3, Dexie 4.4, vite-plugin-pwa 2.0, React Router 8.5, Zustand 5.1, Recharts 3.11, ts-fsrs 6.0.1.

| Bereich                       | Entscheidung                                                                                                                          | Begründung                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **FSRS**                      | **Bibliothek `ts-fsrs` (MIT) statt Eigenimplementierung**. Sie wird hinter einem eigenen `Scheduler`-Interface gekapselt.             | Das ist die Referenz-Implementierung der FSRS-Autoren in TypeScript. Sie unterstützt FSRS-3 bis FSRS-7, Lernschritte, Zielbehaltensrate und `preview()` (Intervall-Vorschau für alle 4 Knöpfe). Selbst nachzubauen wäre fehleranfällig. Unsere Tests prüfen _unsere_ Integration: Tageswechsel, Zeitzonen, Uhrumstellung, Limits, Leech und Prüfungs-Boost. Leitner implementiere ich selbst, das ist trivial. |
| **FSRS-Modellzustand**        | Er wird als versioniertes Objekt `memory` gespeichert, nicht als feste Spalten.                                                       | FSRS-7 hat zusätzliche Zustandsfelder (`stabilityFast`). So überstehen gespeicherte Daten künftige Modellwechsel. Indiziert werden nur `due` und `queue`.                                                                                                                                                                                                                                                      |
| **Node**                      | **Node 24 LTS** für die Entwicklung.                                                                                                  | `ts-fsrs` 6 setzt `node >= 24` voraus. Im Browser spielt das keine Rolle, nur für Build und Tests.                                                                                                                                                                                                                                                                                                             |
| **Daten in der UI**           | `useLiveQuery` aus `dexie-react-hooks`. Zustand nur für flüchtigen UI-State (laufende Session, Dialoge).                              | Die Datenbank ist die einzige Quelle der Wahrheit. So entsteht kein doppelter State.                                                                                                                                                                                                                                                                                                                           |
| **i18n**                      | `i18next` + `react-i18next`, Namespaces pro Feature.                                                                                  | Standard, mit guter Pluralbehandlung. Englisch als zweite UI-Sprache ist vorbereitet.                                                                                                                                                                                                                                                                                                                          |
| **Validierung**               | `zod` für Import, Backup und Einstellungen.                                                                                           | Importdateien sind nicht vertrauenswürdig. Backups bekommen eine Schemaversion.                                                                                                                                                                                                                                                                                                                                |
| **Listen**                    | `@tanstack/react-virtual`                                                                                                             | Bei 20.000 Karten nötig.                                                                                                                                                                                                                                                                                                                                                                                       |
| **Volltextsuche**             | Eigener Index: normalisierte Tokens (klein, ohne Akzente) im MultiEntry-Index `searchTokens`, Präfixsuche über `startsWith`.          | Bleibt schnell ohne Zusatzbibliothek und funktioniert offline.                                                                                                                                                                                                                                                                                                                                                 |
| **Anki-Import**               | `sql.js` (SQLite als WASM) + `fflate` (ZIP) + `fzstd` (zstd für das neue Anki-Format). Wird erst geladen, wenn man den Import öffnet. | Eine .apkg ist ein ZIP mit SQLite-Datenbank. Neuere Anki-Versionen komprimieren mit zstd. Durch Lazy Loading bleibt das Haupt-Bundle klein.                                                                                                                                                                                                                                                                    |
| **Charts**                    | Recharts, nur auf der Statistikseite (Lazy Loading).                                                                                  | Wie gewünscht. Lighthouse-Ziel ≥ 95 bleibt erreichbar.                                                                                                                                                                                                                                                                                                                                                         |
| **IDs und Sync-Vorbereitung** | `crypto.randomUUID()`, `createdAt`/`updatedAt` an jedem Datensatz, Löschen als Soft-Delete (`deletedAt`).                             | Das ergibt Papierkorb und Sync-Tombstones in einem. Review-Logs sind unveränderlich (append-only) und lassen sich später konfliktfrei zusammenführen.                                                                                                                                                                                                                                                          |

### Ehrliche Browser-Grenzen und Fallbacks

| Funktion                 | Grenze                                                                                                                                                                                                                                   | Fallback                                                                                                                                                                                                                                                                 |
| ------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Erinnerungen**         | Ohne Server gibt es **keine zuverlässig geplanten Benachrichtigungen**, wenn die App geschlossen ist. Die Notification Triggers API wurde aufgegeben. Periodic Background Sync gibt es nur in Chromium, und auch dort nur unzuverlässig. | (1) Hinweis beim Öffnen der App. (2) Benachrichtigung über Periodic Background Sync, wo verfügbar. (3) **Kalender-Erinnerung als .ics-Export** (täglich zur Lernzeit). Das funktioniert auf jedem Handy zuverlässig. Echte Push-Nachrichten brauchen später ein Backend. |
| **Spracherkennung**      | Chrome und Safari schicken das Audio an Google bzw. Apple. Firefox kann sie nicht.                                                                                                                                                       | Opt-in mit Datenschutzhinweis. Ohne Spracherkennung wird „Sprechen“ zu Selbstbewertung: Aufnahme anhören, mit TTS vergleichen, selbst bewerten.                                                                                                                          |
| **TTS-Stimmen**          | Welche Stimmen es gibt, hängt von Gerät und Betriebssystem ab, und manche funktionieren nur online.                                                                                                                                      | Die App wählt automatisch die beste Stimme pro Sprache. Fehlt eine Stimme, zeigt sie einen Hinweis und nutzt eigene Aufnahmen.                                                                                                                                           |
| **Datenverlust auf iOS** | Safari kann Website-Daten nach 7 Tagen ohne Nutzung löschen, wenn die App nicht installiert ist.                                                                                                                                         | `navigator.storage.persist()`, deutliche Empfehlung zur Installation, Backup-Erinnerung (alle 14 Tage, einstellbar).                                                                                                                                                     |

---

## 3. Architektur

```
┌──────────────────────────── UI (React) ────────────────────────────┐
│ routes/ · features/*/components · shared/ui (Design-System)        │
│ Hooks: useLiveQuery (Daten) · Zustand-Stores (flüchtiger UI-State) │
└───────────────▲────────────────────────────────────────────────────┘
                │ ruft nur Services auf
┌───────────────┴──────────── Application Services ──────────────────┐
│ StudyService · DeckService · NoteService · ImportService ·         │
│ StatsService · GamificationService · BackupService                 │
└───────────────▲───────────────────────────────▲────────────────────┘
                │ Interfaces (Repositories)     │ reine Funktionen
┌───────────────┴──────── Data ────────┐  ┌─────┴──────── Domain ────────────┐
│ Dexie-Implementierung der            │  │ scheduler/ (FSRS-Adapter, Leitner,│
│ Repositories, Migrationen            │  │   Limits, Tageslogik, Leech,      │
│ (später: SyncRepository)             │  │   Prüfungs-Boost)                 │
└──────────────────────────────────────┘  │ answer/ (Normalisierung, Leven-  │
                                          │   shtein, Diff, Sprachregeln)    │
                                          │ quiz/ (Distraktoren, Lückentext) │
                                          │ gamification/ (XP, Streak, Badges)│
                                          └──────────────────────────────────┘
```

Regeln:

- `domain/` importiert weder React noch Dexie noch Browser-APIs. Sie bekommt Zeit (`now`), Zufall (`rng`) und Zeitzone als Parameter. Dadurch ist sie deterministisch testbar und lässt sich in React Native wiederverwenden.
- Die UI greift nie direkt auf Dexie zu, sondern geht immer über Services und Repositories. Ausnahme sind Lese-Hooks, die über eine Repository-Funktion laufen.
- Browser-APIs (TTS, MediaRecorder, SpeechRecognition, Notifications) liegen hinter Adaptern in `platform/`. Jeder Adapter meldet über `isSupported()`, ob die Funktion verfügbar ist.

### Logischer Tag

Ein „Lerntag“ beginnt zur einstellbaren Tageswechsel-Uhrzeit (Standard 04:00 Ortszeit). `dayKey(now, tz, rolloverHour)` → `"2026-12-09"`. Fälligkeit, Tageslimits, Streak und Statistik beziehen sich alle darauf. Tests decken ab: Sommer- und Winterzeit-Umstellung, Reisen über Zeitzonen, Lernen kurz nach Mitternacht, mehrere ausgelassene Tage.

---

## 4. Datenmodell (Dexie, DB-Version 1)

```ts
db.version(1).stores({
  decks: 'id, parentId, updatedAt, deletedAt',
  notes: 'id, deckId, [deckId+termKey], *tags, *searchTokens, updatedAt, deletedAt',
  cards: 'id, noteId, deckId, [deckId+queue+due], [queue+due], updatedAt, deletedAt',
  reviewLogs: 'id, cardId, [deckId+reviewedAt], reviewedAt, dayKey',
  media: 'id, ownerId',
  dayStats: 'dayKey',
  achievements: 'id',
  settings: 'key',
  meta: 'key', // Schemaversion, letztes Backup, Onboarding-Status
});
```

**Deck**

```ts
{ id, parentId: string | null, name, description, color, icon?,
  position: number,
  srcLang: 'de', tgtLang: 'en' | 'es' | BCP47,      // ja-JP, ar, ru …
  direction: 'forward' | 'backward' | 'both',       // forward = Fremdsprache → Deutsch
  algorithm: 'fsrs' | 'leitner',
  config: DeckConfig,      // Limits, Lern-/Wiederlernschritte, Retention, Leech-Schwelle,
                           // Akzentregel, Artikelpflicht, Bewertungsknöpfe (2|4)
  examDate?: string,       // dayKey des Vokabeltests
  createdAt, updatedAt, deletedAt: number | null }
```

Die Konfiguration erbt entlang des Deck-Baums. Ein Unterdeck überschreibt nur, was es selbst setzt.

**Note** (die Vokabel, also der Inhalt)

```ts
{ id, deckId,
  term: string, termKey: string,                    // termKey = normalisiert, für Duplikate
  translations: string[],                           // alle gültigen Antworten
  partOfSpeech?: 'noun'|'verb'|'adj'|'adv'|'phrase'|…,
  gender?: 'm'|'f'|'n'|'mf', article?: string, plural?: string,
  examples: { text: string; translation?: string; cloze?: [start, end] }[],
  mnemonic?: string, phonetic?: string,
  imageId?: string, audioId?: string,
  tags: string[], flagged: 0 | 1,                   // „schwer“
  searchTokens: string[],
  createdAt, updatedAt, deletedAt }
```

**Card** (eine Lernrichtung einer Note, also die Planungseinheit)

```ts
{ id, noteId, deckId,                               // deckId denormalisiert, für schnelle Queues
  direction: 'forward' | 'backward',
  queue: 0 | 1 | 2 | 3 | -1,                        // new | learning | review | relearning | suspended
  due: number,                                      // epoch ms
  memory: { model: 'fsrs-7', state: unknown } | null,   // ts-fsrs-Zustand, versioniert
  leitnerBox?: 1..6,
  reps, lapses, lastReviewAt: number | null,
  isLeech: 0 | 1, examPassed?: string,              // dayKey des Testtermins, für den die Karte „sicher“ war
  createdAt, updatedAt, deletedAt }
```

Boolesche Werte werden als `0 | 1` gespeichert, weil IndexedDB Booleans nicht indiziert.

**ReviewLog** (append-only)

```ts
{ id, cardId, noteId, deckId,
  reviewedAt, dayKey, durationMs,
  rating: 1 | 2 | 3 | 4,
  mode: 'flashcard'|'typing'|'choice'|'match'|'listening'|'speaking'|'cloze',
  affectsSrs: 0 | 1,                                // Test- und Übungsmodus = 0
  correct: 0 | 0.5 | 1, answer?: string,
  before: { queue, due, memory }, after: { queue, due, memory } }
```

Der vollständige Vorher-/Nachher-Zustand erlaubt **Rückgängig** (letzte Bewertung) und später eine FSRS-Parameteroptimierung.

**Weitere Tabellen**

- `media`: `{ id, ownerId, kind: 'image'|'audio', mime, blob: Blob, bytes, createdAt }`. Bilder werden beim Upload auf max. 1024 px verkleinert und als WebP gespeichert.
- `dayStats`: Cache pro Lerntag `{ dayKey, reviews, newLearned, correct, timeMs, xp, goalMet, freezeUsed }`. Er lässt sich jederzeit aus `reviewLogs` neu berechnen.
- `achievements`: `{ id, unlockedAt }`. Die Definitionen stehen im Code.
- `settings`: globale Einstellungen (Theme, Schriftgröße, Klassenstufe, Tagesziel, Tageswechsel, TTS-Stimmen pro Sprache, Opt-ins).

**Leistung bei 20.000 Karten:** Die Fälligkeitsabfrage läuft über `[deckId+queue+due]` (Bereichsabfrage, keine Vollscans). Für die Statistik wird `dayStats` aggregiert, nicht jedes Log.

---

## 5. Ordnerstruktur

```
supa-study/
├─ public/                 icons/, manifest-Assets
├─ src/
│  ├─ app/                 App.tsx, router.tsx, providers, Layout (Tab-Bar/Sidebar)
│  ├─ domain/              ← framework-frei, 100 % unit-getestet
│  │  ├─ scheduler/        fsrsAdapter.ts, leitner.ts, queue.ts, dayKey.ts, limits.ts, exam.ts, leech.ts
│  │  ├─ answer/           normalize.ts, levenshtein.ts, diff.ts, rules/{en,es,de,generic}.ts, grade.ts
│  │  ├─ quiz/             distractors.ts, cloze.ts, testGrading.ts
│  │  ├─ gamification/     xp.ts, streak.ts, achievements.ts
│  │  └─ types.ts
│  ├─ data/                db.ts (Dexie-Schema + Migrationen), repositories/*, seed/starter-decks/*.json
│  ├─ services/            study, deck, note, import (csv, text, apkg, backup), stats, gamification
│  ├─ platform/            tts.ts, recorder.ts, speech.ts, notifications.ts, storage.ts, ics.ts
│  ├─ features/
│  │  ├─ home/  decks/  notes/  browse/  study/  test/  practice/
│  │  ├─ import-export/  stats/  achievements/  settings/  onboarding/  trash/
│  │  └─ (je Feature: components/, hooks/, routes.tsx, *.test.tsx)
│  ├─ shared/ui/           Button, Dialog, Sheet, Toast, EmptyState, Skeleton, VirtualList …
│  ├─ shared/hooks/  shared/lib/
│  └─ i18n/                de/*.json, en/*.json
├─ e2e/                    Playwright-Specs
├─ docs/                   dieses Dokument, ADRs
└─ …                       vite.config.ts, eslint.config.js, tsconfig*.json, README.md
```

---

## 6. Screens und Routen

Navigation: Auf dem Handy eine **untere Tab-Leiste** (Heute · Decks · Suchen · Statistik · Mehr), ab Tablet eine **Seitenleiste**.

| Route                      | Screen                                                                                                            |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `/`                        | **Heute**: fällige Karten gesamt und je Deck, großer „Lernen“-Button, Tagesziel-Ring, Streak, nächste Testtermine |
| `/onboarding`              | 3 Schritte: Klassenstufe und Sprache(n) → Tagesziel → Starter-Deck oder Import                                    |
| `/decks`                   | Deck-Baum (aufklappbar, mit Fälligkeitszahlen), neues Deck oder Schulbuch-Vorlage                                 |
| `/decks/:id`               | Deck-Übersicht: Karten, Lernmodi, Testtermin, Statistik-Kurzinfo                                                  |
| `/decks/:id/settings`      | Deck-Einstellungen (geerbt oder überschrieben sichtbar)                                                           |
| `/decks/:id/add`           | **Schnelleingabe** (Tab/Enter-Fluss, Live-Duplikatwarnung)                                                        |
| `/notes/:id`               | Karte bearbeiten (alle Felder, Bild, Audio, Lernhistorie)                                                         |
| `/study/:deckId?mode=`     | **Lernsession** (Modus wählbar, Standard je Richtung)                                                             |
| `/test/:deckId`            | **Testmodus**: Einstellungen → Test → Ergebnis mit Note                                                           |
| `/practice`                | **Freies Üben**: Auswahl über Filter (Fehler heute, Tag, Leech, markiert)                                         |
| `/browse`                  | **Kartenbrowser**: Suche, Filter, Mehrfachauswahl, Massenaktionen, virtualisierte Liste                           |
| `/stats`, `/stats/:deckId` | Statistik global bzw. je Deck                                                                                     |
| `/achievements`            | Abzeichen und Level                                                                                               |
| `/import`, `/export`       | CSV/TSV mit Spalten-Mapping, Text einfügen, Anki, JSON-Backup                                                     |
| `/settings`                | Darstellung, Lernen, Audio, Erinnerungen, Datenschutz, Daten löschen                                              |
| `/trash`                   | Papierkorb (wiederherstellen oder endgültig löschen, Automatik nach 30 Tagen)                                     |

Jeder Screen hat einen gestalteten Lade-, Leer- und Fehlerzustand.

---

## 7. Annahmen (gelten, wenn du nichts anderes sagst)

1. Die Muttersprache ist Deutsch. „Fremdsprache → Deutsch“ heißt _forward_.
2. Standard-Lernrichtung neuer Decks ist **beide** (getrennt geplant). Für Fremdsprache → Deutsch ist der Standardmodus die Karteikarte, für Deutsch → Fremdsprache das Eintippen.
3. Standardlimits sind 15 neue Karten pro Tag und Deck und 200 Wiederholungen. Die Zielbehaltensrate liegt bei 90 %, der Tageswechsel um 04:00.
4. XP, Level und Abzeichen bleiben zurückhaltend: keine Ranglisten, keine Leben-Mechanik, keine Strafen. Der Streak-Schutz bietet 1 Freeze pro Woche, der automatisch greift.
5. Starter-Decks schreibe ich selbst: Englisch und Spanisch, je etwa 5 Themen-Decks auf A1-Niveau (Schule, Familie, Zahlen/Zeit, Essen, Freizeit) mit jeweils rund 40 Vokabeln und Beispielsätzen.
6. Das Design ist ruhig und eigenständig, mit einer Akzentfarbe. Es ist freundlich genug für Klasse 5, wirkt aber nicht kindlich für Klasse 13.
7. Lizenz: Nur Abhängigkeiten mit MIT-, Apache- oder BSD-Lizenz.

---

## 8. Offene Fragen (diese Entscheidungen liegen bei dir)

1. **Repository und Hosting:** Soll ich das Projekt in ein GitHub-Repository pushen? Wenn ja, in welches? Und wo soll die App später laufen, z. B. auf GitHub Pages, Netlify oder Vercel? Fürs Entwickeln brauche ich das noch nicht. Der Container hier ist aber kurzlebig, ohne Repository geht der Code am Sessionende verloren.
2. **Prüfungs-Boost (Testtermin pro Deck):** Neu vorgeschlagen, nicht im ursprünglichen Prompt. Soll er in Phase 2 mit hinein?
3. **Einfach-Modus mit 2 Knöpfen für Klasse 5–7:** Ist das so gewünscht?
4. **Spracherkennung:** Ist für dich in Ordnung, dass sie nur per Opt-in mit Datenschutzhinweis kommt und standardmäßig aus ist? Das empfehle ich bei Minderjährigen dringend.

---

## 9. Nächster Schritt

Nach deiner Freigabe beginne ich mit **Phase 1 (Fundament)**: Projekt-Setup mit Node 24, Lint, Format und Tests, PWA mit Offline-Fähigkeit, Dexie-Schema mit Repositories, Theme (hell/dunkel/System), Navigation, Deck-Baum und Karten-CRUD inklusive Papierkorb.
