// Mimari planın ya da krokinin fotoğrafından oda: resimde bilinen bir ölçü, odanın köşeleri ve kapı pencere işaretlenir, gerçek ölçülere çevrilir.
// Dört köşeli odada resmin eğikliği de düzeltilir (köşeler dikdörtgene oturtulur). Bu dosya ekrana bağlı değildir.
import { eslemeBul, eslemeUygula } from './izdusum.js';
import { OLCU_TURLERI } from './yerindeolcu.js';

const uz = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const yuvarla = v => Math.round(v / 10) * 10;
// c: { olcek: { a, b, mm }, kose: [[x,y]], yon: 0..3, w, d (elle yazılan ölçü), oge: [{ tur, a, b }] } — bütün noktalar resim pikseli
export function plandanOda(c) {
  const K = c.kose || [];
  if (K.length < 4) return { hata: 'Odanın köşelerini sırayla işaretleyin (en az dört köşe).' };
  if (K.length % 2) return { hata: 'Köşe sayısı tek olamaz: duvarlar birbirine dik olmalı. Fazla köşeyi silin ya da eksik köşeyi ekleyin.' };
  if (!(c.olcek?.mm > 0) && !(c.w > 0 && c.d > 0)) return { hata: 'Planda bilinen bir ölçüyü işaretleyip kaç mm olduğunu yazın.' };
  // en uzun duvar yatay ya da dikey eksene getirilir (en küçük dönüş), sonra kullanıcının seçtiği yön
  const kenar = K.map((p, i) => [p, K[(i + 1) % K.length]]), uzun = kenar.reduce((a, b) => uz(...b) > uz(...a) ? b : a);
  let aci = Math.atan2(uzun[1][1] - uzun[0][1], uzun[1][0] - uzun[0][0]); aci -= Math.round(aci / (Math.PI / 2)) * Math.PI / 2;
  aci += (c.yon || 0) * Math.PI / 2;
  const don = ([x, y]) => [x * Math.cos(-aci) - y * Math.sin(-aci), x * Math.sin(-aci) + y * Math.cos(-aci)];
  const R = K.map(don), uyari = [];
  let cevir, kesik = [], w, d; // cevir: resim noktası → oda (mm)
  if (K.length === 4) {
    const mx = R.reduce((t, p) => t + p[0], 0) / 4, my = R.reduce((t, p) => t + p[1], 0) / 4, kose = (sx, sy) => R.findIndex(p => (p[0] - mx) * sx > 0 && (p[1] - my) * sy > 0);
    const s = [kose(-1, -1), kose(1, -1), kose(1, 1), kose(-1, 1)];
    if (new Set(s).size !== 4 || s.includes(-1)) return { hata: 'Köşeler dört köşeli bir odaya benzemiyor. Köşeleri duvar boyunca sırayla işaretleyin.' };
    const [A, B, C, D] = s.map(i => R[i]), gw = (uz(A, B) + uz(D, C)) / 2, gd = (uz(A, D) + uz(B, C)) / 2;
    const H = eslemeBul([A, B, C, D], [[0, 0], [gw, 0], [gw, gd], [0, gd]]);
    if (!H) return { hata: 'Köşeler hesaplanamadı; köşeleri yeniden işaretleyin.' };
    const ham = p => eslemeUygula(H, don(p)), oran = c.olcek?.mm > 0 ? c.olcek.mm / uz(ham(c.olcek.a), ham(c.olcek.b)) : 1;
    w = c.w || yuvarla(gw * oran); d = c.d || yuvarla(gd * oran);
    cevir = p => { const q = ham(p); return [q[0] / gw * w, q[1] / gd * d]; };
    if (Math.max(Math.abs(uz(A, B) - uz(D, C)) / gw, Math.abs(uz(A, D) - uz(B, C)) / gd) > 0.12) uyari.push('Karşılıklı duvarlar resimde farklı boyda. Fotoğraf eğik çekildiyse düzeltildi; oda gerçekten yamuksa ölçüyü yerinde alın.');
  } else {
    // dik köşeler: birbirine yakın kenarlar aynı çizgiye oturtulur
    const x0 = Math.min(...R.map(p => p[0])), x1 = Math.max(...R.map(p => p[0])), y0 = Math.min(...R.map(p => p[1])), y1 = Math.max(...R.map(p => p[1]));
    const pay = 0.03 * Math.max(x1 - x0, y1 - y0), topla = a => { const s = [...a].sort((p, q) => p - q), g = []; for (const v of s) { const e = g[g.length - 1]; if (e && v - e[e.length - 1] < pay) e.push(v); else g.push([v]); } return g.map(e => e.reduce((t, v) => t + v, 0) / e.length); };
    const X = topla(R.map(p => p[0])), Y = topla(R.map(p => p[1])), yakin = (l, v) => l.reduce((a, b) => Math.abs(b - v) < Math.abs(a - v) ? b : a);
    const O = R.map(p => [yakin(X, p[0]), yakin(Y, p[1])]);
    if (O.some((p, i) => { const q = O[(i + 1) % O.length]; return p[0] !== q[0] && p[1] !== q[1]; })) return { hata: 'Duvarlardan biri eğik görünüyor. Uygulama birbirine dik duvarlarla çalışır; köşeleri düzeltin.' };
    const gx = X[0], gy = Y[0], gw = X[X.length - 1] - gx, gd = Y[Y.length - 1] - gy, oran = c.olcek?.mm > 0 ? c.olcek.mm / uz(c.olcek.a, c.olcek.b) : 1;
    w = c.w || yuvarla(gw * oran); d = c.d || yuvarla(gd * oran);
    const mx = v => (v - gx) / gw * w, my = v => (v - gy) / gd * d;
    cevir = p => { const q = don(p); return [mx(q[0]), my(q[1])]; };
    const icinde = (x, y) => { let ic = false; for (let i = 0, j = O.length - 1; i < O.length; j = i++) if ((O[i][1] > y) !== (O[j][1] > y) && x < (O[j][0] - O[i][0]) * (y - O[i][1]) / (O[j][1] - O[i][1]) + O[i][0]) ic = !ic; return ic; };
    // dikdörtgenin dışarıda kalan parçaları: oda girintisi
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Y.length - 1; j++) if (!icinde((X[i] + X[i + 1]) / 2, (Y[j] + Y[j + 1]) / 2)) kesik.push({ x0: X[i], x1: X[i + 1], y0: Y[j], y1: Y[j + 1] });
    for (let oldu = true; oldu;) { oldu = false; dis: for (let i = 0; i < kesik.length; i++) for (let j = i + 1; j < kesik.length; j++) { const a = kesik[i], b = kesik[j]; if ((a.x0 === b.x0 && a.x1 === b.x1 && (a.y1 === b.y0 || b.y1 === a.y0)) || (a.y0 === b.y0 && a.y1 === b.y1 && (a.x1 === b.x0 || b.x1 === a.x0))) { kesik.splice(j, 1); kesik[i] = { x0: Math.min(a.x0, b.x0), x1: Math.max(a.x1, b.x1), y0: Math.min(a.y0, b.y0), y1: Math.max(a.y1, b.y1) }; oldu = true; break dis; } } }
    kesik = kesik.map(k => ({ x0: yuvarla(mx(k.x0)), x1: yuvarla(mx(k.x1)), z0: yuvarla(my(k.y0)), z1: yuvarla(my(k.y1)) }));
  }
  w = Math.round(w); d = Math.round(d);
  if (w < 1200 || d < 1200) return { hata: `Oda ${w} × ${d} mm çıktı; bir kenar 1200 mm’den kısa olamaz. Yazdığınız ölçüyü denetleyin.` };
  if (w > 15000 || d > 15000) return { hata: `Oda ${w} × ${d} mm çıktı; bu çok büyük. Yazdığınız ölçünün mm olduğunu denetleyin.` };
  const girinti = kesik.map(k => k.z0 <= 0 ? { duvar: 'arka', x: k.x0, w: k.x1 - k.x0, d: k.z1 } : k.z1 >= d ? { duvar: 'on', x: k.x0, w: k.x1 - k.x0, d: d - k.z0 }
    : k.x0 <= 0 ? { duvar: 'sol', x: k.z0, w: k.z1 - k.z0, d: k.x1 } : { duvar: 'sag', x: k.z0, w: k.z1 - k.z0, d: w - k.x0 });
  const ogeler = { arka: [], sol: [], sag: [], on: [] };
  for (const o of c.oge || []) {
    const a = cevir(o.a), b = o.b ? cevir(o.b) : a, m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], tek = OLCU_TURLERI[o.tur]?.orta;
    if (!OLCU_TURLERI[o.tur]) continue;
    const uzak = { arka: m[1], on: d - m[1], sol: m[0], sag: w - m[0] }, yatayMi = Math.abs(a[0] - b[0]) >= Math.abs(a[1] - b[1]);
    const aday = o.tur === 'kapi' || o.tur === 'pencere' ? (yatayMi ? ['arka', 'on'] : ['sol', 'sag']) : ['arka', 'on', 'sol', 'sag'];
    const duvar = aday.reduce((p, q) => Math.abs(uzak[q]) < Math.abs(uzak[p]) ? q : p), e = duvar === 'arka' || duvar === 'on' ? 0 : 1, n = 1 - e, boy = e ? d : w;
    if (tek) { ogeler[duvar].push({ tur: o.tur, x: Math.max(0, Math.min(boy, yuvarla(m[e]))) }); continue; }
    const s = Math.max(0, yuvarla(Math.min(a[e], b[e]))), g = Math.max(50, Math.min(boy - s, yuvarla(Math.abs(a[e] - b[e]))));
    ogeler[duvar].push({ tur: o.tur, x: s, w: g, ...(o.tur === 'kolon' ? { d: Math.max(50, yuvarla(Math.max(...[a[n], b[n]].map(v => duvar === 'on' ? d - v : duvar === 'sag' ? w - v : v)))) } : {}) });
  }
  return { w, d, girinti, ogeler, uyari, cevir };
}
