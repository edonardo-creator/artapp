// Tedarikçi siparişi: projenin malzemeleri (levha, kenar bandı, tezgah, cam, hırdavat, aksesuar, boya)
// tedarikçilere göre ayrılır; her tedarikçi için yazdırılacak ya da mesajla gönderilecek sipariş formu çıkar.
// Tedarikçi listesi ve hangi kalemin kime gideceği bütün projelerde ortaktır (ayar: { liste, grup, kalem }).
import { takimAyari, sayacAyari } from './takim.js';
import { teslimAyari } from './teslimgun.js';
import { dovizAyari } from './doviz.js';
import { baglantiAyari } from './baglantimalzeme.js';
import { maliyet, projeHirdavati } from './maliyet.js';
import { kesimListesi, modulNumaralari } from './kesim.js';
import { kesimPlani, planAyari } from './kesimplan.js';
import { levhaListesi } from './levhakarsi.js';
import { odaGorunumleri } from './odalar.js';
import { profilNotlari } from './profil.js';
import { projeAyarla, modulKapakStili, KAPAK_MODELLERI } from './moduller.js';
import { kulpAdi } from './kulplar.js';
import { ozelTamamla } from './ozelkapak.js';
import { receteAyari, receteYazi } from './ayirma.js';
import { uretimAyari, BANTSIZ_KAPAK, URETIM_SECENEK } from './uretim.js';
import { aksesuarListesi } from './aksesuarlar.js';
import { renkAdi } from './renkler.js';
import { tezgahAdi } from './tezgahkatalog.js';

export const SIPARIS_GRUPLARI = ['Levha', 'Kapak', 'Kenar bandı', 'Tezgah', 'Cam', 'Hırdavat', 'Aksesuar', 'Boya'];
export const BANT_PAYI = 0.1; // kenar bandında kesim ve uç payı

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (n, b = 2) => (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
const renkYazi = r => (r ? renkAdi(r) || 'renk kodu ' + String(r) : '');

// Ortak ayarın temizlenmiş kopyası
const TAKIM_BOS = JSON.stringify(takimAyari()), TESLIM_BOS = JSON.stringify(teslimAyari());
export function tedarikAyari(a) {
  const liste = (Array.isArray(a?.liste) ? a.liste : []).filter(t => t && t.id).slice(0, 40)
    .map(t => ({ id: String(t.id).slice(0, 24), ad: String(t.ad || '').slice(0, 60), tel: String(t.tel || '').slice(0, 30), not: String(t.not || '').slice(0, 120) }));
  const var_ = new Set(liste.map(t => t.id)), sec = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => var_.has(v)));
  const disKapak = Array.isArray(a?.disKapak) ? URETIM_SECENEK.kapak.filter(t => a.disKapak.includes(t)) : [...DIS_KAPAK];
  // Hırdavat stoğu: { anahtar: { ad, birim, miktar } } (sipariş kalemi anahtarıyla; bütün projelerde ortak)
  const stok = {};
  for (const [k, v] of Object.entries(a?.stok && typeof a.stok === 'object' ? a.stok : {}).slice(0, 400)) {
    const m = Math.round((Number(v?.miktar) || 0) * 100) / 100;
    if (STOK_GRUPLARI.has(String(v?.grup)) && m > 0) stok[String(k).slice(0, 120)] = { grup: v.grup, ad: String(v?.ad || '').slice(0, 120), birim: String(v?.birim || 'adet').slice(0, 12), miktar: m };
  }
  // fiyat listesi eşleştirmeleri: { kalem anahtarı: { ad (kalemin adı), urun (dosyadaki ürün adı, normal yazım) } }
  const esle = {};
  for (const [k, v] of Object.entries(a?.esle && typeof a.esle === 'object' ? a.esle : {}).slice(0, 1000)) if (v && typeof v.urun === 'string' && v.urun) esle[String(k).slice(0, 120)] = { ad: String(v.ad || '').slice(0, 120), urun: v.urun.slice(0, 200) };
  // montaj ekipleri ve atölyenin hız katsayısı (süre tahmini, %)
  const ekipler = (Array.isArray(a?.ekipler) ? a.ekipler : []).filter(e => e && e.id).slice(0, 12)
    .map(e => ({ id: String(e.id).slice(0, 24), ad: String(e.ad || '').slice(0, 40), kisi: Math.min(9, Math.max(1, Math.round(Number(e.kisi) || 2))) }));
  // müşteri mesaj kalıpları (değiştirilenler) ve teslim belgesindeki garanti
  const mesaj = {};
  for (const [k, v] of Object.entries(a?.mesaj && typeof a.mesaj === 'object' ? a.mesaj : {}).slice(0, 30)) if (/^[a-z]{2,20}$/.test(k) && typeof v === 'string' && v.trim()) mesaj[k] = v.slice(0, 1500);
  const gy = Math.round(Number(a?.garanti?.yil));
  const garanti = { yil: Number.isFinite(gy) && a?.garanti?.yil !== '' && a?.garanti?.yil != null ? Math.min(15, Math.max(0, gy)) : 2, metin: String(a?.garanti?.metin || '').slice(0, 2500) };
  // çalışanlar (saat ücretiyle) ve sipariş sözleşmesinin şartları
  const ustalar = (Array.isArray(a?.ustalar) ? a.ustalar : []).filter(u => u && u.id).slice(0, 40).map(u => ({ id: String(u.id).slice(0, 24), ad: String(u.ad || '').slice(0, 40), ucret: Math.max(0, Math.round((Number(u.ucret) || 0) * 100) / 100) }));
  const sozlesme = { metin: String(a?.sozlesme?.metin || '').slice(0, 5000) };
  const kat = v => Math.min(300, Math.max(30, Math.round(Number(v) || 100)));
  const kapakModel = (Array.isArray(a?.kapakModel) ? a.kapakModel : []).filter(m => m?.kod).slice(0, 60).map(ozelTamamla); // kapak atölyesinde kaydedilen modeller
  const recete = receteAyari(a?.recete), etiketBoy = /^\d{2,3}x\d{2,3}$/.test(a?.etiketBoy) ? a.etiketBoy : '';
  const bagla = baglantiAyari(a?.baglanti); // vida ve kavelanın yedek payı, kutu adetleri (baglantimalzeme.js)
  const doviz = dovizAyari(a?.doviz); // dövizle alınan kalemler ve kur (doviz.js)
  const teslim = teslimAyari(a?.teslim); // teslim günü hesabının atölye bilgileri (teslimgun.js)
  const levhalar = Array.isArray(a?.levhalar) && a.levhalar.length ? levhaListesi(a.levhalar) : null, takim = takimAyari(a?.takim), sayac = sayacAyari(a?.sayac); // takım tablosu, takım ömrü ve bakım (takim.js)
  return { ...(levhalar ? { levhalar } : null), ...(bagla.pay !== 10 || Object.keys(bagla.kutu).length ? { baglanti: bagla } : null), ...(doviz.tarih || Object.keys(doviz.liste).length ? { doviz } : null), ...(JSON.stringify(takim) !== TAKIM_BOS ? { takim } : null), ...(sayac.dk || sayac.bakim.length || Object.keys(sayac.takim).length ? { sayac } : null), ...(kapakModel.length ? { kapakModel } : null), ...(Object.keys(recete).length ? { recete } : null), ...(etiketBoy ? { etiketBoy } : null), liste, grup: sec(a?.grup), kalem: sec(a?.kalem), disKapak, stok, stokKullan: a?.stokKullan !== false, mesaj, garanti, ustalar, sozlesme, esle, ekipler, ...(JSON.stringify(teslim) !== TESLIM_BOS ? { teslim } : null), sure: { uretim: kat(a?.sure?.uretim), montaj: kat(a?.sure?.montaj) } };
}

// Birkaç işin tek siparişi: aynı malzeme (renk ve ölçüsüyle) toplanır, stok toplamdan bir kez düşülür. Hırdavatı daha önce
// stoktan düşülmüş işlerde yalnızca eksik kalan girer. Levha sayısı iş iş hesaplanıp toplanır (işler ayrı kesilse de yeter).
export function topluKalemler(projeler, fiyat = {}, ham = null) {
  const A = tedarikAyari(ham || {}), m = new Map(), y = n => Math.round(n * 100) / 100;
  for (const p of projeler) {
    const dus = p.ayar?.hirdavatDusulen, D = dus?.kalem || {};
    for (const k of hamKalemler(p, fiyat, ham)) {
      const stoklu = STOK_GRUPLARI.has(k.grup), an = [k.grup, k.anahtar, k.ad, k.renk, k.alan ? '' : k.olcu].join('¦');
      const e = m.get(an) || m.set(an, { ...k, miktar: 0, alan: 0, serbest: 0, isler: new Set(), ...(stoklu ? { ihtiyac: 0 } : {}) }).get(an);
      const net = stoklu && dus ? Math.max(0, k.miktar - (Number(D[k.anahtar]) || 0)) : k.miktar;
      e.miktar = y(e.miktar + net); e.alan += k.alan || 0; e.isler.add(p.id);
      if (stoklu) { e.ihtiyac = y(e.ihtiyac + k.miktar); if (!dus) e.serbest = y(e.serbest + k.miktar); }
    }
  }
  const kalan = Object.fromEntries(Object.entries(A.stok).map(([a, s]) => [a, s.miktar])), out = [];
  for (const e of m.values()) {
    if (STOK_GRUPLARI.has(e.grup) && A.stokKullan) { const d = Math.min(e.serbest, kalan[e.anahtar] || 0); if (d > 0) { e.miktar = y(e.miktar - d); kalan[e.anahtar] -= d; } }
    const { alan, serbest, isler, ...k } = e;
    if (k.miktar > 0) out.push({ ...boylu(k, isler.size === 1), ...(alan ? { olcu: sayi(alan) + ' m²' } : {}), isSayi: isler.size });
  }
  const sira = g => SIPARIS_GRUPLARI.indexOf(g);
  return out.sort((a, b) => sira(a.grup) - sira(b.grup));
}

export const STOK_GRUPLARI = new Set(['Hırdavat', 'Aksesuar']); // stokta tutulan kalemler
// Projenin sipariş kalemleri: [{ grup, anahtar, ad, renk, olcu, miktar, birim }]; hırdavat ve aksesuarda stoktaki miktar düşülür
export function siparisKalemleri(p, fiyat = {}, ham = null) {
  return tumKalemler(p, fiyat, ham).filter(k => k.miktar > 0);
}
// Projenin bütün kalemleri; hırdavat ve aksesuarda { ihtiyac, stokta, dusulen } ve miktar = siparişe giren (0 olabilir)
export function tumKalemler(p, fiyat = {}, ham = null) {
  const A = tedarikAyari(ham || {}), D = p.ayar?.hirdavatDusulen?.kalem || {};
  return hamKalemler(p, fiyat, ham).map(k => {
    if (!STOK_GRUPLARI.has(k.grup)) return k;
    const dusulen = Number(D[k.anahtar]) || 0, stokta = A.stok[k.anahtar]?.miktar || 0;
    const miktar = dusulen > 0 || p.ayar?.hirdavatDusulen ? Math.max(0, k.miktar - dusulen) : A.stokKullan ? Math.max(0, Math.round((k.miktar - stokta) * 100) / 100) : k.miktar;
    return boylu({ ...k, ihtiyac: k.miktar, stokta, dusulen, miktar });
  });
}
// Bu işin hırdavatını stoktan düşmek: düşülecek miktarlar ve yeni stok (ham ayar değiştirilmez)
export function stoktanDus(p, fiyat, ham) {
  const A = tedarikAyari(ham || {}), stok = JSON.parse(JSON.stringify(A.stok)), kalem = {};
  for (const k of hamKalemler(p, fiyat, ham)) {
    if (!STOK_GRUPLARI.has(k.grup) || !stok[k.anahtar]) continue;
    const d = Math.min(k.miktar, stok[k.anahtar].miktar);
    if (d > 0) { kalem[k.anahtar] = d; stok[k.anahtar].miktar = Math.round((stok[k.anahtar].miktar - d) * 100) / 100; if (!(stok[k.anahtar].miktar > 0)) delete stok[k.anahtar]; }
  }
  return { kalem, stok };
}
// Düşmeyi geri almak: düşülen miktarlar stoğa geri eklenir
export function stogaGeriKoy(p, fiyat, ham) {
  const A = tedarikAyari(ham || {}), stok = JSON.parse(JSON.stringify(A.stok)), D = p.ayar?.hirdavatDusulen?.kalem || {};
  const ad = new Map(hamKalemler(p, fiyat, ham).map(k => [k.anahtar, k]));
  for (const [a, m] of Object.entries(D)) {
    const k = ad.get(a), s = stok[a] || (stok[a] = { grup: k?.grup || 'Hırdavat', ad: k?.ad || a, birim: k?.birim || 'adet', miktar: 0 });
    s.miktar = Math.round((s.miktar + (Number(m) || 0)) * 100) / 100;
  }
  return stok;
}
// “Kaç boy alınacak” notu yalnız malzemenin tamamı bu iş için alınıyorsa yazılır: stoktan düşülen ya da birkaç işin toplamı olan satırda yanıltır
const boylu = ({ boyNot, ...k }, tek = true) => boyNot && tek && k.miktar >= (k.ihtiyac ?? k.miktar) ? { ...k, olcu: boyNot } : k;
function hamKalemler(p, fiyat = {}, ham = null) {
  const out = [], U = uretimAyari(p), A = tedarikAyari(ham || {}), dis = new Set(A.disKapak), rc = A.recete || {};
  const ekle = (grup, anahtar, ad, miktar, birim, renk = '', olcu = '', alan = 0) => { if (miktar > 0) out.push({ grup, anahtar, ad, renk, olcu, miktar, birim, ...(alan ? { alan } : {}), ...(rc[anahtar] ? { urun: receteYazi(rc[anahtar]) } : {}) }); };
  // Levha: kesim planındaki levha sayısı (renk ve kalınlığa göre)
  const plan = kesimPlani(p);
  for (const g of plan.gruplar) {
    const tur = g.tur || (g.malzeme === 'Kapak' ? U.kapak : g.malzeme === 'Gövde' ? U.govde : '');
    if (g.malzeme === 'Kapak' && dis.has(tur)) continue; // hazır kapak: levha alınmaz, kapak atölyesine ölçüyle sipariş edilir
    ekle('Levha', `levha|${g.malzeme}|${tur}|${g.kalinlik}|${g.renk}`, `${g.malzeme} levhası ${sayi(g.kalinlik, 1)} mm${tur ? ' · ' + tur : ''}`, g.levhalar.length, 'levha', renkYazi(g.renk), `${g.olcu.boy} × ${g.olcu.en} mm`);
  }
  // Hazır kapak: lake, membran… kapaklar adet ve m² olarak (kapak kapak liste “Kapak siparişi” formundadır)
  const hazir = new Map(), KS = kapakSiparisi(p, { dis });
  for (const s of KS.satirlar) {
    const a = `${s.tur}|${s.renk}`, h = hazir.get(a) || hazir.set(a, { tur: s.tur, renk: s.renk, adet: 0, alan: 0 }).get(a);
    h.adet += s.adet; h.alan += s.boy * s.en * s.adet / 1e6;
  }
  for (const [a, h] of hazir) ekle('Kapak', 'kapak|' + a, `${h.tur} kapak (ölçüleri kapak siparişi formunda)`, h.adet, 'adet', renkYazi(h.renk), `${sayi(h.alan)} m²`, h.alan);
  // Kenar bandı: levha rengine göre metre (kesim ve uç payıyla yukarı yuvarlanır)
  const bant = new Map();
  for (const o of odaGorunumleri(p)) {
    for (const s of kesimListesi(o.proje).satirlar) {
      const tur = s.malzeme === 'Kapak' ? s.tur || U.kapak : '';
      if (!s.bant || (s.malzeme === 'Kapak' && BANTSIZ_KAPAK.has(tur))) continue;
      const a = `${s.malzeme}|${s.renk}`;
      (bant.get(a) || bant.set(a, { malzeme: s.malzeme, renk: s.renk, m: 0 }).get(a)).m += s.bant / 1000;
    }
  }
  projeAyarla(p.ayar);
  for (const [a, b] of bant) ekle('Kenar bandı', 'bant|' + a, `${b.malzeme} kenar bandı`, Math.ceil(b.m * (1 + BANT_PAYI)), 'm', renkYazi(b.renk), 'levha rengiyle');
  // Tezgah, cam, hırdavat ve boya: maliyet hesabındaki miktarlar
  const M = maliyet(p, fiyat), PN = profilNotlari(p); // profil ve borunun yanında kaç boy alınacağı yazar
  projeAyarla(p.ayar);
  for (const k of M.kalemler) {
    if (k.grup === 'Tezgah') ekle('Tezgah', k.anahtar, k.anahtar === 'tezgah' ? 'Tezgah, ' + tezgahAdi(p) : k.ad, k.miktar, k.birim);
    else if (k.grup === 'Boya' && dis.has('Lake') && KS.adet && !KS.digerAdet) continue; // bütün kapaklar atölyeden hazır geliyor: boya alınmaz
    else if (k.grup === 'Cam' || k.grup === 'Hırdavat' || k.grup === 'Boya') { ekle(k.grup, k.anahtar, k.ad, k.miktar, k.birim); if (PN[k.anahtar] && k.miktar > 0) out.at(-1).boyNot = PN[k.anahtar]; }
  }
  // Aksesuar: dolaplara takılı ürünler ve projeye katalogdan eklenenler
  for (const h of projeHirdavati(p)) if (h.anahtar.startsWith('aksesuar|')) ekle('Aksesuar', h.anahtar, h.ad, h.miktar, h.birim);
  projeAyarla(p.ayar);
  const aks = new Map();
  for (const x of aksesuarListesi(p)) {
    const a = `katalog|${x.kod || x.ad}|${x.renk}`, e = aks.get(a) || aks.set(a, { ad: x.ad + (x.kod ? ' · ' + x.kod : ''), renk: x.renk, adet: 0 }).get(a);
    e.adet += x.adet;
  }
  for (const [a, e] of aks) ekle('Aksesuar', a, e.ad, e.adet, 'adet', e.renk);
  return out;
}

// Dışarıdan, kapak atölyesinden hazır gelen kapak türlerinin başlangıç seçimi (levhası alınmaz, atölyeye ölçüyle sipariş edilir).
// Hangi türlerin dışarıdan geldiği ortak tedarik ayarındadır (disKapak); lake işaretli değilse kapaklar atölyede boyanır.
export const DIS_KAPAK = new Set(['Lake', 'Membran', 'Akrilik', 'Highgloss', 'Masif']);

// Kapak siparişi: kapak kapak liste (aynı ölçü, model, renk ve delikteki kapaklar tek satır). hepsi: melamin kapaklar da
export function kapakSiparisi(p, { hepsi = false, dis = DIS_KAPAK } = {}) {
  const U = uretimAyari(p), odalar = odaGorunumleri(p), satirlar = [];
  let digerAdet = 0;
  for (const o of odalar) {
    const op = o.proje, k = kesimListesi(op), { no, sirali } = modulNumaralari(op), modul = new Map(sirali.map(m => [no[m.id], m]));
    for (const s of k.satirlar) {
      if (s.malzeme !== 'Kapak' || s.kapi) continue; // iç kapının kasası ve pervazı kapak siparişi değildir
      const tur = s.tur || U.kapak;
      if (!hepsi && !dis.has(tur)) { digerAdet += s.adet; continue; }
      const md = s.moduller.map(n => modul.get(n)).filter(Boolean);
      const model = [...new Set(md.map(m => KAPAK_MODELLERI[modulKapakStili(m)]).filter(Boolean))].join(', ') || (md.length ? '' : s.model || 'Düz panel');
      const kulp = [...new Set(md.filter(m => m.kulp).map(m => kulpAdi(m.kulp)))].join(', ');
      satirlar.push({ oda: o.ad, moduller: s.moduller, ad: s.ad, model, kulp, tur, renk: s.renk, kalinlik: s.kalinlik, boy: s.boy, en: s.en, adet: s.adet, islem: islemYazi(s.islem) });
    }
  }
  projeAyarla(p.ayar);
  return { satirlar, adet: satirlar.reduce((t, s) => t + s.adet, 0), alan: satirlar.reduce((t, s) => t + s.boy * s.en * s.adet / 1e6, 0), digerAdet, cokOda: odalar.length > 1 };
}

// Kesim listesindeki işlem özeti: aynı işlemler farklı sırayla yazılmışsa bir kez, farklıysa “ya da” ile (ör. sağ ve sol menteşeli)
const islemYazi = t => [...new Set(String(t || '').split(' / ').filter(Boolean).map(x => x.split(' · ').sort((a, b) => /Ø35/.test(b) - /Ø35/.test(a) || a.localeCompare(b)).join(' · ')))].join(' ya da ');

// Kapak siparişinin mesaj metni
export function kapakMetni(K, b = {}) {
  const satir = [`${b.firma ? b.firma + ' — ' : ''}Kapak siparişi${b.no ? ' ' + b.no : ''}`, b.tarih ? 'Tarih: ' + b.tarih : '', b.proje ? 'İş: ' + b.proje : '', `Toplam: ${K.adet} kapak, ${sayi(K.alan)} m²`, 'Ölçüler mm, bitmiş kapak ölçüsü (boy × en).', ''].filter((x, i) => x || i === 5);
  K.satirlar.forEach((s, i) => satir.push(`${i + 1}. ${s.ad} ${s.boy} × ${s.en} × ${sayi(s.kalinlik, 1)} — ${s.adet} adet · ${[s.model, s.tur, renkYazi(s.renk)].filter(Boolean).join(' · ')}${s.islem ? ' · ' + s.islem : ''}${s.kulp ? ' · kulp: ' + s.kulp : ''}`));
  if (b.iletisim) satir.push('', b.iletisim);
  return satir.join('\n');
}

// Kapak siparişi sayfası: ekranda atölye seçimi ve gönderme (baskıya çıkmaz), ardından yazdırılacak form
export function kapakSiparisSayfa(p, firma = {}, ham = {}, { hepsi = false } = {}, tarih = new Date()) {
  const ayar = tedarikAyari(ham), dis = new Set(ayar.disKapak), K = kapakSiparisi(p, { hepsi, dis }), ted = ayar.liste.find(t => t.id === ayar.grup.Kapak) || null;
  const no = siparisNo(p, tarih).replace(/^S-/, 'K-'), gun = tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const b = p.bilgi || {}, is = [p.ad, b.musteri].filter(Boolean).join(' · '), tel = telefonNo(ted?.tel);
  const metin = kapakMetni(K, { firma: firma.ad, no, tarih: gun, proje: is, iletisim: firma.iletisim });
  const giris = `<section class="sayfa maliyet tk-giris yazdirma siparisGiris"><header><h1>Kapak atölyesi<small>Bu bölüm baskıya çıkmaz. Atölye seçimi bütün projelerde geçerlidir.</small></h1><span>${K.adet} kapak</span></header>
    <div class="kagitAyar">${ayar.liste.length ? `<label class="alan genis"><span>Kapak atölyesi</span><select data-ted-grup="Kapak"><option value="">Seçilmedi</option>${ayar.liste.map(t => `<option value="${kac(t.id)}"${t.id === ted?.id ? ' selected' : ''}>${kac(t.ad || 'Adsız tedarikçi')}</option>`).join('')}</select></label>` : '<span>Atölyeyi seçebilmek için önce “Tedarikçi siparişi” sayfasında “Tedarikçi ekle” ile kapak atölyenizi ekleyin.</span>'}
    <label class="onay"><input type="checkbox" data-kapak-hepsi="1"${hepsi ? ' checked' : ''}> Atölyede kesilen kapakları da listele</label></div>
    <div class="kagitAyar disKapak"><span>Atölyeden hazır gelen kapak türleri:</span>${URETIM_SECENEK.kapak.map(t => `<label class="onay"><input type="checkbox" data-dis-kapak="${t}"${dis.has(t) ? ' checked' : ''}> ${t}</label>`).join('')}</div>
    ${K.adet ? `<div class="spDugmeler"><button type="button" data-kapak-kopya="1">Sipariş metnini kopyala</button>${tel ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(metin)}" target="_blank" rel="noopener">WhatsApp ile gönder</a>` : `<small>${ted ? 'WhatsApp için atölyenin cep telefonunu Tedarikçi siparişi sayfasında yazın.' : 'WhatsApp ile göndermek için atölyeyi seçin.'}</small>`}</div>` : ''}
    <p class="aciklama">İşaretli türdeki kapaklar atölyeye ölçüyle sipariş edilir; bunların levhası malzeme siparişine yazılmaz, malzeme siparişinde “Kapak” kalemi olarak görünür. Lake işaretli değilse lake kapakların levhası ve boyası alınır (kendiniz boyarsınız). Kapak türünü Proje ayarlarındaki üretim malzemesinden ya da modülün kendi kapak malzemesinden değiştirebilirsiniz.${K.digerAdet && !hepsi ? ` Bu projede atölyede kesilecek ${K.digerAdet} kapak daha var (listede yok).` : ''}</p></section>`;
  if (!K.adet) return giris + `<section class="sayfa maliyet"><p>Bu projede kapak atölyesine gidecek kapak yok. Yukarıda işaretli türdeki kapaklar burada kapak kapak listelenir${K.digerAdet ? '; atölyede kesilen kapakları da listelemek için “Atölyede kesilen kapakları da listele” kutusunu işaretleyin' : ''}.</p></section>`;
  const modelYazi = s => [s.model, s.kulp ? 'kulp: ' + s.kulp : ''].filter(Boolean).join('<br>');
  const satirlar = K.satirlar.map((s, i) => `<tr><td>${i + 1}</td><td>${kac((K.cokOda && s.oda ? s.oda + ' · ' : '') + (s.moduller.join(', ') || '—'))}</td><td>${kac(s.ad)}</td><td>${modelYazi({ model: kac(s.model), kulp: kac(s.kulp) }) || '—'}</td><td>${kac([s.tur, renkYazi(s.renk)].filter(Boolean).join(' · '))}</td><td class="sag"><b>${s.boy}</b></td><td class="sag"><b>${s.en}</b></td><td class="sag">${sayi(s.kalinlik, 1)}</td><td class="sag"><b>${s.adet}</b></td><td class="islemHucre">${kac(s.islem || 'deliksiz')}</td></tr>`).join('');
  return giris + `<section class="sayfa maliyet siparisForm kapakForm"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Kapak siparişi<small>${kac(firma.ad || '')}${firma.iletisim ? ' · ' + kac(firma.iletisim) : ''}</small></h1><span>${no}<br>${gun}</span></header>
    <table class="spBilgi"><tbody><tr><th>Atölye</th><td>${ted ? kac(ted.ad || 'Adsız tedarikçi') + (ted.tel ? ' · ' + kac(ted.tel) : '') : '……………………………………'}</td></tr>${is ? `<tr><th>İş</th><td>${kac(is)}</td></tr>` : ''}<tr><th>Toplam</th><td><b>${K.adet} kapak</b> · ${sayi(K.alan)} m²</td></tr>${ted?.not ? `<tr><th>Not</th><td>${kac(ted.not)}</td></tr>` : ''}</tbody></table>
    <table class="maliyetTablo"><thead><tr><th>#</th><th>Modül</th><th>Parça</th><th>Model</th><th>Malzeme · renk</th><th class="sag">Boy</th><th class="sag">En</th><th class="sag">Kal.</th><th class="sag">Adet</th><th>Delik ve yuva</th></tr></thead><tbody>${satirlar}</tbody></table>
    <p class="aciklama">Ölçüler mm, bitmiş kapak ölçüsüdür. Boy dik yöndür (çekmece önünde yükseklik); desenli yüzeyde desen boy yönündedir. Modül numarası teknik çizimdeki numaradır. Delik ve yuva: Ø35 menteşe yuvası (kenardan merkeze 23 mm, 15 mm derin), Ø3 menteşe vida işareti, Ø5 kulp deliği; delik yerleri için İşleme föyünü de gönderin. Delikleri kendiniz açacaksanız atölyeye “deliksiz” yazın.</p>
    <p class="spImza"><span>Teslim tarihi: ……………………</span><span>Siparişi veren: ……………………</span><span>Teslim alan: ……………………</span></p></section>`;
}

// Kalemin tedarikçisi: önce kaleme özel seçim, yoksa grubunun tedarikçisi
export const kalemTedarikcisi = (k, ayar) => ayar.kalem[k.anahtar] || ayar.grup[k.grup] || '';

// Tedarikçilere göre siparişler: [{ ted ({ id, ad, tel } ya da null), kalemler }]; seçilmeyenler en sonda
export function siparisler(kalemler, ayar) {
  const m = new Map(ayar.liste.map(t => [t.id, { ted: t, kalemler: [] }])), bos = { ted: null, kalemler: [] };
  for (const k of kalemler) (m.get(kalemTedarikcisi(k, ayar)) || bos).kalemler.push(k);
  return [...m.values(), bos].filter(s => s.kalemler.length);
}

// Mesajla göndermek ya da kopyalamak için düz yazı
export function siparisMetni(s, b = {}) {
  const satir = [`${b.firma ? b.firma + ' — ' : ''}Malzeme siparişi${b.no ? ' ' + b.no : ''}`, b.tarih ? 'Tarih: ' + b.tarih : '', b.proje ? 'İş: ' + b.proje : '', ''].filter((x, i) => x || i === 3);
  let grup = '';
  for (const k of s.kalemler) {
    if (k.grup !== grup) { grup = k.grup; satir.push(`*${grup}*`); }
    satir.push(`- ${k.ad}${k.urun ? ' [' + k.urun + ']' : ''}${k.renk ? ', ' + k.renk : ''}${k.olcu ? ' (' + k.olcu + ')' : ''}: ${sayi(k.miktar)} ${k.birim}`);
  }
  if (b.iletisim) satir.push('', b.iletisim);
  return satir.join('\n');
}

// WhatsApp bağlantısı için telefon: Türkiye numarası 90 ile başlar (yalnızca rakam)
export function telefonNo(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '90' + d.slice(1);
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d;
  return d.length >= 11 ? d : '';
}

// Sipariş numarası: proje kimliğinden ve günden (aynı gün aynı iş için değişmez)
export function siparisNo(p, tarih = new Date()) {
  let h = 0;
  for (const c of String(p.id || p.ad || '')) h = (h * 31 + c.charCodeAt(0)) % 900;
  return `S-${tarih.getFullYear()}${String(tarih.getMonth() + 1).padStart(2, '0')}${String(tarih.getDate()).padStart(2, '0')}-${h + 100}`;
}

// Ekranda hırdavat stoğu bölümü (baskıya çıkmaz)
function stokBolumu(p, fiyat, ham, ayar) {
  const T = tumKalemler(p, fiyat, ham).filter(k => STOK_GRUPLARI.has(k.grup)), D = p.ayar?.hirdavatDusulen;
  const bu = new Set(T.map(k => k.anahtar)), diger = Object.entries(ayar.stok).filter(([a]) => !bu.has(a));
  const giris = (a, k, m) => `<input type="number" min="0" step="any" inputmode="decimal" class="fiyatGiris" data-hs-miktar="${kac(a)}" data-hs-ad="${kac(k.ad)}" data-hs-birim="${kac(k.birim)}" data-hs-grup="${kac(k.grup)}" value="${m || ''}" placeholder="0" aria-label="${kac(k.ad)} stokta">`;
  const tarih = D?.tarih ? new Date(D.tarih + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }) : '';
  const durum = D ? `<p class="hsDurum">Bu işin hırdavatı ${tarih} günü stoktan düşüldü (${Object.keys(D.kalem || {}).length} kalem); siparişe yalnızca eksik kalanlar girer. <button type="button" class="mini" data-hs-geri="1">Geri al</button></p>`
    : `<p class="hsDurum"><label class="onay"><input type="checkbox" data-hs-kullan="1"${ayar.stokKullan ? ' checked' : ''}> Stoktakini siparişten düş</label> <button type="button" data-hs-dus="1"${T.some(k => k.stokta > 0) ? '' : ' disabled'} title="Üretime başlarken: bu işte kullanılacak miktarlar stoktan çıkar">Bu işin hırdavatını stoktan düş</button></p>`;
  if (!T.length && !diger.length) return '';
  return `<section class="sayfa maliyet tk-giris yazdirma hsStok"><header><h1>Hırdavat stoğu<small>Bu bölüm baskıya çıkmaz. Stok bütün projelerde ortaktır.</small></h1><span>${Object.keys(ayar.stok).length} kalem stokta</span></header>
    ${durum}
    ${T.length ? `<table class="maliyetTablo"><thead><tr><th>Kalem</th><th class="sag">Bu işe gereken</th><th class="sag">Stokta</th><th class="sag">Siparişe giren</th></tr></thead><tbody>${T.map(k => `<tr><td>${kac(k.ad)}</td><td class="sag">${sayi(k.ihtiyac)} ${kac(k.birim)}</td><td class="sag">${giris(k.anahtar, k, k.stokta)}</td><td class="sag">${k.miktar > 0 ? `<b>${sayi(k.miktar)}</b>` : 'stoktan'}</td></tr>`).join('')}</tbody></table>` : ''}
    ${diger.length ? `<details class="acilir"><summary>Stoktaki öbür kalemler (${diger.length})</summary><table class="maliyetTablo"><tbody>${diger.map(([a, s]) => `<tr><td>${kac(s.ad)}</td><td class="sag">${giris(a, s, s.miktar)} ${kac(s.birim)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <p class="aciklama">Stokta kaç tane olduğunu yazın; sipariş formuna yalnızca eksik kalan girer. Üretime başlarken “Bu işin hırdavatını stoktan düş” deyin: kullanılan miktar stoktan çıkar, öbür işlerin siparişi buna göre hesaplanır. Tedarikçiden mal gelince stok sayısını güncelleyin.</p></section>`;
}

// Siparişin "İş" satırı: tek işte proje ve müşteri, birkaç işte adları yan yana
export const siparisIsi = l => l.length > 1 ? `${l.length} iş: ` + l.map(p => p.bilgi?.musteri || p.ad || 'Adsız').join(', ') : [l[0].ad, l[0].bilgi?.musteri].filter(Boolean).join(' · ');
// Ekranda "başka işlerle birlikte sipariş" bölümü ve sipariş edildi işareti (baskıya çıkmaz)
function topluBolumu(p, { ekler = [], isler = [], siparis = '' } = {}) {
  const g = t => new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' }), n = ekler.length + 1;
  return `<section class="sayfa maliyet tk-giris yazdirma spToplu"><header><h1>Hangi işler?<small>Birkaç işin malzemesini tek siparişte toplayın.</small></h1><span>${n} iş</span></header>
    ${isler.length ? `<details class="acilir"${ekler.length ? ' open' : ''}><summary>Başka işlerle birlikte sipariş et (${isler.length} iş seçilebilir)</summary>
    <div class="spIsler">${isler.map(x => `<label class="onay"><input type="checkbox" data-sp-ek="${kac(x.id)}"${x.secili ? ' checked' : ''}> <span>${kac(x.ad)} <small>${kac(x.durum)}${x.siparis ? ' · ' + g(x.siparis) + ' sipariş edildi' : ''}</small></span></label>`).join('')}</div></details>` : ''}
    <p>${siparis ? `Bu işin malzemesi <b>${g(siparis)}</b> günü sipariş edildi. <button type="button" class="mini" data-sp-geri="1">İşareti kaldır</button> ` : ''}${!siparis || ekler.length ? `<button type="button" data-sp-edildi="1">${n > 1 ? `Bu ${n} iş` : 'Bu iş'} sipariş edildi olarak işaretle</button>` : ''}</p>
    ${ekler.length ? '<p class="aciklama">Aynı malzemeler toplandı, stok bir kez düşüldü. Levha sayısı işler ayrı ayrı kesilecekmiş gibi toplanır; işleri kesim planında birlikte planlarsanız daha az levha yetebilir. Kesim planında aynı işleri seçip sayıya bakın.</p>' : ''}</section>`;
}

// Sayfa: ekranda tedarikçi ayarları (baskıya çıkmaz), ardından her tedarikçi için bir sipariş formu
// toplu: { ekler: [birlikte sipariş edilecek öbür projeler], isler: [{ id, ad, durum, siparis, secili }] (seçilebilecek işler) }
export function siparisSayfa(p, fiyat = {}, firma = {}, ham = {}, tarih = new Date(), toplu = {}) {
  const ekler = toplu.ekler || [], coklu = ekler.length > 0;
  const ayar = tedarikAyari(ham), kalemler = coklu ? topluKalemler([p, ...ekler], fiyat, ham) : siparisKalemleri(p, fiyat, ham), S = siparisler(kalemler, ayar);
  const no = siparisNo(p, tarih), gun = tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const is = toplu.isAdi || siparisIsi([p, ...ekler]); // isAdi: toplu konut (toplu.js), ekler o işin partileri
  const secim = (veri, deger, bosYazi) => `<select ${veri}><option value="">${bosYazi}</option>${ayar.liste.map(t => `<option value="${kac(t.id)}"${t.id === deger ? ' selected' : ''}>${kac(t.ad || 'Adsız tedarikçi')}</option>`).join('')}</select>`;
  const gruplar = SIPARIS_GRUPLARI.filter(g => kalemler.some(k => k.grup === g));
  const giris = (toplu.isAdi ? '' : topluBolumu(p, toplu)) + (coklu || toplu.isAdi ? '' : stokBolumu(p, fiyat, ham, ayar)) + `<section class="sayfa maliyet tk-giris yazdirma siparisGiris"><header><h1>Tedarikçiler<small>Bu bölüm baskıya çıkmaz. Tedarikçi listesi ve seçimler bütün projelerde geçerlidir.</small></h1><span>${kalemler.length} kalem</span></header>
    <table class="maliyetTablo tedListe"><thead><tr><th>Tedarikçi</th><th>Telefon</th><th>Not</th><th></th></tr></thead><tbody>
    ${ayar.liste.map((t, i) => `<tr><td><input type="text" maxlength="60" data-ted-alan="${i}.ad" value="${kac(t.ad)}" placeholder="ör. Kaya Levha" aria-label="Tedarikçi adı"></td><td><input type="tel" maxlength="30" data-ted-alan="${i}.tel" value="${kac(t.tel)}" placeholder="0532 000 00 00" aria-label="Telefon"></td><td><input type="text" maxlength="120" data-ted-alan="${i}.not" value="${kac(t.not)}" placeholder="Ödeme, teslim günü…" aria-label="Not"></td><td><button type="button" class="mini tehlike" data-ted-sil="${i}" title="Tedarikçiyi listeden çıkarır">Sil</button></td></tr>`).join('')
      || '<tr><td colspan="4">Henüz tedarikçi yok. “Tedarikçi ekle” ile levhacınızı, hırdavatçınızı, camcınızı ekleyin.</td></tr>'}
    </tbody></table>
    <p><button type="button" data-ted-ekle="1">Tedarikçi ekle</button></p>
    ${ayar.liste.length && gruplar.length ? `<h2 class="araBaslik">Hangi malzeme kimden alınacak?</h2><div class="kagitAyar tedGrup">${gruplar.map(g => `<label class="alan"><span>${g}</span>${secim(`data-ted-grup="${kac(g)}"`, ayar.grup[g], 'Seçilmedi')}</label>`).join('')}</div>
    <details class="acilir"><summary>Tek tek kalem seç (bir kalem başka tedarikçiden gelecekse)</summary>
    <table class="maliyetTablo"><thead><tr><th>Kalem</th><th>Miktar</th><th>Tedarikçi</th></tr></thead><tbody>${kalemler.map(k => `<tr><td>${kac(k.ad)}${k.urun ? ` <b>${kac(k.urun)}</b>` : ''}${k.renk ? ` <small>${kac(k.renk)}</small>` : ''}</td><td>${sayi(k.miktar)} ${k.birim}</td><td>${secim(`data-ted-kalem="${kac(k.anahtar)}"`, ayar.kalem[k.anahtar], `Grubundaki (${kac(ayar.liste.find(t => t.id === ayar.grup[k.grup])?.ad || 'seçilmedi')})`)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <p class="aciklama">Levha sayısı kesim planından (${planAyari(p).boy} × ${planAyari(p).en} mm levha${planAyari(p).olculer ? '; malzemeye özel ölçüler satırında yazar' : ''}), kenar bandı kesim listesinden %${Math.round(BANT_PAYI * 100)} payla yukarı yuvarlanarak, hırdavat ve boya maliyet hesabından gelir. Elinizde artık levha ya da stok varsa siparişten önce miktarı kontrol edin.</p></section>`;
  const sayfalar = S.map((s, i) => {
    const ted = s.ted, baslik = ted ? kac(ted.ad || 'Adsız tedarikçi') : 'Tedarikçi seçilmedi';
    let satirlar = '', grup = '', n = 0;
    for (const k of s.kalemler) {
      if (k.grup !== grup) { grup = k.grup; satirlar += `<tr class="grupSatir"><th colspan="5">${kac(grup)}</th></tr>`; }
      satirlar += `<tr><td>${++n}</td><td>${kac(k.ad)}${k.urun ? `<br><b>${kac(k.urun)}</b>` : ''}</td><td>${kac([k.renk, k.olcu, k.ihtiyac > k.miktar ? `gereken ${sayi(k.ihtiyac)}, stoktan ${sayi(k.ihtiyac - k.miktar)}` : '', coklu && !toplu.isAdi && k.isSayi > 1 ? k.isSayi + ' iş' : ''].filter(Boolean).join(' · ')) || '—'}</td><td class="sag">${sayi(k.miktar)}</td><td>${kac(k.birim)}</td></tr>`;
    }
    const tel = telefonNo(ted?.tel);
    return `<section class="sayfa maliyet siparisForm"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Malzeme siparişi<small>${kac(firma.ad || '')}${firma.iletisim ? ' · ' + kac(firma.iletisim) : ''}</small></h1><span>${no}${S.length > 1 ? '/' + (i + 1) : ''}<br>${gun}</span></header>
      <table class="spBilgi"><tbody><tr><th>Tedarikçi</th><td>${baslik}${ted?.tel ? ' · ' + kac(ted.tel) : ''}</td></tr>${is ? `<tr><th>İş</th><td>${kac(is)}</td></tr>` : ''}${ted?.not ? `<tr><th>Not</th><td>${kac(ted.not)}</td></tr>` : ''}</tbody></table>
      <div class="yazdirma spDugmeler">${ted ? `<button type="button" data-ted-kopya="${kac(ted.id)}">Sipariş metnini kopyala</button>${tel ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(siparisMetni(s, { firma: firma.ad, no, tarih: gun, proje: is, iletisim: firma.iletisim }))}" target="_blank" rel="noopener">WhatsApp ile gönder</a>` : '<small>WhatsApp için tedarikçinin cep telefonunu yazın.</small>'}` : '<small>Bu kalemler için yukarıdan tedarikçi seçin.</small>'}</div>
      <table class="maliyetTablo"><thead><tr><th>#</th><th>Malzeme</th><th>Renk · ölçü</th><th class="sag">Miktar</th><th>Birim</th></tr></thead><tbody>${satirlar}</tbody></table>
      <p class="spImza"><span>Teslim tarihi: ……………………</span><span>Siparişi veren: ……………………</span><span>Teslim alan: ……………………</span></p></section>`;
  }).join('');
  return giris + (sayfalar || '<section class="sayfa maliyet"><p>Bu projede sipariş edilecek malzeme yok.</p></section>');
}
