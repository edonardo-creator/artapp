// Kapak atölyesi: ustanın kendi çizdiği kapak modeli. Model ölçüsüz bir tariftir (çerçeve eni, üst biçimi, kayıt sayısı, dolgusu);
// aynı tarif her kapağın ölçüsüne göre yeniden kurulur. 3B çizim, kesim listesi, cam ölçüsü, DXF ve CNC programı buradaki aynı çizgileri kullanır.
// Koordinat: kapağa önden bakılır, (0, 0) sol alt köşe, x sağa, y yukarı, mm. Bu dosya başka dosyaya bağlı değildir.

export const UST_BICIM = { duz: 'Düz', kemer: 'Kemer', omuz: 'Omuzlu kemer', sivri: 'Sivri kemer' };
export const DOLGU = { cam: 'Cam (arkada yuvası)', gobek: 'Düz göbek (içeri oyulur)', kabarik: 'Kabarık göbek', cizgi: 'Yalnız çizgi (V kanal)' };
export const HAZIR_KAPAK = [
  { ad: 'Camlı, kemerli', cer: 70, ust: 'kemer', ah: 60, dikey: 0, yatay: 0, dolgu: 'cam' },
  { ad: 'Camlı, omuzlu kemer 2 × 3', cer: 70, ust: 'omuz', ah: 60, dikey: 1, yatay: 2, dolgu: 'cam' },
  { ad: 'Camlı, kayıtlı 2 × 3', cer: 65, ust: 'duz', dikey: 1, yatay: 2, dolgu: 'cam' },
  { ad: 'Çerçeveli, düz göbek', cer: 70, ust: 'duz', dolgu: 'gobek', der: 6 },
  { ad: 'Kemerli, kabarık göbek', cer: 75, ust: 'kemer', ah: 50, dolgu: 'kabarik', der: 7 },
  { ad: 'İnce çizgili', cer: 45, ust: 'duz', dolgu: 'cizgi', der: 3 },
];
const ara = (v, a, b, y) => { const n = Number(v); return Number.isFinite(n) && v !== '' && v !== null ? Math.min(b, Math.max(a, n)) : y; };
export function ozelTamamla(m = {}) {
  return { kod: /^oz[a-z0-9]+$/.test(m.kod) ? m.kod : 'oz0', ad: String(m.ad || 'Kendi modelim').slice(0, 60), cer: ara(m.cer, 35, 160, 70), ust: UST_BICIM[m.ust] ? m.ust : 'duz', ah: ara(m.ah, 15, 250, 60),
    dikey: Math.round(ara(m.dikey, 0, 5, 0)), yatay: Math.round(ara(m.yatay, 0, 8, 0)), kayit: ara(m.kayit, 12, 80, 22), dolgu: DOLGU[m.dolgu] ? m.dolgu : 'cam', der: ara(m.der, 1, 12, 6),
    yuva: ara(m.yuva, 5, 25, 8), yuvaDer: ara(m.yuvaDer, 4, 16, 10), camK: ara(m.camK, 3, 8, 4), kalinlik: ara(m.kalinlik, 0, 30, 0) };
}
export const yeniKod = (var_ = []) => { let k; do k = 'oz' + Math.random().toString(36).slice(2, 8); while (var_.includes(k)); return k; };

const sade = v => v.filter((p, i) => { const a = v[(i - 1 + v.length) % v.length], b = v[(i + 1) % v.length]; return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6; });
const yv = n => Math.round(n * 100) / 100;

// Modelin W × H ölçüsündeki kapağa kurulmuş hali. egim: { u0, u1 } üstü eğik kapakta soldaki ve sağdaki boy.
// Dönen: { hucre: [{ x0, x1, ust(x), hat }] (boşluk ya da göbek alanları, saat yönünün tersi), dis (dış hat), yuva: { hat, der } | null (cam yuvası, arkadan), cam: { x, y, w, h, u0, u1 } | null }
export function kapakDeseni(M, W, H, egim = null) {
  const egik = egim && Math.abs(egim.u1 - egim.u0) > 0.05, dUst = x => egik ? egim.u0 + (egim.u1 - egim.u0) * x / W : H, dis = [[0, 0], [W, 0], [W, yv(dUst(W))], [0, yv(dUst(0))]], bos = { hucre: [], dis, dUst, yuva: null, cam: null };
  const c = M.cer, x0 = c, x1 = W - c, y0 = c, ek = egik ? c * Math.hypot(1, (egim.u1 - egim.u0) / W) : c;
  if (x1 - x0 < 60 || Math.min(dUst(x0), dUst(x1)) - ek - y0 < 60) return bos; // dar kapak ya da alçak çekmece önü: düz kalır
  const iw = x1 - x0, tepe = Math.max(dUst(x0), dUst(x1)) - ek, tip = egik ? 'duz' : M.ust, ah = tip === 'duz' ? 0 : Math.min(M.ah, (tepe - y0) * 0.35, iw * (tip === 'omuz' ? 0.35 : 0.5)), om = tip === 'omuz' ? Math.min(45, iw * 0.15) : 0;
  const yay = (x, a, b) => { const g = b - a, R = (g * g / 4 + ah * ah) / (2 * ah), d = x - (a + b) / 2; return tepe - R + Math.sqrt(Math.max(0, R * R - d * d)); };
  const ust = x => egik ? dUst(x) - ek : tip === 'kemer' ? yay(x, x0, x1) : tip === 'omuz' ? (x <= x0 + om || x >= x1 - om ? tepe - ah : yay(x, x0 + om, x1 - om)) : tip === 'sivri' ? (t => tepe - ah * (0.35 * t * t + 0.65 * t))(Math.abs(2 * (x - x0) / iw - 1)) : tepe;
  const cw = (iw - M.dikey * M.kayit) / (M.dikey + 1), rh = (tepe - y0 - M.yatay * M.kayit) / (M.yatay + 1), hucre = [];
  if (cw < 25 || rh < 25) return bos;
  const kirik = [x0 + om, x1 - om, (x0 + x1) / 2];
  for (let i = 0; i <= M.dikey; i++) for (let j = 0; j <= M.yatay; j++) {
    const a = x0 + i * (cw + M.kayit), b = a + cw, y = y0 + j * (rh + M.kayit), t = y + rh, ustu = x => Math.min(t, ust(x));
    const n = Math.max(2, Math.ceil(cw / 8)), xs = [...Array.from({ length: n + 1 }, (_, k) => a + (b - a) * k / n), ...kirik.filter(x => x > a + 2 && x < b - 2)].sort((p, q) => p - q).filter((x, k, l) => (!k || x - l[k - 1] > 1.5) && ustu(x) > y + 12);
    if (xs.length < 2 || xs.at(-1) - xs[0] < 25 || Math.max(...xs.map(ustu)) - y < 25) continue; // eğimin altında kalan küçücük göz açılmaz
    const hat = sade([[xs[0], y], [xs.at(-1), y], ...xs.reverse().map(x => [x, ustu(x)])].map(p => p.map(yv)));
    hucre.push({ x0: hat[0][0], x1: hat[1][0], y0: yv(y), ust: ustu, hat, duz: hat.length === 4 && hat[2][1] === hat[3][1] });
  }
  if (!hucre.length || M.dolgu !== 'cam') return { ...bos, hucre };
  // Cam tek parçadır ve kayıtların arkasından geçer; yuva dikdörtgendir (üstü eğik kapakta yamuk): kemerin köşeleri camın önünde ince kalır, cam düz kesilir
  const s = M.yuva, u = x => egik ? dUst(x) - ek + s * Math.hypot(1, (egim.u1 - egim.u0) / W) : tepe + s, yh = [[x0 - s, y0 - s], [x1 + s, y0 - s], [x1 + s, u(x1 + s)], [x0 - s, u(x0 - s)]].map(p => p.map(yv)), pay = 1;
  return { ...bos, hucre, yuva: { hat: yh, der: M.yuvaDer }, cam: { x: x0 - s + pay, y: y0 - s + pay, w: iw + 2 * s - 2 * pay, u0: yv(yh[3][1] - y0 + s - 2 * pay), u1: yv(yh[2][1] - y0 + s - 2 * pay) } };
}

// Boşluklu kapağın kutulara bölünmüş hali (fotoğraf motoru ve basit görünüşler için): [[x, y, 0, sx, sy, K], …]
export function desenKutulari(D, W, K) {
  const xs = new Set([0, W]), out = [];
  for (const h of D.hucre) for (const [x] of h.hat) xs.add(x);
  if (Math.abs(D.dis[2][1] - D.dis[3][1]) > 0.05) for (let i = 1; i < 40; i++) xs.add(W * i / 40);
  const l = [...xs].sort((a, b) => a - b); let onceki = null;
  for (let i = 0; i < l.length - 1; i++) {
    if (l[i + 1] - l[i] < 0.05) continue;
    const m = (l[i] + l[i + 1]) / 2, b = D.hucre.filter(h => h.x0 < m && h.x1 > m).map(h => [h.y0, h.ust(m)]).sort((p, q) => p[0] - q[0]), dolu = []; let y = 0;
    for (const [p, q] of b) { if (p - y > 0.05) dolu.push([y, p]); y = q; }
    dolu.push([y, D.dUst(m)]);
    const an = dolu.map(d => d.map(v => v.toFixed(2)).join()).join('|');
    if (onceki && onceki.an === an) { onceki.k.forEach(k => { k[3] += l[i + 1] - l[i]; }); continue; }
    onceki = { an, k: dolu.map(([p, q]) => [l[i], p, 0, l[i + 1] - l[i], q - p, K]) }; out.push(...onceki.k);
  }
  return out;
}
export function ozelBicim(M, W, H, K, egim = null) {
  const D = kapakDeseni(M, W, H, egim), acik = M.dolgu === 'cam' ? D : { ...D, hucre: [] };
  return { eksenler: ['x', 'y'], uzat: 'z', boy: K, nokta: D.dis, delikler: acik.hucre.map(h => h.hat), kutular: desenKutulari(acik, W, K), kenarAci: 20 };
}

// Kapağın işlemleri: { arka: [...] (menteşe yüzü: cam yuvası, boşluklar), on: [...] (ön yüz: göbek, çizgi) }. Çizgiler kapağın önden koordinatında.
export function desenIslemleri(M, W, H, egim = null) {
  const D = kapakDeseni(M, W, H, egim); if (!D.hucre.length) return { arka: [], on: [] };
  if (M.dolgu === 'cam') return { arka: [{ t: 'cep', hat: D.yuva.hat, der: D.yuva.der, gen: M.yuva, ac: 'cam yuvası' }, ...D.hucre.map(h => ({ t: 'bosluk', hat: h.hat, der: 0, ac: 'cam boşluğu' }))], on: [] };
  return { arka: [], on: D.hucre.map(h => M.dolgu === 'cizgi' ? { t: 'oluk', hat: h.hat, der: M.der, ac: 'V çizgi' } : { t: 'cep', hat: h.hat, der: M.der, ac: M.dolgu === 'kabarik' ? 'kabarık göbek (profil bıçağı)' : 'göbek' }) };
}

// Modelde üretimi zorlayacak yerler (yazı listesi)
export function kapakUyarilari(M, K = 18) {
  const u = [];
  if (M.dolgu === 'cam' && M.cer - M.yuva < 45) u.push(`Çerçeve dar: menteşe yuvası cam yuvasına yaklaşır. Çerçeveyi en az ${Math.ceil(45 + M.yuva)} mm yapın.`);
  if (M.dolgu === 'cam' && K - M.yuvaDer < 5) u.push(`Cam yuvası derin: önde ${Math.round((K - M.yuvaDer) * 10) / 10} mm et kalıyor, en az 5 mm bırakın.`);
  if (M.dolgu === 'cam' && M.yuvaDer < M.camK + 2) u.push('Cam yuvası sığ: cam çıtası ya da silikon için camdan en az 2 mm derin olsun.');
  if (M.dolgu === 'cam' && (M.dikey || M.yatay) && M.kayit < 18) u.push('Kayıt ince: 18 mm’den dar kayıt kesimde ve taşımada kırılabilir.');
  if (M.dolgu !== 'cam' && M.der > K / 2) u.push('Oyma levhanın yarısından derin: kapak eğilebilir.');
  if (M.dolgu !== 'cam') u.push('Göbek ve çizgi kapağın ön yüzündedir; menteşe ve kulp delikleri arkadan açıldığı için kapak makinede iki kez bağlanır.');
  return u;
}

// Modelin çizimi (SVG): dış hat, gözler, cam yuvası (kesik çizgi)
export function ozelSvg(M, { w = 420, h = 600, renk = '#d9d5cc', cam = '#a9d3e8', arka = false, egim = null, olcu = false } = {}) {
  const D = kapakDeseni(M, w, h, egim), Y = y => (h - y).toFixed(1), yol = v => 'M' + v.map(([x, y]) => `${(arka ? w - x : x).toFixed(1)} ${Y(y)}`).join('L') + 'Z', koyu = t => '#' + [1, 3, 5].map(i => Math.round(parseInt(renk.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
  const pay = olcu ? 46 : 6; let s = `<svg viewBox="${-pay} ${-pay} ${w + 2 * pay} ${h + 2 * pay}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${M.ad.replace(/[<>&"]/g, '')}"><path d="${yol(D.dis)}" fill="${renk}" stroke="#1b2530" stroke-width="3"/>`;
  for (const k of D.hucre) s += M.dolgu === 'cam' ? `<path d="${yol(k.hat)}" fill="${cam}" stroke="#1b2530" stroke-width="2"/>` : M.dolgu === 'cizgi' ? (arka ? '' : `<path d="${yol(k.hat)}" fill="none" stroke="${koyu(0.55)}" stroke-width="4"/>`) : arka ? '' : `<path d="${yol(k.hat)}" fill="${koyu(0.9)}" stroke="${koyu(0.6)}" stroke-width="3"/>`;
  if (M.dolgu === 'kabarik' && !arka) for (const k of D.hucre) { const cx = (k.x0 + k.x1) / 2, ys = k.hat.map(p => p[1]), cy = (Math.min(...ys) + Math.max(...ys)) / 2, fx = 1 - 56 / (k.x1 - k.x0), fy = 1 - 56 / (Math.max(...ys) - Math.min(...ys)); if (fx > 0.2 && fy > 0.2) s += `<path d="${yol(k.hat.map(([x, y]) => [cx + (x - cx) * fx, cy + (y - cy) * fy]))}" fill="${renk}" stroke="${koyu(0.75)}" stroke-width="2"/>`; }
  if (D.yuva && (arka || olcu)) s += `<path d="${yol(D.yuva.hat)}" fill="none" stroke="#1653a0" stroke-width="2" stroke-dasharray="9 6"/>`;
  if (olcu) s += `<g font-size="20" font-family="system-ui, sans-serif" fill="#1653a0" text-anchor="middle"><text x="${w / 2}" y="${h + 32}">${yv(w)}</text><text x="-20" y="${h / 2}" transform="rotate(-90 -20 ${h / 2})">${yv(h)}</text></g>`;
  return s + '</svg>';
}
