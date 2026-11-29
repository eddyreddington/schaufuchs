/**
 * Käfige: Welche Käfiggröße braucht ein gemeldetes Tier, und welche Käfignummern (= Katalognummern) gehören zu welcher
 * Größe? Grundlage für den Käfigbedarf beim Aufbau der Halle. Ein Tier je Käfig; Stämme und Volieren je ein eigener.
 */
import { artenDerSparte } from "./textbausteine";
import type { Meldeart } from "./types";

/** Feste Käfigarten. Dazu kommen je Schau eigene (Entscheidung 038), siehe `EigenerKaefigTyp`. */
export const KAEFIG_TYPEN = ["grosskaefig", "huehner", "zwerghuehner", "tauben", "stamm", "voliere"] as const;
export type FesterKaefigTyp = (typeof KAEFIG_TYPEN)[number];
/** Eigene Käfigart einer Schau: steht mit Name und Maß in den Käfigmaßen (`KaefigMasse`) unter diesem Schlüssel. */
export type EigenerKaefigTyp = `eigen-${string}`;
export type KaefigTyp = FesterKaefigTyp | EigenerKaefigTyp;

/** Höchstens so viele eigene Käfigarten je Schau. */
export const EIGENE_KAEFIGARTEN_MAX = 20;
/** Schlüssel einer Käfigart: feste Art oder `eigen-` mit 1 bis 12 Kleinbuchstaben oder Ziffern. */
export const KAEFIG_TYP_MUSTER = /^(grosskaefig|huehner|zwerghuehner|tauben|stamm|voliere|eigen-[a-z0-9]{1,12})$/;

export function istKaefigTyp(x: unknown): x is KaefigTyp {
  return typeof x === "string" && KAEFIG_TYP_MUSTER.test(x);
}
export function istEigeneKaefigart(x: unknown): x is EigenerKaefigTyp {
  return istKaefigTyp(x) && x.startsWith("eigen-");
}

export const KAEFIG_TYP_LABEL: Record<FesterKaefigTyp, string> = {
  grosskaefig: "Großkäfig",
  huehner: "Hühnerkäfig",
  zwerghuehner: "Zwerghuhnkäfig",
  tauben: "Taubenkäfig",
  stamm: "Stammkäfig",
  voliere: "Voliere",
};

/** Mehrzahl der Käfigarten („34 Taubenkäfige“). */
export const KAEFIG_TYP_MEHRZAHL: Record<FesterKaefigTyp, string> = {
  grosskaefig: "Großkäfige",
  huehner: "Hühnerkäfige",
  zwerghuehner: "Zwerghuhnkäfige",
  tauben: "Taubenkäfige",
  stamm: "Stammkäfige",
  voliere: "Volieren",
};

/**
 * Eigene Käfigarten der Schau nach Namen – nur Einträge mit Namen (ein Maß allein ist keine Art). Nach Namen, weil die
 * Datenbank (jsonb) die Reihenfolge der Schlüssel nicht behält.
 */
export function eigeneKaefigarten(masse?: KaefigMasse | null): EigenerKaefigTyp[] {
  return Object.keys(masse ?? {})
    .filter((k): k is EigenerKaefigTyp => istEigeneKaefigart(k) && !!masse![k]?.name?.trim())
    .sort((a, b) => masse![a]!.name!.localeCompare(masse![b]!.name!, "de") || a.localeCompare(b));
}

/** Alle Käfigarten der Schau: die festen, dann die eigenen. */
export function kaefigTypen(masse?: KaefigMasse | null): KaefigTyp[] {
  return [...KAEFIG_TYPEN, ...eigeneKaefigarten(masse)];
}

/** Käfigarten, die als Käfigblock auf Grundplatten stehen: alle außer der Voliere. */
export function kaefigblockTypen(masse?: KaefigMasse | null): KaefigTyp[] {
  return kaefigTypen(masse).filter((t) => t !== "voliere");
}

/** Gibt es diese Käfigart in der Schau? Feste immer, eigene nur mit Namen in den Maßen. */
export function kaefigartBekannt(typ: KaefigTyp, masse?: KaefigMasse | null): boolean {
  return istEigeneKaefigart(typ) ? eigeneKaefigarten(masse).includes(typ) : (KAEFIG_TYPEN as readonly string[]).includes(typ);
}

/**
 * Kennung für eine neue eigene Käfigart: zufällig (10 Zeichen), nie eine schon vergebene. Eine entfernte Kennung kommt so
 * nicht wieder – Verweise in Entwürfen, im Archiv oder im Protokoll zeigen nie still auf eine andere Art.
 */
export function neueKaefigartId(masse?: KaefigMasse | null, zufall: () => string = () => crypto.randomUUID()): EigenerKaefigTyp {
  for (;;) {
    const id: EigenerKaefigTyp = `eigen-${zufall().replace(/-/g, "").toLowerCase().slice(0, 10)}`;
    if (istEigeneKaefigart(id) && !(id in (masse ?? {}))) return id;
  }
}

/**
 * Bezeichnungen der festen Arten in einer Sprache (die Oberfläche gibt `t.fach` mit, sonst Deutsch). Eigene Arten heißen
 * in jeder Sprache so, wie sie eingetragen sind.
 */
export interface KaefigTexte {
  KAEFIG_TYP_LABEL: Record<FesterKaefigTyp, string>;
  KAEFIG_TYP_MEHRZAHL: Record<FesterKaefigTyp, string>;
  KAEFIG_FUER: Record<FesterKaefigTyp, string>;
}

/** Bezeichnung einer gelöschten oder unbekannten eigenen Art (sollte nicht vorkommen, darf aber nichts zerbrechen). */
const UNBEKANNT = "Käfig";

/** Bezeichnung einer Käfigart in der Einzahl („Taubenkäfig“, bei eigenen ihr Name). */
export function kaefigBezeichnung(typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  if (!istEigeneKaefigart(typ)) return texte.KAEFIG_TYP_LABEL[typ];
  return masse?.[typ]?.name?.trim() || UNBEKANNT;
}

/** Bezeichnung in der Mehrzahl; bei eigenen ohne Mehrzahl der Name. */
export function kaefigMehrzahl(typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  if (!istEigeneKaefigart(typ)) return texte.KAEFIG_TYP_MEHRZAHL[typ];
  return masse?.[typ]?.mehrzahl?.trim() || kaefigBezeichnung(typ, masse);
}

/** Wofür die Käfigart gedacht ist (fest: `KAEFIG_FUER`, eigen: eingetragen, sonst leer). */
export function kaefigFuer(typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  return istEigeneKaefigart(typ) ? (masse?.[typ]?.fuer?.trim() ?? "") : texte.KAEFIG_FUER[typ];
}

/** Reihenfolge der Käfigblöcke vollständig: unbekannte Arten fallen weg, eigene, die fehlen, kommen hinten dazu. */
export function kaefigFolgeVoll(folge: readonly KaefigTyp[], masse?: KaefigMasse | null): KaefigTyp[] {
  const da = folge.filter((t) => kaefigartBekannt(t, masse));
  return [...da, ...eigeneKaefigarten(masse).filter((t) => !da.includes(t))];
}

/** Anzahl mit Käfigart und Maß (Breite × Tiefe × Höhe): „34 Taubenkäfige (40 × 40 × 40 cm)“, ohne Maß nur die Art. */
export function kaefigAnzahl(n: number, typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  const m = kaefigMass(typ, masse);
  const art = n === 1 ? kaefigBezeichnung(typ, masse, texte) : kaefigMehrzahl(typ, masse, texte);
  return m ? `${n} ${art} (${cm(m.breite)} × ${cm(m.tiefe)} × ${cm(m.hoehe)} cm)` : `${n} ${art}`;
}

/** Abweichende Käfiggröße für eine Rasse (gilt für Einzeltiere), z. B. Fasane im Großkäfig. */
export interface KaefigRegel {
  rasse: string;
  typ: KaefigTyp;
}

const norm = (x: string | null | undefined) => (x ?? "").trim().replace(/\s+/g, " ").toLocaleLowerCase("de");

/**
 * Käfiggröße eines Eintrags. Bruteier brauchen keinen Käfig (null). Stamm und Voliere haben ihren eigenen Käfig. Für
 * Einzeltiere gilt zuerst die Regel der Rasse, sonst die Geflügelart: Puten und Gänse im Großkäfig, Tauben im
 * Taubenkäfig, Zwerghühner und Wachteln im Zwerghuhnkäfig, alles andere (Hühner, Enten, Perlhühner, Ziergeflügel) im
 * Hühnerkäfig.
 */
export function kaefigTyp(
  e: { art: Meldeart; sparte?: string | null; rasse?: string | null; /** Für dieses eine Tier gewählt (z. B. nur noch ein Großkäfig frei). */ wahl?: KaefigTyp | null },
  regeln: KaefigRegel[] = [],
): KaefigTyp | null {
  if (e.art === "bruteier") return null;
  if (e.wahl) return e.wahl;
  if (e.art === "stamm") return "stamm";
  if (e.art === "voliere") return "voliere";
  const regel = regeln.find((r) => norm(r.rasse) && norm(r.rasse) === norm(e.rasse));
  if (regel) return regel.typ;
  const arten = artenDerSparte(e.sparte, e.rasse) ?? [];
  const r = norm(e.rasse);
  if (arten.includes("tauben")) return "tauben";
  if (arten.length === 1 && arten[0] === "puten") return "grosskaefig";
  if (/gans|gänse|gaense/.test(r)) return "grosskaefig";
  if (arten.length === 1 && arten[0] === "wachteln") return "zwerghuehner";
  if (/zwerg/.test(norm(e.sparte)) || /^zwerg/.test(r)) return "zwerghuehner";
  return "huehner";
}

/**
 * Käfignummern kurz: „1–40, 52, 55–60, 100a, 100b“. Ganze Nummern werden zu Bereichen zusammengefasst, Unternummern
 * (Nachmeldungen) einzeln angehängt. Einträge ohne Nummer zählen nicht.
 */
export function nummernBereiche(eintraege: { katalogNr: number | null; suffix?: string | null }[]): string {
  const ganz = [...new Set(eintraege.filter((e) => e.katalogNr != null && !e.suffix).map((e) => e.katalogNr!))].sort((a, b) => a - b);
  const teile: string[] = [];
  for (let i = 0; i < ganz.length; i++) {
    let j = i;
    while (j + 1 < ganz.length && ganz[j + 1] === ganz[j]! + 1) j++;
    teile.push(j > i ? `${ganz[i]}–${ganz[j]}` : `${ganz[i]}`);
    i = j;
  }
  const unter = eintraege
    .filter((e) => e.katalogNr != null && e.suffix)
    .sort((a, b) => a.katalogNr! - b.katalogNr! || a.suffix!.localeCompare(b.suffix!))
    .map((e) => `${e.katalogNr}${e.suffix}`);
  return [...teile, ...unter].join(", ");
}

/**
 * Richtwerte für Ausstellungskäfige (Innenmaß, Kantenlänge, ein Tier) nach den BMEL-Leitlinien zur Ausrichtung von
 * Tierbörsen (2006), die Veterinärämter als Richtwert für Geflügelausstellungen übernehmen. Keine bundesweit verbindliche
 * Vorgabe – maßgeblich ist das Merkblatt des zuständigen Veterinäramts und der eigene Käfigbestand.
 */
export const KAEFIG_RICHTWERT: Record<FesterKaefigTyp, string> = {
  grosskaefig: "100 cm",
  huehner: "70 cm (kleine Rassen und Perlhühner 60 cm)",
  zwerghuehner: "50 cm",
  tauben: "35–40 cm (große Rassen 50–60 cm)",
  stamm: "nach Besatz (höchstens 2 Tiere je Käfig, halbe Fläche frei)",
  voliere: "nach Besatz",
};

/** Maß eines Käfigs in cm (Innenmaß): Breite (Front), Tiefe, Höhe. */
export interface KaefigMass {
  breite: number;
  tiefe: number;
  hoehe: number;
  /** Nur eigene Käfigarten (Entscheidung 038): Name, Mehrzahl und Verwendungszweck. */
  name?: string;
  mehrzahl?: string;
  fuer?: string;
}
/**
 * Maße der Käfige je Käfigart. Fehlt eines, gilt der Richtwert. Grundlage für Anzeige und Hallenplan. Eigene Käfigarten
 * stehen hier mit Namen unter ihrem Schlüssel `eigen-…`.
 */
export type KaefigMasse = Partial<Record<KaefigTyp, KaefigMass>>;

/**
 * Ohne eigene Maße: Würfel mit der Kantenlänge nach Richtwert (Tauben die obere Grenze 40 cm). Stamm und Voliere haben
 * kein festes Maß (nach Besatz) – null, bis der Verein seine Maße einträgt.
 */
export const KAEFIG_MASS_STANDARD: Record<FesterKaefigTyp, KaefigMass | null> = {
  grosskaefig: { breite: 100, tiefe: 100, hoehe: 100 },
  huehner: { breite: 70, tiefe: 70, hoehe: 70 },
  zwerghuehner: { breite: 50, tiefe: 50, hoehe: 50 },
  tauben: { breite: 40, tiefe: 40, hoehe: 40 },
  stamm: null,
  voliere: null,
};

/** Wofür die Käfigart gedacht ist – als Erklärung neben dem Maß. */
export const KAEFIG_FUER: Record<FesterKaefigTyp, string> = {
  grosskaefig: "Puten, Gänse, Fasane",
  huehner: "Hühner, Enten",
  zwerghuehner: "Zwerghühner, Zwergenten",
  tauben: "Tauben",
  stamm: "Stämme",
  voliere: "Volieren",
};

/** Deutsche Bezeichnungen (Vorgabe für `KaefigTexte`). */
const DEUTSCH: KaefigTexte = { KAEFIG_TYP_LABEL, KAEFIG_TYP_MEHRZAHL, KAEFIG_FUER };

/** Geltendes Maß: eigenes vor Richtwert; null bei Stamm und Voliere ohne eingetragenes Maß und bei unbekannten Arten. */
export function kaefigMass(typ: KaefigTyp, masse?: KaefigMasse | null): KaefigMass | null {
  if (istEigeneKaefigart(typ)) return kaefigartBekannt(typ, masse) ? masse![typ]! : null;
  return masse?.[typ] ?? KAEFIG_MASS_STANDARD[typ] ?? null;
}

const cm = (n: number) => String(n).replace(".", ",");

/**
 * Darf ein Tier, das einen Käfig `tierTyp` braucht, in einen Käfig `platzTyp`? In den passenden immer, in einen anderen nur,
 * wenn er in Breite, Tiefe und Höhe mindestens so groß ist (Rückmeldung 29.11.2026). Volieren nur in Volieren; ohne Maß
 * lässt sich nichts vergleichen.
 */
export function kaefigPasst(tierTyp: KaefigTyp, platzTyp: KaefigTyp, masse?: KaefigMasse | null): boolean {
  if (tierTyp === platzTyp) return true;
  if (tierTyp === "voliere" || platzTyp === "voliere") return false;
  const t = kaefigMass(tierTyp, masse);
  const p = kaefigMass(platzTyp, masse);
  return !!t && !!p && p.breite >= t.breite - 1e-6 && p.tiefe >= t.tiefe - 1e-6 && p.hoehe >= t.hoehe - 1e-6;
}

/** Steht die Bezeichnung vor dem Maß? Bei Stamm, Voliere und eigenen Arten (deren Maß dem einer festen gleichen kann). */
export function kaefigMitBezeichnung(typ: KaefigTyp): boolean {
  return typ === "stamm" || typ === "voliere" || istEigeneKaefigart(typ);
}

/** Anzeige eines Käfigs mit seinem Maß („70 × 60 × 70 cm“, Breite × Tiefe × Höhe); Stamm, Voliere und eigene mit Namen davor. */
export function kaefigName(typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  const m = kaefigMass(typ, masse);
  if (!m) return kaefigBezeichnung(typ, masse, texte);
  const text = `${cm(m.breite)} × ${cm(m.tiefe)} × ${cm(m.hoehe)} cm`;
  return kaefigMitBezeichnung(typ) ? `${kaefigBezeichnung(typ, masse, texte)} ${text}` : text;
}

/** Maß mit Verwendungszweck, für Auswahllisten: „70 × 70 × 70 cm – Hühner, Enten“. */
export function kaefigNameLang(typ: KaefigTyp, masse?: KaefigMasse | null, texte: KaefigTexte = DEUTSCH): string {
  const name = kaefigName(typ, masse, texte);
  const fuer = kaefigFuer(typ, masse, texte);
  return !kaefigMass(typ, masse) || typ === "stamm" || typ === "voliere" || !fuer ? name : `${name} – ${fuer}`;
}

export interface KaefigVorschlag {
  typ: KaefigTyp;
  grund: string;
}

/** Belegte Abweichungen von der Grundregel (Recherche 11.11.2026, BMEL-Leitlinien 2006 und Merkblätter der Veterinärämter). */
const VORSCHLAEGE: { muster: RegExp; typ: KaefigTyp; grund: string }[] = [
  { muster: /fasan/, typ: "grosskaefig", grund: "Fasane: Richtwert 100 cm" },
  { muster: /römer|roemer|montauban/, typ: "huehner", grund: "große Tauben (Römer, Montauban): Richtwert 60 cm statt 35–40 cm" },
  { muster: /strasser/, typ: "zwerghuehner", grund: "Strasser: Richtwert 50 cm statt 35–40 cm" },
];

/** Vorschlag für eine Rasse, wenn er von der automatischen Größe abweicht – sonst null. */
export function kaefigVorschlag(rasse: string | null | undefined, auto: KaefigTyp): KaefigVorschlag | null {
  const r = norm(rasse);
  const v = VORSCHLAEGE.find((x) => x.muster.test(r));
  return v && v.typ !== auto ? { typ: v.typ, grund: v.grund } : null;
}
