// Yerleşim geometrisi: modülün odadaki yeri, kapladığı kutu, çakışma, boş yer bulma, yakalama.
// Oda ekseni: x = arka duvar boyunca (0..oda.w), z = arka duvardan odaya doğru (0..oda.d), y = yukarı.
// Duvar modüllerinde m.x = duvar boyunca arka-sol köşeden (yan duvarlarda arka köşeden) uzaklık.
// Ada modüllerinde (m.x, m.z) = gövdenin plandaki sol-arka (en küçük) köşesi, m.rot = 0..3 (x90°).
import { pervazTasma } from './ickapi.js';
import { kosOturma, lambriMi, egikOlcu, KAPAK_K, TANIM, MOBILYA, tezgahUstuMu } from './moduller.js';

// Ön duvarda da m.x odanın solundan (x ekseninde) ölçülür; modülün önü arka duvara bakar.
export const DUVARLAR = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar', ada: 'Ada (serbest)' };
export const DUVAR_LISTE = ['arka', 'sol', 'sag', 'on'];
// Duvar x ekseni boyunca mı uzanıyor (arka, ön) yoksa z ekseni boyunca mı (sol, sağ)
export const xEksenli = duvar => duvar === 'arka' || duvar === 'on';

export function duvarBoyu(duvar, oda) {
  return xEksenli(duvar) ? oda.w : oda.d;
}

// Modülün yönü: 0 önü +z, 1 önü +x, 2 önü -z, 3 önü -x
export function yon(m) {
  return m.duvar === 'arka' ? 0 : m.duvar === 'sol' ? 1 : m.duvar === 'sag' ? 3 : m.duvar === 'on' ? 2 : (m.rot || 0);
}

// three.js grubu için konum ve Y dönüşü
export function donusum(m, oda) {
  const o = m.one || 0; // duvardan öne pay: TV arka panelinin önünde duran modül
  switch (m.duvar) {
    case 'arka': return { p: [m.x, m.y, o], r: 0 };
    case 'sol': return { p: [o, m.y, m.x + m.w], r: Math.PI / 2 };
    case 'sag': return { p: [oda.w - o, m.y, m.x], r: -Math.PI / 2 };
    case 'on': return { p: [m.x + m.w, m.y, oda.d - o], r: Math.PI };
    default:
      switch (m.rot || 0) {
        case 1: return { p: [m.x, m.y, m.z + m.w], r: Math.PI / 2 };
        case 2: return { p: [m.x + m.w, m.y, m.z + m.d], r: Math.PI };
        case 3: return { p: [m.x + m.d, m.y, m.z], r: -Math.PI / 2 };
        default: return { p: [m.x, m.y, m.z], r: 0 };
      }
  }
}

// Kapladığı eksen hizalı kutu. ek: ön yüze eklenecek pay (kapak kalınlığı gibi)
export function kutu(m, oda, ek = 0) {
  if (m.tip.endsWith('_lkose')) ek = 0; // L köşede kapaklar kare alanın içinde kalır
  let x0, x1, z0, z1;
  const y = yon(m);
  const o = m.one || 0;
  if (m.duvar === 'arka') { x0 = m.x; x1 = m.x + m.w; z0 = o; z1 = o + m.d; }
  else if (m.duvar === 'sol') { x0 = o; x1 = o + m.d; z0 = m.x; z1 = m.x + m.w; }
  else if (m.duvar === 'sag') { x0 = oda.w - o - m.d; x1 = oda.w - o; z0 = m.x; z1 = m.x + m.w; }
  else if (m.duvar === 'on') { x0 = m.x; x1 = m.x + m.w; z0 = oda.d - o - m.d; z1 = oda.d - o; }
  else if (y % 2 === 0) { x0 = m.x; x1 = m.x + m.w; z0 = m.z; z1 = m.z + m.d; }
  else { x0 = m.x; x1 = m.x + m.d; z0 = m.z; z1 = m.z + m.w; }
  if (y === 0) z1 += ek; else if (y === 1) x1 += ek; else if (y === 2) z0 -= ek; else x0 -= ek;
  return { x0, x1, y0: m.y, y1: m.y + m.h, z0, z1 };
}

// Modülün yerel plan noktasını oda koordinatına çevirir: [x, z]
export function yerelNokta(m, oda, lx, lz) {
  const { p } = donusum(m, oda);
  switch (yon(m)) {
    case 1: return [p[0] + lz, p[2] - lx];
    case 2: return [p[0] - lx, p[2] - lz];
    case 3: return [p[0] - lz, p[2] + lx];
    default: return [p[0] + lx, p[2] + lz];
  }
}

// Modülün yerel plan dikdörtgenini (x: genişlik, z: derinlik) oda koordinatına çevirir
export function yerelKutu(m, oda, lx0, lx1, lz0, lz1) {
  const { p } = donusum(m, oda);
  const c = (lx, lz) => {
    switch (yon(m)) {
      case 1: return [p[0] + lz, p[2] - lx];
      case 2: return [p[0] - lx, p[2] - lz];
      case 3: return [p[0] - lz, p[2] + lx];
      default: return [p[0] + lx, p[2] + lz];
    }
  };
  const a = c(lx0, lz0), b = c(lx1, lz1);
  return { x0: Math.min(a[0], b[0]), x1: Math.max(a[0], b[0]), z0: Math.min(a[1], b[1]), z1: Math.max(a[1], b[1]) };
}

const EPS = 0.5;
export function kesisir(a, b) {
  return a.x0 < b.x1 - EPS && a.x1 > b.x0 + EPS &&
         a.y0 < b.y1 - EPS && a.y1 > b.y0 + EPS &&
         a.z0 < b.z1 - EPS && a.z1 > b.z0 + EPS;
}

// Kertme: sade dolaplar kolon ve kirişle üst üste gelebilir, gövdeleri kertilir (kertme.js).
// Cihazlı modüller (fırın, bulaşık makinesi, buzdolabı, davlumbaz) kertilemez.
const KERTILMEZ = new Set(['alt_mangal', 'alt_buzalti', 'alt_firin', 'alt_bulasik', 'alt_ocak', 'alt_evye', 'boy_firin', 'boy_firmik', 'boy_firtek', 'boy_firtepsi', 'boy_mikro', 'buzdolabi', 'boy_ankastre', 'davlumbaz', 'davlumbaz_ada', 'ust_mikro', 'alt_camasir', 'alt_sarap', 'alt_solo', 'boy_camasir']);
// Duvardaki alt sırada yer tutar mı: duvar kaplaması ve kütüphane merdiveni dolapla aynı yerdedir, sayılmaz
export const siradaMi = m => m.y === 0 && m.tip !== 'sal_kitapmer' && !kaplamaMi(m);
export const engelMi = m => m.tip === 'kolon' || m.tip === 'kiris';
export const kertilirMi = m => /^(alt|ust(?!_tz)|boy)_|^panel_yatay$/.test(m.tip) && !KERTILMEZ.has(m.tip) && !m.kertmeYok; // kertmeYok: kullanıcı bu dolapta kertik istemiyor
// TV arka paneli ve duvar lambrisi duvar kaplaması gibidir: aynı duvardaki dolap, raf ve televizyon onun önünde durabilir (çakışma sayılmaz)
// Kütüphane merdiveni önündeki dolapla aynı duvarda durur
const merdivenCifti = (a, b) => a.duvar === b.duvar && a.duvar !== 'ada' && (a.tip === 'sal_kitapmer') !== (b.tip === 'sal_kitapmer') && [a, b].every(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif)) && (a.one || b.one) > 0;
export const kaplamaMi = m => m.tip === 'tv_panel' || lambriMi(m);
// Gizli kapı duvardaki kapının önünde durur: kapıyla çakışma sayılmaz
const gizliCifti = (a, b) => a.duvar === b.duvar && ((a.tip === 'sal_gizli' && b.tip === 'kapi') || (b.tip === 'sal_gizli' && a.tip === 'kapi'));
export const engelAcik = (m, proje) => m.tip === 'sal_gizli' ? acikliklar(proje).filter(e => !e.kapi) : acikliklar(proje);
export const panelCifti = (a, b) => merdivenCifti(a, b) || gizliCifti(a, b) ||  a.duvar === b.duvar && a.duvar !== 'ada' && kaplamaMi(a) !== kaplamaMi(b) && [a, b].every(m => ['alt', 'ust', 'boy', 'dekor'].includes(TANIM[m.tip].sinif));
const kertmeCifti = (a, b) => (engelMi(a) && kertilirMi(b)) || (engelMi(b) && kertilirMi(a));

// Lambrinin duvarda uzanabileceği aralık: kendi yüksekliğindeki kapı, pencere, niş, kolon ve öbür kaplamaların arası [a, b]
export function lambriAralik(m, p) {
  let a = 0, b = duvarBoyu(m.duvar, p.oda); const orta = m.x + m.w / 2;
  for (const o of p.moduller) if (o.id !== m.id && o.duvar === m.duvar && (['kapi', 'pencere', 'nis', 'kolon'].includes(o.tip) || kaplamaMi(o)) && o.y < m.y + m.h - 1 && o.y + o.h > m.y + 1) { const t = pervazTasma(o); if (o.x + o.w / 2 < orta) a = Math.max(a, o.x + o.w + t); else b = Math.min(b, o.x - t); }
  return [a, b];
}
// Lambriyle duvarın tamamı: kapı, pencere, niş ve kolonun yanları, pencerenin altı, kapı ve pencerenin üstü ayrı panel olur.
// Üst kenar m'nin üst kenarıdır; 100 mm'den dar ve alçak artıklar atlanır. Dönen: [{ x, w, y, h, ek: { supurge, pervaz } }]
export function lambriDuvari(m, p) {
  const L = duvarBoyu(m.duvar, p.oda), H = m.y + m.h, EN_AZ = 100, E = [];
  for (const o of p.moduller) if (o.id !== m.id && o.duvar === m.duvar && (['kapi', 'pencere', 'nis', 'kolon'].includes(o.tip) || o.tip === 'tv_panel')) { const t = pervazTasma(o); E.push({ x0: o.x - t, x1: o.x + o.w + t, y0: o.tip === 'kolon' ? 0 : o.y, y1: o.tip === 'kolon' ? 1e5 : o.y + o.h + t }); }
  const xs = [...new Set([0, L, ...E.flatMap(e => [e.x0, e.x1])].map(v => Math.min(L, Math.max(0, v))))].sort((a, b) => a - b), out = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], dolu = E.filter(e => e.x0 < b - 0.5 && e.x1 > a + 0.5).sort((x, y) => x.y0 - y.y0); let y = m.y; const bos = [];
    for (const e of dolu) { if (e.y0 > y) bos.push([y, Math.min(H, e.y0)]); y = Math.max(y, e.y1); }
    if (y < H) bos.push([y, H]);
    for (const [y0, y1] of bos) { const v = out.find(o => o.y === y0 && Math.abs(o.y + o.h - y1) < 0.5 && Math.abs(o.x + o.w - a) < 0.5); if (v) v.w = b - v.x; else out.push({ x: a, w: b - a, y: y0, h: y1 - y0 }); }
  }
  return out.filter(o => o.w >= EN_AZ && o.h >= EN_AZ).map(o => ({ x: Math.round(o.x), w: Math.floor(o.w), y: Math.round(o.y), h: Math.floor(o.h), ek: { supurge: o.y <= m.y + 0.5 ? m.supurge : 0, pervaz: o.y + o.h >= H - 0.5 ? m.pervaz : 0 } }));
}
// Tesisat noktaları (priz, anahtar, su, gider, doğalgaz) duvardaki işaretlerdir: hiçbir şeyle çakışmış sayılmaz.
const TESISAT = new Set(['priz', 'anahtar', 'su_giris', 'gider', 'dogalgaz', 'not_yazi', 'olcu_cizgi']);
export const tesisatMi = m => TESISAT.has(m.tip);

// kati: true ise kertmeye izin verilmez (otomatik yerleştirmede dolap kolonun üstüne konmasın)
export function cakisanlar(m, moduller, oda, kati = false) {
  if (tesisatMi(m)) return [];
  const a = kutu(m, oda, KAPAK_K);
  return moduller.filter(o => o.id !== m.id && !tesisatMi(o) && !panelCifti(m, o) && (kati || !kertmeCifti(m, o)) && kesisir(a, kutu(o, oda, KAPAK_K))
    && ((m.tip !== 'sal_lkose' && o.tip !== 'sal_lkose') || kollar(m, oda).some(x => kollar(o, oda).some(y => kesisir(x, y)))));
}

// Köşe oturmanın kapladığı yer iki koldur: masası kolların arasında durabilir
const kollar = (m, oda) => {
  if (m.tip !== 'sal_lkose') return [kutu(m, oda, KAPAK_K)];
  const { kol } = kosOturma(m), sag = m.korYon === 'sag', y = { y0: m.y, y1: m.y + m.h };
  return [{ ...yerelKutu(m, oda, 0, m.w, 0, kol), ...y }, { ...yerelKutu(m, oda, sag ? m.w - kol : 0, sag ? m.w : kol, kol, m.d), ...y }];
};
// Köşe oturmanın önüne sığan masa: iki koldan 40 mm uzakta. Dönen: yerleşmiş ölçüler { w, d, x, z, rot } ya da yer darsa null
export function koseMasasi(m, oda) {
  const { kol } = kosOturma(m), G = 40, lw = Math.min(1800, m.w - kol - G), ld = Math.min(900, m.d - kol - G), a = lw < ld; if (Math.min(lw, ld) < 600) return null;
  const sag = m.korYon === 'sag', x0 = sag ? m.w - kol - G - lw : kol + G, b = yerelKutu(m, oda, x0, x0 + lw, kol + G, kol + G + ld), bw = b.x1 - b.x0, bd = b.z1 - b.z0;
  return { w: Math.round(Math.max(bw, bd)), d: Math.round(Math.min(bw, bd)), x: Math.round(b.x0), z: Math.round(b.z0), rot: bw >= bd ? 0 : 1 };
}

export function serbestMi(m, moduller, oda, kati = false) {
  return cakisanlar(m, moduller, oda, kati).length === 0;
}

// Duvar boyunca yakalama noktaları: 0, duvar sonu ve diğer modüllerin kenarları
function kenarlar(m, moduller, oda) {
  const boy = duvarBoyu(m.duvar, oda);
  const s = new Set([0, boy - m.w]);
  for (const o of moduller) {
    if (o.id === m.id || tesisatMi(o) || tesisatMi(m)) continue;
    if (o.y >= m.y + m.h || o.y + o.h <= m.y) continue; // farklı kotta
    const k = kutu(o, oda, KAPAK_K);
    const [a, b] = xEksenli(m.duvar) ? [k.x0, k.x1] : [k.z0, k.z1];
    s.add(b); s.add(a - m.w);
  }
  return [...s].filter(v => v >= 0).sort((p, q) => p - q);
}

// Duvara eklenen modül için soldan ilk boş yer
export function bosYerBul(m, moduller, oda) {
  if (m.duvar === 'ada') {
    const aday = { ...m };
    for (let i = 0; i < 40; i++) {
      aday.x = Math.round((oda.w - m.w) / 2 + (i % 5) * 150 - 300);
      aday.z = Math.round(oda.d * 0.45 + Math.floor(i / 5) * 150);
      if (aday.x >= 0 && serbestMi(aday, moduller, oda, true)) return { x: aday.x, z: aday.z };
    }
    return { x: Math.round((oda.w - m.w) / 2), z: Math.round(oda.d * 0.45) };
  }
  const boy = duvarBoyu(m.duvar, oda);
  const adaylar = kenarlar(m, moduller, oda);
  const dene = x => serbestMi({ ...m, x }, moduller, oda, true);
  const ic = adaylar.find(x => x + m.w <= boy + EPS && dene(x));
  if (ic != null) return { x: Math.round(ic) };
  const dis = adaylar.find(dene);
  return { x: Math.round(dis != null ? dis : boy) };
}

// Sürüklerken: istenen konumu sınırla, komşu kenarlara yakala, çakışıyorsa en yakın boş kenara kaydır.
// Geçerli konum yoksa null döner.
export function tasimaCoz(m, istenen, moduller, oda) {
  if (m.duvar === 'ada') {
    const g = yon(m) % 2 === 0 ? [m.w, m.d] : [m.d, m.w];
    const x = Math.round(Math.min(Math.max(istenen.x, 0), Math.max(0, oda.w - g[0])) / 10) * 10;
    const z = Math.round(Math.min(Math.max(istenen.z, 0), Math.max(0, oda.d - g[1])) / 10) * 10;
    for (const aday of [{ x, z }, { x, z: m.z }, { x: m.x, z }]) {
      if (serbestMi({ ...m, ...aday }, moduller, oda)) return aday;
    }
    return null;
  }
  const boy = duvarBoyu(m.duvar, oda);
  let x = Math.min(Math.max(istenen.x, 0), Math.max(0, boy - m.w));
  const adaylar = kenarlar(m, moduller, oda).filter(v => v + m.w <= boy + EPS);
  const yakin = adaylar.reduce((en, v) => Math.abs(v - x) < Math.abs(en - x) ? v : en, Infinity);
  if (Math.abs(yakin - x) <= 40) x = yakin;
  x = Math.round(x);
  if (serbestMi({ ...m, x }, moduller, oda)) return { x };
  const bos = adaylar.filter(v => Math.abs(v - x) <= 500 && serbestMi({ ...m, x: v }, moduller, oda))
    .sort((p, q) => Math.abs(p - x) - Math.abs(q - x))[0];
  return bos != null ? { x: Math.round(bos) } : null;
}

// Bir duvarın boş kalan yerlerini standart alt ve üst dolaplarla doldurur; eklenecek modülleri döndürür.
// Kapı, pencere, kolon ve komşu duvarın dolapları boşluk hesabında dikkate alınır.
// Duvar boyunca, verilen sonda modülünün (kot, yükseklik, derinlik) kapladığı şeritte boş kalan aralıklar
export function bosAraliklar(duvar, proje, sonda) {
  const { oda, moduller } = proje, boy = duvarBoyu(duvar, oda);
  const [e0, e1] = xEksenli(duvar) ? ['x0', 'x1'] : ['z0', 'z1'];
  const s = kutu({ ...sonda, duvar, x: 0, w: boy }, oda, KAPAK_K);
  const dolu = moduller.filter(o => !tesisatMi(o)).map(o => kutu(o, oda, KAPAK_K)).filter(k => kesisir(s, k))
    .map(k => [Math.max(0, k[e0]), Math.min(boy, k[e1])]).sort((a, b) => a[0] - b[0]);
  const bos = [];
  let bas = 0;
  for (const [a, b] of dolu) { if (a - bas >= 1) bos.push([bas, a]); bas = Math.max(bas, b); }
  if (boy - bas >= 1) bos.push([bas, boy]);
  return bos;
}

// Bitiş parçaları: dolap sırasının açıkta kalan ucuna yan panel, dolap ile duvar (ya da komşu) arasındaki
// 150 mm'ye kadar boşluğa dolgu ekler. Eklenecek modülleri döndürür.
// sec.kavis: açık uca düz panel yerine bu genişlikte kavisli kapama konur (iki dolabın arası darsa düz panel kalır)
// sec: { kalin: panel kalınlığı, derin: (gövde derinliği) => panel derinliği, bilgi: her parçanın yerini alan dizi }
export function bitisParcalari(proje, yeniModul, sec = {}) {
  const PK = sec.kalin || 18, PD = sec.derin || (d => d + KAPAK_K);
  const { moduller } = proje, out = [];
  const HARIC = new Set(['buzdolabi', 'kapama_kavis', 'alt_kavis', 'ust_kavis', 'ust_kavis_acik', 'alt_uc', 'ust_uc', 'davlumbaz', 'davlumbaz_ada', 'alt_tv', 'alt_banyo', 'ust_ayna', 'gar_ust']);
  for (const duvar of ['arka', 'sol', 'sag', 'on']) {
    for (const ust of [false, true]) {
      const sira = moduller.filter(m => m.duvar === duvar && /^(alt|ust|boy|gar)_|^ves_(port|mont)$/.test(m.tip) && !HARIC.has(m.tip)
        && (ust ? m.y >= 1000 : m.y === 0));
      if (!sira.length) continue;
      const sonda = { ...yeniModul(ust ? 'ust_kapak' : 'alt_kapak'), y: ust ? Math.min(...sira.map(m => m.y)) : 0,
        h: ust ? 300 : 800, d: ust ? 300 : 500 };
      for (const [a, b] of bosAraliklar(duvar, proje, sonda)) {
        const L = b - a;
        const solK = sira.find(m => Math.abs(m.x + m.w - a) < 2), sagK = sira.find(m => Math.abs(m.x - b) < 2);
        const ekle = (tip, x, w, kom, uc) => {
          out.push({ ...yeniModul(tip), duvar, x: Math.round(x), w: Math.round(w), y: kom.y, h: kom.h, d: tip === 'dolgu' ? kom.d : PD(kom.d), kulp: 'yok', kapakRenk: kom.kapakRenk,
            ...(tip === 'kapama_kavis' ? { korYon: (uc === 'son') !== (duvar === 'sol' || duvar === 'on') ? 'sag' : 'sol' } : null) }); // kavis açık uca bakar
          sec.bilgi?.push({ uc, ad: [duvar, ust, kom.id, uc].join('|') }); // uc: komşu dolabın başında mı sonunda mı
        };
        if (L >= 5 && L <= 150 && (solK || sagK)) ekle('dolgu', a, L, solK || sagK, solK ? 'son' : 'bas');
        else if (L > 150) {
          const G = sec.kavis ? Math.min(sec.kavis, solK && sagK ? Math.floor(L / 2) - 100 : L) : 0, tip = G >= 60 ? 'kapama_kavis' : 'panel_yan', g = G >= 60 ? G : PK;
          if (solK) ekle(tip, a, g, solK, 'son');
          if (sagK && L > 200) ekle(tip, b - g, g, sagK, 'bas');
        }
      }
    }
  }
  return out;
}

export function boslukDoldur(duvar, proje, yeniModul) {
  const { oda } = proje, boy = duvarBoyu(duvar, oda), out = [];
  const sira = tip => {
    const bos = bosAraliklar(duvar, proje, yeniModul(tip));
    for (const [a, b] of bos) {
      const ilk = Math.ceil(a), son = Math.floor(b), L = son - ilk;
      if (L < 250) continue; // dolap sığmayacak kadar dar
      const n = Math.max(1, Math.round(L / 600));
      let x = ilk;
      for (let i = 0; i < n; i++) {
        const w = i === n - 1 ? son - x : Math.round(L / n / 10) * 10;
        const m = { ...yeniModul(tip), duvar, x, w };
        m.kapak = w >= 700 ? 2 : 1;
        m.mentese = i % 2 ? 'sag' : 'sol';
        out.push(m);
        x += w;
      }
    }
  };
  sira('alt_kapak');
  sira('ust_kapak');
  return out;
}

// Genel yüksekliğe hizalama: üst ve boy dolapların üst kenarı `hat` kotuna getirilir, davlumbaz bacası oraya uzar,
// buzdolabının üstü dolapla kapatılır. Böylece mutfağın üst çizgisi tek hizada olur.
// yalniz: verilirse yalnızca o buzdolabının üstü işlenir. Dönen: { degisen: [{ id, y?, h }], eklenen: [modül] }
export function yukseklikHizala(proje, yeniModul, hat, yalniz = null) {
  const { moduller } = proje, degisen = [], eklenen = [];
  for (const m of moduller) {
    if (yalniz && m.id !== yalniz) continue;
    const sinif = TANIM[m.tip].sinif;
    if (m.tip === 'buzdolabi') {
      const bosluk = hat - m.h;
      if (bosluk < 150) continue; // dolap sığacak yer yok
      // üstünde zaten bir dolap varsa onu hizala, yoksa yenisini ekle
      const ust = moduller.find(o => o.id !== m.id && o.duvar === m.duvar && TANIM[o.tip].sinif === 'ust' && o.y >= m.h - 20 && o.y < hat
        && (m.duvar === 'ada' ? Math.abs(o.x - m.x) < 5 && Math.abs((o.z || 0) - (m.z || 0)) < 5 : o.x < m.x + m.w - 5 && o.x + o.w > m.x + 5));
      if (ust) { const y = ust.y > m.h && ust.y <= m.h + 40 ? ust.y : m.h; if (ust.y !== y || ust.h !== hat - y) degisen.push({ id: ust.id, y, h: hat - y }); } // 40 mm'ye kadar hava payı korunur
      else eklenen.push({ ...yeniModul('ust_buzustu'), duvar: m.duvar, x: m.x, z: m.z, rot: m.rot, w: m.w, d: Math.min(m.d, 600), y: m.h, h: bosluk,
        kapak: m.w >= 600 ? 2 : 1, kulp: m.kulp || 'cubuk' });
      continue;
    }
    if (yalniz || MOBILYA.test(m.tip) || m.tip === 'boy_egik') continue; // eğik dolabın boyu eğimden gelir
    if (sinif === 'boy' && m.y === 0 && m.h !== hat) degisen.push({ id: m.id, h: hat });
    else if (sinif === 'ust' && m.tip !== 'davlumbaz_ada' && (m.y >= 1000 || tezgahUstuMu(m)) && m.y < hat - 150 && m.y + m.h !== hat
      && !moduller.some(b => b.tip === 'buzdolabi' && b.duvar === m.duvar && m.y >= b.h - 20 && m.x < b.x + b.w - 5 && m.x + m.w > b.x + 5)) {
      degisen.push({ id: m.id, h: hat - m.y }); // buzdolabı üstündekiler yukarıda ayrıca işlendi
    }
  }
  return { degisen, eklenen };
}
export function hizalamayiUygula(proje, sonuc) {
  for (const d of sonuc.degisen) { const m = proje.moduller.find(o => o.id === d.id); if (m) { m.h = d.h; if (d.y != null) m.y = d.y; } }
  proje.moduller.push(...sonuc.eklenen);
  return sonuc.degisen.length + sonuc.eklenen.length;
}

// Eğimli tavan: ayar.egim ={ duvar, dusuk, mesafe }. Tavan o duvarda `dusuk` yüksekliğindedir ve duvardan
// `mesafe` kadar uzaklaşınca oda yüksekliğine ulaşır. Verilen kutunun (plandaki yeri) üstündeki en düşük tavan yüksekliği.
export function tavanYuksekligi(proje, k) {
  const { oda } = proje, e = proje.ayar?.egim;
  if (!e?.duvar) return oda.h;
  const uzak = e.duvar === 'arka' ? k.z0 : e.duvar === 'on' ? oda.d - k.z1 : e.duvar === 'sol' ? k.x0 : oda.w - k.x1;
  const oran = Math.max(0, Math.min(1, uzak / Math.max(1, e.mesafe)));
  return Math.min(oda.h, e.dusuk + (oda.h - e.dusuk) * oran);
}

// Eğik kesim: çatı katında dolabın üstü kısaltılmak yerine tavanın eğimine göre kesilir (modülde egikKes işaretliyse).
// Dönen: modülün yerel ekseninde kesim düzlemi { eksen: 'x' | 'z', h0, h1 } ya da kesilecek yer yoksa null.
// eksen 'x': eğim dolabın genişliği boyunca (h0 solda, h1 sağda); 'z': derinliği boyunca (h0 arkada / duvarda, h1 önde).
// Yükseklikler modülün alt kenarından ölçülür; tavanla arada 15 mm montaj payı bırakılır.
export const EGIK_OLUR = new Set(['ust_kapak', 'ust_acik', 'ust_tepe', 'ust_cam', 'boy_kiler', 'boy_gardirop', 'ozel_ust', 'ozel_boy', 'ust_tz_kapak', 'ust_tz_cam', 'ust_tz_camraf', 'ust_tz_cekmece', 'ust_tz_camcek', 'gar_aski', 'gar_cift', 'gar_raf', 'gar_cekmece', 'gar_kombine', 'gar_acik', 'gar_ust']);
export function egikDuzlem(m, proje) {
  if (m.tip === 'boy_egik') { const E = egikOlcu(m); return { eksen: 'x', h0: E.sol, h1: E.sag }; } // eğimi dolabın kendi ölçüsündedir
  const e = proje.ayar?.egim, { oda } = proje;
  if (!e?.duvar) return null;
  const H = (lx, lz) => {
    const [x, z] = yerelNokta(m, oda, lx, lz);
    const uzak = e.duvar === 'arka' ? z : e.duvar === 'on' ? oda.d - z : e.duvar === 'sol' ? x : oda.w - x;
    return Math.min(oda.h, e.dusuk + (oda.h - e.dusuk) * Math.max(0, uzak) / Math.max(1, e.mesafe)) - 15 - m.y;
  };
  const a = H(0, 0), b = H(m.w, 0), c = H(0, m.d);
  const d = Math.abs(b - a) >= Math.abs(c - a) ? { eksen: 'x', h0: a, h1: b } : { eksen: 'z', h0: a, h1: c };
  return Math.min(d.h0, d.h1) >= m.h ? null : d;
}
// Eğik kesimli modül tavana uyuyor mu: alçak ucunda en az 250 mm gövde kalmalı
export function egikUygun(m, proje) {
  if (m.tip === 'boy_egik') { // kendi eğimi tavanın altında kalıyor mu (tavan iki uç arasında çökmez: uçlara bakmak yeter)
    const E = egikOlcu(m), d = egikDuzlem({ ...m, tip: 'boy_kiler', h: 1e5 }, proje);
    return !d || (d.eksen === 'x' ? E.sol <= d.h0 + 16 && E.sag <= d.h1 + 16 : Math.max(E.sol, E.sag) <= Math.min(d.h0, d.h1) + 16);
  }
  if (!m.egikKes || !EGIK_OLUR.has(m.tip)) return false;
  const d = egikDuzlem(m, proje);
  return !d || Math.min(d.h0, d.h1) >= 250;
}

// Boş kalması gereken alanlar: pencerenin önü, kapının önü, kanadın açılma alanı, sürgülü kapının kayma alanı.
// Dönen: [{ k: kutu, neden, sahip: öğenin kimliği, pencere | kapi: true }]
export const PENCERE_ONU = 600; // pencerenin önünde boş bırakılan derinlik (dolap derinliği kadar)
export function acikliklar(proje) {
  const { oda, moduller } = proje, out = [];
  for (const m of moduller) {
    const alan = (lx0, lx1, lz) => ({ ...yerelKutu(m, oda, lx0, lx1, 0, lz), y0: m.y, y1: m.y + m.h });
    if (m.tip === 'pencere') out.push({ k: alan(0, m.w, PENCERE_ONU), neden: 'pencerenin önündeydi', sahip: m.id, pencere: true });
    if (m.tip !== 'kapi') continue;
    out.push({ k: alan(0, m.w, 150), neden: 'kapının önündeydi', sahip: m.id, kapi: true });
    if (m.kapiTip === 'surgu') {
      const kanat = m.w - 140, sol = m.mentese !== 'sag';
      out.push({ k: alan(sol ? -kanat : m.w, sol ? 0 : m.w + kanat, 90), neden: 'sürgülü kapının kayma alanındaydı', sahip: m.id, kapi: true });
    } else if (m.kapiTip !== 'dis') {
      out.push({ k: alan(0, m.w, m.kapiTip === 'cift' ? m.w / 2 : m.w), neden: 'kapının açılma alanındaydı', sahip: m.id, kapi: true });
    }
  }
  return out;
}

// Proje uyarıları: { id, mesaj }
export function uyarilar(proje) {
  const { oda, moduller } = proje;
  const out = [];
  const dolapGibi = o => ['alt', 'ust', 'boy'].includes(TANIM[o.tip].sinif);
  const pencereOnleri = acikliklar(proje).filter(e => e.pencere);
  for (const m of moduller) {
    const k = kutu(m, oda);
    if (m.duvar !== 'ada') {
      const boy = duvarBoyu(m.duvar, oda);
      if (m.x < -EPS || m.x + m.w > boy + EPS) out.push({ id: m.id, mesaj: 'duvardan taşıyor' });
    } else if (k.x0 < -EPS || k.z0 < -EPS || k.x1 > oda.w + EPS || k.z1 > oda.d + EPS) {
      out.push({ id: m.id, mesaj: 'odanın dışında' });
    }
    if (m.y + m.h > oda.h + EPS) out.push({ id: m.id, mesaj: 'tavandan yüksek' });
    else if (!tesisatMi(m) && m.tip !== 'pencere' && m.tip !== 'nis' && m.y + m.h > tavanYuksekligi(proje, k) + EPS && !egikUygun(m, proje)) out.push({ id: m.id, mesaj: 'eğimli tavana sığmıyor' });
    // Kanadın açılma alanı: içe açılan kapıda kapı genişliği, çift kanatta yarısı kadar derin. Dışa açılan ve sürgülüde yok.
    if (m.tip === 'kapi' && m.kapiTip !== 'dis' && m.kapiTip !== 'surgu') {
      const alan = { ...yerelKutu(m, oda, 0, m.w, 0, m.kapiTip === 'cift' ? m.w / 2 : m.w), y0: m.y, y1: m.y + m.h };
      for (const o of moduller) {
        if (o.id === m.id || o.tip === 'sal_gizli' || tesisatMi(o) || ['pencere', 'kiris', 'sarkit', 'spot', 'plafonyer'].includes(o.tip)) continue;
        if (kesisir(alan, kutu(o, oda))) out.push({ id: o.id, mesaj: 'kapının açılma alanında' });
      }
    }
    // Sürgülü kapının kanadı açıklığın menteşe tarafındaki yanına kayar; o duvar parçası boş kalmalı
    if (m.tip === 'kapi' && m.kapiTip === 'surgu') {
      const kanat = m.w - 140, sol = m.mentese !== 'sag';
      const alan = { ...yerelKutu(m, oda, sol ? -kanat : m.w, sol ? 0 : m.w + kanat, 0, 90), y0: m.y, y1: m.y + m.h };
      for (const o of moduller) {
        if (o.id === m.id || o.tip === 'sal_gizli' || tesisatMi(o) || o.tip === 'kiris') continue;
        if (kesisir(alan, kutu(o, oda))) out.push({ id: o.id, mesaj: 'sürgülü kapının kayma alanında' });
      }
    }
    // Asma tavan duvar kenarlarında 150 mm düşüktür; duvardaki dolap bunun altına sığmalı
    if (proje.ayar?.asmaTavan && m.duvar !== 'ada' && /^(alt|ust|boy)_|^buzdolabi$|^panel_ya/.test(m.tip) && m.y + m.h > oda.h - 150 + EPS) {
      out.push({ id: m.id, mesaj: 'asma tavana sığmıyor' });
    }
    // Priz ve anahtar dolabın arkasında kalmamalı
    if (m.tip === 'priz' || m.tip === 'anahtar') {
      const k0 = kutu(m, oda);
      if (moduller.some(o => /^(alt|ust|boy)_|^buzdolabi$/.test(o.tip) && kesisir(k0, kutu(o, oda)))) out.push({ id: m.id, mesaj: 'dolabın arkasında kalıyor' });
    }
    // Çakışmalar: dolap pencere ya da kapıya denk geliyorsa bunu açıkça söyle; uyarı dolapta görünür, pencerede değil
    const cak = cakisanlar(m, moduller, oda);
    if (dolapGibi(m)) {
      if (pencereOnleri.some(e => kesisir(e.k, k))) out.push({ id: m.id, mesaj: 'pencerenin önünde' });
      if (cak.some(o => o.tip === 'kapi')) out.push({ id: m.id, mesaj: 'kapının önünde' });
      if (cak.some(o => o.tip !== 'pencere' && o.tip !== 'kapi')) out.push({ id: m.id, mesaj: 'başka modülle çakışıyor' });
    } else if (m.tip === 'pencere' || m.tip === 'kapi') {
      if (cak.some(o => !dolapGibi(o))) out.push({ id: m.id, mesaj: 'başka modülle çakışıyor' });
    } else if (cak.length) out.push({ id: m.id, mesaj: 'başka modülle çakışıyor' });
  }
  return out;
}
