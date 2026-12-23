// Teslim tutanağı ve garanti belgesi: teslim edilen dolaplar, kontroller, eksikler, kalan ödeme, garanti şartları ve imzalar.
// Müşteri telefonun ya da tabletin ekranına imza atabilir (P.is.tutanak.imza). Garanti süresi ve şartları atölyenin ortak ayarındadır.
import { montajModulleri } from './montajkart.js';
import { eksikYazi, isBilgisi, isOzeti, MONTAJ_KONTROL, garantiDurumu, bugunu } from './istakip.js';
import { tl } from './maliyet.js';

export const GARANTI_METNI = `Garanti, teslim gününden başlar ve dolapların malzeme ve işçilik hatalarını kapsar.
Menteşe, ray ve mekanizmaların ayarı garanti süresince ücretsiz yapılır.
Su, aşırı nem ve ısı, darbe, yanlış temizlik malzemesi ve taşıma sonucu oluşan hasar garanti dışındadır.
Atölyenin bilgisi dışında yapılan söküm, kesim ve değişiklikler garantiyi sona erdirir.
Ankastre cihazlar, batarya ve lavabo kendi üreticilerinin garantisindedir.`;
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const g = t => t ? new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// Teslim edilenler: oda oda, aynı ad ve ölçüdekiler toplanır: [{ oda, ad, olcu, adet }]
export function teslimListesi(p) {
  const m = new Map();
  for (const x of montajModulleri(p)) for (const d of x.liste) { const a = [x.oda, d.ad, d.olcu].join('|'), e = m.get(a) || m.set(a, { oda: x.oda || '', ad: d.ad, olcu: d.olcu, adet: 0 }).get(a); e.adet++; }
  return [...m.values()];
}

export function tutanakSayfa(p, firma = {}, { garanti = { yil: 2, metin: '' }, teklifToplam = 0, bugun = bugunu() } = {}) {
  const is = isBilgisi(p), o = isOzeti(p, teklifToplam, bugun), b = p.bilgi || {}, L = teslimListesi(p), t = is.tutanak;
  const gun = t.tarih || is.tarih.teslim || bugun, G = garantiDurumu(gun, garanti.yil, bugun), cok = new Set(L.map(x => x.oda)).size > 1;
  const yapilan = MONTAJ_KONTROL.filter(([k]) => is.montaj.kontrol[k]), alan = t.ad || b.musteri || '';
  const acikEksik = is.montaj.eksikler.filter(e => !e.bitti);
  const giris = `<section class="sayfa maliyet tk-giris yazdirma tnGiris"><header><h1>Teslim bilgileri<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${t.imza ? 'İmzalı' : 'İmza bekliyor'}</span></header>
    <div class="kagitAyar"><label class="alan"><span>Teslim günü</span><input type="date" data-tn="tarih" value="${gun}"></label>
      <label class="alan"><span>Teslim alan</span><input type="text" maxlength="80" data-tn="ad" value="${kac(t.ad)}" placeholder="${kac(b.musteri || 'Ad soyad')}"></label>
      <label class="alan genis"><span>Belgeye yazılacak not</span><input type="text" maxlength="1000" data-tn="not" value="${kac(t.not)}" placeholder="ör. Buzdolabı paneli cihaz gelince takılacak"></label></div>
    <h2 class="araBaslik">Müşterinin imzası</h2>
    ${t.imza ? '<p>İmza alındı. <button type="button" class="mini tehlike" data-tn-imza-sil="1">İmzayı sil</button></p>'
      : '<canvas class="tnTuval" width="900" height="300" data-tn-tuval="1" aria-label="İmza alanı"></canvas><p class="tnDugme"><button type="button" class="ana" data-tn-imza="1">İmzayı kaydet</button><button type="button" data-tn-temizle="1">Temizle</button></p><p class="aciklama">Telefonu ya da tableti müşteriye uzatın; parmağıyla kutunun içine imzalasın. Kâğıda imza alacaksanız boş bırakıp yazdırın.</p>'}
    <details class="acilir"><summary>Garanti süresi ve şartları (bütün işlerde ortak)</summary>
      <div class="kagitAyar"><label class="alan"><span>Garanti süresi</span><input type="number" min="0" max="15" step="1" data-tn-garanti="yil" value="${garanti.yil}"><em>yıl</em></label></div>
      <textarea rows="7" maxlength="2500" data-tn-garanti="metin" aria-label="Garanti şartları">${kac(garanti.metin || GARANTI_METNI)}</textarea>
      <p class="aciklama">Hazır metin örnektir; atölyenize göre düzenleyin. Kanunun istediği garanti belgesi yerine geçip geçmediğini mali müşavirinize ya da avukatınıza sorun. Süreyi 0 yaparsanız belgede garanti bölümü çıkmaz.</p></details></section>`;
  return giris + `<section class="sayfa maliyet tnBelge"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Teslim tutanağı${G ? ' ve garanti belgesi' : ''}<small>${kac([firma.ad, firma.iletisim].filter(Boolean).join(' · '))}</small></h1><span>${g(gun)}</span></header>
    <table class="spBilgi"><tbody><tr><th>Müşteri</th><td>${kac(b.musteri || '……………………')}</td></tr>${b.adres ? `<tr><th>Adres</th><td>${kac(b.adres)}</td></tr>` : ''}${b.tel ? `<tr><th>Telefon</th><td>${kac(b.tel)}</td></tr>` : ''}<tr><th>İş</th><td>${kac(p.ad)}</td></tr></tbody></table>
    <h2 class="araBaslik">Teslim edilenler</h2>
    <table class="maliyetTablo"><thead><tr>${cok ? '<th>Oda</th>' : ''}<th>Ürün</th><th>Ölçü (mm)</th><th class="sag">Adet</th></tr></thead><tbody>${L.map(x => `<tr>${cok ? `<td>${kac(x.oda)}</td>` : ''}<td>${kac(x.ad)}</td><td>${x.olcu}</td><td class="sag">${x.adet}</td></tr>`).join('') || '<tr><td colspan="4">Projede dolap yok.</td></tr>'}</tbody></table>
    ${yapilan.length ? `<h2 class="araBaslik">Teslimde kontrol edilenler</h2><ul class="tnListe">${yapilan.map(([, y]) => `<li>${kac(y)}</li>`).join('')}</ul>` : ''}
    ${acikEksik.length ? `<h2 class="araBaslik">Teslimde açık kalan eksikler</h2><ul class="tnListe">${acikEksik.map(e => `<li>${kac(eksikYazi(e))}</li>`).join('')}</ul>` : ''}
    ${is.montaj.eksik || t.not ? `<h2 class="araBaslik">Eksik ve notlar</h2><p class="tnNot">${kac([is.montaj.eksik, t.not].filter(Boolean).join('\n'))}</p>` : ''}
    ${o.anlasilan > 0 ? `<p><b>Ödeme:</b> anlaşılan ${tl(o.anlasilan)}, alınan ${tl(o.alinan)}, kalan ${tl(Math.max(0, o.kalan))}.</p>` : ''}
    ${G ? `<h2 class="araBaslik">Garanti: ${garanti.yil} yıl, ${g(G.bitis)} gününe kadar</h2><ul class="tnListe">${(garanti.metin || GARANTI_METNI).split('\n').map(s => s.trim()).filter(Boolean).map(s => `<li>${kac(s)}</li>`).join('')}</ul>` : ''}
    <p>Yukarıdaki işler${is.montaj.eksik || t.not || acikEksik.length ? ', yazılı eksik ve notlar dışında,' : ''} çalışır ve hasarsız olarak teslim edildi ve teslim alındı.</p>
    <div class="tnImzalar"><div><span>Teslim eden</span><b>${kac(firma.ad || '')}</b><i></i></div><div><span>Teslim alan</span><b>${kac(alan)}</b>${t.imza ? `<img src="${t.imza}" alt="Müşterinin imzası">` : '<i></i>'}</div></div></section>`;
}
