/*
 * Patientenmonitor der Pilotenansicht (1.0.5-beta) – ein Baustein für PC, Handy und Tablet.
 *
 * Läuft auch im alten Browser des Tablets im Simulator („Coherent GT“): kein CSS-Grid, keine CSS-Variablen, kein calc(),
 * kein gap, JavaScript ohne neuere Schreibweisen (var, function, keine Pfeile, keine Vorlagen-Texte).
 *
 * window.LWMonitor.bauen(optionen) → { el, setzen(daten), ekg(kurven), uhr(text), zu() }
 *   optionen: ton {pumpe, drucker} = Adressen der Geräusche · laut() = Faktor 0–1 · bilder = höchste Bildrate ·
 *             druck = Bildpunkte je mm auf dem Ausdruck · eben = Element, über das sich der Ausdruck legt (sonst die Seite)
 *   daten:    { id (Zustand), pid (Patient), w (Messwerte aus patientWerte.ts), wer, datum, uhr, ausw (Systemauswertung auf den Ausdruck?) }
 *   kurven:   { id, fs, ii, lead {I…V6}, qrs [s], meta } – ii und lead als Int16 (µV) in Base64
 */
(function () {
  "use strict";
  /* Alle Klassen mit „lwm-“: der Monitor hängt auch in handy.html und efb.html, dort gibt es eigene kurze Namen (.k, .gr …) */
  var CSS =
    ".lwm{position:relative;background:#000;color:#e9ecf1;overflow:hidden;font-size:14px;line-height:1.3;-webkit-user-select:none;user-select:none;-webkit-font-feature-settings:'tnum';font-feature-settings:'tnum';font-variant-numeric:tabular-nums;text-align:left}" +
    ".lwm *{box-sizing:border-box}" +
    ".lwm-mk{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;height:34px;padding:0 16px;color:#9aa6b5;font-size:12.5px;white-space:nowrap}.lwm-mk>*{margin-left:12px}.lwm-mk>:first-child{margin-left:0}.lwm-sp{-webkit-flex:1 1 auto;flex:1 1 auto}.lwm-uhr{color:#fff;font-weight:600}" +
    ".lwm-meld{background:#ffd60a;color:#1a1500;font-weight:700;border-radius:3px;padding:2px 9px;font-size:12px;opacity:0;-webkit-transition:opacity .3s;transition:opacity .3s}.lwm-meld.da{opacity:1}" +
    ".lwm-akku{width:22px;height:11px;border:1.5px solid #9aa6b5;border-radius:3.5px;padding:1px;position:relative}.lwm-akku i{display:block;width:84%;height:100%;border-radius:1px;background:#fff}.lwm-akku b{position:absolute;right:-4px;top:2.5px;width:2px;height:3px;background:#9aa6b5}" +
    ".lwm-ob{display:-webkit-flex;display:flex;border-top:1px solid #1d242d}.lwm-cv{position:relative;-webkit-flex:1 1 auto;flex:1 1 auto;min-width:0;height:312px;overflow:hidden}.lwm-cv canvas{position:absolute;left:0;top:0;width:100%;height:312px}" +
    ".lwm-re{-webkit-flex:none;flex:none;width:218px}.lwm-re .lwm-f{height:92px}.lwm-re .lwm-f+.lwm-f{border-top:1px solid #1d242d}.lwm-re .lwm-f.lwm-gr{height:128px}" +
    ".lwm-un{display:-webkit-flex;display:flex;-webkit-flex-wrap:wrap;flex-wrap:wrap;border-top:1px solid #1d242d}.lwm-un .lwm-f{height:92px;padding:9px 13px;border-left:1px solid #1d242d;width:34%}.lwm-un .lwm-f:first-child{border-left:0}.lwm-un .lwm-b2{width:20%}.lwm-un .lwm-b3{width:23.5%}.lwm-un .lwm-b4{width:22.5%}" +
    ".lwm-f{position:relative;padding:9px 16px;overflow:hidden}" +
    ".lwm-o{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;font-size:13.5px;font-weight:700;line-height:18px;white-space:nowrap}.lwm-o small{font-size:11px;font-weight:400;color:#7c8897;margin-left:4px}.lwm-o b{border-radius:2px;margin-left:-5px;padding:0 5px;font-weight:700}" +
    ".lwm-herz{font-size:15px;opacity:.15;margin-left:6px;-webkit-transition:opacity .35s;transition:opacity .35s}.lwm-herz.an{opacity:1;-webkit-transition:none;transition:none}" +
    ".lwm-zl{display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;white-space:nowrap}" +
    ".lwm-w{font-size:52px;font-weight:600;letter-spacing:-.035em;line-height:1.08}.lwm-gr .lwm-w{font-size:76px;line-height:1.15}.lwm-un .lwm-w{font-size:42px;line-height:1.3}.lwm-un .lwm-w.lwm-k{font-size:38px;line-height:1.45}.lwm-w em{font-style:normal;font-size:18px;font-weight:400;letter-spacing:0;margin-left:9px;opacity:.7}" +
    ".lwm-g{position:relative;height:34px;margin-left:11px;padding-left:10px;font-size:12px;line-height:12px;color:#93a0b0}.lwm-g span{display:block}.lwm-g span+span{position:absolute;bottom:0;left:10px}.lwm-gr .lwm-g{height:50px;font-size:13px}.lwm-g i{position:absolute;left:0;top:0;bottom:0;width:3px;border-radius:1.5px;background:#333d49}.lwm-g u{position:absolute;left:-2.5px;width:8px;height:3px;margin-bottom:-1.5px;border-radius:1px;-webkit-transition:bottom .5s;transition:bottom .5s}" +
    ".lwm-z{position:absolute;right:14px;top:9px;font-size:14px;font-weight:600;color:#9aa6b5}" +
    ".lwm-f.al .lwm-o b{background:#ffd60a;color:#1a1500}.lwm-f.al .lwm-g{color:#ffd60a}.lwm-f.al .lwm-g u{background:#ffd60a!important}.lwm-f.al .lwm-w{-webkit-animation:lwm-al 1.8s ease-in-out infinite;animation:lwm-al 1.8s ease-in-out infinite}@-webkit-keyframes lwm-al{50%{opacity:.55}}@keyframes lwm-al{50%{opacity:.55}}" +
    ".lwm-f:before{content:'';position:absolute;left:0;right:0;top:0;bottom:0;background:#fff;opacity:0;-webkit-transition:opacity 1.6s;transition:opacity 1.6s;pointer-events:none}.lwm-f.neu:before{opacity:.16;-webkit-transition:none;transition:none}" +
    ".lwm-lst{position:relative;z-index:4;display:-webkit-flex;display:flex;border-top:1px solid #2f3945;background:#141a21}" +
    ".lwm-ta{-webkit-appearance:none;appearance:none;margin:0;padding:0;border:0;border-left:1px solid #2f3945;border-radius:0;font:inherit;text-align:left;cursor:pointer;position:relative;overflow:hidden;width:25%;height:60px;background:#1a212a;background:-webkit-linear-gradient(#1f2731,#171d25);background:linear-gradient(#1f2731,#171d25);box-shadow:inset 0 1px 0 rgba(255,255,255,.07);color:#f3f6fa;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;-webkit-justify-content:center;justify-content:center;-webkit-tap-highlight-color:transparent}.lwm-ta:first-child{border-left:0}" +
    ".lwm-ta>svg,.lwm-ta>span{position:relative;z-index:1}.lwm-ta svg{width:23px;height:23px;margin-right:12px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;-webkit-flex:none;flex:none}.lwm-ta b{display:block;font-size:15px;font-weight:700;line-height:1.2;white-space:nowrap}.lwm-ta small{display:block;font-size:11.5px;font-weight:400;color:#93a0b0;line-height:1.3;white-space:nowrap}" +
    ".lwm-ta:hover{background:#28323e}.lwm-ta:active{background:#0e1319;box-shadow:inset 0 3px 10px rgba(0,0,0,.75)}.lwm-ta:active>span,.lwm-ta:active>svg{-webkit-transform:translateY(1.5px);transform:translateY(1.5px)}.lwm-ta.ak small{color:#d5e4ff}.lwm-ta.offen{background:#1c5fd8}.lwm-ta:focus-visible,.lwm-st button:focus-visible,.lwm-wz button:focus-visible{outline:2px solid #5ea2ff;outline-offset:-2px}" +
    ".lwm-ta i{position:absolute;left:0;top:0;bottom:0;width:0;background:#2368e0;box-shadow:1px 0 0 #9cc2ff}.lwm-ta i.weg{opacity:0;-webkit-transition:opacity .35s;transition:opacity .35s}" +
    ".lwm-schacht{position:absolute;left:0;right:0;top:0;bottom:61px;overflow:hidden;pointer-events:none;z-index:3}.lwm-streif{position:absolute;top:100%;left:3%;right:3%}.lwm-streif canvas{display:block;width:100%;box-shadow:0 0 24px #000}" +
    ".lwm-pop{position:absolute;left:0;bottom:0;width:25%;min-width:150px;background:#1a212a;border:1px solid #37414f;border-bottom:0;padding-top:8px;-webkit-transform:translateY(102%);transform:translateY(102%);visibility:hidden;-webkit-transition:-webkit-transform .22s ease-out,visibility 0s .24s;transition:transform .22s ease-out,visibility 0s .24s;pointer-events:auto}.lwm-pop.lwm-int{left:50%}.lwm-pop.auf{-webkit-transform:none;transform:none;visibility:visible;-webkit-transition:-webkit-transform .22s ease-out;transition:transform .22s ease-out}" +
    ".lwm-pop p{font-size:11.5px;color:#93a0b0;text-align:center;margin:2px 0 6px}.lwm-st button{-webkit-appearance:none;appearance:none;font:inherit;text-align:left;cursor:pointer;width:100%;height:39px;margin:0;border:0;border-top:1px solid #2a333e;border-radius:0;background:none;display:-webkit-flex;display:flex;-webkit-align-items:center;align-items:center;padding:0 16px;color:#dfe6ee;font-size:15px;font-weight:600}.lwm-st button:hover{background:#2a3441}.lwm-st button:active{background:#0e1319}.lwm-st button.an{background:#1c5fd8;color:#fff}.lwm-st span{min-width:42px}.lwm-st i{height:5px;border-radius:1px;background:currentColor;opacity:.85}" +
    /* schmaler: Werte unten kleiner, dann in zwei Reihen */
    ".lwm.m .lwm-un .lwm-f{padding:9px 10px}.lwm.m .lwm-un .lwm-w{font-size:33px;line-height:1.6}.lwm.m .lwm-un .lwm-w.lwm-k{font-size:31px;line-height:1.7}.lwm.m .lwm-un .lwm-w em{font-size:15px;margin-left:6px}.lwm.m .lwm-un .lwm-g{margin-left:8px;height:30px;font-size:11px}" +
    ".lwm.s .lwm-un .lwm-f{height:76px;padding:8px 14px;width:55.5%}.lwm.s .lwm-un .lwm-b2,.lwm.s .lwm-un .lwm-b4{width:44.5%}.lwm.s .lwm-un .lwm-b3,.lwm.s .lwm-un .lwm-b4{border-top:1px solid #1d242d}.lwm.s .lwm-un .lwm-b3{border-left:0}.lwm.s .lwm-un .lwm-w,.lwm.s .lwm-un .lwm-w.lwm-k{font-size:33px;line-height:1.3}" +
    ".lwm.s .lwm-re{width:152px}.lwm.s .lwm-f{padding:8px 10px}.lwm.s .lwm-gr .lwm-w{font-size:54px;line-height:1.45}.lwm.s .lwm-w{font-size:42px;line-height:1.3}.lwm.s .lwm-g{margin-left:8px;height:30px;font-size:11px;padding-left:9px}.lwm.s .lwm-g span+span{left:9px}.lwm.s .lwm-gr .lwm-g{height:38px}" +
    ".lwm.s .lwm-ta{-webkit-flex-direction:column;flex-direction:column;text-align:center}.lwm.s .lwm-ta svg{width:17px;height:17px;margin:0}.lwm.s .lwm-ta b{font-size:12.5px;line-height:1.15}.lwm.s .lwm-ta small{font-size:10.5px;line-height:1.15}" +
    ".lwm.xs .lwm-re{width:132px}.lwm.xs .lwm-gr .lwm-w{font-size:44px;line-height:1.8}.lwm.xs .lwm-w{font-size:38px;line-height:1.4}.lwm.xs .lwm-un .lwm-f{padding:8px 9px}.lwm.xs .lwm-un .lwm-w,.lwm.xs .lwm-un .lwm-w.lwm-k{font-size:27px;line-height:1.5}.lwm.xs .lwm-un .lwm-w em{font-size:12px;margin-left:5px}.lwm.xs .lwm-mk{padding:0 10px}.lwm.xs .lwm-mk>*{margin-left:8px}.lwm.xs .lwm-mk>:first-child{margin-left:0}" +
    /* Ausdruck groß */
    ".lwm-weg{position:fixed;left:0;top:0;right:0;bottom:0;background:#0b0e12;color:#f3f6fa;z-index:99990;display:-webkit-flex;display:flex;-webkit-flex-direction:column;flex-direction:column}.lwm-weg *{box-sizing:border-box}.lwm-wz{display:-webkit-flex;display:flex;-webkit-flex:none;flex:none;background:#1a212a;border-bottom:1px solid #2f3945}.lwm-wz button{-webkit-appearance:none;appearance:none;margin:0;font:inherit;cursor:pointer;background:none;color:inherit;border:0;border-right:1px solid #2f3945;border-radius:0;min-width:58px;height:54px;padding:0 16px;font-size:15px;font-weight:600}.lwm-wz button.lwm-gr2{font-size:25px;font-weight:400}.lwm-wz button:hover{background:#28323e}.lwm-wz button:active{background:#0e1319}.lwm-wz button:disabled{opacity:.3;cursor:default;background:none}.lwm-wz span{line-height:54px;min-width:70px;text-align:center;border-right:1px solid #2f3945}.lwm-wz button.zu{margin-left:auto;border-right:0;border-left:1px solid #2f3945}" +
    ".lwm-fu{-webkit-flex:none;flex:none;padding:10px 12px;text-align:center;background:#1a212a;border-top:1px solid #2f3945}.lwm-fu button{-webkit-appearance:none;appearance:none;margin:0;font:inherit;cursor:pointer;height:44px;padding:0 22px;border:0;border-radius:9px;background:#3b8bff;color:#0b0e12;font-size:15px;font-weight:700}.lwm-fu button:hover{background:#5b9dff}" +
    ".lwm-bl{-webkit-flex:1 1 auto;flex:1 1 auto;overflow:auto;padding:12px;cursor:grab;min-height:0;-webkit-overflow-scrolling:touch}.lwm-blatt{margin:0 auto;box-shadow:0 10px 40px #000}.lwm-blatt canvas{display:block;width:100%}" +
    "@media(prefers-reduced-motion:reduce){.lwm-f.al .lwm-w{-webkit-animation:none;animation:none}.lwm-pop{-webkit-transition:none;transition:none}}";

  var ICON = {
    ton: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18.3 6.5a8 8 0 0 1 0 11"/>',
    rr: '<path d="M12 20a8 8 0 1 1 8-8"/><path d="M12 12l4-3.5"/><path d="M15.5 18.5l2 2 4-4.5"/>',
    int: '<circle cx="12" cy="13" r="7.5"/><path d="M12 9v4l2.5 2M9.5 2.5h5"/>',
    ekg: '<path d="M2.5 13h4l2-6 4 12 3-9 1.5 3h4.5"/>',
  };
  var FARBE = { hf: "#30e36b", spo2: "#3fd0ff", co2: "#ffe45c", rr: "#ff7d7d", af: "#c9b8ff", temp: "#ffffff", bz: "#ffa95c" };
  var NAME = { hf: "HF", spo2: "SpO₂", af: "AF", co2: "CO₂", rr: "RR", temp: "Temp", bz: "BZ" };
  var INTERVALL = [["AUS", 0], ["30 Sek", 30], ["1 Min", 60], ["2 Min", 120], ["5 Min", 300], ["10 Min", 600], ["30 Min", 1800]];
  /** Manschette aufpumpen und ablassen (s), Ausdruck (ms), Länge der Kurvenschleife (s, teilbar durch 6 und 20) */
  var PUMP = 4.3, AB = 4, DRUCK = 6300, SCHLEIFE = 60;
  var KANAELE = [["I", "V1"], ["II", "V2"], ["III", "V3"], ["aVR", "V4"], ["aVL", "V5"], ["aVF", "V6"]];

  function jetzt() { return window.performance && performance.now ? performance.now() : Date.now(); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function kl(el, name, an) { if (el.classList.contains(name) !== !!an) { if (an) el.classList.add(name); else el.classList.remove(name); } }
  function txt(el, s) { if (el.textContent !== s) el.textContent = s; }
  function komma(x) { return x.toFixed(1).replace(".", ","); }
  function klemm(x, u, o) { return Math.max(u, Math.min(o, x)); }
  function entpacken(b64) {
    var s = atob(b64), n = s.length >> 1, a = new Float32Array(n), i, v;
    for (i = 0; i < n; i++) { v = s.charCodeAt(2 * i) | (s.charCodeAt(2 * i + 1) << 8); a[i] = (v > 32767 ? v - 65536 : v) / 1000; }
    return a;
  }
  /** Pulston wie bei Pulsoxymetern: 100 % = 662 Hz, je 24 % weniger eine Oktave tiefer */
  function tonHz(s) { return 662 * Math.pow(2, (klemm(s, 40, 100) - 100) / 24); }

  function feld(id, einheit, mitGrenzen, cls, kompakt) {
    return '<div class="lwm-f ' + cls + '" data-lwf="' + id + '" style="color:' + FARBE[id] + '"><div class="lwm-o"><b>' + NAME[id] + "</b><small>" + einheit + "</small>" + (id === "hf" ? '<span class="lwm-herz">♥</span>' : "") + "</div>" +
      (mitGrenzen ? "" : '<div class="lwm-z"></div>') + '<div class="lwm-zl"><div class="lwm-w' + (kompakt ? " lwm-k" : "") + '">–</div>' +
      (mitGrenzen ? '<div class="lwm-g"><i><u style="background:' + FARBE[id] + '"></u></i><span></span><span></span></div>' : "") + "</div></div>";
  }
  function tasteHtml(id, name) { return '<button type="button" class="lwm-ta" data-lwt="' + id + '"><svg viewBox="0 0 24 24">' + ICON[id] + "</svg><span><b>" + name + "</b><small></small></span></button>"; }

  function bauen(opt) {
    opt = opt || {};
    if (!document.getElementById("lwm-css")) {
      var st = document.createElement("style");
      st.id = "lwm-css";
      st.appendChild(document.createTextNode(CSS));
      document.head.appendChild(st);
    }
    var Ctx = window.AudioContext || window.webkitAudioContext;
    var root = document.createElement("div"), i, h = "";
    root.className = "lwm";
    h = '<div class="lwm-mk"><span class="lwm-dat"></span><span class="lwm-meld"></span><span class="lwm-sp"></span><span class="lwm-uhr"></span><span class="lwm-akku"><i></i><b></b></span></div>' +
      '<div class="lwm-ob"><div class="lwm-cv"><canvas></canvas></div><div class="lwm-re">' + feld("hf", "/min", 1, "lwm-gr") + feld("spo2", "%", 1, "") + feld("co2", "mmHg", 1, "") + "</div></div>" +
      '<div class="lwm-un">' + feld("rr", "mmHg", 0, "lwm-b1", 1) + feld("af", "/min", 1, "lwm-b2") + feld("temp", "°C", 1, "lwm-b3") + feld("bz", "mg/dl", 1, "lwm-b4") + "</div>" +
      '<div class="lwm-schacht"><div class="lwm-streif"></div><div class="lwm-pop" data-lwp="ton"><p>' + (Ctx ? "Lautstärke" : "Hier nicht möglich") + '</p><div class="lwm-st">';
    for (i = Ctx ? 5 : 0; i >= 0; i--) h += '<button type="button" data-lwl="' + i + '"><span>' + (i || "AUS") + "</span>" + (i ? '<i style="width:' + i * 13 + '%"></i>' : "") + "</button>";
    h += '</div></div><div class="lwm-pop lwm-int" data-lwp="int"><p>RR-Intervall</p><div class="lwm-st">';
    for (i = INTERVALL.length - 1; i >= 0; i--) h += '<button type="button" data-lwi="' + INTERVALL[i][1] + '"><span>' + INTERVALL[i][0] + "</span></button>";
    h += '</div></div></div><div class="lwm-lst">' + tasteHtml("ton", "QRS-Ton") + tasteHtml("rr", "RR") + tasteHtml("int", "Intervall") + tasteHtml("ekg", "EKG") + "</div>";
    root.innerHTML = h;
    var q = function (s) { return root.querySelector(s); };
    var F = {}, felder = root.querySelectorAll("[data-lwf]");
    for (i = 0; i < felder.length; i++) F[felder[i].getAttribute("data-lwf")] = { el: felder[i], w: felder[i].querySelector(".lwm-w"), g: felder[i].querySelectorAll(".lwm-g span"), u: felder[i].querySelector(".lwm-g u"), z: felder[i].querySelector(".lwm-z") };
    var cv = q("canvas"), meld = q(".lwm-meld"), herz = q(".lwm-herz"), streif = q(".lwm-streif"), uhrEl = q(".lwm-uhr");

    var D = null, K = null, W = {}, PL = null, AT = null, ATEM = [];
    var start = jetzt(), letzt = -1, laut = 0, intv = 300, tRr = Infinity, tLang = 0, misst = 0, druckt = 0, laeufe = [], bildZeit = 0, breite = 0, taktZeit = 0, schrift = "", blattWeg = null, klang = null;

    // ---------------------------------------------------------------- Töne
    var ac = null, PUF = {}, wartet = {};
    function ton() {
      if (!Ctx) return null;
      try {
        if (!ac) {
          ac = new Ctx();
          ["pumpe", "drucker"].forEach(function (k) {
            var u = opt.ton && opt.ton[k];
            if (!u) return;
            var x = new XMLHttpRequest();
            x.open("GET", u, true);
            x.responseType = "arraybuffer";
            x.onload = function () { if (x.response && x.response.byteLength > 1000) ac.decodeAudioData(x.response, function (b) { PUF[k] = b; if (wartet[k]) { var v = wartet[k]; delete wartet[k]; if (jetzt() - v[1] < 1500) spiel(k, v[0]); } }, function () {}); };
            x.send();
          });
        }
        if (ac.resume) ac.resume();
      } catch (e) { ac = null; }
      return ac;
    }
    function faktor() { var f = opt.laut ? opt.laut() : 1; return f >= 0 ? f : 1; }
    function spiel(k, v) {
      M.toene.push(k);
      if (!ac) return;
      if (!PUF[k]) { wartet[k] = [v, jetzt()]; M.toene.pop(); return; }
      var s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = PUF[k]; g.gain.value = v * faktor(); s.connect(g); g.connect(ac.destination); s.start(0); klang = s;
    }
    /** laufendes Geräusch (Pumpe, Drucker) abbrechen – der Monitor ist zugeklappt oder weg */
    function still() { if (klang) { try { klang.stop(0); } catch (e) {} klang = null; } }
    function piep() {
      if (!laut || W.spo2 == null) return;
      M.pieps++;
      if (!ac) return;
      var t = ac.currentTime + 0.005, g = ac.createGain(), v = [0, 0.03, 0.07, 0.14, 0.26, 0.45][laut] * faktor() + 0.00001, f = tonHz(W.spo2), T = [[1, 1], [2, 0.22], [3, 0.1]], j, o, a;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006); g.gain.setValueAtTime(v, t + 0.075); g.gain.exponentialRampToValueAtTime(0.000005, t + 0.15); g.connect(ac.destination);
      for (j = 0; j < T.length; j++) { o = ac.createOscillator(); a = ac.createGain(); o.frequency.value = f * T[j][0]; a.gain.value = T[j][1]; o.connect(a); a.connect(g); o.start(t); o.stop(t + 0.16); }
    }

    // ---------------------------------------------------------------- Werte
    function setz(id, text, x) {
      var f = F[id], g = D && D.w.grenzen[id], al = false;
      if (f.w.innerHTML !== text) f.w.innerHTML = text;
      if (g && f.u) {
        al = x == null || x < g[0] || x > g[1];
        f.u.style.bottom = klemm(((x || 0) - g[0]) / (g[1] - g[0]), 0, 1) * 100 + "%";
        txt(f.g[0], id === "temp" ? komma(g[1]) : String(g[1]));
        txt(f.g[1], id === "temp" ? komma(g[0]) : String(g[0]));
      }
      kl(f.el, "al", al);
    }
    function wandern(x, ziel, weit) {
      var y = x + (Math.random() < 0.5 ? -1 : 1) * (Math.random() < 0.65 ? 1 : 0);
      if (Math.random() < 0.35) y += y < ziel ? 1 : y > ziel ? -1 : 0;
      return klemm(y, ziel - weit, ziel + weit);
    }
    /** Atemzüge der ganzen Schleife im Voraus, daraus die CO₂-Kurve (50 Werte je Sekunde) */
    function atmen() {
      var w = D.w, s = (w.ekg.seed % 100000) * 7919 + 13, T, t, d, fest = w.co2.form === "beatmet", n = 66 * 50, k, b, v, u, ein, y, x, st, j = 0;
      function z() { s = (s * 16807) % 2147483647; return s / 2147483647; }
      ATEM = []; AT = new Float32Array(n);
      if (!w.af) return;
      T = 60 / w.af;
      for (t = -T * z(); t < 66; t += d) { d = fest ? T : T * (0.9 + 0.2 * z()); ATEM.push({ t: t, d: d, et: Math.max(4, w.co2.et + (fest ? 0 : Math.round(z() * 4 - 2))) }); }
      for (k = 0; k < n; k++) {
        t = k / 50;
        while (j < ATEM.length - 1 && ATEM[j + 1].t <= t) j++;
        b = ATEM[j]; v = ATEM[j - 1]; u = t - b.t; ein = b.d * (fest ? 0.36 : 0.4);
        if (u < ein) y = u < 0.04 && v ? v.et : Math.exp(-Math.max(0, u - 0.04) / 0.055) * (v ? v.et : 0);
        else {
          x = (u - ein) / (b.d - ein);
          if (w.co2.form === "hai") y = (b.et * (1 - Math.exp(-1.9 * x))) / (1 - Math.exp(-1.9));
          else { st = Math.min(0.09, (b.d - ein) * 0.12); y = b.et * (1 - Math.exp(-(u - ein) / st)) * (0.9 + 0.1 * x); }
        }
        AT[k] = y;
      }
    }
    /** Pulskurve aus den Schlägen */
    function plethBauen() {
      var n = 66 * 50, k, t, b, u, m;
      PL = new Float32Array(n);
      if (!K || !D || D.w.spo2 == null) return;
      for (b = 0; b < K.qrs.length; b++) for (k = Math.max(0, Math.floor((K.qrs[b] - 0.1) * 50)), m = Math.min(n, k + 90); k < m; k++) { t = k / 50; u = t - K.qrs[b] - 0.22; PL[k] += Math.exp(-Math.pow((u - 0.14) / 0.075, 2)) + 0.42 * Math.exp(-Math.pow((u - 0.36) / 0.11, 2)); }
    }
    function rrZeigen(neu) {
      var w = D.w;
      if (w.sys == null) { setz("rr", "–"); kl(F.rr.el, "al", 1); }
      else {
        if (neu) { W.sys = w.sys + Math.round(Math.random() * 8 - 4); W.dia = w.dia + Math.round(Math.random() * 6 - 3); }
        setz("rr", W.sys + "/" + W.dia + "<em>(" + Math.round((W.sys + 2 * W.dia) / 3) + ")</em>");
        kl(F.rr.el, "al", W.sys < w.grenzen.sys[0] || W.sys > w.grenzen.sys[1]);
      }
      planen();
    }
    function planen() { tRr = intv ? jetzt() + intv * 1000 : Infinity; }
    function restZeit() {
      if (misst) return;
      var r = Math.max(0, Math.ceil((tRr - jetzt()) / 1000));
      txt(F.rr.z, intv && isFinite(r) ? Math.floor(r / 60) + ":" + (r % 60 < 10 ? "0" : "") + (r % 60) : "–");
    }
    function meldung() {
      var t = "", R = ["hf", "spo2", "co2", "rr", "af"], j, id, x, g;
      if (D.w.still) t = { vf: "Kammerflimmern", asystolie: "Asystolie" }[D.w.ekg.fall] || "Kein Puls";
      else for (j = 0; j < R.length && !t; j++) {
        id = R[j];
        if (!F[id].el.classList.contains("al")) continue;
        x = id === "rr" ? W.sys : W[id]; g = D.w.grenzen[id === "rr" ? "sys" : id];
        t = NAME[id] + (x < g[0] ? " zu niedrig" : " zu hoch");
      }
      if (t) txt(meld, t);
      kl(meld, "da", !!t);
    }
    function takt() {
      var w = D.w, n = jetzt(), t = ((n - start) / 1000) % SCHLEIFE, l = [], z = [], s = 0, j;
      if (!w.still) {
        // Herzfrequenz: wirklich gemessen aus den letzten Schlägen der laufenden Kurve
        if (K) for (j = 0; j < K.qrs.length && K.qrs[j] <= t; j++) l.push(K.qrs[j]);
        l = l.slice(-7);
        W.hf = l.length > 3 ? Math.round((60 * (l.length - 1)) / (l[l.length - 1] - l[0])) : w.hf;
        setz("hf", String(W.hf), W.hf);
        if (n > tLang) { tLang = n + 2500 + Math.random() * 2500; W.spo2 = Math.min(100, wandern(W.spo2, w.spo2, 1)); }
        setz("spo2", String(W.spo2), W.spo2);
      } else { W.hf = 0; W.spo2 = null; setz("hf", "–", null); setz("spo2", "–", null); }
      for (j = 0; j < ATEM.length && ATEM[j].t + ATEM[j].d <= t; j++) z.push(ATEM[j]);
      z = z.slice(-5);
      if (z.length > 1) { for (j = 0; j < z.length; j++) s += z[j].d; W.af = Math.round((60 * z.length) / s); W.co2 = z[z.length - 1].et; }
      setz("af", String(W.af), W.af); setz("co2", String(W.co2), W.co2);
      meldung();
      if (!misst && n > tRr) return messen(false);
      restZeit();
    }

    // ---------------------------------------------------------------- Leiste
    function knopf(id) { return q('[data-lwt="' + id + '"]'); }
    function leiste() {
      function s(id, t, an) { var b = knopf(id); txt(b.querySelector("small"), t); kl(b, "ak", an); }
      var n = "Aus", j, L;
      for (j = 1; j < INTERVALL.length; j++) if (INTERVALL[j][1] === intv) n = INTERVALL[j][0];
      s("ton", laut ? "Stufe " + laut : "Aus"); s("rr", misst ? "misst …" : "Messen", misst); s("int", n); s("ekg", druckt ? "druckt …" : "Drucken", druckt);
      kl(knopf("ton"), "offen", pop("ton").classList.contains("auf")); kl(knopf("int"), "offen", pop("int").classList.contains("auf"));
      L = root.querySelectorAll(".lwm-st button");
      for (j = 0; j < L.length; j++) kl(L[j], "an", L[j].hasAttribute("data-lwl") ? +L[j].getAttribute("data-lwl") === laut : +L[j].getAttribute("data-lwi") === intv);
      if (D) restZeit();
    }
    function pop(id) { return q('[data-lwp="' + id + '"]'); }
    function popsZu() { kl(pop("ton"), "auf", 0); kl(pop("int"), "auf", 0); }
    function hoch(el, attr) { while (el && el !== root) { if (el.hasAttribute && el.hasAttribute(attr)) return el; el = el.parentNode; } return null; }
    root.addEventListener("click", function (ev) {
      if (!D) return;
      var l = hoch(ev.target, "data-lwl"), n = hoch(ev.target, "data-lwi"), b = hoch(ev.target, "data-lwt"), id, war;
      if (l || n) {
        if (l) { laut = +l.getAttribute("data-lwl"); if (laut) { ton(); piep(); } }
        else { intv = +n.getAttribute("data-lwi"); planen(); }
        leiste();
        // nach der Auswahl geht das Fenster von selbst zu
        setTimeout(function () { popsZu(); leiste(); }, 220);
        return;
      }
      if (hoch(ev.target, "data-lwp")) return;
      id = b && b.getAttribute("data-lwt"); war = (id === "ton" || id === "int") && pop(id).classList.contains("auf");
      popsZu();
      if ((id === "ton" || id === "int") && !war) kl(pop(id), "auf", 1);
      if (id === "rr" && !misst) messen(true);
      if (id === "ekg" && !druckt && K) drucken();
      leiste();
    });
    function fuellen(id, ms, fertig) {
      var l = document.createElement("i"), b = knopf(id);
      b.insertBefore(l, b.firstChild);
      laeufe.push({ el: l, t0: jetzt(), ms: ms, fertig: fertig });
    }
    /** Manschette: aufpumpen, langsam ablassen, dann steht der neue Wert da */
    function messen(selbst) {
      if (selbst) ton();
      if (selbst || laut) spiel("pumpe", 0.55);
      misst = jetzt();
      fuellen("rr", (PUMP + AB) * 1000, function () { misst = 0; rrZeigen(true); leiste(); });
      kl(F.rr.el, "al", 0); txt(F.rr.z, ""); leiste();
    }
    function drucken() {
      druckt = 1; ton(); spiel("drucker", 0.5);
      var c = ausdruck();
      streif.innerHTML = ""; streif.appendChild(c);
      fuellen("ekg", DRUCK, function () { druckt = 0; leiste(); streif.innerHTML = ""; streif.style.webkitTransform = streif.style.transform = "none"; zeigen(c); });
    }
    function laufen(n) {
      var j, x, p;
      for (j = laeufe.length - 1; j >= 0; j--) {
        x = laeufe[j]; p = Math.min(1, (n - x.t0) / x.ms); x.el.style.width = p * 100 + "%";
        if (p < 1) continue;
        laeufe.splice(j, 1); x.el.className = "weg"; (function (el) { setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 380); })(x.el);
        x.fertig();
      }
      if (misst) {
        var u = (n - misst) / 1000, ober = (D.w.sys || 160) + 35, unter = (D.w.dia || 40) - 15;
        txt(F.rr.w, String(Math.round(klemm(u < PUMP ? (ober * u) / PUMP : ober - ((u - PUMP) * (ober - unter)) / AB, 0, 300))));
      }
      if (druckt && streif.firstChild) { for (j = 0; j < laeufe.length; j++) if (laeufe[j].ms === DRUCK) p = (n - laeufe[j].t0) / DRUCK; streif.style.webkitTransform = streif.style.transform = "translateY(" + -klemm(p || 0, 0, 1) * 100 + "%)"; }
    }

    // ---------------------------------------------------------------- Kurven
    function malen(n) {
      var d = Math.min(2, window.devicePixelRatio || 1), B = cv.parentNode.clientWidth, H = 312, g, t = ((n - start) / 1000) % SCHLEIFE, L = 14, WW = B - L, j;
      if (B < 20) return;
      if (cv.width !== Math.round(B * d)) { cv.width = Math.round(B * d); cv.height = Math.round(H * d); }
      g = cv.getContext("2d");
      g.setTransform(d, 0, 0, d, 0, 0); g.fillStyle = "#000"; g.fillRect(0, 0, B, H);
      function reihe(a, fs, x) { var i = x * fs, k = Math.floor(i), y = a[k] || 0; return y + ((a[k + 1] || 0) - y) * (i - k); }
      function zug(f, von, bis, off, S) {
        var e = 1, x, p, X, schritt = S / Math.max(300, Math.min(1500, WW * 2));
        g.beginPath();
        for (x = von; x < bis; x += schritt) { p = x + off; if (p < 0) continue; X = L + (x / S) * WW; if (e) g.moveTo(X, f(p)); else g.lineTo(X, f(p)); e = 0; }
        g.stroke();
      }
      function kurve(f, farbe, o, h2, S) {
        var p0 = t % S, base = t - p0;
        g.save(); g.beginPath(); g.rect(0, o + 1, B, h2 - 2); g.clip();
        g.strokeStyle = farbe; g.lineWidth = 2; g.lineJoin = "round"; g.lineCap = "round";
        zug(f, 0, p0, base, S);
        // älterer Teil rechts vom Laufbalken: der vorige Durchlauf (am Anfang der Schleife deren Ende)
        if (n - start > S * 1000) zug(f, p0 + S * 0.042, S, base > 0 ? base - S : SCHLEIFE - S, S);
        g.restore();
      }
      if (K) kurve(function (x) { return 86 - reihe(K.ii, K.fs, x) * 46; }, FARBE.hf, 0, 128, 6);
      if (PL) kurve(function (x) { return 207 - reihe(PL, 50, x) * 42; }, FARBE.spo2, 128, 92, 6);
      if (AT) kurve(function (x) { return 303 - reihe(AT, 50, x) * 0.93; }, FARBE.co2, 220, 92, 20);
      g.fillStyle = "rgba(255,228,92,.2)"; for (j = L; j < B; j += 8) g.fillRect(j, 266, 3, 1);
      g.fillStyle = "#8d8455"; g.font = "500 10px " + schrift; g.fillText("40", B - 14, 262);
      g.fillStyle = "#1d242d"; g.fillRect(0, 128, B, 1); g.fillRect(0, 220, B, 1);
      g.font = "700 12.5px " + schrift; g.lineWidth = 5; g.strokeStyle = "#000";
      [["II", FARBE.hf, 20], ["Pleth", FARBE.spo2, 146], ["CO₂ · " + D.w.co2.weg, FARBE.co2, 238]].forEach(function (x) { g.strokeText(x[0], 14, x[2]); g.fillStyle = x[1]; g.fillText(x[0], 14, x[2]); });
      if (!K) return;
      var s = -1;
      for (j = 0; j < K.qrs.length && K.qrs[j] <= t; j++) s = j;
      if (s !== letzt) { if (s >= 0 && !D.w.still && t - K.qrs[s] < 0.4) piep(); letzt = s; }
      kl(herz, "an", s >= 0 && t - K.qrs[s] < 0.13);
    }
    function lauf() {
      if (M.aus) return;
      requestAnimationFrame(lauf);
      if (!D || !root.offsetParent) return;
      var n = jetzt(), b = root.clientWidth;
      if (opt.bilder && n - bildZeit < 1000 / opt.bilder - 2) return;
      bildZeit = n;
      if (b !== breite) { breite = b; kl(root, "m", b < 720 && b >= 620); kl(root, "s", b < 620); kl(root, "xs", b < 380); schrift = (window.getComputedStyle ? getComputedStyle(root).fontFamily : "") || "Arial, sans-serif"; }
      laufen(n); malen(n);
      if (n - taktZeit > 1000) { taktZeit = n; takt(); }
    }

    // ---------------------------------------------------------------- 12-Kanal-Ausdruck
    function ausdruck() {
      var c = document.createElement("canvas"), mm = opt.druck || 11, B = 276, Ho = 205, g, m = K.meta, x0 = 8, y0 = 43, yE = 199, bw = 260, x, y, j, zeilen;
      c.width = B * mm; c.height = Ho * mm; g = c.getContext("2d"); g.scale(mm, mm);
      g.fillStyle = "#fffdfb"; g.fillRect(0, 0, B, Ho);
      for (x = 0; x <= bw; x++) { g.strokeStyle = x % 5 ? "#fbe4e0" : "#f0b8b0"; g.lineWidth = x % 5 ? 0.08 : 0.14; g.beginPath(); g.moveTo(x0 + x, y0); g.lineTo(x0 + x, yE); g.stroke(); }
      for (y = 0; y <= yE - y0; y++) { g.strokeStyle = y % 5 ? "#fbe4e0" : "#f0b8b0"; g.lineWidth = y % 5 ? 0.08 : 0.14; g.beginPath(); g.moveTo(x0, y0 + y); g.lineTo(x0 + bw, y0 + y); g.stroke(); }
      function T(s, X, Y, fett, gr) { g.fillStyle = "#111"; g.font = (fett ? "700 " : "") + (gr || 3.5) + "px Arial"; g.fillText(s, X, Y); }
      function ms(v) { return v ? Math.round(v) + " ms" : "–"; }
      T("RUHE-EKG  12 Kanal", x0, 9, 1, 4.4); T(D.wer + "   ·   " + uhrEl.textContent, x0, 15);
      zeilen = [["Herzfrequenz", D.w.still ? "–" : (m.hr || D.w.hf) + " /min"], ["PQ-Intervall", ms(m.pr)], ["QRS-Dauer", ms(m.qrs)], ["QT / QTc", m.qt ? Math.round(m.qt) + " / " + Math.round(m.qtc) + " ms" : "–"], ["Achse QRS", m.ax == null ? "–" : Math.round(m.ax) + "°"]];
      for (j = 0; j < zeilen.length; j++) { T(zeilen[j][0], x0, 21 + j * 4.6, 1); T(zeilen[j][1], x0 + 31, 21 + j * 4.6); }
      function auswertung() {
        T("Systemauswertung", 92, 9, 1);
        for (var z = 0; z < m.device.length && z < 5; z++) T(m.device[z], 92, 14.6 + z * 5, /\*\*\*/.test(m.device[z]));
        T("Unbestätigter Befund", 92, 40, 0, 2.7);
      }
      if (D.ausw) auswertung();
      // „Selbst entscheiden“: erst auf Knopfdruck (Auflösung) auf dasselbe Blatt schreiben
      else c.aufloesen = auswertung;
      function zug(name, X, Y, von, sek) {
        var a = K.lead[name], k, n = sek * K.fs, o = von * K.fs, xx, yy;
        g.strokeStyle = "#111"; g.lineWidth = 0.27; g.lineJoin = "round"; g.beginPath();
        for (k = 0; k < n; k++) { xx = X + (k / K.fs) * 25; yy = Y - (a[o + k] || 0) * 10; if (k) g.lineTo(xx, yy); else g.moveTo(xx, yy); }
        g.stroke();
        g.font = "700 3.4px Arial"; g.strokeStyle = "#fffdfb"; g.lineWidth = 1.3; g.strokeText(name, X + 1, Y - 5.5); T(name, X + 1, Y - 5.5, 1, 3.4);
      }
      var xk = x0 + 8, ab = 21.5;
      for (j = 0; j < 6; j++) { y = y0 + 14 + j * ab; zug(KANAELE[j][0], xk, y, 0, 5); zug(KANAELE[j][1], xk + 126, y, 5, 5); }
      zug("II", xk, y0 + 14 + 6 * ab, 0, 10);
      g.strokeStyle = "#111"; g.lineWidth = 0.27;
      for (j = 0; j < 7; j++) { y = y0 + 14 + j * ab; g.beginPath(); g.moveTo(x0 + 1, y); g.lineTo(x0 + 2, y); g.lineTo(x0 + 2, y - 10); g.lineTo(x0 + 6, y - 10); g.lineTo(x0 + 6, y); g.lineTo(x0 + 7, y); g.stroke(); }
      T("25 mm/s   10 mm/mV", x0, 203.4, 0, 3); T("LeitWerk – simuliertes EKG", x0 + bw - 37, 203.4, 0, 3);
      return c;
    }
    /** Ausdruck groß: Zoom mit Tasten (auch für kleine Tablets), verschieben mit Finger oder Maus */
    function zeigen(c) {
      if (!root.offsetParent) return;
      var w = document.createElement("div"), ST = [1, 1.5, 2, 3, 4], zi = 0, bl, bt, p, zieh = null, knoepfe;
      w.className = "lwm-weg";
      w.setAttribute("role", "dialog"); w.setAttribute("aria-label", "EKG-Ausdruck");
      w.innerHTML = '<div class="lwm-wz"><button type="button" class="lwm-gr2" aria-label="Kleiner">−</button><span></span><button type="button" class="lwm-gr2" aria-label="Größer">+</button><button type="button">Ganz</button><button type="button" class="zu">Schließen</button></div><div class="lwm-bl"><div class="lwm-blatt"></div></div>';
      w.style.fontFamily = schrift;
      bl = w.querySelector(".lwm-bl"); bt = w.querySelector(".lwm-blatt"); p = w.querySelector("span"); knoepfe = w.querySelectorAll("button");
      bt.appendChild(c); (opt.eben || document.body).appendChild(w);
      if (c.aufloesen) {
        var fu = document.createElement("div");
        fu.className = "lwm-fu"; fu.innerHTML = '<button type="button">Auflösung anzeigen</button>'; w.appendChild(fu);
        fu.firstChild.onclick = function () { c.aufloesen(); c.aufloesen = null; w.removeChild(fu); zoom(zi); };
      }
      function zoom(n, x, y) {
        x = x == null ? 0.5 : x; y = y == null ? 0.5 : y;
        var fx = (bl.scrollLeft + bl.clientWidth * x) / (bt.offsetWidth || 1), fy = (bl.scrollTop + bl.clientHeight * y) / (bt.offsetHeight || 1), ganz = Math.min(bl.clientWidth - 24, ((bl.clientHeight - 24) * 276) / 205), hoehe;
        zi = klemm(n, 0, ST.length - 1); bt.style.width = Math.round(ganz * ST[zi]) + "px"; hoehe = (ganz * ST[zi] * 205) / 276;
        bt.style.marginTop = Math.max(0, Math.round((bl.clientHeight - 24 - hoehe) / 2)) + "px";
        bl.scrollLeft = fx * bt.offsetWidth - bl.clientWidth * x; bl.scrollTop = fy * bt.offsetHeight - bl.clientHeight * y;
        txt(p, Math.round(ST[zi] * 100) + " %"); knoepfe[0].disabled = knoepfe[2].disabled = !zi; knoepfe[1].disabled = zi === ST.length - 1;
      }
      function zu() { document.removeEventListener("keydown", taste, true); document.removeEventListener("mousemove", bew); document.removeEventListener("mouseup", los); window.removeEventListener("resize", neu); if (w.parentNode) w.parentNode.removeChild(w); blattWeg = null; }
      function taste(ev) {
        var k = ev.key;
        if (k === "Escape" || k === "Esc") zu(); else if (k === "+") zoom(zi + 1); else if (k === "-") zoom(zi - 1); else if (k !== "0") return; else zoom(0);
        ev.preventDefault(); ev.stopPropagation();
      }
      function bew(ev) { if (zieh) { var m = bl.getBoundingClientRect().width / bl.offsetWidth || 1; bl.scrollLeft = zieh[2] + (zieh[0] - ev.clientX) / m; bl.scrollTop = zieh[3] + (zieh[1] - ev.clientY) / m; } }
      function los() { zieh = null; }
      function neu() { zoom(zi); }
      knoepfe[0].onclick = function () { zoom(zi - 1); }; knoepfe[1].onclick = function () { zoom(zi + 1); }; knoepfe[2].onclick = function () { zoom(0); }; knoepfe[3].onclick = zu;
      bl.addEventListener("mousedown", function (ev) { zieh = [ev.clientX, ev.clientY, bl.scrollLeft, bl.scrollTop]; ev.preventDefault(); });
      bt.addEventListener("dblclick", function (ev) { var r = bl.getBoundingClientRect(); zoom(zi ? 0 : 2, (ev.clientX - r.left) / r.width, (ev.clientY - r.top) / r.height); });
      document.addEventListener("mousemove", bew); document.addEventListener("mouseup", los); document.addEventListener("keydown", taste, true); window.addEventListener("resize", neu);
      blattWeg = zu;
      zoom(0);
    }

    // ---------------------------------------------------------------- von außen
    function frisch(id) { var e = F[id].el; e.classList.add("neu"); setTimeout(function () { e.classList.remove("neu"); }, 700); }
    var M = {
      el: root,
      aus: false,
      /** zum Prüfen: gespielte Geräusche, Zahl der Pulstöne */
      toene: [],
      pieps: 0,
      setzen: function (d) {
        var alt = D, gleich = alt && alt.id === d.id, person, k;
        uhrEl.textContent = d.uhr || ""; txt(q(".lwm-dat"), d.datum || "");
        if (gleich) { D.uhr = d.uhr; D.ausw = d.ausw; return; }
        person = alt && alt.pid === d.pid;
        D = d;
        var w = d.w;
        if (!person) {
          K = null; PL = null; start = jetzt(); letzt = -1; tLang = start + 2500; popsZu(); if (blattWeg) blattWeg();
          W = { hf: w.hf, spo2: w.spo2, co2: w.co2.et, af: w.af, sys: w.sys, dia: w.dia };
        } else {
          for (k in { hf: 1, spo2: 1, co2: 1, af: 1 }) if ((k === "co2" ? alt.w.co2.et : alt.w[k]) !== (k === "co2" ? w.co2.et : w[k])) frisch(k);
          if (alt.w.temp !== w.temp) frisch("temp");
          if (alt.w.bz !== w.bz) frisch("bz");
          W.spo2 = w.spo2; W.co2 = w.co2.et; W.af = w.af; W.hf = w.hf;
          if (W.sys == null) { W.sys = w.sys; W.dia = w.dia; }
        }
        atmen(); plethBauen();
        setz("temp", komma(w.temp), w.temp); setz("bz", String(w.bz), w.bz);
        if (!person) { if (!misst) rrZeigen(false); }
        else if (!misst && (alt.w.sys !== w.sys)) tRr = jetzt() + 1500;
        takt(); leiste();
      },
      /** Kurven zum Patienten; bis sie da sind, laufen nur die Zahlen */
      ekg: function (k) {
        var o = { id: k.id, fs: k.fs, qrs: k.qrs, meta: k.meta, ii: entpacken(k.ii), lead: {} }, n;
        for (n in k.lead) o.lead[n] = entpacken(k.lead[n]);
        K = o; letzt = -1; plethBauen();
      },
      ekgId: function () { return K ? K.id : ""; },
      uhr: function (t) { txt(uhrEl, t || ""); },
      zu: function () { popsZu(); still(); if (blattWeg) blattWeg(); },
      ende: function () { M.aus = true; still(); if (blattWeg) blattWeg(); if (ac && ac.close) ac.close(); },
    };
    leiste(); lauf();
    return M;
  }
  window.LWMonitor = { bauen: bauen, tonHz: tonHz, entpacken: entpacken };
})();
