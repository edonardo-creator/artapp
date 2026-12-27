// Hırdavat listesi, maliyet hesabı ve müşteri teklifi.
// Miktarlar çizimden gelir: levha sayısı kesim planından, kenar bandı ve tezgah kesim listesinden, donanım modüllerin parçalarından.
// Birim fiyatları kullanıcı girer (fiyat listesi bütün projelerde ortaktır); işçilik, kâr ve KDV projeye yazılır.
import { disMi } from './bahce.js';
import { gizliMi, gizliAgirlik } from './gizlikapi.js';
import { karavanMi } from './karavan.js';
import { kadehRayi, TABANSIZ, basamakOlcu, kapCapi, cepliMi, kitapMerMi, kitapMerOlcu, lambriMi, duvarYatakMi, duvarYatakOlcu, duvarYatakAgirlik, sandikliMi, BAGLANTI_KURAL, DOLAP_KURAL, KAPAK_K as KK, kavisOlcu, TANIM, parcalar, projeAyarla, donanimAdi, AGACLI, ozelYerlesim, IC_DONANIM, IC_CIHAZ, LAVABOLAR, SURGULER, surguluMu, donKat, MOBILYA, panelBolumleri, tezgahUstuMu, CAM_RAF_K, yatakMi, masaMi, bankoMasaMi, metalMasaMi, bazaYanlari, masaKesonlari } from './moduller.js';
import { kulpAdi } from './kulplar.js';
import { kapiHirdavati } from './ickapi.js';
import { dikKayit } from './ortak.js';
import { modulAksesuarlari, aksAdi } from './dolapaksesuar.js';
import { golaAyari, golaRengi, kendinBoyu, KENDIN_TURLERI } from './kulpsuz.js';
import { menteseSayisi, islemeKurali } from './isleme.js';
import { yeniMentese } from './listeteklif.js';
export { menteseSayisi };
import { kesimListesi } from './kesim.js';
import { arasiCamAlani } from './cam.js';
import { kesimPlani } from './kesimplan.js';
import { odaGorunumleri } from './odalar.js';
import { taclar } from './tac.js';
import { ledAyari, ledHirdavati } from './led.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dolapMi = m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif);
export const MALIYET_VARSAYILAN = { iscilik: 0, nakliye: 0, kar: 0, kdv: 20, iskonto: 0, aksIskonto: 0, nakitIsk: 0, vadeFark: 0, kartKom: 0, gecerlilik: 15, gardBirim: 0, odaOzet: 1, teslim: '', odeme: '', not: '', no: '' };
const para = new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' });
export const tl = n => para.format(Math.round((Number(n) || 0) * 100) / 100);
const sayi = (n, basamak = 1) => (Math.round(n * 10 ** basamak) / 10 ** basamak).toLocaleString('tr-TR');

// Kapak boyuna göre menteşe sayısı
// Üretim ayarları: gövde ve kapak malzemesi, menteşe ve ray türü (projeye yazılır: ayar.uretim)
import { URETIM_SECENEK, BANTSIZ_KAPAK, uretimAyari } from './uretim.js';
export { URETIM_SECENEK, uretimAyari };
// Lake boya sarfiyatı (boyanan m² başına kg): iki kat astar, iki kat son kat; tiner boya ve astarın %30'u
export const BOYA_SARF = { astar: 0.25, sonkat: 0.2, tiner: 0.3 };
// (uretimAyari ve seçenekler uretim.js içindedir)
// Proje analizi: gider grupları ve ağırlık hesabındaki yoğunluklar (kg/m³; yonga levha ve MDF ortalaması, düz cam)
const ANALIZ_GRUPLARI = ['Levha', 'Hazır kapak', 'Kenar bandı', 'Tezgah', 'Cam', 'Hırdavat', 'Fason', 'Boya'];
const SECMELI_GRUP = new Set(['Fason', 'Boya']); // fiyatı girilmese de "eksik fiyat" uyarısı vermeyen kalemler
const LEVHA_YOGUNLUK = 720, CAM_YOGUNLUK = 2500;
// (menteşe sayısı kuralı isleme.js içindedir; buradan da dışa verilir)

// Tek odanın donanımı: [{ anahtar, ad, birim, miktar }]
export function hirdavatListesi(p) {
  projeAyarla(p.ayar);
  const m = new Map();
  const ekle = (anahtar, ad, birim, miktar) => { if (miktar > 0) (m.get(anahtar) || m.set(anahtar, { anahtar, ad, birim, miktar: 0 }).get(anahtar)).miktar += miktar; };
  const R = islemeKurali(p), U = uretimAyari(p), rayAd = Object.fromEntries(URETIM_SECENEK.ray);
  let vida = 0; // gövde birleşimi (yatay parçanın iki ucunda ikişer), menteşe (4), ray takımı (12) ve kulp (2) vidaları
  for (const o of p.moduller) {
    for (const [a, ad, b, n] of kapiHirdavati(o)) ekle(a, ad, b, n); // atölyede yapılan iç kapı
    if (!dolapMi(o)) continue;
    const ps = parcalar(o), sinif = TANIM[o.tip].sinif;
    if (o.tip === 'kapama_kavis') ekle('esnekmdf', 'Esnek (bükülebilir) MDF, kavis yüzü', 'm²', kavisOlcu(o).yay * o.h / 1e6);
    if (DOLAP_KURAL && /^(alt|ust)_kavis/.test(o.tip)) for (const q of ps) if (q.sekil === 'ceyrek' && ['Kavisli kapak', 'Baza'].includes(q.ad)) ekle('esnekmdf', 'Esnek (bükülebilir) MDF, kavis yüzü', 'm²', (q.ad === 'Baza' ? q.rx : kavisOlcu(o).R + KK) * Math.PI / 2 * q.h / 1e6);
    const govdeli = ps.some(q => q.ad === 'Alt tabla' || q.ad === 'Üst tabla');
    for (const q of ps) {
      const kapakMi = !q.onBagli && (q.mentese || (q.ad === 'Kapak' && q.mat === 'kapak') || q.ad === 'Kavisli kapak'); // mekanizmaya bağlı kapakta menteşe yok
      if (kapakMi && q.katli === 'alt') ekle('mentese|orta', 'Orta menteşe (katlanır kapak)', 'adet', menteseSayisi(q.sx));
      else if (kapakMi && q.katli === 'ust') ekle('kalkar|katli', 'Katlanır kalkar kapak mekanizması', 'takım', 1);
      else if (kapakMi && q.mentese === 'ust') ekle('kalkar', 'Kalkar kapak mekanizması', 'takım', 1); // yukarı açılan kapak: menteşe yerine mekanizma
      else if (kapakMi && q.genis) ekle('mentese|genis', 'Menteşe, geniş açılı (155° ve üstü)', 'adet', menteseSayisi(q.sy, R, q.sx, q.sz)); // ardında çekmeli donanım olan kapak
      else if (kapakMi && disMi(o)) ekle('mentese|inox', 'Menteşe, paslanmaz (dış mekân)', 'adet', menteseSayisi(q.sy, R, q.sx, q.sz));
      else if (kapakMi) ekle(U.mentese === 'frenli' ? 'mentese' : 'mentese|frensiz', `Menteşe (${U.mentese === 'frenli' ? 'frenli' : 'frensiz'})`, 'adet', q.mentese === 'alt' ? menteseSayisi(q.sx) : Number.isFinite(q.sy) ? menteseSayisi(q.sy, R, q.sx, q.sz) : menteseSayisi(o.h));
      if (kapakMi && q.mentese === 'alt') ekle('duser', 'Düşer kapak makası (frenli, çift)', 'takım', 1);
      if (q.ad === 'Çekmece kasası') { const boy = Math.min(600, Math.max(250, Math.floor((q.cephe ? q.sx : q.sz) / 50) * 50)); ekle('ray|' + boy + (U.ray === 'teleskopik' ? '' : '|' + U.ray), `Çekmece rayı ${boy} mm${U.ray === 'teleskopik' ? '' : ' · ' + rayAd[U.ray].toLocaleLowerCase('tr')}`, 'takım', 1); }
      if (R.basAc >= 0.5 && kapakMi && ['sol', 'sag'].includes(q.mentese) && !q.sarkma && !karavanMi(o) && (o.kulp === 'yok' || (o.kulp === 'gola' && sinif === 'ust'))) ekle('basac', 'Bas-aç itici (kapak)', 'adet', 1);
      if (q.ad === 'Raf') ekle('rafpimi', 'Raf pimi', 'adet', 4);
      else if (q.ad === 'Cam raf') ekle('rafpimi|cam', 'Cam raf pimi (vantuzlu)', 'adet', 4);
      else if (q.mat === 'govde' && !q.sekil && !q.sus && Number.isFinite(q.sy) && q.sy <= 25 && q.sy <= q.sx && q.sy <= q.sz && q.ad !== 'Çekmece kasası') vida += 4;
      else if (dikKayit(q)) vida += 4;
      if (kapakMi && q.katli === 'alt') vida += 4 * menteseSayisi(q.sx);
      if (kapakMi && q.mentese !== 'ust') vida += 4 * (q.mentese === 'alt' ? menteseSayisi(q.sx) : Number.isFinite(q.sy) ? menteseSayisi(q.sy, R, q.sx, q.sz) : menteseSayisi(o.h));
      if (q.ad === 'Çekmece kasası') vida += 12;
      if (q.ekDelik) vida += q.ekDelik.filter(e => e.cap === 'vida').length; // perde, tabla, sırt paneli ve ranza vidaları
      if (q.tur === 'kulp' && q.mat === 'kulp' && !q.kulpEk) vida += 2;
      if (q.tur === 'kulp' && q.mat === 'kulp' && !q.kulpEk) { const kod = o.kulp || 'cubuk'; ekle('kulp|' + kod, kulpAdi(kod), 'adet', 1); } // çok parçalı kulp bir kez sayılır
    }
    let siseKat = 0;
    for (const q of ps) { // gardırop, vestiyer ve banyo donanımı
      if (q.ad === 'Askı borusu') { ekle('askiboru', 'Askı borusu', 'm', Math.max(q.sx, q.sz) / 1000); ekle('askiflans', 'Askı borusu flanşı', 'adet', 2); }
      else if (q.ad === 'Askı' || q.ad === 'Askı kancası') ekle('kanca', 'Askı kancası', 'adet', 1);
      else if (q.ad === 'Şişelik tabanı') siseKat = 1;
      else if (q.devrik) ekle('devrik', 'Devrik ayakkabılık mekanizması', 'takım', 1);
      else if (q.ad === 'Ayna ışığı') ekle('aynaled', 'Ayna LED ışığı', 'm', Math.max(q.sx, q.sy) / 1000);
      else if (q.ad === 'Raf ışığı' || q.ad === 'Panel ışığı') ekle('led|mobilya', 'LED şerit (mobilya ışığı)', 'm', Math.max(q.sx, q.sy) / 1000);
      else if (q.ad === 'Kablo geçişi') ekle('kablokapak', 'Kablo geçiş kapağı Ø60', 'adet', 1);
      else if (q.ad === 'Ayna askısı') ekle('aski|ayna', 'Ayna askısı', 'adet', 1);
      else if (q.ad === 'Lavabo tezgahı' && q.x === 0 && q.z === 0) ekle('lavaboTezgah', 'Lavabo tezgahı', 'm', q.sx / 1000);
    }
    if (siseKat) ekle('siselik', `Çekmeli şişelik (${Math.round(o.w / 10)} cm dolap)`, 'takım', 1);
    if (cepliMi(o)) ekle('cep|2', 'Kapağı içeri giren dolap takımı (iki yan: ray, taşıyıcı, menteşe)', 'takım', 1);
    if (surguluMu(o)) {
      const n = SURGULER[o.onYuz][1], kp = ps.find(q => q.ad === 'Sürgü kapak');
      ekle('surgu|' + n, `Sürgülü kapak takımı (${n} kapak, tekerlek ve stoper)`, 'takım', 1);
      ekle('surguRay', 'Sürgü rayı (alt ve üst)', 'm', 2 * (o.w - 36) / 1000);
      if (kp) ekle('surguProfil', 'Sürgü kapak tutamak profili', 'm', 2 * n * kp.sy / 1000);
    }
    if (AGACLI.has(o.tip)) for (const c of ozelYerlesim(o).hucreler) if (c.don === 'kadeh') ekle('kadehray', `Kadeh askı rayı (${Math.round((o.d - 50) / 10)} cm)`, 'adet', kadehRayi(c.ic.x1 - c.ic.x0));
    if (AGACLI.has(o.tip)) for (const c of ozelYerlesim(o).hucreler) if (c.don && !IC_CIHAZ.has(c.don) && !['cekmece', 'kanca', 'tepsi', 'sisecapraz', 'sisekare', 'kadeh'].includes(c.don)) ekle('icdon|' + c.don, IC_DONANIM[c.don], 'takım', donKat(c.don, c.ic.y1 - c.ic.y0));
    for (const { it } of AGACLI.has(o.tip) ? modulAksesuarlari(o) : []) ekle(`aksesuar|${it.kod}|${it.renk}`, `${aksAdi(it)} · ${[it.kod, it.renk].filter(Boolean).join(', ')}`, 'adet', 1); // katalogdan takılan ürün: tutarı teklifin aksesuar bölümündedir
    const lav = LAVABOLAR[o.lavabo] ? o.lavabo : o.tip === 'alt_banyo' ? 'etajer' : '';
    if (lav) { const [ad, n] = LAVABOLAR[lav]; ekle('lavabo|' + lav, ad, 'adet', lav === 'ciftcanak' ? 2 : 1); ekle('batarya', 'Lavabo bataryası', 'adet', n); ekle('sifon', 'Lavabo sifonu ve süzgeci', 'adet', n); }
    if (govdeli && o.y > 60 && o.duvar !== 'ada' && sinif !== 'ust') o.ayakli ? ekle('metalayak', 'Metal mobilya ayağı', 'adet', 4) : ekle('aski|agir', 'Duvara asma demiri (ağır yük)', 'adet', /^tv_/.test(o.tip) ? Math.max(2, 1 + Math.ceil(o.w / 600)) : 2);
    if (ps.some(q => q.ad === 'Raf ışığı' || q.ad === 'Panel ışığı')) ekle('ledtrafo', 'LED trafosu', 'adet', 1);
    if (o.tip === 'tv_panel') ekle('aski|panel', 'Panel askı takımı (geçmeli)', 'takım', 2 * panelBolumleri(o).parca.length);
    if (o.tip === 'pet_yol') { const O = basamakOlcu(o); ekle('aski|raf', 'Gizli raf taşıyıcısı', 'adet', O.n * Math.max(2, 1 + Math.ceil(O.en / 600))); ekle('kaymazortu', 'Kaymaz basamak örtüsü (halı ya da keçe)', 'm²', O.n * (O.en - 30) * (o.d - 30) / 1e6); }
    if (o.tip === 'pet_mama') ekle('mamakabi', `Paslanmaz mama kabı (delik Ø${Math.round(kapCapi(o))})`, 'adet', 2);
    if (o.tip === 'pet_yatak') ekle('hayvanminderi', 'Hayvan minderi (yıkanır kılıflı)', 'adet', 1);
    if (TABANSIZ.has(o.tip)) ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4);
    if (o.tip === 'tv_raf') ekle('aski|raf', 'Gizli raf taşıyıcısı', 'adet', Math.max(2, 1 + Math.ceil(o.w / 600)));
    if (gizliMi(o)) {
      const A = gizliAgirlik(o); ekle('gizlimil|' + Math.ceil(A.dolu / 20) * 20, `Gizli kapı dönme takımı (üst ve alt mil, en az ${Math.ceil(A.dolu / 20) * 20} kg)`, 'takım', 1);
      if (A.dolu > 40) ekle('gizliteker', 'Kapı altı tekerleği (yaylı, gizli)', 'adet', 1);
      ekle('gizlikilit', 'Gizli kapı kilidi (bas-aç, iki yandan açılır)', 'adet', 1); ekle('dubel|gizli', 'Duvar dübeli ve vidası (gizli kapı kasası için)', 'adet', 10);
    }
    if (karavanMi(o)) { const n = ps.filter(q => q.ad === 'Bas-kilit').length; if (n) ekle('baskilit', 'Bas-kilit (karavan, Ø26, karşılığıyla)', 'adet', n); ekle('kosebent|karavan', 'Köşebent ve cıvata (karavan gövdesine bağlantı)', 'adet', 4 + 2 * Math.floor(o.w / 800)); }
    if (o.tip === 'kli_ilac') ekle('dolapkilit', 'Dolap kilidi (anahtarlı)', 'adet', ps.filter(q => q.ad === 'Dolap kilidi').length);
    if (o.tip === 'kua_tezgah') { ekle('fontutucu', 'Fön makinesi tutacağı', 'adet', 1); }
    if (o.tip === 'bar_banko') { ekle('barkonsol', 'Tabla konsolu (bar bankosu)', 'adet', ps.filter(q => q.ad === 'Tabla konsolu').length); ekle('ayakborusu', 'Ayak dayama borusu Ø40', 'm', (o.w - 80) / 1000); ekle('ayakborusuayak', 'Ayak borusu bağlantısı', 'adet', ps.filter(q => q.ad === 'Ayak borusu ayağı').length); }
    if (masaMi(o) || o.tip === 'gen_makyaj' || o.tip === 'kua_tezgah') ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4 + 2 * masaKesonlari(o).length + (o.tip === 'gen_lkose' ? 2 : 0));
    if (bankoMasaMi(o)) ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4 + 2 * masaKesonlari(o).length);
    if (BAGLANTI_KURAL && o.tip === 'alt_tv') ekle('kosebent|tv', 'Köşebent (TV ünitesinin üst tablası için)', 'adet', 2 * ps.filter(q => /yan$/.test(q.ad) || q.ad === 'Dikme').length);
    if (ps.some(q => q.ad === 'Müşteri paneli' || q.ad === 'Ada arka paneli')) ekle('kosebent|panel', 'Köşebent (müşteri panelini bağlamak için)', 'adet', 4 + 2 * Math.ceil(o.w / 600));
    if (metalMasaMi(o)) { ekle(`iskelet|${o.w}x${o.d}`, `Metal masa iskeleti (${o.w} × ${o.d} mm masa için)`, 'takım', 1); if (o.perde) ekle('kosebent|perde', 'Köşebent (masa perdesi için)', 'adet', 4); }
    if (sandikliMi(o)) { const kp = ps.filter(q => q.ad === 'Oturma kapağı'), n = kp.length; ekle('sandikmentese', 'Sandık menteşesi (yaprak)', 'adet', kp.reduce((t, q) => t + (q.sx > 900 ? 3 : 2), 0)); ekle('sandikamort', 'Sandık kapağı amortisörü', 'adet', 2 * n); ekle('kosebent|bank', 'Köşebent (oturma bankı ve sedir için)', 'adet', 8 + 2 * Math.ceil((o.tip === 'sal_lkose' ? o.w + o.d : o.w) / 600)); ekle('pabuc', 'Plastik ayak pabucu', 'adet', o.tip === 'sal_lkose' ? 8 : 4); }
    if (o.tip === 'sal_masa' && !metalMasaMi(o)) { ekle('kosebent|tabla', 'Köşebent (yemek masasının tablası için)', 'adet', 4 * Math.max(2, Math.ceil(o.w / 500))); ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4); }
    if (o.tip === 'sal_petek') { ekle('kosebent|petek', 'Köşebent (petek kapatma için)', 'adet', 4 + 2 * Math.ceil(o.w / 600)); ekle('aski|petek', 'Sökülür panel bağlantısı (mıknatıs ya da geçmeli)', 'takım', 4); ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4); }
    if (kitapMerMi(o)) { ekle('merdivenray', 'Kütüphane merdiveni rayı', 'm', o.w / 1000); ekle('merdivenrayayak', 'Ray ayağı (merdiven rayı için)', 'adet', ps.filter(q => q.ad === 'Ray ayağı').length); ekle('merdivenmakara', 'Merdiven takımı (iki makaralı kanca, iki tekerlek)', 'takım', 1); ekle('kaymazbant', 'Kaymaz basamak bandı', 'm', kitapMerOlcu(o).n * 0.35); }
    if (lambriMi(o) && o.lamTip === 'doseme') { const l = ps.filter(q => q.ad === 'Döşeme'), a = l.reduce((t, q) => t + q.sx * q.sy / 1e6, 0), k = l.reduce((t, q) => t + (q.sx + 120) * (q.sy + 120) / 1e6, 0); ekle('sunger', 'Döşeme süngeri (30 mm)', 'm²', a * 1.05); ekle('kumas', 'Döşeme kumaşı ya da deri', 'm²', k * 1.1); ekle('panoklips', 'Pano geçme klipsi', 'takım', l.length * 4); }
    if (lambriMi(o)) { const say = re => ps.filter(q => re.test(q.ad)); ekle('dubel|lambri', 'Duvar dübeli ve vidası (lambri altlığı için)', 'adet', say(/^Lambri altlığı$/).filter(q => q.z < 1).reduce((t, q) => t + Math.ceil(q.sy / 500) + 1, 0)); ekle('yapistirici', 'Montaj yapıştırıcısı (tüp, yaklaşık)', 'adet', Math.max(1, Math.ceil(o.w * o.h / 1e6 / 3))); }
    if (duvarYatakMi(o)) { const O = duvarYatakOlcu(o), y = [O.iw - 10, O.ih - 10].map(Math.round); ekle(`duvaryatak|${o.yatakYon || 'dikey'}|${y.join('x')}`, `Duvar yatağı takımı, ${O.yatay ? 'yatay' : 'dikey'} (${y.join(' × ')} mm yatak, yatak hariç yaklaşık ${duvarYatakAgirlik(o)} kg)`, 'takım', 1); ekle('yatakayakkat', 'Katlanır yatak ayağı (çekme kollu)', 'takım', 1); ekle('yatakkayis', 'Yatak tutma kayışı', 'adet', 2); ekle('kosebent|yatak', 'Köşebent (yatağın ön paneli için)', 'adet', 2 * ps.filter(q => q.ad === 'Yatak kuşağı').length * ps.filter(q => q.ad === 'Yatak ön paneli').length); ekle('kosebent|duvaryatak', 'Duvara bağlama köşebendi (duvar yatağı)', 'adet', Math.max(4, Math.ceil(o.w / 400))); ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4); }
    if (o.tip === 'duk_gondol') ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4);
    if (o.tip === 'gen_lkose') { ekle('masaayak', 'Metal masa ayağı', 'adet', 1); ekle('tezgahbirles', 'Tezgah birleştirme cıvatası', 'adet', 2); }
    if (ps.some(q => q.ad === 'Ayna levhası')) ekle('kosebent', 'Köşebent (aynayı duvara bağlamak için)', 'adet', 2);
    if (o.tip === 'cam_makine') { ekle('konsolkat', 'Katlanır masa konsolu (300 mm)', 'adet', 2); ekle('yaprakmentese', 'Yaprak menteşe', 'adet', 3); ekle('kosebent|makine', 'Duvara sabitleme köşebendi (makine dolabı)', 'adet', 2); ekle('pabuc', 'Plastik ayak pabucu', 'adet', 2 * ps.filter(q => /^(Sol yan|Sağ yan|Dikme)$/.test(q.ad)).length); }
    if (o.tip === 'cam_ust') ekle('askiboru|' + Math.ceil(o.w / 100) * 100, `Askı borusu ve iki yan tutucusu (${Math.round(o.w - 36)} mm)`, 'takım', 1);
    if (o.tip === 'cam_utu') { ekle('yaprakmentese', 'Yaprak menteşe', 'adet', 2); ekle('utudestek', 'Ütü masası katlanır destek kolu', 'takım', 1); ekle('utukilit', 'Ütü masası kilidi (mandal ya da mıknatıs)', 'adet', 1); ekle('kosebent|makine', 'Duvara sabitleme köşebendi (makine dolabı)', 'adet', 2); }
    if (o.tip === 'gen_altdeg' || o.tip === 'gen_oyuncak') ekle('kosebent|cocuk', 'Devrilmeye karşı duvar köşebendi', 'adet', 2);
    if (o.tip === 'gen_besik' || o.tip === 'gen_yeryatak') {
      ekle('ranzacivata', 'M6 bağlantı cıvatası ve silindir somun', 'takım', ps.reduce((t, q) => t + (/^(Beşik başlığı|Yatak başlığı|Yatak ayak ucu)$/.test(q.ad) ? (q.ekDelik || []).length : 0), 0)); ekle('pabuc', 'Plastik ayak pabucu', 'adet', 4);
    } else if (o.tip === 'gen_yuksek') {
      ekle('ranzacivata', 'M6 bağlantı cıvatası ve silindir somun', 'takım', ps.reduce((t, q) => t + (q.ad === 'Yatak yan levhası' ? (q.ekDelik || []).length : 0), 0));
      ekle('pabuc', 'Plastik ayak pabucu', 'adet', 14); ekle('kosebent|ranza', 'Duvara sabitleme köşebendi (ranza)', 'adet', 2); ekle('kosebent|yatakkusak', 'Köşebent (yatak kuşağı için)', 'adet', 4); ekle('tutamak|merdiven', 'Merdiven tutamağı', 'adet', 1);
    } else if (o.tip === 'gen_ranza') {
      ekle('ranzacivata', 'M6 bağlantı cıvatası ve silindir somun', 'takım', ps.reduce((t, q) => t + (/^Ranza/.test(q.ad) ? (q.ekDelik || []).length : 0), 0));
      ekle('pabuc', 'Plastik ayak pabucu', 'adet', 6); ekle('kosebent|ranza', 'Duvara sabitleme köşebendi (ranza)', 'adet', 2);
    } else if (yatakMi(o)) {
      const cek = bazaYanlari(o).length;
      if (!cek) ekle('yatakmek', 'Baza kaldırma mekanizması (amortisörlü)', 'takım', 1);
      if (cek < 2) ekle('yatakkose', 'Köşe bağlantı demiri', 'adet', 4);
      ekle('yatakayak', 'Baza ayağı (50 mm)', 'adet', ps.filter(q => q.ad === 'Baza ayağı').length);
    }
    if (o.tip === 'ves_panel') ekle('aski|panel', 'Panel askı takımı (geçmeli)', 'takım', 2);
    for (const q of ps) if (q.gola) { // gerçek ölçülü gola: kesite ve renge göre metre
      const r = golaRengi(o, golaAyari(p.ayar));
      ekle(`gola|${q.gola}|${r.kod}`, `Gola ${{ L: 'L profil (tezgah altı)', C: 'C profil (ara)', D: 'dikey profil' }[q.gola]} · ${r.kod}`, 'm', (q.gola === 'D' ? q.sy : q.bakis ? q.sz : q.sx) / 1000);
    }
    if (o.kulp === 'gola' && !golaAyari(p.ayar).yeni && ps.some(q => q.mat === 'kapak')) ekle('gola', 'Gola profili', 'm', o.w / 1000 * (ps.filter(q => q.ad === 'Çekmece önü').length > 1 ? 2 : 1));
    const baza = ps.filter(q => q.ad === 'Baza').length;
    if (disMi(o)) { const n = ps.filter(q => q.ad === 'Ayarlı ayak').length; if (n) ekle('ayak|dis', 'Ayarlı ayak, paslanmaz (dış mekân)', 'adet', n); ekle('mastik', 'Kenar ve derz yalıtım mastiği (dış mekân, tüp)', 'adet', 0.5); }
    if (baza && govdeli) { ekle('ayak', 'Dolap ayağı', 'adet', baza > 1 || o.w > 900 ? (/^(gar|ves|tv|gen|sal|cam|pet|bar|kua|kli|kar)_/.test(o.tip) ? Math.max(6, 2 * Math.ceil(o.w / 600)) : 6) : 4); ekle('bazaklips', 'Baza klipsi', 'adet', 2); }
    if (tezgahUstuMu(o)) ekle('aski|sabit', 'Duvara sabitleme köşebendi (tezgah üstü dolap)', 'adet', 2); // dolap tezgaha oturur, askıya asılmaz
    else if (sinif === 'ust' && govdeli) ekle('aski', 'Üst dolap askısı', 'adet', o.tip === 'tv_ust' && o.w > 1200 ? 4 : 2);
    if (donanimAdi(o)) ekle('donanim|' + o.donanim, donanimAdi(o), 'adet', 1);
  }
  if (vida) ekle('vida', 'Vida (tahmini, %10 fire payıyla)', 'adet', Math.ceil(vida * 1.1 / 10) * 10);
  if (p.ayar?.led) ekle('led', 'LED şerit (tezgah ışığı)', 'm', p.moduller.filter(o => TANIM[o.tip].sinif === 'ust' && !o.tip.startsWith('davlumbaz') && !MOBILYA.test(o.tip) && !tezgahUstuMu(o)).reduce((t, o) => t + o.w, 0) / 1000);
  if (p.ayar && p.ayar.led !== false && ledAyari(p.ayar).teklif) { // LED ışık planı hesaba girsin denmişse kabaca sayım yerine planın listesi (led: false, tek modül hesabıdır)
    for (const k of ['led', 'led|mobilya', 'ledtrafo']) m.delete(k);
    for (const [k, ad, birim, n] of ledHirdavati(p)) ekle(k, ad, birim, n);
  }
  const sira = ['kapi', 'mentese', 'kalkar', 'duser', 'ray', 'kulp', 'gola', 'ayak', 'bazaklips', 'metalayak', 'pabuc', 'masaayak', 'tezgahbirles', 'kosebent', 'ranzacivata', 'sandikmentese', 'sandikamort', 'yatakmek', 'tutamak', 'konsolkat', 'yaprakmentese', 'utudestek', 'utukilit', 'duvaryatak', 'yatakayakkat', 'yatakkayis', 'yatakkose', 'yatakayak', 'aski', 'dubel', 'yapistirici', 'mastik', 'sunger', 'kumas', 'panoklips', 'merdivenray', 'merdivenrayayak', 'merdivenmakara', 'kaymazbant', 'rafpimi', 'vida', 'led', 'ledprofil', 'ledtrafo', 'ledkumanda', 'kablokapak', 'surgu', 'surguRay', 'surguProfil', 'devrik', 'askiboru', 'askiflans', 'kanca', 'icdon', 'cep', 'gizlimil', 'gizliteker', 'gizlikilit', 'baskilit', 'dolapkilit', 'kadehray', 'barkonsol', 'ayakborusu', 'ayakborusuayak', 'fontutucu', 'mamakabi', 'hayvanminderi', 'kaymazortu', 'lavabo', 'lavaboTezgah', 'batarya', 'sifon', 'aynaled', 'donanim'];
  return [...m.values()].map(k => ({ ...k, miktar: Math.round(k.miktar * 10) / 10 }))
    .sort((a, b) => sira.indexOf(a.anahtar.split('|')[0]) - sira.indexOf(b.anahtar.split('|')[0]) || a.ad.localeCompare(b.ad, 'tr', { numeric: true }));
}

// Bütün odaların donanımı tek listede
export function projeHirdavati(p) {
  const m = new Map();
  for (const g of odaGorunumleri(p))
    for (const k of hirdavatListesi(g.proje)) { const e = m.get(k.anahtar); if (e) e.miktar = Math.round((e.miktar + k.miktar) * 10) / 10; else m.set(k.anahtar, { ...k }); }
  projeAyarla(p.ayar);
  if (p.kapakListe?.teklif && p.kapakListe.yeniMentese && p.kapakListe.satir?.length) { // kapak yenileme: yeni menteşeler de alınır
    const n = yeniMentese(p), f = uretimAyari(p).mentese === 'frenli', a = f ? 'mentese' : 'mentese|frensiz', e = m.get(a);
    if (n > 0) { if (e) e.miktar += n; else m.set(a, { anahtar: a, ad: `Menteşe (${f ? 'frenli' : 'frensiz'})`, birim: 'adet', miktar: n }); }
  }
  return [...m.values()];
}

export function maliyetAyari(p) {
  const a = { ...MALIYET_VARSAYILAN, ...(p.ayar?.maliyet || {}) };
  for (const k of ['iscilik', 'nakliye', 'kar', 'kdv', 'iskonto', 'aksIskonto', 'nakitIsk', 'vadeFark', 'kartKom', 'gecerlilik']) { const v = Number(a[k]); a[k] = Number.isFinite(v) && v >= 0 ? v : MALIYET_VARSAYILAN[k]; }
  a.kar = Math.min(a.kar, 500); a.kdv = Math.min(a.kdv, 100); a.iskonto = Math.min(a.iskonto, 100); a.aksIskonto = Math.min(a.aksIskonto, 100); a.nakitIsk = Math.min(a.nakitIsk, 100); a.vadeFark = Math.min(a.vadeFark, 200); a.kartKom = Math.min(a.kartKom, 100);
  a.gardBirim = Number(a.gardBirim) === 1 ? 1 : 0; // gardırop ve vestiyer: 0 metre, 1 metrekare
  a.teslim = String(a.teslim || '').slice(0, 80); a.not = String(a.not || '').slice(0, 400);
  a.odeme = String(a.odeme || '').slice(0, 200); a.no = String(a.no || '').trim().slice(0, 24);
  return a;
}

// Kapak atölyesinden hazır gelen kapak türleri (ortak tedarik ayarındaki disKapak; ekran her hesaptan önce bildirir).
// Bu türlerde kapak levhası, bandı ve boyası hesaba girmez; yerine "Hazır kapak" m² fiyatıyla yazılır.
let HAZIR = new Set();
export function hazirKapakAyarla(liste) { HAZIR = new Set(Array.isArray(liste) ? liste : []); }

// Maliyet hesabı. fiyat: { anahtar: birim fiyat (TL) }
export function maliyet(p, fiyat = {}) {
  const kalemler = [];
  const ekle = (grup, anahtar, ad, miktar, birim, renk = '') => {
    if (!(miktar > 0)) return;
    const f = Number(fiyat[anahtar]);
    const birimFiyat = Number.isFinite(f) && f > 0 ? f : 0;
    kalemler.push({ grup, anahtar, ad, renk, miktar, birim, fiyat: birimFiyat, tutar: Math.round(miktar * birimFiyat * 100) / 100 });
  };
  const plan = kesimPlani(p), U = uretimAyari(p);
  for (const g of plan.gruplar) { // levha fiyatı malzeme türüne göre ayrı tutulur (varsayılan türlerde eski anahtar korunur)
    // tür kesim planı grubundan gelir (modül kendi malzemesini seçmiş olabilir); yoksa projenin türü
    const tur = g.tur || (g.malzeme === 'Kapak' ? U.kapak : g.malzeme === 'Gövde' ? U.govde : '');
    if (g.malzeme === 'Kapak' && HAZIR.has(tur)) continue; // hazır kapak: levhası alınmaz
    const ozel = tur && tur !== (g.malzeme === 'Kapak' ? 'MDFlam' : 'Suntalam');
    const anahtar = `levha|${g.malzeme}|${g.kalinlik}${ozel ? '|' + tur : ''}`, var_ = kalemler.find(k => k.anahtar === anahtar && k.renk === g.renk);
    if (!var_) ekle('Levha', anahtar, `${g.malzeme} levhası ${g.kalinlik} mm${tur ? ' · ' + tur : ''}`, g.levhalar.length, 'levha', g.renk);
  }
  const bant = new Map(), diger = { tezgah: 0, tezgahSup: 0, cam: 0, camRaf: 0 }, hazirTac = new Map();
  let islemeli = 0, kapakAlan = 0, boyaliAlan = 0, laminatAlan = 0; // fason işleme, pres ve boya hesabı için
  const hazir = new Map(); // hazır kapak: türe göre m²
  const kendin = new Map(); // kapağın kendinden kulpu: J oluk ve pah metreyle, parmak oyması adetle
  let mtul = 0, agirlik = 0, hacim = 0; // proje analizi: dolap metresi, levha ve cam ağırlığı (kg), toplanmış dolapların hacmi (m³)
  for (const g of odaGorunumleri(p)) {
    for (const o of g.proje.moduller) if (dolapMi(o) && TANIM[o.tip].grup !== 'Bitiş parçaları' && !['buzdolabi', 'davlumbaz', 'davlumbaz_ada'].includes(o.tip)) { mtul += o.w / 1000; hacim += o.w * o.h * o.d / 1e9; }
    for (const s of kesimListesi(g.proje).satirlar) {
      const kapakTur = s.malzeme === 'Kapak' ? s.tur || U.kapak : ''; // satırın kendi kapak türü (modüle özel olabilir)
      if (s.malzeme === 'Kapak' && HAZIR.has(kapakTur)) { hazir.set(kapakTur, (hazir.get(kapakTur) || 0) + s.boy * s.en * s.adet / 1e6); if (s.islem) islemeli += s.adet; agirlik += s.boy * s.en * s.adet / 1e6 * s.kalinlik / 1000 * LEVHA_YOGUNLUK; continue; }
      if (s.bant && (s.serbest || s.kapi || !(s.malzeme === 'Kapak' && BANTSIZ_KAPAK.has(kapakTur)))) bant.set(s.malzeme, (bant.get(s.malzeme) || 0) + s.bant / 1000);
      if (s.islem) islemeli += s.adet;
      if (s.malzeme === 'Kapak') { const alan = s.boy * s.en * s.adet / 1e6; kapakAlan += alan; if (kapakTur === 'Lake' || (!s.bant && !s.serbest && !s.kapi && !BANTSIZ_KAPAK.has(kapakTur))) boyaliAlan += alan; /* boyalı: lake türü ya da boyalı (lake) kapak modeli; membran ve masif boyanmaz */ if (kapakTur === 'Laminat') laminatAlan += alan; }
      if (s.malzeme === 'Tezgah') diger[s.ad === 'Tezgah süpürgeliği' ? 'tezgahSup' : 'tezgah'] += s.boy * s.adet / 1000;
      if (s.malzeme === 'Cam') diger[s.ad === 'Cam raf' ? 'camRaf' : 'cam'] += s.boy * s.en * s.adet / 1e6;
      if (s.malzeme !== 'Tezgah') agirlik += s.boy * s.en * s.adet / 1e6 * s.kalinlik / 1000 * (s.malzeme === 'Cam' ? CAM_YOGUNLUK : LEVHA_YOGUNLUK);
    }
    projeAyarla(g.proje.ayar);
    for (const o of g.proje.moduller) if (dolapMi(o)) for (const q of parcalar(o)) if (q.kendin) {
      const t = q.kendin.tip;
      kendin.set(t, (kendin.get(t) || 0) + (t === 'oyma' ? 1 : kendinBoyu(q.kendin, q.bakis ? q.sz : q.sx, q.sy) / 1000));
    }
    const tc = taclar(g.proje); // hazır (lake) taç: koşular ve yan dönüşlerin toplam boyu
    if (tc.ayar.hazir && tc.metre > 0) {
      const a = 'tac|' + tc.ayar.kod, e = hazirTac.get(a) || hazirTac.set(a, { ad: `Hazır taç · ${tc.ayar.ad} (${tc.ayar.yuk} mm)`, metre: 0 }).get(a);
      e.metre += tc.metre;
    }
  }
  for (const [t, m2] of hazir) ekle('Hazır kapak', 'hazirkapak|' + t, `Hazır kapak · ${t} (atölyeden, ölçülü)`, Math.round(m2 * 100) / 100, 'm²');
  for (const [malzeme, m] of bant) ekle('Kenar bandı', 'bant|' + malzeme, `${malzeme} kenar bandı`, Math.round(m * 10) / 10, 'm');
  ekle('Tezgah', 'tezgah', 'Tezgah', Math.round(diger.tezgah * 100) / 100, 'm');
  ekle('Tezgah', 'tezgahSup', 'Tezgah süpürgeliği', Math.round(diger.tezgahSup * 100) / 100, 'm');
  ekle('Cam', 'cam', 'Kapak camı', Math.round(diger.cam * 100) / 100, 'm²');
  ekle('Cam', 'camRaf', `Cam raf (${CAM_RAF_K} mm temperli)`, Math.round(diger.camRaf * 100) / 100, 'm²');
  ekle('Cam', 'camArasi', 'Tezgah arası camı (temperli)', arasiCamAlani(p), 'm²');
  for (const h of projeHirdavati(p)) if (!h.anahtar.startsWith('aksesuar|')) ekle('Hırdavat', h.anahtar, h.ad, h.miktar, h.birim);
  for (const [a, e] of hazirTac) ekle('Hırdavat', a, e.ad, Math.round(e.metre * 100) / 100, 'm');
  // Fason: dışarıda yaptırılan kesim, bantlama, delik ve pres (fiyatı girilirse hesaba girer)
  ekle('Fason', 'fason|kesim', 'Fason kesim (ebatlama)', plan.levha, 'levha');
  ekle('Fason', 'fason|bant', 'Fason bantlama', Math.round([...bant.values()].reduce((t, m) => t + m, 0) * 10) / 10, 'm');
  ekle('Fason', 'fason|isleme', 'Fason delik ve işleme', islemeli, 'parça');
  for (const [t, n] of kendin) ekle('Fason', 'fason|' + t, `${KENDIN_TURLERI[t]} işleme`, Math.round(n * 10) / 10, t === 'oyma' ? 'adet' : 'm');
  if (laminatAlan > 0) ekle('Fason', 'fason|pres', 'Laminat pres (iki yüz)', Math.round(laminatAlan * 2 * 100) / 100, 'm²');
  // Lake boya: boyalı kapakların iki yüzü ve kenarları (alanın 2,1 katı)
  const boyaAlan = boyaliAlan * 2.1, kg = n => Math.round(n * 100) / 100;
  ekle('Boya', 'boya|astar', 'Astar', kg(boyaAlan * BOYA_SARF.astar), 'kg');
  ekle('Boya', 'boya|sonkat', 'Son kat boya', kg(boyaAlan * BOYA_SARF.sonkat), 'kg');
  ekle('Boya', 'boya|tiner', 'Tiner', kg(boyaAlan * (BOYA_SARF.astar + BOYA_SARF.sonkat) * BOYA_SARF.tiner), 'kg');
  projeAyarla(p.ayar);
  const a = maliyetAyari(p), y = n => Math.round(n * 100) / 100;
  const malzeme = y(kalemler.reduce((t, k) => t + k.tutar, 0));
  const maliyetToplam = y(malzeme + a.iscilik + a.nakliye), kar = y(maliyetToplam * a.kar / 100), araToplam = y(maliyetToplam + kar);
  const kdv = y(araToplam * a.kdv / 100);
  // Gider dağılımı: her grubun maliyet içindeki payı (sıra sabittir; tutarı olmayan grup sıfırla görünür)
  const grupTutar = g => kalemler.filter(k => k.grup === g).reduce((t, k) => t + k.tutar, 0);
  const dagilim = [...ANALIZ_GRUPLARI.map(g => [g, grupTutar(g)]), ['İşçilik', a.iscilik], ['Nakliye ve montaj', a.nakliye]]
    .map(([ad, t]) => ({ ad, tutar: y(t), oran: maliyetToplam > 0 ? Math.round(t / maliyetToplam * 1000) / 10 : 0 }));
  // Ödeme senaryoları: aynı genel toplamın nakit, vadeli ve kredi kartıyla karşılığı
  const gt = y(araToplam + kdv), finans = [['Nakit', -a.nakitIsk], ['Vadeli / çek', a.vadeFark], ['Kredi kartı', a.kartKom]].map(([ad, oran]) => ({ ad, oran, tutar: y(gt * (1 + oran / 100)) }));
  const analiz = { finans, boyaAlan: y(boyaAlan), uretim: U, dagilim, mtul: y(mtul), mtulMaliyet: mtul > 0 ? y(maliyetToplam / mtul) : 0, mtulSatis: mtul > 0 ? y(araToplam / mtul) : 0, agirlik: Math.round(agirlik), hacim: y(hacim) };
  return { kalemler, analiz, ayar: a, malzeme, maliyetToplam, kar, araToplam, kdv, genelToplam: y(araToplam + kdv),
    fiyatsiz: kalemler.filter(k => !k.fiyat && !SECMELI_GRUP.has(k.grup)).length, sigmayan: plan.gruplar.reduce((t, g) => t + g.sigmayan.length, 0) };
}

// Sayfadaki hesaplanan hücreler: { veri anahtarı: yazı }. Fiyat değişince sayfa yeniden kurulmadan bu hücreler güncellenir.
export function maliyetDegerleri(h) {
  const d = { iscilik: tl(h.ayar.iscilik), nakliye: tl(h.ayar.nakliye), malzeme: tl(h.malzeme), maliyetToplam: tl(h.maliyetToplam), kar: tl(h.kar), araToplam: tl(h.araToplam), kdv: tl(h.kdv), genelToplam: tl(h.genelToplam),
    karOran: sayi(h.ayar.kar), kdvOran: sayi(h.ayar.kdv), gecerlilik: sayi(h.ayar.gecerlilik, 0), teslim: h.ayar.teslim || '—', not: h.ayar.not,
    mtul: sayi(h.analiz.mtul, 2) + ' m', mtulMaliyet: h.analiz.mtulMaliyet ? tl(h.analiz.mtulMaliyet) : '—', mtulSatis: h.analiz.mtulSatis ? tl(h.analiz.mtulSatis) : '—',
    uyari: h.fiyatsiz ? `${h.fiyatsiz} kalemin birim fiyatı girilmedi; bu kalemler toplamda yok.` : '' };
  h.kalemler.forEach((k, i) => { d['tutar' + i] = k.fiyat ? tl(k.tutar) : '—'; });
  h.analiz.finans.forEach((f, i) => { d['finT' + i] = tl(f.tutar); });
  h.analiz.dagilim.forEach((g, i) => { d['dagT' + i] = tl(g.tutar); d['dagO' + i] = '%' + sayi(g.oran); d['dagW' + i] = Math.min(100, g.oran) + '%'; });
  return d;
}

// Yazdırılabilir sayfalar: hırdavat ve maliyet (atölye içi) ile müşteri teklifi
export function maliyetSayfa(p, fiyat = {}, firma = {}) {
  const h = maliyet(p, fiyat), d = maliyetDegerleri(h), a = h.ayar;
  const tarih = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const baslik = alt => `<header><h1>${kac(p.ad)}</h1><span>${alt}</span><span>${tarih}</span></header>`;
  const renkKutu = r => r ? `<i class="renkKutu" style="background:${kac(r)}"></i>` : '';
  const giris = (tur, ad, deger, ek = '') => `<input class="fiyatGiris" type="number" inputmode="decimal" min="0" step="any" data-${tur}="${kac(ad)}" value="${deger || ''}" placeholder="0" ${ek}>`;
  if (!h.kalemler.length) return `<section class="sayfa">${baslik('Maliyet')}<p class="aciklama">Bu projede fiyatlanacak dolap yok.</p></section>`;
  let satirlar = '', grup = '';
  h.kalemler.forEach((k, i) => {
    if (k.grup !== grup) { grup = k.grup; satirlar += `<tr class="grupSatir"><th colspan="5">${grup}</th></tr>`; }
    satirlar += `<tr><td>${renkKutu(k.renk)}${kac(k.ad)}</td><td>${sayi(k.miktar, 2)}</td><td>${k.birim}</td><td>${giris('fiyat', k.anahtar, k.fiyat, `aria-label="${kac(k.ad)} birim fiyatı"`)}</td><td data-d="tutar${i}">${d['tutar' + i]}</td></tr>`;
  });
  projeAyarla(p.ayar);
  const U = h.analiz.uretim, secenek = (ad, etiket, liste, deger) => `<label class="alan"><span>${etiket}</span><select data-uretim="${ad}">${liste.map(x => { const [k, v] = Array.isArray(x) ? x : [x, x]; return `<option value="${k}"${k === deger ? ' selected' : ''}>${v}</option>`; }).join('')}</select></label>`;
  return `<section class="sayfa maliyet">${baslik('Hırdavat ve maliyet — atölye içi')}
    <div class="kagitAyar yazdirma">${secenek('govde', 'Gövde malzemesi', URETIM_SECENEK.govde, U.govde)}${secenek('kapak', 'Kapak malzemesi', URETIM_SECENEK.kapak, U.kapak)}${secenek('mentese', 'Menteşe', URETIM_SECENEK.mentese, U.mentese)}${secenek('ray', 'Çekmece rayı', URETIM_SECENEK.ray, U.ray)}</div>
    <table class="maliyetTablo"><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim</th><th>Birim fiyat (TL)</th><th>Tutar</th></tr></thead><tbody>${satirlar}</tbody>
      <tfoot>
        <tr><th colspan="4">Malzeme toplamı</th><td data-d="malzeme">${d.malzeme}</td></tr>
        <tr><th colspan="3">İşçilik</th><td>${giris('maliyet', 'iscilik', a.iscilik, 'aria-label="İşçilik (TL)"')}</td><td data-d="iscilik">${d.iscilik}</td></tr>
        <tr><th colspan="3">Nakliye ve montaj</th><td>${giris('maliyet', 'nakliye', a.nakliye, 'aria-label="Nakliye ve montaj (TL)"')}</td><td data-d="nakliye">${d.nakliye}</td></tr>
        <tr><th colspan="4">Maliyet</th><td data-d="maliyetToplam">${d.maliyetToplam}</td></tr>
        <tr><th colspan="3">Kâr (%)</th><td>${giris('maliyet', 'kar', a.kar, 'aria-label="Kâr yüzdesi"')}</td><td data-d="kar">${d.kar}</td></tr>
        <tr class="toplamSatir"><th colspan="4">Satış fiyatı (KDV hariç)</th><td data-d="araToplam">${d.araToplam}</td></tr>
        <tr><th colspan="3">KDV (%)</th><td>${giris('maliyet', 'kdv', a.kdv, 'aria-label="KDV yüzdesi"')}</td><td data-d="kdv">${d.kdv}</td></tr>
        <tr class="toplamSatir"><th colspan="4">Genel toplam (KDV dahil)</th><td data-d="genelToplam">${d.genelToplam}</td></tr>
      </tfoot></table>
    <p class="aciklama uyariYazi" data-d="uyari">${d.uyari}</p>
    <p class="aciklama"><b>Hesap varsayımları.</b> Levha sayısı kesim planından gelir${h.sigmayan ? ' (levhaya sığmayan parçalar hesapta yok)' : ''}; levha fiyatı malzeme ve kalınlığa göre girilir, renk ayrımı yapılmaz. Kenar bandı net metredir, fire payı eklenmemiştir.
      Taç: düz MDF taç kapak levhası, kenar bandı ve boya hesabının içindedir; hazır (lake) taç hırdavat grubunda net metreyle yazılır (koşular ve yan dönüşler), fire payı eklenmemiştir.
      Menteşe: kapak boyu 950 mm'ye kadar 2, 1500 mm'ye kadar 3, 2000 mm'ye kadar 4, üstünde 5 adet (eB Creator'daki kural); kalkar kapakta menteşe yerine bir takım kalkar mekanizması sayılır. Çekmece rayı kasa derinliğine göre 50 mm'lik adımla seçilir. Alt ve boy dolapta 4 ayak (900 mm'den geniş modülde 6) ve 2 baza klipsi, üst dolapta 2 askı, her raf için 4 raf pimi sayılır.
      Vida, kavela, minifiks ve tutkal gibi sarf malzemesi, cihazlar ve evye–batarya listede yoktur; işçilik satırına ya da kendi hesabınıza ekleyin. Birim fiyatlar bütün projelerde ortaktır: bir fiyatı değiştirince eski projelerin hesabı da yeni fiyatla yapılır.</p></section>
    <section class="sayfa maliyet analiz">${baslik('Proje analizi — atölye içi')}
      <div class="an-kutular"><div><span>Dolap metresi</span><b data-d="mtul">${d.mtul}</b></div><div><span>Metretül maliyeti</span><b data-d="mtulMaliyet">${d.mtulMaliyet}</b></div>
        <div><span>Metretül satış (KDV hariç)</span><b data-d="mtulSatis">${d.mtulSatis}</b></div><div><span>Yaklaşık ağırlık</span><b>${sayi(h.analiz.agirlik, 0)} kg</b></div><div><span>Toplanmış hacim</span><b>${sayi(h.analiz.hacim, 2)} m³</b></div></div>
      <h3 class="araBaslik">Gider dağılımı</h3>
      <table class="an-tablo"><tbody>${h.analiz.dagilim.map((g, i) => `<tr><th>${g.ad}</th><td class="an-cubuk"><i data-w="dagW${i}" style="width:${d['dagW' + i]}"></i></td><td data-d="dagO${i}">${d['dagO' + i]}</td><td data-d="dagT${i}">${d['dagT' + i]}</td></tr>`).join('')}
        <tr class="toplamSatir"><th>Maliyet</th><td></td><td>%100</td><td data-d="maliyetToplam">${d.maliyetToplam}</td></tr></tbody></table>
      <h3 class="araBaslik">Ödeme senaryoları</h3>
      <div class="kagitAyar yazdirma">
        <label class="alan"><span>Nakit iskontosu</span><input type="number" min="0" max="100" step="any" inputmode="decimal" data-maliyet="nakitIsk" value="${a.nakitIsk || ''}" placeholder="0"><em>%</em></label>
        <label class="alan"><span>Vade farkı (çek)</span><input type="number" min="0" max="200" step="any" inputmode="decimal" data-maliyet="vadeFark" value="${a.vadeFark || ''}" placeholder="0"><em>%</em></label>
        <label class="alan"><span>Kart komisyonu</span><input type="number" min="0" max="100" step="any" inputmode="decimal" data-maliyet="kartKom" value="${a.kartKom || ''}" placeholder="0"><em>%</em></label></div>
      <table class="an-finans"><tbody>${h.analiz.finans.map((f, i) => `<tr><th>${f.ad}</th><td data-d="finT${i}">${d['finT' + i]}</td></tr>`).join('')}</tbody></table>
      <p class="aciklama">Ödeme senaryoları KDV dahil genel toplam üzerinden hesaplanır: nakitte iskonto düşülür, vadeli ödemede vade farkı, kredi kartında komisyon eklenir.
        Fason ve boya kalemleri fiyatı yazılırsa maliyete girer; boş bırakılırsa hesaba katılmaz. Lake boya: boyalı kapakların iki yüzü ve kenarları (${sayi(h.analiz.boyaAlan, 2)} m²); m² başına ${String(BOYA_SARF.astar).replace('.', ',')} kg astar, ${String(BOYA_SARF.sonkat).replace('.', ',')} kg son kat, bunların %${BOYA_SARF.tiner * 100}'u kadar tiner.
        Kapak malzemesi lake, membran ya da masif seçilirse kapak kenar bandı kalemi kendiliğinden kapanır; laminat seçilirse pres kalemi açılır.</p>
      <p class="aciklama">Paylar maliyetin (malzeme + işçilik + nakliye ve montaj) içindeki orandır; fiyatı girilmemiş kalemler sıfır sayılır. Metretül: gövdeli dolapların genişlikleri toplamı; metretül maliyeti ve satışı toplamın bu metreye bölümüdür.
        Ağırlık: levha parçaları ${LEVHA_YOGUNLUK} kg/m³, cam ${CAM_YOGUNLUK} kg/m³ sayılarak; tezgah, cihazlar ve hırdavat dahil değildir. Hacim: dolapların toplanmış haldeki dış ölçüleri toplamı (araç ve taşıma planı için).
        Vida sayısı tahminidir: yatay gövde parçasının her ucunda 2, menteşe başına 4, çekmece rayı takımında 12, kulp başına 2 vida ve %10 fire payı.</p></section>
    <p class="aciklama yazdirma">Müşteriye verilecek teklif için menüden <b>Teklif dosyası</b>nı açın. Metre satış fiyatı girmezseniz teklif buradaki satış fiyatını (maliyet + kâr) kullanır.</p>`;
}

// Hırdavat ve maliyet tablosu (noktalı virgülle ayrılmış; Excel için)
export function maliyetCsv(p, fiyat = {}) {
  const h = maliyet(p, fiyat), s = ['Grup;Kalem;Miktar;Birim;Birim fiyat;Tutar'];
  const tr = n => String(n).replace('.', ',');
  for (const k of h.kalemler) s.push([k.grup, k.ad, tr(k.miktar), k.birim, tr(k.fiyat || ''), tr(k.fiyat ? k.tutar : '')].join(';'));
  s.push(['', 'Malzeme toplamı', '', '', '', tr(h.malzeme)].join(';'), ['', 'İşçilik', '', '', '', tr(h.ayar.iscilik)].join(';'), ['', 'Nakliye ve montaj', '', '', '', tr(h.ayar.nakliye)].join(';'),
    ['', `Kâr (%${tr(h.ayar.kar)})`, '', '', '', tr(h.kar)].join(';'), ['', 'Satış fiyatı (KDV hariç)', '', '', '', tr(h.araToplam)].join(';'), ['', `KDV (%${tr(h.ayar.kdv)})`, '', '', '', tr(h.kdv)].join(';'), ['', 'Genel toplam', '', '', '', tr(h.genelToplam)].join(';'));
  return '﻿' + s.join('\r\n') + '\r\n';
}
