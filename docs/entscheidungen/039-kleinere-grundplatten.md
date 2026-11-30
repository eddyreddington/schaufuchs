# 039 Kleinere Grundplatten je Käfigart

**Stand:** gilt (29.11.2026)

**Kontext:** Jede Käfigart stand auf einer einzigen Plattengröße (rund 2 m oder `plattenMass`). Am Ende eines Reihenstücks
blieb Platz leer, der kürzer war als eine ganze Platte, obwohl Vereine oft auch kürzere Platten im Bestand haben.

**Entscheidung:**
- **`Halle.kleinePlatten`** nennt je Käfigart bis zu fünf kürzere Plattenlängen in cm, gepflegt unter „Käfige“ →
  „Grundplatten“. Die Tiefe ist die der Hauptplatte. Eine Länge zählt nur, wenn sie kürzer als die Hauptplatte ist und
  mindestens einen Käfig trägt; je Platte stehen so viele Käfige, wie darauf passen (`kleinePlattenFuer`).
- **Nur am echten Ende eines Reihenstücks:** Passt dort keine ganze Platte mehr, stellt der Plan die längste kleinere, die
  noch passt. Beim Ausgleichen der Reihenlängen bleibt es bei ganzen Platten; kleine stehen nie mitten im Plan. Praktisch
  wirken sie also, wenn die Halle knapp wird.
- **Leer heißt nicht da** (`kleinePlattenNormal`, sortiert, ohne Doppelte): Hallen ohne Angabe behalten Schlüssel, Plan
  und festen Plan. Die Angabe gehört zur Geometrie des festen Plans.
- **Plätze:** Auf keiner Platte stehen mehr Käfige, als sie Plätze hat – auch nicht, wenn „Käfige je Platte“ weniger sind,
  als hineinpassten (`spaltenEnde` in `planeImReihensystem`); eingetragen gilt die Zahl auch für Käfige einer anderen Art
  auf dem Rest der Platte (`spaltenMax`). Kleine Platten tragen `klein`; die Aufbauliste nennt sie mit
  Länge („8 + 1 × 0,70 m“, `plattenText`).
- **Speichern:** über `plattenSetzen` (mit Protokoll „Grundplatten“). Halle speichern, Plan neu setzen und
  Stellvorschläge behalten die gespeicherten, wenn die Eingabe sie nicht nennt.
- **Grenzen:** Wie viele Platten jeder Größe der Verein besitzt, prüft der Plan nicht. Nachmeldungen im festen Plan und
  Käfigblöcke stehen weiter auf ganzen Platten.
