// Müşteri rehberi: kitaplıktaki projelerden müşteriler (ad, telefon, adres), her müşterinin bütün işleri, toplam ödeme ve alacak.
// Ayrı bir liste tutulmaz: müşteri bilgisi her projenin "Oda › Müşteri" alanlarındadır. Aynı telefon ya da aynı ad tek müşteri sayılır.
import { isOzeti, DURUM_ADI, bugunu } from './istakip.js';
import { telefonNo } from './siparis.js';

const HARF = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u' };
export const adAnahtari = s => String(s || '').trim().toLocaleLowerCase('tr').replace(/[çğıiöşü]/g, c => HARF[c]).replace(/\s+/g, ' ');

// kayitlar: [{ id, ad, tarih, proje, teklifToplam }]. Dönen: müşteriler, en son işi olan başta
export function musteriListesi(kayitlar, bugun = bugunu()) {
  const gruplar = [], telle = new Map(), adla = new Map();
  for (const k of kayitlar) {
    const b = k.proje?.bilgi || {}, ad = String(b.musteri || '').trim();
    const tel = telefonNo(b.tel), an = adAnahtari(ad);
    if (!ad && !tel) continue;
    let g = (tel && telle.get(tel)) || (an && adla.get(an));
    if (!g) { g = { ad, tel: b.tel || '', telNo: tel, adres: b.adres || '', isler: [] }; gruplar.push(g); }
    if (tel && !g.telNo) { g.telNo = tel; g.tel = b.tel; }
    if (tel) telle.set(tel, g);
    if (an) adla.set(an, g);
    if (!g.ad && ad) g.ad = ad;
    if (b.adres && !g.adres) g.adres = b.adres;
    const o = isOzeti(k.proje, k.teklifToplam || 0, bugun);
    g.isler.push({ id: k.id, ad: k.ad || k.proje?.ad || 'Adsız', tarih: k.tarih || 0, durum: o.durum, durumAdi: DURUM_ADI[o.durum], anlasilan: o.durum === 'iptal' ? 0 : o.anlasilan, alinan: o.alinan, kalan: o.durum === 'iptal' || !['onay', 'uretim', 'montaj', 'teslim'].includes(o.durum) ? 0 : Math.max(0, o.kalan), adres: b.adres || '' });
  }
  const y = n => Math.round(n * 100) / 100;
  for (const g of gruplar) {
    g.isler.sort((a, b) => b.tarih - a.tarih);
    g.son = g.isler[0]?.tarih || 0;
    g.toplam = y(g.isler.filter(i => ['onay', 'uretim', 'montaj', 'teslim'].includes(i.durum)).reduce((t, i) => t + i.anlasilan, 0));
    g.alinan = y(g.isler.reduce((t, i) => t + i.alinan, 0));
    g.alacak = y(g.isler.reduce((t, i) => t + i.kalan, 0));
    g.acik = g.isler.filter(i => !['teslim', 'iptal'].includes(i.durum)).length;
  }
  return gruplar.sort((a, b) => b.son - a.son);
}

export function musteriAra(liste, metin) {
  const m = adAnahtari(metin), rakam = String(metin || '').replace(/\D/g, '');
  if (!m) return liste;
  return liste.filter(g => adAnahtari(g.ad).includes(m) || adAnahtari(g.adres).includes(m) || (rakam.length >= 3 && g.telNo.includes(rakam)) || g.isler.some(i => adAnahtari(i.ad).includes(m)));
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tl = n => n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
export function musteriSayfa(liste, { ara = '', acikId = '', tumSayi = liste.length } = {}) {
  const kart = (g, i) => {
    const kimlik = g.telNo || adAnahtari(g.ad);
    return `<article class="mrKart${g.alacak > 0.009 ? ' alacakli' : ''}"><header><div><b>${kac(g.ad || 'Adı yazılmamış')}</b>${g.adres ? `<small>${kac(g.adres)}</small>` : ''}${g.tel ? `<small>${kac(g.tel)}</small>` : ''}</div>
      <div class="mrPara">${g.toplam ? `<span>${tl(g.toplam)}</span>` : ''}${g.alacak > 0.009 ? `<b>Alacak ${tl(g.alacak)}</b>` : g.toplam ? '<small>ödendi</small>' : ''}</div></header>
      <div class="mrDugmeler yazdirma">${g.telNo ? `<a class="dugme" href="tel:+${g.telNo}">Ara</a><a class="dugme" href="https://wa.me/${g.telNo}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${g.adres ? `<a class="dugme" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(g.adres)}" target="_blank" rel="noopener">Harita</a>` : ''}<button type="button" class="ana" data-mr-yeni="${i}">Yeni iş aç</button></div>
      <details class="acilir"${acikId === kimlik ? ' open' : ''} data-mr-kimlik="${kac(kimlik)}"><summary>${g.isler.length} iş${g.acik ? ` · ${g.acik} açık` : ''}</summary>
        <table class="maliyetTablo mrTablo"><tbody>${g.isler.map(s => `<tr><td>${kac(s.ad)}<small>${s.tarih ? new Date(s.tarih).toLocaleDateString('tr-TR') : ''}</small></td><td><span class="mrDurum d-${s.durum}">${kac(s.durumAdi)}</span></td><td class="sag">${s.anlasilan ? tl(s.anlasilan) : '—'}${s.kalan > 0.009 ? `<small>kalan ${tl(s.kalan)}</small>` : ''}</td><td class="sag yazdirma"><div class="mrIsDug"><button type="button" class="mini" data-mr-ac="${kac(s.id)}">Aç</button><button type="button" class="mini" data-mr-is="${kac(s.id)}">İş</button></div></td></tr>`).join('')}</tbody></table></details></article>`;
  };
  const alacak = liste.reduce((t, g) => t + g.alacak, 0);
  return `<section class="sayfa maliyet mrSayfa"><header><h1>Müşteri rehberi<small>Projelerdeki müşteri bilgisinden</small></h1><span>${tumSayi} müşteri${alacak > 0.009 ? `<br><b>Alacak ${tl(alacak)}</b>` : ''}</span></header>
    <p class="yazdirma"><input type="search" class="mrAra" data-mr-ara="1" value="${kac(ara)}" placeholder="Ad, telefon, adres ya da iş ara" aria-label="Müşteri ara"></p>
    ${liste.map(kart).join('') || `<p class="aciklama">${ara ? 'Aramaya uyan müşteri yok.' : 'Henüz müşteri yok. Projede “Oda › Müşteri” alanlarına ad, adres ve telefon yazınca müşteri burada görünür.'}</p>`}
    <p class="aciklama">Aynı telefon numarası ya da aynı ad bir müşteri sayılır. “Yeni iş aç” müşterinin bilgisiyle boş bir proje açar. Müşteri bilgisini değiştirmek için projeyi açıp “Oda › Müşteri”yi düzeltin.</p></section>`;
}
