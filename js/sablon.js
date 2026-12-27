// Otomatik mutfak kurulumu: oda ölçüsü ve yerleşim tipinden hazır bir mutfak üretir.
// Kullanıcı sonucu başlangıç olarak alır, sonra istediği gibi değiştirir.
import { KAPAK_K, yeniModul, surguUyarla, UST_HAT, ALT_DERIN } from './moduller.js';
import { TV_INC, IZLEME, tvKotu, ustKotu, panelOtur } from './tvunite.js';
import { bahceKur } from './bahce.js';
import { barKur, kuaforKur, klinikKur, karavanKur, karavanHazirla, karavanToplam } from './isyeri.js';
import { baslikYeri, basucuPrizleri } from './yatakbasi.js';
import { RAY_KOT, MERDIVEN_PAY, kitaplikBoyu, rayKotu, merdivenYeri } from './kitaplik.js';
import { acikDuzen } from './gardirop.js';
import { yukseklikHizala, hizalamayiUygula } from './yerlesim.js';

export const YERLESIMLER = {
  duz: 'Düz (tek duvar)', l: 'L mutfak', u: 'U mutfak', paralel: 'Paralel (karşılıklı)',
  gardirop: 'Gardırop', giyinme: 'Giyinme odası', vestiyer: 'Vestiyer', banyo: 'Banyo', tvunite: 'TV ünitesi', kitaplik: 'Kütüphane', bahce: 'Bahçe mutfağı', calisma: 'Çalışma odası', genc: 'Genç odası', yatakodasi: 'Yatak odası', camasir: 'Çamaşır odası', dukkan: 'Dükkan ve ofis', bar: 'Ev barı', kuafor: 'Kuaför', klinik: 'Klinik', karavan: 'Karavan', bos: 'Boş oda',
};
// Mutfak dışındaki yerleşimlerin düzen seçenekleri (ilki varsayılan)
export const DUZENLER = {
  gardirop: { kapakli: 'Kapaklı', surgu: 'Sürgülü', kose: 'Köşeli (L)' },
  giyinme: { u: 'U (üç duvar)', l: 'L (iki duvar)', karsi: 'Karşılıklı (iki yan duvar)' },
  vestiyer: { dolapli: 'Portmanto (dolap, askılık, oturak)', oturak: 'Oturak ve askılık paneli' },
  banyo: { etajer: 'Etajerli lavabo', canak: 'Tezgah üstü çanak lavabo', cift: 'Çift lavabo', makine: 'Lavabo ve çamaşır makinesi dolabı' },
  calisma: { masa: 'Masa, kitaplık ve yazıcı dolabı', duvar: 'Boydan masa, iki yanda kitaplık' },
  genc: { tek: 'Yatak, masa ve gardırop', iki: 'İki yataklı (kardeş odası)' },
  yatakodasi: { sifonyer: 'Baza, komodinler, aynalı şifonyer ve gardırop', makyaj: 'Baza, komodinler, makyaj masası ve gardırop', panel: 'Duvar panelli baza, komodinler, şifonyer ve gardırop' },
  camasir: { iki: 'Çamaşır ve kurutma makinesi yan yana', tek: 'Tek makine' },
  dukkan: { magaza: 'Mağaza: raf reyonları, orta reyon ve banko', giyim: 'Giyim mağazası: askılı reyonlar, teşhir ve banko', resepsiyon: 'Resepsiyon bankosu ve dosya dolapları', ofis: 'Yönetici odası: masa ve dosya dolapları', toplanti: 'Toplantı odası' },
  bahce: { tam: 'Mangal, evye ve buzdolabı', kucuk: 'Mangal ve servis tezgahı' },
  bar: { duvar: 'Duvar barı: şarap ve içki dolabı', banko: 'Duvar barı ve ortada bar bankosu' },
  kuafor: { salon: 'Aynalı tezgahlar ve malzeme dolabı', karsilama: 'Tezgahlar, malzeme dolabı ve karşılama bankosu' },
  klinik: { muayene: 'Muayene odası: dolap, ilaç dolabı ve masa', karsilama: 'Karşılama bankosu ve dosya dolapları' },
  karavan: { tam: 'Mutfak, üst dolap, gardırop ve yatak altı deposu', mutfak: 'Mutfak ve üst dolap' },
  kitaplik: { merdiven: 'Raylı merdivenli, altı kapaklı', gizli: 'Gizli kapılı, altı kapaklı', kapakli: 'Altı kapaklı, üstü raflı', acik: 'Boydan açık raflı' },
  tvunite: { asma: 'Asma dolap ve çıtalı panel', yerde: 'Yere oturan dolap ve raflar', duvar: 'Duvar ünitesi (boy dolaplar ve üst dolap)', somine: 'Şömineli, düz panelli' },
};
const MUTFAK = new Set(['duz', 'l', 'u', 'paralel']);

const PANEL_RENK = '#8c664d'; // TV arka paneli: ceviz (L031 Açık Ceviz); renk kataloğundan değiştirilir
const KOSE = 900, UST_KOSE = 650; // L köşe dolaplarının kol boyu

// p: odası ayarlanmış boş proje. Modülleri p.moduller'e ekler; kullanıcıya gösterilecek notları döndürür.
// Aksesuarlı kurulan düzenler
export const DONATILIR = new Set(['gardirop', 'vestiyer', 'banyo']);
// Katalogdaki pantolonluk, çekmece ve ayakkabılıklar 100 mm aralıklı genişliklerdedir (iç genişlik 550–620, 650–720, 750–820, 850–920 mm).
// boy mm'lik sırayı gövdeleri bu ölçülere gelecek biçimde böler; dönen: gövde genişlikleri (bölünemiyorsa null)
export function donatiliEnler(boy) {
  const yan = 36, uclar = [850, 750, 650, 550].map(v => [v + yan + 4, v + yan + 66]); // gövdenin en az ve en çok genişliği
  for (let n = Math.ceil(boy / uclar[0][1]); n <= boy / uclar[3][0]; n++) for (let k = 0; k < 3; k++) for (let j = 0; j <= n; j++) { // j gövde bir dar sınıfta
    const en = Array.from({ length: n }, (_, i) => uclar[k + (i >= n - j ? 1 : 0)]), az = en.reduce((t, u) => t + u[0], 0), cok = en.reduce((t, u) => t + u[1], 0);
    if (boy < az || boy > cok) continue;
    const pay = (boy - az) / (cok - az), w = en.map(u => Math.round(u[0] + (u[1] - u[0]) * pay));
    w[n - 1] += boy - w.reduce((t, v) => t + v, 0);
    return w;
  }
  return null;
}
export function mutfakOlustur(sec, p) {
  const { w: W, d: D } = p.oda, W0_ = W, notlar = [];
  const kulp = p.ayar?.kulp || 'cubuk';
  const e = (tip, duvar, x, ek = {}) => {
    const m = { ...yeniModul(tip), duvar, x: Math.round(x), kulp, ...ek };
    p.moduller.push(m);
    return m;
  };
  // a..b arasını yaklaşık 60 cm'lik dolaplarla doldurur
  const doldur = (duvar, a, b, ust) => {
    a = Math.round(a); b = Math.round(b);
    const L = b - a;
    if (L < 150) return;
    const n = Math.max(1, Math.round(L / 600));
    let x = a;
    for (let i = 0; i < n; i++) {
      const w = i === n - 1 ? b - x : Math.round(L / n / 10) * 10;
      const tip = ust ? 'ust_kapak' : i === 0 && w >= 400 ? 'alt_cekmece' : 'alt_kapak';
      const ek = { w, mentese: i % 2 ? 'sag' : 'sol' };
      if (tip !== 'alt_cekmece') ek.kapak = w >= 700 ? 2 : 1;
      e(tip, duvar, x, ek);
      x += w;
    }
  };
  // a..b alt hattına ocağı ortalar, iki yanını doldurur; üstte ua..ub arasına davlumbaz ve üst dolaplar koyar.
  // kule: ayrı fırın kulesi varsa ocak altı çekmeceli, yoksa ankastre fırınlı olur.
  const ocakHatti = (duvar, a, b, ua, ub, kule) => {
    const L = b - a;
    let wO = kule && L >= 2100 ? 900 : 600;
    if (L < wO) { doldur(duvar, a, b, false); doldur(duvar, ua, ub, true); notlar.push('Ocak için yer kalmadı.'); return; }
    let g = L - wO, sol = g >= 500 ? Math.round(g / 2 / 10) * 10 : g, sag = g - sol;
    if (sag > 0 && sag < 150) { sol += sag; sag = 0; }
    if (sol > 0 && sol < 150) { wO += sol; sol = 0; } // dar artığı ocak dolabına kat
    doldur(duvar, a, a + sol, false);
    e(kule ? 'alt_ocak' : 'alt_firin', duvar, a + sol, { w: wO });
    doldur(duvar, a + sol + wO, b, false);
    doldur(duvar, ua, a + sol, true);
    e('davlumbaz', duvar, a + sol, { w: wO });
    doldur(duvar, a + sol + wO, ub, true);
  };
  // Evye grubu: bulaşık makinesi + evye, a'dan başlar; bittiği yeri döndürür
  const evyeGrubu = (duvar, a, son) => {
    let x = a;
    if (son - a >= 2000) { e('alt_bulasik', duvar, x); x += 600; }
    e('alt_evye', duvar, x);
    return x + 800;
  };

  // Dar oda: sığmayan yerleşim yerine sığan daha küçük düzen kurulur ve kullanıcıya bildirilir.
  // U için iki köşe dolabı ile arada ocak (2400 mm) ve yan sıralarda evye/buzdolabı (1700 mm) gerekir;
  // L için köşe dolabı ile evye (1700 mm) ve yan sırada ocak (1500 mm) gerekir.
  if (sec.tip === 'u' && (W < 2400 || D < 1700)) {
    return ['Oda U mutfak için dar; L mutfak kuruldu.', ...mutfakOlustur({ ...sec, tip: 'l' }, p)];
  }
  if (sec.tip === 'l' && (W < 1700 || D < 1500)) {
    return ['Oda L mutfak için dar; düz mutfak kuruldu.', ...mutfakOlustur({ ...sec, tip: 'duz' }, p)];
  }

  switch (sec.tip) {
    case 'duz': {
      // Sıra: buzdolabı, bulaşık makinesi, evye, tezgah, ocak, kalan dolaplar, (fırın kulesi).
      // Buzdolabı evyenin yanında durur ki çalışma üçgeni kısa kalsın.
      const kule = W >= 4500, son = W - (kule ? 600 : 0);
      let x = 0;
      if (son >= 1500) { e('buzdolabi', 'arka', 0); x = 700; } // çok dar duvarda buzdolabına yer kalmaz
      else notlar.push('Buzdolabı için yer kalmadı.');
      if (kule) e('boy_firin', 'arka', son);
      if (son - x >= 2400) { e('alt_bulasik', 'arka', x); x += 600; }
      const evyeW = Math.min(800, son - x);
      const evye = e('alt_evye', 'arka', x, { w: evyeW });
      x += evyeW;
      let wO = kule ? 900 : 600, kalan = son - x - wO;
      const ustBas = Math.min(x, 700); // buzdolabı varsa üst dolaplar onun bittiği yerden başlar
      if (kalan < 0) { doldur('arka', x, son, false); doldur('arka', ustBas, son, true); notlar.push('Ocak için yer kalmadı.'); break; }
      let f = kalan >= 1000 ? 600 : Math.min(kalan, 600); // evye ile ocak arasındaki tezgah
      if (f > 0 && f < 150) { evye.w += f; x += f; f = 0; }
      let sonra = son - (x + f + wO);
      if (sonra > 0 && sonra < 150) { wO += sonra; sonra = 0; }
      doldur('arka', x, x + f, false);
      e(kule ? 'alt_ocak' : 'alt_firin', 'arka', x + f, { w: wO });
      doldur('arka', x + f + wO, son, false);
      doldur('arka', ustBas, x + f, true);
      e('davlumbaz', 'arka', x + f, { w: wO });
      doldur('arka', x + f + wO, son, true);
      break;
    }
    case 'l': {
      // Arka: köşe, evye, bulaşık makinesi, buzdolabı, (fırın kulesi). Sol: köşenin yanında ocak, sonra dolaplar.
      // Üç nokta köşenin çevresinde toplanır; arka duvarın kalanı boş bırakılır (istenirse "Boş yerleri doldur").
      e('alt_lkose', 'arka', 0); e('ust_lkose', 'arka', 0);
      let x = KOSE, ustSon;
      if (W - x >= 800) { e('alt_evye', 'arka', x); x += 800; } else notlar.push('Evye için yer kalmadı.');
      if (W - x >= 1300) { e('alt_bulasik', 'arka', x); x += 600; }
      ustSon = x;
      let kule = false;
      if (W - x >= 700) {
        e('buzdolabi', 'arka', x); x += 700;
        kule = W - x >= 600;
        if (kule) { e('boy_firin', 'arka', x); x += 600; }
      } else notlar.push('Buzdolabı için yer kalmadı.');
      doldur('arka', UST_KOSE, ustSon, true);
      if (W - x >= 600) notlar.push('Arka duvarın kalanı boş bırakıldı; "Boş yerleri doldur" ile tamamlayabilirsiniz.');
      const E = Math.min(D, 3300), wO = kule && E - KOSE >= 1500 ? 900 : 600;
      if (E - KOSE < wO) { notlar.push('Ocak için yer kalmadı.'); doldur('sol', UST_KOSE, E, true); break; }
      e(kule ? 'alt_ocak' : 'alt_firin', 'sol', KOSE, { w: wO });
      e('davlumbaz', 'sol', KOSE, { w: wO });
      doldur('sol', KOSE + wO, E, false);
      doldur('sol', UST_KOSE, KOSE, true);
      doldur('sol', KOSE + wO, E, true);
      break;
    }
    case 'u': {
      e('alt_lkose', 'arka', 0); e('ust_lkose', 'arka', 0);
      e('alt_lkose', 'arka', W - KOSE, { korYon: 'sag' }); e('ust_lkose', 'arka', W - UST_KOSE, { korYon: 'sag' });
      // Arka ortada ocak, solda köşenin yanında evye, sağda köşenin yanında buzdolabı
      const E = Math.min(D, 3500), kule = E - KOSE >= 1900;
      ocakHatti('arka', KOSE, W - KOSE, UST_KOSE, W - UST_KOSE, kule);
      e('alt_evye', 'sol', KOSE);
      let z = KOSE + 800;
      if (E - z >= 600) { e('alt_bulasik', 'sol', z); z += 600; }
      doldur('sol', z, E, false);
      doldur('sol', UST_KOSE, E, true);
      e('buzdolabi', 'sag', KOSE);
      let boySon = KOSE + 700;
      if (kule) { e('boy_firin', 'sag', boySon); boySon += 600; }
      doldur('sag', boySon, E, false);
      doldur('sag', UST_KOSE, KOSE, true);
      doldur('sag', boySon, E, true);
      break;
    }
    case 'gardirop': { // arka duvar boyunca: kapaklı gövdeler, sürgülü dolap ya da köşeden iki duvara dönen L
      const h = Math.min(2400, p.oda.h);
      // a..b arasını yaklaşık 900 mm'lik gövdelerle doldurur: çekmeceli, askılı, raflı… sırayla
      const sira = (duvar, a, b, tipler) => {
        const enler = sec.aksesuar ? donatiliEnler(b - a) : null, n = enler?.length || Math.max(1, Math.round((b - a) / 950), Math.ceil((b - a) / 1200));
        let x = a;
        for (let i = 0; i < n; i++) { const w = enler?.[i] ?? (i === n - 1 ? b - x : Math.round((b - a) / n / 10) * 10); e(w < 550 ? 'gar_raf' : tipler[i % tipler.length], duvar, x, { w, h, mentese: i % 2 ? 'sag' : 'sol' }); x += w; }
      };
      if (sec.duzen === 'surgu') { // 2 m'ye kadar iki, 2,9 m'ye kadar üç kapak; daha geniş duvarda yan yana dolaplar
        const n = Math.max(1, Math.ceil(W / 2900)), bol = Math.round(W / n / 10) * 10;
        for (let i = 0, x = 0; i < n; i++) { const w = i === n - 1 ? W - x : bol; surguUyarla(e(w > (sec.aksesuar ? 1900 : 2000) ? 'gar_surgu3' : 'gar_surgu', 'arka', x, { w, h })); x += w; }
        if (D < 1400) notlar.push('Dolabın önünde geçiş dar kalıyor.');
        break;
      }
      if (sec.duzen === 'kose' && W >= 1500 && D >= 1500) {
        e('gar_lkose', 'arka', 0, { h });
        if (W - 1100 >= 350) sira('arka', 1100, W, ['gar_cekmece', 'gar_aski', 'gar_cift']);
        if (D - 1100 >= 350) sira('sol', 1100, Math.min(D, 4000), ['gar_aski', 'gar_cekmece', 'gar_cift']);
        break;
      }
      if (sec.duzen === 'kose') notlar.push('Oda köşeli gardırop için dar; düz gardırop kuruldu.');
      sira('arka', 0, W, ['gar_cekmece', 'gar_aski', 'gar_ayna', 'gar_cift']);
      break;
    }
    case 'giyinme': { // açık üniteler duvarlarda, köşede kapaksız L ünite; ortada takı adası, puf ve boy aynası
      const h = Math.min(2400, p.oda.h), G = 550, L = 1060, K = 800; // K: ünite ile ada arasındaki geçiş
      const SIRA = ['cekmece', 'uzun', 'ayak', 'cift', 'cekraf', 'uzun']; let s = 0;
      const sira = (duvar, a, b) => {
        const n = Math.max(1, Math.ceil((b - a) / 1000), Math.floor((b - a) / 900)); let x = a;
        for (let i = 0; i < n; i++) { const w = i === n - 1 ? b - x : Math.round((b - a) / n / 10) * 10; const k = w < 500 ? 'raf' : SIRA[s++ % SIRA.length]; e('gar_acik', duvar, x, { w, h, d: G, satirlar: acikDuzen(!i && duzen === 'karsi' && k.startsWith('cek') ? 'ayak' : k, h) }); x += w; }
      };
      let duzen = sec.duzen || 'u';
      if (duzen === 'u' && (W < 2 * L || D < L + 300)) { duzen = 'l'; notlar.push('Üç duvar için oda dar (en az 2120 × 1360 mm); L düzen kuruldu.'); }
      if (duzen === 'karsi' && W < 2 * G + 800) { duzen = 'l'; notlar.push('Karşılıklı düzen için oda dar (iki yan arasında 800 mm geçiş gerekir); L düzen kuruldu.'); }
      const Dz = Math.min(D, 4500), aynaVar = D >= 2600, son = aynaVar ? Dz - 600 : Dz;
      const kose = (x, sag) => { const bos = duzen === 'u' ? W - 2 * L : W - L, w = bos > 0 && bos < 400 ? Math.floor(duzen === 'u' ? (W - 400) / 2 : W - 400) : L; e('gar_lkose', 'arka', sag ? W - w : x, { w, d: L, h, kol: G, acik: 1, ...(sag ? { korYon: 'sag' } : null) }); return w; };
      let x0 = G, x1 = W; // ortadaki boş alan
      if (duzen === 'karsi') {
        sira('sol', 0, Dz); sira('sag', 0, Dz); x1 = W - G; if (W - 2 * G >= 700) e('ves_ayna', 'arka', W / 2 - 250);
      } else {
        const a = kose(0), b = duzen === 'u' ? kose(0, true) : 0;
        if (W - a - b >= 350) sira('arka', a, W - b);
        if (Dz - L >= 350) sira('sol', L, Dz);
        if (duzen === 'u') { x1 = W - G; if (son - L >= 350) sira('sag', L, son); if (aynaVar) e('ves_ayna', 'sag', Dz - 550); }
        else if (D - G >= 1200) e('ves_ayna', 'sag', Math.min(D - 550, G + 900));
      }
      const z0 = duzen === 'karsi' ? 0 : G, bw = x1 - x0, bd = D - z0, A = G + 2 * KAPAK_K; // adanın iki paneliyle derinliği
      const boyuna = bw >= A + 2 * K, enine = duzen === 'l' && bw >= 900 + 2 * K && bd >= A + 2 * K, uz = Math.min(1400, (enine ? bw : bd) - 2 * K);
      let zs = z0 + K;
      if ((boyuna || enine) && uz >= 800) {
        const ada = { w: Math.round(uz / 10) * 10, rot: enine ? 0 : 1 };
        e('gar_ada', 'ada', x0 + (bw - (enine ? ada.w : G)) / 2, { ...ada, z: z0 + K }); zs += enine ? A + 900 : ada.w + 500;
      } else notlar.push('Takı adası için yer kalmadı: çevresinde 800 mm geçiş gerekir.');
      const pw = enine ? 900 : 450, pd = enine ? 450 : 900;
      if (bw >= pw + 2 * K && zs + pd <= D - 700) e('gar_puf', 'ada', x0 + (bw - pw) / 2, { z: zs, rot: enine ? 0 : 1 }); else notlar.push('Oturma pufu için yer kalmadı.');
      break;
    }
    case 'vestiyer': { // giriş duvarı: portmanto ve mont dolabı ya da oturak, askılık paneli ve boy aynası
      const h = Math.min(2200, p.oda.h);
      if (sec.duzen === 'oturak' || W < 1500) {
        const dolap = W >= 1900 ? Math.min(900, W - 1100) : 0, ayna = W - dolap >= 1500 ? 500 : 0;
        const w = Math.min(1400, W - dolap - (ayna ? ayna + 100 : 0));
        if (dolap) e('ves_mont', 'arka', 0, { w: dolap, h });
        e('ves_oturak', 'arka', dolap, { w });
        e('ves_panel', 'arka', dolap, { w });
        if (ayna) e('ves_ayna', 'arka', dolap + w + 50, { w: ayna });
        break;
      }
      const kalan = W - 1500, yan = kalan >= 500 ? Math.min(900, kalan) : 0, w = Math.min(2000, W - yan);
      if (yan) e('ves_mont', 'arka', 0, { w: yan, h });
      e('ves_port', 'arka', yan, { w, h });
      if (W - yan - w >= 600) e('ves_ayna', 'arka', yan + w + 50);
      break;
    }
    case 'tvunite': { // televizyon göz hizasında; ekran boyu dolaba ve izleme uzaklığına göre seçilir
      const H = p.oda.h, on = (v, k = 10) => Math.round(v / k) * k;
      const ekran = (bx, bw, ust, tavan = H) => {
        const uygun = Object.keys(TV_INC).filter(i => TV_INC[i][0] <= bw - 100 && Math.hypot(...TV_INC[i].slice(0, 2)) * IZLEME.uzaklik <= D - 560 && tvKotu(TV_INC[i][1], ust) + TV_INC[i][1] <= tavan - 60 && Number(i) <= 75);
        const [w, h] = TV_INC[uygun.length ? uygun[uygun.length - 1] : 43];
        e('tv', 'arka', bx + (bw - w) / 2, { w, h, y: tvKotu(h, ust) });
      };
      let duzen = sec.duzen || 'asma';
      if (duzen === 'duvar' && W < 2100) { duzen = 'asma'; notlar.push('Duvar ünitesi için duvar dar (en az 2100 mm); asma dolap ve panel kuruldu.'); }
      if (duzen === 'somine' && W < 1600) { duzen = 'asma'; notlar.push('Şömineli dolap için duvar dar (en az 1600 mm); asma dolap ve panel kuruldu.'); }
      if (duzen === 'duvar') { // iki yanda boy dolap ve vitrin, altta çekmeceli dolap, üstte kalkar kapaklı dolap, arada düz panel
        const h = Math.min(2100, on(H - 60)), yan = W >= 3000 ? 500 : 450, w = Math.min(2400, W - 2 * yan), x = on((W - w - 2 * yan) / 2);
        e('tv_vitrin', 'arka', x, { w: yan, h });
        const ust = ustKotu(e('tv_cekmece', 'arka', x + yan, { w }));
        e('tv_panel', 'arka', x + yan, { w, y: ust, h: h - 350 - ust, kapakRenk: PANEL_RENK });
        e('tv_ust', 'arka', x + yan, { w, y: h - 350 });
        e('tv_vitrin', 'arka', x + yan + w, { w: yan, h, mentese: 'sag' });
        ekran(x + yan, w, ust, h - 350);
        break;
      }
      const w = duzen === 'yerde' ? Math.min(2000, W >= 2700 ? W - 1300 : W) : Math.min(2400, W >= 1800 ? W - 400 : W), x = on((W - w) / 2), tip = { asma: 'tv_asma', yerde: 'tv_alt', somine: 'tv_somine' }[duzen];
      const alt = e(tip, 'arka', x, { w }), ust = ustKotu(alt), ph = on(Math.min(1500, H - ust - 200));
      if (duzen === 'somine') for (const i of [0, 2]) alt.satirlar[0].sutunlar[i].w = Math.min(600, Math.max(300, on((w - 900) / 2))); // ortada şömineye yaklaşık 900 mm kalır
      if (duzen === 'asma') e('tv_panel', 'arka', x, { w, y: ust, h: ph, d: 54, panelTip: 'cita', arkaIsik: 1, kapakRenk: PANEL_RENK });
      if (duzen === 'somine') e('tv_panel', 'arka', x, { w, y: ust, h: ph, kapakRenk: PANEL_RENK });
      ekran(x, w, ust);
      if (duzen === 'yerde' && x >= 600) for (const rx of [x - 560, x + w + 20]) for (const y of [1150, 1550]) e('tv_raf', 'arka', rx, { w: 540, y });
      break;
    }
    case 'bar': notlar.push(...barKur(p.oda, sec.duzen || 'duvar', e)); break;
    case 'kuafor': notlar.push(...kuaforKur(p.oda, sec.duzen || 'salon', e)); break;
    case 'klinik': notlar.push(...klinikKur(p.oda, sec.duzen || 'muayene', e)); break;
    case 'karavan': karavanHazirla(p); notlar.push(...karavanKur(p, sec.duzen || 'tam', e), karavanToplam(p)); break;
    case 'bahce': notlar.push(...bahceKur(W, sec.duzen || 'tam', (tip, x, ek) => e(tip, 'arka', x, ek))); break;
    case 'kitaplik': { const W0 = W0_; // duvardan duvara, tavana kadar eşit dolaplar; en üst gözün altındaki sabit raf merdiven rayının hizasındadır
      const d = 320, h = kitaplikBoyu(p.oda.h, d), duzen = sec.duzen || 'merdiven', gizli = duzen === 'gizli' && W0 >= 1000 && D >= d + 900 ? 960 : 0, W = W0 - gizli, n = W < 300 ? 0 : Math.max(1, Math.ceil(W / 840)), g = Math.floor(W / Math.max(1, n));
      if (duzen === 'gizli') { if (gizli) { const gh = h >= 2400 ? 2150 : h; e('sal_gizli', 'arka', W, { w: gizli, h: gh, d, mentese: 'sag', raf: gh > 2200 ? 5 : 4 }); if (gh < h) e('gen_ust', 'arka', W, { w: gizli, h: h - gh, d, y: gh, satirlar: [{ tur: 'acik' }] }); // üstü sabit raf: kanat hafif kalır
        notlar.push('Gizli kapı sağ uca kondu. Geçişin yerini kapı olarak ekleyip gizli kapıyı onun önüne alın.'); if (!n) break; } else notlar.push('Gizli kapı için yer dar (en az 1000 mm duvar ve 1220 mm derinlik gerekir).'); }
      if (W0 < 400 || h < 1500) { notlar.push('Kütüphane için yer dar.'); break; }
      const ust = h - RAY_KOT - 9 >= 250 ? h - RAY_KOT - 9 : h > 2000 ? 300 : 0, dolaplar = [];
      for (let i = 0; i < n; i++) {
        const w = i === n - 1 ? W - g * (n - 1) : g, raf = Math.max(1, Math.round((h - ust - (duzen === 'acik' ? 0 : 700)) / 340) - 1);
        dolaplar.push(e('sal_kitap', 'arka', i * g, { w, h, d, satirlar: [...(duzen === 'acik' ? [] : [{ tur: 'kapak2', raf: 1, h: 700 }]), { tur: 'acik', raf }, ...(ust ? [{ tur: 'acik', h: ust, ...(ust > 520 ? { raf: 1 } : {}) }] : [])] }));
      }
      if (p.oda.h - h > 20) notlar.push(`Dolaplar yerde kurulup kaldırılabilsin diye ${h} mm yüksek; tavanla arasına ${p.oda.h - h} mm kapama konur.`);
      if (duzen !== 'merdiven') break;
      const rk = rayKotu(dolaplar);
      if (!rk || rk + MERDIVEN_PAY + 20 > p.oda.h || W < 1200 || D < d + 650 + 600) { notlar.push('Merdiven için yer dar (en az 1200 mm duvar, 1570 mm derinlik ve 2250 mm tavan gerekir); merdivensiz kuruldu.'); break; }
      const m = e('sal_kitapmer', 'arka', 0); merdivenYeri(p, m, 'arka');
      break;
    }
    case 'calisma': { // arka duvar: masa ve üstünde kitaplık; yer varsa yanlarında boy kitaplık ve yazıcı dolabı
      const H = Math.min(2100, p.oda.h - 50), on10 = v => Math.round(v / 10) * 10, raf = (x, w) => e('gen_ust', 'arka', x, { w, h: H - 750 < 900 ? H - 750 : 900 });
      let duvar = sec.duzen === 'duvar';
      if (duvar && W < 2600) { duvar = false; notlar.push('Boydan düzen için duvar dar (en az 2600 mm); tek kitaplıklı düzen kuruldu.'); }
      if (duvar) {
        const w = Math.min(2400, W - 1600), x = on10((W - w - 1600) / 2);
        e('gen_boy', 'arka', x, { h: H }); e('gen_boy', 'arka', x + 800 + w, { h: H });
        e('gen_masa', 'arka', x + 800, { w, keson: w >= 1700 ? 'iki' : 'sag' });
        if (w > 1500) { raf(x + 800, on10(w / 2)); raf(x + 800 + on10(w / 2), w - on10(w / 2)); } else raf(x + 800, w);
        e('sandalye', 'ada', x + 800 + w / 2 - 225 - (w >= 1700 ? 0 : 225), { z: 660, rot: 2 });
        break;
      }
      const boy = W >= 2600 ? 800 : 0, yaz = W >= 1800 ? 600 : 0, w = Math.max(900, Math.min(1600, W - boy - yaz)), x = on10(Math.max(0, W - boy - yaz - w) / 2);
      if (boy) e('gen_boy', 'arka', x, { h: H });
      e('gen_masa', 'arka', x + boy, { w, keson: yaz ? 'sol' : 'sag' });
      raf(x + boy, w);
      if (yaz) e('gen_yazici', 'arka', x + boy + w);
      e('sandalye', 'ada', x + boy + w / 2 - 225 + (yaz ? 225 : -225), { z: 660, rot: 2 });
      break;
    }
    case 'genc': { // yataklar baş ucu arka duvarda; masa yanında, gardırop duvarın öbür ucunda ya da yan duvarda
      const h = Math.min(2200, p.oda.h), masa = (x, w) => {
        e('gen_masa', 'arka', x, { w, keson: 'sag' }); e('gen_ust', 'arka', x, { w });
        e('sandalye', 'ada', x + (w - 450) / 2 - 225, { z: 660, rot: 2 });
      };
      const derin = D >= 2550, yanda = !derin && W >= 2550 && D >= 2250; // sığ odada yatak başını yan duvara verir, ön tarafta durur
      let iki = sec.duzen === 'iki';
      if (iki && !derin) { iki = false; notlar.push('İki yatak için oda sığ (yan duvar en az 2550 mm); tek yataklı düzen kuruldu.'); }
      if (iki && W < 2300) { iki = false; notlar.push('İki yatak için duvar dar (en az 2300 mm); tek yataklı düzen kuruldu.'); }
      if (derin) e('gen_yatak', 'arka', 0); else if (yanda) e('gen_yatak', 'sol', D - 900); else notlar.push('Yatak odaya sığmadı (90 × 192 cm ve önünde 60 cm geçiş gerekir).');
      if (iki) {
        e('gen_yatak', 'arka', W - 900);
        if (W >= 3200) { const w = Math.min(1600, W - 2100); masa(Math.round((W - w) / 2), w); }
        else { e('gen_komodin', 'arka', Math.round((W - 450) / 2)); notlar.push('İki yatağın arasına masa sığmadı; komodin kondu.'); }
        if (D >= 3250) { const w = Math.min(1200, W - 1000); e('gar_cekmece', 'on', Math.round((W - w) / 2), { w, h }); } // karşı duvarda; yatakla arada geçiş kalır
        else notlar.push('Gardırop için yer kalmadı (yan duvar en az 3250 mm olmalı).');
        break;
      }
      let x = derin ? 900 : 0;
      if (derin && W >= 1350) { e('gen_komodin', 'arka', x); x += 450; }
      const arkada = W - x - 900 >= 1100, gar = arkada ? Math.min(1200, W - x - 1100) : 0, mw = Math.min(1600, W - x - gar - 50);
      if (mw >= 900) masa(x + 50 + (arkada ? Math.max(0, Math.floor((W - x - gar - 50 - mw) / 2)) : 0), mw); else notlar.push('Çalışma masası için yer kalmadı.');
      if (arkada) e('gar_cekmece', 'arka', W - gar, { w: gar, h });
      else if (W >= 2300 && D >= 2300) e('gar_cekmece', 'sag', 1400, { w: Math.min(1200, D - 1400), h });
      else notlar.push('Gardırop için yer kalmadı.');
      break;
    }
    case 'dukkan': { // reyon ve dolaplar arka duvarda; banko ve masalar odanın ortasında, çalışan tarafında oturma ya da durma payı bırakılır
      const H = p.oda.h - 50, magaza = sec.duzen === 'magaza' || sec.duzen === 'giyim', giyimMi = sec.duzen === 'giyim', GW = 800, orta = w => Math.round((W - w) / 2), yok = s => notlar.push(s);
      const sira = (tip, duvar, x, L, h) => { const n = Math.max(1, Math.ceil(L / (giyimMi ? 1000 : 840))), g = Math.floor(L / n / 10) * 10; for (let i = 0; i < n; i++) e(tip(i, n), duvar, x + i * g, { w: g, h }); return n * g; };
      if (magaza) {
        const giyim = sec.duzen === 'giyim', h = Math.min(2200, H), dr = giyim ? 550 : 400, reyon = giyim ? (i, n) => n > 1 && i === n - 1 ? 'duk_teshir' : 'duk_giyim' : () => 'duk_raf', yan = W >= 3600 && D >= 3000;
        sira(reyon, 'arka', yan ? dr + 50 : 0, W - (yan ? dr + 50 : 0), h); // köşe boş kalır: iki sıranın da önü açıktır
        if (yan) sira(giyim ? () => 'duk_giyim' : reyon, 'sol', dr + 50, Math.floor(Math.min(D - dr - 50 - 900, 4000) / 10) * 10, h);
        const sol = yan ? dr + 900 : 900, bw = Math.min(1500, W - 900), bankoZ = D - 900 - 500;
        if (W >= 2000 && bankoZ >= dr + 900) e('duk_banko', 'ada', W - bw, { z: bankoZ, w: bw, rot: 0 }); else { yok('Banko için yer kalmadı (en az 2000 mm genişlik ve ' + (dr + 2300) + ' mm derinlik gerekir).'); break; }
        const n = Math.min(3, Math.floor((W - sol - 900) / GW)), bos = bankoZ - KAPAK_K - dr;
        if (n > 0 && bos >= 700 + 1840) for (let i = 0; i < n; i++) e('duk_gondol', 'ada', sol + (W - sol - 900 - n * GW) / 2 + i * GW, { z: Math.round(dr + (bos - 700) / 2), rot: 0 });
        else if (!giyim) yok('Orta reyon için yer kalmadı; iki yanında 900 mm geçiş gerekir.');
        break;
      }
      const dolapta = W >= 1000 ? Math.min(3200, Math.floor(W / 800) * 800) : 0, h = Math.min(1800, H);
      if (dolapta) for (let i = 0; i < dolapta / 800; i++) e('duk_dosya', 'arka', orta(dolapta) + i * 800, { h, mentese: i % 2 ? 'sag' : 'sol' }); else e('duk_dosya', 'arka', 0, { w: Math.min(800, W), h });
      if (sec.duzen === 'toplanti') {
        const uz = D - 400 - 900 - 700, en = Math.min(1000, W - 1500), boy = Math.min(2400, uz);
        if (en < 700 || boy < 1200) { yok('Toplantı masası için yer kalmadı (en az 2200 × 3200 mm gerekir).'); break; }
        const x = orta(en), z0 = 400 + 900; // masanın boyu odanın derinliği boyunca
        e('duk_toplanti', 'ada', x, { z: z0, w: boy, d: en, rot: 1 });
        const s = Math.max(1, Math.floor(boy / 700));
        for (let i = 0; i < s; i++) for (const yan of [0, 1]) e('sandalye', 'ada', yan ? x + en + 60 : x - 540, { z: Math.round(z0 + boy * (i + 0.5) / s - 225), rot: yan ? 3 : 1 });
        break;
      }
      const res = sec.duzen !== 'ofis', d = res ? 750 : 800, z = 400 + 1000, w = Math.min(1800, W - 700);
      if (w < 1200 || D < z + d + 700) { yok(`${res ? 'Resepsiyon bankosu' : 'Yönetici masası'} için yer kalmadı (en az 1900 × ${z + d + 700} mm gerekir).`); break; }
      const m = e(res ? 'duk_resepsiyon' : 'duk_yonetici', 'ada', orta(w), { z, w, rot: 2, ...(res || w < 1550 ? { keson: 'sag' } : {}) }), tek = m.keson !== 'iki';
      e('sandalye', 'ada', orta(450) + (tek ? 200 : 0), { z: z - 560, rot: 0 });
      if (!res && D >= z + d + 1300) for (const x of [orta(450) - 350, orta(450) + 350]) e('sandalye', 'ada', x, { z: z + d + 150, rot: 2 });
      break;
    }
    case 'yatakodasi': { // baza arka duvarda, iki yanında komodin; gardırop karşıda ya da yan duvarda, şifonyer ya da makyaj masası boş kalan duvarda
      const h = Math.min(2200, p.oda.h), K = 450, masa = sec.duzen === 'makyaj', pw = 1000, parca = masa ? 'gen_makyaj' : 'gen_sifayna', parcaAdi = masa ? 'Makyaj masası' : 'Aynalı şifonyer';
      const en = [1600, 1400].find(v => W >= v + 2 * K) || (W >= 1400 + K ? 1400 : 0);
      if (!en || D < 2620) { notlar.push('Çift kişilik baza odaya sığmadı (en az 1850 × 2620 mm gerekir); yalnızca dolaplar kuruldu.'); e('gar_cekmece', 'arka', 0, { w: Math.min(1200, W), h }); if (W >= 1250 + pw) e(parca, 'arka', 1250); break; }
      const cift = W >= en + 2 * K, grup = en + (cift ? 2 : 1) * K, yanda = W >= grup + 1300, karsi = !yanda && D >= 2020 + 600 + 700; // yer varsa gardırop sol duvarda: çizimde de önü açık görünür
      const parcaArka = W >= grup + (yanda ? 650 : 0) + pw + 100, parcaOn = !parcaArka && yanda && D >= 2020 + 450 + 600;
      const x0 = yanda ? W - grup : karsi ? Math.round((W - grup) / 2) : 0, yok = () => notlar.push(parcaAdi + ' için yer kalmadı.');
      const dolaplar = (duvar, x, L) => { const n = L > 1200 ? 2 : 1, g = Math.floor(L / n); for (let i = 0; i < n; i++) e(i ? 'gar_cift' : 'gar_cekmece', duvar, x + i * g, { w: g, h }); };
      if (cift) e('gen_komodin', 'arka', x0);
      e('gen_cift', 'arka', x0 + (cift ? K : 0), { w: en });
      e('gen_komodin', 'arka', x0 + grup - K);
      if (en < 1600) notlar.push('Duvar 160 cm baza ve iki komodin için dar (en az 2500 mm); 140 cm baza kuruldu.');
      if (!cift) notlar.push('İkinci komodin için yer kalmadı.');
      if (sec.duzen === 'panel') { // döşemeli duvar paneli; yatağın kendi başlığı alçak kalır, komodinlerin üstünde priz
        if (D < 2720) notlar.push('Duvar paneli yatağı 84 mm öne alır; bu odada yer dar, panelsiz kuruldu.');
        else { p.moduller.find(m => m.tip === 'gen_cift').h = 560; const b = e('gen_baslik', 'arka', x0, { w: grup }); baslikYeri(p, b, 'arka'); p.moduller.push(...basucuPrizleri(p, b)); }
      }
      if (yanda) {
        const L = Math.min(2400, D - (parcaArka ? 600 : 0));
        dolaplar('sol', D - L, L);
        if (parcaArka) e(parca, 'arka', 650 + (x0 - 650 - pw) / 2); else if (parcaOn) e(parca, 'on', W - pw - 50); else yok();
      } else if (karsi) {
        const yanyana = W >= 900 + 50 + pw, L = Math.min(2400, yanyana ? W - pw - 50 : W), bas = Math.max(0, Math.round((W - L - (yanyana ? pw + 50 : 0)) / 2));
        dolaplar('on', bas, L);
        if (yanyana) e(parca, 'on', bas + L + 50); else yok();
      } else {
        notlar.push('Gardırop için yer kalmadı (yatağın önünde 3320 mm derinlik ya da yanında 1300 mm genişlik gerekir).');
        if (parcaArka) e(parca, 'arka', grup + 100); else yok();
      }
      if (masa) { const m = p.moduller[p.moduller.length - 1]; if (m.tip === 'gen_makyaj' && m.duvar === 'arka') e('sandalye', 'ada', m.x + pw / 2 - 225, { z: 520, rot: 2 }); }
      break;
    }
    case 'camasir': { // makineler, yanında açılır tezgahın yeri, sepet dolabı; ütü ve temizlik dolabı duvarın öbür ucunda ya da karşıda
      const h = Math.min(2200, p.oda.h), ac = 520, iki = sec.duzen !== 'tek' && W >= 1340 + ac, mw = iki ? 1340 : 710;
      if (W < mw + ac) { notlar.push('Makine dolabı ve yanında açılan tezgah için duvar dar (en az 1230 mm); yalnız temizlik dolabı kondu.'); e('cam_boy', 'arka', 0, { h }); break; }
      if (sec.duzen !== 'tek' && !iki) notlar.push('İki makine için duvar dar (en az 1860 mm); tek makineli dolap kuruldu.');
      let bos = W - mw - ac; const sw = bos >= 1000 ? 1000 : 0; bos -= sw;
      const karsi = D >= 660 + 1350 + 400, us = [];
      if (sw) e('cam_sepet', 'arka', 0); else notlar.push('Çamaşır sepeti dolabı için yer kalmadı.');
      e('cam_makine', 'arka', sw, { w: mw, korYon: 'sag' });
      let sag = W, on = 0;
      for (const [tip, w, ad] of [['cam_boy', 600, 'Temizlik dolabı'], ['cam_utu', 500, 'Ütü dolabı']]) {
        if (bos >= w && (tip !== 'cam_utu' || D >= 1750)) { sag -= w; bos -= w; e(tip, 'arka', sag, { h }); }
        else if (karsi && W >= on + w) { e(tip, 'on', on, { h }); on += w; }
        else notlar.push(ad + ' için yer kalmadı.');
      }
      if (h >= 2150) for (const [x, w] of [[0, sw], [sw, mw]]) { const n = Math.ceil(w / 900); for (let i = 0; i < n; i++) e('cam_ust', 'arka', x + i * w / n, { w: w / n, h: h - 1500, ...(w / n < 600 ? { kapak: 1, mentese: 'sag' } : {}) }); }
      break;
    }
    case 'banyo': { // lavabolu dolap, üstünde aynalı dolap, yanında dar boy dolap
      const makine = sec.duzen === 'makine' && W >= 1500, cift = sec.duzen === 'cift' && W >= 1300, canak = sec.duzen === 'canak' && W >= 1000;
      if (sec.duzen === 'cift' && !cift) notlar.push('Duvar çift lavabo için dar; tek lavabo kuruldu.');
      if (sec.duzen === 'makine' && !makine) notlar.push('Duvar çamaşır makinesi dolabı için dar; yalnızca lavabo dolabı kuruldu.');
      const w = cift ? 1300 : W - (makine ? 700 : 0) >= 1700 || canak ? 1000 : 800, yan = makine ? 700 : 0, boy = !makine && W >= w + 500, boyEn = sec.aksesuar ? 450 : 400; // aksesuarlı düzende çamaşır sepetli dolap
      const x = makine ? Math.max(700, Math.min(720, W - w)) : Math.max(0, Math.round((W - w - (boy ? boyEn + 20 : 0)) / 2 / 10) * 10);
      if (yan) e('ban_camasir', 'arka', 0, { h: Math.min(2200, p.oda.h) });
      e(cift ? 'ban_cift' : canak ? 'ban_canak' : 'ban_kapak', 'arka', x, { w });
      if (canak || cift) e('ban_ayna', 'arka', x, { w }); else e('ust_ayna', 'arka', x, { w });
      if (boy) e(sec.aksesuar ? 'ban_sepet' : 'ban_boy', 'arka', x + w + 20, { w: boyEn, mentese: 'sag' });
      break;
    }
    case 'paralel': {
      if (W < 2060) { // iki sıra arasında 900 mm geçiş kalmıyor: her şey sol duvarda tek sıra
        notlar.push('Oda karşılıklı iki sıra için dar; sol duvarda tek sıra kuruldu.');
        const E = Math.min(D, 4200), buzVar = E >= 1500, son = E - (buzVar ? 700 : 0);
        if (buzVar) e('buzdolabi', 'sol', son); else notlar.push('Buzdolabı için yer kalmadı.');
        let x = 0;
        if (son >= 2600) { e('alt_bulasik', 'sol', 0); x = 600; }
        const ew = Math.min(800, son - x);
        e('alt_evye', 'sol', x, { w: ew });
        x += ew;
        doldur('sol', 0, x, true);
        if (son - x >= 150) ocakHatti('sol', x, son, x, son, false);
        break;
      }
      const E = Math.min(D, 3600), kule = E >= 3300, boyBas = E - 700 - (kule ? 600 : 0);
      const z = evyeGrubu('sol', 0, E);
      doldur('sol', z, E, false);
      doldur('sol', 0, E, true);
      if (kule) e('boy_firin', 'sag', boyBas);
      e('buzdolabi', 'sag', E - 700);
      ocakHatti('sag', 0, boyBas, 0, boyBas, kule);
      if (W < 2400) notlar.push('İki sıra arasında geçiş dar kalıyor; oda genişliği en az 2400 mm olmalı.');
      break;
    }
  }

  // Ada: arka tezgahla arasında 115 cm geçiş bırakır
  if (sec.ada && MUTFAK.has(sec.tip)) {
    const xl = sec.tip === 'duz' ? 600 : sec.tip === 'paralel' ? 1700 : 1600;
    const xr = sec.tip === 'u' || sec.tip === 'paralel' ? W - 1700 : W - 900;
    const aw = xr - xl >= 2000 ? 2000 : xr - xl >= 1400 ? 1400 : 0;
    const z = sec.tip === 'paralel' ? Math.round(D * 0.35) : 1750;
    if (!aw || D < z + ALT_DERIN + 900) notlar.push('Ada için yeterli yer yok; ada eklenmedi.');
    else {
      const x0 = Math.round((xl + xr - aw) / 2 / 10) * 10;
      e('alt_kapak', 'ada', x0, { z, rot: 2, w: 800, kapak: 2 });
      e('alt_cekmece', 'ada', x0 + 800, { z, rot: 2 });
      if (aw === 2000) e('alt_kapak', 'ada', x0 + 1400, { z, rot: 2 });
      if (D >= z + ALT_DERIN + 1300) {
        const n = aw === 2000 ? 3 : 2;
        for (let i = 0; i < n; i++) e('tabure', 'ada', x0 + (aw / n) * (i + 0.5) - 190, { z: z + 650, rot: 0 });
      }
    }
  }
  // Buzdolabının üstü dolapla kapatılır, üst çizgi genel yükseklikte tek hizada biter
  if (MUTFAK.has(sec.tip)) hizalamayiUygula(p, yukseklikHizala(p, yeniModul, Math.min(UST_HAT, p.oda.h)));
  panelOtur(p);
  return notlar;
}
