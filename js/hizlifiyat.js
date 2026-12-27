// Hızlı fiyat: müşteri telefonda ya da dükkanda sorduğunda, oda çizilmeden yaklaşık fiyat. Verilen duvar boylarına sihirbazın kurallarıyla
// örnek bir mobilya kurulur (sablon.js), fiyatı teklif dosyasının hesabıyla kapak modeli kapak modeli çıkarılır; böylece sonradan
// hazırlanan teklifle aynı yoldan gider. Yanında atölyenin son bir yılda aldığı işlerin metre fiyatı durur.
import { TANIM, yeniModul, projeAyarla, UST_HAT, modulKapakStili } from './moduller.js';
import { KAPAK_MODELLERI } from './kapaklar.js';
import { mutfakOlustur, DUZENLER } from './sablon.js';
import { ustSirayiYenile } from './planla.js';
import { boslukDoldur, yukseklikHizala, hizalamayiUygula } from './yerlesim.js';
import { cakismalariGider } from './duzelt.js';
import { teklifVerisi, dolapMetresi } from './teklif.js';
import { planSvg, gorunusSvg } from './teknik.js';
import { isBilgisi, bugunu } from './istakip.js';

const lira = new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 0 }), tl = n => lira.format(Math.round(n)) + ' TL'; // yaklaşık fiyatta kuruş yazılmaz
export const aralikYazi = x => x.az === x.cok ? tl(x.az) : `${lira.format(x.az)} – ${tl(x.cok)}`;
const kapakYazi = ad => /kapak/i.test(ad) ? ad : ad + ' kapak';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// [ad, teklifteki ürün, duvarlar: [a'nın adı, b'nin adı], başlangıç ölçüsü cm]
export const HF_TUR = {
  duz: ['Düz mutfak', 'mutfak', ['Duvar'], [360]], l: ['L mutfak', 'mutfak', ['Uzun duvar', 'Kısa duvar'], [360, 240]], u: ['U mutfak', 'mutfak', ['Orta duvar', 'Yan duvarlar (her biri)'], [320, 260]],
  paralel: ['Karşılıklı mutfak', 'mutfak', ['Duvar (karşılıklı iki sıra)'], [320]], gardirop: ['Gardırop', 'gardirop', ['Dolap genişliği'], [240]], vestiyer: ['Vestiyer', 'vestiyer', ['Duvar'], [180]],
  banyo: ['Banyo dolabı', 'banyo', ['Duvar'], [120]], tvunite: ['TV ünitesi', 'tv', ['Duvar'], [300]], kitaplik: ['Kütüphane', 'salon', ['Duvar'], [360]],
};
export const mutfakMi = t => HF_TUR[t]?.[1] === 'mutfak';
const EN_AZ = { duz: 150, l: 180, u: 240, paralel: 180, gardirop: 80, vestiyer: 90, banyo: 80, tvunite: 150, kitaplik: 80 };
const sinir = (v, az, cok, yok) => { const n = Number(String(v ?? '').replace(',', '.')); return v !== '' && v != null && Number.isFinite(n) ? Math.min(cok, Math.max(az, n)) : yok; };

// Girişler (ölçüler cm). Dışarıdan ya da eski kayıttan gelen bozuk değerler başlangıç değerine döner.
export function hizliAyar(g = {}) {
  const tur = Object.hasOwn(HF_TUR, g?.tur) ? g.tur : 'l', [, , ad, v] = HF_TUR[tur], d = DUZENLER[tur];
  return { tur, a: Math.round(sinir(g.a, EN_AZ[tur], 1200, v[0])), b: ad[1] ? Math.round(sinir(g.b, tur === 'u' ? 170 : 150, 800, v[1])) : 0, h: Math.round(sinir(g.h, 200, 400, 260)), duzen: d ? (Object.hasOwn(d, g.duzen) ? g.duzen : Object.keys(d)[0]) : '',
    pen: mutfakMi(tur) ? Math.round(sinir(g.pen, 0, 400, 0)) : 0, ust: g.ust !== false, cihaz: g.cihaz === true, nakliye: sinir(g.nakliye, 0, 1e7, 0), kdv: sinir(g.kdv, 0, 100, 20), pay: sinir(g.pay, 0, 40, 10), kar: sinir(g.kar, 0, 500, 0),
    ad: String(g.ad || '').trim().slice(0, 80), tel: String(g.tel || '').trim().slice(0, 40), disi: Array.isArray(g.disi) ? g.disi.filter(k => typeof k === 'string').slice(0, 100) : [] };
}

// Pencere evyenin üstüne konur; boy dolap, köşe ve davlumbaza taşmaz. Alt sıra yerinde kalır, üst sıra pencerenin iki yanına dizilir.
function pencereKoy(p, en, notlar) {
  const e = p.moduller.find(m => m.tip === 'alt_evye'); if (!e) return;
  const orta = e.x + e.w / 2, engel = p.moduller.filter(m => m.duvar === e.duvar && (TANIM[m.tip].sinif === 'boy' || /^(buzdolabi|davlumbaz|ust_lkose|ust_kose)$/.test(m.tip)));
  const a = Math.max(0, ...engel.filter(m => m.x + m.w / 2 < orta).map(m => m.x + m.w)), b = Math.min(e.duvar === 'arka' || e.duvar === 'on' ? p.oda.w : p.oda.d, ...engel.filter(m => m.x + m.w / 2 >= orta).map(m => m.x)), w = Math.min(en, b - a);
  if (w < 300) return;
  p.moduller.push({ ...yeniModul('pencere'), duvar: e.duvar, x: Math.round(Math.min(b - w, Math.max(a, orta - w / 2))), w });
  ustSirayiYenile(p, e.duvar);
  if (w < en) notlar.push(`Pencere örnekte ${Math.round(w / 10)} cm çizildi: yanında boy dolap, köşe ya da davlumbaz var.`);
}

// Verilen ölçüde örnek mobilya. bos: yeni projenin boş hâli (standartlar ve renkler ondan gelir)
export function hizliProje(bos, A) {
  const p = { ...bos, ad: HF_TUR[A.tur][0], ayar: { ...bos.ayar, maliyet: { ...(bos.ayar?.maliyet || {}), nakliye: A.nakliye, kdv: A.kdv, kar: A.kar } }, moduller: [] };
  projeAyarla(p.ayar);
  p.oda = { ...bos.oda, w: A.a * 10, d: A.b ? A.b * 10 : A.tur === 'paralel' ? 2600 : 3000, h: A.h * 10 };
  const notlar = mutfakOlustur({ tip: A.tur, duzen: A.duzen || undefined }, p);
  if (mutfakMi(A.tur)) {
    for (const d of new Set(p.moduller.filter(m => ['alt', 'boy'].includes(TANIM[m.tip].sinif) && m.duvar !== 'ada').map(m => m.duvar))) p.moduller.push(...boslukDoldur(d, p, yeniModul));
    if (A.pen) pencereKoy(p, A.pen * 10, notlar);
    if (!A.ust) p.moduller = p.moduller.filter(m => TANIM[m.tip].sinif !== 'ust' || m.tip === 'davlumbaz');
    else hizalamayiUygula(p, yukseklikHizala(p, yeniModul, Math.min(UST_HAT, p.oda.h)));
    cakismalariGider(p);
  }
  return { p, notlar: notlar.filter(n => !/Boş yerleri doldur/.test(n)) };
}

// Fiyat listesinde metre ya da metrekare fiyatı yazılmış kapak modelleri
export const fiyatliModeller = fiyat => [...new Set(Object.entries(fiyat || {}).filter(([k, v]) => /^(mtul|m2)\|/.test(k) && Number(v) > 0).map(([k]) => k.split('|').at(-1)))].filter(k => Object.hasOwn(KAPAK_MODELLERI, k));
const yuv = n => Math.round(n * 100) / 100;
export const yuvarla = n => { const k = n < 20000 ? 250 : n < 100000 ? 500 : 1000; return Math.round(n / k) * k; };

// Kapak modeli kapak modeli fiyat: [{ stil, ad, toplam, az, cok, eksik: fiyatı yazılmamış kalemler, yontem, T }], ucuzdan pahalıya
export function hizliFiyatlar(p, A, fiyat = {}) {
  projeAyarla(p.ayar);
  const kapakli = p.moduller.some(m => TANIM[m.tip].sinif !== 'yapi' && modulKapakStili(m)), modeller = fiyatliModeller(fiyat), l = kapakli && modeller.length ? modeller : [p.ayar.kapakModel || 'duz'], out = [];
  for (const stil of l) {
    const q = { ...p, ayar: { ...p.ayar, kapakModel: stil } }; delete q.ayar.kapakModelUst; delete q.ayar.kapakModelBoy;
    const T = teklifVerisi(q, fiyat), k = T.kalemler.filter(x => A.cihaz || x.grup !== 'Cihazlar'), ara = yuv(k.reduce((t, x) => t + x.tutar, 0)), toplam = yuv(ara * (1 + A.kdv / 100));
    const eksik = T.yontem === 'maliyet' ? [] : k.filter(x => x.fiyat === 0).map(x => x.ad);
    // dolabın kendisinin fiyatı yoksa satır yazılmaz: eksik kalemle ucuz görünmesin
    if (modeller.length && T.kalemler.some(x => x.fiyat === 0 && /^(mtul|m2)\|/.test(x.anahtar) && x.anahtar.endsWith('|' + stil))) continue;
    if (toplam > 0) out.push({ stil, ad: KAPAK_MODELLERI[stil] || 'Düz', toplam, az: yuvarla(toplam * (1 - A.pay / 100)), cok: yuvarla(toplam * (1 + A.pay / 100)), eksik, yontem: T.yontem, T });
  }
  projeAyarla(p.ayar);
  return out.sort((x, y) => x.toplam - y.toplam);
}

// Son bir yılda anlaşılan işlerin metre fiyatı (KDV dahil; tezgah, cihaz ve montaj o işlerde nasılsa öyle). kayitlar: [{ id, ad, proje, toplam }]
export function gecmisMetre(kayitlar, urun, bugun = bugunu()) {
  const sinirGun = `${Number(bugun.slice(0, 4)) - 1}${bugun.slice(4)}`, isler = [];
  for (const e of kayitlar) {
    const is = isBilgisi(e.proje), gun = is.tarih.onay || is.tarih.teslim || is.tarih.verildi || '';
    if (!['onay', 'uretim', 'montaj', 'teslim'].includes(is.durum) || !gun || gun < sinirGun) continue;
    const tutar = is.tutar || e.toplam || 0; if (!(tutar > 0)) continue;
    const m = dolapMetresi(e.proje), hepsi = Object.values(m).reduce((t, v) => t + v, 0);
    if (!(m[urun] >= 0.8) || m[urun] < hepsi * 0.85) continue; // işin tamamına yakını bu ürün olmalı
    isler.push({ id: e.id, ad: e.ad, gun, metre: m[urun], tutar, birim: tutar / m[urun] });
  }
  if (!isler.length) return null;
  const s = isler.map(x => x.birim).sort((a, b) => a - b), n = s.length;
  return { isler: isler.sort((a, b) => b.gun.localeCompare(a.gun)), az: s[0], cok: s[n - 1], orta: n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2 };
}

const olcuYazi = A => { const [ad, , d] = HF_TUR[A.tur]; return `${ad}, ${d.map((y, i) => `${y.toLocaleLowerCase('tr').replace(/ \(.*/, '')} ${[A.a, A.b][i]} cm`).join(', ')}`; };
// Müşteriye gidecek mesaj
export function hizliMesaj(A, liste, firma = {}) {
  const l = liste.filter(x => !A.disi.includes(x.stil)); if (!l.length) return '';
  return [`Merhaba${A.ad ? ' ' + A.ad : ''},`, '', `Verdiğiniz ölçüye göre yaklaşık fiyatımız:`, olcuYazi(A), '', ...l.map(x => `• ${l.length > 1 || x.yontem === 'metre' ? kapakYazi(x.ad) + ': ' : ''}${aralikYazi(x)}`), '',
    `${A.kdv > 0 ? 'KDV dahildir. ' : ''}${mutfakMi(A.tur) && !A.cihaz ? 'Ocak, fırın, buzdolabı gibi cihazlar dahil değildir. ' : ''}Kesin fiyat yerinde ölçü alındıktan ve seçimler yapıldıktan sonra belli olur.`, ...(firma.ad ? ['', firma.ad] : [])].join('\n');
}

const m1 = n => n.toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + ' m';
export function hizliSayfa(A, K, liste, gecmis, firma = {}, tel = '') {
  const [, urun, ad] = HF_TUR[A.tur], M = dolapMetresi(K.p), toplamM = M[urun] || 0, secili = liste.filter(x => !A.disi.includes(x.stil)), mesaj = hizliMesaj(A, liste, firma), mal = liste[0]?.yontem === 'maliyet' || !liste.length;
  const sayi = (k, y, v, br, ek = '') => `<label class="alan"><span>${y}</span><input type="number" inputmode="decimal" min="0" data-hf="${k}" value="${v}"${ek}>${br ? `<small>${br}</small>` : ''}</label>`, onay = (k, y, v) => `<label class="onay"><input type="checkbox" data-hf="${k}"${v ? ' checked' : ''}> ${y}</label>`;
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Ne yapılacak<small>Bu bölüm baskıya çıkmaz.</small></h1></header>
    <div class="kagitAyar"><label class="alan"><span>Tür</span><select data-hf="tur">${Object.entries(HF_TUR).map(([k, v]) => `<option value="${k}"${k === A.tur ? ' selected' : ''}>${v[0]}</option>`).join('')}</select></label>${DUZENLER[A.tur] ? `<label class="alan"><span>Düzen</span><select data-hf="duzen">${Object.entries(DUZENLER[A.tur]).map(([k, y]) => `<option value="${k}"${k === A.duzen ? ' selected' : ''}>${y}</option>`).join('')}</select></label>` : ''}${sayi('a', ad[0], A.a, 'cm')}${ad[1] ? sayi('b', ad[1], A.b, 'cm') : ''}${sayi('h', 'Tavan', A.h, 'cm')}${mutfakMi(A.tur) ? sayi('pen', 'Pencere genişliği', A.pen, 'cm') : ''}</div>
    <div class="kagitAyar">${mutfakMi(A.tur) ? onay('ust', 'Üst dolap var', A.ust) + onay('cihaz', 'Cihazlar fiyata girsin', A.cihaz) : ''}${sayi('nakliye', 'Montaj ve nakliye', A.nakliye, 'TL')}${sayi('kdv', 'KDV', A.kdv, '%')}${sayi('pay', 'Fiyat aralığı ±', A.pay, '%')}${mal ? sayi('kar', 'Kâr', A.kar, '%') : ''}</div>
    <div class="kagitAyar"><label class="alan genis"><span>Müşteri</span><input type="text" data-hf="ad" maxlength="80" autocomplete="off" value="${kac(A.ad)}"></label><label class="alan genis"><span>Telefon</span><input type="tel" data-hf="tel" maxlength="40" autocomplete="off" value="${kac(A.tel)}"></label></div>
    <div class="pgDugme"><button type="button" class="ana birincil" data-hf-is="ac">Yeni iş olarak aç</button><button type="button" data-hf-is="gun">Ne zaman biter?</button>${mesaj ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(mesaj)}" target="_blank" rel="noopener">WhatsApp ile gönder</a><button type="button" data-hf-is="kopya">Mesajı kopyala</button>` : ''}</div>
    <p class="aciklama">“Yeni iş olarak aç” bu ölçüdeki örnek çizimi müşterinin adıyla yeni proje yapar. Şu an açık olan projeniz Projeler’de durur.</p></section>`;
  const satir = x => `<tr${A.disi.includes(x.stil) ? ' class="hfDisi yazdirma"' : ''}><td class="yazdirma"><input type="checkbox" data-hf-sec="${kac(x.stil)}" aria-label="${kac(x.ad)} mesajda olsun"${A.disi.includes(x.stil) ? '' : ' checked'}></td><td>${x.yontem === 'maliyet' ? 'Maliyet + kâr hesabıyla' : kac(kapakYazi(x.ad))}${x.eksik.length ? `<small class="yazdirma">Fiyatı yazılmamış, toplama girmedi: ${kac([...new Set(x.eksik)].slice(0, 3).join(', '))}${new Set(x.eksik).size > 3 ? ' …' : ''}</small>` : ''}</td><td><b>${aralikYazi(x)}</b></td><td class="yazdirma hfHesap">${tl(x.toplam)}</td></tr>`;
  const say = s => K.p.moduller.filter(m => TANIM[m.tip].sinif === s && m.tip !== 'davlumbaz').length, duvarlar = [...new Set(K.p.moduller.filter(m => m.duvar !== 'ada' && !['yapi', 'tesisat'].includes(TANIM[m.tip].sinif)).map(m => m.duvar))];
  const G = gecmis ? `<h2 class="araBaslik">Aldığınız işlere göre<small> son bir yıl, ${gecmis.isler.length} iş</small></h2><p>Metresini <b>${tl(yuvarla(gecmis.orta))}</b>${gecmis.isler.length > 1 ? ` ortalamayla (${tl(yuvarla(gecmis.az))} – ${tl(yuvarla(gecmis.cok))})` : ''} aldınız. ${m1(toplamM)} için <b>${tl(yuvarla(gecmis.orta * toplamM))}</b> eder.</p>
      <p class="aciklama">Metre, alt, üst ve boy dolapların toplam genişliğidir. Tutar anlaşılan fiyattır; tezgah, cihaz ve montaj o işlerde nasılsa öyle girer. ${gecmis.isler.slice(0, 4).map(x => `${kac(x.ad)}: ${tl(yuvarla(x.birim))}`).join(' · ')}</p>`
    : '<h2 class="araBaslik">Aldığınız işlere göre</h2><p class="aciklama">Son bir yılda bu türde onaylanmış iş yok. İş takibinde “Onaylandı” yaptığınız işler çoğaldıkça buraya metre fiyatınız gelir.</p>';
  return giris + `<section class="sayfa maliyet hfSayfa"><header><h1>Yaklaşık fiyat<small>${A.ad ? 'Sayın ' + kac(A.ad) : kac(olcuYazi(A))}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    ${A.ad ? `<p>${kac(olcuYazi(A))}</p>` : ''}${K.notlar.length ? `<ul class="onUyari yazdirma">${K.notlar.map(n => `<li>${kac(n)}</li>`).join('')}</ul>` : ''}
    ${liste.length ? `<table class="maliyetTablo hfTablo"><thead><tr><th class="yazdirma">Mesajda</th><th>Kapak</th><th>Yaklaşık fiyat</th><th class="yazdirma hfHesap">Hesap</th></tr></thead><tbody>${liste.map(satir).join('')}</tbody></table>${secili.length ? '' : '<p class="onUyari yazdirma">Mesaja girecek kapak seçilmedi.</p>'}`
      : '<div class="pgSonuc uyari yazdirma">Bu ürün için satış fiyatı bulunamadı. Teklif dosyasında metre fiyatlarınızı ya da Hırdavat ve maliyet sayfasında birim fiyatlarınızı bir kez yazın; sonra burada kendiliğinden çıkar.</div>'}
    <p class="aciklama">${A.kdv > 0 ? 'KDV dahildir. ' : ''}${mutfakMi(A.tur) && !A.cihaz ? 'Ocak, fırın, buzdolabı gibi cihazlar dahil değildir. ' : ''}Kesin fiyat yerinde ölçü ve seçimlerden sonra belli olur.</p>
    <h2 class="araBaslik">Hesaplanan örnek</h2><div class="hfCizim"><figure><figcaption>Üstten</figcaption>${planSvg(K.p)}</figure>${duvarlar.slice(0, 3).map(d => `<figure><figcaption>${{ arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar' }[d]}</figcaption>${gorunusSvg(K.p, d)}</figure>`).join('')}</div>
    <p class="aciklama">${[say('alt') && `${say('alt')} alt`, say('ust') && `${say('ust')} üst`, say('boy') && `${say('boy')} boy`].filter(Boolean).join(', ')} modül; dolap toplamı ${m1(toplamM)}. Yerleşim örnektir, ölçü alınınca değişir.</p>
    <div class="yazdirma">${G}</div></section>`;
}
