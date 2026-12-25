// Profil ve boru kesim planı: gola, sürgü rayı ve tutamağı, askı borusu, LED profili, üst dolap askı rayı ve hazır taç satıldığı boydan nasıl kesilir.
// Yan yana dolapların golası sıra boyunca tek parça sayılabilir; ek yeri iki dolabın birleştiği yere getirilir. 3B kütüphaneye bağlı değildir.
import { TANIM, parcalar, projeAyarla, surguluMu, SURGULER } from './moduller.js';
import { golaAyari, golaRengi } from './kulpsuz.js';
import { yerelKutu, DUVARLAR } from './yerlesim.js';
import { odaGorunumleri } from './odalar.js';
import { modulNumaralari } from './kesim.js';
import { ledPlani, cubukKes, testerePayi } from './led.js';
import { asmaPlani, asmaAyari } from './asma.js';
import { taclar } from './tac.js';

export const PROFIL_TUR = { // [adı, başlangıç boyu (mm; satılan boylar firmaya göre değişir), çoğul birim]
  golaL: ['Gola L profil (tezgah altı)', 4100], golaC: ['Gola C profil (ara)', 4100], golaD: ['Gola dikey profil', 4100], surguAlt: ['Sürgü alt rayı', 3000], surguUst: ['Sürgü üst rayı', 3000],
  surguTut: ['Sürgü kapak tutamak profili', 2700], boru: ['Askı borusu', 3000], led: ['LED profili ve kapağı', 2000], askiray: ['Üst dolap askı rayı', 2000], tac: ['Hazır taç', 2800],
};
const DISARIDAN = { led: 'LED ışık planı', askiray: 'Asma planı' }; // satılan boyu o sayfada yazılır
export function profilAyari(p) {
  const a = p.ayar?.profil && typeof p.ayar.profil === 'object' ? p.ayar.profil : {}, s = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(cok, Math.max(az, n)) : yok; };
  const boy = Object.fromEntries(Object.entries(PROFIL_TUR).map(([k, [, b]]) => [k, Math.round(s(a.boy?.[k], 500, 7000, b))]));
  boy.led = ledPlani({ ayar: p.ayar, moduller: [], oda: p.oda }).ayar.profil; boy.askiray = asmaAyari(p).ray;
  return { boy, gola: a.gola === 'dolap' ? 'dolap' : 'sira', testere: testerePayi(p), boruPay: s(a.boruPay, 0, 40, 0) };
}

// Tek odanın parçaları: [{ tur, ad, renk, boy, yer, no: [dolap no], ek (uzun hattın kaçıncı parçası) }]
function odaParcalari(p, A, oda) {
  const { no } = modulNumaralari(p), out = [], hat = [], G = golaAyari(p.ayar), n = m => no[m.id] || 0;
  const koy = (tur, boy, m, ek = {}) => { if (boy > 0) out.push({ tur, renk: '', boy: Math.round(boy), yer: DUVARLAR[m.duvar] || '', oda, no: [n(m)].filter(Boolean), ...ek }); };
  for (const m of p.moduller) {
    if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)) continue;
    const ps = parcalar(m), r = golaRengi(m, G);
    for (const q of ps) {
      if (q.gola === 'D') koy('golaD', q.sy, m, { renk: r?.ad || '', kod: r?.kod });
      else if (q.gola) { const k = yerelKutu(m, p.oda, q.x, q.x + q.sx, q.z, q.z + q.sz), x = k.x1 - k.x0 >= k.z1 - k.z0; hat.push({ tur: 'gola' + q.gola, renk: r?.ad || '', kod: r?.kod, y: Math.round(m.y + q.y), eks: x ? 'x' : 'z', c: x ? k.z0 : k.x0, a: x ? k.x0 : k.z0, b: x ? k.x1 : k.z1, m, kose: !!q.bakis || /lkose/.test(m.tip) }); }
      else if (q.ad === 'Askı borusu') koy('boru', Math.max(q.sx, q.sz) - A.boruPay, m);
    }
    if (m.kulp === 'gola' && !G.yeni && ps.some(q => q.mat === 'kapak')) for (let i = ps.filter(q => q.ad === 'Çekmece önü').length > 1 ? 2 : 1; i--;) koy(i ? 'golaC' : 'golaL', m.w, m);
    if (surguluMu(m)) { const s = SURGULER[m.onYuz][1], kp = ps.find(q => q.ad === 'Sürgü kapak'), iki = ps.filter(q => /^Sürgü (alt|üst) rayı$/.test(q.ad)); for (const q of iki) koy(/alt/.test(q.ad) ? 'surguAlt' : 'surguUst', q.sx, m); if (kp) for (let i = 0; i < 2 * s; i++) koy('surguTut', kp.sy, m); }
  }
  // gola: aynı hizada, uç uca gelen dolaplar tek hat olur; satılan boydan uzunsa dolapların birleştiği yerden eklenir
  hat.sort((x, y) => x.tur.localeCompare(y.tur) || x.renk.localeCompare(y.renk) || x.eks.localeCompare(y.eks) || x.y - y.y || x.c - y.c || x.a - y.a);
  const sira = [];
  for (const h of hat) { const s = sira.at(-1), o = s?.at(-1); if (A.gola === 'sira' && o && o.tur === h.tur && o.renk === h.renk && o.eks === h.eks && Math.abs(o.y - h.y) < 2 && Math.abs(o.c - h.c) < 2 && Math.abs(h.a - o.b) < 2) s.push(h); else sira.push([h]); }
  for (const s of sira) {
    const C = A.boy[s[0].tur], bolum = []; let g = [];
    for (const h of s) { if (g.length && h.b - g[0].a > C) { bolum.push(g); g = []; } g.push(h); }
    bolum.push(g);
    bolum.forEach((b, i) => { const duz = b.find(h => !h.kose)?.m, yer = DUVARLAR[(duz || b[0].m).duvar] || ''; koy(b[0].tur, b.at(-1).b - b[0].a, duz || b[0].m, { yer: duz || !yer ? yer : yer + ' köşesi', renk: b[0].renk, kod: b[0].kod, no: [...new Set(b.map(h => n(h.m)).filter(Boolean))], ...(bolum.length > 1 ? { ek: `${i + 1}/${bolum.length}` } : null), ...(b.some(h => h.kose) ? { kose: true } : null) }); }); // köşe dolabının yan kolu öbür duvardadır: hattın yeri düz dolaplardan okunur
  }
  if (p.ayar?.led || ledPlani(p).parca.length) for (const o of ledPlani(p).parca) if (!o.kavis) koy('led', o.boy, { duvar: o.duvar }, { no: o.moduller?.map?.(i => no[i.id || i] || 0).filter(Boolean) || [] });
  if (asmaAyari(p).yontem === 'ray') for (const w of asmaPlani(p)) for (const d of w.diziler) koy('askiray', d.boy, { duvar: w.duvar }, { no: d.dolaplar.map(x => x.no).filter(Boolean).sort((x, y) => x - y) });
  const T = taclar(p); if (T.ayar?.hazir) { for (const k of T.kosular) koy('tac', k.boy, k.ilk, { yer: DUVARLAR[k.duvar] || '', renk: T.ayar.ad || '' }); for (const k of T.donusler) koy('tac', k.boy, k.ilk, { renk: T.ayar.ad || '', not: 'yan dönüş' }); }
  return out;
}

// Bütün iş: { ayar, gruplar: [{ tur, ad, renk, cubuk, parca, cubuklar, metre, fire (yüzde) }] }
export function profilPlani(p) {
  projeAyarla(p.ayar);
  const A = profilAyari(p), hepsi = odaGorunumleri(p).flatMap(g => (projeAyarla(p.ayar), odaParcalari(g.proje, A, g.ad || ''))), gruplar = [];
  projeAyarla(p.ayar);
  for (const tur of Object.keys(PROFIL_TUR)) for (const renk of [...new Set(hepsi.filter(o => o.tur === tur).map(o => o.renk))]) {
    const C = A.boy[tur], ham = hepsi.filter(o => o.tur === tur && o.renk === renk), parca = [];
    for (const o of ham) { const k = Math.ceil((o.boy - 0.01) / C); if (k < 2) parca.push(o); else for (let i = 0, b = o.boy; i < k; i++, b -= C) parca.push({ ...o, boy: Math.min(C, b), ek: `${i + 1}/${k}` }); } // tek dolaptan uzun boy: çubuk boyunda eklenir
    parca.sort((a, b) => b.boy - a.boy).forEach((o, i) => { o.no2 = i + 1; });
    const cubuklar = cubukKes(parca, C, A.testere), metre = parca.reduce((t, o) => t + o.boy, 0);
    gruplar.push({ tur, ad: PROFIL_TUR[tur][0], renk, cubuk: C, parca, cubuklar, metre, fire: Math.round((1 - metre / (C * cubuklar.length)) * 100) });
  }
  return { ayar: A, gruplar };
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), met = mm => (mm / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 });
const cubukSvg = (c, C) => { let x = 0; const W = 1000, o = W / C; return `<svg viewBox="0 0 ${W} 46" role="img" aria-label="${c.parca.map(q => q.boy).join(' + ')} mm, kalan ${c.kalan}"><rect x="0" y="3" width="${W}" height="40" fill="#eef1f4" stroke="#aab4be"/>${c.parca.map(q => { const w = q.boy * o, s = `<rect x="${(x * o).toFixed(1)}" y="3" width="${w.toFixed(1)}" height="40" fill="#cfdcea" stroke="#40576e"/>${w > 46 ? `<text x="${(x * o + w / 2).toFixed(1)}" y="30" text-anchor="middle" font-size="19" fill="#1d2a36">${w > 75 ? `<tspan font-weight="700">${q.no2}</tspan> · ` : ''}${q.boy}</text>` : ''}`; x += q.boy + 3; return s; }).join('')}</svg>`; };
export function profilSayfa(p, firma = {}) {
  const R = profilPlani(p), A = R.ayar, b = p.bilgi || {}, tarih = new Date().toLocaleDateString('tr-TR'), cok = (p.odalar?.length || 0) > 1;
  const bas = y => `<header><h1>${kac(p.ad)}<small>${kac([b.musteri, b.adres].filter(Boolean).join(' · '))}</small></h1><span>${y}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  if (!R.gruplar.length) return `<section class="sayfa maliyet">${bas('Profil ve boru kesimi')}<p>Bu işte boydan kesilecek profil ya da boru yok. Gola, sürgülü kapak, askı borusu, LED ışığı ya da askı rayı kullanınca burada listelenir.</p></section>`;
  const golaVar = R.gruplar.some(g => /^gola[LC]$/.test(g.tur)), boruVar = R.gruplar.some(g => g.tur === 'boru'), turler = [...new Set(R.gruplar.map(g => g.tur))];
  const sayi = (k, ad, v, ek) => `<label class="alan"><span>${ad}</span><input type="number" inputmode="numeric" data-pf="${k}" value="${v}" ${ek}><em>mm</em></label>`;
  const form = `<form class="kagitAyar yazdirma" onsubmit="return false">${golaVar ? `<label class="alan genis"><span>Gola nasıl takılacak</span><select data-pf="gola"><option value="sira"${A.gola === 'sira' ? ' selected' : ''}>Sıra boyunca tek parça</option><option value="dolap"${A.gola === 'dolap' ? ' selected' : ''}>Her dolaba ayrı parça</option></select></label>` : ''}${turler.filter(t => !DISARIDAN[t]).map(t => sayi('boy.' + t, `${PROFIL_TUR[t][0].replace(/ \(.*/, '')}: satılan boy`, A.boy[t], 'min="500" max="7000" step="50"')).join('')}${sayi('testere', 'Testere payı', A.testere, 'min="0" max="10" step="0.5"')}${boruVar ? sayi('boruPay', 'Borudan düşülecek flanş payı', A.boruPay, 'min="0" max="40"') : ''}</form>`;
  const dis = turler.filter(t => DISARIDAN[t]);
  const ozet = `<div class="tabloKap"><table class="maliyetTablo tzTablo"><thead><tr><th>Malzeme</th><th>Renk</th><th>Satılan boy</th><th>Alınacak</th><th>Net</th><th>Artan</th></tr></thead><tbody>${R.gruplar.map(g => `<tr><td>${g.ad}</td><td>${kac(g.renk) || '—'}</td><td>${met(g.cubuk)} m</td><td><b>${g.cubuklar.length} boy</b></td><td>${met(g.metre)} m</td><td>%${g.fire}</td></tr>`).join('')}</tbody></table></div>`;
  return `<section class="sayfa maliyet">${bas('Profil ve boru kesimi')}${form}<h2 class="araBaslik">Alınacaklar</h2>${ozet}
    <p class="aciklama">Satılan boyları kendi aldığınız ürüne göre yazın; başlangıç değerleri örnektir.${dis.length ? ` ${dis.map(t => `${PROFIL_TUR[t][0]} boyu “${DISARIDAN[t]}” sayfasında yazılır`).join('; ')}.` : ''}${boruVar && !A.boruPay ? ' Askı borusu iki yan arasındaki net ölçüdür; flanşınız pay istiyorsa kutuya yazın.' : ''}</p></section>`
    + `<section class="sayfa maliyet pfSayfa">${bas('Kesilecek parçalar')}${R.gruplar.map(g => `<div class="pfGrup"><h2 class="araBaslik">${g.ad}${g.renk ? ' · ' + kac(g.renk) : ''}</h2>
      <p><b>${g.cubuklar.length} boy × ${met(g.cubuk)} m</b> · ${g.parca.length} parça</p>
      <div class="pfCubuklar">${g.cubuklar.map((c, i) => `<div class="pfCubuk"><b>${i + 1}</b>${cubukSvg(c, g.cubuk)}<span>kalan ${c.kalan}</span></div>`).join('')}</div>
      <div class="tabloKap"><table class="maliyetTablo tzTablo"><thead><tr><th>Parça</th><th>Boy</th><th>Yeri</th><th>Dolap no</th><th>Not</th></tr></thead><tbody>${g.parca.map(o => `<tr><td><b>${o.no2}</b></td><td><b>${o.boy} mm</b></td><td>${kac([cok ? o.oda : '', o.yer].filter(Boolean).join(' · '))}</td><td>${o.no.join(', ') || '—'}</td><td>${[o.ek ? `ekli: ${o.ek}` : '', o.kose ? 'köşede öbür kola birleşir' : '', o.not || ''].filter(Boolean).join('; ') || '—'}</td></tr>`).join('')}</tbody></table></div>
      ${/^gola[LC]$/.test(g.tur) ? `<p class="aciklama">${A.gola === 'sira' ? 'Boylar, uç uca gelen dolapların toplamıdır; ek yeri iki dolabın birleştiği yerdedir. Açıkta kalan uca profil kapağı takılır, bu ucu yerinde ölçüp kesin.' : 'Her dolabın profili kendi genişliğindedir.'}${g.parca.some(o => o.kose) ? ' L köşede iki kol iç köşede buluşur; köşe parçanıza ya da 45° kesime göre payı yerinde verin.' : ''}</p>` : ''}</div>`).join('')}</section>`;
}
// Hırdavat ve siparişteki satırın yanına yazılan “kaç boy” notu: { hırdavat anahtarı: metin }
export function profilNotlari(p) {
  const R = profilPlani(p), G = golaAyari(p.ayar), out = {}, y = l => l.map(g => `${g.cubuklar.length} boy × ${met(g.cubuk)} m`).join(' + '), bul = t => R.gruplar.filter(g => g.tur === t);
  for (const g of R.gruplar) if (/^gola/.test(g.tur) && G.yeni) out[`gola|${g.tur.slice(4)}|${g.parca[0].kod}`] = y([g]);
  if (!G.yeni && (bul('golaL').length || bul('golaC').length)) out.gola = y([...bul('golaL'), ...bul('golaC')]);
  if (bul('surguAlt').length) out.surguRay = `alt ${y(bul('surguAlt'))}, üst ${y(bul('surguUst'))}`;
  if (bul('surguTut').length) out.surguProfil = y(bul('surguTut'));
  if (bul('boru').length) out.askiboru = y(bul('boru'));
  return out;
}
