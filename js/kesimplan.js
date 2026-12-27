// Kesim planı: kesim listesindeki levha parçalarını levhalara yerleştirir, levha sayısını ve doluluğu verir.
// İki yöntem: 'cnc' (başlangıç; yerleştirmeli CNC, parçalar serbest dizilir, fire en az: dizim.js) ve 'giyotin' (ebatlama makinesi: her kesim,
// kalan parçayı bir kenarından öbürüne ikiye böler).
// Bütün odaların parçaları birlikte planlanır; aynı malzeme, renk ve kalınlıktaki parçalar aynı levhalara girer.
import { kesimListesi } from './kesim.js';
import { odaGorunumleri } from './odalar.js';
import { projeAyarla } from './moduller.js';
import { uretimAyari, ozelTur } from './uretim.js';
import { renkAdi } from './renkler.js';
import { cncDizimi, enBuyukArtik } from './dizim.js';
import { damarSatirlari, DAMAR_YON } from './damar.js';

// Başlangıç payları kullanıcının yerleştirmeli CNC'sine göredir (2026-12-12, makinenin örnek program dosyası): parçalar arasında freze çapı
// kadar (6 mm; komşu parçalar tek kesimi paylaşır), levha kenarından parçaya 10 mm (4 mm temizleme + 6 mm freze). Önceki testere payı 4 mm idi.
export const PLAN_VARSAYILAN = { boy: 2800, en: 2100, testere: 6, kenar: 10, yon: 'kapak', yontem: 'cnc', duz: [] };
export const YONTEMLER = { cnc: 'CNC (serbest dizim, en az fire)', giyotin: 'Ebatlama makinesi (boydan boya kesim)' };
export const ARTIK_EN_AZ = 300; // iki kenarı da bundan büyük boş alan yeniden kullanılabilir artık sayılır (mm)
// duz: düz renkli olduğu işaretlenen kapak levhaları; bu levhalarda parçalar döndürülebilir
// Stoktaki artık parçalar: önceki işlerden kalan levha parçaları. Projeye ayrılanlar projenin içinde durur
// (p.ayar.kesim.artik = [{ id, malzeme, tur, renk, kalinlik, boy, en }]); kesim planı parçaları önce bunlara dizer, kalanı yeni levhaya.
// boy levhanın boyu (desen) yönündedir; artık enine uzun da olabilir.
export const ARTIK_SINIR = [150, 4200];
export function projeArtiklari(p) {
  const l = p.ayar?.kesim?.artik;
  if (!Array.isArray(l)) return [];
  const ol = v => Number.isFinite(Number(v)) && Number(v) >= ARTIK_SINIR[0] && Number(v) <= ARTIK_SINIR[1];
  return l.filter(a => a && typeof a.id === 'string' && ol(a.boy) && ol(a.en) && a.malzeme).map(a => ({ id: a.id, malzeme: a.malzeme, tur: a.tur || '', renk: a.renk, kalinlik: Number(a.kalinlik), boy: Math.round(a.boy), en: Math.round(a.en) }));
}
export const levhaAnahtari = s => [s.malzeme, s.tur || '', s.renk, s.kalinlik].join('|');
export const parcaYonu = (ayar, s) => ayar.duz.includes(levhaAnahtari(s)) ? 'serbest' : ayar.yon;
export const PLAN_SINIR = { boy: [1000, 4200], en: [600, 2200], testere: [0, 10], kenar: [0, 30] }; // [en az, en çok] mm
export const YONLER = { kapak: 'Kapaklar döndürülmez (desen yönü korunur)', hepsi: 'Hiçbir parça döndürülmez', serbest: 'Bütün parçalar döndürülebilir' };
export const CNC_PAY = { freze: 6, kenar: 10 }; // CNC makine dosyasının yerleşimi: parça arası freze çapı, kenardan en az 10 mm (makinekodu.js)
export const PLAN_MALZEME = ['Gövde', 'Kapak', 'Arkalık', 'Baza']; // levhadan kesilenler; tezgah ve cam plana girmez
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Projedeki kesim ayarı: eksik ya da sınır dışı değerler varsayılana ve sınıra çekilir
export function planAyari(p) {
  const k = p.ayar?.kesim || {}, a = {};
  for (const [ad, [az, cok]] of Object.entries(PLAN_SINIR)) {
    const v = Number(k[ad]);
    a[ad] = Number.isFinite(v) && k[ad] !== '' && k[ad] != null ? Math.min(cok, Math.max(az, Math.round(v))) : PLAN_VARSAYILAN[ad];
  }
  a.yon = YONLER[k.yon] ? k.yon : PLAN_VARSAYILAN.yon;
  a.yontem = YONTEMLER[k.yontem] ? k.yontem : PLAN_VARSAYILAN.yontem;
  if (k.damar && DAMAR_YON[k.damar]) a.damar = k.damar; // damar devamı (damar.js); seçilmemişse alan yoktur
  a.duz = Array.isArray(k.duz) ? k.duz.filter(x => typeof x === 'string') : [];
  if (a.en > a.boy) [a.boy, a.en] = [a.en, a.boy]; // boy her zaman uzun kenardır
  // malzemeye özel levha ölçüsü (levhakarsi.js): { levha anahtarı: { boy, en } }; yoksa alan yoktur
  const oz = Object.entries(k.olculer && typeof k.olculer === 'object' ? k.olculer : {}).map(([an, o]) => [an, { boy: Math.round(Number(o?.boy)), en: Math.round(Number(o?.en)) }]).filter(([, o]) => o.boy >= o.en && o.boy >= PLAN_SINIR.boy[0] && o.boy <= PLAN_SINIR.boy[1] && o.en >= PLAN_SINIR.en[0] && o.en <= PLAN_SINIR.en[1]).slice(0, 60);
  if (oz.length) a.olculer = Object.fromEntries(oz);
  return a;
}
// Bir levha grubunun ayarı: malzemeye özel ölçü seçildiyse o, yoksa genel ölçü
export const grupAyari = (ayar, anahtar) => ayar.olculer?.[anahtar] ? { ...ayar, ...ayar.olculer[anahtar] } : ayar;

// Tek deneme. parcalar: [{ w, h, don }] (w: levha boyu yönünde), W × H: kullanılabilir alan, k: testere payı.
// secim: boş alan seçimi ('kisa': kısa kenarı en iyi uyan, 'alan': alanı en iyi uyan)
// bolme: artan alanın bölünme kuralı ('kisaEksen', 'uzunEksen', 'azAlan', 'cokAlan')
function dene(parcalar, W, H, k, secim, bolme) {
  const levhalar = [];
  for (const q of parcalar) {
    let en = null;
    const bak = l => {
      for (let bi = 0; bi < l.bos.length; bi++) {
        const b = l.bos[bi];
        for (const don of q.don ? [false, true] : [false]) {
          const w = (don ? q.h : q.w) + k, h = (don ? q.w : q.h) + k;
          if (w > b.w + 1e-6 || h > b.h + 1e-6) continue;
          const puan = secim === 'kisa' ? Math.min(b.w - w, b.h - h) : b.w * b.h - w * h;
          if (!en || puan < en.puan) en = { l, bi, don, w, h, puan };
        }
      }
    };
    for (const l of levhalar) { bak(l); if (en) break; } // önce açılmış levhalar doldurulur
    if (!en) { const l = { bos: [{ x: 0, y: 0, w: W + k, h: H + k }], konan: [] }; levhalar.push(l); bak(l); }
    if (!en) return null;
    const b = en.l.bos[en.bi], sag = b.w - en.w, ust = b.h - en.h;
    en.l.bos.splice(en.bi, 1);
    en.l.konan.push({ q, x: b.x, y: b.y, w: en.w - k, h: en.h - k, don: en.don });
    // yatay bölme: üstte kalan parça boydan boya; dikey bölme: sağda kalan parça boydan boya
    const yatay = bolme === 'kisaEksen' ? sag <= ust : bolme === 'uzunEksen' ? sag > ust : bolme === 'azAlan' ? en.w * ust > sag * en.h : en.w * ust <= sag * en.h;
    const sagParca = { x: b.x + en.w, y: b.y, w: sag, h: yatay ? en.h : b.h }, ustParca = { x: b.x, y: b.y + en.h, w: yatay ? b.w : en.w, h: ust };
    for (const y of [sagParca, ustParca]) if (y.w > k + 1 && y.h > k + 1) en.l.bos.push(y);
  }
  return levhalar;
}

// Parçaları levhalara yerleştirir. parcalar: [{ boy, en, adet, don, ... }]; ayar: planAyari() çıktısı.
// Birkaç sıralama ve bölme kuralı denenir; en az levha kullanan, eşitlikte en büyük artık parçayı bırakan seçilir.
// Aynı girdi ikinci kez hesaplanmaz (etiket, maliyet ve CNC dosyası aynı planı ister).
const bellek = new Map();
export function yerlestir(parcalar, ayar) {
  const a = JSON.stringify([ayar.boy, ayar.en, ayar.testere, ayar.kenar, ayar.yontem, parcalar.map(s => [s.ad, s.boy, s.en, s.adet, !!s.don, ...(s.blok || s.kim ? [s.blok || 0, s.kim || 0] : [])])]);
  let y = bellek.get(a);
  if (!y) { y = yerlestir0(parcalar, ayar); if (bellek.size >= 40) bellek.delete(bellek.keys().next().value); bellek.set(a, y); }
  return { sigmayan: [...y.sigmayan], levhalar: y.levhalar.map(l => ({ ...l, konan: l.konan.map(c => ({ ...c })) })) };
}
function yerlestir0(parcalar, ayar) {
  const W = ayar.boy - 2 * ayar.kenar, H = ayar.en - 2 * ayar.kenar, k = ayar.testere;
  const tek = [], sigmayan = [];
  for (const s of parcalar) {
    const sigar = (s.boy <= W && s.en <= H) || (s.don && s.en <= W && s.boy <= H);
    if (!sigar) { sigmayan.push(s); continue; }
    for (let i = 0; i < (s.adet || 1); i++) tek.push({ w: s.boy, h: s.en, don: !!s.don, s });
  }
  if (!tek.length) return { levhalar: [], sigmayan };
  const siralar = [
    (a, b) => b.w * b.h - a.w * a.h || b.w - a.w,
    (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h,
    (a, b) => b.h - a.h || b.w - a.w,
    (a, b) => b.w - a.w || b.h - a.h,
  ];
  let iyi = ayar.yontem === 'giyotin' ? null : { l: cncDizimi(tek, W, H, k) };
  if (!iyi) for (const sira of siralar) {
    const dizi = [...tek].sort(sira);
    for (const secim of ['kisa', 'alan']) for (const bolme of ['kisaEksen', 'uzunEksen', 'azAlan', 'cokAlan']) {
      const l = dene(dizi, W, H, k, secim, bolme);
      if (!l) continue;
      const artik = Math.max(0, ...l.flatMap(x => x.bos.map(b => Math.max(0, b.w - k) * Math.max(0, b.h - k))));
      if (!iyi || l.length < iyi.l.length || (l.length === iyi.l.length && artik > iyi.artik)) iyi = { l, artik };
    }
  }
  const levhaAlan = ayar.boy * ayar.en / 1e6;
  return {
    sigmayan,
    levhalar: iyi.l.map(l => {
      const konan = l.konan.flatMap(c => { const s = c.q.s, x = c.x + ayar.kenar, y = c.y + ayar.kenar;
        return s.blok ? s.blok.map(b => ({ x: x + b.dx, y: y + b.dy, w: b.boy, h: b.en, don: false, ad: b.ad, boy: b.boy, en: b.en, kim: b.kim, blok: s.ad })) : [{ x, y, w: c.w, h: c.h, don: c.don, ad: s.ad, boy: s.boy, en: s.en, ...(s.kim ? { kim: s.kim } : {}) }]; });
      const dolu = konan.reduce((t, c) => t + c.w * c.h, 0) / 1e6;
      const b = enBuyukArtik(l.konan, W, H, k), artik = b && Math.min(b.w, b.h) >= ARTIK_EN_AZ ? { x: b.x + ayar.kenar, y: b.y + ayar.kenar, w: Math.floor(b.w), h: Math.floor(b.h) } : null;
      return { konan, artik, dolu: Math.round(dolu * 100) / 100, doluluk: Math.round(dolu / levhaAlan * 100) };
    }),
  };
}

// Projenin (bütün odaların) kesim planı
// ekler: birlikte planlanacak başka projeler (toplu iş: aynı renk ve kalınlıktaki parçalar aynı levhalara dağılır, fire azalır).
// Ek proje varken parça adının sonuna projenin kısa adı yazılır. Levha ölçüsü ve paylar ana projenin ayarıdır.
export function kesimPlani(p, ekler = []) {
  const ayar = planAyari(p), m = new Map();
  const kisa = q => String(q.ad || 'proje').trim().slice(0, 12);
  for (const q of [p, ...ekler]) for (const g of odaGorunumleri(q)) {
    const liste = kesimListesi(g.proje).satirlar, D = ayar.damar ? damarSatirlari(g.proje, ayar, g.ad || '', ekler.length ? ` · ${kisa(q)}` : '') : null;
    for (const s of liste) {
      if (!PLAN_MALZEME.includes(s.malzeme)) continue;
      const a = [s.malzeme, s.tur || '', s.renk, s.kalinlik].join('|'); // malzeme türü farklı parçalar aynı levhaya girmez
      const grup = m.get(a) || m.set(a, { malzeme: s.malzeme, tur: s.tur || '', renk: s.renk, kalinlik: s.kalinlik, parcalar: [] }).get(a);
      if (D?.has(a) && s.moduller?.length) { if (D.get(a).length) grup.parcalar.push(...D.get(a).splice(0)); continue; } // damarlı kapaklar bloklarıyla
      const yon = parcaYonu(ayar, s), don = yon === 'serbest' || (yon === 'kapak' && s.malzeme !== 'Kapak');
      grup.parcalar.push({ ad: ekler.length ? `${s.ad} · ${kisa(q)}` : s.ad, boy: s.boy, en: s.en, adet: s.adet, don });
    }
  }
  projeAyarla(p.ayar);
  const U = uretimAyari(p);
  const stok = projeArtiklari(p);
  const gruplar = [...m.values()].sort((a, b) => PLAN_MALZEME.indexOf(a.malzeme) - PLAN_MALZEME.indexOf(b.malzeme) || String(a.tur).localeCompare(b.tur) || String(a.renk).localeCompare(b.renk) || b.kalinlik - a.kalinlik).map(g => {
    const ga = grupAyari(ayar, levhaAnahtari(g)), levhaAlan = ga.boy * ga.en / 1e6;
    // önce projeye ayrılan artıklar: büyükten küçüğe, her artığa en çok dolduran yerleşim
    const kalan = g.parcalar.map(s => ({ ...s })), stokLevha = [];
    for (const a of stok.filter(a => levhaAnahtari(a) === levhaAnahtari(g)).sort((x, z) => z.boy * z.en - x.boy * x.en)) {
      const bekleyen = kalan.filter(s => s.adet > 0);
      if (!bekleyen.length) break;
      const ys = yerlestir(bekleyen, { ...ayar, boy: a.boy, en: a.en });
      if (!ys.levhalar.length) continue;
      const l = ys.levhalar.reduce((e, x) => x.dolu > e.dolu ? x : e);
      for (const c of l.konan) { const s = kalan.find(s => s.adet > 0 && (c.blok ? s.ad === c.blok : s.ad === c.ad && s.boy === c.boy && s.en === c.en && (s.kim || '') === (c.kim || ''))); if (s) s.adet--; }
      stokLevha.push({ ...l, stok: a.id, olcu: { boy: a.boy, en: a.en }, doluluk: Math.round(l.dolu / (a.boy * a.en / 1e6) * 100) });
    }
    const y = yerlestir(stokLevha.length ? kalan.filter(s => s.adet > 0) : g.parcalar, ga);
    const hepsi = [...y.levhalar, ...stokLevha];
    const adet = hepsi.reduce((t, l) => t + l.konan.length, 0), alan = hepsi.reduce((t, l) => t + l.dolu, 0);
    const artik = hepsi.reduce((t, l) => t + (l.artik ? l.artik.w * l.artik.h / 1e6 : 0), 0), brut = y.levhalar.length * levhaAlan + stokLevha.reduce((t, l) => t + l.olcu.boy * l.olcu.en / 1e6, 0);
    const artiksiz = stokLevha.length ? yerlestir(g.parcalar, ga).levhalar.length : y.levhalar.length; // artık kullanılmasaydı kaç yeni levha
    return { olcu: { boy: ga.boy, en: ga.en }, stokLevha, artiksiz, anahtar: levhaAnahtari(g), ham: g.parcalar, artik: Math.round(artik * 100) / 100, fire: brut > artik ? Math.max(0, Math.round((1 - alan / (brut - artik)) * 100)) : 0, malzeme: g.malzeme, tur: g.tur, ad: g.malzeme + (ozelTur(g, U) ? ' · ' + g.tur : ''), renk: g.renk, kalinlik: g.kalinlik, levhalar: y.levhalar, sigmayan: y.sigmayan, adet, alan: Math.round(alan * 100) / 100,
      doluluk: brut ? Math.round(alan / brut * 100) : 0 };
  });
  // parça numarası: kesim sırasıyla (malzeme, levha, yerleşim); parça etiketleri aynı numarayı taşır
  // levhanın CNC programının adı: proje, sıra ve levha türü (makinekodu.js aynı adla yazar)
  let no = 0, sira = 0;
  // stoktaki artıklardan kesilenler yeni levhalardan sonra gelir
  for (const g of gruplar) for (const l of [...g.levhalar, ...g.stokLevha]) { l.program = programAdi(p, g, ++sira); for (const c of l.konan) c.no = ++no; }
  return { ayar, gruplar, levha: gruplar.reduce((t, g) => t + g.levhalar.length, 0), stok: gruplar.reduce((t, g) => t + g.stokLevha.length, 0) };
}
// Döndürülmeyen kapak levhası düz renk olsaydı (parçalar dönebilseydi) kaç levha yeterdi; kazanç yoksa 0
export function duzRenkKazanci(g, ayar) {
  if (g.malzeme !== 'Kapak' || g.levhalar.length < 2 || !g.ham.some(s => !s.don) || g.ham.some(s => s.blok)) return 0;
  const n = yerlestir(g.ham.map(s => ({ ...s, don: true })), ayar).levhalar.length;
  return n < g.levhalar.length ? n : 0;
}

// CNC programının adı: büyük harf, Türkçe harfsiz, yalnız harf, rakam ve tire (örnek: ORNEK-MUTFAK-L03-GOVDE-ANTRASIT-18)
const TRH = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' };
const duzAd = (s, n) => {
  const t = String(s ?? '').replace(/[çÇğĞıİöÖşŞüÜ]/g, c => TRH[c]).toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  if (t.length <= n) return t;
  const i = t.slice(0, n + 1).lastIndexOf('-'); // kelime ortasından kesilmez
  return (i > 0 ? t.slice(0, i) : t.slice(0, n)).replace(/-+$/, '');
};
export function programAdi(p, g, sira) {
  const renk = renkAdi(g.renk) || String(g.renk || '').replace('#', '');
  return [duzAd(p.ad, 16) || 'PROJE', 'L' + String(sira).padStart(2, '0'), duzAd([g.malzeme, renk, g.kalinlik].join(' '), 28)].filter(Boolean).join('-');
}

// Bir levhanın çizimi (ölçüler mm; boy yatay)
export function levhaSvg(l, ayar) {
  const B = ayar.boy, E = ayar.en;
  let s = `<svg class="levha" viewBox="-12 -12 ${B + 24} ${E + 24}" role="img" aria-label="Levha yerleşimi"><rect class="lv" x="0" y="0" width="${B}" height="${E}"/>`;
  if (l.artik) {
    const q = l.artik, f = Math.min(64, q.h * 0.3, q.w / 12), d = q.h > q.w * 1.6 ? ` transform="rotate(-90 ${q.x + q.w / 2} ${q.y + q.h / 2})"` : '', f1 = d ? Math.min(64, q.w * 0.3, q.h / 12) : f;
    s += `<rect class="artik" x="${q.x}" y="${q.y}" width="${q.w}" height="${q.h}"/><text class="prAd" x="${q.x + q.w / 2}" y="${q.y + q.h / 2}" font-size="${f1.toFixed(1)}"${d}>artık ${q.w} × ${q.h}</text>`;
  }
  const bl = new Map(); // damar blokları: kesik çizgili çerçeve
  for (const c of l.konan) if (c.blok) { const b = bl.get(c.blok) || bl.set(c.blok, [1e9, 1e9, 0, 0]).get(c.blok); b[0] = Math.min(b[0], c.x); b[1] = Math.min(b[1], c.y); b[2] = Math.max(b[2], c.x + c.w); b[3] = Math.max(b[3], c.y + c.h); }
  for (const c of l.konan) {
    s += `<rect class="pr" x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}"/>`;
    const dik = c.h > c.w * 1.3, uz = dik ? c.h : c.w, kisa = dik ? c.w : c.h; // dar ve uzun parçada yazı kenar boyunca döner
    const olcu = `${c.boy} × ${c.en}`, noYazi = c.no ? `${c.no} · ` : '';
    const fs = Math.min(58, kisa * 0.42, uz / ((noYazi.length + olcu.length) * 0.6));
    if (fs < 17) { // ölçü sığmayan küçük parçada yalnızca numara
      const f2 = c.no ? Math.min(40, kisa * 0.7, uz / (String(c.no).length * 0.62)) : 0;
      if (f2 >= 9) { const dn = c.h > c.w * 1.3 && c.w < f2 * String(c.no).length * 0.62 ? ` transform="rotate(-90 ${c.x + c.w / 2} ${c.y + c.h / 2})"` : ''; s += `<text class="prNo" x="${c.x + c.w / 2}" y="${c.y + c.h / 2}" font-size="${f2.toFixed(1)}"${dn}>${c.no}</text>`; }
      continue;
    }
    const cx = c.x + c.w / 2, cy = c.y + c.h / 2, don = dik ? ` transform="rotate(-90 ${cx} ${cy})"` : '';
    const adSigar = kisa >= fs * 2.5, ad = adSigar ? String(c.ad).slice(0, Math.max(3, Math.floor(uz / (fs * 0.5)))) : '';
    if (ad) s += `<text class="prAd" x="${cx}" y="${cy - fs * 0.62}" font-size="${(fs * 0.78).toFixed(1)}"${don}>${kac(ad)}</text>`;
    s += `<text class="prOlcu" x="${cx}" y="${cy + (ad ? fs * 0.55 : 0)}" font-size="${fs.toFixed(1)}"${don}>${c.no ? `<tspan class="prNo">${c.no}</tspan> · ` : ''}${olcu}</text>`;
  }
  for (const b of bl.values()) s += `<rect class="damarBlok" x="${b[0]}" y="${b[1]}" width="${b[2] - b[0]}" height="${b[3] - b[1]}"/>`;
  return s + '</svg>';
}

// Artık stoğu bölümü (ekranda; baskıya çıkmaz): bu projenin malzemelerine uyan artıklar, projede kullanma, elle ekleme, silme
const artikYazi = s => `${s.boy} × ${s.en} mm`;
function artikDugmesi(g, q, stok, p) {
  const var_ = stok.some(s => levhaAnahtari(s) === g.anahtar && s.boy === q.w && s.en === q.h && s.kaynak === (p.ad || ''));
  return `<p class="yazdirma artikEkle">${var_ ? 'Bu artık stokta.' : ''}<button type="button" data-stok-ekle="${kac(JSON.stringify({ malzeme: g.malzeme, tur: g.tur, renk: g.renk, kalinlik: g.kalinlik, boy: q.w, en: q.h }))}">${var_ ? 'Bir daha ekle' : 'Artığı stoğa ekle'} (${q.w} × ${q.h})</button></p>`;
}
function artikBolumu(p, plan, stok) {
  const ayrilan = new Set(projeArtiklari(p).map(a => a.id));
  const gruplar = plan.gruplar;
  const satir = s => {
    const baska = s.proje && s.proje !== p.id && !ayrilan.has(s.id);
    return `<li><label class="onay duz"><input type="checkbox" data-stok-kullan="${kac(s.id)}"${ayrilan.has(s.id) ? ' checked' : ''}> <b>${artikYazi(s)}</b>${s.kaynak ? ` <small>· ${kac(s.kaynak)}</small>` : ''}${baska ? ` <small class="uyariYazi">· “${kac(s.projeAd || 'başka proje')}” işine ayrılmış</small>` : ''}</label><button type="button" class="tehlike" data-stok-sil="${kac(s.id)}" title="Kesildi ya da artık yok: stoktan çıkarır">Stoktan düş</button></li>`;
  };
  const uyan = gruplar.map(g => ({ g, l: stok.filter(s => levhaAnahtari(s) === g.anahtar) })).filter(x => x.l.length);
  const silinmis = projeArtiklari(p).filter(a => !stok.some(s => s.id === a.id));
  const diger = stok.filter(s => !gruplar.some(g => g.anahtar === levhaAnahtari(s)));
  const grupSec = `<select data-stok-alan="grup">${gruplar.map((g, i) => `<option value="${i}">${kac(g.ad)} ${g.kalinlik} mm${renkAdi(g.renk) ? ' · ' + kac(renkAdi(g.renk)) : ''}</option>`).join('')}</select>`;
  return `<div class="kagitAyar yazdirma artikStok"><h2 class="araBaslik">Artık stoğu</h2>
    <p class="aciklama">Önceki işlerden kalan levha parçaları. İşaretlediğiniz artıklar bu projede önce kullanılır; parçalar sığmazsa yeni levhaya geçer. Kestikten sonra “Stoktan düş” deyin.</p>
    ${uyan.length ? uyan.map(({ g, l }) => `<h3>${renkKutu(g.renk)}${kac(g.ad)} ${g.kalinlik} mm</h3><ul class="artikListe">${l.map(satir).join('')}</ul>`).join('') : '<p class="aciklama">Bu projenin malzemelerine uyan artık stokta yok.</p>'}
    ${silinmis.length ? `<ul class="artikListe">${silinmis.map(a => `<li><label class="onay duz"><input type="checkbox" data-stok-kullan="${kac(a.id)}" checked> ${artikYazi(a)} <small class="uyariYazi">· stoktan düşülmüş; plandan çıkarmak için işareti kaldırın</small></label></li>`).join('')}</ul>` : ''}
    ${gruplar.length ? `<div class="artikYeni"><b>Elle ekle:</b> ${grupSec}<label class="alan"><span>Boy</span><input type="number" min="${ARTIK_SINIR[0]}" max="${ARTIK_SINIR[1]}" data-stok-alan="boy" inputmode="numeric"><em>mm</em></label><label class="alan"><span>En</span><input type="number" min="${ARTIK_SINIR[0]}" max="${ARTIK_SINIR[1]}" data-stok-alan="en" inputmode="numeric"><em>mm</em></label><button type="button" data-stok-elle="1">Stoğa ekle</button></div>` : ''}
    ${diger.length ? `<details><summary>Başka malzemelerin artıkları (${diger.length})</summary><ul class="artikListe">${diger.map(s => `<li><span>${renkKutu(s.renk)}${kac(s.malzeme)} ${s.kalinlik} mm · <b>${artikYazi(s)}</b>${s.kaynak ? ` <small>· ${kac(s.kaynak)}</small>` : ''}</span><button type="button" class="tehlike" data-stok-sil="${kac(s.id)}">Stoktan düş</button></li>`).join('')}</ul></details>` : ''}
  </div>`;
}

// Damar devamı seçiliyken özetin altındaki açıklama
function damarNotu(plan) {
  const n = new Set(plan.gruplar.flatMap(g => [...g.levhalar, ...g.stokLevha].flatMap(l => l.konan.filter(c => c.blok).map(c => c.blok)))).size;
  return n ? `<p class="aciklama"><b>Damar devamı:</b> ${n} blok. Kesik çizgili çerçevedeki kapaklar levhadan yan yana çıkar, desen birinden öbürüne sürer. Etiketteki dolap numarasına göre takın: ölçüsü aynı kapakların yerini değiştirirseniz desen bozulur. Fire artabilir.</p>`
    : '<p class="aciklama"><b>Damar devamı:</b> bu projede birlikte kesilecek ahşap desenli kapak yok. Düz renkte bu ayarın etkisi olmaz.</p>';
}

const renkKutu = r => r ? `<i class="renkKutu" style="background:${kac(r)}"></i>` : '';

// Yazdırılabilir sayfalar: özet ve ayarlar, sonra her levha bir sayfa
// ekler: birlikte planlanan projeler; kitaplik: seçilebilecek projeler [{ id, ad, secili }] (ekranda işaret kutuları olarak görünür)
// stok: artık stoğu [{ id, malzeme, tur, renk, kalinlik, boy, en, kaynak, proje, projeAd, tarih }] (verilirse ekranda stok bölümü çıkar)
export function kesimPlaniSayfa(p, ekler = [], kitaplik = [], stok = null, tasarruf = '') { // tasarruf: yazı ya da plan => yazı
  const plan = kesimPlani(p, ekler), a = plan.ayar, tarih = new Date().toLocaleDateString('tr-TR');
  const cncAyni = !ekler.length && a.testere === CNC_PAY.freze && a.kenar >= CNC_PAY.kenar; // CNC makine dosyası bu planla aynı yerleşimi kullanır
  const baslik = alt => `<header><h1>${kac(p.ad)}</h1><span>${alt}</span><span>${tarih}</span></header>`;
  const sayi = (ad, etiket, birim = 'mm') => `<label class="alan"><span>${etiket}</span><input type="number" data-plan="${ad}" value="${a[ad]}" min="${PLAN_SINIR[ad][0]}" max="${PLAN_SINIR[ad][1]}" step="1" inputmode="numeric"><em>${birim}</em></label>`;
  const ayarHtml = `<form class="kagitAyar yazdirma" onsubmit="return false">
      ${sayi('boy', 'Levha boyu')}${sayi('en', 'Levha eni')}${sayi('testere', 'Testere payı')}${sayi('kenar', 'Kenar payı')}
      <label class="alan genis"><span>Kesim yöntemi</span><select data-plan="yontem">${Object.entries(YONTEMLER).map(([k, v]) => `<option value="${k}"${k === a.yontem ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="alan genis"><span>Desen yönü</span><select data-plan="yon">${Object.entries(YONLER).map(([k, v]) => `<option value="${k}"${k === a.yon ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
      <label class="alan genis"><span>Damar devamı</span><select data-plan="damar">${Object.entries(DAMAR_YON).map(([k, v]) => `<option value="${k}"${k === (a.damar || '') ? ' selected' : ''}>${v}</option>`).join('')}</select></label>
    </form>` + (kitaplik.length ? `<div class="kagitAyar yazdirma planEk"><b>Birlikte planla:</b>${kitaplik.map(k => `<label class="onay duz"><input type="checkbox" data-planek="${kac(k.id)}"${k.secili ? ' checked' : ''}> ${kac(k.ad)}</label>`).join('')}</div>` : '')
    + (ekler.length ? `<p class="aciklama"><b>${ekler.length + 1} proje birlikte planlandı:</b> ${[p, ...ekler].map(q => kac(q.ad)).join(' · ')}. Parçaların üstünde hangi projeye ait olduğu yazar.</p>` : '');
  const stokHtml = stok ? artikBolumu(p, plan, stok) : '';
  if (!plan.gruplar.length) return `<section class="sayfa">${baslik('Kesim planı')}${ayarHtml}<p class="aciklama">Bu projede levhadan kesilecek parça yok.</p></section>`;
  const sigmayan = plan.gruplar.flatMap(g => g.sigmayan.map(s => `${g.ad} ${g.kalinlik} mm — ${s.ad} ${s.boy} × ${s.en} mm${s.adet > 1 ? ` (${s.adet} adet)` : ''}`));
  const m2 = v => v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const duzler = a.yon === 'kapak' ? plan.gruplar.filter(g => g.malzeme === 'Kapak' && g.levhalar.length) : []; // ahşap desenli olmayan kapak levhası kullanıcı işaretlerse döndürülür
  let h = `<section class="sayfa">${baslik('Kesim planı — özet')}${ayarHtml}
    <table class="kesimOzet"><thead><tr><th>Malzeme</th><th>Kalınlık</th><th>Parça</th><th>Parça alanı (m²)</th><th>Levha</th><th>Doluluk</th><th>Artık (m²)</th><th>Fire</th></tr></thead><tbody>`
    + plan.gruplar.map(g => `<tr><td>${renkKutu(g.renk)}${kac(g.ad)}</td><td>${g.kalinlik}</td><td>${g.adet}</td><td>${g.alan.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td>${g.levhalar.length}${a.olculer ? ` <small>(${g.olcu.boy} × ${g.olcu.en})</small>` : ''}</td><td>%${g.doluluk}</td><td>${g.artik ? m2(g.artik) : '—'}</td><td>%${g.fire}</td></tr>`).join('')
    + `</tbody><tfoot><tr><th>Toplam</th><th></th><th>${plan.gruplar.reduce((t, g) => t + g.adet, 0)}</th><th>${plan.gruplar.reduce((t, g) => t + g.alan, 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</th><th>${plan.levha}</th><th></th><th>${m2(plan.gruplar.reduce((t, g) => t + g.artik, 0))}</th><th></th></tr></tfoot></table>
    ${duzler.length ? `<div class="kagitAyar yazdirma planEk"><b>Düz renk kapaklar:</b>${duzler.map(g => { const n = duzRenkKazanci(g, grupAyari(a, g.anahtar)); return `<label class="onay duz"><input type="checkbox" data-planduz="${kac(g.anahtar)}"${a.duz.includes(g.anahtar) ? ' checked' : ''}> ${renkKutu(g.renk)}${kac(renkAdi(g.renk) || g.ad)} ${g.kalinlik} mm: parçalar döndürülebilir${n ? ` <b>(${g.levhalar.length} yerine ${n} levha)</b>` : ''}</label>`; }).join('')}</div>` : ''}
    ${plan.stok ? `<p class="aciklama"><b>Stoktaki artıklar kullanıldı:</b> ${plan.gruplar.filter(g => g.stokLevha.length).map(g => `${kac(g.ad)} ${g.kalinlik} mm: ${g.stokLevha.length} artıktan ${g.stokLevha.reduce((t, l) => t + l.konan.length, 0)} parça, yeni levha ${g.artiksiz > g.levhalar.length ? `<b>${g.artiksiz} yerine ${g.levhalar.length}</b>` : `sayısı değişmedi (${g.levhalar.length})`}`).join(' · ')}. Levha sayısı yalnızca yeni levhalardır; artık sayfaları en sondadır.</p>` : ''}
    ${a.damar ? damarNotu(plan) : ''}
    ${stokHtml}
    ${typeof tasarruf === 'function' ? tasarruf(plan) : tasarruf}
    ${sigmayan.length ? `<h2 class="araBaslik">Levhaya sığmayan parçalar</h2><ul class="duzListe">${sigmayan.map(s => `<li>${kac(s)}</li>`).join('')}</ul><p class="aciklama">Bu parçalar plana girmedi: ekli yapılır ya da daha büyük levha seçilir.</p>` : ''}
    <p class="aciklama"><b>Plan nasıl okunur.</b> Levha ${a.boy} × ${a.en} mm${a.olculer ? ' (malzemeye özel ölçüler tablodadır)' : ''}; dört kenardan ${a.kenar} mm temizleme payı, parçalar arasında ${a.testere} mm testere payı bırakılır. Parçaların üstündeki ölçü bitmiş ölçüdür (boy × en, mm).
      ${a.yontem === 'giyotin' ? 'Yerleşim ebatlama makinesine uygundur: her kesim parçayı bir kenardan öbürüne böler.' : 'Parçalar CNC için serbest dizilmiştir; ebatlama makinesinde kesecekseniz yukarıdan “Ebatlama makinesi”ni seçin.'}
      <b>Artık:</b> her levhada kalan, iki kenarı da en az ${ARTIK_EN_AZ} mm olan en büyük parça; saklanıp yeniden kullanılır. <b>Fire:</b> artık ayrıldıktan sonra talaşa ve kırpıntıya giden pay. Levhanın boyu yataydır; döndürülmeyen parçalarda parçanın boyu levhanın boyu yönündedir (desen yönü).
      Ölçünün önündeki kalın sayı parça numarasıdır; “Parça etiketleri” aynı numarayı taşır.
      ${cncAyni ? 'CNC makine dosyası (“Dışa aktar › CNC makine dosyası”) bu planın aynısıdır: her levha sayfasının altında o levhanın program adı yazar.' : `CNC makine dosyası parçaları ${CNC_PAY.freze} mm freze payıyla ve kenardan en az ${CNC_PAY.kenar} mm bırakarak ayrıca yerleştirir; bu plan onunla aynı değildir (aynı olması için testere payını ${CNC_PAY.freze}, kenar payını en az ${CNC_PAY.kenar} mm yapın${ekler.length ? ', başka projeyle birlikte planlamayın' : ''}).`} Doluluk, parça alanının levha alanına oranıdır. Tezgah, cam ve kavisli parçalar plana girmez. Plan bir öneridir; kesimden önce ölçüleri kesim listesiyle karşılaştırın.</p></section>`;
  for (const g of plan.gruplar) g.levhalar.forEach((l, i) => {
    h += `<section class="sayfa levhaSayfa">${baslik(`${renkKutu(g.renk)}${kac(g.ad)} ${g.kalinlik} mm — levha ${i + 1} / ${g.levhalar.length}`)}
      ${levhaSvg(l, { ...a, ...g.olcu })}<p class="aciklama">${l.konan.length} parça · doluluk %${l.doluluk}${l.artik ? ` · artık ${l.artik.w} × ${l.artik.h} mm` : ''} · levha ${g.olcu.boy} × ${g.olcu.en} mm${cncAyni ? ` · CNC programı <b>${kac(l.program)}</b>` : ''}</p>${stok && l.artik ? artikDugmesi(g, l.artik, stok, p) : ''}</section>`;
  });
  for (const g of plan.gruplar) g.stokLevha.forEach((l, i) => {
    h += `<section class="sayfa levhaSayfa">${baslik(`${renkKutu(g.renk)}${kac(g.ad)} ${g.kalinlik} mm — stoktaki artık A${i + 1} / ${g.stokLevha.length}`)}
      ${levhaSvg(l, { ...a, ...l.olcu })}<p class="aciklama">Stoktan artık ${l.olcu.boy} × ${l.olcu.en} mm · ${l.konan.length} parça · doluluk %${l.doluluk}${l.artik ? ` · yeniden kalan ${l.artik.w} × ${l.artik.h} mm` : ''}${cncAyni ? ` · CNC programı <b>${kac(l.program)}</b>` : ''}</p>${stok && l.artik ? artikDugmesi(g, l.artik, stok, p) : ''}</section>`;
  });
  return h;
}
