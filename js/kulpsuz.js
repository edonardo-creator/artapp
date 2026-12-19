// Ayrı kulp takılmayan dolaplar: gola profili (tezgâh altında L, çekmece ve kapak arasında C, boy dolabın yanında dikey) ve kapağın kendi
// kulpu (J kulp, 45° pahlı kenar, parmak oyması). Burada yalnızca ölçü kuralları, renkler ve biçimler vardır; hiçbir şey çizilmez.
// Parçaları moduller.js kurar, 3B ağını sahne.js çizer, işlemleri isleme.js yazar, menüsü kulpmenu.js'tedir.
//
// Gola ölçüleri atölyenin kendi çizim kütüphanesindendir: L profil 53, C profil 68 mm yüksek, ikisi de 26 mm derin; ön yüzler profile 14 mm biner,
// aralarında 40 mm tutma boşluğu kalır. Üretici kataloglarındaki ölçüler buna yakındır (L 48–58, C 65–75, derinlik 21–27 mm).
// Kayıtlar:
//   ayar.gola  = { olcu: 2, renk, L, C, der, ust, ara, cekmece: 'her' | 'iki', ustKapak: 'basac' | 'sarkik' }   bütün proje
//   modül.gola = { renk, cekmece, ustKapak, dikey: 'sol' | 'sag' }                                             yalnız o dolap
//   ayar.kendin = { jDer, jYuk, pahBosluk, oymaGen, oymaYuk }, modül.kendin = { kapak: 'ust' | 'alt' | 'yan', cekmece: 'ust' | 'alt' }
// ayar.gola.olcu yoksa gola eski çizimdedir (30 ve 24 mm'lik şerit): önceden golayla kurulmuş projelerin kapak ölçüsü kendiliğinden değişmez.
import { kulpAdi, kulpBilgisi } from './kulplar.js';

// [kod, ad, renk, çizim malzemesi]: inox fırçalı, krom parlak metal, siyah mat eloksal
export const GOLA_RENKLERI = [['inox', 'Inox', '#AEB2B5', 'inox'], ['siyah', 'Siyah', '#161616', 'koyu'], ['krom', 'Krom', '#C9CCCF', 'krom']];
export const GOLA_SURUM = 2;
export const GOLA_OLCU = { L: 53, C: 68, der: 26, ust: 40, ara: 40 };
// [en küçük, en büyük, ad]
export const GOLA_SINIR = { L: [35, 90, 'L profil yüksekliği'], C: [45, 110, 'C profil yüksekliği'], der: [15, 40, 'Profil derinliği'], ust: [25, 60, 'Tezgah altı boşluk'], ara: [25, 60, 'İki ön yüz arası boşluk'] };
export const GOLA_HAZIR = [['53 / 68 mm', { L: 53, C: 68 }, 'Atölyenizin çizim kütüphanesindeki ölçü'], ['58 / 73 mm', { L: 58, C: 73 }, 'Yaygın ikinci ölçü']];
export const GOLA_DIKEY = 30; // iki boy dolabın arasında duran dikey profilin eni (mm)
export const GOLA_YAN_PAY = 12; // dikey profilde yan panelin önden kısaldığı ölçü: parmak kapağın arkasına girer (mm)
export const SARKIK_OLUR = new Set(['ust_kapak', 'ust_cam', 'ozel_ust']); // altında dolap ya da cihaz duran üst sıralarda kapak aşağı sarkmaz
export const KAPAK_SARKMA = 20; // üst dolapta alttan tutmak için kapağın gövdenin altına indiği ölçü (mm)
const sinirli = (v, [a, b], yedek) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : yedek; };
const renkKodu = k => GOLA_RENKLERI.some(r => r[0] === k) ? k : '';

// Projenin gola ayarı (eksikler tamamlanmış). yeni: gerçek ölçülü profil; değilse önceki şerit çizimi
export function golaAyari(ayar) {
  const g = ayar?.gola && typeof ayar.gola === 'object' ? ayar.gola : {}, o = {};
  for (const k of Object.keys(GOLA_OLCU)) o[k] = sinirli(g[k], GOLA_SINIR[k], GOLA_OLCU[k]);
  o.ust = Math.min(o.ust, o.L - 8); o.ara = Math.min(o.ara, o.C - 16); // ön yüz profilin dudağını her zaman örter
  return { ...o, yeni: Number(g.olcu) >= GOLA_SURUM, renk: renkKodu(g.renk), cekmece: g.cekmece === 'iki' ? 'iki' : 'her', ustKapak: g.ustKapak === 'sarkik' ? 'sarkik' : 'basac' };
}
// Dolabın gola rengi: kendi seçimi, yoksa projenin; hiçbiri yoksa yeni ölçüde siyah, eski çizimde önceki koyu gri (null)
export function golaRengi(m, A) {
  const kod = renkKodu(m?.gola?.renk) || A.renk || (A.yeni ? 'siyah' : ''), r = GOLA_RENKLERI.find(e => e[0] === kod);
  return r ? { kod, ad: r[1], renk: r[2], mat: r[3] } : null;
}
export const golaSecimi = (m, A, alan) => m?.gola?.[alan] || A[alan]; // cekmece | ustKapak
// C profili gelen çekmece araları (0: en alttaki iki çekmecenin arası). 'iki': bir profil iki çekmeceye hizmet eder (alttaki üst, üstteki alt
// kenarından tutulur); tek sayıda çekmecede en üstteki tezgâh altındaki L profilden açılır
export function golaAralari(n, kural) { const s = new Set(); for (let i = 0; i < n - 1; i++) if (kural !== 'iki' || i % 2 === 0) s.add(i); return s; }
// Profilin gövdede oturduğu yükseklik aralığı (kertme): L'de üst hizasından aşağı, C'de boşluğun ortasında. y0, y1: görünen boşluk
export const golaKertme = (tip, y0, y1, A) => tip === 'L' ? [y1 - A.L, y1] : [(y0 + y1) / 2 - A.C / 2, (y0 + y1) / 2 + A.C / 2];

// Profilin kesiti kutularla (2 mm et): { x, y, z, sx, sy, sz }, modül ekseninde. g: 'Gola kanalı' parçası
export function golaKutulari(g) {
  const e = 2, out = [], D = g.der;
  if (g.gola === 'D') { // dikey: arkada sırt, iki yanda kulak
    const z = g.z;
    return [[g.x, g.y, z, g.sx, g.sy, e], [g.x, g.y, z, e, g.sy, D], [g.x + g.sx - e, g.y, z, e, g.sy, D]].map(([x, y, zz, sx, sy, sz]) => ({ x, y, z: zz, sx, sy, sz }));
  }
  const [a, b] = g.kert, yana = g.bakis, boy = yana ? g.sz : g.sx, u0 = yana ? g.z : g.x;
  const arka = yana === 'x-' ? g.x + g.sx - D : yana ? g.x : g.z; // profilin gövdeye bakan yüzü (x− yönünde ayna)
  // w: arkadan öne uzaklık
  const k = (w, y, kal, yuk) => {
    if (yuk <= 0) return;
    if (!yana) out.push({ x: u0, y, z: arka + w, sx: boy, sy: yuk, sz: kal });
    else out.push({ x: yana === 'x+' ? arka + w : g.x + g.sx - w - kal, y, z: u0, sx: kal, sy: yuk, sz: boy });
  };
  k(0, a, e, b - a); // sırt
  k(0, a, D, e); k(0, b - e, D, e); // alt ve üst tabla
  k(D - e, a, e, Math.max(4, g.y - a - 1)); // alttaki ön yüzün arkasında kalan dudak
  if (g.gola === 'C') k(D - e, g.y + g.sy + 1, e, b - g.y - g.sy - 1); // üstteki ön yüzün arkasındaki dudak
  return out;
}

// ---- Kendinden kulp ---------------------------------------------------------------
// J kulp: kapağın ön yüzünde, kenar boyunca oluk; arkada kalan et kapağın tam boyundadır. 45° pah: kapağın arkasından kenara doğru eğik kesim,
// kapak o kenarda parmak boşluğu kadar kısa yapılır. Parmak oyması: kenarın ortasında boydan boya açık kertik.
// Başlangıç ölçüleri üretilecek bıçağa göre değiştirilir: oluk 10 × 20 mm (satılan parmak oluğu bıçakları 10 mm derin, 19–22 mm yüksektir);
// oyma 35 mm, arkasındaki 18 mm gövdeden sonra parmağa yer kalsın diye.
export const KENDIN_TURLERI = { jkulp: 'J kulp', pah: '45° pahlı kenar', oyma: 'Parmak oyması' };
export const KENDIN_OLCU = { jDer: 10, jYuk: 20, pahBosluk: 20, oymaGen: 128, oymaYuk: 35 };
export const KENDIN_SINIR = { jDer: [6, 14, 'Oluk derinliği'], jYuk: [12, 45, 'Oluk yüksekliği'], pahBosluk: [10, 40, 'Parmak boşluğu'], oymaGen: [60, 400, 'Oyma genişliği'], oymaYuk: [20, 60, 'Oyma yüksekliği'] };
export const KENDIN_ALAN = { jkulp: ['jDer', 'jYuk'], pah: ['pahBosluk'], oyma: ['oymaGen', 'oymaYuk'] };
const PAH_DUZ = 3, J_DUDAK = 3, J_ALTI = 8; // pahta önde kalan düz et; J'de öndeki dudağın kalınlığı ve oluğun dudak arkasına indiği derinlik
export function kendinAyari(ayar) { const g = ayar?.kendin && typeof ayar.kendin === 'object' ? ayar.kendin : {}; return Object.fromEntries(Object.keys(KENDIN_OLCU).map(k => [k, sinirli(g[k], KENDIN_SINIR[k], KENDIN_OLCU[k])])); }
export const kendindenMi = kod => !!KENDIN_TURLERI[kod];
// Tutamağın açıldığı kenar (önden bakışta): 'ust' | 'alt' | 'sol' | 'sag'. tur: kapak | kalkar | cekmece | makine; el: dolabın alışılmış tutma kenarı;
// mentese: kapağın menteşe yanı (yan seçilirse karşısındaki kenar)
export function kendinKenari(secim, tur, el, mentese) {
  const s = secim?.[tur === 'cekmece' || tur === 'makine' ? 'cekmece' : 'kapak'], yan = mentese === 'sol' ? 'sag' : mentese === 'sag' ? 'sol' : '';
  if (tur === 'cekmece' || tur === 'makine') return s === 'alt' ? 'alt' : 'ust';
  if (tur === 'kalkar') return 'alt';
  if (tur === 'duser') return 'ust';
  if (s === 'ust' || s === 'alt') return s;
  return (s === 'yan' || el === 'orta') && yan ? yan : el === 'alt' ? 'alt' : 'ust';
}
// 45° pahta kapak, tutma kenarında boşluk kadar kısalır. pay: o kenarda zaten bulunan normal boşluk; bolen: boşluğu paylaşan kapak sayısı
// (çift kapak ortada buluşuyorsa 2). Öbür türlerde ölçü değişmez
export function kendinYeri(tip, kenar, { x, y, w, h }, A, pay, bolen = 1) {
  const b = tip === 'pah' ? Math.max(0, A.pahBosluk - pay) / bolen : 0;
  if (!b) return { x, y, w, h };
  return kenar === 'ust' ? { x, y, w, h: h - b } : kenar === 'alt' ? { x, y: y + b, w, h: h - b } : kenar === 'sol' ? { x: x + b, y, w: w - b, h } : { x, y, w: w - b, h };
}
export const kendinKaydi = (tip, kenar, A) => ({ tip, kenar, ...(tip === 'jkulp' ? { der: A.jDer, yuk: A.jYuk } : tip === 'oyma' ? { gen: A.oymaGen, yuk: A.oymaYuk } : null) });
// Kenarın boyu ve kapağın iki yönde ölçüsü
const boylar = (k, W, H) => k.kenar === 'ust' || k.kenar === 'alt' ? [W, H] : [H, W];
export const kendinBoyu = (k, W, H) => k.tip === 'oyma' ? Math.min(k.gen, boylar(k, W, H)[0] - 40) : boylar(k, W, H)[0];
// Kenardan t kadar içerideki ve kenar boyunca s kadar ilerideki noktanın kapaktaki yeri (önden bakışta, sol alt köşeden)
const yerlestir = (kenar, W, H) => (s, t) => kenar === 'ust' ? [s, H - t] : kenar === 'alt' ? [s, t] : kenar === 'sol' ? [t, s] : [W - t, s];
// Ön görünüşte tutamağın kapladığı dikdörtgen [x, y, w, h]. derin: kenardan içeri ölçü (verilmezse tutamağın kendi ölçüsü)
export function kendinAlani(k, W, H, K, derin = null) {
  const [L, D] = boylar(k, W, H), t = Math.min(D - 10, derin ?? (k.tip === 'pah' ? K - PAH_DUZ : k.yuk)), g = kendinBoyu(k, W, H), p = yerlestir(k.kenar, W, H);
  const a = p((L - g) / 2, 0), b = p((L + g) / 2, t);
  return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1])];
}
// Kapağın gerçek biçimi. Kapak ekseni: x sağa 0…W, y yukarı 0…H, z arkadan öne 0…K.
// Dönen: { eksenler: [a, b] (çokgenin iki ekseni), uzat: üçüncü eksen, boy, nokta: [[a, b], …], kutular: [[x, y, z, sx, sy, sz], …] (kutulara ayrılmış hâli) }
export function kendinBicimi(k, W, H, K) {
  const yatay = k.kenar === 'ust' || k.kenar === 'alt', [L, D] = boylar(k, W, H), p = yerlestir(k.kenar, W, H);
  const kutu = (s0, s1, t0, t1, z0, z1) => { const a = p(s0, t0), b = p(s1, t1); return [Math.min(a[0], b[0]), Math.min(a[1], b[1]), z0, Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]), z1 - z0]; };
  if (k.tip === 'oyma') {
    const g = kendinBoyu(k, W, H), s0 = (L - g) / 2, s1 = (L + g) / 2, t = Math.min(k.yuk, D - 10);
    return { eksenler: ['x', 'y'], uzat: 'z', boy: K, nokta: [[0, 0], [s0, 0], [s0, t], [s1, t], [s1, 0], [L, 0], [L, D], [0, D]].map(([s, u]) => p(s, u)),
      kutular: [kutu(0, L, t, D, 0, K), kutu(0, s0, 0, t, 0, K), kutu(s1, L, 0, t, 0, K)] };
  }
  const kesit = k.tip === 'jkulp' // [t, z]
    ? (({ der, yuk }) => { const ic = Math.max(4, K - der), on = Math.max(ic + 2, K - J_DUDAK), dip = yuk + J_ALTI; return [[0, 0], [0, ic], [dip, ic], [dip, on], [yuk, on], [yuk, K], [D, K], [D, 0]]; })(k)
    : [[0, K], [D, K], [D, 0], [K - PAH_DUZ, 0], [0, K - PAH_DUZ]];
  let kutular;
  if (k.tip === 'jkulp') { const [, [, ic], [dip], [, on], [yuk]] = kesit; kutular = [kutu(0, L, dip, D, 0, K), kutu(0, L, 0, dip, 0, ic), kutu(0, L, yuk, dip, on, K)]; }
  else {
    const n = 5, E = K - PAH_DUZ; // eğik bölüm basamaklarla
    kutular = [kutu(0, L, E, D, 0, K)];
    for (let i = 0; i < n; i++) kutular.push(kutu(0, L, E * i / n, E * (i + 1) / n, E * (1 - (i + 0.5) / n), K));
  }
  return { eksenler: ['z', yatay ? 'y' : 'x'], uzat: yatay ? 'x' : 'y', boy: L, nokta: kesit.map(([t, z]) => [z, yatay ? p(0, t)[1] : p(0, t)[0]]), kutular };
}
// Yan panelin (dikmenin) golalı biçimi: ön kenarı oyukludur. D: ön–arka derinlik, H: yükseklik, K: levha; oyuk: [{ y0, y1, der }] (panelin altından)
// Dönen biçim kendinBicimi ile aynıdır; x levha kalınlığı, z arkadan öne
export function oyukluBicim(oyuk, D, H, K) {
  const l = [...oyuk].sort((a, b) => a.y0 - b.y0), nokta = [[0, 0], [D, 0]], kutular = [];
  let y = 0;
  const der = Math.max(...l.map(o => o.der));
  kutular.push([0, 0, 0, K, H, D - der]);
  for (const o of l) {
    const a = Math.max(y, o.y0), b = Math.min(H, o.y1);
    if (b - a < 0.5) continue;
    if (a > y + 0.5) { nokta.push([D, a]); kutular.push([0, y, D - der, K, a - y, der]); } else if (a < 0.5) nokta.pop();
    nokta.push([D - o.der, a], [D - o.der, b]);
    if (b < H - 0.5) nokta.push([D, b]);
    y = b;
  }
  if (H - y > 0.5) { kutular.push([0, y, D - der, K, H - y, der]); nokta.push([D, H]); }
  nokta.push([0, H]);
  return { eksenler: ['z', 'y'], uzat: 'x', boy: K, nokta, kutular };
}

// Listelerde, teklifte ve teknik çizimde görünen ad: "Gola · Siyah", "J kulp (kapağın kendinden)", "Çubuk kulp 16 cm"
export function kulpSecimAdi(kod, ayar, m = null) {
  if (kulpBilgisi(kod).bicim !== 'gola') return kulpAdi(kod);
  const r = golaRengi(m, golaAyari(ayar));
  return 'Gola profil' + (r ? ' · ' + r.kod : '') /* kod, adın küçük harflisidir: Türkçe küçültme "Inox"u "ınox" yapar */;
}
