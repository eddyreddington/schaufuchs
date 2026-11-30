# Modul Preisrichter (Zulassung, Obmann, Zusage, Einteilung, Drucke)

**Zweck:** Preisrichter einer Schau mit Sparten und BDRG-Gruppen, für die sie zugelassen sind, Zuordnung zu einem Obmann
und Stand der Zusage, Preisrichterverpflichtung und Bewertungsliste als PDF; Einteilung nach Rassen (vor den Katalognummern) und nach Nummern, mit Vorschlag. Grundlage für
Tablet, Bewertung und Preise. Vollständige Liste der Funktionen: [Modulkarte](../modulkarte.md).

## Einstiegspunkte

| Wo | Datei | Wichtig |
|---|---|---|
| Zulassung, Obmann, Zusage | `packages/domain/src/preisrichter-zulassung.ts` | `darfBewerten()` (Sparte und Gruppe), `bewertetSparte()`, `bewertetGruppe()`, `bdrgGruppe()` / `bdrgGruppeGueltig()`, `pruefeObmann()`, `ZUSAGEN` |
| Einteilung nach Rassen | `packages/domain/src/einteilung.ts` | `richterNachRasse()` (Jugendregel vor Farbenschlag vor Rasse), `richterImPlan()` (Hallenplan: ohne Nummer nach Rasse, mit Nummer nach Bereich, [ADR 031](../entscheidungen/031-hallenplan-vor-katalognummern.md)), `bereicheAusRassen()`, `regelnAusZuteilung()`, `vergleicheEinteilFolge()` |
| Gruppe im Verzeichnis | `packages/domain/src/stammdaten.ts` | `parseStammdatenCsv()`: freiwillige vierte Spalte „Gruppe“ |
| Server, Preisrichter | `apps/server/src/routers/preisrichter.ts` | `preisrichter.liste`, `.speichern` und `.loeschen` (→ `services/preisrichter-speichern.ts`), `.einteilungSetzen`, `.zuteilungSetzen`, `.einteilungJugendSetzen`, Vorschläge; `services/einteilung.ts` (`einteilTier()`, `bereicheDerSchau()`) |
| Server, Vorschlag | `apps/server/src/services/einteilung-vorschlag.ts` | `schlageEinteilungVor()`: nur an Preisrichter, die Sparte und Gruppe bewerten |
| Server, Gruppen pflegen | `apps/server/src/routers/stammdaten.ts` | `stammdaten.gruppenSetzen` (nur eigene Version, Protokoll), `gliederung` und `baum` mit `gruppe` |
| Server, Einträge | `apps/server/src/services/eintraege.ts` | `gruppe` je Eintrag (Rasse bzw. bei freier Bezeichnung die gewählte Rasse) |
| Vorlage | `apps/server/src/routers/schau/anlegen.ts` | Preisrichter mit Sparten und Gruppen übernommen (Zusage wieder offen, „zugesagt für“ und Vorbehalt leer), Obmann-Zuordnung auf die neue Schau umgesetzt |
| Drucke | `apps/server/src/pdf/verpflichtung.ts`, `pdf/bewertungsliste.ts`, Fachregeln `packages/domain/src/preisrichter-druck.ts` | `preisrichterVerpflichtungPdf()` (`/datei/:schauId/preisrichter-verpflichtung.pdf`, `?preisrichter=`), `preisrichterListePdf()` (`/datei/:schauId/preisrichter/:prId/liste.pdf`); `verpflichtungBrief()`, `VERPFLICHTUNG_MUSTER`, `rueckmeldungFehler()`, `verpflichtungGruppen()`, `bewertungslisteZeilen()`, `bewertungslisteSpalten()` |
| Web | `apps/web/src/seiten/preisrichter.tsx` (Liste, Einteilung nach Nummern), `preisrichter-rassen.tsx` (Einteilung nach Rassen), `preisrichter-form.tsx` (Dialog), `stammdaten-gruppen.tsx` | Route `/schau/:schauId/preisrichter`, `/stammdaten` → „Gruppen“ |

## Regeln und Invarianten

Zulassung, Jugend in der Einteilung, Gruppen, Obmann, Zusage, Protokoll, Datenschutz, Verpflichtung, Bewertungsliste und
gleichzeitiges Arbeiten: [Regeln der Preisrichter](preisrichter-regeln.md).

## Tests

- Domain: `preisrichter-zulassung.test.ts`, `preisrichter-druck.test.ts`, `stammdaten-gruppe.test.ts`, `einteilung.test.ts`, `einteilung-jugend.test.ts`.
- Server (`apps/server/src/tests`): `03-tablet-halle-drucke` (Bewertungsliste nur eigene Schau), `29-einteilung-rassen`,
  `30-einteilung-gegenpruefung`, `69-preisrichter-gruppen`, `70-preisrichter-drucke` (Verpflichtung, Bewertungsliste),
  `71-preisrichter-gegenpruefung` (Auskunft, Bereinigung, Vorlage, Löschen, Sperre), `72-jugend-einteilung` (Jugend separat
  oder eingereiht, Katalog und Einteilung), `73-jugend-gegenpruefung` (Umschalten meldet Tiere ohne Preisrichter,
  Jugendregeln überstehen Speichern bei „mit der Rasse“), `76-verpflichtung-zusage` (Rückmeldetermin, eigener Brieftext,
  Zusage aus der Vorlage), `84-gleichzeitig-bewertung` (Freigabe, Preisvergabe, Einteilung und Notenskala gegen
  gleichzeitige Noten; die zweite Verbindung hält die Sperre); `src/einteilung.test.ts` (Vorschlag).

## Datenbank

`rasse.gruppe` (Text, leer = nicht gepflegt). `preisrichter`: `sparten`, `gruppen` (jsonb), `obmann_id` (→ `preisrichter`,
beim Löschen leer), `zusage` (Aufzählung `pr_zusage`), `zugesagt_fuer`, `vorbehalt` – Migration 0068. `pr_zuteilung.jugend` (eindeutig je Schau, Sparte, Rasse, Farbenschlag,
Jugend) und `schau.einteilung_jugend_separat` – Migration 0069.
`schau.preisrichter_rueckmeldung_bis` (Datum, leer = nicht genannt) – Migration 0070.
