/* Aussehen „Avionik“: Bildschirm wie im Cockpit, Tasten oben (Seiten) und unten (Ansicht), Skalen als Bogen */
(() => {
  const { e, T, teil, jede, code } = K;
  // Y-Taste: die Öffnung zeigt vom Bildschirm weg
  const Y = (g) => `<svg viewBox="-12 -12 24 24"><path d="M-6-7 0-1 6-7M0-1V9" transform="rotate(${g})"/></svg>`;
  const reihe = (g, l) => jede(l, (k) => { const t = k ? `<b>${e(k.t)}</b>` : "", y = Y(g); return k ? `<button ${k.d} class="${k.an ? "an" : ""}${k.c || ""}"${k.aus ? " disabled" : ""} aria-label="${e(k.l || k.t)}">${g === 180 ? t + "<u></u>" + y : y + "<u></u>" + t}</button>` : `<i>${g === 180 ? "<u></u>" + y : y + "<u></u>"}</i>`; });
  // Skala als Bogen von a0 bis a1 (Grad, 0 = oben), mit gelbem und rotem Bereich
  const pol = (r, a) => [(r * Math.sin((a * Math.PI) / 180)).toFixed(1), (-r * Math.cos((a * Math.PI) / 180)).toFixed(1)].join(" ");
  const strich = (r, a, b, f, w) => `<path d="M${pol(r, a)}A${r} ${r} 0 ${b - a > 180 ? 1 : 0} 1 ${pol(r, b)}" fill="none" stroke="${f}" stroke-width="${w}"/>`;
  function uhr(name, wert, einheit, von, bis, z, cls) {
    const g = (v) => -110 + (220 * (Math.max(von, Math.min(bis, v)) - von)) / (bis - von), a = g(wert), s = (z || []).filter((q) => wert >= q[0] && wert <= q[1]).pop();
    return `<svg viewBox="-56 -50 112 88" class="${cls || ""}" role="img" aria-label="${name} ${wert} ${einheit}"><path d="M0 0L${pol(36, -110)}A36 36 0 ${a + 110 > 180 ? 1 : 0} 1 ${pol(36, a)}Z" fill="#7c8186"/>${strich(41, -110, 110, "#fff", 2)}${jede(z, (q) => strich(37, g(q[0]), g(q[1]), q[2], 4))}<path d="M0 0L${pol(41, a)}" stroke="#fff" stroke-width="3.5"/><rect x="-23" y="4" width="46" height="19" fill="${s ? s[2] : "#000"}"/><text y="19" font-size="15.5"${s && s[2] === "#f5b51e" ? ' style="fill:#14181a"' : ""}>${String(wert).replace(".", ",")}</text><text y="35" font-size="10.5">${name}${einheit ? " " + einheit : ""}</text></svg>`;
  }
  const nm = (t) => { const k = parseFloat(String(t).replace(",", ".")), m = /\d\s*m$/.test(t) ? k / 1000 : k; return (m / 1.852).toFixed(1) + "NM"; };
  const block = (m) => { const n = m.nav, z = m.karte && m.karte.ziel, k = K.kursT(n); return n ? `<div class="navb"><p class="zu"><span>Nach</span><b>${e(z ? z.t : "Ziel")}</b></p><p>${k ? `<span>${e(k)}</span>` : ""}<span>${nm(n.km)}</span></p><p><span>${e(n.min)}</span><span>${e(n.km)}</span></p>${n.an ? `<p><span>Ankunft</span><span>${e(n.an)}</span></p>` : ""}</div>` : ""; };
  const karte = (m) => `<div class="voll karteb"><div class="voll" data-karte="a"></div>${block(m)}${K.zoomKnoepfe()}</div>`;
  const zahl = (x) => typeof x === "number" && isFinite(x);
  const wetter = (m) => { const w = m.wx; return w && zahl(w.wind) && zahl(w.boe) && zahl(w.temp) ? `<div class="uhren">${uhr("Wind", Math.round(w.wind), "kt", 0, 60)}${uhr("Böen", Math.round(w.wind + w.boe), "kt", 0, 60, [[70 / 1.852, 90 / 1.852, "#f5b51e"], [90 / 1.852, 60, "#f0281e"]])}${uhr("Luft", Math.round(w.temp), "°C", -20, 40)}</div>` : ""; };
  const sp2 = (a, b) => `<div class="sp2"><div>${a}</div><div>${b}</div></div>`;
  const S = {
    einsatz: (m) => { const ort = teil(m.n.kt && m.live ? "Abholort und Ziel" : "Berufungsort", T.ort(m)) + (K.zielDa(m) ? teil("", T.ziel(m)) : ""); return m.live && !K.mitKarte() ? teil("Weg", K.weg2(m)) + sp2(ort, K.fzKurz(m)) : ort + K.fzKurz(m); },
    patient: (m) => {
      const b = m.live && m.bl; if (!b) return teil("Patient", T.pats(m)) + (m.live && m.phase > 2 ? teil("", T.ziel(m)) : "");
      const g = b.gcs ? uhr("GCS", +b.gcs, "", 3, 15, [[3, 8, "#f0281e"], [8, 12, "#f5b51e"]], "gcsz uhren") : "", kopf = `<div class="pz">${T.patKopf(b)}${T.ziel(m)}</div>`, l = T.befund(b, true, true);
      return kopf + (l[1] ? sp2(teil("Anamnese", l[0]), teil("Untersuchung", g + l[1])) : teil("Untersuchung", g + l[0])) + T.hinweis;
    },
    einheiten: (m) => teil("Einheiten", T.fzAlle(m)),
    gs: (m) => teil("Großeinsatz", T.gs(m)),
    abfrage: (m) => `<div class="abf2">${teil("Abfrage", T.abfrage(m))}</div>`,
    verlauf: (m) => sp2(teil("Zeiten", T.zeiten(m)), teil("Einsatzverlauf", T.verlauf(m))),
  };
  // untere Tasten: immer dieselben fünf am selben Platz. Was es gerade nicht gibt, ist nur grau.
  function unten(m, A) {
    if (A.tab === "karte") { const al = !!(m.karte && m.karte.alle); return [{ t: "GANZE ROUTE", d: 'data-passend="1"' }, { t: "MITFLIEGEN", d: 'data-folgen="1"' }, { t: "ALLE FAHRZEUGE", d: `data-cmd="ka:alle:${al ? 0 : 1}"`, an: al }]; }
    const offen = A.tab === "einsatz", da = (id) => m.subs.some((q) => q[0] === id), gs = da("gs");
    const so = (id, t) => ({ t, d: `data-sprung="${id}"`, aus: !da(id), an: offen && !!m.it && m.sub === id });
    const erste = { t: m.basis ? "ÜBERSICHT" : "BEREIT", d: 'data-sprung="einsatz"', an: offen && !A.liste && (!m.it || m.sub === "einsatz") };
    const liste = { t: "ALLE EINSÄTZE", l: "Alle Einsätze", d: 'data-sprung="liste"', aus: !m.L.length, an: offen && !!A.liste };
    return gs ? [erste, { ...so("gs", "GROSSEINSATZ"), c: m.neu("gs") }, so("einheiten", "EINHEITEN"), so("verlauf", "VERLAUF"), liste] : [erste, so("einheiten", "EINHEITEN"), so("abfrage", "ABFRAGE"), so("verlauf", "VERLAUF"), liste];
  }
  const leer6 = [0, 0, 0, 0, 0, 0];
  K.dazu({
    name: "avionik", karte: "topo",
    geruest: '<div id="schirm"><div id="oben"></div><div id="fenster"><div id="links"><div id="kopf"></div><div id="seite"></div><div id="melder"></div></div><div id="rechts"></div></div></div><i class="schr" style="left:9px;top:9px"></i><i class="schr" style="right:9px;top:9px"></i><i class="schr" style="left:9px;bottom:9px"></i><i class="schr" style="right:9px;bottom:9px"></i><i id="led"></i><nav class="kz" id="ko" aria-label="Seiten"></nav><nav class="kz seit" id="kl" aria-hidden="true"></nav><nav class="kz seit" id="kr" aria-hidden="true"></nav><nav class="kz" id="ku" aria-label="Ansicht"></nav>',
    kartenRand: (el) => ({ l: 50, r: 74, o: el.clientHeight > 300 ? 95 : 50, u: 44 }),
    klasse: (m, A) => [K.P.rahmen ? "rahmen" : "ohne", "mitku", A.tab === "karte" ? "k1" : A.tab === "einsatz" && (!m.it ? !A.liste : m.sub === "einsatz" && m.live) && K.mitKarte() ? "halb" : "v1"].join(" "),
    ich: '<path d="M0-13V13M-14-2H14M-5 12H5" style="stroke:#000;stroke-width:7;fill:none"/><path d="M0-13V13M-14-2H14M-5 12H5" style="stroke:#f0e63c;stroke-width:3.8;fill:none"/>',
    // Entfernungsbogen voraus, wie auf der Navigationsseite
    marken: (k, d, i, kurs) => {
      const mpp = (156543.03 * Math.cos((k.lat * Math.PI) / 180)) / 2 ** k.z, h = Math.min(k.el.clientHeight, k.el.clientWidth), l = [0.25, 0.5, 1, 2, 5, 10, 20, 40].filter((n) => (n * 1852) / mpp < h * 0.52), n = l[l.length - 1] || 0.25, r = (n * 1852) / mpp, p = pol(r, kurs - 32).split(" "), x = +p[0], y = +p[1];
      const bo = `M${pol(r, kurs - 60)}A${r} ${r} 0 0 1 ${pol(r, kurs + 60)}`;
      return `<svg class="bogen" style="left:${i.x}px;top:${i.y}px" width="1" height="1"><path d="${bo}" fill="none" stroke="#05070a" stroke-width="4.5"/><path d="${bo}" fill="none" stroke="#fff" stroke-width="1.6"/><path d="M${pol(24, kurs - 60)}L${pol(r, kurs - 60)}M${pol(24, kurs + 60)}L${pol(r, kurs + 60)}" stroke="#fff" stroke-width="1.2" stroke-dasharray="9 8" opacity=".75"/><rect x="${x - 24}" y="${y - 9}" width="48" height="18" fill="#0a0c0f"/><text x="${x}" y="${y + 5}" text-anchor="middle" fill="#fff" font-family="B612" font-size="13">${String(n).replace(".", ",")}NM</text></svg>`;
    },
    zeichnen: (m, A) => {
      const x = m.it, ein = (m.live && m.t.ein) || {}, zu = !!K.P.klein, tab = A.tab, ei = tab === "einsatz" && x, li = tab === "einsatz" && !x && (A.liste || m.akt), sub = ei ? m.sub : "";
      let s = "";
      if (tab === "status") s = sp2(teil("Status geben", T.tasten(m, 2)), teil("Sprechfunk", T.funk(m)) + (m.hoch && m.wetter ? teil("Wetter", `<p>${e(m.wetter)}</p>`) : ""));
      else if (tab === "einst") s = teil("Einstellungen", T.einst(m));
      else if (li) s = teil("Alle Einsätze", T.liste(m));
      else if (tab === "einsatz" && !x) { const w = wetter(m) + (m.wetter ? `<p class="mittig">${e(m.wetter)}</p>` : ""); s = `<p class="frei">${m.leer[0]}</p><p class="leise mittig">${m.leer[1]}</p>${m.unter ? `<p class="leise mittig">${e(m.unter)}</p>` : ""}${w ? teil("Wetter", w) : ""}`; }
      else if (ei && sub !== "monitor") s = S[sub](m);
      const mel = [m.alarm ? ["r", "Alarm, bitte quittieren"] : 0, m.gs && m.gs.abruf ? ["g", "Abruf durch die Einsatzleitung"] : 0, m.phase === 3 && !m.plan && m.ent && sub !== "patient" && sub !== "einsatz" ? ["g", "Zielort noch offen"] : 0, m.bereit && sub !== "einsatz" && sub !== "patient" ? ["g", "Patient transportbereit in " + m.bereit] : 0, m.flug && m.flug.c && m.flug.c !== "ok" ? ["g", m.flug.t] : 0].filter(Boolean);
      const cas = (l) => (l.length ? `<div class="cas">${jede(l, (q) => `<p class="${q[0]}">${e(q[1])}</p>`)}</div>` : "");
      const hat = (id) => m.subs.some((q) => q[0] === id), pat = hat("patient"), mo = hat("monitor");
      return {
        oben: `<span class="n">${e(m.heli)}</span><span id="st">${e(m.st.n)} ${e(m.st.t)}</span>${m.n.gruppe ? `<span class="c${m.grWarn ? " warn" : ""}">${e(m.n.gruppe)}</span>` : ""}${m.flug ? `<span class="${m.flug.c === "ok" ? "" : e(m.flug.c || "gelb")}">${e(m.flug.t)}</span>` : ""}${m.wetter ? `<span class="n nq">${e(m.wetter)}</span>` : ""}<time>${e(m.uhr)}</time>`,
        kopf: ei ? `<button class="ak${zu ? " zu" : ""}" data-pref="klein:${zu ? 0 : 1}" aria-expanded="${!zu}" aria-label="Alarmierung ${zu ? "aufklappen" : "klein klappen"}"><div>${code(x.code, x.stufe)}<h2>${e(x.sw)}</h2><svg viewBox="0 0 16 16"><path d="M3 6l5 5 5-5"/></svg></div>${!zu && ein.zi ? `<p>${e(ein.zi)}</p>` : ""}${zu ? "" : `<p class="stu">${x.stufe ? `<b>${e(x.stufe)}</b>, ` : ""}${m.live ? "seit" : "Beginn"} ${e(x.zeit)}${m.live && m.unter ? ", " + e(m.unter) : ""}</p>`}</button>` : "",
        seite: sub === "monitor" ? '<div class="mop" data-monitor="1"></div>' : `<div class="roll${sub === "einsatz" && (!m.live || K.mitKarte()) ? " fest" : ""}" data-roll="${tab}${sub}${li ? "l" : ""}">${s}</div>`,
        melder: cas(mel),
        rechts: karte(m) + (tab === "karte" ? cas(mel.filter((q) => !/^Patient transportbereit/.test(q[1]))) : ""),
        ko: reihe(0, [{ t: "EINSATZ", d: 'data-sprung="jetzt"', an: tab === "einsatz" && sub !== "patient" && sub !== "monitor" }, pat ? { t: "PATIENT", d: 'data-sprung="patient"', an: sub === "patient", c: m.neu("patient") } : null, mo ? { t: "MONITOR", d: 'data-sprung="monitor"', an: sub === "monitor", c: m.neu("monitor") } : null, { t: "KARTE", d: 'data-tab="karte"', an: tab === "karte" }, { t: "STATUS", l: "Status und Funk", d: 'data-tab="status"', an: tab === "status" }, { t: "EINST", l: "Einstellungen", d: 'data-tab="einst"', an: tab === "einst" }]),
        ku: reihe(180, unten(m, A)), kl: reihe(-90, leer6), kr: reihe(90, leer6),
      };
    },
  });
})();
