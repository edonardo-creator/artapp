// Parça işleme: her levha parçasının delikleri, menteşe yuvaları, kulp delikleri, gola kertmeleri ve ray hizaları.
// Ölçüler parçanın kendi yüzünde verilir: X parçanın boyu, Y eni boyunca; başlangıç köşesi ve işlenen yüz parçada yazar.
// Koordinatlar işlenen yüze karşıdan bakışa göredir (sol ve sağ yan birbirinin aynasıdır); CNC dosyası aynı veriyi kullanır.
// Varsayılan kurallar atölyenin CAM kütüphanesindeki ayarlardan alınmıştır (MODULER arşivi, 2020–2022;
// DEFAULT_HELPERS/(DEFAULT) içindeki CONNECTORS, DOWEL, SCREW, HINGE, ASHELF_AND_DIVIDER, HANDLE ayarları). Hepsi ISLEME_KURAL içindedir:
//   gövde birleşimi: vida; kavela tercihtir ("kavela" kuralı 1 ise kavela + vida, başlangıçta yalnız vida: atölyenin makine programlarındaki gibi).
//     Yan panelin iç yüzünde Ø3 boydan boya vida deliği (ön ve arka kenardan 60 mm: atölyenin makine programlarındaki yer, 38 ve 58 cm derin yanlarda aynı; kütüphanede 82 yazar; vida 4 × 50)
//     ve tercih edilirse Ø8, 14 mm derin kavela deliği (kenardan 92 mm: vidayla arası kütüphanedeki gibi 32 mm kalır; kütüphanede 50 ve 82).
//     200 mm'den kısa birleşimde (kayıt) uçlardan 15 mm içeride iki vida, ortada tek kavela; 79 mm'den kısada işlem yok.
//     Yatay parçanın alnındaki kavela deliği (Ø8, 18 mm) yatay delmedir; yerleştirmeli CNC'de delinmez, föyde adet olarak yazar.
//   raf pimi: Ø5, 14 mm derin (atölyenin makinede çalışan programlarındaki derinlik, CNC.pcni; kütüphanede 10 yazar); rafın ön ve arka kenarından 50 mm içeride; raf hizasında ve 32 mm aşağı–yukarısında (üç kademe)
//   menteşe yuvası: Ø35, 15 mm derin; kapağın kenarından merkeze 23 mm; alttan ve üstten 100 mm, aradakiler eşit aralıklı.
//     Yuvanın 9,5 mm içerisinde, 45 mm aralıklı iki vida işareti (Ø3, 1 mm)
//   menteşe tabanı: yan panelde ön kenardan 37 mm içeride, yuva hizasının 16 mm altında ve üstünde Ø3, 1 mm derin iki işaret deliği
//   kulp: Ø5 boydan boya; delik aralığı kulp kataloğundaki (eB Creator'dan gelen) değerdir; temel modellerde 16 cm çubuk 128, 32 cm çubuk 288 mm
//   menteşe sayısı: eB Creator'daki kural (kapak boyu 95 cm'ye kadar 2, 150'ye kadar 3, 200'e kadar 4, üstünde 5)
//   gola: yan panelin ön üst köşesinde 26 × 58 mm L kertme; ara profilde 26 × 73 mm C kertme (kütüphaneden alınmadı: arşivde kertme ölçüsü yok, yalnızca iç köşe yarıçapı 15 mm)
//   çekmece rayı (arşivdeki DRAWER_DEFAULT, RAIL_HOLES): yan panelin iç yüzünde Ø3, 2 mm derin iki işaret deliği; ön kenardan 37 mm ve 293 mm (37 + 256),
//     çekmece önünün alt kenarından 60 mm yukarıda. Arşivde bütün ray boylarında aynı koordinat yazılıdır (hazır ayar); rayYuk 0 yapılırsa delinmez.
//   raf bağlantısı: pim (başlangıç) ya da rafix (arşivdeki RAFIX_DEFAULT; arşivde raf işlemi "RAFIX" seçilidir). Rafixte rafın alt yüzünde, yan kenardan 9,5 mm içeride
//     Ø20, 14 mm derin yuva; yan panelde raf kalınlığının ortasında Ø5, 14 mm derin cıvata deliği; ikisi de rafın ön ve arka kenarından 50 mm içeride (ayar kademesi yok).
//   baza ayağı delikleri: arşivde kapalıdır (ARE_PLINTH_LEG_HOLES_AVAILABLE nil); ARTAPP'te de yoktur.
//   arkalık kanalı (arşivdeki GROOVES ve BACK_PANEL ayarları): yan panellerin iç yüzünde, alt tablanın üst ve üst tablanın alt yüzünde;
//     arka kenardan 11,5 mm içeride, arkalık kalınlığı + 0,5 mm geniş (8 mm arkalıkta 8,5), 8 mm derin. Ölçüler atölye standartlarındadır (moduller.js);
//     kanal, çizimde arkalığın levhaya girdiği yerden hesaplanır. Arkalık çakma seçilirse kanal açılmaz.
//     L köşe dolabında iki kol ayrı ayrı işlenir (B kolu çeyrek tur döndürülüp düz gövde gibi okunur): iki arkalığın kanalları,
//     iki yan panelin birleşim delikleri ve raf pimleri, iki kapağın kulp delikleri. Kavisli dolapta yan panelin kanalı açılır;
//     kavisli tablalar şablonla kesildiği için föyde yoktur (kanalı elde açılır, kesim listesindeki not).
import { BAGLANTI_KURAL, egikOlcu, kavisLevha, kavisKaburga, TANIM, parcalar, T, ARK, GOLA, KABLO_CAP, yerelCephe, yerelModul } from './moduller.js';
import { aksAdi } from './dolapaksesuar.js';
import { yatayBoyEkseni, YATAY_PARCA, dikKayit } from './ortak.js';
import { kulpAraligi } from './kulplar.js';
import { golaAyari, kendinAlani, kendindenMi } from './kulpsuz.js';
import { desenIslemleri } from './ozelkapak.js';
import { oymaIslemleri } from './oyma.js';
import { tezgahIsikli } from './led.js'; // karşılıklı içe aktarma: yalnız işlev içinde kullanılır

export const ISLEME_KURAL = { vidaCap: 3, vidaKenar: 60, vidaOrta: 6000, kavela: 0, kavelaCap: 8, kavelaDerin: 14, kavelaAlin: 18, kavelaKenar: 92, kucukParca: 200, kucukVidaKenar: 15, islemsiz: 79,
  pimCap: 5, pimDerin: 14, pimKenar: 50, pimAdim: 32,
  yuvaCap: 35, yuvaDerin: 15, yuvaKenar: 23, yuvaUc: 100, yuvaVida: 9.5, yuvaVidaAralik: 45, isaretCap: 3, isaretDerin: 1,
  tabanCap: 3, tabanDerin: 1, tabanOn: 37, tabanAralik: 32, kulpCap: 5, golaDerin: 26, golaL: 58, golaC: 73,
  rayCap: 3, rayDerin: 2, rayOn: 37, rayAralik: 256, rayYuk: 60,
  aksCap: 3, aksDerin: 2, // takılı aksesuarın vida yerleri: üreticinin montaj kılavuzundaki yerler (dolapaksesuar.js, BAGLANTI); ray vidası gibi işaret delinir
  rafBag: 0, rafixCap: 20, rafixDerin: 14, rafixKenar: 9.5, rafixCivata: 5, rafixCivataDerin: 14,
  ledKanal: 0, ledGen: 18, ledDer: 8, ledOn: 40, // gömme LED profilinin kanalı: ışıklı üst dolabın altına ve ışıklı rafların altına (1 ise)
  basAc: 0, basCap: 3, basDerin: 2, basUc: 40, // bas-aç iticinin kapaktaki karşılığı (1 ise): kulpsuz kapağın açılan köşesinde, iticinin takıldığı tablanın ortası hizasında
  cncCep: 0, // CNC makine dosyası: makinede matkabı olmayan delik (Ø8, Ø20) 1 ise 6 mm frezeyle oyulur, 0 ise dosyaya girmez (listede yazar)
  menteseAgir: 0, // menteşe sayısı kapağın boyuna göre (0) ya da boyuna ve ağırlığına göre (1)
  cncMentese: 0 }; // menteşe yuvası (Ø35) CNC çıktılarına (DXF paketi, makine dosyası) girsin mi. 0: girmez; yeri işleme föyünde yazar, elde ya da menteşe makinesinde açılır
// Kurallar projede değiştirilebilir (ayar.isleme); [en küçük, en büyük, ad, birim, seçenekler (0 ve 1'in adı: açılır liste)]. Cihazın varsayılanı islemeVarsayilanKoy ile verilir.
export const ISLEME_ALAN = {
  kavela: [0, 1, 'Gövde birleşimi', '', ['Yalnız vida', 'Kavela + vida']],
  vidaCap: [2, 10, 'Vida deliği çapı', 'mm'], vidaKenar: [20, 150, 'Vida: ön ve arka kenardan', 'mm'],
  kavelaCap: [4, 12, 'Kavela çapı', 'mm'], kavelaDerin: [5, 16, 'Kavela derinliği (yan panelde)', 'mm'], kavelaKenar: [20, 150, 'Kavela: ön ve arka kenardan', 'mm'],
  pimCap: [3, 10, 'Raf pimi çapı', 'mm'], pimDerin: [5, 16, 'Raf pimi derinliği', 'mm'], pimKenar: [20, 150, 'Raf pimi: kenardan', 'mm'], pimAdim: [0, 64, 'Raf pimi kademe aralığı', 'mm'],
  yuvaCap: [20, 40, 'Menteşe yuvası çapı', 'mm'], yuvaDerin: [8, 16, 'Menteşe yuvası derinliği', 'mm'], yuvaKenar: [15, 30, 'Yuva merkezi: kapak kenarından', 'mm'], yuvaUc: [50, 250, 'Yuva: alttan ve üstten', 'mm'],
  menteseAgir: [0, 1, 'Menteşe sayısı', '', ['Kapak boyuna göre', 'Boyuna ve ağırlığına göre']],
  tabanOn: [20, 80, 'Menteşe tabanı: ön kenardan', 'mm'], tabanAralik: [0, 64, 'Menteşe tabanı delik aralığı', 'mm'], kulpCap: [3, 8, 'Kulp deliği çapı', 'mm'],
  golaDerin: [10, 60, 'Gola kertme derinliği', 'mm'], golaL: [20, 120, 'Gola L kertme yüksekliği', 'mm'], golaC: [20, 150, 'Gola C kertme yüksekliği', 'mm'],
  rayYuk: [0, 200, 'Ray deliği: çekmece önünün altından (0: delik yok)', 'mm'], rayOn: [10, 100, 'Ray deliği: ön kenardan', 'mm'], rayAralik: [0, 480, 'Ray deliği: ikinci delik aralığı (0: tek delik)', 'mm'],
  aksDerin: [0, 12, 'Aksesuar vidası deliği: derinlik (0: delik yok)', 'mm'],
  rafBag: [0, 1, 'Raf bağlantısı', '', ['Raf pimi', 'Rafix']],
  ledKanal: [0, 1, 'Gömme LED profili kanalı', '', ['Açılmasın', 'Açılsın']], ledGen: [4, 40, 'LED kanalı genişliği', 'mm'], ledDer: [3, 14, 'LED kanalı derinliği', 'mm'], ledOn: [15, 300, 'LED kanalının ortası: ön kenardan', 'mm'],
  basAc: [0, 1, 'Bas-aç karşılık deliği (kulpsuz kapak)', '', ['Açılmasın', 'Açılsın']], basCap: [3, 35, 'Bas-aç deliği çapı', 'mm'], basDerin: [1, 15, 'Bas-aç deliği derinliği', 'mm'], basUc: [15, 150, 'Bas-aç deliği: kapağın açılan kenarından', 'mm'],
  cncCep: [0, 1, 'CNC makine dosyası: matkabı olmayan delik (Ø8, Ø20) frezeyle oyulsun', '', ['Hayır', 'Evet']],
  cncMentese: [0, 1, 'CNC: menteşe yuvası açılsın', '', ['Hayır', 'Evet']],
};
let cihazVarsayilani = {};
const gecerli = kaynak => { const o = {}; for (const [k, [alt, ust]] of Object.entries(ISLEME_ALAN)) { const v = Number(kaynak?.[k]); if (kaynak?.[k] !== '' && kaynak?.[k] != null && Number.isFinite(v)) o[k] = Math.min(ust, Math.max(alt, v)); } return o; };
export function islemeVarsayilanKoy(o) { cihazVarsayilani = gecerli(o); }
// Projenin işleme kuralları: uygulamanın ölçüleri ← bu cihazın varsayılanı ← projeye yazılan ölçüler
// Gerçek ölçülü golada kertme ölçüsü projede seçilen profilden gelir (ayar.gola); burada ayrıca yazılmışsa yazılan geçerlidir.
const golaKural = g => g.yeni ? { golaDerin: g.der, golaL: g.L, golaC: g.C } : null;
export const islemeTemeli = p => ({ ...ISLEME_KURAL, ...golaKural(golaAyari(p?.ayar)) });
export const islemeKurali = p => {
  const R = { ...islemeTemeli(p), ...cihazVarsayilani, ...gecerli(p?.ayar?.isleme) };
  if (R.ledKanal >= 0.5) R.ledAlt = new Set([p?.moduller, ...(p?.odalar || []).map(o => o.veri?.moduller)].filter(Boolean).flatMap(l => l.filter(m => tezgahIsikli({ ...p, moduller: l }, m)).map(m => m.id))); // altında tezgah ışığı olan dolaplar
  return R;
};
// Kapak boyuna göre menteşe sayısı: eB Creator'daki kural (95 cm'ye kadar 2, 150'ye kadar 3, 200'e kadar 4, üstünde 5)
// Kapağın eni ve kalınlığı verilir, kurallarda "ağırlığa göre" seçiliyse ağırlığın istediği sayı da aranır (genel menteşe tablosu; kapakagirlik.js)
export const parcaKg = (boy, en, kal) => boy * en * kal / 1e9 * 720;
export const menteseIhtiyaci = (kg, en) => { const e = kg * (1 + Math.max(0, en - 600) / 1200); return e <= 6 ? 2 : e <= 12 ? 3 : e <= 17 ? 4 : 5; };
export const menteseSayisi = (boy, R = null, en = 0, kal = 18) => { const n = boy <= 950 ? 2 : boy <= 1500 ? 3 : boy <= 2000 ? 4 : 5; return R?.menteseAgir >= 0.5 && en > 0 ? Math.max(n, menteseIhtiyaci(parcaKg(boy, en, kal), en)) : n; };
// Menteşe yuvalarının kapağın altından yükseklikleri (mm)
export const menteseHizalari = (boy, R, en = 0, kal = 18) => { const n = menteseSayisi(boy, R, en, kal), uc = Math.min(R.yuvaUc, boy * 0.2); return Array.from({ length: n }, (_, i) => uc + (boy - 2 * uc) * (n === 1 ? 0.5 : i / (n - 1))); };
export const kavelaVar = R => R.kavela >= 0.5 && R.kavelaCap > 0; // gövde kavelayla da toplanıyor mu (tercih)
export const menteseYuvasi = i => i.t === 'delik' && i.ac === 'menteşe yuvası';
const yuv = n => Math.round(n * 10) / 10;

// Bir modülün levha parçaları ve işlemleri.
// Dönen: [{ ad, malzeme: 'Gövde' | 'Kapak', boy, en, kalinlik, yuz: işlenen yüz, kose: X ve Y'nin başladığı köşe,
//   arka: { yuz, kose, islem } (yalnızca iki yüzü de işlenen dikmede: öbür yüzün işlemleri, o yüze karşıdan bakarak ölçülmüş),
//   islem: [{ t: 'delik', x, y, cap, der (0: boydan boya), ac } | { t: 'kertme', x0, y0, x1, y1, ac } | { t: 'kanal', x0, y0, x1, y1, der, ac } | { t: 'cizgi', x, ac }
//     | { t: 'kenar', x0, y0, x1, y1, der, ac }] }]   kenar: J kulp oluğu ya da 45° pah (özel bıçak ister)
const DIKME = /^(Dikme|Cep dikmesi)$/;
export function modulIslemleri(m, kural) {
  const t = TANIM[m.tip];
  if (!t || !['alt', 'ust', 'boy'].includes(t.sinif)) return [];
  if (m.tip === 'gar_puf') { const kapak = new Set(parcalar(m).filter(q => q.mat === 'kapak').map(q => q.ad)); return modulIslemleri({ ...m, tip: 'sal_bank' }, kural).map(P => kapak.has(P.ad) ? { ...P, malzeme: 'Kapak' } : P); } // sandıklı bankın delikleri, dışı kapak malzemesi
  const R = kural || { ...ISLEME_KURAL, ...golaKural(GOLA), ...cihazVarsayilani }, hepsi = parcalar(m), ps = hepsi.filter(q => !q.sus && (!q.sekil || q.sekil === 'egik') && Number.isFinite(q.sx));
  if (ps.some(q => q.cephe)) { // yana bakan bölümü olan mobilya (çekmeceli baza, L masa): her bölüm kendi önünden okunur
    const oku = (c, mm) => govdeIslemleri(mm, R, ps.filter(q => q.cephe === c).map(q => c ? yerelCephe(q, m) : q), false).map(sade);
    return [...oku(undefined, m), ...oku('x+', yerelModul(m)), ...oku('x-', yerelModul(m))];
  }
  if (m.tip === 'kapama_kavis') return [...govdeIslemleri(m, R, ps, false).map(sade), ...kavisKaburga(m).map(q => ({ ad: q.ad, malzeme: 'Gövde', boy: yuv(q.sx), en: yuv(q.sz), kalinlik: yuv(q.sy), yuz: 'alt yüz', kose: 'sol – arka köşe', alin: 0, alinKavela: 0, dis: q.dis.map(([x, z]) => [x - q.x, z]), islem: [] }))];
  const kav = kavisLevha(m);
  if (kav.length) { // kavisli bitiş: tablalar dış kutusuyla işlenir, dış hattı sonra yazılır; kısa yan panel tablanın düz arka bölümünden vidalanır
    const ad = new Set(kav.map(q => q.ad)), oteki = ps.filter(q => !ad.has(q.ad)), oku = l => govdeIslemleri(m, R, [...l, ...oteki], false), A = oku(kav), kisa = oteki.filter(q => q.ad === 'Yan').sort((x, y) => x.sz - y.sz);
    const B = kisa.length > 1 && kisa[0].sz >= 40 ? oku(kav.map(q => { const x0 = Math.max(q.x, T), x1 = Math.min(q.x + q.sx, m.w - T); return { ...q, x: x0, sx: x1 - x0, sz: Math.min(q.sz, kisa[0].sz - q.z) }; })) : null;
    return A.map((P, i) => { const k = kav.find(q => q === P.q); if (k) { P.ad = 'Kavisli ' + k.ad.toLocaleLowerCase('tr'); P.dis = k.dis.map(([x, z]) => yerel(P, { x, y: k.y, z })); } return sade(B && P.q === kisa[0] ? B[i] : P); });
  }
  if (!String(m.tip).endsWith('_lkose')) return govdeIslemleri(m, R, ps, false, hepsi.filter(q => q.baglanti).map(q => q.baglanti)).map(sade);
  // L köşe: A kolu (duvar boyunca, ön yüzü +z) olduğu gibi işlenir. B kolu için bütün parçalar düşey eksen çevresinde çeyrek tur
  // döndürülür: B kolunun duvarı z' = 0, önü z' = kol derinliği, yan paneli düz gövdenin yan paneli olur. Her parça bir kez raporlanır:
  // B kolunun yan paneli, tablaları, rafları ve kapağı B okumasından; ötekiler A okumasından. B kolundaki arkalığın A kolundaki
  // tablaya açtığı kanal, köşeleri gerçek koordinata çevrilerek A okumasındaki parçaya eklenir.
  const sag = m.korYon === 'sag';
  const don = q => sag ? { ...q, x: q.z, z: m.w - q.x - q.sx, sx: q.sz, sz: q.sx } : { ...q, x: m.d - q.z - q.sz, z: q.x, sx: q.sz, sz: q.sx };
  const geri = n => sag ? { x: m.w - n.z, y: n.y, z: n.x } : { x: n.z, y: n.y, z: m.d - n.x };
  const A = govdeIslemleri(m, R, ps, true), B = govdeIslemleri({ ...m, w: m.d, d: m.w }, R, ps.map(don), true);
  return A.map((PA, i) => {
    const PB = B[i];
    if (PA.q.lRaf === 'B') return null; // tek parça L rafın ikinci kolu: birinci kolun parçasında
    if (PA.q.lRaf === 'A') { // tek parça L raf: iki kutunun birleşimi; delikler iki okumadan gerçek koordinata çevrilip toplanır
      const j = A.findIndex(P => P.q.lRaf === 'B' && P.q.lRafNo === PA.q.lRafNo);
      return j < 0 ? sade(PA) : sade(lRafParcasi(PA, A[j].q, B[j], geri));
    }
    const bKolu = PA.malzeme === 'Kapak' ? PA.eks === 'x' : PA.eks === 'z' || (PA.eks === 'y' && PA.q.z > 100);
    if (bKolu) return sade(PB);
    if (PA.eks === 'y') for (const [a, b, der] of PB.kanalHam || []) {
      const [xa, ya] = yerel(PA, geri(a)), [xb, yb] = yerel(PA, geri(b));
      PA.islem.push({ t: 'kanal', x0: Math.max(0, Math.min(xa, xb)), y0: Math.max(0, Math.min(ya, yb)), x1: Math.min(PA.boy, Math.max(xa, xb)), y1: Math.min(PA.en, Math.max(ya, yb)), der: yuv(der), ac: 'arkalık kanalı' });
    }
    return sade(PA);
  }).filter(Boolean);
}
// Tek parça L raf. PA: ana kolun parçası (A okuması), b: ikinci kolun kutusu (gerçek koordinat), PB: ikinci kolun B okumasındaki parçası.
// Parçanın düzlemi iki kutuyu kapsar; boy uzun kenardır. Dış hat (dis) L biçimidir: [[x, y], …] parçanın yüzünde.
function lRafParcasi(PA, b, PB, geri) {
  const a = PA.q, x0 = Math.min(a.x, b.x), x1 = Math.max(a.x + a.sx, b.x + b.sx), z0 = Math.min(a.z, b.z), z1 = Math.max(a.z + a.sz, b.z + b.sz);
  const q = { ...a, x: x0, z: z0, sx: x1 - x0, sz: z1 - z0 }, u = q.sx >= q.sz ? 'x' : 'z', v = u === 'x' ? 'z' : 'x';
  const L = { ...PA, q, u, v, ters: u !== 'x', ad: 'L raf', boy: Math.round(q['s' + u]), en: Math.round(q['s' + v]), yuz: 'alt yüz', kose: u === 'x' ? 'sol – arka köşe' : 'arka – sağ köşe', islem: [] };
  for (const h of PA.ham || []) { const [x, y] = yerel(L, h.n); L.islem.push({ t: 'delik', x, y, cap: h.cap, der: h.der, ac: h.ac }); }
  for (const h of PB?.ham || []) { const [x, y] = yerel(L, geri(h.n)); L.islem.push({ t: 'delik', x, y, cap: h.cap, der: h.der, ac: h.ac }); }
  // ikinci kol ana kolun önünde, bir ucundadır: o uç başta (sol köşe kuralı) ya da sonda (aynalanmış)
  const on = a.z + a.sz, son = b.z + b.sz, basta = Math.abs(b.x - a.x) < 1;
  const k = basta ? [[a.x, a.z], [a.x + a.sx, a.z], [a.x + a.sx, on], [b.x + b.sx, on], [b.x + b.sx, son], [a.x, son]]
    : [[a.x, a.z], [a.x + a.sx, a.z], [a.x + a.sx, son], [b.x, son], [b.x, on], [a.x, on]];
  L.dis = k.map(([x, z]) => yerel(L, { x, y: q.y, z }));
  return L;
}
// modül koordinatındaki noktayı parçanın yüzündeki (x, y)'ye çevirir
const yerel = (P, n) => { const x = n[P.u] - P.q[P.u]; let y = n[P.v] - P.q[P.v]; if (P.ters) y = P.q['s' + P.v] - y; return [yuv(x), yuv(y)]; };
// Çizgili işlem (boşluk, cep, oluk): çizgisi parçanın yüzüne çevrilir; sınır kutusu da yazılır
export const cizgili = (i, T) => { const hat = i.hat.map(T), xs = hat.map(p => p[0]), ys = hat.map(p => p[1]); return { ...i, hat, x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) }; };
const sirala = l => l.sort((a, b) => (a.t > b.t ? 1 : a.t < b.t ? -1 : 0) || (a.x ?? a.x0) - (b.x ?? b.x0) || (a.y ?? a.y0 ?? 0) - (b.y ?? b.y0 ?? 0));
const sade = P => ({ ad: P.ad, malzeme: P.malzeme, boy: P.boy, en: P.en, kalinlik: P.kalinlik, yuz: P.yuz, kose: P.kose, alin: P.alin || 0, alinKavela: P.alinKavela || 0, ...(P.dis ? { dis: P.dis } : null), ...(P.egik ? { egik: P.egik } : null),
  ...(P.arka ? { arka: { ...P.arka, islem: sirala(P.arka.islem) } } : null), islem: sirala(P.islem) });
// Düşey panelin bir yüzü (yon 1: sağa bakan yüz, -1: sola bakan yüz). Çizim o yüze karşıdan bakılarak yapılır: X parçanın boyu, Y eni, aynalama yok.
const yuzDuzeni = (u, yon) => u === 'y' ? { ters: yon < 0, kose: yon > 0 ? 'alt – arka köşe' : 'alt – ön köşe' } : { ters: yon > 0, kose: yon > 0 ? 'arka – üst köşe' : 'arka – alt köşe' };
// Dikmenin iki yüzündeki delikler. P.islem: esas yüz (P.icYon), P.karsi: öbür yüz (aynı koordinatta). Aynı yere iki yüzden gelen ve levhada buluşan
// delik bir kez, boydan boya delinir (raf pimi, kavela); boydan boya delik yüz ayırmaz. Kalanı öbür yüzün ayrı işlemidir (P.arka).
// Esas yüz, kör deliği çok olan yüzdür: makine parçayı bir yüzünden işler, öbür yüz için parça çevrilir.
function ikiYuzAyir(P) {
  const ayni = (a, b) => a.t === 'delik' && b.t === 'delik' && Math.abs(a.cap - b.cap) < 0.05 && Math.abs(a.x - b.x) < 0.3 && Math.abs(a.y - b.y) < 0.3;
  const kalan = [];
  for (const i of P.karsi) {
    const es = i.t === 'delik' && P.islem.find(o => ayni(o, i));
    if (es && (!es.der || !i.der || es.der + i.der > P.kalinlik - 1)) { if (es.der) { es.der = 0; es.ac += ' (iki yandan)'; } continue; }
    if (i.t === 'delik' && !i.der) { P.islem.push(i); continue; }
    kalan.push(i);
  }
  delete P.karsi;
  if (!kalan.length) return;
  const cevir = l => { for (const i of l) { if (i.y != null) i.y = yuv(P.en - i.y); if (i.y0 != null) [i.y0, i.y1] = [yuv(P.en - i.y1), yuv(P.en - i.y0)]; } return l; }; // öbür yüzden bakınca en yönü ters döner
  const kor = l => l.filter(i => i.t === 'delik' && i.der).length, yer = l => l.filter(i => i.t === 'delik' && i.der > 5).length; // der > 5: işaret değil, gerçek delik
  let esas = P.icYon, on = P.islem, arka = kalan;
  if (yer(arka) > yer(on) || (yer(arka) === yer(on) && kor(arka) > kor(on))) { // öbür yüz esas olur: yüz ayırmayan işlemler onunla gider
    const ortak = on.filter(i => !(i.t === 'cizgi' || (i.t === 'delik' && i.der)));
    arka = on.filter(i => !ortak.includes(i)); on = cevir([...kalan, ...ortak]); esas = -esas;
  } else cevir(arka);
  const ad = y => y > 0 ? 'sağ yüz' : 'sol yüz';
  P.islem = on; P.icYon = esas; P.yuz = ad(esas); Object.assign(P, yuzDuzeni(P.u, esas));
  if (arka.length) P.arka = { yuz: ad(-esas), kose: yuzDuzeni(P.u, -esas).kose, islem: arka };
}
// Üstü eğik parçanın (kapak, arkalık) dış hattı: X yükseklik, Y modülün solundan
const egikHat = q => { const n = v => Math.round(v * 10) / 10, en = Math.round(q.sx), boy = Math.round(q.sy); return [[0, 0], [Math.min(boy, n(q.e.u0)), 0], [Math.min(boy, n(q.e.u1)), en], [0, en]]; };
// Bir gövdenin (ya da L köşenin bir kolunun) işlemleri. lk: L köşe okuması (yalnızca bu kola bakan kapak ve kulp işlenir).
// baglar: takılı aksesuarların vida yerleri (moduller.js, baglanti)
function govdeIslemleri(m, R, ps, lk, baglar = []) {
  const paneller = [];
  for (const q of ps) {
    if (q.mat !== 'govde' && q.mat !== 'kapak') continue;
    const k = Math.min(q.sx, q.sy, q.sz);
    if (q.sekil === 'egik' && q.ad === 'Eğik üst tabla') { const E = egikOlcu(m); paneller.push({ q, eks: 'e', u: 'x', v: 'z', ad: q.ad, malzeme: 'Gövde', boy: Math.round(E.tabla), en: Math.round(q.sz), kalinlik: T, islem: [], yuz: '', kose: '', ters: false, egik: `iki ucu ${String(Math.round(E.aci * 10) / 10).replace('.', ',')}° eğik, birbirine paralel kesilir` }); continue; }
    if (q.sekil === 'egik' && q.ad === 'Arkalık') { paneller.push({ q, eks: 'a', u: 'y', v: 'x', ad: q.ad, malzeme: ARK < T ? 'Arkalık' : 'Gövde', boy: Math.round(q.sy), en: Math.round(q.sx), kalinlik: Math.round(q.sz), islem: [], yuz: 'arka yüz', kose: 'alt – sağ köşe (arkadan bakışta)', ters: false, dis: egikHat(q), egik: 'üst kenarı eğik' }); continue; }
    if (q.capraz) { paneller.push({ q, eks: 'c', u: 'x', v: 'z', ad: q.ad, malzeme: 'Gövde', boy: Math.round(q.kes[0]), en: Math.round(q.kes[1]), kalinlik: T, islem: [], yuz: '', kose: '', ters: false, dis: q.capraz }); continue; } // çapraz şişelik: ortasında geçme yuvası
    if (k > 25 || q.ad === 'Çekmece kasası') continue;
    const eks = q.sx === k ? 'x' : q.sy === k ? 'y' : 'z';
    if (q.mat === 'govde' && k <= ARK + 0.5 && ARK < T) continue; // arkalığın kendisi işlenmez
    // parçanın düzlemi: u = boy yönü, v = en yönü (kesim listesiyle aynı kural)
    let u, v;
    if (eks === 'y') [u, v] = (q.mat === 'govde' ? yatayBoyEkseni(q, m) === 'x' : q.sx >= q.sz) ? ['x', 'z'] : ['z', 'x'];
    else { const yatay = eks === 'x' ? 'z' : 'x', serit = Math.min(q.sy, q['s' + yatay]) < 120; [u, v] = serit && q['s' + yatay] > q.sy ? [yatay, 'y'] : ['y', yatay]; }
    if (q.ad === 'İç çekmece önü') [u, v] = ['x', 'y']; // boyu uzun kenarı (kesim listesiyle aynı)
    if (YATAY_PARCA.test(q.ad) || dikKayit(q)) [u, v] = [eks === 'x' ? 'z' : 'x', 'y'];
    const P = { q, eks, u, v, ad: q.ad, malzeme: q.mat === 'kapak' ? 'Kapak' : 'Gövde', boy: Math.round(q['s' + u]), en: Math.round(q['s' + v]), kalinlik: Math.round(q.kk || k), islem: [], yuz: '', kose: '', ters: false };
    if (q.sekil === 'egik') { if (q.mat === 'kapak') { P.dis = egikHat(q); P.egik = 'üst kenarı eğik'; } else if (Math.abs(q.e.u1 - q.e.u0) > 0.05) P.egik = `üst ucu testere yatırılarak kesilir: bir yüzü ${Math.round(Math.max(q.e.u0, q.e.u1) * 10) / 10}, öbür yüzü ${Math.round(Math.min(q.e.u0, q.e.u1) * 10) / 10} mm`.replace(/(\d)\.(\d)/g, '$1,$2'); }
    if (q.disHat) P.dis = q.disHat.map(n => [yuv(n[P.u] || 0), yuv(n[P.v] || 0)]);
    paneller.push(P);
  }
  const yanlar = paneller.filter(P => P.eks === 'x' && P.malzeme === 'Gövde' && !P.q.icBolme && !P.q.kafes), yataylar = paneller.filter(P => P.eks === 'y' && P.malzeme === 'Gövde' && !P.q.icBolme && !P.q.kafes);
  const merkezX = m.w / 2;
  // Yan panel: iç yüz işlenir. Sol yanda Y arkadan, sağ yanda önden ölçülür (yüze karşıdan bakınca X sağa, Y yukarı)
  for (const S of yanlar) {
    const solda = S.q.x + S.q.sx / 2 < merkezX;
    S.icYon = S.q.icYon || (solda ? 1 : -1); // iç yüzün x yönü; mobilyanın içindeki bölüm kendi yönünü taşır
    S.yuz = 'iç yüz'; Object.assign(S, yuzDuzeni(S.u, S.icYon));
  }
  for (const H of yataylar) { H.yuz = 'alt yüz'; H.ters = H.u !== 'x'; H.kose = H.u === 'x' ? 'sol – arka köşe' : 'arka – sağ köşe'; }
  for (const K of paneller.filter(P => P.malzeme === 'Kapak')) { K.yuz = 'arka yüz'; K.kose = 'alt – sağ köşe (arkadan bakışta)'; K.ters = false; // kapağın boyu sağa yatırılınca aynalanmamış çizim: eni arkadan bakışta sağdan (modülün solundan) başlar
    if (K.eks === 'y' && (K.q.ekDelik || K.q.delikler)) { K.yuz = 'alt yüz'; K.ters = K.u !== 'x'; K.kose = K.u === 'x' ? 'sol – arka köşe' : 'arka – sağ köşe'; } // masa tablası, örtü, basamak: alttan işlenir
  }
  for (const K of paneller) if (K.eks !== 'y' && (YATAY_PARCA.test(K.ad) || dikKayit(K.q))) { // kuşak, perde, korkuluk: boyu yatay
    if (K.eks === 'z') { K.yuz = 'ön yüz'; K.kose = 'sol – alt köşe'; K.ters = false; } else { const yon = K.q.x + K.q.sx / 2 < merkezX ? 1 : -1; K.yuz = 'iç yüz'; Object.assign(K, yuzDuzeni(K.u, yon)); }
  }
  for (const K of paneller) if (K.eks === 'x' && /^(Yatak yan levhası|Çekmece bölmesi)$/.test(K.ad)) { K.yuz = 'iç yüz'; Object.assign(K, yuzDuzeni(K.u, K.q.x + K.q.sx / 2 < merkezX ? 1 : -1)); }
  for (const K of paneller) if (K.eks === 'z' && K.q.ekDelik && !K.yuz) { K.yuz = 'arka yüz'; K.kose = 'alt – sağ köşe (arkadan bakışta)'; } // sırt paneli
  // Arkalık kanalı: kanallı arkalığın (gövdenin arkasından içeride duran) girdiği yan panellere ve tablalara açılır.
  // Tablada kanal iç yüzdedir: alt tablada üst yüz, üst tablada alt yüz; işlenen yüz ve başlangıç köşesi buna göre seçilir.
  const kanallar = []; // [panel, modül koordinatında iki karşı köşe, derinlik]
  for (const A of ps.filter(q => q.mat === 'govde' && q.ad === 'Arkalık' && q.sz <= ARK + 0.5 && ARK < T && q.z > 0.5)) {
    const z0 = A.z, z1 = A.z + A.sz + 0.5;
    for (const S of yanlar) {
      const gir = Math.min(A.x + A.sx, S.q.x + S.q.sx) - Math.max(A.x, S.q.x);
      if (gir < 0.5 || gir > S.q.sx - 2 || S.q.z > z0 || S.q.z + S.q.sz < z1) continue;
      const ya = Math.max(A.y, S.q.y), yb = Math.min(A.y + (A.e ? Math.min(A.sy, (S.q.x + S.q.sx / 2 < merkezX ? A.e.u0 : A.e.u1) + 5) : A.sy), S.q.y + S.q.sy); // eğik arkalıkta kanal o yandaki boya kadar
      if (yb - ya > 20) kanallar.push([S, { x: 0, y: ya, z: z0 }, { x: 0, y: yb, z: z1 }, gir]);
    }
    for (const H of yataylar) {
      const gir = Math.min(A.y + A.sy, H.q.y + H.q.sy) - Math.max(A.y, H.q.y);
      if (gir < 0.5 || gir > H.q.sy - 2 || H.q.z > z0 || H.q.z + H.q.sz < z1) continue;
      const xa = Math.max(A.x, H.q.x), xb = Math.min(A.x + A.sx, H.q.x + H.q.sx);
      if (xb - xa <= 20) continue;
      const ustYuz = A.y + A.sy / 2 > H.q.y + H.q.sy / 2; // arkalık parçanın üstünde duruyorsa kanal üst yüzdedir
      H.yuz = ustYuz ? 'üst yüz' : 'alt yüz'; H.ters = (H.u === 'x') === ustYuz;
      H.kose = H.u === 'x' ? (ustYuz ? 'sol – ön köşe' : 'sol – arka köşe') : (ustYuz ? 'arka – sol köşe' : 'arka – sağ köşe');
      kanallar.push([H, { x: xa, y: 0, z: z0 }, { x: xb, y: 0, z: z1 }, gir]);
    }
  }
  // Aksesuar vidaları: nokta başına levha ve yüz. Yatay levhanın tek yüzü işlenir; hiç işlemi olmayan levha gereken yüze çevrilir
  const aksNokta = [];
  if (R.aksDerin > 0) for (const b of baglar) for (const n of b.nokta) {
    const yak = (a, c) => Math.abs(a - c) < 1.6, icinde = (P, e) => n[e] > P.q[e] - 0.5 && n[e] < P.q[e] + P.q['s' + e] + 0.5, ac = 'aksesuar vidası: ' + aksAdi(b.it).toLocaleLowerCase('tr');
    if (n.yuz === 'sol' || n.yuz === 'sag') {
      const S = yanlar.find(S => yak(n.yuz === 'sol' ? S.q.x + S.q.sx : S.q.x, n.x) && icinde(S, 'y') && icinde(S, 'z'));
      if (S) aksNokta.push([S, n, ac, n.yuz === 'sol' ? 1 : -1]);
    } else if (n.yuz === 'kapak') {
      const K = paneller.find(P => P.malzeme === 'Kapak' && P.eks === 'z' && icinde(P, 'x') && icinde(P, 'y'));
      if (K) aksNokta.push([K, n, ac, 0]);
    } else {
      const ust = n.yuz === 'taban', H = yataylar.find(H => yak(ust ? H.q.y + H.q.sy : H.q.y, n.y) && icinde(H, 'x') && icinde(H, 'z'));
      if (!H) continue;
      if (H.yuz !== (ust ? 'üst yüz' : 'alt yüz')) {
        if (kanallar.some(k => k[0] === H) || aksNokta.some(a => a[0] === H)) continue; // öbür yüzü işleniyor: yeri föydeki notta yazar
        H.yuz = ust ? 'üst yüz' : 'alt yüz'; H.ters = (H.u === 'x') === ust;
        H.kose = H.u === 'x' ? (ust ? 'sol – ön köşe' : 'sol – arka köşe') : (ust ? 'arka – sol köşe' : 'arka – sağ köşe');
      }
      aksNokta.push([H, n, ac, 0]);
    }
  }
  // modül koordinatındaki noktayı parçanın yüzündeki (x, y)'ye çevirir
  // düşer kapağın altındaki tabla: menteşe tabanı üst yüzüne işaretlenir; yüz, delikler yazılmadan önce seçilir
  const duserTabla = K => yataylar.find(H => Math.abs(H.q.y - K.q.y) < T && H.q.x < K.q.x + K.q.sx / 2 && H.q.x + H.q.sx > K.q.x + K.q.sx / 2);
  if (BAGLANTI_KURAL) for (const K of paneller) if (K.malzeme === 'Kapak' && K.q.mentese === 'alt') {
    const H = duserTabla(K);
    if (!H || H.yuz === 'üst yüz' || kanallar.some(k => k[0] === H) || aksNokta.some(a => a[0] === H)) continue;
    H.yuz = 'üst yüz'; H.ters = H.u === 'x'; H.kose = H.u === 'x' ? 'sol – ön köşe' : 'arka – sol köşe';
  }
  const yerel = (P, n) => { const x = n[P.u] - P.q[P.u]; let y = n[P.v] - P.q[P.v]; if (P.ters) y = P.q['s' + P.v] - y; return [yuv(x), yuv(y)]; };
  // taraf: deliğin açıldığı yüz (1: parçanın sağa, -1: sola bakan yüzü). Dikmede esas yüzün karşısındaysa öbür yüzün listesine (karsi) yazılır
  const liste = (P, taraf) => taraf && taraf !== P.icYon && DIKME.test(P.ad) && !lk ? (P.karsi || (P.karsi = [])) : P.islem;
  const delik = (P, n, cap, der, ac, taraf = 0) => { const [x, y] = yerel(P, n); if (x < -0.5 || y < -0.5 || x > P.boy + 0.5 || y > P.en + 0.5) return; liste(P, taraf).push({ t: 'delik', x, y, cap, der, ac }); (P.ham || (P.ham = [])).push({ n: { ...n }, cap, der, ac }); }; // ham: modül koordinatı (L rafın iki kolu birleşirken)
  const dokunur = (a, b) => Math.abs(a - b) < 1.6;
  for (const [P, a, b, der] of kanallar) {
    (P.kanalHam || (P.kanalHam = [])).push([a, b, der]); // L köşede öbür kolun okumasına aktarmak için (modül koordinatında)
    const [xa, ya] = yerel(P, a), [xb, yb] = yerel(P, b);
    P.islem.push({ t: 'kanal', x0: Math.max(0, Math.min(xa, xb)), y0: Math.min(ya, yb), x1: Math.min(P.boy, Math.max(xa, xb)), y1: Math.max(ya, yb), der: yuv(der), ac: 'arkalık kanalı' });
  }
  // Birleşim noktaları (kütüphanedeki sabit ölçülü düzen): kısa birleşimde uçlarda iki vida ve ortada tek kavela, çok kısada işlem yok
  const noktalar = (z0, z1) => {
    const L = z1 - z0;
    if (L < R.islemsiz) return { kavela: [], vida: [] };
    if (L <= R.kucukParca) return { kavela: [z0 + L / 2], vida: [z0 + R.kucukVidaKenar, z1 - R.kucukVidaKenar] };
    return { kavela: [z0 + R.kavelaKenar, z1 - R.kavelaKenar], vida: L > R.vidaOrta ? [z0 + R.vidaKenar, z0 + L / 2, z1 - R.vidaKenar] : [z0 + R.vidaKenar, z1 - R.vidaKenar] };
  };

  // 1) Gövde birleşimi ve raf pimleri
  const camRaflar = ps.filter(q => q.ad === 'Cam raf').map(q => ({ q, ad: q.ad })); // camın kendisi işlenmez; yan panele pim delikleri açılır
  for (const S of yanlar) for (const H of [...yataylar, ...camRaflar]) {
    const sag = dokunur(H.q.x, S.q.x + S.q.sx), sol = dokunur(H.q.x + H.q.sx, S.q.x);
    if (!sag && !sol) continue;
    if (H.q.y < S.q.y - 1 || H.q.y + H.q.sy > S.q.y + S.q.sy + 1) continue;
    const z0 = Math.max(H.q.z, S.q.z), z1 = Math.min(H.q.z + H.q.sz, S.q.z + S.q.sz), L = z1 - z0;
    if (L < 40) continue;
    const raf = /raf/i.test(H.ad) && !(BAGLANTI_KURAL && R.rafBag < 0.5 && /^(Ara raf|Şapkalık rafı)$/.test(H.ad)), // cihaz taşıyan raf ve askı borulu şapkalık sabittir
      yz = sag ? 1 : -1; // yz: yatay parçanın dayandığı yüz
    if (raf) {
      const zs = L < 2.8 * R.pimKenar ? [z0 + L / 2] : [z0 + R.pimKenar, z1 - R.pimKenar];
      if (R.rafBag >= 0.5 && H.ad !== 'Cam raf') { // rafix: yan panelde cıvata deliği (raf kalınlığının ortası), rafın alt yüzünde yuva (yan kenardan içeride)
        for (const z of zs) {
          delik(S, { x: 0, y: H.q.y + H.q.sy / 2, z }, R.rafixCivata, R.rafixCivataDerin, 'rafix cıvatası', yz);
          delik(H, { x: sag ? H.q.x + R.rafixKenar : H.q.x + H.q.sx - R.rafixKenar, y: 0, z }, R.rafixCap, R.rafixDerin, 'rafix yuvası');
        }
      } else for (const dy of [-R.pimAdim, 0, R.pimAdim]) for (const z of zs) delik(S, { x: 0, y: H.q.y - R.pimCap / 2 + dy, z }, R.pimCap, R.pimDerin, dy ? 'raf pimi (ayar)' : 'raf pimi', yz);
    } else {
      const n = noktalar(z0, z1), y = H.q.y + H.q.sy / 2, ad = H.ad.toLocaleLowerCase('tr');
      for (const z of n.vida) delik(S, { x: 0, y, z }, R.vidaCap, 0, 'vida: ' + ad, yz);
      if (kavelaVar(R)) for (const z of n.kavela) delik(S, { x: 0, y, z }, R.kavelaCap, R.kavelaDerin, 'kavela: ' + ad, yz);
      H.alin = (H.alin || 0) + n.vida.length; if (kavelaVar(R)) H.alinKavela = (H.alinKavela || 0) + n.kavela.length;
    }
  }
  // dik kayıt (evye ve ocak dolabı): uçlarından, yüksekliği boyunca vidalanır
  for (const S of yanlar) for (const H of paneller.filter(P => dikKayit(P.q))) {
    const sag = dokunur(H.q.x, S.q.x + S.q.sx), sol = dokunur(H.q.x + H.q.sx, S.q.x);
    if (!sag && !sol) continue;
    const n = noktalar(H.q.y, H.q.y + H.q.sy), z = H.q.z + H.q.sz / 2, ad = H.ad.toLocaleLowerCase('tr'), yz = sag ? 1 : -1;
    for (const y of n.vida) delik(S, { x: 0, y, z }, R.vidaCap, 0, 'vida: ' + ad, yz);
    if (kavelaVar(R)) for (const y of n.kavela) delik(S, { x: 0, y, z }, R.kavelaCap, R.kavelaDerin, 'kavela: ' + ad, yz);
    H.alin = (H.alin || 0) + n.vida.length; if (kavelaVar(R)) H.alinKavela = (H.alinKavela || 0) + n.kavela.length;
  }
  // dikme (ara bölme) uçları: üstündeki ve altındaki yatay parçadan vidalanır
  for (const S of yanlar) for (const H of yataylar) {
    const alt = dokunur(S.q.y, H.q.y + H.q.sy), ust = dokunur(S.q.y + S.q.sy, H.q.y);
    if (!alt && !ust) continue;
    if (S.q.x < H.q.x - 1 || S.q.x + S.q.sx > H.q.x + H.q.sx + 1) continue;
    const z0 = Math.max(H.q.z, S.q.z), z1 = Math.min(H.q.z + H.q.sz, S.q.z + S.q.sz), L = z1 - z0;
    if (L < 40) continue;
    const dar = BAGLANTI_KURAL && S.q.sz < 140 && L >= 50; // dar dikme (kör köşe) tek vidayla kendi ekseninde döner: iki uçta ikişer vida
    for (const z of dar ? [z0 + R.kucukVidaKenar, z1 - R.kucukVidaKenar] : L < 140 ? [z0 + L / 2] : noktalar(z0, z1).vida) {
      const n = { x: S.q.x + S.q.sx / 2, y: 0, z }, [hx, hy] = yerel(H, n);
      if (!H.islem.some(i => i.t === 'delik' && i.cap === R.vidaCap && Math.abs(i.x - hx) < 0.3 && Math.abs(i.y - hy) < 0.3)) delik(H, n, R.vidaCap, 0, 'vida: ' + S.ad.toLocaleLowerCase('tr'));
    }
  }
  // Rayı yan levhaya vidalanan aksesuar menteşeyle aynı yüksekliğe gelirse menteşe en yakın boş yere kayar (kapaktaki yuva ve yandaki taban birlikte).
  // Önce ürünün boyunca, yer yoksa yalnızca ray sıralarından kaçılır; hiç yer yoksa menteşe yerinde kalır (aksesuarMenteseCakismasi uyarır)
  // Kapağın arkasındaki iç çekmecenin rayı da böyledir.
  function menteseKaydir(yler, kapak, yan, yz) {
    if (!yan) return yler;
    const taraf = yz > 0 ? 'sol' : 'sag', yuzX = yz > 0 ? yan.q.x + yan.q.sx : yan.q.x, dolu = [];
    if (R.aksDerin > 0) for (const b of baglar) { const l = b.nokta.filter(n => n.yuz === taraf && Math.abs(n.x - yuzX) < 1.6 && b.on - n.z < 130); if (l.length) dolu.push([b, l.map(n => n.y)]); }
    for (const o of ps) if (o.ad === 'İç çekmece önü' && o.y > kapak.y - 1 && o.y < kapak.y + kapak.sy && Math.abs(yz > 0 ? o.x - yuzX : o.x + o.sx - yuzX) < 45) { const y = o.y + (R.rayYuk > 0 ? R.rayYuk : 60); dolu.push([{ alt: y - 15, ust: y + 15 }, [y]]); }
    if (!dolu.length) return yler;
    const bos = (y, l, pay) => l.every(([a, b]) => y < a - pay || y > b + pay), ray = dolu.flatMap(([, r]) => r.map(v => [v, v])), urun = dolu.map(([b, r]) => [Math.min(b.alt, ...r), Math.max(b.ust, ...r)]);
    const levha = yataylar.filter(H => dokunur(H.q.x, yuzX) || dokunur(H.q.x + H.q.sx, yuzX)).map(H => [H.q.y, H.q.y + H.q.sy]), son = [];
    yler.forEach((y0, i) => {
      const uygun = (y, l, pay) => y > kapak.y + 60 && y < kapak.y + kapak.sy - 60 && bos(y, l, pay) && [...son, ...yler.slice(i + 1)].every(o => Math.abs(o - y) > 120);
      let y = y0;
      if (!bos(y0, urun, 30)) ara: for (const [l, pay, en] of [[urun, 30, 300], [ray, 45, 300]]) {
        if (l === ray && bos(y0, ray, 45)) break;
        for (let d = 0; d <= en; d += 5) for (const s of [-1, 1]) if (uygun(y0 + s * d, l, pay) && bos(y0 + s * d, levha, 40)) { y = y0 + s * d; break ara; }
      }
      son.push(y);
    });
    return son;
  }
  // 2) Menteşe yuvası (kapak) ve menteşe tabanı (yan panel)
  for (const K of paneller.filter(P => P.malzeme === 'Kapak' && (!lk || P.eks === 'z'))) {
    const yon = K.q.mentese;
    const altT = yon === 'alt' && BAGLANTI_KURAL ? [duserTabla(K)].find(H => H?.yuz === 'üst yüz') : null; // menteşe tabanının vidalandığı tabla
    if (yon === 'alt') for (const hiza of menteseHizalari(K.q.sx, R)) { // düşer kapak: yuvalar alt kenarda
      const x = K.q.x + hiza;
      delik(K, { x, y: K.q.y + R.yuvaKenar, z: 0 }, R.yuvaCap, R.yuvaDerin, 'menteşe yuvası');
      if (altT) for (const dx of [-R.tabanAralik / 2, R.tabanAralik / 2]) delik(altT, { x: x + dx, y: 0, z: altT.q.z + altT.q.sz - R.tabanOn }, R.tabanCap, R.tabanDerin, 'menteşe tabanı');
      if (R.yuvaVida) for (const dx of [-R.yuvaVidaAralik / 2, R.yuvaVidaAralik / 2]) delik(K, { x: x + dx, y: K.q.y + R.yuvaKenar + R.yuvaVida, z: 0 }, R.isaretCap, R.isaretDerin, 'menteşe vidası (işaret)');
    }
    if (yon !== 'sol' && yon !== 'sag' || K.q.onBagli) continue;
    const kenarX = yon === 'sol' ? K.q.x : K.q.x + K.q.sx;
    const adaylar = yanlar.map(S => [S, Math.abs(S.q.x + S.q.sx / 2 - kenarX)]).filter(e => e[1] < 60).sort((a, b) => a[1] - b[1]), sigar = (S, pay) => S.q.y <= K.q.y + pay && S.q.y + S.q.sy >= K.q.y + K.q.sy - pay;
    const yan = (adaylar.find(e => sigar(e[0], 5 + (K.q.sarkma || 0))) || adaylar.find(e => DIKME.test(e[0].ad) && sigar(e[0], T + 5)))?.[0]; // dikme kapaktan kısadır: tablaların arasında durur
    for (const y of menteseKaydir(menteseHizalari(K.q.sy, R, K.q.sx, K.q.sz).map(h => K.q.y + h), K.q, yan, yon === 'sol' ? 1 : -1)) {
      delik(K, { x: kenarX + (yon === 'sol' ? R.yuvaKenar : -R.yuvaKenar), y, z: 0 }, R.yuvaCap, R.yuvaDerin, 'menteşe yuvası');
      if (R.yuvaVida) for (const dy of [-R.yuvaVidaAralik / 2, R.yuvaVidaAralik / 2]) delik(K, { x: kenarX + (yon === 'sol' ? 1 : -1) * (R.yuvaKenar + R.yuvaVida), y: y + dy, z: 0 }, R.isaretCap, R.isaretDerin, 'menteşe vidası (işaret)');
      if (yan) for (const dy of [-R.tabanAralik / 2, R.tabanAralik / 2]) delik(yan, { x: 0, y: y + dy, z: yan.q.z + yan.q.sz - R.tabanOn }, R.tabanCap, R.tabanDerin, 'menteşe tabanı', yon === 'sol' ? 1 : -1);
    }
  }
  for (const K of paneller) for (const o of K.q.delikler || []) delik(K, { x: o.x, y: o.y, z: o.z ?? 0 }, KABLO_CAP, 0, 'kablo deliği'); // TV paneli, masa tablası
  for (const K of paneller) { // parçanın kendi yazdığı delikler (perde, tabla, sırt paneli, ranza bağlantısı)
    for (const o of K.q.ekDelik || []) delik(K, o, o.cap === 'vida' ? R.vidaCap : o.cap, o.der, o.ac);
    if (K.q.ekAlin) K.alin = (K.alin || 0) + K.q.ekAlin;
  }
  for (const K of paneller) for (const b of K.q.bosluk || []) { // geçit ve mama kabı deliği: içinden boydan boya kesilir
    const { q } = K; K.islem.push({ t: 'bosluk', der: 0, ac: b.ac, hat: b.hat.map(([a, c]) => yerel(K, K.eks === 'z' ? { x: q.x + a, y: q.y + c, z: q.z } : K.eks === 'x' ? { x: q.x, y: q.y + c, z: q.z + a } : { x: q.x + a, y: q.y, z: q.z + c }).map(yuv)) });
  }
  // Kapak atölyesi modeli: arkadan cam yuvası ve boydan boya boşluklar, önden göbek ya da çizgi (ön yüz: parçanın öbür yüzü)
  for (const K of paneller) if ((K.q.ozel && K.malzeme === 'Kapak' && (!lk || K.eks === 'z')) || (K.q.oyma && K.eks === 'z')) {
    const w = K.q.sx, I = K.q.ozel ? desenIslemleri(K.q.ozel, w, K.q.sy, K.q.sekil === 'egik' ? K.q.e : null) : { arka: [], on: [] }; I.on = [...I.on, ...oymaIslemleri(K.q)];
    K.islem.push(...I.arka.map(i => cizgili(i, ([x, y]) => yerel(K, { x: K.q.x + x, y: K.q.y + y, z: 0 }))));
    if (I.on.length) K.arka = { yuz: 'ön yüz', kose: 'alt – sağ köşe (önden bakışta)', islem: I.on.map(i => cizgili(i, ([x, y]) => { const [a, b] = yerel(K, { x: K.q.x + x, y: K.q.y + y, z: 0 }); return [a, yuv(K.en - b)]; })), ...(K.dis ? { dis: K.dis.map(([a, b]) => [a, yuv(K.en - b)]).reverse() } : null) };
  }
  // 3) Kulp delikleri
  const kulpKod = m.kulp || 'cubuk';
  if (!['gola', 'yok', 'boy', 'tir'].includes(kulpKod) && !kendindenMi(kulpKod)) for (const k of ps.filter(q => q.tur === 'kulp' && q.mat === 'kulp' && !q.kulpEk)) {
    const cx = k.x + k.sx / 2, cy = k.y + k.sy / 2;
    // L köşede kulp yalnızca bu kolun önündeki kapağa işlenir (öbür kolun kulbu yandan bakınca bu kapağın hizasına düşebilir); L köşe kuralında
    // kulp kendi kapağının açılış eksenini (ac) taşır: köşeye yakın duran öbür kolun kulbu bu kapağa karışmaz
    const K = paneller.filter(P => P.malzeme === 'Kapak' && cx > P.q.x - 1 && cx < P.q.x + P.q.sx + 1 && cy > P.q.y - 1 && cy < P.q.y + P.q.sy + 1
      && (!lk || (P.eks === 'z' && k.z < P.q.z + P.q.sz + 60 && k.z + k.sz > P.q.z - 60 && (!k.ac || !P.q.ac || k.ac === P.q.ac)))).sort((a, b) => a.q.sx * a.q.sy - b.q.sx * b.q.sy)[0];
    if (!K) continue;
    const dikey = k.sy > k.sx, aralik = kulpAraligi(kulpKod, Math.max(k.sx, k.sy)), tek = !aralik;
    for (const s of tek ? [0] : [-aralik / 2, aralik / 2]) delik(K, { x: cx + (dikey ? 0 : s), y: cy + (dikey ? s : 0), z: 0 }, R.kulpCap, 0, tek ? 'kulp' : `kulp (aralık ${aralik})`);
  }
  // Kapağın kendinden kulpu: parmak oyması dış hattan kesilir (kertme); J kulp ve 45° pah özel bıçak ister, yeri ve ölçüsü yazılır (kenar)
  if (kendindenMi(kulpKod)) for (const K of paneller.filter(P => P.malzeme === 'Kapak' && P.q.kendin && (!lk || P.eks === 'z'))) {
    const t = K.q.kendin, [ax, ay, aw, ah] = kendinAlani(t, K.q.sx, K.q.sy, K.kalinlik), [xa, ya] = yerel(K, { x: K.q.x + ax, y: K.q.y + ay, z: 0 }), [xb, yb] = yerel(K, { x: K.q.x + ax + aw, y: K.q.y + ay + ah, z: 0 });
    const r = { x0: Math.max(0, Math.min(xa, xb)), y0: Math.max(0, Math.min(ya, yb)), x1: Math.min(K.boy, Math.max(xa, xb)), y1: Math.min(K.en, Math.max(ya, yb)) };
    if (t.tip === 'oyma') K.islem.push({ t: 'kertme', ...r, ac: 'parmak oyması' });
    else if (t.tip === 'jkulp') K.islem.push({ t: 'kenar', ...r, der: t.der, ac: `J kulp oluğu: ön yüzden ${t.der} mm derin, ${t.yuk} mm yüksek (parmak oluğu bıçağı)` });
    else K.islem.push({ t: 'kenar', ...r, der: PAH_ACI, ac: '45° pah: arka yüzden, önde 3 mm düz et kalır (45° bıçak ya da eğik testere)' });
  }
  // Bas-aç: iticinin değdiği yerdeki karşılık. İtici, kapağın açılan köşesinin arkasındaki yatay levhanın ön alnına takılır (elde delinir)
  if (R.basAc >= 0.5 && !lk && (kulpKod === 'yok' || (kulpKod === 'gola' && TANIM[m.tip]?.sinif === 'ust'))) for (const K of paneller.filter(P => P.malzeme === 'Kapak' && P.eks === 'z' && ['sol', 'sag'].includes(P.q.mentese) && !P.q.sarkma && !P.q.onBagli)) {
    const x = K.q.mentese === 'sol' ? K.q.x + K.q.sx - R.basUc : K.q.x + R.basUc, ust = m.y < 1100 && K.q.y < 1300, uc = ust ? K.q.y + K.q.sy : K.q.y;
    const H = yataylar.filter(H => H.q.x < x && H.q.x + H.q.sx > x && H.q.z + H.q.sz > m.d - 60 && H.q.y > K.q.y - 6 && H.q.y + H.q.sy < K.q.y + K.q.sy + 6).map(H => [H.q.y + H.q.sy / 2, Math.abs(H.q.y + H.q.sy / 2 - uc)]).filter(h => h[1] < 90).sort((a, b) => a[1] - b[1])[0];
    if (H) delik(K, { x, y: H[0], z: 0 }, R.basCap, R.basDerin, 'bas-aç karşılığı');
  }
  // Gömme LED profilinin kanalı: yatay levhanın alt yüzünde, boydan boya. Levhanın üst yüzü işleniyorsa (arkalık kanalı) öbür yüzün işidir
  if (R.ledKanal >= 0.5 && !lk) {
    const isik = ps.filter(q => q.ad === 'Raf ışığı'), alt = R.ledAlt?.has(m.id) ? yataylar.filter(H => H.ad === 'Alt tabla').sort((a, b) => a.q.y - b.q.y)[0] : null;
    for (const H of yataylar) {
      if (H.q.sekil || (H !== alt && !isik.some(q => dokunur(q.y + q.sy, H.q.y) && q.x < H.q.x + H.q.sx - 5 && q.x + q.sx > H.q.x + 5)) || H.q.sz < R.ledOn + R.ledGen) continue;
      const z = H.q.z + H.q.sz - R.ledOn, [xa, ya] = yerel(H, { x: H.q.x, y: 0, z: z - R.ledGen / 2 }), [xb, yb] = yerel(H, { x: H.q.x + H.q.sx, y: 0, z: z + R.ledGen / 2 });
      const k = { t: 'kanal', x0: Math.max(0, Math.min(xa, xb)), y0: Math.max(0, Math.min(ya, yb)), x1: Math.min(H.boy, Math.max(xa, xb)), y1: Math.min(H.en, Math.max(ya, yb)), der: Math.min(R.ledDer, H.kalinlik - 3), ac: 'LED kanalı' };
      if (H.yuz !== 'üst yüz') { H.islem.push(k); continue; }
      [k.y0, k.y1] = [yuv(H.en - k.y1), yuv(H.en - k.y0)]; // öbür yüzden bakınca en yönü ters döner
      H.arka = { yuz: 'alt yüz', kose: H.u === 'x' ? 'sol – arka köşe' : 'arka – sağ köşe', islem: [k] };
    }
  }
  // 4) Gola kertmeleri: yan panelin ön kenarında
  if (kulpKod === 'gola') for (const g of ps.filter(q => q.ad === 'Gola kanalı' && q.gola !== 'D')) {
    const kaplar = S => S.u === 'y' && S.q.y <= g.y && S.q.y + S.q.sy >= g.y + g.sy - 1, yan = yanlar.find(S => !DIKME.test(S.ad) && kaplar(S));
    for (const S of yanlar) {
      const dikme = DIKME.test(S.ad) && !lk;
      if (!lk && (S.q.x > g.x + g.sx + 5 || S.q.x + S.q.sx < g.x - 5)) continue; // yalnızca profilin geçtiği paneller
      if (dikme ? !yan || S.u !== 'y' : !kaplar(S)) continue;
      // dikme tablaların arasında durur, yan panelden kısadır: kertme yan paneldeki yükseklikten alınır, dikmenin boyunda kalan kadarı açılır
      const ust = (dikme ? yan : S).q.y + (dikme ? yan : S).q.sy, enUst = g.gola ? g.gola === 'L' : g.y + g.sy > ust - 40, h = enUst ? R.golaL : R.golaC, yu = enUst ? (g.kert ? g.kert[1] : ust) : g.y + g.sy / 2 + h / 2;
      const y0 = dikme ? Math.max(yu - h, S.q.y) : yu - h, y1 = dikme ? Math.min(yu, S.q.y + S.q.sy) : yu;
      if (y1 - y0 < 3) continue;
      const [x0, ya] = yerel(S, { x: 0, y: y0, z: S.q.z + S.q.sz - R.golaDerin }), [x1, yb] = yerel(S, { x: 0, y: y1, z: S.q.z + S.q.sz });
      if (S.islem.some(i => i.t === 'kertme' && Math.abs(i.x0 - Math.max(0, Math.min(x0, x1))) < 0.6 && Math.abs(i.x1 - Math.min(S.boy, Math.max(x0, x1))) < 0.6)) continue; // yan yana iki bölmenin profili aynı kertmeye girer
      S.islem.push({ t: 'kertme', x0: Math.max(0, Math.min(x0, x1)), y0: Math.min(ya, yb), x1: Math.min(S.boy, Math.max(x0, x1)), y1: Math.max(ya, yb), ac: enUst ? 'gola L profili' : 'gola C profili' });
    }
  }
  // 5) Çekmece rayı hizası: kasanın alt kenarı (ray türüne göre delikler ayrıca işaretlenir)
  // Ray vidası işaretleri (kütüphanedeki düzen): ön kenardan rayOn ve rayOn + rayAralik, çekmece önünün alt kenarından rayYuk yukarıda
  const onler = ps.filter(q => q.ad === 'Çekmece önü' || q.ad === 'İç çekmece önü');
  for (const c of ps.filter(q => q.ad === 'Çekmece kasası')) for (const S of yanlar.filter(S => S.u === 'y' && Math.min(Math.abs(S.q.x + S.q.sx - c.x), Math.abs(c.x + c.sx - S.q.x)) < 45)) {
    const x = yuv(c.y - S.q.y), yz = c.x + c.sx / 2 > S.q.x + S.q.sx / 2 ? 1 : -1, l = liste(S, yz);
    if (x > 0 && x < S.boy && !l.some(i => i.t === 'cizgi' && Math.abs(i.x - x) < 1)) l.push({ t: 'cizgi', x, ac: 'çekmece rayı hizası (kasa altı)' });
    const on = onler.find(q => Math.abs(q.y + 20 - c.y) < 1.5 && q.x < c.x + 1 && q.x + q.sx > c.x + c.sx - 1);
    if (!on || !(R.rayYuk > 0)) continue;
    const zf = S.q.z + S.q.sz;
    for (const z of R.rayAralik > 0 ? [zf - R.rayOn, zf - R.rayOn - R.rayAralik] : [zf - R.rayOn]) if (z > Math.max(c.z, S.q.z) + 5) delik(S, { x: 0, y: on.y + R.rayYuk, z }, R.rayCap, R.rayDerin, 'ray vidası (işaret)', yz);
  }
  // 6) Takılı aksesuarların vida yerleri
  for (const [P, n, ac, yz] of aksNokta) delik(P, n, R.aksCap, R.aksDerin, ac, yz);
  for (const S of yanlar) if (DIKME.test(S.ad) && !lk) { S.yuz = S.icYon > 0 ? 'sağ yüz' : 'sol yüz'; if (S.karsi) ikiYuzAyir(S); } // dikmede yüz adı dolaba önden bakarak söylenir
  return paneller;
}

// Aksesuarın rayı, aynı yandaki menteşeyle aynı yükseklikte mi? Dönen: çakışan ürünlerin adları (menteşe tabanına 30 mm'den yakın vida sırası)
export function aksesuarMenteseCakismasi(m, kural) {
  const ad = new Set();
  if (parcalar(m).some(q => q.baglanti)) for (const P of modulIslemleri(m, { ...(kural || ISLEME_KURAL), aksDerin: 2 })) for (const l of [P.islem, P.arka?.islem || []]) {
    const men = l.filter(i => i.ac === 'menteşe tabanı'), en = P.en, on = i => Math.min(i.y, en - i.y) < 130; // asansör gibi derinliğin ortasına bağlanan ürün menteşeye değmez
    if (men.length) for (const i of l) if (i.ac?.startsWith('aksesuar vidası: ') && l.some(j => j.ac === i.ac && Math.abs(j.x - i.x) < 1 && on(j)) && men.some(o => Math.abs(o.x - i.x) < 30)) ad.add(i.ac.slice(17));
  }
  return [...ad];
}

// Takılı aksesuarların vida yerleri, yazıyla (işleme föyü ve montaj şablonu). Dönen: [{ ad, kod, yazi }]
export function aksesuarVidalari(m) {
  const tr = l => [...new Set(l.map(v => Math.round(v * 10) / 10))].sort((a, b) => a - b).map(v => String(v).replace('.', ',')).join(', ');
  return parcalar(m).filter(q => q.baglanti).map(({ baglanti: b }) => {
    const yer = { sol: 'sol yan', sag: 'sağ yan', tavan: 'üstteki levha', taban: 'alttaki levha', kapak: 'kapağın arka yüzü' }, g = new Map();
    for (const n of b.nokta) (g.get(n.yuz) || g.set(n.yuz, []).get(n.yuz)).push(n);
    const sol = g.get('sol'), sag = g.get('sag'), satir = [];
    const yan = (ad, l) => satir.push(`${ad}: ön kenardan ${tr(l.map(n => b.on - n.z))} mm; bölmenin tabanından ${tr(l.map(n => n.y - b.taban))} mm yukarıda`);
    if (sol && sag) yan('iki yan', sol); else if (sol) yan(yer.sol, sol); else if (sag) yan(yer.sag, sag);
    for (const y of ['taban', 'tavan']) if (g.has(y)) { const l = g.get(y), x = l.map(n => n.x); satir.push(`${yer[y]}: ön kenardan ${tr(l.map(n => b.on - n.z))} mm; iki sıra, arası ${tr([Math.max(...x) - Math.min(...x)])} mm, bölmeye ortalı`); }
    if (g.has('kapak')) { const l = g.get('kapak'), xs = [...new Set(l.map(n => n.x))].sort((a, c) => a - c); satir.push(`${yer.kapak}: iki uçta ikişer sütun (dıştan dışa ${tr([xs.at(-1) - xs[0]])} mm, sütun arası ${tr([xs[1] - xs[0]])} mm), sıralar arası 152 mm`); }
    return { ad: aksAdi(b.it), kod: b.it.kod, yazi: [b.nokta.length ? `${b.nokta.length} vida, ${b.vida} mm. ${satir.join('. ')}` : '', b.neden].filter(Boolean).join('. ') };
  });
}

// Parçanın işlemlerinin kısa özeti: "8 delik Ø5 · 2 yuva Ø35 · 1 kertme"
export function islemOzeti(P) {
  if (P.arka) return `${islemOzeti({ ...P, arka: null })} · ${P.arka.yuz}: ${islemOzeti({ islem: P.arka.islem })}`.replace(/^ · /, ''); // iki yüzü işlenen dikme
  const say = new Map();
  for (const i of P.islem) {
    const a = i.t === 'delik' ? (i.ac === 'kablo deliği' ? `kablo deliği Ø${i.cap}` : i.cap >= 20 ? `yuva Ø${i.cap}` : `delik Ø${String(i.cap).replace('.', ',')}`) : i.t === 'kertme' ? 'kertme' : i.t === 'kanal' ? (i.ac === 'LED kanalı' ? i.ac : 'kanal') : i.hat ? i.ac.split(' (')[0] : i.t === 'kenar' ? i.ac.split(':')[0] : 'ray hizası';
    say.set(a, (say.get(a) || 0) + 1);
  }
  if (P.alin) say.set('alın vidası', P.alin);
  if (P.alinKavela) say.set('alın kavelası', P.alinKavela);
  return [...say].map(([a, n]) => `${n} ${a}`).join(' · ');
}

// Deliğin katman adı: çap ve derinlik adın içindedir (DELIK_D5_Z12, DELIK_D4_5_BOYDAN)
export const delikKatmani = i => `DELIK_D${String(i.cap).replace('.', '_')}_${i.der ? 'Z' + String(i.der).replace('.', '_') : 'BOYDAN'}`;

// Kanalın katman adı: derinlik adın içindedir (KANAL_Z8)
export const hatKatmani = i => i.t === 'bosluk' ? 'IC_KONTUR' : `${i.t === 'oluk' ? 'V_CIZGI' : i.ac === 'cam yuvası' ? 'CAM_YUVASI' : 'GOBEK'}_Z${String(i.der).replace('.', '_')}`; // kapak atölyesi
export const kanalKatmani = i => `KANAL_Z${String(i.der).replace('.', '_')}`;

// Kendinden kulplu kapağın kenar işlemi: ON_J_KULP_Z10 (ön yüzden oluk), ARKA_PAH_45 (arka yüzden eğik kesim)
const PAH_ACI = 45;
export const kenarKatmani = i => i.der === PAH_ACI ? 'ARKA_PAH_45' : `ON_J_KULP_Z${String(i.der).replace('.', '_')}`;

// Parçanın DXF çizimi (R12). X parçanın boyu, Y eni; birim milimetre; başlangıç sol alt köşe.
//   KONTUR  dış hat: kapalı çoklu çizgi (POLYLINE); kalınlık alanı (grup 39) levha kalınlığıdır
//   DELIK_… delikler: CIRCLE; çap ve derinlik katman adında, derinlik ayrıca kalınlık alanında (boydan boya delikte levha kalınlığı)
//   KERTME  kesilip atılacak bölge: kapalı çoklu çizgi, kalınlık alanı levha kalınlığı
//   KANAL_… arkalık kanalı: kanalın bölgesi kapalı çoklu çizgi; derinlik katman adında ve kalınlık alanında
//   ISARET  işaret çizgisi (kesilmez)
// CAM programları parçayı "kapalı çoklu çizgi + kalınlık" olarak tanımlar ve geometrinin derinliğini DXF'in kalınlık alanında tutar
// (DXF grup 39); katmanlara takım prosedürde atanır. Katman adını okuyan programlar da aynı dosyayı kullanır.
export function parcaDxf(P) {
  const katmanlar = new Map([['KONTUR', 7]]), e = [], say = n => Math.round(n * 1000) / 1000;
  const katman = (ad, renk) => { if (!katmanlar.has(ad)) katmanlar.set(ad, renk); return ad; };
  const kapali = (k, der, noktalar, acik) => {
    e.push('0', 'POLYLINE', '8', k, '66', 1, '10', 0, '20', 0, '30', 0, '39', say(der), '70', acik ? 0 : 1);
    for (const [x, y] of noktalar) e.push('0', 'VERTEX', '8', k, '10', say(x), '20', say(y), '30', 0);
    e.push('0', 'SEQEND', '8', k);
  };
  kapali('KONTUR', P.kalinlik, P.dis || [[0, 0], [P.boy, 0], [P.boy, P.en], [0, P.en]]); // L raf: L dış hat
  for (const i of P.islem) {
    if (i.t === 'delik') e.push('0', 'CIRCLE', '8', katman(delikKatmani(i), i.cap >= 20 ? 5 : i.der ? 3 : 2), '39', say(i.der || P.kalinlik), '10', say(i.x), '20', say(i.y), '30', 0, '40', say(i.cap / 2));
    else if (i.t === 'kertme') kapali(katman('KERTME', 1), P.kalinlik, [[i.x0, i.y0], [i.x1, i.y0], [i.x1, i.y1], [i.x0, i.y1]]);
    else if (i.hat) kapali(katman(hatKatmani(i), i.t === 'bosluk' ? 1 : i.t === 'oluk' ? 6 : 4), i.der || P.kalinlik, i.hat, i.acik);
    else if (i.t === 'kanal') kapali(katman(kanalKatmani(i), 4), i.der, [[i.x0, i.y0], [i.x1, i.y0], [i.x1, i.y1], [i.x0, i.y1]]);
    else if (i.t === 'kenar') kapali(katman(kenarKatmani(i), 6), i.der === PAH_ACI ? P.kalinlik : i.der, [[i.x0, i.y0], [i.x1, i.y0], [i.x1, i.y1], [i.x0, i.y1]]);
    else e.push('0', 'LINE', '8', katman('ISARET', 8), '10', say(i.x), '20', 0, '30', 0, '11', say(i.x), '21', P.en, '31', 0);
  }
  const tablo = [...katmanlar].flatMap(([ad, renk]) => ['0', 'LAYER', '2', ad, '70', 0, '62', renk, '6', 'CONTINUOUS']);
  return ['0', 'SECTION', '2', 'HEADER', '9', '$ACADVER', '1', 'AC1009', '9', '$EXTMIN', '10', 0, '20', 0, '30', 0, '9', '$EXTMAX', '10', P.boy, '20', P.en, '30', 0, '0', 'ENDSEC',
    '0', 'SECTION', '2', 'TABLES', '0', 'TABLE', '2', 'LAYER', '70', katmanlar.size, ...tablo, '0', 'ENDTAB', '0', 'ENDSEC',
    '0', 'SECTION', '2', 'ENTITIES', ...e, '0', 'ENDSEC', '0', 'EOF'].join('\r\n') + '\r\n';
}

// Sıkıştırmasız ZIP (kütüphanesiz): [{ ad, veri: string | Uint8Array }] → Uint8Array
export function zipYap(dosyalar) {
  const tablo = new Uint32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = b => { let c = 0xFFFFFFFF; for (let i = 0; i < b.length; i++) c = tablo[(c ^ b[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  const kod = new TextEncoder(), parcalar = [], merkez = [];
  let konum = 0;
  const yaz16 = (d, o, v) => { d[o] = v & 255; d[o + 1] = (v >>> 8) & 255; }, yaz32 = (d, o, v) => { yaz16(d, o, v & 0xFFFF); yaz16(d, o + 2, v >>> 16); };
  for (const f of dosyalar) {
    const ad = kod.encode(f.ad), veri = typeof f.veri === 'string' ? kod.encode(f.veri) : f.veri, c = crc(veri);
    const yerel = new Uint8Array(30 + ad.length);
    yaz32(yerel, 0, 0x04034b50); yaz16(yerel, 4, 20); yaz16(yerel, 6, 0x0800); yaz16(yerel, 12, 0x21); /* tarih: 1980-01-01 */ yaz32(yerel, 14, c); yaz32(yerel, 18, veri.length); yaz32(yerel, 22, veri.length); yaz16(yerel, 26, ad.length); yerel.set(ad, 30);
    const m = new Uint8Array(46 + ad.length);
    yaz32(m, 0, 0x02014b50); yaz16(m, 4, 20); yaz16(m, 6, 20); yaz16(m, 8, 0x0800); yaz16(m, 14, 0x21); yaz32(m, 16, c); yaz32(m, 20, veri.length); yaz32(m, 24, veri.length); yaz16(m, 28, ad.length); yaz32(m, 42, konum); m.set(ad, 46);
    parcalar.push(yerel, veri); merkez.push(m); konum += yerel.length + veri.length;
  }
  const mBoy = merkez.reduce((t, m) => t + m.length, 0), son = new Uint8Array(22);
  yaz32(son, 0, 0x06054b50); yaz16(son, 8, dosyalar.length); yaz16(son, 10, dosyalar.length); yaz32(son, 12, mBoy); yaz32(son, 16, konum);
  const out = new Uint8Array(konum + mBoy + 22);
  let o = 0;
  for (const b of [...parcalar, ...merkez, son]) { out.set(b, o); o += b.length; }
  return out;
}
