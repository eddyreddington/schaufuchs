/**
 * Eigene Käfigarten (Entscheidung 038): stehen mit Name und Maß in den Käfigmaßen der Schau (Schlüssel `eigen-…`), sind
 * je Rasse und je Tier wählbar und verhalten sich im Hallenplan wie Einzelkäfige mit eigener Grundplatte und Etagen.
 */
import { describe, expect, test } from "bun:test";
import { fehlendeKaefige } from "./hallenplan-fehlend";
import { festeTypen, festschreiben, festVeraltet, HALLE_STANDARD, halleNormal, planeHalle, platteFuer, stabilerText, type Halle, type PlanTier } from "./hallenplan";
import {
  EIGENE_KAEFIGARTEN_MAX,
  eigeneKaefigarten,
  istKaefigTyp,
  KAEFIG_TYPEN,
  kaefigAnzahl,
  kaefigartBekannt,
  kaefigBezeichnung,
  kaefigFolgeVoll,
  kaefigMass,
  kaefigMehrzahl,
  kaefigName,
  kaefigNameLang,
  kaefigTyp,
  kaefigTypen,
  neueKaefigartId,
  type KaefigMasse,
} from "./kaefige";

const masse: KaefigMasse = {
  tauben: { breite: 40, tiefe: 40, hoehe: 40 },
  "eigen-1": { breite: 50, tiefe: 50, hoehe: 60, name: "Großtaubenkäfig", mehrzahl: "Großtaubenkäfige", fuer: "Römer, Montauban" },
};

describe("Eigene Käfigarten", () => {
  test("Schlüssel: feste Arten und eigen-…, sonst nichts", () => {
    expect(KAEFIG_TYPEN.every(istKaefigTyp)).toBe(true);
    expect(istKaefigTyp("eigen-1")).toBe(true);
    expect(istKaefigTyp("eigen-a7")).toBe(true);
    for (const x of ["eigen-", "eigen-X", "eigen-1234567890123", "Eigen-1", "huhn", "", "__proto__"]) expect(istKaefigTyp(x)).toBe(false);
  });

  test("Liste: feste zuerst, dann eigene nach Namen; Maß ohne Name ist keine eigene Art", () => {
    const m: KaefigMasse = { ...masse, "eigen-2": { breite: 30, tiefe: 30, hoehe: 30 } };
    expect(eigeneKaefigarten(m)).toEqual(["eigen-1"]);
    expect(eigeneKaefigarten({ ...masse, "eigen-0": { breite: 30, tiefe: 30, hoehe: 30, name: "Agapornidenkäfig" } })).toEqual(["eigen-0", "eigen-1"]);
    expect(kaefigTypen(m)).toEqual([...KAEFIG_TYPEN, "eigen-1"]);
    expect(kaefigTypen(null)).toEqual([...KAEFIG_TYPEN]);
    expect(kaefigartBekannt("eigen-1", m)).toBe(true);
    expect(kaefigartBekannt("eigen-2", m)).toBe(false);
    expect(kaefigartBekannt("huehner", null)).toBe(true);
  });

  test("Neue Kennung: zufällig, gültig, nie eine vergebene", () => {
    expect(neueKaefigartId({})).toMatch(/^eigen-[0-9a-f]{10}$/);
    expect(istKaefigTyp(neueKaefigartId(masse))).toBe(true);
    const folge = ["aaaaaaaaaa", "bbbbbbbbbb"];
    expect(neueKaefigartId({ "eigen-aaaaaaaaaa": masse["eigen-1"]! }, () => folge.shift()!)).toBe("eigen-bbbbbbbbbb");
    expect(EIGENE_KAEFIGARTEN_MAX).toBe(20);
  });

  test("Bezeichnung, Mehrzahl, Name mit Maß und Verwendungszweck", () => {
    expect(kaefigBezeichnung("eigen-1", masse)).toBe("Großtaubenkäfig");
    expect(kaefigBezeichnung("tauben", masse)).toBe("Taubenkäfig");
    expect(kaefigMehrzahl("eigen-1", masse)).toBe("Großtaubenkäfige");
    expect(kaefigMehrzahl("tauben", masse)).toBe("Taubenkäfige");
    // Eigene Arten tragen immer ihren Namen – ihr Maß kann dem einer festen Art gleichen.
    expect(kaefigName("eigen-1", masse)).toBe("Großtaubenkäfig 50 × 50 × 60 cm");
    expect(kaefigName("tauben", masse)).toBe("40 × 40 × 40 cm");
    expect(kaefigNameLang("eigen-1", masse)).toBe("Großtaubenkäfig 50 × 50 × 60 cm – Römer, Montauban");
    expect(kaefigNameLang("eigen-1", { "eigen-1": { ...masse["eigen-1"]!, fuer: "" } })).toBe("Großtaubenkäfig 50 × 50 × 60 cm");
    expect(kaefigAnzahl(3, "eigen-1", masse)).toBe("3 Großtaubenkäfige (50 × 50 × 60 cm)");
    expect(kaefigAnzahl(1, "eigen-1", masse)).toBe("1 Großtaubenkäfig (50 × 50 × 60 cm)");
    // Mehrzahl fehlt: Name bleibt.
    expect(kaefigMehrzahl("eigen-1", { "eigen-1": { breite: 50, tiefe: 50, hoehe: 60, name: "Box" } })).toBe("Box");
  });

  test("Unbekannte (gelöschte) eigene Art: kein Maß, neutrale Bezeichnung statt Absturz", () => {
    expect(kaefigMass("eigen-9", masse)).toBeNull();
    expect(kaefigBezeichnung("eigen-9", masse)).toBe("Käfig");
    expect(kaefigName("eigen-9", masse)).toBe("Käfig");
  });

  test("Wahl und Regel je Rasse dürfen eine eigene Art sein", () => {
    expect(kaefigTyp({ art: "einzeltier", sparte: "Tauben", rasse: "Römer" }, [{ rasse: "Römer", typ: "eigen-1" }])).toBe("eigen-1");
    expect(kaefigTyp({ art: "stamm", sparte: "Hühner", rasse: "Wyandotten", wahl: "eigen-1" })).toBe("eigen-1");
  });

  test("Blockfolge: eigene Arten, die in der Folge fehlen, kommen hinten dazu", () => {
    expect(kaefigFolgeVoll(["voliere", "tauben"], masse)).toEqual(["voliere", "tauben", "eigen-1"]);
    expect(kaefigFolgeVoll(["eigen-1", "tauben", "eigen-7"], masse)).toEqual(["eigen-1", "tauben"]);
  });

  test("Hallenplan: eigene Art bekommt eigene Grundplatten mit ihrem Maß und ihren Etagen", () => {
    const halle: Halle = { ...HALLE_STANDARD, richtung: "laengs", breite: 500, laenge: 2000, wandreihen: false, hauptgang: { breite: 0, lage: "keiner" }, flaechen: [], etagen: { "eigen-1": 2 }, restPlaetze: "frei" };
    expect(platteFuer("eigen-1", masse["eigen-1"]!, halle)).toMatchObject({ n: 4, etagen: 2, plaetze: 8, laenge: 200, tiefe: 50 });
    const tiere: PlanTier[] = Array.from({ length: 10 }, (_, i) => ({ id: i + 1, typ: i < 6 ? "eigen-1" : "tauben", nr: String(i + 1), rasse: "Römer", sparte: "Tauben", preisrichterId: null }));
    const plan = planeHalle(halle, tiere, masse);
    expect(plan.nichtPlatziert).toEqual([]);
    const platten = plan.reihen.flatMap((r) => r.platten);
    expect(platten.filter((p) => p.typ === "eigen-1").map((p) => p.plaetze)).toEqual([8]);
    expect(platten.filter((p) => p.typ === "tauben").map((p) => p.plaetze)).toEqual([5]);
    // Fehlt eine Art im Plan, lässt sie sich als Käfigblock einsetzen.
    expect(fehlendeKaefige([tiere[0]!], masse, halle)[0]).toMatchObject({ typ: "eigen-1", einsetzen: "kaefigblock" });
  });

  test("Fester Plan: andere eigene Arten anlegen, umbenennen, entfernen lässt ihn gültig; Maß einer benutzten macht ihn veraltet", () => {
    const halle: Halle = { ...HALLE_STANDARD, richtung: "laengs", breite: 500, laenge: 2000, wandreihen: false, hauptgang: { breite: 0, lage: "keiner" }, flaechen: [], restPlaetze: "frei" };
    const tiere: PlanTier[] = Array.from({ length: 4 }, (_, i) => ({ id: i + 1, typ: "eigen-1", nr: String(i + 1), rasse: "Römer", sparte: "Tauben", preisrichterId: null }));
    const fest = festschreiben(halle, planeHalle(halle, tiere, masse), masse, "2026-11-29");
    const veraltet = (m: KaefigMasse) => planeHalle(halle, tiere, m, fest).warnungen.includes("Maße nach dem Festschreiben geändert.");
    expect(veraltet(masse)).toBe(false);
    const zweite = { breite: 30, tiefe: 30, hoehe: 30, name: "Wachtelkäfig" };
    expect(veraltet({ ...masse, "eigen-2": zweite })).toBe(false);
    expect(veraltet({ ...masse, "eigen-1": { ...masse["eigen-1"]!, name: "Römerkäfig", fuer: "" } })).toBe(false);
    expect(veraltet({ ...masse, "eigen-1": { ...masse["eigen-1"]!, hoehe: 70 } })).toBe(true);
    // Steht eine eigene Art nur in einem Käfigblock (nicht in den Reihen), zählt ihr Maß über `eigeneMasse`.
    const nurTauben = festschreiben(halle, planeHalle(halle, [{ ...tiere[0]!, typ: "tauben" }], masse), masse, "2026-11-29");
    expect(festeTypen(nurTauben)).toEqual(["tauben"]);
    expect(nurTauben.eigeneMasse).toEqual({ "eigen-1": { breite: 50, tiefe: 50, hoehe: 60 } });
    expect(festVeraltet(nurTauben, halle, masse)).toBe(false);
    expect(festVeraltet(nurTauben, halle, { ...masse, "eigen-1": { ...masse["eigen-1"]!, name: "Neu" } })).toBe(false);
    expect(festVeraltet(nurTauben, halle, { ...masse, "eigen-1": { ...masse["eigen-1"]!, breite: 100 } })).toBe(true);
    // Ohne eigene Arten bleibt der Schlüssel wie vor Entscheidung 038 (feste Pläne aus älteren Versionen gelten weiter).
    const alt = { tauben: masse.tauben! };
    const n = halleNormal(halle);
    const frueher = stabilerText({ breite: n.breite, laenge: n.laenge, umriss: n.umriss, richtung: n.richtung, gang: n.gang, wandreihen: n.wandreihen, wandreiheSeite: n.wandreihen ? n.wandreiheSeite : undefined, wandBuendig: n.wandBuendig, hauptgang: n.hauptgang, platte: n.platte, jePlatte: n.jePlatte, plattenMass: n.plattenMass, etagen: n.etagen, masse: alt });
    expect(festschreiben(halle, planeHalle(halle, [], alt), alt, "x").geometrie).toBe(frueher);
  });
});
