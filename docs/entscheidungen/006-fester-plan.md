# 006 Fester Plan und „Automatisch planen“

**Stand:** gilt (Schalter seit 14.11.2026)

**Kontext:** Solange die Software den Hallenplan rechnet, rücken bei Nachmeldung oder Storno alle Käfige dahinter. Nach dem
Aufbau in der Halle darf das nicht mehr passieren.

**Entscheidung:**
- Zwei Zustände, Schalter „Automatisch planen: an/aus“. *An* (`schau.hallenplan_fest = null`): `planeHalle()` rechnet bei
  jeder Änderung neu.
- *Aus* = festgeschrieben (`festschreiben()` speichert die Lage jedes Käfigs): nichts rückt von selbst, neue Tiere kommen
  auf freie Plätze oder stehen unter „Platz“, geänderte Einstellungen gelten, die Käfige bleiben stehen. Das erste
  Verschieben, Drehen oder Ausrichten im Editor schreibt den Plan vorher fest.
- Zurück nur über „Plan neu setzen“ (`neuSetzen()`, mit Rückfrage – Verschobenes und eingesetzte Teile fallen weg, Möbel
  bleiben). Die Reihenrichtung lässt sich nur bei „an“ ändern.
- „Nach Plan nummerieren“ vergibt nur Nummern, kein Tier wechselt dabei den Käfig (Rückmeldung 21.11.2026; vorher rückten
  Tiere in freie Plätze auf). Nachmeldungen, die noch nicht im festen Plan stehen, werden dabei mit ihrer jetzigen Lage
  festgeschrieben (`mitBelegung`) – ihr Platz hinge sonst an der Nummer, die sich beim Nummerieren ändert.
- Wie gezählt wird (Startreihe, auf-/absteigend, erste Reihe vom Anfang oder Ende, Schlangenlinie, Doppelreihen
  abwechselnd) steht in der Halle (`Halle.nummerFolge`, Rückmeldung 22.11.2026); sie ändert die Geometrie nicht, ein fester
  Plan bleibt gültig.

**Wo:** `hallenplan.ts` (`planeHalle`), `hallenplan-fest.ts` (`festschreiben`, `festGeometrie`), `hallenplan-neu.ts`, Router `katalog.planFestschreiben` / `katalog.planNeuSetzen`, Test `24-plan-fest`, `36-nach-plan-nummerieren`, `40-hallenplan-neu-setzen`.

**Nachtrag (29.11.2026):** Von Hand versetzt darf ein Tier auch in einen größeren Käfig (Breite, Tiefe und Höhe jeweils
mindestens so groß, `kaefigPasst`) und behält ihn im festen Plan, auch nach einer Änderung auf eine kleinere Käfigart.
Nachmeldungen bekommen weiter nur Plätze ihrer Größe. Aufbauliste, Planfolge und 3D zählen nach `platzTyp`.
