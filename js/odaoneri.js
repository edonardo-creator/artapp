// Yatak, genç ve çocuk odası önerisi: odanın ölçüsünü, kapısını (açıldığı yerle birlikte) ve penceresini okur; yatak, gardırop, masa ve öteki
// mobilyalara yer arar. Her mobilyanın önünde kullanma payı bırakılır, kapıdan hepsine yürünebildiği denetlenir. Girişler projede
// (ayar.odaOneri) durur; çizim ancak "Bunu aç" ile değişir.
import { TANIM, yeniModul, projeAyarla, surguUyarla, yatakOlcuVer } from './moduller.js';
import { acikliklar, duvarBoyu, yerelNokta, kesisir, kutu, yerelKutu, uyarilar, yon, DUVAR_LISTE } from './yerlesim.js';
import { engeller, bosMu } from './yuruyus.js';
import { denetle } from './denetim.js';
import { teklifVerisi } from './teklif.js';
import { yerOzeti } from './yeroneri.js';
import { tl } from './maliyet.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ODA_ONERI = { genc: 'Genç odası', iki: 'İki kardeş odası', cocuk: 'Bebek ve çocuk odası', yatak: 'Yatak odası' };
export const DOLAP_TUR = { '': 'İkisi de olur', kapakli: 'Kapaklı', surgu: 'Sürgülü' };
const TEK = ['90x190', '90x200', '100x200', '120x200'], CIFT = ['160x200', '180x200', '140x190'];
export const yatakListesi = tur => tur === 'yatak' ? CIFT : TEK;
// Önerinin yerine geçtiği mobilyalar; kalan her şey (kapı, pencere, petek, kolon, mutfak dolabı…) yerinde durur ve engel sayılır
const YERINE = /^(gen|gar)_|^boy_gardirop$|^sandalye$/;

export function odaAyari(p) {
  const g = p.ayar?.odaOneri && typeof p.ayar.odaOneri === 'object' ? p.ayar.odaOneri : {}, var_ = r => p.moduller.some(m => r.test(m.tip));
  const tur = Object.hasOwn(ODA_ONERI, g.tur) ? g.tur : var_(/^gen_cift$/) ? 'yatak' : var_(/^gen_ranza$/) ? 'iki' : var_(/^gen_(besik|yeryatak|altdeg)$/) ? 'cocuk' : 'genc';
  return { tur, yatak: yatakListesi(tur).includes(g.yatak) ? g.yatak : '', dolap: Object.hasOwn(DOLAP_TUR, g.dolap) ? g.dolap : '' };
}

// ---- Mobilya takımları. Her aday bir dizi modüldür: { tip, dx (takımın solundan), ...alanlar }; on: önünde bırakılacak yer
const olculu = (tip, o, ek = {}) => { const m = yeniModul(tip); if (o) yatakOlcuVer(m, o); return { tip, w: m.w, d: m.d, h: m.h, ...ek }; };
const yanyana = l => { let x = 0; return l.map(o => { const r = { ...o, dx: x }; x += o.w; return r; }); };
function dolap(A, H, enler, tur) {
  const h = Math.min(2200, H), l = [];
  for (const w of enler) {
    if ((tur !== 'surgu' || w < 1600) && A.dolap !== 'surgu') { const n = Math.ceil(w / 1200); l.push({ m: yanyana(Array.from({ length: n }, (_, i) => ({ tip: i ? 'gar_cift' : 'gar_cekmece', w: w / n, h }))), on: 700, puan: w / 25 }); }
    if (w >= 1600 && (tur || A.dolap === 'surgu') && A.dolap !== 'kapakli') l.push({ m: [{ tip: w > 2000 ? 'gar_surgu3' : 'gar_surgu', w, h, d: 650, dx: 0 }], on: 700, puan: w / 25 });
  }
  return { ad: 'Gardırop', aday: l, sart: true, yer: 'dolap' };
}
function masa(H, enler, { ust = true, sart = true } = {}) {
  const l = [];
  for (const w of enler) for (const kit of ust && H >= 1700 ? [1, 0] : [0]) l.push({ m: [{ tip: 'gen_masa', w, dx: 0, keson: w >= 1050 ? 'sag' : '' }, ...(kit ? [{ tip: 'gen_ust', w, dx: 0 }] : [])], on: 850, puan: w / 40 + kit * 8, sandalye: w >= 1050 ? (w - 450) / 2 : w / 2 });
  return { ad: 'Çalışma masası', aday: l, sart, yer: 'masa' };
}
const tekParca = (ad, tip, enler, on, ek = {}, o = {}) => ({ ad, aday: enler.map(w => ({ m: [{ tip, ...(w ? { w } : {}), ...ek, dx: 0 }], on, puan: (w || 0) / 60 })), sart: false, ...o });
const tekYatak = (o, ek = {}) => {
  const y = olculu('gen_yatak', o, ek), kom = { tip: 'gen_komodin', w: 450 };
  return { ad: 'Yatak', aday: [{ m: yanyana([y, kom]), on: 600, puan: 14 }, { m: yanyana([kom, y]), on: 600, puan: 14 }, { m: yanyana([y]), on: 600, puan: 0 }], sart: true, yer: 'yatak', yan: 550 };
};
const ikiYon = (o, on, puan = 0) => ({ aday: ['sag', 'sol'].map(korYon => ({ m: [{ ...o, korYon, dx: 0 }], on, puan })) });

function paketler(A, H) {
  const o1 = A.yatak || '90x190', gar = (enler, tur) => dolap(A, H, enler, tur), BUYUK = [2400, 2200, 2000, 1800, 1600, 1400, 1200, 1000, 800], ORTA = [1800, 1600, 1400, 1200, 1000, 800];
  const yuksek = () => ({ ad: 'Yüksek yatak', ...ikiYon(olculu('gen_yuksek', o1), 750), sart: true, yer: 'duvarda', yuk: 2450 });
  const ranza = () => ({ ad: 'Ranza', ...ikiYon(olculu('gen_ranza', o1), 600), sart: true, yer: 'yatak', yan: 550, yuk: 2300 });
  if (A.tur === 'genc') return [
    { ad: 'Yatak, masa ve gardırop', not: 'Alışılmış düzen: yatak, yanında komodin, ışık alan yerde masa.', l: [tekYatak(o1), gar(ORTA), masa(H, [1400, 1200, 1000]), tekParca('Kitaplık', 'gen_boy', [800, 600], 600)] },
    { ad: 'Yatak üstte, masa altta', not: 'Yatağın altı masa ve dolap olur, basamaklar çekmecedir; oyun ve gezinme yeri büyür.', l: [yuksek(), gar(ORTA), tekParca('Şifonyer', 'gen_sifonyer', [1000, 800], 700)] },
    { ad: 'Çekmeceli baza, büyük gardırop', not: 'En çok eşya alan düzen: yatağın altı da çekmecedir.', l: [{ ...tekYatak(o1), aday: ['sag', 'sol'].flatMap(bazaTip => [{ m: yanyana([olculu('gen_yatak', o1, { bazaTip, cekmece: 2 })]), on: 600, puan: 0, taraf: bazaTip }]) }, gar([2800, 2600, ...BUYUK], 'ikisi'), masa(H, [1200, 1000]), tekParca('Kitaplık', 'gen_boy', [800, 600], 600)] },
    { ad: 'Dolaba kapanan yatak', not: 'Gündüz yatak dolaba kalkar; küçük odada yer açılır.', l: [{ ad: 'Duvar yatağı', aday: [{ m: [{ ...olculu('gen_duvaryatak', o1), dx: 0 }], on: 440 + Number(o1.split('x')[1]) * 10, puan: 0 }], sart: true, yer: 'duvarda', yuk: 2300 }, gar(ORTA), masa(H, [1400, 1200, 1000])] },
  ];
  if (A.tur === 'iki') return [
    { ad: 'Ranza ve geniş masa', not: 'İki yatak tek yerde; masada iki kişi yan yana çalışır.', l: [ranza(), gar(ORTA), masa(H, [2000, 1800, 1600, 1400, 1200, 1000]), tekParca('Şifonyer', 'gen_sifonyer', [1000, 800], 700)] },
    { ad: 'İki ayrı yatak', not: 'Her çocuğun yatağı ayrı; ortak masa ve gardırop.', l: [tekYatak(o1), { ...tekYatak(o1), ad: 'İkinci yatak', aday: tekYatak(o1).aday.slice(2) }, gar(ORTA), masa(H, [1600, 1400, 1200, 1000])] },
    { ad: 'İki yüksek yatak', not: 'Her çocuğun kendi masası ve dolabı kendi yatağının altında.', l: [yuksek(), { ...yuksek(), ad: 'İkinci yüksek yatak' }, { ...gar(ORTA), sart: false }] },
    { ad: 'Ranza ve iki ayrı masa', not: 'İki yatak tek yerde, masalar ayrı.', l: [ranza(), gar(ORTA), masa(H, [1200, 1000]), { ...masa(H, [1200, 1000]), ad: 'İkinci masa' }] },
    { ad: 'Ranza ve gardırop', not: 'Çalışma masası sığmayan dar oda için yatak ve giysi yeri.', l: [ranza(), gar(ORTA), tekParca('Şifonyer', 'gen_sifonyer', [1000, 800], 700)] },
  ];
  if (A.tur === 'cocuk') {
    const besik = { ...tekParca('Beşik', 'gen_besik', [0], 650), sart: true, yer: 'besik' }, alt = { ...tekParca('Alt değiştirme üstlü şifonyer', 'gen_altdeg', [900], 750), sart: true }, oy = tekParca('Oyuncak dolabı', 'gen_oyuncak', [1200, 1000, 800], 600);
    const yer = { ad: 'Yer yatağı', ...ikiYon(olculu('gen_yeryatak', o1), 500), sart: true, yer: 'yatak', yan: 550 };
    return [
      { ad: 'Bebek odası', not: 'Beşik, alt değiştirme yeri ve gardırop; beşik pencerenin önüne konmaz.', l: [besik, alt, gar(ORTA), oy] },
      { ad: 'Oyun odası (yer yataklı)', not: 'Çocuk yatağına kendi girip çıkar, oyuncaklarına kendi uzanır; ortası oyun için boş kalır.', l: [yer, gar(ORTA), { ...oy, sart: true }, tekParca('Şifonyer', 'gen_sifonyer', [1000, 800], 700)] },
      { ad: 'Beşik ve yatak bir arada', not: 'Bebekle kalan büyük ya da kardeş için tek kişilik yatak.', l: [besik, tekYatak(o1), { ...gar(ORTA), sart: false }, { ...alt, sart: false }] },
      { ad: 'Okul çağına hazır oda', not: 'Yer yatağının yanında ilk çalışma masası.', l: [yer, gar(ORTA), masa(H, [1200, 1000]), oy] },
    ];
  }
  const boylar = A.yatak ? [A.yatak] : ['160x200', '140x190'], kom = { tip: 'gen_komodin', w: 450 };
  const cift = ek => ({ ad: 'Çift kişilik yatak', aday: boylar.flatMap((o, i) => [{ m: yanyana([kom, olculu('gen_cift', o, ek), kom]), on: 650, puan: 40 - i * 15 }, ...(ek.bazaTip ? [] : [{ m: yanyana([kom, olculu('gen_cift', o, ek)]), on: 600, puan: 5 - i * 15, tek: true }, { m: yanyana([olculu('gen_cift', o, ek), kom]), on: 600, puan: 5 - i * 15, tek: true }, { m: yanyana([olculu('gen_cift', o, ek)]), on: 600, puan: -10 - i * 15, tek: true }])]), sart: true, yer: 'yatak', yan: 450, ikiYan: true });
  return [
    { ad: 'Kapaklı gardırop ve aynalı şifonyer', not: 'Alışılmış düzen: iki yanda komodin, karşısında ya da yanında dolap.', l: [cift({}), gar([...BUYUK]), tekParca('Aynalı şifonyer', 'gen_sifayna', [1000, 800], 700)] },
    { ad: 'Sürgülü gardırop ve makyaj masası', not: 'Sürgülü kapak öne açılmaz, dar odada geçişi kesmez.', l: [cift({}), gar([2700, 2400, 2200, 2000, 1800, 1600], 'surgu'), { ...tekParca('Makyaj masası', 'gen_makyaj', [1000, 800], 750), aday: [1000, 800].map(w => ({ m: [{ tip: 'gen_makyaj', w, dx: 0 }], on: 750, puan: w / 60, sandalye: w / 2, sz: 540 })) }] },
    { ad: 'Çekmeceli baza, en büyük gardırop', not: 'Yatağın iki yanındaki çekmecelerle en çok eşya alan düzen.', l: [{ ...cift({ bazaTip: 'iki', cekmece: 1 }), yan: 560 }, gar([3000, 2800, 2600, ...BUYUK]), tekParca('Şifonyer', 'gen_sifonyer', [1000, 800], 700)] },
    { ad: 'Yalın oda', not: 'Yatak ve gardırop; gezinme yeri en geniş düzen.', l: [cift({}), gar(ORTA)] },
  ];
}

// ---- Yer arama
const KARE = 100;
// Kapıdan (kapı yoksa odanın en açık yerinden) yürüyerek varılan kareler
function varilan(p) {
  const { oda } = p, E = engeller(p, 1500), nx = Math.floor(oda.w / KARE), nz = Math.floor(oda.d / KARE), g = new Uint8Array(nx * nz), sira = [];
  const ac = (i, j) => { if (i >= 0 && j >= 0 && i < nx && j < nz && !g[j * nx + i] && bosMu((i + 0.5) * KARE, (j + 0.5) * KARE, oda, E)) { g[j * nx + i] = 1; sira.push(i, j); } };
  const kapi = acikliklar(p).filter(o => o.kapi).map(o => o.k);
  if (kapi.length) for (const k of kapi) { for (let x = k.x0; x <= k.x1; x += KARE) for (let z = k.z0; z <= k.z1 + 100; z += KARE) ac(Math.floor(x / KARE), Math.floor(z / KARE)); } else { ac(nx >> 1, nz >> 1); if (!sira.length) for (let i = 0; i < nx * nz && !sira.length; i++) ac(i % nx, Math.floor(i / nx)); }
  for (let b = 0; b < sira.length; b += 2) { const i = sira[b], j = sira[b + 1]; ac(i + 1, j); ac(i - 1, j); ac(i, j + 1); ac(i, j - 1); }
  return { say: g.reduce((t, v) => t + v, 0), var_: k => { for (let x = k.x0; x <= k.x1; x += KARE / 2) for (let z = k.z0; z <= k.z1; z += KARE / 2) { const i = Math.floor(x / KARE), j = Math.floor(z / KARE); if (i >= 0 && j >= 0 && i < nx && j < nz && g[j * nx + i]) return true; } return false; } };
}
const icinde = (k, oda) => k.x0 >= -1 && k.z0 >= -1 && k.x1 <= oda.w + 1 && k.z1 <= oda.d + 1;
const ust = (a, b) => a.x0 < b.x1 - 1 && a.x1 > b.x0 + 1 && a.z0 < b.z1 - 1 && a.z1 > b.z0 + 1;
const uzak = (a, b) => Math.hypot(Math.max(a.x0 - b.x1, b.x0 - a.x1, 0), Math.max(a.z0 - b.z1, b.z0 - a.z1, 0));

function yerlestir(p, paket, kulp) {
  const { oda } = p, sabit = p.moduller.filter(m => !['kapi', 'pencere', 'girinti', 'spot', 'plafonyer'].includes(m.tip) && !(TANIM[m.tip].sinif === 'tesisat')).map(m => kutu(m, oda));
  const acik = acikliklar(p), kapi = acik.filter(o => o.kapi).map(o => o.k), pen = acik.filter(o => o.pencere).map(o => o.k), tavan = oda.h - (Number(p.ayar?.asmaTavan) || 0);
  let isin = [{ m: [], k: [...sabit], bos: [], puan: 0, atlanan: [] }];
  for (const t of paket.l) {
    if (t.yuk && tavan < t.yuk) { if (t.sart) return { neden: `${t.ad} için tavan alçak (en az ${t.yuk} mm).` }; continue; }
    const yeni = [];
    for (const s of isin) for (const d of DUVAR_LISTE) {
      const L = duvarBoyu(d, oda);
      for (const c of t.aday) {
        const W = c.m.reduce((v, o) => Math.max(v, o.dx + (o.w || TANIM[o.tip].w)), 0); if (W > L) continue;
        const yerler = new Set([0, L - W]);
        for (const k of [...s.k, ...kapi, ...pen]) { // her engelin iki yanına dayanır
          const [a, b] = duvarda(k, d, oda); if (a == null) continue;
          for (const x of [b, a - W, (a + b - W) / 2]) if (x >= 0 && x <= L - W) yerler.add(Math.round(x));
        }
        for (let x = 300; x < L - W; x += 300) yerler.add(x);
        for (const x of yerler) {
          const l = c.m.map(({ dx, ...o }) => ({ ...yeniModul(o.tip), kulp, ...o, duvar: d, x: x + dx })), ks = l.map(m => kutu(m, oda));
          if (!ks.every(k => icinde(k, oda)) || ks.some(k => k.y1 > tavan) || ks.some(k => s.k.some(q => kesisir(k, q)) || s.bos.some(q => ust(k, q)) || acik.some(q => kesisir(k, q.k)))) continue;
          const ana = l.reduce((a, b) => b.w * b.d > a.w * a.d ? b : a), pay = [ana, ...(t.yer === 'dolap' ? l.filter(m => m !== ana) : [])].map(m => yerelKutu(m, oda, 0, m.w, m.d, m.d + c.on));
          const temiz = z => icinde(z, oda) && !s.k.some(q => q.y0 < 1900 && ust(z, q));
          if (!pay.every(temiz)) continue;
          if (t.yan) { // yatağa yanından çıkılır: en az bir uzun yan (çift kişilikte ikisi, çekmeceli bazada çekmecenin açıldığı yan) boş kalır
            const bas = c.taraf ? 0 : 450, yz = { sol: yerelKutu(ana, oda, -t.yan, 0, bas, ana.d), sag: yerelKutu(ana, oda, ana.w, ana.w + t.yan, bas, ana.d) }, taraf = c.taraf || (['gen_ranza', 'gen_yeryatak'].includes(ana.tip) ? ana.korYon : '');
            const sec = t.ikiYan && !c.tek ? ['sol', 'sag'] : taraf ? [taraf] : ['sol', 'sag'].filter(y => temiz(yz[y])).slice(0, 1);
            if (!sec.length || !sec.every(y => temiz(yz[y]))) continue;
            pay.push(...sec.map(y => yz[y]));
          }
          if (c.sandalye) { const q = yerelKutu(ana, oda, c.sandalye - 225, c.sandalye + 225, c.sz || 690, (c.sz || 690) + 480); l.push({ ...yeniModul('sandalye'), duvar: 'ada', x: Math.round(q.x0), z: Math.round(q.z0), rot: (yon(ana) + 2) % 4 }); }
          const gk = kutu(ana, oda), kose = [gk.x0 < 1, gk.z0 < 1, gk.x1 > oda.w - 1, gk.z1 > oda.d - 1].filter(Boolean).length > 1, bitisik = s.k.some(q => uzak(gk, q) < 2);
          let puan = c.puan + (kose ? 12 : 0) + (bitisik ? 8 : 0);
          const pu = pen.length ? Math.min(...pen.map(q => uzak(gk, q))) : 0, kp = kapi.length ? Math.min(...kapi.map(q => uzak(gk, q))) : 1500, camda = pen.some(q => ust(gk, q)), onda = kapi.some(q => ust(pay[0], q));
          if (t.yer === 'masa') puan += pen.length ? Math.max(-15, 22 - pu / 80) : 0; // masa ışığa yakın
          else if (t.yer === 'yatak' || t.yer === 'duvarda') puan += (camda ? -25 : 0) + Math.min(18, kp / 120) - (onda ? 10 : 0); // baş ucu pencere altında ve kapının dibinde olmasın
          else if (t.yer === 'besik') { if (camda) continue; puan += Math.min(20, pu / 60) + Math.min(12, kp / 150); }
          else if (t.yer === 'dolap') puan += Math.min(10, pu / 150) + (kp < 900 ? 6 : 0); // dolap ışığı kesmesin, kapıya yakın dursun
          yeni.push({ m: [...s.m, ...l], k: [...s.k, ...ks], bos: [...s.bos, ...pay], hedef: [...(s.hedef || []), pay[0]], puan: s.puan + puan, atlanan: s.atlanan });
        }
      }
    }
    if (!t.sart) yeni.push(...isin.map(s => ({ ...s, puan: s.puan - 12, atlanan: [...s.atlanan, t.ad] })));
    if (!yeni.length) return { neden: `${t.ad} için yer kalmadı.` };
    // yürünemeyen yerleşimler ayıklanır; aynı yerleşimin benzerleri ışını doldurmasın diye duvar düzeni başına sınır konur
    yeni.sort((a, b) => b.puan - a.puan);
    const sayac = new Map(); isin = [];
    for (const s of yeni) {
      const iz = s.m.map(m => m.duvar[0] + m.tip.slice(4, 7)).join(''), n = sayac.get(iz) || 0; if (n >= 3) continue;
      const v = varilan({ ...p, moduller: [...p.moduller, ...s.m.filter(m => m.tip !== 'sandalye')] }); if (!(s.hedef || []).every(v.var_)) continue;
      sayac.set(iz, n + 1); isin.push({ ...s, son: s.puan + v.say * KARE * KARE / 1e6 * 4 }); if (isin.length >= 16) break;
    }
    if (!isin.length) return { neden: `${t.ad} konunca kapıdan geçiş kalmıyor.` };
  }
  return isin.sort((a, b) => b.son - a.son).slice(0, 4);
}
// Kutunun duvar boyunca kapladığı aralık (duvara 700 mm'den yakınsa)
function duvarda(k, d, oda) {
  const x = d === 'arka' || d === 'on', uz = { arka: k.z0, on: oda.d - k.z1, sol: k.x0, sag: oda.w - k.x1 }[d]; if (uz > 700) return [];
  const [a, b] = x ? [k.x0, k.x1] : [k.z0, k.z1], L = duvarBoyu(d, oda), o = { duvar: d, x: 0, y: 0, w: 100, d: 100, h: 100, tip: 'gen_komodin' }, q = kutu(o, oda), bas = x ? q.x0 : q.z0;
  return bas < 1 ? [a, b] : [L - b, L - a]; // duvarın başlangıcı öbür uçtaysa ters sayılır
}

// Dönen: { ayar, liste: [{ ad, not, p, moduller, atlanan }], notlar }
export function odaOnerileri(p) {
  projeAyarla(p.ayar);
  const A = odaAyari(p), H = p.oda.h - (Number(p.ayar?.asmaTavan) || 0), kalan = p.moduller.filter(m => !YERINE.test(m.tip)), bos = { ...p, moduller: kalan }, liste = [], notlar = [];
  for (const k of paketler(A, H)) {
    if (liste.length >= 3) break;
    const r = yerlestir(bos, k, p.ayar?.kulp || 'cubuk');
    if (!Array.isArray(r)) { notlar.push(`${k.ad}: ${r.neden}`); continue; }
    // en iyi birkaç yerleşimden denetimde en az uyarı veren
    let en = null;
    for (const s of r) {
      for (const m of s.m) if (/^gar_surgu/.test(m.tip)) surguUyarla(m);
      const q = { ...p, moduller: [...kalan.map(m => ({ ...m })), ...s.m] }, uy = onerininUyarilari(q, s.m), puan = s.son - uy.length * 30;
      if (!en || puan > en.puan) en = { puan, ad: k.ad, not: k.not, p: q, moduller: s.m, atlanan: s.atlanan, uyari: uy };
    }
    liste.push(en);
  }
  projeAyarla(p.ayar);
  if (liste.length >= 3) notlar.length = 0;
  if (!p.moduller.some(m => m.tip === 'kapi')) notlar.push('Odada kapı çizili değil. Kapıyı ve pencereyi koyarsanız öneri onların açıldığı yeri boş bırakır.');
  return { ayar: A, liste, notlar };
}
export function onerininUyarilari(q, moduller) {
  const id = new Set(moduller.map(m => m.id));
  return [...new Set([...uyarilar(q).filter(u => id.has(u.id)).map(u => `${TANIM[moduller.find(m => m.id === u.id).tip].ad} ${u.mesaj}.`), ...denetle({ ...q, odalar: undefined }).maddeler.filter(m => m.tur === 'uyari' && id.has(m.id)).map(m => m.mesaj)])];
}

// Müşterinin okuyacağı sade kuşbakışı: mobilyalar adıyla, yataklar yastığıyla, kapı açıldığı yönde
const KISA = [[/^gen_(yatak|cift|yeryatak)$/, 'Yatak'], [/^gen_ranza$/, 'Ranza'], [/^gen_yuksek$/, 'Yüksek yatak'], [/^gen_duvaryatak$/, 'Duvar yatağı'], [/^gen_besik$/, 'Beşik'], [/^gen_altdeg$/, 'Alt değiştirme'], [/^gen_oyuncak$/, 'Oyuncak'], [/^gen_masa$/, 'Masa'], [/^gen_boy$/, 'Kitaplık'], [/^gen_sif/, 'Şifonyer'], [/^gen_makyaj$/, 'Makyaj'], [/gardirop|^gar_/, 'Gardırop']];
export function odaPlani(p) {
  const { oda } = p, F = Math.max(oda.w, oda.d) / 31, f = n => Math.round(n), s = [], yazi = [], K = 90;
  const cokgen = (m, a, ek) => `<polygon points="${a.map(q => yerelNokta(m, oda, ...q).map(f).join(',')).join(' ')}" ${ek}/>`;
  s.push(`<rect x="${-K / 2}" y="${-K / 2}" width="${oda.w + K}" height="${oda.d + K}" fill="#fff" stroke="#3c4650" stroke-width="${K}"/>`);
  for (const m of p.moduller) {
    const k = kutu(m, oda), w = m.w, d = m.d;
    if (m.tip === 'pencere') { s.push(cokgen(m, [[0, -K], [w, -K], [w, 0], [0, 0]], 'fill="#cfe6f5" stroke="#5b8fb0" stroke-width="12"')); continue; }
    if (m.tip === 'kapi') {
      s.push(cokgen(m, [[0, -K - 5], [w, -K - 5], [w, 5], [0, 5]], 'fill="#fff"')); if (['surgu', 'cift', 'dis'].includes(m.kapiTip)) continue;
      const sag = m.mentese === 'sag', a = yerelNokta(m, oda, sag ? w : 0, 0), b = yerelNokta(m, oda, sag ? w : 0, w), c = yerelNokta(m, oda, sag ? 0 : w, 0), yon_ = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) > 0 ? 1 : 0;
      s.push(`<path d="M${a.map(f)}L${b.map(f)}A${w} ${w} 0 0 ${yon_} ${c.map(f)}" fill="none" stroke="#8a949e" stroke-width="16"/>`); continue;
    }
    if (m.y > 1400 || m.tip === 'gen_ust' || TANIM[m.tip].sinif === 'tesisat' || ['spot', 'plafonyer', 'girinti'].includes(m.tip)) continue;
    const yatak = /^gen_(yatak|cift|ranza|yeryatak|yuksek)$/.test(m.tip), dolap_ = /^gar_|gardirop/.test(m.tip), sabit = !YERINE.test(m.tip);
    s.push(`<rect x="${f(k.x0)}" y="${f(k.z0)}" width="${f(k.x1 - k.x0)}" height="${f(k.z1 - k.z0)}" rx="${m.tip === 'sandalye' ? 120 : 20}" fill="${sabit ? '#c9ced3' : yatak ? '#e8eef6' : dolap_ ? '#d9c7ac' : m.tip === 'sandalye' ? '#f1f1ef' : '#ecdfca'}" stroke="#56616c" stroke-width="14"/>`);
    if (yatak && m.tip !== 'gen_yuksek') { const n = m.tip === 'gen_cift' ? 2 : 1, g = (w - 120 * (n + 1)) / n; for (let i = 0; i < n; i++) { const x = 120 + i * (g + 120); s.push(cokgen(m, [[x, 110], [x + g, 110], [x + g, 430], [x, 430]], 'fill="#fff" stroke="#8a949e" stroke-width="10"')); } s.push(cokgen(m, [[40, 620], [w - 40, 620], [w - 40, d - 40], [40, d - 40]], 'fill="#c8d6e6"')); }
    const ad = KISA.find(([r]) => r.test(m.tip))?.[1]; if (ad) yazi.push({ ad, k: { ...k } });
  }
  for (let i = yazi.length - 1; i > 0; i--) for (let j = 0; j < i; j++) { const a = yazi[i], b = yazi[j]; if (a.ad === b.ad && a.ad === 'Gardırop' && uzak(a.k, b.k) < 2) { b.k = { x0: Math.min(a.k.x0, b.k.x0), x1: Math.max(a.k.x1, b.k.x1), z0: Math.min(a.k.z0, b.k.z0), z1: Math.max(a.k.z1, b.k.z1) }; yazi.splice(i, 1); break; } } // yan yana gardıroplara tek ad
  const olcu = (x, y, t, d = '') => `<text x="${f(x)}" y="${f(y)}" font-size="${f(F)}" text-anchor="middle" fill="#3c4650" stroke="#fff" stroke-opacity=".75" stroke-width="${f(F / 4)}" paint-order="stroke"${d}>${t}</text>`, u = F * 2.4;
  for (const { ad, k } of yazi) { const x = (k.x0 + k.x1) / 2, z = (k.z0 + k.z1) / 2, en = k.x1 - k.x0, boy = k.z1 - k.z0, uz = ad.length * F * 0.56 + 40, dik = uz > en && boy > en; s.push(olcu(x, z + F * 0.35, ad, dik ? ` transform="rotate(-90 ${f(x)} ${f(z)})"` : uz > en ? ` textLength="${f(en - 60)}" lengthAdjust="spacingAndGlyphs"` : '')); }
  s.push(olcu(oda.w / 2, -K - F * 0.6, oda.w + ' mm'), olcu(-K - F * 0.6, oda.d / 2, oda.d + ' mm', ` transform="rotate(-90 ${f(-K - F * 0.6)} ${f(oda.d / 2)})"`));
  return `<svg viewBox="${f(-u)} ${f(-u)} ${f(oda.w + u + K * 1.5)} ${f(oda.d + u + K * 1.5)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Oda planı" font-family="inherit">${s.join('')}</svg>`;
}

export function odaOneriSayfa(p, R, fiyat = {}, firma = {}) {
  const A = R.ayar, b = p.bilgi || {}, sec = (l, v) => l.map(([k, y]) => `<option value="${k}"${k === v ? ' selected' : ''}>${y}</option>`).join('');
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Kimin odası<small>Bu bölüm baskıya çıkmaz.</small></h1></header>
    <div class="kagitAyar"><label class="alan"><span>Oda</span><select data-oo="tur">${sec(Object.entries(ODA_ONERI), A.tur)}</select></label>
    <label class="alan"><span>Yatak</span><select data-oo="yatak">${sec([['', 'Uygun olan'], ...yatakListesi(A.tur).map(o => [o, o.replace('x', ' × ') + ' cm'])], A.yatak)}</select></label>
    <label class="alan"><span>Gardırop</span><select data-oo="dolap">${sec(Object.entries(DOLAP_TUR), A.dolap)}</select></label></div>
    <p class="aciklama">Oda ${p.oda.w} × ${p.oda.d} mm. Kapının açıldığı yer ve pencerenin önü boş kalır, her mobilyanın önünde kullanma payı bırakılır. Birini açana kadar çiziminiz değişmez.</p></section>`;
  const kart = (o, i) => {
    const T = teklifVerisi({ ...o.p, moduller: o.moduller, odalar: undefined }, fiyat), z = yerOzeti(o.moduller), say = new Map();
    projeAyarla(p.ayar);
    for (const m of o.moduller) if (m.tip !== 'sandalye') { const ad = TANIM[m.tip].ad + (m.tip === 'gen_komodin' ? '' : ` ${Math.round(m.w)}`); say.set(ad, (say.get(ad) || 0) + 1); }
    return `<article class="skKart onKart ooKart"><h2>${kac(o.ad)}</h2><figure>${odaPlani(o.p)}</figure><p class="onNot">${kac(o.not)}</p><dl><div><dt>Parçalar</dt><dd>${kac([...say].map(([a, n]) => n > 1 ? `${n} ${a}` : a).join(', '))}</dd></div>${z.cekmece ? `<div><dt>Çekmece</dt><dd>${z.cekmece}</dd></div>` : ''}${z.litre ? `<div><dt>İç hacim</dt><dd>≈ ${z.litre} litre</dd></div>` : ''}${o.atlanan.length ? `<div><dt>Sığmayan</dt><dd>${kac(o.atlanan.join(', '))}</dd></div>` : ''}</dl>
      ${o.uyari.length ? `<ul class="onUyari">${o.uyari.slice(0, 4).map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : '<p class="onIyi">Denetimde uyarı yok.</p>'}
      <div class="skFiyat"><small>Bu oda (KDV dahil)</small><b>${T.genelToplam > 0 ? tl(T.genelToplam) : 'Fiyat girilmemiş'}</b>${T.genelToplam > 0 && T.fiyatsiz ? '<small class="yazdirma">Bazı kalemlerin satış fiyatı eksik.</small>' : ''}</div>
      <div class="skDugme yazdirma"><button type="button" class="ana" data-oo-ac="${i}">Bunu aç</button><button type="button" data-oo-sakla="${i}">Teklif seçeneği yap</button></div></article>`;
  };
  const n = R.liste.length;
  return giris + `<section class="sayfa maliyet skSayfa"><header><h1>${ODA_ONERI[A.tur]} önerileri<small>${b.musteri ? 'Sayın ' + kac(b.musteri) : kac(p.ad || '')}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    ${R.notlar.length ? `<ul class="onUyari">${R.notlar.map(x => `<li>${kac(x)}</li>`).join('')}</ul>` : ''}
    ${n ? `<div class="skIzgara" style="--sk:${n};--skb:${n}">${R.liste.map(kart).join('')}</div>` : '<p class="aciklama">Bu odaya sığan düzen bulunamadı. Oda ölçüsünü, kapıyı ve pencereyi kontrol edin.</p>'}
    <p class="aciklama">Fiyatlar Teklif dosyasındaki satış fiyatlarınızla hesaplanır. Öneri başlangıçtır: açtıktan sonra her mobilyayı taşıyabilir, değiştirebilirsiniz.${n ? '<span class="yazdirma"> Açtığınız öneri odadaki yatak, gardırop ve masaların yerine geçer; öteki dolaplar kalır.</span>' : ''}</p></section>`;
}
