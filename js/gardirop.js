// Eşyaya göre gardırop önerisi: kişi sayısından (ya da elle yazılan sayılardan) askı, raf, çekmece ve ayakkabı ihtiyacı çıkarılır, duvardaki
// yere üç gardırop (kapaklı, sürgülü, açık) kurulur. İç düzen denenerek seçilir: kapasite, kurulan dolabın gerçek gözlerinden (depo.js) okunur.
import { TANIM, yeniModul, projeAyarla, surguUyarla, BAZA, parcalar } from './moduller.js';
import { bosAraliklar, uyarilar, duvarBoyu, kutu, kesisir, acikliklar, xEksenli, DUVARLAR, DUVAR_LISTE } from './yerlesim.js';
import { dolapGozleri } from './depo.js';
import { denetle } from './denetim.js';
import { teklifVerisi } from './teklif.js';
import { sabitMi } from './oneri.js';
import { tl } from './maliyet.js';

export const ESYA = { // [adı, birimi, kişi başına orta miktar: kadın, erkek, çocuk] (genel kabul)
  uzun: ['Elbise, palto', 'uzun askı', [12, 4, 2]], kisa: ['Gömlek, ceket, pantolon', 'kısa askı', [35, 30, 20]], katli: ['Kazak, tişört', 'katlı', [40, 35, 35]],
  cekmece: ['İç giyim', 'çekmece', [3, 2, 2]], ayakkabi: ['Ayakkabı', 'çift', [12, 6, 5]], yorgan: ['Yorgan, bavul', 'parça', [2, 1, 1]],
};
export const MIKTAR = { az: ['Az', 0.65], orta: ['Orta', 1], cok: ['Çok', 1.4] };
const KISI = { kadin: ['Kadın', 1], erkek: ['Erkek', 1], cocuk: ['Çocuk', 0] };
const ASKI_PAY = { uzun: 50, kisa: 35 }, UZUN_ASKI = 1350, AGIRLIK = { uzun: 1, kisa: 1.3, katli: 1, cekmece: 1, ayakkabi: 0.7, yorgan: 0.6 };
export const EN_AZ = 450, EN_COK = 1000, SURGU_AZ = 1400, SURGU_COK = 2800;
const sinir = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.round(Math.min(cok, Math.max(az, n))) : yok; };

// Sayfadaki girişler ve boş bırakılanların değeri: en geniş boş duvar parçası, tavana sığan yükseklik
export function gardiropAyari(p) {
  const g = p.ayar?.gardirop && typeof p.ayar.gardirop === 'object' ? p.ayar.gardirop : {}, { oda } = p, tavan = Math.max(1800, oda.h - (Number(p.ayar?.asmaTavan) || 0)), h = sinir(g.h, 1800, Math.min(2780, tavan), Math.min(2400, tavan));
  const dolap = p.moduller.some(m => /^gar_/.test(m.tip)), q = { ...p, moduller: p.moduller.filter(m => !gardMi(m)) }; // eldeki gardırobun yeri boş sayılır: öneri onun yerine de kurulur
  const kapilar = acikliklar(p).filter(o => o.kapi).map(o => o.k);
  const bos = d => kapisiz(d, bosAraliklar(d, q, { ...yeniModul('gar_aski'), h }), kapilar, oda, h).map(([a, b]) => ({ d, a: Math.ceil(a), en: Math.floor(b) - Math.ceil(a) })).sort((x, y) => y.en - x.en);
  let yer = null;
  if (DUVAR_LISTE.includes(g.duvar)) yer = bos(g.duvar)[0] || { d: g.duvar, a: 0, en: 0 };
  else { const on = dolap ? p.moduller.find(m => /^gar_/.test(m.tip) && m.duvar !== 'ada')?.duvar : null; yer = (on && bos(on)[0]) || DUVAR_LISTE.flatMap(d => bos(d).slice(0, 1)).sort((x, y) => Math.min(y.en, 4000) - Math.min(x.en, 4000))[0] || { d: 'arka', a: 0, en: 0 }; }
  const boy = duvarBoyu(yer.d, oda), bas = sinir(g.bas, 0, boy, yer.a), en = Math.min(sinir(g.en, 0, 12000, Math.min(bas === yer.a ? yer.en : boy - bas, 6000)), boy - bas);
  const kisi = Object.fromEntries(Object.entries(KISI).map(([k, [, v]]) => [k, sinir(g[k], 0, 8, v)])), miktar = MIKTAR[g.miktar] ? g.miktar : 'orta';
  const hesap = Object.fromEntries(Object.entries(ESYA).map(([k, [, , n]]) => [k, Math.ceil((n[0] * kisi.kadin + n[1] * kisi.erkek + n[2] * kisi.cocuk) * MIKTAR[miktar][1] - 1e-9)]));
  return { duvar: yer.d, bas, en, h, kisi, miktar, hesap, ihtiyac: Object.fromEntries(Object.keys(ESYA).map(k => [k, sinir(g[k], 0, 999, hesap[k])])), yazili: Object.fromEntries(Object.keys(ESYA).map(k => [k, g[k] !== '' && g[k] != null])) };
}
// Boş aralıklardan, oda kapısının açıldığı yere rastlayan bölümler çıkarılır
export function kapisiz(d, araliklar, kapilar, oda, h) {
  const s = kutu({ ...yeniModul('gar_surgu'), h, duvar: d, x: 0, w: duvarBoyu(d, oda) }, oda), [e0, e1] = xEksenli(d) ? ['x0', 'x1'] : ['z0', 'z1']; let l = araliklar;
  for (const k of kapilar.filter(k => kesisir(s, k))) l = l.flatMap(([a, b]) => k[e1] <= a || k[e0] >= b ? [[a, b]] : [[a, k[e0]], [k[e1], b]].filter(([x, y]) => y - x >= 1));
  return l;
}
const gardMi = m => /^gar_|^boy_gardirop$/.test(m.tip);

// Dolapların aldığı eşya. Uzun askının artanı kısa askı olarak kullanılır (karsila)
export function gardiropKapasite(moduller) {
  const v = { uzunMm: 0, kisaMm: 0, katli: 0, cekmece: 0, ayakkabi: 0, yorgan: 0 };
  for (const m of moduller) for (const g of dolapGozleri(m)) {
    if (g.tur === 'cekmece') v.cekmece++;
    else if (g.tur === 'aski') { if (g.h >= UZUN_ASKI) v.uzunMm += g.en; else if (g.h >= 750) v.kisaMm += g.en; }
    else if (g.h < 150) continue;
    else if (g.h <= 250 && g.y < 1100) v.ayakkabi += Math.floor(g.en / 230);
    else if (g.h >= 270 && g.y >= 1700) v.yorgan += Math.floor(g.en / 420);
    else v.katli += Math.floor(g.en / 290) * Math.min(10, Math.floor(g.h / 32));
  }
  return v;
}
export function karsila(ihtiyac, v) {
  const uzun = Math.floor(v.uzunMm / ASKI_PAY.uzun), artan = Math.max(0, v.uzunMm - ihtiyac.uzun * ASKI_PAY.uzun);
  const al = { ...v, uzun, kisa: Math.floor((v.kisaMm + artan) / ASKI_PAY.kisa) };
  return Object.keys(ESYA).map(k => ({ k, ihtiyac: ihtiyac[k], var: al[k], yeter: al[k] >= Math.floor(ihtiyac[k] * 0.9), eksik: Math.max(0, ihtiyac[k] - al[k]) })); // sayılar yaklaşıktır: onda bire kadar eksik yeter sayılır
}
const ceza = l => l.reduce((t, s) => t + (s.ihtiyac ? AGIRLIK[s.k] * (s.eksik / s.ihtiyac) ** 2 : 0) - Math.min(1, s.ihtiyac ? (s.var - s.ihtiyac) / s.ihtiyac : 0) * 0.02, 0);

// Bir sütunun iç düzeni, alttan üste. H: bazanın üstünden dolabın tepesine
const UST_RAF = 360, CIFT_AZ = 1954; // CIFT_AZ: üst üste iki gömlek askısı (net 950) ve üç tabla
export const SUTUNLAR = {
  uzun: H => { const alt = H - UST_RAF - 1480; return [...(alt >= 190 ? [{ tur: 'acik', h: Math.min(alt, 480), ...(alt >= 370 ? { raf: 1 } : null) }] : []), { tur: 'acik', aski: true }, { tur: 'acik', h: UST_RAF }]; },
  cift: H => [{ tur: 'acik', aski: true }, { tur: 'acik', aski: true }, ...(H - 2000 >= 300 ? [{ tur: 'acik', h: Math.min(H - 2000, 500) }] : [])],
  cekmece: H => { const n = Math.min(4, Math.max(1, Math.floor((H - UST_RAF - 980) / 200))); // üstünde gömleklik askı boyu kalır
    return [{ tur: 'acik', don: 'cekmece', donAdet: n, h: n * 200 - (n > 3 ? 20 : 0) }, { tur: 'acik', aski: true }, { tur: 'acik', h: UST_RAF }]; },
  cekraf: H => [{ tur: 'acik', don: 'cekmece', donAdet: 3, h: 600 }, { tur: 'acik', raf: Math.max(1, Math.round((H - 600 - UST_RAF) / 320) - 1) }, { tur: 'acik', h: UST_RAF }],
  raf: H => [{ tur: 'acik', raf: Math.max(1, Math.round((H - UST_RAF) / 320) - 1) }, { tur: 'acik', h: UST_RAF }],
  ayak: H => [{ tur: 'acik', raf: 3, h: 780 }, { tur: 'acik', raf: Math.max(1, Math.round((H - 780 - UST_RAF) / 320) - 1) }, { tur: 'acik', h: UST_RAF }],
};
const TIP = { uzun: 'gar_aski', cift: 'gar_cift', cekmece: 'gar_cekmece', cekraf: 'gar_cekmece', raf: 'gar_raf', ayak: 'gar_raf' }, SIRA = ['uzun', 'cift', 'cekmece', 'cekraf', 'ayak', 'raf'];
const kopya = o => JSON.parse(JSON.stringify(o));
export const acikDuzen = (k, h) => acikMi(SUTUNLAR[k](h - BAZA)); // giyinme odası sihirbazı da bunu kullanır
const acikMi = l => l.map(s => s.don === 'cekmece' ? { tur: 'cekmece', adet: s.donAdet, h: s.h } : s); // açık ünitede çekmecenin kendi önü vardır

export const GARDIROP = {
  kapakli: { ad: 'Kapaklı', not: 'Menteşeli kapaklar tam açılır; dolabın içi bir bakışta görünür. Önünde kapak payı ister.', az: EN_AZ },
  surgulu: { ad: 'Sürgülü', not: 'Kapak öne açılmaz; yatakla arası dar odaya uygundur. Raylar derinlikten 80 mm alır.', az: SURGU_AZ },
  acik: { ad: 'Açık (giyinme odası)', not: 'Kapaksızdır; ayrı giyinme odası ya da niş içindir. En az levha ve hırdavat bundadır.', az: EN_AZ },
};
// Yan yana gövdeler: [{ w, n (sütun) }]
function govdeler(tur, L) {
  if (tur === 'surgulu') { const n = Math.ceil(L / SURGU_COK), w = Math.round(L / n / 10) * 10; return Array.from({ length: n }, (_, i) => { const e = i === n - 1 ? L - w * (n - 1) : w; return { w: e, n: e > 2000 ? 3 : 2 }; }); }
  const n = Math.max(1, Math.ceil(L / EN_COK), Math.min(Math.round(L / 880), Math.floor(L / EN_AZ))), w = Math.round(L / n / 10) * 10;
  return Array.from({ length: n }, (_, i) => ({ w: i === n - 1 ? L - w * (n - 1) : w, n: 1 }));
}
function kur(tur, G, sutun, A, kulp) {
  const out = []; let x = A.bas, s = 0;
  for (const [i, g] of G.entries()) {
    const t = sutun.slice(s, s += g.n), H = A.h - BAZA, ek = { duvar: A.duvar, x, w: g.w, h: A.h, kulp };
    if (tur === 'surgulu') out.push(surguUyarla({ ...yeniModul(g.n === 3 ? 'gar_surgu3' : 'gar_surgu'), ...ek, d: 650, satirlar: [{ tur: 'acik', sutunlar: t.map(k => ({ tur: 'acik', satirlar: SUTUNLAR[k](H) })) }] }));
    else if (tur === 'acik') out.push({ ...yeniModul('gar_acik'), ...ek, d: 550, satirlar: acikMi(SUTUNLAR[t[0]](H)) });
    else out.push({ ...yeniModul(TIP[t[0]]), ...ek, d: 600, satirlar: SUTUNLAR[t[0]](H), onYuz: g.w < 550 ? 'kapak1' : 'kapak2', mentese: i % 2 ? 'sag' : 'sol' });
    x += g.w;
  }
  return out;
}
// Çekmeceli ve raflı sütunlar ortada, askılar uçlarda durur
const dizilis = l => { const s = [...l].sort((a, b) => SIRA.indexOf(a) - SIRA.indexOf(b)), sol = [], sag = []; s.forEach((k, i) => (i % 2 ? sag.unshift(k) : sol.push(k))); return [...sol, ...sag]; };
// Sürgülü dolapta çekmece yalnız kapağın tam açtığı yere konur: iki sütunluda ilk sütun; üç sütunluda ya orta ya iki uç
const cekmeli = k => k === 'cekmece' || k === 'cekraf', cekYeri = G => G.reduce((t, g) => t + (g.n === 3 ? 2 : 1), 0);
function surguDizilis(l, G) {
  const c = l.filter(cekmeli), say = G.map(() => 0); let k = c.length;
  for (const tur of [1, 2]) G.forEach((g, i) => { if (k && (tur === 1 || g.n === 3)) { say[i]++; k--; } });
  const o = dizilis(l.filter(x => !cekmeli(x))), out = [];
  G.forEach((g, i) => { const yer = say[i] === 2 ? [0, 2] : say[i] ? [g.n === 3 ? 1 : 0] : []; for (let s = 0; s < g.n; s++) out.push(yer.includes(s) ? c.shift() : o.shift()); });
  return out;
}
function* secimler(n, tur = Object.keys(SUTUNLAR), bas = 0) { if (!n) { yield []; return; } for (let i = bas; i < tur.length; i++) for (const r of secimler(n - 1, tur, i)) yield [tur[i], ...r]; }

// İç düzeni ihtiyaca göre seçer. Sütunun kapasitesi bir kez, kendi genişliğinde kurulup okunur
function enIyi(tur, A, G, bellek) {
  const n = G.reduce((t, g) => t + g.n, 0), w = Math.round(A.en / n / 10) * 10;
  const kap = k => { const a = `${tur}|${k}|${w}`; if (!bellek.has(a)) bellek.set(a, gardiropKapasite(kur(tur === 'surgulu' ? 'kapakli' : tur, [{ w, n: 1 }], [k], { ...A, bas: 0 }, 'yok'))); return bellek.get(a); };
  let iyi = null;
  for (const l of secimler(n)) {
    if (tur === 'surgulu' && l.filter(cekmeli).length > cekYeri(G)) continue;
    if (A.h - BAZA < CIFT_AZ && l.includes('cift')) continue; // alçak dolapta iki askı üst üste sığmaz
    const t = { uzunMm: 0, kisaMm: 0, katli: 0, cekmece: 0, ayakkabi: 0, yorgan: 0 };
    for (const k of l) { const v = kap(k); for (const a in t) t[a] += v[a]; }
    const c = ceza(karsila(A.ihtiyac, t));
    if (!iyi || c < iyi.c - 1e-9) iyi = { c, l };
  }
  return tur === 'surgulu' ? surguDizilis(iyi.l, G) : dizilis(iyi.l);
}

// Dönen: { ayar, liste: [{ tur, ad, not, p, moduller, durum }], notlar }
export function gardiroplar(p) {
  projeAyarla(p.ayar);
  const A = gardiropAyari(p), kulp = p.ayar?.kulp || 'cubuk', liste = [], notlar = [], bellek = new Map();
  if (A.en < EN_AZ) return { ayar: A, liste, notlar: [`${DUVARLAR[A.duvar]} için yazılan yerde ${A.en} mm var; en dar gardırop ${EN_AZ} mm ister. Başka duvar seçin ya da genişliği değiştirin.`] };
  for (const [tur, B] of Object.entries(GARDIROP)) {
    if (A.en < B.az) { notlar.push(`${B.ad} gardırop en az ${B.az} mm ister; bu yer için önerilmedi.`); continue; }
    const G = govdeler(tur, A.en), M = kur(tur, G, enIyi(tur, A, G, bellek), A, kulp);
    const kalan = p.moduller.filter(m => sabitMi(m) || m.duvar !== A.duvar || !['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif) || m.x >= A.bas + A.en - 1 || m.x + m.w <= A.bas + 1);
    liste.push({ tur, ad: B.ad, not: B.not, moduller: M, p: { ...p, moduller: [...kalan, ...M].map(m => ({ ...m })) }, durum: karsila(A.ihtiyac, gardiropKapasite(M)) });
  }
  return { ayar: A, liste, notlar };
}
// İhtiyacın tamamı için yaklaşık duvar genişliği (kapaklı, 900 mm'lik gövdelerle); bulunamazsa 0
export function gerekenEn(p) {
  projeAyarla(p.ayar);
  const A = gardiropAyari(p), bellek = new Map();
  for (let n = 1; n <= 9; n++) { const B = { ...A, bas: 0, en: 900 * n }, G = Array.from({ length: n }, () => ({ w: 900, n: 1 })); if (karsila(A.ihtiyac, gardiropKapasite(kur('kapakli', G, enIyi('kapakli', B, G, bellek), B, 'yok'))).every(s => s.yeter)) return 900 * n; }
  return 0;
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Kapakları kaldırılmış önden görünüş, içinde eşyalar
const RENK = ['#7d8fa6', '#a6786a', '#8a9a7b', '#c2a36b', '#6f7f8c', '#b08a9a', '#d0c4b2'];
export function icSvg(moduller) {
  const x0 = Math.min(...moduller.map(m => m.x)), W = Math.max(...moduller.map(m => m.x + m.w)) - x0, H = Math.max(...moduller.map(m => m.y + m.h)), Y = y => Math.round(H - y), n1 = v => Math.round(v);
  let levha = '', esya = '', no = 0;
  const kutuS = (x, y, w, h, ek) => `<rect x="${n1(x)}" y="${Y(y + h)}" width="${n1(w)}" height="${n1(h)}" ${ek}/>`;
  for (const m of moduller) {
    const mx = m.x - x0;
    for (const q of parcalar(m)) if (q.mat === 'govde' && !q.sekil && [q.x, q.y, q.sx, q.sy].every(Number.isFinite) && (q.sx <= 40 || q.sy <= 40) && !/çekmece/i.test(q.ad)) levha += kutuS(mx + q.x, m.y + q.y, q.sx, q.sy, 'fill="#e9e2d6" stroke="#6b645a" stroke-width="3"');
    levha += kutuS(mx, m.y, m.w, BAZA, 'fill="#8b8f94"');
    for (const g of dolapGozleri(m)) {
      const a = mx + g.x, b = a + g.en;
      if (g.tur === 'cekmece') { esya += kutuS(a, g.y - 20, g.en, g.h + 40, 'fill="#f6f1e7" stroke="#6b645a" stroke-width="4"') + `<path d="M${n1((a + b) / 2 - 60)} ${Y(g.y + g.h / 2)}h120" stroke="#6b645a" stroke-width="10"/>`; continue; }
      if (g.tur === 'aski') {
        const t = Y(g.y + g.h - 75), uzun = g.h >= UZUN_ASKI; esya += `<path d="M${n1(a)} ${t}H${n1(b)}" stroke="#565c63" stroke-width="16"/>`;
        for (let x = a + 45, i = 0; x < b - 40; x += uzun ? 72 : 60, i++) { const r = RENK[(no++ * 5 + 1) % RENK.length], boy = Math.min(g.h - 150, uzun ? 1180 - (no % 3) * 90 : 760 - (no % 4) * 55); esya += `<path d="M${n1(x)} ${t}v35l-22 26v${n1(boy)}h44v-${n1(boy)}l-22-26" fill="${r}" stroke="#fff" stroke-width="4"/>`; }
        continue;
      }
      if (g.h < 150) continue;
      if (g.h <= 250 && g.y < 1100) { for (let i = 0, k = Math.floor(g.en / 230), s = g.en / k; i < k; i++) { const x = a + s * (i + 0.5), r = RENK[no++ % RENK.length]; for (const e of [-52, 8]) esya += `<path d="M${n1(x + e)} ${Y(g.y + 4)}v-70q22-22 44 0v70z" fill="${r}"/>`; } continue; }
      if (g.h >= 270 && g.y >= 1700) { for (let i = 0, k = Math.floor(g.en / 420), s = g.en / Math.max(1, k); i < k; i++) esya += `<rect x="${n1(a + s * i + 25)}" y="${Y(g.y + Math.min(230, g.h - 40))}" width="${n1(s - 50)}" height="${n1(Math.min(230, g.h - 40))}" rx="55" fill="${RENK[(no++ + 6) % RENK.length]}" opacity=".75"/>`; continue; }
      for (let i = 0, k = Math.floor(g.en / 290), s = g.en / Math.max(1, k); i < k; i++) for (let j = 0, l = Math.min(7, Math.floor(g.h / 40)); j < l; j++) esya += `<rect x="${n1(a + s * i + 22)}" y="${Y(g.y + 34 * (j + 1))}" width="${n1(s - 44)}" height="30" rx="12" fill="${RENK[no++ % RENK.length]}"/>`;
    }
  }
  return `<svg viewBox="-10 -10 ${n1(W + 20)} ${n1(H + 20)}" role="img" aria-label="Gardırobun kapaksız önden görünüşü">${levha}${esya}</svg>`;
}

const durumTablo = l => `<table class="gaDurum"><thead><tr><th>Eşya</th><th>Var olan</th><th>Alır</th></tr></thead><tbody>${l.filter(s => s.ihtiyac || s.var).map(s => `<tr${s.yeter ? '' : ' class="gaEksik"'}><td>${ESYA[s.k][0]} <small>${ESYA[s.k][1]}</small></td><td>${s.ihtiyac}</td><td>${!s.eksik ? '✓' : s.yeter ? '≈' : '✗'} ${s.var}</td></tr>`).join('')}</tbody></table>`;
export function gardiropSayfa(p, R, fiyat = {}, firma = {}) {
  const A = R.ayar, b = p.bilgi || {}, sec = (l, v) => l.map(([k, y]) => `<option value="${k}"${k === v ? ' selected' : ''}>${y}</option>`).join('');
  const sayi = (k, ad, v, birim, ek = '') => `<label class="alan"><span>${ad}</span><input type="number" min="0" inputmode="numeric" data-ga="${k}" value="${v}"${ek}>${birim ? `<small>${birim}</small>` : ''}</label>`;
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Kim kullanacak, nereye konacak<small>Bu bölüm baskıya çıkmaz.</small></h1></header>
    <div class="kagitAyar">${Object.entries(KISI).map(([k, [ad]]) => sayi(k, ad, A.kisi[k], 'kişi', ' max="8"')).join('')}<label class="alan"><span>Eşya miktarı</span><select data-ga="miktar">${sec(Object.entries(MIKTAR).map(([k, v]) => [k, v[0]]), A.miktar)}</select></label></div>
    <div class="kagitAyar"><label class="alan"><span>Duvar</span><select data-ga="duvar">${sec(DUVAR_LISTE.map(d => [d, DUVARLAR[d]]), A.duvar)}</select></label>${sayi('bas', 'Duvarın başından', A.bas, 'mm', ' step="10"')}${sayi('en', 'Genişlik', A.en, 'mm', ' step="10"')}${sayi('h', 'Yükseklik', A.h, 'mm', ' step="10"')}</div>
    <details class="gaElle"${Object.values(A.yazili).some(Boolean) ? ' open' : ''}><summary>Eşya sayılarını elle yaz</summary><div class="kagitAyar">${Object.entries(ESYA).map(([k, [ad, br]]) => sayi(k, ad, A.yazili[k] ? A.ihtiyac[k] : '', br, ` max="999" placeholder="${A.hesap[k]}"`)).join('')}</div></details>
    <p class="aciklama">Boş bıraktığınız sayı kişi sayısından hesaplanır. Yazdıkça öneriler yenilenir; birini açana kadar çiziminiz değişmez.</p></section>`;
  const sabit = new Set(p.moduller.map(m => m.id)), kart = (o, i) => {
    const T = teklifVerisi({ ...o.p, moduller: o.moduller, odalar: undefined }, fiyat), uy = [...uyarilar(o.p).filter(u => !sabit.has(u.id)).map(u => `Bir dolap ${u.mesaj}.`), ...denetle({ ...o.p, odalar: undefined }).maddeler.filter(m => m.tur === 'uyari' && o.moduller.some(x => m.id === x.id)).map(m => m.mesaj)];
    projeAyarla(p.ayar);
    return `<article class="skKart onKart gaKart"><h2>${kac(o.ad)}</h2><p>${kac(o.not)}</p><figure>${icSvg(o.moduller)}</figure>${durumTablo(o.durum)}<dl><div><dt>Dolap</dt><dd>${o.moduller.map(m => m.w).join(' + ')} mm</dd></div></dl>
      ${uy.length ? `<ul class="onUyari">${uy.filter((u, n) => uy.findIndex(x => x.replace(/\d+/g, '#') === u.replace(/\d+/g, '#')) === n).slice(0, 4).map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : ''}
      <div class="skFiyat"><small>Bu gardırop (KDV dahil)</small><b>${T.genelToplam > 0 ? tl(T.genelToplam) : 'Fiyat girilmemiş'}</b></div>
      <div class="skDugme yazdirma"><button type="button" class="ana" data-ga-ac="${i}">Bunu aç</button><button type="button" data-ga-sakla="${i}">Teklif seçeneği yap</button></div></article>`; };
  const elde = p.moduller.filter(gardMi), yeter = R.liste.some(o => o.durum.every(s => s.yeter)), ger = yeter || !R.liste.length ? 0 : gerekenEn(p);
  const notlar = [...R.notlar, ...(yeter || !R.liste.length ? [] : [ger ? `Bu yere eşyanın tamamı sığmıyor. Hepsi için yaklaşık ${(ger / 1000).toLocaleString('tr-TR')} m genişlik gerekir.` : 'Bu yere eşyanın tamamı sığmıyor; ikinci bir dolap düşünün.'])];
  return giris + `<section class="sayfa maliyet skSayfa"><header><h1>Gardırop önerileri<small>${b.musteri ? 'Sayın ' + kac(b.musteri) : kac(p.ad || '')}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    ${notlar.length ? `<ul class="onUyari">${notlar.map(n => `<li>${kac(n)}</li>`).join('')}</ul>` : ''}
    ${R.liste.length ? `<div class="skIzgara" style="--sk:${R.liste.length};--skb:${R.liste.length}">${R.liste.map(kart).join('')}</div>` : ''}
    ${elde.length ? `<h2 class="araBaslik">Çizimdeki gardırop</h2>${durumTablo(karsila(A.ihtiyac, gardiropKapasite(elde)))}` : ''}
    <p class="aciklama">Resimler kapaksız önden görünüştür. Askıda elbiseye 5, gömleğe 3,5 cm, bir çift ayakkabıya 23 cm yer sayılır; kişi başına eşya sayıları genel kabuldür. ≈ işaretli satırda yer sayıdan en çok onda bir azdır. Öneri başlangıçtır: açtıktan sonra bölmeleri tasarım tahtasında değiştirebilirsiniz.</p></section>`;
}
