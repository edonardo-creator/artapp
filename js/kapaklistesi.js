// Ölçü listesinden kapak: dolap çizmeden, yalnız ölçüsü verilen kapaklar. Yapıştırılan liste satır satır okunur; her satır ayrı parça olarak
// kesim listesine, plana, etikete ve CNC programına girer. Kayıt projededir: p.kapakListe = { model, renk, kalinlik, kulp, kulpYer, satir: [{ id, ad, boy, boy2, en, adet, men }] }.
// boy: sol kenar, boy2: sağ kenar (üstü eğik kapakta; yoksa 0). men: menteşe tarafı, önden bakışta ('sol' | 'sag' | 'yok').
import { kapakStili } from './kapaklar.js';
import { desenIslemleri, kapakDeseni } from './ozelkapak.js';
import { cizgili, menteseHizalari } from './isleme.js';

const ara = (v, a, b, y) => { const n = Number(v); return Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : y; };
export const KULP_ARA = [0, 96, 128, 160, 192, 224, 256, 320];
export function kapakListesi(p) {
  const h = p?.kapakListe || {}, n = v => Math.round(Number(v) * 10) / 10;
  return { model: String(h.model || 'duz'), renk: String(h.renk || p?.renk?.kapak || ''), kalinlik: ara(h.kalinlik, 8, 40, 18), kulp: KULP_ARA.includes(Number(h.kulp)) ? Number(h.kulp) : 0, kulpYer: h.kulpYer === 'alt' ? 'alt' : 'ust', ...Object.fromEntries(['teklif', 'takma', 'yeniMentese', 'yeniKulp'].filter(k => h[k]).map(k => [k, true])),
    satir: (Array.isArray(h.satir) ? h.satir : []).filter(s => s && s.boy > 0 && s.en > 0).slice(0, 400).map((s, i) => ({ id: String(s.id || i), ad: String(s.ad || '').slice(0, 40), boy: n(s.boy), boy2: Number(s.boy2) > 0 && n(s.boy2) !== n(s.boy) ? n(s.boy2) : 0, en: n(s.en), adet: Math.round(ara(s.adet, 1, 500, 1)), men: ['sol', 'sag', 'yok'].includes(s.men) ? s.men : 'sol' })) };
}

// Yazılı listeyi okur. o: { birim: 'oto' | 'mm' | 'cm', sira: 'boy-en' | 'en-boy', men }. Dönen: { satir, okunmayan: [metin], birim }
export function listeOku(metin, o = {}) {
  const ham = String(metin || '').split(/\r?\n|;(?=\s*\d+\s*[x×*])/i).map(s => s.trim()).filter(Boolean), oku = [], okunmayan = [];
  ham.forEach((satir, no) => {
    let s = satir.toLocaleLowerCase('tr').replace(/[×*✕]/g, 'x');
    if ((s.match(/,/g) || []).length >= 2 && !/[x\t;]/.test(s)) s = s.replace(/,/g, ' '); // 716,596,2: virgülle ayrılmış sütunlar
    s = s.replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*(mm|cm)\b/g, '$1');
    const men = /(^|[^a-zçğıöşü])sol(?![a-zçğıöşü])/.test(s) ? 'sol' : /(^|[^a-zçğıöşü])sa[ğg](?![a-zçğıöşü])/.test(s) ? 'sag' : /mente[şs]esiz|menteşe yok|\byok\b/.test(s) ? 'yok' : '';
    s = s.replace(/^\s*\d+\s*(?:\)|\.\s)\s*/, ''); // "1)" ya da "1. " sıra numarası
    let adet = 0; s = s.replace(/(\d+)\s*(adet|tane|ad)(?![a-zçğıöşü])|(?:adet|tane)\s*:?\s*(\d+)/, (_, a, __, b) => { adet = +(a || b); return ' '; });
    let egik = null; s = s.replace(/(\d+(?:\.\d+)?)\s*[-–/]\s*(\d+(?:\.\d+)?)/, (_, a, b) => { egik = [+a, +b]; return ` ${a} `; }); // 1900-1300: sol ve sağ boy
    const ad = (/^[^\d]*[a-zçğıöşü][^\d]*(?=\d)/.exec(s)?.[0] || '').replace(/[:\-–.\t|]+\s*$/g, '').trim(), sayi = (s.replace(/x/g, ' ').match(/\d+(?:\.\d+)?/g) || []).map(Number);
    if (sayi.length > 2 + (adet ? 0 : 1) && sayi[0] === no + 1) sayi.shift(); // baştaki sıra numarası
    if (sayi.length < 2 || sayi.length > (adet ? 2 : 3) || !(sayi[0] > 0 && sayi[1] > 0)) return void (/\d/.test(satir) && okunmayan.push(satir));
    let [a, b] = sayi; if (!adet) adet = sayi[2] || 1;
    let boy = a, en = b; if (egik) { boy = egik[0]; en = a === egik[0] ? b : a; } else if (o.sira === 'en-boy') [boy, en] = [b, a];
    oku.push({ satir, ad: ad.replace(/^(kapak|no)$/i, ''), boy, boy2: egik ? egik[1] : 0, en, adet, men });
  });
  const enBuyuk = Math.max(0, ...oku.flatMap(s => [s.boy, s.boy2, s.en])), birim = o.birim === 'mm' || o.birim === 'cm' ? o.birim : enBuyuk && enBuyuk <= 275 ? 'cm' : 'mm', k = birim === 'cm' ? 10 : 1, satir = [];
  for (const s of oku) {
    const q = { ad: s.ad, boy: Math.round(s.boy * k * 10) / 10, boy2: Math.round(s.boy2 * k * 10) / 10, en: Math.round(s.en * k * 10) / 10, adet: Math.round(s.adet), men: s.men || o.men || 'sol' };
    if (q.boy < 60 || q.en < 60 || (q.boy2 && q.boy2 < 60) || Math.max(q.boy, q.boy2, q.en) > 3600 || s.adet % 1 || q.adet > 500) okunmayan.push(s.satir); else satir.push(q);
  }
  return { satir, okunmayan, birim };
}

// Bir kapağın işlemeli parçası (arka yüzü yukarı; X boy, Y soldan en). o: { boy, boy2, en, men, kulp, kulpYer }, stil: kapak modeli, R: işleme kuralları
export function kapakParcasi(o, stil, R, kalinlik, ad = 'Kapak') {
  const M = kapakStili(stil).ozel, W = o.en, sag = o.boy2 || o.boy, H = Math.max(o.boy, sag), egim = o.boy2 && o.boy2 !== o.boy ? { u0: o.boy, u1: o.boy2 } : null, y1 = n => Math.round(n * 10) / 10, T = ([x, y]) => [y1(y), y1(x)], tepe = x => egim ? egim.u0 + (egim.u1 - egim.u0) * x / W : H;
  const P = { ad, malzeme: 'Kapak', boy: y1(H), en: y1(W), kalinlik, islem: [], yuz: 'arka yüz', kose: 'alt – sağ köşe (arkadan bakışta)', alin: 0, alinKavela: 0 }, delik = (x, y, cap, der, ac) => P.islem.push({ t: 'delik', x: y1(y), y: y1(x), cap, der, ac });
  if (egim) { P.dis = [[0, 0], [y1(egim.u0), 0], [y1(egim.u1), P.en], [0, P.en]]; P.egik = 'üst kenarı eğik'; }
  if (o.men !== 'yok') {
    const sol = o.men === 'sol', ek = v => sol ? v : W - v;
    for (const y of menteseHizalari(sol ? o.boy : sag, R, o.en, kalinlik)) { delik(ek(R.yuvaKenar), y, R.yuvaCap, R.yuvaDerin, 'menteşe yuvası'); if (R.yuvaVida) for (const d of [-1, 1]) delik(ek(R.yuvaKenar + R.yuvaVida), y + d * R.yuvaVidaAralik / 2, R.isaretCap, R.isaretDerin, 'menteşe vidası (işaret)'); }
  }
  if (o.kulp) { const x = o.men === 'sag' ? 40 : W - 40, u = tepe(x), y0 = o.kulpYer === 'alt' ? 50 : u - 50 - o.kulp; if (y0 > 20 && y0 + o.kulp < u - 20) for (const y of [y0, y0 + o.kulp]) delik(x, y, R.kulpCap, 0, `kulp (aralık ${o.kulp})`); }
  if (M) { const I = desenIslemleri(M, W, H, egim); P.islem.push(...I.arka.map(i => cizgili(i, T))); if (I.on.length) P.arka = { yuz: 'ön yüz', kose: 'alt – sağ köşe (önden bakışta)', islem: I.on.map(i => cizgili(i, ([x, y]) => [y1(y), y1(W - x)])), ...(P.dis ? { dis: P.dis.map(([a, b]) => [a, y1(P.en - b)]).reverse() } : null) }; }
  return P;
}

// Listenin kesim parçaları: [{ s: satır, no, P, cam: { boy, en, k, not } | null }]
export function listeParcalari(p, R) {
  const L = kapakListesi(p);
  return L.satir.map((s, i) => {
    const P = kapakParcasi({ ...s, kulp: L.kulp, kulpYer: L.kulpYer }, L.model, R, L.kalinlik, `Kapak L${i + 1}`), M = kapakStili(L.model).ozel, c = M && kapakDeseni(M, s.en, P.boy, s.boy2 ? { u0: s.boy, u1: s.boy2 } : null).cam;
    return { s, no: i + 1, P, cam: c ? { boy: Math.max(c.u0, c.u1), en: c.w, k: M.camK, not: c.u0 !== c.u1 ? `solda ${Math.round(c.u0)}, sağda ${Math.round(c.u1)} mm` : '' } : null };
  });
}
