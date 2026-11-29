# 038 Eigene Käfigarten

**Stand:** gilt (29.11.2026)

**Kontext:** Es gab nur sechs feste Käfigarten (Großkäfig, Hühner-, Zwerghuhn-, Taubenkäfig, Stamm, Voliere). Ihr Maß
ließ sich ändern, eine weitere Art (etwa ein 50er-Käfig für große Tauben neben den 40ern) nicht.

**Entscheidung:**
- **Gespeichert bei den Käfigmaßen der Schau** (`schau.kaefig_masse`) unter dem Schlüssel `eigen-<Kennung>`, mit Maß und
  `name`, dazu wahlweise `mehrzahl` und `fuer`. Ein Eintrag ohne Namen ist keine Art. So kennt jede Stelle, die die Maße
  hat, auch die Namen, und die nächste Schau übernimmt die Arten mit den Maßen. Keine Änderung am Datenbankschema.
- **Verhalten wie ein Einzelkäfig:** je Rasse (`kaefigRegelSetzen`) und je Tier (`halle.kaefigSetzen`) wählbar, eigene
  Grundplatte, Käfige je Platte und Etagen, als Käfigblock im Editor, im Käfigbedarf, in der Blockfolge und auf den
  Drucken. Stamm und Voliere bleiben feste Arten.
- **Schlüssel** sind `eigen-` mit 1 bis 12 Kleinbuchstaben oder Ziffern (`KAEFIG_TYP_MUSTER`). Neue bekommen eine
  zufällige Kennung aus 10 Zeichen, nie eine schon einmal vergebene. Höchstens 20 je Schau. Der Name ist eindeutig, auch
  gegenüber den festen Bezeichnungen; Steuer- und Richtungszeichen fallen weg. Angezeigt werden eigene Arten nach Namen.
- **Prüfung am Server:** Jeder Speicherweg, der eine Käfigart nennt (Regel, Wahl je Tier, Halle, Platten, Blockfolge,
  Maß, Entwurf laden), lehnt unter der Sperre der Schau-Zeile eine eigene Art ab, die es dort nicht gibt
  (`pruefeKaefigarten`).
- **Fester Plan:** Sein Schlüssel (`festGeometrie`) enthält von den Käfigen nur Breite, Tiefe und Höhe, eigene Arten nur,
  wenn sie in seinen Reihen stehen (`festeTypen`). Anlegen, Umbenennen oder Entfernen einer anderen Art lässt ihn gültig.
  Die Maße aller eigenen Arten hält er in `eigeneMasse` fest; ändert sich eines, ist er veraltet (`festVeraltet`), auch
  wenn die Art nur in einem Käfigblock steht.
- **Blockfolge:** Fehlt eine eigene Art in der gespeicherten Folge, steht sie bei der Nummernvergabe hinten
  (`kaefigFolgeVoll`, nach Namen), so wie die Einstellungen sie zeigen.
- **Entfernen** nur, wenn kein Tier (`kaefig_wahl`, `kaefig_block`), keine Regel, kein Käfigblock und kein Platz im festen
  Plan mehr darauf verweist. Ihre Angaben in der Halle und in der Blockfolge fallen mit weg und stehen im Protokoll.
- **Namen** erscheinen in jeder Sprache so, wie sie eingetragen sind. Die Namensfunktionen der Fachlogik (`kaefigName`,
  `kaefigNameLang`, `kaefigAnzahl`, `kaefigBezeichnung`, `kaefigMehrzahl`) nehmen die Texte der Oberfläche als
  Parameter.

**Folgen:** `KaefigTyp` ist `FesterKaefigTyp | EigenerKaefigTyp`; Tabellen je fester Art (`KAEFIG_TYP_LABEL` …) gelten nur
für die festen. Listen aller Arten kommen aus `kaefigTypen(masse)` bzw. `kaefigblockTypen(masse)`.
