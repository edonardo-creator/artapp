// Tezgah kesim planı ve tezgahçı çizimi: çizimdeki tezgahlar parça parça (uzunsa ek yeriyle) çıkarılır, evye ve ocak yerleri ölçülenir,
// parçalar plakaya dizilir. Tezgahın yeri 3B çizimdekiyle aynıdır (ortak.js tezgahlar). Kesim deliğinin kendisi cihazın şablonundandır.
import { gonyeNotlari } from './gonye.js';
import { T as LEVHA, TANIM, TEZGAH_K, parcalar, projeAyarla } from './moduller.js';
import { kutu, yerelKutu, yon } from './yerlesim.js';
import { tezgahlar, tezgahSupurgelikleri, adaEkleri } from './ortak.js';
import { odaGorunumleri } from './odalar.js';
import { yerlestir, levhaSvg } from './kesimplan.js';
import { tezgahAdi } from './tezgahkatalog.js';
import { olc } from './birim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const PLAKALAR = { // [ad, boy, en, testere, kenar] — alışılmış ölçüler; tedarikçininki yazılır
  jumbo: ['Büyük plaka 3200 × 1600', 3200, 1600, 5, 20], orta: ['Plaka 3050 × 1440', 3050, 1440, 5, 20], granit: ['Granit / mermer 2700 × 1700', 2700, 1700, 5, 30], postform: ['Hazır tezgah 4100 × 635', 4100, 635, 4, 0],
};
export const PLAKA_SINIR = { boy: [600, 4500], en: [300, 2200], testere: [0, 12], kenar: [0, 80] };
export function plakaAyari(p) {
  const k = p.ayar?.tezgahPlaka || {}, v = { boy: 3200, en: 1600, testere: 5, kenar: 20 }, a = {};
  for (const [ad, [az, cok]] of Object.entries(PLAKA_SINIR)) { const n = Number(k[ad]); a[ad] = k[ad] != null && k[ad] !== '' && Number.isFinite(n) ? Math.min(cok, Math.max(az, Math.round(n))) : v[ad]; }
  if (a.en > a.boy) [a.boy, a.en] = [a.en, a.boy];
  a.damar = !!k.damar;
  return a;
}
const EK_PAY = 100, EK_EN_AZ = 300; // ek yeri evye ve ocaktan en az bu kadar uzakta; en kısa parça

// Oda koordinatındaki kutuyu tezgahın önünden bakışa çevirir: u soldan, v arkadan öne
function yerele(b, y) {
  return y === 0 ? k => ({ u0: k.x0 - b.x0, u1: k.x1 - b.x0, v0: k.z0 - b.z0, v1: k.z1 - b.z0 })
    : y === 1 ? k => ({ u0: b.z1 - k.z1, u1: b.z1 - k.z0, v0: k.x0 - b.x0, v1: k.x1 - b.x0 })
      : y === 2 ? k => ({ u0: b.x1 - k.x1, u1: b.x1 - k.x0, v0: b.z1 - k.z1, v1: b.z1 - k.z0 })
        : k => ({ u0: k.z0 - b.z0, u1: k.z1 - b.z0, v0: b.x1 - k.x1, v1: b.x1 - k.x0 });
}
// Cihazın kılavuzundaki delik ölçüsü: m.tezgahDelik = { ocak: { w, d }, evye: { w, d } } (soldan sağa × önden arkaya, mm)
export const DELIK_SINIR = [100, 1500];
const delikOlcusu = (m, tur) => { const o = m.tezgahDelik?.[tur] || {}, s = v => Number(v) >= DELIK_SINIR[0] && Number(v) <= DELIK_SINIR[1] ? Math.round(Number(v)) : 0; return { w: s(o.w), d: s(o.d) }; };
// Tezgaha açılacak yerler: { tur, ad, k, id, yaz, ic, on } (k: oda koordinatında dış ölçü; ic: dolabın iç eni, on: ön kayıda kadar derinlik)
function delikler(p) {
  const l = [];
  for (const m of p.moduller) {
    if (!TANIM[m.tip].tezgah || m.y !== 0) continue;
    const P = parcalar(m), al = q => yerelKutu(m, p.oda, ...(q.sekil === 'sil' ? [q.x - q.r, q.x + q.r, q.z - q.r, q.z + q.r] : [q.x, q.x + q.sx, q.z, q.z + q.sz]));
    const o = P.find(q => q.ad === 'Ocak'), e = P.find(q => q.ad === 'Evye'), d = P.find(q => q.ad === 'Damlalık'), b = P.find(q => q.ad === 'Batarya tabanı');
    const ek = tur => ({ id: m.id, yaz: delikOlcusu(m, tur), ic: m.w - 2 * LEVHA, on: P.find(q => q.ad === 'Ön kayıt' && q.sz < q.sy)?.z ?? m.d });
    if (o && o.y >= m.h) l.push({ tur: 'ocak', ad: 'Ocak', k: al(o), ...ek('ocak') });
    if (e) {
      const k = al(e);
      if (d) { const j = al(d); for (const x of ['x0', 'z0']) k[x] = Math.min(k[x], j[x]); for (const x of ['x1', 'z1']) k[x] = Math.max(k[x], j[x]); }
      l.push({ tur: 'evye', ad: e.sekil === 'sil' ? 'Yuvarlak evye' : 'Evye', k, ...ek('evye') });
    }
    if (b) l.push({ tur: 'batarya', ad: 'Batarya deliği', k: al(b) });
  }
  return l;
}
// Uzun tezgahın ek yerleri. sinirlar: dolap birleşimleri, yasak: [a, b] aralıkları. Dönen: { ekler, zor }
export function ekYerleri(L, U, sinirlar, yasak) {
  const ekler = []; let bas = 0, zor = false;
  while (L - bas > U + 0.5) {
    const kalan = L - bas, n = Math.ceil(kalan / U), lo = Math.max(bas + EK_EN_AZ, L - (n - 1) * U), hi = Math.min(bas + U, L - EK_EN_AZ), uygun = x => !yasak.some(([a, b]) => x > a && x < b);
    let x = sinirlar.filter(s => s >= lo && s <= hi && uygun(s)).sort((a, b) => b - a)[0];
    if (x == null) for (let t = hi; t >= lo; t -= 10) if (uygun(t)) { x = t; break; }
    if (x == null) { x = hi; zor = true; }
    if (!(x > bas)) break;
    ekler.push(Math.round(x)); bas = x;
  }
  return { ekler, zor };
}
const tamAcik = l => ({ acik: [[0, l]], ek: [] }), tamEk = l => ({ acik: [], ek: [[0, l]] }), KENARLAR = ['on', 'arka', 'sol', 'sag'];
// Tek odanın tezgah parçaları: { ad, boy, en, u/v delikler, kertme, kenar: { on: { acik: [[a, b]], ek }, arka, sol, sag }, kutu, yon }
function odaParcalari(p, U) {
  projeAyarla(p.ayar);
  const T = tezgahlar(p), D = delikler(p), { oda } = p, out = [], uyari = [];
  const yuksek = p.moduller.filter(m => TANIM[m.tip].sinif === 'boy' || m.tip === 'kolon').map(m => ({ ...kutu(m, oda), kolon: m.tip === 'kolon' }));
  const altlar = p.moduller.filter(m => TANIM[m.tip].tezgah && m.y === 0 && m.h < 1200);
  const kes = (a, b, pay = 0) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > pay && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > pay;
  T.forEach((b, i) => {
    const duvar = [b.z0 < 2 && 0, b.x0 < 2 && 1, b.z1 > oda.d - 2 && 2, b.x1 > oda.w - 2 && 3].filter(x => x !== false);
    const alan = m => { const k = kutu(m, oda); return Math.max(0, Math.min(k.x1, b.x1) - Math.max(k.x0, b.x0)) * Math.max(0, Math.min(k.z1, b.z1) - Math.max(k.z0, b.z0)); };
    const uye = altlar.filter(m => alan(m) > 100).sort((x, y) => alan(y) - alan(x)), y = duvar.length === 1 && uye[0]?.duvar !== 'ada' ? duvar[0] : uye[0] ? yon(uye[0]) : duvar[0] ?? 0;
    const f = yerele(b, y), { u1: L, v1: E } = f(b);
    const d = D.filter(o => kes(o.k, b)).map(o => ({ tur: o.tur, ad: o.ad, id: o.id, yaz: o.yaz, ...f(o.k) }));
    for (const o of D.filter(o => o.yaz?.w && kes(o.k, b))) {
      if (o.yaz.w > o.ic) uyari.push(`${o.ad} deliği ${o.yaz.w} mm, dolabın içi ${o.ic} mm: delik yan levhanın üstüne geliyor. Dolabı genişletin ya da yanı kertin.`);
      if (o.yaz.d) { const q = f(o.k), alt = (q.v0 + q.v1 + o.yaz.d) / 2, ust = (q.v0 + q.v1 - o.yaz.d) / 2; if (alt > o.on || ust < 40) uyari.push(`${o.ad} deliği ${o.yaz.d} mm derin: ${alt > o.on ? 'öndeki kayıda ya da kapağa' : 'arka duvara'} çok yaklaşıyor.`); }
    }
    const sinir = uye.flatMap(m => { const k = f(kutu(m, oda)); return [k.u0, k.u1]; }).filter(x => x > 1 && x < L - 1);
    const { ekler, zor } = ekYerleri(L, U, sinir, d.filter(o => o.tur !== 'batarya').map(o => [o.u0 - EK_PAY, o.u1 + EK_PAY]));
    if (zor) uyari.push('Bir ek yeri evyeye ya da ocağa denk geliyor; daha uzun plaka seçin ya da ek yerini tezgahçıyla belirleyin.');
    // kenarların durumu aralık aralık: kapalı yerler (duvar, öbür tezgah, boy dolap) çıkınca kalan işlenir
    const oteki = [...T.filter((t, j) => j !== i && Math.abs(t.y - b.y) < 5)], yk = yuksek.filter(k => !k.kolon && k.y1 > b.y + 50);
    const G = 12, serit = { arka: { u0: 5, u1: L - 5, v0: -G, v1: 0 }, on: { u0: 5, u1: L - 5, v0: E, v1: E + G }, sol: { u0: -G, u1: 0, v0: 5, v1: E - 5 }, sag: { u0: L, u1: L + G, v0: 5, v1: E - 5 } };
    const duvarK = [{ x0: -500, x1: oda.w + 500, z0: -500, z1: 0 }, { x0: -500, x1: 0, z0: -500, z1: oda.d + 500 }, { x0: -500, x1: oda.w + 500, z0: oda.d, z1: oda.d + 500 }, { x0: oda.w, x1: oda.w + 500, z0: -500, z1: oda.d + 500 }];
    const deger = (l, s, yat) => l.map(f).filter(q => Math.min(q.u1, s.u1) - Math.max(q.u0, s.u0) > 0.5 && Math.min(q.v1, s.v1) - Math.max(q.v0, s.v0) > 0.5).map(q => yat ? [Math.max(0, q.u0), Math.min(L, q.u1)] : [Math.max(0, q.v0), Math.min(E, q.v1)]);
    const kenar = {}; for (const [ad, s] of Object.entries(serit)) { const yat = ad === 'on' || ad === 'arka', ek = deger(oteki, s, yat); let acik = [[0, yat ? L : E]]; for (const [c, d] of [...ek, ...deger(duvarK, s, yat), ...deger(yk, s, yat)]) acik = acik.flatMap(([a, b]) => d <= a || c >= b ? [[a, b]] : [[a, c], [d, b]]).filter(([a, b]) => b - a > 15); kenar[ad] = { acik, ek }; }
    const kisalt = (k, a, z) => ({ acik: k.acik.map(([c, d]) => [Math.max(c, a) - a, Math.min(d, z) - a]).filter(([c, d]) => d - c > 1), ek: k.ek.map(([c, d]) => [Math.max(c, a) - a, Math.min(d, z) - a]).filter(([c, d]) => d - c > 1) });
    const kertme = yuksek.filter(k => k.kolon && k.y1 > b.y && kes(k, b, 1)).map(k => { const q = f(k); return { u0: Math.max(0, q.u0), u1: Math.min(L, q.u1), v0: Math.max(0, q.v0), v1: Math.min(E, q.v1) }; });
    const s = [0, ...ekler, L];
    for (let j = 0; j + 1 < s.length; j++) {
      const a = s[j], z = s[j + 1], kirp = o => ({ ...o, u0: Math.max(o.u0, a) - a, u1: Math.min(o.u1, z) - a, bolundu: o.u0 < a - 1 || o.u1 > z + 1 }), icinde = o => o.u1 > a + 0.5 && o.u0 < z - 0.5;
      const ters = { x0: 0, x1: 0, z0: 0, z1: 0 }; // parçanın odadaki kutusu
      Object.assign(ters, y === 0 ? { x0: b.x0 + a, x1: b.x0 + z, z0: b.z0, z1: b.z1 } : y === 1 ? { x0: b.x0, x1: b.x1, z0: b.z1 - z, z1: b.z1 - a } : y === 2 ? { x0: b.x1 - z, x1: b.x1 - a, z0: b.z0, z1: b.z1 } : { x0: b.x0, x1: b.x1, z0: b.z0 + a, z1: b.z0 + z });
      const delik = d.filter(icinde).map(kirp);
      if (delik.some(o => o.bolundu || o.v0 < 0 || o.v1 > E)) uyari.push('Bir evye ya da ocak tezgah parçasının kenarına taşıyor; dolabın genişliğini ya da yerini kontrol edin.');
      out.push({ tur: 'Tezgah', boy: Math.round(z - a), en: Math.round(E), kalinlik: TEZGAH_K, delik, kertme: kertme.filter(icinde).map(kirp), kenar: { on: kisalt(kenar.on, a, z), arka: kisalt(kenar.arka, a, z), sol: j ? tamEk(E) : kenar.sol, sag: j + 2 < s.length ? tamEk(E) : kenar.sag }, kutu: ters, yon: y });
    }
  });
  const bol = (tur, boy, en, kal, bar = false) => { const { ekler } = ekYerleri(boy, U, [], []), s = [0, ...ekler, boy]; for (let j = 0; j + 1 < s.length; j++) out.push({ tur, boy: Math.round(s[j + 1] - s[j]), en: Math.round(en), kalinlik: Math.round(kal), delik: [], kertme: [], kenar: { on: tamAcik(s[j + 1] - s[j]), sol: j ? tamEk(en) : null, sag: j + 2 < s.length ? tamEk(en) : null, ...(bar ? { arka: tamAcik(s[j + 1] - s[j]), ...(j ? {} : { sol: tamAcik(en) }), ...(j + 2 < s.length ? {} : { sag: tamAcik(en) }) } : {}) } }); };
  for (const e of tezgahSupurgelikleri(p)) { const o = [e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0].sort((a, b) => b - a); bol('Tezgah süpürgeliği', o[0], o[1], o[2]); }
  for (const e of adaEkleri(p)) if (e.tur === 'bar') bol('Bar tablası', Math.max(e.x1 - e.x0, e.z1 - e.z0), Math.min(e.x1 - e.x0, e.z1 - e.z0), e.y1 - e.y0, true);
  // kavisli kapama, kavisli dolap ve lavabo tezgahı: dış kutusuyla
  for (const m of p.moduller) {
    const l = parcalar(m).filter(q => q.mat === 'tezgah'); if (!l.length) continue;
    const q0 = l.map(q => q.sekil === 'ceyrek' ? [q.x, q.x + q.rx, q.z, q.z + q.rz] : [q.x, q.x + (q.sx || 0), q.z, q.z + (q.sz || 0)]).filter(a => a.every(Number.isFinite));
    if (!q0.length) continue;
    const w = Math.max(...q0.map(a => a[1])) - Math.min(...q0.map(a => a[0])), d = Math.max(...q0.map(a => a[3])) - Math.min(...q0.map(a => a[2]));
    if (w < 20 || d < 20) continue;
    const k = kutu(m, oda); if (m.tip !== 'kapama_kavis' && T.some(b => Math.abs(b.y - m.y - m.h) < 5 && kes(b, k, 20))) continue;
    out.push({ tur: l.some(q => /^Lavabo/.test(q.ad)) ? 'Lavabo tezgahı' : 'Kavisli tezgah', boy: Math.round(Math.max(w, d)), en: Math.round(Math.min(w, d)), kalinlik: Math.round(l[0].sy || l[0].h || TEZGAH_K), delik: [], kertme: [], kenar: {}, elle: true });
  }
  return { parcalar: out, uyari };
}
const kenarBoyu = q => Math.round(KENARLAR.reduce((t, k) => t + (q.kenar[k]?.acik || []).reduce((s, [a, b]) => s + b - a, 0), 0));

export function tezgahPlani(p) {
  const ayar = plakaAyari(p), U = ayar.boy - 2 * ayar.kenar, uyari = new Set(), odalar = [], hepsi = []; let no = 0;
  for (const g of odaGorunumleri(p)) {
    const o = odaParcalari(g.proje, U); o.uyari.forEach(x => uyari.add(x));
    for (const q of o.parcalar) { q.no = 'T' + ++no; hepsi.push(q); }
    odalar.push({ ad: g.ad, proje: g.proje, parcalar: o.parcalar });
  }
  projeAyarla(p.ayar);
  const plakaK = q => q.tur === 'Tezgah süpürgeliği' ? TEZGAH_K : q.kalinlik; // süpürgelik tezgahla aynı plakadan çıkar
  const gruplar = [...new Set(hepsi.map(plakaK))].sort((a, b) => b - a).map(kalinlik => {
    const l = hepsi.filter(q => plakaK(q) === kalinlik), y = yerlestir(l.map(q => ({ ad: q.no, boy: q.boy, en: q.en, adet: 1, don: !ayar.damar })), { ...ayar, yontem: 'giyotin' });
    const alan = y.levhalar.reduce((t, x) => t + x.dolu, 0), brut = y.levhalar.length * ayar.boy * ayar.en / 1e6;
    return { kalinlik, adet: l.length, levhalar: y.levhalar, sigmayan: y.sigmayan, alan, doluluk: brut ? Math.round(alan / brut * 100) : 0 };
  });
  return { ayar, odalar, parcalar: hepsi, gruplar, plaka: gruplar.reduce((t, g) => t + g.levhalar.length, 0), kenar: hepsi.reduce((t, q) => t + kenarBoyu(q), 0), ek: Math.round(hepsi.reduce((t, q) => t + KENARLAR.reduce((n, k) => n + (q.kenar[k]?.ek.length || 0), 0), 0) / 2), uyari: [...uyari] };
}

// Bir parçanın üstten çizimi; ön kenar altta
export function parcaSvg(q) {
  const { boy: L, en: E } = q, f = Math.max(26, Math.min(70, Math.max(L, E * 1.4) / 30)), us = [...new Set([0, L, ...q.delik.filter(d => d.tur !== 'batarya').flatMap(d => [d.u0, d.u1]), ...q.kertme.flatMap(d => [d.u0, d.u1])].map(Math.round))].sort((a, b) => a - b);
  const vs = [...new Set([0, E, ...q.delik.filter(d => d.tur !== 'batarya').flatMap(d => [d.v0, d.v1]), ...q.kertme.flatMap(d => [d.v0, d.v1])].map(Math.round))].sort((a, b) => a - b);
  const zx = (l, y) => l.slice(1).map((b, i) => { const a = l[i], fs = Math.min(f, (b - a) / (String(olc(b - a)).length * 0.62)); return `<path class="tzO" d="M${a} ${y}H${b}M${a} ${y - f * .4}v${f * .8}M${b} ${y - f * .4}v${f * .8}"/>${fs > f * .32 ? `<text x="${(a + b) / 2}" y="${y - f * .35}" font-size="${fs.toFixed(1)}">${olc(b - a)}</text>` : ''}`; }).join('');
  const zy = (l, x) => l.slice(1).map((b, i) => { const a = l[i], fs = Math.min(f, (b - a) / (String(olc(b - a)).length * 0.62)); return `<path class="tzO" d="M${x} ${a}V${b}M${x - f * .4} ${a}h${f * .8}M${x - f * .4} ${b}h${f * .8}"/>${fs > f * .32 ? `<text x="${x - f * .35}" y="${(a + b) / 2}" font-size="${fs.toFixed(1)}" transform="rotate(-90 ${x - f * .35} ${(a + b) / 2})">${olc(b - a)}</text>` : ''}`; }).join('');
  let s = `<svg class="tzSvg" viewBox="${-f * 3.4} ${-f * 4} ${L + f * 7.4} ${E + f * 7}" role="img" aria-label="${kac(q.no)} tezgah parçası"><rect class="tzP" width="${L}" height="${E}"/>`;
  for (const d of q.kertme) s += `<rect class="tzK" x="${d.u0}" y="${d.v0}" width="${d.u1 - d.u0}" height="${d.v1 - d.v0}"/>`;
  for (const k of KENARLAR) for (const t of ['acik', 'ek']) for (const [a, b] of q.kenar[k]?.[t] || []) s += `<path class="tz-${t}" d="${k === 'on' ? `M${a} ${E}H${b}` : k === 'arka' ? `M${a} 0H${b}` : k === 'sol' ? `M0 ${a}V${b}` : `M${L} ${a}V${b}`}"/>`;
  for (const d of q.delik) {
    const cx = (d.u0 + d.u1) / 2, cy = (d.v0 + d.v1) / 2, w = d.u1 - d.u0;
    s += d.tur === 'batarya' || /^Yuvarlak/.test(d.ad) ? `<circle class="tzD" cx="${cx}" cy="${cy}" r="${w / 2}"/>` : `<rect class="tzD" x="${d.u0}" y="${d.v0}" width="${w}" height="${d.v1 - d.v0}" rx="12"/>`;
    if (d.yaz?.w && d.yaz.d) s += `<rect class="tzD tzDk" x="${cx - d.yaz.w / 2}" y="${cy - d.yaz.d / 2}" width="${d.yaz.w}" height="${d.yaz.d}" rx="12"/>`;
    if (d.tur !== 'batarya') s += `<path class="tzM" d="M${cx - f} ${cy}h${2 * f}M${cx} ${cy - f}v${2 * f}"/><text x="${cx}" y="${cy + f * 2}" font-size="${Math.min(f, w / 8).toFixed(1)}">${kac(d.ad)}</text>`;
  }
  return s + `${us.length > 2 ? zx(us, -f * 1.2) : ''}${zx([0, L], E + f * 2.55)}${zy([0, E], L + f * 2.6)}${vs.length > 2 ? zy(vs, -f) : ''}<text class="tzOn" x="${L / 2}" y="${E + f * .95}" font-size="${(f * .75).toFixed(1)}">ön kenar</text></svg>`;
}
// Parçaların odadaki yeri
function odaSvg(o) {
  const { oda } = o.proje, l = o.parcalar.filter(q => q.kutu);
  return `<svg class="tzOda" viewBox="-60 -60 ${oda.w + 120} ${oda.d + 120}" role="img" aria-label="Parçaların odadaki yeri"><rect class="tzDuvar" width="${oda.w}" height="${oda.d}"/>${l.map(q => { const k = q.kutu; return `<rect class="tzP" x="${k.x0}" y="${k.z0}" width="${k.x1 - k.x0}" height="${k.z1 - k.z0}"/><text x="${(k.x0 + k.x1) / 2}" y="${(k.z0 + k.z1) / 2 + 60}" font-size="170">${q.no}</text>`; }).join('')}</svg>`;
}
const KENAR_ADI = { on: 'ön', arka: 'arka', sol: 'sol', sag: 'sağ' };
const islenen = q => KENARLAR.filter(k => q.kenar[k]?.acik.length).map(k => { const t = Math.round(q.kenar[k].acik.reduce((s, [a, b]) => s + b - a, 0)); return KENAR_ADI[k] + (t < (k === 'on' || k === 'arka' ? q.boy : q.en) - 2 ? ` (${t} mm)` : ''); }).join(', ');

// Cihazın kılavuzundaki delik ölçüsünün yazıldığı kutular (kâğıda basılmaz)
function delikGir(o) {
  const l = o.parcalar.flatMap(q => q.delik.filter(d => d.yaz && d.id).map(d => ({ ...d, no: q.no }))), g = l.filter((d, i) => l.findIndex(e => e.id === d.id && e.tur === d.tur) === i);
  const kutucuk = (d, k, ad) => `<label><span>${ad}</span><input type="number" data-tz-delik="${kac(d.id)}|${d.tur}|${k}" value="${d.yaz[k] || ''}" min="${DELIK_SINIR[0]}" max="${DELIK_SINIR[1]}" inputmode="numeric" aria-label="${kac(d.ad)} deliği, ${ad}"></label>`;
  return g.length ? `<div class="tzDelik yazdirma"><b>Cihazın kılavuzundaki delik ölçüsü (mm)</b>${g.map(d => `<div><em>${d.no} · ${kac(d.ad)}</em>${kutucuk(d, 'w', 'Eni')}${kutucuk(d, 'd', 'Derinliği')}</div>`).join('')}</div>` : '';
}
export function tezgahPlanSayfa(p, firma = {}) {
  const R = tezgahPlani(p), a = R.ayar, tarih = new Date().toLocaleDateString('tr-TR'), b = p.bilgi || {}, m = v => (v / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 }), m2 = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 2 });
  const baslik = alt => `<header><h1>${kac(p.ad)}<small>${kac([b.musteri, b.adres].filter(Boolean).join(' · '))}</small></h1><span>${alt}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  const sayi = (ad, etiket) => `<label class="alan"><span>${etiket}</span><input type="number" data-tz="${ad}" value="${a[ad]}" min="${PLAKA_SINIR[ad][0]}" max="${PLAKA_SINIR[ad][1]}" inputmode="numeric"><em>mm</em></label>`;
  const secili = Object.keys(PLAKALAR).find(k => PLAKALAR[k].slice(1).every((v, i) => v === [a.boy, a.en, a.testere, a.kenar][i])) || '';
  const ayarHtml = `<form class="kagitAyar yazdirma" onsubmit="return false"><label class="alan genis"><span>Plaka</span><select data-tz="hazir"><option value="">Kendi ölçüm</option>${Object.entries(PLAKALAR).map(([k, v]) => `<option value="${k}"${k === secili ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label>
    ${sayi('boy', 'Boyu')}${sayi('en', 'Eni')}${sayi('testere', 'Testere payı')}${sayi('kenar', 'Kenar payı')}<label class="onay duz"><input type="checkbox" data-tz="damar"${a.damar ? ' checked' : ''}> Damarlı: parçalar döndürülmez</label></form>`;
  if (!R.parcalar.length) return `<section class="sayfa maliyet">${baslik('Tezgah planı')}${ayarHtml}<p class="aciklama">Çizimde tezgah yok. Alt dolap koyunca tezgahı burada görünür.</p></section>`;
  const sigmayan = R.gruplar.flatMap(g => g.sigmayan), elle = R.parcalar.filter(q => q.elle);
  let h = `<section class="sayfa maliyet">${baslik('Tezgah planı')}${ayarHtml}
    <p><b>${kac(tezgahAdi(p))}</b> · <b>${R.plaka} plaka</b> (${a.boy} × ${a.en} mm) · ${R.parcalar.length} parça · işlenecek kenar ${m(R.kenar)} m${R.ek ? ` · ${R.ek} birleşim` : ''}</p>
    <table class="maliyetTablo tzTablo"><thead><tr><th>Kalınlık</th><th class="sag">Parça</th><th class="sag">Alan (m²)</th><th class="sag">Plaka</th><th class="sag">Doluluk</th></tr></thead><tbody>${R.gruplar.map(g => `<tr><td>${g.kalinlik} mm</td><td class="sag">${g.adet}</td><td class="sag">${m2(g.alan)}</td><td class="sag">${g.levhalar.length}</td><td class="sag">%${g.doluluk}</td></tr>`).join('')}</tbody></table>
    ${R.uyari.length || sigmayan.length || elle.length ? `<ul class="duzListe">${R.uyari.map(x => `<li><b>Dikkat:</b> ${kac(x)}</li>`).join('')}${sigmayan.map(s => `<li><b>Plakaya sığmıyor:</b> ${kac(s.ad)} ${s.boy} × ${s.en} mm; plana girmedi. Daha geniş plaka seçin ya da eninden ekli yaptırın.</li>`).join('')}${elle.map(q => `<li>${kac(q.no)} ${kac(q.tur.toLocaleLowerCase('tr'))}: dış ölçüsüyle yazıldı, biçimi ve deliği şablondan kesilir.</li>`).join('')}</ul>` : ''}
    <p class="aciklama">Ölçüler çizimdendir. Tezgahçı kesmeden önce dolaplar takılıyken yerinde ölçü almalıdır: duvar gönyesi ve gönyeli köşe birleşimi payı burada yoktur. Plaka ölçüsü üreticiye göre değişir; tedarikçinizinkini yazın.</p></section>`;
  for (const o of R.odalar) {
    if (!o.parcalar.length) continue;
    const t = o.parcalar.filter(q => q.tur === 'Tezgah');
    h += `<section class="sayfa maliyet tzSayfa">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}Tezgah parçaları`)}${t.length ? odaSvg(o) : ''}
      <table class="maliyetTablo tzTablo"><thead><tr><th>No</th><th>Parça</th><th class="sag">Boy × en × kalınlık</th><th>İşlenecek kenar</th><th>Açılacak yer (merkezi)</th></tr></thead><tbody>${o.parcalar.map(q => `<tr><td><b>${q.no}</b></td><td>${kac(q.tur)}</td><td class="sag">${q.boy} × ${q.en} × ${q.kalinlik}</td><td>${islenen(q) || '—'}</td><td>${q.delik.map(d => `${kac(d.ad)}${d.tur === 'batarya' ? '' : ` ${Math.round(d.u1 - d.u0)} × ${Math.round(d.v1 - d.v0)}`}: soldan ${Math.round((d.u0 + d.u1) / 2)}, önden ${Math.round(q.en - (d.v0 + d.v1) / 2)}${d.yaz?.w && d.yaz.d ? `; <b>açılacak delik ${d.yaz.w} × ${d.yaz.d}</b>` : ''}`).join('<br>') || '—'}</td></tr>`).join('')}</tbody></table>${delikGir(o)}</section>`;
    const gn = t.length ? gonyeNotlari(o.proje) : [];
    if (gn.length) h += `<section class="sayfa maliyet tzSayfa">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}Duvar gönyesi`)}<ul class="duzListe">${gn.map(y => `<li>${kac(y)}</li>`).join('')}</ul></section>`;
    if (t.length) h += `<section class="sayfa maliyet tzSayfa">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}Ölçülü parça çizimleri`)}<p class="aciklama">Parçalara önünden, üstten bakılır. Kalın çizgi işlenecek kenar, kesik çizgi birleşim. Evye ve ocak kutusu cihazın dış ölçüsüdür; kılavuzdaki ölçü yazıldıysa açılacak delik kutunun içindeki ince kırmızı çizgidir. <b>Ölçüyü, alınan cihazın kendi şablonuyla karşılaştırıp</b> bu merkeze göre açın.</p>
      <div class="tzIzgara">${t.map(q => `<figure><figcaption><b>${q.no}</b> · ${q.boy} × ${q.en} × ${q.kalinlik} mm</figcaption>${parcaSvg(q)}</figure>`).join('')}</div></section>`;
  }
  for (const g of R.gruplar) g.levhalar.forEach((l, i) => {
    const l2 = { ...l, konan: l.konan.map(c => ({ ...c, no: c.ad, ad: R.parcalar.find(q => q.no === c.ad)?.tur || '' })) };
    h += `<section class="sayfa levhaSayfa">${baslik(`${g.kalinlik} mm plaka ${i + 1} / ${g.levhalar.length}`)}${levhaSvg(l2, a)}<p class="aciklama">${l.konan.length} parça · doluluk %${l.doluluk}${l.artik ? ` · kalan ${l.artik.w} × ${l.artik.h} mm` : ''} · plaka ${a.boy} × ${a.en} mm. Kesimler boydan boyadır.</p></section>`;
  });
  return h;
}
