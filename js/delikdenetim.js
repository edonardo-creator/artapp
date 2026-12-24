// Delik denetimi: aynı parçada üst üste binen, parçanın dışına taşan ya da levhayı delip geçen delikler. İşleme föyündeki işlemlerden okur, hiçbir şeyi değiştirmez.
import { TANIM } from './moduller.js';
import { modulIslemleri, islemeKurali } from './isleme.js';
import { modulNumaralari } from './kesim.js';

const ET = 1; // iki delik arasında kalması gereken en az et (mm)
export function parcaDelikSorunlari(P) {
  const out = [];
  for (const [yuz, I] of [['', P.islem], ['öbür yüz: ', P.arka?.islem || []]]) {
    const D = I.filter(i => i.t === 'delik');
    D.forEach((a, i) => {
      const r = a.cap / 2, ad = i => i.ac || 'delik';
      if (a.x < -0.01 || a.y < -0.01 || a.x > P.boy + 0.01 || a.y > P.en + 0.01) out.push(`${yuz}${ad(a)} parçanın dışında (${a.x}, ${a.y})`);
      if (a.der >= P.kalinlik) out.push(`${yuz}${ad(a)} ${a.der} mm derin, levha ${P.kalinlik} mm: karşıya çıkar`);
      for (const b of D.slice(i + 1)) {
        const u = Math.hypot(a.x - b.x, a.y - b.y); if (u >= r + b.cap / 2 + ET) continue;
        if (u < 0.5 && a.cap === b.cap) continue; // aynı delik iki kez yazılmış: tek delik açılır
        out.push(`${yuz}${ad(a)} ile ${ad(b)} üst üste biniyor (${Math.round(a.x)}, ${Math.round(a.y)})`);
      }
    });
  }
  return out;
}
// Tek oda: [{ id, modul, parca, sorun: [yazı] }]
export function delikSorunlari(p) {
  const R = islemeKurali(p), { no } = modulNumaralari(p);
  return p.moduller.flatMap(m => modulIslemleri(m, R).map(P => ({ id: m.id, modul: `${no[m.id] ? `No ${no[m.id]} ` : ''}${TANIM[m.tip].ad}`, parca: P.ad, sorun: [...new Set(parcaDelikSorunlari(P))] })).filter(x => x.sorun.length));
}
