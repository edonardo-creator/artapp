// Tek başına duran mobilyayı olduğu yerde, kendi ekseninde çeyrek tur döndürme ve yer denetimi.
// Dönen parça bir şeye çarpıyorsa en az kayacağı boş yere oturur; sırtı duvara gelirse o duvara bağlanır.
// Parçaların ölçüsü ve kesimi değişmez: yalnızca duvar, x, z ve rot alanları yazılır.
import { TANIM, KAPAK_K, ORTAYA } from './moduller.js';
import { acikliklar, duvarBoyu, kesisir, kutu, serbestMi, tavanYuksekligi, tesisatMi, yerelKutu, yon } from './yerlesim.js';

const DONER = /^(gen_(masa|lkose|makyaj|yazici|boy|sifonyer|sifayna|komodin|yatak|cift|ranza|yuksek|yeryatak|besik|altdeg|oyuncak)|duk_\w+|sal_(bank|bankcek|sedir|masa|balkon|balkonalt|temizlik)|cam_(makine|sepet)|ves_(oturak|ayakkabi|devrik)|tv_(alt|cekmece|boy|vitrin|kitap)|alt_tv|masa|sandalye|tabure)$/;
const SABIT = new Set(['sarkit', 'spot', 'plafonyer', 'davlumbaz_ada', 'tv']);
export const mobilyaMi = m => DONER.test(m.tip);
// Duvara dayalı mutfak dolabı döndürülmez; adadaki dolap döner
export const donerMi = m => !!m && !tesisatMi(m) && TANIM[m.tip]?.sinif !== 'yapi' && !SABIT.has(m.tip) && (mobilyaMi(m) || m.duvar === 'ada');

const YAKALA = 60;       // sırt ile duvar arası bu kadarsa mobilya duvara bağlanır
export const KAYMA = 1500; // yer açmak için en çok bu kadar kayar
export const ON_PAY = 600; // çekmecesi, kapağı ya da oturanı olan mobilyanın önünde bırakılmaya çalışılan boşluk
export const YAN_PAY = 450; // ranzanın merdiveninden inip çıkmak için yanında gereken yer
const ON_ISTEMEZ = /^(gen_(yatak|cift)|duk_(gondol|toplanti|banko|resepsiyon)|sal_masa|masa|sandalye|tabure)$/;
const orta = k => [(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2];

// Masayla birlikte dönecekler: önündeki sandalyeler (yemek ve toplantı masasında dört yanındakiler) ve üstünde duran kitaplık
export function yoldaslar(m, p) {
  const masa = /^(gen_(masa|lkose|makyaj)|duk_(yonetici|masa|resepsiyon|toplanti|banko)|sal_masa|masa)$/.test(m.tip);
  if (!masa) return [];
  const k = kutu(m, p.oda), y = yon(m), dort = /^(duk_(toplanti|yonetici)|sal_masa|masa)$/.test(m.tip), pay = 650, icinde = (a, x, z) => x > a.x0 && x < a.x1 && z > a.z0 && z < a.z1;
  const alan = { x0: k.x0 - (dort || y === 3 ? pay : 0), x1: k.x1 + (dort || y === 1 ? pay : 0), z0: k.z0 - (dort || y === 2 ? pay : 0), z1: k.z1 + (dort || y === 0 ? pay : 0) };
  // sandalye iki masanın arasındaysa yakın olanındır
  const uzak = (o, [x, z]) => { const a = kutu(o, p.oda); return Math.hypot(Math.max(a.x0 - x, 0, x - a.x1), Math.max(a.z0 - z, 0, z - a.z1)); };
  const masalar = p.moduller.filter(o => o.id !== m.id && /masa|makyaj|yonetici|toplanti|resepsiyon/.test(o.tip));
  return p.moduller.filter(o => {
    if (o.id === m.id || o.kilit) return false;
    const c = orta(kutu(o, p.oda));
    if (o.tip === 'sandalye' || o.tip === 'tabure') return icinde(alan, ...c) && !masalar.some(d => uzak(d, c) < uzak(m, c));
    return o.tip === 'gen_ust' && Math.abs(o.y - m.y - m.h) < 40 && icinde(k, ...c);
  });
}

// Merkezi (cx, cz) olan, y yönüne bakan modülün serbest yerleşimi
function yerlestir(m, cx, cz, y) {
  const [g, d] = y % 2 ? [m.d, m.w] : [m.w, m.d], o = { ...m, duvar: 'ada', rot: y, x: Math.round(cx - g / 2), z: Math.round(cz - d / 2) };
  delete o.one;
  return o;
}

// Sırtı duvara değen mobilyayı o duvara bağlar; olmuyorsa null. disi: bu kimlikler engel sayılmaz
export function duvaraBagla(m, p, disi = new Set()) {
  if (m.duvar !== 'ada' || !(mobilyaMi(m) || m.tip === 'gen_ust') || ORTAYA.test(m.tip) || TANIM[m.tip].sinif === 'dekor') return null;
  const k = kutu(m, p.oda), y = yon(m), [duvar, ara, x] = [['arka', k.z0, k.x0], ['sol', k.x0, k.z0], ['on', p.oda.d - k.z1, k.x0], ['sag', p.oda.w - k.x1, k.z0]][y];
  if (ara > YAKALA || ara < -1) return null;
  const o = { ...m, duvar, x: Math.round(x) };
  return o.x >= 0 && o.x + o.w <= duvarBoyu(duvar, p.oda) && serbestMi(o, p.moduller.filter(q => !disi.has(q.id)), p.oda, true) ? o : null;
}

// Döndürür. adim: 1 sola (yukarıdan bakınca saatin tersi), -1 sağa, 2 ters. mil: ilk dönüşün merkezi ve yönü [x, z, yön];
// verilirse yer açmak için yapılan kaymalar birikmez, dört dönüşte mobilya tam eski yerine gelir.
// Dönen: { yeni: [modül], kayma: mm, mil, dar: önü dar kaldı mı } ya da { neden } — proje değişmez, yazmak çağırana kalır.
export function dondur(p, liste, adim, mil = null) {
  const ana = liste[liste.length - 1];
  if (!ana || !liste.every(donerMi)) return { neden: 'donmez' };
  if (liste.some(m => m.kilit)) return { neden: 'kilit' };
  const grup = [...liste];
  for (const m of liste) for (const o of yoldaslar(m, p)) if (!grup.includes(o)) grup.push(o);
  const ids = new Set(grup.map(m => m.id)), oda = p.oda, n = ((adim % 4) + 4) % 4, [ax, az] = orta(kutu(ana, oda)), [px, pz, ilkYon] = mil || [ax, az, yon(ana)];
  const taban = grup.map(m => {
    let [dx, dz] = orta(kutu(m, oda)); dx -= ax; dz -= az;
    for (let i = 0; i < n; i++) [dx, dz] = [dz, -dx];
    return yerlestir(m, px + dx, pz + dz, (yon(m) + n) % 4);
  });
  // Engeller: öteki modüller ve kapının açılma alanı. Pencere önünden kaçınılır; mobilya zaten oradaysa ya da başka yer yoksa izin verilir.
  const eski = grup.map(m => kutu(m, oda)), acik = acikliklar(p), dekor = grup.filter(m => TANIM[m.tip].sinif === 'dekor').map(m => kutu(m, oda)), // masanın altına giren sandalye: bugün üst üste durduğu mobilya engel değildir
    dolu = p.moduller.filter(o => !ids.has(o.id) && !tesisatMi(o)).map(o => kutu(o, oda, KAPAK_K)).filter(k => !dekor.some(d => kesisir(d, k)));
  const kati = [...dolu, ...acik.filter(a => !a.pencere && !eski.some(k => kesisir(k, a.k))).map(a => a.k)], yumusak = acik.filter(a => a.pencere && !eski.some(k => kesisir(k, a.k))).map(a => a.k);
  const K = taban.map(m => kutu(m, oda, KAPAK_K)), G = taban.map(m => kutu(m, oda));
  const F = taban.filter(m => !ON_ISTEMEZ.test(m.tip) && m.tip !== 'gen_ust').map(m => m.tip !== 'gen_ranza' ? kutu(m, oda, ON_PAY)
    : { ...yerelKutu(m, oda, m.korYon === 'sol' ? -YAN_PAY : 0, m.korYon === 'sol' ? m.w : m.w + YAN_PAY, 0, m.d), y0: m.y, y1: m.y + m.h }); // önündeki kullanma alanı, ranzada merdiven yanıyla birlikte
  const sinir = l => [-Math.min(...l.map(k => k.x0)), oda.w - Math.max(...l.map(k => k.x1)), -Math.min(...l.map(k => k.z0)), oda.d - Math.max(...l.map(k => k.z1))];
  const kis = (v, a, b) => Math.min(Math.max(v, a), b);
  const kay = (k, x, z) => ({ ...k, x0: k.x0 + x, x1: k.x1 + x, z0: k.z0 + z, z1: k.z1 + z });
  const tara = (engel, on = []) => { // on: önü açık kalacak alanlar. En küçük kayma: aday yerler engellerin kenarlarına değen konumlardır
    const [X0, X1, Z0, Z1] = sinir([...G, ...on]);
    if (X0 > X1 || Z0 > Z1) return null;
    const sx = new Set([kis(0, X0, X1)]), sz = new Set([kis(0, Z0, Z1)]);
    for (const e of engel) for (const k of [...K, ...on]) {
      for (const v of [Math.ceil(e.x1 - k.x0), Math.floor(e.x0 - k.x1)]) if (v >= X0 && v <= X1 && Math.abs(v) <= KAYMA) sx.add(v);
      for (const v of [Math.ceil(e.z1 - k.z0), Math.floor(e.z0 - k.z1)]) if (v >= Z0 && v <= Z1 && Math.abs(v) <= KAYMA) sz.add(v);
    }
    const aday = [];
    for (const x of sx) for (const z of sz) { const u = Math.hypot(x, z); if (u <= KAYMA) aday.push([u, x, z]); }
    aday.sort((a, b) => a[0] - b[0]);
    return aday.find(([, x, z]) => K.every(k => { const a = kay(k, x, z); return !engel.some(e => kesisir(a, e)); }) && on.every(k => { const a = kay(k, x, z); return !dolu.some(e => kesisir(a, e)); }) && G.every(k => { const a = kay(k, x, z); return a.y1 <= tavanYuksekligi(p, a) + 0.5; }));
  };
  const [X0, X1, Z0, Z1] = sinir(G);
  if (X0 > X1 || Z0 > Z1) return { neden: 'oda' };
  const yakin = tara([...kati, ...yumusak]) || (yumusak.length ? tara(kati) : null);
  if (!yakin) return { neden: 'yer' };
  const evinde = mil && yakin[0] === 0 && yon(taban[grup.indexOf(ana)]) === ilkYon; // ilk yerine dönen mobilya, önü dar da olsa kaydırılmaz
  const acikOn = F.length && !evinde ? tara([...kati, ...yumusak], F) : yakin, onda = acikOn && acikOn[0] <= yakin[0] + ON_PAY + 100, y = onda ? acikOn : yakin;
  const yeni = taban.map(m => ({ ...m, x: m.x + y[1], z: m.z + y[2] })).map(m => duvaraBagla(m, p, ids) || m);
  return { yeni, kayma: Math.round(y[0]), mil: [px, pz, ilkYon], dar: !onda };
}
