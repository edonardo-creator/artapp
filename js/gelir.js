// Aylık gelir raporu: teslim edilen işler, alınan ödemeler, alacaklar ve teslim edilen işlerin malzeme maliyeti ay ay.
// İş takibindeki tarih ve ödemelerden hesaplanır (istakip.js); bu dosya ekrana ve 3B kütüphaneye bağlı değildir.
import { isGiderleri, isOzeti, bugunu, DURUM_ADI, ODEME_TURLERI, GIDER_TURLERI } from './istakip.js';

const y = n => Math.round(n * 100) / 100;
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tl = n => (Number(n) || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ₺';
export const AY_ADLARI = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
export const ayAdi = ay => `${AY_ADLARI[Number(ay.slice(5, 7)) - 1]} ${ay.slice(0, 4)}`;
const gunYazi = g => `${Number(g.slice(8, 10))} ${AY_ADLARI[Number(g.slice(5, 7)) - 1]}`;

// Ayın son günü: '2026-02' → '2026-02-28'
export function aySonu(ay) {
  const [Y, M] = ay.split('-').map(Number);
  return `${ay}-${String(new Date(Date.UTC(Y, M, 0)).getUTCDate()).padStart(2, '0')}`;
}
// ay ile biten n ay, eskiden yeniye: ('2026-02', 3) → ['2025-12', '2026-01', '2026-02']
export function sonAylar(ay, n) {
  const [Y, M] = ay.split('-').map(Number), l = [];
  for (let i = n - 1; i >= 0; i--) { const t = new Date(Date.UTC(Y, M - 1 - i, 1)); l.push(`${t.getUTCFullYear()}-${String(t.getUTCMonth() + 1).padStart(2, '0')}`); }
  return l;
}

// İşin onaylandığı gün: onay tarihi, yoksa sonraki adımların en eskisi (eski kayıtlarda onay günü boş olabilir)
const onayGunu = o => o.tarih.onay || ['uretim', 'montaj', 'teslim'].map(t => o.tarih[t]).filter(Boolean).sort()[0] || '';

// kayitlar: [{ id, ad, musteri, proje, teklifToplam }]; ay: 'YYYY-AA'
// malzeme(k): teslim edilen işin malzeme maliyeti (Hırdavat ve maliyet sayfasındaki birim fiyatlarla; yalnızca teslim edilenler için çağrılır)
export function gelirRaporu(kayitlar, ay, { bugun = bugunu(), malzeme = () => 0, aySayisi = 12 } = {}) {
  const aylar = sonAylar(ay, aySayisi), son = aySonu(ay);
  const satir = Object.fromEntries(aylar.map(a => [a, { ay: a, yeniSayi: 0, yeniTutar: 0, teslimSayi: 0, teslimTutar: 0, malzeme: 0, tahsilat: 0, alacak: 0, gider: 0, kar: 0 }]));
  const teslimler = [], odemeler = [], alacaklar = [], giderler = [];
  let tarihsiz = 0;
  for (const k of kayitlar) {
    const o = isOzeti(k.proje, k.teklifToplam || 0, bugun);
    if (o.durum === 'iptal') continue;
    const ad = k.musteri || k.ad || 'Adsız';
    for (const od of o.odemeler) {
      if (!od.tarih) { tarihsiz++; continue; }
      const s = satir[od.tarih.slice(0, 7)];
      if (s) s.tahsilat += od.tutar;
      if (od.tarih.slice(0, 7) === ay) odemeler.push({ id: k.id, ad, gun: od.tarih, tutar: od.tutar, tur: od.tur, not: od.not });
    }
    for (const g of isGiderleri(o)) {
      if (!g.tarih) continue;
      const s = satir[g.tarih.slice(0, 7)];
      if (s) s.gider += g.tutar;
      if (g.tarih.slice(0, 7) === ay) giderler.push({ id: k.id, ad, gun: g.tarih, tutar: g.tutar, tur: g.tur, not: g.not });
    }
    const og = onayGunu(o);
    if (og && satir[og.slice(0, 7)] && ['onay', 'uretim', 'montaj', 'teslim'].includes(o.durum)) { const s = satir[og.slice(0, 7)]; s.yeniSayi++; s.yeniTutar += o.anlasilan; }
    const tg = o.durum === 'teslim' ? o.tarih.teslim : '';
    if (tg && satir[tg.slice(0, 7)]) {
      let mz = 0;
      try { mz = Number(malzeme(k)) || 0; } catch { mz = 0; }
      // kâr: gerçek gider yazılmışsa ondan, yoksa tahmini malzemeden
      const kar = y(o.anlasilan - (o.gider > 0 ? o.gider : mz));
      const s = satir[tg.slice(0, 7)]; s.teslimSayi++; s.teslimTutar += o.anlasilan; s.malzeme += mz; s.kar += kar;
      if (tg.slice(0, 7) === ay) teslimler.push({ id: k.id, ad, gun: tg, anlasilan: o.anlasilan, malzeme: y(mz), fark: y(o.anlasilan - mz), gider: o.gider, kar, karTahmini: !(o.gider > 0), kalan: o.kalan });
    }
    // Her ayın sonundaki alacak: o güne kadar onaylanmış işlerde anlaşılan fiyattan o güne kadar alınanlar düşülür
    if (og && o.anlasilan > 0 && ['onay', 'uretim', 'montaj', 'teslim'].includes(o.durum)) {
      for (const a of aylar) {
        const sg = aySonu(a);
        if (og > sg) continue;
        const kalan = y(o.anlasilan - o.odemeler.filter(x => x.tarih && x.tarih <= sg).reduce((t, x) => t + x.tutar, 0));
        if (kalan > 0.009) satir[a].alacak += kalan;
        if (a === ay && kalan > 0.009) alacaklar.push({ id: k.id, ad, durum: DURUM_ADI[o.durum], teslim: o.durum === 'teslim' && o.tarih.teslim && o.tarih.teslim <= son, anlasilan: o.anlasilan, alinan: y(o.anlasilan - kalan), kalan });
      }
    }
  }
  for (const s of Object.values(satir)) for (const a of ['yeniTutar', 'teslimTutar', 'malzeme', 'tahsilat', 'alacak', 'gider', 'kar']) s[a] = y(s[a]);
  const odemeTur = ODEME_TURLERI.map(([t, ad]) => ({ tur: t, ad, tutar: y(odemeler.filter(x => x.tur === t).reduce((a, x) => a + x.tutar, 0)) })).filter(x => x.tutar > 0);
  teslimler.sort((a, b) => a.gun.localeCompare(b.gun));
  giderler.sort((a, b) => a.gun.localeCompare(b.gun) || a.ad.localeCompare(b.ad, 'tr'));
  const giderTur = GIDER_TURLERI.map(([t, ad]) => ({ tur: t, ad, tutar: y(giderler.filter(x => x.tur === t).reduce((a, x) => a + x.tutar, 0)) })).filter(x => x.tutar > 0);
  odemeler.sort((a, b) => a.gun.localeCompare(b.gun) || a.ad.localeCompare(b.ad, 'tr'));
  alacaklar.sort((a, b) => b.teslim - a.teslim || b.kalan - a.kalan);
  return { ay, son, aylar: aylar.map(a => satir[a]), secili: satir[ay], teslimler, odemeler, odemeTur, alacaklar, giderler, giderTur, tarihsiz };
}

// Rapor sayfası (kağıt): ekranda ay seçimi (baskıya çıkmaz), ardından özet, 12 ayın tablosu ve seçili ayın ayrıntısı
export function gelirSayfa(R, firma = {}, { bugun = bugunu() } = {}) {
  const s = R.secili, buAy = bugun.slice(0, 7);
  const secenek = sonAylar(buAy, 24).reverse().map(a => `<option value="${a}"${a === R.ay ? ' selected' : ''}>${ayAdi(a)}${a === buAy ? ' (bu ay)' : ''}</option>`).join('');
  const giris = `<section class="sayfa maliyet tk-giris yazdirma"><div class="kagitAyar"><label class="alan genis"><span>Ay</span><select data-gelir-ay="1">${secenek}</select></label></div>
    <p class="aciklama">Rapor iş takibindeki bilgilerden hesaplanır: ödemeler tarihlerine, teslim edilen işler teslim gününe göre aylara yazılır. Bir işin ödemesini ve tarihlerini “Projeler › İş” penceresinden girin.${R.tarihsiz ? ` <b>${R.tarihsiz} ödemenin tarihi boş</b>; tarihi girilmeyen ödemeler rapora girmez.` : ''}</p></section>`;
  const enCok = Math.max(1, ...R.aylar.map(a => Math.max(a.tahsilat, a.teslimTutar)));
  const cubuk = (n, sinif) => !(n > 0) ? '' : `<span class="gr-cubuk ${sinif}" style="width:${Math.round(n / enCok * 100)}%"></span>`;
  const kutu = (baslik, deger, alt = '') => `<div class="gr-kutu"><small>${baslik}</small><b>${deger}</b>${alt ? `<small>${alt}</small>` : ''}</div>`;
  const ozet = `<div class="gr-kutular">${kutu('Alınan ödemeler', tl(s.tahsilat), `${R.odemeler.length} ödeme`)}${kutu('Teslim edilen işler', tl(s.teslimTutar), `${s.teslimSayi} iş`)}${kutu('Teslim edilenlerin malzemesi', tl(s.malzeme), s.malzeme > 0 && s.teslimTutar > 0 ? `fiyata oranı %${Math.round(s.malzeme / s.teslimTutar * 100)}` : s.teslimSayi ? 'birim fiyat girilmemiş olabilir' : '')}${kutu('Bu ayın giderleri', tl(s.gider), `${R.giderler.length} gider · ödeme − gider ${tl(y(s.tahsilat - s.gider))}`)}${kutu('Teslim edilenlerin kârı', tl(s.kar), s.teslimTutar > 0 ? `fiyatın %${Math.round(s.kar / s.teslimTutar * 100)}’i${R.teslimler.some(t => t.karTahmini) ? ' · kimi tahmini' : ''}` : '')}${kutu('Ay sonundaki alacak', tl(s.alacak), `${R.alacaklar.length} iş`)}${kutu('Yeni onaylanan işler', tl(s.yeniTutar), `${s.yeniSayi} iş`)}</div>`;
  const tablo = `<div class="gr-kaydir"><table class="maliyetTablo gr-tablo"><thead><tr><th>Ay</th><th class="sag">Yeni iş</th><th class="sag">Teslim</th><th class="sag">Teslim tutarı</th><th class="sag">Malzeme</th><th class="sag">Alınan ödeme</th><th class="sag">Gider</th><th class="sag">Ay sonu alacak</th><th class="gr-cubukHucre" aria-hidden="true"></th></tr></thead><tbody>
    ${R.aylar.slice().reverse().map(a => `<tr${a.ay === R.ay ? ' class="gr-secili"' : ''}><td>${ayAdi(a.ay)}</td><td class="sag">${a.yeniSayi || '—'}</td><td class="sag">${a.teslimSayi || '—'}</td><td class="sag">${a.teslimTutar ? tl(a.teslimTutar) : '—'}</td><td class="sag">${a.malzeme ? tl(a.malzeme) : '—'}</td><td class="sag"><b>${a.tahsilat ? tl(a.tahsilat) : '—'}</b></td><td class="sag">${a.gider ? tl(a.gider) : '—'}</td><td class="sag">${a.alacak ? tl(a.alacak) : '—'}</td><td class="gr-cubukHucre">${cubuk(a.tahsilat, 'gr-tahsilat')}${cubuk(a.teslimTutar, 'gr-teslim')}</td></tr>`).join('')}
    </tbody><tfoot><tr><th>${R.aylar.length} ay</th><th class="sag">${R.aylar.reduce((t, a) => t + a.yeniSayi, 0)}</th><th class="sag">${R.aylar.reduce((t, a) => t + a.teslimSayi, 0)}</th><th class="sag">${tl(R.aylar.reduce((t, a) => t + a.teslimTutar, 0))}</th><th class="sag">${tl(R.aylar.reduce((t, a) => t + a.malzeme, 0))}</th><th class="sag">${tl(R.aylar.reduce((t, a) => t + a.tahsilat, 0))}</th><th class="sag">${tl(R.aylar.reduce((t, a) => t + a.gider, 0))}</th><th></th><th></th></tr></tfoot></table></div>
    <p class="gr-anahtar"><span class="gr-cubuk gr-tahsilat"></span> alınan ödeme <span class="gr-cubuk gr-teslim"></span> teslim edilen işlerin tutarı</p>`;
  const bos = y => `<p class="aciklama">${y}</p>`;
  const teslim = R.teslimler.length ? `<div class="gr-kaydir"><table class="maliyetTablo"><thead><tr><th>Gün</th><th>İş</th><th class="sag">Anlaşılan fiyat</th><th class="sag">Tahmini malzeme</th><th class="sag">Gerçek gider</th><th class="sag">Kâr</th><th class="sag">Kalan ödeme</th></tr></thead><tbody>${R.teslimler.map(t => `<tr><td>${gunYazi(t.gun)}</td><td>${kac(t.ad)}</td><td class="sag">${tl(t.anlasilan)}</td><td class="sag">${t.malzeme ? tl(t.malzeme) : '—'}</td><td class="sag">${t.gider ? tl(t.gider) : '—'}</td><td class="sag${t.kar < 0 ? ' gr-zarar' : ''}"><b>${tl(t.kar)}</b>${t.anlasilan > 0 ? ` <small>%${Math.round(t.kar / t.anlasilan * 100)}${t.karTahmini ? ' tahmini' : ''}</small>` : ''}</td><td class="sag">${t.kalan > 0.009 ? `<b>${tl(t.kalan)}</b>` : 'ödendi'}</td></tr>`).join('')}</tbody></table></div>` : bos('Bu ay teslim edilen iş yok.');
  const odeme = R.odemeler.length ? `<div class="gr-kaydir"><table class="maliyetTablo"><thead><tr><th>Gün</th><th>İş</th><th>Ödeme türü</th><th>Not</th><th class="sag">Tutar</th></tr></thead><tbody>${R.odemeler.map(o => `<tr><td>${gunYazi(o.gun)}</td><td>${kac(o.ad)}</td><td>${kac(ODEME_TURLERI.find(t => t[0] === o.tur)?.[1] || '')}</td><td>${kac(o.not)}</td><td class="sag">${tl(o.tutar)}</td></tr>`).join('')}</tbody>
    <tfoot>${R.odemeTur.map(t => `<tr><th colspan="4">${kac(t.ad)}</th><th class="sag">${tl(t.tutar)}</th></tr>`).join('')}<tr><th colspan="4">Toplam</th><th class="sag">${tl(s.tahsilat)}</th></tr></tfoot></table></div>` : bos('Bu ay alınan ödeme yok.');
  const gider = R.giderler.length ? `<div class="gr-kaydir"><table class="maliyetTablo"><thead><tr><th>Gün</th><th>İş</th><th>Gider</th><th>Not</th><th class="sag">Tutar</th></tr></thead><tbody>${R.giderler.map(o => `<tr><td>${gunYazi(o.gun)}</td><td>${kac(o.ad)}</td><td>${kac(GIDER_TURLERI.find(t => t[0] === o.tur)?.[1] || '')}</td><td>${kac(o.not)}</td><td class="sag">${tl(o.tutar)}</td></tr>`).join('')}</tbody>
    <tfoot>${R.giderTur.map(t => `<tr><th colspan="4">${kac(t.ad)}</th><th class="sag">${tl(t.tutar)}</th></tr>`).join('')}<tr><th colspan="4">Toplam</th><th class="sag">${tl(s.gider)}</th></tr></tfoot></table></div>` : bos('Bu ay yazılmış gider yok. Faturaları, işçiliği ve nakliyeyi “Projeler › İş › Giderler” bölümüne yazın.');
  const alacak = R.alacaklar.length ? `<div class="gr-kaydir"><table class="maliyetTablo"><thead><tr><th>İş</th><th>Durum</th><th class="sag">Anlaşılan fiyat</th><th class="sag">Alınan</th><th class="sag">Kalan</th></tr></thead><tbody>${R.alacaklar.map(a => `<tr><td>${kac(a.ad)}</td><td>${a.teslim ? `<b>${kac(a.durum)}</b>` : kac(a.durum)}</td><td class="sag">${tl(a.anlasilan)}</td><td class="sag">${tl(a.alinan)}</td><td class="sag"><b>${tl(a.kalan)}</b></td></tr>`).join('')}</tbody><tfoot><tr><th colspan="4">Toplam alacak</th><th class="sag">${tl(s.alacak)}</th></tr></tfoot></table></div>` : bos('Ay sonunda alacak yok.');
  return giris + `<section class="sayfa maliyet gelirRapor"><header><h1>Aylık gelir raporu<small>${kac(firma.ad || '')}</small></h1><span>${ayAdi(R.ay)}<br><small>${new Date(bugun + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })} itibarıyla</small></span></header>
    ${ozet}
    <h2 class="araBaslik">Son ${R.aylar.length} ay</h2>${tablo}
    <h2 class="araBaslik">Teslim edilen işler · ${ayAdi(R.ay)}</h2>${teslim}
    <h2 class="araBaslik">Alınan ödemeler · ${ayAdi(R.ay)}</h2>${odeme}
    <h2 class="araBaslik">Giderler · ${ayAdi(R.ay)}</h2>${gider}
    <h2 class="araBaslik">Alacaklar · ${gunYazi(R.son)} itibarıyla</h2>${alacak}
    <p class="aciklama">Tutarlar iş takibine yazılan anlaşılan fiyattır; boşsa teklifin genel toplamı (KDV dahil) alınır. Malzeme, teslim edilen işin bugünkü projesinden Hırdavat ve maliyet sayfasındaki birim fiyatlarla hesaplanır (o sayfadaki malzeme toplamı; işçilik, nakliye ve kâr dahil değildir); fiyatı girilmemiş kalemler sıfır sayılır. Vazgeçilen işler rapora girmez.</p></section>`;
}
