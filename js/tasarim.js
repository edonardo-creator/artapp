// Modül tasarım tahtası: özel modülün bölmelerini çizerek kurma ve modülün teknik resmi. Arayüz bağlantısı ana.js'tedir.
//   Ağaç işlemleri  böl (üst üste / yan yana), bölmeyi sil, birleştir, ölçü ve özellik ver, sınır sürükle. İşlemler modülün
//                   bölme ağacında (m.satirlar, m.onYuz; bkz. moduller.js ozelYerlesim) yerinde yapılır; tahta bir kopya üzerinde çalışır.
//   Çizimler        tahtadaki ölçülü ön görünüş (bölmeye tıklanır, sınırlar sürüklenir) ve teknik resim: ön görünüş, iç düzen
//                   (kapaksız), yan kesit, üst kesit. Hepsi 3B çizimle aynı parça üreticisinden (parcalar) gelir; ekran kartı gerekmez (SVG).
//   Dönüştürme      hazır dolabı (alt, üst, boy dolap, kiler, gardırop, açık raf, şişelik) aynı düzende özel modüle çevirir.
import { AGACLI, IC_DONANIM, RAF_MALZEME, CEPLI, SURGULER, LAVABOLAR, USTLER, alanlar, TANIM, parcalar, ozelYerlesim, OZEL_TURLER, OZEL_SINIR, BOLMELI, BAZA, T, projeAyarla, donanimAdi, kulpYerleri } from './moduller.js';
import { yerYaz, yerAyna } from './kulpyer.js';
import { aksAdi } from './dolapaksesuar.js';
import { modulKesimi } from './kesim.js';
import { hirdavatListesi } from './maliyet.js';
import { parcaRengi } from './ortak.js';
import { olc, birim, kutuDeger, kutuAdim, birimMetin } from './birim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const YAZI = 'font-family="system-ui,Segoe UI,sans-serif"';
const YAPRAK = ['tur', 'raf', 'camRaf', 'aski', 'adet', 'mentese', 'kulpYer', 'don', 'donAdet', 'aks'];
export const TEK_ON = { kapak1: 'Tek kapak', kapak2: 'Çift kapak', cam1: 'Camlı tek kapak', cam2: 'Camlı çift kapak', ayna1: 'Aynalı tek kapak', ayna2: 'Aynalı çift kapak' }; // bölmeleri örten ön yüzler
export const TEK_ON_MODUL = { ...TEK_ON, ...Object.fromEntries(Object.entries(SURGULER).map(([k, v]) => [k, v[0]])), ...CEPLI }; // sürgü yalnızca modülün bütününde
const listeAnahtari = derin => derin % 2 === 0 ? 'satirlar' : 'sutunlar'; // derin: listenin ağaçtaki derinliği (0: modülün satırları)
const boyAnahtari = derin => derin % 2 === 0 ? 'h' : 'w';
const kopya = o => JSON.parse(JSON.stringify(o));
export const ozelMi = m => !!m && AGACLI.has(m.tip); // bölme ağacı olan modül
export const TAHTA_SINIF = { alt: 'ozel_alt', ust: 'ozel_ust', boy: 'ozel_boy' };

// Ağaçtaki bir bölme. yol '' modülün kendisidir.
// Dönen: { dugum, liste, i, derin, sahip (listeyi tutan bölme ya da modül), sahipYeri ({ liste, i }; sahip modülse null) } ya da null
export function dugumBul(m, yol) {
  if (yol === '' || yol == null) return { dugum: m, liste: null, i: -1, derin: -1, sahip: null, sahipYeri: null };
  if (!Array.isArray(m.satirlar) || !m.satirlar.length) m.satirlar = [{ tur: 'kapak1' }];
  const parca = String(yol).split('.').map(Number);
  let liste = m.satirlar, sahip = m, sahipYeri = null;
  for (let j = 0; j < parca.length; j++) {
    const i = parca[j];
    if (!Array.isArray(liste) || !liste[i] || typeof liste[i] !== 'object') return null;
    if (j === parca.length - 1) return { dugum: liste[i], liste, i, derin: j, sahip, sahipYeri };
    sahipYeri = { liste, i }; sahip = liste[i];
    liste = sahip[listeAnahtari(j + 1)];
  }
  return null;
}
const ustYolu = yol => String(yol).split('.').slice(0, -1).join('.');
const yaprakKopya = d => { const y = {}; for (const a of YAPRAK) if (d[a] != null && d[a] !== false && d[a] !== '') y[a] = d[a]; if (y.aks) y.aks = JSON.parse(JSON.stringify(y.aks)); if (!y.tur) y.tur = 'acik'; return y; };
// Ağaçtaki hücre sayısı (çizimin yaptığı gibi: iki ve daha çok alt bölmesi olan bölme bölünmüş sayılır)
const hamSay = (liste, derin) => liste.reduce((t, s) => {
  const alt = s && s[listeAnahtari(derin + 1)];
  const tekIc = Array.isArray(alt) && alt.length === 1 && Array.isArray(alt[0]?.[listeAnahtari(derin + 2)]) && alt[0][listeAnahtari(derin + 2)].length >= 2; // kapağın arkasında tek sütun, üst üste gözler
  return t + (Array.isArray(alt) && (alt.length >= 2 || tekIc) ? hamSay(alt.slice(0, OZEL_SINIR.cocuk), derin + 1) : 1);
}, 0);
export const hucreSayisi = m => hamSay(Array.isArray(m.satirlar) && m.satirlar.length ? m.satirlar.slice(0, OZEL_SINIR.cocuk) : [{}], 0);

// Bölmeyi n parçaya böler. yon: 'ust' (üst üste; araya ara tabla) | 'yan' (yan yana; araya dikme). Bölme zaten o yönde bir sıradaysa
// sıraya kardeş eklenir (ölçüsü varsa paylaştırılır); değilse bölmenin içinde yeni bir sıra açılır. Dönen: seçilecek bölmenin yolu ya da null.
export function bol(m, yol, yon, n = 2) {
  const b = dugumBul(m, yol);
  if (!b || !b.liste) return null;
  n = Math.max(2, Math.min(OZEL_SINIR.cocuk, Math.round(Number(n)) || 2));
  const yap = yaprakKopya(b.dugum), once = hucreSayisi(m);
  if (once + n - 1 > OZEL_SINIR.hucre) return null;
  if ((yon === 'ust') === (b.derin % 2 === 0)) {
    if (b.liste.length + n - 1 > OZEL_SINIR.cocuk) return null;
    const k = boyAnahtari(b.derin), boy = Number(b.dugum[k]) || 0;
    b.liste.splice(b.i, 1, ...Array.from({ length: n }, (_, j) => ({ ...yap, ...(boy > 0 ? { [k]: Math.round(boy / n) } : {}), ...(j === 0 && b.dugum.levhasiz ? { levhasiz: true } : {}), ...(j && yap.aks ? { aks: undefined } : {}) })));
    return String(yol);
  }
  if (b.derin + 2 > OZEL_SINIR.derin) return null;
  b.dugum[listeAnahtari(b.derin + 1)] = Array.from({ length: n }, (_, j) => ({ ...yap, ...(j && yap.aks ? { aks: undefined } : {}) })); // takılı ürünler ilk bölmede kalır
  return yol + '.0';
}

// Bölmeyi siler: yanındaki bölmeler yerini paylaşır. Sırada tek bölme kalırsa sıra kalkar (kalan bölme sahibinin yerine geçer).
export function sil(m, yol) {
  const b = dugumBul(m, yol);
  if (!b || !b.liste || b.liste.length < 2) return null;
  b.liste.splice(b.i, 1);
  if (b.liste[0]) delete b.liste[0].levhasiz; // ilk bölmenin öncesinde sınır yoktur
  const ust = ustYolu(yol);
  if (b.liste.length > 1) return [ust, Math.max(0, b.i - 1)].filter(v => v !== '').join('.');
  if (!b.sahipYeri) return '0'; // modülde tek satır kalır
  const tek = b.liste[0], torun = tek[listeAnahtari(b.derin + 1)];
  delete b.sahip[listeAnahtari(b.derin)];
  if (Array.isArray(torun) && torun.length >= 2 && b.sahipYeri.liste.length + torun.length - 1 <= OZEL_SINIR.cocuk) {
    // kalan bölmenin kendi bölmeleri sahibin sırasına geçer (aynı yöndedir)
    const levhasiz = b.sahip.levhasiz;
    b.sahipYeri.liste.splice(b.sahipYeri.i, 1, ...torun);
    if (levhasiz) torun[0].levhasiz = true; else delete torun[0].levhasiz;
    return ust;
  }
  for (const a of YAPRAK) delete b.sahip[a];
  delete b.sahip.onYuz;
  Object.assign(b.sahip, yaprakKopya(tek));
  return ust;
}

// Bölmenin bulunduğu sırayı tek bölme yapar (sahibi, bu bölmenin ön yüzü ve iç düzeniyle bölünmemiş bölme olur)
export function birlestir(m, yol) {
  const b = dugumBul(m, yol);
  if (!b || !b.liste || b.liste.length < 2) return null;
  const yap = yaprakKopya(b.dugum);
  if (!b.sahipYeri) { m.satirlar = [yap]; return '0'; }
  delete b.sahip[listeAnahtari(b.derin)];
  delete b.sahip.onYuz;
  for (const a of YAPRAK) delete b.sahip[a];
  Object.assign(b.sahip, yap);
  return ustYolu(yol);
}

// Bölmenin ölçüsü (satırda yükseklik, sütunda genişlik; bölücü levhaların ortasından). 0 ya da boş: kalan yeri paylaşır.
export function boyVer(m, yol, deger) {
  const b = dugumBul(m, yol);
  if (!b || !b.liste) return false;
  const k = boyAnahtari(b.derin), v = Math.round(Number(deger));
  if (v > 0) b.dugum[k] = Math.max(60, Math.min(5000, v)); else delete b.dugum[k];
  return true;
}

// Bölmenin özelliği: tur, raf, adet, aski, mentese, levhasiz (öncesindeki sınırda levha yok), onYuz (bölünmüş bölmeyi ya da modülü örten kapak)
export function ozellikVer(m, yol, alan, deger) {
  const b = dugumBul(m, yol);
  if (!b) return false;
  const d = b.dugum, sil_ = a => { delete d[a]; return true; };
  switch (alan) {
    case 'tur': if (!OZEL_TURLER[deger]) return false; d.tur = deger; return true;
    case 'raf': { const v = Math.max(0, Math.min(8, Math.round(Number(deger) || 0))); return v ? (d.raf = v, true) : sil_('raf'); }
    case 'camRaf': d.camRaf = Number(deger) ? 1 : 0; return true;
    case 'adet': d.adet = Math.max(1, Math.min(5, Math.round(Number(deger) || 1))); return true;
    case 'aski': return deger ? (d.aski = true, true) : sil_('aski');
    case 'mentese': return deger === 'sol' || deger === 'sag' ? (d.mentese = deger, true) : sil_('mentese');
    case 'levhasiz': if (!b.liste || b.i < 1) return false; return deger ? (d.levhasiz = true, true) : sil_('levhasiz');
    case 'don': if (!IC_DONANIM[deger]) { delete d.donAdet; return sil_('don'); } d.don = deger; delete d.raf; delete d.aks; if (['cekaski', 'asansor', 'kanca', 'makine', 'utu', 'somine', 'firin', 'mikro', 'kahve', 'tepsi'].includes(deger)) delete d.aski; return true; // donanım rafın ve borunun yerini alır
    case 'donAdet': d.donAdet = Math.max(1, Math.min(6, Math.round(Number(deger) || 1))); return true;
    case 'onYuz': return (yol === '' || yol == null ? TEK_ON_MODUL : TEK_ON)[deger] ? (d.onYuz = deger, true) : sil_('onYuz');
  }
  return false;
}

// Sınır sürükleme: yol, sınırdan sonra gelen bölmenin yolu; konum modülün ön yüzünde (satırlarda yerden, sütunlarda soldan, mm).
// Sınırın iki yanındaki bölmenin ölçüsü yazılır; öbür bölmeler değişmez. Her bölmede en az 80 mm kalır.
export function sinirSurukle(m, yol, konum) {
  const parca = String(yol).split('.').map(Number), i = parca.at(-1);
  if (!(i > 0)) return false;
  const onceki = [...parca.slice(0, -1), i - 1].join('.'), L = ozelYerlesim(m), a = L.bolgeler[onceki], b = L.bolgeler[yol];
  if (!a || !b) return false;
  const dik = (parca.length - 1) % 2 === 0, a0 = dik ? a.y0 : a.x0, b1 = dik ? b.y1 : b.x1;
  if (b1 - a0 < 160) return false;
  const p = Math.round(Math.max(a0 + 80, Math.min(b1 - 80, Number(konum))));
  const A = dugumBul(m, onceki), B = dugumBul(m, yol), k = dik ? 'h' : 'w';
  A.dugum[k] = Math.round(p - a0); B.dugum[k] = Math.round(b1 - p);
  return true;
}

// Hazır dolabı özel modüle çevirme ------------------------------------------------------------------------------------------------
export const CEVRILEN = new Set(['alt_kapak', 'alt_cekmece', 'alt_sise', 'ust_kapak', 'ust_tepe', 'ust_buzustu', 'ust_cam', 'ust_acik', 'boy_kiler', 'boy_gardirop', 'boy_firin']);
export const cevrilirMi = m => ozelMi(m) || (!!m && CEVRILEN.has(m.tip));
// Dönen: { modul, notlar } (modül tahtada açılacak kopya; notlar çeviride kaybolan özellikler) ya da çevrilemezse null.
// Raflar her bölmeye ayrı konur (hazır dolapta dikmeli gövdenin rafı boydan boyadır); kilerde raflar iki kapağın arkasına bölüşülür.
export function ozeleCevir(m) {
  if (ozelMi(m)) return { modul: { ...kopya(m), ozelSurum: 2 }, notlar: [] };
  if (!m || !CEVRILEN.has(m.tip)) return null;
  const sinif = TANIM[m.tip].sinif, notlar = [];
  const raf = Math.max(0, Math.min(8, Number(m.raf) || 0)), b = BOLMELI.has(m.tip) ? Math.max(0, Math.min(3, Number(m.bolme) || 0)) : 0;
  const cam = m.tip === 'ust_cam', acik = m.tip === 'ust_acik' || (m.tip === 'alt_sise' && !m.siseTip);
  const kapakTur = n => (cam ? 'cam' : 'kapak') + (n === 2 ? 2 : 1);
  const genel = acik ? 'acik' : kapakTur(Number(m.kapak) === 2 ? 2 : 1);
  const rafli = (o, r) => (r && o.tur !== 'cekmece' ? { ...o, raf: r } : o);
  // bölmeli dolabın i. bölmesi; cekmeceOlur: hazır dolapta çekmece yalnızca alt sırada (kulbu üstte olan) olur
  const bolme = (i, r, cekmeceOlur = true) => {
    const ic = b ? m.bolmeIc?.[i] : null;
    if (ic === 'acik') return rafli({ tur: 'acik' }, r);
    if (ic === 'cekmece') return cekmeceOlur ? { tur: 'cekmece', adet: 3 } : rafli({ tur: kapakTur(1) }, r);
    if (ic === 'kapak1' || ic === 'kapak2') return rafli({ tur: kapakTur(ic === 'kapak2' ? 2 : 1) }, r);
    return rafli({ tur: genel }, r);
  };
  if (m.tip === 'boy_firin') { // kule: cihazlar da birer bölme olur; modül bölmeleri düzenlenebilen fırın dolabına döner
    const cift = m.kule === 'cift', tek = m.kule === 'firin', { kule, ...kalan } = kopya(m);
    const modul = { ...kalan, tip: 'boy_firmik', ozelSurum: 2, satirlar: [{ tur: 'cekmece', adet: 1, h: cift ? 420 : 620 }, { tur: 'acik', don: 'firin', h: 595 }, ...(tek ? [] : [cift ? { tur: 'acik', don: 'firin', h: 595 } : { tur: 'acik', don: 'mikro', h: 390 }]), { tur: 'kapak1', raf: tek ? 2 : 1 }] };
    kulpTekTasi(m, modul);
    return { modul, notlar };
  }
  if (m.tip === 'alt_sise' && m.siseTip === 'cek') notlar.push('Çekmeli şişelik özel modüle taşınmadı; bölmeye iç donanım olarak yeniden takılabilir.');
  if (m.kalkar) notlar.push('Yukarı açılan kapak özel modülde yana açılır.');
  if (donanimAdi(m)) notlar.push(`İç donanım (${donanimAdi(m)}) özel modüle taşınmadı.`);
  let satirlar, onYuz = null;
  switch (m.tip) {
    case 'alt_cekmece': satirlar = [{ tur: 'cekmece', adet: Math.max(1, Math.min(5, Number(m.cekmece) || 3)) }]; break;
    case 'boy_kiler': { // iki kapak üst üste; raflardan biri kapakların birleştiği yerde sabit ara tabla olur, kalanlar eşit aralıkla dağılır
      const altH = Math.round((m.h - (m.y === 0 ? BAZA : 0)) * 0.6), rA = raf ? Math.round((raf + 1) * 0.6) - 1 : 0, rU = raf ? raf - 1 - rA : 0;
      const sira = i => [{ ...bolme(i, rA), h: altH }, { ...bolme(i, rU, false), ...(raf ? {} : { levhasiz: true }) }];
      if (raf) notlar.push('Kapakların birleştiği yere, raflardan birinin yerine sabit ara tabla konur.');
      satirlar = b ? [{ tur: genel, sutunlar: Array.from({ length: b + 1 }, (_, i) => ({ tur: genel, satirlar: sira(i) })) }] : sira(0);
      break;
    }
    case 'boy_gardirop': { // kapak boydan boya; içeride üstte şapkalık (sabit raf), altında askı borusu
      const ic = () => [rafli({ tur: 'acik', aski: true }, raf), { tur: 'acik', h: Math.round(380 - T / 2) }];
      if (b) satirlar = [{ tur: genel, sutunlar: Array.from({ length: b + 1 }, (_, i) => { const o = bolme(i, 0, false); return o.tur === 'acik' ? { tur: 'acik', satirlar: ic() } : { tur: o.tur, onYuz: o.tur, satirlar: ic() }; }) }];
      else { satirlar = ic(); onYuz = genel; }
      if (raf) notlar.push('Raflar askılı bölmeye konur.');
      break;
    }
    default: // tek gövde; bölmeliyse yan yana
      satirlar = [b ? { tur: genel, sutunlar: Array.from({ length: b + 1 }, (_, i) => bolme(i, raf, sinif !== 'ust')) } : bolme(0, raf, sinif !== 'ust')];
  }
  const { kapak, cekmece, raf: _r, bolme: _b, bolmeIc, donanim, kalkar, ...kalan } = kopya(m);
  const modul = { ...kalan, tip: TAHTA_SINIF[sinif], satirlar, ozelSurum: 2 };
  if (onYuz) modul.onYuz = onYuz;
  kulpTekTasi(m, modul);
  return { modul, notlar };
}

// Tek tek verilmiş kulp yerlerini bir modülden öbürüne taşır: hazır dolap özel modüle çevrilirken (kapaklar bölmelere dağılır) ve ayna kopyada
// (kapakların sırası ters döner). Her yer, aynı türde ve aynı konumdaki kapağa yazılır; modülün bütününe verilmiş yerler olduğu gibi kalır.
export function kulpTekTasi(kaynak, hedef, ayna = false) {
  const tekler = kulpYerleri(kaynak).filter(e => e.kaynak === 'tek');
  if (ayna) kulpYerAyna(hedef);
  if (ayna && hedef.gola?.dikey) hedef.gola = { ...hedef.gola, dikey: hedef.gola.dikey.replace(/sol|sag/, y => y === 'sol' ? 'sag' : 'sol') }; // dikey gola profili öbür yana geçer
  if (!tekler.length) return;
  const temizle = l => { for (const s of l || []) { if (s.kulpYer?.tek) { const { tek, ...k } = s.kulpYer; if (Object.keys(k).length) s.kulpYer = k; else delete s.kulpYer; } temizle(s.satirlar); temizle(s.sutunlar); } };
  temizle([hedef]);
  const orta = e => [(e.panel.X0 + e.panel.X1) / 2, (e.panel.Y0 + e.panel.Y1) / 2], yerler = kulpYerleri(hedef);
  for (const t of tekler) {
    const [x, y] = orta(t), ax = ayna && !t.bakis ? kaynak.w - x : x;
    const e = yerler.filter(o => o.tur === t.tur && !!o.bakis === !!t.bakis).map(o => [o, Math.hypot(orta(o)[0] - ax, orta(o)[1] - y)]).sort((a, b) => a[1] - b[1])[0]?.[0];
    if (e) yerYaz(e.yol === '' ? hedef : dugumBul(hedef, e.yol).dugum, 'tek.' + e.anahtar, ayna ? yerAyna(t.ayar) : t.ayar);
  }
}
export function kulpYerAyna(o) {
  const k = o.kulpYer;
  if (k) o.kulpYer = { ...Object.fromEntries(Object.entries(k).filter(([a]) => a !== 'tek').map(([a, y]) => [a, yerAyna(y)])), ...(k.tek ? { tek: Object.fromEntries(Object.entries(k.tek).map(([a, y]) => [a, yerAyna(y)])) } : null) };
  for (const s of [...(o.satirlar || []), ...(o.sutunlar || [])]) kulpYerAyna(s);
}

// Çizim yardımcıları -----------------------------------------------------------------------------------------------------------
const olcuYazi = (S, oran = 0.027) => Math.max(22, Math.min(130, S * oran)); // ölçü yazısının boyu (mm cinsinden, çizimle birlikte ölçeklenir)
const n1 = v => Math.round(v * 10) / 10;
// Yatay ölçü zinciri: kenarlar kağıt x'leri; yazı çizginin üstünde ya da altında
function olcuYatay(kenarlar, y, fs, ustte = true) {
  const k = [...new Set(kenarlar.map(v => Math.round(v)))].sort((a, b) => a - b);
  if (k.length < 2) return '';
  const t = fs * 0.3;
  let s = `<line x1="${k[0]}" y1="${n1(y)}" x2="${k.at(-1)}" y2="${n1(y)}"/>`;
  for (const x of k) s += `<line x1="${n1(x - t)}" y1="${n1(y + t)}" x2="${n1(x + t)}" y2="${n1(y - t)}"/><line x1="${x}" y1="${n1(y - 1.6 * t)}" x2="${x}" y2="${n1(y + 1.6 * t)}"/>`;
  for (let i = 1; i < k.length; i++) {
    const u = k[i] - k[i - 1];
    if (u < 1) continue;
    const dar = u < fs * 2.3;
    if (u < fs * 0.3) continue; // büyük dolapta levha kalınlığı (18 mm) yazılmaz; yazılar üst üste binerdi
    s += `<text x="${(k[i] + k[i - 1]) / 2}" y="${n1(ustte ? y - fs * 0.35 : y + fs * 1.1)}" font-size="${n1(dar ? fs * 0.7 : fs)}" stroke="none">${olc(u)}</text>`;
  }
  return `<g stroke="#5b6773" stroke-width="${n1(fs * 0.06)}" fill="#1b2530" text-anchor="middle">${s}</g>`;
}
// Düşey ölçü zinciri: kenarlar kağıt y'leri; yazı çizginin solunda ya da sağında, dik okunur
function olcuDusey(kenarlar, x, fs, solda = true) {
  const k = [...new Set(kenarlar.map(v => Math.round(v)))].sort((a, b) => a - b);
  if (k.length < 2) return '';
  const t = fs * 0.3;
  let s = `<line x1="${n1(x)}" y1="${k[0]}" x2="${n1(x)}" y2="${k.at(-1)}"/>`;
  for (const y of k) s += `<line x1="${n1(x - t)}" y1="${n1(y + t)}" x2="${n1(x + t)}" y2="${n1(y - t)}"/><line x1="${n1(x - 1.6 * t)}" y1="${y}" x2="${n1(x + 1.6 * t)}" y2="${y}"/>`;
  for (let i = 1; i < k.length; i++) {
    const u = k[i] - k[i - 1];
    if (u < 1) continue;
    if (u < fs * 0.3) continue;
    const dar = u < fs * 2.3, tx = n1(solda ? x - fs * 0.35 : x + fs * 1.1), ty = (k[i] + k[i - 1]) / 2;
    s += `<text x="${tx}" y="${ty}" transform="rotate(-90 ${tx} ${ty})" font-size="${n1(dar ? fs * 0.7 : fs)}" stroke="none">${olc(u)}</text>`;
  }
  return `<g stroke="#5b6773" stroke-width="${n1(fs * 0.06)}" fill="#1b2530" text-anchor="middle">${s}</g>`;
}
// Teknik resimde parçanın dolgu rengi (malzemeye göre; baskıda okunur)
const TR_RENK = { govde: '#efe9dd', kapak: '#ffffff', baza: '#a3a9b0', cam: '#cfe4ea', ayna: '#dbe7ea', kulp: '#4f5761', inox: '#b5bbc1', seramik: '#f4f6f7', kumas: '#d9d2c3', isik: '#fff3c4', alev: '#f6c58f', koyu: '#3a3d42', siyah: '#2e3135' };
const trRenk = q => TR_RENK[q.mat] || '#e7e3da';
const kutuMu = q => !q.sekil && [q.x, q.y, q.z, q.sx, q.sy, q.sz].every(Number.isFinite) && q.sx > 0 && q.sy > 0 && q.sz > 0;
const dik = (x, y, w, h, dolgu, cizgi, kalin, ek = '') => `<rect x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}" fill="${dolgu}" stroke="${cizgi}" stroke-width="${kalin}"${ek}/>`;
const ON_AD = { acik: 'Açık', kapak1: 'Tek kapak', kapak2: 'Çift kapak', cam1: 'Camlı tek', cam2: 'Camlı çift', cam: 'Camlı', cekmece: 'Çekmece', ayna1: 'Aynalı tek', ayna2: 'Aynalı çift', devrik: 'Devrik kapak', duser: 'Düşer kapak', kalkar: 'Kalkar kapak' };
const donAdi = o => !o.don ? (!o.aks ? '' : o.aks.length > 1 ? `${o.aks.length} aksesuar` : aksAdi(o.aks[0])) : o.don === 'cekmece' ? `${o.donAdet} iç çekmece` : IC_DONANIM[o.don].replace(/ \(.*/, '').toLocaleLowerCase('tr');
// Hücrenin kısa tanımı (tahtada ve iç düzen görünüşünde)
export function hucreAdi(o) {
  if (o.ortulu) return ['İç bölme', donAdi(o), o.raf ? `${o.raf} raf` : '', o.aski ? 'askı' : ''].filter(Boolean).join(' · ');
  if (o.tur === 'cekmece') return o.adet > 1 ? `${o.adet} çekmece` : 'Çekmece';
  if (o.tur === 'devrik') return `${o.adet} devrik kapak`;
  return [ON_AD[o.tur] || o.tur, donAdi(o), o.raf ? `${o.raf} raf` : '', o.aski ? 'askı' : ''].filter(Boolean).join(' · ');
}
// Ön yüzden görünüş: parçalar arkadan öne doğru çizilir. renk: parça → dolgu; kapaksiz: kapak, çekmece önü ve kulplar çizilmez
function onParcalar(m, ps, renk, kalin, kapaksiz = false) {
  const H = m.h;
  return ps.filter(q => kutuMu(q) && q.mat !== 'tezgah' && !(kapaksiz && (q.tur === 'kapak' || q.tur === 'kulp')))
    .sort((a, b) => (a.z + a.sz) - (b.z + b.sz))
    .map(q => dik(q.x, H - q.y - q.sy, q.sx, q.sy, renk(q), q.mat === 'kulp' ? 'none' : '#33404d', kalin, q.mat === 'cam' ? ' fill-opacity="0.75"' : '')).join('');
}
const svgAc = (x0, y0, w, h, ek = '') => `<svg viewBox="${n1(x0)} ${n1(y0)} ${n1(w)} ${n1(h)}" xmlns="http://www.w3.org/2000/svg" ${YAZI}${ek}>`;

// Tahtadaki ön görünüş: gerçek renkleriyle parçalar, üstünde tıklanan bölmeler ve sürüklenen sınırlar, ölçü zincirleri.
// secili: seçili bölmenin yolu ('' modülün tamamı); r: projenin renkleri (p.renk)
// kulp: kulp yeri menüsünde seçili ön yüz (yol|anahtar)
export function tahtaSvg(m, secili = '', r = {}, kulp = '') {
  const L = ozelYerlesim(m), ky = [], ps = parcalar(m, ky), H = m.h, S = Math.max(m.w, m.h), fs = olcuYazi(S, 0.034), pad = fs * 5.2, kalin = n1(Math.max(1, S / 700));
  let s = svgAc(-pad, -pad, m.w + 2 * pad, H + 2 * pad, ' class="th-svg"');
  s += onParcalar(m, ps, q => q.gola && q.renk ? q.renk : q.mat === 'cam' ? '#bcd3dc' : q.mat === 'inox' ? '#b9bec4' : q.mat === 'siyah' || q.mat === 'koyu' ? '#3a3d42' : q.mat === 'kulp' ? (r.kulp || '#8a8f96') : parcaRengi(q, m, r) || '#aab2ba', kalin);
  // seçili bölünmüş bölme (ya da modül): kesik çerçeve
  const bs = secili != null && L.bolgeler[secili] && !L.hucreler.some(h => h.yol === secili) ? L.bolgeler[secili] : null;
  const kulpKutu = ky.map(({ kulp: { cx, cy, L: b, dikey, nokta } }) => { const w = (dikey || nokta ? 24 : b) / 2 + 8, h = (dikey && !nokta ? b : 24) / 2 + 8; return [cx - w, H - cy - h, cx + w, H - cy + h]; });
  for (const o of L.hucreler) {
    const x = o.x0, y = H - o.y1, w = o.x1 - o.x0, h = o.y1 - o.y0;
    s += `<rect class="th-hucre${o.yol === secili ? ' secili' : ''}${o.ortulu ? ' ortulu' : ''}" data-yol="${o.yol}" x="${n1(x)}" y="${n1(y)}" width="${n1(w)}" height="${n1(h)}"><title>${kac(hucreAdi(o))} · ${Math.round(w)} × ${Math.round(h)} mm</title></rect>`;
    const yz = Math.min(fs * 1.05, w / Math.max(6.2, hucreAdi(o).length * 0.56 + 1), h / 3.2);
    if (yz >= fs * 0.42) {
      const cx = n1(x + w / 2), en = Math.min(w * 0.96, Math.max(hucreAdi(o).length * 0.56, 5.2) * yz + yz * 0.8); // yazının altındaki açık plaka: koyu kapakta da okunur
      // kulp yazının altında kalmasın: ortada kulp varsa yazı boş yere (aşağıya, yukarıya) kayar
      const orta = y + h / 2, cakisan = c => kulpKutu.filter(([a, b, c2, d]) => a < x + w / 2 + en / 2 && c2 > x + w / 2 - en / 2 && b < c + yz * 1.4 && d > c - yz * 1.3).length;
      const cy = n1([orta, y + h * 0.72, y + h * 0.28, y + h - yz * 1.8, y + yz * 1.8].filter(c => c - yz * 1.3 >= y && c + yz * 1.4 <= y + h).find(c => !cakisan(c)) ?? orta);
      s += `<rect class="th-plaka" x="${n1(x + w / 2 - en / 2)}" y="${n1(cy - yz * 1.3)}" width="${n1(en)}" height="${n1(yz * 2.7)}" rx="${n1(yz * 0.35)}"/>`
        + `<text class="th-etiket" x="${cx}" y="${n1(cy - yz * 0.25)}" font-size="${n1(yz)}" text-anchor="middle">${kac(hucreAdi(o))}</text>`
        + `<text class="th-etiket ince" x="${cx}" y="${n1(cy + yz * 1.05)}" font-size="${n1(yz * 0.85)}" text-anchor="middle">${Math.round(w)} × ${Math.round(h)}</text>`;
    }
  }
  if (bs) s += `<rect class="th-bolge" x="${n1(bs.x0)}" y="${n1(H - bs.y1)}" width="${n1(bs.x1 - bs.x0)}" height="${n1(bs.y1 - bs.y0)}"/>`;
  const tut = Math.max(fs * 0.9, S / 60); // sınırın tutma payı
  for (const o of L.bolucular) {
    s += o.bolucu === 'yatay'
      ? `<rect class="th-sinir y${o.levha ? '' : ' levhasiz'}" data-sinir="${o.yol}" x="${n1(o.x0)}" y="${n1(H - o.y - tut / 2)}" width="${n1(o.x1 - o.x0)}" height="${n1(tut)}"><title>Sürükleyin: bölme yüksekliği</title></rect>`
      : `<rect class="th-sinir d${o.levha ? '' : ' levhasiz'}" data-sinir="${o.yol}" x="${n1(o.x - tut / 2)}" y="${n1(H - o.y1)}" width="${n1(tut)}" height="${n1(o.y1 - o.y0)}"><title>Sürükleyin: bölme genişliği</title></rect>`;
  }
  for (const e of ky) { // kulp: tutup sürüklenir (kulp yeri)
    const { cx, cy, L: boy, dikey, nokta } = e.kulp, pay = Math.max(tut, 26), w = (dikey || nokta ? 24 : boy) + pay, h = (dikey && !nokta ? boy : 24) + pay, id = e.yol + '|' + e.anahtar;
    s += `<rect class="th-kulp${id === kulp ? ' secili' : ''}" data-th-kulp="${id}" data-kulp-yol="${e.yol}" x="${n1(cx - w / 2)}" y="${n1(H - cy - h / 2)}" width="${n1(w)}" height="${n1(h)}" rx="${n1(pay / 3)}"><title>Kulp: sürükleyerek yerini değiştirin</title></rect>`;
  }
  const xs = [0, m.w, ...L.hucreler.flatMap(o => [o.x0, o.x1])], ys = [0, H, L.taban, ...L.hucreler.flatMap(o => [o.y0, o.y1])].map(v => H - v);
  s += olcuYatay(xs, -fs * 1.6, fs) + olcuYatay([0, m.w], H + fs * 2.2, fs, false) + olcuDusey(ys, -fs * 1.6, fs) + olcuDusey([0, H], m.w + fs * 2.2, fs, false);
  return s + '</svg>';
}

// Teknik resmin dört görünüşü: { on, ic, yan, ust } (SVG). Yan kesit en geniş bölmenin ortasından, üst kesit en yüksek bölmenin
// ortasından geçer (kesit düzlemi bir levhaya denk gelmez). Kesilen parçalar koyu çizgili, kesitin arkasında kalanlar ince çizilir.
// oran: ölçü yazısının çizime oranı (küçük önizlemede yazı daha iri)
export function teknikGorunusler(m, oran = 0.036) {
  const L = ozelMi(m) ? ozelYerlesim(m) : null, ps = parcalar(m).filter(kutuMu).filter(q => q.mat !== 'tezgah'), H = m.h;
  const S = Math.max(m.w, m.h, m.d), fs = olcuYazi(S, oran), pad = fs * 4, kalin = n1(Math.max(1, S / 650)), ince = n1(kalin * 0.5);
  const onDerin = Math.max(m.d, ...ps.map(q => q.z + q.sz)); // kapak ve kulp dahil derinlik (çizimin kapladığı yer)
  const onYuz = Math.max(m.d, ...ps.filter(q => q.tur === 'kapak' && q.mat !== 'kulp').map(q => q.z + q.sz)); // ölçülen derinlik: kapağın ön yüzüne kadar
  const hucreler = L ? L.hucreler : [];
  const genis = [...hucreler].sort((a, b) => (b.x1 - b.x0) - (a.x1 - a.x0))[0], yuksek = [...hucreler].sort((a, b) => (b.y1 - b.y0) - (a.y1 - a.y0))[0];
  const kx = genis ? (genis.x0 + genis.x1) / 2 + 1 : m.w / 2 + 1, ky = yuksek ? (yuksek.ic.y0 + yuksek.ic.y1) / 2 + 1 : H / 2 + 1;
  const xs = [0, m.w, ...hucreler.flatMap(o => [o.x0, o.x1])], ys = [0, H, L?.taban || 0, ...hucreler.flatMap(o => [o.y0, o.y1])].map(v => H - v);

  // Ön görünüş (bitmiş)
  let on = svgAc(-pad, -pad, m.w + 2 * pad, H + 2 * pad) + onParcalar(m, ps, trRenk, kalin);
  on += olcuYatay(xs, -fs * 1.6, fs) + olcuYatay([0, m.w], H + fs * 2.2, fs, false) + olcuDusey(ys, -fs * 1.6, fs) + olcuDusey([0, H], m.w + fs * 2.2, fs, false) + '</svg>';

  // İç düzen: kapaksız ön görünüş; her bölmede levhaların arasındaki net ölçü
  let ic = svgAc(-pad, -pad, m.w + 2 * pad, H + 2 * pad) + onParcalar(m, ps, trRenk, kalin, true);
  for (const o of hucreler) {
    const w = o.ic.x1 - o.ic.x0, h = o.ic.y1 - o.ic.y0, ad = hucreAdi({ ...o, ortulu: false }), olcu = `iç ${Math.round(w)} × ${Math.round(h)}`;
    const en = Math.max(olcu.length * 0.54, ad.length * 0.44) + 0.7, yz = Math.min(fs, w / en, h / 3); // en: yazının genişliği (yazı boyu cinsinden)
    if (yz < fs * 0.35 || w <= 0 || h <= 0) continue;
    const cx = n1((o.ic.x0 + o.ic.x1) / 2), cy = n1(H - (o.ic.y0 + o.ic.y1) / 2);
    ic += `<rect x="${n1(cx - en * yz / 2)}" y="${n1(cy - yz * 1.25)}" width="${n1(en * yz)}" height="${n1(yz * 2.5)}" rx="${n1(yz * 0.3)}" fill="#fff" fill-opacity="0.9"/>`
      + `<text x="${cx}" y="${n1(cy - yz * 0.2)}" font-size="${n1(yz)}" text-anchor="middle" fill="#1b2530">${olcu}</text>`
      + `<text x="${cx}" y="${n1(cy + yz * 1.05)}" font-size="${n1(yz * 0.8)}" text-anchor="middle" fill="#4d5966">${kac(ad)}</text>`;
  }
  ic += olcuYatay([0, m.w], H + fs * 2.2, fs, false) + olcuDusey([0, H], m.w + fs * 2.2, fs, false) + '</svg>';

  // Yan kesit (soldan bakış: arka solda, ön sağda)
  const kesY = ps.filter(q => q.x <= kx && q.x + q.sx >= kx), arkaY = ps.filter(q => q.x > kx);
  let yan = svgAc(-pad, -pad, onDerin + 2 * pad, H + 2 * pad);
  yan += arkaY.map(q => dik(q.z, H - q.y - q.sy, q.sz, q.sy, 'none', '#9aa3ad', ince)).join('');
  yan += kesY.sort((a, b) => b.sx - a.sx).map(q => dik(q.z, H - q.y - q.sy, q.sz, q.sy, trRenk(q), '#1b2530', kalin)).join('');
  const yatayKes = kesY.filter(q => q.sy <= 30 && q.mat === 'govde' && q.sz > 100).flatMap(q => [q.y, q.y + q.sy]);
  yan += olcuYatay([0, m.d, onYuz], H + fs * 2.2, fs, false) + olcuDusey([0, H, ...yatayKes].map(v => H - v), -fs * 1.6, fs) + olcuDusey([0, H], onDerin + fs * 2.2, fs, false) + '</svg>';

  // Üst kesit (yukarıdan bakış: arka üstte, ön altta)
  const kesU = ps.filter(q => q.y <= ky && q.y + q.sy >= ky), altU = ps.filter(q => q.y + q.sy < ky);
  let ust = svgAc(-pad, -pad, m.w + 2 * pad, onDerin + 2 * pad);
  ust += altU.map(q => dik(q.x, q.z, q.sx, q.sz, 'none', '#9aa3ad', ince)).join('');
  ust += kesU.sort((a, b) => b.sy - a.sy).map(q => dik(q.x, q.z, q.sx, q.sz, trRenk(q), '#1b2530', kalin)).join('');
  const dikKes = kesU.filter(q => q.sx <= 30 && q.mat === 'govde' && q.sz > 100).flatMap(q => [q.x, q.x + q.sx]);
  ust += olcuYatay([0, m.w, ...dikKes], onDerin + fs * 2.2, fs, false) + olcuDusey([0, m.d, onYuz], m.w + fs * 2.2, fs, false) + '</svg>';
  // Kağıtta (A4 yatay) dört görünüş ikişer mi dizilsin, yan yana mı: hangisinde çizim daha büyük çıkıyorsa (boy dolapta yan yana)
  const vw = m.w + 2 * pad, vh = H + 2 * pad, yanyana = Math.min(66 / vw, 150 / vh) > Math.min(130 / vw, 72 / vh);
  return { on, ic, yan, ust, yanyana, kesit: { x: Math.round(kx), y: Math.round(ky) } };
}

// Tahtanın altındaki teknik resim önizlemesi
export function teknikOnizleme(m) {
  const g = teknikGorunusler(m, 0.05);
  return `<figure>${g.on}<figcaption>Ön görünüş</figcaption></figure><figure>${g.ic}<figcaption>İç düzen (kapaksız, net ölçüler)</figcaption></figure>`
    + `<figure>${g.yan}<figcaption>Yan kesit</figcaption></figure><figure>${g.ust}<figcaption>Üst kesit</figcaption></figure>`;
}

// Yazdırılacak teknik resim sayfası: dört görünüş, parça listesi ve hırdavat. p: proje (malzeme ve standartlar için)
export function tahtaSayfa(m, p, ad = '') {
  projeAyarla(p.ayar);
  const t = TANIM[m.tip], g = teknikGorunusler(m), k = modulKesimi(m, p), satir = new Map();
  for (const s of k.parcalar) { const a = [s.malzeme, s.ad, s.boy, s.en, s.kalinlik].join('|'); const e = satir.get(a); if (e) e.adet += s.adet; else satir.set(a, { ...s }); }
  const hird = hirdavatListesi({ ...p, moduller: [m], ayar: { ...p.ayar, led: false } });
  projeAyarla(p.ayar);
  const L = ozelMi(m) ? ozelYerlesim(m) : null, tarih = new Date().toLocaleDateString('tr-TR');
  return `<section class="sayfa tahtaSayfa"><header><h1>${kac(ad || t.ad)}<small>${kac(p.ad || '')} · Modül teknik resmi</small></h1>
      <span>${kac(t.ad)}${L ? ` · ${L.hucreler.length} bölme` : ''}</span><span>${m.w} × ${m.h} × ${m.d} mm · ${tarih}</span></header>
    <div class="th-gorunusler${g.yanyana ? ' yanyana' : ''}"><figure>${g.on}<figcaption>Ön görünüş</figcaption></figure><figure>${g.ic}<figcaption>İç düzen (kapaksız, net ölçüler)</figcaption></figure>
      <figure>${g.yan}<figcaption>Yan kesit (soldan ${g.kesit.x} mm)</figcaption></figure><figure>${g.ust}<figcaption>Üst kesit (yerden ${m.y + g.kesit.y} mm)</figcaption></figure></div>
    <div class="mt-liste"><div><h3>Parçalar</h3><table><thead><tr><th>Parça</th><th>Malzeme</th><th>Boy</th><th>En</th><th>Kalınlık</th><th>Adet</th></tr></thead><tbody>${
      [...satir.values()].map(s => `<tr><td>${kac(s.ad)}</td><td>${kac(s.malzeme)}</td><td>${s.boy}</td><td>${s.en}</td><td>${s.kalinlik}</td><td>${s.adet}</td></tr>`).join('') || '<tr><td colspan="6">Levha parçası yok.</td></tr>'}</tbody></table></div>
      <div><h3>Hırdavat</h3><table><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim</th></tr></thead><tbody>${
      hird.map(x => `<tr><td>${kac(x.ad)}</td><td>${String(x.miktar).replace('.', ',')}</td><td>${kac(x.birim)}</td></tr>`).join('') || '<tr><td colspan="3">Hırdavat yok.</td></tr>'}</tbody></table>
      <p class="aciklama">Ölçüler mm. Bölme ölçüleri ara tabla ve dikmelerin ortasından, dış ölçüler gövdenin dış yüzünden alınır; iç düzendeki “iç” ölçüsü levhaların arasındaki net boşluktur. Levha kalınlığı ${T} mm.</p>
      ${k.ozel.length ? `<p class="aciklama uyariYazi">${k.ozel.map(o => kac(o.not || o)).join(' · ')}</p>` : ''}</div></div></section>`;
}

// Tahtanın sağındaki ayar paneli (HTML). Alanlar data-th ile, düğmeler data-th-is ile işaretlidir; ana.js dinler.
// yeni: modül projede değilse (sınıfı değiştirilebilir); notlar: çeviride kaybolanlar
export function tahtaPanel(m, secili, { yeni = false, notlar = [] } = {}) {
  const L = ozelYerlesim(m), hucre = L.hucreler.find(o => o.yol === secili), bolge = L.bolgeler[secili];
  const sec = (alan, etiket, deger, secenek, ek = '') => `<label class="alan"><span>${etiket}</span><select data-th="${alan}"${ek}>${Object.entries(secenek).map(([k, v]) =>
    `<option value="${k}"${String(k) === String(deger ?? '') ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
  const say = (alan, etiket, deger, ek = '') => `<label class="alan"><span>${etiket}</span><input type="number" inputmode="numeric" data-th="${alan}" data-mm="1" value="${deger == null || deger === '' ? '' : kutuDeger(deger)}" step="${kutuAdim(10)}"${ek}><em>${birim()}</em></label>`;
  const ON = { '': 'Yok', ...TEK_ON }, al = alanlar(m);
  let h = `<div class="blok"><h3>Modül</h3>`;
  if (yeni) h += sec('sinif', 'Tür', TANIM[m.tip].sinif, { alt: 'Alt dolap (tezgah altı)', ust: 'Üst dolap (duvara asılı)', boy: 'Boy dolap' });
  h += say('w', 'Genişlik', m.w, ` min="${kutuAdim(150)}"`) + say('h', 'Yükseklik', m.h, ` min="${kutuAdim(150)}"`) + say('d', 'Derinlik', m.d, ` min="${kutuAdim(150)}"`);
  h += sec('onYuz.', 'Tek ön yüz', m.onYuz || '', { '': 'Yok', ...TEK_ON_MODUL }, ' title="Bütün modülü örten kapak: bölmeler yalnızca iç düzen olur (gardırop). Sürgülü kapakta raylar için iç derinlik 80 mm azalır."')
    + (al.lavabo ? sec('lavabo', 'Lavabo', m.lavabo || '', { '': 'Yok', ...Object.fromEntries(Object.entries(LAVABOLAR).map(([k, v]) => [k, v[0]])) }) + (m.lavabo ? '' : sec('ustu', 'Üstü', m.ustu || '', { '': 'Gövde', ...USTLER })) : '') + (al.ustu ? sec('ustu', 'Üstü', m.ustu || '', { '': 'Gövde', ...USTLER }) : '') + `</div>`;
  const yolAdi = y => y === '' ? 'Modülün tamamı' : 'Bölme ' + y.split('.').map(v => Number(v) + 1).join(' › ');
  const b = secili !== '' ? dugumBul(m, secili) : null;
  if (hucre) {
    h += `<div class="blok"><h3>${yolAdi(secili)}</h3>`;
    if (hucre.ortulu) h += `<p class="ipucu kisa">Bu bölmeyi üstteki kapak örtüyor: yalnızca iç düzeni (raf, askı, iç donanım) ayarlanır.</p>`;
    else h += sec('tur', 'Ön yüz', hucre.tur, OZEL_TURLER);
    if ((hucre.tur === 'cekmece' || hucre.tur === 'devrik') && !hucre.ortulu) h += sec('adet', hucre.tur === 'devrik' ? 'Kapak sayısı' : 'Çekmece sayısı', hucre.adet, { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' });
    else h += sec('don', 'İç donanım', hucre.don || '', { '': 'Yok', ...IC_DONANIM }, ' title="Bölmenin içine takılan hazır donanım; rafların yerini alır"') + (hucre.don === 'cekmece' ? sec('donAdet', 'İç çekmece sayısı', hucre.donAdet, { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }) : '')
      + (hucre.don ? '' : sec('raf', 'Raf', hucre.raf, { 0: 'Yok', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6', 7: '7', 8: '8' }) + (hucre.raf ? sec('camRaf', 'Raf malzemesi', hucre.camRaf ? 1 : 0, RAF_MALZEME) : ''))
      + (hucre.don ? '' : (hucre.aks ? `<p class="ipucu kisa">Takılı: ${hucre.aks.map(aksAdi).join(', ')}</p>` : '') + '<button type="button" class="tam" data-th-is="aksesuar" title="Bu bölmeye ölçüsü uyan katalog ürünlerini gösterir">Katalogdan aksesuar…</button>')
      + `<label class="onay"><input type="checkbox" data-th="aski"${hucre.aski ? ' checked' : ''}> <span>Askı borusu</span></label>`;
    if (hucre.kapak === 1) h += sec('mentese', 'Menteşe', hucre.mentese || '', { '': 'Modülün ayarı', sol: 'Solda', sag: 'Sağda' });
  } else if (bolge) {
    h += `<div class="blok"><h3>${yolAdi(secili)}</h3><p class="ipucu kisa">${secili === '' ? 'Modülün bütün bölmeleri.' : 'Bölünmüş bölme: içindeki bölmeler birlikte seçili.'}</p>`;
    if (secili !== '') h += sec('onYuz', 'Tek ön yüz', b?.dugum.onYuz || '', ON, ' title="Bu bölmenin bütün alt bölmelerini örten kapak"');
    if (['kapak1', 'cam1', 'ayna1'].includes(b?.dugum.onYuz)) h += sec('mentese', 'Menteşe', b.dugum.mentese || '', { '': 'Modülün ayarı', sol: 'Solda', sag: 'Sağda' });
  } else return h + `<p class="ipucu kisa">Çizimde bir bölmeye tıklayın.</p>`;
  if (b?.liste) { // ölçü ve önceki sınır
    const dikey = b.derin % 2 === 0, k = dikey ? 'h' : 'w', gercek = Math.round(dikey ? bolge.y1 - bolge.y0 : bolge.x1 - bolge.x0);
    h += say('boy', dikey ? 'Yükseklik' : 'Genişlik', b.dugum[k] > 0 ? b.dugum[k] : '', ` min="0" placeholder="oto ${olc(gercek)}" title="Boş bırakılırsa kalan yeri paylaşır. Ölçü ara tabla ve dikmelerin ortasından alınır."`);
    if (b.i > 0) h += `<label class="onay"><input type="checkbox" data-th="levha"${b.dugum.levhasiz ? '' : ' checked'}> <span>${dikey ? 'Altında ara tabla' : 'Solunda dikme'}</span></label>`;
  }
  h += `</div><div class="blok th-isler"><h3>Bölme işleri</h3>`;
  if (hucre) {
    h += `<div class="th-dugmeler"><span>Üst üste böl</span>${[2, 3, 4].map(n => `<button type="button" data-th-is="bol.ust.${n}" title="Bölmeyi üst üste ${n} parçaya böler (araya ara tabla)">${n}</button>`).join('')}</div>`
      + `<div class="th-dugmeler"><span>Yan yana böl</span>${[2, 3, 4].map(n => `<button type="button" data-th-is="bol.yan.${n}" title="Bölmeyi yan yana ${n} parçaya böler (araya dikme)">${n}</button>`).join('')}</div>`;
  }
  const kardes = b?.liste && b.liste.length > 1;
  h += `<div class="dugmeler">${kardes ? `<button type="button" data-th-is="sil" title="Bölme kalkar; yanındakiler yerini paylaşır">Bölmeyi sil</button><button type="button" data-th-is="birlestir" title="Bu sıradaki bölmeler tek bölme olur">Birleştir</button>` : ''}`
    + `${secili !== '' ? `<button type="button" data-th-is="ust" title="Bu bölmeyi içeren bölmeyi seçer (tek kapakla örtmek için)">Üst bölmeyi seç</button>` : ''}`
    + `${!hucre && bolge ? `<button type="button" data-th-is="alt" title="İçindeki ilk bölmeyi seçer">İçine gir</button>` : ''}</div></div>`;
  if (notlar.length) h += `<p class="ipucu kisa uyariYazi">${notlar.map(kac).join(' ')}</p>`;
  h += `<p class="ipucu kisa">${hucreSayisi(m)} bölme · ${parcalar(m).filter(q => q.tur === 'govde' || q.tur === 'kapak').length} parça</p>`;
  return h;
}
