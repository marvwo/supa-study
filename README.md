# supa-study

Vokabeln lernen mit Spaced Repetition – als installierbare Web-App (PWA), die vollständig offline läuft.
Zielgruppe: Gymnasium, Klasse 5–13. Kein Konto, kein Tracking: alle Daten bleiben auf dem Gerät.

## Stand

| Phase | Inhalt                                                                      | Status |
| ----- | --------------------------------------------------------------------------- | ------ |
| 0     | Plan ([docs/PHASE-0-PLAN.md](docs/PHASE-0-PLAN.md))                         | ✅     |
| 1     | Fundament: PWA, Datenbank, Theme, Navigation, Decks & Vokabeln, Papierkorb  | ✅     |
| 2     | SRS-Kern (FSRS), Lernsession, Testtermin pro Deck, Einfach-Modus Kl. 5–7    | –      |
| 3     | Abfragemodi (Eintippen, Multiple Choice, Zuordnen, Hören, Lückentext, Test) | –      |
| 4     | Audio: Vorlesen, Aufnahmen, Sprechen (nur mit Einwilligung)                 | –      |
| 5     | Import/Export: CSV, JSON-Backup, Anki                                       | –      |
| 6     | Statistiken & Motivation                                                    | –      |
| 7     | Feinschliff: Onboarding, Barrierefreiheit, Performance, Starter-Decks       | –      |

### Funktionen aus Phase 1

- **Decks** beliebig verschachteln (Englisch → Klasse 6 → Unit 3), mit Farbe, Sprache und Abfragerichtung
  (Fremdsprache → Deutsch, Deutsch → Fremdsprache oder beide, getrennt geplant).
- **Schulbuch-Vorlage**: legt mit einem Klick „Englisch Klasse 6“ mit Unit 1 … Unit n an.
- **Vokabel-Editor** mit mehreren gültigen Übersetzungen, Wortart, Artikel/Genus/Plural, Lautschrift,
  Beispielsätzen, Eselsbrücke, Schlagwörtern, Bild (wird automatisch verkleinert) und „schwer“-Markierung.
- **Schnelleingabe**: Wort ⏎ Bedeutung ⏎ – eine ganze Unit in wenigen Minuten.
- **Duplikat-Warnung** über alle Decks (unabhängig von Groß/Klein, Akzenten, Satzzeichen).
- **Suche** in jedem Deck, virtualisierte Liste (schnell auch mit 20 000 Vokabeln).
- **Papierkorb** mit Rückgängig, Wiederherstellen und automatischer Leerung nach 30 Tagen.
- **Einstellungen**: Hell/Dunkel/System, Schriftgröße, weniger Animationen, App-Sprache Deutsch/Englisch,
  Klassenstufe (Kl. 5–7 → Einfach-Modus), Tageswechsel-Uhrzeit, dauerhafter Speicher, alles löschen.
- **Offline & installierbar**, mit Hinweis bei neuer Version.
- Richtige `lang`/`dir`-Attribute für Fremdsprachen (Screenreader, Arabisch/Hebräisch von rechts nach links).

## Entwickeln

Voraussetzung: Node.js 24.

```bash
npm install
npm run dev          # Entwicklungsserver auf http://localhost:5173
npm run build        # Produktions-Build nach dist/
npm run lint         # ESLint
npm test             # Unit- und Komponententests (Vitest)
npm run e2e          # Browser-Tests (Playwright, Desktop + Handy)
```

## Auf Unraid betreiben

Die App ist eine statische Web-App. Ein kleiner nginx-Container liefert sie aus. Es gibt keinen Server und keine
Datenbank auf Unraid; die Daten liegen im Browser jedes Geräts.

### Variante A: fertiges Image aus GitHub (empfohlen)

Nach jedem Push auf `main` baut GitHub automatisch ein Image und legt es unter
`ghcr.io/<dein-github-name>/supa-study:latest` ab.

1. Auf GitHub unter **Packages → supa-study → Package settings** die Sichtbarkeit auf _Public_ stellen
   (oder auf Unraid mit einem GitHub-Token einloggen).
2. In Unraid **Docker → Add Container**:
   - Repository: `ghcr.io/<dein-github-name>/supa-study:latest`
   - Port: Container-Port `80` → Host-Port z. B. `8085`
3. Updates: in der Docker-Übersicht „Check for Updates“ bzw. „force update“.

### Variante B: auf Unraid selbst bauen

Mit dem Plugin _Docker Compose Manager_ oder im Terminal:

```bash
git clone https://github.com/<dein-github-name>/supa-study.git
cd supa-study
docker compose up -d --build
```

### Wichtig: HTTPS

Offline-Modus und Installation („Zum Home-Bildschirm“) funktionieren im Browser **nur über HTTPS**
(Ausnahme: `localhost`). Über `http://192.168.x.x:8085` läuft die App zwar, aber nicht offline und nicht installierbar.

Möglichkeiten:

- **Tailscale** (am einfachsten, auch unterwegs): Tailscale-Plugin auf Unraid, dann
  `tailscale serve --bg 8085` → `https://<unraid-name>.<tailnet>.ts.net`.
- **Reverse Proxy** mit eigener Domain, z. B. _Nginx Proxy Manager_ oder _SWAG_ aus den Community Apps,
  mit Let's-Encrypt-Zertifikat.

## Architektur in Kürze

```
src/
  domain/     reine Logik ohne React/Dexie (Normalisierung, Deck-Baum, Konfiguration, Lerntag) – voll getestet
  data/       Dexie-Datenbank, Repositories, React-Hooks für Live-Abfragen
  platform/   Browser-Adapter (Bilder; später TTS, Aufnahme, Spracherkennung)
  features/   Seiten und Komponenten je Funktion
  shared/ui/  Design-System (Button, Dialog, Menü, Toast …)
  i18n/       Texte Deutsch/Englisch
```

Details, Datenmodell und Entscheidungen: [docs/PHASE-0-PLAN.md](docs/PHASE-0-PLAN.md).
