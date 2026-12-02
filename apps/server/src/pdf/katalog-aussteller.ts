/** Katalog-PDF: Aussteller in der Tierzeile – nie gekürzt, erst kleiner, dann Initiale, zuletzt umbrochen. */
import { JUGEND_KUERZEL, jugendKennzeichen } from "@schau/domain";
import { ausstellerAnzeige, type Eintrag } from "../services/eintraege";
import { GRAU, MM, OHNE_SEITENWECHSEL, TINTE, zeilenUmbrechen } from "./basis";
import type { KatalogKontext } from "./katalog-kontext";
import { KURSIV, NORMAL } from "./katalog-schrift";

/** Kurzform von „nicht veröffentlicht“, wenn die lange in der Spalte nicht Platz hat. */
const NICHT_VEROEFFENTLICHT_KURZ = "nicht veröff.";

type AusstellerKontext = Pick<KatalogKontext, "doc" | "s" | "aufLinie"> & { kt: number; groesse: number };

/**
 * Aussteller in seinem Feld; steht die Jugend in der Rasse eingereiht, folgt dem Namen das Kürzel „Jgd.“ in derselben
 * Größe, auf derselben Grundlinie. Reicht der Platz nicht: erst die Schrift bis zur Mindestgröße, dann der Vorname als
 * Initiale („Schmidt, W.“), mit Kürzel dann dieses kleiner und zuletzt nur der Nachname. Passt auch das nicht, bricht
 * der ganze Name in der Mindestgröße um (das Kürzel hinter der letzten Zeile) – gekürzt wird nie (Entscheidung 032).
 * Gibt die Höhe über eine Zeile hinaus zurück; mit `zeichnen: false` nur gemessen.
 */
export function ausstellerFeldSetzen(K: AusstellerKontext, e: Eintrag, x: number, y: number, breite: number, zeichnen = true): number {
  const { doc, s, aufLinie, kt, groesse: GR } = K;
  if (!(breite > 1)) return 0;
  const min = 6.8 * kt;
  const w = (t: string, schrift: string, g: number) => doc.font(schrift).fontSize(g).widthOfString(t);
  // Breite Schrift in schmaler Spalte (Atkinson, dreispaltig): „nicht veröff.“ statt umbrochen.
  const voll = ausstellerAnzeige(e);
  const anzeige = e.verdeckt && w(voll, NORMAL, min) > breite ? NICHT_VEROEFFENTLICHT_KURZ : voll;
  const jgd = jugendKennzeichen(e, s);
  const luft = 1 * MM;
  const kuerzel = (kg: number) => (jgd ? luft + w(JUGEND_KUERZEL, KURSIV, kg) : 0);
  const stufen = (von: number, bis: number) => [...Array.from({ length: Math.max(0, Math.ceil((von - bis) / 0.5)) }, (_, i) => von - i * 0.5), bis];
  const initiale = e.verdeckt || !e.vorname ? null : `${e.nachname}, ${e.vorname.charAt(0)}.`;
  const kMin = 5.5 * kt;
  const wahl = [
    ...stufen(GR, min).map((g) => ({ name: anzeige, g, kg: g })),
    ...(initiale ? stufen(GR, min).map((g) => ({ name: initiale, g, kg: g })) : []),
    ...(initiale && jgd ? stufen(min, kMin).map((kg) => ({ name: initiale, g: min, kg })) : []),
    ...(initiale && jgd ? stufen(min, kMin).map((kg) => ({ name: e.nachname, g: min, kg })) : []),
  ].find((v) => w(v.name, NORMAL, v.g) + kuerzel(v.kg) <= breite);
  // Eine Zeile – oder der ganze Name umbrochen in der Mindestgröße.
  const g = wahl?.g ?? min;
  const kg = wahl?.kg ?? min;
  doc.font(NORMAL).fontSize(g);
  const zeilen = wahl ? [wahl.name] : zeilenUmbrechen(doc, anzeige, breite);
  const lh = doc.currentLineHeight(true);
  const letzte = w(zeilen.at(-1)!, NORMAL, g);
  const kuerzelNeu = jgd && letzte + kuerzel(kg) > breite; // Kürzel in eigener Zeile
  const mehr = (zeilen.length - 1 + (kuerzelNeu ? 1 : 0)) * lh;
  if (!zeichnen) return mehr;
  doc.font(NORMAL).fontSize(g).fillColor(TINTE);
  zeilen.forEach((z, i) => doc.text(z, x, y + i * lh, { width: breite, ...OHNE_SEITENWECHSEL }));
  if (jgd) {
    const grundlinie = y + mehr - aufLinie(NORMAL, g, 0);
    doc.font(KURSIV).fontSize(kg).fillColor(GRAU).text(JUGEND_KUERZEL, kuerzelNeu ? x : x + letzte + luft, aufLinie(KURSIV, kg, grundlinie), { width: w(JUGEND_KUERZEL, KURSIV, kg) + 1, ...OHNE_SEITENWECHSEL });
  }
  doc.fillColor(TINTE);
  return mehr;
}
