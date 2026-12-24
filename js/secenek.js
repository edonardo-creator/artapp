// Teklif seçenekleri: aynı işin farklı hâlleri (ör. "Ekonomik", "Lake kapaklı") projeyle birlikte saklanır,
// resim, malzeme ve fiyatlarıyla yan yana karşılaştırılır; seçilen hâle geri dönülür. P.secenekler: [{ id, ad, not, tarih, gorsel, veri }]
import { projeAyarla, KAPAK_MODELLERI } from './moduller.js';
import { odaGorunumleri } from './odalar.js';
import { teklifVerisi } from './teklif.js';
import { tl } from './maliyet.js';
import { renkAdi } from './renkler.js';
import { tezgahAdi } from './tezgahkatalog.js';
import { kulpSecimAdi } from './kulpsuz.js';
import { uretimAyari } from './uretim.js';

import { depoOzeti } from './depo.js';
export const SECENEK_SINIR = 4;
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kopya = o => JSON.parse(JSON.stringify(o));
// Seçenekle değişmeyen alanlar: işin kimliği, müşteri, iş takibi; ayarda teklif şartları, kesim artıkları ve stok düşümü
const PROJE_DISI = ['id', 'ad', 'bilgi', 'is', 'secenekler', 'surum'], AYAR_DISI = ['maliyet', 'hirdavatDusulen', 'kesim'];

// Projenin çizim verisi (seçenekte saklanan kısım)
export function secenekVerisi(p) {
  const v = kopya(p);
  for (const k of PROJE_DISI) delete v[k];
  if (v.ayar) for (const k of AYAR_DISI) delete v.ayar[k];
  return v;
}
// Seçeneğin projeye uygulanmış hâli (p değişmez); müşteri, iş bilgisi, teklif şartları ve seçenekler korunur
export function secenekProje(p, s) {
  const y = kopya(s.veri);
  for (const k of PROJE_DISI) if (p[k] !== undefined) y[k] = kopya(p[k]);
  y.ayar = { ...(y.ayar || {}) };
  for (const k of AYAR_DISI) if (p.ayar?.[k] !== undefined) y.ayar[k] = kopya(p.ayar[k]);
  return y;
}
export function secenekListesi(p) {
  return (Array.isArray(p.secenekler) ? p.secenekler : []).filter(s => s && s.id && s.veri && Array.isArray(s.veri.moduller) && s.veri.oda).slice(0, SECENEK_SINIR)
    .map(s => ({ id: String(s.id), ad: String(s.ad || '').slice(0, 40), not: String(s.not || '').slice(0, 300), tarih: Number(s.tarih) || 0, gorsel: /^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(s.gorsel || '') ? s.gorsel : '', veri: s.veri }));
}
// Alan sırasından bağımsız karşılaştırma; bakış ve açık oda gibi görünüm bilgisi sayılmaz
const sirali = o => Array.isArray(o) ? o.map(sirali) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).sort().map(k => [k, sirali(o[k])])) : o;
const imza = v => { const { bakislar, aktifOda, ...k } = v; return JSON.stringify(sirali(k)); };
export function ekrandakiSecenek(p, liste = secenekListesi(p)) {
  const i = imza(secenekVerisi(p));
  return liste.find(s => imza(s.veri) === i)?.id || '';
}

function ozellik(p, fiyat) {
  let dolap = 0;
  for (const g of odaGorunumleri(p)) dolap += g.proje.moduller.length;
  projeAyarla(p.ayar);
  const depo = depoOzeti(p);
  const T = teklifVerisi(p, fiyat); projeAyarla(p.ayar);
  const stil = a => KAPAK_MODELLERI[p.ayar?.[a]] || KAPAK_MODELLERI[p.ayar?.kapakModel] || KAPAK_MODELLERI.duz;
  const tek = (...l) => [...new Set(l.filter(Boolean))].join(' / '), renk = r => r ? renkAdi(r) || 'Özel renk' : '';
  return { toplam: T.genelToplam, fiyatsiz: T.fiyatsiz, satir: {
    'Kapak malzemesi': uretimAyari(p).kapak, 'Kapak modeli': tek(stil('kapakModel'), stil('kapakModelUst'), stil('kapakModelBoy')),
    'Kapak rengi': tek(renk(p.renk?.kapak), renk(p.renk?.ustKapak)), 'Tezgah': T.tezgahVar ? tezgahAdi(p, { kodlu: false }) : '', 'Kulp': kulpSecimAdi(p.ayar?.kulp || 'cubuk', p.ayar),
    'Modül sayısı': String(dolap), 'Depolama': depo.litre ? `${Math.round(depo.litre / 10) * 10} litre, ${depo.cekmece} çekmece` : '', 'Aksesuar': T.aksesuar.concat(T.takilar).reduce((t, x) => t + x.adet, 0) ? T.aksesuar.concat(T.takilar).reduce((t, x) => t + x.adet, 0) + ' adet' : '' },
    renkler: [p.renk?.kapak, p.renk?.ustKapak, p.renk?.govde, p.renk?.tezgah].filter(Boolean) };
}
// İşin malzeme özeti (sözleşmede): { 'Kapak malzemesi': … }
export const isIcerigi = (p, fiyat = {}) => { const { Depolama, ...s } = ozellik(p, fiyat).satir; return s; };
// Karşılaştırma sütunları: saklanan seçenekler, ekrandaki çizim bunlardan farklıysa o da eklenir
export function karsilastir(p, fiyat = {}, gorsel = '') {
  const L = secenekListesi(p), acik = ekrandakiSecenek(p, L);
  const sutun = L.map(s => ({ id: s.id, ad: s.ad, not: s.not, gorsel: s.gorsel, ekranda: s.id === acik, ...ozellik(secenekProje(p, s), fiyat) }));
  if (!acik) sutun.push({ id: '', ad: 'Ekrandaki çizim', not: '', gorsel, ekranda: true, ...ozellik(p, fiyat) });
  projeAyarla(p.ayar);
  const fiyatli = sutun.filter(s => s.toplam > 0), taban = fiyatli.length ? Math.min(...fiyatli.map(s => s.toplam)) : 0;
  for (const s of sutun) s.fark = s.toplam > 0 && taban ? Math.round((s.toplam - taban) * 100) / 100 : 0;
  return sutun;
}

export function secenekSayfa(p, fiyat = {}, firma = {}, gorsel = '') {
  const K = karsilastir(p, fiyat, gorsel), L = secenekListesi(p), b = p.bilgi || {};
  const satirlar = Object.keys(K[0].satir).filter(k => K.some(s => s.satir[k]));
  const farkli = k => new Set(K.map(s => k === 'Kapak rengi' ? s.renkler.slice(0, 2).join() : s.satir[k])).size > 1;
  const kayitsiz = K.find(s => !s.id);
  const kart = s => `<article class="skKart${s.ekranda ? ' ekranda' : ''}">
    ${s.gorsel ? `<img src="${s.gorsel}" alt="${kac(s.ad)} görünümü">` : '<div class="skBos">Görüntü yok</div>'}
    <h2>${kac(s.ad || 'Adsız seçenek')}</h2>${s.not ? `<p>${kac(s.not)}</p>` : ''}
    <div class="skRenk">${s.renkler.map(r => `<i style="background:${kac(r)}"></i>`).join('')}</div>
    <dl>${satirlar.map(k => `<div${K.length > 1 && farkli(k) ? ' class="fark"' : ''}><dt>${k}</dt><dd>${kac(s.satir[k] || '—')}</dd></div>`).join('')}</dl>
    <div class="skFiyat"><small>Genel toplam (KDV dahil)</small><b>${s.toplam > 0 ? tl(s.toplam) : '—'}</b>${s.toplam > 0 && K.filter(x => x.toplam > 0).length > 1 ? `<small>${s.fark > 0 ? '+' + tl(s.fark) : K.some(x => x.fark > 0) ? 'en uygun' : 'aynı fiyat'}</small>` : ''}</div>
    ${s.id ? `<div class="skDugme yazdirma">${s.ekranda ? '<span>Ekrandaki çizim</span>' : `<button type="button" data-sk-gec="${kac(s.id)}">Bu seçeneğe geç</button>`}<button type="button" class="mini tehlike" data-sk-sil="${kac(s.id)}">Sil</button></div>` : ''}</article>`;
  return `<section class="sayfa maliyet tk-giris yazdirma skGiris"><header><h1>Teklif seçenekleri<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${L.length} / ${SECENEK_SINIR}</span></header>
    ${L.length < SECENEK_SINIR ? (kayitsiz ? `<div class="skEkle"><label class="alan"><span>Ekrandaki çizimi seçenek olarak sakla</span><input type="text" maxlength="40" data-sk-ad="1" placeholder="ör. Ekonomik, Lake kapaklı" aria-label="Seçeneğin adı"></label><button type="button" class="ana" data-sk-ekle="1">Sakla</button></div>` : '<p>Ekrandaki çizim saklı. Yeni seçenek için çizimde kapağı, rengi ya da dolapları değiştirip buraya dönün.</p>') : `<p>En çok ${SECENEK_SINIR} seçenek saklanır. Yenisi için birini silin.</p>`}
    ${L.length ? `<table class="maliyetTablo"><tbody>${L.map(s => `<tr><td><input type="text" maxlength="40" data-sk-alan="${kac(s.id)}|ad" value="${kac(s.ad)}" aria-label="Seçeneğin adı"></td><td><input type="text" maxlength="300" data-sk-alan="${kac(s.id)}|not" value="${kac(s.not)}" placeholder="Müşteriye açıklama (isteğe bağlı)" aria-label="Açıklama"></td></tr>`).join('')}</tbody></table>` : ''}
    <p class="aciklama">Önce çizimin bu hâlini saklayın, sonra kapağı, rengi, tezgahı ya da dolapları değiştirip yeni hâlini de saklayın. Aşağıda hepsi resmi ve fiyatıyla yan yana çıkar. Fiyatlar “Teklif dosyası”ndaki satış fiyatlarından hesaplanır; iskonto, KDV ve nakliye bütün seçeneklerde aynıdır.</p></section>
    <section class="sayfa maliyet skSayfa"><header><h1>${kac(p.ad)}<small>${b.musteri ? 'Sayın ' + kac(b.musteri) : 'Teklif seçenekleri'}</small></h1><span>${kac(firma.ad || '')}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    <div class="skIzgara" style="--sk:${Math.min(3, K.length)};--skb:${K.length}">${K.map(kart).join('')}</div>
    <p class="aciklama">Görseller temsilidir.${K.length > 1 ? ' Koyu yazılan satırlar seçenekler arasında değişenlerdir.' : ''}${K.some(s => s.fiyatsiz) ? '<span class="yazdirma"> Bazı kalemlerin satış fiyatı girilmemiş; toplam eksik olabilir (Teklif dosyası).</span>' : ''}</p></section>`;
}
