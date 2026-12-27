// Duvardan duvara kütüphane: dolapların yüksekliği, merdiven rayının bağlandığı sabit raf, merdivenin yeri ve denetimi.
import { TANIM, T, parcalar, kitapMerMi, kitapMerOlcu } from './moduller.js';

export const RAY_KOT = 2050, MERDIVEN_PAY = 110; // rayın hedef yüksekliği; merdivenin rayın üstünde kalan boyu
export const MERDIVEN_ACI = { alt: 70, ust: 80 }, MERDIVEN_YER = 1200; // yerle açısı (derece); merdivenin inip binmek için istediği yer (mm)
const kitaplikMi = m => /^(sal_kitap|tv_kitap|gen_boy|duk_dosya)$/.test(m.tip);
// Merdivenin arkasında kalan, aynı duvardaki yerde duran dolaplar
export const rafArkasi = (p, m) => m.duvar === 'ada' ? [] : p.moduller.filter(o => o.id !== m.id && o.duvar === m.duvar && !kitapMerMi(o) && ['alt', 'boy'].includes(TANIM[o.tip]?.sinif) && o.x < m.x + m.w - 5 && o.x + o.w > m.x + 5);
// Dolabın gövdeye bağlı rafları (yerden, rafın ortası): ray ancak bunlara bağlanır
export const sabitRaflar = o => parcalar(o).filter(q => q.mat === 'govde' && !q.sekil && Math.abs(q.sy - T) < 0.5 && q.sx > 200 && q.sz > 150 && !/^(Raf|Çekmece)/.test(q.ad)).map(q => o.y + q.y + q.sy / 2);
// Yerde yatık getirilip ayağa kaldırılabilen en yüksek dolap (köşegeni tavana değmesin); levha boyunu da geçmez
export const kitaplikBoyu = (tavan, derin) => Math.floor(Math.min(2750, Math.sqrt(Math.max(0, (tavan - 10) ** 2 - derin * derin))) / 10) * 10;
// Rayın yüksekliği: dolapların ortak sabit raflarından RAY_KOT'a en yakın olanı; yoksa null
export function rayKotu(dolaplar) {
  if (!dolaplar.length) return null;
  const l = dolaplar.map(sabitRaflar), ortak = l[0].filter(y => y >= 1600 && y <= 2400 && l.every(r => r.some(v => Math.abs(v - y) <= 12)));
  return ortak.sort((a, b) => Math.abs(a - RAY_KOT) - Math.abs(b - RAY_KOT))[0] ?? null;
}
// Yeni merdiven: yan yana duran en uzun kitaplık dizisinin önüne, rayı sabit rafa gelecek yükseklikte. Uygun dizi yoksa false
export function merdivenYeri(p, m, duvar) {
  const diziler = [];
  for (const d of new Set([duvar, 'arka', 'sol', 'sag', 'on'])) {
    let son = null;
    for (const o of p.moduller.filter(o => o.duvar === d && kitaplikMi(o) && o.y < 200 && o.h > 1700).sort((a, b) => a.x - b.x)) {
      if (son && o.x - son.b < 40) { son.b = o.x + o.w; son.l.push(o); } else diziler.push(son = { d, a: o.x, b: o.x + o.w, l: [o] });
    }
  }
  const s = diziler.filter(s => s.b - s.a >= 600 && !p.moduller.some(o => kitapMerMi(o) && o.id !== m.id && o.duvar === s.d && o.x < s.b && o.x + o.w > s.a)).sort((x, y) => (y.d === duvar) - (x.d === duvar) || (y.b - y.a) - (x.b - x.a))[0];
  if (!s) return false;
  const kot = rayKotu(s.l) ?? Math.min(RAY_KOT, Math.min(...s.l.map(o => o.y + o.h)) - T / 2);
  Object.assign(m, { duvar: s.d, x: s.a, w: s.b - s.a, y: 0, h: Math.round(kot) + MERDIVEN_PAY, one: Math.max(...s.l.map(o => o.d + (o.one || 0))) });
  return true;
}
// Denetim: [[mesaj, tür]]. onu: merdivenin önündeki boşluk (mm)
export function merdivenDenetimi(p, m, onu) {
  const O = kitapMerOlcu(m), out = [], L = rafArkasi(p, m), s = v => String(Math.round(v * 10) / 10).replace('.', ','), ekle = (y, tur = 'uyari') => out.push([y, tur]);
  if (O.aci > MERDIVEN_ACI.ust) ekle(`merdiven yerle ${s(O.aci)}° açı yapıyor, çok dik; çıkan kişi geriye düşebilir. Derinliği artırın (${MERDIVEN_ACI.alt}–${MERDIVEN_ACI.ust}° uygundur).`);
  if (O.aci < MERDIVEN_ACI.alt) ekle(`merdiven yerle ${s(O.aci)}° açı yapıyor, çok yatık; odaya fazla çıkıyor. Derinliği azaltın.`);
  if (m.w < 900) ekle(`ray ${m.w} mm; merdiven ${O.gen} mm enindedir, kayacak yer kalmıyor.`);
  if (m.duvar === 'ada' || !L.length) ekle('arkasında dolap yok; rayı kitaplığın önüne yerleştirin.', 'bilgi');
  else {
    if (!L.every(o => sabitRaflar(o).some(v => Math.abs(v - m.y - O.ry) <= 25))) { const k = rayKotu(L); ekle(`ray yerden ${Math.round(m.y + O.ry)} mm’de, dolapların sabit rafına gelmiyor. ${k ? `Merdivenin yüksekliğini ${Math.round(k) + MERDIVEN_PAY - m.y} mm yapın.` : 'Bu yükseklikte bütün dolaplara sabit raf koyun.'}`); }
    if (L.some(o => parcalar(o).some(q => (q.tur === 'kapak' && q.mentese) && o.y + q.y < m.y + O.ry && o.y + q.y + q.sy > m.y + O.ry))) ekle('ray bir kapağın önünden geçiyor; kapak açılmaz. Rayın geldiği yeri açık raf yapın.');
    const ust = Math.max(...L.map(o => o.y + o.h)); if (ust - (m.y + O.ry) > 900) ekle(`rayın üstünde ${Math.round(ust - m.y - O.ry)} mm raf var; merdivenden en üst göze ulaşmak zor olabilir.`);
  }
  if (onu < 600) ekle(`merdivenin önünde ${Math.max(0, Math.round(onu))} mm kalıyor; inip binmek için en az 600 mm gerekir.`);
  return out;
}
