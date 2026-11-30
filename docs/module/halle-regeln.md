# Modul Halle – Regeln des Hallenplans

Was beim Stellen, Speichern und Darstellen der Halle immer gilt. Überblick und Dateien: [Modul Halle](halle.md).


- Katalogfolge streng aufsteigend Reihe für Reihe, keine Sonderregeln je Sparte; Reihen geschlossen.
- Grundplatten nie kürzen; Rest einer Platte darf die nächste Käfigart aufnehmen ([ADR 001](../entscheidungen/001-grundplatten-nie-kuerzen.md)).
- Möbel (Tisch, Bank, Garnitur, Pokaltisch) sind keine Sperrfläche und verschieben nie Käfige ([ADR 002](../entscheidungen/002-moebel-keine-sperrflaeche.md)).
- Pokale auf dem Pokaltisch (`pokalStellen`, 3D) stehen mit Henkeln (`POKAL_BREITE`) ganz auf der Platte und berühren sich nicht; auf kleinen Tischen werden sie kleiner.
- Fester Plan vs. „Automatisch planen“ ([ADR 006](../entscheidungen/006-fester-plan.md)): fest = jeder Käfig behält seinen Platz.
- Jede Käfigfront zeigt zu einem Gang (`frontFehler`: Reihen, eingesetzte Blöcke und eingesetzte Volieren), Rückwand an die Wand; vor Ein- und Notausgängen bleibt ein Gang frei.
- Beim Stellen (Verschieben, Pfeiltasten, Drehen, Einsetzen) dreht nur das gestellte Teil um 180° an Ort und Stelle: Front zur
  Wand (auch Innenwand des Grundrisses) → Rückwand an die Wand, wenn die neue Front nicht direkt an etwas steht; Front an einem
  anderen Teil (bis `WAND_FANG`, mit dessen Front, Rück- oder Seitenwand, ab `UEBERLAPP_MIN`) → Rückwand an Rückwand, wenn vor
  der neuen Front ein Gang in Gangbreite frei ist ([ADR 030](../entscheidungen/030-rueckwand-an-rueckwand.md)). Platten einer
  zusammen gestellten Reihe drehen alle oder keine. Volieren im Volierenbereich sind ruhende Nachbarn.
- Käfige nie auf Flächen; eingesetzte Teile nur ganz in der Halle (`pruefeLage`).
- 3D-Rundgang (`rundgang`): immer in Augenhöhe (`RUNDGANG_HOEHE`), jede Strecke zwischen zwei Punkten frei mit `KOERPER_RADIUS` Abstand zu Grundplatten, Käfigen, Volieren, Möbeln, Sperrflächen und Wänden (`hinderniskarte`, `streckeFrei`); Punkte höchstens 60 cm auseinander, das Web fährt sie gerade ab; unerreichbare Gänge fallen weg, nie darüber hinweg.
- Rundgang, Start und Ende: innen vor dem Haupteingang (`haupteingang`: Name „Haupteingang“, sonst Seite mit den meisten Eingängen, dort der breiteste, Nebeneingang zuletzt, Notausgänge zählen nicht – dieselbe Seite bekommt in der Landschaft den Parkplatz, `vorneSeite`); ohne Eingang offene Runde.
- Rundgang, Gänge: aus den Käfigfronten der Szene (Käfige, Blöcke, Volieren; Volieren ohne Front aus älteren festen Plänen rundum), Gehlinie mittig bzw. höchstens rund 90 cm vor der Front, nur so weit wie Käfige; jeder Gang genau einmal, Reihenfolge und Richtung für den kürzesten Gesamtweg (Weglängen `abstaende`, nächster Nachbar, 2-opt, Versetzen).
- Rundgang, Verbindungen: meiden die Gänge (Zellen bis 1,5 m um die Gehlinie kosten `TEUER`-fach), Möbel und Wände sind nie Ziel. `zu` je Punkt: im Gang mit Fronten auf einer Seite Richtung zu ihnen (Blick neigt sich leicht).
- Freier Grundriss ([ADR 019](../entscheidungen/019-freier-grundriss.md)): rechtwinklig; außerhalb wird für Planung und Verschieben Sperrfläche (`mitUmrissSperren`, „Hallenwand“); Wände in Plan, Druck und 3D entlang der Kanten.
- Helfer sehen den Plan nur an; Ändern nur Ausstellungsleitung (`adminProcedure`), jede Änderung mit `protokolliere()`.
- Gleichzeitige Änderungen: `halleSchluessel()` als Stand (`basis`), abweichender Stand wird abgewiesen.
- Gleichzeitig (Entscheidung 033 „Gleichzeitiges Arbeiten: Sperren und Stand-Prüfung“): „Entscheiden“ sperrt zuerst alle offenen
  Entwürfe der Schau (nach id), setzt den Entwurf (auch ohne festen Plan, `planNeuSetzenIn(…, tx)`) und archiviert in einer
  Transaktion – die zweite Entscheidung findet ihren Entwurf archiviert.
- Einlieferung gleichzeitig: die Ausgabe liest die Sperren im Gesundheitsjournal unter der Tiersperre frisch (neue Sperre:
  Grund nötig, Ausnahme im Protokoll), das Erfassen sperrt das Tier (ordnet sich schon über den Fremdschlüssel); eine schon
  aufgehobene Sperre bleibt beim zweiten Aufheben unverändert.
- Impfnachweis gleichzeitig: rechnet am gesperrten Stand der Meldung und liest danach die Phase geteilt gesperrt (Meldung,
  dann Schau wie bei der Absage) – ein gleichzeitiger Abschluss lässt keinen Nachweis mehr durch; die Seite sendet Feld und
  Haken nacheinander.
- Hallenplan, Entwurf, Käfige, Aufsteller und Druckformate sperren die Schau-Zeile `for no key update` (nicht `for update`:
  sie protokollieren danach und verklemmten sich sonst mit jedem gleichzeitigen Protokolleintrag der Schau;
  Sperrreihenfolge in ADR 033).
- Ohne Verbindung (keine Antwort: TypeError von fetch, oder 502/503/504) sendet der Editor `halleSetzen` und das automatische
  Festschreiben erneut (1 s, 2 s, 4 s … höchstens 30 s, sofort bei „online“), bis es gelingt oder ein echter Fehler kommt;
  eine unlesbare Antwort (kein JSON) nur bis zu fünfmal (`fehlerArt`, `UNLESBAR_HOECHSTENS`). CONFLICT bei einer
  Wiederholung gilt als gespeichert, wenn der Server schon den neuen Stand hat – beim Festschreiben: fest mit denselben
  Grundplatten (`festSchonAngekommen`). `planNeuSetzen` nicht.
- Das automatische Festschreiben steht immer in der Reihe der Speicherungen (`festEinreihen`): Verschieben, „Leeres
  entfernen“ und „Tier versetzen“ hängen sich an ein laufendes an – so erreicht keine Verschiebung den Server vor dem
  Festschreiben, auch nicht nach langem Warten auf die Verbindung.
- Aussehen der Halle (3D) ändert nie Plan, Plätze oder Nummern: `festGeometrie` kennt es nicht, ein fester Plan bleibt fest
  ([ADR 028](../entscheidungen/028-aussehen-der-halle.md)). Gespeichert über `halleSetzen` (zod in `HALLE_EINGABE`), nur
  Abweichungen von der Vorgabe; kommt als Teil der Halle mit Entwürfen und Vorlagen mit. Ebenso die Tür je Eingang
  (`tuer`, Vorgabe „wie Wand“): nur Darstellung, im Editor über den gewöhnlichen Speicherweg (`aendern`), nie „Plan neu setzen“.
- Hallenplan vor den Katalognummern ([ADR 031](../entscheidungen/031-hallenplan-vor-katalognummern.md)): `planTiere`
  setzt den Preisrichter mit `richterImPlan` – mit Nummer aus den Nummernbereichen, ohne Nummer aus der Einteilung nach
  Rassen (Jugend separat beachtet, in `kaefigInfo` als `preisrichterVorgesehen`); gilt für Plan, Druck, 3D und `kaefigInfo`.
  Farben (`richterFolge`) in der Folge des ersten Käfigs im Plan, nicht nach Nummern – beim Nummerieren wechselt keine.
  Stand für den Ablauf: `hallenStandVon()` (Domain; Halle, fest, veraltet, Tiere mit und ohne Platz, nummeriert), auf dem
  Server einmal mit der Prüfliste (`pruefliste()`, Übersicht: `arbeitsZiel`) bzw. über `hallenStand()` für `katalog.nummernStand`.
- Domain-Funktionen sind rein; Zufallshallen-Tests prüfen Invarianten über viele Hallen.
