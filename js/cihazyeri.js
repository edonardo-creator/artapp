// Cihaz yerleri: ankastre fırın, mikrodalga, buzdolabı ve makinelerin dolapta kalan net nişi, gereken ölçüyle karşılaştırması ve hava yolu.
// Gereken ölçü alışılmış en az niştir; cihazın kılavuzundaki ölçü yazılırsa (m.cihazNis[tür] = { w, h, d }) o kullanılır. 3B kütüphaneye bağlı değildir.
import { BAGLANTI_KURAL, DOLAP_KURAL, gommeLavabo, TANIM, AGACLI, IC, CIHAZ_KURAL, KAYIT_KURAL, parcalar, projeAyarla } from './moduller.js';
import { duvarBoyu, kutu } from './yerlesim.js';
import { odaGorunumleri } from './odalar.js';
import { modulNumaralari } from './kesim.js';

// Tür: ad, en az niş (genişlik, yükseklik, derinlik), en çok genişlik ve yükseklik (0: sınır yok)
export const CIHAZ_NIS = {
  firin: { ad: 'Fırın', w: 560, h: 585, d: 550, wCok: 568, hCok: 0 },
  mikro: { ad: 'Mikrodalga', w: 560, h: 360, d: 350, wCok: 568, hCok: 0 },
  kahve: { ad: 'Kahve makinesi', w: 560, h: 440, d: 550, wCok: 568, hCok: 0 },
  buz: { ad: 'Ankastre buzdolabı', w: 560, h: 1772, d: 550, wCok: 570, hCok: 1788 },
  bulasik: { ad: 'Bulaşık makinesi', w: 600, h: 820, d: 550, wCok: 608, hCok: 0 },
  camasir: { ad: 'Çamaşır makinesi', w: 600, h: 850, d: 0, wCok: 0, hCok: 0 },
};
const ON = { 'Fırın': 'firin', 'Üst fırın': 'firin', 'Mikrodalga': 'mikro', 'Kahve makinesi': 'kahve' };
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const say = v => { const n = Math.round(Number(v)); return n >= 100 && n <= 2500 ? n : 0; };

// Modüldeki cihaz nişleri: [{ tur, ad, w, h, d (net), alt, ust (dolabın tabanından), hava (rafın arkası açık mı) , tezgahAlti }]
export function cihazNisleri(m) {
  if (m.tip === 'alt_solo' || m.tip === 'buzdolabi') return [];
  if (m.tip === 'alt_camasir') return [{ tur: 'camasir', ad: CIHAZ_NIS.camasir.ad, w: m.w, h: m.h, d: m.d, alt: 0, ust: m.h, hava: true }];
  const P = parcalar(m).filter(q => [q.x, q.y, q.z, q.sx, q.sy, q.sz].every(Number.isFinite)), G = P.filter(q => q.mat === 'govde' && !q.sekil);
  const dik = G.filter(q => q.sx <= 40 && q.sy > 100 && q.sz > 200), yatay = G.filter(q => q.sy <= 40 && q.sx > 200 && q.sz > 60);
  const nis = (tur, ad, cx, cy) => {
    const D = dik.filter(q => q.y < cy && q.y + q.sy > cy), Y = yatay.filter(q => q.x < cx && q.x + q.sx > cx), en = m.tip === 'boy_ankastre' ? 200 : 60;
    const x0 = Math.max(0, ...D.filter(q => q.x + q.sx <= cx).map(q => q.x + q.sx)), x1 = Math.min(m.w, ...D.filter(q => q.x >= cx).map(q => q.x));
    const altta = Y.filter(q => q.y + q.sy <= cy && q.sz > en).sort((a, b) => b.y - a.y)[0], ustte = Y.filter(q => q.y >= cy && q.sz > (m.y < 50 && TANIM[m.tip].tezgah ? 200 : en)).sort((a, b) => a.y - b.y)[0];
    const alt = altta ? altta.y + altta.sy : 0, ust = ustte ? ustte.y : m.h;
    return { tur, ad, w: Math.round(x1 - x0), h: Math.round(ust - alt), d: m.d, dNet: Math.round(m.d - (D.length ? IC : 0)), alt: Math.round(alt), ust: Math.round(ust), hava: !altta || altta.z - IC >= 40, rafsiz: false, tezgahAlti: !!TANIM[m.tip].tezgah && !ustte };
  };
  if (m.tip === 'alt_bulasik') {
    if (m.bulTip === 'solo' || CIHAZ_KURAL) return [{ tur: 'bulasik', ad: CIHAZ_NIS.bulasik.ad, w: m.w, h: m.h, d: m.d, alt: 0, ust: m.h, hava: true, tezgahAlti: true }];
    return [{ ...nis('bulasik', CIHAZ_NIS.bulasik.ad, m.w / 2, m.h / 2), alt: 0, h: m.h, ust: m.h, hava: true, tezgahAlti: true }];
  }
  if (m.tip === 'boy_ankastre') { // en yüksek göz
    const l = yatay.filter(q => q.sz > 200).sort((a, b) => a.y - b.y); let en = null;
    for (let i = 1; i < l.length; i++) { const alt = l[i - 1].y + l[i - 1].sy; if (!en || l[i].y - alt > en.ust - en.alt) en = { alt, ust: l[i].y }; }
    return en ? [{ ...nis('buz', CIHAZ_NIS.buz.ad, m.w / 2, (en.alt + en.ust) / 2) }] : [];
  }
  const out = [];
  for (const q of P) { const tur = ON[q.ad]; if (tur && !out.some(o => Math.abs(o.orta - (q.y + q.sy / 2)) < 50)) { const n = nis(tur, q.ad, q.x + q.sx / 2, q.y + q.sy / 2); out.push({ ...n, rafsiz: Math.abs(n.alt - q.y) > 60 && m.tip !== 'ust_mikro', orta: q.y + q.sy / 2 }); } }
  return out;
}

// Gereken niş: cihazın kılavuzundan yazılan ölçü, yoksa alışılmış en az
export function gerekenNis(m, n) {
  const g = CIHAZ_NIS[n.tur], y = m.cihazNis?.[n.tur] || {}, dar = n.tur === 'bulasik' && m.w < 560;
  return { w: say(y.w) || (dar ? 450 : g.w), h: say(y.h) || (n.tur === 'firin' && n.tezgahAlti ? 600 : g.h), d: say(y.d) || g.d,
    wCok: say(y.w) ? 0 : dar ? 458 : g.wCok, hCok: say(y.h) ? 0 : g.hCok, yazili: !!(say(y.w) || say(y.h) || say(y.d)) };
}
// { eksik: [yazı] (cihaz girmez), not: [yazı] }
export function nisDurumu(m, n) {
  const g = gerekenNis(m, n), eksik = [], not = [];
  for (const [k, ad] of [['w', 'genişlik'], ['h', 'yükseklik'], ['d', 'derinlik']]) if (g[k] && n[k] < g[k]) eksik.push(`${ad} ${n[k]} mm, en az ${g[k]} gerekir`);
  if (g.d && n.dNet < g.d && n.d >= g.d) not.push(`Arkalığın önünde ${n.dNet} mm kalıyor: cihazın arkasında arkalığı kesin, duvara kadar ${n.d} mm olur.`);
  if (n.rafsiz) eksik.push('altında oturacağı raf yok');
  if (g.wCok && n.w > g.wCok) not.push(`Niş ${n.w - g.wCok} mm geniş: iki yana çıta koyun.`);
  if (g.hCok && n.h > g.hCok) not.push(`Niş ${n.h - g.hCok} mm yüksek: üst rafı indirin ya da çıtayla kapatın.`);
  return { g, eksik, not };
}

// Bulaşık makinesinin açıkta kalan yanları ('sol' | 'sag'): bitişiğinde dolap ya da duvar yoksa tezgahı taşıyacak panel gerekir
export function acikYanlar(p, m) {
  if (m.tip !== 'alt_bulasik' || !CIHAZ_KURAL && m.bulTip !== 'solo') return [];
  const a = kutu(m, p.oda), yatay = a.x1 - a.x0 === m.w && m.duvar !== 'sol' && m.duvar !== 'sag', [u0, u1, v0, v1] = yatay ? ['x0', 'x1', 'z0', 'z1'] : ['z0', 'z1', 'x0', 'x1'];
  const boy = yatay ? p.oda.w : p.oda.d, dolu = (kenar, bas) => (bas ? kenar < 40 : kenar > boy - 40) || p.moduller.some(o => {
    if (o === m || (o.y || 0) > 300 || !['alt', 'boy'].includes(TANIM[o.tip]?.sinif) && !/^panel/.test(o.tip)) return false;
    const b = kutu(o, p.oda); return Math.min(a[v1], b[v1]) - Math.max(a[v0], b[v0]) > 200 && Math.abs((bas ? b[u1] : b[u0]) - kenar) < 40;
  });
  return [dolu(a[u0], true) ? '' : 'sol', dolu(a[u1], false) ? '' : 'sag'].filter(Boolean);
}

// Cihazın hava, su ve elektrik notları
export function cihazNotlari(m, n) {
  const menfez = Math.ceil(20000 / Math.max(200, m.w - 100) / 5) * 5; // 200 cm²
  if (n.tur === 'buz') return [`Bazaya en az 200 cm² hava menfezi (ör. ${m.w - 100} × ${menfez} mm), dolabın üstüne de aynı büyüklükte çıkış bırakın.`, n.hava && CIHAZ_KURAL ? 'Üst raf arkadan kısadır; alt tablanın ve üst tablanın arkasını, arkalığı da hava geçecek kadar kesin.' : 'Rafların arkasını ve arkalığı hava geçecek kadar kesin.', 'Priz buzdolabının arkasına gelmesin.'];
  if (n.tur === 'bulasik') return ['Su, gider ve priz yandaki evye dolabına gelir; makinenin arkasında priz bırakmayın.', 'Tezgahın altına buhar bandı yapıştırın.'];
  if (n.tur === 'camasir') return ['Su, gider ve priz makinenin arkasında kalırsa makine öne çıkar; yanına alın.'];
  return [n.hava ? 'Altındaki raf arkadan kısadır, hava geçer.' : 'Altındaki rafın arkasını 50 mm kesin: hava geçsin.', 'Arkalıkta priz ve hava için açıklık bırakın.', ...(n.tezgahAlti ? ['Ocak üstteyse fırının üstünde üreticinin istediği boşluğu bırakın.'] : [])];
}

// Bütün odalar: [{ oda, p, m, no, n, durum, notlar, acik }]
export function cihazListesi(p) {
  return odaGorunumleri(p).flatMap(o => {
    projeAyarla(o.proje.ayar);
    const { no, sirali } = modulNumaralari(o.proje), say_ = new Set(sirali);
    return [...sirali, ...o.proje.moduller.filter(m => !say_.has(m))].filter(m => TANIM[m.tip]).flatMap(m => cihazNisleri(m).map((n, i) => ({ oda: o.ad, m, no: no[m.id] || '', n, durum: nisDurumu(m, n), notlar: cihazNotlari(m, n), acik: i ? [] : acikYanlar(o.proje, m) })));
  });
}
export const YAN_AD = { sol: 'sol', sag: 'sağ' };

// Denetime giden maddeler; özel düzenli dolabın nişini denetim kendisi yazar
export function cihazMaddeleri(p) {
  const { no } = modulNumaralari(p), out = [], eski = [];
  for (const m of p.moduller) {
    if (!TANIM[m.tip] || AGACLI.has(m.tip)) continue;
    for (const n of cihazNisleri(m)) {
      const D = nisDurumu(m, n);
      if (D.eksik.length && !CIHAZ_KURAL) eski.push(`${no[m.id] ? no[m.id] + ' numaralı ' : ''}${n.ad.toLocaleLowerCase('tr')}`);
      else if (D.eksik.length) out.push({ tur: 'uyari', id: m.id, mesaj: `${no[m.id] ? no[m.id] + ' numaralı dolap: ' : ''}${n.ad.toLocaleLowerCase('tr')} nişe girmez: ${D.eksik.join('; ')}. Ayrıntısı “Cihaz yerleri” sayfasında.` });
    }
    const a = acikYanlar(p, m);
    if (a.length) out.push({ tur: 'uyari', id: m.id, mesaj: `Bulaşık makinesinin ${a.map(y => YAN_AD[y]).join(' ve ')} yanı açıkta: tezgahı taşıyacak yan panel koyun.` });
  }
  if (eski.length) out.push({ tur: 'uyari', mesaj: `Bu proje eski cihaz dolabı kuralıyla çizilmiş, ${eski.length} cihaz dolabı olduğu gibi kesilirse uymaz: ${eski.join(', ')}. “Cihaz yerleri” sayfasındaki düğmeyle düzeltin.` });
  if (kayitEski(p)) out.push({ tur: 'uyari', mesaj: 'Evye ya da ocak dolabında yatık kayıt var: evye teknesi ve ocak kayıda denk gelir. “Cihaz yerleri” sayfasındaki düğmeyle kayıtları dik çevirin ya da takarken kayıttan kertin.' });
  if (!BAGLANTI_KURAL && p.moduller.some(m => /^(alt|ust)_kose$/.test(m.tip) && m.donanim !== 'sihirli')) out.push({ tur: 'uyari', mesaj: 'Kör köşe dolabı eski kuralla çizilmiş: kapağın menteşesini takacak dikme yok. “Cihaz yerleri” sayfasındaki düğmeyle ekleyin.' });
  if (dolapEski(p)) out.push({ tur: 'uyari', mesaj: 'TV ünitesi, lavabolu ya da kavisli dolap eski kuralla çizilmiş: TV ünitesinin yanı 18 mm uzun kesilir, lavabo teknesi kayda ya da çekmeceye çarpar, kavisli tablalar listede yoktur. “Cihaz yerleri” sayfasındaki düğmeyle düzeltin.' });
  return out;
}
// Evye ya da ocak dolabı olan, kayıtları yatık çizilmiş önceki proje
const kayitEski = p => !KAYIT_KURAL && p.moduller.some(m => m.tip === 'alt_evye' || m.tip === 'alt_ocak' && m.ocakTip !== 'yok');

// TV ünitesi, gömme lavabolu ya da kavisli bitiş dolabı olan, eski dolap kuralıyla çizilmiş önceki proje
const dolapEski = p => !DOLAP_KURAL && p.moduller.some(m => m.tip === 'alt_tv' || gommeLavabo(m) || /^(alt|ust)_kavis/.test(m.tip));

// Kör köşe dolabı, cihaz rafı, şapkalık ya da düşer kapak olan, bağlantı kuralından önceki proje
const baglantiEski = p => !BAGLANTI_KURAL && p.moduller.some(m => /^(alt|ust)_kose$/.test(m.tip) || parcalar(m).some(q => (q.ad === 'Ara raf' || q.ad === 'Şapkalık rafı') && !(p.ayar?.isleme?.rafBag >= 0.5) || q.mentese === 'alt')); // rafix seçiliyse raf iki kuralda da rafixlidir

export function cihazSayfa(p, firma = {}) {
  const L = cihazListesi(p), tarih = new Date().toLocaleDateString('tr-TR'), cok = new Set(L.map(x => x.oda)).size > 1, kotu = L.filter(x => x.durum.eksik.length).length, panel = L.filter(x => x.acik.length).length;
  projeAyarla(p.ayar);
  const bas = `<header><h1>${kac(p.ad)}${firma.ad ? `<small>${kac(firma.ad)}</small>` : ''}</h1><span>Cihaz yerleri</span><span>${tarih}</span></header>`;
  const eski = !CIHAZ_KURAL && p.moduller.length ? `<div class="cyEski yazdirma"><p><b>Bu proje eski cihaz dolabı kuralıyla çizildi.</b> Yeni kuralda bulaşık makinesine gövde kesilmez, fırının ve mikrodalganın altına raf gelir, ankastre buzdolabı tek boydan nişe girer. Kesim listesi değişir; levhası kesilmiş işte dokunmayın.</p><button type="button" data-cy-kural="1">Bu projede yeni kurala geç</button></div>` : '';
  const eski2 = kayitEski(p) ? '<div class="cyEski yazdirma"><p><b>Evye ve ocak dolabında kayıtlar yatık.</b> Evye teknesi ve ocak bu kayıtlara denk gelir. Yeni kuralda kayıtlar dik durur, ocağın altındaki üst çekmece alçalır. Kesim listesi değişir; levhası kesilmiş işte dokunmayın.</p><button type="button" data-cy-kayit="1">Kayıtları dik çevir</button></div>' : '';
  const eski3 = dolapEski(p) ? '<div class="cyEski yazdirma"><p><b>TV ünitesi, lavabolu ya da kavisli dolap eski kuralla çizildi.</b> Yeni kuralda TV ünitesinin yanları üst tablanın altında biter, lavabolu dolabın kayıtları dik durur ve üst çekmecesi teknenin altına iner, kavisli dolabın tablaları ve rafı kesim listesine ve CNC dosyasına girer. Levhası kesilmiş işte dokunmayın.</p><button type="button" data-cy-dolap="1">Bu dolapları düzelt</button></div>' : '';
  const eski4 = baglantiEski(p) ? '<div class="cyEski yazdirma"><p><b>Bu projedeki bazı dolapların bağlantıları eski kuralla çizildi.</b> Yeni kuralda kör köşe dolabına menteşe için dikme gelir ve rafı kısalır; fırının ve mikrodalganın altındaki raf ile şapkalık pime oturmaz, yandan vidalanır; düşer kapağın menteşe tabanı altındaki tablada işaretlenir; üst kapama ve oturma tablası alttan vidalanır. Kör köşenin kesim listesi, ötekilerin delikleri değişir; levhası kesilmiş işte dokunmayın.</p><button type="button" data-cy-baglanti="1">Bağlantıları güçlendir</button></div>' : '';
  if (!L.length) return `<section class="sayfa maliyet cihazyeri">${bas}${eski}${eski2}${eski3}${eski4}<p class="aciklama">Çizimde ankastre cihaz ya da makine yok.</p></section>`;
  const kutucuk = (x, k, ad) => `<label><span>${ad}</span><input type="number" data-cy="${kac(x.m.id)}|${x.n.tur}|${k}" value="${x.m.cihazNis?.[x.n.tur]?.[k] || ''}" placeholder="${x.durum.g[k] || '–'}" min="100" max="2500" inputmode="numeric" aria-label="${kac(x.n.ad)} için gereken ${ad}"></label>`;
  return `<section class="sayfa maliyet cihazyeri">${bas}${eski}${eski2}${eski3}${eski4}
    <p>${kotu ? `<b>${kotu} cihaz yerine girmiyor.</b>` : `<b>${L.length} cihazın hepsi yerine giriyor.</b>`}${panel ? ` ${panel} bulaşık makinesine yan panel gerekiyor.` : ''}</p>
    <div class="cyListe">${L.map(x => `<article class="cyKart${x.durum.eksik.length ? ' kotu' : ''}"><h2>${x.no ? `<b>${kac(x.no)}</b> ` : ''}${kac(x.n.ad)}<small>${[cok ? x.oda : '', TANIM[x.m.tip].ad === x.n.ad ? '' : TANIM[x.m.tip].ad].filter(Boolean).map(kac).join(' · ')}</small></h2>
      <table class="maliyetTablo cyTablo"><thead><tr><th></th><th class="sag">Genişlik</th><th class="sag">Yükseklik</th><th class="sag">Derinlik</th></tr></thead><tbody>
        <tr><th>Dolapta kalan</th>${['w', 'h', 'd'].map(k => `<td class="sag${x.durum.g[k] && x.n[k] < x.durum.g[k] ? ' cyAz' : ''}">${x.n[k]}</td>`).join('')}</tr>
        <tr><th>Gereken${x.durum.g.yazili ? '' : ' (alışılmış)'}</th>${['w', 'h', 'd'].map(k => `<td class="sag">${x.durum.g[k] || '–'}</td>`).join('')}</tr></tbody></table>
      <div class="cyGir yazdirma"><em>Cihazın kılavuzundaki niş (mm)</em>${kutucuk(x, 'w', 'Genişlik')}${kutucuk(x, 'h', 'Yükseklik')}${kutucuk(x, 'd', 'Derinlik')}</div>
      <p class="cySonuc">${x.durum.eksik.length ? `✕ Girmez: ${kac(x.durum.eksik.join('; '))}.` : '✓ Girer.'}${x.n.alt ? ` Nişin altı yerden ${Math.round(x.m.y + x.n.alt)} mm.` : ''}</p>
      <ul class="duzListe">${[...x.acik.map(y => `Makinenin ${YAN_AD[y]} yanı açıkta: tezgahı taşıyacak yan panel koyun.`), ...x.durum.not, ...x.notlar].map(y => `<li>${kac(y)}</li>`).join('')}</ul></article>`).join('')}</div>
    <p class="aciklama">“Alışılmış” ölçüler yaygın ankastre cihazların en az nişidir; marka ve modele göre değişir. Derinlik duvardan ölçülür. Levhayı kesmeden önce cihazın montaj kılavuzundaki ölçüyü kutulara yazın.</p></section>`;
}
