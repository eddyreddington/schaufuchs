# SchauFUCHS 1.25 – Versionshinweise

## 1.25.1 (02.12.2026)

- **Bildnachweis auf eigener Seite:** Er steht nicht mehr direkt unter dem Rassenverzeichnis, sondern beginnt auf einer
  neuen Seite mit Seitentitel wie die übrigen Verzeichnisse. Der Katalog kann dadurch eine Seite länger werden (mit
  Notizseiten auch zwei bzw. vier).

## 1.25.0 (02.12.2026)

- **Katalog gegliedert wie gedruckt üblich:** Im zwei- und dreispaltigen Tierteil steht der Farbenschlag als Überschrift
  unter Rasse, Preisrichter und Bild, darunter je Klasse („1,0 jung“, „0,1 alt“) die Tiere. Der Farbenschlag wird nicht
  mehr vor jeder Gruppe wiederholt. Nach einem Spalten- oder Seitenwechsel stehen Rasse, Farbenschlag und Klasse erneut
  darüber. Die Tabelle bleibt eine Zeile je Tier (Entscheidung 042).
- **Neue Vorgabe für die Katalognummern:** Im Farbenschlag kommen erst 1,0 jung, 1,0 alt, 0,1 jung, 0,1 alt, darin die
  Aussteller nach Namen. Bisher standen die Tiere eines Ausstellers zusammen; das lässt sich unter „Reihenfolge der
  Nummern“ wieder einstellen („Aussteller“ über „Geschlecht“). Eine gespeicherte eigene Reihenfolge bleibt; neu trennt sie nur gleich geschriebene Farbenschläge mit und ohne
  Zusatz (AOC, Neuzüchtung), weil sie im Katalog eigene Überschriften haben.
- **Keine abgeschnittenen Wörter:** Lange Rassen- und Farbenschlagnamen brechen an Leerzeichen um; Wörter mit Bindestrich
  („braun-gebändert“) bleiben ganz, solange sie in die Zeile passen. Farbenschläge über den Tieren werden nicht mehr verkleinert.
- **Behoben:** Stand eine Tierzeile knapp über dem unteren Rand, kam der Aussteller auf eine eigene, fast leere Seite.

### Update

`sudo schaufuchs update` sichert vorher und holt 1.25.0. Keine Änderung am Datenbankschema. Vergebene Katalognummern
bleiben, bis Sie sie neu vergeben; festgeschriebene Nummern ändern sich nie.

**Achtung bei einer laufenden Schau ohne eigene Reihenfolge:** Das nächste „Katalognummern vergeben“ nummeriert nach der
neuen Folge. Danach Käfigkarten neu drucken und den Hallenplan neu setzen. Soll die bisherige Folge bleiben, vorher unter
„Reihenfolge der Nummern“ „Aussteller“ über „Geschlecht“ schieben und speichern.

**Festgeschriebene Schau ohne eigene Reihenfolge:** Die Nummern bleiben. Eine Nachmeldung bekommt ihre Unternummer aber
nach der neuen Folge, steht also im Farbenschlag bei ihrer Klasse statt hinter den übrigen Tieren ihres Ausstellers.
