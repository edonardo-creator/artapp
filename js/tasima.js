// Dolap yerine girer mi: boy dolap yatık getirilip dikilirken köşegeni tavana takılır mı, dolap odanın kapısından geçer mi.
// Baza ayakları yerinde takılır sayılır (gövde boyuna girmez). Koridor dönüşü, merdiven ve asansör hesaba katılmaz. 3B kütüphaneye bağlı değildir.
import { TANIM, TABANSIZ, BAZA } from './moduller.js';
import { tavanSiniri } from './duzelt.js';

export const KASA_PAYI = 100, DIKME_PAYI = 10; // kapı ölçüsünden kasa ve kanat için düşülen; dikerken tavanda bırakılan pay (mm)
const PARCALI = /^(gen_|duk_|sal_(bank$|sedir|masa|petek|lambri)|panel|kapama|dolgu|davlumbaz|cam_makine|tv_panel|ves_panel)|^(buzdolabi|alt_solo|alt_bulasik|alt_camasir|boy_camasir)$/; // yerinde toplanan mobilya, düz panel ve hazır cihaz
const govde = m => ({ w: m.w, d: m.d, h: m.h - (m.y === 0 && TANIM[m.tip].sinif !== 'ust' && !TABANSIZ.has(m.tip) ? BAZA : 0) });

export function tasimaSorunlari(p) {
  const out = [], kapilar = p.moduller.filter(m => m.tip === 'kapi').map(k => ({ w: k.w - KASA_PAYI, h: k.h - KASA_PAYI / 2 })), kapi = kapilar.sort((a, b) => b.w - a.w)[0];
  for (const m of p.moduller) {
    if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif) || PARCALI.test(m.tip) || m.egik) continue;
    const g = govde(m), tavan = Math.floor(tavanSiniri(p, m)) - DIKME_PAYI;
    if (TANIM[m.tip].sinif === 'boy') {
      const en = Math.min(g.d, g.w), kos = Math.ceil(Math.hypot(g.h, en));
      if (g.h > 1200 && kos <= tavan && Math.hypot(m.h, en) > tavan) out.push({ id: m.id, tip: m.tip, tur: 'ayak' });
      if (g.h > 1200 && kos > tavan) out.push({ id: m.id, tip: m.tip, tur: 'dikme', kosegen: kos, tavan: tavan + DIKME_PAYI, enCok: Math.floor((Math.sqrt(tavan ** 2 - en ** 2) + m.h - g.h) / 10) * 10 });
    }
    if (kapi) { const [a, b] = [g.w, g.h, g.d].sort((x, y) => x - y); if (a > kapi.w || b > kapi.h) out.push({ id: m.id, tip: m.tip, tur: 'kapi', olcu: a > kapi.w ? a : b, kapi: a > kapi.w ? kapi.w : kapi.h }); }
  }
  return out;
}
export function tasimaMaddeleri(p) {
  const L = tasimaSorunlari(p), ayak = L.filter(s => s.tur === 'ayak');
  return [...(ayak.length ? [{ tur: 'bilgi', id: ayak[0].id, mesaj: `${ayak.length > 1 ? `${ayak.length} boy dolap` : TANIM[ayak[0].tip].ad}: baza ayakları takılıyken dikilirse tavana değer; ayakları dolap dikildikten sonra takın.` }] : []), ...L.filter(s => s.tur !== 'ayak').map(madde)];
}
const madde = s => ({ tur: 'uyari', id: s.id, ...(s.tur === 'dikme' ? { duzelt: { degis: { h: s.enCok }, yazi: `${s.enCok} mm yap` } } : null),
  mesaj: s.tur === 'dikme' ? `${TANIM[s.tip].ad}: toplu getirilirse dikilirken tavana takılır (köşegeni ${s.kosegen} mm, tavan ${s.tavan} mm). Yüksekliği en çok ${s.enCok} mm yapın, iki parça yapın ya da yerinde toplayın.`
    : `${TANIM[s.tip].ad}: kapıdan toplu geçmez (en dar ölçüsü ${s.olcu} mm, kapının net açıklığı yaklaşık ${s.kapi} mm). Yerinde toplayın ya da iki parça yapın.` });
