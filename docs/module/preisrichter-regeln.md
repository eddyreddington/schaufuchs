# Modul Preisrichter – Regeln der Preisrichter

Was für Zulassung, Einteilung, Drucke und gleichzeitiges Arbeiten immer gilt. Überblick und Dateien: [Modul Preisrichter](preisrichter.md).


- Sparten leer = alle Sparten; Gruppen leer = keine Einschränkung über Gruppen. Eine Rasse ohne Gruppe wird nicht über
  Gruppen geprüft. Ein Farbenschlag zählt mit der Gruppe seiner Rasse.
- Fremde Sparte oder fremde Gruppe: Einteilung nach Rassen und nach Nummern lehnen ab und nennen Preisrichter, Sparte bzw.
  Gruppe und Rasse bzw. Nummern; die Vorschläge teilen solche Tiere nicht zu („Kein Preisrichter für: Gruppe …“).
- Jugend in der Einteilung (`schau.einteilung_jugend_separat`, Vorgabe „mit der Rasse“): Bei „separat“ ist die Jugend je
  Rasse eine eigene Einheit (Zeile „Jugend: Rasse“, Regel mit `jugend: true`, auch je Farbenschlag), im Vorschlag eigene
  Einheit, in der Folge wie im Katalog (Jugendblock am Ende oder hinter ihrer Rasse).
- Jugendregeln: Regeln ohne Merkmal gelten für Senioren und Jugend; ein Jugendtier geht erst nach den Jugendregeln, dann
  wie die Senioren. Bei „mit der Rasse“ gelten Jugendregeln nicht und bleiben gespeichert: `zuteilungSetzen` ersetzt dann
  nur die Regeln ohne Merkmal (Jugendregeln in der Eingabe zählen nicht, die Einstellung gilt unter der Sperre).
- Jugend umschalten: mit Protokoll (Tabelle `schau`), unter der Einteilungssperre, mit Neuberechnung der Bereiche
  (`ohne`, `abweichend` wie beim Speichern) und Rückfrage bei bewerteten Tieren; aus der Vorlage übernommen.
- Gruppen werden einheitlich gespeichert (ohne Leerzeichen, groß, höchstens 10 Zeichen aus Buchstaben und Ziffern).
- Obmann-Zuordnung: nur ein Obmann derselben Schau, nicht er selbst. Verliert ein Obmann den Haken, werden die ihm
  zugeordneten Preisrichter gelöst, ebenso beim Löschen (je mit Protokoll; `loeschePreisrichter()`). Die Prüfung liest die
  Preisrichter der Schau gesperrt (`for update`), damit eine gleichzeitige Änderung des Hakens nicht übersehen wird. Die Bestätigung der Noten
  (`bewertung.obmannBestaetigen`) ist davon unabhängig.
- Zusage `offen` | `zugesagt` | `abgesagt` (Vorgabe offen), dazu „zugesagt für“ und Vorbehalt als freier Text. Aus der
  Vorlage: Zusage wieder `offen`, „zugesagt für“ und Vorbehalt leer; Sparten, Gruppen und Obmann bleiben.
- Jede Änderung am Preisrichter mit `protokolliere()` (Tabelle `preisrichter`, alter und neuer Wert; Anlegen, Ändern,
  Löschen); Kontaktdaten und Vorbehalt nur als „geändert“ vermerkt (`geaendertOhneWert`), ohne Werte (das Protokoll lässt
  sich nicht löschen). Gruppen im Verzeichnis: Tabelle `stammdaten_version`.
- Datenschutz: Auskunft (`ladeAuskunftPerson`) mit Sparten, Gruppen, Obmann, Zusage, Zeitraum und Vorbehalt; die Bereinigung
  leert Kontakt, PIN, „zugesagt für“ und Vorbehalt 30 Tage nach dem Abschluss, die Anschrift nach 3 Jahren.
- Preisrichterverpflichtung: Brief nach der Briefvorlage des Vereins ([ADR 012](../entscheidungen/012-briefvorlage.md)),
  alle Preisrichter (nach Namen, je Brief ab neuer Seite) oder einer; Abschnitt zum Abtrennen mit Name, Zusage/Absage,
  Gruppen zum Ankreuzen (die im Verzeichnis der Schau vorkommenden, sonst A–M, Z1–Z3), Vorbehalt, Datum, Unterschrift.
- Verpflichtung, Texte: Betreff und Text aus der Briefvorlage (Teil `verpflichtung`, Platzhalter wie in den anderen Texten,
  dazu `{Bewertungstag}` und `{Rückmeldung}`); je Feld leer der feste Betreff bzw. Text (`verpflichtungBrief()`), der Ort,
  Bewertungstag und „Rückmeldung bis“ nur nennt, wenn sie feststehen.
- Verpflichtung, Rückmeldung: „Rückmeldung der Preisrichter bis“ (`schau.preisrichterRueckmeldungBis`, Reiter „Termine“,
  nicht nach dem Bewertungstag, kommt nicht aus der Vorlage) steht im Brief, im Informationsblock und im Abschnitt. Wer
  die Rückmeldung bekommt, trägt Zusage, Gruppen und Vorbehalt von Hand beim Preisrichter ein.
- Bewertungsliste: zwei Listen nebeneinander je A4-Seite, laufend; Zwischenkopf je Rasse und Farbenschlag (läuft eine
  Rasse in die nächste Spalte, dort als „(Forts.)“), kein Kopf allein am Spaltenende; Spalten Nr., Klasse, Note, Pkt.,
  Preis; Obmann im Kopf (der zugeordnete, sonst leer); Seitenzählung; keine Ausstellernamen ([ADR 005](../entscheidungen/005-anonyme-bewertung.md)).
- Gleichzeitiges Arbeiten bei Bewertung und Preisen ([ADR 033](../entscheidungen/033-gleichzeitiges-arbeiten.md)), Sperrfolge
  Kasse → Einteilung → Schau → Tier → `protokolliere()` zuletzt (die Protokoll-Kette ist eine Zeilensperre für die ganze
  Installation; nach dem ersten `protokolliere()` keine weitere Sperre anfordern).
- Noten gleichzeitig: Jede Note (`ladeZumAendern`) hält die Einteilungssperre geteilt (`sperreEinteilungGeteilt`) und liest
  die Schau `for share`; das Tablet prüft die Zuteilung unter der Sperre neu („Tier ist Ihnen nicht zugeteilt.“).
- Preise gleichzeitig: `vergebePreis` (und `entfernePreis` vom Tablet) nehmen nach der Kasse die Einteilung geteilt,
  `vergebePreis` dazu die Tierzeile – Zuständigkeit, Kontingent und Note gelten bis zum Eintragen. `preise.freigeben` läuft
  ganz in einer Transaktion unter Kassensperre und Schau `for no key update`; steht die Freigabe schon so (zweiter Tab),
  schreibt sie nichts. `schau.notenskalaSetzen` prüft die Freigabe an der gesperrten Schau.
- Nummern und Status gleichzeitig: `katalog.nummernNachPlan` nimmt die Einteilungssperre vor der Schau. Statuswechsel einer
  nummerierten Meldung (`meldung.statusSetzen`, `pruefeBezahlt`) nehmen die Einteilungssperre vor Statuszeile und Protokoll
  (`sperreEinteilungFuerMeldung`), dann folgt `einteilungNachStatus`.
- Keine erfundene Zuordnung Rasse → Gruppe im Repo; Tests nutzen erkennbar erfundene Gruppen (X1, X2); erlaubt ist nur die Liste der Bezeichnungen A–M, Z1–Z3 als Vorgabe zum Ankreuzen – [ADR 027](../entscheidungen/027-bdrg-daten-nutzung.md).
