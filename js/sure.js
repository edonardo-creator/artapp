// İşin süre tahmini: atölyedeki üretim (kesim, bant, delik, paket) ve yerindeki montaj, parça ve dolap sayılarından.
// Dakikalar ortalama bir atölye içindir; atölye kendi hızını "katsayı" ile ayarlar (100 = bu tablo, 120 = %20 daha uzun sürer).
import { parcaEtiketleri } from './etiket.js';
import { odaGorunumleri } from './odalar.js';
import { kesimPlani } from './kesimplan.js';

export const SURE_DK = {
  levha: 8,        // levhanın makineye konup kesilmesi
  parca: 1.5,      // parça başına kesim, ayıklama
  bantMetre: 0.6,  // bantlanan kenarın metresi
  delik: 1.2,      // parça başına delik ve işleme
  paket: 12,       // dolap başına paketleme
  alt: 40, ust: 35, boy: 60, // dolap başına montaj (kişi-dakika)
  genis: 1.3,      // 90 cm'den geniş dolapta montaj çarpanı
  kapak: 4,        // kapak ve çekmece başına ayar
  kurulum: 60,     // yerinde hazırlık, temizlik, teslim
};
export const GUNLUK_SAAT = 7; // bir kişinin bir günde verimli çalıştığı saat

const dolapTuru = m => m.h >= 1500 ? 'boy' : /^ust/.test(m.tip) || (m.y || 0) >= 1000 ? 'ust' : 'alt';

// Dönen: { parca, levha, bantMetre, dolap: { alt, ust, boy }, kapak, uretimSaat, montajSaat (kişi-saat) }
export function isSuresi(p, { uretim = 100, montaj = 100 } = {}) {
  const { etiketler } = parcaEtiketleri(p);
  let levha = 0;
  try { levha = kesimPlani(p).gruplar.reduce((t, g) => t + g.levhalar.length, 0); } catch { levha = 0; }
  let bant = 0, kapak = 0;
  for (const e of etiketler) {
    const b = e.bant || [];
    bant += ((b[0] ? e.boy : 0) + (b[1] ? e.boy : 0) + (b[2] ? e.en : 0) + (b[3] ? e.en : 0)) / 1000;
    if (/kapak|çekmece önü|cekmece onu/i.test(e.ad || '')) kapak++;
  }
  const dolap = { alt: 0, ust: 0, boy: 0 };
  let montajDk = SURE_DK.kurulum, dolapSay = 0;
  for (const o of odaGorunumleri(p)) for (const m of o.proje.moduller || []) {
    if (!m || m.w < 150) continue;
    const t = dolapTuru(m); dolap[t]++; dolapSay++;
    montajDk += SURE_DK[t] * (m.w > 900 ? SURE_DK.genis : 1);
  }
  montajDk += kapak * SURE_DK.kapak;
  const uretimDk = levha * SURE_DK.levha + etiketler.length * (SURE_DK.parca + SURE_DK.delik) + bant * SURE_DK.bantMetre + dolapSay * SURE_DK.paket;
  const saat = (dk, k) => dolapSay ? Math.round(dk * k / 100 / 60 * 10) / 10 : 0;
  return { parca: etiketler.length, levha, bantMetre: Math.round(bant), dolap, kapak, uretimSaat: saat(uretimDk, uretim), montajSaat: saat(montajDk, montaj) };
}
// Montaj kaç gün sürer (kişi sayısıyla)
export const montajGunu = (saat, kisi = 2) => saat > 0 ? Math.max(1, Math.ceil(saat / (Math.max(1, kisi) * GUNLUK_SAAT))) : 1;
