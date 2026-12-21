// Serbest ölçü: odadaki iki nokta arası (her yöne). Mıknatıs: işaretçi bir köşeye, kenar ortasına, yüzey ortasına ya da kenar
// çizgisine yaklaşınca nokta oraya yapışır. Bütün ölçüler mm ve oda koordinatındadır: x sol duvardan sağa, y yerden, z arka duvardan öne.
// 3B kütüphaneye bağlı değildir; ekrana izdüşüm sahne.js'ten işlev olarak gelir.
import { TANIM, ISARETLER } from './moduller.js';
import { donusum } from './yerlesim.js';
import { olcB } from './birim.js';

// Köşe adları dolaba önden bakan kişiye göredir
const KOSE = (i, j, k) => `${j ? 'üst' : 'alt'} ${i ? 'sağ' : 'sol'} ${k ? 'ön' : 'arka'} köşe`;
const KENAR = ['alt arka kenar', 'üst arka kenar', 'alt ön kenar', 'üst ön kenar', 'sol arka dikme', 'sağ arka dikme', 'sol ön dikme', 'sağ ön dikme', 'sol alt kenar', 'sağ alt kenar', 'sol üst kenar', 'sağ üst kenar'];

// Kutunun (yerel 0..w, 0..h, 0..d) köşeleri dünyada; donus: y ekseni çevresinde açı
export function kutuKoseleri(p, r, w, h, d) {
  const c = Math.cos(r), s = Math.sin(r), K = [];
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) {
    const x = i * w, y = j * h, z = k * d;
    K.push({ i, j, k, p: [p[0] + x * c + z * s, p[1] + y, p[2] - x * s + z * c] });
  }
  return K;
}
const ort = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2];
// 12 kenar: köşe dizinleri (i*4 + j*2 + k)
const KENARLAR = [[0, 4], [2, 6], [1, 5], [3, 7], [0, 2], [4, 6], [1, 3], [5, 7], [0, 1], [4, 5], [2, 3], [6, 7]];

// Bir kutunun yakalama noktaları ve kenar çizgileri. ad: öğenin adı
export function kutuYakalama(ad, p, r, w, h, d) {
  const K = kutuKoseleri(p, r, w, h, d), noktalar = [], kenarlar = [];
  for (const q of K) noktalar.push({ p: q.p, ad: `${ad}: ${KOSE(q.i, q.j, q.k)}`, tur: 'kose' });
  KENARLAR.forEach(([a, b], n) => {
    noktalar.push({ p: ort(K[a].p, K[b].p), ad: `${ad}: ${KENAR[n]} ortası`, tur: 'orta' });
    kenarlar.push({ a: K[a].p, b: K[b].p, ad: `${ad}: ${KENAR[n]}` });
  });
  noktalar.push({ p: ort(K[2].p, K[7].p), ad: `${ad}: üst yüz ortası`, tur: 'orta' }, { p: ort(K[1].p, K[7].p), ad: `${ad}: ön yüz ortası`, tur: 'orta' });
  return { noktalar, kenarlar };
}

// Projedeki bütün yakalama noktaları: dolaplar, kapı ve pencereler, oda köşeleri. gizli: göz düğmesiyle gizlenenler
export function yakalamaListesi(proje, gizli = new Set()) {
  const { w: W, d: D, h: H } = proje.oda, noktalar = [], kenarlar = [];
  const ekle = y => { noktalar.push(...y.noktalar); kenarlar.push(...y.kenarlar); };
  for (const m of proje.moduller) {
    if (ISARETLER.has(m.tip) || gizli.has(m.id) || !TANIM[m.tip]) continue;
    const t = donusum(m, proje.oda);
    ekle(kutuYakalama(TANIM[m.tip].ad, t.p, t.r, m.w, m.h, m.d));
  }
  const oda = kutuYakalama('Oda', [0, 0, 0], 0, W, H, D);
  for (const q of oda.noktalar) q.ad = q.ad.replace('Oda: ', 'Oda köşesi: ').replace(' köşe', '').replace(/ ortası$/, ' ortası');
  for (const q of oda.noktalar) q.tur = q.tur === 'kose' ? 'oda' : 'orta';
  ekle({ noktalar: oda.noktalar.filter(q => !/yüz ortası/.test(q.ad)), kenarlar: oda.kenarlar });
  return { noktalar, kenarlar };
}

// Işının (o, d birim) 3B doğru parçasına en yakın noktası: { p, t } (t: parçadaki yer 0..1)
export function isinaEnYakin(o, d, a, b) {
  const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], w = [a[0] - o[0], a[1] - o[1], a[2] - o[2]];
  const nokta = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
  const A = nokta(u, u), B = nokta(u, d), C = nokta(d, d), Dd = nokta(u, w), E = nokta(d, w), M = A * C - B * B;
  let t = M > 1e-9 ? (B * E - C * Dd) / M : 0;
  t = Math.max(0, Math.min(1, t));
  return { t, p: [a[0] + u[0] * t, a[1] + u[1] * t, a[2] + u[2] * t] };
}

// Mıknatıs: ekran noktası e'ye en yakın aday. ekran(p) → [x, y] piksel ya da null (kamera arkası); isin: { o, d } (mm)
// yari: yakalama yarıçapı (piksel). Öncelik: köşe ve orta noktası, sonra kenar çizgisi, yoksa null
export function yapistir(e, liste, ekran, isin, yari = 14) {
  let en = null;
  for (const q of liste.noktalar) {
    const s = ekran(q.p); if (!s) continue;
    const u = Math.hypot(s[0] - e[0], s[1] - e[1]) - (q.tur === 'kose' || q.tur === 'oda' ? 3 : 0); // köşe biraz önce gelir
    if (u <= yari && (!en || u < en.u)) en = { ...q, u };
  }
  if (en || !isin) return en;
  for (const k of liste.kenarlar) {
    const { p, t } = isinaEnYakin(isin.o, isin.d, k.a, k.b);
    if (t <= 0 || t >= 1) continue;
    const s = ekran(p); if (!s) continue;
    const u = Math.hypot(s[0] - e[0], s[1] - e[1]);
    if (u <= yari * 0.7 && (!en || u < en.u)) en = { p, ad: k.ad, tur: 'kenar', u };
  }
  return en;
}

// Düz hizalama (Shift): ikinci nokta birinciye göre en uzun eksen boyunca kalır
export function hizala(p, q) {
  const f = [0, 1, 2].map(i => Math.abs(q[i] - p[i])), i = f.indexOf(Math.max(...f));
  return p.map((v, j) => j === i ? q[j] : v);
}
// İki nokta arası: boy, yatay (yerde), dikey ve eksen farkları (mm)
export function olcuBilesen(p, q) {
  const dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2];
  return { boy: Math.hypot(dx, dy, dz), yatay: Math.hypot(dx, dz), dikey: Math.abs(dy), dx: Math.abs(dx), dy: Math.abs(dy), dz: Math.abs(dz) };
}
// Ekrandaki ayrıntı: eğik ölçüde bileşenler de yazar
export function bilesenYazi(p, q) {
  const o = olcuBilesen(p, q), eksen = [o.dx, o.dy, o.dz].filter(v => v >= 1).length;
  if (eksen <= 1) return olcB(o.boy);
  const l = [o.dx >= 1 && `soldan sağa ${olcB(o.dx)}`, o.dz >= 1 && `derinlik ${olcB(o.dz)}`, o.dy >= 1 && `yükseklik ${olcB(o.dy)}`].filter(Boolean);
  return `${olcB(o.boy)} (${l.join(', ')})`;
}
