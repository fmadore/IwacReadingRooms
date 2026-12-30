// La lumière de la salle, calculée une fois pour toutes sur les vraies formes.
//   lumiere voir  <monde.bin> <sortie>                 un octet par triangle : vu (1) ou jamais vu (0) par les caméras
//   lumiere cuire <monde.bin> <échantillons> <sortie>  par point : rouge, vert, bleu, direction dominante (x, y, z), part cachée
// Le soleil direct n'est pas compté au premier contact : la page le dessine avec ses ombres nettes. Ses rebonds le sont.
use std::sync::atomic::{AtomicUsize, Ordering};
use std::{env, fs, time::Instant};

type V = [f32; 3];
#[inline(always)] fn add(a: V, b: V) -> V { [a[0] + b[0], a[1] + b[1], a[2] + b[2]] }
#[inline(always)] fn sub(a: V, b: V) -> V { [a[0] - b[0], a[1] - b[1], a[2] - b[2]] }
#[inline(always)] fn mul(a: V, k: f32) -> V { [a[0] * k, a[1] * k, a[2] * k] }
#[inline(always)] fn had(a: V, b: V) -> V { [a[0] * b[0], a[1] * b[1], a[2] * b[2]] }
#[inline(always)] fn dot(a: V, b: V) -> f32 { a[0] * b[0] + a[1] * b[1] + a[2] * b[2] }
#[inline(always)] fn cross(a: V, b: V) -> V { [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]] }
#[inline(always)] fn mn(a: f32, b: f32) -> f32 { if a < b { a } else { b } }
#[inline(always)] fn mx(a: f32, b: f32) -> f32 { if a > b { a } else { b } }
#[inline(always)] fn norm(a: V) -> V { mul(a, 1.0 / mx(dot(a, a), 1e-20).sqrt()) }
fn lum(a: V) -> f32 { a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11 }

const PEU: usize = 8; // jusque-là, chaque source reçoit autant de rayons
const TROP: usize = 96;

struct Hasard(u64);
impl Hasard {
    #[inline(always)] fn f(&mut self) -> f32 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; ((self.0 >> 40) as f32) * (1.0 / 16777216.0) }
}

#[derive(Clone, Copy)] struct Tri { a: V, e1: V, e2: V, id: u32 }
#[derive(Clone, Copy)] struct Noeud { lo: V, a: u32, hi: V, n: u32 } // n = 0 : enfants a et a + 1
struct Source { o: V, u: V, v: V, n: V, l: V, aire: f32, ciel: bool }
struct Monde { t: Vec<Tri>, n: Vec<Noeud>, alb: Vec<V>, genre: Vec<u8>, s: Vec<Source>, soleil: V, lsol: V, porte: [f32; 5] }

fn aire(lo: V, hi: V) -> f32 { let e = sub(hi, lo); e[0] * e[1] + e[1] * e[2] + e[2] * e[0] }
fn batir(b: &mut [(V, V, V, u32)], base: usize, n: &mut Vec<Noeud>, ici: usize) {
    let (mut lo, mut hi, mut cl, mut ch) = ([1e9f32; 3], [-1e9f32; 3], [1e9f32; 3], [-1e9f32; 3]);
    for q in b.iter() { for k in 0..3 { lo[k] = mn(lo[k], q.0[k]); hi[k] = mx(hi[k], q.1[k]); cl[k] = mn(cl[k], q.2[k]); ch[k] = mx(ch[k], q.2[k]); } }
    n[ici].lo = lo; n[ici].hi = hi;
    let len = b.len();
    let (mut mieux, mut axe, mut coupe) = (len as f32 * aire(lo, hi), 3usize, 0f32);
    if len > 3 {
        for k in 0..3 {
            let e = ch[k] - cl[k]; if e < 1e-5 { continue; }
            let mut c = [0usize; 16]; let mut bl = [[1e9f32; 3]; 16]; let mut bh = [[-1e9f32; 3]; 16];
            for q in b.iter() { let i = (((q.2[k] - cl[k]) / e * 16.0) as usize).min(15); c[i] += 1; for j in 0..3 { bl[i][j] = mn(bl[i][j], q.0[j]); bh[i][j] = mx(bh[i][j], q.1[j]); } }
            let mut d = [0f32; 16]; let (mut l, mut h, mut m) = ([1e9f32; 3], [-1e9f32; 3], 0usize);
            for i in (1..16).rev() { for j in 0..3 { l[j] = mn(l[j], bl[i][j]); h[j] = mx(h[j], bh[i][j]); } m += c[i]; d[i] = if m > 0 { aire(l, h) * m as f32 } else { 0.0 }; }
            let (mut l, mut h, mut m) = ([1e9f32; 3], [-1e9f32; 3], 0usize);
            for i in 1..16 { for j in 0..3 { l[j] = mn(l[j], bl[i - 1][j]); h[j] = mx(h[j], bh[i - 1][j]); } m += c[i - 1]; if m == 0 || m == len { continue; } let x = aire(l, h) * m as f32 + d[i] + aire(lo, hi) * 0.6; if x < mieux { mieux = x; axe = k; coupe = cl[k] + e * i as f32 / 16.0; } }
        }
    }
    if axe == 3 && len <= 8 { n[ici].a = base as u32; n[ici].n = len as u32; return; }
    let mut m = 0;
    if axe < 3 { for i in 0..len { if b[i].2[axe] < coupe { b.swap(i, m); m += 1; } } }
    if m == 0 || m == len { let k = (0..3).max_by(|&i, &j| (ch[i] - cl[i]).total_cmp(&(ch[j] - cl[j]))).unwrap(); b.sort_unstable_by(|p, q| p.2[k].total_cmp(&q.2[k])); m = len / 2; }
    let g = n.len(); let vide = Noeud { lo, hi, a: 0, n: 0 }; n.push(vide); n.push(vide); n[ici].a = g as u32; n[ici].n = 0;
    let (l, r) = b.split_at_mut(m); batir(l, base, n, g); batir(r, base + m, n, g + 1);
}
#[inline(always)] fn dalle(q: &Noeud, o: V, inv: V, tmax: f32) -> f32 {
    let (mut a, mut z) = (0f32, tmax);
    for k in 0..3 { let t0 = (q.lo[k] - o[k]) * inv[k]; let t1 = (q.hi[k] - o[k]) * inv[k]; a = mx(a, mn(t0, t1)); z = mn(z, mx(t0, t1)); }
    if a <= z { a } else { 1e30 }
}
#[inline(always)] fn coupe(t: &Tri, o: V, d: V, tmax: f32) -> f32 {
    let p = cross(d, t.e2); let det = dot(t.e1, p); if det.abs() < 1e-9 { return 1e30; }
    let i = 1.0 / det; let s = sub(o, t.a); let u = dot(s, p) * i; if u < 0.0 || u > 1.0 { return 1e30; }
    let q = cross(s, t.e1); let v = dot(d, q) * i; if v < 0.0 || u + v > 1.0 { return 1e30; }
    let r = dot(t.e2, q) * i; if r > 1e-4 && r < tmax { r } else { 1e30 }
}

impl Monde {
    /// Part de lumière qui passe entre o et o + d·tmax ; le verre en laisse une partie.
    fn passe(&self, o: V, d: V, tmax: f32) -> f32 {
        let inv = [1.0 / d[0], 1.0 / d[1], 1.0 / d[2]]; let (mut pile, mut p, mut part) = ([0u32; 64], 1usize, 1f32);
        while p > 0 {
            p -= 1; let q = &self.n[pile[p] as usize]; if dalle(q, o, inv, tmax) > 1e29 { continue; }
            if q.n == 0 { pile[p] = q.a; pile[p + 1] = q.a + 1; p += 2; continue; }
            for t in &self.t[q.a as usize..(q.a + q.n) as usize] { if coupe(t, o, d, tmax) < 1e29 { if self.genre[t.id as usize] == 1 { part *= 0.93; } else { return 0.0; } } }
        }
        part
    }
    fn touche(&self, o: V, d: V) -> Option<(f32, u32, V)> {
        let inv = [1.0 / d[0], 1.0 / d[1], 1.0 / d[2]]; let (mut pile, mut p, mut mieux, mut qui) = ([(0u32, 0f32); 64], 1usize, 1e9f32, usize::MAX);
        while p > 0 {
            p -= 1; let (i, loin) = pile[p]; if loin > mieux { continue; } let q = &self.n[i as usize];
            if q.n == 0 {
                let (x, y) = (dalle(&self.n[q.a as usize], o, inv, mieux), dalle(&self.n[q.a as usize + 1], o, inv, mieux));
                let (pr, px, se, sx) = if x < y { (q.a, x, q.a + 1, y) } else { (q.a + 1, y, q.a, x) };
                if sx < 1e29 { pile[p] = (se, sx); p += 1; } if px < 1e29 { pile[p] = (pr, px); p += 1; }
                continue;
            }
            for j in q.a as usize..(q.a + q.n) as usize { let t = &self.t[j]; if self.genre[t.id as usize] == 1 { continue; } let r = coupe(t, o, d, mieux); if r < mieux { mieux = r; qui = j; } }
        }
        if qui == usize::MAX { None } else { let t = &self.t[qui]; Some((mieux, t.id, norm(cross(t.e1, t.e2)))) }
    }
    #[inline(always)] fn emet(&self, s: &Source, d: V) -> V { // d : du point vers la source. Le ciel est plus clair en haut, la rue plus sombre en bas.
        if !s.ciel { return s.l; } let h = (d[1] * 2.2 + 0.55).clamp(0.0, 1.0); let h = h * h * (3.0 - 2.0 * h); had(s.l, [0.42 + 0.58 * h, 0.44 + 0.56 * h, 0.34 + 0.66 * h])
    }
    /// Lumière d'une source, reçue en p (éclairement / pi) et sa direction.
    fn recu(&self, s: &Source, p: V, n: V, ru: f32, rv: f32) -> (V, V) {
        let v = sub(add(s.o, add(mul(s.u, ru), mul(s.v, rv))), p); let d2 = dot(v, v); let r = d2.sqrt(); let d = mul(v, 1.0 / r); let (c, cs) = (dot(n, d), -dot(s.n, d));
        if c <= 0.0 || cs <= 0.0 { return ([0.0; 3], d); }
        let k = c * cs * s.aire / (std::f32::consts::PI * mx(d2, 30.0)); let part = self.passe(add(p, mul(n, 0.06)), d, r - 0.2);
        (mul(self.emet(s, d), k * part), d)
    }
    /// Ce que donnerait une source si rien ne la cachait, à peu près. Jamais zéro quand elle peut éclairer : on s'en sert pour choisir où regarder.
    #[inline(always)] fn attendu(&self, s: &Source, p: V, n: V) -> f32 {
        let v = sub(add(s.o, mul(add(s.u, s.v), 0.5)), p); let d2 = dot(v, v); let r = mx(d2.sqrt(), 1.0); let demi = 0.5 * (dot(s.u, s.u) + dot(s.v, s.v)).sqrt() / r;
        let (c, cs) = (dot(n, v) / r + demi, -dot(s.n, v) / r + demi); if c <= 0.0 || cs <= 0.0 { return 0.0; } lum(s.l) * mn(c, 1.0) * mn(cs, 1.0) * s.aire / (d2 + s.aire * 0.25 + 30.0)
    }
    fn direct(&self, p: V, n: V, h: &mut Hasard) -> V {
        let m = self.s.len(); let mut l = [0.0; 3];
        if m > PEU { // une seule source par rebond, tirée au sort selon ce qu'on en attend
            let mut w = [0f32; TROP]; let mut t = 0f32; for (i, s) in self.s.iter().enumerate() { t += self.attendu(s, p, n); w[i] = t; }
            if t > 0.0 { let q = h.f() * t; let i = w[..m].iter().position(|&x| q < x).unwrap_or(m - 1); let part = w[i] - if i > 0 { w[i - 1] } else { 0.0 }; if part > 0.0 { l = mul(self.recu(&self.s[i], p, n, h.f(), h.f()).0, t / part); } }
        } else if m > 0 { let i = ((h.f() * m as f32) as usize).min(m - 1); l = mul(self.recu(&self.s[i], p, n, h.f(), h.f()).0, m as f32); }
        let c = dot(n, self.soleil);
        if c > 0.0 && self.lsol[0] > 0.0 { let q = &self.porte; let t = (q[0] - p[0]) / self.soleil[0]; let (y, z) = (p[1] + self.soleil[1] * t, p[2] + self.soleil[2] * t); if t > 0.0 && y > q[1] && y < q[2] && z > q[3] && z < q[4] { let o = self.passe(add(p, mul(n, 0.06)), self.soleil, 900.0); l = add(l, mul(self.lsol, c * o)); } }
        l
    }
    /// Ce qui arrive de la pièce le long de d : suite de rebonds.
    fn vient(&self, mut o: V, mut d: V, h: &mut Hasard, cache: &mut f32) -> V {
        let (mut s, mut f) = ([0.0; 3], [1f32; 3]);
        for k in 0..6 {
            let Some((t, id, g)) = self.touche(o, d) else { break };
            let envers = dot(g, d) > 0.0; if k == 0 && envers && t < 6.0 && self.genre[id as usize] != 2 { *cache += 1.0; return [0.0; 3]; }
            let n = if envers { mul(g, -1.0) } else { g }; let p = add(add(o, mul(d, t)), mul(n, 0.05)); f = had(f, self.alb[id as usize]);
            let e = self.direct(p, n, h); s = add(s, had(f, [mn(e[0], 6.0), mn(e[1], 6.0), mn(e[2], 6.0)]));
            let q = mx(f[0], mx(f[1], f[2])); if k > 0 { let r = mn(0.9, q * 1.3); if h.f() > r { break; } f = mul(f, 1.0 / r); }
            o = p; d = cosinus(n, h.f(), h.f());
        }
        s
    }
}
fn repere(n: V) -> (V, V) { let a = if n[0].abs() < 0.7 { [1.0, 0.0, 0.0] } else { [0.0, 1.0, 0.0] }; let t = norm(cross(n, a)); (t, cross(n, t)) }
fn cosinus(n: V, a: f32, b: f32) -> V { let (t, s) = repere(n); let r = a.sqrt(); let p = 6.2831855 * b; let z = mx(1.0 - a, 0.0).sqrt(); norm(add(add(mul(t, r * p.cos()), mul(s, r * p.sin())), mul(n, z + 1e-4))) }

struct Lecteur { o: Vec<u8>, p: usize }
impl Lecteur {
    fn f(&mut self) -> f32 { let v = f32::from_le_bytes(self.o[self.p..self.p + 4].try_into().unwrap()); self.p += 4; v }
    fn u(&mut self) -> u32 { let v = u32::from_le_bytes(self.o[self.p..self.p + 4].try_into().unwrap()); self.p += 4; v }
    fn v(&mut self) -> V { [self.f(), self.f(), self.f()] }
}
fn tous<T: Send + Copy + Default>(n: usize, pas: usize, f: impl Fn(usize) -> T + Sync) -> Vec<T> {
    let mut r = vec![T::default(); n]; let c = AtomicUsize::new(0); let fils = 10; let morceaux: Vec<_> = r.chunks_mut(pas).enumerate().map(|(i, m)| std::sync::Mutex::new((i, m))).collect();
    std::thread::scope(|s| { for _ in 0..fils { s.spawn(|| loop { let i = c.fetch_add(1, Ordering::Relaxed); if i >= morceaux.len() { break; } let mut g = morceaux[i].lock().unwrap(); let b = g.0 * pas; for (j, x) in g.1.iter_mut().enumerate() { *x = f(b + j); } }); } }); drop(morceaux); r
}

fn main() {
    let a: Vec<String> = env::args().collect(); let t0 = Instant::now(); let mut l = Lecteur { o: fs::read(&a[2]).unwrap(), p: 0 };
    let (nv, nf, np, ns, ne) = (l.u() as usize, l.u() as usize, l.u() as usize, l.u() as usize, l.u() as usize);
    let v: Vec<V> = (0..nv).map(|_| l.v()).collect(); let f: Vec<[u32; 3]> = (0..nf).map(|_| [l.u(), l.u(), l.u()]).collect(); let alb: Vec<V> = (0..nf).map(|_| l.v()).collect(); let genre: Vec<u8> = (0..nf).map(|_| l.u() as u8).collect();
    let pts: Vec<(V, V)> = (0..np).map(|_| (l.v(), l.v())).collect();
    let s: Vec<Source> = (0..ns).map(|_| { let (o, u, w, n, e) = (l.v(), l.v(), l.v(), l.v(), l.v()); let c = cross(u, w); Source { o, u, v: w, n, l: e, aire: dot(c, c).sqrt(), ciel: l.f() > 0.5 } }).collect();
    let (soleil, lsol) = (l.v(), l.v()); let porte = [l.f(), l.f(), l.f(), l.f(), l.f()]; let yeux: Vec<(V, V, f32)> = (0..ne).map(|_| (l.v(), l.v(), l.f())).collect();
    let mut b: Vec<(V, V, V, u32)> = f.iter().enumerate().map(|(i, q)| { let (x, y, z) = (v[q[0] as usize], v[q[1] as usize], v[q[2] as usize]); let (mut lo, mut hi) = ([0f32; 3], [0f32; 3]); for k in 0..3 { lo[k] = mn(x[k], mn(y[k], z[k])); hi[k] = mx(x[k], mx(y[k], z[k])); } (lo, hi, mul(add(lo, hi), 0.5), i as u32) }).collect();
    let mut n = vec![Noeud { lo: [0.0; 3], hi: [0.0; 3], a: 0, n: 0 }]; batir(&mut b, 0, &mut n, 0);
    let t: Vec<Tri> = b.iter().map(|q| { let g = f[q.3 as usize]; let x = v[g[0] as usize]; Tri { a: x, e1: sub(v[g[1] as usize], x), e2: sub(v[g[2] as usize], x), id: q.3 } }).collect();
    assert!(s.len() <= TROP, "trop de sources"); let m = Monde { t, n, alb, genre, s, soleil, lsol, porte }; eprintln!("{} triangles, {} nœuds, {:.1} s", nf, m.n.len(), t0.elapsed().as_secs_f32());
    if a[1] == "voir" {
        let r = tous(nf, 512, |i| {
            let q = f[i]; let (x, y, z) = (v[q[0] as usize], v[q[1] as usize], v[q[2] as usize]); let g = norm(cross(sub(y, x), sub(z, x))); let c = mul(add(add(x, y), z), 1.0 / 3.0);
            let pt = [c, add(mul(c, 0.25), mul(x, 0.75)), add(mul(c, 0.25), mul(y, 0.75)), add(mul(c, 0.25), mul(z, 0.75)), add(mul(c, 0.2), mul(add(x, y), 0.4)), add(mul(c, 0.2), mul(add(y, z), 0.4)), add(mul(c, 0.2), mul(add(z, x), 0.4))];
            for p in pt {
                for (o, d, k) in &yeux {
                    let mut e = sub(*o, p); let r = dot(e, e).sqrt(); e = mul(e, 1.0 / r); if -dot(e, *d) < *k { continue; } let s = dot(g, e); if s <= -0.02 && m.genre[i] != 2 { continue; }
                    if o[1] < 0.0 { let h = p[1] / (p[1] - o[1]); let a = add(p, mul(sub(*o, p), h * 0.999)); let l = sub(a, p); let w = dot(l, l).sqrt(); if w < 0.2 { return 1u8; } let q = [a[0], 0.05, a[2]]; if m.passe(add(p, mul(e, 0.08)), e, w - 0.3) > 0.0 && m.passe(q, norm(sub([o[0], -o[1], o[2]], q)), dot(sub([o[0], -o[1], o[2]], q), sub([o[0], -o[1], o[2]], q)).sqrt()) > 0.0 { return 1; } }
                    else if m.passe(add(p, mul(e, 0.08)), e, r - 0.2) > 0.0 { return 1u8; }
                }
                if dot(g, m.soleil) > 0.0 { let q = &m.porte; let t = (q[0] - p[0]) / m.soleil[0]; let (yy, zz) = (p[1] + m.soleil[1] * t, p[2] + m.soleil[2] * t); if t < 0.0 || (yy > q[1] - 4.0 && yy < q[2] + 4.0 && zz > q[3] - 4.0 && zz < q[4] + 4.0 && m.passe(add(p, mul(m.soleil, 0.08)), m.soleil, 900.0) > 0.0) { return 1; } }
            }
            0
        });
        eprintln!("vus : {} sur {}, {:.1} s", r.iter().filter(|&&x| x > 0).count(), nf, t0.elapsed().as_secs_f32()); fs::write(&a[3], &r).unwrap(); return;
    }
    let spp: usize = a[3].parse().unwrap(); let c = (spp as f32).sqrt().ceil() as usize; let cd = ((spp as f32 / 3.0).sqrt().ceil() as usize).max(4);
    let r = tous(np, 64, |i| {
        let (p, n) = pts[i]; let mut h = Hasard(0x9E3779B97F4A7C15u64.wrapping_mul(i as u64 + 77) ^ 0x51ED27F); for _ in 0..3 { h.f(); } let (mut e, mut w, mut cache) = ([0f32; 3], [0f32; 3], 0f32);
        let mut parts = [cd; TROP]; // rayons par source : le carré de ce nombre
        if m.s.len() > PEU { let a: Vec<f32> = m.s.iter().map(|s| m.attendu(s, p, n)).collect(); let t: f32 = a.iter().sum(); for (i, x) in a.iter().enumerate() { parts[i] = if *x > 0.0 { ((4 * cd * cd) as f32 * x / t).sqrt().ceil() as usize } else { 0 }; } }
        for (i, s) in m.s.iter().enumerate() { let cd = parts[i]; if cd == 0 { continue; } let k = 1.0 / (cd * cd) as f32; for x in 0..cd * cd { let (l, d) = m.recu(s, p, n, ((x % cd) as f32 + h.f()) / cd as f32, ((x / cd) as f32 + h.f()) / cd as f32); let l = mul(l, k); e = add(e, l); let c = mx(dot(n, d), 0.05); w = add(w, mul(d, lum(l) / c)); } }
        let k = 1.0 / (c * c) as f32; let o = add(p, mul(n, 0.06));
        for x in 0..c * c { let d = cosinus(n, ((x % c) as f32 + h.f()) / c as f32, ((x / c) as f32 + h.f()) / c as f32); let l = mul(m.vient(o, d, &mut h, &mut cache), k); e = add(e, l); let c = mx(dot(n, d), 0.05); w = add(w, mul(d, lum(l) / c)); }
        [e[0], e[1], e[2], w[0], w[1], w[2], cache * k]
    });
    eprintln!("{} points × {}, {:.1} s", np, c * c, t0.elapsed().as_secs_f32()); let o: Vec<u8> = r.iter().flat_map(|q| q.iter().flat_map(|x| x.to_le_bytes())).collect(); fs::write(&a[4], &o).unwrap();
}
