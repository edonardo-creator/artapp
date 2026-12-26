// Zemin eğimi: odanın köşelerinde ve duvar ortalarında lazer çizgisinden yere ölçülen uzunluklardan yerin en yüksek noktası, her dolabın ayak boyu ve
// bazanın yere alıştırma payı. Çizimdeki zemin düz kalır; bu sayfa farkı yazar. 3B kütüphaneye bağlı değildir.
// Kayıt odanın kendindedir: p.oda.kot = { nokta: { 'arka-sol': mm, … }, kaplama: mm, ayakCok: mm }
import { TANIM, TABANSIZ, BAZA } from './moduller.js';
import { kutu } from './yerlesim.js';
import { bazaKosulari } from './ortak.js';
import { modulNumaralari } from './kesim.js';

// Nokta: ad, odadaki yeri (genişliğin ve derinliğin kesri)
export const NOKTALAR = {
  'arka-sol': ['Arka sol köşe', 0, 0], arka: ['Arka duvar ortası', 0.5, 0], 'arka-sag': ['Arka sağ köşe', 1, 0],
  sol: ['Sol duvar ortası', 0, 0.5], orta: ['Odanın ortası', 0.5, 0.5], sag: ['Sağ duvar ortası', 1, 0.5],
  'on-sol': ['Ön sol köşe', 0, 1], on: ['Ön duvar ortası', 0.5, 1], 'on-sag': ['Ön sağ köşe', 1, 1],
};
export const ONEMSIZ = 3, AYAK_PAYI = 20; // mm: ayakla kendiliğinden alınır · ayağın baza boyundan ne kadar fazla uzayabildiği (yazılmazsa)
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sinir = (v, az, cok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= az && n <= cok ? Math.round(n * 10) / 10 : null; };

export function kotAyari(p) {
  const k = p.oda?.kot || {}, nokta = {};
  for (const a of Object.keys(NOKTALAR)) { const v = sinir(k.nokta?.[a], 0, 3000); if (v != null) nokta[a] = v; }
  return { nokta, kaplama: sinir(k.kaplama, 0, 100) || 0, ayakCok: sinir(k.ayakCok, 30, 400) };
}
// Yerin kotu (mm; yukarı artı). Ölçülmeyen nokta, ölçülenlerden yakınlığına göre tahmin edilir. İkiden az ölçüde null.
export function kotFonksiyonu(p) {
  const { nokta } = kotAyari(p), o = p.oda, L = Object.entries(nokta).map(([a, v]) => ({ x: NOKTALAR[a][1] * o.w, z: NOKTALAR[a][2] * o.d, v: -v }));
  if (L.length < 2) return null;
  const N = {};
  for (const [a, [, fx, fz]] of Object.entries(NOKTALAR)) {
    if (nokta[a] != null) { N[fx + '|' + fz] = -nokta[a]; continue; }
    let t = 0, s = 0; for (const q of L) { const w = 1 / ((q.x - fx * o.w) ** 2 + (q.z - fz * o.d) ** 2); t += w * q.v; s += w; }
    N[fx + '|' + fz] = t / s;
  }
  const kes = v => Math.min(1, Math.max(0, v));
  return (x, z) => { // dört noktanın arasında doğrusal
    const u = kes(x / o.w) * 2, v = kes(z / o.d) * 2, i = Math.min(1, Math.floor(u)), j = Math.min(1, Math.floor(v)), a = u - i, b = v - j, n = (k, l) => N[k / 2 + '|' + l / 2];
    return n(i, j) * (1 - a) * (1 - b) + n(i + 1, j) * a * (1 - b) + n(i, j + 1) * (1 - a) * b + n(i + 1, j + 1) * a * b;
  };
}
const KENDI_AYAKLI = new Set(['buzdolabi', 'alt_solo', 'alt_camasir', 'alt_bulasik']); // kendi ayağıyla ayarlanan cihazlar
const yerde = m => ['alt', 'boy'].includes(TANIM[m.tip]?.sinif) && (m.y || 0) < 30 && !KENDI_AYAKLI.has(m.tip) && !TABANSIZ.has(m.tip);

// { enYuksek, enAlcak (dolapların altında), fark, baza, dolaplar: [{ m, no, az, cok (ayak boyu), fark }], bazalar: [{ duvar, boy, bas, orta, son, kes, h }], ayakCok, kisa: [no] }
export function kotSonuclari(p) {
  const K = kotFonksiyonu(p), a = kotAyari(p), D = p.moduller.filter(yerde);
  if (!K || !D.length) return null;
  const { no } = modulNumaralari(p), kose = m => { const k = kutu(m, p.oda); return [K(k.x0, k.z0), K(k.x1, k.z0), K(k.x0, k.z1), K(k.x1, k.z1)]; };
  const her = D.map(m => [m, kose(m)]), enYuksek = Math.max(...her.flatMap(x => x[1])), enAlcak = Math.min(...her.flatMap(x => x[1]));
  const dolaplar = her.map(([m, k]) => { const l = k.map(v => Math.round(BAZA + a.kaplama + enYuksek - v)); return { m, no: no[m.id] || '', az: Math.min(...l), cok: Math.max(...l), fark: Math.max(...l) - Math.min(...l) }; }).sort((x, y) => (x.no || 999) - (y.no || 999));
  // Baza, kaplamanın üstüne basar: boyu ayağın kaplamasız boyudur
  const bazalar = bazaKosulari(p).map(b => {
    const yatay = b.duvar === 'arka' || b.duvar === 'on', z = b.duvar === 'arka' || b.duvar === 'sol' ? b.on : (yatay ? p.oda.d : p.oda.w) - b.on;
    const l = [0, 0.25, 0.5, 0.75, 1].map(f => { const u = b.a0 + b.boy * f; return Math.round(b.h + enYuksek - (yatay ? K(u, z) : K(z, u))); });
    return { duvar: b.duvar, boy: b.boy, h: b.h, bas: l[0], orta: l[2], son: l[4], kes: Math.max(...l), fark: Math.max(...l) - Math.min(...l) };
  });
  const ayakCok = a.ayakCok || BAZA + AYAK_PAYI;
  return { enYuksek, enAlcak, fark: Math.round(enYuksek - enAlcak), baza: BAZA, kaplama: a.kaplama, dolaplar, bazalar, ayakCok, kisa: dolaplar.filter(d => d.cok > ayakCok) };
}
const DUVAR = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar', ada: 'Ada' };
const bazaYazisi = b => `${DUVAR[b.duvar] || b.duvar}, ${b.boy} mm`;

// Montaj kartına giden kısa notlar
export function kotNotlari(p) {
  const S = kotSonuclari(p); if (!S || S.fark <= ONEMSIZ && !S.kaplama) return [];
  const en = S.dolaplar.reduce((a, d) => d.az < a.az ? d : a), cok = S.dolaplar.reduce((a, d) => d.cok > a.cok ? d : a);
  return [`Yer ${S.fark} mm kaçık. ${en.no ? en.no + ' numaralı dolaptan' : 'En yüksek yerden'} başlayın: ayağı ${en.az} mm. En uzun ayak ${cok.no ? cok.no + ' numaralı dolapta ' : ''}${cok.cok} mm.`,
    ...(S.kisa.length ? [`Ayak yetmiyor (en çok ${S.ayakCok} mm): ${S.kisa.map(d => d.no || TANIM[d.m.tip].ad).join(', ')} numaralı dolapta altına takoz koyun ya da uzun ayak alın.`] : []),
    ...S.bazalar.filter(b => b.fark > ONEMSIZ || b.kes > b.h).map(b => `Baza (${bazaYazisi(b).toLocaleLowerCase('tr')}): ${b.kes} mm yüksek kesin, altını yere alıştırın (başta ${b.bas}, ortada ${b.orta}, sonda ${b.son}).`)];
}
export function kotMaddeleri(p) {
  const S = kotSonuclari(p); if (!S) return [];
  const enBaza = Math.max(0, ...S.bazalar.map(b => b.kes - b.h));
  return [...(S.kisa.length ? [{ tur: 'uyari', mesaj: `Yer ${S.fark} mm kaçık: ${S.kisa.length} dolabın ayağı ${S.ayakCok} mm'yi aşıyor. Ayrıntısı “Zemin eğimi” sayfasında.` }] : []),
    ...(enBaza > ONEMSIZ ? [{ tur: 'uyari', mesaj: `Yer kaçık olduğu için baza ${enBaza} mm kısa kalır; daha yüksek kesip yere alıştırın. Ayrıntısı “Zemin eğimi” sayfasında.` }] : [])];
}

// Odanın üstten görünüşü: noktalar, dolaplar ve ayak boyları
function planSvg(p, S) {
  const { w, d } = p.oda, a = kotAyari(p), W = 640, o = W / w, H = d * o, pay = 46, r = v => (v * o).toFixed(1), taban = S ? S.enYuksek : Math.max(...Object.values(a.nokta).map(v => -v), -Infinity);
  const ton = f => f <= ONEMSIZ ? '#dfe9e2' : f <= 10 ? '#f6e7c4' : '#f3c9a6';
  return `<svg class="ktSvg" viewBox="${-pay} ${-pay} ${W + 2 * pay} ${(H + 2 * pay).toFixed(0)}" role="img" aria-label="Odanın üstten görünüşü"><rect class="ktOda" x="0" y="0" width="${W}" height="${H.toFixed(1)}"/>
    ${(S?.dolaplar || []).map(x => { const k = kutu(x.m, p.oda), g = (k.x1 - k.x0) * o, y = (k.z1 - k.z0) * o; return `<rect class="ktDolap" style="fill:${ton(x.cok - S.baza - S.kaplama)}" x="${r(k.x0)}" y="${r(k.z0)}" width="${g.toFixed(1)}" height="${y.toFixed(1)}"/>${x.no ? `<text class="ktNo" x="${r((k.x0 + k.x1) / 2)}" y="${(((k.z0 + k.z1) / 2) * o + 6).toFixed(1)}">${x.no}</text>` : ''}`; }).join('')}
    ${Object.entries(NOKTALAR).filter(([k]) => a.nokta[k] != null).map(([k, [, fx, fz]]) => { const f = Math.round(taban + a.nokta[k]), x = fx * W, y = fz * H; return `<circle class="ktNokta" cx="${x}" cy="${y.toFixed(1)}" r="7"/><text class="ktYazi" x="${x}" y="${(fz === 1 ? y + 32 : fz === 0 ? y - 16 : y + 30).toFixed(1)}">${f > 0 ? '−' + f : f < 0 ? '+' + -f : '0'}</text>`; }).join('')}</svg>`;
}

export function kotSayfa(p) {
  const a = kotAyari(p), S = kotSonuclari(p), n = Object.keys(a.nokta).length, tarih = new Date().toLocaleDateString('tr-TR'), yerdeVar = p.moduller.some(yerde);
  const gir = (k, ad) => `<label class="alan"><span>${ad}</span><input type="number" data-kt="nokta.${k}" value="${a.nokta[k] ?? ''}" min="0" max="3000" step="1" inputmode="numeric"><em>mm</em></label>`;
  let h = `<section class="sayfa maliyet zemin"><header><h1>${kac(p.ad)}</h1><span>Zemin eğimi ve ayak ayarı</span><span>${tarih}</span></header>
    <p class="aciklama yazdirma"><b>Nasıl ölçülür.</b> Lazer teraziyi odaya kurun, yatay çizgi bütün duvarlara vursun. Her noktada çizgiden yere kadar olan uzunluğu ölçüp yazın. Dört köşe yeter; duvar ortalarını da yazarsanız sonuç doğrulaşır. Yazmadığınız nokta öbürlerinden tahmin edilir.</p>
    <div class="ktGir yazdirma">${Object.entries(NOKTALAR).map(([k, [ad]]) => gir(k, ad)).join('')}</div>
    <div class="kagitAyar yazdirma"><label class="alan"><span>Sonradan döşenecek kaplama</span><input type="number" data-kt="kaplama" value="${a.kaplama || ''}" placeholder="0" min="0" max="100" step="1"><em>mm</em></label>
      <label class="alan"><span>Ayak en çok kaç mm uzar</span><input type="number" data-kt="ayakCok" value="${a.ayakCok || ''}" placeholder="${BAZA + AYAK_PAYI}" min="30" max="400" step="1"><em>mm</em></label></div>`;
  if (n < 2) return h + `<p class="aciklama">En az iki noktayı yazınca sonuç burada görünür.</p></section>`;
  h += planSvg(p, S) + `<p class="aciklama">Sayılar yerin en yüksek yere göre kaç mm aşağıda (−) olduğunu gösterir.</p>`;
  if (!S) return h + `<p class="aciklama">${yerdeVar ? '' : 'Çizimde yerde duran dolap yok. '}Dolap koyunca ayak boyları burada yazar.</p></section>`;
  const en = S.dolaplar.reduce((x, d) => d.az < x.az ? d : x);
  return h + `<p><b>${S.fark <= ONEMSIZ ? 'Yer düz sayılır.' : `Dolapların altında yer ${S.fark} mm kaçık.`}</b> ${S.fark > ONEMSIZ ? `Montaja ${en.no ? `<b>${en.no}</b> numaralı dolaptan` : 'en yüksek yerdeki dolaptan'} başlayın; öbürleri onun yüksekliğine kaldırılır, tezgah düz olur.` : ''}</p>
    ${S.kisa.length ? `<p class="cySonuc kotu"><b>Ayak yetmiyor:</b> ${S.kisa.map(d => d.no || kac(TANIM[d.m.tip].ad)).join(', ')} numaralı dolapta ayak ${S.ayakCok} mm'den uzun olmalı. Altına takoz koyun ya da uzun ayak alın.</p>` : ''}
    <table class="maliyetTablo cyTablo"><thead><tr><th>No</th><th>Dolap</th><th class="sag">En kısa ayak</th><th class="sag">En uzun ayak</th></tr></thead><tbody>${S.dolaplar.map(d => `<tr><td><b>${d.no}</b></td><td>${kac(TANIM[d.m.tip].ad)}</td><td class="sag">${d.az}</td><td class="sag${d.cok > S.ayakCok ? ' cyAz' : ''}">${d.cok}</td></tr>`).join('')}</tbody></table>
    ${S.bazalar.length ? `<h2 class="araBaslik">Baza</h2><table class="maliyetTablo cyTablo"><thead><tr><th>Baza</th><th class="sag">Çizimde</th><th class="sag">Kesilecek yükseklik</th><th class="sag">Başta</th><th class="sag">Ortada</th><th class="sag">Sonda</th></tr></thead><tbody>${S.bazalar.map(b => `<tr><td>${bazaYazisi(b)}</td><td class="sag">${b.h}</td><td class="sag"><b>${b.kes}</b></td><td class="sag">${b.bas}</td><td class="sag">${b.orta}</td><td class="sag">${b.son}</td></tr>`).join('')}</tbody></table>
    <p class="aciklama">Bazayı “kesilecek yükseklik”te kesin, altını yere göre çizip alıştırın. Baş ve son, arka ve ön duvarda soldan sağa; sol ve sağ duvarda arkadan öne doğrudur.</p>` : ''}
    <p class="aciklama">Kesim listesindeki baza ölçüsü değişmez; farkı elle düzeltin. Bulaşık makinesi, buzdolabı gibi cihazlar kendi ayağıyla ayarlanır. Ayak boyuna sonradan döşenecek kaplama eklenir. Notlar montaj kartında da yazar.</p></section>`;
}
