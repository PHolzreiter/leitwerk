"""App „LeitWerk“ im Tablet der H145: Hinweis, solange LeitWerk nicht läuft, danach lädt die Seite von selbst.
Das Tablet der H145 ist nachgebaut (Klassen „Flappy Bird“, registerInstrument), in vier Bauarten, weil sein Aufbau von außen nicht feststeht."""
import sys, os, threading, time, functools
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from playwright.sync_api import sync_playwright
S = sys.argv[1]; HIER = os.path.dirname(os.path.abspath(__file__)); WURZEL = os.path.join(HIER, "..", "..", "..")
lies = lambda *p: open(os.path.join(WURZEL, *p), encoding="utf-8").read()
SYMBOL = lies("tools", "efb-app", "PackageSources", "LeitWerkPilot", "Assets", "app-icon.svg").strip().replace(' width="256" height="256"', "", 1)  # wie in hpg.rs
LW, TAB = 9060, 9061
APP = lies("src-tauri", "src", "leitwerk-app.js").replace("__ICON__", SYMBOL).replace("__URL__", f"http://127.0.0.1:{LW}/efb").replace("__MISSION__", "localhost:40510")
EFB = lies("src-tauri", "src", "efb.html")
fails = 0
def check(ok, w):
    global fails
    print(("OK    " if ok else "FEHLER"), w, flush=True); fails += 0 if ok else 1

# Bauarten: Adresse wird beobachtet oder nur beim Verbinden gelesen · Rahmen direkt oder im Schatten-DOM · absolut mit Leiste oder im Fluss
TABLET = """<!DOCTYPE html><html><body style="margin:0;background:#333"><style>.dock_item .icon{display:inline-block}</style><div class="dock_item"><div class="icon"><div style="width:80px;height:80px"></div></div></div><div id="dock"></div><div id="platz"></div><div id="leiste" onclick="window.tipps = (window.tipps || 0) + 1" style="position:absolute;left:30px;top:46px;width:900px;height:46px;background:#a33">Leiste</div><script>
const P = new URLSearchParams(location.search), SEHEN = P.get('sehen') === '1', SCHATTEN = P.get('schatten') === '1', STIL = P.get('fluss') === '1' ? 'display:block;margin:46px 0 0 30px;width:900px;height:600px;border:0' : 'position:absolute;left:30px;top:46px;width:900px;height:600px;border:0';
class Web extends HTMLElement {
  static get observedAttributes() { return SEHEN ? ['url'] : []; }
  connectedCallback() { this.Connected(); }
  Connected() { if (this.f) return; this.f = document.createElement('iframe'); this.f.style.cssText = STIL; (SCHATTEN ? this.attachShadow({ mode: 'open' }) : this).appendChild(this.f); setTimeout(() => { if (!SEHEN) this.f.src = this.getAttribute('url'); }, 0); }
  attributeChangedCallback(n, a, b) { if (this.f) this.f.src = b; }
}
class Dock extends HTMLElement { constructor(h) { super(); this.h = h; } connectedCallback() { this.innerHTML = this.h; } }
customElements.define('flappybird-app', class extends Web {}); customElements.define('flappybird-dock', class extends Dock { constructor() { super(''); } });
window.MISSION_APP = { geladen: 0, load_mission() { this.geladen++; } };
</script><script src="/leitwerk-app.js"></script><script>
window.registerInstrument = function (n, K) { const t = new K(); window.T = t; };
class Tablet { constructor() { this.config = { apps: [], dockIcons: [[], []] }; } }
window.registerInstrument('hx2-instrument', Tablet);
const auf = () => { const e = document.createElement(T.config.apps[0].ElementName); document.getElementById('platz').appendChild(e); return e; };
document.getElementById('dock').appendChild(new (T.config.dockIcons[1][0])());
</script></body></html>"""

class Ruhig(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def aus(self, typ, text):
        b = text.encode(); self.send_response(200); self.send_header("Content-Type", typ + "; charset=utf-8"); self.send_header("Access-Control-Allow-Origin", "*"); self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)
class Cockpit(Ruhig):
    def do_GET(self): self.aus("text/javascript", APP) if "leitwerk-app.js" in self.path else self.aus("text/html", TABLET)
efb_rufe = []
class LeitWerk(Ruhig):
    def do_GET(self):
        pfad = self.path.split("?")[0]
        if pfad == "/ping": return self.aus("text/plain", "leitwerk")
        if pfad == "/efb": efb_rufe.append(self.path); return self.aus("text/html", EFB)
        self.send_response(404); self.end_headers()
def an():
    ThreadingHTTPServer.allow_reuse_address = True
    s = ThreadingHTTPServer(("127.0.0.1", LW), LeitWerk); threading.Thread(target=s.serve_forever, daemon=True).start(); return s
def aus(s): s.shutdown(); s.server_close()

HIN = "() => { const e = window.APP, w = e.shadowRoot || e, h = w.querySelectorAll('.leitwerk-hinweis'), f = w.querySelector('iframe'); const r = (x) => { const q = x.getBoundingClientRect(); return [q.left, q.top, q.width, q.height].map(Math.round); }; return { n: h.length, t: h[0] ? h[0].textContent : '', gleich: h[0] ? String(r(h[0])) === String(r(f)) : null, src: f.src }; }"
seite_da = lambda g: any("/efb" in f.url and f.evaluate("() => !!document.querySelector('#app')") for f in g.frames if f is not g.main_frame and f.url.startswith("http"))
def warte(bed, sek=8):
    ende = time.time() + sek
    while time.time() < ende:
        try:
            if bed(): return True
        except Exception: pass
        g.wait_for_timeout(150)
    return False

tab = ThreadingHTTPServer(("127.0.0.1", TAB), Cockpit); threading.Thread(target=tab.serve_forever, daemon=True).start()
with sync_playwright() as p:
    b = p.chromium.launch(); fehler = []
    for name, q in [("Adresse beobachtet", "sehen=1"), ("Adresse nur beim Öffnen gelesen", "sehen=0"), ("Schatten-DOM", "sehen=1&schatten=1"), ("Rahmen im Fluss", "sehen=0&fluss=1")]:
        g = b.new_page(viewport={"width": 1000, "height": 760}); g.on("pageerror", lambda e: fehler.append(str(e)))
        g.goto(f"http://127.0.0.1:{TAB}/?{q}"); g.evaluate("() => { window.APP = auf(); }")
        check(warte(lambda: g.evaluate(HIN)["n"] == 1), f"{name}: LeitWerk läuft nicht, der Hinweis erscheint"); g.wait_for_timeout(700)
        h = g.evaluate(HIN); check("LeitWerk ist nicht gestartet" in h["t"] and "leitwerk.org" in h["t"] and h["gleich"], f"{name}: Text mit leitwerk.org, liegt genau über der Seite ({h['gleich']})")
        g.mouse.click(400, 60); check(g.evaluate("() => window.tipps === 1 && document.elementFromPoint(400, 60).id === 'leiste'"), f"{name}: Leiste des Tablets bleibt über dem Hinweis und bedienbar")
        if q == "sehen=1": g.screenshot(path=f"{S}/b118_hinweis.png")
        g.wait_for_timeout(2800); check(g.evaluate(HIN)["n"] == 1, f"{name}: Hinweis bleibt, nur einmal")
        s = an(); check(warte(lambda: seite_da(g) and g.evaluate(HIN)["n"] == 0), f"{name}: LeitWerk gestartet, die Seite kommt von selbst, der Hinweis ist weg")
        r = [f for f in g.frames if "/efb" in f.url][0].evaluate("() => new Promise((ja) => { const t = setTimeout(() => ja(null), 3000); addEventListener('message', (v) => { if (v.data && v.data.leitwerk === 'missionStand') { clearTimeout(t); ja(v.data); } }); parent.postMessage({ leitwerk: 'mission' }, '*'); })")
        check(r and r["bereit"] and g.evaluate("() => MISSION_APP.geladen") >= 1, f"{name}: „Verbinden“ in der nachgeladenen Seite erreicht das Tablet ({r})")
        # LeitWerk läuft schon beim Öffnen: kein Hinweis, Seite nur einmal geladen
        efb_rufe.clear(); g.goto(f"http://127.0.0.1:{TAB}/?{q}"); g.evaluate("() => { window.gab = 0; window.APP = auf(); new MutationObserver(() => { window.gab += (APP.shadowRoot || APP).querySelectorAll('.leitwerk-hinweis').length; }).observe(APP.shadowRoot || APP, { childList: true, subtree: true }); }")
        check(warte(lambda: seite_da(g)), f"{name}: LeitWerk läuft schon, die Seite ist gleich da"); g.wait_for_timeout(3200)
        check(g.evaluate("() => gab") == 0 and efb_rufe == ["/efb"], f"{name}: dabei kein Hinweis und kein zweites Laden ({efb_rufe})")
        aus(s); g.close()
    g = b.new_page(viewport={"width": 1000, "height": 760}); g.goto(f"http://127.0.0.1:{TAB}/?sehen=1"); g.evaluate("() => { window.APP = auf(); }"); warte(lambda: g.evaluate(HIN)["n"] == 1)
    g.evaluate("() => { APP.Connected(); APP.Connected(); }"); g.wait_for_timeout(1200); check(g.evaluate(HIN)["n"] == 1, "App mehrmals geöffnet: ein Hinweis, nicht mehrere")
    g.evaluate("() => { window.PINGS = 0; const o = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (/ping/.test(u)) PINGS++; return o.apply(this, arguments); }; APP.remove(); }"); g.wait_for_timeout(3000); g.evaluate("() => { PINGS = 0; }"); g.wait_for_timeout(3500)
    check(g.evaluate("() => PINGS") == 0, "App geschlossen: sie sucht nicht weiter nach LeitWerk")
    gr = g.evaluate("() => { const r = document.querySelector('#leitwerk_icon img').getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height)]; }"); check(gr == [80, 80], f"Symbol ist so groß wie die anderen ({gr})")
    d = g.evaluate("() => { const i = document.querySelector('#leitwerk_icon img'); return [i.complete, i.naturalWidth, decodeURIComponent(i.src).split(',').slice(1).join(',')]; }")
    check(d[0] and d[1] > 0 and d[2] == SYMBOL, "Symbol auf dem Startbildschirm wird gezeichnet und ist dasselbe wie in der EFB-App")
    check(not fehler, f"keine Fehler im Tablet ({fehler[:2]})"); b.close()
print("FERTIG FEHLER:", fails); sys.exit(1 if fails else 0)
