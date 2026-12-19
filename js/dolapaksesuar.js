// Dolap içi aksesuarlar: gardırop, vestiyer ve banyo dolabının bölmelerine takılan katalog ürünleri (aksesuarlar.js, a146 ve sonrası).
// Takılan ürün bölmenin kendisinde saklanır (bölmenin aks listesi), böylece dolapla birlikte kopyalanır, silinir ve geri alınır:
//   { g: katalog kimliği, kod, renk, f: birim satış fiyatı, y: bölmenin tabanından yüksekliği (boş: kendiliğinden), s: 'sag' (sağ yana) }
// Bu dosya modüllerden bağımsızdır (moduller.js buradan alır): ölçü uyumu, bölmenin içine dizme, üç boyutlu biçim ve hareket.
// Biçimler ürünün katalog ölçüsüyle kutulardan kurulur; hareket (hg) sahnede oynatılır:
//   hg: { ek: [x, y, z] (kayma, mm), don: { p: [x, y, z], eksen: 'x' | 'y', aci }, t: [baş, son] (0–1), ust: üst hareket, kapak: kapakla birlikte }
import { aksesuarGrubu } from './aksesuarlar.js';
import { AKSESUAR_RENK } from './aksesuarmodel.js';

// Ürün ailesi → [biçim, seçenekler]. yer 'ust': bölmenin üstünden başlayarak dizilir (yoksa tabandan); bos: altında kalması gereken yer
// (asılan pantolon, kemer); serbest: genişliği bölmeye tam oturmak zorunda değil; yan: bir yana bağlanır, yanı seçilebilir;
// kapakli: düşer kapağın arkasına takılır; askisiz: askı borusunun yerini alır; don: karşıladığı genel iç donanım; sira: dolaba takılan tek kalem
const ASKI = { yer: 'ust', serbest: true }, CUBUK = { yer: 'ust', ic: 'cubuk', bos: 550 };
const A = {
  a146: ['asansor', { yer: 'ust', bos: 250, don: 'asansor', askisiz: true }], a147: ['asansor', { yer: 'ust', bos: 250, deri: true, askisiz: true }],
  a148: ['aparat', { ...ASKI, yan: true, olcu: [40, 40, 850] }],
  a149: ['cerceve', { ...CUBUK, don: 'pantolon' }], a150: ['cerceve', { ...CUBUK, kanca: true, don: 'pantolon' }],
  a151: ['dal', { ...ASKI, bos: 550, don: 'cekaski' }], a152: ['ray', { ...ASKI, yan: true, uc: 'kravat', bos: 500, don: 'kravat' }],
  a153: ['ray', { ...ASKI, uc: 'iki', bos: 500 }], a154: ['ray', { ...ASKI, uc: 'kemer', bos: 500 }], a155: ['gomlek', { ...ASKI, bos: 600 }],
  a157: ['cerceve', { yer: 'ust', ic: 'yarim', bos: 550, ustPay: 85 }], a158: ['cerceve', { ...CUBUK, ustPay: 85 }], a159: ['cerceve', { ...CUBUK, kanca: true, tepsi: true, ustPay: 85 }],
  a160: ['dal', { ...ASKI, bos: 550 }], a161: ['dal', { ...ASKI, iki: true, bos: 550 }], a162: ['askilik', { ...ASKI, bos: 700 }],
  a163: ['yanpant', { ...ASKI, bos: 550 }], a164: ['yanpant', { ...ASKI, kravat: true, bos: 400 }],
  a165: ['ray', { ...ASKI, uc: 'kravat', kalin: true, bos: 500 }], a166: ['ray', { ...ASKI, uc: 'iki', kalin: true, bos: 500 }],
  a167: ['cerceve', { ...CUBUK, kanca: true }], a168: ['cerceve', { yer: 'ust', ic: 'yarim', kanca: true, bos: 550 }], a169: ['ray', { ...ASKI, uc: 'kemer', kalin: true, bos: 500 }],
  a170: ['cerceve', { ...CUBUK, deri: true }], a171: ['boru', { ...ASKI, askisiz: true, olcu: [300, 40, 60], sira: 0 }],
  a172: ['cerceve', { ic: 'taban', don: 'cekmece' }], a173: ['cerceve', { ic: 'taban' }], a174: ['cerceve', { ic: 'bolme' }], a175: ['cerceve', { ic: 'bolme', kanca: true }],
  a176: ['cerceve', { ic: 'tel' }], a177: ['cerceve', { ic: 'tel', don: 'tel' }], a178: ['cerceve', { ic: 'tel' }], a179: ['cerceve', { ic: 'raf' }],
  a180: ['cerceve', { ic: 'mucevher', deri: true }], a181: ['cerceve', { ic: 'bolme', deri: true }], a182: ['cerceve', { ic: 'taban', deri: true }], a183: ['cerceve', { ic: 'taban', deri: true }],
  a184: ['ayakaski', {}], a185: ['kapakayak', { serbest: true, kapakli: true }], a186: ['kapakayak', { serbest: true, kapakli: true, iki: true }],
  a187: ['cerceve', { ic: 'ayakkabi', don: 'ayakkabi' }], a188: ['cerceve', { ic: 'ayakkabi' }], a189: ['kule', { serbest: true, kat: 4, tel: true }],
  a190: ['donerayak', { serbest: true }], a191: ['cerceve', { ic: 'ayakkabi', deri: true }],
  a192: ['utudik', { serbest: true, yan: true }], a193: ['utukat', { don: 'utu' }], a194: ['kule', { serbest: true, kat: 3 }], a195: ['ayna', { serbest: true, yan: true }],
  a196: ['kule', { serbest: true, kat: 5, orta: true }], a197: ['utuaski', { ...ASKI, yan: true }], a198: ['utukat', {}],
  a199: ['torba', { don: 'sepet' }], a200: ['kapaksepet', { serbest: true, kapakli: true }], a201: ['kapaksepet', { serbest: true, kapakli: true, askili: true }],
  a202: ['bariyer', { serbest: true }], a203: ['torbatel', { serbest: true, don: 'sepet' }], a204: ['havluluk', { ...ASKI, yan: true, cevir: true, bos: 500 }], a205: ['kapaksepet', { serbest: true, kapakli: true }],
};
const DERI = '#A89C90', RAY = '#3A3D40', MASA = '#55585C', PAY = 12;
export const aksSecenek = kimlik => A[kimlik]?.[1] || null;
export const TAKILAN = Object.keys(A);
// Genel iç donanımın (bölmenin don alanı) katalogdaki karşılıkları, ölçüsü uyan ilki kullanılır
export const donKarsiligi = don => !don ? [] : TAKILAN.filter(k => A[k][1].don === don);

// Kalemin ölçüleri (mm): { w0, w1 (ayarlı genişlik), d, h0, h1 (ayarlı yükseklik) }
export function aksOlcu(kimlik, sira) {
  const k = aksesuarGrubu(kimlik)?.[5][sira], o = aksSecenek(kimlik);
  if (!k || !o || (o.sira != null && sira !== o.sira)) return null;
  const [w, d, h] = o.olcu ? o.olcu.map(v => [v, v]) : k[2].split('×').map(s => { const l = s.trim().split('-').map(Number); return [l[0], l[1] ?? l[0]]; });
  if (!w || !d || !h) return null;
  return o.cevir ? { w0: d[0], w1: d[0], d: w[0], h0: h[0], h1: h[0] } : { w0: w[0], w1: w[1], d: d[0], h0: h[0], h1: h[1] };
}
export const aksSira = it => (aksesuarGrubu(it?.g)?.[5] || []).findIndex(k => k[0] === it.kod);

// Bölme ürüne uyuyor mu? c: { W, H, D } bölmenin net ölçüsü (D: arkalıktan dolabın ön kenarına). Dönen: { ok, neden, bosluk }
export function aksSigar(kimlik, sira, c) {
  const q = aksOlcu(kimlik, sira), o = aksSecenek(kimlik);
  if (!q) return { ok: false, neden: 'Dolaba takılmaz; projeye eklenir.' };
  const W = Math.round(c.W), H = Math.round(c.H), D = Math.round(c.D);
  if (W < q.w0 - 1) return { ok: false, neden: `Bölme ${W} mm geniş; ürün en az ${q.w0} mm ister.` };
  if (!o.serbest && W > q.w1 + 40) return { ok: false, neden: `Bölme ${W} mm geniş; ürün en çok ${q.w1} mm bölmeye oturur.` };
  if (D < q.d) return { ok: false, neden: `İç derinlik ${D} mm; ürün ${q.d} mm ister.` };
  if (H < q.h0 + 8) return { ok: false, neden: `Bölme ${H} mm yüksek; ürün en az ${q.h0 + 8} mm ister.` };
  return { ok: true, neden: '', bosluk: o.serbest ? 0 : Math.max(0, W - q.w1) };
}
// Ürün ailesinin bölmeye en iyi uyan kalemi (en geniş, sonra en yüksek); yoksa -1
export function aksEnUygun(kimlik, c, ek = '') { // ek: yeğlenen taraf ('Sol' | 'Sağ')
  let iyi = -1, puan = -1;
  (aksesuarGrubu(kimlik)?.[5] || []).forEach((k, i) => {
    if (!aksSigar(kimlik, i, c).ok) return;
    const q = aksOlcu(kimlik, i), p = q.w1 * 1e4 + q.h0 + q.d / 1e3 + (k[1] === ek ? 1e-4 : 0);
    if (p > puan) { puan = p; iyi = i; }
  });
  return iyi;
}
// Yeni takılacak kayıt. renk verilmezse ürünün ilk rengi
export function aksYeni(kimlik, sira, renk = '') {
  const a = aksesuarGrubu(kimlik), k = a?.[5][sira];
  return k && aksOlcu(kimlik, sira) ? { g: kimlik, kod: k[0], renk: a[3].includes(renk) ? renk : a[3][0] || '', f: k[4] } : null;
}
// Bölmedeki listeyi güvenli biçime getirir (dosyadan açılan projeler için)
export function aksListesi(dugum) {
  return (Array.isArray(dugum?.aks) ? dugum.aks : []).filter(x => x && A[x.g] && aksOlcu(x.g, aksSira(x))).slice(0, 8).map(x => {
    const f = Number(x.f), y = Number(x.y), renkler = aksesuarGrubu(x.g)[3];
    return { g: x.g, kod: x.kod, renk: renkler.includes(x.renk) ? x.renk : renkler[0] || '', f: Number.isFinite(f) && f >= 0 ? Math.min(f, 1e8) : 0,
      ...(x.y != null && x.y !== '' && Number.isFinite(y) ? { y: Math.max(0, Math.min(3000, Math.round(y))) } : null), ...(x.s === 'sag' ? { s: 'sag' } : null) };
  });
}
const kalemi = it => aksesuarGrubu(it.g)?.[5][aksSira(it)];
export const aksAdi = it => { const a = aksesuarGrubu(it.g), k = kalemi(it); return a ? a[2] + (k?.[1] ? ` (${k[1]})` : '') : 'Aksesuar'; };
const sagda = it => { const ek = kalemi(it)?.[1]; return ek === 'Sağ' || (ek !== 'Sol' && it.s === 'sag'); };

// Modülün ağacındaki bütün takılı ürünler: [{ yol, i (bölmedeki sırası), it }]
export function modulAksesuarlari(m) {
  const out = [], gez = (liste, yol, derin) => (Array.isArray(liste) ? liste : []).forEach((s, i) => {
    if (!s || typeof s !== 'object') return;
    const y = yol ? yol + '.' + i : String(i), alt = derin % 2 ? s.sutunlar : s.satirlar;
    if (Array.isArray(alt) && alt.length >= 2) return gez(alt, y, derin + 1);
    if (!s.don) aksListesi(s).forEach((it, j) => out.push({ yol: y, i: j, it }));
  });
  gez(m?.satirlar, '', 1);
  return out;
}

// Ürünleri bölmeye dizer. c: { H, raflar: [rafın alt yüzü], T, aski } (yükseklikler bölmenin tabanından). Dönen: her ürün için { y, h, sorun, dar: altındaki ya da
// üstündeki asılı giysinin yerini daraltıyor }
// Üste dizilenler yukarıdan, ötekiler tabandan başlar; rafa, askı borusuna ve öbür ürüne çarpmayan ilk yer seçilir.
export function aksDiz(liste, c) {
  const sabit = [...(c.raflar || []).map(y => [y, y + c.T, 0]), ...(c.aski ? [[c.H - 100, c.H, 850]] : [])], konan = [], sonuc = new Array(liste.length);
  const carpar = (a, b, boslu) => [...sabit, ...konan].some(([p, q, bos]) => a < q + 4 && b > p - (boslu ? bos : 0) - 4);
  const sira = liste.map((_, i) => i).sort((i, j) => (liste[i].y == null) - (liste[j].y == null) || i - j); // yeri elle verilenler önce
  for (const i of sira) {
    const it = liste[i], q = aksOlcu(it.g, aksSira(it)), o = aksSecenek(it.g), h = Math.min(q.h1, Math.max(q.h0, c.H - 8)), bos = o.bos || 0;
    let y = it.y ?? null, sorun = '', dar = false;
    if (y == null) {
      const hepsi = [...sabit, ...konan], aday = (o.yer === 'ust' ? [...(o.ustPay ? [c.H - h - o.ustPay] : []), c.H - h - 4, ...hepsi.map(p => p[0] - h - 8)].sort((a, b) => b - a) : [PAY, 4, ...hepsi.map(p => p[1] + PAY)].sort((a, b) => (a === PAY ? -1 : b === PAY ? 1 : a - b)))
        .filter(v => v >= 0 && v + h <= c.H + 1);
      y = aday.find(v => !carpar(v - Math.min(bos, v), v + h, true)) ?? aday.find(v => !carpar(v, v + h, true));
      if (y == null) { y = aday.find(v => !carpar(v, v + h, false)); dar = y != null; }
      if (y == null) { y = Math.max(0, o.yer === 'ust' ? c.H - h - 4 : 0); sorun = 'bölmede boş yer kalmadı; rafa ya da başka bir ürüne çarpıyor.'; }
    } else if (y + h > c.H + 1) sorun = 'bölmenin üstüne taşıyor.';
    else if (carpar(y, y + h, false)) sorun = 'rafa, askı borusuna ya da başka bir ürüne çarpıyor.';
    konan.push([y, y + h, bos]);
    sonuc[i] = { y, h, sorun, dar };
  }
  return sonuc;
}

// Ürünün parçaları. c: { x0, x1 (bölmenin yan levhaları arası), y (ürünün altı), h, zb (arkalığın önü), zf (dolabın ön kenarı),
// kapak: kapağın dönüşü { p, eksen, aci } (kapağa takılan üründe) }
export function aksParcalari(it, c) {
  const [bicim, o] = A[it.g], q = aksOlcu(it.g, aksSira(it)), P = [], ad = aksesuarGrubu(it.g)[2];
  const renk = AKSESUAR_RENK[it.renk] || AKSESUAR_RENK.Antrasit, metal = it.renk === 'Krom' ? 'inox' : 'koyu', W = c.x1 - c.x0, sag = sagda(it), yon = sag ? -1 : 1;
  const k = (x, y, z, sx, sy, sz, hg = null, r = renk, mat = metal) => P.push({ ad, x, y, z, sx: Math.max(1, sx), sy: Math.max(1, sy), sz: Math.max(1, sz), mat, tur: 'cihaz', sus: true, renk: r, aks: true, ...(hg ? { hg } : null) });
  const ray = (x, y, z, sx, sy, sz, hg = null) => k(x, y, z, sx, sy, sz, hg, RAY, 'koyu');
  const kumas = it.renk === 'Beyaz' || it.renk === 'Krom' ? '#B9B8B3' : '#2B2C2F', { y, h } = c;
  const w = Math.min(W, q.w1), x = c.x0 + (W - w) / 2, zf = c.zf - (o.kanca ? 18 : 4), d = Math.min(q.d, zf - c.zb), zb = zf - d;
  const kay = v => ({ ek: [0, 0, v] }), yanX = (en, ofs = 0) => sag ? c.x1 - ofs - en : c.x0 + ofs;
  const tel = (x0, y0, z0, sx, sy, sz, hg, r = 5) => { // tel sepet: kalın kenarlar ve ızgara
    for (const yy of [y0, y0 + sy - r]) { k(x0, yy, z0, sx, r, r, hg); k(x0, yy, z0 + sz - r, sx, r, r, hg); k(x0, yy, z0, r, r, sz, hg); k(x0 + sx - r, yy, z0, r, r, sz, hg); }
    const nx = Math.max(3, Math.round(sx / 45)), nz = Math.max(3, Math.round(sz / 45));
    for (let i = 0; i <= nx; i++) { const u = x0 + (sx - 3) * i / nx; k(u, y0, z0, 3, 3, sz, hg); k(u, y0, z0, 3, sy, 3, hg); k(u, y0, z0 + sz - 3, 3, sy, 3, hg); }
    for (let i = 0; i <= nz; i++) { const u = z0 + (sz - 3) * i / nz; k(x0, y0, u, sx, 3, 3, hg); k(x0, y0, u, 3, sy, 3, hg); k(x0 + sx - 3, y0, u, 3, sy, 3, hg); }
  };
  const tepsi = (x0, y0, z0, sx, sy, sz, hg, r = renk, mat = metal, kal = 5) => {
    k(x0, y0, z0, sx, kal, sz, hg, r, mat); k(x0, y0, z0, sx, sy, kal, hg, r, mat); k(x0, y0, z0 + sz - kal, sx, sy, kal, hg, r, mat); k(x0, y0, z0, kal, sy, sz, hg, r, mat); k(x0 + sx - kal, y0, z0, kal, sy, sz, hg, r, mat);
  };
  const goz = (x0, y0, z0, sx, sy, sz, nx, nz, hg, r, mat) => { for (let i = 1; i < nx; i++) k(x0 + sx * i / nx - 2, y0, z0, 4, sy, sz, hg, r, mat); for (let i = 1; i < nz; i++) k(x0, y0, z0 + sz * i / nz - 2, sx, sy, 4, hg, r, mat); };
  switch (bicim) {
    case 'cerceve': cerceve(); break;
    case 'asansor': { // iki yanda gövde; kollar öne ve aşağı döner, çekme çubuğu hep dik kalır
      const zo = (c.zb + c.zf) / 2, bar = y + h - 40, py = y + 120, L = bar - py, g = { don: { p: [0, py, zo], eksen: 'x', aci: 1.72 } }, cub = { ust: g, don: { p: [0, bar, zo], eksen: 'x', aci: -1.72 } };
      for (const px of [c.x0, c.x1 - 30]) { k(px, y, zo - 65, 30, 255, 130); if (o.deri) k(px === c.x0 ? px + 28 : px - 2, y + 14, zo - 53, 4, 227, 106, null, DERI, 'kumas'); }
      for (const px of [c.x0 + 32, c.x1 - 46]) k(px, py, zo - 8, 14, L, 16, g);
      k(c.x0 + 32, bar - 9, zo - 14, W - 64, 18, 28, g);
      k((c.x0 + c.x1) / 2 - 6, bar - 600, zo + 18, 12, 590, 12, cub); k((c.x0 + c.x1) / 2 - 9, bar - 640, zo + 15, 18, 60, 18, cub);
      break;
    }
    case 'boru': {
      const zo = (c.zb + c.zf) / 2;
      k(c.x0 + 6, y + 8, zo - 15, W - 12, 34, 30); k(c.x0 + 8, y + 14, zo + 15, W - 16, 22, 2, null, DERI, 'kumas');
      for (const px of [c.x0, c.x1 - 8]) k(px, y, zo - 24, 8, 58, 48);
      break;
    }
    case 'aparat': { // boruya asılan uzun çengel
      const px = yanX(10, 40), zo = (c.zb + c.zf) / 2 + 60, g = { ek: [0, -60, 220] };
      k(px, y, zo, 10, h - 30, 10, g); k(px, y + h - 34, zo, 10, 8, 40, g); k(px, y + h - 34, zo + 32, 10, 30, 8, g); ray(px - 3, y, zo - 3, 16, 60, 16, g);
      break;
    }
    case 'dal': { // tavana bağlı rayda yana açılan kollar
      const g = kay(Math.min(d - 60, 400)), xm = (c.x0 + c.x1) / 2, en = q.w0, n = 10;
      k(xm - 28, y + h - 26, zb, 56, 24, d); k(xm - 22, y + h - 50, zb + 6, 44, 24, d - 6, g);
      for (let i = 0; i < n; i++) {
        const zz = zb + 24 + (d - 60) * i / (n - 1);
        for (const s of o.iki ? [-1, 1] : [1]) { const boy = o.iki ? en / 2 - 14 : en, bas = !o.iki || s < 0 ? xm - en / 2 : xm + 14; k(bas, y + 14, zz, boy, 8, 8, g); k(s < 0 ? bas : bas + boy - 8, y + 14, zz, 8, 20, 8, g); }
        k(xm - 4, y + 14, zz, 8, h - 60, 8, g);
      }
      k(xm - 12, y, zf - 8, 24, h - 50, 6, g);
      break;
    }
    case 'ray': { // yana vidalanan ray; kravat çubukları ya da kemer kancaları
      const g = kay(Math.min(d - 60, 380)), en = o.kalin ? 34 : 18, gx = yanX(en, 14), uc = q.w0 - en - 14, n = 12, yy = y + h * 0.4;
      ray(yanX(14), yy, zb, 14, 30, d * 0.9); k(gx, yy, zb, en, h * 0.5, d, g);
      for (let i = 0; i < n; i++) {
        const zz = zb + 20 + (d - 50) * i / (n - 1), kr = o.uc === 'kravat' || (o.uc === 'iki' && i < n * 0.55), b = kr ? uc : 24;
        if (!kr && i % 2) continue;
        const a = sag ? gx - b : gx + en;
        k(a, yy, zz, b, 6, 6, g); k(sag ? a : a + b - 6, yy, zz, 6, kr ? 12 : 22, 6, g);
      }
      k(gx + en / 2 - 14, y, zf - 8, 28, h * 0.45, 8, g);
      break;
    }
    case 'gomlek': {
      const g = kay(Math.min(d - 40, 300)), xm = (c.x0 + c.x1) / 2;
      ray(xm - 16, y + h - 16, zb, 32, 16, d);
      for (const e of [-14, 8]) k(xm + e, y + 10, zb + 10, 6, 6, d - 12, g);
      k(xm - 14, y + 10, zf - 8, 28, 22, 6, g); k(xm - 14, y + 10, zb + 10, 28, h - 26, 6, g);
      break;
    }
    case 'askilik': { // tavan rayında öne çekilen askı borusu
      const g = kay(Math.min(d - 60, 380)), xm = (c.x0 + c.x1) / 2;
      k(xm - 26, y + h - 30, zb, 52, 28, d); k(xm - 18, y + h - 56, zb + 6, 36, 24, d - 6, g); k(xm - 5, y + 30, zb + 20, 10, 10, d - 40, g);
      for (const u of [0, 1]) k(xm - 5, y + 30, zb + 20 + u * (d - 50), 10, h - 80, 10, g);
      for (let i = 1; i < 8; i++) k(xm - 7, y + 26, zb + 20 + (d - 40) * i / 8, 14, 18, 5, g);
      k(xm - 12, y, zf - 8, 24, h - 50, 6, g);
      break;
    }
    case 'yanpant': { // yandan bağlı çerçeve: üstte bölmeli tepsi, altta kollar
      const g = kay(Math.min(d - 60, 400)), cx = yanX(26, 14), en = q.w0 - 44, t = Math.min(en, 190), n = o.kravat ? 14 : 7, b = o.kravat ? 70 : en;
      for (const yy of [y, y + h - 30]) { ray(yanX(14), yy, zb, 14, 26, d); k(cx, yy, zb, 26, 30, d, g); }
      for (const zz of [zb, zf - 30]) k(cx, y, zz, 26, h, 30, g);
      const tx = sag ? cx - t : cx + 26;
      tepsi(tx, y + h - 70, zb + 40, t, 56, d - 80, g, kumas, 'kumas'); goz(tx, y + h - 70, zb + 40, t, 46, d - 80, 1, 3, g, kumas, 'kumas');
      for (let i = 0; i < n; i++) { const zz = zb + 46 + (d - 100) * i / (n - 1), a = sag ? cx - b : cx + 26; k(a, y + 40, zz, b, 8, 8, g); k(sag ? a : a + b - 6, y + 40, zz, 6, 18, 8, g); }
      break;
    }
    case 'ayakaski': // iki yana tutunan çubuk çerçeve
      for (const [yy, dd] of [[y + h - 12, 70], [y + 6, d - 30]]) { k(c.x0 + 14, yy, c.zb + dd + 20, W - 28, 7, 7); for (const px of [c.x0 + 14, c.x1 - 21]) k(px, yy, c.zb + 20, 7, 7, dd); }
      for (const px of [c.x0, c.x1 - 14]) k(px, y, c.zb + 12, 14, h, 34);
      break;
    case 'kule': { // yandan (ya da alttan ve üstten) raylı, katlı kule
      const g = kay(Math.min(d - 50, 440)), en = q.w0, px = o.orta ? c.x0 + (W - en) / 2 : yanX(26, 14), gov = o.orta ? en : en - 44, rx = o.orta ? px : sag ? px - gov : px + 26;
      if (o.orta) {
        ray(px + en / 2 - 30, y, zb, 60, 16, d); ray(px + en / 2 - 20, y + h - 14, zb, 40, 14, d); k(px, y + 18, zb, en, 14, d, g);
        for (const zz of [zb, zf - 24]) k(px + en / 2 - 14, y + 18, zz, 28, h - 34, 24, g);
      } else {
        for (const yy of [y + 20, y + h - 46]) ray(yanX(14), yy, zb, 14, 26, d);
        for (const zz of [zb, zf - 30]) k(px, y, zz, 26, h, 30, g);
        for (const yy of [y, y + h - 30]) k(px, yy, zb, 26, 30, d, g);
      }
      for (let i = 0; i < o.kat; i++) {
        const yy = y + 36 + (h - 60 - (o.tel ? 110 : 130)) * i / (o.kat - 1);
        if (o.tel) tel(rx, yy, zb + 24, gov, 60, d - 48, g, 6);
        else if (o.orta) tepsi(rx, yy, zb, gov, 58, d, g, renk, metal, 10);
        else { tepsi(rx, yy, zb + 20, gov, 84, d - 40, g, renk, metal, 4); for (const u of [rx, rx + gov - 6]) k(u, yy + 112, zb + 20, 6, 6, d - 40, g); k(rx, yy + 112, zf - 26, gov, 6, 6, g); }
      }
      break;
    }
    case 'donerayak': { // öne çıkar, sonra kendi çevresinde döner: iki yüzünde ayakkabı rafları
      const en = q.w0, px = c.x0 + (W - en) / 2, zo = zf - d / 2, r = d / 2 - 22, n = Math.max(3, Math.round(h / 280));
      const g1 = { ek: [0, 0, Math.min(560, d + 180)], t: [0, 0.45] }, g = { ust: g1, don: { p: [px + en / 2, 0, zo], eksen: 'y', aci: Math.PI }, t: [0.45, 1] };
      ray(px + en / 2 - 60, y, zb, 120, 14, d); ray(px + en / 2 - 40, y + 14, zo - 40, 80, 16, 80, g1);
      for (const u of [px, px + en - 18]) k(u, y + 30, zb + 10, 18, h - 40, d - 20, g);
      for (const yy of [y + 30, y + h - 24]) k(px, yy, zb + 10, en, 14, d - 20, g);
      k(px + 18, y + 44, zo - 3, en - 36, h - 68, 6, g);
      for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
        const yy = y + 62 + (h - 120) * i / n, z0 = s > 0 ? zo + 4 : zo - 4 - r;
        for (let j = 0; j < 4; j++) k(px + 18, yy + (s > 0 ? 3 - j : j) * 12, z0 + r * j / 4, en - 36, 5, r / 4, g);
        k(px + 18, yy - 4, s > 0 ? zo + r : zo - r - 6, en - 36, 34, 6, g);
      }
      break;
    }
    case 'kapakayak': case 'kapaksepet': { // kapağın arkasına vidalanır, kapakla birlikte devrilir
      const g = { don: c.kapak || { p: [0, y - 6, c.zf], eksen: 'x', aci: 0.6 }, kapak: true }, en = Math.min(q.w0, W - 16), px = c.x0 + (W - en) / 2, z1 = c.zf - 6;
      if (bicim === 'kapaksepet') {
        tel(px, y, z1 - q.d, en, h - 40, q.d - 6, g);
        for (const zz of [z1 - q.d, z1 - 12]) k(px, y + h * 0.5, zz, en, 6, 6, g);
        if (o.askili) for (const u of [0, 1]) { k(px + (en - 8) * u, y + h - 46, z1 - q.d, 8, 44, 8, g); k(px + (en - 8) * u, y + h - 10, z1 - q.d, 8, 8, q.d, g); }
      } else for (let s = 0; s < (o.iki ? 2 : 1); s++) {
        const z0 = z1 - 118 - s * 108, yy = y + 34 + s * 66;
        for (let i = 0; i < 5; i++) k(px, yy + i * 22, z0 + 100 - i * 24, en, 6, 6, g);
        for (const u of [0, 0.5, 1]) k(px + (en - 6) * u, yy - 30, z0 + 108, 6, 60, 6, g);
        for (const u of [0, 1]) { k(px + (en - 6) * u, yy + 88, z0, 6, 6, z1 - z0, g); if (s) k(px + (en - 6) * u, yy, z0 + 104, 6, 6, z1 - z0 - 104, g); }
      }
      break;
    }
    case 'torba': { // çerçeveye asılı kumaş torbalar
      const g = kay(Math.min(d - 60, 400)), fx = x + 12, fw = w - 24, yp = y + h - 40, n = fw > 500 ? 2 : 1;
      for (const px of [c.x0, c.x1 - 10]) ray(px, yp + 6, zb, 10, 20, d);
      for (const zz of [zf - 18, zb]) k(fx, yp, zz, fw, 36, 18, g);
      for (const u of [fx, fx + fw - 18]) k(u, yp, zb, 18, 36, d, g);
      for (let i = 0; i < n; i++) tepsi(fx + 22 + (fw - 40) * i / n, y, zb + 24, (fw - 52) / n, h - 8, d - 48, g, kumas, 'kumas', 6);
      break;
    }
    case 'torbatel': { // tabana bağlı rayda tel sepet, içinde torba
      const g = kay(Math.min(d - 60, 430)), yuk = h - 70;
      for (const u of [10, w - 40]) ray(x + u, y, zb, 30, 14, d);
      k(x, y + 16, zb, w, 8, d, g); tel(x, y + 26, zb + 10, w, yuk, d - 20, g); tepsi(x + 8, y + 34, zb + 18, w - 16, yuk + 8, d - 36, g, kumas, 'kumas', 5);
      for (const zz of [zb + 12, zf - 16]) for (const u of [0, 1]) k(x + (w - 7) * u, y + 26 + yuk, zz, 7, 42, 7, g);
      break;
    }
    case 'bariyer': { // rafın önünde havlu dayanağı
      const en = q.w0, px = c.x0 + (W - en) / 2, z = c.zf - 22;
      for (const u of [0.2, 0.55, 0.9]) k(px, y + h * u, z, en, 5, 5);
      for (const u of [0.12, 0.88]) k(px + en * u, y, z, 6, h, 6);
      break;
    }
    case 'havluluk': {
      const g = kay(Math.min(d - 60, 380)), n = Math.max(2, Math.round(q.w0 / 40)), px = yanX(q.w0, 4);
      ray(yanX(30), y + h - 18, zb, 30, 18, d); k(px, y + 8, zf - 10, q.w0, 8, 8, g); k(yanX(8, 12), y + 8, zf - 10, 8, h - 20, 8, g);
      for (let i = 0; i < n; i++) k(px + (q.w0 - 8) * i / (n - 1), y + 8, zb + 12, 8, 8, d - 14, g);
      break;
    }
    case 'ayna': { // öne çıkar, sonra döner ve yüzünü gösterir
      const px = yanX(10, 40), on = sag ? px + 10 : px - 5, g1 = { ek: [0, 0, d - 10], t: [0, 0.5] }, g = { ust: g1, don: { p: [px + 5, 0, zb + 6], eksen: 'y', aci: yon * Math.PI / 2 }, t: [0.5, 1] };
      for (const u of [0.3, 0.62]) ray(yanX(22), y + h * u, zb, 22, 46, d);
      k(yanX(16, 24), y + h * 0.25, zb, 16, h * 0.5, 16, g1); k(px, y, zb + 6, 10, h, d - 10, g); k(on, y + 8, zb + 14, 5, h - 16, d - 26, g, '#DDE6EA', 'ayna');
      break;
    }
    case 'utuaski': {
      const px = yanX(10, 4), gz = (c.zb + c.zf) / 2 - 70, u = (a, b, yy, zz, sy, sz) => k(sag ? px + 10 - a - b : px + a, yy, zz, b, sy, sz);
      k(px, y + 40, gz + 50, 10, h - 40, 34);
      for (let i = 0; i < 7; i++) u(10, 150, y + h * 0.55, gz + i * 24, 5, 5);
      for (const zz of [gz, gz + 144]) u(10, 150, y + h * 0.82, zz, 6, 6);
      u(154, 6, y + h * 0.55, gz, h * 0.3, 150);
      for (const zz of [gz + 26, gz + 110]) { u(10, 60, y + h * 0.2, zz, 7, 7); u(64, 7, y + h * 0.2, zz, 40, 7); }
      break;
    }
    case 'utudik': { // dikey dar dolapta: öne çıkar, masa aşağı iner, ucu uzar
      const px = yanX(120, 16), py = y + h * 0.58, L = h * 0.42 - 20, zo = zf - 60, g1 = { ek: [0, 0, d - 20], t: [0, 0.35] };
      const g = { ust: g1, don: { p: [0, py, zo], eksen: 'x', aci: Math.PI / 2 }, t: [0.35, 0.75] }, g2 = { ust: g, don: { p: [0, py + L, zo + 17], eksen: 'x', aci: Math.PI }, t: [0.7, 1] };
      for (const yy of [y + 40, y + h * 0.5]) ray(yanX(16), yy, zb, 16, 40, d);
      for (const zz of [zb, zf - 24]) k(px + 48, y, zz, 24, h * 0.56, 24, g1);
      for (const yy of [y, y + h * 0.54]) k(px + 48, yy, zb, 24, 24, d, g1);
      k(px, py, zo, 120, L, 14, g, MASA, 'kumas'); k(px, py + 70, zo + 20, 120, L - 70, 14, g2, MASA, 'kumas'); k(px + 25, py, zo + 20, 70, 70, 14, g2, MASA, 'kumas');
      break;
    }
    case 'utukat': { // çekmece gibi çıkar, katlı masa öne açılır
      const L = d - 60, en = Math.min(w - 30, 330), px = c.x0 + (W - en) / 2, yt = y + h * 0.45, zo = zf - 10, g1 = { ek: [0, 0, d - 40], t: [0, 0.45] };
      const g2 = { ust: g1, don: { p: [0, yt + 22, zo], eksen: 'x', aci: -Math.PI }, t: [0.45, 1] };
      for (const u of [c.x0, c.x1 - 12]) ray(u, y + 20, zb, 12, 30, d);
      for (const zz of [zb, zf - 26]) k(c.x0 + 14, y + 20, zz, W - 28, 26, 26, g1);
      for (const u of [c.x0 + 14, c.x1 - 30]) k(u, y + 20, zb, 16, 26, d, g1);
      k(px, yt, zo - L, en, 20, L, g1, MASA, 'kumas'); k(px, yt + 24, zo - L * 0.72, en, 20, L * 0.72, g2, MASA, 'kumas');
      k(px + en * 0.12, yt + 24, zo - L * 0.88, en * 0.76, 20, L * 0.17, g2, MASA, 'kumas'); k(px + en * 0.28, yt + 24, zo - L, en * 0.44, 20, L * 0.13, g2, MASA, 'kumas');
      break;
    }
  }
  return P;

  // Yan raylarda yürüyen alüminyum çerçeve; içi ürüne göre çubuk, taban, göz, tel sepet, ayakkabı rafı…
  function cerceve() {
    const g = kay(Math.max(60, Math.min(d - 60, 400))), prof = o.ic === 'tel' ? 22 : 34, yp = y + h - prof, ic = o.deri ? DERI : renk, im = o.deri ? 'kumas' : metal, kal = o.deri ? 26 : 16, fx = x + 12, fw = w - 24;
    for (const px of [c.x0, c.x1 - 10]) ray(px, yp + 4, zb, 10, 18, d); // dolaba vidalanan ray
    if (W - w > 8) for (const px of [c.x0 + 10, x + w]) ray(px, yp + 2, zb + 20, (W - w) / 2 - 10, 22, d - 40); // yanda kalan boşluğu dolduran takoz
    if (o.ic === 'tel') { for (const px of [fx, fx + fw - 8]) k(px, yp, zb, 8, prof, d, g); tel(fx + 10, y, zb + 4, fw - 20, h - 6, d - 8, g); return; }
    if (o.ic === 'raf') { tepsi(fx, y, zb, fw, h, d, g, renk, metal, 14); k(fx + 14, y + 14, zb + 14, fw - 28, 4, d - 28, g, '#C8AE86', 'kumas'); return; }
    for (const zz of [zf - kal, zb]) k(fx, yp, zz, fw, prof, kal, g);
    for (const u of [fx, fx + fw - kal]) k(u, yp, zb, kal, prof, d, g);
    const ix = fx + kal, iw = fw - 2 * kal, iz = zb + kal, id = d - 2 * kal;
    const cubuk = (a, b) => { const n = Math.max(3, Math.round((b - a) / 62)); for (let i = 0; i < n; i++) k(a + (b - a) * (i + 0.5) / n - 6, yp + 8, iz, 12, 12, id, g, o.deri ? AKSESUAR_RENK.Krom : renk, o.deri ? 'inox' : metal); };
    const kutulu = (a, b, nx, nz) => { const yt = y + 2, sy = h - 14; tepsi(a, yt, iz, b - a, sy, id, g, ic, im, 4); goz(a, yt, iz, b - a, sy - 6, id, nx, nz, g, ic, im); };
    if (o.ic === 'cubuk') cubuk(ix, ix + iw);
    else if (o.ic === 'yarim') { cubuk(ix, ix + iw * 0.48); kutulu(ix + iw * 0.5, ix + iw, 3, 3); }
    else if (o.ic === 'bolme') kutulu(ix, ix + iw, Math.max(3, Math.round(iw / 135)), 3);
    else if (o.ic === 'taban') tepsi(ix, y, iz, iw, h - prof, id, g, ic, im, o.deri ? 10 : 5);
    else if (o.ic === 'mucevher') { // önde yüzük ve saat yuvaları, arkada gözler
      const yt = y + 2, sy = h - 18;
      tepsi(ix, yt, iz, iw, sy, id, g, ic, im, 4); k(ix, yt, iz + id * 0.36, iw, sy - 8, 4, g, ic, im);
      for (const u of [0.22, 0.5, 0.78]) k(ix + iw * u, yt, iz, 4, sy - 8, id * 0.36, g, ic, im);
      for (let i = 0; i < 4; i++) k(ix + iw * (0.08 + i * 0.1), yt + 6, iz + id * 0.5, iw * 0.06, sy * 0.6, id * 0.36, g, renk, 'kumas');
      k(ix + iw * 0.5, yt + sy - 14, iz + id * 0.42, iw * 0.46, 8, id * 0.52, g, ic, im);
    } else if (o.ic === 'ayakkabi') for (const s of [0, 0.5]) { // eğimli iki sıra: arkası yüksek, önde topuk dayanağı
      if (o.deri) { for (let i = 0; i < 5; i++) k(ix, y + 12 + i * 18, iz + id * (s + 0.46 * (1 - (i + 1) / 5)), iw, 6, id * 0.096, g, ic, im); k(ix, y, iz + id * (s + 0.46), iw, h * 0.45, 5, g, ic, im); }
      else { for (let i = 0; i < 6; i++) k(ix, y + 12 + i * (h - prof - 30) / 6, iz + id * (s + 0.45 * (1 - i / 6)), iw, 5, 5, g); for (const u of [0, 0.33, 0.66, 1]) k(ix + (iw - 5) * u, y + 8, iz + id * (s + 0.45), 5, h * 0.45, 5, g); }
    }
    if (o.tepsi) { tepsi(ix + 10, y + 30, iz + 10, iw - 20, 55, 90, g, kumas, 'kumas'); goz(ix + 10, y + 30, iz + 10, iw - 20, 45, 90, 4, 1, g, kumas, 'kumas'); }
    if (o.kanca) { const n = Math.round(iw / 45); for (let i = 0; i < n; i++) { const u = ix + iw * (i + 0.5) / n; k(u, yp - 26, zf - 2, 4, 30, 4, g); k(u, yp - 26, zf - 2, 4, 4, 16, g); } }
  }
}
// ——— Montaj delikleri ———
// Vida yerleri üreticinin montaj kılavuzlarından alınmıştır (starax.com.tr, ürün sayfalarındaki "Montaj Dosyası", Aralık 2026).
//   z: gövdenin ön kenarından derinlikler; y: yükseklikler, ürünün üstünden ('ust') ya da altından ('alt'); tek: yalnızca bağlandığı yana;
//   tavan, taban: { dx: ürünün ortasından iki yana, z } bölmenin tavanındaki ya da tabanındaki levhaya. Listede olmayan ürünün kılavuzunda
//   kullanılabilir ölçü yoktur; yeri montajda işaretlenir (ELDE: nedeni).
const GIZLI = { ust: [-15], z: [75, 107, 203, 299], vida: '3,5 × 16' }, TELE = { ust: [-15, -79], z: [120, 152, 440, 472], vida: '3,5 × 16' };
const PLASTIK = { ust: [-15, -79], z: [32, 64, 447, 479], vida: '3,5 × 16' }, DERILI = { ust: [-9, -37], z: [23, 460], vida: '3,5 × 16' };
const KULE = { alt: [88, 1013], z: [72, 104, 200, 296], tek: true, vida: '4 × 20' }, DUSER = { kapak: true, vida: '3,5 × 16' };
const BAGLANTI = {
  a149: TELE, a150: TELE, a172: TELE, a176: TELE, a177: TELE, a178: TELE, a187: TELE, a157: GIZLI, a158: GIZLI, a159: GIZLI, a173: GIZLI, a174: GIZLI, a199: GIZLI,
  a188: { ...GIZLI, z: [70, 102, 198, 294], vida: '4 × 20' }, a167: PLASTIK, a168: PLASTIK, a175: PLASTIK,
  a170: DERILI, a180: DERILI, a181: DERILI, a182: DERILI, a183: DERILI, a191: DERILI, a189: KULE, a194: KULE, a185: DUSER, a186: DUSER,
  a146: { orta: [[239, 42.5], [161, 55], [97, 55], [19, 42.5]], vida: '4 × 35' }, // [ürünün altından yükseklik, derinliğin ortasından öne ve arkaya]
  a153: { ust: [-8, -83], z: [80, 105, 379, 404], tek: true, vida: '3,5 × 16' },
  a163: { ust: [-46, -260], z: [72, 104, 200, 296], tek: true, vida: '4 × 20' }, a164: { ust: [-46, -259], z: [62, 94, 190, 286], tek: true, vida: '3,5 × 16' },
  a166: { ust: [-35], z: [72, 104, 200, 296], tek: true, vida: '3,5 × 16' },
  a192: { alt: [393, 810], z: [40, 72, 264, 296], tek: true, vida: '3,9 × 16' }, a195: { alt: [463, 880], z: [40, 72, 264, 296], tek: true, vida: '4 × 20' },
  a151: { tavan: { dx: 37.5, z: [85, 110, 386, 411] }, vida: '3,5 × 16' }, a160: { tavan: { dx: 11, z: [123, 283, 443] }, vida: '3,5 × 16' },
  a161: { tavan: { dx: 11, z: [115, 275, 435] }, vida: '3,5 × 16' }, a162: { tavan: { dx: 11, z: [123, 283, 443] }, vida: '3,5 × 16' },
  a190: { taban: { dx: 12, z: [60, 180, 300] }, tavan: { dx: 34, z: [42, 182, 322] }, vida: '3,5 × 16' },
  a196: { taban: { dx: 14, z: [74, 92, 234, 284] }, tavan: { dx: 32, z: [25, 82, 217, 274] }, vida: '3,5 × 16' },
  a203: { taban: { kenar: 81, z: [45, 95, 237, 287] }, vida: '4 × 16' },
};
const ELDE = { a148: 'askı borusuna asılır, delik istemez', a184: 'arkalığa vidalanır; yeri montajda işaretlenir', a193: 'rafa ve düşer kapağa birlikte bağlanır; yeri montajda işaretlenir',
  a198: 'rafa ve düşer kapağa birlikte bağlanır; yeri montajda işaretlenir', a200: 'kapağa dört düğmeyle asılır; yeri montajda işaretlenir', a201: 'kapağa dört düğmeyle asılır; yeri montajda işaretlenir',
  a205: 'kapağa dört düğmeyle asılır; yeri montajda işaretlenir' };
// Takılı ürünün vida yerleri, modül koordinatında. c: { x0, x1, y0, y1 (bölme), y, h (ürün), zb, zf, kapak: düşer kapağın kutusu ya da null }
// Dönen: { nokta: [{ yuz: 'sol' | 'sag' | 'tavan' | 'taban' | 'kapak', x, y, z }], vida, neden (nokta yoksa ya da eksikse) }
export function aksBaglanti(it, c) {
  const b = BAGLANTI[it.g], q = aksOlcu(it.g, aksSira(it)), nokta = [], xm = (c.x0 + c.x1) / 2, ust = c.y + c.h;
  if (!b) return { nokta, vida: '', neden: ELDE[it.g] || 'üreticinin delik ölçüsü yok; yeri montajda işaretlenir' };
  let neden = '';
  const ekle = (yuz, x, y, z) => nokta.push({ yuz, x, y, z }), yanlar = b.tek ? [sagda(it) ? 'sag' : 'sol'] : ['sol', 'sag'];
  if (b.kapak) {
    if (!c.kapak) return { nokta, vida: b.vida, neden: 'üreticinin ölçüsü düşer kapak içindir; menteşeli kapakta yeri montajda işaretlenir' };
    const yy = Math.max(c.kapak.y + 48, c.y + 24), B = q.w0 - 92.5;
    for (const y of [yy, yy + 152]) for (const s of [-1, 1]) for (const e of [B / 2, B / 2 + 25]) ekle('kapak', xm + s * e, y, c.kapak.z);
  } else if (b.orta) { for (const yan of yanlar) for (const [dy, dz] of b.orta) for (const s of [-1, 1]) ekle(yan, yan === 'sol' ? c.x0 : c.x1, c.y + dy, (c.zb + c.zf) / 2 + s * dz); }
  else if (b.z) for (const yan of yanlar) for (const y of b.ust ? b.ust.map(v => ust + v) : b.alt.map(v => c.y + v)) for (const z of b.z) ekle(yan, yan === 'sol' ? c.x0 : c.x1, y, c.zf - z);
  for (const yer of ['taban', 'tavan']) if (b[yer]) {
    if (yer === 'tavan' ? c.y1 - ust > 20 : c.y - c.y0 > 20) { neden = `${yer === 'tavan' ? 'üstündeki' : 'altındaki'} levhaya dayanmıyor; ${yer} delikleri konmadı`; continue; }
    const { dx, kenar, z } = b[yer];
    for (const s of [-1, 1]) for (const d of z) ekle(yer, dx ? xm + s * dx : s < 0 ? c.x0 + kenar : c.x1 - kenar, yer === 'tavan' ? c.y1 : c.y0, c.zf - d);
  }
  // rayı tutan ilk sıra bölmenin dışına düşüyorsa ya da gövde sığsa nokta konmaz
  const iyi = nokta.filter(n => n.yuz === 'kapak' || (n.y > c.y0 - 0.5 && n.y < c.y1 + 0.5 && n.z > c.zb - 1 && n.z < c.zf));
  if (iyi.length < nokta.length) return { nokta: [], vida: b.vida, neden: 'üreticinin delik yeri bu bölmenin dışına düşüyor; yeri montajda işaretlenir' };
  if (nokta.some(n => ['sol', 'sag'].includes(n.yuz)) && !b.tek && !b.orta && c.x1 - c.x0 - q.w1 > 8) neden = 'Yanda takoz var: vida takozu geçip levhaya girmeli';
  return { nokta, vida: b.vida, neden };
}
const DURAN = new Set(['boru', 'bariyer', 'ayakaski', 'utuaski']), KAPAKTA = new Set(['kapakayak', 'kapaksepet']);
// Öne çekilen ürün: kapağı geniş açılı menteşe ister, sürgülü dolapta açılan yere sığmalıdır
export const aksCekmeli = it => !!A[it.g] && !DURAN.has(A[it.g][0]) && !KAPAKTA.has(A[it.g][0]) && !['asansor', 'aparat'].includes(A[it.g][0]);
// Ürünün hareketi, kısaca (katalogda gösterilir)
export const aksHareketi = kimlik => { const b = A[kimlik]?.[0]; return !b ? '' : DURAN.has(b) ? 'Sabit' : KAPAKTA.has(b) ? 'Kapakla açılır' : { asansor: 'Aşağı iner', donerayak: 'Çıkar ve döner', ayna: 'Çıkar ve döner', utudik: 'Çıkar ve açılır', utukat: 'Çıkar ve açılır', aparat: 'Elle kullanılır' }[b] || 'Öne çekilir'; };
