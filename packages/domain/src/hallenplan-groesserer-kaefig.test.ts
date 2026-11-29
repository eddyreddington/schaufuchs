/**
 * Ein Tier darf in den passenden oder einen größeren Käfig (Rückmeldung 29.11.2026): beim Versetzen im festen Plan, auch
 * beim Tauschen und in Käfigblöcken. Größer heißt: Breite, Tiefe und Höhe jeweils mindestens so groß.
 */
import { describe, expect, test } from "bun:test";
import { festschreiben, HALLE_STANDARD, planeHalle, type FesterPlan, type Halle, type Hallenplan, type PlanTier } from "./hallenplan";
import { hallenSzene } from "./hallenplan-3d";
import { planPlaetze } from "./hallenplan-folge";
import { belegungImPlan, platzImPlan, tierVersetzen, type KaefigPlatz } from "./hallenplan-versetzen";
import { kaefigPasst, type KaefigTyp } from "./kaefige";

const masse = { huehner: { breite: 70, tiefe: 70, hoehe: 70 }, zwerghuehner: { breite: 50, tiefe: 50, hoehe: 50 }, tauben: { breite: 40, tiefe: 40, hoehe: 40 } };
const tier = (id: number, typ: KaefigTyp, sparte = "Hühner"): PlanTier => ({ id, typ, nr: String(id), rasse: "R", sparte, preisrichterId: null });
const viele = (n: number, typ: KaefigTyp, ab: number, sparte?: string) => Array.from({ length: n }, (_, i) => tier(ab + i, typ, sparte));
// Längs, 10 × 20 m, ohne Mischen: fünf Hühner auf zwei Platten (ein Hühnerplatz frei), sieben Tauben (drei Plätze frei).
const halle: Halle = { ...HALLE_STANDARD, richtung: "laengs", breite: 1000, laenge: 2000, wandreihen: false, wandBuendig: false, hauptgang: { breite: 0, lage: "keiner" }, flaechen: [], restPlaetze: "frei" };
const tiere = [...viele(5, "huehner", 1), ...viele(7, "tauben", 10, "Tauben")];
const aufbau = () => {
  const fest = festschreiben(halle, planeHalle(halle, tiere, masse), masse, "2026-11-29T10:00:00.000Z");
  return { fest, plan: planeHalle(halle, tiere, masse, fest) };
};
const versetzen = (fest: FesterPlan, plan: Hallenplan, id: number, ziel: KaefigPlatz) => tierVersetzen(fest, plan, tiere, id, ziel, masse);
const freierPlatz = (p: Hallenplan, typ: KaefigTyp): KaefigPlatz => {
  for (const r of p.reihen) {
    const f = (r.freiePlaetze ?? []).find((x) => x.typ === typ && !x.angebaut);
    if (f) return { art: "reihe", reihe: r.nr, x: f.x, y: f.y, ...(f.etage ? { etage: f.etage } : {}) };
  }
  throw new Error("kein freier Platz");
};

describe("Tier in einen größeren Käfig", () => {
  test("passt: gleiche Art oder in allen drei Maßen mindestens so groß; Volieren nur in Volieren", () => {
    expect(kaefigPasst("tauben", "tauben", masse)).toBe(true);
    expect(kaefigPasst("tauben", "huehner", masse)).toBe(true);
    expect(kaefigPasst("huehner", "tauben", masse)).toBe(false);
    // Breiter, aber niedriger: passt nicht.
    expect(kaefigPasst("tauben", "zwerghuehner", { ...masse, zwerghuehner: { breite: 50, tiefe: 50, hoehe: 35 } })).toBe(false);
    expect(kaefigPasst("tauben", "voliere", { ...masse, voliere: { breite: 200, tiefe: 100, hoehe: 180 } })).toBe(false);
    expect(kaefigPasst("stamm", "huehner", masse)).toBe(false); // Stammkäfig ohne Maß: nicht vergleichbar
  });

  test("freier größerer Käfig: Taube in den freien Hühnerkäfig – bleibt dort, auch nach dem nächsten Rechnen und Versetzen", () => {
    const { fest, plan } = aufbau();
    const ziel = freierPlatz(plan, "huehner");
    const alt = platzImPlan(plan, 10)!;
    const e = versetzen(fest, plan, 10, ziel);
    if (!e.ok) throw new Error(e.fehler);
    const neu = planeHalle(halle, tiere, masse, JSON.parse(JSON.stringify(e.fest)));
    expect(platzImPlan(neu, 10)).toEqual(ziel);
    expect(belegungImPlan(neu, ziel)).toEqual({ typ: "huehner", tierId: 10, tierTyp: "tauben" });
    expect(belegungImPlan(neu, alt)).toEqual({ typ: "tauben", tierId: null });
    expect(neu.nichtPlatziert).toEqual([]);
    // Ein weiteres Tier versetzen: die Taube bleibt im Hühnerkäfig.
    const zwei = versetzen(e.fest, neu, 11, alt);
    if (!zwei.ok) throw new Error(zwei.fehler);
    expect(platzImPlan(planeHalle(halle, tiere, masse, zwei.fest), 10)).toEqual(ziel);
  });

  test("in einen kleineren Käfig nicht; Tauschen nur, wenn auch das andere Tier in den frei werdenden Käfig passt", () => {
    const { fest, plan } = aufbau();
    expect(versetzen(fest, plan, 1, freierPlatz(plan, "tauben"))).toEqual({ ok: false, fehler: "Der Käfig ist zu klein für dieses Tier." });
    // Taube auf einen belegten Hühnerkäfig: das Huhn passte nicht in den Taubenkäfig.
    expect(versetzen(fest, plan, 10, platzImPlan(plan, 1)!)).toEqual({ ok: false, fehler: "Tauschen geht nicht: Das andere Tier passt nicht in den bisherigen Käfig." });
    // Steht die Taube schon im Hühnerkäfig, tauscht sie mit einem Huhn – beide passen.
    const e = versetzen(fest, plan, 10, freierPlatz(plan, "huehner"));
    if (!e.ok) throw new Error(e.fehler);
    const neu = planeHalle(halle, tiere, masse, e.fest);
    const huhn = platzImPlan(neu, 1)!, taube = platzImPlan(neu, 10)!;
    const t = versetzen(e.fest, neu, 1, taube);
    if (!t.ok) throw new Error(t.fehler);
    const danach = planeHalle(halle, tiere, masse, t.fest);
    expect([platzImPlan(danach, 1), platzImPlan(danach, 10)]).toEqual([taube, huhn]);
  });

  test("Käfigblock: Taube in einen Block mit Hühnerkäfigen", () => {
    const mitBlock: Halle = { ...halle, objekte: [{ id: "b1", art: "kaefigblock", typ: "huehner", x: 600, y: 1500, drehung: 0 }] };
    const fest = festschreiben(mitBlock, planeHalle(mitBlock, tiere, masse), masse, "2026-11-29T10:00:00.000Z");
    const plan = planeHalle(mitBlock, tiere, masse, fest);
    const e = tierVersetzen(fest, plan, tiere, 12, { art: "block", objektId: "b1", i: 0 }, masse);
    if (!e.ok) throw new Error(e.fehler);
    const neu = planeHalle(mitBlock, tiere, masse, e.fest);
    expect(platzImPlan(neu, 12)).toEqual({ art: "block", objektId: "b1", i: 0 });
    expect(belegungImPlan(neu, { art: "block", objektId: "b1", i: 0 })).toEqual({ typ: "huehner", tierId: 12, tierTyp: "tauben" });
  });

  test("Im größeren Käfig zählt der Platz: 3D-Höhe, Plätze der Planfolge", () => {
    const { fest, plan } = aufbau();
    const e = versetzen(fest, plan, 10, freierPlatz(plan, "huehner"));
    if (!e.ok) throw new Error(e.fehler);
    const neu = planeHalle(halle, tiere, masse, e.fest);
    const k = hallenSzene(halle, neu, masse).kaefige.find((x) => x.tier?.nr === "10")!;
    expect(k.q.h).toBe(70);
    expect(planPlaetze(neu, "laengs").find((p) => p.tierId === 10)?.typ).toBe("huehner");
  });
});
