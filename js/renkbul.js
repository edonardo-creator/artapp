// Fotoğraftan renk bulma: dokunulan yerin rengi okunur, katalogdaki renkler göze göre yakınlığa (CIEDE2000) dizilir.
// Fotoğraf cihazdan çıkmaz. Işık rengi değiştirdiği için sonuç öneridir; beyaz bir yere dokunularak ışığın sarılığı ya da maviliği alınır.

const dogrusal = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }, geri = v => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055), yuv = v => Math.min(255, Math.max(0, Math.round(v)));
export const hexRgb = h => { const n = parseInt(String(h).replace('#', ''), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
export const rgbHex = c => '#' + c.map(v => yuv(v).toString(16).padStart(2, '0')).join('');

// sRGB → CIE Lab (D65)
export function lab(c) {
  const [r, g, b] = c.map(dogrusal), f = t => t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116;
  const x = f((0.4124564 * r + 0.3575761 * g + 0.1804375 * b) / 0.95047), y = f(0.2126729 * r + 0.7151522 * g + 0.072175 * b), z = f((0.0193339 * r + 0.119192 * g + 0.9503041 * b) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
// İki Lab renginin gözle algılanan farkı (CIEDE2000). 1: güç fark edilir, 5: yan yana görülür, 10: başka renk
export function renkFarki([L1, a1, b1], [L2, a2, b2]) {
  const D = Math.PI / 180, C7 = c => Math.sqrt(c ** 7 / (c ** 7 + 25 ** 7)), Co = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2, G = 0.5 * (1 - C7(Co)), A1 = a1 * (1 + G), A2 = a2 * (1 + G), c1 = Math.hypot(A1, b1), c2 = Math.hypot(A2, b2);
  const aci = (b, a) => a || b ? (Math.atan2(b, a) / D + 360) % 360 : 0, h1 = aci(b1, A1), h2 = aci(b2, A2), dL = L2 - L1, dC = c2 - c1; let dh = c1 * c2 ? h2 - h1 : 0; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dH = 2 * Math.sqrt(c1 * c2) * Math.sin(dh / 2 * D), L = (L1 + L2) / 2, C = (c1 + c2) / 2, h = !(c1 * c2) ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const T = 1 - 0.17 * Math.cos((h - 30) * D) + 0.24 * Math.cos(2 * h * D) + 0.32 * Math.cos((3 * h + 6) * D) - 0.2 * Math.cos((4 * h - 63) * D), SL = 1 + 0.015 * (L - 50) ** 2 / Math.sqrt(20 + (L - 50) ** 2), SC = 1 + 0.045 * C, SH = 1 + 0.015 * C * T, RT = -2 * C7(C) * Math.sin(60 * Math.exp(-(((h - 275) / 25) ** 2)) * D);
  return Math.sqrt((dL / SL) ** 2 + (dC / SC) ** 2 + (dH / SH) ** 2 + RT * dC / SC * dH / SH);
}
export const yakinlik = f => f < 2.5 ? 'çok yakın' : f < 5 ? 'yakın' : f < 10 ? 'andırıyor' : 'uzak';

// Dokunulan yerin çevresinin rengi: parlama ve gölge noktaları (en açık ve en koyu beşte bir) atılıp ortalaması alınır
export function ornekRenk(veri, W, H, x, y, r = 6) {
  const l = []; for (let j = Math.max(0, y - r); j <= Math.min(H - 1, y + r); j++) for (let i = Math.max(0, x - r); i <= Math.min(W - 1, x + r); i++) if ((i - x) ** 2 + (j - y) ** 2 <= r * r) { const k = (j * W + i) * 4; l.push([veri[k], veri[k + 1], veri[k + 2]]); }
  if (!l.length) return null; const p = c => 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]; l.sort((a, b) => p(a) - p(b)); const n = Math.floor(l.length / 5), s = l.slice(n, l.length - n || undefined);
  return [0, 1, 2].map(i => geri(s.reduce((t, c) => t + dogrusal(c[i]), 0) / s.length));
}
// Beyaz diye gösterilen yerin renginden ışık düzeltmesi. Beyaz çok karanlıksa ya da renkliyse (yanlış yere dokunulduysa) null
export function isikDuzeltme(beyaz) {
  const [, a, b] = lab(beyaz), l = beyaz.map(dogrusal), en = Math.max(...l); if (en < 0.12 || Math.hypot(a, b) > 38 || Math.min(...l) < 0.02) return null;
  const hedef = Math.max(0.8, en); return l.map(v => hedef / v);
}
export const isikUygula = (c, k) => k ? c.map((v, i) => Math.min(255, geri(Math.min(1, dogrusal(v) * k[i])))) : c;

// adaylar: [{ renk: '#hex', … }]. Dönen: { ...aday, fark } yakından uzağa; aynı renk bir kez
const labOnbellek = new Map(); const labHex = h => { let v = labOnbellek.get(h); if (!v) labOnbellek.set(h, v = lab(hexRgb(h))); return v; };
export function yakinRenkler(c, adaylar, n = 24) {
  const L = lab(c), g = new Set(); return adaylar.filter(a => /^#[0-9a-f]{6}$/i.test(a.renk) && !g.has(a.renk) && g.add(a.renk)).map(a => ({ ...a, fark: renkFarki(L, labHex(a.renk)) })).sort((a, b) => a.fark - b.fark).slice(0, n);
}
