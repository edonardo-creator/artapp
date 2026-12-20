// İki noktayla ölçü: işaretçinin yanındaki dolap kenarına, ortasına ya da duvar köşesine yapışma ve nereye yapıştığının adı.
import { TANIM } from './moduller.js';
import { DUVARLAR, duvarBoyu } from './yerlesim.js';
import { olc } from './birim.js';

const ISARET = new Set(['olcu_cizgi', 'not_yazi']);
// Duvara odanın içinden bakınca a'nın (duvar boyunca konum) arttığı yön: arka ve sağ duvarda sağa, sol ve ön duvarda sola
const tersMi = duvar => duvar === 'sol' || duvar === 'on';

// n: { duvar, a, y, id } (id: işaretçinin altındaki modül). Dönen: { duvar, a, y, on, yerA, yerY } — on: ölçünün çizileceği derinlik
export function olcuYapis(n, proje) {
  const { oda } = proje, L = duvarBoyu(n.duvar, oda), ters = tersMi(n.duvar);
  const ayni = proje.moduller.filter(m => m.duvar === n.duvar && !ISARET.has(m.tip));
  const A = [[0, ters ? 'duvarın sağ ucu' : 'duvarın sol ucu', 40], [L, ters ? 'duvarın sol ucu' : 'duvarın sağ ucu', 40]], Y = [[0, 'zemin', 40], [oda.h, 'tavan', 40]];
  for (const m of ayni) {
    const ad = TANIM[m.tip].ad, ust = m.id === n.id, e = ust ? 50 : 40, o = ust ? Math.max(40, m.w * 0.12) : 0;
    A.push([m.x, `${ad}: ${ters ? 'sağ' : 'sol'} kenar`, e], [m.x + m.w, `${ad}: ${ters ? 'sol' : 'sağ'} kenar`, e]);
    Y.push([m.y, `${ad}: alt`, e], [m.y + m.h, `${ad}: üst`, e]);
    if (ust) { A.push([m.x + m.w / 2, `${ad}: tam orta`, o]); Y.push([m.y + m.h / 2, `${ad}: yükseklik ortası`, Math.max(40, m.h * 0.06)]); }
  }
  const sec = (v, liste) => {
    let en = null;
    for (const [k, ad, pay] of liste) { const u = Math.abs(k - v); if (u <= pay && (!en || u < en.u)) en = { k: Math.round(k), ad, u }; }
    return en ? [en.k, en.ad] : [Math.round(v / 10) * 10, ''];
  };
  const [a, yerA] = sec(n.a, A), [y, yerY] = sec(n.y, Y), mod = ayni.find(m => m.id === n.id);
  return { duvar: n.duvar, a, y, yerA, yerY, on: mod ? mod.d + 24 : 4 };
}
// İki nokta arasındaki ölçü yatay mı, dikey mi; boyu (mm)
export function olcuArasi(p, q) {
  const dx = Math.abs(q.a - p.a), dy = Math.abs(q.y - p.y);
  return { yatay: dx >= dy, boy: Math.max(dx, dy) };
}
// Ekranda görünen yazı. yatay verilmezse (ilk nokta) iki yön de söylenir
export function olcuYazi(q, oda, yatay = null) {
  const ters = tersMi(q.duvar), L = duvarBoyu(q.duvar, oda), soldan = ters ? L - q.a : q.a;
  const a = `${q.yerA ? q.yerA + ' · ' : ''}soldan ${olc(soldan)}`, y = `${q.yerY ? q.yerY + ' · ' : ''}yerden ${olc(q.y)}`;
  return yatay === true ? a : yatay === false ? y : q.yerA ? `${a} · yerden ${olc(q.y)}` : `soldan ${olc(soldan)} · ${y}`;
}
export const olcuDuvarAdi = d => DUVARLAR[d] || '';
