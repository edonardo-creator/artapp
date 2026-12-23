// Otomatik mutfak önerisi: oda ölçüsü, su girişi, pencere ve kapıya göre üç ayrı hazır yerleşim. Yerleşimler sihirbazın kurallarıyla
// (sablon.js, planla.js) dört duvarın her biri için ve aynadan kurulur, denetimden geçirilir, puanı en iyi olanlar seçilir.
import { TANIM, yeniModul, projeAyarla, UST_HAT, TEZGAH_K } from './moduller.js';
import { mutfakOlustur, YERLESIMLER } from './sablon.js';
import { akilliPlanla, ustSirayiYenile, evyeyiYaklastir } from './planla.js';
import { bosAraliklar, uyarilar, kutu, duvarBoyu, yukseklikHizala, hizalamayiUygula, DUVARLAR } from './yerlesim.js';
import { cakismalariGider } from './duzelt.js';
import { denetle } from './denetim.js';
import { aynaOda } from './toplu.js';
import { teklifVerisi } from './teklif.js';
import { planSvg, gorunusSvg } from './teknik.js';
import { tl } from './maliyet.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const D4 = ['arka', 'sol', 'sag', 'on'], DON = { arka: 'sag', sag: 'on', on: 'sol', sol: 'arka' };
const OCAK = /^alt_(ocak|firin|solo)$/, BOY = m => TANIM[m.tip].sinif === 'boy', yakin = (a, b) => Math.abs(a - b) < 2;
export const sabitMi = m => ['yapi', 'tesisat'].includes(TANIM[m.tip]?.sinif);

// Odayı bir çeyrek döndürür: arka duvar sağ duvar olur. Dolabın kendi sağı solu değişmez.
export function dondur({ oda, moduller, egim = null, asmaTavan = 0 }) {
  const { w: W, d: D } = oda;
  return { oda: { ...oda, w: D, d: W }, asmaTavan, egim: egim?.duvar ? { ...egim, duvar: DON[egim.duvar] } : egim, moduller: moduller.map(m => {
    if (m.duvar === 'ada') { const k = kutu(m, oda); return { ...m, x: D - k.z1, z: k.x0, rot: ((m.rot || 0) + 3) % 4 }; }
    return { ...m, duvar: DON[m.duvar], x: m.duvar === 'sag' || m.duvar === 'sol' ? D - m.x - m.w : m.x };
  }) };
}
const veri = (p, moduller) => ({ oda: { ...p.oda }, moduller: moduller.map(m => ({ ...m })), egim: p.ayar?.egim || null, asmaTavan: p.ayar?.asmaTavan || 0 });
const proje = (p, v) => ({ ...p, odalar: undefined, bakislar: [], oda: v.oda, moduller: v.moduller, ayar: { ...p.ayar, egim: v.egim, asmaTavan: v.asmaTavan } });

const orta = (m, oda) => { const k = kutu(m, oda); return [(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2]; };
export function suUzakligi(p) {
  const su = p.moduller.filter(m => m.tip === 'su_giris'), evye = p.moduller.find(m => m.tip === 'alt_evye');
  if (!su.length || !evye) return null;
  const e = orta(evye, p.oda); return Math.round(Math.min(...su.map(s => { const o = orta(s, p.oda); return Math.abs(o[0] - e[0]) + Math.abs(o[1] - e[1]); })));
}
export const tezgahBoyu = p => p.moduller.reduce((t, m) => t + (TANIM[m.tip].tezgah && m.y < 300 ? m.w : 0), 0);

// Yerleşimin puanı (küçük olan iyi): eksik cihaz, çakışma, denetim uyarısı, suya uzaklık
export function kusur(p) {
  const var_ = r => p.moduller.some(m => r.test(m.tip)), sabit = new Set(p.moduller.filter(sabitMi).map(m => m.id));
  let k = (var_(/^alt_evye$/) ? 0 : 6000) + (var_(OCAK) ? 0 : 6000) + (var_(/^buzdolabi$/) ? 0 : 2500) + (var_(/^alt_bulasik$/) ? 0 : 700);
  k += uyarilar(p).filter(u => !sabit.has(u.id)).length * 3000 + denetle(p).maddeler.filter(m => m.tur === 'uyari').length * 650;
  const su = suUzakligi(p); if (su != null) k += Math.max(0, su - 500) * 0.9;
  const evye = p.moduller.find(m => m.tip === 'alt_evye');
  if (evye && p.moduller.some(m => m.tip === 'pencere') && !p.moduller.some(m => m.tip === 'pencere' && m.duvar === evye.duvar && m.x < evye.x + evye.w && m.x + m.w > evye.x)) k += 350;
  // yerdeki dolaplar bitişik durmalı: her kopuk öbek, hele tek başına kalan dolap, kusurdur
  const l = p.moduller.filter(m => ['alt', 'boy'].includes(TANIM[m.tip].sinif) && m.y < 300 && m.duvar !== 'ada').map(m => kutu(m, p.oda)), kalan = new Set(l); let obek = 0;
  while (kalan.size) { const [ilk] = kalan, g = [ilk]; kalan.delete(ilk); for (const a of g) for (const b of [...kalan]) if (a.x0 - 45 < b.x1 && a.x1 + 45 > b.x0 && a.z0 - 45 < b.z1 && a.z1 + 45 > b.z0) { kalan.delete(b); g.push(b); } obek++; if (g.length < 2) k += 900; }
  k += Math.max(0, obek - 1) * 500 + Math.max(0, dolapDuvar(p).length - 3) * 900;
  return k;
}

const hizala = q => { hizalamayiUygula(q, yukseklikHizala(q, yeniModul, Math.min(UST_HAT, q.oda.h))); };
// dar: ekonomik mutfak için duvarların yalnız bu kadarı kullanılır
function kur(p, sabit, tip, tur, ayna, dar = null) {
  let v = veri(p, sabit);
  if (ayna) v = aynaOda(v);
  for (let i = 0; i < tur; i++) v = dondur(v);
  const q = proje(p, v), sabitler = q.moduller, oda = q.oda;
  q.moduller = [];
  if (dar) q.oda = { ...oda, w: Math.min(oda.w, dar[0]), d: Math.min(oda.d, dar[1]) };
  const notlar = mutfakOlustur({ tip }, q); // dar odada kendisi daha küçük düzene geçer
  q.oda = oda; q.moduller.push(...sabitler);
  notlar.push(...akilliPlanla(q));
  evyeyiYaklastir(q);
  // geri çevir: önce kalan çeyrek dönüşler, sonra ayna
  let g = { oda: q.oda, moduller: q.moduller, egim: q.ayar.egim, asmaTavan: q.ayar.asmaTavan };
  for (let i = tur; i % 4; i++) g = dondur(g);
  if (ayna) g = aynaOda(g, p.ayar?.kulpYer);
  // ölçülen öğeler çizimdeki hâliyle kalır
  return { p: proje(p, { ...veri(p, []), moduller: [...sabit.map(m => ({ ...m })), ...g.moduller.filter(m => !sabitMi(m))] }), tip, notlar };
}
const SADE_ALT = m => m.tip === 'alt_kapak' || m.tip === 'alt_cekmece';
const degistirTip = (m, tip) => { const y = yeniModul(tip); return { ...y, id: m.id, duvar: m.duvar, x: m.x, y: m.y, w: m.w, h: m.h, d: m.d, ...(m.z != null ? { z: m.z } : {}), kulp: m.kulp, ...(tip === 'alt_kapak' ? { kapak: m.w >= 700 ? 2 : 1, mentese: m.mentese || 'sol' } : {}) }; };

function cekmeceli(q) { q.moduller = q.moduller.map(m => m.tip === 'alt_kapak' && m.w >= 400 ? degistirTip(m, 'alt_cekmece') : m); }
function ekonomik(q) { // tek çekmeceli dolap ocağın en yakınında kalır
  const o = q.moduller.find(m => OCAK.test(m.tip)), uz = m => o && o.duvar === m.duvar ? Math.abs(m.x - o.x) : 9999 + m.x;
  const l = q.moduller.filter(SADE_ALT).filter(m => m.w >= 350).sort((a, b) => uz(a) - uz(b)), kalan = l[0]?.id;
  q.moduller = q.moduller.map(m => m.id === kalan ? (m.tip === 'alt_cekmece' ? m : degistirTip(m, 'alt_cekmece')) : m.tip === 'alt_cekmece' ? degistirTip(m, 'alt_kapak') : m);
}
// Buzdolabı ve fırın kulesinin yanına kiler: önce yanındaki boş duvara, yer yoksa bitişik alt dolabın yerine
function boyDolapli(q, en = 2) {
  let eklenen = 0;
  for (let tur = 0; tur < en; tur++) {
    const once = kusur(q), adaylar = [];
    for (const b of q.moduller.filter(m => BOY(m) && m.duvar !== 'ada')) {
      const kiler = (x, w) => ({ ...yeniModul('boy_kiler'), duvar: b.duvar, x, w, kapak: w >= 700 ? 2 : 1, kulp: b.kulp || q.ayar?.kulp || 'cubuk' });
      for (const [a0, a1] of bosAraliklar(b.duvar, q, yeniModul('boy_kiler'))) {
        const L = Math.floor(a1) - Math.ceil(a0); if (L < 350) continue;
        const w = L < 700 ? L : 600;
        if (yakin(Math.ceil(a0), b.x + b.w)) adaylar.push({ ekle: kiler(b.x + b.w, w), cikar: [] });
        else if (yakin(Math.floor(a1), b.x)) adaylar.push({ ekle: kiler(b.x - w, w), cikar: [] });
      }
      for (const m of q.moduller.filter(m => SADE_ALT(m) && m.duvar === b.duvar && m.w >= 350 && m.w <= 900 && (yakin(m.x + m.w, b.x) || yakin(m.x, b.x + b.w)))) adaylar.push({ ekle: kiler(m.x, m.w), cikar: [m.id], tezgah: m.w });
    }
    // sıranın açık ucundaki sade dolap da kilere dönebilir
    const yer = q.moduller.filter(m => m.duvar !== 'ada' && m.y < 300 && ['alt', 'boy'].includes(TANIM[m.tip].sinif));
    for (const m of yer.filter(m => SADE_ALT(m) && m.w >= 350 && m.w <= 900)) {
      const kom = yer.filter(o => o !== m && o.duvar === m.duvar && (yakin(o.x + o.w, m.x) || yakin(m.x + m.w, o.x))).length;
      if (kom === 1 && !adaylar.some(a => a.cikar.includes(m.id))) adaylar.push({ ekle: { ...yeniModul('boy_kiler'), duvar: m.duvar, x: m.x, w: m.w, kapak: m.w >= 700 ? 2 : 1, kulp: m.kulp || 'cubuk' }, cikar: [m.id], tezgah: m.w });
    }
    let iyi = null;
    for (const a of adaylar) {
      const n = { ...q, moduller: q.moduller.filter(m => !a.cikar.includes(m.id) && !(m.duvar === a.ekle.duvar && TANIM[m.tip].sinif === 'ust' && m.x < a.ekle.x + a.ekle.w - 1 && m.x + m.w > a.ekle.x + 1)).map(m => ({ ...m })).concat({ ...a.ekle }) };
      const giden = q.moduller.length - n.moduller.length + 1 - a.cikar.length;
      if (giden) ustSirayiYenile(n, a.ekle.duvar);
      hizala(n); cakismalariGider(n, new Set([a.ekle.id]));
      if (!n.moduller.some(m => m.id === a.ekle.id && m.w >= 350) || tezgahBoyu(n) < 1800) continue;
      const k = kusur(n) + (a.tezgah || 0) * 0.3; if (k <= once + 300 && (!iyi || k < iyi.k)) iyi = { k, n };
    }
    if (!iyi) break;
    q.moduller = iyi.n.moduller; eklenen++;
  }
  return eklenen;
}

export const ONERILER = {
  cekmeceli: { ad: 'Çok çekmeceli', not: 'Alt dolaplar çekmecedir; tencere ve erzak eğilmeden alınır.' },
  ekonomik: { ad: 'Ekonomik', not: 'Kısa hat, kapaklı dolaplar ve tek çekmeceli dolap; parça ve hırdavat azdır.' },
  boy: { ad: 'Boy dolaplı', not: 'Buzdolabı ve fırının yanına tavana yakın kiler konur; depolama en çoktur.' },
};
const agirlik = p => p.moduller.reduce((t, m) => t + (sabitMi(m) ? 0 : m.w * (BOY(m) ? 2.2 : m.tip === 'alt_lkose' ? 1.8 : 1)), 0);

// p: odası ve sabit öğeleri (kapı, pencere, tesisat) olan proje; içindeki dolaplar sayılmaz. Dönen: [{ tur, ad, not, tip, p, … }]
export function oneriler(p) {
  projeAyarla(p.ayar);
  const sabit = p.moduller.filter(sabitMi), adaylar = [], dar = [];
  for (const tip of ['duz', 'l', 'u', 'paralel']) for (let tur = 0; tur < 4; tur++) for (const ayna of [false, true]) {
    const y = kur(p, sabit, tip, tur, ayna); adaylar.push({ ...y, k: kusur(y.p) });
    if (tip === 'duz' || tip === 'l') { const e = kur(p, sabit, tip, tur, ayna, [tip === 'duz' ? 4200 : 3500, 2700]); dar.push({ ...e, k: kusur(e.p) }); }
  }
  const out = [], sec = (l, puan, isle, tur) => {
    const sirali = l.map(y => ({ ...y, s: y.k + puan(y) })).sort((a, b) => a.s - b.s).slice(0, 8);
    let iyi = null;
    for (const y of sirali) { const q = { ...y.p, moduller: y.p.moduller.map(m => ({ ...m })) }, ek = isle(q) || 0, s = kusur(q) + puan({ p: q, tip: y.tip }) - ek * 500; if (!iyi || s < iyi.s) iyi = { s, q, y }; }
    out.push({ tur, ...ONERILER[tur], tip: iyi.y.tip, notlar: iyi.y.notlar, p: iyi.q });
  };
  sec(dar, y => agirlik(y.p) * 0.25, ekonomik, 'ekonomik');
  const ayni = (tur, y, ceza) => sekil(out.find(o => o.tur === tur).p) === sekil(y.p) ? ceza : 0; // üç öneri birbirinden ayrı görünsün
  sec(adaylar, y => -Math.min(5000, tezgahBoyu(y.p)) * 0.35 + ayni('ekonomik', y, 900) - Math.min(6, y.p.moduller.filter(m => SADE_ALT(m) && m.w >= 400).length) * 250, cekmeceli, 'cekmeceli');
  sec(adaylar, y => -Math.min(4000, tezgahBoyu(y.p)) * 0.15 + ayni('cekmeceli', y, 700) + (y.p.moduller.some(m => BOY(m) && m.tip !== 'buzdolabi') ? 0 : 1200), boyDolapli, 'boy');
  const c = out.find(o => o.tur === 'cekmeceli'), b = out.find(o => o.tur === 'boy');
  if (!c.p.moduller.some(m => m.tip === 'alt_cekmece' || m.tip === 'alt_ocak')) Object.assign(c, { ad: 'Geniş tezgahlı', not: 'Bu odada çekmeceli dolaba uygun genişlik kalmadı; en uzun tezgahı veren yerleşim.' });
  if (!b.p.moduller.some(m => BOY(m) && m.tip !== 'buzdolabi')) Object.assign(b, { ad: 'Karma', not: 'Bu odada boy dolaba yer kalmadı; kapaklı ve çekmeceli dolaplar birlikte kullanıldı.' });
  projeAyarla(p.ayar);
  return Object.keys(ONERILER).map(t => out.find(o => o.tur === t));
}

// Şekil duvarlardan okunur: dar odada sihirbaz seçileni küçültmüş olabilir
const dolapDuvar = p => D4.filter(d => p.moduller.some(m => m.duvar === d && !sabitMi(m)));
function sekil(p) { const l = dolapDuvar(p); return l.length === 1 ? 'duz' : l.length > 2 ? 'u' : ['arka,on', 'sol,sag'].includes(l.join()) ? 'paralel' : 'l'; }

export function oneriOzeti(o, fiyat = {}) {
  const say = r => o.p.moduller.filter(m => r(m)).length, T = teklifVerisi(o.p, fiyat), su = suUzakligi(o.p), D = denetle(o.p).maddeler.filter(m => m.tur === 'uyari'), sabit = new Set(o.p.moduller.filter(sabitMi).map(m => m.id));
  projeAyarla(o.p.ayar);
  const duvarlar = dolapDuvar(o.p);
  const boy = o.p.moduller.filter(m => BOY(m) && m.tip !== 'buzdolabi').length;
  return { toplam: T.genelToplam, fiyatsiz: T.fiyatsiz, duvarlar, uyarilar: [...new Set([...uyarilar(o.p).filter(u => !sabit.has(u.id)).map(u => `Bir dolap ${u.mesaj}.`), ...D.map(m => m.mesaj)])], satir: {
    'Şekil': YERLESIMLER[sekil(o.p)].replace(/ \(.*/, ''), 'Duvarlar': duvarlar.map(d => DUVARLAR[d]).join(', '), 'Dolap ve cihaz': String(say(m => !sabitMi(m) && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif))),
    'Çekmeceli dolap': String(say(m => m.tip === 'alt_cekmece' || m.tip === 'alt_ocak')), 'Boy dolap': String(boy), 'Alt dolap hattı': (tezgahBoyu(o.p) / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' m',
    ...(su != null ? { 'Evye – su girişi': su < 300 ? 'Yanında' : `${(su / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} m` } : {}) } };
}

const sinirla = (m, boy) => { m.w = Math.min(m.w, boy); m.x = Math.max(0, Math.min(Math.round(m.x), boy - m.w)); return m; };
// Sayfadaki girişlerden oda: çizimde olmayan su, pencere ve kapı buradan eklenir
export function oneriOdasi(p, g = {}) {
  const say = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.round(Math.min(cok, Math.max(az, n))) : yok; };
  const oda = { ...p.oda, w: say(g.w, 1200, 15000, p.oda.w), d: say(g.d, 1200, 15000, p.oda.d), h: say(g.h, 2000, 6000, p.oda.h) };
  const sabit = p.moduller.filter(m => sabitMi(m) && (m.duvar === 'ada' || (m.x >= 0 && m.x + m.w <= duvarBoyu(m.duvar, oda))) && m.y + Math.min(m.h, oda.h) <= oda.h).map(m => ({ ...m }));
  const ekle = (tip, d, ek) => { if (D4.includes(d) && !sabit.some(m => m.tip === tip)) sabit.push(sinirla({ ...yeniModul(tip), duvar: d, ...ek }, duvarBoyu(d, oda))); };
  const penY = Math.min(say(g.penY, 0, 2000, 1000), oda.h - 400);
  ekle('pencere', g.pen, { x: say(g.penX, 0, 15000, 1000), w: say(g.penW, 300, 6000, 1200), y: penY, h: Math.min(1200, oda.h - 200 - penY) });
  ekle('kapi', g.kapi, { x: say(g.kapiX, 0, 15000, 0), h: Math.min(2100, oda.h) });
  ekle('su_giris', g.su, { x: say(g.suX, 0, 15000, 1000) - 80 });
  return { ...p, oda, moduller: sabit };
}

export function oneriSayfa(p, g, liste, fiyat = {}, firma = {}) {
  const v = tip => p.moduller.filter(m => m.tip === tip).length, b = p.bilgi || {};
  const yer = (tip, ad, k, alanlar) => { const n = v(tip); return n ? `<p class="onSabit"><b>${ad}:</b> çizimde ${n} tane var, yeri korunur.</p>`
    : `<div class="onYer"><label class="alan"><span>${ad}</span><select data-on="${k}"><option value="">Belirtme</option>${D4.map(d => `<option value="${d}"${g[k] === d ? ' selected' : ''}>${DUVARLAR[d]}</option>`).join('')}</select></label>${g[k] ? alanlar.map(([a, y, yok]) => `<label class="alan"><span>${y}</span><input type="number" min="0" step="10" data-on="${a}" value="${kac(g[a] ?? yok)}"><small>mm</small></label>`).join('') : ''}</div>`; };
  const olcu = (a, y) => `<label class="alan"><span>${y}</span><input type="number" step="10" data-on="${a}" value="${kac(g[a] ?? p.oda[a])}"><small>mm</small></label>`;
  const dolapVar = p.moduller.some(m => !sabitMi(m));
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Oda<small>Bu bölüm baskıya çıkmaz.</small></h1></header><div class="kagitAyar">${olcu('w', 'Arka duvar')}${olcu('d', 'Yan duvar')}${olcu('h', 'Tavan')}</div>
    <div class="kagitAyar onYerler">${yer('su_giris', 'Su girişi', 'su', [['suX', 'Duvarın başından', 1000]])}${yer('pencere', 'Pencere', 'pen', [['penX', 'Başlangıç', 1000], ['penW', 'Genişlik', 1200], ['penY', 'Denizlik', 1000]])}${yer('kapi', 'Kapı', 'kapi', [['kapiX', 'Başlangıç', 0]])}</div>
    <p class="aciklama">Arka ve ön duvarda ölçü sol duvardan, yan duvarlarda arka duvardan başlar. Yazdıkça üç öneri yenilenir. Birini açana kadar çiziminiz değişmez.</p></section>`;
  const kart = (o, i) => { const z = oneriOzeti(o, fiyat); return `<article class="skKart onKart"><h2>${kac(o.ad)}</h2><p>${kac(o.not)}</p><div class="onPlan">${planSvg(o.p)}</div>${z.duvarlar.map(d => `<figure><figcaption>${DUVARLAR[d]}</figcaption>${gorunusSvg(o.p, d)}</figure>`).join('')}
    <dl>${Object.entries(z.satir).map(([k, y]) => `<div><dt>${k}</dt><dd>${kac(y)}</dd></div>`).join('')}</dl>${z.uyarilar.length ? `<ul class="onUyari">${z.uyarilar.slice(0, 4).map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : '<p class="onIyi">Denetimde uyarı yok.</p>'}
    <div class="skFiyat"><small>Genel toplam (KDV dahil)</small><b>${z.toplam > 0 ? tl(z.toplam) : 'Fiyat girilmemiş'}</b>${z.toplam > 0 && z.fiyatsiz ? '<small class="yazdirma">Bazı kalemlerin satış fiyatı eksik.</small>' : ''}</div>
    <div class="skDugme yazdirma"><button type="button" class="ana" data-on-ac="${i}">Bunu aç</button><button type="button" data-on-sakla="${i}">Teklif seçeneği yap</button></div></article>`; };
  return giris + `<section class="sayfa maliyet skSayfa"><header><h1>Mutfak önerileri<small>${b.musteri ? 'Sayın ' + kac(b.musteri) : kac(p.ad || '')}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    <div class="skIzgara" style="--sk:3;--skb:3">${liste.map(kart).join('')}</div><p class="aciklama">Fiyatlar Teklif dosyasındaki satış fiyatlarınızla hesaplanır; renk, kapak ve tezgah açık çizimin seçimidir. Öneri başlangıçtır: açtıktan sonra her dolabı değiştirebilirsiniz.${dolapVar ? '<span class="yazdirma"> Açtığınız öneri ekrandaki dolapların yerine geçer; “Geri al” ile dönersiniz.</span>' : ''}</p></section>`;
}
