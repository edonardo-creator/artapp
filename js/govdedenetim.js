// Gövde denetimi: dolabın içinde birbirine giren parçalar (dar, alçak ya da sığ ölçü verilince kayıt lavaboya, çekmece tablaya çarpabilir).
// Çizimdeki parçaların kutularını karşılaştırır, hiçbir şeyi değiştirmez.
import { DOLAP_KURAL, gommeLavabo, TANIM, parcalar } from './moduller.js';
import { modulNumaralari } from './kesim.js';

const EN_AZ = 1.5, KANAL = 9; // mm: bundan az girişim sayılmaz; arkalık kanalına bu kadar girer
const kutu = q => ['x', 'y', 'z', 'sx', 'sy', 'sz'].every(k => Number.isFinite(q[k])) && !q.sekil && !q.oyuk && !q.sus && Math.min(q.sx, q.sy, q.sz) > 5;
// Tek dolap: [{ a, b, mm }] (aynı iki parça adı bir kez, en büyük girişimiyle)
export function parcaCakismalari(m) {
  if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)) return [];
  if (!DOLAP_KURAL && /^(alt|ust)_kavis/.test(m.tip)) return []; // eski kuralda kavisli tablalar listede yoktur, şablonla kesilir
  const L = parcalar(m).filter(q => kutu(q) && (q.mat === 'govde' || q.mat === 'kapak' || q.ad === 'Lavabo teknesi')), out = new Map();
  L.forEach((a, i) => {
    for (const b of L.slice(i + 1)) {
      if (a.disHat && b.disHat) continue; // birbirine geçen şişelik kafesi
      if (a.mat !== 'govde' && b.mat !== 'govde') continue;
      if ((a.icBolme && b.ad === 'Çekmece kasası') || (b.icBolme && a.ad === 'Çekmece kasası')) continue; // kasa dolu kutu olarak çizilir; bölmeler onun içindedir
      const mm = Math.min(...['x', 'y', 'z'].map(k => Math.min(a[k] + a['s' + k], b[k] + b['s' + k]) - Math.max(a[k], b[k])));
      if (mm <= EN_AZ || ((a.ad === 'Arkalık' || b.ad === 'Arkalık') && mm <= KANAL)) continue;
      const k = [a.ad, b.ad].sort().join('|'); if (!(out.get(k)?.mm >= mm)) out.set(k, { a: a.ad, b: b.ad, mm: Math.round(mm) });
    }
  });
  return [...out.values()];
}
export function govdeMaddeleri(p) {
  const { no } = modulNumaralari(p), kucuk = s => s.toLocaleLowerCase('tr');
  return p.moduller.flatMap(m => { const l = parcaCakismalari(m); return l.length ? [{ tur: 'uyari', govde: true, id: m.id, mesaj: `${no[m.id] ? `No ${no[m.id]} ` : ''}${TANIM[m.tip].ad}: ${l.slice(0, 3).map(x => `${kucuk(x.a)} ile ${kucuk(x.b)} ${x.mm} mm iç içe`).join('; ')}. ${!DOLAP_KURAL && (m.tip === 'alt_tv' || gommeLavabo(m)) ? '“Cihaz yerleri” sayfasındaki düğmeyle düzeltin' : 'Dolabın ölçüsünü ya da bölmelerini değiştirin'}.` }] : []; });
}
