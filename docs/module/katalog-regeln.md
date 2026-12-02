# Modul Katalog – Regeln des Katalogs

Was für Nummern, Gliederung und Druck des Katalogs immer gilt. Überblick und Dateien: [Modul Katalog](katalog.md).


- Vor dem Festschreiben setzt jede Vergabe **alle** Nummern neu, lückenlos ab `katalogStart`. Nach dem Festschreiben
  (`schau.katalog_gedruckt`) ändert sich keine bestehende Nummer mehr; Nachmeldungen bekommen Nummer des Vorgängers plus Unternummer.
- Gliederung: Jugend (`schau.jugend_separat`: „eigener Block am Ende“, sonst „in der Rasse eingereiht“; `istJugendBlock()`
  für Nummern, Katalog-PDF, Kurzkatalog und Ergebnisse), Käfigblöcke, Volieren und Stämme vorn (wenn gewählt); darin Sparte, Rasse, Farbenschlag
  fest, dann die gewählten Kriterien. Vorgabe (`SORTIERUNG_STANDARD`): Meldeart, Geschlecht, Alter, Aussteller
  ([ADR 042](../entscheidungen/042-katalog-wie-gedruckt.md)); gespeicherte Listen behalten ihre Folge.
- Tierteil in Spalten: Rassenkopf, Preisrichter, Bild, Farbenschlag als Überschrift (`farbKopf`), Klassenzeile „1,0 jung“
  (`klassenZeile`), Tiere. Nach Spalten- oder Seitenwechsel „Rasse (Fortsetzung)“, Farbenschlag und Klasse erneut; keine
  Überschrift ohne erste Tierzeile. In der Tabelle stehen Klasse und Farbenschlag in jeder Zeile.
- Jugend-Kennzeichen: Bei „in der Rasse eingereiht“ bekommt jedes Jugendtier „Jgd.“ (`jugendKennzeichen()`, `JUGEND_KUERZEL`)
  – im Katalog-PDF (auch online und im Kurzkatalog) hinter dem Aussteller, in der Legende erklärt (`ausstellerFeldSetzen` in
  `pdf/katalog-aussteller.ts`: gleiche Größe und Grundlinie wie der Name; ist es eng, erst Mindestgröße, dann Vorname als
  Initiale, dann Kürzel kleiner, zuletzt nur der Nachname). In den öffentlichen Ergebnissen eine Marke mit dem Wort „Jugend“
  (`ergebnisse.jugend` der Sprache) in der Spalte Aussteller – kein Kürzel hinter dem Alter, das läse sich wie „jung“.
  Beim eigenen Block nie, dort steht die Überschrift. Die Ehrentafel bleibt ohne Kennzeichen.
- Öffentliche Ergebnisse liefern nur, was die Seite zeigt: je Tier `jugendBlock` (Gruppierung) und `jugendKennzeichen`
  (Marke), aber kein `istJugend` und keine Einstellung `jugendSeparat`. Die Marke steht auch an Zeilen ohne
  Online-Einwilligung („nicht veröffentlicht“): Sie nennt wie die Überschrift des Jugendblocks nur die Klasse, nicht die
  Person – Name, Verein, Alter und Erziehungsberechtigter bleiben verdeckt.
- Nach dem Festschreiben gesperrt: Sortierung, Verzeichnisversion, „Jugend im Katalog“, Reihenfolge der Stämme, Rasse/Art/Geschlecht/Alter nummerierter Tiere.
- Sind die Preisrichter nach Rassen eingeteilt, folgen die Nummernbereiche den neuen Nummern.
- Gleichzeitig (Entscheidung 033 „Gleichzeitiges Arbeiten: Sperren und Stand-Prüfung“): Vergeben, Nach Hallenplan vergeben und
  Festschreibung aufheben sperren Kasse, Einteilung, Schau-Zeile („no key update“) und – bevor geprüft wird, ob schon
  Noten, Preise oder Verkäufe an den Nummern hängen – alle Tiere der Schau nach id. Eine gleichzeitige Note, Preisvergabe
  oder ein Verkauf ist dann sichtbar oder wartet. Protokoll zuletzt: die Kette hält bis zum Commit, deshalb nimmt auch der
  Statuswechsel einer nummerierten Meldung (`einteilungNachStatus`, auch die automatische Bestätigung nach Zahlung)
  die Einteilungssperre nach der Meldungszeile und vor seinem Protokoll. Teilschauen sperren die Meldungen ohne Angabe vor
  der Schau-Zeile. Gesamte Sperrreihenfolge: ADR 033. Logo und Titelbild: das Hochladen sperrt die Schau-Zeile (eins je Rolle),
  Belege nehmen das neueste Logo.
- Die Katalognummern kommen nach dem Hallenplan ([ADR 031](../entscheidungen/031-hallenplan-vor-katalognummern.md)):
  Steht ein fester Plan mit Tieren (`nachPlanVergeben`, Stand aus `katalog.nummernStand`), zeigt die Seite „Nach Hallenplan
  vergeben“ (`katalog.nummernNachPlan`, Rückfrage wie im Editor) als ersten Knopf und „Ohne Hallenplan vergeben“
  (`katalog.nummernVergeben`) daneben; sonst wie bisher „Katalognummern vergeben“. Nach dem Festschreiben „Nachmeldungen nummerieren“.
- Änderungen mit `protokolliere()`; öffentlich sichtbare Gestaltung über `oeffentlichSichtbarProcedure` (erneuert Zwischenspeicher).
- Namen im gedruckten Katalog nur mit unterschriebenem Meldebogen, im Internet zusätzlich mit Online-Einwilligung; online keine Wohnanschrift.
- Bilder nur mit Bildnachweis (Urheber, Lizenz, Quelle), immer auf eigener Seite mit Seitentitel.
- Schrift ([ADR 032](../entscheidungen/032-eine-schriftfamilie-im-katalog.md)): ein Katalog, eine Familie – die gewählte –
  in normal, fett, kursiv; Größen nur aus `KATALOG_GROESSEN` (im Kontext `G`, im Tierteil `GT`). Auszeichnung nur für den
  Schaunamen auf der Titelseite bei „Buch, schmal“ und „Ausgewogen“. Fehlt ein Schnitt, die Regular derselben Familie.
- Schnitte: Katalog-Teile nehmen nie `SANS`/`SERIF` aus `basis.ts` (die gehören Briefen und Belegen), sondern die Schnitte
  aus `pdf/katalog-schrift.ts`.
- Nichts mit „…“ kürzen: lieber eine Kurzform („nicht veröff.“). Lange Namen erst verkleinern, dann umbrechen – mit
  `textUmbrochen()`/`zeilenUmbrechen()` aus `basis.ts` (nie `textImFeld`, das kürzt), Höhe vorher messen
  (`zeichnen: false`), damit Spalten- und Seitenwechsel stimmen; Tierzeilen, Rassen- und Klassenköpfe, Spartenband,
  Verzeichnisse und Kolumnentitel werden dann höher. Umbrochen wird an Leerzeichen; ein Wort mit Bindestrich bleibt ganz,
  solange es in die Zeile passt. Die Farbenschlag-Überschrift wird nicht verkleinert, sie bricht um.
- Zeilen an fester Stelle (`doc.text` mit `width` und `lineBreak: false`) mit `OHNE_SEITENWECHSEL` (`basis.ts`):
  Seitenwechsel bestimmt der Satz, nicht pdfkit.
