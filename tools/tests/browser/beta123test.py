# 1.0.9-beta (Tickets 39 bis 42): Anfunken – Rufname nach Klang, „RTW Langenlois“, erneuter Ruf, Rufname mit Ort dahinter, nachfragen statt raten.
# Aufruf: python3 beta123test.py <arbeitsordner> <web-build>
import subprocess, sys, time
from playwright.sync_api import sync_playwright
DIST = sys.argv[2]; PORT = 9123
srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT), "-d", DIST], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(1); fails = 0; logs = []
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w); fails += 0 if ok else 1
# Ruf auf frischem Funk; danach warten, bis das Fahrzeug sich gemeldet hat
RUF = r"""async ([roh, nochmal]) => { const s = window.__lw.sim, w = (ms) => new Promise((r) => setTimeout(r, ms));
  if (!nochmal) { s.state.funkGespraeche = []; }
  let fehler = ''; try { s.funkLeo(window.__lw.funkGlaetten(roh), null, true); } catch (e) { fehler = e.message; }
  const g = s.state.funkGespraeche[0]; if (!g) return { fehler, fz: null, texte: [] };
  for (let i = 0; i < 60 && g.status === 'leoRuft'; i++) await w(150);
  return { fehler, fz: s.state.fahrzeuge[g.fzId].funkrufname, name: g.funkname, status: g.status, texte: g.sprueche.map((x) => x.von + ': ' + x.text), wartet: !!g.ausstehend, anzahl: s.state.funkGespraeche.length }; }"""
try:
    with sync_playwright() as p:
        b = p.chromium.launch()
        A = b.new_context(viewport={"width": 1500, "height": 950}).new_page(); A.set_default_timeout(20000); A.on("pageerror", lambda e: logs.append(f"PAGEERROR {e}"))
        A.goto(f"http://localhost:{PORT}/?debug&seed=9123"); A.wait_for_timeout(2500)
        A.evaluate("() => { const s = window.__lw.sim; s.settings.generatorAktiv = false; s.settings.ktAktiv = false; s.state.naechster = { stabil: 1e15, dringend: 1e15, kritisch: 1e15 }; s.state.einsaetze = []; s.state.laeuft = true; }")
        namen = A.evaluate("() => { const s = window.__lw.sim, f = (n) => s.rufname(Object.values(s.state.fahrzeuge).find((x) => x.funkrufname === n)); return ['60/001', '60/002', '75/051', '75/001', '61/009'].map(f); }")
        check(namen == ["RTW Langenlois", "60/002", "RTW Gföhl", "75/001", "RTW St. Aegyd am Walde"], f"einziger RTW am Ort heißt nach dem Ort, mehrere nach der Nummer {namen}")
        A.evaluate("() => { const s = window.__lw.sim; for (const n of ['60/001', '75/051']) Object.values(s.state.fahrzeuge).find((x) => x.funkrufname === n).kt = { test: 1 }; window.__frei = s.kanalFrei; }")
        # 1) so hat Pauls PC bzw. Gemini es geschrieben → wer gemeint war
        for roh, soll in [("RTW Langenlois von LEO kommen", "60/001"), ("Atteve Langenlois von Leo, kommen.", "60/001"), ("60/001 RTW Langenlois von LEO, kommen", "60/001"), ("60 1 von Leo, kommen", "60/001"), ("61/001 von LEO, kommen", "60/001"),
                          ("RTW, Köl von Leo, kommen.", "75/051"), ("Ertivik fühl von Leo, kommen.", "75/051"), ("RTW Geföhl von Leo, kommen", "75/051"), ("LTV Gföhl von Leo, kommen", "75/051"), ("75/051 von LEO, kommen", "75/051"), ("61/009 von LEO, kommen", "61/009")]:
            r = A.evaluate(RUF, [roh, False]); letzt = r["texte"][-1] if r["texte"] else ""
            check(r["fz"] == soll and r["status"] == "offen" and not r["wartet"] and ("hört" in letzt or "kommen" in letzt) and not letzt.startswith("LEO"), f"„{roh}“ → {r['fz']}: {letzt} {r['fehler']}")
        # 2) unklar: nachfragen, niemand antwortet
        for roh, teil in [("Ja, der vil ich fühle von Leo Köln.", "nicht erkannt"), ("RTW Krems von LEO, kommen", "mehrere RTW"), ("51/601 von LEO, kommen", "nicht erkannt"), ("RTW Zistersdorf von LEO, kommen", "In Zistersdorf gibt es mehrere RTW")]:
            r = A.evaluate(RUF, [roh, False]); check(r["fz"] is None and teil in r["fehler"], f"„{roh}“ → {r['fehler'] or r['fz']}")
        # 3) noch einmal rufen im offenen Gespräch: das Fahrzeug meldet sich jedes Mal
        A.evaluate(RUF, ["60/001 von LEO, kommen", False])
        for i in (2, 3):
            A.wait_for_timeout(2500); r = A.evaluate(RUF, ["60/001 von LEO, kommen", True])
            check(r["anzahl"] == 1 and len(r["texte"]) == 2 * i and not r["texte"][-1].startswith("LEO"), f"{i}. Ruf im selben Gespräch wird beantwortet: {r['texte'][-1]}")
        # 4) Inhalt im Ruf wirkt weiter, „LEO“ allein wird wie bisher beantwortet
        r = A.evaluate("() => { const s = window.__lw.sim; const g = s.state.funkGespraeche[0]; g.sprichtBis = 0; s.funkLeo('LEO', null, true); return { a: g.ausstehend && g.ausstehend.fest, st: g.status }; }")
        check(r["st"] == "offen" and "verstanden" in (r["a"] or ""), f"nur „LEO“ gehört: {r['a']}")
        r = A.evaluate("() => { const s = window.__lw.sim; s.state.funkGespraeche = []; s.funkLeo('60/001 von LEO, was ist euer Status, kommen', null, true); return s.state.funkGespraeche[0].leoRuf.inhalt || ''; }")
        check("Status" in r, "Frage gleich im Ruf bleibt erhalten")
        # kurz gesagter Ort, „Sankt“, mehrere am Ort (Funde der Gegenprüfung)
        for roh, soll in [("RTW Gars von LEO, kommen", "58/071"), ("RTW Pöggstall von LEO, kommen", "62/601"), ("NEF Sankt Pölten von LEO, kommen", "73/099")]:
            r = A.evaluate(RUF, [roh, False]); check(r["fz"] == soll and r["status"] == "offen", f"„{roh}“ → {r['fz']} {r['name']} {r['fehler']}")
        for roh in ["RTW Gänserndorf von LEO, kommen", "KTW Gföhl von LEO, kommen"]:
            r = A.evaluate(RUF, [roh, False]); check(r["fz"] is None and ("mehrere RTW" in r["fehler"] or "keinen KTW" in r["fehler"]), f"„{roh}“ → {r['fehler'] or r['fz']}")
        # Storno mit dem Ortsnamen gilt dem Fahrzeug selbst, nicht einem Dritten
        r = A.evaluate("""() => ['60/001', 'RTW Langenlois', '60/001 RTW Langenlois'].map((n) => ['Storno, rückt ein', 'rückt ein', 'Storno für euch', 'NEF Krems ist alarmiert', 'wie ist euer Status'].map((t) => { const a = window.__lw.funkAbsicht.absichtErkennen(n + ', ' + t, { angesprochen: ['RTW Langenlois', '60/001', 'Rettungsdienst Ortsstelle Langenlois'] }); return a.art + (a.thema ? '/' + a.thema : ''); }))""")
        check(r[0] == r[1] == r[2] == ["storno", "storno", "storno", "info/naKommt", "frage/status"], f"mit Ortsname genauso verstanden wie mit der Nummer {r[1]}")
        # Frage oder Auftrag im zweiten Ruf, bevor sich das Fahrzeug gemeldet hat; einzelnes Wort vor „von LEO“
        r = A.evaluate("() => { const s = window.__lw.sim; s.state.funkGespraeche = []; s.funkLeo('60/001 von LEO, kommen', null, true); s.funkLeo('60/001 von LEO, wie ist euer Status, kommen', null, true); const a = s.state.funkGespraeche[0].leoRuf.inhalt || ''; s.state.funkGespraeche = []; s.funkLeo('60/001, Storno von LEO, kommen', null, true); return [a, s.state.funkGespraeche[0].leoRuf.inhalt || '', s.state.funkGespraeche.length]; }")
        check("Status" in r[0] and "Storno" in r[1], f"Auftrag im zweiten Ruf und „Storno von LEO“ gehen nicht verloren {r}")
        # Doppelnamen, „im Marchfelde“, bekannter Ort ohne RTW
        for roh, soll in [("RTW Schwarzenbach von LEO, kommen", "67/383"), ("RTW Leopoldsdorf im Marchfelde von LEO, kommen", "54/407"), ("RTW Mauerbach von LEO, kommen", None)]:
            r = A.evaluate(RUF, [roh, False]); check(r["fz"] == soll, f"„{roh}“ → {r['fz']} {r['fehler']}")
        # Ruf ohne „von LEO“ bei „St.“, und ein Satz über ein anderes Fahrzeug bleibt beim Partner
        r = A.evaluate("""async () => { const s = window.__lw.sim, w = (ms) => new Promise((x) => setTimeout(x, ms)), nr = (g) => g && s.state.fahrzeuge[g.fzId].funkrufname; s.state.funkGespraeche = [];
          s.funkLeo('60/001 von LEO, kommen', null, true); const g = s.state.funkGespraeche[0]; for (let i = 0; i < 60 && g.status === 'leoRuft'; i++) await w(150); await w(2500);
          s.funkLeo('RTW Gföhl kommt zu euch, Eintreffen 5 Minuten', null, true); const a = s.state.funkGespraeche.filter((x) => x.status !== 'ende').map(nr);
          await w(2500); s.funkLeo('RTW St.Veit an der Gölsen, Storno, rückt ein', null, true); return [a, s.state.funkGespraeche.map(nr)]; }""")
        check(r[0] == ["60/001"] and "61/381" in r[1], f"„RTW Gföhl kommt zu euch“ geht an den Partner, „RTW St.Veit an der Gölsen, Storno“ an ihn selbst {r}")
        # 5) Mitschrift der Cloud: wann hier nachgehört wird
        r = A.evaluate("() => ['LEO', 'Hier LEO.', '', '¿Qué?', 'LEO, Ende', '60/001 von LEO, kommen'].map(window.__lw.mitschriftUnbrauchbar)")
        check(r == [True, True, True, True, False, False], f"„LEO“ allein wird nachgehört, „LEO, Ende“ nicht {r}")
        b.close()
except Exception as e:
    print("FEHLER Ausnahme", e); fails += 1
finally:
    srv.terminate()
for l in logs: print(l); fails += 1
print("FEHLER:", fails)
