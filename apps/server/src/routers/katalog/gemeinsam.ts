/** Gemeinsames für Katalog und Hallenplan: Eingabe der Halle (Schemas), Grundriss prüfen, Plan neu setzen, Tiere für den Plan. */
import { aussehenBereinigt, flaecheBereinigt, nummerFolgeBereinigt, TUER_ARTEN, FIRST_HOEHE_MAX, HALLEN_BOEDEN, PRALLWAND_HOEHE_MAX, WAND_HOEHE_MAX, WAND_HOEHE_MIN, istRechteckUmriss, pruefeHallenUmriss, pruefeUmriss, umrissNormal, ETAGEN_MAX, etagenNormal, neuSetzen, halleZumNeuSetzen, type Halle, formatKatalognummer, halleSchluessel, type KaefigRegel, stabilerText, GRUNDPLATTE_STANDARD, HAUPTGANG_STANDARD, KAEFIG_TYPEN, kaefigFolgeVoll, kleinePlattenNormal, EIGENE_KAEFIGARTEN_MAX, istKaefigTyp, kaefigartBekannt, type KaefigMasse, kaefigTyp, vergleicheFolge, type PlanTier, type KaefigTyp, type SortierSchritt, planeHalle, richterImPlan, hallenStandVon } from "@schau/domain";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { db, type Tx } from "../../db/client";
import { preisrichter, prEinteilung, schau } from "../../db/schema";
import { alsFolge, ladeEintraege, type Eintrag } from "../../services/eintraege";
import { einteilTier, ladeRegeln } from "../../services/einteilung";
import { protokolliere } from "../../services/protokoll";
import { fehler, ladeSchau } from "../../trpc";

/** Schlüssel einer Käfigart: feste Art oder eigene (`eigen-…`, Entscheidung 038). Ob es die eigene gibt, prüft `pruefeKaefigarten`. */
export const KAEFIG_TYP = z.custom<KaefigTyp>((v) => istKaefigTyp(v), { message: "Unbekannte Käfigart." });

/** Angabe je Käfigart; höchstens so viele Schlüssel, wie es Käfigarten geben kann. */
export function jeKaefigTyp<T extends z.ZodType>(wert: T) {
  // Leere Werte erlaubt: der Editor schickt ein geleertes Feld als undefined (superjson), das heißt „Vorgabe“.
  return z.partialRecord(KAEFIG_TYP, wert.optional()).refine((o) => Object.keys(o).length <= KAEFIG_TYPEN.length + EIGENE_KAEFIGARTEN_MAX, "Zu viele Käfigarten.");
}

/** Wirft, wenn eine eigene Käfigart in der Schau nicht (mehr) angelegt ist – etwa aus einem veralteten Browserfenster. */
export function pruefeKaefigarten(typen: Iterable<KaefigTyp | null | undefined>, masse: KaefigMasse | null | undefined): void {
  for (const t of typen) if (t && !kaefigartBekannt(t, masse)) throw fehler("BAD_REQUEST", "Diese Käfigart gibt es in der Schau nicht (mehr). Bitte die Seite neu laden.");
}

/** Alle Käfigarten, die eine eingegebene Halle nennt: Käfigblöcke und Angaben je Art (Platten, Käfige je Platte, Etagen). */
export function kaefigartenDerHalle(h: { objekte?: { typ?: KaefigTyp }[]; jePlatte?: object; plattenMass?: object; kleinePlatten?: object; etagen?: object }): KaefigTyp[] {
  return [...(h.objekte ?? []).map((o) => o.typ), ...[h.jePlatte, h.plattenMass, h.kleinePlatten, h.etagen].flatMap((x) => Object.keys(x ?? {}))].filter(istKaefigTyp);
}

/** Grundplatte je Käfigart (cm); eine Art ohne Angabe nimmt die Vorgabe. */
export const PLATTEN_MASS = jeKaefigTyp(z.object({ laenge: z.number().min(20).max(1000), tiefe: z.number().min(20).max(300) }));

/** Kleinere Grundplatten je Käfigart: bis zu fünf Längen in cm (Entscheidung 039). */
export const KLEINE_PLATTEN = jeKaefigTyp(z.array(z.number().min(20).max(1000)).max(5));

/** Kleinere Platten aus der Eingabe, sonst die gespeicherten (sie werden unter „Käfige“ gepflegt); leer = kein Feld. */
export function kleinePlattenAus(eingabe: Halle["kleinePlatten"] | undefined, gespeichert: Halle | null | undefined): { kleinePlatten?: Halle["kleinePlatten"] } {
  return { kleinePlatten: kleinePlattenNormal(eingabe ?? gespeichert?.kleinePlatten) };
}

/** Etagen einer Halle aus der Eingabe, sonst die gespeicherten; keine (nur eine Etage) = kein Feld. */
export function etagenAus(eingabe: Partial<Record<string, number>> | undefined, gespeichert: { etagen?: Partial<Record<string, number>> } | null | undefined): { etagen?: Partial<Record<KaefigTyp, number>> } {
  const e = etagenNormal((eingabe ?? gespeichert?.etagen) as Partial<Record<KaefigTyp, number>> | undefined);
  return e ? { etagen: e } : { etagen: undefined };
}

/** Käfige übereinander je Käfigart (1 bis 4; fehlend = eine Etage). */
export const ETAGEN = jeKaefigTyp(z.number().int().min(1).max(ETAGEN_MAX));

/** Käfige je Grundplatte je Käfigart (fehlend = automatisch). */
export const JE_PLATTE = jeKaefigTyp(z.number().int().min(1).max(20));

/** Eingabe einer Halle (cm), wie sie gespeichert wird – auch für Stellvorschläge zu einer noch nicht gespeicherten Halle. */
/** Ein Käfigplatz im festen Plan: in einer Reihe (Lage im Reihensystem) oder in einem Käfigblock (Platz ab 0). */
export const KAEFIG_PLATZ = z.discriminatedUnion("art", [
  z.object({ art: z.literal("reihe"), reihe: z.number().int().min(1).max(10_000), x: z.number().min(-100_000).max(100_000), y: z.number().min(-100_000).max(100_000), etage: z.number().int().min(0).max(10).optional() }),
  z.object({ art: z.literal("block"), objektId: z.string().min(1).max(100), i: z.number().int().min(0).max(1000) }),
]);

export const HALLE_EINGABE = z.object({
  breite: z.number().min(100).max(50000),
  laenge: z.number().min(100).max(50000),
  /** Freier, rechtwinkliger Grundriss (Entscheidung 019); geprüft in `mitGeprueftemUmriss`. */
  umriss: z.array(z.object({ x: z.number().int().min(-50000).max(50000), y: z.number().int().min(-50000).max(50000) })).max(64).optional(),
  gang: z.number().min(50).max(1000),
  wandreihen: z.boolean(),
  wandreiheSeite: z.enum(["anfang", "ende"]).optional(),
  richtung: z.enum(["quer", "laengs"]).default("quer"),
  quergang: z.boolean(),
  wandBuendig: z.boolean().default(true),
  // Restplätze der letzten Platte einer Käfigart (siehe Halle.restPlaetze in der Domain): Standard gemischt, „frei“ ohne Schalter in der Oberfläche.
  restPlaetze: z.enum(["frei", "naechsteArt"]).optional(),
  hauptgang: z.object({ breite: z.number().min(0).max(2000), lage: z.enum(["anfang", "ende", "beide", "mitte", "keiner"]) }).default(HAUPTGANG_STANDARD),
  platte: z.object({ laenge: z.number().min(50).max(1000), tiefe: z.number().min(30).max(300) }).default(GRUNDPLATTE_STANDARD),
  jePlatte: JE_PLATTE.default({}),
  /** Fehlt die Angabe, bleibt das gespeicherte Plattenmaß je Käfigart (es wird unter „Käfige“ gepflegt). */
  plattenMass: PLATTEN_MASS.optional(),
  /** Fehlt die Angabe, bleiben die gespeicherten kleineren Platten je Käfigart. */
  kleinePlatten: KLEINE_PLATTEN.optional(),
  /** Etagen je Käfigart; fehlt die Angabe, bleiben die gespeicherten (sie werden unter „Käfige“ gepflegt). */
  etagen: ETAGEN.optional(),
  flaechen: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(100),
        art: z.enum(["sperre", "eingang", "volieren"]),
        x: z.number().min(0).max(50000),
        y: z.number().min(0).max(50000),
        breite: z.number().min(10).max(50000),
        tiefe: z.number().min(10).max(50000),
        /** Eingang: Tür in 3D (Entscheidung 028) – nur an Eingängen und nur abweichend von der Vorgabe gespeichert. */
        tuer: z.enum(TUER_ARTEN).optional(),
      }).transform(flaecheBereinigt),
    )
    .max(50),
  objekte: z
    .array(
      z.object({
        id: z.string().min(1).max(40),
        art: z.enum(["voliere", "kaefigblock", "tisch", "bank", "garnitur", "pokaltisch"]),
        typ: KAEFIG_TYP.optional(),
        /** Tisch, Bank, Garnitur, Pokaltisch: Länge, Tiefe (Tisch bzw. Bank) und Tiefe der Bänke einer Garnitur (cm). */
        laenge: z.number().min(30).max(2000).optional(),
        tiefe: z.number().min(10).max(500).optional(),
        bankTiefe: z.number().min(10).max(200).optional(),
        /** Von der Software eingesetzt (fällt beim Neu-Setzen ohne Rückfrage weg). */
        auto: z.boolean().optional(),
        /** Käfigblock: Seite mit der offenen Front (Hallenkoordinaten). */
        front: z.enum(["x+", "x-", "z+", "z-"]).optional(),
        x: z.number().min(-1000).max(50000),
        y: z.number().min(-1000).max(50000),
        drehung: z.union([z.literal(0), z.literal(90)]),
      }),
    )
    .max(300)
    .default([]),
  reihenVersatz: z
    .array(
      z.object({
        nr: z.number().int().min(1).max(500),
        dx: z.number().min(-50000).max(50000),
        dy: z.number().min(-50000).max(50000),
        drehung: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
      }),
    )
    .max(500)
    .default([]),
  plattenVersatz: z
    .array(
      z.object({
        reihe: z.number().int().min(1).max(500),
        platte: z.number().int().min(0).max(2000),
        dx: z.number().min(-50000).max(50000),
        dy: z.number().min(-50000).max(50000),
        drehung: z.union([z.literal(0), z.literal(90), z.literal(180), z.literal(270)]).optional(),
      }),
    )
    .max(2000)
    .default([]),
  spartenStart: z
    .array(z.object({ sparte: z.string().trim().min(1).max(200), reihe: z.number().int().min(1).max(500) }))
    .max(100)
    .default([]),
  /** Wie „Nach Plan nummerieren“ zählt (ohne Vorgabe: der Schlüssel der Halle bleibt wie vorher). */
  nummerFolge: z
    .object({
      startReihe: z.number().int().min(1).max(500).optional(),
      absteigend: z.boolean().optional(),
      vomEnde: z.boolean().optional(),
      schlange: z.boolean().optional(),
      doppelAbwechselnd: z.boolean().optional(),
    })
    // Nur gesetzte Werte; ohne Einstellung fällt das Feld weg (der Schlüssel der Halle bleibt wie ohne Einstellung). Der
    // Editor bereinigt seinen Entwurf genauso (`halleBereinigt`).
    .transform(nummerFolgeBereinigt)
    .optional(),
  /** Aussehen in 3D (Entscheidung 028): begrenzt, nur Abweichungen von der Vorgabe; ohne fällt das Feld weg. */
  aussehen: z
    .object({
      boden: z.enum(HALLEN_BOEDEN).optional(),
      abdeckung: z.boolean().optional(),
      prallwand: z.union([z.literal("holz"), z.string().regex(/^#[0-9a-fA-F]{6}$/)]).optional(),
      prallwandHoehe: z.number().int().min(0).max(PRALLWAND_HOEHE_MAX).optional(),
      wandHoehe: z.number().int().min(WAND_HOEHE_MIN).max(WAND_HOEHE_MAX).optional(),
      firstHoehe: z.number().int().min(WAND_HOEHE_MIN).max(FIRST_HOEHE_MAX).optional(),
      fenster: z.boolean().optional(),
      decke: z.boolean().optional(),
      linien: z.boolean().optional(),
      geraete: z.boolean().optional(),
    })
    .transform(aussehenBereinigt)
    .optional(),
  /** Im festen Plan entfernte leere Grundplatten und Plätze (ohne Vorgabe: der Schlüssel der Halle bleibt wie vorher). */
  entfernt: z
    .array(z.object({ reihe: z.number().int().min(1).max(500), art: z.enum(["platte", "platz"]), x: z.number().min(-50000).max(50000), y: z.number().min(-50000).max(50000), etage: z.number().int().min(1).max(ETAGEN_MAX - 1).optional() }))
    .max(5000)
    .optional(),
});

type Akteur = Parameters<typeof protokolliere>[1]["akteur"];

/**
 * Grundriss prüfen und einheitlich ablegen (Entscheidung 019): gültig, passend zu Breite und Länge, nichts außerhalb; ein
 * Rechteck als Grundriss wird nicht gespeichert (die Halle bleibt eine gewöhnliche).
 */
export function mitGeprueftemUmriss(halle: Halle, masse: Parameters<typeof pruefeHallenUmriss>[1], vorher?: Halle | null): Halle {
  const f = pruefeHallenUmriss(halle, masse, vorher);
  if (f) throw fehler("BAD_REQUEST", f);
  return umrissEinheitlich(halle);
}

/** Grundriss einheitlich (normalisiert; ein Rechteck als keiner) – ohne die Prüfung der Flächen und Teile. */
export function umrissEinheitlich(halle: Halle): Halle {
  const { umriss, ...rest } = halle;
  if (istRechteckUmriss(umriss)) return rest;
  const f = pruefeUmriss(umriss!);
  if (f) throw fehler("BAD_REQUEST", f);
  return { ...rest, umriss: umrissNormal(umriss!) };
}

/**
 * Plan neu setzen (siehe `neuSetzen` in der Domain): mit neuen Einstellungen der Halle (`halle`) oder ohne, in einem Schritt
 * unter Sperre. Verschobenes, entfernte Plätze und eingesetzte Teile der bisherigen Aufstellung fallen weg – auch belegte
 * Blöcke, ihre Tiere stellt der neue Plan; was nicht in die Reihen passt, bekommt Käfigblöcke. Der Plan ist danach nicht fest.
 */
export async function planNeuSetzenIn(akteur: Akteur, s: Awaited<ReturnType<typeof ladeSchau>>, e: { basis?: string; halle?: z.infer<typeof HALLE_EINGABE>; grund: string }, inTx?: Tx) {
  const { tiere } = await planTiere(s, undefined, inTx);
  // `inTx`: in der Transaktion des Aufrufers (Entscheiden für einen Entwurf: Einsetzen und Archivieren zusammen).
  const setzen = async (tx: Tx) => {
    const [aktuell] = await tx.select({ halle: schau.halle, fest: schau.hallenplanFest, phase: schau.phase, kaefigMasse: schau.kaefigMasse }).from(schau).where(eq(schau.id, s.id)).for("no key update");
    // Phase unter der Sperre: eine eben abgeschlossene Schau wird nicht mehr geändert.
    if (aktuell?.phase === "abgeschlossen") throw fehler("BAD_REQUEST", "Die Schau ist abgeschlossen.");
    // Käfigarten unter der Sperre (auch für Entwürfe): eine eben entfernte eigene Art kommt nicht über die Halle zurück.
    if (e.halle) pruefeKaefigarten(kaefigartenDerHalle(e.halle), aktuell?.kaefigMasse);
    if (e.basis !== undefined && e.basis !== halleSchluessel(aktuell?.halle ?? null))
      throw fehler("CONFLICT", "Die Halle wurde inzwischen von jemand anderem geändert – der Plan wird neu geladen, bitte die Änderung noch einmal machen.");
    const vorbereitet: Halle | null = e.halle ? { ...e.halle, plattenMass: e.halle.plattenMass ?? aktuell?.halle?.plattenMass ?? {}, ...kleinePlattenAus(e.halle.kleinePlatten, aktuell?.halle), ...etagenAus(e.halle.etagen, aktuell?.halle) } : null;
    // Geprüft wird, was nach dem Neu-Setzen bleibt: eingesetzte Blöcke und Volieren fallen dabei weg, Flächen und Möbel nicht.
    if (vorbereitet) mitGeprueftemUmriss(halleZumNeuSetzen(vorbereitet), s.kaefigMasse);
    const roh: Halle | null = vorbereitet ? umrissEinheitlich(vorbereitet) : (aktuell?.halle ?? null);
    if (!roh) throw fehler("BAD_REQUEST", "Erst die Halle anlegen.");
    const { halle, eingesetzt, ohne } = neuSetzen(roh, tiere, s.kaefigMasse);
    await tx.update(schau).set({ halle, hallenplanFest: null }).where(eq(schau.id, s.id));
    // Ins Protokoll die geänderten Teile der Halle (wie beim Speichern der Halle) und der bisherige feste Plan.
    const vorher = (aktuell?.halle ?? {}) as Record<string, unknown>;
    const nachher = halle as unknown as Record<string, unknown>;
    const geaendert = [...new Set([...Object.keys(vorher), ...Object.keys(nachher)])].filter((k) => stabilerText(vorher[k]) !== stabilerText(nachher[k]));
    await protokolliere(tx, {
      schauId: s.id,
      tabelle: "schau",
      datensatzId: s.id,
      aktion: "Hallenplan neu gesetzt",
      // Der bisherige feste Plan vollständig (Lage jedes Käfigs und Tiers): so lässt sich der Stand vor dem Neu-Setzen aus
      // dem Protokoll wiederherstellen (Rückmeldung 21.11.2026, damals ging er verloren).
      alt: { ...(aktuell?.fest ? { fest: aktuell.fest.am, festPlan: aktuell.fest } : {}), ...Object.fromEntries(geaendert.map((k) => [k, vorher[k] ?? null])) },
      neu: { ...Object.fromEntries(geaendert.map((k) => [k, nachher[k] ?? null])), eingesetzt, ohne },
      ...(e.grund ? { grund: e.grund } : {}),
      akteur,
    });
    return { eingesetzt, ohne };
  };
  return inTx ? setzen(inTx) : db.transaction(setzen);
}

/**
 * Tiere für den Hallenplan: alle gemeldeten (offen und bestätigt) in Katalogfolge, mit Käfigart und Preisrichter – mit
 * Nummer aus den Nummernbereichen, ohne Nummer aus der Einteilung nach Rassen (`richterImPlan`; der Hallenplan kommt vor
 * den Katalognummern, die Farben stehen so schon vorher). `geladen`: schon geladene Einträge der Schau (`ladeEintraege(s.id)`),
 * spart das zweite Laden (Prüfliste).
 */
export async function planTiere(s: { id: number; kaefigRegeln: KaefigRegel[] | null; katalogStart: number; jugendSeparat: boolean; staemmeVorn: boolean; kaefigFolge: KaefigTyp[] | null; kaefigMasse: KaefigMasse | null; katalogSortierung?: SortierSchritt[] | null; einteilungJugendSeparat?: boolean }, geladen?: Eintrag[], tx?: Tx) {
  // In einer Transaktion, die Sperren hält, über deren Verbindung (Entscheidung 033): eine zweite aus dem Pool wartete
  // womöglich auf die eigenen Sperren, und bei vollem Pool hängen alle.
  const ex = tx ?? db;
  const [alle, einteilung, richter, rassenRegeln] = await Promise.all([
    // Alle gemeldeten Tiere (offen und bestätigt) – der Plan dient dem Aufbau vor der Einlieferung. Ein als fehlend
    // gemeldetes Tier behält seinen Käfig (der steht schon); nur abgelehnte und stornierte Meldungen fallen heraus.
    (geladen ? Promise.resolve(geladen) : ladeEintraege(s.id, { ex: tx })).then((l) => l.filter((e) => e.meldungStatus === "offen" || e.meldungStatus === "bestaetigt")),
    ex.select().from(prEinteilung).where(eq(prEinteilung.schauId, s.id)),
    ex.select({ id: preisrichter.id, name: preisrichter.name }).from(preisrichter).where(eq(preisrichter.schauId, s.id)).orderBy(asc(preisrichter.name)),
    ladeRegeln(ex, s.id),
  ]);
  const regeln = s.kaefigRegeln ?? [];
  const opts = { start: s.katalogStart, jugendSeparat: s.jugendSeparat, staemmeVorn: s.staemmeVorn, kaefigFolge: s.kaefigFolge && kaefigFolgeVoll(s.kaefigFolge, s.kaefigMasse), sortierung: s.katalogSortierung };
  // Erst die nummerierten in Nummernfolge, dann (noch) nicht nummerierte in Ausstellungsfolge.
  const mitNr = alle.filter((e) => e.katalogNr != null).sort((a, b) => a.katalogNr! - b.katalogNr! || a.suffix.localeCompare(b.suffix));
  const ohneNr = alle.filter((e) => e.katalogNr == null).sort((a, b) => vergleicheFolge(alsFolge(a, regeln), alsFolge(b, regeln), opts));
  const tiere: PlanTier[] = [];
  /** Farbenschlag je Tier (Tier-ID, Name), nur wo einer eingetragen ist. */
  const farben: [number, string][] = [];
  for (const e of [...mitNr, ...ohneNr]) {
    // Physisch zählt auch die Käfigwahl bei der Einlieferung.
    const typ = kaefigTyp({ art: e.art, sparte: e.sparte, rasse: e.rasse ?? e.einordnungRasse, wahl: e.kaefigWahl }, regeln);
    if (!typ) continue;
    const preisrichterId = richterImPlan({ ...einteilTier(e, !!s.einteilungJugendSeparat), nr: e.katalogNr }, einteilung, rassenRegeln);
    const nr = e.katalogNr == null ? null : formatKatalognummer(e);
    if (e.farbenschlag) farben.push([e.id, e.farbenschlag]);
    tiere.push({ id: e.id, typ, nr, ...(e.kaefig && e.kaefig !== nr ? { kaefig: e.kaefig } : {}), rasse: e.rasse ?? e.einordnungRasse ?? e.freitext, sparte: e.sparte ?? "ohne Sparte", preisrichterId });
  }
  return { tiere, richter, farben };
}

/**
 * Stand des Hallenplans für die Seite „Katalognummern“ (`hallenStandVon`): Halle, fester Plan, veraltet, Tiere mit und ohne
 * Platz, schon nummeriert – gerechnet wie die Seite „Hallenplan“ (dieselben Tiere, derselbe Plan).
 */
export async function hallenStand(s: Parameters<typeof planTiere>[0] & { halle: Halle | null; hallenplanFest: Parameters<typeof planeHalle>[3]; kaefigMasse: Parameters<typeof planeHalle>[2] }) {
  const { tiere } = await planTiere(s);
  return hallenStandVon(s.halle ? planeHalle(s.halle, tiere, s.kaefigMasse, s.hallenplanFest) : null, tiere, !!s.hallenplanFest);
}
