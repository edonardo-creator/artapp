// İş takibi: her projenin iş durumu, önemli tarihleri ve ödemeleri (projenin içinde `is` alanında saklanır,
// proje ile birlikte ortak depoya ve öteki cihazlara gider). Bu dosya 3B kütüphaneye ve ekrana bağlı değildir.

// Sıra önemlidir: iş bu adımlarla ilerler. 'iptal' sıranın dışındadır.
export const DURUMLAR = [
  ['teklif', 'Teklif hazırlanıyor'],
  ['verildi', 'Teklif verildi'],
  ['onay', 'Onaylandı'],
  ['uretim', 'Üretimde'],
  ['montaj', 'Montajda'],
  ['teslim', 'Teslim edildi'],
  ['iptal', 'Vazgeçildi'],
];
export const DURUM_ADI = Object.fromEntries(DURUMLAR);
// Her adımın tarihi: adıma geçildiği gün kendiliğinden yazılır, sonra elle değiştirilebilir.
// montaj tarihi ileri bir gün de olabilir (planlanan montaj günü).
export const TARIHLER = [
  ['olcu', 'Ölçü günü'],
  ['verildi', 'Teklif verildi'],
  ['onay', 'Onay ve kapora'],
  ['uretim', 'Üretime başlandı'],
  ['montaj', 'Montaj günü'],
  ['teslim', 'Teslim edildi'],
];
export const ODEME_TURLERI = [['nakit', 'Nakit'], ['havale', 'Havale / EFT'], ['kart', 'Kredi kartı'], ['cek', 'Çek / senet']];

const GUN = /^\d{4}-\d{2}-\d{2}$/;
const gun = v => (typeof v === 'string' && GUN.test(v) ? v : '');
const para = v => { const n = Math.round((Number(v) || 0) * 100) / 100; return Number.isFinite(n) && n > 0 ? n : 0; };

// Bugünün tarihi 'YYYY-AA-GG' biçiminde (yerel saate göre)
export function bugunu(t = new Date()) {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

// Projedeki iş bilgisinin temizlenmiş kopyası. Eski projelerde alan yoktur: "Teklif hazırlanıyor" sayılır.
export function isBilgisi(p) {
  const i = p && typeof p.is === 'object' && p.is ? p.is : {};
  const tarih = {};
  for (const [k] of TARIHLER) { const g = gun(i.tarih?.[k]); if (g) tarih[k] = g; }
  const odemeler = (Array.isArray(i.odemeler) ? i.odemeler : [])
    .map(o => ({ tarih: gun(o?.tarih), tutar: para(o?.tutar), tur: ODEME_TURLERI.some(t => t[0] === o?.tur) ? o.tur : 'nakit', not: String(o?.not || '').slice(0, 120) }))
    .filter(o => o.tutar > 0);
  return {
    durum: DURUM_ADI[i.durum] ? i.durum : 'teklif',
    tarih,
    tutar: para(i.tutar), // anlaşılan fiyat; boşsa teklifin genel toplamı geçerlidir
    odemeler,
    not: String(i.not || '').slice(0, 2000),
  };
}

// Durumu değiştirir; o adımın tarihi boşsa bugünü yazar. Yeni iş bilgisini döndürür (p değiştirilmez).
export function durumDegis(is, yeni, bugun = bugunu()) {
  if (!DURUM_ADI[yeni]) return is;
  const tarih = { ...is.tarih };
  if (TARIHLER.some(t => t[0] === yeni) && !tarih[yeni]) tarih[yeni] = bugun;
  return { ...is, durum: yeni, tarih };
}

// Sıradaki adım (son adımda ve vazgeçilmiş işte yoktur)
export function sonrakiDurum(durum) {
  const sira = DURUMLAR.map(d => d[0]).filter(d => d !== 'iptal'), i = sira.indexOf(durum);
  return i >= 0 && i < sira.length - 1 ? sira[i + 1] : '';
}

const gunFarki = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);

// İşin özeti: anlaşılan fiyat, alınan, kalan para ve dikkat isteyen durumlar.
// teklifToplam: teklifin genel toplamı (KDV dahil); bugun: 'YYYY-AA-GG'
export function isOzeti(p, teklifToplam = 0, bugun = bugunu()) {
  const is = isBilgisi(p);
  const anlasilan = is.tutar || para(teklifToplam);
  const alinan = Math.round(is.odemeler.reduce((t, o) => t + o.tutar, 0) * 100) / 100;
  const kalan = Math.round((anlasilan - alinan) * 100) / 100;
  const uyarilar = [];
  const acik = !['teslim', 'iptal'].includes(is.durum);
  const mg = is.tarih.montaj;
  if (acik && mg) {
    const f = gunFarki(mg, bugun);
    if (f < 0 && is.durum !== 'montaj') uyarilar.push({ tur: 'gecikti', yazi: `Montaj günü ${-f} gün geçti` });
    else if (f >= 0 && f <= 7 && ['onay', 'uretim'].includes(is.durum)) uyarilar.push({ tur: 'yakin', yazi: f === 0 ? 'Montaj bugün' : `Montaja ${f} gün var` });
  }
  if (is.durum === 'teklif' && is.tarih.olcu) {
    const f = gunFarki(is.tarih.olcu, bugun);
    if (f >= 0 && f <= 3) uyarilar.push({ tur: 'yakin', yazi: f === 0 ? 'Ölçü bugün' : f === 1 ? 'Ölçü yarın' : `Ölçüye ${f} gün var` });
  }
  if (is.durum === 'verildi' && is.tarih.verildi) {
    const f = gunFarki(bugun, is.tarih.verildi);
    if (f >= 7) uyarilar.push({ tur: 'bekliyor', yazi: `Teklif ${f} gündür yanıt bekliyor` });
  }
  if (is.durum === 'teslim' && kalan > 0.009) uyarilar.push({ tur: 'alacak', yazi: 'Teslim edildi, ödeme tamamlanmadı' });
  if (kalan < -0.009) uyarilar.push({ tur: 'fazla', yazi: 'Alınan para anlaşılan fiyattan fazla' });
  return { ...is, durumAdi: DURUM_ADI[is.durum], anlasilan, teklifToplam: para(teklifToplam), alinan, kalan, uyarilar, acik };
}

// Takvim: işlerin tarihleri ve ödemeleri gün gün. kayitlar: [{ id, ad, musteri, proje }]
// Dönen: [{ gun, tur, id, ad, yazi, plan, tutar? }] tarihe göre sıralı. plan: henüz gelmemiş ya da yapılmamış iş (montaj günü, ölçü günü)
const TAKVIM_YAZI = { olcu: 'Ölçü', verildi: 'Teklif verildi', onay: 'Onay', uretim: 'Üretime başlandı', montaj: 'Montaj', teslim: 'Teslim' };
export function takvimOlaylari(kayitlar, bugun = bugunu()) {
  const l = [];
  for (const k of kayitlar) {
    const is = isBilgisi(k.proje), ad = k.musteri || k.ad || 'Adsız';
    if (is.durum === 'iptal') continue;
    for (const [t] of TARIHLER) {
      const g = is.tarih[t];
      if (!g) continue;
      const plan = (t === 'montaj' && !['montaj', 'teslim'].includes(is.durum)) || (t === 'olcu' && g > bugun);
      l.push({ gun: g, tur: t, id: k.id, ad, yazi: TAKVIM_YAZI[t] + (plan && g < bugun ? ' (gecikti)' : ''), plan, gecikti: plan && g < bugun });
    }
    for (const o of is.odemeler) if (o.tarih) l.push({ gun: o.tarih, tur: 'odeme', id: k.id, ad, yazi: 'Ödeme', tutar: o.tutar, plan: false, gecikti: false });
  }
  const sira = { olcu: 0, montaj: 1, teslim: 2, uretim: 3, onay: 4, verildi: 5, odeme: 6 };
  return l.sort((a, b) => a.gun.localeCompare(b.gun) || sira[a.tur] - sira[b.tur] || a.ad.localeCompare(b.ad, 'tr'));
}

// Ayın takvim ızgarası, pazartesiden başlar: haftalar × 7 gün ('YYYY-AA-GG' ya da ay dışındaysa null). ay: 1–12
export function ayIzgarasi(yil, ay) {
  const ilk = new Date(Date.UTC(yil, ay - 1, 1)), gunSay = new Date(Date.UTC(yil, ay, 0)).getUTCDate();
  const bas = (ilk.getUTCDay() + 6) % 7, h = [];
  let hafta = Array(bas).fill(null);
  for (let g = 1; g <= gunSay; g++) {
    hafta.push(`${yil}-${String(ay).padStart(2, '0')}-${String(g).padStart(2, '0')}`);
    if (hafta.length === 7) { h.push(hafta); hafta = []; }
  }
  if (hafta.length) h.push([...hafta, ...Array(7 - hafta.length).fill(null)]);
  return h;
}

// Bütün işlerin panosu: her durumda kaç iş var, açık işlerde toplam alacak, dikkat isteyen işler.
// kayitlar: [{ id, ad, ozet }] (ozet: isOzeti sonucu)
export function isPanosu(kayitlar) {
  const sayi = Object.fromEntries(DURUMLAR.map(d => [d[0], 0]));
  let alacak = 0, alinan = 0;
  const dikkat = [];
  for (const k of kayitlar) {
    const o = k.ozet;
    sayi[o.durum]++;
    if (o.durum !== 'iptal' && ['onay', 'uretim', 'montaj', 'teslim'].includes(o.durum)) { alacak += Math.max(0, o.kalan); alinan += o.alinan; }
    for (const u of o.uyarilar) dikkat.push({ id: k.id, ad: k.ad, ...u });
  }
  const sira = { gecikti: 0, yakin: 1, alacak: 2, bekliyor: 3, fazla: 4 };
  dikkat.sort((a, b) => sira[a.tur] - sira[b.tur]);
  return { sayi, alacak: Math.round(alacak * 100) / 100, alinan: Math.round(alinan * 100) / 100, dikkat };
}
