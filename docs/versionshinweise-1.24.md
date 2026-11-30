# SchauFUCHS 1.24 – Versionshinweise

## 1.24.3 (30.11.2026)

- **Neu veröffentlicht:** Die Versionen 1.22.0 bis 1.24.2 stehen nicht mehr auf GitHub. Ihr Inhalt steckt vollständig in
  1.24.3. Wer eine dieser Versionen betreibt, aktualisiert mit `sudo schaufuchs update` auf 1.24.3; Daten und
  Einstellungen bleiben, das Datenbankschema ändert sich nicht.

## 1.24.2 (30.11.2026)

- **Käfige je Platte auch auf gemischten Platten:** Ist unter „Käfige“ → „Grundplatten“ eine Zahl „Käfige je Platte“
  eingetragen, trägt eine Platte auch dann nicht mehr Käfige, wenn auf ihrem Rest Käfige der nächsten Art stehen. Ohne
  Eintrag bleibt es wie bisher: Der Rest nimmt so viele Käfige auf, wie hineinpassen.

## 1.24.1 (29.11.2026)

- **Tier in einen größeren Käfig:** Beim Versetzen im Hallenplan darf ein Tier in den passenden oder einen größeren
  Käfig (Breite, Tiefe und Höhe jeweils mindestens so groß), z. B. eine Taube in einen freien Hühnerkäfig oder einen
  Hühner-Käfigblock. Getauscht wird, wenn auch das andere Tier in den bisherigen Käfig passt. Das Tier behält den
  Käfig im festen Plan; Aufbauliste und 3D zeigen den Käfig, in dem es steht. Ein zu kleiner Käfig wird abgelehnt.

## 1.24.0 (29.11.2026)

- **Eigene Käfigarten:** Unter „Käfige“ legt die Ausstellungsleitung mit „Eigene Käfigart anlegen“ weitere Käfigarten
  an, z. B. einen 50er-Käfig für große Tauben neben den 40ern – mit Namen, Mehrzahl, Zweck und Innenmaß. Sie lassen sich
  je Rasse und bei der Einlieferung je Tier wählen, bekommen eigene Grundplatten, Etagen und Käfigblöcke im Hallenplan
  und zählen im Käfigbedarf, in der Blockfolge und auf den Drucken. Die nächste Schau übernimmt sie mit den Käfigmaßen.
  Entfernen geht, sobald kein Tier, keine Rasse und kein Käfigblock mehr darauf steht (Entscheidung 038).
- **Kleinere Grundplatten:** Unter „Käfige“ → „Grundplatten“ lassen sich je Käfigart kürzere Platten aus dem Bestand
  eintragen, z. B. „140, 70“. Passt am Ende einer Reihe keine ganze Platte mehr, stellt der Plan dort die längste
  kleinere, die noch passt, statt den Rest leer zu lassen. Die Aufbauliste nennt sie mit Länge („8 + 1 × 0,70 m“).
  Mitten im Plan stehen weiter ganze Platten (Entscheidung 039).
- **Käfige je Platte:** Ist dort weniger eingetragen, als auf die Platte passen würde, stellt der Plan auch nur so viele
  Käfige darauf. Bisher konnte eine solche Platte einen Käfig mehr tragen, als sie Plätze hatte.

### Update

`sudo schaufuchs update` sichert vorher und holt 1.24.0. Keine Änderung am Datenbankschema. Feste Hallenpläne bleiben
gültig; nur wo „Käfige je Platte“ unter dem lag, was hineinpasst, stellt „Plan neu setzen“ die Käfige jetzt richtig.
Ein automatisch geplanter (nicht festgeschriebener) Plan rechnet dort gleich neu und braucht mehr Platten; werden die
Katalognummern nach dem Plan vergeben, vor dem Vergeben kurz ansehen.
