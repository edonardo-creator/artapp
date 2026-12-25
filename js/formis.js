// Müşteri bilgi formunun atölye tarafı: gelen mesajdan müşteri bilgisi, oda ve ilk seçimler. Form sayfası form.html, ortak dil form.js.
import { yeniModul, projeAyarla } from './moduller.js';
import { oneriOdasi } from './oneri.js';
import { duvarBoyu } from './yerlesim.js';
import { planSvg } from './teknik.js';
import { URUN, YER, formSatirlari } from './form.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const urunAdi = c => URUN.find(u => u[0] === c.urun)?.[1] || '';
const yerX = (yer, boy, w) => Math.round(Math.max(0, Math.min(boy - w, boy * YER[yer] - w / 2)) / 10) * 10;

// Boş projeye müşteri bilgisi, oda ve odadaki sabit öğeler yazılır. Verilmeyen ölçü yeni projenin ölçüsünde kalır (eksik listesinde söylenir).
export function formdanProje(bos, c) {
  const eksik = [], p = { ...bos, ad: [urunAdi(c), c.ad].filter(Boolean).join(' · '), ayar: { ...bos.ayar }, moduller: [], bilgi: { ...(c.ad ? { musteri: c.ad } : {}), ...(c.adres ? { adres: c.adres } : {}), ...(c.tel ? { tel: c.tel } : {}), ...(c.id ? { form: c.id } : {}) } };
  projeAyarla(p.ayar);
  const mm = (k, az, yok, ad) => { if (c[k]) return Math.max(az, c[k] * 10); if (ad) eksik.push(ad); return yok; };
  p.oda = { ...bos.oda, w: mm('a', 1200, bos.oda.w, c.urun === 'mutfak' ? 'karşı duvar' : 'duvar'), d: mm('b', 1200, bos.oda.d, ['mutfak', 'gardirop', 'banyo'].includes(c.urun) ? 'yan duvar' : ''), h: mm('h', 2000, bos.oda.h, 'tavan') };
  const g = {}, yer = (k, x, tip) => { if (!c[k]) return; const [d, y] = c[k], w = yeniModul(tip).w; g[k] = d; g[x] = yerX(y, duvarBoyu(d, p.oda), k === 'su' ? 0 : w); };
  yer('pen', 'penX', 'pencere'); yer('kapi', 'kapiX', 'kapi'); yer('su', 'suX', 'su_giris');
  if (g.pen) g.penW = yeniModul('pencere').w;
  const q = oneriOdasi(p, g);
  if (c.urun === 'gardirop') q.ayar.gardirop = { ...(c.kadin != null || c.erkek != null || c.cocuk != null ? { kadin: c.kadin || 0, erkek: c.erkek || 0, cocuk: c.cocuk || 0 } : {}), ...(c.a && !c.b ? { duvar: 'arka' } : {}) };
  if (['banyo', 'vestiyer', 'tv'].includes(c.urun)) q.ayar.yerOneri = { tur: c.urun === 'tv' ? 'tvunite' : c.urun, ...(c.urun !== 'banyo' ? { duvar: 'arka' } : {}) };
  q.is = { durum: 'teklif', not: [`Bilgi formu${c.tarih ? ' (' + c.tarih.split('-').reverse().join('.') + ')' : ''}:`, ...formSatirlari(c).map(([k, v]) => `${k}: ${v}`), ...(c.not ? ['Müşterinin notu: ' + c.not] : [])].join('\n').slice(0, 2000) };
  return { p: q, eksik };
}
// Formdan hızlı fiyat girişleri (hizlifiyat.js)
export function formdanHizli(c) {
  const tur = { mutfak: c.sekil || 'l', gardirop: 'gardirop', banyo: 'banyo', vestiyer: 'vestiyer', tv: 'tvunite' }[c.urun]; if (!tur) return null;
  return { tur, a: c.a, b: c.b, h: c.h, ad: c.ad, tel: c.tel, ...(c.urun === 'mutfak' && c.pen ? { pen: 120 } : {}), ...(c.kapak ? { duzen: c.kapak } : {}) };
}
export const formDavet = (adres, firma = {}) => ['Merhaba,', '', 'Size doğru fiyat ve çizim hazırlayabilmemiz için şu kısa formu doldurur musunuz? İki dakika sürer:', adres, '', 'Yerin birkaç fotoğrafını da buradan gönderirseniz çok iyi olur.', ...(firma.ad ? ['', firma.ad] : [])].join('\n');

export function formSayfa({ adres = '', tel = '', gelen = '', cevap = null, hata = '', bos = null, eski = null }, firma = {}) {
  const davet = formDavet(adres, firma), k = cevap && bos ? formdanProje(bos, cevap) : null;
  const sonuc = k ? `<section class="sayfa maliyet fmSonuc"><header><h1>${kac(urunAdi(cevap))}<small>${kac(cevap.ad || 'Adı yazılmamış')}</small></h1><span>${kac(cevap.tel)}<br>${kac(cevap.adres)}</span></header>
    ${eski ? `<div class="pgSonuc uyari yazdirma">Bu form daha önce “${kac(eski.ad)}” işine açılmış. <button type="button" class="baglanti" data-fm-is="eski">O işi aç</button></div>` : ''}
    <div class="fmIki"><dl class="fmListe">${formSatirlari(cevap).map(([a, b]) => `<div><dt>${kac(a)}</dt><dd>${kac(b)}</dd></div>`).join('')}${cevap.not ? `<div><dt>Not</dt><dd>${kac(cevap.not)}</dd></div>` : ''}</dl><figure><figcaption>Odanın yaklaşık planı</figcaption>${planSvg(k.p)}</figure></div>
    ${k.eksik.length ? `<p class="onUyari">Müşteri şu ölçüleri yazmamış, çizimde başlangıç ölçüsü durur: ${k.eksik.join(', ')}.</p>` : ''}
    <div class="pgDugme yazdirma"><button type="button" class="ana birincil" data-fm-is="ac">Yeni iş olarak aç</button>${formdanHizli(cevap) ? '<button type="button" data-fm-is="fiyat">Hızlı fiyat çıkar</button>' : ''}</div>
    <p class="aciklama">Yeni işte müşterinin adı, telefonu, adresi ve cevapları yazılı gelir${cevap.urun === 'mutfak' ? '; ardından bu odaya üç mutfak önerisi açılır' : cevap.urun === 'gardirop' ? '; ardından bu odaya üç gardırop önerisi açılır' : ['banyo', 'vestiyer', 'tv'].includes(cevap.urun) ? '; ardından bu yer için hazır düzenler önerilir' : ''}. Pencere, kapı ve su yeri müşterinin tarifidir: kesmeden önce ölçü alın.</p></section>` : '';
  return `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>1. Formu müşteriye gönderin<small>Müşteri telefonunda doldurur, cevabı size WhatsApp mesajı olarak gelir.</small></h1></header>
    <div class="kagitAyar"><label class="alan genis"><span>Cevabın geleceği WhatsApp numarası</span><input type="tel" data-fm="tel" maxlength="40" placeholder="0532 000 00 00" value="${kac(tel)}"></label></div>
    ${adres ? `<div class="pgDugme"><a class="dugme" href="https://wa.me/?text=${encodeURIComponent(davet)}" target="_blank" rel="noopener">WhatsApp ile gönder</a><button type="button" data-fm-is="kopya">Bağlantıyı kopyala</button><a class="dugme" href="${kac(adres)}" target="_blank" rel="noopener">Formu gör</a></div>` : '<p class="onUyari">Numarayı yazın; bağlantı hazırlansın.</p>'}
    <p class="aciklama">Bağlantı her müşteri için aynıdır; internet sitenize ya da Instagram profilinize de koyabilirsiniz. İçinde yalnız firmanızın adı, iletişim yazısı ve bu numara vardır. Müşterinin yazdıkları bir sunucuya gitmez.</p></section>
    <section class="sayfa maliyet yazdirma siparisGiris"><header><h1>2. Gelen cevabı yapıştırın</h1></header>
    <label class="alan genis fmGelen"><span>WhatsApp’tan gelen mesajın tamamı</span><textarea data-fm="gelen" rows="4">${kac(gelen)}</textarea></label>
    <div class="pgDugme"><button type="button" class="ana birincil" data-fm-is="oku">Formu oku</button></div>${hata ? `<div class="pgSonuc kotu" role="status">${kac(hata)}</div>` : ''}</section>${sonuc}`;
}
