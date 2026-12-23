// Tarayıcıdaki yedek deposu (IndexedDB): her gün kendiliğinden alınan iç yedekler ve seçilen yedek klasörü.
// İç yedek aynı cihazdadır: yanlışlıkla silmeye ve bozulmaya karşı korur, cihaz kaybına karşı korumaz (onun için klasör ya da ortak depo).
const DB = 'artapp-yedek', SURUM = 1, GUNLUK_SINIR = 7, ONCE_SINIR = 3;

function ac() {
  return new Promise((ok, hata) => {
    if (!('indexedDB' in globalThis)) return hata(new Error('IndexedDB yok'));
    const r = indexedDB.open(DB, SURUM);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('yedek')) d.createObjectStore('yedek'); if (!d.objectStoreNames.contains('ayar')) d.createObjectStore('ayar'); };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => hata(r.error);
  });
}
async function islem(depo, kip, fn) {
  const d = await ac();
  try {
    return await new Promise((ok, hata) => {
      const t = d.transaction(depo, kip), s = t.objectStore(depo);
      const p = Promise.resolve(fn(s));
      t.oncomplete = () => p.then(ok, hata);
      t.onerror = t.onabort = () => hata(t.error);
    });
  } finally { d.close(); }
}
const iste = r => new Promise((ok, hata) => { r.onsuccess = () => ok(r.result); r.onerror = () => hata(r.error); });

// anahtar: 'gun-2026-12-22' (günlük) ya da 'once-<zaman>' (geri yüklemeden önce)
export async function icYedekKaydet(anahtar, yedek) {
  await islem('yedek', 'readwrite', s => { s.put(yedek, anahtar); });
  const liste = await icYedekler();
  const at = [...liste.filter(x => x.anahtar.startsWith('gun-')).slice(GUNLUK_SINIR), ...liste.filter(x => x.anahtar.startsWith('once-')).slice(ONCE_SINIR)];
  if (at.length) await islem('yedek', 'readwrite', s => { for (const x of at) s.delete(x.anahtar); });
}
// En yeni başta: [{ anahtar, tarih, proje }]
export async function icYedekler() {
  const [anahtarlar, degerler] = await islem('yedek', 'readonly', async s => Promise.all([iste(s.getAllKeys()), iste(s.getAll())]));
  return anahtarlar.map((a, i) => ({ anahtar: String(a), tarih: degerler[i]?.tarih || 0, proje: degerler[i]?.kitaplik?.length || 0 })).sort((a, b) => b.tarih - a.tarih);
}
export const icYedekOku = anahtar => islem('yedek', 'readonly', s => iste(s.get(anahtar)));

// Yedek klasörü (masaüstünde Chrome ve Edge): klasörün tutamacı saklanır, izin tarayıcıdadır
export const klasorKaydet = tutamac => islem('ayar', 'readwrite', s => { if (tutamac) s.put(tutamac, 'klasor'); else s.delete('klasor'); });
export const klasorOku = () => islem('ayar', 'readonly', s => iste(s.get('klasor'))).catch(() => null);
// Makinenin klasörü (ağ paylaşımı ya da USB bellek)
export const makineKlasoruKaydet = tutamac => islem('ayar', 'readwrite', s => { if (tutamac) s.put(tutamac, 'makine'); else s.delete('makine'); });
export const makineKlasoruOku = () => islem('ayar', 'readonly', s => iste(s.get('makine'))).catch(() => null);
export async function klasoreYaz(tutamac, adlar, metin) {
  for (const ad of adlar) {
    const f = await tutamac.getFileHandle(ad, { create: true }), w = await f.createWritable();
    await w.write(metin); await w.close();
  }
}
