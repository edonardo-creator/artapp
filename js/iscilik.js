// Usta ve işçilik takibi: kim, hangi işte, hangi gün, kaç saat çalıştı. Kayıtlar işin içindedir (P.is.calisma); saat ücreti yazıldığı
// günkü ücrettir, usta zam alınca eski kayıtlar değişmez. Çalışma tutarı işin gerçek giderine girer.
import { bugunu, CALISMA_TURU } from './istakip.js';
import { ayAdi, sonAylar } from './gelir.js';
import { tl } from './maliyet.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const y = n => Math.round(n * 100) / 100, sa = n => y(n).toLocaleString('tr-TR') + ' sa';
const gunYazi = t => t ? new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short' }) : 'Tarihsiz';

// kayitlar: [{ id, ad, musteri, calisma, durum }]. Dönen: ayın kişi ve iş toplamları, satırları
export function iscilikRaporu(kayitlar, ay) {
  const satir = [];
  for (const k of kayitlar) k.calisma.forEach((c, i) => { if ((c.gun || '').slice(0, 7) === ay) satir.push({ ...c, id: k.id, sira: i, is: k.musteri || k.ad || 'Adsız', tutar: y(c.saat * c.ucret) }); });
  satir.sort((a, b) => b.gun.localeCompare(a.gun) || a.kim.localeCompare(b.kim, 'tr'));
  const topla = alan => { const m = new Map(); for (const s of satir) { const e = m.get(s[alan]) || m.set(s[alan], { ad: alan === 'id' ? s.is : s.kim, id: s.id, saat: 0, tutar: 0, gunler: new Set() }).get(s[alan]); e.saat = y(e.saat + s.saat); e.tutar = y(e.tutar + s.tutar); e.gunler.add(s.gun); } return [...m.values()].map(({ gunler, ...e }) => ({ ...e, gun: gunler.size })).sort((a, b) => b.saat - a.saat); };
  return { ay, satir, kisiler: topla('kim'), isler: topla('id'), saat: y(satir.reduce((t, s) => t + s.saat, 0)), tutar: y(satir.reduce((t, s) => t + s.tutar, 0)) };
}
// Atölyenin gerçek hızı: biten işlerde yazılan saat / hiç düzeltilmemiş tahmin (%). isler: [{ uretim: {saat, tahmin}, montaj: {saat, tahmin} }]
// Üretim üretimi bitmiş, montaj teslim edilmiş işlerden hesaplanır; en az 2 iş gerekir.
export function hizOnerisi(isler) {
  const o = {};
  for (const t of ['uretim', 'montaj']) {
    const l = isler.map(i => i[t]).filter(x => x && x.saat > 0 && x.tahmin > 0), s = l.reduce((a, x) => a + x.saat, 0), b = l.reduce((a, x) => a + x.tahmin, 0);
    o[t] = l.length >= 2 ? { oran: Math.min(300, Math.max(30, Math.round(s / b * 100))), is: l.length } : { oran: 0, is: l.length };
  }
  return o;
}

export function calismaSatiri(c, i) {
  return `<li><span>${gunYazi(c.gun)}</span><span>${kac(c.kim)} · ${CALISMA_TURU.find(t => t[0] === c.tur)[1]}</span><b>${sa(c.saat)}</b><span class="not">${c.ucret ? tl(c.saat * c.ucret) : 'ücretsiz'}${c.not ? ' · ' + kac(c.not) : ''}</span><button type="button" class="tehlike" data-ca-sil="${i}" aria-label="Çalışma kaydını sil">×</button></li>`;
}
// isListe: iş seçme listesi (yalnız işçilik sayfasında); seçili: son seçilen { kim, id, tur, gun }
export function calismaGirisi(ustalar, { isListe = null, secili = {}, bugun = bugunu() } = {}) {
  if (!ustalar.length) return '<p class="ipucu kisa aciklama">Önce “İşçilik takibi” sayfasında ustalarınızı ekleyin (Proje menüsü).</p>';
  const sec = (d, v) => d === v ? ' selected' : '';
  return `<div class="isYeni caGiris"><label class="alan"><span>Gün</span><input type="date" name="caGun" value="${secili.gun || bugun}"></label>
    <label class="alan"><span>Usta</span><select name="caKim">${ustalar.map(u => `<option value="${kac(u.id)}"${sec(u.id, secili.kim)}>${kac(u.ad || 'Adsız')}</option>`).join('')}</select></label>
    ${isListe ? `<label class="alan"><span>İş</span><select name="caIs">${isListe.map(k => `<option value="${kac(k.id)}"${sec(k.id, secili.id)}>${kac(k.yazi)}</option>`).join('')}</select></label>` : ''}
    <label class="alan"><span>Ne yaptı</span><select name="caTur">${CALISMA_TURU.map(([k, a]) => `<option value="${k}"${sec(k, secili.tur)}>${a}</option>`).join('')}</select></label>
    <label class="alan"><span>Saat</span><input type="number" min="0.25" max="24" step="0.25" name="caSaat"><em>sa</em></label>
    <label class="alan"><span>Not</span><input type="text" name="caNot" maxlength="120"></label>
    <button type="button" data-ca-ekle="1">Çalışmayı yaz</button></div>`;
}

export function iscilikSayfa(R, { ustalar = [], isListe = [], secili = {}, hiz = null, sure = { uretim: 100, montaj: 100 }, firma = {}, bugun = bugunu() } = {}) {
  const hizSatir = t => { const h = hiz?.[t], ad = t === 'uretim' ? 'Atölye' : 'Montaj'; if (!h) return ''; return h.oran ? `<li>${ad}: ${h.is} işte gerçek süre hazır tahminin %${h.oran}’i. ${h.oran === sure[t] ? 'Tahminlerde bu oran kullanılıyor.' : `Tahminler şu an %${sure[t]} ile hesaplanıyor. <button type="button" class="mini" data-ca-hiz="${t}|${h.oran}">%${h.oran} kullan</button>`}</li>` : `<li>${ad}: en az 2 bitmiş işin saati yazılınca hesaplanır (şu an ${h.is}).</li>`; };
  const tablo = (bas, l) => `<table class="maliyetTablo"><thead><tr><th>${bas}</th><th class="sag">Gün</th><th class="sag">Saat</th><th class="sag">Tutar</th></tr></thead><tbody>${l.map(k => `<tr><td>${kac(k.ad)}</td><td class="sag">${k.gun}</td><td class="sag">${sa(k.saat)}</td><td class="sag">${k.tutar ? tl(k.tutar) : '—'}</td></tr>`).join('')}</tbody><tfoot><tr><th colspan="2">Toplam</th><th class="sag">${sa(R.saat)}</th><th class="sag">${tl(R.tutar)}</th></tr></tfoot></table>`;
  return `<section class="sayfa maliyet tk-giris yazdirma caAyar"><header><h1>Çalışma yaz<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${ustalar.length} usta</span></header>
    ${ustalar.length ? calismaGirisi(ustalar, { isListe, secili, bugun }) : '<p>Başlamak için ustalarınızı ekleyin.</p>'}
    <details class="acilir"${ustalar.length ? '' : ' open'}><summary>Ustalar ve saat ücretleri</summary>
      ${ustalar.map((u, i) => `<div class="tkEkipSatir"><input type="text" maxlength="40" data-us="${i}|ad" value="${kac(u.ad)}" placeholder="ör. Ahmet usta" aria-label="Ustanın adı"><label>Saati <input type="number" min="0" step="1" data-us="${i}|ucret" value="${u.ucret || ''}"> TL</label><button type="button" class="mini tehlike" data-us-sil="${i}" aria-label="Ustayı listeden çıkar">×</button></div>`).join('')}
      <p><button type="button" data-us-ekle="1">Usta ekle</button></p><p class="aciklama">Saat ücretine sigorta ve yemek gibi masrafları da katın. Ücret değişince yalnızca yeni yazılan çalışmalar değişir. Kendi çalışmanızı da yazabilirsiniz.</p></details>
    ${hiz ? `<h2 class="araBaslik">Süre tahminini kendi hızınıza göre düzeltin</h2><ul class="tnListe">${hizSatir('uretim')}${hizSatir('montaj')}</ul>` : ''}</section>
  <section class="sayfa maliyet"><header><h1>İşçilik · ${ayAdi(R.ay)}<small>${kac(firma.ad || '')}</small></h1><label class="yazdirma">Ay <select data-ca-ay="1" aria-label="Ay">${sonAylar(bugun.slice(0, 7), 12).reverse().map(a => `<option value="${a}"${a === R.ay ? ' selected' : ''}>${ayAdi(a)}</option>`).join('')}</select></label></header>
    ${R.satir.length ? `<h2 class="araBaslik">Usta usta</h2>${tablo('Usta', R.kisiler)}<h2 class="araBaslik">İş iş</h2>${tablo('İş', R.isler)}
    <h2 class="araBaslik">Günler</h2><table class="maliyetTablo"><thead><tr><th>Gün</th><th>Usta</th><th>İş</th><th class="sag">Saat</th><th class="yazdirma"></th></tr></thead><tbody>${R.satir.map(s => `<tr><td>${gunYazi(s.gun)}</td><td>${kac(s.kim)}</td><td>${kac(s.is)} <small>${CALISMA_TURU.find(t => t[0] === s.tur)[1]}${s.not ? ' · ' + kac(s.not) : ''}</small></td><td class="sag">${sa(s.saat)}</td><td class="sag yazdirma"><button type="button" class="mini tehlike" data-ca-sil="${s.sira}" data-ca-is="${kac(s.id)}" aria-label="Çalışma kaydını sil">×</button></td></tr>`).join('')}</tbody></table>` : '<p>Bu ay yazılmış çalışma yok.</p>'}
    <p class="aciklama">Tutarlar işlerin gerçek giderine “İşçilik” olarak girer; aynı işçiliği “Giderler”e ayrıca yazmayın.</p></section>`;
}
