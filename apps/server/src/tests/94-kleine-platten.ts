/** Kleinere Grundplatten je Käfigart (Entscheidung 039): speichern, bleiben beim Speichern der Halle, Protokoll, im Plan. */
import { describe, expect, test } from "bun:test";
import { adminKontext, m } from "./kontext";

describe("Kleinere Grundplatten", () => {
  const al = () => m.appRouter.createCaller(adminKontext);
  const helfer = () => m.appRouter.createCaller({ ...adminKontext, benutzer: { ...adminKontext.benutzer!, rolle: "mitarbeiter" } });

  test("unter „Käfige“ speichern, beim Speichern der Halle erhalten, im Protokoll; nur Administratoren", async () => {
    const { id } = await al().schau.anlegen({ name: "Kleine Platten", ort: "Halle" });
    const halle = { breite: 500, laenge: 650, gang: 150, richtung: "laengs" as const, wandreihen: false, quergang: true, wandBuendig: true, hauptgang: { breite: 0, lage: "keiner" as const }, platte: { laenge: 210, tiefe: 70 }, jePlatte: {}, objekte: [], reihenVersatz: [], spartenStart: [], flaechen: [], restPlaetze: "frei" as const };
    await al().katalog.halleSetzen({ schauId: id, halle });
    const b = await al().katalog.kaefigbedarf({ schauId: id });
    expect(b.kleinePlatten).toEqual({});
    const platten = { schauId: id, platte: b.platte, jePlatte: {}, plattenMass: {} };
    await expect(helfer().katalog.plattenSetzen({ ...platten, kleinePlatten: { huehner: [70] } })).rejects.toThrow("Administratoren");
    await expect(al().katalog.plattenSetzen({ ...platten, kleinePlatten: { huehner: [10] } })).rejects.toThrow();
    await expect(al().katalog.plattenSetzen({ ...platten, kleinePlatten: { "eigen-7": [70] } })).rejects.toThrow("gibt es in der Schau nicht");

    await al().katalog.plattenSetzen({ ...platten, kleinePlatten: { huehner: [140, 70], tauben: [] } });
    expect((await al().katalog.kaefigbedarf({ schauId: id })).kleinePlatten).toEqual({ huehner: [140, 70] });
    // Der Editor schickt die Halle ohne kleinere Platten: sie bleiben.
    await al().katalog.halleSetzen({ schauId: id, halle: { ...halle, gang: 160 } });
    expect((await al().schau.get({ id })).halle?.kleinePlatten).toEqual({ huehner: [140, 70] });
    // Ohne Angabe beim Speichern der Grundplatten bleiben sie ebenso; leere Listen heißen „keine“.
    await al().katalog.plattenSetzen(platten);
    expect((await al().schau.get({ id })).halle?.kleinePlatten).toEqual({ huehner: [140, 70] });
    await al().katalog.plattenSetzen({ ...platten, kleinePlatten: { huehner: [] } });
    expect((await al().schau.get({ id })).halle?.kleinePlatten).toBeUndefined();

    const log = (await m.db.select().from(m.schema.aenderung).where(m.eq(m.schema.aenderung.schauId, id))).filter((x) => x.aktion === "Grundplatten");
    expect(log.map((x) => (x.neu as { kleinePlatten: unknown }).kleinePlatten)).toEqual([{ huehner: [140, 70] }, {}]);
  });
});
