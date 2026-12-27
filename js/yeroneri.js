// Banyo, vestiyer ve TV ünitesi önerisi: odadaki boş duvar parçasına sihirbazın o ürün için bildiği düzenler (sablon.js) tek tek kurulur,
// denetimden geçirilir, fiyatlarıyla yan yana gösterilir. Girişler projede (ayar.yerOneri) durur; çizim ancak "Bunu aç" ile değişir.
import { TANIM, yeniModul, projeAyarla } from './moduller.js';
import { mutfakOlustur, DUZENLER, DONATILIR } from './sablon.js';
import { bosAraliklar, uyarilar, duvarBoyu, acikliklar, xEksenli, DUVARLAR, DUVAR_LISTE } from './yerlesim.js';
import { kapisiz } from './gardirop.js';
import { sabitMi } from './oneri.js';
import { denetle } from './denetim.js';
import { dolapGozleri } from './depo.js';
import { teklifVerisi } from './teklif.js';
import { gorunusSvg } from './teknik.js';
import { tl } from './maliyet.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// az: en dar yer; cok: kendiliğinden seçilen en geniş yer; sonda: yer ararken denenen dolap; kendi: bu ürünün çizimdeki dolapları
export const YER_ONERI = {
  banyo: { ad: 'Banyo dolabı', az: 800, cok: 3000, h: 2000, sonda: 'ban_boy', kendi: /^ban_|^ust_ayna$/ },
  vestiyer: { ad: 'Vestiyer', az: 900, cok: 4000, h: 2200, sonda: 'ves_mont', kendi: /^ves_/ },
  kitaplik: { ad: 'Kütüphane', az: 600, cok: 12000, h: 2100, sonda: 'sal_kitap', kendi: /^sal_kitap/ },
  tvunite: { ad: 'TV ünitesi', az: 1500, cok: 5000, h: 2100, sonda: 'tv_vitrin', kendi: /^tv/ },
};
const sinir = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.round(Math.min(cok, Math.max(az, n))) : yok; };

export function yerAyari(p) {
  const g = p.ayar?.yerOneri && typeof p.ayar.yerOneri === 'object' ? p.ayar.yerOneri : {}, { oda } = p, varolan = Object.keys(YER_ONERI).find(t => p.moduller.some(m => YER_ONERI[t].kendi.test(m.tip)));
  const tur = Object.hasOwn(YER_ONERI, g.tur) ? g.tur : varolan || 'banyo', B = YER_ONERI[tur], tavan = oda.h - (Number(p.ayar?.asmaTavan) || 0), h = Math.min(B.h, tavan);
  const q = { ...p, moduller: p.moduller.filter(m => !B.kendi.test(m.tip)) }, kapilar = acikliklar(p).map(o => o.k), su = tur === 'banyo' ? p.moduller.find(m => m.tip === 'su_giris' && m.duvar !== 'ada') : null;
  const bos = d => kapisiz(d, bosAraliklar(d, q, { ...yeniModul(B.sonda), h }), kapilar /* pencere önü de boş kalır */, oda, h).map(([a, b]) => ({ d, a: Math.ceil(a), en: Math.floor(b) - Math.ceil(a) })).sort((x, y) => y.en - x.en);
  const suda = y => su && su.duvar === y.d && su.x + su.w / 2 >= y.a && su.x + su.w / 2 <= y.a + y.en && y.en >= B.az ? 1 : 0, sec = l => l.sort((x, y) => suda(y) - suda(x) || Math.min(y.en, B.cok) - Math.min(x.en, B.cok))[0];
  const yer = DUVAR_LISTE.includes(g.duvar) ? sec(bos(g.duvar)) || { d: g.duvar, a: 0, en: 0 } : sec(DUVAR_LISTE.flatMap(bos)) || { d: 'arka', a: 0, en: 0 };
  // geniş duvarın tamamı değil, ürünün gerektirdiği kadarı: banyoda su girişinin çevresi, ötekilerde ortası
  const en0 = Math.min(yer.en, B.cok), orta = suda(yer) ? su.x + su.w / 2 : yer.a + yer.en / 2, a0 = Math.round(Math.max(yer.a, Math.min(yer.a + yer.en - en0, orta - en0 / 2)));
  const boy = duvarBoyu(yer.d, oda), bas = sinir(g.bas, 0, boy, a0), en = Math.min(sinir(g.en, 0, 12000, bas === a0 ? en0 : Math.max(0, yer.a + yer.en - bas) || boy - bas), boy - bas);
  return { tur, duvar: yer.d, bas, en, aksesuar: g.aksesuar === true };
}

// Dönen: { ayar, liste: [{ duzen, ad, p, tek (yalnız bu mobilya, kendi duvarında), moduller, not }], notlar }
export function yerOnerileri(p) {
  projeAyarla(p.ayar);
  const A = yerAyari(p), B = YER_ONERI[A.tur], liste = [], notlar = [], gorulen = new Set();
  if (A.en < B.az) return { ayar: A, liste, notlar: [`${DUVARLAR[A.duvar]} için yazılan yerde ${A.en} mm var; ${B.ad.toLocaleLowerCase('tr').replace('tv', 'TV')} en az ${B.az} mm ister. Başka duvar seçin ya da genişliği değiştirin.`] };
  const kalan = p.moduller.filter(m => sabitMi(m) || m.duvar !== A.duvar || (!B.kendi.test(m.tip) && !['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif)) || m.x >= A.bas + A.en - 1 || m.x + m.w <= A.bas + 1);
  for (const [duzen, ad] of Object.entries(DUZENLER[A.tur])) {
    if (duzen === 'gizli') continue; // geçişin yeri belli değilken önerilmez
    const tek = { ...p, odalar: undefined, bakislar: [], ayar: { ...p.ayar, egim: null, asmaTavan: 0 }, oda: { ...p.oda, w: A.en, d: xEksenli(A.duvar) ? p.oda.d : p.oda.w, h: p.oda.h - (Number(p.ayar?.asmaTavan) || 0) }, moduller: [] };
    const n = mutfakOlustur({ tip: A.tur, duzen, aksesuar: A.aksesuar && DONATILIR.has(A.tur) }, tek), iz = tek.moduller.map(m => m.tip + m.x + '/' + m.w + (m.tip === 'sal_kitap' ? m.satirlar.map(s => s.tur) : '')).join();
    if (gorulen.has(iz)) { notlar.push(...n.map(x => x.replace(/;.*$/, '; bu düzen önerilmedi.'))); continue; } // dar yerde aynı düzene düşenler bir kez gösterilir
    gorulen.add(iz);
    const moduller = tek.moduller.map(m => ({ ...m, duvar: A.duvar, x: m.x + A.bas }));
    // merdiven dolapların önünde yürür: kapının ya da pencerenin önünü kapatıyorsa o düzen önerilmez
    const mer = moduller.find(m => m.tip === 'sal_kitapmer'); if (mer && uyarilar({ ...p, moduller: [...kalan, ...moduller] }).some(u => u.id === mer.id)) { notlar.push('Merdiven bu duvarda kapının ya da pencerenin önünü kapatıyor; merdivenli düzen önerilmedi.'); continue; }
    const x0 = Math.min(...tek.moduller.map(m => m.x)), x1 = Math.max(...tek.moduller.map(m => m.x + m.w)); // resimde yalnız mobilyanın durduğu duvar parçası
    tek.oda.w = x1 - x0; tek.moduller = tek.moduller.map(m => ({ ...m, x: m.x - x0 }));
    liste.push({ duzen, ad, tek, moduller, p: { ...p, moduller: [...kalan, ...moduller].map(m => ({ ...m })) } });
  }
  projeAyarla(p.ayar);
  return { ayar: A, liste, notlar: [...new Set(notlar)] };
}

// Kapalı ve açık gözlerin toplam hacmi (litre), çekmece sayısı
export function yerOzeti(moduller) {
  let litre = 0, cekmece = 0;
  for (const m of moduller) { let l = []; try { l = dolapGozleri(m); } catch { l = []; } for (const g of l) { if (g.tur === 'cekmece') cekmece++; litre += g.litre || 0; } }
  return { cekmece, litre: Math.round(litre) };
}

export function yerOneriSayfa(p, R, fiyat = {}, firma = {}) {
  const A = R.ayar, B = YER_ONERI[A.tur], b = p.bilgi || {}, sec = (l, v) => l.map(([k, y]) => `<option value="${k}"${k === v ? ' selected' : ''}>${y}</option>`).join('');
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Ne yapılacak, nereye konacak<small>Bu bölüm baskıya çıkmaz.</small></h1></header>
    <div class="kagitAyar"><label class="alan"><span>Ürün</span><select data-yo="tur">${sec(Object.entries(YER_ONERI).map(([k, v]) => [k, v.ad]), A.tur)}</select></label><label class="alan"><span>Duvar</span><select data-yo="duvar">${sec(DUVAR_LISTE.map(d => [d, DUVARLAR[d]]), A.duvar)}</select></label>
    ${[['bas', 'Duvarın başından'], ['en', 'Genişlik']].map(([k, ad]) => `<label class="alan"><span>${ad}</span><input type="number" min="0" step="10" inputmode="numeric" data-yo="${k}" value="${A[k]}"><small>mm</small></label>`).join('')}${!DONATILIR.has(A.tur) ? '' : `<label class="alan"><input type="checkbox" data-yo="aksesuar"${A.aksesuar ? ' checked' : ''}><span>İç aksesuarlı</span></label>`}</div>
    <p class="aciklama">Yer, pencere ve kapının açıldığı yer dışında kalan en uygun boş duvardır${A.tur === 'banyo' ? '; su girişi çizildiyse onun önü seçilir' : ''}. Değiştirince öneriler yenilenir; birini açana kadar çiziminiz değişmez.</p></section>`;
  const eski = new Set(p.moduller.map(m => m.id)), kart = (o, i) => {
    const T = teklifVerisi({ ...o.p, moduller: o.moduller, odalar: undefined }, fiyat), uy = [...uyarilar(o.p).filter(u => !eski.has(u.id)).map(u => `Bir dolap ${u.mesaj}.`), ...denetle({ ...o.p, odalar: undefined }).maddeler.filter(m => m.tur === 'uyari' && o.moduller.some(x => m.id === x.id)).map(m => m.mesaj)], z = yerOzeti(o.moduller);
    projeAyarla(p.ayar);
    return `<article class="skKart onKart yoKart"><h2>${kac(o.ad)}</h2><figure>${gorunusSvg(o.tek, 'arka')}</figure><dl><div><dt>Parçalar</dt><dd>${kac([...new Set(o.moduller.map(m => m.ad || TANIM[m.tip].ad))].join(', '))}</dd></div><div><dt>Toplam genişlik</dt><dd>${o.tek.oda.w} mm</dd></div>${z.cekmece ? `<div><dt>Çekmece</dt><dd>${z.cekmece}</dd></div>` : ''}${z.litre ? `<div><dt>İç hacim</dt><dd>≈ ${z.litre} litre</dd></div>` : ''}</dl>
      ${uy.length ? `<ul class="onUyari">${[...new Set(uy)].slice(0, 4).map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : '<p class="onIyi">Denetimde uyarı yok.</p>'}
      <div class="skFiyat"><small>Bu mobilya (KDV dahil)</small><b>${T.genelToplam > 0 ? tl(T.genelToplam) : 'Fiyat girilmemiş'}</b>${T.genelToplam > 0 && T.fiyatsiz ? '<small class="yazdirma">Bazı kalemlerin satış fiyatı eksik.</small>' : ''}</div>
      <div class="skDugme yazdirma"><button type="button" class="ana" data-yo-ac="${i}">Bunu aç</button><button type="button" data-yo-sakla="${i}">Teklif seçeneği yap</button></div></article>`; };
  const n = R.liste.length, yan = n === 4 && Math.max(...R.liste.map(o => o.tek.oda.w)) > 2200 ? 2 : n; // geniş mobilya ikişer, dar olan yan yana
  return giris + `<section class="sayfa maliyet skSayfa"><header><h1>${B.ad} önerileri<small>${b.musteri ? 'Sayın ' + kac(b.musteri) : kac(p.ad || '')}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    ${R.notlar.length ? `<ul class="onUyari">${R.notlar.map(x => `<li>${kac(x)}</li>`).join('')}</ul>` : ''}
    ${n ? `<div class="skIzgara" style="--sk:${yan};--skb:${yan}">${R.liste.map(kart).join('')}</div>` : ''}
    <p class="aciklama">Fiyatlar Teklif dosyasındaki satış fiyatlarınızla hesaplanır. Öneri başlangıçtır: açtıktan sonra her dolabı değiştirebilirsiniz.${n ? '<span class="yazdirma"> Açtığınız öneri yalnız bu yerdeki dolapların yerine geçer.</span>' : ''}</p></section>`;
}
