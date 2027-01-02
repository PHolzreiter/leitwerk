//! Lenkt ein Fahrzeug im MSFS eine Strecke entlang (Zufahren und Wegfahren am Einsatzort).
//!
//! Der Simulator bewegt das Fahrzeug selbst, LeitWerk gibt ihm je Bild nur Tempo und Richtung. Folgt es nicht (manche Modelle
//! nehmen kein Tempo an), wird die Position gesetzt. Klappt auch das nicht, meldet `Hakt`: Dann kommt es direkt an seinen Platz.
//! Mit Zeitplan (Fahrt aus dem Spiel, oft viele Kilometer) fährt es so, dass es zur selben Zeit am selben Ort ist wie im Spiel.
//! Reine Rechnung ohne Simulator.

const GRAD_M: f64 = 111_320.0;
/// Reisetempo am Einsatzort und höchstes Tempo unterwegs (m/s), Bremsen, Anfahren und seitlich in der Kurve (m/s²)
const TEMPO: f64 = 13.0;
const TEMPO_MAX: f64 = 45.0;
const QUER: f64 = 5.5;
/// Kriechtempo in der engsten Kehre (m/s) und Abstand der Stützpunkte für das Kurventempo (m)
const KRIECHEN: f64 = 1.8;
const RASTER: f64 = 3.0;
/// So weit darf ein Fahrzeug von seiner neuen Strecke weg sein (m)
const SPRUNG_M: f64 = 40.0;
/// So viel schneller als im Spiel darf es fahren, um aufzuholen (m/s)
const AUFHOLEN: f64 = 8.0;
const BREMSEN: f64 = 3.0;
const ANFAHREN: f64 = 3.0;
/// So lange ohne Fortschritt, dann gilt der Weg als nicht brauchbar (s)
const GEDULD: f64 = 4.0;

#[derive(Debug, PartialEq, Clone, Copy)]
pub enum Schritt {
    /// Tempo nach vorne (m/s) und Richtung (Grad)
    Tempo { v: f64, kurs: f64 },
    /// Position und Richtung
    Ort { lat: f64, lon: f64, kurs: f64 },
    Da,
    Hakt,
}

#[derive(PartialEq, Clone, Copy, Debug)]
enum Art {
    Tempo,
    Ort,
}

pub struct Lenker {
    mitte: (f64, f64),
    punkte: Vec<(f64, f64)>,
    /// Länge bis zu jedem Punkt
    bis: Vec<f64>,
    /// so weit ist das Fahrzeug
    s: f64,
    v: f64,
    kurs: f64,
    art: Art,
    /// eigene Position, wenn LeitWerk sie setzt
    ort: (f64, f64),
    marke: f64,
    marke_ort: (f64, f64),
    seit: f64,
    /// am Ende anhalten (Zufahren) oder durchfahren (Wegfahren)
    anhalten: bool,
    /// höchstes Tempo je Stützpunkt: Kurven und rechtzeitiges Bremsen davor
    grenze: Vec<f64>,
    /// Zeitplan: wann es an welchem Punkt sein soll (s); leer = ohne
    plan: Vec<f64>,
    uhr: f64,
}

fn winkel(a: f64) -> f64 {
    (a + 540.0).rem_euclid(360.0) - 180.0
}

impl Lenker {
    /// `pfad`: [Breite, Länge], mindestens zwei verschiedene Punkte
    pub fn neu(pfad: &[[f64; 2]], anhalten: bool) -> Option<Lenker> {
        Self::mit_plan(pfad, &[], 0.0, anhalten)
    }

    /// `zeiten`: Sekunde je Punkt, ab der Bestellung gezählt; `uhr`: so lange ist die Bestellung her
    pub fn mit_plan(pfad: &[[f64; 2]], zeiten: &[f64], uhr: f64, anhalten: bool) -> Option<Lenker> {
        let nach_plan = zeiten.len() == pfad.len() && zeiten.iter().all(|t| t.is_finite());
        let mut plan: Vec<f64> = Vec::new();
        let mitte = pfad.first().map(|p| (p[0], p[1]))?;
        let k = mitte.0.to_radians().cos();
        let mut punkte: Vec<(f64, f64)> = Vec::new();
        for (i, p) in pfad.iter().enumerate() {
            let q = ((p[1] - mitte.1) * GRAD_M * k, (p[0] - mitte.0) * GRAD_M);
            if !q.0.is_finite() || !q.1.is_finite() {
                return None;
            }
            if punkte.last().is_none_or(|l| (l.0 - q.0).hypot(l.1 - q.1) > 0.05) {
                punkte.push(q);
                if nach_plan {
                    plan.push(zeiten[i].max(plan.last().copied().unwrap_or(f64::MIN)));
                }
            }
        }
        if punkte.len() < 2 {
            return None;
        }
        let mut bis = vec![0.0];
        for i in 1..punkte.len() {
            bis.push(bis[i - 1] + (punkte[i].0 - punkte[i - 1].0).hypot(punkte[i].1 - punkte[i - 1].1));
        }
        let mut l = Lenker { mitte, punkte, bis, s: 0.0, v: 0.0, kurs: 0.0, art: Art::Tempo, ort: (0.0, 0.0), marke: 0.0, marke_ort: (0.0, 0.0), seit: 0.0, anhalten, grenze: Vec::new(), plan, uhr };
        l.kurs = l.richtung(0.0);
        l.grenze = l.grenzen();
        // kommt von außen: schon in Fahrt
        l.v = if let Some((_, v)) = l.im_plan() {
            v.min(l.grenze[0])
        } else if anhalten {
            TEMPO * 0.7
        } else {
            0.0
        };
        Some(l)
    }

    /// Das Fahrzeug ist schon unterwegs und bekommt eine neue Strecke: beim nächsten Punkt weiter, mit seinem Tempo
    /// Zurück kommt der Abstand zu diesem Punkt (m).
    pub fn weiter_ab(&mut self, lat: f64, lon: f64, kurs: f64, v: f64) -> f64 {
        let p = ((lon - self.mitte.1) * GRAD_M * self.mitte.0.to_radians().cos(), (lat - self.mitte.0) * GRAD_M);
        let mut best = f64::MAX;
        for i in 0..=((self.laenge().min(500.0) / 2.0) as usize) {
            let q = self.punkt(i as f64 * 2.0);
            let d = (p.0 - q.0).hypot(p.1 - q.1);
            if d < best - 0.01 {
                (best, self.s) = (d, i as f64 * 2.0);
            }
        }
        self.marke = self.s;
        (self.kurs, self.v) = (kurs, v);
        best
    }

    /// Neue Strecke für ein Fahrzeug, das gerade bei `hier` ist und bisher `alt` fuhr. Liegt es hinter dem Zeitplan, beginnt die neue
    /// Strecke weiter vorne: Dann fährt es erst auf der alten bis dorthin. None = Die neue beginnt ganz woanders, neu hinstellen.
    pub fn wechseln(self, alt: Option<&Lenker>, pfad: &[[f64; 2]], zeiten: &[f64], hier: (f64, f64), kurs: f64, v: f64) -> Option<Lenker> {
        let mut neu = self;
        if neu.weiter_ab(hier.0, hier.1, kurs, v) <= SPRUNG_M {
            return Some(neu);
        }
        let alt = alt?;
        let k = GRAD_M * alt.mitte.0.to_radians().cos();
        let ziel = ((pfad[0][1] - alt.mitte.1) * k, (pfad[0][0] - alt.mitte.0) * GRAD_M);
        let (mut best, mut bis) = (f64::MAX, alt.s);
        for i in 0..=((alt.laenge() - alt.s).min(3000.0) / 2.0) as usize {
            let s = alt.s + i as f64 * 2.0;
            let q = alt.punkt(s);
            let d = (ziel.0 - q.0).hypot(ziel.1 - q.1);
            if d < best {
                (best, bis) = (d, s);
            }
        }
        if best > SPRUNG_M {
            return None;
        }
        let grad = |p: (f64, f64)| [alt.mitte.0 + p.1 / GRAD_M, alt.mitte.1 + p.0 / k];
        let mut l = vec![grad(alt.punkt(alt.s))];
        l.extend((0..alt.punkte.len()).filter(|i| alt.bis[*i] > alt.s && alt.bis[*i] < bis - 3.0).map(|i| grad(alt.punkte[i])));
        let davor = l.len();
        l.extend_from_slice(pfad);
        let z: Vec<f64> = if zeiten.len() == pfad.len() { std::iter::repeat_n(zeiten[0], davor).chain(zeiten.iter().copied()).collect() } else { Vec::new() };
        let mut neu = Lenker::mit_plan(&l, &z, neu.uhr, neu.anhalten)?;
        (neu.weiter_ab(hier.0, hier.1, kurs, v) <= SPRUNG_M).then_some(neu)
    }

    pub fn tempo(&self) -> f64 {
        self.v
    }

    pub fn nach_plan(&self) -> bool {
        !self.plan.is_empty()
    }

    /// Wo soll es laut Zeitplan gerade sein (m) und wie schnell fährt es dort (m/s)?
    fn im_plan(&self) -> Option<(f64, f64)> {
        let ende = *self.plan.last()?;
        if self.uhr >= ende {
            return Some((self.laenge(), 0.0));
        }
        let i = self.plan.partition_point(|t| *t <= self.uhr).clamp(1, self.plan.len() - 1);
        let (t0, t1, s0, s1) = (self.plan[i - 1], self.plan[i], self.bis[i - 1], self.bis[i]);
        let v = (s1 - s0) / (t1 - t0).max(0.05);
        Some((s0 + v * (self.uhr - t0).max(0.0), v))
    }

    /// Tempo laut Zeitplan an dieser Stelle (m/s)
    fn tempo_bei(&self, s: f64) -> f64 {
        let i = self.bis.partition_point(|b| *b <= s).clamp(1, self.bis.len() - 1);
        let dt = self.plan[i] - self.plan[i - 1];
        if dt > 0.05 { (self.bis[i] - self.bis[i - 1]) / dt } else { 0.0 }
    }

    /// Höchstes Tempo je Stützpunkt. Der Knick an einem einzelnen Straßenpunkt zählt über die Strecke, auf der man ihn ausfährt:
    /// schnell eine lange, langsam eine kurze. So bremst auf der Landstraße niemand bei jedem Punkt der Karte.
    fn grenzen(&self) -> Vec<f64> {
        let hoechstens = if self.nach_plan() { TEMPO_MAX } else { TEMPO };
        let n = (self.laenge() / RASTER).ceil() as usize + 1;
        let k: Vec<f64> = (0..n).map(|i| self.richtung((i as f64 * RASTER).min(self.laenge()))).collect();
        let mut summe = vec![0.0; n];
        for i in 1..n {
            summe[i] = summe[i - 1] + winkel(k[i] - k[i - 1]).abs().to_radians();
        }
        let mut g: Vec<f64> = (0..n)
            .map(|i| {
                let mut v = hoechstens;
                while v > KRIECHEN {
                    let weit = (v * 1.2).clamp(8.0, 50.0);
                    let h = ((weit / 2.0 / RASTER).round() as usize).max(1);
                    let knick = summe[(i + h).min(n - 1)] - summe[i.saturating_sub(h)];
                    if knick * v * v / weit <= QUER {
                        break;
                    }
                    v *= 0.93;
                }
                v.max(KRIECHEN)
            })
            .collect();
        if self.anhalten {
            g[n - 1] = 0.0;
        }
        // wo der Plan warten lässt (Schranke), rechtzeitig davor bremsen
        for i in 1..self.plan.len() {
            let dt = self.plan[i] - self.plan[i - 1];
            if dt >= 2.0 && self.bis[i] - self.bis[i - 1] < 0.5 * dt && self.bis[i] - self.bis[i - 1] < 2.0 {
                let j = (self.bis[i - 1] / RASTER) as usize;
                for g in &mut g[j.min(n - 1)..=(j + 1).min(n - 1)] {
                    *g = g.min(1.0);
                }
            }
        }
        for i in (0..n - 1).rev() {
            g[i] = g[i].min((g[i + 1] * g[i + 1] + 2.0 * BREMSEN * RASTER).sqrt());
        }
        g
    }

    pub fn laenge(&self) -> f64 {
        *self.bis.last().unwrap_or(&0.0)
    }

    pub fn kurs(&self) -> f64 {
        self.kurs
    }

    fn punkt(&self, s: f64) -> (f64, f64) {
        let s = s.clamp(0.0, self.laenge());
        let i = self.bis.partition_point(|b| *b < s).clamp(1, self.punkte.len() - 1);
        let (a, b) = (self.punkte[i - 1], self.punkte[i]);
        let t = (s - self.bis[i - 1]) / (self.bis[i] - self.bis[i - 1]).max(1e-6);
        (a.0 + t * (b.0 - a.0), a.1 + t * (b.1 - a.1))
    }

    fn richtung(&self, s: f64) -> f64 {
        let (a, b) = (self.punkt(s - 0.5), self.punkt(s + 0.5));
        (b.0 - a.0).atan2(b.1 - a.1).to_degrees().rem_euclid(360.0)
    }

    /// Wo auf der Strecke ist das Fahrzeug? Nur ein Stück voraus suchen, damit es an Kehren nicht springt.
    fn einordnen(&self, p: (f64, f64)) -> f64 {
        let voraus = 4.0 + self.v * 0.3;
        let (mut best, mut wo) = (f64::MAX, self.s);
        for i in 1..self.punkte.len() {
            if self.bis[i] < self.s - 1.0 || self.bis[i - 1] > self.s + voraus {
                continue;
            }
            let (a, b) = (self.punkte[i - 1], self.punkte[i]);
            let (dx, dy) = (b.0 - a.0, b.1 - a.1);
            let t = (((p.0 - a.0) * dx + (p.1 - a.1) * dy) / (dx * dx + dy * dy)).clamp(0.0, 1.0);
            let d = (p.0 - a.0 - t * dx).hypot(p.1 - a.1 - t * dy);
            if d < best {
                (best, wo) = (d, self.bis[i - 1] + t * (self.bis[i] - self.bis[i - 1]));
            }
        }
        wo.clamp(self.s, self.s + voraus)
    }

    /// Ein Bild weiter: gemeldete Position des Fahrzeugs und Zeit seit dem letzten Mal. `pause`: Das Spiel steht, das Fahrzeug auch.
    pub fn schritt(&mut self, lat: f64, lon: f64, dt: f64, pause: bool) -> Schritt {
        if !pause {
            self.uhr += dt.max(0.0);
        }
        let dt = dt.clamp(0.0, 0.25);
        let gemeldet = ((lon - self.mitte.1) * GRAD_M * self.mitte.0.to_radians().cos(), (lat - self.mitte.0) * GRAD_M);
        let p = match self.art {
            Art::Tempo => gemeldet,
            Art::Ort => self.ort,
        };
        self.s = self.einordnen(p);
        let rest = self.laenge() - self.s;
        if rest < 0.6 {
            return Schritt::Da;
        }
        let mut v_soll = self.grenze[((self.s / RASTER) as usize + 1).min(self.grenze.len() - 1)].max(self.grenze[(self.s / RASTER) as usize].min(KRIECHEN));
        if let Some((wo, v)) = self.im_plan() {
            let soll = if self.uhr >= *self.plan.last().unwrap_or(&0.0) {
                // verspätet, der Plan ist zu Ende: weiter wie auf diesem Stück üblich
                self.tempo_bei(self.s).max(TEMPO) + AUFHOLEN
            } else {
                v + ((wo - self.s) / 3.0).min(AUFHOLEN)
            };
            v_soll = v_soll.min(soll.max(0.0));
        }
        if self.anhalten && rest < 12.0 {
            v_soll = v_soll.min((2.0 * BREMSEN * rest).sqrt()).max(0.7);
        }
        if pause {
            v_soll = 0.0;
        }
        // kommt es voran? Im zweiten Weg zählt, ob der Simulator die gesetzte Position annimmt. Wer stehen soll, hängt nicht.
        self.seit += dt;
        let folgt = match self.art {
            Art::Tempo => self.s - self.marke > 1.0 || (gemeldet.0 - self.marke_ort.0).hypot(gemeldet.1 - self.marke_ort.1) > 1.0 || v_soll.min(self.v) < 0.5,
            Art::Ort => (gemeldet.0 - self.ort.0).hypot(gemeldet.1 - self.ort.1) < 8.0,
        };
        if folgt {
            (self.marke, self.marke_ort, self.seit) = (self.s, gemeldet, 0.0);
        } else if self.seit > GEDULD {
            if self.art == Art::Ort {
                return Schritt::Hakt;
            }
            (self.art, self.seit, self.ort) = (Art::Ort, 0.0, gemeldet);
        }
        // Zielpunkt ein Stück voraus
        let z = self.punkt(self.s + (self.v * 0.6).clamp(2.5, 25.0));
        let ab = winkel((z.0 - p.0).atan2(z.1 - p.1).to_degrees() - self.kurs);
        // zeigt es noch in die falsche Richtung (Umdrehen), dann langsam
        v_soll = v_soll.min(TEMPO_MAX * (1.0 - ab.abs() / 60.0).max(0.05));
        self.v += (v_soll - self.v).clamp(-2.5 * BREMSEN * dt, ANFAHREN * dt);
        // Wendekreis wie ein Auto, beim Umdrehen in der Sackgasse etwas enger
        let dreh = if self.v < 0.3 { 0.0 } else { (self.v / 4.0).to_degrees().max(55.0) * dt };
        self.kurs = (self.kurs + ab.clamp(-dreh, dreh)).rem_euclid(360.0);
        match self.art {
            Art::Tempo => Schritt::Tempo { v: self.v, kurs: self.kurs },
            Art::Ort => {
                let (sin, cos) = self.kurs.to_radians().sin_cos();
                self.ort = (p.0 + sin * self.v * dt, p.1 + cos * self.v * dt);
                Schritt::Ort { lat: self.mitte.0 + self.ort.1 / GRAD_M, lon: self.mitte.1 + self.ort.0 / (GRAD_M * self.mitte.0.to_radians().cos()), kurs: self.kurs }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    /// 120 m nach Norden, dann rechts ab 80 m nach Osten
    fn ecke() -> Vec<[f64; 2]> {
        let (la, lo) = (48.2, 15.6);
        let k = GRAD_M * 48.2f64.to_radians().cos();
        vec![[la, lo], [la + 60.0 / GRAD_M, lo], [la + 120.0 / GRAD_M, lo], [la + 120.0 / GRAD_M, lo + 80.0 / k]]
    }

    #[derive(PartialEq)]
    enum Sim {
        Folgt,
        NurOrt,
        Taub,
    }

    /// Fährt die Strecke ab. Zurück: letzter Schritt, Ort, Zeit, größte Abweichung von der Strecke, Tempo am Ende
    fn fahre(sim: Sim, anhalten: bool) -> (Schritt, (f64, f64), f64, f64, f64) {
        let pf = ecke();
        let mut l = Lenker::neu(&pf, anhalten).unwrap();
        let (mut lat, mut lon, mut v_letzt, mut weit) = (pf[0][0], pf[0][1], 0.0, 0.0f64);
        let dt = 1.0 / 30.0;
        for i in 0..6000 {
            match l.schritt(lat, lon, dt, false) {
                Schritt::Tempo { v, kurs } => {
                    if sim == Sim::Folgt {
                        lat += kurs.to_radians().cos() * v * dt / GRAD_M;
                        lon += kurs.to_radians().sin() * v * dt / (GRAD_M * lat.to_radians().cos());
                        v_letzt = v;
                    }
                }
                Schritt::Ort { lat: a, lon: b, .. } => {
                    if sim != Sim::Taub {
                        (lat, lon) = (a, b);
                    }
                }
                ende => return (ende, (lat, lon), i as f64 * dt, weit, v_letzt),
            }
            let p = ((lon - l.mitte.1) * GRAD_M * l.mitte.0.to_radians().cos(), (lat - l.mitte.0) * GRAD_M);
            let q = l.punkt(l.einordnen(p));
            weit = weit.max((p.0 - q.0).hypot(p.1 - q.1));
        }
        panic!("kommt nie an");
    }

    fn vom_ziel(o: (f64, f64)) -> f64 {
        let z = *ecke().last().unwrap();
        ((o.0 - z[0]) * GRAD_M).hypot((o.1 - z[1]) * GRAD_M * 48.2f64.to_radians().cos())
    }

    #[test]
    fn faehrt_um_die_ecke_und_haelt_am_platz() {
        let (e, o, t, weit, v) = fahre(Sim::Folgt, true);
        assert_eq!(e, Schritt::Da);
        assert!(vom_ziel(o) < 1.5, "{} m daneben", vom_ziel(o));
        assert!(weit < 3.0, "{weit} m neben der Straße");
        assert!(v < 2.5 && (15.0..60.0).contains(&t), "{v} m/s, {t} s");
    }

    #[test]
    fn wegfahren_bremst_am_ende_nicht() {
        let (e, _, _, _, v) = fahre(Sim::Folgt, false);
        assert!(e == Schritt::Da && v > 8.0, "{v}");
    }

    #[test]
    fn nimmt_das_modell_kein_tempo_an_wird_die_position_gesetzt() {
        let (e, o, ..) = fahre(Sim::NurOrt, true);
        assert!(e == Schritt::Da && vom_ziel(o) < 1.5, "{}", vom_ziel(o));
    }

    #[test]
    fn ruehrt_es_sich_gar_nicht_gibt_es_auf() {
        let (e, _, t, ..) = fahre(Sim::Taub, true);
        assert!(e == Schritt::Hakt && t < 12.0, "{t}");
    }

    #[test]
    fn unbrauchbare_strecke() {
        assert!(Lenker::neu(&[], true).is_none());
        assert!(Lenker::neu(&[[48.0, 15.0]], true).is_none());
        assert!(Lenker::neu(&[[48.0, 15.0], [48.0, 15.0]], true).is_none());
        assert!(Lenker::neu(&[[48.0, 15.0], [f64::NAN, 15.0]], true).is_none());
    }

    #[test]
    fn dreht_in_der_sackgasse_um() {
        let (la, lo) = (48.2, 15.6);
        let k = GRAD_M * 48.2f64.to_radians().cos();
        let pf = [[la, lo], [la + 30.0 / GRAD_M, lo], [la + 30.0 / GRAD_M, lo - 3.0 / k], [la - 60.0 / GRAD_M, lo - 3.0 / k]];
        let mut l = Lenker::neu(&pf, false).unwrap();
        let (mut lat, mut lon) = (la, lo);
        for _ in 0..3000 {
            match l.schritt(lat, lon, 1.0 / 30.0, false) {
                Schritt::Tempo { v, kurs } => {
                    lat += kurs.to_radians().cos() * v / 30.0 / GRAD_M;
                    lon += kurs.to_radians().sin() * v / 30.0 / k;
                }
                Schritt::Da => return assert!((lat - la) * GRAD_M < -58.0),
                x => panic!("{x:?}"),
            }
        }
        panic!("kreist");
    }

    /// Fährt nach Zeitplan; zurück: größter Rückstand in Sekunden auf freier Strecke, Abweichung, Zeit bis zum Ende
    fn nach_plan(pf: &[[f64; 2]], z: &[f64], pause: std::ops::Range<f64>) -> (Schritt, f64, f64) {
        let mut l = Lenker::mit_plan(pf, z, 0.0, true).unwrap();
        let (mut lat, mut lon, mut weit, dt) = (pf[0][0], pf[0][1], 0.0f64, 1.0 / 30.0);
        let k = GRAD_M * pf[0][0].to_radians().cos();
        for i in 0..40_000 {
            let t = i as f64 * dt;
            match l.schritt(lat, lon, dt, pause.contains(&t)) {
                Schritt::Tempo { v, kurs } => {
                    lat += kurs.to_radians().cos() * v * dt / GRAD_M;
                    lon += kurs.to_radians().sin() * v * dt / k;
                }
                ende => return (ende, t, weit),
            }
            let p = ((lon - l.mitte.1) * k, (lat - l.mitte.0) * GRAD_M);
            let q = l.punkt(l.einordnen(p));
            weit = weit.max((p.0 - q.0).hypot(p.1 - q.1));
        }
        panic!("kommt nie an")
    }

    /// 3 km Landstraße mit Knicken bis 8 Grad, 25 m/s
    fn landstrasse() -> (Vec<[f64; 2]>, Vec<f64>) {
        let k = GRAD_M * 48.2f64.to_radians().cos();
        let (mut p, mut z, mut kurs) = (vec![[48.2, 15.6]], vec![0.0], 0.0f64);
        for i in 0..60 {
            kurs += [8.0, -5.0, 6.0, -8.0, -3.0][i % 5];
            let l = p[i];
            p.push([l[0] + 50.0 * kurs.to_radians().cos() / GRAD_M, l[1] + 50.0 * kurs.to_radians().sin() / k]);
            z.push(z[i] + 2.0);
        }
        (p, z)
    }

    #[test]
    fn faehrt_nach_zeitplan_ueber_die_landstrasse() {
        let (p, z) = landstrasse();
        let (e, t, weit) = nach_plan(&p, &z, 0.0..0.0);
        assert!(e == Schritt::Da && (118.0..135.0).contains(&t) && weit < 3.0, "{e:?} {t} s, {weit} m");
    }

    #[test]
    fn pause_im_spiel_haelt_das_fahrzeug_an() {
        let (p, z) = landstrasse();
        let (e, t, _) = nach_plan(&p, &z, 20.0..50.0);
        assert!(e == Schritt::Da && (148.0..166.0).contains(&t), "{e:?} {t}");
    }

    #[test]
    fn wartet_wenn_der_plan_eine_pause_hat() {
        let (p, mut z) = landstrasse();
        z.iter_mut().skip(31).for_each(|t| *t += 60.0);
        let (e, t, _) = nach_plan(&p, &z, 0.0..0.0);
        assert!(e == Schritt::Da && (178.0..196.0).contains(&t), "{e:?} {t}");
    }

    #[test]
    fn neue_strecke_waehrend_der_fahrt() {
        let (p, z) = landstrasse();
        let mut l = Lenker::mit_plan(&p, &z, 0.0, false).unwrap();
        let (a, b) = (p[4], p[5]);
        l.weiter_ab((a[0] + b[0]) / 2.0, (a[1] + b[1]) / 2.0, 10.0, 20.0);
        assert!((l.s - 225.0).abs() < 3.0 && l.tempo() == 20.0, "{}", l.s);
    }

    #[test]
    fn im_rueckstand_erst_die_alte_strecke_zu_ende() {
        let (p, z) = landstrasse();
        let mut alt = Lenker::mit_plan(&p, &z, 0.0, true).unwrap();
        alt.weiter_ab(p[5][0], p[5][1], 10.0, 20.0);
        // Die neue Strecke beginnt 500 m weiter vorne und biegt dort ab
        let k = GRAD_M * 48.2f64.to_radians().cos();
        let neu: Vec<[f64; 2]> = (0..20).map(|i| [p[15][0], p[15][1] + i as f64 * 50.0 / k]).collect();
        let zeit: Vec<f64> = (0..20).map(|i| i as f64 * 2.5).collect();
        let bau = || Lenker::mit_plan(&neu, &zeit, 0.0, true).unwrap();
        let l = bau().wechseln(Some(&alt), &neu, &zeit, (p[5][0], p[5][1]), 10.0, 20.0).unwrap();
        assert!((l.laenge() - 1450.0).abs() < 15.0 && l.s < 5.0, "{} {}", l.laenge(), l.s);
        // ganz woanders: neu hinstellen
        assert!(bau().wechseln(Some(&alt), &neu, &zeit, (48.3, 15.6), 10.0, 20.0).is_none());
        assert!(bau().wechseln(None, &neu, &zeit, (p[5][0], p[5][1]), 10.0, 20.0).is_none());
    }

    #[test]
    fn schleicht_nicht_wenn_der_plan_vorbei_ist() {
        let (p, z) = landstrasse();
        let mut l = Lenker::mit_plan(&p, &z, 200.0, true).unwrap();
        let (mut lat, mut lon, mut t) = (p[0][0], p[0][1], 0.0);
        while let Schritt::Tempo { v, kurs } = l.schritt(lat, lon, 1.0 / 30.0, false) {
            lat += kurs.to_radians().cos() * v / 30.0 / GRAD_M;
            lon += kurs.to_radians().sin() * v / 30.0 / (GRAD_M * 48.2f64.to_radians().cos());
            t += 1.0 / 30.0;
        }
        assert!(t < 170.0, "{t} s");
    }

    #[test]
    fn haelt_vor_der_schranke() {
        for m in [300.0, 301.0, 302.0] {
            for v in [8.0, 14.0, 25.0] {
                let g = |y: f64| [48.2 + y / GRAD_M, 15.6];
                let (p, z) = ([g(0.0), g(m), g(m + 0.5), g(m + 300.0)], [0.0, m / v, m / v + 60.0, (m + 300.0) / v + 60.0]);
                let mut l = Lenker::mit_plan(&p, &z, 0.0, true).unwrap();
                let (mut lat, mut wartet, mut t) = (48.2, 0.0, 0.0);
                while let Schritt::Tempo { v: tempo, .. } = l.schritt(lat, 15.6, 1.0 / 30.0, false) {
                    lat += tempo / 30.0 / GRAD_M;
                    t += 1.0 / 30.0;
                    if t < m / v + 55.0 {
                        wartet = (lat - 48.2) * GRAD_M;
                    }
                }
                assert!((m - 4.0..m + 2.0).contains(&wartet) && t < z[3] + 25.0, "{m} m, {v} m/s: steht bei {wartet:.1}, {t:.0} s");
            }
        }
    }
}
