import "./testZufall";
import { klangLog, klangStufe, klangWechsel, KLANG_DATEIEN, telefonKlangJetzt, telefonKlangStarten, telefonKlangStoppen } from "./ui/telefonKlang";
import { klangPlan, leitungFuer, LeitungsFilter, verschlucken } from "./abfrage/leitung";
import { zustandUebernehmen } from "./net/spiegel";
import { funkVorleseZaehler } from "./ui/sprache";
import { tonZaehler } from "./ui/sprechfunk";
import { externText } from "./sim/engine";
import { falscheAdresseChance, falscheAdresseSperre, falscheAdresseZiehen } from "./sim/falscheAdresse";
import { funkGlaetten, funkHinweis } from "./ui/funkNamen";
import { statusFarbe, statusFarbenStarten } from "./ui/statusFarben";
import { zahlenAlsZiffern } from "./sim/funkErkennung";
import { fehlerLogStarten } from "./fehlerLog";
import { dienstHtml, dienstSchicht } from "./ui/panels/teile";
import { fahrzeugAmAnfang, fahrzeugUngefaehr } from "./sim/funkname";
import * as flughafen from "./sim/flughafen";
import * as dienst from "./sim/dienst";
fehlerLogStarten();
import { funkDienst, funkLiveAuftrag, funkPruefen, funkSpruchErzeugen, lageWissen, zerlegen, zusammensetzen } from "./abfrage/funkKi";
import { ohnePatientWort, sprechFrage } from "./abfrage/sprechfrage";
import { altersGruppe, antwortOhneKi, anruferAlter, anruferWaehlen, erinnerung, ortKandidaten, redetNoe, stimmBild, stimmKlang, stimmungText, systemPrompt } from "./abfrage/anrufer";
import { setLivePrefs, liveTesten, liveFunkSprechen, liveFunkVerstehen, liveMitschrift, STIMMEN_ALTER, stimmeFuer, ohneRegie, affektivMoeglich, affektivAbgelehnt } from "./abfrage/liveKi";
import { freisprechenStarten, sprachTor } from "./ui/freisprechen";
import { funkStimme, funkStimmenStarten } from "./ui/funkStimmen";
import { anrufKiStarten } from "./ui/anrufKi";
import { liveSprechStrom, liveFreisprechen, kiQuelleVon, stimmungHinweis, leitstelleHektisch } from "./abfrage/gespraech";
import { anruferAntwort, eroeffnen, fragen, fuellwortDosis, inAtemnot, kiVerlauf, kontext, ohneFrageEcho, ohneRollentausch, probeGespraech, vorwaermen } from "./abfrage/gespraech";
import { kiAntwortNeu, nachrichtArt } from "./abfrage/runde";
import { bereinigen, kiTest, satzEnde, setKiPrefs } from "./abfrage/ki";
import { alleFaelle, fallAktivSetzen, fallUndVariante, schwereVon, fallLoeschen, fallpaketExport, fallpaketImport, fallSpeichern } from "./abfrage/faelle";
import { entwurfAusKi, fallEditorOeffnen } from "./ui/fallEditor";
import { auftraegeFuer, ktAuftraege, testlaufAusfuehren, testlaufDateien, testlaufDialog } from "./ui/testlauf";
import { ktAntwortOhneKi, ktPrompt, ktPruefen, ktZusammenfassungFalsch } from "./abfrage/ktGespraech";
import { anweisungKern, anweisungPruefen, antwortKern, antwortPruefen, kernAntwort, schemaFrageZu, themenErkennen } from "./abfrage/verstehen";
import { zipOhneKompression } from "./platform";
import "./ui/schriften.css";
import "./style.css";
import "./ui/ws/dockview.css";
import "./ui/ws/arbeitsplatz.css";
import { segmenteGleiten } from "./ui/entwurf/segmente";
import { titelleisteEinrichten } from "./ui/titelleiste";
segmenteGleiten();
titelleisteEinrichten();
import { aktivitaetBauen as discordAktivitaet, beitrittPerLink, discordStarten, lageJetzt as discordLage } from "./ui/discord";
discordStarten();
import "./ui/modern.css";
import { store } from "./data/store";
import { anStrasse, AUSGANG_TEXT, einsatzAusgang, ENDEGRUND_TEXT, khZufahrtBei, sim } from "./sim/engine";
import { besatzungBei, personenBei } from "./sim/bewegung";
import { landeplatzLesen, zufahrtLesen, zufahrtText } from "./data/schema";
import { geoStatus, geoTest } from "./sim/geo";
import { toast } from "./ui/dom";
import { confirmDialog, openDialog } from "./ui/dialog";
import { checkOnStart, ensureGrundpaket } from "./ui/packsView";
import { setupSpielStatus } from "./ui/spielDialog";
import { autosaveStarten } from "./net/spielstand";
import { kiBeimStart } from "./abfrage/ki";
import { mp, umgebungPruefen, umgebungSetzen } from "./net/mehrspieler";
import { istPilot } from "./ui/pilot/modus";
import { inAlltag } from "./ui/pilot/patientAkte";
import { buchVorschlag, patientBlatt } from "./ui/pilot/patientBlatt";
import { aktivitaetBeobachten, statistikStarten, statistik as statistikWerte, _test as statistikTest, vorschau as statistikVorschau, zaehleTakt, summe as statistikSumme } from "./ui/statistik";
import { datenFrisch, flugsim } from "./ui/pilot/flugsim";
import { appVersion, onPacksChanged } from "./updates";
// Fenster (registrieren sich selbst)
import "./ui/panels/karte";
import "./ui/panels/einsatzliste";
import "./ui/panels/fahrzeuge";
import "./ui/panels/telefon";
import "./ui/panels/abfrage";
import "./ui/panels/masken";
import "./ui/panels/kommunikation";
import "./ui/panels/grosseinsatz";
import { AKV_SPALTEN_AK, akvZustand } from "./ui/khInfo";
import { akutVon } from "./data/klinik";
import { stellenLaden } from "./data/einsatzstellen";
import { speicherVollMelder } from "./speicherVoll";
import { istFeiertag, katKtOffen, katOffen, offenUm } from "./data/ortZeiten";
import { searchAddress } from "./sim/geo";
import { kategorienFuerOrtArt, ortGewicht, poiKategorien } from "./data/orte";
import { alleAnrufe, anrufAnnehmen, anrufAuflegen, anrufBeobachterStarten, anrufHalten, istMeins, meinGespraech, nehmeIchAn } from "./ui/panels/telefon";
import { setzeAbfrageAnsicht } from "./ui/abfrageAnsicht";
import { gesagteAdresse } from "./abfrage/adresseGesagt";
import { kapitelZumText } from "./ui/panels/notrufGefuehrt";
import { anordnungLaden, arbeitsplatzStarten, panelOeffnen, panelZeigen, VORLAGEN, vorlageAnwenden } from "./ui/ws/arbeitsplatz";
import { IST_HAUPT } from "./ui/ws/bus";
import { hauptmenueFrei, hauptmenueOffen, hauptmenueSchliessen, hauptmenueZeigen } from "./ui/hauptmenue";
import { mithelfenOeffnen } from "./ui/mithelfen";
import { dienstAktualisieren, dienstTeilenStarten } from "./net/dienstTeilen";
import { kontoProfil } from "./net/kontoWerte";
import { dienstKarteStarten } from "./ui/dienstKarte";
import { erfolgMelden, erfolgePruefen } from "./ui/erfolgMeldung";
import { kontoDialog, kontoStil } from "./ui/kontoDialog";
import { ticketDienstStarten, _test as ticketTest } from "./net/tickets";
import { abgleichen as kontoAbgleichen, kontoDienstStarten, offeneTage, onAbgleich, pruefsummeUndCode } from "./net/konto";
import { ablageAbgleichen } from "./ui/ablageStart";
import { eingebautAktivieren, teileBereinigen } from "./ui/codesaetze";
import * as ablage from "./net/ablage";
import * as spielstandOrdner from "./net/spielstandOrdner";
import { updateDienstStarten, updateInstallieren, updateTesten } from "./ui/updateDienst";
import { auswahl, fahrzeugZeigen, waehle } from "./ui/ws/auswahl";
import { geradeGeschlossen } from "./ui/escVorrang";
import { kuerzelAktion, kuerzelStarten, neuLadenSperren } from "./ui/ws/kuerzel";
import { hauptfensterStarten, nebenfensterVerbinden, nebenfensterWiederherstellen, startPanels } from "./ui/ws/nebenfenster";
import { anwenden, pers, setzePers } from "./ui/ws/persoenlich";
import { steuerleisteBauen } from "./ui/ws/steuerleiste";
import { dauerton, probehoeren, soundBeobachterStarten, synthRendern, tonLog, VORLAGEN as TON_VORLAGEN } from "./ui/sounds";
import { ausspracheOrte, funkAussprache, funkVorlesenStarten, ortHaken, sprachPrefs as sprachPrefsLesen, sprachTest, sprechText, testStimme } from "./ui/sprache";
import { orteImText, orteJetzt } from "./ui/ortNamen";
import { sprechNamen, standortText as funkStandortText, treffpunktWort, zielImText } from "./sim/funkOrte";
import { khAufnahmeOeffnen, luecken } from "./ui/khAufnahme";
import { sekZufall } from "./sim/sek";
import { altersgruppeVon, SYMPTOME, symptomAusDiagnose, symptomSuche, zuweisungBuchung, zuweisungRessourcen } from "./data/zuweisung";
import { fremdeSprache, mitschriftUnbrauchbar, funkStatistik, funkVorleseLaut, gruppeLaut, sprechStart, sprechStopp } from "./ui/sprechfunk";
import { dienstHoverEinrichten } from "./ui/dienstWoche";
import { protokollBeobachterStarten } from "./ui/protokollBeobachter";
import { joystickStarten } from "./ui/joystick";
import { protokollZeilen } from "./protokoll";
import { fragtObBenoetigt, sagtEintreffzeit, absichtErkennen, ohneKopf } from "./sim/funkAbsicht";
import { abwandeln } from "./sim/funkVielfalt";
import { dauerGesprochen, ohneVitalwerte } from "./sim/engine";
import { schonGefragt, wieGesagt } from "./abfrage/gespraech";
import { ktFeinschliff } from "./abfrage/ktGespraech";
import { dauerOffen, ktZeit, stationText, uhrzeitAus, zufallsDaten } from "./sim/kt";
import { jahreWort, khWo, khWohin, khZum, minutenWort } from "./sim/woerter";
import { schemaUebernehmen } from "./ui/importDialog";
import { ableitenIn, bestimmeCode, codeGesperrt, fallZiehen, fragenImAblauf, kapitelFuerAnrufer, optionenFuer, type Schema } from "./abfrage/schema";
import { allCodes } from "./sim/codes";
import { fallHinweise, faellePruefen } from "./abfrage/faellePruefen";
dienstHoverEinrichten();
protokollBeobachterStarten();
void joystickStarten();

// Für automatische Tests im Browser (…/?debug): Zugriff auf Simulation und Daten
if (location.search.includes("debug")) Object.assign(window, { __lw: { sim, store, mp, konto: { profil: kontoProfil, dialog: kontoDialog, melden: erfolgMelden, abgleichen: kontoAbgleichen, offeneTage, pruefsummeUndCode, tickets: ticketTest, mithelfen: mithelfenOeffnen }, statistik: { werte: statistikWerte, test: statistikTest, vorschau: statistikVorschau, zaehleTakt, summe: statistikSumme }, akte: { inAlltag, patientBlatt, buchVorschlag }, endegrund: { einsatzAusgang, ENDEGRUND_TEXT, AUSGANG_TEXT }, discord: { aktivitaet: discordAktivitaet, lage: discordLage, link: beitrittPerLink }, sprachTest, testStimme, sprechfunk: { statistik: funkStatistik, start: sprechStart, stopp: sprechStopp }, codesystemLaden: (s: Schema & { kt?: { codes?: unknown[]; abfrage?: unknown[] } }) => {
        // Test: ein Satz mit KT-Teil wird wie zwei getrennte Sätze geladen (RD + KT/SEK)
        const { kt, ...rd } = structuredClone(s);
        store.setKtSatz(kt?.codes?.length ? { name: "Test", ...kt } : null);
        schemaUebernehmen(rd as Schema, "test.json");
      }, pilotFunk: { fragtObBenoetigt, sagtEintreffzeit }, mitschriftUnbrauchbar, funkGlaetten, faellePruefen: () => faellePruefen(store.schema), fallHinweise, ohneFrageEcho, fuellwortDosis, ohneRollentausch, faelle: { alleFaelle, fallSpeichern, fallLoeschen, fallpaketExport, fallpaketImport, fallAktivSetzen }, fallEditorOeffnen, entwurfAusKi, sprechFrage, systemPrompt, kontext, erinnerung, kiVerlauf, ohnePatientWort, bereinigen, satzEnde, inAtemnot, kiAntwortNeu, kiTest, probe: probeGespraech, geoTest, vorwaermen, eroeffnen, nachrichtArt, ortKandidaten, testlauf: { auftraegeFuer, ktAuftraege, testlaufAusfuehren, testlaufDateien, testlaufDialog, zipOhneKompression }, kt: { ktPrompt, ktPruefen, ktZusammenfassungFalsch }, anruferAntwort, verstehen: { anweisungKern, anweisungPruefen, themenErkennen, antwortKern, antwortPruefen, kernAntwort, schemaFrageZu }, kiPrefsSetzen: setKiPrefs, live: { funkStimme, kiQuelleVon, setLivePrefs, liveTesten, liveFunkSprechen, liveFunkVerstehen, liveMitschrift, liveSprechStrom, liveFreisprechen }, panelZeigen, funkTest: { gruppeLaut, sprachPrefs: () => sprachPrefsLesen() }, funk: { funkPruefen, zerlegen, zusammensetzen, funkSpruchErzeugen, lageWissen, funkGlaetten, funkHinweis, zahlenAlsZiffern, orteJetzt, orteImText, funkAussprache, funkLiveAuftrag, stimmBild }, antwortOhneKi, anruferWaehlen, kh: { akvZustand, AKV_SPALTEN_AK, akutVon }, orte: { poiKategorien, ortGewicht, kategorienFuerOrtArt }, setzePers, stellen: { laden: stellenLaden }, suche: searchAddress, zeiten: { offenUm, istFeiertag, katOffen, katKtOffen }, zufahrt: { lesen: zufahrtLesen, text: zufahrtText, bei: khZufahrtBei }, tonZaehler, funkVorleseZaehler, stimmen: { anruferAlter, altersGruppe, stimmeFuer, STIMMEN_ALTER, stimmBild, redetNoe, stimmKlang, stimmungText, stimmungHinweis, leitstelleHektisch, ohneRegie, affektivMoeglich, affektivAbgelehnt }, toene: { log: tonLog, probe: probehoeren, rendern: synthRendern, vorlagen: TON_VORLAGEN, dauerton }, telefonKlang: { starten: telefonKlangStarten, stoppen: telefonKlangStoppen, jetzt: telefonKlangJetzt, log: klangLog, wechsel: klangWechsel, dateien: KLANG_DATEIEN, stufe: klangStufe, plan: klangPlan, leitung: leitungFuer, verschlucken, Filter: LeitungsFilter }, externText, spiegelUebernehmen: zustandUebernehmen, falscheAdresse: { ziehen: falscheAdresseZiehen, sperre: falscheAdresseSperre, chance: falscheAdresseChance }, landeplatz: { lesen: landeplatzLesen }, fuss: { anStrasse, besatzungBei, personenBei }, schemaFkt: { fragenImAblauf, bestimmeCode, codeGesperrt, kapitelFuerAnrufer, optionenFuer, ableitenIn, allCodes, fallZiehen }, startseite: { zeigen: hauptmenueZeigen, offen: hauptmenueOffen }, hauptmenue: { zeigen: hauptmenueZeigen, offen: hauptmenueOffen, schliessen: hauptmenueSchliessen }, update: { testen: updateTesten, installieren: updateInstallieren }, spielstaende: spielstandOrdner, ablage: { ...ablage, abgleichen: ablageAbgleichen }, dienstHtml, flughafen, dienst, sel: { waehle, fahrzeugZeigen, auswahl }, mpTest: { umgebungSetzen, umgebungPruefen }, sprechText, sek: { sekZufall }, abfrageAnsichtSetzen: setzeAbfrageAnsicht, kapitelZumText, gesagteAdresse, fragen, ktAntwortOhneKi, fallUndVariante, schwereVon, zuweisung: { altersgruppeVon, khAufnahmeOeffnen, luecken, symptomSuche, zuweisungBuchung, zuweisungRessourcen, symptomAusDiagnose, SYMPTOME }, protokollZeilen, funkAbsicht: { absichtErkennen, ohneKopf }, funkName: { fahrzeugAmAnfang, fahrzeugUngefaehr }, fremdeSprache, ausspracheOrte, dienstSchicht, funkOrte: { sprechNamen, standortText: funkStandortText, treffpunktWort, zielImText }, sprachTor, dauerGesprochen, abwandeln, pilotUi: { oeffnen: () => import("./ui/pilot/pilotView").then((m) => m.pilotOeffnen()) }, mithelfen: (o?: { reiter?: string }) => import("./ui/mithelfen").then((m) => m.mithelfenOeffnen(o as Parameters<typeof m.mithelfenOeffnen>[0])) } });

if (location.search.includes("debug")) void Promise.all([import("./ui/pegel"), import("./ui/sprechTasten"), import("./ui/sprache"), import("./ui/pilot/alarmToene"), import("./ui/pilot/tasten"), import("./ui/hauptmenue/bindung")]).then(([pegel, tasten, sprache, alarm, pilot, bindung]) =>
  Object.assign((window as unknown as { __lw: object }).__lw, { tonTasten: { pegel, tasten, sprache, alarm, pilot, bindung } }),
);
if (location.search.includes("debug")) void import("./ui/pilot/hangar").then((m) => Object.assign((window as unknown as { __lw: object }).__lw, { hangarOffen: () => m.hangarStand().offen }));
if (location.search.includes("debug")) Object.assign((window as unknown as { __lw: object }).__lw, { einrichtungAuto: () => import("./ui/pilot/einrichtung").then((m) => m.einrichtungAuto()), krankentransport: { ktFeinschliff, wieGesagt, schonGefragt, ohneVitalwerte, khWohin, khWo, khZum, stationText, ktZeit, uhrzeitAus, zufallsDaten, dauerOffen, minutenWort, jahreWort } });

async function watchGeo(): Promise<void> {
  const out = document.getElementById("geo-status");
  for (let i = 0; i < 60; i++) {
    try {
      const g = await geoStatus();
      if (out) out.textContent = `Straßennetz: ${g.roads} · Adressen: ${g.addresses}`;
      if (g.roads !== "laden" && g.addresses !== "laden") {
        if (g.roads.startsWith("Fehler") || g.addresses.startsWith("Fehler")) toast(`${g.roads} / ${g.addresses}`, "error");
        return;
      }
    } catch {
      return;
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
}

/** Statusfarben überall gleich: eigene (persönlich) → Leitstelle (Statusmodell) → Entwurf – siehe ui/statusFarben.ts */
function statusFarbenAnwenden(): void {
  const orig = sim.statusDef.bind(sim);
  sim.statusDef = ((k) => {
    const d = orig(k);
    return { ...d, farbe: statusFarbe(d.key) };
  }) as typeof sim.statusDef;
  statusFarbenStarten();
}

/** Beim Start: unlesbare Leitstelle oder fehlerhafte Notruf-Datei – LeitWerk läuft mit den eingebauten Daten, der Spieler erfährt es */
function ladeFehlerMelden(): void {
  const dialog = (title: string, absaetze: string[], actions: Parameters<typeof openDialog>[0]["actions"]) => {
    const body = document.createElement("div");
    for (const a of absaetze) {
      const p = document.createElement("p");
      p.style.cssText = "margin:0 0 10px;overflow-wrap:anywhere";
      p.textContent = a;
      body.appendChild(p);
    }
    openDialog({ title, body, actions });
  };
  const f = store.ladeFehler;
  if (f)
    dialog(
      "Deine gespeicherte Leitstelle ist beschädigt",
      [
        f.vorige
          ? "LeitWerk konnte deine gespeicherten Daten nicht lesen und verwendet deshalb die Fassung davor. Nur deine letzte Änderung kann fehlen. Deine Spielstände sind davon nicht betroffen."
          : "LeitWerk konnte deine gespeicherten Daten nicht lesen und ist deshalb mit den eingebauten Daten gestartet. Deine Spielstände sind davon nicht betroffen.",
        f.leer ? "Die Datei war leer, vermutlich nach einem Absturz oder Stromausfall." : f.kopie
          ? `Eine Kopie der beschädigten Datei ist aufgehoben: ${f.kopie}`
          : "Damit nichts verloren geht, wird die Datei nicht überschrieben. Was du jetzt an Einstellungen und Leitstellendaten änderst, wird deshalb nicht gespeichert. Starte LeitWerk noch einmal. Kommt die Meldung wieder, melde es uns über „Mithelfen“.",
        ...((f.kopie || f.leer) && !f.vorige ? ["Deine eigenen Dateien kannst du unter Einstellungen › Eigene Dateien wieder auswählen."] : []),
      ],
      [{ label: "Verstanden", kind: "primary" }],
    );
  if (store.schemaDefekt)
    dialog(
      "Deine Notruf-Datei hat einen Fehler",
      [
        "LeitWerk kann deine eigene Notruf-Datei nicht verwenden. Gespielt wird deshalb mit dem eingebauten Codesystem.",
        "Deine Datei wurde nicht gelöscht. Lade eine verbesserte Datei unter Einstellungen › Eigene Dateien › Notruf (RD) hoch, oder bleib beim eingebauten Codesystem.",
      ],
      [{ label: "Später" }, { label: "Beim eingebauten bleiben", kind: "primary", onClick: () => eingebautAktivieren("rd") }],
    );
  // Spielstand oder Spiel des Hosts mit fehlerhafter Notruf-Datei
  let war = store.schemaDefekt;
  store.onChange(() => {
    const ist = store.schemaDefekt;
    if (ist && !war && store.inSession) toast("Die Notruf-Datei in diesem Spiel hat einen Fehler. Es gilt das eingebaute Codesystem.", "error");
    war = ist;
  });
}

function kuerzelEinrichten(): void {
  kuerzelAktion("annehmen", () => {
    const l = alleAnrufe().filter((x) => x.anruf.status === "klingelt" && nehmeIchAn(x.typ));
    const x = l.find((y) => y.typ === "notruf") ?? l[0];
    if (!x) return false;
    void anrufAnnehmen(x.art, x.id);
  });
  kuerzelAktion("auflegen", () => {
    const m = meinGespraech();
    if (!m) return false;
    // zweimal Esc zum Schließen eines Menüs oder Verlassen eines Feldes: das zweite legt nicht auf, erst das nächste
    if (pers().kuerzel.auflegen === "Escape" && geradeGeschlossen()) return;
    anrufAuflegen(m.art, m.id);
  });
  kuerzelAktion("halten", () => {
    const m = meinGespraech();
    if (m) return anrufHalten(m.art, m.id);
    const g = alleAnrufe().find((x) => x.anruf.status === "gehalten" && istMeins(x.anruf));
    if (!g) return false;
    void anrufAnnehmen(g.art, g.id);
  });
  kuerzelAktion("fahrzeugSuchen", () => {
    panelZeigen("fahrzeuge");
    setTimeout(() => document.querySelector<HTMLInputElement>("[data-panel=fahrzeuge] .f-such input")?.focus(), 80);
  });
  kuerzelAktion("neuerEinsatz", () => {
    void sim
      .call("generiere")
      .then((e) => e && waehle("einsatz", e.id))
      .catch((err) => toast(String(err.message ?? err), "error"));
  });
  kuerzelAktion("einsatzliste", () => panelZeigen("einsatzliste"));
  kuerzelAktion("karte", () => panelZeigen("karte"));
  kuerzelAktion("funk", () => panelZeigen("funk"));
}

async function init(): Promise<void> {
  neuLadenSperren();
  anwenden();
  statusFarbenAnwenden();
  const hinweis = document.getElementById("start-hinweis");

  if (IST_HAUPT) {
    await store.load();
    store.beiSpeicherfehler = (t) => toast(t, "error");
    speicherVollMelder((t) => toast(t, "error"));
    hauptfensterStarten();
    void appVersion().then((v) => {
      const el = document.getElementById("app-version");
      if (el && v !== "Browser") el.textContent = `v${v}`;
    });
    await ensureGrundpaket();
    // Welche Krankenhäuser sind mit den installierten Straßenpaketen erreichbar?
    void sim.abdeckungAktualisieren();
    onPacksChanged(() => void sim.abdeckungAktualisieren());
    let khZaehler = store.list("hospitals").length;
    store.onChange(() => {
      const n = store.list("hospitals").length;
      if (n !== khZaehler) {
        khZaehler = n;
        void sim.abdeckungAktualisieren();
      }
    });
    sim.ich = mp.ich;
    updateDienstStarten();
    ticketDienstStarten();
    kontoStil();
    dienstKarteStarten();
    dienstTeilenStarten();
    onAbgleich(() => erfolgePruefen(true));
    kontoDienstStarten();
    teileBereinigen();
    void ablageAbgleichen();
  } else {
    if (hinweis) hinweis.textContent = "Verbinde mit dem Hauptfenster …";
    await nebenfensterVerbinden();
  }

  steuerleisteBauen(document.getElementById("steuerleiste")!);
  aktivitaetBeobachten();
  if (IST_HAUPT) {
    setupSpielStatus();
    mp.onMeldung((t) => toast(t));
    mp.onHostAnfrage(async (pid, name) => {
      const ok = await confirmDialog("Host-Rolle angefragt", `${name} möchte Host werden. Du spielst danach als Mitspieler weiter.`, "Übergeben");
      if (ok) mp.hostUebergeben(pid);
    });
    autosaveStarten();
    void watchGeo();
    statistikStarten({
      sim,
      lage: () => ({
        imSpiel: !!sim.state.laeuft && !hauptmenueOffen(),
        pilot: istPilot(),
        simDaten: datenFrisch() && flugsim.quelle !== "test",
        inDerLuft: !!flugsim.daten && !flugsim.daten.am_boden,
        modus: sim.mode,
        simulator: flugsim.quelle === "msfs" || flugsim.quelle === "xplane" ? flugsim.quelle : null,
        spieler: mp.status.rolle === "aus" ? 1 : mp.spieler.filter((x) => x.online).length,
      }),
      gezaehlt: () => {
        erfolgePruefen();
        dienstAktualisieren();
      },
      senden: () => pers().statistikSenden !== false && !!pers().statistikHinweis,
      aus: () => pers().statistikSenden === false,
      version: appVersion,
    });
    // Hinweis, dass die anonyme Statistik an ist (abschaltbar). Neue Spieler sehen ihn am Ende der Einführung; das Fenster kommt
    // nur, wenn sie nicht bis dorthin gegangen sind, und erst, wenn im Hauptmenü nichts anderes offen ist. Geschlossen = beantwortet.
    if (!pers().statistikHinweis && (!navigator.webdriver || /[?&]einf\b/.test(location.search))) {
      let frage: ReturnType<typeof openDialog> | null = null;
      const warten = window.setInterval(() => {
        if (frage && !frage.root.isConnected) setzePers({ statistikHinweis: true });
        if (pers().statistikHinweis) return window.clearInterval(warten);
        if (frage || !hauptmenueFrei() || !(pers().einfDispo || pers().einfPilot)) return;
        const p = document.createElement("div");
        p.innerHTML =
          "<p style='margin:0 0 10px'>LeitWerk zählt mit, wie lange du spielst und wie viele Einsätze du disponierst – mit verbundenem Discord-Konto zu sehen unter <b>Einstellungen › Mein Platz › Meine Statistik</b>.</p>" +
          "<p style='margin:0 0 10px'>Damit wir sehen, wie viel LeitWerk gespielt wird, schickt es einmal pro Stunde <b>nur diese Zahlen</b> an LeitWerk – anonym, mit einer zufälligen Kennung, die jeden Monat wechselt. Keine Namen, keine Orte, keine Gespräche.</p>" +
          "<p style='margin:0'>Du kannst das dort jederzeit ausschalten.</p>";
        frage = openDialog({ title: "Meine Statistik", body: p, actions: [{ label: "Ausschalten", onClick: () => setzePers({ statistikSenden: false }) }, { label: "Passt", kind: "primary" }] });
        frage.root.closest<HTMLElement>(".dlg-overlay")!.style.zIndex = "6000";
      }, 2000);
    }
  } else {
    document.getElementById("btn-spiel")?.setAttribute("hidden", "");
  }
  void kiBeimStart().catch((e) => console.warn("KI-Start", e));
  // klingelt ein Notruf, schreibt die KI schon die erste Antwort (kürzere Wartezeit beim Annehmen)
  sim.onChange(() => {
    if (!istPilot()) vorwaermen();
  });
  // Funk: was ich als Gesprächsführer sagen lassen muss, formuliert die KI hier (nur im Hauptfenster)
  if (IST_HAUPT) {
    const funkJetzt = () => funkDienst(sim.ich?.pid ?? mp.ich.pid);
    sim.onChange(funkJetzt);
    window.setInterval(funkJetzt, 1000);
  }

  arbeitsplatzStarten(document.getElementById("dock")!);
  if (!anordnungLaden()) {
    if (IST_HAUPT) await vorlageAnwenden(VORLAGEN[0]);
    else {
      const l = startPanels();
      for (const id of l.length ? l : ["karte"]) panelOeffnen(id.replace(/-\d+$/, ""), { id });
    }
  }
  hinweis?.remove();

  kuerzelEinrichten();
  kuerzelStarten();
  if (IST_HAUPT) {
    anrufBeobachterStarten();
    soundBeobachterStarten(sim, () => sim.ich?.name ?? mp.ich.name);
    funkVorlesenStarten(sim, funkVorleseLaut);
    ortHaken.glaetten = orteImText;
    freisprechenStarten();
    funkStimmenStarten();
    anrufKiStarten();
    // Hauptmenü bei jedem Programmstart (automatische Tests: nur mit ?start).
    // Weitere Programmfenster (zweiter Bildschirm) gehen erst auf, wenn das Spiel beginnt.
    const params = new URLSearchParams(location.search);
    if (!navigator.webdriver || params.has("start"))
      hauptmenueZeigen(() => {
        void nebenfensterWiederherstellen();
      });
    else void nebenfensterWiederherstellen();
    ladeFehlerMelden();
  }
}

void init().then(() => {
  if (IST_HAUPT) setTimeout(() => void checkOnStart(), 2500);
  // Einrichtung für MSFS und X-Plane: eigene Teile einbauen und aktuell halten (still, nur unter Tauri)
  if (IST_HAUPT) setTimeout(() => void import("./ui/pilot/einrichtung").then((m) => m.einrichtungAuto()).catch((e) => console.warn("Einrichtung", e)), 4000);
});
