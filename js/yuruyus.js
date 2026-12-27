// Odada yürüyerek gezme: adım, engel ve başlangıç yeri hesabı (metre değil mm; çizen ve tuşları okuyan sahne.js ile ana.js).
import { TANIM } from './moduller.js';
import { kutu, tesisatMi } from './yerlesim.js';

export const GOVDE = 200;  // gezen kişinin yarıçapı: dolaba bundan fazla yaklaşılmaz
export const HIZ = 1400;   // mm/sn
const GECILIR = new Set(['sal_kitapmer', 'kapi', 'pencere', 'nis', 'kiris', 'spot', 'plafonyer', 'sarkit', 'davlumbaz', 'davlumbaz_ada']);

// Yürüyüşü kesen kutular: göz hizasının altında ve yerden 100 mm yukarıda gövdesi olan her şey
export function engeller(p, goz) {
  return p.moduller.filter(m => !tesisatMi(m) && !GECILIR.has(m.tip)).map(m => kutu(m, p.oda)).filter(k => k.y1 > 100 && k.y0 < goz + 100)
    .map(k => ({ x0: k.x0 - GOVDE, x1: k.x1 + GOVDE, z0: k.z0 - GOVDE, z1: k.z1 + GOVDE }));
}
export const bosMu = (x, z, oda, E) => x >= GOVDE && z >= GOVDE && x <= oda.w - GOVDE && z <= oda.d - GOVDE && !E.some(k => x > k.x0 && x < k.x1 && z > k.z0 && z < k.z1);
// Adım: engele çarpınca duvar boyunca kayar. Dönen: [x, z]
export function adimAt(x, z, dx, dz, oda, E) {
  const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 50)), kac = !bosMu(x, z, oda, E); // içeride kalmışsa (dolap üstüne kondu) çıkmasına izin verilir
  for (let i = 0; i < n; i++) {
    const a = x + dx / n, b = z + dz / n;
    if (kac || bosMu(a, b, oda, E)) { x = a; z = b; } else if (bosMu(a, z, oda, E)) x = a; else if (bosMu(x, b, oda, E)) z = b; else break;
  }
  return [Math.min(Math.max(x, GOVDE), oda.w - GOVDE), Math.min(Math.max(z, GOVDE), oda.d - GOVDE)];
}
// Başlangıç: çevresi en açık nokta; yüzü dolapların ağırlık merkezine döner. Dönen: { x, z, yon } (yon: radyan, 0 = +z)
export function baslangic(p, goz) {
  const { oda } = p, E = engeller(p, goz), l = p.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif)).map(m => kutu(m, oda));
  const mx = l.length ? l.reduce((t, k) => t + k.x0 + k.x1, 0) / 2 / l.length : oda.w / 2, mz = l.length ? l.reduce((t, k) => t + k.z0 + k.z1, 0) / 2 / l.length : 0;
  let en = null;
  for (let i = 1; i < 16; i++) for (let j = 1; j < 16; j++) {
    const x = oda.w * i / 16, z = oda.d * j / 16;
    if (!bosMu(x, z, oda, E)) continue;
    const acik = Math.min(x, z, oda.w - x, oda.d - z, 900, ...E.map(k => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)))), puan = acik + Math.min(2500, Math.hypot(x - mx, z - mz)) * 0.35;
    if (!en || puan > en.puan) en = { x, z, puan };
  }
  const { x, z } = en || { x: oda.w / 2, z: oda.d / 2 };
  return { x, z, yon: Math.atan2(mx - x, mz - z) };
}
// Gözün yüksekliği: kullananın boyundan (cm) 11 cm aşağıda; boy girilmemişse 1600 mm
export const gozYuksekligi = (p, boy = Number(p.ayar?.kullanan) || 0) => Math.round(Math.min(p.oda.h - 250, boy >= 120 && boy <= 220 ? boy * 10 - 110 : 1600));
