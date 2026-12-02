# Modul Katalog (Nummern, Sortierung, Gestaltung, Druck)

**Zweck:** Katalognummern in Ausstellungsfolge vergeben, Reihenfolge je Schau wählen, Nummern festschreiben, danach
Nachmeldungen mit Unternummer (100a); Druckkatalog gestalten (Vorspann, Grußworte, Anzeigen, Bilder) und als PDF erzeugen.
Vollständige Liste der Funktionen: [Modulkarte](../modulkarte.md).

## Einstiegspunkte

| Wo | Datei | Wichtig |
|---|---|---|
| Nummern, Folge | `packages/domain/src/katalog.ts` | `vergebeKatalognummern()` (alle neu, lückenlos ab Start), `nachmeldungsNummern()` / `nachmeldungsNummer()`, `vergleicheFolge()`, `formatKatalognummer()`, `gruppenAbteilung()` |
| Sortierung | `katalog.ts` | `SORTIER_KRITERIEN`, `SORTIER_FEST` (Sparte, Rasse, Farbenschlag immer vorn), `SORTIERUNG_STANDARD`, `sortierungNormal()`, `istStandardSortierung()` |
| Gliederung, Schriften | `schriften.ts`, `kaefige.ts` | `KATALOG_GLIEDERUNG`, `KATALOG_TEILE`, `seitenbereiche()`, `KATALOG_SCHRIFTEN`; `nummernBereiche()`, Käfigblöcke (`kaefigFolge`) |
| Typografie | `katalog-typografie.ts`, Server `pdf/katalog-schrift.ts` | `KATALOG_SCHRIFT_FAMILIE` (eine Familie je Wahl), `katalogSchriftsatz()`, `schnittDatei()`, `KATALOG_GROESSEN` / `katalogGroessen()`; `registriereKatalogSchrift()`, `NORMAL`/`FETT`/`KURSIV`/`AUSZEICHNUNG` |
| Server, Nummern | `apps/server/src/routers/katalog/nummern.ts` | `katalog.liste`, `katalog.nummernVergeben` (vor dem Festschreiben alle neu, danach nur Nachmeldungen), `katalog.nummernNachPlan` (Folge aus dem Hallenplan), `katalog.gedrucktSetzen` (festschreiben) |
| Server, Sortierung | `apps/server/src/routers/schau/einstellungen.ts` | `schau.katalogSortierungSetzen` (nur Ausstellungsleitung, gesperrt nach Festschreiben, Protokoll) |
| Server, Gestaltung | `apps/server/src/routers/katalog-gestaltung.ts` | `katalogGestaltung.laden/speichern`, Bilder, Beiträge (`beitragSpeichern`, `beitraegeOrdnen`) |
| PDF | `apps/server/src/pdf/katalog.ts` (Einstieg) mit `katalog-kontext.ts`, `-hilfen.ts`, `-titel.ts`, `-vorspann.ts`, `-tierteil.ts`, `-verzeichnisse.ts`, `-anhang.ts` | `katalogPdf()`; ausgeliefert über `/datei/:schauId/katalog.pdf` (`src/datei-katalog.ts`) und öffentlich `/s/:slug/katalog.pdf` (`src/datei-oeffentlich.ts`), nacheinander in einer Warteschlange (`katalogNacheinander` in `datei-katalog.ts`) |
| Web | `apps/web/src/seiten/katalog.tsx`, `katalog-reihenfolge.tsx`, `katalog-gestalten.tsx` mit `katalog-gestalten-*.tsx` (Bilder: `useBildHochladen`, `BildHochladen`, `BildAblage` – hineingezogen wie über „Bild wählen“, mit `DateiAblage` aus `ui-ablage.tsx`, Regeln in `ablage.ts`), `katalog-vorschau.tsx` (PDF-Vorschau) | Routen `/schau/:id/katalog`, `/schau/:id/katalog/gestalten` |

## Regeln und Invarianten

Nummernvergabe, Gliederung, Jugend-Kennzeichen, Sperren nach dem Festschreiben, Gleichzeitigkeit, Hallenplan vor den
Nummern, Namen und Bilder, Schrift: [Regeln des Katalogs](katalog-regeln.md).

## Tests

- Domain: `domain.test.ts` (Nummern, Nachmeldungen), `katalog-typografie.test.ts` (eine Familie je Wahl, Ersatzschnitt, Größenstufen), `einteilung-jugend.test.ts` (Jugendblock, Kennzeichen), `katalog-sortierung.test.ts` (Vorgabe; Liste „je Aussteller“ in Zufallsschauen), `katalog-gliederung.test.ts`.
- Server (`apps/server/src/tests`): `01-schau-ablauf`, `04-meldung-katalog-sicherheit`, `34-katalog-gestaltung`, `86-gleichzeitig-katalog` (Nummern, Nach Hallenplan und Festschreibung gegen eine gleichzeitige Note, Bestätigen gegen die Einteilung, zwei Logos), `82-katalog-schriften` (pdffonts: nur die gewählte Familie, pdftotext: Text vollständig), `36-nach-plan-nummerieren`, `43-katalog-sortierung` (auch Gliederung im PDF), `72-jugend-einteilung` (Jugendblock oder eingereiht, Kurzkatalog), `79-ablauf-halle` (Stand für „Nach Hallenplan vergeben“), `81-jugend-kennzeichen` („Jgd.“ in Druck, Online-Katalog, Ergebnissen), `83-katalog-nicht-kuerzen` (sehr lange Namen in jeder Schrift, Aufteilung, A4/A5, mit und ohne Ergebnisse, Kurzkatalog: vollständig, kein „…“, keine überlappenden Wörter).

## Datenbank

`katalogeintrag`: `katalog_nr`, `suffix` (Unternummer), `kaefig_block`, eindeutig je Schau (`eintrag_katalognr`).
`schau`: `katalog_start`, `katalog_gedruckt` (Nummern festgeschrieben), `katalog_sortierung` (Migration 0053), `kaefig_folge`,
`jugend_separat`, `staemme_vorn`. Gestaltung: `katalog_gestaltung` (je Schau eine Zeile), `katalog_beitrag`, `bild`.

## Handbuch

`docs/handbuch/ausstellungsleitung.md`, 5.5 und 5.6: [Katalognummern vergeben](/hilfe/ausstellungsleitung#katalognummern-vergeben),
„Reihenfolge der Katalognummern“, „Ausgaben drucken“, „Nummern festschreiben“, [Katalog gestalten](/hilfe/ausstellungsleitung#katalog-gestalten).
