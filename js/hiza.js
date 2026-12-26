// Sürüklerken hizalama: serbest mobilya duvara, odanın ortasına ve öteki mobilyanın kenarına ya da ortasına kendiliğinden yapışır;
// çevresinde kalan boşluklar canlı gösterilir. Yalnızca hesap: çizen sahne.js (3B) ve masaustu.js (plan).
import { KAPAK_K } from './moduller.js';
import { kutu, serbestMi, tesisatMi, xEksenli } from './yerlesim.js';

export const YAPISMA = 50; // mm: bu kadar yakındaki hatta yapışır

// Yapışılacak yer: { x, z } ya da null (yakında hat yok ya da orada başka mobilya var). Oda dışına çıkmaz.
export function hizala(m, istenen, moduller, oda) {
  if (m.duvar !== 'ada') return null;
  const k = kutu({ ...m, x: istenen.x, z: istenen.z }, oda), e = kutu({ ...m, x: istenen.x, z: istenen.z }, oda, KAPAK_K), o = moduller.filter(q => q.id !== m.id && !tesisatMi(q) && !['pencere', 'nis', 'kiris', 'spot', 'plafonyer'].includes(q.tip));
  const eksen = (a, b, boy) => {
    const s = []; // [kayma, öncelik]: önce duvara ve komşuya değme, sonra hizalar
    s.push([-k[a], 0], [boy - k[b], 0], [boy / 2 - (k[a] + k[b]) / 2, 2]);
    for (const q of o) {
      const g = kutu(q, oda), d = kutu(q, oda, KAPAK_K);
      s.push([d[b] - e[a], 0], [d[a] - e[b], 0], [g[a] - k[a], 1], [g[b] - k[b], 1], [(g[a] + g[b] - k[a] - k[b]) / 2, 2]);
    }
    return s.filter(([v]) => Math.abs(v) <= YAPISMA).sort((p, q) => Math.abs(p[0]) + p[1] * 8 - Math.abs(q[0]) - q[1] * 8).map(([v]) => v);
  };
  const X = [...eksen('x0', 'x1', oda.w).slice(0, 6), null], Z = [...eksen('z0', 'z1', oda.d).slice(0, 6), null];
  if (X.length + Z.length === 2) return null;
  const on = v => Math.round(v / 10) * 10;
  let en = null;
  for (const [i, dx] of X.entries()) for (const [j, dz] of Z.entries()) {
    if (dx === null && dz === null) continue;
    const puan = i + j + (dx === null ? 4 : 0) + (dz === null ? 4 : 0);
    if (en && puan >= en.puan) continue;
    const y = { x: Math.round(dx === null ? on(istenen.x) : istenen.x + dx), z: Math.round(dz === null ? on(istenen.z) : istenen.z + dz) }, g = kutu({ ...m, ...y }, oda);
    if (g.x0 < 0 || g.z0 < 0 || g.x1 > oda.w || g.z1 > oda.d || !serbestMi({ ...m, ...y }, moduller, oda)) continue;
    en = { puan, y };
  }
  return en?.y || null;
}

// Bulunduğu yerdeki hizalar: [{ x | z: hattın yeri, a, b }] (plan ekseninde, mm)
export function hizaCizgileri(m, moduller, oda) {
  if (m.duvar !== 'ada') return [];
  const k = kutu(m, oda), out = [];
  const ekle = (ad, deger, a, b) => { const v = out.find(c => Math.abs((c[ad] ?? -1e9) - deger) < 1); if (v) { v.a = Math.min(v.a, a); v.b = Math.max(v.b, b); } else out.push({ [ad]: deger, a, b }); };
  for (const [ad, a, b, p, q, boy, en] of [['x', 'x0', 'x1', 'z0', 'z1', oda.w, oda.d], ['z', 'z0', 'z1', 'x0', 'x1', oda.d, oda.w]]) {
    const orta = (k[a] + k[b]) / 2;
    if (Math.abs(orta - boy / 2) < 1) ekle(ad, boy / 2, 0, en);
    for (const o of moduller) {
      if (o.id === m.id || tesisatMi(o) || ['pencere', 'nis', 'kiris', 'spot', 'plafonyer', 'kapi'].includes(o.tip)) continue;
      const g = kutu(o, oda), L = [Math.min(k[p], g[p]), Math.max(k[q], g[q])];
      if (Math.abs(g[a] - k[a]) < 1) ekle(ad, k[a], ...L);
      if (Math.abs(g[b] - k[b]) < 1) ekle(ad, k[b], ...L);
      if (Math.abs((g[a] + g[b]) / 2 - orta) < 1) ekle(ad, orta, ...L);
    }
  }
  return out;
}

// Dört yanında (duvardaki dolapta yalnız iki yanında) en yakın engele ya da duvara kalan boşluk: [{ p: [x, z], q: [x, z], mm }]
export function cevreBosluk(m, moduller, oda) {
  const k = kutu(m, oda), cx = (k.x0 + k.x1) / 2, cz = (k.z0 + k.z1) / 2, L = { x0: 0, x1: oda.w, z0: 0, z1: oda.d };
  for (const o of moduller) {
    if (o.id === m.id || tesisatMi(o) || ['pencere', 'nis', 'kapi'].includes(o.tip)) continue;
    const g = kutu(o, oda);
    if (g.y0 >= k.y1 - 1 || g.y1 <= k.y0 + 1) continue;
    if (g.z0 < k.z1 - 1 && g.z1 > k.z0 + 1) { if (g.x1 <= k.x0 + 1) L.x0 = Math.max(L.x0, g.x1); if (g.x0 >= k.x1 - 1) L.x1 = Math.min(L.x1, g.x0); }
    if (g.x0 < k.x1 - 1 && g.x1 > k.x0 + 1) { if (g.z1 <= k.z0 + 1) L.z0 = Math.max(L.z0, g.z1); if (g.z0 >= k.z1 - 1) L.z1 = Math.min(L.z1, g.z0); }
  }
  const yan = m.duvar === 'ada' ? 'hepsi' : xEksenli(m.duvar) ? 'x' : 'z';
  return [['x', [L.x0, cz], [k.x0, cz]], ['x', [k.x1, cz], [L.x1, cz]], ['z', [cx, L.z0], [cx, k.z0]], ['z', [cx, k.z1], [cx, L.z1]]]
    .filter(([e]) => yan === 'hepsi' || e === yan).map(([, p, q]) => ({ p, q, mm: Math.round(q[0] - p[0] + q[1] - p[1]) })).filter(o => o.mm >= 5);
}
