// CNC makine dosyası (.pcni): kullanıcının yerleştirmeli CNC'si (Poyraz Vigor 2136, CNI denetimli) için levha başına bir program ve parça etiketlerinin resimleri.
// Biçim kullanıcının 2026-12-12'de verdiği iki örnek program dosyasından çıkarıldı; makinenin dilinin belgesi bulunamadı, bu yüzden yalnız örneklerde
// görülen komutlar, takımlar ve değerler kullanılır:
//   "CNC.pcni" (09.12.2026; levha 2800 × 2100 × 18, 14 parça) ve "J2013P001001.pcni" (07.10.2026; 2800 × 880 × 18, 6 dar parça, iki geçiş).
// Dosya düzeni:
//   [COMMENTO] tek satır · [CENTRO01] bölüm konumları (örneklerin hepsinde aynı dokuz satır; değerler dosyayla tutmaz, makine okumuyor; aynen yazılır)
//   [PARAMETRI01] levha ölçüsü (LX, LY, LZ) ve etiketler (sayı, 70 × 70 mm, her parçanın ortası tamsayı, PNG eki; "N580 L=PRIMO" sabit) · [UTENSILI01] boş
//   [CONTORNATURA01] takım listesi (yorum satırı), delikler, freze yolları. Satır sonu LF, yalnız ASCII; dosya "\n\n%" ile biter (son satır sonu yok).
// Delik: "X Y PRF=derinlik T=takım QVF=2 QVR=4500 PNEXT=1 L=G99"; aynı takımın son deliğinde PNEXT=0. Boydan boya delikte derinlik levha kalınlığıdır.
//   Ø3: T=5 (DelikGrubu_3mm_Dik). Ø5 (DelikGrubu_5mm_Dik): 32 mm aralıklı üç delik (raf pimi kademeleri) tek satırda takım grubuyla delinir:
//     T=7,8,9: üç delik levhanın Y yönünde; yazılan nokta en üstteki (Y, Y-32, Y-64). T=1,9,10: levhanın X yönünde; yazılan nokta en soldaki (X, X+32, X+64).
//   Grubun yönü örneklerdeki raf aralığından çıkarıldı: yalnız bu okumada orta matkap raf altına denk gelir (09.12: 355,5 731,5 1107,5 1483,5 mm;
//     raf hesabı 355,9 732,3 1108,7 1485,1. 07.10: 461,5 240,5; raf hesabı 461,8 241,2). Üçlü olmayan Ø5 delik (kulp) grubun ilk matkabıyla, T=7 ile tek delinir
//     (örneklerde tek Ø5 delik yok).
// Freze (6MMFREZE, Ø6, 18000 devir): delikten sonra "QUP=10.000 L=POFF" ve takım değişimi "PAN=1 ST1="6MMFREZE" L=PATC".
//   Her yol "TP=1 X Y QVR=18000 G40 PRF=-10.000 QVD=2 QVF=2 L=PON PLOO=yol boyu" ile açılır, "QUP=10.000 L=PUP" ile kapanır.
//   PRF=-10: freze yüzeyin 10 mm üstünden başlar; ZI oradan aşağı artımlıdır (ZI = 10 + derinlik; boydan boya ZI = 10 + levha kalınlığı).
//   F2: dalma ve rampa, F8: kesme, F3: son kesimin dalması. G4: saat yönünde yay (X Y bitiş, R yarıçap; satır sonunda boşluk), yaydan sonra hız satırı yinelenir.
//   G1 satırında yalnız değişen eksen yazılır. PLOO: yolun üç boyutlu uzunluğu, tamsayıya yuvarlanmış (örneklerdeki bütün değerlerle tutar).
//   Arkalık kanalı: kanal ortasında düz çizgi, dik dalma; kanal parça kenarına varıyorsa freze ortası kenardan 0,5 mm dışarı taşar (örnekteki gibi),
//     kör uçta freze ortası kanalın ucundadır. 6 mm'den geniş kanal yan yana geçişlerle açılır.
//   Dış hat: parçanın çevresinde takım yarıçapı kadar dışarıda, saat yönünde; dış köşelerde R3 yay, iç köşede (L raf, gola kertmesi) sivri dönüş.
//     Giriş en uzun kenarın ortasına 45° rampayla (07.10 örneğindeki gibi); yol kapanınca aynı noktada biter.
//   Dar ya da küçük parça iki geçişte kesilir: önce 1 mm deri bırakılır, sonra boydan boya (07.10 örneği). Bunlar önce kesilir, sonra kalanlar küçükten büyüğe.
//   Parçalar bitince kullanılan alanın sağından levha boyunca son kesim (artık levha ayrılır): X sabit, Y 0'dan LY'ye, dalma F3.
// Yerleşim kesim planındandır (kesimplan.js): parçalar levhanın sol üst köşesinden (X en küçük, Y en büyük) dizilir; kenardan en az 10 mm
//   (4 mm temizleme + 6 mm freze), parçalar arasında freze çapı (6 mm): komşu parçalar tek kesimi paylaşır (örneklerdeki gibi).
// Menteşe yuvası (Ø35) "cncMentese" işleme kuralı 1 değilse açılmaz. Makinede matkabı bilinmeyen öbür delikler (Ø8 kavela, Ø20 rafix yuvası) "cncCep" işleme kuralı 1 ise frezeyle oyulur,
//   0 ise (başlangıç) dosyaya girmez ve listede yazar. Kenar (alın) delikleri, ray hizası çizgisi ve kapak oyma desenleri dosyaya girmez.
import { kimAl } from './damar.js';
import { kesimPlani, planAyari, parcaYonu, CNC_PAY, PLAN_VARSAYILAN } from './kesimplan.js';
import { cncParcalari } from './islemefoy.js';
import { etiketSvg, parcaEtiketleri, ETIKET_MM } from './etiket.js';
import { camParcaBilgisi, camEtiketi, camMalzemeAdi } from './camliste.js';
import { zipYap, islemeKurali, islemOzeti, menteseYuvasi } from './isleme.js';
import { projeAyarla } from './moduller.js';
import { uretimAyari } from './uretim.js';
import { programDenetle, kontrolKodu } from './programoku.js';
import { takimAyari, TAKIM_ILK } from './takim.js';
import { onYuzIsleri, onYuzDenetle, onYuzTakimi } from './onyuz.js';

export const MAKINE = {
  ad: 'Poyraz Vigor 2136 (CNI)',
  freze: { kod: '6MMFREZE', ad: 'Freze_6mm', cap: 6, devir: 18000 },
  matkaplar: [{ cap: 3, t: '5', ad: 'DelikGrubu_3mm_Dik' }, { cap: 5, t: '7', ad: 'DelikGrubu_5mm_Dik', adim: 32, gruplar: [{ t: '7,8,9', yon: [0, -1] }, { t: '1,9,10', yon: [1, 0] }] }],
  delikDevir: 4500, yaklasma: 10, kalkma: 10, dalma: 2, kesme: 8, sonDalma: 3,
  deri: 1, kucuk: { kisa: 200, alan: 100000 }, // kısa kenarı 200 mm'den az ya da alanı 0,1 m²'den küçük parça iki geçişte
  kenar: CNC_PAY.kenar, etiketPx: 560, // etiket resmi: 70 mm, 560 piksel (8 nokta/mm)
};

// Atölyenin takım tablosu (takim.js) makineye uygulanır: takım adları, çaplar, hızlar; ek matkaplar. Tablo yazılmamışsa örnek dosyalardaki değerler.
const ILK_MATKAP = MAKINE.matkaplar;
export let takimlar = takimAyari();
export function takimAyarla(h) {
  const T = takimlar = takimAyari(h), f = T.freze, p = Math.ceil(f.cap - 1e-6);
  MAKINE.freze = { kod: f.kod, ad: f.kod === TAKIM_ILK.freze.kod ? 'Freze_6mm' : f.kod, cap: f.cap, devir: f.devir }; MAKINE.dalma = f.dalma; MAKINE.kesme = f.kesme;
  MAKINE.matkaplar = [...ILK_MATKAP, ...T.matkap.map(m => ({ cap: m.cap, t: m.t, ad: `Matkap_${m.cap}mm`, devir: m.devir }))];
  CNC_PAY.freze = PLAN_VARSAYILAN.testere = p; CNC_PAY.kenar = MAKINE.kenar = PLAN_VARSAYILAN.kenar = 4 + p;
  return T;
}
export const matkapCaplari = () => MAKINE.matkaplar.map(m => m.cap);

export const s3 = n => { const v = Math.round(n * 1000) / 1000; return (v === 0 ? 0 : v).toFixed(3); };
const sayi = n => String(Math.round(n * 1000) / 1000);
const CENTRO = ['[CENTRO01]', '', '', 'PARAMETRI=000000207', 'UTENSILI=000006580', 'CONTORNATURA=000006595', 'FORATURA=000006782', 'TABELLEFORI=000006797',
  'LABELC=000006815', 'LABELF=000006828', 'ATTREZZAGGIO=000006841', 'CONFASSIST=000006860'];
const CIZGI = '; --------------------------------------------------------------------';
const ETIKET_A = [';', CIZGI, '; BARCODE LABELS GENERAL PARAMETERS', CIZGI, '; P_LBL_N:        NUMBER OF LABELS', '; PDIMX_LABEL: LABEL X DIMENSION', '; PDIMY_LABEL: LABEL Y DIMENSION',
  '; PLABELX:     ARRAY INITIALIZATION TO MAX ITEMS (P_LBL_N) OF X LABEL POSITIONS', '; PLABELY:     ARRAY INITIALIZATION TO MAX ITEMS (P_LBL_N) OF Y LABEL POSITIONS',
  '; PLABELR:     ARRAY INITIALIZATION TO MAX ITEMS (P_LBL_N) OF LABEL ROTATION FLAG', '; PLABEL_PNG:  ARRAY INITIALIZATION TO MAX ITEMS (P_LBL_N) OF LABEL IMAGE FILE',
  CIZGI, ';', ';', CIZGI, '; LABELS PARAMETERS INITIALIZATION', CIZGI];
const ETIKET_B = [';', ';', CIZGI, '; BARCODE LABELS DATA INITIALIZATION', CIZGI, '; PLABELX:     LABEL X POSITION REFERRED CORNER 1', '; PLABELY:     LABEL Y POSITION REFERRED CORNER 1',
  '; PLABELR:     LABEL ROTATION FLAG', '; PLABEL_PNG:  LABEL PNG DRAWING SUFFIX ', CIZGI, ';   LABEL DRAWING NAME EXAPLES', ';     "PROG_SAMPLE_00.PNG',
  ';     PROGNAME(CNI_PROG_SAMPLE)+"_"+SUFFIX(PLABEL_PNG)+".PNG" ', CIZGI, ';'];

// ---- geometri ----
const alan2 = v => v.reduce((t, a, i) => { const b = v[(i + 1) % v.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2; // + saat yönünün tersi
const icinde = (v, x, y) => { let ic = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const [xi, yi] = v[i], [xj, yj] = v[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic; } return ic; };
const essiz = l => [...new Set(l.map(n => Math.round(n * 1000) / 1000))].sort((a, b) => a - b);
// Dik açılı bölgenin ızgarası: hücre dolu mu (taban çokgenin içinde ve hiçbir kertmenin içinde değil)
function izgara(taban, kes) {
  const xs = essiz([...taban.map(p => p[0]), ...kes.flatMap(k => [k.x0, k.x1])]), ys = essiz([...taban.map(p => p[1]), ...kes.flatMap(k => [k.y0, k.y1])]), dolu = [];
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    const cx = (xs[i] + xs[i + 1]) / 2, cy = (ys[j] + ys[j + 1]) / 2;
    if (icinde(taban, cx, cy) && !kes.some(k => cx > k.x0 && cx < k.x1 && cy > k.y0 && cy < k.y1)) dolu.push([xs[i], ys[j], xs[i + 1], ys[j + 1]]);
  }
  return dolu;
}
// Hücrelerin dış sınırı: saat yönünde kapalı çokgenler (en büyüğü önce)
function sinir(hucre) {
  const kenar = new Map(), k = (a, b) => `${a[0]},${a[1]}>${b[0]},${b[1]}`;
  for (const [x0, y0, x1, y1] of hucre) for (const [a, b] of [[[x0, y0], [x0, y1]], [[x0, y1], [x1, y1]], [[x1, y1], [x1, y0]], [[x1, y0], [x0, y0]]]) {
    if (kenar.has(k(b, a))) kenar.delete(k(b, a)); else kenar.set(k(a, b), [a, b]);
  }
  const bas = new Map();
  for (const [a, b] of kenar.values()) (bas.get(`${a[0]},${a[1]}`) || bas.set(`${a[0]},${a[1]}`, []).get(`${a[0]},${a[1]}`)).push(b);
  const halkalar = [];
  while (bas.size) {
    const [ilk] = bas.keys(), h = [];
    let anah = ilk;
    while (bas.has(anah)) {
      const l = bas.get(anah), b = l.shift(); if (!l.length) bas.delete(anah);
      h.push(anah.split(',').map(Number)); anah = `${b[0]},${b[1]}`;
      if (anah === ilk) break;
    }
    halkalar.push(sadelestir(h));
  }
  return halkalar.filter(h => h.length >= 3).sort((a, b) => Math.abs(alan2(b)) - Math.abs(alan2(a)));
}
const sadelestir = v => v.filter((p, i) => { const a = v[(i - 1 + v.length) % v.length], b = v[(i + 1) % v.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; });
// Parçanın dış hattı, parçanın yüzünde, saat yönünde: dikdörtgen, L raf (P.dis) ya da gola kertmesi çıkarılmış dikdörtgen
export function disHat(P) {
  const kes = (P.islem || []).filter(i => i.t === 'kertme'), dik = [[0, 0], [0, P.en], [P.boy, P.en], [P.boy, 0]];
  let taban = P.dis ? P.dis.map(([x, y]) => [x, y]) : dik;
  if (alan2(taban) > 0) taban = taban.reverse();
  if (!kes.length && !P.dis) return { hat: taban, artan: 0 };
  if (!kes.length && taban.some((q, i) => { const b = taban[(i + 1) % taban.length]; return Math.abs(q[0] - b[0]) > 0.01 && Math.abs(q[1] - b[1]) > 0.01; })) return { hat: sadelestir(taban), artan: 0 }; // kavisli dış hat (kaburga)
  const h = sinir(izgara(taban, kes));
  return { hat: h[0] || taban, artan: Math.max(0, h.length - 1) };
}
// Saat yönündeki çokgenin takım yolu: kenarlar r kadar dışarı kayar; dış köşede yay, iç köşede iki kaymış kenarın kesişimi
function konturYolu(v, r) {
  const n = v.length, yon = i => { const a = v[i % n], b = v[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; };
  const dis = d => [-d[1], d[0]], basN = [], sonN = [], disKose = [];
  for (let i = 0; i < n; i++) {
    const d1 = yon(i - 1 + n), d2 = yon(i), n1 = dis(d1), n2 = dis(d2), kr = d1[0] * d2[1] - d1[1] * d2[0], p = v[i];
    if (kr < 0) { disKose[i] = true; sonN[i] = [p[0] + r * n1[0], p[1] + r * n1[1]]; basN[i] = [p[0] + r * n2[0], p[1] + r * n2[1]]; }
    else { const c = 1 + n1[0] * n2[0] + n1[1] * n2[1], q = [p[0] + r * (n1[0] + n2[0]) / c, p[1] + r * (n1[1] + n2[1]) / c]; sonN[i] = basN[i] = q; }
  }
  const ogeler = [];
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, a = basN[i], b = sonN[j], d = yon(i);
    if ((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1] < 0.01) return null; // kenar takımdan kısa: yol kurulamaz
    ogeler.push({ t: 'G1', a, b, L: Math.hypot(b[0] - a[0], b[1] - a[1]) });
    if (disKose[j]) { const n1 = dis(d), n2 = dis(yon(j)), aci = Math.acos(Math.max(-1, Math.min(1, n1[0] * n2[0] + n1[1] * n2[1]))); ogeler.push({ t: 'G4', a: b, b: basN[j], m: v[j], L: r * aci }); }
  }
  return ogeler;
}
// Kapalı bölgenin cep yolu (cam yuvası): önce çevresi dolanılır, sonra kalan malzeme (kayıtların ve kemerin arkası) taranarak alınır.
// hat: dışbükey bölge; bosluk: içinden zaten kesilecek alanlar (taranmaz); gen: çevrede boşluğa kadar olan genişlik. Dönen: [[nokta, …], …]
function cepYolu(hat, bosluk, r, adim, gen = Infinity) {
  const v = sadelestir(alan2(hat) < 0 ? [...hat].reverse() : hat), out = [];
  const daralt = q => { const n = v.length, k = v.map((a, i) => { const b = v[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; return [nx, ny, nx * a[0] + ny * a[1] + q]; });
    const p = k.map((c, i) => { const o = k[(i - 1 + n) % n], D = o[0] * c[1] - o[1] * c[0]; return [(o[2] * c[1] - o[1] * c[2]) / D, (o[0] * c[2] - o[2] * c[0]) / D]; }); return alan2(p) > 1 && p.every(([x, y]) => k.every(c => c[0] * x + c[1] * y >= c[2] - 0.01)) ? p : null; };
  const enAz = bosluk.length ? Math.max(1, Math.ceil((gen - 2 * r) / adim) + 1) : 1; let alinan = 0;
  for (let i = 0; i < enAz; i++) { const h = daralt(r + i * adim); if (!h) break; const t = [...h].reverse(); out.push([...t, t[0]]); alinan = 2 * r + i * adim; }
  const ic = daralt(r), kalan = daralt(Math.max(0.1, alinan - 1)); if (!ic || !kalan) return out;
  const ys = ic.map(p => p[1]), xs = ic.map(p => p[0]), y0 = Math.min(...ys), y1 = Math.max(...ys), n = Math.max(1, Math.ceil((y1 - y0) / adim)), X0 = Math.min(...xs), X1 = Math.max(...xs), u = r - 0.2, yon = [[0, 0], ...Array.from({ length: 8 }, (_, a) => [u * Math.cos(a * Math.PI / 4), u * Math.sin(a * Math.PI / 4)])];
  const gerek = (x, y) => yon.some(([a, b]) => icinde(kalan, x + a, y + b) && !bosluk.some(h => icinde(h, x + a, y + b)));
  let acik = [];
  for (let j = 0; j <= n; j++) {
    const y = y0 + (y1 - y0) * j / n, ara = []; let bas = null, son = 0;
    for (let x = X0; x <= X1 + 0.01; x += 1.5) { const g = (icinde(ic, x, Math.min(y1 - 0.01, Math.max(y0 + 0.01, y)))) && gerek(x, y); if (g) { if (bas === null) bas = x; son = x; } else if (bas !== null) { ara.push([bas, son]); bas = null; } }
    if (bas !== null) ara.push([bas, son]);
    const yeni = [];
    for (const [a, b] of ara) { const z = acik.find(k => k.b >= a && k.a <= b && !k.bitti); if (z) { z.bitti = true; const p = z.l.at(-1), sag = Math.abs(p[0] - b) < Math.abs(p[0] - a); z.l.push(...(sag ? [[b, y], [a, y]] : [[a, y], [b, y]])); yeni.push({ a, b, l: z.l }); } else { const l = [[a, y], [b, y]]; out.push(l); yeni.push({ a, b, l }); } }
    acik = yeni;
  }
  return out.filter(l => l.length > 1);
}
// Etiket yeri: parçanın ortası; ortası parçanın dışında kalırsa (L raf) en büyük dolu hücrenin ortası
function etiketYeri(hat) {
  const xs = hat.map(p => p[0]), ys = hat.map(p => p[1]), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  if (icinde(hat, cx, cy)) return [cx, cy];
  const h = izgara(hat, []).sort((a, b) => (b[2] - b[0]) * (b[3] - b[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0];
  return h ? [(h[0] + h[2]) / 2, (h[1] + h[3]) / 2] : [cx, cy];
}
// en yakın komşu sırası (delikler ve kanallar): boşta gezinmeyi kısaltır
function yakinSira(l, nokta) {
  const kalan = [...l], out = [];
  let p = [0, 0];
  while (kalan.length) { let en = 0, d = Infinity; kalan.forEach((o, i) => { const q = nokta(o), e = Math.hypot(q[0] - p[0], q[1] - p[1]); if (e < d) { d = e; en = i; } }); const o = kalan.splice(en, 1)[0]; out.push(o); p = o.son || o.gecis?.at(-1).son || nokta(o); }
  return out;
}

// Takım grubuyla tek vuruşta açılan delikler: aynı parçada, aynı derinlikte, grubun yönünde grup aralığıyla dizili delikler tek satır olur; kalanlar tek tek.
// Giriş: [{ mt, nokta, der, pi }]; dönen: [{ t (takım), mt, nokta (ilk matkabın yeri), der, son (en yakın komşu sırası için) }]
function vuruslar(delikler) {
  const kalan = new Set(delikler), out = [], yakin = (d, e, x, y) => e.mt === d.mt && e.pi === d.pi && Math.abs(e.der - d.der) < 0.05 && Math.abs(e.nokta[0] - x) < 0.1 && Math.abs(e.nokta[1] - y) < 0.1;
  for (const mt of new Set(delikler.map(d => d.mt))) for (const g of mt.gruplar || []) {
    const [dx, dy] = g.yon, n = g.t.split(',').length, yer = d => d.nokta[0] * dx + d.nokta[1] * dy;
    for (const d of delikler.filter(d => d.mt === mt).sort((a, b) => yer(a) - yer(b))) {
      if (!kalan.has(d)) continue;
      const dizi = [d];
      for (let k = 1; k < n; k++) { const e = [...kalan].find(e => yakin(d, e, d.nokta[0] + dx * mt.adim * k, d.nokta[1] + dy * mt.adim * k)); if (!e) break; dizi.push(e); }
      if (dizi.length < n) continue;
      dizi.forEach(e => kalan.delete(e)); out.push({ t: g.t, mt, nokta: d.nokta, der: d.der });
    }
  }
  for (const d of kalan) out.push({ t: d.mt.t, mt: d.mt, nokta: d.nokta, der: d.der });
  return out;
}

// Bir levhanın programı.
// lv: { lx, ly, lz, parcalar: [{ x, y, w, h, don, P }] } — x, y parçanın makinedeki sol alt köşesi (Y yukarı), w × h levhadaki ölçüsü;
//   don: parçanın boyu levhanın Y yönündedir (çeyrek tur, aynalama yok). P: işlemeli parça (isleme.js; işlenen yüz yukarı bakar).
// o: { tarih: 'gg/aa/yyyy ss:dd', cep: 0 | 1 (matkabı olmayan delik frezeyle oyulsun), mentese: true | false (menteşe yuvası açılsın; verilmezse cep'e uyar) }
// Dönen: { metin, etiketler: [[x, y]], sayim, atlanan: [{ parca: sıra, ad, neden }], hata: [] }
export function levhaProgrami(lv, o = {}) {
  const M = MAKINE, r = M.freze.cap / 2, Zt = M.yaklasma + lv.lz, sayim = { delik: 0, grup: 0, cep: 0, kanal: 0, bosluk: 0, kontur: 0, gecis2: 0 }, atlanan = [], hata = [];
  const delikler = [], kanallar = [], cepler = [], yuvalar = [], bosluklar = [], konturlar = [], etiketler = [];
  lv.parcalar.forEach((c, pi) => {
    const P = c.P, T = c.don ? (x, y) => [c.x + c.w - y, c.y + x] : (x, y) => [c.x + x, c.y + y];
    const { hat, artan } = disHat(P), kes = P.islem.filter(i => i.t === 'kertme');
    if (artan) atlanan.push({ parca: pi, ad: 'iç boşluk', neden: 'parçanın içinde kalan kertme kesilmedi' });
    const hatM = hat.map(([x, y]) => T(x, y)), yol = konturYolu(hatM, r);
    etiketler.push(etiketYeri(hatM).map(Math.floor));
    if (!yol) { hata.push(`${P.ad} ${P.boy} × ${P.en}: dış hattında freze çapından (${M.freze.cap} mm) kısa kenar var, kesilemez`); return; }
    const kucuk = Math.min(c.w, c.h) < M.kucuk.kisa || Math.abs(alan2(hatM)) < M.kucuk.alan;
    konturlar.push({ pi, yol, kucuk, alan: Math.abs(alan2(hatM)), x: Math.max(...yol.map(e => { // en sağ nokta: sivri köşede yayın ortası uçlarından daha sağdadır, son kesim oraya değmesin
      if (e.t !== 'G4') return Math.max(e.a[0], e.b[0]);
      const p = Math.atan2(e.a[1] - e.m[1], e.a[0] - e.m[0]), q = Math.atan2(e.b[1] - e.m[1], e.b[0] - e.m[0]); return p > 0 && q < 0 && p - q < Math.PI ? e.m[0] + r : Math.max(e.a[0], e.b[0]); })) });
    const kertmede = (x, y) => kes.some(k => x > k.x0 + 0.01 && x < k.x1 - 0.01 && y > k.y0 + 0.01 && y < k.y1 - 0.01);
    for (const i of P.islem) {
      if (i.t === 'delik') {
        const adi = `Ø${String(i.cap).replace('.', ',')} ${String(i.ac || 'delik').split(':')[0]}`;
        if (i.x < -0.5 || i.y < -0.5 || i.x > P.boy + 0.5 || i.y > P.en + 0.5 || (P.dis && !icinde(hat, i.x, i.y))) { atlanan.push({ parca: pi, ad: adi, neden: 'parçanın dışında' }); continue; }
        if (kertmede(i.x, i.y)) { atlanan.push({ parca: pi, ad: adi, neden: 'kertmenin (gola ya da parmak oyuğu) içinde kalıyor' }); continue; }
        const yuva = menteseYuvasi(i);
        if (yuva && o.mentese === false) { atlanan.push({ parca: pi, ad: adi, neden: 'CNC\'de açılmıyor (işleme kuralı); yeri işleme föyünde, elde ya da menteşe makinesinde açılır' }); continue; }
        const der = !i.der || i.der >= lv.lz ? lv.lz : i.der, nokta = T(i.x, i.y), mt = M.matkaplar.find(m => Math.abs(m.cap - i.cap) < 0.05);
        if (mt) { const es = delikler.find(d => d.mt === mt && d.pi === pi && Math.abs(d.nokta[0] - nokta[0]) < 0.05 && Math.abs(d.nokta[1] - nokta[1]) < 0.05); if (es) es.der = Math.max(es.der, der); else { delikler.push({ mt, nokta, der, pi }); sayim.delik++; } } // aynı yerdeki ikinci delik: bir kez, derini
        else if ((o.cep || i.ac === 'kablo deliği' || (yuva && o.mentese)) && i.cap > M.freze.cap - 0.05) { cepler.push({ nokta, R: i.cap / 2, der }); sayim.cep++; }
        else atlanan.push({ parca: pi, ad: adi, neden: i.cap > M.freze.cap ? 'makinede bu çapta matkap yok; frezeyle oyma kapalı' : 'makinede bu çapta matkap yok' });
      } else if (i.t === 'kanal') {
        const yatay = i.x1 - i.x0 >= i.y1 - i.y0, L = yatay ? P.boy : P.en, a0 = yatay ? i.x0 : i.y0, a1 = yatay ? i.x1 : i.y1, b0 = yatay ? i.y0 : i.x0, b1 = yatay ? i.y1 : i.x1;
        const der = Math.min(i.der, lv.lz - 1), gen = b1 - b0, bas = a0 <= r + 1 ? -0.5 : a0, son = a1 >= L - r - 1 ? L + 0.5 : a1;
        if (der < i.der) atlanan.push({ parca: pi, ad: 'kanal', neden: `derinlik ${i.der} mm, levha kalınlığına yakın: ${der} mm açıldı` });
        const n = gen <= M.freze.cap + 0.01 ? 1 : Math.ceil((gen - M.freze.cap) / (0.8 * M.freze.cap)) + 1;
        const orta = n === 1 ? [(b0 + b1) / 2] : Array.from({ length: n }, (_, k) => b0 + r + (gen - 2 * r) * k / (n - 1));
        if (gen < M.freze.cap - 0.5) atlanan.push({ parca: pi, ad: 'kanal', neden: `kanal ${gen} mm geniş, freze ${M.freze.cap} mm: kanal ${M.freze.cap} mm açıldı` });
        kanallar.push({ a: yatay ? T(bas, orta[0]) : T(orta[0], bas), gecis: orta.map(b => ({ a: yatay ? T(bas, b) : T(b, bas), son: yatay ? T(son, b) : T(b, son), z: M.yaklasma + der })) });
        sayim.kanal += orta.length;
      } else if (i.t === 'bosluk') { // camlı kapağın boşluğu: içinden, boydan boya
        const hm = i.hat.map(([x, y]) => T(x, y)), v = alan2(hm) < 0 ? hm.reverse() : hm, yl = konturYolu(sadelestir(v), r);
        if (!yl) hata.push(`${P.ad} ${P.boy} × ${P.en}: ${i.ac} freze çapına göre çok dar, kesilemez`); else { bosluklar.push({ yol: yl, alan: Math.abs(alan2(v)), kucuk: Math.abs(alan2(v)) < M.kucuk.alan }); sayim.bosluk++; }
      } else if (i.t === 'cep') { yuvalar.push({ gecis: cepYolu(i.hat.map(([x, y]) => T(x, y)), P.islem.filter(b => b.t === 'bosluk').map(b => b.hat.map(([x, y]) => T(x, y))), r, 0.8 * M.freze.cap, i.gen), z: M.yaklasma + Math.min(i.der, lv.lz - 1), get a() { return this.gecis[0][0]; } }); sayim.cep++;
      } else if (i.t === 'kenar') { atlanan.push({ parca: pi, ad: String(i.ac).split(':')[0], neden: 'özel bıçak ister; yeri ve ölçüsü işleme föyünde' });
      } else if (i.t === 'cizgi') { /* ray hizası işaret çizgisi: kesilmez */ }
    }
    for (const i of P.arka?.islem || []) if (i.t === 'delik') atlanan.push({ parca: pi, ad: `Ø${String(i.cap).replace('.', ',')} ${String(i.ac || 'delik').split(':')[0]}`, neden: `parçanın öbür yüzünde (${P.arka.yuz}): parça çevrilip işleme föyüne göre delinir` });
    for (const i of P.arka?.islem || []) if (i.t === 'kanal') atlanan.push({ parca: pi, ad: i.ac, neden: `parçanın öbür yüzünde (${P.arka.yuz}): parça çevrilip açılır, çizimi DXF paketindedir` });
    for (const i of P.arka?.islem || []) if (i.hat) atlanan.push({ parca: pi, ad: i.ac, neden: `parçanın öbür yüzünde (${P.arka.yuz}): ${o.onYuz?.(P) ? 'kapak çevrilir, ön yüz programıyla işlenir' : 'çizimi DXF paketindedir, parça çevrilip uygun bıçakla işlenir'}` });
    if (P.alin) atlanan.push({ parca: pi, ad: `${P.alin} alın vidası`, neden: 'kenar (yatay) delme' });
    if (P.alinKavela) atlanan.push({ parca: pi, ad: `${P.alinKavela} alın kavelası`, neden: 'kenar (yatay) delme' });
  });

  // ---- yazım ----
  const satir = [];
  let N = 0, yer = ['', ''];
  const yaz = s => { N += 10; satir.push(`N${N} ${s}`); };
  const g1 = (p, f, zi) => { const X = s3(p[0]), Y = s3(p[1]); let s = 'G1'; if (X !== yer[0]) s += ' X' + X; if (Y !== yer[1]) s += ' Y' + Y; if (zi != null) s += ' ZI' + s3(zi); if (s !== 'G1') yaz(`${s} F${f}`); yer = [X, Y]; };
  const g4 = (p, f) => { yaz(`G4 X${s3(p[0])} Y${s3(p[1])} R${s3(r)} F${f} `); yaz(`F${f}`); yer = [s3(p[0]), s3(p[1])]; };
  const ac = (p, ploo) => { yaz(`TP=1 X${s3(p[0])} Y${s3(p[1])} QVR=${M.freze.devir} G40 PRF=${s3(-M.yaklasma)} QVD=2 QVF=2 L=PON PLOO=${Math.round(ploo)}`); yer = [s3(p[0]), s3(p[1])]; };
  const kapa = () => yaz(`QUP=${s3(M.kalkma)} L=PUP`);
  yaz('XO0 YO0 G0');
  // 1) delikler: takım takım (Ø3, sonra Ø5 grupları, sonra tek Ø5), en yakın komşu sırasıyla
  const vurus = vuruslar(delikler), takimlar = M.matkaplar.flatMap(m => [...(m.gruplar || []).map(g => ({ t: g.t, m, grup: true })), { t: m.t, m }]).filter(k => vurus.some(v => v.t === k.t));
  for (const k of takimlar) {
    const l = yakinSira(vurus.filter(v => v.t === k.t), v => v.nokta);
    if (k.grup) sayim.grup += l.length;
    l.forEach((d, i) => yaz(`X${s3(d.nokta[0])} Y${s3(d.nokta[1])} PRF=${s3(d.der)} T=${k.t} QVF=2 QVR=${k.m.devir || M.delikDevir} PNEXT=${i < l.length - 1 ? 1 : 0} L=G99`));
  }
  if (takimlar.length) yaz(`QUP=${s3(M.kalkma)} L=POFF`);
  yaz(`PAN=1 ST1="${M.freze.kod}" L=PATC`);
  // 2) kanallar: dik dalma, düz çizgi
  for (const kn of yakinSira(kanallar, k => k.a)) for (const k of kn.gecis) { ac(k.a, k.z + Math.hypot(k.son[0] - k.a[0], k.son[1] - k.a[1])); g1(k.a, M.dalma, k.z); g1(k.son, M.kesme); kapa(); } // geniş kanalın geçişleri art arda
  // 3) cepler (frezeyle oyulan delik): ortada dalma, içten dışa daireler (saat yönünde, kısa düz çizgilerle), ortaya dönüş
  for (const c of yakinSira(cepler, c => c.nokta)) {
    const [cx, cy] = c.nokta, rs = [], z = M.yaklasma + c.der;
    for (let q = c.R - r; q > 0.3; q -= 0.8 * M.freze.cap) rs.unshift(q);
    const noktalar = [];
    for (const q of rs) { const n = Math.max(12, Math.ceil(2 * Math.PI * q / 1.5)); noktalar.push([cx + q, cy]); for (let j = 1; j <= n; j++) noktalar.push([cx + q * Math.cos(-2 * Math.PI * j / n), cy + q * Math.sin(-2 * Math.PI * j / n)]); }
    noktalar.push([cx, cy]);
    let L = z, p = [cx, cy];
    for (const q of noktalar) { L += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; }
    ac([cx, cy], L); g1([cx, cy], M.dalma, z);
    for (const q of noktalar) g1(q, M.kesme);
    kapa();
  }
  // 3b) cam yuvaları (kör), sonra boşluklar: küçük boşluk iki geçişte, düşen parça fırlamasın
  for (const c of yakinSira(yuvalar, c => c.a)) for (const l of c.gecis) { ac(l[0], c.z + l.reduce((t, q, j) => t + (j ? Math.hypot(q[0] - l[j - 1][0], q[1] - l[j - 1][1]) : 0), 0)); g1(l[0], M.dalma, c.z); for (const q of l.slice(1)) g1(q, M.kesme); kapa(); }
  // 4) dış hatlar: önce küçük parçalar iki geçişte (hepsinin ilk geçişi, sonra ikincisi), sonra kalanlar küçükten büyüğe
  const kontur = (k, z) => {
    const y = k.yol, sec = y.map((e, i) => [e, i]).filter(([e]) => e.t === 'G1')
      .sort(([a], [b]) => Math.round(b.L * 2) - Math.round(a.L * 2) || (a.a[1] + a.b[1]) - (b.a[1] + b.b[1]) || (a.a[0] + a.b[0]) - (b.a[0] + b.b[0]))[0];
    const [e, ei] = sec, d = [(e.b[0] - e.a[0]) / e.L, (e.b[1] - e.a[1]) / e.L], orta = [(e.a[0] + e.b[0]) / 2, (e.a[1] + e.b[1]) / 2], rl = Math.min(z, e.L / 2);
    const bas = [orta[0] - d[0] * rl, orta[1] - d[1] * rl], cevre = y.reduce((t, o) => t + o.L, 0);
    ac(bas, Math.hypot(rl, z) + cevre);
    g1(orta, M.dalma, z); g1(e.b, M.kesme);
    for (let j = 1; j < y.length; j++) { const o = y[(ei + j) % y.length]; if (o.t === 'G4') g4(o.b, M.kesme); else g1(o.b, M.kesme); }
    g1(orta, M.kesme); kapa(); sayim.kontur++;
  };
  for (const k of [...bosluklar].sort((a, b) => a.alan - b.alan)) { if (k.kucuk) { kontur(k, Zt - M.deri); sayim.kontur--; } kontur(k, Zt); sayim.kontur--; }
  const kucukler = konturlar.filter(k => k.kucuk).sort((a, b) => a.alan - b.alan), buyukler = konturlar.filter(k => !k.kucuk).sort((a, b) => a.alan - b.alan);
  for (const k of kucukler) kontur(k, Zt - M.deri);
  for (const k of kucukler) { kontur(k, Zt); sayim.gecis2++; }
  for (const k of buyukler) kontur(k, Zt);
  // 5) son kesim: kullanılan alanın sağından levha boyunca
  const xs = konturlar.length ? Math.max(...konturlar.map(k => k.x)) : 0;
  if (konturlar.length && xs < lv.lx - 0.5) { ac([xs, 0], Zt + lv.ly); g1([xs, 0], M.sonDalma, Zt); g1([xs, lv.ly], M.kesme); kapa(); }
  yaz(`QUP=${s3(M.kalkma)} L=POFF`);
  yaz('L=PMOFF');

  const yorum = [...new Set(takimlar.flatMap(({ t, m }) => t.split(',').map(k => `;TAKIM CAGIRMA ADI=${k}, TAKIM ADI=${m.ad}, CAP=${m.cap.toFixed(2)}`))),
    `;TAKIM CAGIRMA ADI=${M.freze.kod}, TAKIM ADI=${M.freze.ad}, CAP=${M.freze.cap.toFixed(2)}`];
  return { metin: programMetni(lv, etiketler, yorum, satir, o.tarih), etiketler, sayim, atlanan, hata };
}
// Programın dosya düzeni: açıklama, bölümler, levha ölçüsü, etiketler, takım listesi ve satırlar
export function programMetni(lv, etiketler, yorum, satir, tarih) {
  const iki = i => String(i).padStart(2, '0'), dort = n => String(Math.max(0, n)).padStart(4, '0');
  const etk = etiketler.map(([x, y], i) => `N${40 + 10 * i} PLABELX(${iki(i)})=${dort(x)} PLABELY(${iki(i)})=${dort(y)} PLABELR(${iki(i)})=2 PLABEL_PNG(${iki(i)})=${iki(i)}`);
  return ['[COMMENTO]', `ARTAPP ${tarih || tarihYaz(new Date())}`, '%', ...CENTRO, '[PARAMETRI01]',
    `N10 KA=0 G71 HC=1 LX=${sayi(lv.lx)} LY=${sayi(lv.ly)} LZ=${sayi(lv.lz)} PNULL=1 PRS=1 PUOS=1`, ...ETIKET_A,
    `N20 P_LBL_N=${etiketler.length} PDIMX_LABEL=${ETIKET_MM} PDIMY_LABEL=${ETIKET_MM}`, 'N30 L=P_INIT_LBL_PAR.pcni ; INITIALIZING ARRAY OF LABELS DATA', ...ETIKET_B,
    ...etk, `N${Math.max(580, 40 + 10 * etiketler.length)} L=PRIMO`, '%', '[UTENSILI01]', '%', '[CONTORNATURA01]', ...yorum, ...satir, '', '%'].join('\n');
}
export const tarihYaz = d => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;

// Projenin bütün levha programları (resimsiz). Yerleşim kesim planıdır; parça arası freze çapı, kenardan en az 10 mm.
// Dönen: { plan, ayar, programlar: [{ ad, grup, levha, levhaSayisi, parcalar: [{ x, y, w, h, don, P, e (cncParcalari öğesi), no, etiket }], metin, etiketler, sayim, atlanan, hata }], sigmayan, eslesmeyen }
export function makineProgramlari(p, o = {}) {
  const a0 = planAyari(p), q = { ...p, ayar: { ...(p.ayar || {}), kesim: { ...(p.ayar?.kesim || {}), testere: CNC_PAY.freze, kenar: Math.max(a0.kenar, MAKINE.kenar) } } };
  const Y = o.yeniden || null; // yalnızca yeniden kesilecek parçalar (yeniden.js): { plan, etiket, parca }
  const plan = Y ? Y.plan : kesimPlani(q), a = plan.ayar, kural = islemeKurali(p), ur = uretimAyari(p), havuz = new Map();
  const anahtar = (malzeme, tur, renk, kalinlik, ad, boy, en) => [malzeme, tur || '', renk, kalinlik, ad, boy, en].join('|');
  for (const e of cncParcalari(p)) { const k = anahtar(e.s.malzeme, e.s.tur, e.s.renk, e.s.kalinlik, e.s.ad, e.s.boy, e.s.en); (havuz.get(k) || havuz.set(k, []).get(k)).push(e); }
  projeAyarla(p.ayar);
  // etiket resmi yazdırılan etiketin aynısı (aynı plan, aynı numara); yoksa parçanın kendi bilgisinden kurulur
  const basili = Y ? Y.etiket : new Map(parcaEtiketleri(q).etiketler.map(t => [t.no, t]));
  const tarih = o.tarih || tarihYaz(new Date()), programlar = [];
  let eslesmeyen = 0;
  for (const g of plan.gruplar) [...g.levhalar, ...(g.stokLevha || [])].forEach((l, j) => {
    const stokta = j >= g.levhalar.length, i = stokta ? j - g.levhalar.length : j; // stoktaki artık: kendi ölçüsünde, A1 / A2
    const lx = stokta ? l.olcu.boy : g.olcu?.boy || a.boy, ly = stokta ? l.olcu.en : g.olcu?.en || a.en, sira = stokta ? 'A' + (i + 1) : i + 1, sayi = stokta ? 'A' + g.stokLevha.length : g.levhalar.length;
    const parcalar = l.konan.map(c => {
      const e = Y ? Y.parca.get(c.no) : kimAl(havuz.get(anahtar(g.malzeme, g.tur, g.renk, g.kalinlik, c.ad, c.boy, c.en)), c.kim, a.damar);
      if (!e) eslesmeyen++;
      const s = e?.s || { malzeme: g.malzeme, tur: g.tur, renk: g.renk, kalinlik: g.kalinlik, ad: c.ad, boy: c.boy, en: c.en, bant: 0 };
      const P = e?.P || { ad: c.ad, malzeme: g.malzeme, boy: c.boy, en: c.en, kalinlik: g.kalinlik, islem: [], alin: 0, alinKavela: 0 };
      const b = camParcaBilgisi(s, parcaYonu(a, s), ur);
      const etiket = basili.get(c.no) || { no: c.no, levha: sira, levhaSayisi: sayi, malzeme: g.malzeme, tur: g.tur, renk: g.renk, kalinlik: g.kalinlik, ad: c.ad, boy: c.boy, en: c.en,
        cam: e && !e.kalan ? camEtiketi(P.ad, s.malzeme, e.sira) : camEtiketi(c.ad, g.malzeme), poz: e?.poz || 0, kod: e?.kod || '', oda: e?.oda || '', modulNo: e?.no || 0,
        modul: e?.modul || (e?.grup === 'baza' ? 'Baza' : e?.grup === 'üst bitiş' ? 'Taç' : e?.grup === 'liste' ? 'Kapak listesi' : e?.grup === 'serbest' ? 'Serbest parça' : e?.grup ? 'Ada' : ''), malzemeAdi: b.malzeme, bant: b.bant, desen: !b.doner };
      return { x: c.x, y: ly - c.y - c.h, w: c.w, h: c.h, don: c.don, P, e, no: c.no, etiket };
    });
    const prg = levhaProgrami({ lx, ly, lz: g.kalinlik, parcalar }, { tarih, cep: kural.cncCep >= 0.5, mentese: kural.cncMentese >= 0.5, onYuz: P => { const i = P.arka?.islem.find(x => x.hat); return !!i && !!takimlar[onYuzTakimi(i)].kod; } });
    programlar.push({ ad: l.program, grup: g, levha: sira, levhaSayisi: sayi, olcu: { boy: lx, en: ly }, parcalar, ...prg });
  });
  projeAyarla(p.ayar);
  const sigmayan = plan.gruplar.flatMap(g => g.sigmayan.map(s => ({ grup: g, s })));
  return { plan, ayar: a, programlar, onYuz: onYuzIsleri(programlar, takimlar, { tarih }), sigmayan, eslesmeyen, cep: kural.cncCep >= 0.5 };
}

// SVG → PNG (tarayıcıda): beyaz zemin, kare. Sayfaya gömülü SVG'de ad alanı gerekmez; tek başına resim olarak açılan SVG'de gerekir.
async function svgPng(svg, px) {
  const tam = svg.replace(/width="[^"]*mm" height="[^"]*mm"/, `width="${px}" height="${px}"`).replace(/^<svg (?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg" ');
  const url = URL.createObjectURL(new Blob([tam], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('etiket resmi çizilemedi')); img.src = url; });
    const cv = document.createElement('canvas'); cv.width = cv.height = px;
    const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, px, px); g.drawImage(img, 0, 0, px, px);
    const blob = await new Promise(ok => cv.toBlob(ok, 'image/png'));
    return new Uint8Array(await blob.arrayBuffer());
  } finally { URL.revokeObjectURL(url); }
}

const TR_HARF = { ç: 'c', Ç: 'C', ğ: 'g', Ğ: 'G', ı: 'i', İ: 'I', ö: 'o', Ö: 'O', ş: 's', Ş: 'S', ü: 'u', Ü: 'U' };
const csv = l => l.map(v => /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';');
const tr = n => String(Math.round(n * 10) / 10).replace('.', ',');
// aynı işlemler bir kez, adediyle: "4 × Ø8 kavela (neden)"; "22 alın vidası" gibi adetli adlar toplanır
function topla(liste) {
  const m = new Map();
  for (const x of liste) { const n = Number(/^\d+(?= )/.exec(x.ad)?.[0]) || 1, ad = x.ad.replace(/^\d+ /, ''), k = `${ad}|${x.neden}`; const v = m.get(k) || m.set(k, { ad, neden: x.neden, n: 0 }).get(k); v.n += n; }
  return [...m.values()];
}

// Makine paketi (ZIP): her levhanın programı (.pcni) ve parça etiketleri (PROGRAM_00.PNG …), levha listesi ve OKU.txt (UTF-8, Türkçe).
// Her program geri okunup çizimle karşılaştırılır (programoku.js); geçmeyen program pakete konmaz, nedeni OKU.txt'te yazar.
// o: { firma: { ad, logo }, png: true (tarayıcıda etiket resimleri), tarih, sec: Set (yalnız bu programlar) }
// Dönen: { ad, veri: Uint8Array, dosyalar, levha, parca, atlanan, hata, engel, sigmayan }
export async function makinePaketi(p, o = {}) {
  const is = makineProgramlari(p, o), dosyalar = [], bilgi = { firma: o.firma?.ad || '', logo: o.firma?.logo || '', proje: p.ad || '', musteri: p.bilgi?.musteri || '' };
  const liste = ['Program;Levha;Malzeme;Kalınlık;Etiket resmi;Parça no;Parça;CAM adı;Oda;Modül no;Modül;Boy;En;Döndürüldü;X (sol alt);Y (sol alt);İşlemler;Makinede yapılmayan'];
  let atlananSay = 0;
  const hatalar = [], engel = [];
  if (o.sec) is.programlar = is.programlar.filter(x => o.sec.has(x.ad));
  for (const x of is.programlar) { x.denetim = programDenetle(x.metin, x.parcalar, x.atlanan, matkapCaplari()); if (x.denetim.hata.length) engel.push(...x.denetim.hata.map(h => `${x.ad}: ${h}`)); }
  is.programlar = is.programlar.filter(x => !x.denetim.hata.length);
  const onYuz = is.onYuz.filter(x => x.metin && !x.hata.length && (!o.sec || o.sec.has(x.ad))).filter(x => { x.denetim = onYuzDenetle(x.metin, x.parcalar[0].P, takimlar); engel.push(...x.denetim.hata.map(h => `${x.ad}: ${h}`)); return !x.denetim.hata.length; });
  for (const x of onYuz) dosyalar.push({ ad: `${x.ad}.pcni`, veri: x.metin });
  for (const prg of is.programlar) {
    dosyalar.push({ ad: `${prg.ad}.pcni`, veri: prg.metin });
    for (let i = 0; i < prg.parcalar.length; i++) {
      const c = prg.parcalar[i], sira = String(i).padStart(2, '0'), at = topla(prg.atlanan.filter(x => x.parca === i));
      atlananSay += at.reduce((t, x) => t + x.n, 0);
      if (o.png !== false) dosyalar.push({ ad: `${prg.ad}_${sira}.PNG`, veri: await svgPng(etiketSvg(c.etiket, bilgi, bilgi.logo ? 'tanim' : ''), MAKINE.etiketPx) });
      liste.push(csv([prg.ad, `${prg.levha} / ${prg.levhaSayisi}`, camMalzemeAdi(prg.grup), prg.grup.kalinlik, `${prg.ad}_${sira}.PNG`, c.no, c.P.ad, c.etiket.cam + (c.etiket.poz ? '$' + c.etiket.poz : ''),
        c.etiket.oda, c.etiket.modulNo || '', c.etiket.modul, c.P.boy, c.P.en, c.don ? 'evet' : 'hayır', tr(c.x), tr(c.y), islemOzeti(c.P), at.map(x => `${x.n} × ${x.ad} (${x.neden})`).join(' · ')]));
    }
    hatalar.push(...prg.hata.map(h => `${prg.ad}: ${h}`));
  }
  const toplam = is.programlar.reduce((t, x) => { for (const k in x.sayim) t[k] = (t[k] || 0) + x.sayim[k]; return t; }, {});
  const parca = is.programlar.reduce((t, x) => t + x.parcalar.length, 0), ozet = topla(is.programlar.flatMap(x => x.atlanan));
  dosyalar.push({ ad: 'levha-listesi.csv', veri: '\ufeff' + liste.join('\r\n') + '\r\n' });
  dosyalar.push({ ad: 'OKU.txt', veri: '\ufeff' + [
    `ARTAPP CNC makine dosyası — ${p.ad || 'proje'}`,
    `Makine: ${MAKINE.ad}. Biçim, bu makine için yazılmış örnek program dosyalarından alındı (09.12.2026 ve 07.10.2026).`,
    '',
    'ÖNCE BUNU OKUYUN',
    '  Bu dosyalar doğrudan makineye gönderilir. İlk kullanımda:',
    '  1. Programı makinenin ekranında açın; çizimini (benzetimini) kesim planındaki yerleşimle karşılaştırın.',
    '  2. İlk levhayı boşta (Z yükseltilmiş) ya da hurda bir levhayla çalıştırın; derinlikleri ve delik yerlerini ölçün.',
    '  3. Sorun yoksa gerçek levhaya geçin. Bir şey tutmazsa makineyi durdurun ve bildirin.',
    '',
    'İÇİNDEKİLER',
    `  ${is.programlar.length} levha programı (.pcni), ${parca} parça. Her programın yanında parça etiketlerinin resimleri vardır:`,
    '  PROGRAM_00.PNG, PROGRAM_01.PNG … (70 × 70 mm, 560 × 560 piksel). Programı ve resimlerini aynı klasörde tutun.',
    '  Etiketteki karekod telefonun kamerasıyla okutulunca dolabın tel görünüşü açılır, o parça kırmızı görünür (telefonda internet gerekir).',
    '  levha-listesi.csv: her levhadaki parçalar, etiket resmi, parça numarası, dolap, konum ve işlemler (Excel ile açılır).',
    ...is.programlar.map(x => `    ${x.ad.padEnd(44)} ${String(x.parcalar.length).padStart(3)} parça  ${camMalzemeAdi(x.grup)}${String(x.levha).startsWith('A') ? `  (stoktaki artık ${x.olcu.boy} × ${x.olcu.en} mm)` : ''}`),
    ...(is.programlar.some(x => String(x.levha).startsWith('A')) ? ['  Levha sütununda A ile başlayanlar stoktaki artıklardır: makineye artığı koyun, sol üst köşesini levha köşesi gibi sıfırlayın.'] : []),
    '',
    'DENETİM',
    '  Her program yazıldıktan sonra geri okundu, delikleri ve kesimleri çizimle karşılaştırıldı. Kontrol kodları:',
    ...is.programlar.map(x => `    ${x.ad.padEnd(44)} ${kontrolKodu(x.metin)}`),
    ...onYuz.map(x => `    ${x.ad.padEnd(44)} ${kontrolKodu(x.metin)}`),
    ...(engel.length ? ['  DENETİMDEN GEÇMEYEN PROGRAMLAR PAKETE KONMADI:', ...engel.map(h => '    ' + h)] : []),
    ...(onYuz.length ? ['', 'KAPAKLARIN ÖN YÜZÜ', '  Bu programlar levhayla değil, kesilmiş kapakla çalışır: kapağı ön yüzü yukarıda, tek başına makinenin sıfır köşesine bağlayın.',
      '  Kapağın altı solda, önden bakışta sağ kenarı operatöre yakın durur (sıfır noktası kapağın sağ alt köşesidir). Önce hurda bir kapakta deneyin.',
      ...onYuz.map(x => `    ${x.ad.padEnd(30)} ${x.parcalar[0].P.boy} × ${x.parcalar[0].P.en} mm, ${x.adet} kapak (parça no ${x.nolar.join(', ')}), takım ${x.takim.kod}`)] : []),
    '',
    'MAKİNE AYARLARI',
    `  Levha ${is.ayar.boy} × ${is.ayar.en} mm${is.ayar.olculer ? ', malzemeye özel ölçüler: ' + is.plan.gruplar.filter(g => is.ayar.olculer[g.anahtar]).map(g => `${camMalzemeAdi(g)} ${g.olcu.boy} × ${g.olcu.en}`).join(', ') : ''} (kalınlık levha türüne göre). Parçalar sol üst köşeden dizilir; kenardan ${is.ayar.kenar} mm, aralarında ${MAKINE.freze.cap} mm.`,
    `  Delik: 3 mm matkap T=5; devir ${MAKINE.delikDevir}. Boydan boya deliğin derinliği levha kalınlığıdır.`,
    ...takimlar.matkap.map(m => `  ${tr(m.cap)} mm matkap T=${m.t}; devir ${m.devir} (takım tablosundan).`),
    '  Raf pimi (32 mm aralıklı üç 5 mm delik) örnekteki gibi tek vuruşta: T=7,8,9 (üçü levhanın eni yönünde) ya da T=1,9,10 (üçü levhanın boyu yönünde).',
    '  Üçlü olmayan 5 mm delik (kulp) T=7 ile tek tek delinir. Örnek dosyalarda tek 5 mm delik yoktur: ilk levhada özellikle kulp deliğini ölçün.',
    `  Freze: ${MAKINE.freze.kod} (${MAKINE.freze.cap} mm), ${MAKINE.freze.devir} devir; yüzeyin ${MAKINE.yaklasma} mm üstünden iner (PRF=-${MAKINE.yaklasma}); F${MAKINE.dalma} dalma, F${MAKINE.kesme} kesme.`,
    '  Dış hat parçanın çevresinden, saat yönünde kesilir; en uzun kenarın ortasından 45 derece rampayla girilir.',
    `  Kısa kenarı ${MAKINE.kucuk.kisa} mm'den az ya da alanı 0,1 m²'den küçük parça iki geçişte kesilir (önce ${MAKINE.deri} mm deri bırakılır); bunlar önce kesilir.`,
    '  En sonda kullanılan alanın sağından levha boyunca kesilir (artık levha ayrılır).',
    '  Etiket: her parçanın ortasına; resim adı PROGRAM_SIRA.PNG.',
    '',
    `BU PAKETTE: ${toplam.delik || 0} delik, ${toplam.kanal || 0} kanal geçişi, ${toplam.cep || 0} frezeyle oyulan delik, ${toplam.kontur || 0} dış hat geçişi (${toplam.gecis2 || 0} küçük parça iki geçişli).`,
    '',
    'MAKİNEDE YAPILMAYANLAR (elle ya da başka makinede)',
    ...(ozet.length ? ozet.map(x => `  ${String(x.n).padStart(4)} × ${x.ad} — ${x.neden}`) : ['  yok']),
    is.cep ? '  (Matkabı olmayan delikler frezeyle oyuluyor: İşleme kuralları › "CNC makine dosyası: … frezeyle oyulsun": Evet.)'
      : '  Matkabı olmayan delikleri (kavela ya da rafix seçildiyse: 8 ve 20 mm) frezeyle oydurmak için: İşleme föyü › İşleme kuralları › "CNC makine dosyası: … frezeyle oyulsun" için "Evet" seçin.',
    '  Ray hizası işaret çizgisi ve hazır kapak modellerinin oyma desenleri makine dosyasına girmez. Cam, tezgah ve şablonla kesilen kavisli parçalar pakette yoktur.',
    ...(is.sigmayan.length ? ['', 'LEVHAYA SIĞMAYAN PARÇALAR', ...is.sigmayan.map(({ grup, s }) => `  ${camMalzemeAdi(grup)}  ${s.ad} ${s.boy} × ${s.en}${s.adet > 1 ? ` (${s.adet} adet)` : ''}`)] : []),
    ...(hatalar.length ? ['', 'KESİLEMEYEN DIŞ HATLAR', ...hatalar.map(h => '  ' + h)] : []),
    '',
    'Kesim planı sayfası (testere payı 6, kenar payı en az 10 mm iken) ve parça etiketleri bu dosyalarla aynı numaraları taşır.',
  ].join('\r\n') + '\r\n' });
  const ad = (String(p.ad || 'proje').replace(/[çÇğĞıİöÖşŞüÜ]/g, c => TR_HARF[c]).replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'proje') + (o.yeniden ? '-yeniden-kesim' : '') + '-cnc-makine.zip';
  return { ad, veri: zipYap(dosyalar), dosyalar, onYuz: onYuz.length, levha: is.programlar.length, parca, atlanan: atlananSay, hata: hatalar.length, engel: engel.length, sigmayan: is.sigmayan.length };
}
