// Ölçü fotoğrafları: müşterinin evinde çekilen fotoğrafın üstüne ölçü, ok, çerçeve, not ve serbest çizgi. Fotoğraf olduğu gibi durur, yazılanlar ayrı saklanır
// (sonradan düzeltilebilir). Projede P.fotolar: [{ id, v, w, h, yer, ad, gun, ciz: [...] }]. Ekrana ve 3B kütüphaneye bağlı değildir.
import { olcB, birimMetin } from './birim.js';

export const FOTO_SINIR = 12, CIZGI_SINIR = 60, FOTO_UZUNLUK = 260000; // proje başına fotoğraf, fotoğraf başına işaret, bir fotoğrafın yazı uzunluğu
export const FN_ARAC = { olcu: 'Ölçü', ok: 'Ok', not: 'Not', kutu: 'Çerçeve', kalem: 'Kalem' };
export const FN_RENK = { kirmizi: ['Kırmızı', '#e02b20'], sari: ['Sarı', '#ffd21f'], mavi: ['Mavi', '#1768c4'], beyaz: ['Beyaz', '#ffffff'] };
export const FN_YER = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar', tavan: 'Tavan', zemin: 'Zemin', genel: 'Genel' };
const kis = (s, n) => String(s ?? '').slice(0, n), sy = v => Math.round(Math.min(1500, Math.max(-20, Number(v) || 0)) * 10) / 10;

// Konumlar fotoğrafın eni 1000 sayılarak yazılır: { t: 'olcu' | 'ok' | 'kutu', a: [x, y], b: [x, y] } · { t: 'not', a } · { t: 'kalem', n: [x, y, x, y…] }
export function cizimTemiz(c) {
  if (!FN_ARAC[c?.t]) return null;
  const o = { t: c.t, r: FN_RENK[c.r] ? c.r : 'kirmizi' }, nk = p => [sy(p?.[0]), sy(p?.[1])];
  if (c.t === 'kalem') { o.n = (Array.isArray(c.n) ? c.n : []).slice(0, 600).map(sy); if (o.n.length < 4 || o.n.length % 2) o.n.length -= o.n.length % 2; return o.n.length >= 4 ? o : null; }
  o.a = nk(c.a); if (c.t !== 'not') o.b = nk(c.b);
  if (c.t === 'olcu' && Number(c.mm) > 0) o.mm = Math.min(99999, Math.round(Number(c.mm) * 10) / 10);
  if (c.yazi) o.yazi = kis(c.yazi, 120);
  return o;
}
export function fotolarTemiz(l) {
  return (Array.isArray(l) ? l : []).filter(f => typeof f?.v === 'string' && /^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(f.v) && f.v.length < 600000).slice(0, FOTO_SINIR)
    .map((f, i) => ({ id: kis(f.id || 'f' + i, 24), v: f.v, w: Math.max(1, Math.round(Number(f.w) || 4)), h: Math.max(1, Math.round(Number(f.h) || 3)), yer: FN_YER[f.yer] ? f.yer : 'genel', ad: kis(f.ad, 80), gun: /^\d{4}-\d\d-\d\d$/.test(f.gun || '') ? f.gun : '', ciz: (Array.isArray(f.ciz) ? f.ciz : []).map(cizimTemiz).filter(Boolean).slice(0, CIZGI_SINIR) }));
}
// Yazılan metin: yalnız sayıysa ölçüdür (kutudaki birimle), değilse not. kutudan: birim.js
export function olcuYaz(c, metin, kutudan) {
  const s = String(metin ?? '').trim(), o = { ...c }; delete o.mm; delete o.yazi;
  if (c.t === 'olcu' && /^\d+([.,]\d+)?$/.test(s)) { const mm = kutudan(s); if (mm > 0) o.mm = mm; } else if (s) o.yazi = kis(s, 120);
  return o;
}
export const cizimYazi = c => c.mm ? olcB(c.mm) : c.yazi || '';
// Fotoğrafta yazan ölçü ve notlar (sayfadaki liste)
export const fotoYazilari = f => f.ciz.map(cizimYazi).filter(Boolean);

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const boyu = f => Math.round(1000 * f.h / f.w), y1 = v => Math.round(v * 10) / 10;
function okBasi(x, y, a, r) { const k = 26, g = 0.42; return `<path d="M ${y1(x)} ${y1(y)} L ${y1(x - k * Math.cos(a - g))} ${y1(y - k * Math.sin(a - g))} L ${y1(x - k * Math.cos(a + g))} ${y1(y - k * Math.sin(a + g))} Z" fill="${r}" stroke="${r === FN_RENK.sari[1] || r === FN_RENK.beyaz[1] ? '#10161d' : '#ffffff'}" stroke-width="2.5" paint-order="stroke"/>`; }
// Bir işaretin çizimi; her çizginin altında karşıt renkli bir gölge vardır (açık ve koyu zeminde okunsun)
export function isaretSvg(c, i = 0, secili = false) {
  const r = FN_RENK[c.r]?.[1] || FN_RENK.kirmizi[1], g = c.r === 'beyaz' || c.r === 'sari' ? '#10161d' : '#ffffff', yazi = cizimYazi(c);
  const cizgi = d => `<path d="${d}" fill="none" stroke="${g}" stroke-width="10" stroke-opacity=".75" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${r}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  const metin = (x, y, t, don = 0, bas = 'middle') => t ? `<text x="${y1(x)}" y="${y1(y)}" font-size="36" font-weight="700" font-family="Segoe UI, Roboto, Arial, sans-serif" text-anchor="${bas}" fill="${r}" stroke="${g}" stroke-width="8" stroke-linejoin="round" paint-order="stroke"${don ? ` transform="rotate(${y1(don)} ${y1(x)} ${y1(y)})"` : ''}>${kac(t)}</text>` : '';
  let s = '';
  if (c.t === 'kalem') s = cizgi('M ' + c.n.reduce((l, v, j) => { if (j % 2) l[l.length - 1] += ' ' + v; else l.push(String(v)); return l; }, []).join(' L '));
  else if (c.t === 'not') s = `<circle cx="${c.a[0]}" cy="${c.a[1]}" r="9" fill="${r}" stroke="${g}" stroke-width="4"/>` + (c.a[0] > 620 ? metin(c.a[0] - 18, c.a[1] + 12, yazi || (secili ? '…' : ''), 0, 'end') : metin(c.a[0] + 18, c.a[1] + 12, yazi || (secili ? '…' : ''), 0, 'start'));
  else {
    const [x0, y0] = c.a, [x1, y2] = c.b, a = Math.atan2(y2 - y0, x1 - x0), L = Math.hypot(x1 - x0, y2 - y0), k = Math.min(14, L / 3), ic = [x0 + k * Math.cos(a), y0 + k * Math.sin(a)], dc = [x1 - k * Math.cos(a), y2 - k * Math.sin(a)];
    if (c.t === 'kutu') s = cizgi(`M ${x0} ${y0} H ${x1} V ${y2} H ${x0} Z`) + metin((x0 + x1) / 2, Math.min(y0, y2) - 14 < 34 ? Math.max(y0, y2) + 42 : Math.min(y0, y2) - 14, yazi);
    else {
      s = cizgi(`M ${y1(c.t === 'olcu' ? ic[0] : x0)} ${y1(c.t === 'olcu' ? ic[1] : y0)} L ${y1(dc[0])} ${y1(dc[1])}`) + okBasi(x1, y2, a, r) + (c.t === 'olcu' ? okBasi(x0, y0, a + Math.PI, r) : '');
      if (c.t === 'olcu') { let d = a * 180 / Math.PI; if (d > 90.01) d -= 180; if (d < -89.99) d += 180; const dr = d * Math.PI / 180, mx = (x0 + x1) / 2 + 16 * Math.sin(dr), my = (y0 + y2) / 2 - 16 * Math.cos(dr); s += metin(mx, my, yazi || (secili ? '?' : ''), d); }
      else s += metin(x0, y0 + (y2 < y0 ? 42 : -16), yazi, 0, x0 > 700 ? 'end' : x0 < 300 ? 'start' : 'middle');
    }
  }
  const tut = secili && c.a ? [c.a, c.b].filter(Boolean).map((p, j) => `<circle class="fnTut" data-fn-uc="${j ? 'b' : 'a'}" cx="${p[0]}" cy="${p[1]}" r="20" fill="#fff" fill-opacity=".35" stroke="#1768c4" stroke-width="4"/>`).join('') : '';
  return `<g data-fn-i="${i}">${s}${tut}</g>`;
}
// Fotoğraf ve üstündeki işaretler tek SVG'de
export function fotoSvg(f, { secili = -1, ek = '' } = {}) {
  const H = boyu(f);
  return `<svg class="fnSvg" viewBox="0 0 1000 ${H}" role="img" aria-label="${kac(f.ad || FN_YER[f.yer] || 'Ölçü fotoğrafı')}"><image href="${f.v}" width="1000" height="${H}" preserveAspectRatio="none"/>${f.ciz.map((c, i) => isaretSvg(c, i, i === secili)).join('')}${ek}</svg>`;
}
// Dokunulan yere en yakın işaret (yakınlık sınırı içinde); yoksa -1
export function isaretBul(f, [x, y], sinir = 34) {
  let en = sinir, bul = -1;
  const parca = (x0, y0, x1, y2) => { const dx = x1 - x0, dy = y2 - y0, L = dx * dx + dy * dy, t = L ? Math.max(0, Math.min(1, ((x - x0) * dx + (y - y0) * dy) / L)) : 0; return Math.hypot(x - x0 - t * dx, y - y0 - t * dy); };
  f.ciz.forEach((c, i) => {
    let d = 1e9;
    if (c.t === 'kalem') for (let j = 0; j + 3 < c.n.length; j += 2) d = Math.min(d, parca(c.n[j], c.n[j + 1], c.n[j + 2], c.n[j + 3]));
    else if (c.t === 'not') { const L = Math.max(40, cizimYazi(c).length * 19), s = c.a[0] > 620 ? -1 : 1; d = parca(c.a[0], c.a[1], c.a[0] + s * L, c.a[1]); }
    else if (c.t === 'kutu') { const [a, b] = [c.a, c.b]; d = Math.min(parca(a[0], a[1], b[0], a[1]), parca(b[0], a[1], b[0], b[1]), parca(b[0], b[1], a[0], b[1]), parca(a[0], b[1], a[0], a[1])); }
    else d = parca(...c.a, ...c.b);
    if (d <= en) { en = d; bul = i; }
  });
  return bul;
}
export const tasi = (c, dx, dy) => c.t === 'kalem' ? { ...c, n: c.n.map((v, i) => sy(v + (i % 2 ? dy : dx))) } : { ...c, a: [sy(c.a[0] + dx), sy(c.a[1] + dy)], ...(c.b ? { b: [sy(c.b[0] + dx), sy(c.b[1] + dy)] } : {}) };

// Geri alma geçmişi hafif kalsın: fotoğraf verisi geçmiş kayıtlarına bir kez yazılır, kayıtta yerine kısa bir im durur
const havuz = new Map(), im = new Map();
export const hafiflet = (k, v) => { if (typeof v !== 'string' || v.length < 2000 || !v.startsWith('data:image/')) return v; let a = im.get(v); if (!a) { a = '§resim:' + (im.size + 1); im.set(v, a); havuz.set(a, v); } return a; };
export const geriKoy = (k, v) => typeof v === 'string' && v.startsWith('§resim:') ? havuz.get(v) ?? v : v;

// "Ölçü fotoğrafları" sayfası (ekran ve yazdırma)
export function fotoSayfa(p) {
  const l = fotolarTemiz(p.fotolar), g = t => t ? new Date(t + 'T12:00:00').toLocaleDateString('tr-TR') : '';
  const kart = (f, i) => { const y = fotoYazilari(f); return `<figure class="fnKart"><button type="button" class="fnAc" data-fn-ac="${kac(f.id)}" aria-label="${i + 1}. fotoğrafı aç ve üstüne yaz">${fotoSvg(f)}</button><figcaption><b>${i + 1}. ${kac(FN_YER[f.yer])}${f.ad ? ' · ' + kac(f.ad) : ''}</b><span>${g(f.gun)}</span></figcaption>${y.length ? `<p class="aciklama">${y.map(kac).join(' · ')}</p>` : ''}<div class="fnIs yazdirma"><button type="button" data-fn-ac="${kac(f.id)}">Üstüne yaz</button><button type="button" data-fn-indir="${kac(f.id)}">Resim olarak kaydet</button></div></figure>`; };
  return `<section class="sayfa fnSayfa"><header><h1>${kac(p.ad || 'Proje')}</h1><span>Ölçü fotoğrafları</span><span>${new Date().toLocaleDateString('tr-TR')}</span></header>
    <p class="aciklama yazdirma">Müşterinin evinde duvarı, prizi, tesisatı çekin; üstüne parmakla ölçü, ok ve not yazın. Fotoğraflar projeyle saklanır (en çok ${FOTO_SINIR}); müşteriye ve montajcıya giden linklere girmez.</p>
    ${l.length < FOTO_SINIR ? `<p class="yazdirma fnEkle"><label class="dugme ana">Fotoğraf çek<input type="file" accept="image/*" capture="environment" data-fn-ekle="1" hidden></label> <label class="dugme">Galeriden seç<input type="file" accept="image/*" data-fn-ekle="1" hidden></label></p>` : '<p class="aciklama yazdirma">Fotoğraf sınırı doldu; yenisini eklemek için birini silin.</p>'}
    ${l.length ? `<div class="fnIzgara">${birimMetin(l.map(kart).join(''))}</div>` : '<p class="aciklama">Bu projede ölçü fotoğrafı yok.</p>'}</section>`;
}
