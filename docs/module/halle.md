# Modul Halle (Käfige, Hallenplan, 3D)

**Zweck:** Käfigbedarf je Käfigart, Aufstellung der Käfige in der Halle (automatisch oder von Hand im Editor), fester Plan,
Druck (PDF) und 3D-Ansicht. Die Lage richtet sich nach der Katalogfolge (= Käfignummern).
Vollständige Liste der Funktionen: [Modulkarte](../modulkarte.md), Abschnitt `hallenplan*.ts`.

## Einstiegspunkte

| Wo | Datei | Wichtig |
|---|---|---|
| Rechnung | `packages/domain/src/hallenplan.ts` (Einstieg) mit `hallenplan-typen.ts`, `-rechtecke.ts`, `-moebel.ts`, `-vorgaben.ts`, `-intern.ts`, `-fest.ts`, `-reihen.ts` | `planeHalle()` (Plan aus Halle, Tieren, Käfigmaßen, festem Plan), `frontFehler()` in `hallenplan.ts`; `festschreiben()` (`-fest`), `platteFuer()`, `halleNormal()` (`-vorgaben`), `eingangsGang()` (`-rechtecke`), Typen `Halle`, `Hallenplan`, `FesterPlan` (`-typen`) |
| Neu setzen | `hallenplan-neu.ts` | `neuSetzen()`, `halleZumNeuSetzen()`, `vonHandGeplant()`, `fehlendeImPlan()` |
| Fehlende Käfige | `hallenplan-fehlend.ts` | `fehlendeKaefige()`, `fehlendeEinsetzen()` (nur in nutzbare Reihenstücke, nie in Gänge) |
| Editor-Logik | `hallenplan-gruppe.ts`, `hallenplan-entfernen.ts` | `verschiebeTeile()`, `pruefeVerschiebung()`, `pruefeLage()`, `rasterAusrichten()`, `leereEntfernen()`, `pruefeEntfernt()` |
| Front, Wand | `hallenplan-wandfront.ts`, `hallenplan-rueckwand.ts`, `hallenplan-wand.ts` | `wandAusrichtung()` (Rückwand an die Wand), `ausrichtungBeimStellen()` (beim Stellen: erst Wand, dann Rückwand an Rückwand, [ADR 030](../entscheidungen/030-rueckwand-an-rueckwand.md)), `liegtAn()`, `wandSoll()`, `innenWaende()`, `mitWandreihe()`; Web: `hallenplan-ausrichten.ts` (`verschiebenUndAusrichten`, `gedrehtUndAusgerichtet`, `eingesetztUndAusgerichtet`, `ausrichtHinweis`, `mitAusrichtung`) |
| Folge | `hallenplan-folge.ts` | `planFolge()` („Nach Plan nummerieren“, nur Nummern, kein Tier wechselt den Käfig; Einstellung `Halle.nummerFolge`, Oberfläche `hallenplan-nummerfolge.tsx`), `planUnordnung()` |
| Druck, 3D | `hallenplan-druck.ts`, `hallenplan-3d.ts`, `hallenplan-3d-waende.ts`, `hallenplan-3d-rundgang.ts`, `hallenplan-3d-eingang.ts`, `hallenplan-3d-wege.ts`, `stellvorschlaege.ts`, `kaefige.ts` | `zeichnungDerHalle()`, `richterFarbe()`, `hallenSzene()`, `waendeImGrundriss()`, `rundgang()` (eine Runde vom Haupteingang an allen Käfigfronten, in Augenhöhe, kollisionsfrei), `haupteingang()`, `vorneSeite()`, `hinderniskarte()`, `wegZwischen()`, `gleite()` (Hinderniskarte mit Körperradius, Wegsuche A* auf dem Raster, geprüfte Glättung, Gehen im Gang), `stellVorschlaege()`, `kaefigTyp()`, `kaefigMass()` |
| Aussehen (3D) | `hallenplan-aussehen.ts`, `hallenplan-3d-ausstattung.ts`, `hallenplan-3d-dach.ts`, `hallenplan-tueren.ts` | `Halle.aussehen` ([ADR 028](../entscheidungen/028-aussehen-der-halle.md)): `aussehenVon()` (Vorgaben, Grenzen), `aussehenBereinigt()` (nur Abweichungen speichern), `deckeSchalten()` (Vorschlag 7/9 m), `wandHoeheSetzen()` (First zieht mit), `wirksamerFirst()`; `fensterInWaenden()`, `geraeteAnWaenden()`, `spielfeldLinien()`; `dachVon()`, `deckenHoehe()`, `deckeSichtbar()`, `deckenTeile()` (Binder, Leuchten), `giebel()`, `hoechstesInDerHalle()`; Türen je Eingang (`HallenFlaeche.tuer`): `tuerArtVon()`, `flaecheBereinigt()`, `tuerFluegel()` (ab 1,30 m zweiflügelig), `tuerAufbau()` (ab 50 cm), `tuerLage()` (`hallenplan-3d-waende.ts`); `halleBereinigt()` (`hallenplan-bereinigen.ts`: so bereinigt wie der Server, auch im Entwurf des Editors). Web: `hallenplan-aussehen.tsx` (Abschnitt „Aussehen (3D)“), `hallenplan-meterfeld.tsx` (`MeterFeld`, `MitEinheit`), `hallenplan-3d-raum.ts` (Boden, Folie, Linien, Innenwände, Fenster, Geräte; `BODEN_LAGEN`), `hallenplan-3d-decke.ts` (Decke, Binder, Giebel, Leuchten), `hallenplan-3d-texturen.ts` (Canvas-Texturen), `hallenplan-3d-tueren.ts` (Türen, blenden mit dem Sturz aus), `hallenplan-3d-export.ts` (`vollDeckend`: im 3D-Modell alles voll), `hallenplan-tuer.tsx` (Auswahl „Tür“ beim gewählten Eingang); Schalter „Folie“ in `hallenplan-3d.tsx` mit `hallenplan-3d-folie.ts` (`folieJetzt`) |
| Server | `apps/server/src/routers/katalog/kaefige.ts`, `hallenplan.ts`, `gemeinsam.ts` (`planNeuSetzenIn`), `einlieferung.ts` | `katalog.hallenplan`, `halleSetzen`, `planFestschreiben`, `planNeuSetzen`, `stellVorschlaege` (`hallenplan.ts`); `plattenSetzen`, `kaefigMassSetzen` (`kaefige.ts`); `halle.kaefigSetzen` (einzelnes Tier, `einlieferung.ts`) |
| PDF | `apps/server/src/pdf/hallenplan.ts` | `hallenplanPdf()`, `aufbaulistePdf()` |
| Web | `apps/web/src/seiten/hallenplan.tsx` (Seite, `NeueHalle`, Editor `Plan`: Zustand der Auswahl, Tastatur, Aufbau der Seite), `hallenplan-entwurf.ts` (`useHallenEntwurf`: Entwurf, Speicherkette, Verlauf, Festschreiben, Plan neu setzen), `hallenplan-laden.ts` (`hallenplanAnsicht`: Fehlerseite nur ohne geladenen Plan; `serverStandUebernehmen`: wann der Entwurf nach dem Speichern den Serverstand übernimmt), `hallenplan-speichern.ts` (`speicherBericht`: Meldung des Knopfs „Speichern“, der nach dem sofortigen Speichern den Stand am Server nachprüft; `speicherAnzeige`: Anzeige oben rechts), `hallenplan-wiederholen.ts` (`mitWiederholen`, `fehlerArt`, `istVerbindungsfehler`, `wartezeit`, `wartenOderOnline`: Speichern ohne Verbindung von selbst wiederholen; `festEinreihen`, `festSchonAngekommen`: Festschreiben in der Reihe), `hallenplan-befehle.ts` (`usePlanBefehle`: Rückgängig/Wiederholen, Tier versetzen, nach Plan nummerieren, Einstellungen der Halle, Automatik, an den Wänden ausrichten, Einzelreihe), `hallenplan-aktionen.ts` (`useEditorAktionen`: Ausrichten, Drehen, Entfernen, Einsetzen, fehlende Käfige, Fläche aufziehen), `hallenplan-bild.tsx` (Zeichnung `PlanBild`) mit `hallenplan-bild-bedienung.ts` (`usePlanBedienung`: Greifen, Ziehen, Rahmen, Pfeiltasten, an die Wand ziehen), `hallenplan-grundriss.tsx` (Grundriss bearbeiten, Entscheidung 019), `hallenplan-geometrie.ts` (reine Rechnungen des Editors), `hallenplan-eigenschaften.tsx`, `hallenplan-werkzeugleiste.tsx`, `hallenplan-vorschlaege.tsx`, `hallenplan-uebersicht.tsx` (Legende, Platz, Aufbauliste), `hallenplan-teile.tsx`, `hallenplan-werkzeuge.tsx` (Bausteine der Werkzeugleiste), `hallenplan-entwuerfe.tsx`, `hallenplan-3d.tsx` (Seite der 3D-Ansicht, three.js nur dynamisch geladen) mit `hallenplan-3d-welt.ts` (Szene, Kamera, Zeichenschleife), `hallenplan-3d-bausteine.ts` (Texturen, Geometrien, Figuren), `hallenplan-3d-landschaft.ts` (Umgebung), `hallenplan-3d-steuerung.ts` (Tasten, Doppelklick, Rundgang gerade von Punkt zu Punkt, Gehen an Hindernissen entlang) und `hallenplan-3d-steuerkreuz.tsx`, `hallenplan-3d-seite.tsx`, `kaefige.tsx` | Editor = Seite; rechnet über `@schau/domain` selbst mit, speichert über `katalog.halleSetzen` |

## Regeln und Invarianten

Katalogfolge, Grundplatten, Fronten, 3D-Rundgang, Gleichzeitigkeit, Speichern ohne Verbindung, Aussehen und Preisrichter
im Plan: [Regeln des Hallenplans](halle-regeln.md).

## Tests

- Web: `apps/web/src/seiten/hallenplan-*.test.ts` (Laden, Speichern, Wiederholen ohne Verbindung, Folie in 3D, Entwurf bereinigt wie der Server, 3D-Modell voll deckend, Ausrichten beim Verschieben, Drehen und Einsetzen).
- Domain: `packages/domain/src/hallenplan*.test.ts`, `stellvorschlaege.test.ts` (u. a. Zufallshallen, Möbel ohne Einfluss, Aussehen ohne Einfluss).
- Server (`apps/server/src/tests`): `86-gleichzeitig-katalog` (Entscheiden, Ausgabe gegen Sperre, Impfnachweis auch gegen Abschluss, Sperre aufheben), `17-kaefige`, `19-hallenplan`, `24-plan-fest`, `31-stellvorschlaege`, `36-nach-plan-nummerieren`,
  `38-hallenplan-entfernen`, `39-hallenplan-druck`, `40-hallenplan-neu-setzen`, `41-hallenplan-3d`, `42-hallenplan-moebel-etagen`,
  `44-pruefliste-hallenplan`, `67-pokaltisch`, `75-halle-aussehen`, `78-tueren`, `79-ablauf-halle` (Farben vor den Nummern, Ablauf).

## Datenbank

Tabelle `schau`: `halle` (jsonb `Halle`: Maße, Gänge, Flächen, eingesetzte Teile, Versatz, entfernte Plätze), `hallenplan_fest`
(jsonb `FesterPlan`; null = Automatik), `kaefig_regeln`, `kaefig_masse`, `kaefig_folge`, `aufsteller`.
Tabelle `katalogeintrag`: `kaefig`, `kaefig_wahl`, `kaefig_block`. Sockelbild in `bild`.

## Handbuch

`docs/handbuch/ausstellungsleitung.md`, Abschnitt 5.5: [Käfige](/hilfe/ausstellungsleitung#käfige-käfigbedarf),
[Hallenplan](/hilfe/ausstellungsleitung#hallenplan), „Hallenplan bearbeiten“, [Hallenplan in 3D](/hilfe/ausstellungsleitung#hallenplan-3d), [Aussehen der Halle in 3D](/hilfe/ausstellungsleitung#hallenplan-3d-aussehen), [Türen in den Eingängen](/hilfe/ausstellungsleitung#hallenplan-tueren).
