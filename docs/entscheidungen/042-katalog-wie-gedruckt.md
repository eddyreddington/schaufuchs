# 042 Katalog gegliedert wie gedruckt üblich

**Stand:** gilt (02.12.2026)

**Kontext:** Die Vorgabe nummerierte im Farbenschlag je Aussteller (1,0 jung … 0,1 alt, dann der nächste). Im Tierteil
stand deshalb vor jeder Gruppe „1,0 jung · Farbenschlag“, oft mehrmals je Farbenschlag. Gedruckte Verbandskataloge
gliedern nach Farbenschlag und Klasse.

**Entscheidung:**
- **Vorgabe** (`SORTIERUNG_STANDARD`): Sparte, Rasse, Farbenschlag, Meldeart, Geschlecht (1,0 vor 0,1), Alter (jung vor
  alt), Aussteller; Verein und Ausstellernummer aus. Gespeicherte Listen behalten ihre Folge; „je Aussteller“ bleibt wählbar.
- **Tierteil in Spalten:** der Farbenschlag als Überschrift unter Rasse, Preisrichter und Bild; darunter die Klasse
  („1,0 jung“, bei Stämmen und Volieren mit Meldeart) und ihre Tiere. Nach einem Spalten- oder Seitenwechsel stehen
  Farbenschlag und Klasse erneut. Die Tabelle bleibt eine Zeile je Tier.
- **Nie verwaist:** Platz für Preisrichter, Überschrift, Klasse und erste Tierzeile wird vorher gemessen. Zeilen an fester
  Stelle setzen `OHNE_SEITENWECHSEL`, damit pdfkit dort keine eigene Seite beginnt.
- **Gleiche Gruppe, gleicher Schlüssel:** Die Sortierung trennt nach dem Farbenschlag auch nach der Bezeichnung im Katalog
  (`FolgeEintrag.bezeichnung`, mit Zusatz AOC, Neuzüchtung), damit jede Überschrift ihre Tiere zusammen hat.
- **Umbruch:** an Leerzeichen; Wörter mit Bindestrich bleiben ganz, wenn sie in die Zeile passen, sonst nach dem
  Bindestrich, erst zuletzt mitten im Wort. Die Farbenschlag-Überschrift bricht in voller Größe um.
- **Bestehende Schauen:** Nummern ändern sich erst beim nächsten Vergeben; festgeschriebene Nummern nie. Ohne eigene Liste
  folgen Unternummern von Nachmeldungen der neuen Vorgabe, auch in einer vor 1.25 festgeschriebenen Schau.
