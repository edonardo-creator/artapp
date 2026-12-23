// Denetim uyarısını tek dokunuşla düzeltme. Uyarının duzelt alanı: { degis: { alan: değer } } uyarının dolabına yazılır, { x: [pay] } dolabı kaydırır,
// { ayar: ad } işleme kuralını açar. Düğme yalnız uyarıyı gerçekten kaldıran ve yeni sorun çıkarmayan düzeltmede görünür.
import { uyarilar } from './yerlesim.js';
import { denetle } from './denetim.js';

const say = p => uyarilar(p).length + denetle(p).maddeler.filter(m => m.tur === 'uyari').length;
export function duzeltilmis(p, madde, x = 0) {
  const D = madde.duzelt;
  if (D.ayar) return { ...p, ayar: { ...(p.ayar || {}), isleme: { ...(p.ayar?.isleme || {}), [D.ayar]: 1 } } };
  return { ...p, moduller: p.moduller.map(m => m.id === madde.id ? { ...m, ...(D.degis || {}), ...(x ? { x: m.x + x } : null) } : m) };
}
// Uygulanabilir düzeltme: { yazi, proje } ya da null
export function duzeltmeBul(p, madde, once = null) {
  if (!madde.duzelt) return null;
  const n = once ?? say(p);
  for (const x of madde.duzelt.x || [0]) {
    const q = duzeltilmis(p, madde, x);
    if (say(q) < n && !denetle(q).maddeler.some(m => m.id === madde.id && m.mesaj === madde.mesaj)) return { yazi: madde.duzelt.yazi, proje: q };
  }
  return null;
}
// Listedeki her uyarının düzeltmesi: Map(sıra → düzeltme)
export function duzeltmeler(p, maddeler) {
  const M = new Map(); let n = null;
  maddeler.forEach((m, i) => { if (!m.duzelt) return; const d = duzeltmeBul(p, m, n ??= say(p)); if (d) M.set(i, d); });
  return M;
}
