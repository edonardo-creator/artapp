// Karekod (QR) üreticisi: ISO/IEC 18004, sürüm 1–40, hata düzeltme L ya da M. Dış kütüphane ve internet gerektirmez.
// İçerik bölümlere ayrılır: yazı (bayt kipi) ve yalnız rakam (sayı kipi; bir rakam yaklaşık 3,3 bit tutar).
// Kullanım: karekod(['https://…#', { rakam: '0123…' }], { duzey: 'M', enCok: 12 }) → { n, kare: [satır][sütun] (true: siyah), surum, duzey, maske } ya da sığmazsa null

// Blok başına hata düzeltme baytı ve blok sayısı, sürüm 1…40
const EC = {
  L: [[7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26, 28, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30],
    [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12, 12, 12, 13, 14, 15, 16, 17, 18, 19, 19, 20, 21, 22, 24, 25], 1],
  M: [[10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24, 28, 28, 26, 26, 26, 26, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28, 28],
    [1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10, 10, 11, 13, 14, 16, 17, 17, 18, 20, 21, 23, 25, 26, 28, 29, 31, 33, 35, 37, 38, 40, 43, 45, 47, 49], 0],
};
// Sürümün veri ve hata düzeltme için kullanılabilir modül (bit) sayısı
function hamBit(s) {
  let n = (16 * s + 128) * s + 64;
  if (s >= 2) { const h = Math.floor(s / 7) + 2; n -= (25 * h - 10) * h - 55; if (s >= 7) n -= 36; }
  return n;
}
export const veriBayti = (s, duzey) => Math.floor(hamBit(s) / 8) - EC[duzey][0][s - 1] * EC[duzey][1][s - 1];

// GF(256) ve Reed–Solomon
const carp = (a, b) => { let z = 0; for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; } return z; };
function rsBolen(derece) {
  const r = new Array(derece).fill(0); r[derece - 1] = 1;
  let kok = 1;
  for (let i = 0; i < derece; i++) { for (let j = 0; j < derece; j++) { r[j] = carp(r[j], kok); if (j + 1 < derece) r[j] ^= r[j + 1]; } kok = carp(kok, 2); }
  return r;
}
export function rsKalan(veri, derece) {
  const b = rsBolen(derece), r = new Array(derece).fill(0);
  for (const v of veri) { const f = v ^ r.shift(); r.push(0); for (let i = 0; i < derece; i++) r[i] ^= carp(b[i], f); }
  return r;
}

const bolumler = l => l.map(b => typeof b === 'string' ? { bayt: [...new TextEncoder().encode(b)] } : b);
const sayacBit = (rakam, s) => rakam ? (s <= 9 ? 10 : s <= 26 ? 12 : 14) : (s <= 9 ? 8 : 16);
const uzunluk = (l, s) => l.reduce((t, b) => t + 4 + sayacBit(b.rakam != null, s) + (b.rakam != null ? Math.floor(b.rakam.length / 3) * 10 + [0, 4, 7][b.rakam.length % 3] : b.bayt.length * 8), 0);

// Bölümler → veri baytları (doldurma dahil)
export function veriKodla(liste, s, duzey) {
  const bit = [], ekle = (v, n) => { for (let i = n - 1; i >= 0; i--) bit.push((v >>> i) & 1); }, sig = veriBayti(s, duzey) * 8;
  for (const b of bolumler(liste)) {
    if (b.rakam != null) {
      ekle(1, 4); ekle(b.rakam.length, sayacBit(true, s));
      for (let i = 0; i < b.rakam.length; i += 3) { const p = b.rakam.slice(i, i + 3); ekle(Number(p), p.length * 3 + 1); }
    } else { ekle(4, 4); ekle(b.bayt.length, sayacBit(false, s)); for (const v of b.bayt) ekle(v, 8); }
  }
  ekle(0, Math.min(4, sig - bit.length)); ekle(0, (8 - bit.length % 8) % 8);
  const out = [];
  for (let i = 0; i < bit.length; i += 8) out.push(bit.slice(i, i + 8).reduce((t, v) => t * 2 + v, 0));
  for (let d = 0xec; out.length < sig / 8; d ^= 0xec ^ 0x11) out.push(d);
  return out;
}
// Veriyi bloklara böler, her bloğa hata düzeltme ekler, sırayla birbirine geçirir
function blokla(veri, s, duzey) {
  const ec = EC[duzey][0][s - 1], blok = EC[duzey][1][s - 1], ham = Math.floor(hamBit(s) / 8), kisaSay = blok - ham % blok, kisa = Math.floor(ham / blok), l = [];
  for (let i = 0, k = 0; i < blok; i++) {
    const d = veri.slice(k, k + kisa - ec + (i < kisaSay ? 0 : 1)); k += d.length;
    const e = rsKalan(d, ec);
    if (i < kisaSay) d.push(null); // kısa blokta boş göz
    l.push([...d, ...e]);
  }
  const out = [];
  for (let i = 0; i < l[0].length; i++) for (const b of l) if (b[i] != null) out.push(b[i]);
  return out;
}

export const MASKE = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, x => x % 3 === 0, (x, y) => (x + y) % 3 === 0, (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => x * y % 2 + x * y % 3 === 0, (x, y) => (x * y % 2 + x * y % 3) % 2 === 0, (x, y) => ((x + y) % 2 + x * y % 3) % 2 === 0];
export function hizaYerleri(s) {
  if (s === 1) return [];
  const n = Math.floor(s / 7) + 2, adim = s === 32 ? 26 : Math.ceil((s * 4 + 4) / (n * 2 - 2)) * 2, r = [6];
  for (let p = s * 4 + 10; r.length < n; p -= adim) r.splice(1, 0, p);
  return r;
}

// Sabit desenler: { kare, sabit } (sabit: veri konmayan modüller)
export function iskelet(s) {
  const n = s * 4 + 17, kare = Array.from({ length: n }, () => new Array(n).fill(false)), sabit = Array.from({ length: n }, () => new Array(n).fill(false));
  const koy = (x, y, v) => { kare[y][x] = v; sabit[y][x] = true; };
  for (let i = 0; i < n; i++) { koy(6, i, i % 2 === 0); koy(i, 6, i % 2 === 0); }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
    const x = cx + dx, y = cy + dy, u = Math.max(Math.abs(dx), Math.abs(dy));
    if (x >= 0 && x < n && y >= 0 && y < n) koy(x, y, u !== 2 && u !== 4);
  }
  const h = hizaYerleri(s), son = h.length - 1;
  h.forEach((cx, i) => h.forEach((cy, j) => {
    if ((i === 0 && j === 0) || (i === 0 && j === son) || (i === son && j === 0)) return;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) koy(cx + dx, cy + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }));
  bicimYaz(kare, s, 'M', 0, sabit);
  if (s >= 7) {
    let r = s; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const b = s << 12 | r;
    for (let i = 0; i < 18; i++) { const v = ((b >>> i) & 1) !== 0, a = n - 11 + i % 3, c = Math.floor(i / 3); koy(a, c, v); koy(c, a, v); }
  }
  return { n, kare, sabit };
}
function bicimYaz(kare, s, duzey, maske, sabit = null) {
  const n = kare.length, veri = EC[duzey][2] << 3 | maske;
  let r = veri; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  const b = (veri << 10 | r) ^ 0x5412, v = i => ((b >>> i) & 1) !== 0, koy = (x, y, d) => { kare[y][x] = d; if (sabit) sabit[y][x] = true; };
  for (let i = 0; i <= 5; i++) koy(8, i, v(i));
  koy(8, 7, v(6)); koy(8, 8, v(7)); koy(7, 8, v(8));
  for (let i = 9; i < 15; i++) koy(14 - i, 8, v(i));
  for (let i = 0; i < 8; i++) koy(n - 1 - i, 8, v(i));
  for (let i = 8; i < 15; i++) koy(8, n - 15 + i, v(i));
  koy(8, n - 8, true);
}
// Veri modüllerinin sırası (sağ alttan, iki sütunluk zikzak)
export function veriYolu(n, sabit) {
  const yol = [];
  for (let sag = n - 1; sag >= 1; sag -= 2) {
    if (sag === 6) sag = 5;
    for (let d = 0; d < n; d++) for (let j = 0; j < 2; j++) { const x = sag - j, y = ((sag + 1) & 2) === 0 ? n - 1 - d : d; if (!sabit[y][x]) yol.push([x, y]); }
  }
  return yol;
}
// Okunabilirlik cezası (standarttaki dört kural): en düşük cezalı maske seçilir. k: satır satır 0 ve 1 (düz dizi); bir sayfada yüzlerce
// etiket olduğu için iki yön tek geçişte, son 11 kare bit olarak tutularak sayılır
function ceza(k, n) {
  let c = 0, siyah = 0;
  for (let i = 0; i < n; i++) {
    let sArd = 0, sRenk = -1, sDizi = 0, dArd = 0, dRenk = -1, dDizi = 0;
    for (let j = 0, a = i * n, b = i; j < n; j++, a++, b += n) {
      const u = k[a], v = k[b];
      if (u === sRenk) { if (++sArd === 5) c += 3; else if (sArd > 5) c++; } else { sRenk = u; sArd = 1; }
      if (v === dRenk) { if (++dArd === 5) c += 3; else if (dArd > 5) c++; } else { dRenk = v; dArd = 1; }
      sDizi = (sDizi << 1 | u) & 0x7ff; dDizi = (dDizi << 1 | v) & 0x7ff;
      if (j >= 10) { if (sDizi === 0b10111010000 || sDizi === 0b00001011101) c += 40; if (dDizi === 0b10111010000 || dDizi === 0b00001011101) c += 40; }
      if (u) siyah++;
      if (j < n - 1 && i < n - 1 && u === k[a + 1] && u === k[a + n] && u === k[a + n + 1]) c += 3;
    }
  }
  return c + Math.floor(Math.abs(siyah * 20 - n * n * 10) / (n * n)) * 10;
}

export function karekod(liste, { duzey = 'M', enCok = 40, maske = -1 } = {}) {
  const l = bolumler(liste);
  let s = 1;
  while (s <= enCok && uzunluk(l, s) > veriBayti(s, duzey) * 8) s++;
  if (s > enCok) return null;
  const { n, kare, sabit } = iskelet(s), bayt = blokla(veriKodla(liste, s, duzey), s, duzey);
  veriYolu(n, sabit).forEach(([x, y], i) => { kare[y][x] = i < bayt.length * 8 && ((bayt[i >> 3] >>> (7 - (i & 7))) & 1) !== 0; });
  let en = null;
  const duz = new Uint8Array(n * n);
  for (const m of maske >= 0 ? [maske] : [0, 1, 2, 3, 4, 5, 6, 7]) {
    const M = MASKE[m], k = kare.map((satir, y) => { const t = sabit[y]; return satir.map((v, x) => t[x] ? v : v !== M(x, y)); });
    bicimYaz(k, s, duzey, m);
    for (let y = 0, a = 0; y < n; y++) for (let x = 0; x < n; x++) duz[a++] = k[y][x] ? 1 : 0;
    const c = ceza(duz, n);
    if (!en || c < en.c) en = { c, k, m };
  }
  return { n, kare: en.k, surum: s, duzey, maske: en.m };
}

// Kareleri tek SVG yoluna çevirir: satırdaki bitişik siyahlar tek dikdörtgendir. x, y: sol üst köşe, b: bir karenin ölçüsü
export function karekodYolu(k, x = 0, y = 0, b = 1) {
  const f = v => Number(v.toFixed(4)), X = Array.from({ length: k.n }, (_, i) => f(x + i * b)), W = Array.from({ length: k.n + 1 }, (_, w) => f(w * b)), B = f(b);
  let d = '';
  k.kare.forEach((satir, j) => { const Y = f(y + j * b); for (let i = 0; i < k.n; i++) if (satir[i]) { let w = 1; while (satir[i + w]) w++; d += `M${X[i]} ${Y}h${W[w]}v${B}h${-W[w]}z`; i += w; } });
  return d;
}
