// Raf sarkması (sehim): iki ucundan taşınan rafın yük altında ortada ne kadar eğileceği ve dikmesiz en uzun açıklık.
// Yayılı yük, iki ucu serbest kiriş: 5·q·L⁴ / (384·E·I). Suntalam ve MDF yük altında zamanla eğilmeyi sürdürür; uzun süreli sarkma iki katı alınır.
// Değerler genel kabuldür, üretici belgesinin yerini tutmaz. 3B kütüphaneye bağlı değildir.
import { TANIM, parcalar } from './moduller.js';
import { modulMalzemesi } from './uretim.js';

export const RAF_YUK = { hafif: 20, giysi: 30, mutfak: 40, kitap: 60 }; // kg/m²
export const RAF_E = { sunta: 2600, mdf: 3000, kontrplak: 6500 }, UZUN_KAT = 2, SARKMA_ORAN = 150; // esneklik (N/mm²), uzun süre katsayısı, açıklık / 150'den çoğu gözle görülür
const yukTuru = m => /^ban_|_ayna$|_banyo$/.test(m.tip) ? 'hafif' : /^(gar|ves)_|gardirop|vestiyer|^duk_giyim/.test(m.tip) ? 'giysi' : /^(duk_(?!banko)|gen_)|kitap|gizli/.test(m.tip) ? 'kitap' : 'mutfak';
const esneklik = tur => /mdf/i.test(tur || '') ? RAF_E.mdf : /kontr/i.test(tur || '') ? RAF_E.kontrplak : RAF_E.sunta;

// L: açıklık, t: kalınlık (mm), yuk: kg/m². Dönen: zamanla oluşan sarkma (mm)
export const rafSarkmasi = (L, t, yuk, E = RAF_E.sunta) => UZUN_KAT * 5 * (yuk * 9.81 / 1e6) * L ** 4 * 12 / (384 * E * t ** 3);
export const enUzunAciklik = (t, yuk, E = RAF_E.sunta) => Math.floor(Math.cbrt(384 * E * t ** 3 / (SARKMA_ORAN * UZUN_KAT * 60 * (yuk * 9.81 / 1e6))) / 10) * 10;

// Fazla sarkan raflar, modül başına en uzunu: [{ id, tip, L, t, sarkma, enUzun, tur, yuk }]
export function sarkanRaflar(p) {
  const out = [];
  for (const m of p.moduller) {
    if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)) continue;
    const tur = yukTuru(m), yuk = RAF_YUK[tur], E = esneklik(modulMalzemesi(m, p).govde);
    let en = null;
    for (const q of parcalar(m)) {
      if (q.ad !== 'Raf' || q.sekil || !(q.sy >= 10 && q.sy <= 60)) continue;
      const L = Math.round(Math.max(q.sx, 0)), s = rafSarkmasi(L, q.sy, yuk, E);
      if (L >= q.sz && s > L / SARKMA_ORAN && (!en || s > en.sarkma)) en = { L, t: q.sy, sarkma: s };
    }
    if (en) out.push({ id: m.id, tip: m.tip, ...en, enUzun: enUzunAciklik(en.t, yuk, E), tur, yuk });
  }
  return out;
}

export const sehimMaddeleri = p => sarkanRaflar(p).map(s => ({ tur: 'uyari', id: s.id, mesaj: `${TANIM[s.tip].ad}: ${s.L} mm raf ${s.tur === 'kitap' ? 'kitap ve ürün' : s.tur === 'hafif' ? 'hafif eşya' : s.tur === 'giysi' ? 'katlı giysi' : 'mutfak eşyası'} yükünde (${s.yuk} kg/m²) zamanla yaklaşık ${Math.round(s.sarkma)} mm sarkar. Araya dikme koyun ya da rafı en çok ${s.enUzun} mm yapın.` }));
