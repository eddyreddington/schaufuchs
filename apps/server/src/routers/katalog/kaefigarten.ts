/**
 * Eigene Käfigarten (Entscheidung 038): anlegen, ändern, entfernen. Sie stehen mit Name und Maß in den Käfigmaßen der
 * Schau unter `eigen-…` und werden mit ihnen in die nächste Schau übernommen.
 */
import { EIGENE_KAEFIGARTEN_MAX, eigeneKaefigarten, istEigeneKaefigart, KAEFIG_TYP_LABEL, KAEFIG_TYPEN, kaefigBezeichnung, neueKaefigartId, type EigenerKaefigTyp, type Halle, type KaefigMasse } from "@schau/domain";
import { and, eq, or } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "../../db/client";
import { katalogeintrag, schau } from "../../db/schema";
import { protokolliere } from "../../services/protokoll";
import { adminProcedure, fehler, ladeSchau, dbId } from "../../trpc";
import { kaefigartenDerHalle } from "./gemeinsam";

const MASS = z.object({ breite: z.number().min(10).max(2000), tiefe: z.number().min(10).max(2000), hoehe: z.number().min(10).max(500) });
/**
 * Text ohne Steuer- und Richtungszeichen: Nullzeichen ließen das Speichern in jsonb scheitern, Zeilenumbrüche und
 * Richtungswechsel verdrehten Plan und Drucke.
 */
const text = (max: number) =>
  z
    .string()
    .max(max * 2)
    // Einzelne Surrogate (kaputtes UTF-16) nähme jsonb ebenso wenig an.
    .transform((x) => x.replace(/[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g, "").replace(/[\u0000-\u001f\u007f-\u009f\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, " ").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max));
const ANGABEN = z.object({
  name: text(40).pipe(z.string().min(1)),
  /** Leer = wie der Name. */
  mehrzahl: text(40).default(""),
  /** Wofür (z. B. „Römer, Montauban“); leer = keine Angabe. */
  fuer: text(100).default(""),
  mass: MASS,
});
const EIGENE = z.custom<EigenerKaefigTyp>((v) => istEigeneKaefigart(v), { message: "Nur eigene Käfigarten lassen sich so ändern." });

/** Eintrag in den Käfigmaßen; leere Mehrzahl und leerer Zweck fallen weg. */
function eintrag(a: z.infer<typeof ANGABEN>) {
  return { ...a.mass, name: a.name, ...(a.mehrzahl ? { mehrzahl: a.mehrzahl } : {}), ...(a.fuer ? { fuer: a.fuer } : {}) };
}

/** Name schon vergeben (eigene Art oder feste Bezeichnung, ohne Groß-/Kleinschreibung)? */
function nameVergeben(name: string, masse: KaefigMasse, ausser?: EigenerKaefigTyp): boolean {
  const n = name.toLocaleLowerCase("de");
  const fest = KAEFIG_TYPEN.some((t) => KAEFIG_TYP_LABEL[t].toLocaleLowerCase("de") === n);
  return fest || eigeneKaefigarten(masse).some((t) => t !== ausser && kaefigBezeichnung(t, masse).toLocaleLowerCase("de") === n);
}

async function sperreMasse(tx: Tx, schauId: number) {
  const [a] = await tx.select({ kaefigMasse: schau.kaefigMasse, kaefigRegeln: schau.kaefigRegeln, kaefigFolge: schau.kaefigFolge, halle: schau.halle, fest: schau.hallenplanFest }).from(schau).where(eq(schau.id, schauId)).for("no key update");
  return a!;
}

/** Wo die Art noch gebraucht wird – dann lässt sie sich nicht entfernen (Tiere, Regeln, Hallenplan); sonst null. */
async function verwendung(tx: Tx, schauId: number, typ: EigenerKaefigTyp, a: Awaited<ReturnType<typeof sperreMasse>>, name: string): Promise<string | null> {
  const [tier] = await tx
    .select({ id: katalogeintrag.id })
    .from(katalogeintrag)
    .where(and(eq(katalogeintrag.schauId, schauId), or(eq(katalogeintrag.kaefigWahl, typ), eq(katalogeintrag.kaefigBlock, typ))))
    .limit(1);
  if (tier) return `„${name}“ lässt sich nicht entfernen: Tiere sind in diese Käfigart gesetzt.`;
  if ((a.kaefigRegeln ?? []).some((r) => r.typ === typ)) return `„${name}“ lässt sich nicht entfernen: Eine Rasse steht auf dieser Käfigart (Käfiggröße je Rasse).`;
  if ((a.halle?.objekte ?? []).some((o) => o.typ === typ)) return `„${name}“ lässt sich nicht entfernen: Im Hallenplan steht ein Käfigblock dieser Art.`;
  if (a.fest?.reihen.some((r) => r.platten.some((p) => p.typ === typ) || r.plaetze.some((p) => p.typ === typ))) return `„${name}“ lässt sich nicht entfernen: Der feste Hallenplan enthält Plätze dieser Art.`;
  return null;
}

/** Halle ohne die Angaben je Käfigart (Platten, Käfige je Platte, Etagen) für die entfernte Art. */
function halleOhne(h: Halle, typ: EigenerKaefigTyp): Halle {
  const ohne = <T extends object | undefined>(x: T): T => (x ? (Object.fromEntries(Object.entries(x).filter(([k]) => k !== typ)) as T) : x);
  return { ...h, jePlatte: ohne(h.jePlatte), plattenMass: ohne(h.plattenMass), kleinePlatten: ohne(h.kleinePlatten), etagen: ohne(h.etagen) };
}

export const katalogKaefigarten = {
  kaefigartAnlegen: adminProcedure.input(ANGABEN.extend({ schauId: dbId })).mutation(async ({ ctx, input }) => {
    const s = await ladeSchau(ctx.benutzer.organisationId, input.schauId);
    return db.transaction(async (tx) => {
      const a = await sperreMasse(tx, s.id);
      const masse = a.kaefigMasse ?? {};
      if (eigeneKaefigarten(masse).length >= EIGENE_KAEFIGARTEN_MAX) throw fehler("BAD_REQUEST", `Höchstens ${EIGENE_KAEFIGARTEN_MAX} eigene Käfigarten je Schau.`);
      if (nameVergeben(input.name, masse)) throw fehler("BAD_REQUEST", `Eine Käfigart „${input.name}“ gibt es schon.`);
      const typ = neueKaefigartId(masse);
      const neu = eintrag(input);
      await tx.update(schau).set({ kaefigMasse: { ...masse, [typ]: neu } }).where(eq(schau.id, s.id));
      await protokolliere(tx, { schauId: s.id, tabelle: "schau", datensatzId: s.id, aktion: "Käfigart angelegt", alt: null, neu: { [typ]: neu }, akteur: ctx });
      return { typ };
    });
  }),

  kaefigartAendern: adminProcedure.input(ANGABEN.extend({ schauId: dbId, typ: EIGENE })).mutation(async ({ ctx, input }) => {
    const s = await ladeSchau(ctx.benutzer.organisationId, input.schauId);
    await db.transaction(async (tx) => {
      const a = await sperreMasse(tx, s.id);
      const masse = a.kaefigMasse ?? {};
      if (!eigeneKaefigarten(masse).includes(input.typ)) throw fehler("NOT_FOUND", "Diese Käfigart gibt es nicht (mehr). Bitte die Seite neu laden.");
      if (nameVergeben(input.name, masse, input.typ)) throw fehler("BAD_REQUEST", `Eine Käfigart „${input.name}“ gibt es schon.`);
      const neu = eintrag(input);
      await tx.update(schau).set({ kaefigMasse: { ...masse, [input.typ]: neu } }).where(eq(schau.id, s.id));
      await protokolliere(tx, { schauId: s.id, tabelle: "schau", datensatzId: s.id, aktion: "Käfigart geändert", alt: { [input.typ]: masse[input.typ] }, neu: { [input.typ]: neu }, akteur: ctx });
    });
    return { ok: true };
  }),

  /** Nur, wenn nichts mehr auf die Art verweist; ihre Angaben in der Halle und in der Blockfolge fallen mit weg. */
  kaefigartEntfernen: adminProcedure.input(z.object({ schauId: dbId, typ: EIGENE })).mutation(async ({ ctx, input }) => {
    const s = await ladeSchau(ctx.benutzer.organisationId, input.schauId);
    await db.transaction(async (tx) => {
      const a = await sperreMasse(tx, s.id);
      const masse = a.kaefigMasse ?? {};
      if (!(input.typ in masse)) return;
      const grund = await verwendung(tx, s.id, input.typ, a, kaefigBezeichnung(input.typ, masse));
      if (grund) throw fehler("BAD_REQUEST", grund);
      const { [input.typ]: alt, ...rest } = masse;
      const halle = a.halle && kaefigartenDerHalle(a.halle).includes(input.typ) ? halleOhne(a.halle, input.typ) : a.halle;
      const kaefigFolge = a.kaefigFolge ? a.kaefigFolge.filter((t) => t !== input.typ) : a.kaefigFolge;
      await tx.update(schau).set({ kaefigMasse: rest, halle, kaefigFolge }).where(eq(schau.id, s.id));
      // Mit allem, was mit wegfällt (Angaben in der Halle, Platz in der Blockfolge) – so lässt es sich nachvollziehen.
      const jeArt = (x: object | undefined) => (x as Record<string, unknown> | undefined)?.[input.typ];
      const mitWeg = { jePlatte: jeArt(a.halle?.jePlatte), plattenMass: jeArt(a.halle?.plattenMass), kleinePlatten: jeArt(a.halle?.kleinePlatten), etagen: jeArt(a.halle?.etagen), blockfolge: a.kaefigFolge?.indexOf(input.typ) ?? -1 };
      await protokolliere(tx, { schauId: s.id, tabelle: "schau", datensatzId: s.id, aktion: "Käfigart entfernt", alt: { [input.typ]: alt, ...mitWeg }, neu: null, akteur: ctx });
    });
    return { ok: true };
  }),
};
