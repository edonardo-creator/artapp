// İş takibi: her projenin iş durumu, önemli tarihleri ve ödemeleri (projenin içinde `is` alanında saklanır,
// proje ile birlikte ortak depoya ve öteki cihazlara gider). Bu dosya 3B kütüphaneye ve ekrana bağlı değildir.
import { kesilenTemiz } from './takim.js';
import { cevapListesi } from './cevap.js';
import { teklifEskime, teklifKaydiTemiz } from './teklifeskime.js';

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
// Montaj günü kontrol listesi (montaj kartı)
export const MONTAJ_KONTROL = [['tesisat', 'Su, gider, doğalgaz ve priz yerleri kontrol edildi'], ['terazi', 'Dolaplar terazide, birbirine bağlandı'], ['duvar', 'Üst ve boy dolaplar duvara sabitlendi'],
  ['tezgah', 'Tezgah takıldı, silikon çekildi'], ['ayar', 'Kapak ve çekmece ayarları yapıldı'], ['kulp', 'Kulplar ve aksesuarlar takıldı'], ['cihaz', 'Ankastre cihazlar yerleşti'],
  ['temizlik', 'Temizlik yapıldı, atıklar alındı'], ['anlatim', 'Müşteriye kullanım ve bakım anlatıldı']];
export const MONTAJ_FOTO_SINIR = 8;
// Montajda çıkan eksikler: kalem kalem, dolaba bağlı. bitti: giderildiği gün, servis: servis kaydına aktarıldığı gün
export const EKSIK_TURLERI = [['cizik', 'Çizik ya da hasarlı'], ['hirdavat', 'Hırdavat, kulp ya da aksesuar eksik'], ['ayar', 'Ayar istiyor'], ['olcu', 'Ölçü tutmadı'], ['eksik', 'Parça eksik'], ['diger', 'Diğer']];
export const EKSIK_KESIM = new Set(['cizik', 'olcu', 'eksik']); // yeniden kesim gerektirebilen türler
export const EKSIK_SINIR = 60, EKSIK_FOTO_SINIR = 12;
export const eksikAdi = e => EKSIK_TURLERI.find(t => t[0] === e.tur)?.[1] || 'Diğer';
export const eksikYazi = e => [e.ad, eksikAdi(e), e.not].filter(Boolean).join(' · ');
export const eksikAcik = e => !e.bitti && !e.servis;
const eksikListesi = l => { let f = 0; return (Array.isArray(l) ? l : []).filter(e => e && e.id && (e.not || e.tur)).slice(-EKSIK_SINIR).map(e => ({ id: String(e.id).slice(0, 24), modul: String(e.modul || '').slice(0, 40), ad: String(e.ad || '').slice(0, 80),
  tur: EKSIK_TURLERI.some(t => t[0] === e.tur) ? e.tur : 'diger', not: String(e.not || '').trim().slice(0, 300), gun: gun(e.gun), bitti: gun(e.bitti), servis: gun(e.servis),
  foto: typeof e.foto === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(e.foto) && e.foto.length < 300000 && ++f <= EKSIK_FOTO_SINIR ? e.foto : '' })); };
const montajBilgisi = m => {
  const o = m && typeof m === 'object' ? m : {}, bayrak = (x, izin) => Object.fromEntries(Object.entries(x && typeof x === 'object' ? x : {}).filter(([k, v]) => v === true && (!izin || izin.has(k))).slice(0, 500).map(([k]) => [String(k).slice(0, 40), true]));
  const foto = (Array.isArray(o.foto) ? o.foto : []).filter(f => typeof f?.v === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(f.v) && f.v.length < 600000).slice(0, MONTAJ_FOTO_SINIR).map(f => ({ v: f.v, gun: gun(f.gun) }));
  return { modul: bayrak(o.modul), kontrol: bayrak(o.kontrol, new Set(MONTAJ_KONTROL.map(k => k[0]))), foto, eksik: String(o.eksik || '').slice(0, 1000), eksikler: eksikListesi(o.eksikler), ...(o.usta && typeof o.usta === 'object' ? { usta: { ad: String(o.usta.ad || '').slice(0, 60), gun: gun(o.usta.gun), bitti: o.usta.bitti === true } } : {}) }; // usta: montajcıdan gelen son bilgi (montajlink.js)
};
// İşin gerçek giderleri (fatura, işçilik, nakliye): teslimden sonra teklifteki tahmini maliyetle karşılaştırılır
export const GIDER_TURLERI = [['malzeme', 'Levha ve bant'], ['hirdavat', 'Hırdavat ve aksesuar'], ['kapak', 'Hazır kapak ve cam'], ['tezgah', 'Tezgah'], ['iscilik', 'İşçilik'], ['nakliye', 'Nakliye ve yol'], ['diger', 'Diğer']];
export const ODEME_TURLERI = [['nakit', 'Nakit'], ['havale', 'Havale / EFT'], ['kart', 'Kredi kartı'], ['cek', 'Çek / senet']];

export const SERVIS_SINIR = 60;
export const servisAcik = s => !s.bitti;
// Teslim gününden garanti bitişi: { bitis, icinde, kalanGun } (teslim edilmemişse ya da süre 0 ise null)
export function garantiDurumu(teslim, yil, bugun = bugunu()) {
  if (!teslim || !(yil > 0)) return null;
  const d = new Date(Date.UTC(Number(teslim.slice(0, 4)) + yil, Number(teslim.slice(5, 7)) - 1, Number(teslim.slice(8))));
  const bitis = d.toISOString().slice(0, 10);
  return { bitis, icinde: bugun <= bitis, kalanGun: gunFarki(bitis, bugun) };
}

// Çalışma kayıtları (iscilik.js) ve ödeme planı sınırları
export const CALISMA_TURU = [['uretim', 'Atölye'], ['montaj', 'Montaj'], ['diger', 'Diğer']];
export const PLAN_SINIR = 26, CALISMA_SINIR = 600;
const imzaResmi = v => /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v || '') && v.length < 200000 ? v : '';
// İşin bütün gerçek giderleri: yazılan giderler ve ustaların çalışması (saat × ücret)
export const isGiderleri = is => [...is.giderler, ...is.calisma.filter(c => c.ucret > 0).map(c => ({ tarih: c.gun, tutar: Math.round(c.saat * c.ucret * 100) / 100, tur: 'iscilik', not: `${c.kim}, ${c.saat.toLocaleString('tr-TR')} saat` }))];
// Ödeme planı ile alınan para: ödemeler plandaki satırları gün sırasıyla kapatır. Satıra odenen, kalan ve durum eklenir (sıra değişmez).
export function planDurumu(plan, alinan, bugun = bugunu()) {
  let k = alinan; const s = plan.map(x => ({ ...x }));
  for (const x of [...s].sort((a, b) => (a.gun || '9').localeCompare(b.gun || '9'))) {
    x.odenen = Math.round(Math.min(x.tutar, Math.max(0, k)) * 100) / 100; k -= x.odenen; x.kalan = Math.round((x.tutar - x.odenen) * 100) / 100;
    x.durum = x.kalan < 0.01 ? 'odendi' : x.gun && x.gun < bugun ? 'gecikti' : x.gun === bugun ? 'bugun' : x.odenen > 0 ? 'kismi' : 'bekliyor';
  }
  return s;
}
// Bir ay sonrası (31 Ocak + 1 ay = Şubatın son günü)
export function ayEkle(g, n) { const [y, a, d] = g.split('-').map(Number), son = new Date(Date.UTC(y, a - 1 + n + 1, 0)); return new Date(Date.UTC(son.getUTCFullYear(), son.getUTCMonth(), Math.min(d, son.getUTCDate()))).toISOString().slice(0, 10); }
// Kapora yüzdesi ve aylık taksitlerle plan; taksitler tam liradır, küsurat son taksite kalır
export function planKur(toplam, { kapora = 40, taksit = 2, ilk = '', bugun = bugunu() } = {}) {
  if (!(toplam > 0)) return [];
  const n = Math.min(24, Math.max(0, Math.round(Number(taksit) || 0))), kp = n ? Math.min(toplam, Math.round(toplam * Math.min(100, Math.max(0, Number(kapora) || 0)) / 100)) : toplam, l = [];
  if (kp > 0) l.push({ ad: n ? 'Kapora' : 'Peşin', gun: bugun, tutar: kp });
  let kalan = toplam - kp; const bas = gun(ilk) || ayEkle(bugun, 1), pay = Math.floor(kalan / (n || 1));
  for (let i = 0; i < n && kalan > 0.009; i++) { const t = i === n - 1 || pay < 1 ? kalan : pay; l.push({ ad: `${i + 1}. taksit`, gun: ayEkle(bas, i), tutar: Math.round(t * 100) / 100 }); kalan -= t; }
  return l;
}

const GUN = /^\d{4}-\d{2}-\d{2}$/;
const gun = v => (typeof v === 'string' && GUN.test(v) ? v : '');
const para = v => { const n = Math.round((Number(v) || 0) * 100) / 100; return Number.isFinite(n) && n > 0 ? n : 0; };

// Bugünün tarihi 'YYYY-AA-GG' biçiminde (yerel saate göre)
export function bugunu(t = new Date()) {
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
}

const GUNLUK_ASAMA = [['kesim', 1], ['bant', 2], ['delik', 4], ['paket', 8]];
const gunlukTemiz = g => { const o = {}; for (const [k, v] of Object.entries(g && typeof g === 'object' ? g : {}).sort((a, b) => a[0].localeCompare(b[0])).slice(-400)) { if (!gun(k) || !v) continue; const s = {}; for (const [a] of GUNLUK_ASAMA) { const n = Math.round(Number(v[a]) || 0); if (n > 0) s[a] = Math.min(n, 99999); } if (Object.keys(s).length) o[k] = s; } return o; };
// Üretim işaretlerinin değişimini bugünün sayısına yazar (geri alınan işaret bugünden düşer). Dönen: yeni iş bilgisi
export function gunlukIsle(is, uretim, bugun = bugunu()) {
  const s = { ...(is.gunluk?.[bugun] || {}) }; for (const no of new Set([...Object.keys(is.uretim || {}), ...Object.keys(uretim)])) for (const [a, b] of GUNLUK_ASAMA) { const f = ((uretim[no] || 0) & b ? 1 : 0) - ((is.uretim?.[no] || 0) & b ? 1 : 0); if (f) s[a] = Math.max(0, (s[a] || 0) + f); }
  const gunluk = gunlukTemiz({ ...(is.gunluk || {}), [bugun]: s }), y = { ...is, uretim }; if (Object.keys(gunluk).length) y.gunluk = gunluk; else delete y.gunluk; return y;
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
    giderler: (Array.isArray(i.giderler) ? i.giderler : []).slice(0, 300)
      .map(o => ({ tarih: gun(o?.tarih), tutar: para(o?.tutar), tur: GIDER_TURLERI.some(t => t[0] === o?.tur) ? o.tur : 'diger', not: String(o?.not || '').slice(0, 120) }))
      .filter(o => o.tutar > 0),
    montaj: montajBilgisi(i.montaj),
    ekip: String(i.ekip || '').slice(0, 24),                                       // montaj ekibi (atölye ayarındaki ekiplerden)
    montajGun: Math.min(30, Math.max(0, Math.round(Number(i.montajGun) || 0))),    // montaj kaç gün sürer (0: tahmin)
    ...(t => t ? { teklif: t } : {})(teklifKaydiTemiz(i.teklif)),                  // müşteriye verilen teklifin günü, özü ve tutarı (teklifeskime.js)
    siparis: gun(i.siparis),                                                       // malzemesinin sipariş edildiği gün
    // teslimden sonraki servis istekleri: gun = gidilecek gün, bitti = yapıldığı gün
    servis: (Array.isArray(i.servis) ? i.servis : []).slice(-SERVIS_SINIR).map(s => ({ tarih: gun(s?.tarih), sorun: String(s?.sorun || '').trim().slice(0, 400), gun: gun(s?.gun), bitti: gun(s?.bitti), yapilan: String(s?.yapilan || '').slice(0, 400) })).filter(s => s.sorun),
    // teslim tutanağı: teslim alanın adı, notu ve ekranda atılan imza
    tutanak: { ad: String(i.tutanak?.ad || '').slice(0, 80), not: String(i.tutanak?.not || '').slice(0, 1000), tarih: gun(i.tutanak?.tarih), imza: imzaResmi(i.tutanak?.imza) },
    // sipariş sözleşmesi: günü, teslim günü, notu, ekranda atılan imza ve imzalanırken geçerli fiyat
    sozlesme: { tarih: gun(i.sozlesme?.tarih), teslim: gun(i.sozlesme?.teslim), not: String(i.sozlesme?.not || '').slice(0, 1000), imza: imzaResmi(i.sozlesme?.imza), imzaTutar: para(i.sozlesme?.imzaTutar) },
    plan: (Array.isArray(i.plan) ? i.plan : []).slice(0, PLAN_SINIR).map(x => ({ ad: String(x?.ad || '').slice(0, 60), gun: gun(x?.gun), tutar: para(x?.tutar) })),
    calisma: (Array.isArray(i.calisma) ? i.calisma : []).slice(-CALISMA_SINIR).map(c => ({ gun: gun(c?.gun), kim: String(c?.kim || '').slice(0, 40), saat: Math.min(24, para(c?.saat)), ucret: para(c?.ucret), tur: CALISMA_TURU.some(t => t[0] === c?.tur) ? c.tur : 'diger', not: String(c?.not || '').slice(0, 120) })).filter(c => c.saat > 0 && c.kim),
    cevap: cevapListesi(i.cevap), // müşterinin 3B bağlantıdan verdiği cevaplar (onay.js)
    // yeniden kesilecek parçalar (yeniden.js): parçanın kendisi, nedeni ve kesildiği gün
    yeniden: (Array.isArray(i.yeniden) ? i.yeniden : []).slice(-200).filter(k => k && typeof k.id === 'string' && Number(k.boy) > 0 && Number(k.en) > 0).map(k => ({ id: k.id.slice(0, 24), no: Math.round(Number(k.no) || 0), malzeme: String(k.malzeme || ''), tur: String(k.tur || ''), renk: String(k.renk || ''), kalinlik: Number(k.kalinlik) || 0, ad: String(k.ad || '').slice(0, 80), boy: Number(k.boy), en: Number(k.en), modulNo: Math.round(Number(k.modulNo) || 0), modul: String(k.modul || '').slice(0, 80), oda: String(k.oda || '').slice(0, 40), neden: String(k.neden || '').slice(0, 12), tarih: gun(k.tarih), bitti: gun(k.bitti) })),
    // üretim takibi: etiket no → geçtiği aşamalar (bit: 1 kesildi, 2 bantlandı, 4 delindi, 8 paketlendi)
    ...(g => Object.keys(g).length ? { kesilen: g } : {})(kesilenTemiz(i.kesilen)), // makinede kesildi denen programlar (takim.js)
    ...(g => Object.keys(g).length ? { gunluk: g } : {})(gunlukTemiz(i.gunluk)), // gün gün işaretlenen parça sayısı (atölye panosu)
    uretim: Object.fromEntries(Object.entries(i.uretim && typeof i.uretim === 'object' ? i.uretim : {})
      .filter(([k, v]) => /^\d{1,5}$/.test(k) && Number.isInteger(v) && v > 0 && v < 16).slice(0, 5000)),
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
  const gider = Math.round(isGiderleri(is).reduce((t, o) => t + o.tutar, 0) * 100) / 100;
  const uyarilar = [], plan = planDurumu(is.plan, alinan, bugun), geciken = plan.filter(x => x.durum === 'gecikti');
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
  const eskime = teklifEskime(p, is, teklifToplam, bugun);
  if (is.durum === 'verildi' && is.tarih.verildi && !eskime?.doldu) { // süresi dolan teklifte o söylenir
    const f = gunFarki(bugun, is.tarih.verildi);
    if (f >= 7) uyarilar.push({ tur: 'bekliyor', yazi: `Teklif ${f} gündür yanıt bekliyor` });
  }
  if (eskime) uyarilar.push(...eskime.satirlar);
  if (is.durum !== 'iptal' && geciken.length) uyarilar.push({ tur: 'gecikti', yazi: `Ödeme gecikti: ${geciken.map(x => x.ad || 'taksit').join(', ')}` });
  else if (is.durum !== 'iptal' && plan.some(x => x.durum === 'bugun')) uyarilar.push({ tur: 'yakin', yazi: 'Bugün ödeme günü' });
  // planı olan işte günü gelmemiş taksit eksik ödeme sayılmaz
  if (is.durum === 'teslim' && kalan > 0.009 && !geciken.length && !plan.some(x => x.kalan > 0 && x.gun >= bugun)) uyarilar.push({ tur: 'alacak', yazi: 'Teslim edildi, ödeme tamamlanmadı' });
  const eksik = is.montaj.eksikler.filter(eksikAcik).length;
  if (eksik && is.durum !== 'iptal') uyarilar.push({ tur: 'servis', yazi: `Montajda ${eksik} eksik açık` });
  const servis = is.servis.filter(servisAcik);
  if (servis.length && is.durum !== 'iptal') { const s = servis.map(x => x.gun).filter(Boolean).sort()[0]; uyarilar.push({ tur: s && s < bugun ? 'gecikti' : 'servis', yazi: `${servis.length} açık servis kaydı${s ? (s < bugun ? ', günü geçti' : s === bugun ? ', bugün gidilecek' : '') : ', günü yazılmadı'}` }); }
  if (kalan < -0.009) uyarilar.push({ tur: 'fazla', yazi: 'Alınan para anlaşılan fiyattan fazla' });
  return { ...is, plan, durumAdi: DURUM_ADI[is.durum], anlasilan, teklifToplam: para(teklifToplam), alinan, kalan, gider, uyarilar, eskime, acik };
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
      const ek = t === 'montaj' ? { ekip: is.ekip, gunSayisi: is.montajGun || k.tahminiGun || 1 } : {};
      l.push({ gun: g, tur: t, id: k.id, ad, yazi: TAKVIM_YAZI[t] + (plan && g < bugun ? ' (gecikti)' : ''), plan, gecikti: plan && g < bugun, ...ek });
      // birkaç gün süren montaj: sonraki iş günleri de dolu görünür (pazar atlanır)
      if (t === 'montaj' && ek.gunSayisi > 1 && is.durum !== 'teslim') {
        let d = new Date(g + 'T12:00:00Z');
        for (let n = 2; n <= ek.gunSayisi; n++) {
          do d = new Date(d.getTime() + 864e5); while (d.getUTCDay() === 0);
          l.push({ gun: d.toISOString().slice(0, 10), tur: 'montaj', id: k.id, ad, yazi: `Montaj (${n}. gün)`, plan, gecikti: false, devam: true, ekip: is.ekip, gunSayisi: ek.gunSayisi });
        }
      }
    }
    for (const s of is.servis) { const g = s.bitti || s.gun; if (g) l.push({ gun: g, tur: 'servis', id: k.id, ad, yazi: 'Servis' + (s.bitti ? ' (yapıldı)' : g < bugun ? ' (gecikti)' : '') + ': ' + s.sorun.slice(0, 60), plan: !s.bitti, gecikti: !s.bitti && g < bugun }); }
    for (const x of planDurumu(is.plan, is.odemeler.reduce((t, o) => t + o.tutar, 0), bugun)) if (x.gun && x.kalan > 0) l.push({ gun: x.gun, tur: 'taksit', id: k.id, ad, yazi: (x.ad || 'Taksit') + ' alınacak' + (x.gun < bugun ? ' (gecikti)' : ''), tutar: x.kalan, plan: true, gecikti: x.gun < bugun });
    for (const o of is.odemeler) if (o.tarih) l.push({ gun: o.tarih, tur: 'odeme', id: k.id, ad, yazi: 'Ödeme', tutar: o.tutar, plan: false, gecikti: false });
  }
  const sira = { olcu: 0, montaj: 1, servis: 2, teslim: 3, uretim: 4, onay: 5, verildi: 6, taksit: 7, odeme: 8 };
  return l.sort((a, b) => a.gun.localeCompare(b.gun) || sira[a.tur] - sira[b.tur] || a.ad.localeCompare(b.ad, 'tr'));
}

// Montaj çakışmaları: aynı ekibe aynı gün iki iş, ya da bir güne ekip sayısından çok montaj. ekipler: [{ id, ad }]
// Dönen: [{ gun, tur: 'ekip' | 'kapasite', ekip, isler: [ad] }] (yalnız teslim edilmemiş işler; bugünden sonrası ve bugün)
export function montajCakismalari(olaylar, ekipler = [], bugun = bugunu()) {
  const gunler = new Map();
  for (const o of olaylar) if (o.tur === 'montaj' && o.plan !== undefined && o.gun >= bugun) { if (!gunler.has(o.gun)) gunler.set(o.gun, []); gunler.get(o.gun).push(o); }
  const ad = new Map(ekipler.map(e => [e.id, e.ad || 'Adsız ekip'])), out = [];
  for (const [gun, l] of [...gunler].sort((a, b) => a[0].localeCompare(b[0]))) {
    const isler = [...new Map(l.map(o => [o.id, o])).values()];
    if (isler.length < 2) continue;
    const ekipte = new Map();
    for (const o of isler) if (o.ekip && ad.has(o.ekip)) { if (!ekipte.has(o.ekip)) ekipte.set(o.ekip, []); ekipte.get(o.ekip).push(o.ad); }
    for (const [e, a] of ekipte) if (a.length > 1) out.push({ gun, tur: 'ekip', ekip: ad.get(e), isler: a });
    if (isler.length > Math.max(1, ekipler.length)) out.push({ gun, tur: 'kapasite', ekip: '', isler: isler.map(o => o.ad) });
  }
  return out;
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
  const sira = { gecikti: 0, yakin: 1, servis: 2, alacak: 3, bekliyor: 4, fazla: 5 };
  dikkat.sort((a, b) => sira[a.tur] - sira[b.tur]);
  return { sayi, alacak: Math.round(alacak * 100) / 100, alinan: Math.round(alinan * 100) / 100, dikkat };
}
