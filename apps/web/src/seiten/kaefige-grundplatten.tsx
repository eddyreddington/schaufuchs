/** Reiter „Grundplatten“ der Seite „Käfige“: Plattenmaß, Käfige je Platte, Etagen und kleinere Platten je Käfigart. */
import { ETAGEN_MAX, kaefigeJePlatte, kaefigMass, kaefigName, platteFuer, type KaefigTyp } from "@schau/domain";
import { useState } from "react";
import { fehlerText } from "../lib";
import { useOberflaeche } from "../sprache";
import { trpc, type Ausgabe } from "../trpc";
import { Abschnitt, Eingabe, Hinweis, Speicherleiste, useMeldung } from "../ui";

/**
 * Grundplatten: Maß der Platte, auf der die Käfige stehen, und wie viele Käfige einer Art auf einer Platte stehen
 * (leer = automatisch aus Platte und Käfigbreite). Gilt für den Hallenplan; dazu der Plattenbedarf je Käfigart.
 */
export function Grundplatten({ schauId, d, darf }: { schauId: number; d: Ausgabe["katalog"]["kaefigbedarf"]; darf: boolean }) {
  const t = useOberflaeche();
  const tk = t.halle.kaefige;
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const [je, setJe] = useState<Record<string, string>>(Object.fromEntries(Object.entries(d.jePlatte).map(([k, v]) => [k, String(v)])));
  // Etagen je Käfigart (leer = eine).
  const [et, setEt] = useState<Record<string, string>>(Object.fromEntries(Object.entries(d.etagen ?? {}).filter(([, v]) => (v ?? 1) > 1).map(([k, v]) => [k, String(v)])));
  // Kleinere Platten je Käfigart (Entscheidung 039): Längen in cm, mit Komma getrennt; leer = keine.
  const [kl, setKl] = useState<Record<string, string>>(Object.fromEntries(Object.entries(d.kleinePlatten ?? {}).filter(([, v]) => v?.length).map(([k, v]) => [k, v!.join(", ")])));
  // Plattenmaß je Käfigart: Länge und Tiefe in cm; beide leer = Vorgabe.
  const [eigen, setEigen] = useState<Record<string, { laenge: string; tiefe: string }>>(
    Object.fromEntries(Object.entries(d.plattenMass).flatMap(([k, v]) => (v ? [[k, { laenge: String(v.laenge), tiefe: String(v.tiefe) }]] : []))),
  );
  // Stand beim Laden bzw. letzten Speichern – für „Speichern“ oben rechts.
  const [stand, setStand] = useState(() => JSON.stringify({ je, eigen, et, kl }));
  const geaendert = darf && d.hatHalle && JSON.stringify({ je, eigen, et, kl }) !== stand;
  const speichern = trpc.katalog.plattenSetzen.useMutation({
    onSuccess: async () => {
      setStand(JSON.stringify({ je, eigen, et, kl }));
      await Promise.all([utils.katalog.kaefigbedarf.invalidate(), utils.katalog.hallenplan.invalidate(), utils.schau.get.invalidate()]);
      meldung(tk.grundplattenGespeichert);
    },
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  const zahl = (x: string) => Number(x.replace(",", "."));
  // Frühere einheitliche Platte: wird unverändert mitgespeichert, bestimmt aber nichts mehr.
  const platte = d.platte;
  const jePlatte = Object.fromEntries(Object.entries(je).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, Math.round(zahl(v))])) as Partial<Record<KaefigTyp, number>>;
  const plattenMass = Object.fromEntries(
    Object.entries(eigen)
      .filter(([, v]) => zahl(v.laenge) > 0 && zahl(v.tiefe) > 0)
      .map(([k, v]) => [k, { laenge: zahl(v.laenge), tiefe: zahl(v.tiefe) }]),
  ) as Partial<Record<KaefigTyp, { laenge: number; tiefe: number }>>;
  const etagen = Object.fromEntries(Object.entries(et).filter(([, v]) => v.trim() !== "").map(([k, v]) => [k, Math.min(ETAGEN_MAX, Math.max(1, Math.round(zahl(v)) || 1))])) as Partial<Record<KaefigTyp, number>>;
  // „140, 70“ → [140, 70]: ganze cm, durch Komma, Strichpunkt oder Leerzeichen getrennt, höchstens fünf.
  const laengen = (v: string) => v.split(/[\s,;]+/).filter(Boolean);
  const gueltig = (x: string) => /^\d+$/.test(x) && Number(x) >= 20 && Number(x) <= 1000;
  const kleinePlatten = Object.fromEntries(Object.entries(kl).map(([k, v]) => [k, laengen(v).filter(gueltig).map(Number).slice(0, 5)])) as Partial<Record<KaefigTyp, number[]>>;
  // „1,40“ (Meter mit Komma) würde zu 1 und 40 – lieber nicht speichern und darauf hinweisen.
  const klFalsch = Object.values(kl).some((v) => laengen(v).some((x) => !gueltig(x)) || laengen(v).length > 5);
  const halbVoll = Object.entries(eigen).some(([, v]) => (zahl(v.laenge) > 0) !== (zahl(v.tiefe) > 0));
  const typen = d.typen.filter((x) => x.typ !== "voliere");
  return (
    <Abschnitt titel={tk.grundplatten}>
      {!d.hatHalle && <Hinweis className="mb-3">{tk.erstHalle}</Hinweis>}
      <div className="overflow-x-auto">
        <table className="tabelle">
          <thead>
            <tr>
              <th scope="col">{tk.spalteKaefig}</th>
              <th scope="col">{tk.spaltePlatte}</th>
              <th scope="col" className="text-right">{tk.spalteAutoJePlatte}</th>
              <th scope="col">{t.halle.kaefigeJePlatte}</th>
              <th scope="col">{tk.spalteEtagen}</th>
              <th scope="col">{tk.spalteKleinePlatten}</th>
              <th scope="col" className="text-right">{tk.spaltePlatten}</th>
            </tr>
          </thead>
          <tbody>
            {typen.map((k) => {
              const mass = kaefigMass(k.typ as KaefigTyp, d.masse);
              const typ = k.typ as KaefigTyp;
              const name = kaefigName(typ, d.masse, t.fach);
              const auto = mass ? kaefigeJePlatte(typ, mass.breite, { platte, jePlatte: {}, plattenMass }) : null;
              const n = mass ? kaefigeJePlatte(typ, mass.breite, { platte, jePlatte, plattenMass }) : null;
              const vorgabe = mass ? platteFuer(typ, mass, { platte, jePlatte, plattenMass: {} }) : null;
              const wert = eigen[k.typ] ?? { laenge: "", tiefe: "" };
              return (
                <tr key={k.typ} className={k.gemeldet ? "" : "text-grau"}>
                  <td className="font-bold">{name}</td>
                  <td>
                    <span className="flex items-center gap-1">
                    <Eingabe
                      aria-label={tk.plattenlaengeFuer(name)}
                      inputMode="decimal"
                      placeholder={vorgabe ? String(vorgabe.laenge) : ""}
                      value={wert.laenge}
                      onChange={(e) => setEigen({ ...eigen, [k.typ]: { ...wert, laenge: e.target.value } })}
                      disabled={!darf}
                      className="px-2 py-1 text-sm"
                      style={{ width: "4.5rem" }}
                    />
                    ×
                    <Eingabe
                      aria-label={tk.plattentiefeFuer(name)}
                      inputMode="decimal"
                      placeholder={vorgabe ? String(vorgabe.tiefe) : ""}
                      value={wert.tiefe}
                      onChange={(e) => setEigen({ ...eigen, [k.typ]: { ...wert, tiefe: e.target.value } })}
                      disabled={!darf}
                      className="px-2 py-1 text-sm"
                      style={{ width: "4.5rem" }}
                    />
                    </span>
                  </td>
                  <td className="text-right">{auto ?? "–"}</td>
                  <td>
                    <Eingabe
                      aria-label={tk.jePlatteFuer(name)}
                      inputMode="numeric"
                      placeholder={auto != null ? String(auto) : ""}
                      value={je[k.typ] ?? ""}
                      onChange={(e) => setJe({ ...je, [k.typ]: e.target.value })}
                      disabled={!darf}
                      className="px-2 py-1 text-sm"
                      style={{ width: "4rem" }}
                    />
                  </td>
                  <td>
                    <Eingabe
                      aria-label={tk.etagenFuer(name)}
                      inputMode="numeric"
                      placeholder="1"
                      value={et[k.typ] ?? ""}
                      onChange={(e) => setEt({ ...et, [k.typ]: e.target.value })}
                      disabled={!darf}
                      className="px-2 py-1 text-sm"
                      style={{ width: "3.5rem" }}
                    />
                  </td>
                  <td>
                    <Eingabe
                      aria-label={tk.kleinePlattenFuer(name)}
                      placeholder={tk.kleinePlattenBeispiel}
                      value={kl[k.typ] ?? ""}
                      onChange={(e) => setKl({ ...kl, [k.typ]: e.target.value })}
                      disabled={!darf}
                      className="px-2 py-1 text-sm"
                      style={{ width: "7rem" }}
                    />
                  </td>
                  <td className="text-right">{n && k.gemeldet ? Math.ceil(k.gemeldet / (n * (etagen[typ] ?? 1))) : "–"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {halbVoll && <Hinweis className="mt-3">{tk.halbVoll}</Hinweis>}
      {klFalsch && <Hinweis className="mt-3">{tk.kleinePlattenFalsch}</Hinweis>}
      <Speicherleiste
        sichtbar={geaendert}
        onVerwerfen={() => {
          const alt = JSON.parse(stand) as { je: typeof je; eigen: typeof eigen; et: typeof et; kl: typeof kl };
          setJe(alt.je);
          setEigen(alt.eigen);
          setEt(alt.et);
          setKl(alt.kl);
        }}
        onSpeichern={() => !halbVoll && !klFalsch && speichern.mutate({ schauId, platte, jePlatte, plattenMass, etagen, kleinePlatten })}
        laedt={speichern.isPending}
        knopf={tk.grundplattenSpeichern}
      />
    </Abschnitt>
  );
}
