// Kullananın boyuna göre yükseklik: tezgah kaç mm olmalı, hangi rafa el yetişir. Oranlar genel vücut ölçüsü kabulleridir, kişiye göre birkaç santim değişir.
// Kişinin boyu projede p.ayar.kullanan içinde cm olarak durur. 3B kütüphaneye bağlı değildir.
import { TANIM, TEZGAH_K, STANDART_SINIR, standartAyarla, tezgahUstuMu, tezgahaOturt } from './moduller.js';
import { odaGorunumleri } from './odalar.js';

export const BOY_SINIR = [140, 210], TEZGAH_PAYI = 20; // cm; önerilen yükseklikten bu kadar sapma (mm) uygun sayılır
export const kullananBoyu = p => { const b = Math.round(Number(p?.ayar?.kullanan)); return b >= BOY_SINIR[0] && b <= BOY_SINIR[1] ? b : 0; };
// Boya göre yükseklikler (mm): tezgah = boyun yarısı + 5 cm; egil: bunun altına eğilmek gerekir; rahat: ele rahat gelen en yüksek raf; enCok: uzanınca yetişilen
export const boyOlculeri = cm => ({ tezgah: Math.round(cm * 5 / 10 + 5) * 10, egil: Math.round(cm * 0.4) * 10, rahat: Math.round(cm * 1.1) * 10, enCok: Math.round(cm * 1.2) * 10 });
// Bir rafın ya da çekmecenin yerden yüksekliğine göre bölge
export const bolge = (y, B) => y > B.enCok ? 'tabure' : y > B.rahat ? 'uzan' : y < B.egil ? 'egil' : 'kolay';
export const BOLGE_ADI = { kolay: 'Kolay', egil: 'Eğilerek', uzan: 'Uzanarak', tabure: 'Tabureyle' };

const tezgahAlti = m => TANIM[m.tip]?.sinif === 'alt' && TANIM[m.tip].tezgah && m.y < 5 && m.h > 600 && /^alt_/.test(m.tip) && !/^alt_(banyo|tv)$/.test(m.tip);
// Mutfağın bugünkü tezgah yüksekliği: en çok kullanılan alt dolap yüksekliği + tezgah; mutfak yoksa 0
export function tezgahYuksekligi(p) {
  const S = new Map();
  for (const o of odaGorunumleri(p)) for (const m of o.proje.moduller) if (tezgahAlti(m)) S.set(m.h, (S.get(m.h) || 0) + m.w);
  return S.size ? [...S].sort((a, b) => b[1] - a[1])[0][0] + TEZGAH_K : 0;
}
// Tezgahı istenen yüksekliğe getirir (p değişir). Fark önce bazaya, sınırı aşarsa gövdeye yazılır; boy ve üst dolapların tepesi yerinde kalır.
export function tezgahYukseltAlcalt(p, hedef) {
  const simdi = tezgahYuksekligi(p), fark = hedef - simdi; if (!simdi || !fark) return 0;
  const S = standartAyarla(p.ayar.std, p.ayar.olcu), baza = Math.min(STANDART_SINIR.baza[1], Math.max(STANDART_SINIR.baza[0], S.baza + fark)), h = simdi - TEZGAH_K;
  p.ayar.std = { ...S, baza, altGovde: S.altGovde + fark - (baza - S.baza) };
  const liste = [p.moduller, ...(p.odalar || []).map((o, i) => i === p.aktifOda ? null : o.veri?.moduller)].filter(Boolean);
  for (const L of liste) for (const m of L) if (tezgahAlti(m) && m.h === h) m.h += fark;
  standartAyarla(p.ayar.std, p.ayar.olcu);
  for (const L of liste) for (const m of L) if (tezgahUstuMu(m)) Object.assign(m, tezgahaOturt(m, L));
  return fark;
}
