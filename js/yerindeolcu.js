// Yerinde ölçü: müşterinin evinde odayı duvar duvar ölçüp girmek. Girilen ölçülerden oda ve oda öğeleri
// (pencere, kapı, kolon, kiriş, tesisat noktaları) kurulur. Bu dosya ekrana ve 3B kütüphaneye bağlı değildir.
import { yeniModul } from './moduller.js';
import { fotolarTemiz } from './fotonot.js';

// Duvarlar ve ölçünün başladığı köşe (uygulamanın x ekseniyle aynı: arka ve ön duvarda sol duvar tarafından,
// yan duvarlarda arka duvar tarafından)
export const OLCU_DUVARLARI = [
  ['arka', 'Arka duvar', 'sol köşeden'],
  ['sol', 'Sol duvar', 'arka köşeden'],
  ['sag', 'Sağ duvar', 'arka köşeden'],
  ['on', 'Ön duvar', 'sol duvar tarafındaki köşeden'],
];
// Öğe türleri: hangi ölçüler sorulur; orta: yatay ölçü öğenin ortasına alınır (boru, priz)
export const OLCU_TURLERI = {
  pencere: { ad: 'Pencere', alanlar: ['x', 'w', 'y', 'h'], yAd: 'Denizlik yüksekliği' },
  kapi: { ad: 'Kapı', alanlar: ['x', 'w', 'h'] },
  kolon: { ad: 'Kolon', alanlar: ['x', 'w', 'd'] },
  kiris: { ad: 'Kiriş', alanlar: ['x', 'w', 'h', 'd'], hAd: 'Tavandan sarkma' },
  su_giris: { ad: 'Su girişi', alanlar: ['x', 'y'], orta: true },
  gider: { ad: 'Pis su gideri', alanlar: ['x', 'y'], orta: true },
  dogalgaz: { ad: 'Doğalgaz', alanlar: ['x', 'y'], orta: true },
  priz: { ad: 'Priz', alanlar: ['x', 'y'], orta: true },
};
export const ALAN_ADI = { x: 'Köşeden', w: 'Genişlik', y: 'Yerden yükseklik', h: 'Yükseklik', d: 'Duvardan çıkıntı' };
export const KARE_FARK = 20; // karşılıklı duvarlar bundan fazla farklıysa oda dikdörtgen değil sayılır (mm)

const sayi = v => { const n = Math.round(Number(v)); return Number.isFinite(n) && n >= 0 ? n : null; };

// Öğenin başlangıç ölçüleri (uygulamanın kataloğundaki ölçüler)
export function ogeVarsayilan(tur) {
  const m = yeniModul(tur), o = { tur, x: null, w: m.w, y: m.y, h: m.h, d: m.d };
  if (tur === 'kiris') o.h = 400;
  return o;
}

// Taslağın temizlenmiş kopyası (yarım kalan ölçü cihazda saklanır)
export function taslakTemizle(t) {
  const oda = t?.oda || {};
  const ogeler = {};
  for (const [d] of OLCU_DUVARLARI) ogeler[d] = (Array.isArray(t?.ogeler?.[d]) ? t.ogeler[d] : []).filter(o => OLCU_TURLERI[o?.tur]).slice(0, 30)
    .map(o => ({ tur: o.tur, x: sayi(o.x), w: sayi(o.w), y: sayi(o.y), h: sayi(o.h), d: sayi(o.d) }));
  return {
    musteri: String(t?.musteri || '').slice(0, 80), adres: String(t?.adres || '').slice(0, 120), tel: String(t?.tel || '').slice(0, 30), not: String(t?.not || '').slice(0, 1000),
    oda: { arka: sayi(oda.arka), sol: sayi(oda.sol), sag: sayi(oda.sag), on: sayi(oda.on), h: sayi(oda.h) },
    ogeler, fotolar: fotolarTemiz(t?.fotolar), adim: Math.max(0, Math.min(OLCU_DUVARLARI.length + 1, Number(t?.adim) || 0)),
  };
}

// Odanın ölçüleri: karşılıklı iki duvar ölçüldüyse kısası alınır (dolap kısa duvara da sığmalı)
export function odaOlcusu(t) {
  const k = (a, b) => (a && b ? Math.min(a, b) : a || b || 0);
  return { w: k(t.oda.arka, t.oda.on), d: k(t.oda.sol, t.oda.sag), h: t.oda.h || 0 };
}

// Uyarılar: eksik ölçü, dikdörtgen olmayan oda, duvardan taşan ya da üst üste binen öğe
export function olcuUyarilari(t) {
  const u = [], o = odaOlcusu(t);
  if (!t.oda.arka) u.push({ tur: 'eksik', duvar: 'oda', yazi: 'Arka duvarın boyu girilmedi.' });
  if (!t.oda.sol && !t.oda.sag) u.push({ tur: 'eksik', duvar: 'oda', yazi: 'Yan duvarın boyu girilmedi.' });
  if (!t.oda.h) u.push({ tur: 'eksik', duvar: 'oda', yazi: 'Tavan yüksekliği girilmedi.' });
  if (o.w && o.w < 1200) u.push({ tur: 'hata', duvar: 'oda', yazi: 'Arka duvar 1200 mm’den kısa olamaz.' });
  if (o.d && o.d < 1200) u.push({ tur: 'hata', duvar: 'oda', yazi: 'Yan duvar 1200 mm’den kısa olamaz.' });
  if (o.h && o.h < 2000) u.push({ tur: 'hata', duvar: 'oda', yazi: 'Tavan 2000 mm’den alçak olamaz.' });
  if (t.oda.arka && t.oda.on && Math.abs(t.oda.arka - t.oda.on) > KARE_FARK) u.push({ tur: 'kare', duvar: 'oda', yazi: `Arka ve ön duvar arasında ${Math.abs(t.oda.arka - t.oda.on)} mm fark var: oda tam dikdörtgen değil. Çizimde kısa ölçü (${o.w} mm) kullanılır.` });
  if (t.oda.sol && t.oda.sag && Math.abs(t.oda.sol - t.oda.sag) > KARE_FARK) u.push({ tur: 'kare', duvar: 'oda', yazi: `Sol ve sağ duvar arasında ${Math.abs(t.oda.sol - t.oda.sag)} mm fark var: oda tam dikdörtgen değil. Çizimde kısa ölçü (${o.d} mm) kullanılır.` });
  for (const [d, ad] of OLCU_DUVARLARI) {
    const boy = d === 'arka' || d === 'on' ? o.w : o.d;
    const l = t.ogeler[d].map((g, i) => ({ g, i, k: ogeKutusu(g, o) }));
    for (const { g, i, k } of l) {
      const tad = `${ad}, ${OLCU_TURLERI[g.tur].ad.toLocaleLowerCase('tr')} ${i + 1}`;
      if (g.x === null) { u.push({ tur: 'eksik', duvar: d, i, yazi: `${tad}: köşeden uzaklığı girilmedi.` }); continue; }
      if (boy && k.x + k.w > boy) u.push({ tur: 'hata', duvar: d, i, yazi: `${tad}: duvarın boyunu ${k.x + k.w - boy} mm aşıyor.` });
      if (o.h && k.y + k.h > o.h) u.push({ tur: 'hata', duvar: d, i, yazi: `${tad}: tavanı ${k.y + k.h - o.h} mm aşıyor.` });
    }
    const buyuk = l.filter(e => e.g.x !== null && !OLCU_TURLERI[e.g.tur].orta && e.g.tur !== 'kiris');
    for (let a = 0; a < buyuk.length; a++) for (let b = a + 1; b < buyuk.length; b++) {
      const p = buyuk[a].k, q = buyuk[b].k;
      if (p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h) u.push({ tur: 'hata', duvar: d, i: buyuk[b].i, yazi: `${ad}: ${OLCU_TURLERI[buyuk[a].g.tur].ad.toLocaleLowerCase('tr')} ile ${OLCU_TURLERI[buyuk[b].g.tur].ad.toLocaleLowerCase('tr')} üst üste biniyor.` });
    }
  }
  return u;
}

// Öğenin duvardaki kutusu (mm): { x, y, w, h, d }
export function ogeKutusu(g, oda) {
  const v = ogeVarsayilan(g.tur), al = k => (g[k] === null || g[k] === undefined ? v[k] : g[k]);
  const w = Math.max(10, al('w')), h = Math.max(10, al('h')), d = Math.max(5, al('d'));
  let x = g.x ?? 0, y = al('y');
  if (OLCU_TURLERI[g.tur].orta) x = Math.max(0, x - Math.round(w / 2));
  if (g.tur === 'kapi' || g.tur === 'kolon') y = 0;
  if (g.tur === 'kolon') return { x, y, w, h: oda.h || h, d };
  if (g.tur === 'kiris') return { x, y: Math.max(0, (oda.h || 2700) - h), w, h, d };
  return { x, y, w, h, d };
}

// Ölçülerden oda ve modüller: { oda, moduller }
export function olcudenOda(t) {
  const oda = odaOlcusu(t), moduller = [];
  for (const [d] of OLCU_DUVARLARI) for (const g of t.ogeler[d]) {
    if (g.x === null) continue;
    const k = ogeKutusu(g, oda), m = { ...yeniModul(g.tur), duvar: d, x: k.x, y: k.y, w: k.w, h: k.h, d: k.d };
    const boy = d === 'arka' || d === 'on' ? oda.w : oda.d;
    m.w = Math.min(m.w, boy); m.x = Math.max(0, Math.min(m.x, boy - m.w)); // taşan öğe duvarın içine alınır
    if (m.y + m.h > oda.h) m.h = Math.max(10, oda.h - m.y);
    moduller.push(m);
  }
  return { oda, moduller };
}

// Bir duvarın görünüşü (önden): duvar, öğeler ve ölçüler
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RENK = { pencere: '#7cb7e8', kapi: '#c49a6c', kolon: '#98a2b3', kiris: '#98a2b3', su_giris: '#2e90fa', gider: '#667085', dogalgaz: '#f79009', priz: '#12b76a' };
export function duvarSvg(t, duvar, secili = -1) {
  const o = odaOlcusu(t), boy = (duvar === 'arka' || duvar === 'on' ? o.w : o.d) || 3000, H = o.h || 2700;
  const W = 600, s = W / Math.max(boy, 1), Y = H * s, pad = 26;
  let g = `<rect x="0" y="0" width="${W}" height="${Y}" fill="#f4f1ea" stroke="#475467" stroke-width="1.5"/>`;
  t.ogeler[duvar].forEach((e, i) => {
    if (e.x === null) return;
    const k = ogeKutusu(e, o), x = k.x * s, y = Y - (k.y + k.h) * s, w = Math.max(3, k.w * s), h = Math.max(3, k.h * s);
    const orta = OLCU_TURLERI[e.tur].orta;
    g += orta ? `<circle cx="${x + w / 2}" cy="${y + h / 2}" r="${Math.max(5, w / 2)}" fill="${RENK[e.tur]}"${i === secili ? ' stroke="#d9480f" stroke-width="3"' : ''}/>`
      : `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${RENK[e.tur]}" fill-opacity=".75" stroke="${i === secili ? '#d9480f' : '#344054'}" stroke-width="${i === secili ? 3 : 1}"/>`;
    g += `<text x="${x + w / 2}" y="${orta ? y - 6 : y + h / 2 + 4}" text-anchor="middle" font-size="12" fill="#101828">${i + 1}</text>`;
  });
  g += `<text x="${W / 2}" y="${Y + 18}" text-anchor="middle" font-size="13" fill="#344054">${boy} mm</text><text x="-8" y="${Y / 2}" text-anchor="end" font-size="13" fill="#344054" dominant-baseline="middle">${H}</text>`;
  return `<svg class="yoDuvar" viewBox="${-48} ${-8} ${W + 56} ${Y + pad + 8}" role="img" aria-label="${kac(OLCU_DUVARLARI.find(x => x[0] === duvar)[1])} görünüşü">${g}</svg>`;
}

// Odanın üstten görünüşü: duvarlar, adları ve öğeler
export function planSvg(t) {
  const o = odaOlcusu(t), W = o.w || 4000, D = o.d || 3000, s = 520 / Math.max(W, D), w = W * s, d = D * s;
  let g = `<rect x="0" y="0" width="${w}" height="${d}" fill="#faf9f6" stroke="#344054" stroke-width="6"/>`;
  for (const k of t.girinti || []) { // L oda: odanın dışında kalan köşe
    const a = k.x * s, b = k.w * s, e = k.d * s, [x, y, rw, rh] = { arka: [a, 0, b, e], on: [a, d - e, b, e], sol: [0, a, e, b], sag: [w - e, a, e, b] }[k.duvar];
    g += `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="#98a2b3"/>`;
  }
  const yer = (duvar, k) => { // duvardaki öğenin plan dikdörtgeni
    const a = k.x * s, b = k.w * s, c = Math.max(4, Math.min(k.d, 600) * s);
    return { arka: [a, 0, b, c], on: [a, d - c, b, c], sol: [0, a, c, b], sag: [w - c, a, c, b] }[duvar];
  };
  for (const [duvar] of OLCU_DUVARLARI) for (const e of t.ogeler[duvar]) {
    if (e.x === null) continue;
    const k = ogeKutusu(e, o), [x, y, rw, rh] = yer(duvar, { ...k, d: ['pencere', 'kapi'].includes(e.tur) ? 60 : k.d });
    g += OLCU_TURLERI[e.tur].orta ? `<circle cx="${x + rw / 2}" cy="${y + rh / 2}" r="6" fill="${RENK[e.tur]}"/>` : `<rect x="${x}" y="${y}" width="${rw}" height="${rh}" fill="${RENK[e.tur]}" fill-opacity="${e.tur === 'kiris' ? .35 : .9}"/>`;
  }
  const yaz = (x, y, m, r = 0) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" fill="#344054"${r ? ` transform="rotate(${r} ${x} ${y})"` : ''}>${m}</text>`;
  g += yaz(w / 2, -10, `Arka ${o.w || '?'} mm`) + yaz(w / 2, d + 22, 'Ön') + yaz(-12, d / 2, `Sol ${o.d || '?'} mm`, -90) + yaz(w + 14, d / 2, 'Sağ', 90);
  return `<svg class="yoPlan" viewBox="-34 -30 ${w + 68} ${d + 64}" role="img" aria-label="Odanın üstten görünüşü">${g}</svg>`;
}
