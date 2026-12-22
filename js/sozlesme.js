// Sipariş sözleşmesi: işin içeriği, anlaşılan fiyat, ödeme planı, teslim günü, atölyenin şartları ve imzalar.
// İçerik ve tutarlar projeden gelir; şartların metni atölyenin ortak ayarındadır (tedarik.sozlesme). Müşteri ekrana imza atabilir (P.is.sozlesme.imza).
import { isBilgisi, isOzeti, bugunu } from './istakip.js';
import { teslimListesi } from './tutanak.js';
import { isIcerigi } from './secenek.js';
import { maliyetAyari, tl } from './maliyet.js';
import { projeAyarla } from './moduller.js';

export const SOZLESME_METNI = `Üretim, sözleşme imzalanıp kapora ödendikten ve kesin ölçü alındıktan sonra başlar.
Ölçü, renk, model ya da malzemede sonradan istenen değişiklik ancak iki tarafın yazılı onayıyla yapılır; fiyat ve teslim günü buna göre yeniden belirlenir.
Montaj gününden önce mekanın boş, zemin ve duvarların bitmiş, su, elektrik ve doğalgaz yerlerinin çizime göre hazır olması müşterinin sorumluluğundadır.
Mekan hazır olmadığı için ertelenen montaj, atölyenin uygun olduğu ilk güne alınır.
Ankastre cihazlar, evye, batarya ve bunların bağlantıları, aksi yazılmadıkça fiyata dahil değildir.
Ahşap ve taş gibi doğal malzemelerde renk ve desen farkları olabilir.
Teslimde görülen eksik ve kusurlar tutanağa yazılır ve atölye tarafından giderilir.`;
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const g = t => t ? new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
export const PLAN_DURUM = { odendi: 'Ödendi', kismi: 'Bir kısmı ödendi', bekliyor: '', bugun: 'Bugün', gecikti: 'Gecikti' };

// Ödeme planı bölümü (iş penceresinde ve sözleşme sayfasının girişinde aynıdır); alan adları: data-pl-*
export function planBolumu(o, bugun = bugunu()) {
  const L = o.plan, fark = Math.round((o.anlasilan - L.reduce((t, x) => t + x.tutar, 0)) * 100) / 100;
  return `<div class="planBolum">${L.length ? `<ul class="planListe">${L.map((x, i) => `<li class="p-${x.durum}"><input type="text" maxlength="60" data-pl="${i}|ad" value="${kac(x.ad)}" aria-label="Ödemenin adı" placeholder="Taksit"><input type="date" data-pl="${i}|gun" value="${x.gun}" aria-label="Günü"><label><input type="number" min="0" step="0.01" data-pl="${i}|tutar" value="${x.tutar}" aria-label="Tutarı"> TL</label><small>${PLAN_DURUM[x.durum]}${x.durum === 'kismi' || (x.odenen > 0 && x.kalan > 0 && x.durum !== 'kismi') ? ` (kalan ${tl(x.kalan)})` : ''}</small><button type="button" class="mini tehlike" data-pl-sil="${i}" aria-label="Bu ödemeyi plandan çıkar">×</button></li>`).join('')}</ul>
      ${Math.abs(fark) > 0.009 ? `<p class="isUyari u-bekliyor">Plan toplamı anlaşılan fiyattan ${tl(Math.abs(fark))} ${fark > 0 ? 'eksik' : 'fazla'}.</p>` : ''}
      <p class="dugmeSira"><button type="button" data-pl-ekle="1">Satır ekle</button><button type="button" class="tehlike" data-pl-bosalt="1">Planı sil</button></p>`
    : `<div class="isYeni planKur"><label class="alan"><span>Kapora</span><input type="number" min="0" max="100" step="1" name="plKapora" value="40"><em>%</em></label><label class="alan"><span>Taksit sayısı</span><input type="number" min="0" max="24" step="1" name="plTaksit" value="2"></label><label class="alan"><span>İlk taksit günü</span><input type="date" name="plGun" value="${o.tarih.montaj || ''}"></label><button type="button" data-pl-kur="1">Planı oluştur</button></div>`}
    <p class="ipucu kisa aciklama">Kapora bugünün tarihiyle, taksitler birer ay arayla yazılır; hepsini değiştirebilirsiniz. Aldığınız ödemeleri iş penceresindeki “Ödemeler”e yazdıkça plan sırayla kapanır. Günü gelen ödeme takvimde ve Bugün sayfasında çıkar.</p></div>`;
}

export function sozlesmeSayfa(p, firma = {}, fiyat = {}, { metin = '', teklifToplam = 0, bugun = bugunu() } = {}) {
  const is = isBilgisi(p), o = isOzeti(p, teklifToplam, bugun), b = p.bilgi || {}, s = is.sozlesme, a = maliyetAyari(p), L = teslimListesi(p), I = isIcerigi(p, fiyat);
  projeAyarla(p.ayar);
  const gun = s.tarih || is.tarih.onay || bugun, teslim = s.teslim || is.tarih.montaj, cok = new Set(L.map(x => x.oda)).size > 1, plan = o.plan;
  const degisti = s.imza && s.imzaTutar > 0 && Math.abs(s.imzaTutar - o.anlasilan) > 0.009;
  const alan = (ad, d) => d ? `<tr><th>${ad}</th><td>${kac(d)}</td></tr>` : '';
  const sartlar = (metin || SOZLESME_METNI).split('\n').map(x => x.trim()).filter(Boolean);
  return `<section class="sayfa maliyet tk-giris yazdirma tnGiris"><header><h1>Sözleşme bilgileri<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${s.imza ? 'İmzalı' : 'İmza bekliyor'}</span></header>
    ${degisti ? `<p class="isUyari u-gecikti">İmzadan sonra fiyat değişti: imzalanırken ${tl(s.imzaTutar)}, şimdi ${tl(o.anlasilan)}. Müşteriden yeniden imza alın.</p>` : ''}
    ${!(o.anlasilan > 0) ? '<p class="isUyari u-bekliyor">Fiyat yok: teklifte satış fiyatlarını ya da iş penceresinde anlaşılan fiyatı yazın.</p>' : ''}
    <div class="kagitAyar"><label class="alan"><span>Sözleşme günü</span><input type="date" data-sz="tarih" value="${gun}"></label>
      <label class="alan"><span>Teslim günü</span><input type="date" data-sz="teslim" value="${teslim || ''}"></label>
      <label class="alan genis"><span>Bu işe özel not</span><input type="text" maxlength="1000" data-sz="not" value="${kac(s.not)}" placeholder="ör. Eski dolapların sökümü fiyata dahildir"></label></div>
    <h2 class="araBaslik">Ödeme planı</h2>${planBolumu(o, bugun)}
    <h2 class="araBaslik">Müşterinin imzası</h2>
    ${s.imza ? '<p>İmza alındı. <button type="button" class="mini tehlike" data-tn-imza-sil="1">İmzayı sil</button></p>'
      : '<canvas class="tnTuval" width="900" height="300" data-tn-tuval="1" aria-label="İmza alanı"></canvas><p class="tnDugme"><button type="button" class="ana" data-tn-imza="1">İmzayı kaydet</button><button type="button" data-tn-temizle="1">Temizle</button></p><p class="aciklama">Önce sözleşmeyi müşteriye okutun, sonra parmağıyla kutunun içine imzalasın. Kâğıda imza alacaksanız boş bırakıp yazdırın.</p>'}
    <details class="acilir"><summary>Sözleşme şartları (bütün işlerde ortak)</summary>
      <textarea rows="10" maxlength="5000" data-sz-metin="1" aria-label="Sözleşme şartları">${kac(metin || SOZLESME_METNI)}</textarea>
      <p class="aciklama">Her satır bir madde olur. Hazır metin örnektir, hukuki danışmanlık değildir: kullanmadan önce avukatınıza gösterin. Kimlik numarası gibi bilgiler uygulamada saklanmaz; gerekiyorsa çıktıya elle yazılır.</p></details></section>
  <section class="sayfa maliyet tnBelge szBelge"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Sipariş sözleşmesi<small>${kac([firma.ad, firma.iletisim].filter(Boolean).join(' · '))}</small></h1><span>${g(gun)}</span></header>
    <table class="spBilgi"><tbody><tr><th>Yapan</th><td>${kac(firma.ad || '……………………')}</td></tr><tr><th>Müşteri</th><td>${kac(b.musteri || '……………………')}</td></tr>${alan('Adres', b.adres)}${alan('Telefon', b.tel)}${alan('İş', p.ad)}</tbody></table>
    <h2 class="araBaslik">1. İşin içeriği</h2>
    <p>${Object.entries(I).filter(([, d]) => d).map(([k, d]) => `${k}: <b>${kac(d)}</b>`).join('; ')}.</p>
    <table class="maliyetTablo"><thead><tr>${cok ? '<th>Oda</th>' : ''}<th>Ürün</th><th>Ölçü (mm)</th><th class="sag">Adet</th></tr></thead><tbody>${L.map(x => `<tr>${cok ? `<td>${kac(x.oda)}</td>` : ''}<td>${kac(x.ad)}</td><td>${x.olcu}</td><td class="sag">${x.adet}</td></tr>`).join('') || '<tr><td colspan="4">Projede dolap yok.</td></tr>'}</tbody></table>
    ${s.not ? `<p class="tnNot">${kac(s.not)}</p>` : ''}
    <h2 class="araBaslik">2. Fiyat ve ödeme</h2>
    <p>Toplam bedel <b>${o.anlasilan > 0 ? tl(o.anlasilan) : '……………………'}</b>${a.kdv > 0 && !is.tutar ? ' (KDV dahil)' : ''}.${!plan.length && a.odeme ? ' ' + kac(a.odeme) : ''}</p>
    ${plan.length ? `<table class="maliyetTablo"><thead><tr><th>Ödeme</th><th>Günü</th><th class="sag">Tutar</th></tr></thead><tbody>${plan.map((x, i) => `<tr><td>${kac(x.ad || `${i + 1}. ödeme`)}</td><td>${g(x.gun) || '—'}</td><td class="sag">${tl(x.tutar)}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="2">Toplam</th><th class="sag">${tl(plan.reduce((t, x) => t + x.tutar, 0))}</th></tr></tfoot></table>` : ''}
    <h2 class="araBaslik">3. Teslim</h2><p>Montaj ve teslim günü: <b>${teslim ? g(teslim) : a.teslim ? kac(a.teslim) : '……………………'}</b>.</p>
    <h2 class="araBaslik">4. Şartlar</h2><ol class="tnListe">${sartlar.map(x => `<li>${kac(x)}</li>`).join('')}</ol>
    <div class="szSon"><p>Taraflar ${o.anlasilan > 0 ? tl(o.anlasilan) : '……………………'} bedelli bu sözleşmenin yukarıdaki içerik, fiyat ve şartlarında anlaşmıştır.</p>
    <div class="tnImzalar"><div><span>Yapan</span><b>${kac(firma.ad || '')}</b><i></i></div><div><span>Müşteri</span><b>${kac(b.musteri || '')}</b>${s.imza ? `<img src="${s.imza}" alt="Müşterinin imzası">` : '<i></i>'}</div></div></div></section>`;
}
