// Asma planı: üst dolapların askı rayı ve dübel yerleri, duvara binen yük, ray kesimi ve duvara bağlanacak boy dolaplar.
// Dübel başına yükler genel kabuldür, ürünün kendi değeri esastır. 3B kütüphaneye bağlı değildir.
import { TANIM, T, projeAyarla, tezgahUstuMu } from './moduller.js';
import { DUVARLAR, DUVAR_LISTE, duvarBoyu } from './yerlesim.js';
import { modulNumaralari } from './kesim.js';
import { askiYuku } from './kapakagirlik.js';
import { profilBol, testerePayi } from './led.js';
import { odaGorunumleri } from './odalar.js';

// Duvar türü: [adı, dübel başına en çok yük (kg), nasıl bağlanır]
export const DUVAR_TURU = {
  tugla: ['Delikli tuğla', 20, 'Kimyasal dübel ya da uzun çerçeve dübeli kullanın; delerken darbeyi kapatın.'],
  dolu: ['Dolu tuğla', 30, 'En az 10 × 80 mm dübel ve vida.'],
  beton: ['Beton', 40, 'En az 10 × 60 mm dübel ve vida.'],
  gaz: ['Gazbeton', 15, 'Gazbetona özel dübel ya da kimyasal dübel kullanın.'],
  alci: ['Alçıpan', 0, 'Alçı levhaya dübel tutunmaz: vida duvarın içindeki profile ya da ahşap takviyeye girmelidir. Takviyesiz duvara asmayın.'],
};
const YASAK = 70, TESISAT = { priz: 'priz', anahtar: 'anahtar', su_giris: 'su', gider: 'gider', dogalgaz: 'doğalgaz' }; // noktanın altından ve üstünden kablo ya da boru iner: iki yanında bu kadar (mm) delinmez
const DUBEL_ARA = 500, PROFIL_ARA = 400, RAY_UC = 20, KENAR = 40;
const sinir = (v, az, cok, d) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= az && n <= cok ? Math.round(n) : d; };
export function asmaAyari(p) {
  const a = p?.ayar?.asma || {}, duvar = {}, kg = {};
  for (const d of DUVAR_LISTE) { duvar[d] = DUVAR_TURU[a.duvar?.[d]] ? a.duvar[d] : 'tugla'; kg[d] = duvar[d] === 'alci' ? 30 : sinir(a.kg?.[d], 5, 200, DUVAR_TURU[duvar[d]][1]); }
  return { yontem: a.yontem === 'tek' ? 'tek' : 'ray', pay: sinir(a.pay, 10, 200, 50), ray: sinir(a.ray, 500, 6000, 2000), duvar, kg };
}
const asilir = m => TANIM[m.tip]?.sinif === 'ust' && !!m.duvar && m.duvar !== 'ada' && !tezgahUstuMu(m) && !/^(davlumbaz|panel|kapama|dolgu|tv_raf|pet_yol|sal_lambri|gen_baslik)/.test(m.tip);
const baglanir = m => TANIM[m.tip]?.sinif === 'boy' && m.duvar && m.duvar !== 'ada' && m.y + m.h > 1500 && !/^(buzdolabi|panel|kapama|dolgu|duk_gondol)/.test(m.tip);

// Tek odanın planı: [{ duvar, L, dolaplar, diziler, noktalar: [{ no, x, y }], boy, uyari }]; x duvarın solundan (odanın içinden bakınca), y yerden
export function asmaPlani(p) {
  const A = asmaAyari(p), { no } = modulNumaralari(p), out = []; let sayi = 0;
  for (const d of DUVAR_LISTE) {
    const L = duvarBoyu(d, p.oda), ters = d === 'sol' || d === 'on', sol = m => Math.round(ters ? L - m.x - m.w : m.x), l = p.moduller.filter(m => m.duvar === d);
    const dolaplar = l.filter(asilir).map(m => ({ m, no: no[m.id] || 0, ad: TANIM[m.tip].ad, x: sol(m), w: Math.round(m.w), alt: Math.round(m.y), ust: Math.round(m.y + m.h), ...askiYuku(m, p) })).sort((a, b) => a.x - b.x || b.ust - a.ust);
    const boy = l.filter(baglanir).map(m => ({ no: no[m.id] || 0, ad: TANIM[m.tip].ad, x: sol(m), w: Math.round(m.w), ust: Math.round(m.y + m.h) })).sort((a, b) => a.x - b.x);
    if (!dolaplar.length && !boy.length) continue;
    const borular = l.filter(m => TESISAT[m.tip]).map(m => ({ x: sol(m) + m.w / 2, ad: TESISAT[m.tip] })), bosluk = l.filter(m => ['pencere', 'kapi', 'nis'].includes(m.tip)).map(m => ({ x0: sol(m), x1: sol(m) + m.w, y0: m.y, y1: m.y + m.h }));
    const engel = (x, y) => borular.find(b => Math.abs(b.x - x) < YASAK)?.ad || (bosluk.some(b => x > b.x0 - 40 && x < b.x1 + 40 && y > b.y0 - 40 && y < b.y1 + 40) ? 'boşluk' : '');
    const uyari = [], noktalar = [], diziler = [], alci = A.duvar[d] === 'alci', kg = A.kg[d];
    const nokta = (x, y, ad) => { const e = engel(x, y); if (e) uyari.push(`${ad}: ${Math.round(x)} mm'deki delik ${e === 'boşluk' ? 'pencere, kapı ya da nişe' : e + ' hattına'} denk geliyor; delmeden önce yerini değiştirin.`); noktalar.push({ no: ++sayi, x: Math.round(x), y: Math.round(y), engel: e }); return sayi; };
    if (A.yontem === 'tek') for (const o of dolaplar) {
      const n = o.w > 1200 ? 4 : o.aski > kg && !alci ? 3 : 2, a = o.x + T + KENAR, b = o.x + o.w - T - KENAR, y = o.ust - A.pay, ad = `No ${o.no}`; o.noktalar = [];
      for (let i = 0; i < n; i++) o.noktalar.push(nokta(a + (b - a) * i / (n - 1), y, ad));
      if (o.dolu / n > kg) uyari.push(`${ad}: askı başına ${Math.round(o.dolu / n)} kg düşer, dübel ${kg} kg taşır. Askı rayı kullanın ya da askı sayısını artırın.`);
    } else {
      for (const o of dolaplar) { const s = diziler.find(q => q.ust === o.ust && Math.abs(q.x1 - o.x) <= 5); if (s) { s.x1 = o.x + o.w; s.dolaplar.push(o); } else diziler.push({ ust: o.ust, x0: o.x, x1: o.x + o.w, dolaplar: [o] }); }
      for (const s of diziler) {
        s.y = s.ust - A.pay; s.bas = s.x0 + RAY_UC; s.boy = s.x1 - s.x0 - 2 * RAY_UC; s.dolu = s.dolaplar.reduce((t, o) => t + o.dolu, 0);
        const a = s.bas + KENAR, b = s.bas + s.boy - KENAR, n = Math.max(2, Math.ceil((b - a) / (alci ? PROFIL_ARA : DUBEL_ARA)) + 1, Math.ceil(s.dolu / kg)), ad = `No ${s.dolaplar.map(o => o.no).join(', ')} rayı`; s.noktalar = [];
        for (let i = 0; i < n; i++) {
          let x = a + (b - a) * i / (n - 1);
          if (!alci && engel(x, s.y)) for (let k = 10; k <= 200; k += 10) { const y = [x + k, x - k].find(v => v >= a && v <= b && !engel(v, s.y)); if (y != null) { x = y; break; } }
          s.noktalar.push(nokta(x, s.y, ad));
        }
        s.yuk = Math.round(s.dolu / n);
      }
    }
    out.push({ duvar: d, L, dolaplar, diziler, noktalar, boy, uyari, tur: A.duvar[d], kg });
  }
  return out;
}
export const asmaRaylari = (plan, boy, testere = 3) => profilBol(plan.flatMap(w => w.diziler.map(s => s.boy)), boy, testere);

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tablo = (bas, sat) => `<div class="tabloKap"><table class="maliyetTablo tzTablo"><thead><tr>${bas.map(b => `<th>${b}</th>`).join('')}</tr></thead><tbody>${sat.map(s => `<tr>${s.map(h => `<td>${h}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
export function asmaSayfa(p, firma = {}, cizim = () => '') {
  const A = asmaAyari(p), b = p.bilgi || {}, tarih = new Date().toLocaleDateString('tr-TR'), sec = (l, v) => l.map(([k, y]) => `<option value="${k}"${k === v ? ' selected' : ''}>${y}</option>`).join('');
  const baslik = alt => `<header><h1>${kac(p.ad)}<small>${kac([b.musteri, b.adres].filter(Boolean).join(' · '))}</small></h1><span>${alt}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  const odalar = odaGorunumleri(p).map(g => ({ ad: g.ad, q: g.proje, W: (projeAyarla(p.ayar), asmaPlani(g.proje)) })).filter(o => o.W.length), hepsi = odalar.flatMap(o => o.W);
  const form = `<form class="kagitAyar yazdirma" onsubmit="return false"><label class="alan genis"><span>Nasıl asılacak</span><select data-asma="yontem">${sec([['ray', 'Askı rayı (boydan boya)'], ['tek', 'Tek tek askı']], A.yontem)}</select></label>
    <label class="alan"><span>Delik dolabın üstünden</span><input type="number" data-asma="pay" value="${A.pay}" min="10" max="200" inputmode="numeric"><em>mm</em></label>
    ${A.yontem === 'ray' ? `<label class="alan"><span>Satılan ray boyu</span><input type="number" data-asma="ray" value="${A.ray}" min="500" max="6000" inputmode="numeric"><em>mm</em></label>` : ''}</form>`;
  if (!hepsi.length) return `<section class="sayfa maliyet">${baslik('Asma planı')}${form}<p class="aciklama">Çizimde duvara asılacak dolap yok.</p></section>`;
  const C = asmaRaylari(hepsi, A.ray, testerePayi(p)), nk = hepsi.reduce((t, w) => t + w.noktalar.length, 0), kg = hepsi.reduce((t, w) => t + w.dolaplar.reduce((a, o) => a + o.dolu, 0), 0);
  let h = '', ilk = true;
  for (const o of odalar) for (const w of o.W) {
    const [, , nasil] = DUVAR_TURU[w.tur], nl = w.noktalar, yer = l => l.map(n => nl.find(q => q.no === n)).map(q => `${q.x}${q.engel ? ' <b class="eksik">!</b>' : ''}`).join(' · ');
    h += `<section class="sayfa maliyet tsSayfa asma">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}Asma planı · ${DUVARLAR[w.duvar]}`)}${ilk ? form : ''}
      ${ilk && nk ? `<p><b>${nk} dübel</b> · dolaplar dolu hâlde yaklaşık ${kg} kg${C.length ? ` · ${C.length} boy ray (${A.ray} mm)` : ''}</p>` : ''}
      <form class="kagitAyar yazdirma" onsubmit="return false"><label class="alan genis"><span>${DUVARLAR[w.duvar]} neden yapılmış</span><select data-asma="duvar.${w.duvar}">${sec(Object.entries(DUVAR_TURU).map(([k, v]) => [k, v[0]]), w.tur)}</select></label>${w.tur === 'alci' ? '' : `<label class="alan"><span>Dübel en çok taşır</span><input type="number" data-asma="kg.${w.duvar}" value="${w.kg}" min="5" max="200" inputmode="numeric"><em>kg</em></label>`}</form>
      ${cizim(o.q, w.duvar, w)}
      ${w.uyari.length ? `<ul class="duzListe">${w.uyari.map(u => `<li><b>Dikkat:</b> ${kac(u)}</li>`).join('')}</ul>` : ''}
      ${w.diziler.length ? `<h2 class="araBaslik">Askı rayı</h2>${tablo(['Dolaplar', 'Ray başlar', 'Ray boyu', 'Delik yerden', 'Delikler duvarın solundan', 'Delik başına'], w.diziler.map(s => ['No ' + s.dolaplar.map(x => x.no).join(', '), s.bas + ' mm', s.boy + ' mm', `<b>${s.y} mm</b>`, yer(s.noktalar), s.yuk + ' kg']))}` : ''}
      ${w.dolaplar.length ? `<h2 class="araBaslik">Dolaplar</h2>${tablo(['No', 'Dolap', 'Soldan', 'Altı yerden', 'Üstü yerden', 'Boş', 'Dolu', ...(A.yontem === 'tek' ? ['Delik yerden', 'Delikler soldan'] : [])], w.dolaplar.map(x => [`<b>${x.no}</b>`, kac(x.ad), x.x, x.alt, x.ust, x.bos + ' kg', x.dolu + ' kg', ...(A.yontem === 'tek' ? [`<b>${x.ust - A.pay}</b>`, yer(x.noktalar)] : [])]))}
      <p class="aciklama">${DUVAR_TURU[w.tur][0]}: ${nasil}</p>` : ''}
      ${w.boy.length ? `<h2 class="araBaslik">Duvara bağlanacak boy dolaplar</h2><p>${w.boy.map(x => `No ${x.no} ${kac(x.ad)} (soldan ${x.x}, üstü ${x.ust} mm)`).join('; ')}. Devrilmesin diye üstünden iki köşebentle duvara bağlayın.</p>` : ''}
      ${ilk ? '<p class="aciklama">Ölçüler odanın içinden bakınca duvarın solundan ve bitmiş zeminden, mm. Önce lazerle delik çizgisini çekin, köşedeki dolaptan başlayın. Delik payını aldığınız askının kutusundan yazın. Dübel yükleri genel kabuldür, dübelin kendi değeri esastır. Delmeden önce duvarı boru ve kablo dedektörüyle tarayın: çizimde olmayan hat burada görünmez.</p>' : ''}</section>`;
    ilk = false;
  }
  if (C.length) h += `<section class="sayfa maliyet">${baslik('Askı rayı kesimi')}${tablo(['Ray', 'Kesilecek boylar (mm)', 'Kalan'], C.map((c, i) => [i + 1, c.parca.join(' + '), c.kalan]))}<p class="aciklama">Satılan boydan uzun ray ekli takılır; ek yerinin iki yanına da birer dübel koyun.</p></section>`;
  projeAyarla(p.ayar);
  return h;
}
