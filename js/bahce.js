// Bahçe ve teras mutfağı: dış mekân dolabının malzemesi, mangal ve buzdolabı bölmesinin payları, sihirbazın düzeni ve denetimi.
import { TANIM, T, parcalar, DIS_OLUR, BAZA } from './moduller.js';
import { modulMalzemesi } from './uretim.js';

export const DIS_UYGUN = { govde: ['Su kontrplağı', 'PVC levha'], kapak: ['Su kontrplağı', 'PVC levha', 'Masif'] }; // suya dayanan levhalar
export const MANGAL_YAN = 300, BUZ_NET = [610, 830]; // mangalla yanındaki buzdolabı ve boy dolap arasındaki pay; tezgah altı buzdolabı için en az net en ve boy
export const disMi = m => !!m?.disMekan && DIS_OLUR.has(m.tip);
export const mangalMi = m => m?.tip === 'alt_mangal';

// Dış mekâna çevirme ve geri alma: levha türü birlikte değişir (kullanıcının kendi seçtiği uygun tür korunur)
export function disYap(m, acik) {
  if (acik) {
    m.disMekan = 1;
    if (!DIS_UYGUN.govde.includes(m.govdeMalzeme)) m.govdeMalzeme = DIS_UYGUN.govde[0];
    if (!DIS_UYGUN.kapak.includes(m.kapakMalzeme)) m.kapakMalzeme = DIS_UYGUN.kapak[1];
  } else {
    m.disMekan = 0;
    if (DIS_UYGUN.govde.includes(m.govdeMalzeme)) delete m.govdeMalzeme;
    if (DIS_UYGUN.kapak.slice(0, 2).includes(m.kapakMalzeme)) delete m.kapakMalzeme;
  }
}
// Buzdolabı bölmesinin net içi: [en, boy] (yerden kayıdın altına)
export const buzNet = m => [m.w - 2 * T, m.h - T];

// Sihirbazın düzeni: soldan buzdolabı, evye, çekmece ve dolaplar, mangal, sağda servis tezgahı. e: modül ekleyici. Dönen: notlar
export function bahceKur(W, duzen, e) {
  const notlar = [], dis = { disMekan: 1, govdeMalzeme: DIS_UYGUN.govde[0], kapakMalzeme: DIS_UYGUN.kapak[1] }, MANGAL = 900, EVYE = 800, BUZ = 660, on = v => Math.round(v / 10) * 10;
  let L = Math.min(W, 6000), tam = duzen !== 'kucuk';
  if (tam && L < MANGAL + EVYE + 700) { tam = false; notlar.push('Evyeli düzen için duvar dar (en az 2400 mm); mangal ve servis tezgahı kuruldu.'); }
  if (L < MANGAL + 300) { notlar.push('Bahçe mutfağı için duvar dar (en az 1200 mm).'); return notlar; }
  if (!tam) L = Math.min(L, 3300);
  const buz = tam && L >= MANGAL + EVYE + BUZ + 700; if (tam && !buz) notlar.push('Buzdolabı bölmesi için duvar dar (en az 3060 mm); eklenmedi.');
  let x = on((W - L) / 2), kalan = L - MANGAL - (tam ? EVYE : 0) - (buz ? BUZ : 0);
  const sag = !tam && kalan < 600 ? 0 : Math.min(900, Math.max(300, on(kalan * 0.4))); // mangalın sağında tabak konacak tezgah
  const sira = (en, cekmece) => { const n = Math.ceil(en / 900); for (let i = 0; i < n; i++) { const w = i === n - 1 ? en - Math.floor(en / n) * (n - 1) : Math.floor(en / n); if (cekmece && !i) e('alt_cekmece', x, { ...dis, w }); else e('alt_kapak', x, { ...dis, w, kapak: w > 600 ? 2 : 1 }); x += w; } };
  if (buz) { e('alt_buzalti', x, { ...dis, w: BUZ }); x += BUZ; }
  if (tam) { e('alt_evye', x, { ...dis, w: EVYE }); x += EVYE; }
  sira(kalan - sag, true);
  e('alt_mangal', x, { ...dis, w: MANGAL }); x += MANGAL;
  if (sag) sira(sag, false);
  return notlar;
}

// Denetim: [[mesaj, tür]]
export function bahceDenetimi(p, m) {
  if (!disMi(m)) return [];
  const out = [], M = modulMalzemesi(m, p), ekle = (y, tur = 'uyari') => out.push([y, tur]), ayni = o => o.id !== m.id && o.duvar === m.duvar && m.duvar !== 'ada', ara = o => Math.max(o.x - m.x - m.w, m.x - o.x - o.w);
  const kotu = [...new Set([DIS_UYGUN.govde.includes(M.govde) ? '' : M.govde, DIS_UYGUN.kapak.includes(M.kapak) || !parcalar(m).some(q => q.mat === 'kapak') ? '' : M.kapak])].filter(Boolean);
  if (kotu.length) ekle(`${kotu.join(' ve ')} dışarıda şişer; levhayı ${DIS_UYGUN.govde.join(' ya da ')} yapın.`);
  if (mangalMi(m)) {
    if (p.moduller.some(o => ayni(o) && (o.tip === 'alt_buzalti' || TANIM[o.tip].sinif === 'boy') && ara(o) < MANGAL_YAN)) ekle(`yanındaki buzdolabı ya da boy dolapla arasında ${MANGAL_YAN} mm’den az var; araya tezgahlı bir dolap koyun.`);
    if (p.moduller.some(o => ayni(o) && (TANIM[o.tip].sinif === 'ust' && !o.tip.startsWith('davlumbaz') || o.tip === 'pencere') && ara(o) < 0 && o.y + o.h > m.h + 50)) ekle('üstünde dolap ya da pencere var; mangalın üstü ve arkası boş olmalı.');
    if (m.w < 700) ekle(`dolap ${m.w} mm; gömme mangallar çoğunlukla 700 mm’den geniştir, cihazın kesim ölçüsüne bakın.`);
  }
  if (m.tip === 'alt_buzalti') { const [en, boy] = buzNet(m); if (en < BUZ_NET[0] || boy < BUZ_NET[1]) ekle(`iç ölçü ${Math.round(en)} × ${Math.round(boy)} mm; 60 cm’lik tezgah altı buzdolabına en az ${BUZ_NET[0]} × ${BUZ_NET[1]} mm gerekir.`); }
  return out;
}
// Kesim listesindeki notlar
export function bahceNotlari(m) {
  if (!disMi(m)) return [];
  const l = [`Dış mekân dolabı: levha suya dayanıklı seçilir, bütün kenarlar bantlanır ya da poliüretan mastikle yalıtılır (delik içleri dahil). Baza yok, ${Math.round(BAZA)} mm ayarlı ayak yağmur suyunu alttan geçirir. Dolabı duvardan 20–30 mm önde kurun; vida, menteşe ve ray paslanmaz olmalı`];
  if (m.tip === 'alt_mangal') l.push('Mangal dolabı: arkası açıktır, kapakların altında ve üstünde hava aralığı vardır; bunları kapatmayın. Açıklığı ve taşıyıcı rafı elinizdeki cihazın kesim ölçüsüne göre düzeltin, cihazla levha arasına cihazın kılavuzundaki payı bırakın, gerekiyorsa yanmaz levha ya da taş yünü koyun' + (m.mangalTip === 'komur' ? '. Kömürlü mangalda taşıyıcı rafın üstüne yanmaz levha konur' : '. Tüplü kullanımda LPG havadan ağırdır: alt tablaya en az iki adet 50 mm delik açın, tüpü kapalı bölmeye koymayın. Gaz bağlantısını yetkili tesisatçı yapar'));
  if (m.tip === 'alt_buzalti') l.push('Buzdolabı bölmesi: arkası açıktır; cihazın iki yanında en az 5 mm, üstünde 20 mm pay kalır. Dışarıda çalışmaya uygun (dış mekân sınıfı) buzdolabı ve kapaklı, topraklı priz kullanın');
  if (m.tip === 'alt_evye') l.push('Bahçe evyesi: kışın donmaması için su hattına boşaltmalı vana koyun');
  return l;
}
