//! Lenkt ein Fahrzeug im MSFS eine Strecke entlang (Zufahren und Wegfahren am Einsatzort).
//!
//! Der Simulator bewegt das Fahrzeug selbst, LeitWerk gibt ihm je Bild nur Tempo und Richtung. Folgt es nicht (manche Modelle
//! nehmen kein Tempo an), wird die Position gesetzt. Klappt auch das nicht, meldet `Hakt`: Dann kommt es direkt an seinen Platz.
//! Reine Rechnung ohne Simulator.

const GRAD_M: f64 = 111_320.0;
/// Reisetempo am Einsatzort (m/s), Bremsen und Anfahren (m/s²)
const TEMPO: f64 = 13.0;
const BREMSEN: f64 = 2.2;
const ANFAHREN: f64 = 2.5;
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
    seit: f64,
    /// am Ende anhalten (Zufahren) oder durchfahren (Wegfahren)
    anhalten: bool,
}

fn winkel(a: f64) -> f64 {
    (a + 540.0).rem_euclid(360.0) - 180.0
}

impl Lenker {
    /// `pfad`: [Breite, Länge], mindestens zwei verschiedene Punkte
    pub fn neu(pfad: &[[f64; 2]], anhalten: bool) -> Option<Lenker> {
        let mitte = pfad.first().map(|p| (p[0], p[1]))?;
        let k = mitte.0.to_radians().cos();
        let mut punkte: Vec<(f64, f64)> = Vec::new();
        for p in pfad {
            let q = ((p[1] - mitte.1) * GRAD_M * k, (p[0] - mitte.0) * GRAD_M);
            if !q.0.is_finite() || !q.1.is_finite() {
                return None;
            }
            if punkte.last().is_none_or(|l| (l.0 - q.0).hypot(l.1 - q.1) > 0.05) {
                punkte.push(q);
            }
        }
        if punkte.len() < 2 {
            return None;
        }
        let mut bis = vec![0.0];
        for i in 1..punkte.len() {
            bis.push(bis[i - 1] + (punkte[i].0 - punkte[i - 1].0).hypot(punkte[i].1 - punkte[i - 1].1));
        }
        let mut l = Lenker { mitte, punkte, bis, s: 0.0, v: 0.0, kurs: 0.0, art: Art::Tempo, ort: (0.0, 0.0), marke: 0.0, seit: 0.0, anhalten };
        l.kurs = l.richtung(0.0);
        // kommt von außen: schon in Fahrt
        l.v = if anhalten { TEMPO * 0.7 } else { 0.0 };
        Some(l)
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

    /// Ein Bild weiter: gemeldete Position des Fahrzeugs und Zeit seit dem letzten Mal
    pub fn schritt(&mut self, lat: f64, lon: f64, dt: f64) -> Schritt {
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
        // kommt es voran? Im zweiten Weg zählt, ob der Simulator die gesetzte Position annimmt.
        self.seit += dt;
        let folgt = match self.art {
            Art::Tempo => self.s - self.marke > 1.0,
            Art::Ort => (gemeldet.0 - self.ort.0).hypot(gemeldet.1 - self.ort.1) < 8.0,
        };
        if folgt {
            (self.marke, self.seit) = (self.s, 0.0);
        } else if self.seit > GEDULD {
            if self.art == Art::Ort {
                return Schritt::Hakt;
            }
            (self.art, self.seit, self.ort) = (Art::Ort, 0.0, gemeldet);
        }
        // Zielpunkt ein Stück voraus
        let z = self.punkt(self.s + (self.v * 0.6).clamp(2.5, 8.0));
        let soll = (z.0 - p.0).atan2(z.1 - p.1).to_degrees();
        let ab = winkel(soll - self.kurs);
        // vor jeder Kurve rechtzeitig langsamer: je schärfer, desto mehr
        let kurventempo = |grad: f64| TEMPO * (1.0 - grad.abs() / 70.0).clamp(0.14, 1.0);
        let mut v_soll = kurventempo(ab);
        for voraus in [0.0, 3.0, 6.0, 10.0, 15.0, 22.0, 30.0] {
            let s = self.s + voraus;
            if s + 2.0 < self.laenge() {
                let v = kurventempo(winkel(self.richtung(s + 2.0) - self.richtung((s - 2.0).max(0.5))));
                v_soll = v_soll.min((v * v + 2.0 * BREMSEN * voraus).sqrt());
            }
        }
        if self.anhalten {
            v_soll = v_soll.min((2.0 * BREMSEN * rest).sqrt()).max(0.7);
        }
        self.v += (v_soll - self.v).clamp(-2.5 * BREMSEN * dt, ANFAHREN * dt);
        // Wendekreis wie ein Auto, beim Umdrehen in der Sackgasse etwas enger
        let dreh = (self.v / 4.0).to_degrees().max(55.0) * dt;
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
            match l.schritt(lat, lon, dt) {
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
            match l.schritt(lat, lon, 1.0 / 30.0) {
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
}
