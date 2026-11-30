/**
 * Kleinere Grundplatten je Käfigart (Entscheidung 039): Passt am Ende eines Reihenstücks keine ganze Platte mehr, steht
 * dort die längste kleinere, die noch passt – statt den Rest leer zu lassen. Ohne Angabe bleibt alles wie bisher.
 */
import { describe, expect, test } from "bun:test";
import { festGeometrie, festschreiben, HALLE_STANDARD, halleNormal, halleSchluessel, kleinePlattenFuer, planeHalle, plattenText, type Halle, type PlanTier } from "./hallenplan";

const masse = { huehner: { breite: 70, tiefe: 70, hoehe: 70 } };
// Reihe R1 ist 5 m lang: zwei Hühnerplatten zu 2,10 m, 80 cm Rest.
const halle: Halle = { ...HALLE_STANDARD, richtung: "laengs", breite: 500, laenge: 650, wandreihen: false, hauptgang: { breite: 0, lage: "keiner" }, flaechen: [], restPlaetze: "frei" };
const tiere = (n: number): PlanTier[] => Array.from({ length: n }, (_, i) => ({ id: i + 1, typ: "huehner", nr: String(i + 1), rasse: "Wyandotten", sparte: "Hühner", preisrichterId: null }));
const platten = (h: Halle, n: number) => planeHalle(h, tiere(n), masse).reihen.map((r) => r.platten.map((p) => [p.y, p.laenge, p.plaetze, p.belegt]));

describe("Kleinere Grundplatten", () => {
  test("Vorgabe ohne Angabe: Rest am Reihenende bleibt frei, Schlüssel der Halle unverändert", () => {
    expect(platten(halle, 9)).toEqual([[[0, 210, 3, 3], [210, 210, 3, 3]], [[0, 210, 3, 3]]]);
    expect(halleSchluessel({ ...halle, kleinePlatten: {} })).toBe(halleSchluessel(halle));
    expect(halleSchluessel({ ...halle, kleinePlatten: { huehner: [] } })).toBe(halleSchluessel(halle));
    expect(halleNormal({ ...halle, kleinePlatten: { huehner: [] } }).kleinePlatten).toBeUndefined();
  });

  test("Liste je Käfigart: längste zuerst, nur kürzer als die Hauptplatte und mit mindestens einem Käfig", () => {
    const h = { ...halle, kleinePlatten: { huehner: [70, 300, 140, 60, 140] } };
    expect(kleinePlattenFuer("huehner", masse.huehner, h)).toEqual([
      { laenge: 140, n: 2 },
      { laenge: 70, n: 1 },
    ]);
    expect(kleinePlattenFuer("tauben", { breite: 40, tiefe: 40 }, h)).toEqual([]);
  });

  test("Reihenende: die längste kleinere Platte, die noch passt – nur am echten Ende, nicht zum Ausgleichen", () => {
    const h = { ...halle, kleinePlatten: { huehner: [140, 70] } };
    const ohnePlatz = (x: Halle, n: number) => planeHalle(x, tiere(n), masse).nichtPlatziert.length;
    // Knapp: ohne kleine Platten finden 13 bzw. 14 Hühner nicht alle Platz, mit ihnen schon (70 cm in den 80 cm Rest,
    // 140 passt nicht mehr).
    expect([ohnePlatz(halle, 13), ohnePlatz(h, 13), ohnePlatz(halle, 14), ohnePlatz(h, 14)]).toEqual([1, 0, 2, 0]);
    expect(platten(h, 14)).toEqual([
      [[0, 210, 3, 3], [210, 210, 3, 3], [420, 70, 1, 1]],
      [[0, 210, 3, 3], [210, 210, 3, 3], [420, 70, 1, 1]],
    ]);
    // Genug Platz: die Reihen werden mit ganzen Platten ausgeglichen, keine kleine mitten in den Plan.
    expect(platten(h, 9)).toEqual(platten(halle, 9));
  });

  test("Gehört zur Geometrie des festen Plans", () => {
    const h = { ...halle, kleinePlatten: { huehner: [70] } };
    expect(festGeometrie(h, masse)).not.toBe(festGeometrie(halle, masse));
    const fest = festschreiben(h, planeHalle(h, tiere(9), masse), masse, "2026-11-29");
    expect(planeHalle(halle, tiere(9), masse, fest).warnungen).toContain("Maße nach dem Festschreiben geändert.");
  });

  test("Nie mehr Käfige auf einer Platte als ihre Plätze – auch bei „Käfige je Platte“ unter dem, was hineinpasst", () => {
    const voll = (h: Halle, n: number, typ: "huehner" | "tauben", m: object) =>
      planeHalle(h, tiere(n).map((t) => ({ ...t, typ })), m).reihen.flatMap((r) => r.platten).every((p) => p.belegt <= p.plaetze);
    // Kleine Platte 2,40 m bei 2,50-m-Hauptplatte: trägt so viele Käfige, wie darauf passen (3), nie mehr als ihre Plätze.
    const lang = { ...halle, laenge: 890, plattenMass: { huehner: { laenge: 250, tiefe: 70 } }, kleinePlatten: { huehner: [240] } };
    expect(voll(lang, 17, "huehner", masse)).toBe(true);
    expect(kleinePlattenFuer("huehner", masse.huehner, lang)).toEqual([{ laenge: 240, n: 3 }]);
    expect(kleinePlattenFuer("huehner", masse.huehner, { ...lang, jePlatte: { huehner: 2 } })).toEqual([{ laenge: 240, n: 2 }]);
    // Ältere Schwäche: 4 Taubenkäfige je 2-m-Platte, obwohl 5 hineinpassen.
    const tauben = { tauben: { breite: 40, tiefe: 40, hoehe: 40 } };
    expect(voll({ ...halle, plattenMass: { tauben: { laenge: 200, tiefe: 40 } }, jePlatte: { tauben: 4 } }, 9, "tauben", tauben)).toBe(true);
  });

  test("Gleiche Längen in anderer Schreibweise ändern Schlüssel und festen Plan nicht", () => {
    const a = { ...halle, kleinePlatten: { huehner: [140, 70] } };
    const b = { ...halle, kleinePlatten: { huehner: [70, 140, 70] } };
    expect(halleSchluessel(b)).toBe(halleSchluessel(a));
    expect(festGeometrie(b, masse)).toBe(festGeometrie(a, masse));
  });

  test("Aufbauliste: kleinere Platten mit ihrer Länge, sonst nur die Zahl", () => {
    expect(plattenText([{ laenge: 210 }, { laenge: 200 }])).toBe("2");
    expect(plattenText([{ laenge: 210 }, { laenge: 70, klein: true }, { laenge: 210 }, { laenge: 140, klein: true }, { laenge: 70, klein: true }])).toBe("2 + 1 × 1,40 m + 2 × 0,70 m");
    expect(plattenText([])).toBe("0");
    const h = { ...halle, kleinePlatten: { huehner: [70] } };
    expect(planeHalle(h, tiere(14), masse).reihen.map((r) => plattenText(r.platten))).toEqual(["2 + 1 × 0,70 m", "2 + 1 × 0,70 m"]);
  });

  test("Mischen auf den Rest einer Platte: „Käfige je Platte“ gilt für alle Käfige darauf", () => {
    // Hühnerplatte 2,10 m mit „2 je Platte“: ein Huhn, dann Tauben auf dem Rest – höchstens 2 Käfige auf der Platte.
    const m = { ...masse, tauben: { breite: 40, tiefe: 40, hoehe: 40 } };
    const h: Halle = { ...halle, restPlaetze: undefined, plattenMass: { huehner: { laenge: 210, tiefe: 70 } }, jePlatte: { huehner: 2 } };
    const t: PlanTier[] = [{ ...tiere(1)[0]! }, ...tiere(4).map((x, i) => ({ ...x, id: 10 + i, nr: String(10 + i), typ: "tauben" as const, sparte: "Tauben" }))];
    const p = planeHalle(h, t, m);
    const erste = p.reihen.flatMap((r) => r.platten)[0]!;
    expect(erste).toMatchObject({ typ: "huehner", gemischt: true, plaetze: 2, belegt: 2 });
    expect(p.nichtPlatziert).toEqual([]);
    // Ohne „Käfige je Platte“ füllt die nächste Art den Rest, soweit er reicht (wie bisher).
    const ohne = planeHalle({ ...h, jePlatte: {} }, t, m).reihen.flatMap((r) => r.platten)[0]!;
    expect(ohne).toMatchObject({ gemischt: true, belegt: 4 });
  });
});
