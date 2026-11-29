/**
 * Eigene Käfigarten (Entscheidung 038): anlegen, ändern (Name, Mehrzahl, Zweck, Maß) und entfernen – auf der Seite
 * „Käfige“, nur für die Ausstellungsleitung. Gespeichert werden sie mit den Käfigmaßen der Schau.
 */
import { kaefigBezeichnung, kaefigMass, type EigenerKaefigTyp, type KaefigMasse } from "@schau/domain";
import { useState } from "react";
import { fehlerText } from "../lib";
import { useOberflaeche } from "../sprache";
import { trpc } from "../trpc";
import { Dialog, Eingabe, Feld, HilfeLink, Knopf, useFrage, useMeldung } from "../ui";

type Werte = { name: string; mehrzahl: string; fuer: string; breite: string; tiefe: string; hoehe: string };
const LEER: Werte = { name: "", mehrzahl: "", fuer: "", breite: "", tiefe: "", hoehe: "" };

/** Werte einer vorhandenen eigenen Art für das Formular. */
function werteVon(typ: EigenerKaefigTyp, masse: KaefigMasse): Werte {
  const m = masse[typ];
  const mass = kaefigMass(typ, masse);
  return { name: m?.name ?? "", mehrzahl: m?.mehrzahl ?? "", fuer: m?.fuer ?? "", breite: String(mass?.breite ?? ""), tiefe: String(mass?.tiefe ?? ""), hoehe: String(mass?.hoehe ?? "") };
}

/** Knopf „Eigene Käfigart anlegen“ mit Dialog. */
export function EigeneKaefigartAnlegen({ schauId }: { schauId: number }) {
  const tk = useOberflaeche().halle.eigeneKaefige;
  const [offen, setOffen] = useState(false);
  return (
    <>
      <Knopf className="print:hidden" onClick={() => setOffen(true)}>
        {tk.anlegen}
      </Knopf>
      <Dialog offen={offen} onSchliessen={() => setOffen(false)} titel={tk.titelNeu}>
        <Formular schauId={schauId} start={LEER} fertig={() => setOffen(false)} />
      </Dialog>
    </>
  );
}

/** Ändern und Entfernen einer eigenen Art (in ihrer Zeile der Tabelle „Käfigmaße und Bedarf“). */
export function EigeneKaefigartAktionen({ schauId, typ, masse }: { schauId: number; typ: EigenerKaefigTyp; masse: KaefigMasse }) {
  const tk = useOberflaeche().halle.eigeneKaefige;
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const { bestaetige } = useFrage();
  const [offen, setOffen] = useState(false);
  const name = kaefigBezeichnung(typ, masse);
  const entfernen = trpc.katalog.kaefigartEntfernen.useMutation({
    onSuccess: async () => {
      await Promise.all([utils.katalog.kaefigbedarf.invalidate(), utils.schau.get.invalidate(), utils.katalog.hallenplan.invalidate()]);
      meldung(tk.entfernt(name));
    },
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  return (
    <span className="flex flex-wrap gap-1 print:hidden">
      <Knopf variante="leise" className="min-h-8 px-2" onClick={() => setOffen(true)}>
        {tk.aendern}
      </Knopf>
      <Knopf
        variante="leise"
        className="min-h-8 px-2"
        laedt={entfernen.isPending}
        onClick={async () => {
          if (await bestaetige({ titel: tk.entfernenFrage(name), text: tk.entfernenText, knopf: tk.entfernen, gefahr: true })) entfernen.mutate({ schauId, typ });
        }}
      >
        {tk.entfernen}
      </Knopf>
      <Dialog offen={offen} onSchliessen={() => setOffen(false)} titel={tk.titelAendern(name)}>
        <Formular schauId={schauId} typ={typ} start={werteVon(typ, masse)} fertig={() => setOffen(false)} />
      </Dialog>
    </span>
  );
}

/** Name, Mehrzahl, Zweck und Innenmaß; speichert als neue oder vorhandene eigene Art. */
function Formular({ schauId, typ, start, fertig }: { schauId: number; typ?: EigenerKaefigTyp; start: Werte; fertig: () => void }) {
  const t = useOberflaeche();
  const tk = t.halle.eigeneKaefige;
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const [w, setW] = useState(start);
  const neu = async (text: string) => {
    await Promise.all([utils.katalog.kaefigbedarf.invalidate(), utils.schau.get.invalidate(), utils.katalog.hallenplan.invalidate()]);
    meldung(text);
    fertig();
  };
  const fehler = (e: unknown) => meldung(fehlerText(e), "fehler");
  const anlegen = trpc.katalog.kaefigartAnlegen.useMutation({ onSuccess: () => neu(tk.angelegt(w.name.trim())), onError: fehler });
  const aendern = trpc.katalog.kaefigartAendern.useMutation({ onSuccess: () => neu(tk.gespeichert), onError: fehler });
  const zahl = (x: string) => Number(x.replace(",", "."));
  const feld = (k: keyof Werte) => ({ value: w[k], onChange: (e: { target: { value: string } }) => setW({ ...w, [k]: e.target.value }) });
  const massFeld = (k: "breite" | "tiefe" | "hoehe", name: string) => (
    <Eingabe aria-label={t.halle.kaefige.inCm(name)} placeholder={name} inputMode="decimal" className="px-2 py-1" style={{ width: "5rem" }} {...feld(k)} />
  );
  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault();
        const mass = { breite: zahl(w.breite), tiefe: zahl(w.tiefe), hoehe: zahl(w.hoehe) };
        if (![mass.breite, mass.tiefe, mass.hoehe].every((n) => Number.isFinite(n) && n >= 10)) return meldung(t.halle.kaefige.masseFalsch, "fehler");
        const angaben = { schauId, name: w.name, mehrzahl: w.mehrzahl, fuer: w.fuer, mass };
        if (typ) aendern.mutate({ ...angaben, typ });
        else anlegen.mutate(angaben);
      }}
    >
      <Feld label={tk.name}>{(id) => <Eingabe id={id} required maxLength={40} placeholder={tk.namePlatzhalter} {...feld("name")} />}</Feld>
      <Feld label={tk.mehrzahl}>{(id) => <Eingabe id={id} maxLength={40} {...feld("mehrzahl")} />}</Feld>
      <Feld label={tk.fuer}>{(id) => <Eingabe id={id} maxLength={100} {...feld("fuer")} />}</Feld>
      <fieldset className="flex flex-col gap-1">
        <legend className="mb-1 text-sm font-semibold">{tk.mass}</legend>
        <span className="flex flex-wrap items-center gap-1">
          {/* bleibt deutsch: Einheit cm */}
          {massFeld("breite", t.halle.breite)} × {massFeld("tiefe", t.halle.tiefe)} × {massFeld("hoehe", t.halle.hoehe)} cm
        </span>
      </fieldset>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* bleibt deutsch (Anker im Handbuch) */}
        <HilfeLink abschnitt="eigene-käfigarten">{tk.hilfe}</HilfeLink>
        <span className="flex gap-2">
          <Knopf type="button" variante="leise" onClick={fertig}>
            {t.allgemein.abbrechen}
          </Knopf>
          <Knopf type="submit" variante="primaer" laedt={anlegen.isPending || aendern.isPending}>
            {t.allgemein.speichern}
          </Knopf>
        </span>
      </div>
    </form>
  );
}
