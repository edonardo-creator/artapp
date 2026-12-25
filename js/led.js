// LED ışık planı: üst dolap altı, raf, panel arkası ve baza ışıkları. Şerit metresi, profil boyları, güç ve trafo çizimden hesaplanır.
// Her ışık türü ayrı bir hattır (ayrı açılır), kendi trafosu ve kumandası olur. Şerit gücü, gerilim ve profil boyu alınan ürüne göre yazılır.
import { TANIM, parcalar, projeAyarla, MOBILYA, tezgahUstuMu, BAZA } from './moduller.js';
import { DUVARLAR, DUVAR_LISTE, duvarBoyu } from './yerlesim.js';
import { modulNumaralari } from './kesim.js';
import { odaGorunumleri } from './odalar.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const LED_YER = { tezgah: 'Dolap altı (tezgah ışığı)', raf: 'Raf ışığı', panel: 'Panel arkası', baza: 'Baza ışığı' };
export const LED_KUMANDA = { anahtar: 'Duvar anahtarı', dokunma: 'Dokunmatik düğme', hareket: 'Hareket sensörü', el: 'El hareketi sensörü', uzaktan: 'Uzaktan kumanda' };
const ILK_KUMANDA = { tezgah: 'el', raf: 'dokunma', panel: 'uzaktan', baza: 'hareket' };
const TRAFOLAR = [15, 30, 60, 100, 150], PAY = 1.2; // W; trafo en çok %83 yüklenir
const BESLEME = { 12: 5000, 24: 10000 }; // şeridin tek uçtan beslenebildiği en uzun boy (mm, yaygın ürünler)

const sinirla = (v, a, b, d) => { v = Number(v); return Number.isFinite(v) && v > 0 ? Math.min(b, Math.max(a, v)) : d; };
export function ledAyari(ayar = {}) {
  const l = ayar.ledPlan && typeof ayar.ledPlan === 'object' ? ayar.ledPlan : {}, k = l.kumanda && typeof l.kumanda === 'object' ? l.kumanda : {};
  return { watt: sinirla(l.watt, 2, 30, 9.6), volt: Number(l.volt) === 12 ? 12 : 24, profil: Math.round(sinirla(l.profil, 500, 6000, 3000)), teklif: !!l.teklif,
    kumanda: Object.fromEntries(Object.keys(LED_YER).map(y => [y, Object.hasOwn(LED_KUMANDA, k[y]) ? k[y] : ILK_KUMANDA[y]])) };
}

// Üst dolabın hemen altı buzdolabı ya da boy dolapla doluysa oraya tezgah ışığı konmaz
export const altiDolu = (p, m) => p.moduller.some(o => o !== m && o.duvar === m.duvar && TANIM[o.tip]?.sinif === 'boy' && o.y + o.h > m.y - 150 && Math.min(o.x + o.w, m.x + m.w) - Math.max(o.x, m.x) > m.w / 2);

// Altında tezgah ışığı olan üst dolap mı (gömme LED kanalı da buna bakar)
export const tezgahIsikli = (p, m) => !!p.ayar?.led && TANIM[m.tip]?.sinif === 'ust' && !m.tip.startsWith('davlumbaz') && !MOBILYA.test(m.tip) && !tezgahUstuMu(m) && m.y >= 1100 && m.y <= 1900 && !altiDolu(p, m);

// Bir odanın ışık parçaları: { yer, duvar, x (duvar boyunca başlangıç), y (yerden), boy, dik, moduller: [no], kosede }
export function ledParcalari(p) {
  projeAyarla(p.ayar);
  const no = modulNumaralari(p).no, ham = [];
  for (const m of p.moduller) {
    const t = TANIM[m.tip]; if (!t || !['alt', 'ust', 'boy'].includes(t.sinif)) continue;
    const ekle = (yer, x, y, boy, ek) => { if (boy >= 50) ham.push({ yer, duvar: m.duvar, x: m.x + x, y: m.y + y, boy: Math.round(boy), z: m.duvar === 'ada' ? m.id : (m.one || 0) + (ek?.on ?? m.d), moduller: [no[m.id] || 0], ...ek }); };
    if (tezgahIsikli(p, m)) {
      const kol = m.tip === 'ust_lkose' ? m.kol || 330 : 0; // L köşede ışık, iki kolun ön kenarında
      ekle('tezgah', kol, 0, m.w - kol, kol ? { on: kol } : {});
      if (kol) ekle('tezgah', kol, 0, m.d - kol, { yanda: true, ciz: 0 });
    }
    const ps = m.icLed || m.arkaIsik || (p.ayar?.ledBaza && m.y < 50) ? parcalar(m) : [];
    for (const q of ps) {
      if (q.ad === 'Raf ışığı') ekle('raf', q.x, q.y, q.sx, { tek: true });
      else if (q.ad === 'Panel ışığı') ekle('panel', q.x, q.y, Math.max(q.sx, q.sy), { tek: true, dik: q.sy > q.sx });
      else if (q.ad === 'Baza' && p.ayar?.ledBaza && !MOBILYA.test(m.tip)) {
        if (q.sekil) ekle('baza', 0, BAZA, Math.PI / 2 * q.rx, { yanda: true, kavis: true, ciz: m.w });
        else if (q.z + q.sz < m.d - 200 && q.x > 0) continue; // önden görünmeyen baza parçası
        else if (q.sx >= 100 && !(m.tip.endsWith('_lkose') && q.x > 0)) ekle('baza', q.x, BAZA, m.tip.endsWith('_lkose') ? q.sx - (q.z + q.sz) : q.sx, { on: q.z + q.sz, ...(m.tip.endsWith('_lkose') ? { x0: q.z + q.sz } : {}) });
        else if (m.tip.endsWith('_lkose')) ekle('baza', q.x + q.sx, BAZA, q.sz, { yanda: true, ciz: 0 });
      }
    }
  }
  for (const o of ham) if (o.x0) o.x += o.x0;
  // Aynı hizada yan yana duranlar tek parça şerit olur
  const l = [], sirali = ham.filter(o => !o.tek && !o.yanda).sort((a, b) => a.yer.localeCompare(b.yer) || a.duvar.localeCompare(b.duvar) || String(a.z).localeCompare(String(b.z)) || a.y - b.y || a.x - b.x);
  for (const o of sirali) {
    const s = l.at(-1);
    if (s && s.yer === o.yer && s.duvar === o.duvar && s.z === o.z && s.y === o.y && Math.abs(s.x + s.boy - o.x) < 5) { s.boy += o.boy; s.moduller.push(...o.moduller); } else l.push({ ...o, moduller: [...o.moduller] });
  }
  const sira = Object.keys(LED_YER);
  return [...l, ...ham.filter(o => o.tek || o.yanda)].map(o => ({ ...o, moduller: [...new Set(o.moduller)] })).sort((a, b) => sira.indexOf(a.yer) - sira.indexOf(b.yer) || [...DUVAR_LISTE, 'ada'].indexOf(a.duvar) - [...DUVAR_LISTE, 'ada'].indexOf(b.duvar) || a.x - b.x || a.y - b.y);
}

// Profil çubuklarına yerleştirme: uzun hat çubuk boyunda bölünür, kalanlar büyükten küçüğe çubuklara dizilir (3 mm testere payı)
export function profilBol(boylar, cubuk, testere = 3) {
  const l = []; for (let b of boylar) { while (b > cubuk) { l.push(cubuk); b -= cubuk; } if (b > 0) l.push(Math.round(b)); }
  return cubukKes(l.map(boy => ({ boy })), cubuk, testere).map(c => ({ parca: c.parca.map(o => o.boy), kalan: c.kalan }));
}
// Testere payı “Profil ve boru kesimi” sayfasında yazılır; LED ve askı rayı da onu kullanır
export const testerePayi = p => { const v = p?.ayar?.profil?.testere, n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(10, Math.max(0, n)) : 3; };
// Boyları çubuklara yerleştirir. Her çubuk, kalan boylardan onu en iyi dolduranlarla kurulur (en uzun parça hep girer, gerisi alt küme toplamıyla);
// sonuç, büyükten küçüğe ilk sığan yere koyma yönteminden kötüyse o kullanılır. parca: [{ boy, … }], hepsi çubuğa sığmalı. Dönen: [{ parca, kalan }]
export function cubukKes(parca, cubuk, testere = 3) {
  const l = [...parca].sort((a, b) => b.boy - a.boy), pay = o => o.boy + testere, yer = cubuk + testere;
  const bitir = c => c.map(p => ({ parca: p, kalan: Math.max(0, Math.round(cubuk - p.reduce((t, o) => t + pay(o), 0))) }));
  const ilk = []; for (const o of l) { const c = ilk.find(q => q.dolu + pay(o) <= yer + 0.01); if (c) { c.dolu += pay(o); c.l.push(o); } else ilk.push({ dolu: pay(o), l: [o] }); }
  const dolu = [], kalan = [...l];
  while (kalan.length) {
    const bas = kalan.shift(), bos = Math.floor(yer - pay(bas) + 0.01), nasil = new Map([[0, null]]); // toplam → { önceki, sıra }
    kalan.forEach((o, i) => { const v = Math.ceil(pay(o)); for (const t of [...nasil.keys()]) if (t + v <= bos && !nasil.has(t + v)) nasil.set(t + v, { once: t, i }); });
    let t = Math.max(...nasil.keys()); const al = new Set(); while (nasil.get(t)) { const e = nasil.get(t); al.add(e.i); t = e.once; }
    dolu.push([bas, ...kalan.filter((o, i) => al.has(i))]); for (const i of [...al].sort((a, b) => b - a)) kalan.splice(i, 1);
  }
  const A = bitir(ilk.map(c => c.l)), B = bitir(dolu), en = c => Math.max(0, ...c.map(q => q.kalan));
  return B.length < A.length || (B.length === A.length && en(B) >= en(A)) ? B : A;
}

export function ledPlani(p) {
  const a = ledAyari(p.ayar), parca = ledParcalari(p).map((o, i) => ({ ...o, no: i + 1, w: o.boy / 1000 * a.watt })), hatlar = [];
  for (const yer of Object.keys(LED_YER)) {
    const l = parca.filter(o => o.yer === yer); if (!l.length) continue;
    const sinir = TRAFOLAR.at(-1) / PAY, t = [];
    for (const o of [...l].sort((x, y) => y.w - x.w)) for (let kalan = o.w; kalan > 1e-6;) { // bir trafoya sığmayan uzun hat bölünür; adanın trafosu ayrıdır
      const w = Math.min(kalan, sinir), ada = o.duvar === 'ada', k = t.find(q => q.ada === ada && q.yuk + w <= sinir + 1e-6);
      if (k) { k.yuk += w; k.parca.push(o); } else t.push({ ada, yuk: w, parca: [o] });
      kalan -= w;
    }
    const trafo = t.map(q => ({ w: TRAFOLAR.find(s => s >= q.yuk * PAY - 1e-6) || TRAFOLAR.at(-1), yuk: Math.round(q.yuk), parca: q.parca.map(o => o.no) }));
    trafo.forEach(q => { for (const n of q.parca) (l.find(o => o.no === n).trafolar ||= []).push(q); });
    hatlar.push({ yer, ad: LED_YER[yer], parca: l, boy: l.reduce((s, o) => s + o.boy, 0), w: Math.round(l.reduce((s, o) => s + o.w, 0) * 10) / 10, trafo, kumanda: a.kumanda[yer] });
  }
  let tn = 0; for (const h of hatlar) for (const q of h.trafo) q.no = ++tn;
  const uyari = parca.filter(o => o.boy > BESLEME[a.volt]).map(o => `${o.no} numaralı hat ${(o.boy / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 })} m: ${a.volt} V şerit tek uçtan ${BESLEME[a.volt] / 1000} m’den uzun beslenirse ucu sönük kalır. İki ucundan ya da ortasından besletin.`);
  return { ayar: a, parca, hatlar, boy: parca.reduce((s, o) => s + o.boy, 0), w: hatlar.reduce((s, h) => s + h.w, 0), cubuk: profilBol(parca.filter(o => !o.kavis).map(o => o.boy), a.profil, testerePayi(p)), kavis: parca.filter(o => o.kavis), uyari };
}

// Maliyet ve sipariş için: [anahtar, ad, birim, miktar]
export function ledHirdavati(p) {
  const L = ledPlani(p), a = L.ayar, l = []; if (!L.parca.length) return l;
  l.push(['led|serit', `LED şerit ${a.volt} V ${String(a.watt).replace('.', ',')} W/m`, 'm', Math.ceil(L.boy / 100) / 10]);
  if (L.cubuk.length) l.push([`ledprofil|${a.profil}`, `LED profili ve kapağı (${a.profil / 1000} m boy)`.replace('.', ','), 'boy', L.cubuk.length]);
  for (const h of L.hatlar) { for (const t of h.trafo) l.push([`ledtrafo|${a.volt}|${t.w}`, `LED trafosu ${a.volt} V ${t.w} W`, 'adet', 1]); l.push(['ledkumanda|' + h.kumanda, `LED kumandası: ${LED_KUMANDA[h.kumanda].toLocaleLowerCase('tr-TR')}`, 'adet', 1]); }
  return l;
}

// Trafo prizi: her trafonun ortasına yakın, dolap üstünde (baza hattında baza hizasında). { duvar, x, y, not }
export function ledPrizleri(p) {
  const L = ledPlani(p), l = [];
  for (const h of L.hatlar) for (const t of h.trafo) {
    const o = h.parca.filter(q => t.parca.includes(q.no) && q.duvar !== 'ada').sort((a, b) => b.boy - a.boy)[0]; if (!o) continue;
    const x = o.x + o.boy / 2, us = p.moduller.filter(m => m.duvar === o.duvar && ['ust', 'boy'].includes(TANIM[m.tip].sinif) && m.x <= x && m.x + m.w >= x);
    l.push({ duvar: o.duvar, x, y: h.yer === 'baza' ? 100 : h.yer === 'panel' ? o.y : Math.max(0, ...us.map(m => m.y + m.h)) + 80, not: `LED trafosu T${t.no}, ${h.ad.toLocaleLowerCase('tr-TR')} (${LED_KUMANDA[h.kumanda].toLocaleLowerCase('tr-TR')})` });
  }
  return l;
}

export function ledSayfa(p, firma = {}, cizim = () => '') {
  const a = ledAyari(p.ayar), b = p.bilgi || {}, tarih = new Date().toLocaleDateString('tr-TR'), m = v => (v / 1000).toLocaleString('tr-TR', { maximumFractionDigits: 2 }), sayi = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const baslik = alt => `<header><h1>${kac(p.ad)}<small>${kac([b.musteri, b.adres].filter(Boolean).join(' · '))}</small></h1><span>${alt}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  const kutucuk = (ad, yazi, acik) => `<label class="onay duz"><input type="checkbox" data-led="${ad}"${acik ? ' checked' : ''}> ${yazi}</label>`;
  const form = `<form class="kagitAyar yazdirma" onsubmit="return false">${kutucuk('led', 'Dolap altı ışığı', p.ayar?.led)}${kutucuk('ledBaza', 'Baza ışığı', p.ayar?.ledBaza)}${kutucuk('raf', 'Açık ve camlı dolapların raflarında ışık', p.moduller.some(o => o.icLed))}
    <label class="alan"><span>Şerit gücü</span><input type="number" data-led="watt" value="${a.watt}" min="2" max="30" step="0.1" inputmode="decimal"><em>W/m</em></label>
    <label class="alan"><span>Gerilim</span><select data-led="volt">${[12, 24].map(v => `<option${v === a.volt ? ' selected' : ''} value="${v}">${v} V</option>`).join('')}</select></label>
    <label class="alan"><span>Profil boyu</span><input type="number" data-led="profil" value="${a.profil}" min="500" max="6000" inputmode="numeric"><em>mm</em></label>
    ${kutucuk('teklif', 'Şerit, profil, trafo ve kumandalar maliyete ve teklife girsin', a.teklif)}</form>`;
  const odalar = odaGorunumleri(p).map(g => ({ ad: g.ad, q: g.proje, L: ledPlani(g.proje) })), dolu = odalar.filter(o => o.L.parca.length);
  if (!dolu.length) { projeAyarla(p.ayar); return `<section class="sayfa maliyet">${baslik('LED ışık planı')}${form}<p class="aciklama">Çizimde LED ışık yok. Yukarıdan ışık istediğiniz yerleri açın; ışıklar çizimde de yanar.</p></section>`; }
  let h = '';
  dolu.forEach((o, i) => {
    const L = o.L;
    h += `<section class="sayfa maliyet">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}LED ışık planı`)}${i ? '' : form}
      <p><b>${m(L.boy)} m şerit</b> · ${sayi(L.w)} W · ${L.hatlar.reduce((s, x) => s + x.trafo.length, 0)} trafo · ${L.cubuk.length} boy profil (${m(a.profil)} m)</p>
      <table class="maliyetTablo tzTablo"><thead><tr><th>Işık</th><th class="sag">Şerit (m)</th><th class="sag">Güç</th><th>Trafo</th><th>Nasıl açılır</th></tr></thead><tbody>${L.hatlar.map(x => `<tr><td>${x.ad}</td><td class="sag">${m(x.boy)}</td><td class="sag">${sayi(x.w)} W</td><td>${x.trafo.map(t => `<b>T${t.no}</b> ${a.volt} V ${t.w} W`).join('<br>')}</td><td><select class="yazdirma" data-led-kumanda="${x.yer}" aria-label="${x.ad} nasıl açılır">${Object.entries(LED_KUMANDA).map(([k, v]) => `<option value="${k}"${k === x.kumanda ? ' selected' : ''}>${v}</option>`).join('')}</select><span class="yalnizBaski">${LED_KUMANDA[x.kumanda]}</span></td></tr>`).join('')}</tbody></table>
      ${L.uyari.length ? `<ul class="duzListe">${L.uyari.map(x => `<li><b>Dikkat:</b> ${kac(x)}</li>`).join('')}</ul>` : ''}
      <h2>Profil kesimi</h2><table class="maliyetTablo tzTablo"><thead><tr><th>Çubuk</th><th>Kesilecek boylar (mm)</th><th class="sag">Kalan</th></tr></thead><tbody>${L.cubuk.map((c, j) => `<tr><td>${j + 1}</td><td>${c.parca.join(' + ')}</td><td class="sag">${c.kalan}</td></tr>`).join('')}</tbody></table>
      ${L.kavis.length ? `<p class="aciklama">Kavisli bazada düz profil kullanılmaz: ${L.kavis.map(k => `${k.no} numara ${k.boy} mm`).join(', ')} için bükülebilen şerit ya da esnek profil alın.</p>` : ''}
      <p class="aciklama">Trafolar yükün en az %20 üstünde seçildi. Şerit gücünü aldığınız ürünün üstünden yazın. Profil boyları dolap ölçüsündedir; uç kapağı payını kesmeden önce düşün. Trafo ulaşılabilir ve hava alan bir yere konur; 220 V bağlantıyı elektrikçi yapar.</p></section>`;
    for (const d of [...DUVAR_LISTE, 'ada']) {
      const l = L.parca.filter(x => x.duvar === d); if (!l.length) continue;
      const ters = d === 'sol' || d === 'on', B = d === 'ada' ? 0 : duvarBoyu(d, o.q.oda), pr = ledPrizleri(o.q).filter(x => x.duvar === d);
      h += `<section class="sayfa maliyet tsSayfa">${baslik(`${o.ad ? kac(o.ad) + ' · ' : ''}LED · ${d === 'ada' ? 'Ada' : DUVARLAR[d]}`)}${d === 'ada' ? '' : cizim(o.q, d, l.map(x => ({ ...x, soldan: ters ? B - x.x - (x.ciz ?? x.boy) : x.x })), pr.map(x => ({ ...x, soldan: ters ? B - x.x : x.x, ad: x.not.match(/T\d+/)[0] })))}
        <table class="maliyetTablo tzTablo"><thead><tr><th>No</th><th>Işık</th><th>Dolap</th><th class="sag">Boy (mm)</th><th class="sag">Güç</th><th>Trafo</th></tr></thead><tbody>${l.map(x => `<tr><td><b>${x.no}</b></td><td>${LED_YER[x.yer]}${x.yanda ? x.kavis ? ' (kavis)' : ' (köşenin yan kolu)' : x.dik ? ' (dik)' : ''}</td><td>${x.moduller.filter(Boolean).map(n => 'No ' + n).join(', ') || '—'}</td><td class="sag">${x.boy}</td><td class="sag">${sayi(x.w)} W</td><td>${x.trafolar.map(t => 'T' + t.no).join(', ')}</td></tr>`).join('')}</tbody></table>
        <p class="aciklama">${d === 'ada' ? 'Adanın trafosu dolabın içinde durur; 220 V hattı zeminden gelir.' : 'Turuncu çizgi ışık şeridi, T işaretli nokta trafonun prizidir. Duvara oda içinden bakılır.'}</p></section>`;
    }
  });
  projeAyarla(p.ayar);
  return h;
}
