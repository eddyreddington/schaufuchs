/** Eigene Käfigarten (Entscheidung 038): anlegen, ändern, wählen, im Plan, entfernen, Übernahme in die nächste Schau. */
import { describe, expect, test } from "bun:test";
import { adminKontext, m } from "./kontext";

describe("Eigene Käfigarten", () => {
  const al = () => m.appRouter.createCaller(adminKontext);
  const helfer = () => m.appRouter.createCaller({ ...adminKontext, benutzer: { ...adminKontext.benutzer!, rolle: "mitarbeiter" } });
  const mass = { breite: 50, tiefe: 50, hoehe: 60 };

  test("anlegen und ändern nur durch Administratoren; Name eindeutig; zählt im Bedarf; Maß bleibt mit Namen; Protokoll", async () => {
    const { id } = await al().schau.anlegen({ name: "Eigene Käfige", ort: "Halle" });
    await expect(helfer().katalog.kaefigartAnlegen({ schauId: id, name: "Großtaubenkäfig", mass })).rejects.toThrow("Administratoren");
    // Steuer- und Richtungszeichen fallen weg (sonst scheiterte jsonb bzw. verdrehten sie die Drucke).
    const { typ } = await al().katalog.kaefigartAnlegen({ schauId: id, name: "Großtauben\u0000käfig\u202e", mehrzahl: "Großtaubenkäfige", fuer: "Römer\nMontauban", mass });
    expect(typ).toMatch(/^eigen-[0-9a-f]{10}$/);
    expect((await al().schau.get({ id })).kaefigMasse[typ]).toMatchObject({ name: "Großtauben käfig", fuer: "Römer Montauban" });
    await al().katalog.kaefigartAendern({ schauId: id, typ, name: "Großtaubenkäfig", mehrzahl: "Großtaubenkäfige", fuer: "Römer", mass });
    await expect(al().katalog.kaefigartAnlegen({ schauId: id, name: "\u0007", mass })).rejects.toThrow();
    // Einzelnes Surrogat (kaputtes UTF-16) fällt weg statt Fehler 500 aus jsonb.
    const { typ: kaputt } = await al().katalog.kaefigartAnlegen({ schauId: id, name: "Kükenkäfig\ud800", mass });
    expect((await al().schau.get({ id })).kaefigMasse[kaputt]?.name).toBe("Kükenkäfig");
    await al().katalog.kaefigartEntfernen({ schauId: id, typ: kaputt });
    await expect(al().katalog.kaefigartAnlegen({ schauId: id, name: "großtaubenkäfig", mass })).rejects.toThrow("gibt es schon");
    await expect(al().katalog.kaefigartAnlegen({ schauId: id, name: "Taubenkäfig", mass })).rejects.toThrow("gibt es schon");

    const bedarf = await al().katalog.kaefigbedarf({ schauId: id });
    expect(bedarf.typen.map((t) => t.typ)).toEqual(["grosskaefig", "huehner", "zwerghuehner", "tauben", "stamm", "voliere", typ]);
    expect(bedarf.typen.at(-1)).toMatchObject({ eigen: true, label: "Großtaubenkäfig 50 × 50 × 60 cm", gemeldet: 0 });

    await al().katalog.kaefigartAendern({ schauId: id, typ, name: "Römerkäfig", mehrzahl: "", fuer: "", mass: { ...mass, hoehe: 70 } });
    await al().katalog.kaefigMassSetzen({ schauId: id, typ, mass: { breite: 55, tiefe: 50, hoehe: 70 } });
    expect((await al().schau.get({ id })).kaefigMasse[typ]).toEqual({ breite: 55, tiefe: 50, hoehe: 70, name: "Römerkäfig" });
    await expect(al().katalog.kaefigMassSetzen({ schauId: id, typ, mass: null })).rejects.toThrow("braucht ein Maß");
    // Feste Arten lassen sich so nicht umbenennen; unbekannte eigene nicht setzen.
    await expect(al().katalog.kaefigartAendern({ schauId: id, typ: "tauben" as never, name: "X", mass })).rejects.toThrow();
    await expect(al().katalog.kaefigMassSetzen({ schauId: id, typ: "eigen-9", mass })).rejects.toThrow("gibt es in der Schau nicht");

    const prot = await m.db.select().from(m.schema.aenderung).where(m.eq(m.schema.aenderung.schauId, id));
    expect(prot.map((p) => p.aktion).filter((a) => a.startsWith("Käfigart"))).toEqual(["Käfigart angelegt", "Käfigart geändert", "Käfigart angelegt", "Käfigart entfernt", "Käfigart geändert"]);
  });

  test("je Rasse und je Tier wählbar, im Hallenplan mit eigener Platte; entfernen erst, wenn nichts mehr darauf verweist; nächste Schau übernimmt sie", async () => {
    const { id } = await al().schau.anlegen({ name: "Eigene Käfige Plan", ort: "Halle" });
    const s = await al().schau.get({ id });
    const [wy] = await al().stammdaten.suche({ versionId: s.stammdatenVersionId!, q: "Wyandotten" });
    const pos = (geschlecht: string) => ({ farbenschlagId: wy!.id, freitext: "", art: "einzeltier" as const, geschlecht, alter: "jung" as const, istAoc: false, istNeuzuechtung: false, eigeneZucht: true, verkaufspreisCent: null });
    const r = await al().meldung.speichern({
      schauId: id,
      aussteller: { vorname: "Eigen", nachname: "Kaefigart", strasse: "", plz: "", ort: "", telefon: "", email: "", verein: "", kreisverband: "", registriernummer: "", geburtsdatum: null, istPreisrichter: false, iban: "", kontoinhaber: "" },
      eingang: "papier", istJugend: false, bemerkung: "", zustimmung: true,
      positionen: [pos("1,0"), pos("0,1")],
    });
    await al().meldung.statusSetzen({ id: r.meldungId, status: "bestaetigt" });
    const { typ } = await al().katalog.kaefigartAnlegen({ schauId: id, name: "Wyandottenkäfig", mass: { breite: 80, tiefe: 70, hoehe: 80 } });

    // Regel je Rasse auf die eigene Art; unbekannte eigene Art abgelehnt.
    const rasse = (await al().katalog.kaefigbedarf({ schauId: id })).rassen[0]!.rasse;
    await expect(al().katalog.kaefigRegelSetzen({ schauId: id, rasse, typ: "eigen-7" })).rejects.toThrow("gibt es in der Schau nicht");
    await al().katalog.kaefigRegelSetzen({ schauId: id, rasse, typ });
    expect((await al().katalog.kaefigbedarf({ schauId: id })).typen.find((t) => t.typ === typ)!.bestaetigt).toBe(2);
    await expect(al().katalog.kaefigartEntfernen({ schauId: id, typ })).rejects.toThrow("Käfiggröße je Rasse");
    await al().katalog.kaefigRegelSetzen({ schauId: id, rasse, typ: null });

    // Je Tier gewählt (Helfer bei der Einlieferung).
    const tier = (await helfer().halle.suche({ schauId: id, q: "Kaefigart" }))[0]!.tiere[0]!;
    await expect(helfer().halle.kaefigSetzen({ schauId: id, id: tier.id, typ: "eigen-7" })).rejects.toThrow("gibt es in der Schau nicht");
    await helfer().halle.kaefigSetzen({ schauId: id, id: tier.id, typ });
    expect((await helfer().halle.suche({ schauId: id, q: "Kaefigart" }))[0]!.tiere[0]).toMatchObject({ kaefigTyp: typ, kaefigGroesse: "Wyandottenkäfig 80 × 70 × 80 cm" });
    await expect(al().katalog.kaefigartEntfernen({ schauId: id, typ })).rejects.toThrow("Tiere sind in diese Käfigart gesetzt");

    // Hallenplan: eigene Platte und Etagen; der Plan stellt das Tier auf eine Platte dieser Art.
    const halle = { breite: 1000, laenge: 2000, gang: 150, richtung: "laengs" as const, wandreihen: true, quergang: true, wandBuendig: false, hauptgang: { breite: 0, lage: "keiner" as const }, platte: { laenge: 210, tiefe: 70 }, jePlatte: {}, objekte: [], reihenVersatz: [], spartenStart: [], flaechen: [], restPlaetze: "frei" as const };
    await expect(al().katalog.halleSetzen({ schauId: id, halle: { ...halle, etagen: { "eigen-7": 2 } } })).rejects.toThrow("gibt es in der Schau nicht");
    await al().katalog.halleSetzen({ schauId: id, halle });
    // Ein geleertes Feld kommt als undefined an (superjson) und heißt „Vorgabe“ – auch für feste Arten.
    await al().katalog.halleSetzen({ schauId: id, halle: { ...halle, jePlatte: { huehner: undefined } } });
    await expect(al().katalog.plattenSetzen({ schauId: id, platte: halle.platte, jePlatte: {}, plattenMass: {}, etagen: { "eigen-7": 2 } })).rejects.toThrow("gibt es in der Schau nicht");
    await al().katalog.plattenSetzen({ schauId: id, platte: halle.platte, jePlatte: { [typ]: 2 }, plattenMass: { [typ]: { laenge: 160, tiefe: 70 } }, etagen: { [typ]: 2 } });
    const plan = (await al().katalog.hallenplan({ schauId: id })).plan!;
    expect(plan.reihen.flatMap((x) => x.platten).filter((p) => p.typ === typ).map((p) => [p.laenge, p.plaetze])).toEqual([[160, 4]]);

    const { id: entwurf } = await al().hallenentwurf.speichern({ schauId: id, name: "Mit eigener Art" });

    // Nächste Schau übernimmt die Art samt Maß (mit den Käfigmaßen); ohne Verweise lässt sie sich entfernen – ihre Angaben
    // in der Halle fallen mit weg.
    const { id: neu } = await al().schau.anlegen({ name: "Eigene Käfige Folgeschau", ort: "Halle" });
    expect((await al().schau.get({ id: neu })).kaefigMasse[typ]).toEqual({ breite: 80, tiefe: 70, hoehe: 80, name: "Wyandottenkäfig" });
    await helfer().halle.kaefigSetzen({ schauId: id, id: tier.id, typ: null });
    await al().katalog.kaefigartEntfernen({ schauId: id, typ });
    const nachher = await al().schau.get({ id });
    expect(nachher.kaefigMasse[typ]).toBeUndefined();
    expect([nachher.halle?.jePlatte, nachher.halle?.plattenMass, nachher.halle?.etagen].map((x) => Object.keys(x ?? {}))).toEqual([[], [], []]);
    // Zweimal entfernen schadet nicht.
    await al().katalog.kaefigartEntfernen({ schauId: id, typ });
    // Ein Entwurf bringt die entfernte Art nicht zurück; eine neue Art bekommt nie die alte Kennung.
    await expect(al().hallenentwurf.laden({ schauId: id, id: entwurf, bestaetigt: true })).rejects.toThrow("gibt es in der Schau nicht");
    const { typ: neu2 } = await al().katalog.kaefigartAnlegen({ schauId: id, name: "Wyandottenkäfig", mass: { breite: 80, tiefe: 70, hoehe: 80 } });
    expect(neu2).not.toBe(typ);
    const weg = (await m.db.select().from(m.schema.aenderung).where(m.eq(m.schema.aenderung.schauId, id))).find((p) => p.aktion === "Käfigart entfernt");
    expect(weg?.alt).toMatchObject({ jePlatte: 2, plattenMass: { laenge: 160, tiefe: 70 }, etagen: 2 });
  });
});
