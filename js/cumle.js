// Tek cümleden bütün mutfak: "Düz mutfak, duvar üç metre. Evye solda, yanında bulaşık, fırın ocağın altında, buzdolabı sağda."
// Kurallıdır ve internetsiz çalışır. Anlaşılmayan ya da sığmayan istek sessizce geçilmez, notlarda söylenir.
import { yeniModul, TANIM } from './moduller.js';
import { sade, sayilar } from './seslikomut.js';
import { mutfakOlustur } from './sablon.js';
import { akilliPlanla } from './planla.js';
import { duvarBoyu } from './yerlesim.js';

const OGE = [['buz', /buz ?dola[bp]\w*/g], ['bulasik', /bulasi[kg]\w*( makine\w*)?/g], ['evye', /(evye|lavabo)\w*/g], ['firin', /firin\w*/g], ['ocak', /\boca[kg]\w*/g], ['kiler', /kiler\w*/g], ['pencere', /pencere\w*/g], ['kapi', /\bkapi(?!s?ak)(yi|si|nin|da)?\b/g]];
const ADI = { buz: 'Buzdolabı', bulasik: 'Bulaşık makinesi', evye: 'Evye', firin: 'Fırın', ocak: 'Ocak', kiler: 'Kiler', pencere: 'Pencere', kapi: 'Kapı' };
const BUCUK = { bir: 1.5, iki: 2.5, uc: 3.5, dort: 4.5, bes: 5.5, alti: 6.5, yedi: 7.5, sekiz: 8.5 };
const SEKIL_AD = { duz: 'Düz mutfak', l: 'L mutfak', u: 'U mutfak', paralel: 'Paralel mutfak' };

const duz = s => sayilar(sade(s).replace(/(\d+) bucuk/g, '$1.5').replace(/(bir|iki|uc|dort|bes|alti|yedi|sekiz) bucuk/g, (_, a) => String(BUCUK[a]))).replace(/(\d) (e|a|ye|ya)(?=\s|$)/g, '$1 x ').replace(/(\d ?(?:metre|santim|cm|mm|m)) ?(?:ye|e|a) (?=\d)/g, '$1 x ').replace(/\s+/g, ' ');
const mm = (n, b, ornek) => { const v = Number(String(n).replace(',', '.')); b = b || ornek || ''; return Math.round(/^m(etre\w*)?$/.test(b) ? v * 1000 : /^(cm|santim)/.test(b) ? v * 10 : /^(mm|mili)/.test(b) ? v : v < 20 ? v * 1000 : v <= 1500 ? v * 10 : v); };
const OLCU = '(\\d+(?:[.,]\\d+)?)\\s*(metre\\w*|m(?=\\s|$)|santim\\w*|cm|mm|mili\\w*)?';

// Dönen: null (mutfak cümlesi değil) ya da { tip, w, d, h, ada, ust, istek: { öğe: { taraf, duvar, yan, yon, yok, alt, boy } }, notlar }
export function cumleCoz(metin) {
  const parca = String(metin ?? '').split(/[;:!?\n]+|[.,](?!\d)|\s+ve\s+/i).map(duz).filter(Boolean), m = parca.join(' '), istek = {}, notlar = [];
  const sekil = /\b(paralel|karsilikli)\b/.test(m) ? 'paralel' : /\b(l|el|le) (mutfak|seklinde|sekli|tipi|biciminde)|\bkoseli mutfak/.test(m) ? 'l' : /\bu (mutfak|seklinde|sekli|tipi|biciminde)/.test(m) ? 'u' : /\b(duz|tek duvar\w*) ?(mutfak)?/.test(m) ? 'duz' : '';
  let w = 0, d = 0, h = 0, once = '', enAz = 0;
  for (const c0 of parca) {
    let c = c0;
    // ölçüler
    const al = (r, f) => { c = c.replace(r, (...a) => { f(a); return ' '; }); };
    al(new RegExp(`(?:tavan\\w*|oda yuksekli\\w*)\\s*(?:yuksekli\\w*)?\\s*${OLCU}`), a => { h = mm(a[1], a[2]); });
    al(new RegExp(`(?:sol|sag|yan) duvar\\w*\\s*(?:boyu|uzunlugu)?\\s*${OLCU}`), a => { d = mm(a[1], a[2]); });
    al(new RegExp(`${OLCU}\\s*(?:x|carpi)\\s*${OLCU}`), a => { w = mm(a[1], a[2], a[4]); d = mm(a[3], a[4], a[2]); });
    al(new RegExp(`(?:derinli\\w*|boyu)\\s*${OLCU}`), a => { d = mm(a[1], a[2]); });
    al(new RegExp(`(?:(?:arka )?duvar\\w*|genisli\\w*|eni|uzunlugu)\\s*(?:boyu|uzunlugu)?\\s*${OLCU}`), a => { w = mm(a[1], a[2]); });
    if (!w) al(new RegExp(`${OLCU.replace(/\?$/, '')}(?:lik|luk)?`), a => { if (a[2]) w = mm(a[1], a[2]); });
    // öğeler
    const l = OGE.flatMap(([k, r]) => [...c.matchAll(r)].map(e => ({ k, i: e.index, s: e[0], ref: /(nin|nun|gin|kin|lerin|larin|binin)$/.test(e[0]) }))).sort((a, b) => a.i - b.i);
    const yan = /yanin\w*|yani\b|bitisi\w*/.test(c), konu = l.filter(x => !x.ref), ref = l.find(x => x.ref)?.k || (yan && once && konu[0]?.k !== once && konu.length ? once : '');
    if (!l.length) continue;
    if (/\b(yok|olmasin|istemiyor\w*|koyma\w*|olmadan)\b/.test(c) || /siz\b|suz\b/.test(c) && /siz|suz/.test(l[0].s)) { for (const x of l) istek[x.k] = { ...istek[x.k], yok: true }; continue; }
    // "evye solda ocak sağda" virgülsüz söylenebilir: her öğe, bir sonraki öğeye kadar olan sözleri alır
    konu.forEach((x, i) => {
      enAz++;
      const son = konu[i + 1]?.i ?? c.length, s = konu.length > 1 ? c.slice(i ? x.i : 0, son) : c, q = istek[x.k] = { ...istek[x.k], var: true };
      const dv = /\b(sol|sag|arka|on) duvar\w*/.exec(s); if (dv) q.duvar = dv[1];
      const yonlu = ref && ref !== x.k && /\b(solun\w*|sagin\w*)\b/.exec(s), t = !dv && !yonlu && /\b(sol|sag|orta)\w*/.exec(s);
      if (x.k === 'firin' && (ref === 'ocak' || /ankastre|alt(ta|inda|ina)\b/.test(s)) && !/boy|kule|yukari/.test(s)) { q.alt = true; return; }
      if (x.k === 'firin' && /boy|kule|goz hizasi/.test(s)) q.boy = true;
      if (ref === 'pencere' && /alt|onun/.test(s)) { q.pencere = true; return; }
      if (yonlu) { q.yan = ref; q.yon = /^sol/.test(yonlu[1]) ? -1 : 1; } else if (yan && ref && ref !== x.k && !(konu.length > 1 && i > 0)) q.yan = ref; else if (t) q.taraf = t[1];
    });
    if (konu.length) once = konu.at(-1).k;
  }
  const cihaz = Object.keys(istek).filter(k => !['pencere', 'kapi'].includes(k)).length;
  if (!((/mutfa[kg]/.test(m) && (sekil || w || cihaz)) || (sekil && (w || cihaz)) || (cihaz >= 2 && enAz >= 2))) return null;
  if (/\b(beyaz|antrasit|gri|yesil|mavi|siyah|ceviz|mese|krem|bej)\b/.test(m)) notlar.push('Renk cümleden alınmaz; kapağa tıklayıp renk kataloğundan seçin.');
  if (/\bg(ardirop|ardrop)|banyo|vestiyer/.test(m)) notlar.push('Cümleyle yalnızca mutfak kurulur; diğerleri yerleşim düğmelerinden seçilir.');
  return { tip: sekil || 'duz', sekilSoylendi: !!sekil, w, d, h, ada: /\bada(li|yla|si)?\b/.test(m) && !/ada (yok|olmasin)|adasiz/.test(m), ust: !/ust dolap\w* (yok|olmasin|istemiyor\w*)|ust dolapsiz/.test(m), istek, notlar };
}

// a..b arasına dolap dizer; dönen: eklenen genişlikler
function dizi(e, a, b, ust) {
  const L = b - a; if (L < 150) return; const n = Math.max(1, Math.round(L / 600)); let x = a;
  for (let i = 0; i < n; i++) { const w = i === n - 1 ? b - x : Math.round(L / n / 10) * 10, tip = ust ? 'ust_kapak' : i === 0 && w >= 400 ? 'alt_cekmece' : 'alt_kapak'; e(tip, x, { w, mentese: i % 2 ? 'sag' : 'sol', ...(tip === 'alt_cekmece' ? {} : { kapak: w >= 700 ? 2 : 1 }) }); x += w; }
}
// Tek duvara, söylenen sıraya göre
function duzKur(q, p) {
  const W = p.oda.w, I = q.istek, notlar = [], var_ = k => !I[k]?.yok, T = k => I[k]?.taraf, yanlik = (a, b) => I[a]?.yan === b || I[b]?.yan === a;
  const e = (tip, x, ek = {}) => { const m = { ...yeniModul(tip), duvar: 'arka', x: Math.round(x), kulp: p.ayar?.kulp || 'cubuk', ...ek }; p.moduller.push(m); return m; };
  const YER = { sol: 10, orta: 50, sag: 90 };
  let ev = YER[T('evye')], oc = YER[T('ocak') || (I.firin?.alt ? T('firin') : '')];
  if (ev == null && oc == null) { const b = T('buz') || T('bulasik'); ev = b === 'sag' ? 70 : 30; oc = 100 - ev; }
  else if (ev == null) ev = oc <= 50 ? oc + 40 : oc - 40; else if (oc == null) oc = ev <= 50 ? ev + 40 : ev - 40;
  if (I.ocak?.yan === 'evye' && I.ocak.yon) oc = ev + 5 * I.ocak.yon; if (I.evye?.yan === 'ocak' && I.evye.yon) ev = oc + 5 * I.evye.yon; if (ev === oc) oc += 1;
  const ters = ev > oc, icYon = ters ? -1 : 1; // evyeden ocağa doğru yön
  // uçlar: buzdolabı evye tarafında, fırın kulesi öbür uçta
  let bz = T('buz') === 'sol' ? -1 : T('buz') === 'sag' ? 1 : I.buz?.yan === 'ocak' ? icYon : -icYon; const kuleVar = I.firin?.boy || (!I.firin?.alt && !I.firin?.yok && W >= 4500), kuleYan = T('firin') && I.firin?.boy ? (T('firin') === 'sol' ? -1 : 1) : I.firin?.yan === 'buz' ? bz : -bz;
  if (T('buz') === 'orta') notlar.push('Buzdolabı boy dolaptır, tezgahı bölmesin diye duvarın ucuna kondu.');
  const uc = { '-1': [], 1: [] };
  if (var_('buz')) uc[bz].push({ k: 'buz', tip: 'buzdolabi', w: 700 });
  if (I.kiler?.var && var_('kiler')) uc[T('kiler') === 'sol' ? -1 : T('kiler') === 'sag' ? 1 : bz].push({ k: 'kiler', tip: 'boy_kiler', w: 600 });
  if (kuleVar) uc[kuleYan].push({ k: 'firin', tip: 'boy_firin', w: 600 });
  let evye = var_('evye') ? { k: 'evye', tip: 'alt_evye', w: 800 } : null, ocak = var_('ocak') ? { k: 'ocak', tip: 'alt_firin', w: 600 } : null, bul = var_('bulasik') ? { k: 'bulasik', tip: 'alt_bulasik', w: 600 } : null;
  const bulYon = I.bulasik?.yon || (T('bulasik') === 'sol' ? -1 : T('bulasik') === 'sag' ? 1 : T('evye') === 'orta' || !T('evye') ? -icYon : icYon);
  const topla = () => [...uc[-1], ...uc[1], evye, ocak, bul].reduce((t, x) => t + (x ? x.w : 0), 0), at = (k, f) => { if (topla() > W) { f(); notlar.push(`${k} için yer kalmadı.`); } };
  if (topla() > W && evye) evye.w = 600; const uctan = k => { for (const y of [-1, 1]) uc[y] = uc[y].filter(x => x.k !== k); };
  if (uc[-1].concat(uc[1]).some(x => x.k === 'kiler')) at('Kiler', () => uctan('kiler')); if (kuleVar) at('Boy fırın dolabı', () => uctan('firin')); if (bul) at('Bulaşık makinesi', () => { bul = null; }); if (var_('buz')) at('Buzdolabı', () => uctan('buz')); if (ocak) at('Ocak', () => { ocak = null; }); if (evye) at('Evye', () => { evye = null; });
  const kule = [...uc[-1], ...uc[1]].some(x => x.tip === 'boy_firin'); if (ocak && (kule || I.firin?.yok)) { ocak.tip = 'alt_ocak'; if (topla() + 300 <= W - 1200) ocak.w = 900; }
  const evG = [evye, bul].filter(Boolean); if (bulYon < 0) evG.reverse(); const gruplar = [evG, ocak ? [ocak] : []]; if (ters) gruplar.reverse();
  const solB = uc[-1].reduce((t, x) => t + x.w, 0), sagB = W - uc[1].reduce((t, x) => t + x.w, 0); let kalan = W - topla();
  if (kalan > 0 && kalan < 300) { const g = evye || ocak || bul; if (g) { g.w += kalan; kalan = 0; } }
  // boşlukların (sol, ara, sağ) en uygun dağılımı
  const gw = gruplar.map(g => g.reduce((t, x) => t + x.w, 0)), ici = x => x === 0 || x >= 300; let en = null;
  const merkez = (k, a, b) => { for (const [i, g] of gruplar.entries()) { let x = solB + a + (i ? gw[0] + b : 0); for (const u of g) { if (u.k === k) return x + u.w / 2; x += u.w; } } return null; };
  for (let a = 0; a <= kalan; a += 50) for (let b = 0; a + b <= kalan; b += 50) {
    const c = kalan - a - b; if (!ici(a) || !ici(b) || !ici(c)) continue; const ocSol = ters, dis = ocSol ? a : c, evDis = ocSol ? c : a; let s = 0;
    if (evye && ocak) { s += yanlik('evye', 'ocak') ? b * 3 : Math.max(0, 600 - b) * 4 + Math.max(0, b - 900) * .8; } else if (b) s += 1e6;
    if (ocak) s += Math.max(0, 300 - dis) * 3; s += evDis * .4;
    for (const k of ['evye', 'ocak']) { const t = T(k), x = t && merkez(k, a, b); if (x == null || !t) continue; s += t === 'orta' ? Math.abs(x - W / 2) * 6 : (t === 'sol' ? x - solB : sagB - x) * (k === 'ocak' ? .3 : 1.5); }
    if (!en || s < en.s) en = { s, a, b };
  }
  const { a, b } = en || { a: 0, b: 0 }; let x = 0; const yer = {}; const koy = u => { yer[u.k] = e(u.tip, x, { w: u.w }); x += u.w; }, bos = g => { dizi((t, xx, ek) => e(t, xx, ek), x, x + g, false); x += g; };
  uc[-1].forEach(koy); bos(a); gruplar[0].forEach(koy); bos(b); gruplar[1].forEach(koy); bos(sagB - x); [...uc[1]].reverse().forEach(koy);
  if (yer.ocak) e('davlumbaz', yer.ocak.x, { w: yer.ocak.w });
  if (q.ust) { const o = yer.ocak, us = (t, xx, ek) => e(t, xx, ek); if (o) { dizi(us, solB, o.x, true); dizi(us, o.x + o.w, sagB, true); } else dizi(us, solB, sagB, true); }
  for (const k of ['evye', 'ocak']) { const t = T(k), m = yer[k]; if (t === 'orta' && m && Math.abs(m.x + m.w / 2 - W / 2) > 200) notlar.push(`${ADI[k]} tam ortaya sığmadı, en yakın yere kondu.`); }
  if (I.firin?.boy && !kule && !notlar.some(n => n.startsWith('Boy fırın'))) notlar.push('Boy fırın dolabı için yer kalmadı.');
  return notlar;
}
// Hazır yerleşimin (L, U, paralel) üstünde söylenen değişiklikler
function uyarla(q, p) {
  const I = q.istek, notlar = [], bul = t => p.moduller.find(m => m.tip === t), cevir = (m, tip, ek = {}) => { const y = yeniModul(tip); Object.assign(m, { ...y, id: m.id, duvar: m.duvar, x: m.x, w: m.w, kulp: m.kulp, ...ek }); };
  const kule = bul('boy_firin'), oc = bul('alt_ocak');
  if (I.firin?.alt && kule) { cevir(kule, 'boy_kiler'); if (oc) { const fazla = oc.w - 600, d = p.moduller.find(m => m.tip === 'davlumbaz' && m.duvar === oc.duvar), sx = oc.x + 600; cevir(oc, 'alt_firin', { w: 600 }); if (fazla >= 150) { const y = { ...yeniModul('alt_cekmece'), duvar: oc.duvar, x: sx, w: fazla, kulp: oc.kulp }; p.moduller.push(y); if (d) { d.w = 600; if (q.ust) p.moduller.push({ ...yeniModul('ust_kapak'), duvar: oc.duvar, x: sx, w: fazla, kapak: 1, kulp: oc.kulp }); } } } }
  if (I.firin?.boy && !kule) notlar.push('Boy fırın dolabı için yer kalmadı; fırın ocağın altında.');
  if (I.buz?.yok && bul('buzdolabi')) { cevir(bul('buzdolabi'), 'boy_kiler'); p.moduller = p.moduller.filter(m => m.tip !== 'ust_buzustu'); notlar.push('Buzdolabının yerine kiler dolabı kondu.'); }
  if (I.bulasik?.yok) for (const m of p.moduller.filter(m => m.tip === 'alt_bulasik')) cevir(m, 'alt_kapak', { kapak: 1 });
  if (!q.ust) p.moduller = p.moduller.filter(m => TANIM[m.tip].sinif !== 'ust' || m.tip.startsWith('davlumbaz'));
  if (['evye', 'ocak', 'buz', 'bulasik'].some(k => I[k]?.taraf || I[k]?.duvar || I[k]?.yan && !(k === 'bulasik' && I[k].yan === 'evye'))) notlar.push(`${SEKIL_AD[q.tip]}ta evye, ocak ve buzdolabının yerini ARTAPP seçti; dolabı sürükleyerek değiştirebilirsiniz.`);
  return notlar;
}

// p: odası ayarlanmış boş proje (içinde kapı, pencere, tesisat olabilir). Dönen: notlar
export function cumledenKur(q, p) {
  const I = q.istek, W = p.oda.w, notlar = [...q.notlar], sabit = p.moduller.length, tip = q.tip;
  let n;
  if (tip === 'duz' && !q.ada) n = duzKur(q, p);
  else { n = mutfakOlustur({ tip, ada: q.ada }, p); n.push(...uyarla(q, p)); }
  notlar.push(...n);
  const evye = p.moduller.find(m => m.tip === 'alt_evye'), ekle = (t, o, ek) => { const du = o.duvar || ek.duvar || 'arka', boy = duvarBoyu(du, p.oda), y = yeniModul(t), w = Math.min(y.w, boy); p.moduller.push({ ...y, duvar: du, w, x: Math.round(Math.max(0, Math.min(boy - w, o.taraf === 'sol' ? 300 : o.taraf === 'sag' ? boy - w - 300 : ek.x ?? (boy - w) / 2))), h: Math.min(y.h, p.oda.h - y.y - 100) }); };
  if (I.pencere?.var && !p.moduller.some(m => m.tip === 'pencere') || (I.evye?.pencere && !p.moduller.some(m => m.tip === 'pencere'))) ekle('pencere', I.pencere || {}, I.evye?.pencere && evye && !I.pencere?.taraf ? { duvar: evye.duvar, x: evye.x + evye.w / 2 - 600 } : {});
  if (I.kapi?.var && !p.moduller.some(m => m.tip === 'kapi')) ekle('kapi', I.kapi, { duvar: tip === 'duz' ? 'sag' : 'on' });
  if (sabit || I.pencere?.var || I.evye?.pencere || I.kapi?.var || p.ayar?.egim || p.ayar?.asmaTavan) notlar.push(...akilliPlanla(p));
  return notlar;
}
export const cumleOzeti = (q, oda) => `${SEKIL_AD[q.tip]}${q.ada ? ' + ada' : ''}, ${(oda.w / 1000).toLocaleString('tr-TR')} × ${(oda.d / 1000).toLocaleString('tr-TR')} m`;
