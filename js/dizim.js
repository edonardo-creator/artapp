// Levha dizimi (yerleştirmeli CNC): parçalar levhanın herhangi bir yerinden, boydan boya kesim aranmadan çıkarılır.
// Boş alanlar birbirinin üstüne binebilen en büyük dikdörtgenlerdir; parça sırası önce dört kurala göre denenir, sonra ufak değişikliklerle
// iyileştirilir. Rastgelelik sabit tohumludur: aynı parçalar her seferinde aynı plana dizilir (etiket, CNC dosyası ve maliyet birbirini tutar).
// 3B kütüphaneye ve tarayıcıya bağlı değildir.

const E = 1e-6;
// Boş dikdörtgenlerden [x, y, x+w, y+h] alanını çıkarır; başkasının içinde kalanlar atılır
export function bosaltAlan(bos, x, y, w, h) {
  const X = x + w, Y = y + h, yeni = [], kalan = [];
  for (const b of bos) {
    if (x >= b.x + b.w - E || X <= b.x + E || y >= b.y + b.h - E || Y <= b.y + E) { kalan.push(b); continue; }
    if (x > b.x + E) yeni.push({ x: b.x, y: b.y, w: x - b.x, h: b.h });
    if (X < b.x + b.w - E) yeni.push({ x: X, y: b.y, w: b.x + b.w - X, h: b.h });
    if (y > b.y + E) yeni.push({ x: b.x, y: b.y, w: b.w, h: y - b.y });
    if (Y < b.y + b.h - E) yeni.push({ x: b.x, y: Y, w: b.w, h: b.y + b.h - Y });
  }
  const icinde = (a, b) => a.x >= b.x - E && a.y >= b.y - E && a.x + a.w <= b.x + b.w + E && a.y + a.h <= b.y + b.h + E;
  for (let i = 0; i < yeni.length; i++) {
    const a = yeni[i];
    if (kalan.some(b => icinde(a, b)) || yeni.some((b, j) => j !== i && icinde(a, b) && (j < i || !icinde(b, a)))) continue;
    kalan.push(a);
  }
  return kalan;
}

// Yerleşmiş levhada kalan en büyük boş dikdörtgen (parçaya k kadar yaklaşmaz): { x, y, w, h } ya da null
export function enBuyukArtik(konan, W, H, k) {
  let bos = [{ x: 0, y: 0, w: W, h: H }];
  for (const c of konan) bos = bosaltAlan(bos, c.x - k, c.y - k, c.w + 2 * k, c.h + 2 * k);
  return bos.reduce((en, b) => !en || b.w * b.h > en.w * en.h ? b : en, null);
}

// Sıradaki parçaları dizer. kural: 'sol' (levhanın başına en yakın), 'kisa' (en az kısa kenar artığı), 'alan' (en az alan artığı)
// tekLevha: yalnız bir levha doldurulur, sığmayan parça atlanır
function diz(dizi, W, H, k, kural, sayac, tekLevha = false) {
  const levhalar = [];
  let dar = 0, kisa = 0; // tek levhada: bu ölçüden büyük parça artık denenmez
  for (const q of dizi) {
    if (tekLevha && levhalar.length && q.w * q.h > dar && Math.min(q.w, q.h) > kisa) continue;
    let en = null;
    const bak = l => {
      for (const b of l.bos) for (let d = q.don ? 1 : 0; d >= 0; d--) {
        if (q.zor >= 0 && q.zor !== d) continue;
        const w = (d ? q.h : q.w) + k, h = (d ? q.w : q.h) + k;
        if (w > b.w + E || h > b.h + E) continue;
        const a = b.w - w, c = b.h - h;
        const p = kural === 'sol' ? (b.x + w) * 4 + b.y / 1000 + Math.min(a, c) / 100 : kural === 'kisa' ? Math.min(a, c) * 1e4 + Math.max(a, c) : b.w * b.h - w * h + Math.min(a, c);
        if (!en || p < en.p - E) en = { l, x: b.x, y: b.y, w, h, don: !!d, p };
      }
      sayac.n += l.bos.length * 3 + 4;
    };
    for (const l of levhalar) { bak(l); if (en) break; }
    if (!en && tekLevha && levhalar.length) continue;
    if (!en) { const l = { bos: [{ x: 0, y: 0, w: W + k, h: H + k }], konan: [], son: 0, alan: 0 }; levhalar.push(l); bak(l); }
    if (!en) return null;
    const { l } = en;
    sayac.n += l.bos.length * 6;
    l.bos = bosaltAlan(l.bos, en.x, en.y, en.w, en.h);
    l.konan.push({ q, x: en.x, y: en.y, w: en.w - k, h: en.h - k, don: en.don });
    l.son = Math.max(l.son, en.x + en.w - k); l.alan += (en.w - k) * (en.h - k);
    if (tekLevha) { dar = 0; kisa = 0; for (const b of l.bos) { dar = Math.max(dar, b.w * b.h); kisa = Math.max(kisa, Math.min(b.w, b.h)); } }
  }
  return levhalar;
}

// Planın değeri (küçük iyi): önce levha sayısı, sonra en boş levhanın ne kadarının kullanıldığı (kalanı bütün bir artık levhadır)
function deger(l, W, H) {
  let en = Infinity, kare = 0;
  for (const x of l) { en = Math.min(en, 0.6 * x.son / W + 0.4 * x.alan / (W * H)); kare += (x.alan / (W * H)) ** 2; }
  return l.length * 10 + en - 0.02 * kare / l.length;
}

// tek: [{ w, h, don, … }] (w: levhanın boyu yönünde); W × H: kullanılabilir alan; k: parçalar arası pay (freze çapı)
// Dönen: [{ konan: [{ q, x, y, w, h, don }] }] en dolu levhadan en boşa, parçalar levhanın başından sonuna
export function cncDizimi(parcalar, W, H, k, butce = 8e6) {
  if (!parcalar.length) return [];
  const tek = parcalar.map(q => ({ w: q.w, h: q.h, don: q.don, zor: -1, q })); // zor: 0 düz, 1 çeyrek tur; -1 serbest
  const sayac = { n: 0 }, KURAL = ['sol', 'kisa', 'alan'];
  const siralar = [(a, b) => b.w * b.h - a.w * a.h || b.w - a.w || b.h - a.h, (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h, (a, b) => b.h - a.h || b.w - a.w, (a, b) => b.w - a.w || b.h - a.h];
  let iyi = null;
  for (const s of siralar) for (const kural of KURAL) {
    const dizi = [...tek].sort(s), l = diz(dizi, W, H, k, kural, sayac);
    if (!l) return null;
    const d = deger(l, W, H);
    if (!iyi || d < iyi.d) iyi = { l, d, dizi, kural };
  }
  // ufak değişikliklerle iyileştirme: iki parçanın yeri değişir, bir parça ya da en boş levhadaki bir parça öne alınır
  let t = 20261220;
  const r = () => { t = (t + 0x6D2B79F5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  const n = tek.length, enAz = Math.ceil(tek.reduce((s, q) => s + (q.w + k) * (q.h + k), 0) / ((W + k) * (H + k)) - E);
  // Levha levha doldurma: her levha için birçok sıra denenir, en dolusu alınır. Levha sayısı alanın izin verdiğinden fazlaysa daha çok aranır.
  const turlar = iyi.l.length > enAz ? [0.01, 0.03, 0.06, 0.1] : iyi.l.length > 1 ? [0.03] : [];
  for (const us of turlar) {
    let kalan = [...tek], plan = [];
    const pay = (iyi.l.length > enAz ? 2.5 : 0.5) * butce / Math.max(1, turlar.length) / iyi.l.length;
    while (kalan.length && plan.length <= iyi.l.length) {
      let en = null;
      const sinir = sayac.n + pay;
      for (let d = 0; d < 4 || (sayac.n < sinir && d < 4000); d++) {
        const guc = 0.1 + r() * 0.9, kr = KURAL[d % 3], agir = new Map(kalan.map(q => [q, Math.max(q.w, q.h) ** 0.5 * (q.w * q.h) ** 0.5 * (1 - guc * r())]));
        const [l] = diz([...kalan].sort((a, b) => agir.get(b) - agir.get(a)), W, H, k, kr, sayac, true);
        const p = l.konan.reduce((s, c) => s + (c.w * c.h) ** (1 + us), 0); // büyük parçalar öne alınır, küçükler sona boşluk doldurmaya kalır
        if (!en || p > en.p) en = { l, p };
        if (en.l.konan.length === kalan.length) break;
      }
      plan.push(en.l); const al = new Set(en.l.konan.map(c => c.q)); kalan = kalan.filter(q => !al.has(q));
    }
    if (kalan.length) continue;
    const d = deger(plan, W, H);
    if (d < iyi.d) iyi = { l: plan, d, dizi: plan.flatMap(l => l.konan.map(c => c.q)), kural: 'kisa' };
  }
  sayac.n = iyi.l.length > enAz ? 0 : butce * 0.6; // alanın izin verdiği en az levhaya inildiyse yalnız artık büyütülür: kısa arama
  const sigar = (w, h) => w <= W + E && h <= H + E;
  let su = iyi, bos = 0;
  while (n > 1 && sayac.n < butce) {
    const dizi = [...su.dizi], u = r(), kat = 1 + Math.floor(r() * 3);
    for (let j = 0; j < kat; j++) {
      if (u < 0.12) { const a = Math.floor(r() * n), o = dizi[a], z = r() < 0.4 ? -1 : r() < 0.5 ? 0 : 1; if (o.don && (z < 0 || (z ? sigar(o.h, o.w) : sigar(o.w, o.h)))) dizi[a] = { ...o, zor: z }; } // yönü zorla
      else if (u < 0.5) { const a = Math.floor(r() * n), b = Math.floor(r() * n); [dizi[a], dizi[b]] = [dizi[b], dizi[a]]; }
      else if (u < 0.75) { const [q] = dizi.splice(Math.floor(r() * n), 1); dizi.splice(Math.floor(r() * n), 0, q); }
      else { const son = su.l.reduce((a, b) => b.alan < a.alan ? b : a).konan, q = son[Math.floor(r() * son.length)].q; dizi.splice(dizi.indexOf(q), 1); dizi.splice(Math.floor(r() * n * 0.7), 0, q); }
    }
    const kural = r() < 0.15 ? KURAL[Math.floor(r() * 3)] : su.kural, l = diz(dizi, W, H, k, kural, sayac), d = deger(l, W, H);
    if (d <= su.d + (r() < 0.1 ? 0.01 : 0)) su = { l, d, dizi, kural };
    if (d < iyi.d - 1e-9) { iyi = { l, d, dizi, kural }; bos = 0; } else if (++bos > 250) { su = iyi; bos = 0; }
  }
  return iyi.l.map(l => ({ konan: l.konan.map(c => ({ ...c, q: c.q.q })).sort((a, b) => a.x - b.x || a.y - b.y), alan: l.alan })).sort((a, b) => b.alan - a.alan);
}
