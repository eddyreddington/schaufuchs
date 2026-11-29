import { AUFSTELLER_STANDARD, verkleidungVon, type Aufsteller, istEigeneKaefigart, kaefigFuer, kaefigTypen, kaefigMass, kaefigName, kaefigNameLang, type KaefigMasse, type KaefigTyp, type OberflaecheTexte, serverText } from "@schau/domain";
import { useState, type ReactNode } from "react";
import { BILD_TYPEN } from "../ablage";
import { fehlerText } from "../lib";
import { useSchauId } from "../rahmen";
import { useIstAdmin } from "../rolle";
import { useOberflaeche, useSprache } from "../sprache";
import { trpc } from "../trpc";
import { EigeneKaefigartAktionen, EigeneKaefigartAnlegen } from "./kaefige-eigene";
import { Grundplatten } from "./kaefige-grundplatten";
import { Abschnitt, Auswahl, DateiAblage, Eingabe, FehlerAnzeige, Feld, Haken, HilfeLink, Hinweis, Knopf, Laden, Leer, ReiterLeiste, ReiterTafel, Seitenkopf, Speicherleiste, useMeldung, useReiter } from "../ui";

/**
 * Käfigbedarf für den Aufbau der Halle: je Käfiggröße, wie viele Tiere gemeldet und bestätigt sind und welche
 * Käfignummern (= Katalognummern) dazugehören. Darunter die Käfiggröße je Rasse – Abweichungen legt die
 * Ausstellungsleitung fest (z. B. große Hühnerrassen im Großkäfig).
 */
/** Name einer Käfigart wie `kaefigName`, die Bezeichnung (Stamm, Voliere …) in der Sprache der Oberfläche. */
export function kaefigNameIn(t: OberflaecheTexte, typ: KaefigTyp, masse?: KaefigMasse | null): string {
  return kaefigName(typ, masse, t.fach);
}

/** Wie `kaefigNameLang` (Maß mit Verwendungszweck), in der Sprache der Oberfläche. */
function kaefigNameLangIn(t: OberflaecheTexte, typ: KaefigTyp, masse?: KaefigMasse | null): string {
  return kaefigNameLang(typ, masse, t.fach);
}

/** Reiter der Seite (im Anker der Adresse, z. B. …/kaefige#grundplatten). */
const REITER = ["bedarf", "grundplatten", "aufsteller", "rassen"] as const;

export function Kaefige() {
  const t = useOberflaeche();
  const tk = t.halle.kaefige;
  const sprache = useSprache();
  const schauId = useSchauId();
  const istAdmin = useIstAdmin();
  const bedarf = trpc.katalog.kaefigbedarf.useQuery({ schauId });
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const regel = trpc.katalog.kaefigRegelSetzen.useMutation({
    onSuccess: () => utils.katalog.kaefigbedarf.invalidate(),
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  const [aktiv, waehlen] = useReiter(REITER);
  if (bedarf.error) return <FehlerAnzeige fehler={bedarf.error} nochmal={() => bedarf.refetch()} />;
  if (!bedarf.data) return <Laden />;
  const d = bedarf.data;
  /** Alle Bereiche bleiben geladen, nur einer ist sichtbar (gedruckt werden alle). */
  const tafel = (r: (typeof REITER)[number], inhalt: ReactNode) => (
    <ReiterTafel id={r} aktiv={aktiv === r} waehlen={waehlen}>
      {inhalt}
    </ReiterTafel>
  );
  const summe = (k: "gemeldet" | "bestaetigt") => d.typen.reduce((n, x) => n + x[k], 0);
  return (
    <div className="flex flex-col gap-6">
      <Seitenkopf
        titel={tk.titel}
        unter={tk.unter(summe("gemeldet"), summe("bestaetigt"))}
        // bleibt deutsch (Anker im Handbuch)
        hilfe="käfige-käfigbedarf"
        aktionen={<Knopf onClick={() => window.print()}>{tk.drucken}</Knopf>}
      />
      <ReiterLeiste
        reiter={[
          { id: "bedarf", label: tk.masseUndBedarf },
          { id: "grundplatten", label: tk.grundplatten },
          { id: "aufsteller", label: tk.aufsteller },
          { id: "rassen", label: tk.groesseJeRasse },
        ]}
        aktiv={aktiv}
        waehlen={waehlen}
        label={t.allgemein.bereiche}
      />
      {tafel(
        "bedarf",
        <Abschnitt titel={tk.masseUndBedarf} aktionen={istAdmin ? <EigeneKaefigartAnlegen schauId={schauId} /> : undefined}>
          <div className="overflow-x-auto">
            <table className="tabelle">
              <thead>
                <tr>
                  <th scope="col">{tk.spalteMass}</th>
                  <th scope="col">{tk.spalteFuer}</th>
                  <th scope="col">{tk.spalteRichtwert}</th>
                  <th scope="col" className="text-right">{tk.gemeldet}</th>
                  <th scope="col" className="text-right">{tk.bestaetigt}</th>
                  <th scope="col">{tk.spalteNummern}</th>
                </tr>
              </thead>
              <tbody>
                {d.typen.map((x) => (
                  <tr key={x.typ} className={x.gemeldet ? "" : "text-grau"}>
                    <td>
                      <MassZelle schauId={schauId} typ={x.typ as KaefigTyp} masse={d.masse} label={kaefigNameIn(t, x.typ as KaefigTyp, d.masse)} darf={istAdmin} />
                    </td>
                    <td className="text-sm">{kaefigFuer(x.typ, d.masse, t.fach)}</td>
                    <td className="text-sm text-grau">{istEigeneKaefigart(x.typ) ? t.halle.eigeneKaefige.eigen : t.fach.KAEFIG_RICHTWERT[x.typ]}</td>
                    <td className="text-right">{x.gemeldet}</td>
                    <td className="text-right">{x.bestaetigt}</td>
                    <td>{x.nummern || "–"}</td>
                  </tr>
                ))}
                <tr className="font-bold">
                  <td>{tk.zusammen}</td>
                  <td />
                  <td />
                  <td className="text-right">{summe("gemeldet")}</td>
                  <td className="text-right">{summe("bestaetigt")}</td>
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
          {(d.ohneKaefig > 0 || d.einzelwahl > 0) && (
            <p className="mt-3 text-sm text-grau">
              {[d.ohneKaefig > 0 ? tk.ohneKaefig(d.ohneKaefig) : "", d.einzelwahl > 0 ? (d.einzelwahl === 1 ? tk.einzelwahlEins : tk.einzelwahl(d.einzelwahl)) : ""].filter(Boolean).join(" ")}
            </p>
          )}
        </Abschnitt>,
      )}
      {tafel(
        "grundplatten",
        <Grundplatten key={`${d.platte.laenge}-${d.platte.tiefe}-${JSON.stringify(d.jePlatte)}-${JSON.stringify(d.plattenMass)}-${JSON.stringify(d.etagen)}-${JSON.stringify(d.kleinePlatten)}`} schauId={schauId} d={d} darf={istAdmin} />,
      )}
      {tafel(
        "aufsteller",
        <AufstellerFeld key={JSON.stringify(d.aufsteller)} schauId={schauId} aufsteller={d.aufsteller} darf={istAdmin} />,
      )}
      {tafel(
        "rassen",
        <Abschnitt titel={tk.groesseJeRasse}>
          {!istAdmin && <Hinweis className="mb-3">{tk.nurLeitung}</Hinweis>}
          {d.nachBloecken && d.nummernVergeben && (
            <Hinweis ton="warnung" className="mb-3">
              {d.festgeschrieben
                ? tk.nummernFest
                : tk.neuNummerieren}
            </Hinweis>
          )}
          {d.rassen.length === 0 ? (
            <Leer titel={tk.keineEinzeltiere} />
          ) : (
            <div className="overflow-x-auto">
              <table className="tabelle">
                <thead>
                  <tr>
                    <th scope="col">{tk.rasse}</th>
                    <th scope="col">{tk.sparte}</th>
                    <th scope="col" className="text-right">{t.allgemein.tiere}</th>
                    <th scope="col">{tk.kaefiggroesse}</th>
                    <th scope="col">{tk.vorschlag}</th>
                  </tr>
                </thead>
                <tbody>
                  {d.rassen.map((r) => (
                    <tr key={r.rasse}>
                      <td className="font-bold">{r.rasse}</td>
                      <td>{r.sparte}</td>
                      <td className="text-right">{r.anzahl}</td>
                      <td>
                        <Auswahl
                          aria-label={tk.groesseFuer(r.rasse)}
                          disabled={!istAdmin || regel.isPending}
                          value={r.typ === r.auto ? "" : r.typ}
                          onChange={(e) => regel.mutate({ schauId, rasse: r.rasse, typ: (e.target.value || null) as KaefigTyp | null })}
                          className="max-w-64"
                        >
                          <option value="">{tk.automatisch(kaefigNameLangIn(t, r.auto, d.masse))}</option>
                          {kaefigTypen(d.masse).filter((x) => x !== "stamm" && x !== "voliere" && x !== r.auto).map((x) => (
                            <option key={x} value={x}>{kaefigNameLangIn(t, x, d.masse)}</option>
                          ))}
                        </Auswahl>
                      </td>
                      <td className="text-sm">
                        {r.vorschlag && r.vorschlag.typ !== r.typ ? (
                          <span className="flex flex-wrap items-center gap-2">
                            <span title={serverText(r.vorschlag.grund, sprache)}>
                              {kaefigNameIn(t, r.vorschlag.typ, d.masse)} <span className="text-grau">({serverText(r.vorschlag.grund, sprache)})</span>
                            </span>
                            {istAdmin && (
                              <Knopf variante="leise" className="min-h-8 px-2" laedt={regel.isPending} onClick={() => regel.mutate({ schauId, rasse: r.rasse, typ: r.vorschlag!.typ })}>
                                {tk.uebernehmen}
                              </Knopf>
                            )}
                          </span>
                        ) : (
                          <span className="text-grau">–</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Abschnitt>,
      )}
    </div>
  );
}

/** Maß einer Käfigart: Anzeige, für die Ausstellungsleitung zum Ändern (drei Zahlen in cm) und zurück auf den Richtwert. */
function MassZelle({ schauId, typ, masse, label, darf }: { schauId: number; typ: KaefigTyp; masse: KaefigMasse; label: string; darf: boolean }) {
  const t = useOberflaeche();
  const tk = t.halle.kaefige;
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const [offen, setOffen] = useState(false);
  const jetzt = kaefigMass(typ, masse);
  const [wert, setWert] = useState({ breite: String(jetzt?.breite ?? ""), tiefe: String(jetzt?.tiefe ?? ""), hoehe: String(jetzt?.hoehe ?? "") });
  const setzen = trpc.katalog.kaefigMassSetzen.useMutation({
    onSuccess: () => {
      setOffen(false);
      void utils.katalog.kaefigbedarf.invalidate();
      void utils.schau.get.invalidate();
    },
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  const zahl = (x: string) => Number(x.replace(",", "."));
  // Eigene Art: Name und Maß ändern im Dialog, kein Richtwert.
  if (istEigeneKaefigart(typ))
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-bold">{label}</span>
        {darf && <EigeneKaefigartAktionen schauId={schauId} typ={typ} masse={masse} />}
      </span>
    );
  if (!offen)
    return (
      <span className="flex flex-wrap items-center gap-2">
        <span className="font-bold">{label}</span>
        {!masse[typ] && <span className="text-xs text-grau">{tk.richtwertKlammer}</span>}
        {darf && (
          <Knopf
            variante="leise"
            className="min-h-8 px-2 print:hidden"
            onClick={() => {
              // Immer die aktuell geltenden Maße zeigen (auch nach „Richtwert“ oder Änderung durch andere).
              setWert({ breite: String(jetzt?.breite ?? ""), tiefe: String(jetzt?.tiefe ?? ""), hoehe: String(jetzt?.hoehe ?? "") });
              setOffen(true);
            }}
          >
            {tk.masseAendern}
          </Knopf>
        )}
      </span>
    );
  const feld = (k: "breite" | "tiefe" | "hoehe", name: string) => (
    <Eingabe aria-label={tk.inCm(name)} placeholder={name} inputMode="decimal" value={wert[k]} onChange={(e) => setWert({ ...wert, [k]: e.target.value })} className="w-20 px-2 py-1 text-sm" />
  );
  return (
    <form
      className="flex flex-wrap items-center gap-1"
      onSubmit={(e) => {
        e.preventDefault();
        const mass = { breite: zahl(wert.breite), tiefe: zahl(wert.tiefe), hoehe: zahl(wert.hoehe) };
        if (![mass.breite, mass.tiefe, mass.hoehe].every((n) => Number.isFinite(n) && n >= 10)) {
          meldung(tk.masseFalsch, "fehler");
          return;
        }
        setzen.mutate({ schauId, typ, mass });
      }}
    >
      {/* bleibt deutsch: Einheit cm */}
      {feld("breite", t.halle.breite)} × {feld("tiefe", t.halle.tiefe)} × {feld("hoehe", t.halle.hoehe)} cm
      <Knopf variante="primaer" type="submit" className="min-h-8 px-2" laedt={setzen.isPending}>
        {t.allgemein.speichern}
      </Knopf>
      {masse[typ] && (
        <Knopf variante="leise" className="min-h-8 px-2" onClick={() => setzen.mutate({ schauId, typ, mass: null })}>
          {tk.richtwert}
        </Knopf>
      )}
      <Knopf variante="leise" className="min-h-8 px-2" onClick={() => setOffen(false)}>
        {t.allgemein.abbrechen}
      </Knopf>
    </form>
  );
}

/**
 * Aufsteller: Höhe der Gestelle unter den Grundplatten (cm) und ihre Verkleidung (an/aus, Farbe, Bild einer Plane) – für die
 * 3D-Ansicht des Hallenplans. Höhe leer = Vorgabe.
 */
function AufstellerFeld({ schauId, aufsteller, darf }: { schauId: number; aufsteller: Aufsteller; darf: boolean }) {
  const tk = useOberflaeche().halle.kaefige;
  const utils = trpc.useUtils();
  const meldung = useMeldung();
  const v = verkleidungVon(aufsteller);
  const anfang = { hoehe: aufsteller.hoehe === AUFSTELLER_STANDARD.hoehe ? "" : String(aufsteller.hoehe), an: v.an, farbe: v.farbe };
  const [wert, setWert] = useState(anfang.hoehe);
  const [an, setAn] = useState(anfang.an);
  const [farbe, setFarbe] = useState(anfang.farbe);
  const zahl = Number(wert.replace(",", "."));
  const falsch = wert.trim() !== "" && !(zahl >= 0 && zahl <= 300);
  const geaendert = darf && (wert.trim() !== anfang.hoehe || an !== anfang.an || farbe !== anfang.farbe);
  const neuLaden = () => Promise.all([utils.katalog.kaefigbedarf.invalidate(), utils.katalog.hallenplan.invalidate()]);
  const speichern = trpc.katalog.aufstellerSetzen.useMutation({
    onSuccess: async () => {
      await neuLaden();
      meldung(tk.aufstellerGespeichert);
    },
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  const bildSetzen = trpc.katalog.sockelBildSetzen.useMutation({
    onSuccess: async () => {
      await neuLaden();
      meldung(tk.logoGespeichert);
    },
    onError: (e) => meldung(fehlerText(e), "fehler"),
  });
  const bildWeg = trpc.katalog.sockelBildEntfernen.useMutation({ onSuccess: () => neuLaden(), onError: (e) => meldung(fehlerText(e), "fehler") });
  const los = () => !falsch && speichern.mutate({ schauId, aufsteller: { hoehe: wert.trim() === "" ? AUFSTELLER_STANDARD.hoehe : zahl, verkleidung: { an, farbe } } });
  const hochladen = async (datei: File | undefined) => {
    if (!datei) return;
    const b = await sockelBildVorbereiten(datei).catch(() => null);
    if (!b) return meldung(tk.bildUnlesbar, "fehler");
    bildSetzen.mutate({ schauId, ...b });
  };
  return (
    <Abschnitt titel={tk.aufsteller} aktionen={<HilfeLink abschnitt="hallenplan-3d">{tk.hilfeAufsteller}</HilfeLink>}>
      <div className="flex flex-wrap items-end gap-x-6 gap-y-4">
        <Feld label={tk.hoeheGrundplatte} fehler={falsch ? tk.hoeheFalsch : null}>
          {(id) => <Eingabe id={id} inputMode="decimal" placeholder={String(AUFSTELLER_STANDARD.hoehe)} value={wert} onChange={(e) => setWert(e.target.value)} disabled={!darf} style={{ width: "7rem" }} />}
        </Feld>
        <div className="pb-2">
          <Haken label={tk.sockelverkleidung} checked={an} onChange={setAn} disabled={!darf} />
        </div>
        <Feld label={tk.farbe}>
          {(id) => <input id={id} type="color" value={farbe} onChange={(e) => setFarbe(e.target.value)} disabled={!darf || !an} className="h-10 w-16 cursor-pointer rounded border border-linie bg-weiss disabled:opacity-50" />}
        </Feld>
      </div>
      <DateiAblage accept={BILD_TYPEN} onDatei={(d) => void hochladen(d)} deaktiviert={!darf || bildSetzen.isPending} className="mt-4 flex flex-wrap items-center gap-3">
        <span className="text-sm font-semibold">{tk.logoBanner}</span>
        {v.bildId != null ? <img src={`/datei/${schauId}/bild/${v.bildId}`} alt={tk.logo} className="h-12 max-w-[16rem] rounded border border-linie object-contain" /> : <span className="text-sm text-grau">{tk.keins}</span>}
        {darf && (
          <>
            <label className="cursor-pointer text-sm font-semibold text-band-dunkel underline">
              {v.bildId != null ? tk.anderesLogo : tk.logoHochladen}
              <input type="file" accept="image/png,image/jpeg" className="sr-only" disabled={bildSetzen.isPending} onChange={(e) => void hochladen(e.target.files?.[0]).finally(() => (e.target.value = ""))} />
            </label>
            {v.bildId != null && (
              <Knopf variante="leise" laedt={bildWeg.isPending} onClick={() => bildWeg.mutate({ schauId })}>
                {tk.logoEntfernen}
              </Knopf>
            )}
          </>
        )}
      </DateiAblage>
      <Speicherleiste
        sichtbar={geaendert}
        onVerwerfen={() => {
          setWert(anfang.hoehe);
          setAn(anfang.an);
          setFarbe(anfang.farbe);
        }}
        onSpeichern={los}
        laedt={speichern.isPending}
        knopf={tk.aufstellerSpeichern}
      />
    </Abschnitt>
  );
}

/**
 * Logo der Verkleidung vor dem Hochladen: höchstens 2000 Pixel. Ein PNG bleibt PNG (Transparenz – in 3D liegt es sauber auf
 * der weißen Plane), sonst JPEG auf weißem Grund. In 3D wird es ohnehin auf 512 px verkleinert.
 */
async function sockelBildVorbereiten(datei: File): Promise<{ base64: string; name: string }> {
  const bitmap = await createImageBitmap(datei);
  const f = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(bitmap.width * f));
  c.height = Math.max(1, Math.round(bitmap.height * f));
  const g = c.getContext("2d")!;
  const png = datei.type === "image/png";
  if (!png) {
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
  }
  g.drawImage(bitmap, 0, 0, c.width, c.height);
  bitmap.close();
  let blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, png ? "image/png" : "image/jpeg", 0.88));
  // Ein PNG, das zu groß würde: doch JPEG auf Weiß.
  if (png && blob && blob.size > 1.8 * 1024 * 1024) {
    g.globalCompositeOperation = "destination-over";
    g.fillStyle = "#ffffff";
    g.fillRect(0, 0, c.width, c.height);
    blob = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/jpeg", 0.88));
  }
  // bleibt deutsch (interner Fehler, nie angezeigt: der Aufrufer meldet „Das Bild lässt sich nicht lesen.“)
  if (!blob) throw new Error("Bild nicht lesbar");
  const base64 = await new Promise<string>((ok, nein) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => nein(new Error("Datei nicht lesbar")); // bleibt deutsch (intern, nie angezeigt)
    r.readAsDataURL(blob);
  });
  return { base64, name: `${datei.name.replace(/\.[^.]+$/, "")}.${blob.type === "image/png" ? "png" : "jpg"}` };
}
