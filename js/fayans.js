// Fayans ve zemin döşemesi: tezgah arası, duvar ve zemin için dizilim, kesilen parçalar ve kaç kutu gerektiği.
// Seçilen ölçü 3B çizimde de aynı yerden başlayarak görünür (sahne.js fayansYuzeyleri). Seçimler: ayar.fayans
import { projeAyarla } from './moduller.js';
import { kutu, yon } from './yerlesim.js';
import { tezgahArasi, delikliDikler } from './ortak.js';
import { odaGorunumleri } from './odalar.js';
import { TANIM } from './moduller.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (n, b = 1) => (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
export const FAYANS_YER = { arasi: 'Tezgah arası', duvar: 'Duvarlar', zemin: 'Zemin' };
export const FAYANS_OLCU = [[300, 100], [150, 75], [100, 100], [200, 200], [300, 600], [600, 300], [600, 600], [600, 1200], [800, 800], [200, 1200]];
export const FAYANS_DUZEN = { duz: 'Düz (derz derze)', yarim: 'Yarım kaydırmalı', ucte: 'Üçte bir kaydırmalı' };
const DUVARLAR4 = ['arka', 'sol', 'sag', 'on'], DUVAR_ADI = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar' };
const YOK = { arasi: { w: 300, h: 100, derz: 2, duzen: 'yarim', kutu: 33 }, duvar: { w: 300, h: 600, derz: 2, duzen: 'duz', kutu: 8 }, zemin: { w: 600, h: 600, derz: 3, duzen: 'duz', kutu: 4 } };
const ara = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(cok, Math.max(az, n)) : yok; };

export function fayansAyari(p) {
  const F = p.ayar?.fayans || {}, out = {};
  for (const [k, y] of Object.entries(YOK)) {
    const a = F[k] || {};
    out[k] = { acik: !!a.acik, w: Math.round(ara(a.w, 20, 1800, y.w)), h: Math.round(ara(a.h, 20, 1800, y.h)), derz: ara(a.derz, 0, 15, y.derz), duzen: FAYANS_DUZEN[a.duzen] ? a.duzen : y.duzen, kutu: Math.round(ara(a.kutu, 1, 500, y.kutu)), yedek: Math.round(ara(a.yedek, 0, 40, 10)) };
  }
  out.duvar.yuk = Math.round(ara(F.duvar?.yuk, 0, 5000, 0)); // 0: tavana kadar
  out.duvar.duvarlar = Array.isArray(F.duvar?.duvarlar) ? DUVARLAR4.filter(d => F.duvar.duvarlar.includes(d)) : [...DUVARLAR4];
  out.zemin.bos = !!F.zemin?.bos; // dolapların altı döşenmesin
  return out;
}

// Döşemenin başladığı yer: iki kenarda kalan kesik parça eşit ve yarım fayanstan büyük olacak biçimde ortalanır
export function baslangic(a0, a1, boy, derz) {
  const L = a1 - a0, adim = boy + derz, kalan = L % adim, orta = (a0 + a1) / 2;
  return kalan + derz < 1 || Math.abs(kalan - boy) < 1 ? a0 : kalan / 2 >= boy / 4 && Math.floor(L / adim) % 2 === 0 ? orta - boy / 2 - Math.ceil(L / adim) * adim : orta + derz / 2 - Math.ceil(L / 2 / adim) * adim;
}

// Aynı duvarda aralıklı duran parçalar ayrı ayrı ortalanır
function obekler(l) {
  const out = []; let son = -1e9;
  for (const r of [...l].sort((x, y) => x.a0 - y.a0)) { if (r.a0 > son + 1) out.push([]); out[out.length - 1].push(r); son = Math.max(son, r.a1); }
  return out;
}

// Tek odanın döşenecek yüzeyleri: { yer, duvar, ad, dikler: [{ a0, a1, y0, y1 }], a, bas: [a, y], sinir }
export function fayansYuzeyleri(p, F = fayansAyari(p)) {
  const { oda } = p, out = [];
  const koy = (yer, duvar, ad, dikler, dikeyBas = null) => {
    if (!dikler.length) return;
    const a = F[yer], s = { a0: Math.min(...dikler.map(r => r.a0)), a1: Math.max(...dikler.map(r => r.a1)), y0: Math.min(...dikler.map(r => r.y0)), y1: Math.max(...dikler.map(r => r.y1)) };
    out.push({ yer, duvar, ad, dikler, a, bas: [baslangic(s.a0, s.a1, a.w, a.derz), dikeyBas ?? baslangic(s.y0, s.y1, a.h, a.derz)], sinir: s });
  };
  if (F.arasi.acik && (p.ayar?.arasi ?? 1)) { const l = tezgahArasi(p); for (const d of DUVARLAR4) { const r = l.filter(x => x.duvar === d).map(({ a0, a1, y0, y1 }) => ({ a0, a1, y0, y1 })); for (const o of obekler(r)) koy('arasi', d, DUVAR_ADI[d], o, Math.min(...o.map(x => x.y0))); } }
  if (F.duvar.acik) for (const d of F.duvar.duvarlar) {
    const L = d === 'arka' || d === 'on' ? oda.w : oda.d, H = F.duvar.yuk ? Math.min(F.duvar.yuk, oda.h) : oda.h;
    koy('duvar', d, DUVAR_ADI[d], delikliDikler([{ a0: 0, a1: L, y0: 0, y1: H }], p.moduller.filter(m => m.duvar === d && ['pencere', 'kapi', 'nis'].includes(m.tip)).map(m => ({ a0: m.x, a1: m.x + m.w, y0: m.y, y1: m.y + m.h }))), 0);
  }
  if (F.zemin.acik) {
    const delik = [];
    for (const m of p.moduller) {
      const s = TANIM[m.tip]?.sinif, yapi = m.tip === 'kolon' || m.tip === 'girinti';
      if (!yapi && !(F.zemin.bos && (s === 'alt' || s === 'boy') && (m.y || 0) < 1)) continue;
      const k = { ...kutu(m, oda) }; if (!yapi) { const y = yon(m); if (y === 0) k.z1 -= 100; else if (y === 1) k.x1 -= 100; else if (y === 2) k.z0 += 100; else k.x0 += 100; } // fayans dolabın önünden 10 cm içeri girer
      delik.push({ a0: k.x0, a1: k.x1, y0: k.z0, y1: k.z1 });
    }
    koy('zemin', '', 'Zemin', delikliDikler([{ a0: 0, a1: oda.w, y0: 0, y1: oda.d }], delik));
  }
  return out;
}
export const kayma = (duzen, j, adim) => { const n = duzen === 'yarim' ? 2 : duzen === 'ucte' ? 3 : 1; return ((j % n) + n) % n * adim / n; };

// Bir yüzeyin dizilimi: hücreler { x, y, w, h (görünen), tam }, tam ve kesik sayısı, kesiklerin ölçüleri, gereken fayans
export function dizilim(Y) {
  const { a, bas: [a0, b0], dikler, sinir } = Y, W = a.w + a.derz, H = a.h + a.derz, hucre = [], kesik = new Map();
  let tam = 0;
  for (let j = Math.floor((sinir.y0 - b0) / H); b0 + j * H < sinir.y1; j++) {
    const y = b0 + j * H, kay = kayma(a.duzen, j, W);
    for (let i = Math.floor((sinir.a0 - a0 - kay) / W); a0 + kay + i * W < sinir.a1; i++) {
      const x = a0 + kay + i * W; let alan = 0, k = null;
      for (const r of dikler) {
        const u0 = Math.max(x, r.a0), u1 = Math.min(x + a.w, r.a1), v0 = Math.max(y, r.y0), v1 = Math.min(y + a.h, r.y1);
        if (u1 - u0 < 0.5 || v1 - v0 < 0.5) continue;
        alan += (u1 - u0) * (v1 - v0); k = k ? { x0: Math.min(k.x0, u0), x1: Math.max(k.x1, u1), y0: Math.min(k.y0, v0), y1: Math.max(k.y1, v1) } : { x0: u0, x1: u1, y0: v0, y1: v1 };
      }
      if (!k) continue;
      const t = alan > a.w * a.h - 0.5 * (a.w + a.h);
      hucre.push({ x: k.x0, y: k.y0, w: k.x1 - k.x0, h: k.y1 - k.y0, tam: t });
      if (t) tam++; else { const o = [Math.round(k.x1 - k.x0), Math.round(k.y1 - k.y0)], an = o.join('x'), e = kesik.get(an) || kesik.set(an, { w: o[0], h: o[1], adet: 0 }).get(an); e.adet++; }
    }
  }
  const TESTERE = 3, kesikler = [...kesik.values()].sort((x, y) => y.adet - x.adet);
  // aynı ölçülü kesikler bir fayanstan birden çok çıkabiliyorsa birlikte kesilir
  const kesikFayans = kesikler.reduce((t, k) => t + Math.ceil(k.adet / Math.max(1, Math.floor((a.w + TESTERE) / (k.w + TESTERE)) * Math.floor((a.h + TESTERE) / (k.h + TESTERE)))), 0);
  return { hucre, tam, kesik: hucre.length - tam, kesikler, fayans: tam + kesikFayans, m2: dikler.reduce((t, r) => t + (r.a1 - r.a0) * (r.y1 - r.y0) / 1e6, 0), dar: Math.min(...kesikler.map(k => Math.min(k.w, k.h)), 1e9) };
}

export function fayansHesabi(p) {
  const F = fayansAyari(p), yuzeyler = [], odalar = odaGorunumleri(p), yer = {};
  for (const o of odalar) for (const Y of fayansYuzeyleri(o.proje, F)) yuzeyler.push({ ...Y, oda: odalar.length > 1 ? o.ad : '', d: dizilim(Y) });
  projeAyarla(p.ayar);
  for (const k of Object.keys(FAYANS_YER)) {
    const l = yuzeyler.filter(Y => Y.yer === k); if (!l.length) continue;
    const a = F[k], net = l.reduce((t, Y) => t + Y.d.fayans, 0), m2 = l.reduce((t, Y) => t + Y.d.m2, 0), adet = Math.ceil(net * (1 + a.yedek / 100)), kutuS = Math.ceil(adet / a.kutu);
    // derz dolgusu: 8 mm derinlik, 1,6 kg/dm³; yapıştırıcı 5 kg/m² (alışılmış sarf, ürünün torbasındaki değer esastır)
    yer[k] = { a, m2, net, adet, kutu: kutuS, artan: kutuS * a.kutu - adet, kutuM2: a.kutu * a.w * a.h / 1e6, derzKg: a.derz ? m2 * (a.w + a.h) / (a.w * a.h) * 8 * a.derz * 1.6 : 0, yapistirici: m2 * 5 };
  }
  return { ayar: F, yuzeyler, yer };
}

function dizilimSvg(Y) {
  const s = Y.sinir, L = s.a1 - s.a0, H = s.y1 - s.y0, k = Math.min(900 / L, 460 / H), dik = Y.yer !== 'zemin', ters = Y.duvar === 'sol' || Y.duvar === 'on';
  const X = (x, w) => (ters ? s.a1 - x - w : x - s.a0) * k, Yy = (y, h) => (dik ? s.y1 - y - h : y - s.y0) * k, n = v => Math.round(v * 10) / 10;
  if (Y.d.hucre.length > 6000) return '<p class="aciklama">Çok küçük fayans: dizilim çizilmedi, sayılar geçerlidir.</p>';
  return `<svg viewBox="-24 -6 ${n(L * k + 34)} ${n(H * k + 30)}" role="img" aria-label="${kac(Y.ad)} döşeme dizilimi"><g stroke="#8b95a1" stroke-width=".6">${Y.d.hucre.map(h => `<rect x="${n(X(h.x, h.w))}" y="${n(Yy(h.y, h.h))}" width="${n(h.w * k)}" height="${n(h.h * k)}" fill="${h.tam ? '#f5f7f9' : '#f6d9a8'}"/>`).join('')}</g>
    ${Y.dikler.length > 1 ? '' : `<rect width="${n(L * k)}" height="${n(H * k)}" fill="none" stroke="#1b2430" stroke-width="1.4"/>`}<text x="${n(L * k / 2)}" y="${n(H * k + 18)}" font-size="13" text-anchor="middle">${Math.round(L)}</text><text x="-9" y="${n(H * k / 2)}" font-size="13" text-anchor="middle" transform="rotate(-90 -9 ${n(H * k / 2)})">${Math.round(H)}</text></svg>`;
}

export function fayansSayfa(p, firma = {}) {
  const R = fayansHesabi(p), F = R.ayar, b = p.bilgi || {};
  const say = (y, ad, etiket, birim, min, max, adim = 1) => `<label class="alan"><span>${etiket}</span><input type="number" data-fy="${y}.${ad}" value="${F[y][ad]}" min="${min}" max="${max}" step="${adim}"><small>${birim}</small></label>`;
  const bolum = y => { const a = F[y], hazir = FAYANS_OLCU.some(([w, h]) => w === a.w && h === a.h);
    return `<div class="kagitAyar fyAyar"><label class="onay"><input type="checkbox" data-fy="${y}.acik"${a.acik ? ' checked' : ''}> <b>${FAYANS_YER[y]}</b></label>${a.acik ? `<label class="alan"><span>Ölçü (en × boy)</span><select data-fy="${y}.olcu"><option value="">${hazir ? 'Seçin' : `${a.w} × ${a.h} mm`}</option>${FAYANS_OLCU.map(([w, h]) => `<option value="${w}x${h}"${w === a.w && h === a.h ? ' selected' : ''}>${w / 10} × ${h / 10} cm</option>`).join('')}</select></label>${say(y, 'w', 'En', 'mm', 20, 1800)}${say(y, 'h', 'Boy', 'mm', 20, 1800)}${say(y, 'derz', 'Derz', 'mm', 0, 15, 0.5)}
      <label class="alan"><span>Dizilim</span><select data-fy="${y}.duzen">${Object.entries(FAYANS_DUZEN).map(([k, ad]) => `<option value="${k}"${k === a.duzen ? ' selected' : ''}>${ad}</option>`).join('')}</select></label>${say(y, 'kutu', 'Kutudaki adet', 'adet', 1, 500)}${say(y, 'yedek', 'Yedek payı', '%', 0, 40)}
      ${y === 'duvar' ? say(y, 'yuk', 'Yükseklik (0: tavana kadar)', 'mm', 0, 5000, 10) + `<span>${DUVARLAR4.map(d => `<label class="onay"><input type="checkbox" data-fy-duvar="${d}"${a.duvarlar.includes(d) ? ' checked' : ''}> ${DUVAR_ADI[d]}</label>`).join('')}</span>` : ''}${y === 'zemin' ? `<label class="onay"><input type="checkbox" data-fy="zemin.bos"${a.bos ? ' checked' : ''}> Dolapların altı döşenmesin</label>` : ''}` : ''}</div>`; };
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Döşenecek yerler<small>Bu bölüm baskıya çıkmaz.</small></h1></header>${bolum('arasi')}${bolum('duvar')}${bolum('zemin')}
    <p class="aciklama">İşaretlediğiniz yer çizimde de bu ölçüyle görünür; rengi Görünüm sekmesindeki Tezgah arası, Duvar ve Zemin renginden gelir. Fotoğrafik görüntüde en yakın hazır fayans deseni kullanılır.</p>
    ${F.arasi.acik && !(p.ayar?.arasi ?? 1) ? '<p class="uyari">Tezgah arası kaplaması kapalı. Görünüm sekmesinden açın.</p>' : ''}${F.arasi.acik && p.ayar?.camSiparis?.arasi ? '<p class="uyari">Cam siparişinde tezgah arası cam olarak işaretli; ikisinden birini kapatın.</p>' : ''}</section>`;
  const Y = Object.entries(R.yer);
  if (!Y.length) return giris + '<section class="sayfa maliyet"><p>Yukarıdan döşenecek yeri işaretleyin; kaç kutu gerektiği ve dizilim burada çıkar.</p></section>';
  const satir = Y.map(([k, r]) => `<tr><td>${FAYANS_YER[k]}</td><td>${r.a.w / 10} × ${r.a.h / 10} cm</td><td class="sag">${sayi(r.m2, 2)}</td><td class="sag">${r.net}</td><td class="sag">${r.adet}</td><td class="sag"><b>${r.kutu} kutu</b></td><td class="sag">${sayi(r.yapistirici, 0)} kg</td><td class="sag">${r.derzKg ? sayi(Math.max(0.1, r.derzKg)) + ' kg' : '—'}</td></tr>`).join('');
  const cizim = R.yuzeyler.map(y => { const kucuk = Math.min(y.a.w, y.a.h) * 0.25; return `<figure class="fySekil"><figcaption><b>${kac([y.oda, FAYANS_YER[y.yer] === y.ad ? y.ad : `${FAYANS_YER[y.yer]}: ${y.ad}`].filter(Boolean).join(' · '))}</b> ${sayi(y.d.m2, 2)} m² · ${y.d.tam} tam, ${y.d.kesik} kesik</figcaption>${dizilimSvg(y)}
    <p class="aciklama">${y.d.kesikler.length ? `En çok çıkan kesikler: ${y.d.kesikler.slice(0, 5).map(c => `${c.w} × ${c.h} (${c.adet})`).join(', ')}.` : 'Kesik parça yok.'}${y.d.dar < Math.max(20, kucuk) ? ` En dar kesik ${y.d.dar} mm; dizilimi ya da ölçüyü değiştirmek isteyebilirsiniz.` : ''}</p></figure>`; }).join('');
  return giris + `<section class="sayfa maliyet"><header><h1>Fayans ve zemin hesabı<small>${kac([firma.ad, firma.iletisim].filter(Boolean).join(' · '))}</small></h1><span>${kac([p.ad, b.musteri].filter(Boolean).join(' · '))}<br>${new Date().toLocaleDateString('tr-TR')}</span></header>
    <table class="maliyetTablo fyTablo"><thead><tr><th>Yer</th><th>Fayans</th><th class="sag">m²</th><th class="sag">Gereken</th><th class="sag">Yedekle</th><th class="sag">Alınacak</th><th class="sag">Yapıştırıcı</th><th class="sag">Derz dolgu</th></tr></thead><tbody>${satir}</tbody></table>
    <p class="aciklama">Kutudaki adedi aldığınız ürünün kutusundan yazın. Yapıştırıcı (5 kg/m²) ve derz dolgu yaklaşıktır; torbanın üzerindeki sarfiyata bakın. Fayans parası mutfak maliyetine ve teklife girmez.</p>${cizim}
    <p class="aciklama">Turuncu parçalar kesilir. Duvarda dizilim alttan tam fayansla başlar, yanlarda ortalanır. Duvar ve zemin yerinde ölçülmeden sipariş vermeyin.</p></section>`;
}
