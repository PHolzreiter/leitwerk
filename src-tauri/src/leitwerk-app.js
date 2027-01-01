/*
 * LeitWerk-App im Tablet der HPG H145 – von LeitWerk eingebaut (Pilotenansicht → Cockpit).
 * Diese Datei gehört zu LeitWerk, nicht zur H145. Sie wird in tablet.html vor dem Tablet-Code geladen und hängt sich
 * dort ein, wo das Tablet seine App-Liste anlegt: eine App „LeitWerk“ (Webseite von LeitWerk auf diesem Rechner)
 * plus Symbol auf dem Startbildschirm. Am Code der H145 wird nichts verändert. Entfernen: in LeitWerk ausschalten.
 * Außerdem: die Mission „LeitWerk Leitstelle“ (für CARLS-Funkgerät, Briefing, Alarm) startet von selbst, sobald
 * LeitWerk läuft und keine andere Mission geladen ist – und auf Knopfdruck aus der App (Nachricht aus der Seite).
 * Läuft LeitWerk noch nicht, liegt über der leeren Seite ein Hinweis; sobald es läuft, lädt die App die Seite von selbst.
 */
(function () {
  "use strict";
  var SEITE = "__URL__";
  var MISSION = { title: "LeitWerk Leitstelle", aircraft: ["H145"], api_version: 0.1, url: "__MISSION__" };
  var ICON = "data:image/svg+xml;charset=utf-8," + encodeURIComponent('__ICON__');

  // ---------------------------------------------------------------- Hinweis, solange LeitWerk nicht läuft

  function rahmen(app) {
    return app.querySelector("iframe") || (app.shadowRoot && app.shadowRoot.querySelector("iframe")) || null;
  }
  function hinweisBauen() {
    var h = document.createElement("div");
    h.className = "leitwerk-hinweis";
    h.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;background:#0e1726;pointer-events:none;";
    h.innerHTML =
      '<div style="position:absolute;left:8%;right:8%;top:24%;padding:24px;text-align:center;font:20px/28px Arial,sans-serif;color:#e8eef8;background:#16233a;border:1px solid #2a3a57;border-radius:12px;">' +
      '<b style="display:block;font-size:26px;line-height:34px;margin-bottom:10px;">LeitWerk ist nicht gestartet</b>' +
      "Starte LeitWerk auf diesem PC und wähle im Hauptmenü „Als Pilot beitreten“. Das Tablet verbindet sich dann von selbst." +
      "<br><br>Du hast LeitWerk noch nicht? Lade es auf deinem PC von leitwerk.org herunter und installiere es.</div>";
    return h;
  }
  /** Hinweis genau über die Seite legen (wie das Tablet sie anordnet, ist von außen nicht bekannt) */
  function hinweisAnpassen(h, f) {
    if (!f || !f.offsetWidth || !f.offsetHeight || f.offsetParent !== h.offsetParent) return;
    h.style.left = f.offsetLeft + "px";
    h.style.top = f.offsetTop + "px";
    h.style.width = f.offsetWidth + "px";
    h.style.height = f.offsetHeight + "px";
  }
  /** Seite neu laden: über die Adresse der App; übernimmt das Tablet sie nicht, direkt im Rahmen */
  function neuLaden(app) {
    var url = SEITE + "?start=" + Date.now();
    app.setAttribute("url", url);
    setTimeout(function () {
      var f = rahmen(app);
      if (f && f.src !== url) f.src = url;
    }, 200);
  }
  function warten(app) {
    if (app.__leitwerkEnde) app.__leitwerkEnde();
    var hinweis = null;
    var takt = null;
    var zeit = null;
    var vorbei = false;
    var ende = (app.__leitwerkEnde = function () {
      vorbei = true;
      clearInterval(takt);
      clearTimeout(zeit);
      if (hinweis && hinweis.parentNode) hinweis.parentNode.removeChild(hinweis);
      hinweis = null;
    });
    var zeigen = function () {
      var f = rahmen(app);
      hinweis = hinweisBauen();
      // gleich nach der Seite und auf ihrer Ebene: Die Leiste des Tablets darüber bleibt sichtbar und bedienbar
      if (f && f.parentNode) {
        hinweis.style.zIndex = getComputedStyle(f).zIndex;
        f.parentNode.insertBefore(hinweis, f.nextSibling);
      } else app.appendChild(hinweis);
      hinweisAnpassen(hinweis, f);
      takt = setInterval(function () { hinweisAnpassen(hinweis, rahmen(app)); }, 500);
    };
    var pruefen = function () {
      if (app.isConnected === false) return ende();
      serverDa(function (ok) {
        if (vorbei) return;
        if (!ok) {
          if (!hinweis) zeigen();
          zeit = setTimeout(pruefen, 2500);
        } else if (hinweis) {
          neuLaden(app);
          zeit = setTimeout(ende, 1500); // erst wegnehmen, wenn die Seite da ist
        } else ende();
      });
    };
    pruefen();
  }

  function klassen() {
    if (customElements.get("leitwerk-app")) return true;
    var FlApp = customElements.get("flappybird-app");
    var FlDock = customElements.get("flappybird-dock");
    if (!FlApp || !FlDock) return false;
    var WebBasis = Object.getPrototypeOf(FlApp);
    var DockBasis = Object.getPrototypeOf(FlDock);
    var dockHtml =
      '<div id="leitwerk_icon" class="dock_item"><div class="icon"><img src="' + ICON + '"/></div><div class="title">LeitWerk</div></div>';
    class LeitwerkApp extends WebBasis {
      Connected() {
        super.Connected();
        this.setAttribute("url", SEITE);
        try { warten(this); } catch (e) { console.log("LeitWerk-App: Hinweis – " + e); }
      }
    }
    class LeitwerkDock extends DockBasis {
      constructor() {
        super(dockHtml);
      }
    }
    customElements.define("leitwerk-app", LeitwerkApp);
    customElements.define("leitwerk-dock", LeitwerkDock);
    LeitwerkApp.AppName = LeitwerkDock.AppName = "LeitWerk";
    LeitwerkApp.LaunchEventName = LeitwerkDock.LaunchEventName = "LEITWERK";
    LeitwerkApp.ElementName = "leitwerk-app";
    LeitwerkDock.ElementName = "leitwerk-dock";
    window.LEITWERK_APP = { app: LeitwerkApp, dock: LeitwerkDock };
    return true;
  }

  // Symbol nie größer als die anderen: Wie groß sie sind, bestimmt das Tablet. Gemessen wird am Nachbarn.
  function symbolAnpassen() {
    try {
      var ich = document.querySelector("#leitwerk_icon img"), alle = document.querySelectorAll(".dock_item .icon");
      if (!ich) return;
      for (var i = 0; i < alle.length; i++) {
        var n = Math.min(alle[i].offsetWidth, alle[i].offsetHeight);
        if (alle[i].contains(ich) || !n) continue;
        if (!ich.offsetWidth || ich.offsetWidth > n * 1.1 || ich.offsetHeight > n * 1.1) {
          var s = document.createElement("style");
          s.textContent = "#leitwerk_icon img{width:" + n + "px!important;height:" + n + "px!important}";
          document.head.appendChild(s);
        }
        clearInterval(symbolUhr);
        return;
      }
    } catch (e) { clearInterval(symbolUhr); }
  }
  var symbolUhr = setInterval(symbolAnpassen, 1000);

  function einbauen(cfg) {
    try {
      if (!cfg || !cfg.apps || !cfg.dockIcons || cfg.__leitwerk) return;
      if (!klassen()) return;
      cfg.__leitwerk = true;
      cfg.apps.push(window.LEITWERK_APP.app);
      // Startbildschirm: in die obere Reihe (dort ist Platz)
      var reihe = cfg.dockIcons.length > 1 ? cfg.dockIcons[1] : cfg.dockIcons[0];
      reihe.push(window.LEITWERK_APP.dock);
    } catch (e) {
      console.log("LeitWerk-App: " + e);
    }
  }

  function umhuellen(orig) {
    return function (name, cls) {
      if (name === "hx2-instrument" && typeof cls === "function") {
        class MitLeitwerk extends cls {
          constructor() {
            super();
            einbauen(this.config);
          }
        }
        return orig.call(this, name, MitLeitwerk);
      }
      return orig.apply(this, arguments);
    };
  }

  // ---------------------------------------------------------------- Mission „LeitWerk Leitstelle“

  function missionApp() {
    return window.MISSION_APP || null;
  }
  /** läuft unsere Mission (verbunden mit LeitWerk)? */
  function missionLaeuft() {
    var a = missionApp();
    var q = a && a.serverSource;
    if (!q || !q.desc || String(q.desc.url).indexOf(MISSION.url) < 0) return false;
    return !!(q._server_ws && q._server_ws.readyState === 1);
  }
  /** ist irgendeine Mission geladen (dann nicht von selbst wechseln)? */
  function andereMission() {
    var a = missionApp();
    if (!a) return false;
    if (a.serverSource) return String(a.serverSource.desc && a.serverSource.desc.url).indexOf(MISSION.url) < 0;
    var m = a._missionMgr && a._missionMgr.mission;
    return !!(m && m.title && m.objectives && m.objectives.length);
  }
  function missionStarten() {
    var a = missionApp();
    if (!a || typeof a.load_mission !== "function") return false;
    try {
      a.load_mission(JSON.parse(JSON.stringify(MISSION)));
      return true;
    } catch (e) {
      console.log("LeitWerk-App: Mission – " + e);
      return false;
    }
  }
  /** Läuft LeitWerk? (über /ping der Tablet-Seite – eine Probe-Verbindung zum Missions-Server würde eine laufende Mission trennen) */
  function serverDa(fertig) {
    var x = new XMLHttpRequest();
    var erledigt = false;
    var ende = function (ok) {
      if (erledigt) return;
      erledigt = true;
      fertig(ok);
    };
    try {
      x.open("GET", SEITE.replace(/\/efb$/, "") + "/ping?z=" + Date.now());
      x.timeout = 3000;
      x.onreadystatechange = function () {
        if (x.readyState === 4) ende(x.status === 200);
      };
      x.ontimeout = function () { ende(false); };
      x.send();
    } catch (e) {
      ende(false);
    }
  }
  // von selbst: einmal je Start des Simulators, sobald LeitWerk läuft und keine andere Mission geladen ist
  var autoErledigt = false;
  function autoPruefen() {
    if (autoErledigt) return;
    if (!missionApp()) return;
    if (missionLaeuft() || andereMission()) {
      autoErledigt = true;
      return;
    }
    serverDa(function (ok) {
      if (!ok || autoErledigt || andereMission()) return;
      autoErledigt = missionStarten();
    });
  }
  setTimeout(function () {
    autoPruefen();
    var t = setInterval(function () {
      if (autoErledigt) return clearInterval(t);
      autoPruefen();
    }, 10000);
  }, 8000);

  // Knopf in der App (Seite von LeitWerk im iframe): Nachricht an das Tablet
  window.addEventListener("message", function (ev) {
    var d = ev && ev.data;
    if (!d || typeof d !== "object" || !d.leitwerk) return;
    if (d.leitwerk === "mission") {
      autoErledigt = true;
      missionStarten();
    }
    var antwort = { leitwerk: "missionStand", laeuft: missionLaeuft(), andere: andereMission(), bereit: !!missionApp() };
    try { ev.source.postMessage(antwort, "*"); } catch (e) {}
  });

  if (typeof window.registerInstrument === "function") {
    window.registerInstrument = umhuellen(window.registerInstrument);
  } else {
    var gesetzt = null;
    Object.defineProperty(window, "registerInstrument", {
      configurable: true,
      get: function () {
        return gesetzt;
      },
      set: function (f) {
        gesetzt = typeof f === "function" ? umhuellen(f) : f;
      },
    });
  }
})();
