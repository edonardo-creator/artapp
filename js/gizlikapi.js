// Gizli kapı: duvardaki geçişi kapatan, bir yanından dönerek öne açılan kitaplık ya da panel. Ölçü, ağırlık ve denetim.
// Kanat ön köşesinden döner. Kitaplığın arka köşesi dönerken daha uzağa ulaşır: kilit tarafında o kadar boşluk bırakılır,
// boşluğu kanada bağlı kapama çıtası örter.
import { T, KAPAK_K, parcalar } from './moduller.js';
import { duvarBoyu, yerelKutu, kutu, kesisir, tesisatMi } from './yerlesim.js';

export const GIZLI_PAY = { mentese: 4, arti: 3, alt: 12, ust: 5 };
export const gizliMi = m => m?.tip === 'sal_gizli';
const KITAP_KG = 25; // dolu bir metre kitap rafı

// { panel, sag, D: kanadın derinliği, W, H: kanadın eni ve boyu, bos: kilit tarafındaki boşluk, x0: kanadın solu, px: dönme noktası, gecis: açıkken net geçiş }
export function gizliOlcu(m) {
  const panel = m.gizliTip === 'panel', sag = m.mentese === 'sag', D = panel ? T : m.d, ic = m.w - 2 * T - GIZLI_PAY.mentese;
  let bos = 5;
  for (let i = 0; i < 6; i++) { const W = ic - bos; bos = Math.ceil(Math.hypot(W, D) - W) + GIZLI_PAY.arti; }
  const W = ic - bos, x0 = sag ? T + bos : T + GIZLI_PAY.mentese;
  return { panel, sag, D, W, bos, x0, H: m.h - T - GIZLI_PAY.alt - GIZLI_PAY.ust, px: sag ? x0 + W : x0, raf: Math.max(1, Math.min(8, m.raf ?? 5)), gecis: Math.round(ic - (panel ? KAPAK_K + T : D)) };
}
// Kanadın ağırlığı: { bos, dolu, menteseN: üstteki dönme noktasını yana çeken kuvvet (kg) }
export function gizliAgirlik(m) {
  const O = gizliOlcu(m), bos = parcalar(m).filter(q => q.ac && (q.mat === 'govde' || q.mat === 'kapak') && !q.sus && Number.isFinite(q.sx)).reduce((t, q) => t + q.sx * q.sy * q.sz / 1e9 * 720, 0);
  const dolu = bos + (O.panel ? 0 : (O.raf + 1) * (O.W - 2 * T) / 1000 * KITAP_KG);
  return { bos: Math.round(bos), dolu: Math.round(dolu), mentese: Math.round(dolu * O.W / 2 / O.H) };
}
// Kanadın açılırken geçtiği yer (odada)
export const gizliAlani = (m, oda) => { const O = gizliOlcu(m); return { ...yerelKutu(m, oda, O.sag ? O.px - O.W : O.px, O.sag ? O.px : O.px + O.W, m.d, m.d + O.W), y0: m.y, y1: m.y + m.h }; };
export const arkaKapi = (m, moduller) => moduller.find(o => o.tip === 'kapi' && o.duvar === m.duvar && m.duvar !== 'ada' && o.x < m.x + m.w && o.x + o.w > m.x);

// Gizli kapıyı duvarındaki (yoksa başka duvardaki) kapının önüne, onu örtecek ölçüde koyar. Dönen: kapı bulundu mu
export function gizliOturt(p, m, duvar = m.duvar) {
  const l = p.moduller.filter(o => o.tip === 'kapi' && o.duvar && o.duvar !== 'ada' && !p.moduller.some(g => g.id !== m.id && gizliMi(g) && arkaKapi(g, [o]))), k = l.find(o => o.duvar === duvar) || l[0];
  if (!k) return false;
  const boy = duvarBoyu(k.duvar, p.oda), w = Math.min(boy, Math.max(m.w, k.w + 2 * T + 20)), h = Math.min(p.oda.h - 20, Math.max(m.h, k.y + k.h + T + 20));
  Object.assign(m, { duvar: k.duvar, y: 0, w, h, x: Math.round(Math.max(0, Math.min(boy - w, k.x + k.w / 2 - w / 2))) });
  if (k.kapiTip !== 'surgu') k.kapiTip = 'dis'; // odaya açılan kanat kitaplığa çarpar
  return true;
}

export function gizliDenetimi(p, m, ad = o => o.tip) {
  const O = gizliOlcu(m), A = gizliAgirlik(m), L = [];
  if (m.duvar === 'ada') return [['duvarda durmuyor; geçişin olduğu duvara yerleştirin.', 'uyari']];
  if (O.gecis < 600) L.push([`açıkken geçiş ${O.gecis} mm kalıyor; rahat geçmek için en az 600 mm önerilir. Genişliği artırın${O.panel ? '' : ' ya da derinliği azaltın'}.`, 'uyari']);
  const alan = gizliAlani(m, p.oda), k = p.moduller.find(o => o.id !== m.id && !tesisatMi(o) && !['kapi', 'pencere', 'kiris', 'sarkit', 'spot', 'plafonyer'].includes(o.tip) && kesisir(alan, kutu(o, p.oda)));
  if (k) L.push([`açılırken ${ad(k)} çarpar; önünde ${Math.round(O.W)} mm boş yer olmalı.`, 'uyari']);
  else if (alan.x0 < -1 || alan.z0 < -1 || alan.x1 > p.oda.w + 1 || alan.z1 > p.oda.d + 1) L.push([`açılırken karşı duvara çarpar; önünde ${Math.round(O.W)} mm boş yer olmalı.`, 'uyari']);
  const kapi = arkaKapi(m, p.moduller);
  if (!kapi) L.push(['arkasında kapı ya da geçiş çizili değil. Geçişin yerini kapı olarak ekleyin; kitaplığı onun önüne alın.', 'bilgi']);
  else {
    if (kapi.x < m.x + T - 1 || kapi.x + kapi.w > m.x + m.w - T + 1 || kapi.y + kapi.h > m.y + m.h) L.push([`arkasındaki kapı (${kapi.w} × ${kapi.h} mm) kasanın dışında kalıyor; gizli kapıyı en az ${kapi.w + 2 * T} mm geniş yapın ve kapıyı ortalayın.`, 'uyari']);
    if (!['dis', 'surgu'].includes(kapi.kapiTip)) L.push(['arkasındaki kapı odaya doğru açılıyor, kitaplığa çarpar. Kapıyı “Dışa açılan” yapın ya da kanadını sökün.', 'uyari']);
    if (kapi.kapiTip === 'surgu') L.push(['arkasındaki sürgülü kapının kanadı odanın içinde kayar; gizli kapıyla birlikte kullanılamaz.', 'uyari']);
  }
  if (A.dolu > 200) L.push([`kanat dolu iken yaklaşık ${A.dolu} kg; 200 kg’dan ağır kanat için genişliği, derinliği ya da raf sayısını azaltın.`, 'uyari']);
  else L.push([`kanat boş ${A.bos} kg, dolu yaklaşık ${A.dolu} kg. Dönme takımını bu ağırlığa göre seçin.`, 'bilgi']);
  return L;
}
export function gizliNotlari(m) {
  if (!gizliMi(m)) return [];
  const O = gizliOlcu(m), A = gizliAgirlik(m);
  return [
    `Gizli kapı: kanat ${Math.round(O.W)} × ${Math.round(O.H)} mm, boş ${A.bos} kg, dolu yaklaşık ${A.dolu} kg. Dönme noktası kanadın ön köşesindedir; ağır yük için üstten ve alttan milli takım seçin, üst mile gelen yan çekme yaklaşık ${A.mentese} kg`,
    `Kilit tarafında ${O.bos} mm boşluk vardır: kanadın arka köşesi dönerken bu kadar yana ulaşır, daraltmayın. Boşluğu kanada bağlı ${O.panel ? 'panel' : 'kapama çıtası'} örter`,
    'Kasayı duvara, terazisinde ve taşıyıcı yere bağlayın; kaçık kasada kanat kendi kendine açılır. Milin, tekerleğin ve kilidin delikleri föyde yoktur, alınan takımın şablonuyla açılır',
    'Arkasında oda varsa içeriden de açılabilmeli: kilidin iki yandan açılan modelini takın. Yangın çıkışı olan kapıyı bu mobilyayla kapatmayın',
  ];
}
