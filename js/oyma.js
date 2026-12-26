// Kapağa ya da panele yazı ve şekil oyma: çizgiler ön yüzden V bıçağıyla açılır.
// Çizgiler modülde saklanır (m.oyma.hat), böylece her bilgisayarda ve CNC dosyasında aynı kalır; yazı tipi ya da resim yeniden aranmaz.
// Birim: çizginin tamamı 1000 yüksekliğe ölçeklenmiş tam sayılar; x sağa, y yukarı. Bu dosya başka dosyaya bağlı değildir.
//
// m.oyma: { tur: 'yazi' | 'sekil' | 'resim' | 'elle', yazi, font, sekil, hat: [{ a: 1 açık çizgi | 0 kapalı, n: [x, y, x, y, …] }], boy (mm), x, y (mm, kapağın ortasından), don: 0 | 90, der (mm), hedef: '' bütün kapaklar | sıra no }

export const OYMA_DER = [1, 5], KENAR_PAY = 25, EN_COK_NOKTA = 2600;
const yay = (cx, cy, rx, ry, a, b, n = Math.max(4, Math.ceil(Math.abs(b - a) / 15))) => Array.from({ length: n + 1 }, (_, i) => { const t = (a + (b - a) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(t), cy + ry * Math.sin(t)]; });
// "x,y x,y @cx,cy,rx,ry,başlangıç,bitiş|ikinci çizgi" → çizgiler
const coz = s => s.split('|').map(c => c.trim().split(/\s+/).flatMap(p => p[0] === '@' ? yay(...p.slice(1).split(',').map(Number)) : [p.split(',').map(Number)]));

// ---- Tek çizgili harfler (büyük harf 10 birim) ----
const HARF = {
  A: [7, '0,0 3.5,10 7,0|1.2,3.5 5.8,3.5'], B: [6.6, '0,0 0,10 3.5,10 @3.5,7.6,2.5,2.4,90,-90 0,5.2|3.5,5.2 @3.5,2.6,3,2.6,90,-90 0,0'], C: [7, '@4,5,4,5,45,315'], D: [7, '0,0 0,10 3,10 @3,5,4,5,90,-90 0,0'],
  E: [6, '6,10 0,10 0,0 6,0|0,5.2 5,5.2'], F: [6, '6,10 0,10 0,0|0,5.2 5,5.2'], G: [7.4, '@4,5,4,5,45,325 7.4,2.2 7.4,4.7 4.6,4.7'], H: [7, '0,0 0,10|7,0 7,10|0,5.2 7,5.2'], I: [0, '0,0 0,10'], J: [5, '5,10 5,3 @2.5,3,2.5,3,0,-170'],
  K: [6.8, '0,0 0,10|6.5,10 0,4|2.4,6.2 6.8,0'], L: [5.5, '0,10 0,0 5.5,0'], M: [8.4, '0,0 0,10 4.2,3 8.4,10 8.4,0'], N: [7, '0,0 0,10 7,0 7,10'], O: [8.4, '@4.2,5,4.2,5,90,450'], P: [6.5, '0,0 0,10 3.5,10 @3.5,7.2,3,2.8,90,-90 0,4.4'],
  Q: [8.4, '@4.2,5,4.2,5,90,450|5.2,2.4 8.4,-0.6'], R: [6.8, '0,0 0,10 3.5,10 @3.5,7.2,3,2.8,90,-90 0,4.4|3.3,4.4 6.8,0'], S: [6.6, '@3.3,7.4,2.9,2.6,30,270 @3.3,2.4,3.3,2.4,90,-150'], T: [7, '0,10 7,10|3.5,10 3.5,0'], U: [7, '0,10 0,3.5 @3.5,3.5,3.5,3.5,180,360 7,10'],
  V: [7, '0,10 3.5,0 7,10'], W: [9.6, '0,10 2.4,0 4.8,8 7.2,0 9.6,10'], X: [6.8, '0,10 6.8,0|0,0 6.8,10'], Y: [7, '0,10 3.5,5 7,10|3.5,5 3.5,0'], Z: [6.5, '0,10 6.5,10 0,0 6.5,0'],
  0: [6.4, '@3.2,5,3.2,5,90,450'], 1: [2.4, '0,8 2.4,10 2.4,0'], 2: [6.2, '@3,7.1,2.9,2.9,165,-35 0,0 6.2,0'], 3: [6, '@2.8,7.5,2.7,2.5,150,-90 @2.8,2.5,3.1,2.5,90,-150'], 4: [6.6, '4.6,0 4.6,10 0,3 6.6,3'], 5: [6.2, '5.6,10 1,10 0.6,5.4 @3,3.3,3.2,3.3,135,-140'],
  6: [6.4, '4.8,10 0.75,5|@3.2,3.2,3.2,3.2,150,510'], 7: [6, '0,10 6,10 2,0'], 8: [6, '@3,7.6,2.6,2.4,270,630|@3,2.6,3,2.6,90,450'], 9: [6.4, '1.6,0 5.65,5|@3.2,6.8,3.2,3.2,-30,330'],
  '-': [4, '0,5 4,5'], '.': [0.8, '@0.4,0.4,0.4,0.4,0,360'], '!': [0.8, '0.4,10 0.4,3|@0.4,0.4,0.4,0.4,0,360'], "'": [0, '0,10 0,7.6'], '&': [7, '7,0 1.6,7.2 @3,8.2,1.7,1.8,215,-35 @2.6,2.5,2.6,2.5,120,300 7,4.5'], '+': [6, '0,5 6,5|3,2 3,8'], '/': [5, '0,0 5,10'], '?': [5.4, '@2.7,7.3,2.7,2.7,165,-60 2.7,3.8 2.7,2.8|@2.7,0.4,0.4,0.4,0,360'],
};
const NOKTA = x => `|@${x},12.2,0.5,0.5,0,360`, KUYRUK = x => `|${x},0 ${x},-1 @${x - 0.4},-1.9,1.1,0.9,70,-160`;
HARF['İ'] = [1, HARF.I[1].replaceAll('0,', '0.5,') + NOKTA(0.5)]; HARF['Ö'] = [8.4, HARF.O[1] + NOKTA(2.6) + NOKTA(5.8)]; HARF['Ü'] = [7, HARF.U[1] + NOKTA(1.9) + NOKTA(5.1)];
HARF['Ç'] = [7, HARF.C[1] + KUYRUK(4)]; HARF['Ş'] = [6.6, HARF.S[1] + KUYRUK(3.3)]; HARF['Ğ'] = [7.4, HARF.G[1] + '|@4,13.2,1.8,1.6,190,350'];
for (const [a, b] of [['Â', 'A'], ['Î', 'I'], ['Û', 'U']]) HARF[a] = HARF[b];
// Yazının çizgileri: [{ acik, n: [[x, y], …] }] (büyük harf 10 birim). Bilinmeyen im boşluk bırakır
export function yaziCizgileri(yazi) {
  const l = []; let x = 0;
  for (const h of String(yazi || '').toLocaleUpperCase('tr').trim()) {
    const g = HARF[h]; if (!g) { x += 4.5; continue; }
    for (const c of coz(g[1])) { const a = c[0], b = c.at(-1), kapali = c.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6; l.push({ acik: !kapali, n: (kapali ? c.slice(0, -1) : c).map(p => [p[0] + x, p[1]]) }); }
    x += g[0] + 2.8;
  }
  return l;
}

// ---- Hazır şekiller ----
const tur = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * Math.PI)), kapali = (...l) => l.map(n => ({ acik: false, n })), acik = s => coz(s).map(n => ({ acik: true, n }));
const daire = (x, y, r, ry = r) => tur(28, t => [x + r * Math.cos(t), y + ry * Math.sin(t)]);
// Dairelerin birleşiminin dış çizgisi: ortadaki noktadan ışınla (bulut gibi yıldızsı biçimlerde yeter)
const birlesim = (cx, cy, dl, alt = -1e9) => tur(120, t => { const dx = Math.cos(t), dy = Math.sin(t); let u = 0; for (const [x, y, r] of dl) { const b = (x - cx) * dx + (y - cy) * dy, c = (x - cx) ** 2 + (y - cy) ** 2 - r * r, D = b * b - c; if (D > 0) u = Math.max(u, b + Math.sqrt(D)); } if (dy < -1e-6) u = Math.min(u, (alt - cy) / dy); return [cx + dx * u, cy + dy * u]; });
export const SEKIL = {
  kalp: ['Kalp', () => kapali(tur(64, t => [16 * Math.sin(t) ** 3, 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)]))],
  yildiz: ['Yıldız', () => kapali(Array.from({ length: 10 }, (_, i) => { const r = i % 2 ? 4 : 10, t = (90 + i * 36) * Math.PI / 180; return [r * Math.cos(t), r * Math.sin(t)]; }))],
  ay: ['Ay', () => kapali([...yay(0, 0, 10, 10, 50, 310, 40), ...yay(4.2, 0, 7.95, 7.95, 285, 75, 30)])],
  bulut: ['Bulut', () => kapali(birlesim(0, 1, [[0, 3, 6], [-7, 0, 4.5], [7, 0, 5], [0, -1, 5]], -3))],
  tac: ['Taç', () => [...kapali([[-10, 0], [-12, 11], [-5.5, 5.5], [0, 13], [5.5, 5.5], [12, 11], [10, 0]], daire(-12, 12.6, 1.3), daire(0, 14.6, 1.3), daire(12, 12.6, 1.3)), ...acik('-10,-3 10,-3')]],
  cicek: ['Çiçek', () => kapali(tur(120, t => { const r = 7 + 3 * Math.cos(6 * t); return [r * Math.cos(t), r * Math.sin(t)]; }), daire(0, 0, 2.6))],
  kelebek: ['Kelebek', () => [...kapali([...yay(4.6, 4.4, 4.6, 4.2, 215, -60, 26), ...yay(3.9, -3.6, 3.6, 3.8, 60, -160, 24)], [...yay(-4.6, 4.4, 4.6, 4.2, -35, 240, 26), ...yay(-3.9, -3.6, 3.6, 3.8, 120, 340, 24)]), ...acik('0,-6 0,6|0,6 @2.6,7.6,2.4,3,200,100|0,6 @-2.6,7.6,2.4,3,-20,80')]],
  pati: ['Pati', () => kapali([...yay(0, -3, 6, 5, 200, 340, 16), ...yay(3.4, 0, 3, 3, 0, 80, 8), ...yay(0, 1.6, 2.6, 2.4, 20, 160, 8), ...yay(-3.4, 0, 3, 3, 100, 180, 8)], daire(-7.4, 4.4, 1.9, 2.6), daire(-2.8, 8.2, 2, 2.9), daire(2.8, 8.2, 2, 2.9), daire(7.4, 4.4, 1.9, 2.6))],
  kedi: ['Kedi', () => [...kapali([[-8, 10], ...yay(0, 0, 8.4, 7.4, 140, 400, 44).map(p => p), [8, 10], [3.6, 7], [-3.6, 7]], daire(-3.2, 1, 0.9), daire(3.2, 1, 0.9), [[-1, -1.4], [1, -1.4], [0, -2.6]]), ...acik('0,-2.6 @-1.5,-2.8,1.5,1.5,0,-150|0,-2.6 @1.5,-2.8,1.5,1.5,180,330|-5,-1.6 -11,-0.8|-5,-2.8 -11,-3.4|5,-1.6 11,-0.8|5,-2.8 11,-3.4')]],
  araba: ['Araba', () => kapali([[-13, 0], [-13, 4.5], [-8.5, 5.4], [-5.4, 9.6], [4, 9.6], [8, 5.4], [13, 4.4], [13, 0], ...yay(8, 0, 2.7, 2.7, 0, 180, 10), ...yay(-8, 0, 2.7, 2.7, 0, 180, 10)], daire(-8, 0, 1.9), daire(8, 0, 1.9), [[-6.4, 5.6], [-4.4, 8.3], [-0.7, 8.3], [-0.7, 5.6]], [[0.7, 5.6], [0.7, 8.3], [3.4, 8.3], [5.9, 5.6]])],
  gemi: ['Yelkenli', () => [...kapali([[-10, 2], [10, 2], [6.5, -3], [-6.5, -3]], [[-0.8, 4], [-0.8, 15], [-8, 4]], [[0.8, 4], [0.8, 12.5], [6.5, 4]]), ...acik('-12,-5 @-9,-5,3,1.4,180,360 @-3,-5,3,1.4,180,360 @3,-5,3,1.4,180,360 @9,-5,3,1.4,180,360')]],
  yaprak: ['Yaprak', () => [...kapali([...yay(-6, 0, 11, 11, -50, 50, 22).map(([x, y]) => [x - 1, y]), ...yay(6, 0, 11, 11, 130, 230, 22).map(([x, y]) => [x + 1, y])]), ...acik('0,-13 0,6|0,-4 3,-1|0,-4 -3,-1|0,0 3,3|0,0 -3,3')]],
};

// ---- Resimden çizgi: açıklık alanında eşik çizgisi (yürüyen kareler), sonra sadeleştirme ----
// al: W × H sayı dizisi (satır 0 üstte), esik: bu değerin altı "dolu" sayılır. Dönen: kapalı çokgenler (y yukarı, piksel)
export function izSur(al, W, H, esik) {
  const v = (i, j) => i < 0 || j < 0 || i >= W || j >= H ? 1e4 : al[j * W + i], bag = new Map(), ad = (i, j, d) => (j + 1) * (W + 2) * 2 + (i + 1) * 2 + d, nokta = new Map();
  const kes = (i, j, d) => { const k = ad(i, j, d); if (!nokta.has(k)) { const a = v(i, j), b = d ? v(i, j + 1) : v(i + 1, j), t = Math.min(0.95, Math.max(0.05, (esik - a) / (b - a || 1))); nokta.set(k, d ? [i, H - 1 - j - t] : [i + t, H - 1 - j]); } return k; };
  const ekle = (a, b) => { bag.set(a, b); };
  for (let j = -1; j < H; j++) for (let i = -1; i < W; i++) {
    const a = v(i, j) < esik, b = v(i + 1, j) < esik, c = v(i + 1, j + 1) < esik, d = v(i, j + 1) < esik, k = a * 8 + b * 4 + c * 2 + d * 1; if (!k || k === 15) continue;
    const u = () => kes(i, j, 0), r = () => kes(i + 1, j, 1), l = () => kes(i, j, 1), t = () => kes(i, j + 1, 0); // üst, sağ, sol, alt kenar
    switch (k) { case 1: ekle(l(), t()); break; case 2: ekle(t(), r()); break; case 3: ekle(l(), r()); break; case 4: ekle(r(), u()); break; case 5: ekle(l(), u()); ekle(r(), t()); break; case 6: ekle(t(), u()); break; case 7: ekle(l(), u()); break; case 8: ekle(u(), l()); break; case 9: ekle(u(), t()); break; case 10: ekle(u(), r()); ekle(t(), l()); break; case 11: ekle(u(), r()); break; case 12: ekle(r(), l()); break; case 13: ekle(r(), t()); break; case 14: ekle(t(), l()); break; }
  }
  const out = [];
  while (bag.size) { const bas = bag.keys().next().value, l = []; let k = bas; while (bag.has(k)) { l.push(nokta.get(k)); const s = bag.get(k); bag.delete(k); k = s; } if (l.length > 3) out.push(l); }
  return out;
}
// Douglas–Peucker: tol kadar sapmaya izin verir
export function sadelestir(n, tol, kapaliMi = false) {
  if (n.length < 3) return n;
  if (kapaliMi) { let u = 0, m = 0; n.forEach((p, i) => { const d = Math.hypot(p[0] - n[0][0], p[1] - n[0][1]); if (d > m) { m = d; u = i; } }); return u ? [...sadelestir(n.slice(0, u + 1), tol).slice(0, -1), ...sadelestir([...n.slice(u), n[0]], tol).slice(0, -1)] : n; }
  const tut = new Uint8Array(n.length); tut[0] = tut[n.length - 1] = 1; const y = [[0, n.length - 1]];
  while (y.length) { const [a, b] = y.pop(), p = n[a], q = n[b], dx = q[0] - p[0], dy = q[1] - p[1], L2 = dx * dx + dy * dy; let en = tol, k = -1; for (let i = a + 1; i < b; i++) { const t = L2 ? Math.max(0, Math.min(1, ((n[i][0] - p[0]) * dx + (n[i][1] - p[1]) * dy) / L2)) : 0, d = Math.hypot(n[i][0] - p[0] - t * dx, n[i][1] - p[1] - t * dy); if (d > en) { en = d; k = i; } } if (k > 0) { tut[k] = 1; y.push([a, k], [k, b]); } }
  return n.filter((_, i) => tut[i]);
}
const cevre = (n, kap) => n.reduce((t, p, i) => { const q = n[i + 1] || (kap ? n[0] : p); return t + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);

// Çizgileri saklanacak biçime getirir: sol alt köşe (0, 0), yükseklik 1000, tam sayı, sadeleştirilmiş; toz kadar parçalar atılır
export function oymaSakla(cizgiler, { tol = 1.5 } = {}) {
  const hep = cizgiler.flatMap(c => c.n); if (!hep.length) return [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of hep) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const s = 1000 / Math.max(y1 - y0, (x1 - x0) / 12, 1e-6), yap = t => cizgiler.map(c => { const n = sadelestir(c.n.map(([x, y]) => [(x - x0) * s, (y - y0) * s]), t, !c.acik); return { a: c.acik ? 1 : 0, u: cevre(n, !c.acik), n: n.flatMap(p => p.map(Math.round)) }; }).filter(c => c.n.length >= (c.a ? 4 : 6) && c.u > 25);
  let l = yap(tol); while (l.reduce((t, c) => t + c.n.length / 2, 0) > EN_COK_NOKTA && tol < 40) l = yap(tol *= 1.5);
  return l.map(({ a, n }) => ({ a, n }));
}
export const oymaKutusu = hat => { let w = 0, h = 0; for (const c of hat) for (let i = 0; i < c.n.length; i += 2) { w = Math.max(w, c.n[i]); h = Math.max(h, c.n[i + 1]); } return { w, h }; };
// Hazır kaynaklardan (yazı tek çizgi, şekil) saklanacak çizgiler
export const kaynakCizgileri = o => o.tur === 'sekil' ? oymaSakla((SEKIL[o.sekil] || SEKIL.kalp)[1]()) : oymaSakla(yaziCizgileri(o.yazi));

// w × h kapağa yerleştirilmiş çizgiler (mm, kapağın sol alt köşesinden). Kapağa sığmayan oyma küçültülür ve içeri alınır.
// Dönen: { hatlar: [{ acik, hat: [[x, y], …] }], en, boy (gerçek ölçü), kuculdu }
export function oymaYerlestir(o, w, h) {
  const k = oymaKutusu(o.hat || []), dik = Number(o.don) === 90, bw = dik ? k.h : k.w, bh = dik ? k.w : k.h, pay = Math.min(KENAR_PAY, w / 6, h / 6), iste = Math.max(5, Number(o.boy) || 100) / Math.max(1, k.h), s = Math.min(iste, (w - 2 * pay) / Math.max(1, bw), (h - 2 * pay) / Math.max(1, bh));
  const en = bw * s, boy = bh * s, sin = (v, m) => Math.min(m, Math.max(-m, v)), X = w / 2 + sin(Number(o.x) || 0, Math.max(0, (w - en) / 2 - pay)) - en / 2, Y = h / 2 + sin(Number(o.y) || 0, Math.max(0, (h - boy) / 2 - pay)) - boy / 2, yv = n => Math.round(n * 100) / 100;
  const hatlar = (o.hat || []).map(c => { const hat = []; for (let i = 0; i < c.n.length; i += 2) { const [a, b] = dik ? [k.h - c.n[i + 1], c.n[i]] : [c.n[i], c.n[i + 1]], p = [yv(X + a * s), yv(Y + b * s)], q = hat.at(-1); if (!q || Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.05) hat.push(p); } if (!c.a && hat.length > 1 && Math.hypot(hat[0][0] - hat.at(-1)[0], hat[0][1] - hat.at(-1)[1]) < 0.05) hat.pop(); return { acik: !!c.a, hat }; }).filter(c => c.hat.length > (c.acik ? 1 : 2));
  return { hatlar, en: Math.round(en), boy: Math.round(boy), kuculdu: s < iste - 1e-6 };
}

// Oyma açılabilecek parçalar: önden görünen, tek parça levha kapaklar; kapağı olmayan panellerde panelin kendisi. Soldan sağa, alttan yukarı
export function oymaParcalari(P) {
  const uygun = P.filter(q => q.mat === 'kapak' && !q.sus && !q.sekil && !q.bakis && !q.ozel?.dolgu?.startsWith('cam') && q.sz >= 12 && q.sz <= 40 && q.sx >= 120 && q.sy >= 100 && !/çerçeve|kapama|baza|süpürge|dolgu/i.test(q.ad));
  const kapak = uygun.filter(q => q.tur === 'kapak');
  return (kapak.length ? kapak : uygun).sort((a, b) => a.x - b.x || a.y - b.y);
}
export const oymaDerinligi = (o, K = 18) => Math.min(OYMA_DER[1], K / 2, Math.max(OYMA_DER[0], Number(o.der) || 2));
// Modülün oymasını parçalarına yazar: q.oyma = { hatlar, der }; 3B görünüş için q.kabartma tamamlanır
export function oymaKoy(m, P) {
  const o = m.oyma; if (!o?.hat?.length) return P;
  const l = oymaParcalari(P), sec = o.hedef === '' || o.hedef == null ? l : l.filter((_, i) => i === Math.min(l.length - 1, Number(o.hedef))); // kapak sayısı azaldıysa sondaki kapak
  for (const q of sec) { q.oyma = { hatlar: oymaYerlestir(o, q.sx, q.sy).hatlar, der: oymaDerinligi(o, q.sz) }; q.kabartma = { kod: '', ...q.kabartma, oyma: q.oyma }; }
  return P;
}
// Kapağın ön yüz işlemleri
export const oymaIslemleri = q => q.oyma ? q.oyma.hatlar.map(h => ({ t: 'oluk', hat: h.hat, acik: h.acik, der: q.oyma.der, ac: 'yazı ve şekil oyma' })) : [];
export function oymaUyarilari(o, l) {
  const u = [], q = (o.hedef === '' || o.hedef == null ? l : [l[Number(o.hedef)]]).filter(Boolean); if (!q.length) return ['Bu dolapta oyma açılacak düz kapak ya da panel yok.'];
  const y = q.map(p => oymaYerlestir(o, p.sx, p.sy)); if (y.some(a => a.kuculdu)) u.push(`Oyma kapağa sığsın diye ${Math.min(...y.map(a => Number(o.don) === 90 ? a.en : a.boy))} mm yüksekliğe küçültüldü.`);
  const kucuk = Math.min(...y.map(a => Math.min(a.en, a.boy))); if (kucuk < 25 * oymaDerinligi(o) / 2) u.push('Çizgiler derinliğe göre küçük: birbirine karışabilir. Oymayı büyütün ya da derinliği azaltın.');
  if (q.some(p => p.ozel && p.ozel.dolgu !== 'cizgi')) u.push('Bu kapak modelinde göbek de var: ön yüzde iki ayrı bıçak gerekir, ön yüz programı yazılmaz; çizimi DXF paketinde verilir.');
  return u;
}
