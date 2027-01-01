/* Aussehen „Standard“: Leiste links, Alarmierung oben über allen Reitern */
(() => {
  const { e, T, teil, jede, code } = K;
  const I = { einsatz: ["Einsätze", "M12 3a6 6 0 0 0-6 6v4.2L4.3 16a1 1 0 0 0 .9 1.5h13.6a1 1 0 0 0 .9-1.5L18 13.2V9a6 6 0 0 0-6-6zm-2.3 16a2.4 2.4 0 0 0 4.6 0z"], karte: ["Karte", "M9 3 3 5.5v15.500l6-2.500 6 2.500 6-2.500V3l-6 2.500zm.8 2.300 4.400 1.800v11.600l-4.400-1.800z"], status: ["Status", "M8 2h2v5h6a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2zm1 8v4h6v-4z"], einst: ["Einstellungen", "M5 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"] };
  const navz = (m) => { const n = m.nav, k = K.kursT(n); return n ? `<div class="navz">${k ? `<b>${e(k)}</b>` : ""}<b>${e(n.km)}</b><b>${e(n.min)}</b>${n.an ? `<span>an ${e(n.an)}</span>` : ""}</div>` : ""; };
  const pfeil = (auf) => `<svg viewBox="0 0 16 16"><path d="${auf ? "M6 3l5 5-5 5" : "M3 6l5 5 5-5"}"/></svg>`;
  function alarmierung(m) {
    const x = m.it, ein = (m.live && m.t.ein) || {}, zu = !!K.P.klein;
    const kn = `<button class="kl" data-pref="klein:${zu ? 0 : 1}" aria-expanded="${!zu}" aria-label="Alarmierung ${zu ? "aufklappen" : "klein klappen"}">${pfeil()}</button>`, seit = `${m.live ? "seit" : "Beginn"} <b>${e(x.zeit)}</b>`;
    const unten = zu ? "" : (ein.zi ? `<p class="zi">${e(ein.zi)}</p>` : "") + (m.hoch ? `<p class="neb">Versorgungsstufe <b>${e(x.stufe || "offen")}</b> ${m.live ? "Läuft " : ""}${seit}</p>` : "");
    return `<div class="ak"><div class="o${zu ? " zu" : ""}">${code(x.code, x.stufe)}<h2>${e(x.sw)}</h2>${m.hoch ? "" : `<p class="neb">${x.stufe ? `<b>${e(x.stufe)}</b> ` : ""}${seit}</p>`}${kn}</div>${unten ? `<div class="u">${unten}</div>` : ""}</div>`;
  }
  const ortT = (m) => (m.n.kt && m.live ? "Abholort und Ziel" : "Berufungsort");
  const roll = (n, x) => `<div class="roll" data-roll="${n}">${x}</div>`, sp2 = (a, b, c) => `<div class="sp2 ${c || ""}"><div>${a}</div><div>${b}</div></div>`;
  const F = {
    einsatz: (m) => {
      const ziel = K.zielDa(m) ? teil("", T.ziel(m)) : "", ort = teil(ortT(m), T.ort(m));
      if (m.live && !K.mitKarte()) return roll("li", teil("", K.weg2(m)) + sp2(ort + ziel, K.fzKurz(m), "eng"));
      return m.live ? `<div class="zwei"><div class="li fest" data-roll="li">${ziel}${ort}${K.fzKurz(m)}</div><div class="kp"><div data-karte="a" class="voll"></div>${navz(m)}${K.zoomKnoepfe()}</div></div>` : roll("li", ziel + ort + K.fzKurz(m));
    },
    patient: (m) => {
      const b = m.live && m.bl; if (!b) return roll("pat", teil("", T.pats(m)) + (m.live && m.phase > 2 ? teil("", T.ziel(m)) : ""));
      return roll("pat", `<div class="patz"><div class="pz">${T.patKopf(b)}<div class="zo">${T.ziel(m)}</div></div><div class="tx sp2">${jede(T.befund(b), (x) => `<div>${x}</div>`)}</div></div>${T.hinweis}`);
    },
    monitor: () => '<div class="mop" data-monitor="1"></div>',
    gs: (m) => roll("gs", teil("", T.gs(m))),
    einheiten: (m) => roll("fz", teil("", T.fzAlle(m))),
    abfrage: (m) => roll("abf", `<div class="abf2">${teil("", T.abfrage(m))}</div>`),
    verlauf: (m) => roll("ver", sp2(teil("Zeiten", T.zeiten(m)), teil("Einsatzverlauf", T.verlauf(m)), "eng")),
  };
  const seite = (x) => `<div class="fl">${roll("s", x)}</div>`;
  const kurzP = (p) => p.replace("Am Krankenhaus", "Am KH").replace("Am Einsatzort", "Am Ort").replace("Im Bereitstellungsraum", "Bereitst.-Raum");
  function inhalt(m, A) {
    if (A.tab === "karte") return `<div class="karto"><div class="voll" data-karte="a"></div>${navz(m)}${K.kartenKnoepfe(m)}</div>`;
    if (A.tab === "status") return seite(sp2(teil("Status geben", T.tasten(m, 2)), teil("Sprechfunk", T.funk(m)), "eng"));
    if (A.tab === "einst") return seite(teil("Einstellungen", T.einst(m)));
    if (m.it) return alarmierung(m) + `<div class="reiter">${jede(m.subs, (s) => `<button data-sub="${s[0]}" class="${m.sub === s[0] ? "an" : ""}${m.neu(s[0])}">${s[1]}</button>`)}${m.L.length > 1 || !m.live ? '<button class="re" data-zustand="liste:1">Alle Einsätze</button>' : ""}</div><div class="fl">${F[m.sub](m)}</div>`;
    const da = A.liste || m.akt;
    return `<div class="fl"><div class="zwei"><div class="li" data-roll="l"><div class="frei"><h1>${da ? "Einsätze" : m.leer[0]}</h1><p class="leise">${da ? "Tippe auf einen Einsatz, um ihn zu öffnen." : m.leer[1]}</p></div>${T.liste(m)}</div>${K.mitKarte() ? `<div class="kp"><div data-karte="a" class="voll"></div>${navz(m)}${K.zoomKnoepfe()}</div>` : ""}</div></div>`;
  }
  K.dazu({
    name: "standard",
    geruest: '<div id="kopf"></div><div id="ablauf"></div><div id="mitte"><nav id="rail"></nav><main id="inhalt"></main></div>',
    zeichnen: (m, A) => ({
      kopf: `<div class="wer"><b>${e(m.heli)}</b><span>${e(m.unter)}</span></div>${m.wetter || m.flug ? `<div class="wx"><b>${e(m.wetter)}</b>${m.flug ? `<small class="${e(m.flug.c)}">${e(m.flug.t)}</small>` : ""}</div>` : ""}${m.n.gruppe ? `<span class="gr${m.grWarn ? " warn" : ""}">${e(m.n.gruppe)}</span>` : ""}<span class="uhr">${e(m.uhr)}</span><button class="stp" id="st" data-tab="status" aria-label="Status ${e(m.st.n)}, ${e(m.st.t)}. Status geben"><span class="fx"><b style="background:${e(m.st.f)}">${e(m.st.n)}</b>${m.hoch ? "" : `<span class="w"><small>Status</small>${e(m.st.t)}</span>`}${pfeil(1)}</span></button>`,
      ablauf: `<ol>${jede(m.phasen, (p, i) => `<li class="${i < m.phase ? "war" : i === m.phase ? "jetzt" : ""}${p.length > 16 && !m.hoch ? " lang" : ""}">${m.hoch ? kurzP(p) : p}</li>`)}</ol>${m.gs && m.gs.abruf ? '<button class="abz" data-sprung="gs"><b>Abruf durch die Einsatzleitung</b> <span>Ansehen</span></button>' : ""}`,
      rail: jede(Object.keys(I), (k) => `<button data-tab="${k}" class="${A.tab === k ? "an" : ""}${k === "einsatz" && A.tab !== k && m.neuDa ? " neu" : ""}"><svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="${I[k][1]}"/></svg>${I[k][0]}</button>`),
      inhalt: inhalt(m, A),
    }),
  });
})();
