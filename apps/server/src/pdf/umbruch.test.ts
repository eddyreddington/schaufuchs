/**
 * Zeilenumbruch im Katalog (`zeilenUmbrechen`, Entscheidung 032): Ein geschütztes Leerzeichen trennt nicht – so beginnt
 * eine umbrochene Versalzeile nicht mit „· SPARTE“ (`versalZeilen` setzt es vor „·“).
 */
import { expect, test } from "bun:test";
import PDFDocument from "pdfkit";
import { textUmbrochen, zeilenUmbrechen } from "./basis";

test("geschütztes Leerzeichen bricht nicht um: „·“ bleibt beim Wort davor, nichts fällt weg", () => {
  const doc = new PDFDocument();
  doc.fontSize(7);
  const text = "LANDESVERBANDSJUGENDSCHAU DES LANDESVERBANDS\u00a0· SPARTE";
  const zeilen = zeilenUmbrechen(doc, text, doc.widthOfString("LANDESVERBANDSJUGENDSCHAU DES LANDESVERBANDS") + 1);
  expect(zeilen.length).toBeGreaterThan(1);
  expect(zeilen.filter((z) => z.trimStart().startsWith("·"))).toEqual([]);
  expect(zeilen.join(" ").replace(/\s+/g, " ")).toBe(text.replace(/\s+/g, " "));
});

test("gewöhnliche Leerzeichen brechen weiter um", () => {
  const doc = new PDFDocument();
  doc.fontSize(7);
  expect(zeilenUmbrechen(doc, "EINS ZWEI DREI", doc.widthOfString("EINS ZWEI") + 1)).toEqual(["EINS ZWEI", "DREI"]);
});

test("Wörter mit Bindestrich bleiben ganz, wenn sie in eine Zeile passen („braun-gebändert“, nicht „braun-“ | „gebändert“)", () => {
  const doc = new PDFDocument({ size: "A5" }).font("Helvetica").fontSize(9);
  const text = "Deutsche Zwerg-Wyandotten braun-gebändert";
  expect(zeilenUmbrechen(doc, text, doc.widthOfString("Deutsche Zwerg-Wyandotten") + 1)).toEqual(["Deutsche Zwerg-Wyandotten", "braun-gebändert"]);
  // Ein Wort, das allein nicht passt, bricht zuerst am Bindestrich, erst dann mitten im Wort.
  const teile = Math.max(doc.widthOfString("silber-schwarz-"), doc.widthOfString("doppeltgesäumt")) + 1;
  expect(doc.widthOfString("silber-schwarz-doppeltgesäumt")).toBeGreaterThan(teile);
  expect(zeilenUmbrechen(doc, "silber-schwarz-doppeltgesäumt", teile)).toEqual(["silber-schwarz-", "doppeltgesäumt"]);
});

test("Text knapp über dem unteren Rand: pdfkit beginnt keine eigene Seite (Seitenwechsel bestimmt der Katalog)", () => {
  const doc = new PDFDocument({ size: "A5", margins: { top: 40, bottom: 40, left: 40, right: 40 }, bufferPages: true });
  const y = doc.page.height - doc.page.margins.bottom - 9; // weniger als eine Zeilenhöhe Platz
  textUmbrochen(doc, "161", 40, y, { breite: 100, groesse: 9, schrift: "Helvetica" });
  expect(doc.bufferedPageRange().count).toBe(1);
});
