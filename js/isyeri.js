// Ev barı, kuaför, klinik ve karavan hazır düzenleri. koy(tip, duvar, x, ek) modülü projeye ekler. Dönen: kullanıcıya gösterilecek notlar.

import { projeAyarla } from './moduller.js';
import { karavanAgirlik, KARAVAN_LEVHA, KARAVAN_KALIN } from './karavan.js';
const on = v => Math.round(v / 10) * 10;

export function barKur(oda, duzen, koy) {
  const { w: W, d: D, h: H } = oda, not = [], h = Math.min(2100, on(H - 50));
  if (W < 600) return ['Bar için duvar dar (en az 600 mm).'];
  const orta = W >= 2100 ? Math.min(1500, on(W - 1200)) : 0, top = orta ? orta + 1200 : W >= 1200 ? 1200 : 600, x = on((W - top) / 2);
  koy('bar_sise', 'arka', x, { h });
  if (top > 600) koy('bar_dolap', 'arka', x + top - 600, { h });
  if (orta) { koy('bar_alt', 'arka', x + 600, { w: orta }); for (let i = 0, n = orta > 900 ? 2 : 1; i < n; i++) koy('bar_kadeh', 'arka', x + 600 + i * orta / n, { w: orta / n, y: 1400, h: Math.min(700, h - 1400) }); }
  if (duzen === 'banko') {
    const bw = Math.min(1800, on(W - 900)), z = 400 + 950;
    if (bw < 1200 || z + 700 + 700 > D) not.push('Banko için yer kalmadı (en az 2100 mm genişlik ve 2750 mm derinlik gerekir); yalnız duvar barı kuruldu.');
    else { koy('bar_banko', 'ada', on((W - bw) / 2), { z, w: bw, rot: 2 }); for (let i = 0, n = Math.floor(bw / 600); i < n; i++) koy('tabure', 'ada', on((W - bw) / 2 + bw * (i + 0.5) / n - 190), { z: z + 700 + 25 }); }
  }
  return not;
}
export function kuaforKur(oda, duzen, koy) {
  const { w: W, d: D, h: H } = oda, not = [], h = Math.min(2000, on(H - 50)), dolap = W >= 1900 ? 600 : 0, bos = W - dolap, n = Math.max(1, Math.floor(bos / 1250)), g = bos / n, tw = Math.min(1200, on(g - 150));
  if (W < 900) return ['Kuaför tezgahı için duvar dar (en az 900 mm).'];
  for (let i = 0; i < n; i++) { const x = on(i * g + (g - tw) / 2); koy('kua_tezgah', 'arka', x, { w: tw, h }); koy('sandalye', 'ada', x + tw / 2 - 225, { z: 700, rot: 2 }); }
  if (dolap) koy('kua_malzeme', 'arka', W - dolap, { w: dolap, h: Math.min(2100, on(H - 50)) }); else not.push('Malzeme dolabı için duvarda yer kalmadı (en az 1900 mm).');
  if (duzen === 'karsilama') {
    const w = Math.min(1600, on(W - 900)), z = D - 750 - 100;
    if (w < 1200 || z < 1200 + 900) not.push('Karşılama bankosu için yer kalmadı (en az 2100 × 2950 mm gerekir).'); else koy('duk_resepsiyon', 'ada', W - w, { z: D - 750, w, rot: 2 });
  }
  return not;
}
export function klinikKur(oda, duzen, koy) {
  const { w: W, d: D, h: H } = oda, not = [], h = Math.min(2000, on(H - 50));
  if (W < 800) return ['Klinik mobilyası için duvar dar (en az 800 mm).'];
  if (duzen === 'karsilama') {
    const n = Math.min(4, Math.floor(W / 800)), x = on((W - n * 800) / 2), w = Math.min(2000, on(W - 900));
    for (let i = 0; i < n; i++) koy('duk_dosya', 'arka', x + i * 800, { h: Math.min(1800, h), mentese: i % 2 ? 'sag' : 'sol' });
    if (w < 1200 || D < 400 + 1100 + 750 + 900) not.push('Karşılama bankosu için yer kalmadı (en az 2100 × 3150 mm gerekir).');
    else { koy('duk_resepsiyon', 'ada', on((W - w) / 2), { z: 400 + 1100, w, rot: 2 }); koy('sandalye', 'ada', on(W / 2 - 225), { z: 400 + 550, rot: 0 }); }
    return not;
  }
  koy('kli_ilac', 'arka', 0, { h });
  const kalan = W - 800, mw = Math.min(1800, on(kalan));
  if (mw >= 600) koy('kli_muayene', 'arka', 800, mw < 900 ? { w: mw, satirlar: [{ tur: 'cekmece', adet: 4 }] } : { w: mw }); else not.push('Muayene dolabı için duvarda yer kalmadı (en az 1400 mm).');
  if (W >= 2200 && D >= 2600) { koy('gen_masa', 'sag', 700, { w: 1400, keson: 'sag' }); koy('sandalye', 'ada', W - 700 - 500, { z: 700 + 350, rot: 1 }); } else not.push('Masa için yer kalmadı (en az 2200 × 2600 mm gerekir).');
  return not;
}
// Karavanın levhası ve kalınlığı projeye yazılır; dolaplar bu kalınlıkla kurulur
export function karavanHazirla(p) {
  if (p.odalar?.length > 1) return false; // levha kalınlığı bütün odalarda ortaktır: evin dolapları değişmesin
  p.ayar ||= {}; p.ayar.std = { ...(p.ayar.std || {}), govde: KARAVAN_KALIN, kapak: 16, baza: 80, arkalik: 4 }; p.ayar.uretim = { ...(p.ayar.uretim || {}), govde: KARAVAN_LEVHA, kapak: KARAVAN_LEVHA };
  projeAyarla(p.ayar);
  return true;
}
export function karavanKur(p, duzen, koy) {
  const { w: W, d: D, h: H } = p.oda, not = [];
  if (W < 900) return ['Karavan mutfağı için duvar kısa (en az 900 mm).'];
  const boy = duzen === 'tam' && W >= 1500 ? 500 : 0, mw = Math.min(D < 1900 ? 1000 : 1200, on(W - boy)), hb = Math.min(1900, on(H - 30)), uy = Math.min(1450, hb - 350);
  if (boy) koy('kar_boy', 'arka', 0, { h: hb });
  koy('kar_mutfak', 'arka', boy, { w: mw });
  for (let x = boy, k = W - boy; k >= 500; ) { const w = Math.min(1000, k < 1000 + 500 && k > 1000 ? on(k / 2) : on(k)); koy('kar_ust', 'arka', x, { w, y: uy }); x += w; k -= w; }
  if (duzen === 'tam') {
    const yw = Math.min(1900, on(W));
    if (yw < 1700 || D < 450 + 650 + 550) not.push('Yatak altı deposu için yer kalmadı (en az 1700 × 1650 mm gerekir).'); else koy('kar_yatak', 'on', on((W - yw) / 2), { w: yw, d: Math.min(700, on(D - 450 - 650)) });
    if (!boy) not.push('Gardırop için duvarda yer kalmadı (en az 1500 mm).');
  }
  not.push(p.odalar?.length > 1 ? 'Projede başka oda olduğu için levha kalınlığına dokunulmadı. Hafif, ince levhayla çizmek için karavanı ayrı proje olarak açın.' : `Karavan için gövde ${KARAVAN_KALIN} mm, kapak 16 mm hafif kontrplak seçildi; elinizdeki levha farklıysa malzemeyi ve kalınlığı değiştirin.`);
  return not;
}
export const karavanToplam = p => `Mobilyanın toplam ağırlığı yaklaşık ${karavanAgirlik(p).toplam} kg (ocak, evye ve buzdolabı hariç).`;
