// Montaj günü kartı: montaj ekibinin telefonda açtığı tek sayfa. Müşteri, adres ve telefon; modül modül "takıldı" işareti,
// kontrol listesi, eksik ve servis notu, fotoğraflar ve "montaj bitti". İşaretler projenin iş bilgisine yazılır (P.is.montaj).
import { modulNumaralari } from './kesim.js';
import { TANIM } from './moduller.js';
import { odaGorunumleri } from './odalar.js';
import { isBilgisi, DURUM_ADI, MONTAJ_KONTROL, MONTAJ_FOTO_SINIR } from './istakip.js';
import { telefonNo } from './siparis.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DUVAR_ADI = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar', ada: 'Ada' };

// Montajda takılacak dolaplar: [{ oda, duvar, liste: [{ id, no, ad, olcu }] }]
export function montajModulleri(p) {
  const out = [];
  for (const o of odaGorunumleri(p)) {
    const { no, sirali } = modulNumaralari(o.proje);
    for (const m of sirali) {
      const d = m.duvar || 'arka';
      let g = out.find(x => x.oda === o.ad && x.duvar === d);
      if (!g) out.push(g = { oda: o.ad, duvar: d, liste: [] });
      g.liste.push({ id: String(m.id), no: no[m.id], ad: TANIM[m.tip]?.ad || m.tip, olcu: `${Math.round(m.w)} × ${Math.round(m.h)} × ${Math.round(m.d)}` });
    }
  }
  return out;
}

// İlerleme: takılan modül ve işaretlenen kontrol sayısı
export function montajIlerleme(p) {
  const is = isBilgisi(p), M = montajModulleri(p).flatMap(g => g.liste);
  const takilan = M.filter(m => is.montaj.modul[m.id]).length, kontrol = MONTAJ_KONTROL.filter(([k]) => is.montaj.kontrol[k]).length;
  return { modul: M.length, takilan, kontrol, kontrolToplam: MONTAJ_KONTROL.length, tamam: takilan === M.length && kontrol === MONTAJ_KONTROL.length };
}

export function montajKartSayfa(p, firma = {}) {
  const is = isBilgisi(p), b = p.bilgi || {}, G = montajModulleri(p), I = montajIlerleme(p), mj = is.montaj;
  const tel = telefonNo(b.tel), gunYazi = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const cok = new Set(G.map(g => g.oda)).size > 1, yuzde = n => Math.round(n * 100);
  const oran = (I.takilan + I.kontrol) / Math.max(1, I.modul + I.kontrolToplam);
  const bas = `<header><h1>Montaj günü kartı<small>${kac(firma.ad || '')}</small></h1><span>${kac(DURUM_ADI[is.durum])}${is.tarih.montaj ? '<br>' + kac(gunYazi(is.tarih.montaj)) : ''}</span></header>
    <div class="mk-musteri"><b>${kac(b.musteri || p.ad || 'Adsız iş')}</b>${b.adres ? `<span>${kac(b.adres)}</span>` : '<span class="soluk">Adres yazılmamış (Oda › Müşteri).</span>'}
      <div class="mk-dugmeler yazdirma">${tel ? `<a class="dugme" href="tel:+${tel}">Ara</a><a class="dugme" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${b.adres ? `<a class="dugme" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(b.adres)}" target="_blank" rel="noopener">Haritada aç</a>` : ''}</div>
      ${b.tel ? `<span>Telefon: ${kac(b.tel)}</span>` : ''}</div>
    <div class="mk-dugmeler yazdirma"><button type="button" data-mk-ac="3b">3B’de bak</button><button type="button" data-mk-ac="teknik">Teknik çizim</button><button type="button" data-mk-ac="montaj">Montaj şablonu</button><button type="button" data-mk-ac="yeniden">Yeniden kesilecek parça</button></div>
    ${is.not ? `<p class="mk-not"><b>İş notu:</b> ${kac(is.not)}</p>` : ''}
    <div class="mk-ilerleme" role="img" aria-label="Montaj yüzde ${yuzde(oran)}"><i style="width:${yuzde(oran)}%"></i></div>
    <p class="mk-ozet">${I.takilan} / ${I.modul} dolap takıldı · ${I.kontrol} / ${I.kontrolToplam} kontrol</p>`;
  const kutu = (veri, id, yazi, isaret) => `<label class="mk-satir${isaret ? ' tamam' : ''}"><input type="checkbox" ${veri}="${kac(id)}"${isaret ? ' checked' : ''}><span>${yazi}</span></label>`;
  const moduller = G.map(g => `<h2 class="araBaslik">${kac((cok && g.oda ? g.oda + ' · ' : '') + (DUVAR_ADI[g.duvar] || g.duvar))}</h2>
    ${g.liste.map(m => kutu('data-mk-modul', m.id, `<b>${m.no}</b> ${kac(m.ad)} <small>${m.olcu} mm</small>`, mj.modul[m.id])).join('')}`).join('') || '<p class="aciklama">Bu projede dolap yok.</p>';
  const kontrol = MONTAJ_KONTROL.map(([k, y]) => kutu('data-mk-kontrol', k, kac(y), mj.kontrol[k])).join('');
  const foto = `<div class="mk-fotolar">${mj.foto.map((f, i) => `<figure><img src="${f.v}" alt="Montaj fotoğrafı ${i + 1}"><figcaption>${f.gun ? new Date(f.gun + 'T12:00:00').toLocaleDateString('tr-TR') : ''} <button type="button" class="mini tehlike yazdirma" data-mk-foto-sil="${i}">Sil</button></figcaption></figure>`).join('')}</div>
    ${mj.foto.length < MONTAJ_FOTO_SINIR ? `<label class="dugme mk-fotoEkle yazdirma">Fotoğraf ekle<input type="file" accept="image/*" capture="environment" data-mk-foto="1" hidden></label>` : `<p class="aciklama">En çok ${MONTAJ_FOTO_SINIR} fotoğraf saklanır.</p>`}`;
  const bitti = is.durum === 'teslim'
    ? `<p class="mk-bitti">Teslim edildi${is.tarih.teslim ? ' · ' + kac(gunYazi(is.tarih.teslim)) : ''}.</p>`
    : `<p class="yazdirma"><button type="button" class="ana" data-mk-bitti="1">Montaj bitti, teslim edildi</button></p>`;
  return `<section class="sayfa maliyet montajKart">${bas}
    <h2 class="araBaslik">Dolaplar</h2><p class="aciklama yazdirma">Numaralar teknik çizimdeki ve parça etiketlerindeki numaralardır. Taktıkça işaretleyin.</p>${moduller}
    <h2 class="araBaslik">Kontrol listesi</h2>${kontrol}
    <h2 class="araBaslik">Eksik ve servis notu</h2><textarea data-mk-eksik="1" rows="3" maxlength="1000" placeholder="ör. 3 numaralı kapak çizik geldi, değişecek; tezgah ek yeri cumartesi silikonlanacak">${kac(mj.eksik)}</textarea>
    <h2 class="araBaslik">Fotoğraflar</h2>${foto}
    ${bitti}
    <p class="aciklama">İşaretler, not ve fotoğraflar projeyle kaydedilir; ortak depoda öbür cihazlarda da görünür. Müşteriye giden 3B bağlantıya girmez.</p></section>`;
}
