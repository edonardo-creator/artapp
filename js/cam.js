// Cam ve ayna siparişi: kapak camları, cam raflar, aynalar ve istenirse tezgah arası camı; camcıya verilecek ölçülü liste.
// Ölçüler kesim listesindeki cam satırlarından, tezgah arası çizimdeki kaplamadan (ortak.js tezgahArasi) gelir. Seçimler: ayar.camSiparis
import { projeAyarla } from './moduller.js';
import { kesimListesi } from './kesim.js';
import { odaGorunumleri } from './odalar.js';
import { tezgahArasi } from './ortak.js';
import { CAM_TURLERI, CAM_YUZEYLERI, camAyari, camOpak, camTuru } from './kapaklar.js';
import { ekYerleri } from './tezgahplan.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (n, b = 2) => (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
const DUVAR_ADI = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar' };
export const CAM_YOGUNLUK = 2500; // kg/m³
export const PRIZ_KENAR = 50;     // deliğin cam kenarına en az uzaklığı (temperde kırılmasın)
export const KENARLAR = { rodaj: 'Kenarlar rodajlı', bizote: 'Kenarlar bizoteli', kirma: 'Kenarlar keskinliği alınmış' };

export function camAyarlari(p) {
  const a = p.ayar?.camSiparis || {}, ara = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(cok, Math.max(az, n)) : yok; };
  return { yuva: ara(a.yuva, -10, 20, 0), arasi: !!a.arasi, tur: CAM_TURLERI.some(t => t[0] === a.tur) ? a.tur : 'beyaz', kalinlik: ara(a.kalinlik, 4, 12, 6), enUzun: Math.round(ara(a.enUzun, 500, 3200, 2400)), bosluk: ara(a.bosluk, 0, 10, 2), aynaKenar: KENARLAR[a.aynaKenar] ? a.aynaKenar : 'rodaj' };
}

// Tezgah arası camları (tek oda): { duvar, boy (yatay), en (dikey), delik: [{ x, y }] (sol alt köşeden merkeze), kenarda, y }
export function arasiCamlari(p, A = camAyarlari(p)) {
  const { oda } = p, kutular = tezgahArasi(p), out = [];
  const degiyor = (dv, uc, r) => kutular.some(k => k.duvar === dv && k.y0 < r.y1 && k.y1 > r.y0 && (uc === 'bas' ? k.a0 < 1 : k.a1 > (dv === 'arka' || dv === 'on' ? oda.w : oda.d) - 1));
  for (const r0 of kutular) {
    const r = { ...r0 }, yan = r.duvar === 'sol' || r.duvar === 'sag';
    if (yan) { // köşede yan duvarın camı, arka (ön) duvarın camının kalınlığı kadar kısalır
      const uc = r.duvar === 'sol' ? 'bas' : 'son';
      if (r.a0 < 1 && degiyor('arka', uc, r)) r.a0 += A.kalinlik;
      if (r.a1 > oda.d - 1 && degiyor('on', uc, r)) r.a1 -= A.kalinlik;
    }
    const L = r.a1 - r.a0, H = r.y1 - r.y0; if (L < 30 || H < 30) continue;
    // çizimde a: arka ve ön duvarda soldan x, yan duvarlarda arkadan z; camcının baktığı yön içeriden duvaradır
    const ters = r.duvar === 'on' || r.duvar === 'sol', u = a => ters ? r.a1 - a : a - r.a0;
    const priz = p.moduller.filter(m => (m.tip === 'priz' || m.tip === 'anahtar') && m.duvar === r.duvar).map(m => ({ x: u(m.x + m.w / 2), y: m.y + m.h / 2 - r.y0, r: Math.max(m.w, m.h) / 2 })).filter(d => d.x > 0 && d.x < L && d.y > 0 && d.y < H);
    const { ekler } = ekYerleri(L, A.enUzun, [], priz.map(d => [d.x - d.r - PRIZ_KENAR, d.x + d.r + PRIZ_KENAR])), s = [0, ...ekler, L];
    for (let i = 0; i + 1 < s.length; i++) {
      const pay0 = i ? A.bosluk / 2 : A.bosluk, pay1 = i + 2 < s.length ? A.bosluk / 2 : A.bosluk, x0 = s[i] + pay0, boy = Math.round(s[i + 1] - pay1 - x0), en = Math.round(H - 2 * A.bosluk);
      const delik = priz.filter(d => d.x > s[i] && d.x <= s[i + 1]).map(d => ({ x: Math.round(d.x - x0), y: Math.round(d.y - A.bosluk) })).sort((a, b) => a.x - b.x);
      out.push({ duvar: r.duvar, y: Math.round(r.y0), boy, en, delik, kenarda: delik.some(d => Math.min(d.x, boy - d.x, d.y, en - d.y) < 34 + PRIZ_KENAR), parca: s.length > 2 ? `${i + 1}/${s.length - 1}` : '' });
    }
  }
  return out;
}

export function camSiparisi(p) {
  const A = camAyarlari(p), C = camAyari(p.ayar), satirlar = [], odalar = odaGorunumleri(p), cokOda = odalar.length > 1, yuzey = CAM_YUZEYLERI.find(y => y[0] === C.yuzey);
  for (const o of odalar) {
    const op = o.proje;
    for (const s of kesimListesi(op).satirlar) {
      if (s.malzeme !== 'Cam') continue;
      const ust = s.ad === 'Cam üst', raf = s.ad === 'Cam raf' || ust, ayna = s.ad === 'Ayna' || /· Ayna/.test(s.ad), [ad, turAd] = s.ad.split(' · '), opak = CAM_TURLERI.some(t => t[1] === turAd && camOpak(t[0]));
      const yuva = raf || ayna && !turAd || /\(yuvalı\)/.test(ad) ? 0 : A.yuva; // yuvalı: kapak atölyesinde ölçü zaten camın kendi ölçüsüdür
      const cam = ayna ? 'Ayna' : turAd ? turAd + (!opak && yuzey && C.yuzey !== 'duz' ? ', ' + yuzey[1].toLocaleLowerCase('tr') : '') : 'Düz cam (renksiz)';
      satirlar.push({ tur: raf ? 'raf' : ayna ? 'ayna' : 'kapak', oda: cokOda ? o.ad : '', moduller: s.moduller, ad: ayna && !turAd ? 'Ayna' : ad, cam, kalinlik: s.kalinlik, boy: s.boy + 2 * yuva, en: s.en + 2 * yuva, adet: s.adet,
        islem: raf ? 'Temperli, dört kenar rodajlı' : ayna && !turAd ? KENARLAR[A.aynaKenar] : 'Kenar keskinliği alınmış', delik: [] });
    }
    if (A.arasi) for (const c of arasiCamlari(op, A)) satirlar.push({ tur: 'arasi', oda: cokOda ? o.ad : '', moduller: [], ad: `Tezgah arası, ${DUVAR_ADI[c.duvar].toLocaleLowerCase('tr')}${c.parca ? ' ' + c.parca : ''}`, cam: camTuru(A.tur)[1], kalinlik: A.kalinlik, boy: c.boy, en: c.en, adet: 1, yatay: true, delik: c.delik, kenarda: c.kenarda, islem: 'Temperli, kenarlar rodajlı' });
  }
  projeAyarla(p.ayar);
  const alan = s => s.boy * s.en * s.adet / 1e6;
  return { ayar: A, satirlar, adet: satirlar.reduce((t, s) => t + s.adet, 0), alan: satirlar.reduce((t, s) => t + alan(s), 0), agirlik: satirlar.reduce((t, s) => t + alan(s) * s.kalinlik / 1000 * CAM_YOGUNLUK, 0) };
}
// Maliyete giren tezgah arası camı, m² (kapak camı ve raf zaten kesim listesinden girer)
export const arasiCamAlani = p => { const A = camAyarlari(p); if (!A.arasi) return 0; let t = 0; for (const o of odaGorunumleri(p)) t += arasiCamlari(o.proje, A).reduce((s, c) => s + c.boy * c.en / 1e6, 0); projeAyarla(p.ayar); return Math.round(t * 100) / 100; };

const delikYazi = s => s.delik.map(d => `soldan ${d.x}, alttan ${d.y}`).join(' · ');
export function camMetni(K, b = {}) {
  const l = [`${b.firma ? b.firma + ' — ' : ''}Cam siparişi${b.no ? ' ' + b.no : ''}`, b.tarih ? 'Tarih: ' + b.tarih : '', b.proje ? 'İş: ' + b.proje : '', `Toplam: ${K.adet} parça, ${sayi(K.alan)} m²`, 'Ölçüler mm.', ''].filter((x, i) => x || i === 5);
  K.satirlar.forEach((s, i) => l.push(`${i + 1}. ${s.ad}: ${s.boy} × ${s.en} × ${sayi(s.kalinlik, 1)} — ${s.adet} adet · ${s.cam} · ${s.islem}${s.delik.length ? ` · ${s.delik.length} priz deliği Ø68 (merkez: ${delikYazi(s)})` : ''}`));
  if (b.iletisim) l.push('', b.iletisim);
  return l.join('\n');
}

// Tezgah arası camının deliklerini gösteren küçük çizim
function camSvg(s, no) {
  const k = 520 / Math.max(s.boy, 900), w = s.boy * k, h = s.en * k, r = 34 * k;
  return `<figure class="cs-cam"><svg viewBox="-34 -8 ${w + 50} ${h + 44}" role="img" aria-label="${no} numaralı cam"><rect width="${w}" height="${h}" fill="#e3eef2" stroke="#1b2430" stroke-width="1.4"/>${s.delik.map(d => `<g stroke="#b3261e" fill="none"><circle cx="${d.x * k}" cy="${h - d.y * k}" r="${r}" fill="#fff"/><path d="M0 ${h - d.y * k}H${d.x * k}M${d.x * k} ${h}V${h - d.y * k}" stroke-dasharray="4 3" stroke-width=".8"/></g><text x="${d.x * k + r + 4}" y="${h - d.y * k + 4}" font-size="11" fill="#b3261e">${d.x} | ${d.y}</text>`).join('')}
    <text x="${w / 2}" y="${h + 22}" font-size="13" text-anchor="middle">${s.boy}</text><text x="-12" y="${h / 2}" font-size="13" text-anchor="middle" transform="rotate(-90 -12 ${h / 2})">${s.en}</text></svg><figcaption>${no}. ${kac(s.ad)}</figcaption></figure>`;
}

export function camSayfa(p, firma = {}, { ted = null, tel = '', no = '', gun = '' } = {}) {
  const K = camSiparisi(p), A = K.ayar, b = p.bilgi || {}, is = [p.ad, b.musteri].filter(Boolean).join(' · '), metin = camMetni(K, { firma: firma.ad, no, tarih: gun, proje: is, iletisim: firma.iletisim });
  const say = (ad, etiket, birim, min, max, adim = 1) => `<label class="alan"><span>${etiket}</span><input type="number" data-cs="${ad}" value="${A[ad]}" min="${min}" max="${max}" step="${adim}"><small>${birim}</small></label>`;
  const sec = (ad, etiket, l) => `<label class="alan"><span>${etiket}</span><select data-cs="${ad}">${l.map(([k, y]) => `<option value="${k}"${k === A[ad] ? ' selected' : ''}>${kac(y)}</option>`).join('')}</select></label>`;
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Camcı<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${K.adet} parça</span></header>
    <div class="kagitAyar"><label class="onay"><input type="checkbox" data-cs="arasi"${A.arasi ? ' checked' : ''}> Tezgah arası cam olacak</label>${A.arasi ? sec('tur', 'Cam', CAM_TURLERI) + say('kalinlik', 'Kalınlık', 'mm', 4, 12) + say('enUzun', 'En uzun parça', 'mm', 500, 3200, 50) + say('bosluk', 'Çevre boşluğu', 'mm', 0, 10, 0.5) : ''}</div>
    <div class="kagitAyar">${say('yuva', 'Kapak camına yuva payı (her kenar)', 'mm', -10, 20, 0.5)}${sec('aynaKenar', 'Ayna kenarı', Object.entries(KENARLAR))}</div>
    ${K.adet ? `<div class="spDugmeler"><button type="button" data-cs-kopya="1">Sipariş metnini kopyala</button>${tel ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(metin)}" target="_blank" rel="noopener">WhatsApp ile gönder</a>` : '<small>WhatsApp ile göndermek için Tedarikçi siparişi sayfasında camcınızı ekleyip “Cam” grubuna seçin.</small>'}</div>` : ''}
    <p class="aciklama">Kapak camının ölçüsü çizimde görünen camdır. Cam çerçevenin yuvasına giriyorsa yuva payını yazın; ölçüye her kenardan eklenir. Tezgah arasındaki prizler, çizime koyduğunuz prizlerden gelir.</p></section>`;
  if (!K.adet) return giris + '<section class="sayfa maliyet"><p>Bu projede cam ya da ayna yok. Camlı kapak, cam raf veya aynalı dolap eklediğinizde burada listelenir; tezgah arası için yukarıdaki kutuyu işaretleyin.</p></section>';
  const satir = K.satirlar.map((s, i) => `<tr><td>${i + 1}</td><td>${kac([s.oda, s.moduller.length ? 'No ' + s.moduller.join(', ') : ''].filter(Boolean).join(' · ') || '—')}</td><td>${kac(s.ad)}</td><td>${kac(s.cam)}</td><td class="sag"><b>${s.boy}</b></td><td class="sag"><b>${s.en}</b></td><td class="sag">${sayi(s.kalinlik, 1)}</td><td class="sag">${s.adet}</td><td>${kac(s.islem)}${s.delik.length ? `<br>${s.delik.length} priz deliği Ø68` : ''}</td></tr>`).join('');
  const cizim = K.satirlar.map((s, i) => s.tur === 'arasi' ? camSvg(s, i + 1) : '').join(''), kenarda = K.satirlar.filter(s => s.kenarda).length, uzunRaf = K.satirlar.some(s => s.tur === 'raf' && s.boy > 900);
  return giris + `<section class="sayfa maliyet siparisForm"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Cam ve ayna siparişi<small>${kac(firma.ad || '')}${firma.iletisim ? ' · ' + kac(firma.iletisim) : ''}</small></h1><span>${kac(no)}<br>${kac(gun)}</span></header>
    <table class="spBilgi"><tbody><tr><th>Camcı</th><td>${ted ? kac(ted.ad || 'Adsız tedarikçi') + (ted.tel ? ' · ' + kac(ted.tel) : '') : '……………………………………'}</td></tr>${is ? `<tr><th>İş</th><td>${kac(is)}</td></tr>` : ''}<tr><th>Toplam</th><td><b>${K.adet} parça</b> · ${sayi(K.alan)} m² · yaklaşık ${sayi(K.agirlik, 0)} kg</td></tr></tbody></table>
    <table class="maliyetTablo"><thead><tr><th>#</th><th>Dolap</th><th>Parça</th><th>Cam</th><th class="sag">Boy</th><th class="sag">En</th><th class="sag">Kal.</th><th class="sag">Adet</th><th>İşlem</th></tr></thead><tbody>${satir}</tbody></table>
    ${cizim ? `<h2 class="araBaslik">Tezgah arası camları</h2><div class="cs-camlar">${cizim}</div><p class="aciklama">Camın önünden bakış. Kırmızı sayılar priz deliğinin merkezidir: soldan | alttan. Delik Ø68 (tek buat); çoklu çerçevede delik biçimini elektrikçiyle belirleyin.</p>` : ''}
    ${kenarda ? `<p class="uyari">${kenarda} camda priz deliği kenara çok yakın; temperde kırılabilir. Prizin yerini değiştirin ya da camcıya danışın.</p>` : ''}
    <p class="aciklama">Ölçüler mm'dir. Boy dik yöndür; tezgah arasında ve rafta uzun kenardır. ${K.satirlar.some(s => s.tur === 'arasi') ? 'Tezgah arası camı tezgah takıldıktan sonra yerinde ölçülüp öyle kestirilmelidir: temperli cam sonradan kesilmez ve delinmez. Ocak arkasında temperli cam kullanın. ' : ''}${uzunRaf ? '900 mm’den uzun cam raf ortadan desteklenmelidir.' : ''}</p>
    <p class="spImza"><span>Teslim tarihi: ……………………</span><span>Siparişi veren: ……………………</span><span>Teslim alan: ……………………</span></p></section>`;
}
