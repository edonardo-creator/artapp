// Montaj günü kartı: montaj ekibinin telefonda açtığı tek sayfa. Müşteri, adres ve telefon; modül modül "takıldı" işareti,
// kontrol listesi, eksik ve servis notu, fotoğraflar ve "montaj bitti". İşaretler projenin iş bilgisine yazılır (P.is.montaj).
import { gonyeNotlari } from './gonye.js';
import { kotNotlari } from './zemin.js';
import { modulNumaralari } from './kesim.js';
import { TANIM, projeAyarla } from './moduller.js';
import { odaGorunumleri } from './odalar.js';
import { EKSIK_TURLERI, EKSIK_KESIM, EKSIK_SINIR, EKSIK_FOTO_SINIR, eksikAcik, eksikAdi, isBilgisi, DURUM_ADI, MONTAJ_KONTROL, MONTAJ_FOTO_SINIR } from './istakip.js';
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

// Montaj eksik listesi: dolap, tür, açıklama ve fotoğraf; giderilince kapatılır, gerekirse yeniden kesime gider
export function eksikBolumu(mj, G, usta = false) {
  const acik = mj.eksikler.filter(eksikAcik), biten = mj.eksikler.filter(e => !eksikAcik(e)), fotoVar = mj.eksikler.filter(e => e.foto).length, g = t => t ? new Date(t + 'T12:00:00').toLocaleDateString('tr-TR') : '';
  const satir = e => `<div class="mk-eksik${eksikAcik(e) ? '' : ' tamam'}">${e.foto ? `<img src="${e.foto}" alt="Eksik fotoğrafı">` : ''}<div><b>${kac(e.ad || 'Genel')}</b><span>${kac([eksikAdi(e), e.not].filter(Boolean).join(': '))}</span><small>${g(e.gun)}${e.bitti ? ` · ${g(e.bitti)} giderildi` : e.servis ? ` · ${g(e.servis)} servis kaydına yazıldı` : ''}</small>
    <div class="mk-dugmeler yazdirma">${eksikAcik(e) ? `<button type="button" class="ana" data-mke-bitti="${kac(e.id)}">Giderildi</button>${!usta && EKSIK_KESIM.has(e.tur) && e.modul ? `<button type="button" data-mke-kes="${kac(e.id)}">Yeniden kes</button>` : ''}${!usta && !e.foto && fotoVar < EKSIK_FOTO_SINIR ? `<label class="dugme">Fotoğraf<input type="file" accept="image/*" capture="environment" data-mke-foto="${kac(e.id)}" hidden></label>` : ''}` : e.bitti ? `<button type="button" data-mke-ac="${kac(e.id)}">Yeniden aç</button>` : ''}<button type="button" class="tehlike" data-mke-sil="${kac(e.id)}">Sil</button></div></div></div>`;
  const cok = new Set(G.map(x => x.oda)).size > 1;
  return `<h2 class="araBaslik">Eksik listesi${mj.eksikler.length ? ` <small>${acik.length} açık, ${biten.length} kapandı</small>` : ''}</h2>${acik.map(satir).join('') || '<p class="aciklama">Açık eksik yok.</p>'}
    ${mj.eksikler.length < EKSIK_SINIR ? `<div class="mk-eksikForm yazdirma"><label class="alan"><span>Dolap</span><select data-mke-alan="modul"><option value="">Genel</option>${G.flatMap(x => x.liste.map(m => `<option value="${kac(m.id)}">${kac((cok && x.oda ? x.oda + ' · ' : '') + `No ${m.no} ${m.ad}`)}</option>`)).join('')}</select></label>
      <label class="alan"><span>Ne var?</span><select data-mke-alan="tur">${EKSIK_TURLERI.map(([k, y]) => `<option value="${k}">${kac(y)}</option>`).join('')}</select></label>
      <label class="alan genis"><span>Açıklama</span><input type="text" maxlength="300" data-mke-alan="not" placeholder="ör. Sağ kapağın alt köşesi çizik"></label><button type="button" class="ana" data-mke-ekle="1">Listeye ekle</button></div>` : ''}
    ${biten.length ? `<details class="acilir yazdirma"><summary>Kapananlar (${biten.length})</summary>${biten.map(satir).join('')}</details>` : ''}`;
}

const kotlari = p => odaGorunumleri(p).flatMap((g, i, l) => { projeAyarla(g.proje.ayar); return kotNotlari(g.proje).map(y => (l.length > 1 && g.ad ? g.ad + ': ' : '') + y); });
const gonyeleri = p => odaGorunumleri(p).flatMap((g, i, l) => gonyeNotlari(g.proje).map(y => (l.length > 1 && g.ad ? g.ad + ': ' : '') + y));
// usta: montajcı linkten açtı ({ ad, bitti }): işaretler kendi telefonunda kalır, bilgi WhatsApp mesajıyla atölyeye döner
export function montajKartSayfa(p, firma = {}, usta = null) {
  const is = isBilgisi(p), b = p.bilgi || {}, G = montajModulleri(p), I = montajIlerleme(p), mj = is.montaj;
  const tel = telefonNo(b.tel), gunYazi = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
  const cok = new Set(G.map(g => g.oda)).size > 1, yuzde = n => Math.round(n * 100);
  const oran = (I.takilan + I.kontrol) / Math.max(1, I.modul + I.kontrolToplam);
  const bas = `<header><h1>Montaj günü kartı<small>${kac(firma.ad || '')}</small></h1><span>${kac(DURUM_ADI[is.durum])}${is.tarih.montaj ? '<br>' + kac(gunYazi(is.tarih.montaj)) : ''}</span></header>
    <div class="mk-musteri"><b>${kac(b.musteri || p.ad || 'Adsız iş')}</b>${b.adres ? `<span>${kac(b.adres)}</span>` : '<span class="soluk">Adres yazılmamış (Oda › Müşteri).</span>'}
      <div class="mk-dugmeler yazdirma">${tel ? `<a class="dugme" href="tel:+${tel}">Ara</a><a class="dugme" href="https://wa.me/${tel}" target="_blank" rel="noopener">WhatsApp</a>` : ''}${b.adres ? `<a class="dugme" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(b.adres)}" target="_blank" rel="noopener">Haritada aç</a>` : ''}</div>
      ${b.tel ? `<span>Telefon: ${kac(b.tel)}</span>` : ''}</div>
    <div class="mk-dugmeler yazdirma">${(l => usta && l.length > 1 ? l.map((g, i) => `<button type="button" data-mk-oda="${i}">${kac(g.ad)}: 3B’de bak</button>`).join('') : '<button type="button" data-mk-ac="3b">3B’de bak</button>')(odaGorunumleri(p))}<button type="button" data-mk-ac="teknik">Teknik çizim</button><button type="button" data-mk-ac="montaj">Montaj şablonu</button><button type="button" data-mk-ac="asma">Asma planı</button>${usta ? '' : '<button type="button" data-mk-ac="yeniden">Yeniden kesilecek parça</button>'}</div>
    ${usta ? '' : `<div class="mk-dugmeler mk-link yazdirma"><button type="button" class="ana" data-mk-link="ac">Montajcıya link gönder</button><button type="button" data-mk-link="oku">Montajcıdan gelen mesajı işle</button></div>`}
    ${mj.usta && !usta ? `<p class="mk-not"><b>Montajcıdan son bilgi:</b> ${kac([mj.usta.ad, gunYazi(mj.usta.gun)].filter(Boolean).join(', '))}${mj.usta.bitti ? (is.durum === 'teslim' ? ' · montaj bitti' : ' · “montaj bitti” dedi; kontrol edip aşağıdan teslim edin') : ' · montaj sürüyor'}</p>` : ''}
    ${is.not ? `<p class="mk-not"><b>İş notu:</b> ${kac(is.not)}</p>` : ''}
    <div class="mk-ilerleme" role="img" aria-label="Montaj yüzde ${yuzde(oran)}"><i style="width:${yuzde(oran)}%"></i></div>
    <p class="mk-ozet">${I.takilan} / ${I.modul} dolap takıldı · ${I.kontrol} / ${I.kontrolToplam} kontrol</p>`;
  const kutu = (veri, id, yazi, isaret) => `<label class="mk-satir${isaret ? ' tamam' : ''}"><input type="checkbox" ${veri}="${kac(id)}"${isaret ? ' checked' : ''}><span>${yazi}</span></label>`;
  const moduller = G.map(g => `<h2 class="araBaslik">${kac((cok && g.oda ? g.oda + ' · ' : '') + (DUVAR_ADI[g.duvar] || g.duvar))}</h2>
    ${g.liste.map(m => kutu('data-mk-modul', m.id, `<b>${m.no}</b> ${kac(m.ad)} <small>${m.olcu} mm</small>`, mj.modul[m.id])).join('')}`).join('') || '<p class="aciklama">Bu projede dolap yok.</p>';
  const kontrol = MONTAJ_KONTROL.map(([k, y]) => kutu('data-mk-kontrol', k, kac(y), mj.kontrol[k])).join('');
  const foto = `<div class="mk-fotolar">${mj.foto.map((f, i) => `<figure><img src="${f.v}" alt="Montaj fotoğrafı ${i + 1}"><figcaption>${f.gun ? new Date(f.gun + 'T12:00:00').toLocaleDateString('tr-TR') : ''} <button type="button" class="mini tehlike yazdirma" data-mk-foto-sil="${i}">Sil</button></figcaption></figure>`).join('')}</div>
    ${mj.foto.length < MONTAJ_FOTO_SINIR ? `<label class="dugme mk-fotoEkle yazdirma">Fotoğraf ekle<input type="file" accept="image/*" capture="environment" data-mk-foto="1" hidden></label>` : `<p class="aciklama">En çok ${MONTAJ_FOTO_SINIR} fotoğraf saklanır.</p>`}`;
  const bitti = usta ? `<h2 class="araBaslik">Atölyeye bildirin</h2><div class="mk-gonder yazdirma"><label class="alan genis"><span>Adınız</span><input type="text" maxlength="60" autocomplete="name" data-mk-usta="ad" value="${kac(usta.ad || '')}"></label>
      ${kutu('data-mk-usta', 'bitti', 'Montaj bitti', usta.bitti)}<div class="mk-dugmeler"><button type="button" class="ana" data-mk-link="yolla">WhatsApp ile gönder</button><button type="button" data-mk-link="kopya">Metni kopyala</button></div>
      <p class="aciklama">Mesaj hazır açılır; WhatsApp’ta gönder düğmesine basın ve en alttaki kodu silmeyin. Fotoğrafları aynı konuşmaya ayrıca ekleyin. Gün içinde istediğiniz kadar gönderebilirsiniz.</p></div>`
    : is.durum === 'teslim'
    ? `<p class="mk-bitti">Teslim edildi${is.tarih.teslim ? ' · ' + kac(gunYazi(is.tarih.teslim)) : ''}.</p>`
    : `<p class="yazdirma"><button type="button" class="ana" data-mk-bitti="1">Montaj bitti, teslim edildi</button></p>`;
  return `<section class="sayfa maliyet montajKart">${bas}
    <h2 class="araBaslik">Dolaplar</h2><p class="aciklama yazdirma">Numaralar teknik çizimdeki ve parça etiketlerindeki numaralardır. Taktıkça işaretleyin.</p>${moduller}
    ${(l => l.length ? `<h2 class="araBaslik">Zemin eğimi</h2><ul class="duzListe">${l.map(y => `<li>${kac(y)}</li>`).join('')}</ul>` : '')(kotlari(p))}
    ${(l => l.length ? `<h2 class="araBaslik">Duvar gönyesi</h2><ul class="duzListe">${l.map(y => `<li>${kac(y)}</li>`).join('')}</ul>` : '')(gonyeleri(p))}
    <h2 class="araBaslik">Kontrol listesi</h2>${kontrol}
    ${eksikBolumu(mj, G, !!usta)}
    <h2 class="araBaslik">Not</h2><textarea data-mk-eksik="1" rows="3" maxlength="1000" placeholder="ör. Tezgah ek yeri cumartesi silikonlanacak">${kac(mj.eksik)}</textarea>
    ${usta ? '' : '<h2 class="araBaslik">Fotoğraflar</h2>' + foto}
    ${bitti}
    <p class="aciklama">${usta ? 'İşaretleriniz ve notunuz bu telefonda saklanır; linki yeniden açınca kaldığınız yerden sürer. Atölye ancak siz gönderince görür.' : 'İşaretler, not ve fotoğraflar projeyle kaydedilir; ortak depoda öbür cihazlarda da görünür. Müşteriye giden 3B bağlantıya girmez.'}</p></section>`;
}
