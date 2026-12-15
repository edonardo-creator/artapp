// Kendi çizdiğimiz desenler: levha dekoru, tezgah plakası ve malzemelerin ahşap, taş ve dokuma desenleri bilgisayarda hesaplanır.
// Nerede kullanılır: üreticinin resmi bulunmadığında ya da yüklenemediğinde (ör. internetteki kopyada bağlantı yokken henüz
// kaydedilmemiş resim). Resim varsa her zaman üreticinin gerçek resmi kullanılır.
// Hiçbir resimden parça alınmaz: her ürün için yalnızca ölçülmüş birkaç sayı vardır (desen-olcu.js): koyudan açığa beş ton, damar ya da
// benek inceliğine göre desenin gücü ve damar boyunca uzunluğu. Çizilen desen bu yüzden ürünün tonunu ve damar sıklığını taşır ama
// üreticinin baskısının aynısı değildir. Aynı ürün her cihazda aynı deseni verir.
import { OLCU } from './desen-olcu.js';

const karma = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };
const rast = t => () => { t = (t + 0x6d2b79f5) | 0; let x = Math.imul(t ^ (t >>> 15), 1 | t); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
// Yinelenen (kenarları birleşen) yumuşak gürültü alanı: nu × nv hücre, değerler -1…1
function alan(nu, nv, r) {
  const d = new Float32Array(nu * nv); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1;
  return (u, v) => {
    const fu = Math.floor(u), fv = Math.floor(v); let a = u - fu, b = v - fv; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
    const i0 = ((fu % nu) + nu) % nu, i1 = i0 + 1 === nu ? 0 : i0 + 1, j0 = (((fv % nv) + nv) % nv) * nu, j1 = j0 + nu === nu * nv ? 0 : j0 + nu;
    const p = d[j0 + i0], q = d[j1 + i0]; return (p + (d[j0 + i1] - p) * a) * (1 - b) + (q + (d[j1 + i1] - q) * a) * b;
  };
}

// Mermer damarı: yinelenen dağınık hücrelerin sınır çizgileri. Her sınırın gücü ayrıdır; çoğu silik, birkaçı belirgindir.
// Dönen işlev: hücre birimiyle (u, v) verilen noktada damarın gücü (0…1); kal: çizgi kalınlığı (hücre birimi)
function catlak(nu, nv, r) {
  const kx = new Float32Array(nu * nv), ky = new Float32Array(nu * nv), k = new Float32Array(nu * nv); for (let i = 0; i < kx.length; i++) { kx[i] = 0.05 + 0.9 * r(); ky[i] = 0.05 + 0.9 * r(); k[i] = r(); }
  return (u, v, kal) => {
    const fu = Math.floor(u), fv = Math.floor(v); let d1 = 9, d2 = 9, i1 = 0, i2 = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const c = (((fv + j) % nv + nv) % nv) * nu + ((fu + i) % nu + nu) % nu, x = fu + i + kx[c] - u, y = fv + j + ky[c] - v, d = Math.sqrt(x * x + y * y);
      if (d < d1) { d2 = d1; i2 = i1; d1 = d; i1 = c; } else if (d < d2) { d2 = d; i2 = c; }
    }
    const g = (k[i1] + k[i2]) % 1; return Math.exp(-(d2 - d1) / kal) * g * g * g;
  };
}

// Taneli taş (granit, kuvars): yinelenen dağınık hücrelerin her biri kendi tonundadır (-1…1)
function hucreler(nu, nv, r) {
  const kx = new Float32Array(nu * nv), ky = new Float32Array(nu * nv), k = new Float32Array(nu * nv); for (let i = 0; i < kx.length; i++) { kx[i] = r(); ky[i] = r(); k[i] = r() * 2 - 1; }
  return (u, v) => {
    const fu = Math.floor(u), fv = Math.floor(v); let d1 = 9, t = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const c = (((fv + j) % nv + nv) % nv) * nu + ((fu + i) % nu + nu) % nu, x = fu + i + kx[c] - u, y = fv + j + ky[c] - v, d = x * x + y * y; if (d < d1) { d1 = d; t = k[c]; } }
    return t;
  };
}

// Ölçü satırı: 'T' + ton (5 × 6 onaltılık) + en ince basamağın genişliği (36'lık, 0,5 mm) + basamak başına güç ve uzunluk (36'lık birer hane)
// T: a düz damarlı ahşap, k kemerli damarlı ahşap, m damarlı mermer, b benekli ya da düz yüzey, t taneli taş, d dokuma, y balıksırtı, p tahtalı parke
export const uzunlukKodu = mm => Math.max(0, Math.min(35, Math.round(Math.log2(Math.max(2, mm) / 2) * 3.2)));
const uzunluk = c => 2 * 2 ** (parseInt(c, 36) / 3.2);
export function desenOlcusu(id) {
  const s = OLCU[id]; if (!s) return null;
  const ton = []; for (let i = 0; i < 5; i++) { const n = parseInt(s.slice(1 + i * 6, 7 + i * 6), 16); ton.push([n >> 16, (n >> 8) & 255, n & 255]); }
  const ince = parseInt(s.slice(31, 33), 36) / 2, bas = [];
  for (let i = 33, l = 0; i + 1 < s.length; i += 2, l++) bas.push({ gen: ince * 2 ** l, guc: parseInt(s[i], 36) / 35, uz: uzunluk(s[i + 1]) });
  return { tur: s[0], ton, bas };
}
export const desenVar = id => !!OLCU[id];

// Deseni çizer. w, h: piksel; mmW, mmH: görünen alan; en, boy: desenin yinelenme ölçüsü (mm); yatay: damar yatay uzanır.
// Dönen: RGBA piksel dizisi (w × h). Damara dik yön u, damar boyunca yön v.
export function desenPikselleri(id, { w, h, mmW, mmH, en, boy, yatay = false }) {
  const o = desenOlcusu(id); if (!o) return null;
  const r = rast(karma(id)), ahsap = 'akyp'.includes(o.tur), U = yatay ? boy : en, V = yatay ? en : boy;
  const pu = yatay ? mmH / h : mmW / w, pv = yatay ? mmW / w : mmH / h, kat = [];
  let top = 0;
  for (const b of o.bas) {
    const hu = b.gen * (ahsap ? 0.62 : 0.75), hv = ahsap ? Math.min(V / 2, Math.max(hu * 14, b.uz * 2.2)) : Math.max(hu * 0.8, Math.min(b.uz * 1.4, V / 2));
    if (hu > U / 2) break;
    const nu = Math.max(2, Math.round(U / hu)), nv = Math.max(2, Math.round(V / hv)), f = alan(nu, nv, r); // rastgele sayılar her ölçekte aynı sırada çekilir: küçük resim ile doku aynı desendir
    if (b.guc < 0.02 || hu < pu * 0.8) continue; // pikselden ince ayrıntı küçük resimde seçilmez
    kat.push({ f, ku: nu / U, kv: nv / V, g: b.guc }); top += b.guc;
  }
  const g1 = rast(karma(id + 'g')), egU = Math.max(2, Math.round(U / 260)), egV = Math.max(2, Math.round(V / 520)), eg = alan(egU, egV, g1), eg2 = alan(egU * 3, egV * 4, g1);
  const merkez = U * (0.35 + 0.3 * g1()), kemer = U * (0.07 + 0.08 * g1()), kGuc = 0.16 + 0.3 * g1(), kDik = (3.6 + 3.6 * g1()) * (g1() < 0.5 ? -1 : 1), lif = alan(Math.max(8, Math.round(U / 2.4)), Math.max(4, Math.round(V / 70)), g1), lifU = Math.max(8, Math.round(U / 2.4)) / U, lifV = Math.max(4, Math.round(V / 70)) / V, n = w * h, F = new Float32Array(n);
  const hucre = o.tur === 'm' ? Math.max(130, Math.min(U, V) / 5) : 0, c1 = Math.max(2, Math.round(U / hucre * 1.2)), c2 = Math.max(2, Math.round(V / hucre / 2.4)), egim = Math.max(1, Math.round(c1 * 0.4)) * (g1() < 0.5 ? -1 : 1), damar = hucre ? [catlak(c1, c2, g1), catlak(c1 * 3, c2 * 3, g1), alan(c1 * 3, c2 * 4, g1), alan(c1 * 11, c2 * 15, g1), alan(c1, c2, g1)] : null;
  const halkaN = Math.max(8, Math.round(V / (Math.abs(kDik) * 5.5))), halka = alan(halkaN, 2, g1), hGuc = kGuc * Math.max(0, Math.min(1, (5 - pu) / 2)); // halka aralığı 5,5 mm: seyrek çözünürlükte noktalanmasın diye söner
  const taneB = o.tur === 't' ? Math.min(14, o.bas.slice(0, 3).reduce((x, y) => (y.guc > x.guc ? y : x)).gen * 1.2) : 0, t1 = Math.max(4, Math.round(U / Math.max(5, taneB))), t2 = Math.max(4, Math.round(V / Math.max(5, taneB))), tane = taneB ? [hucreler(t1, t2, g1), hucreler(t1 * 2, t2 * 2, g1)] : null;
  const tahtaN = Math.max(1, Math.round(U / 190)), tahtaG = U / tahtaN, tahta = o.tur === 'p' ? Array.from({ length: tahtaN }, () => [g1() * V, g1() * 2 - 1, g1()]) : null, boyN = Math.max(1, Math.round(V / 1300));
  const yon = (o.ton[4][1] - o.ton[2][1]) > (o.ton[2][1] - o.ton[0][1]) ? 1 : -1; // mermer damarı zeminden açık mı koyu mu
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    let u = (yatay ? y : x) * pu, v = (yatay ? x : y) * pv, t = 0;
    if (o.tur === 'y') { const s = U / 4, k = Math.floor(u / s), ic = u - k * s; v = k % 2 ? v + ic : v - ic; } // balıksırtı: komşu şeritlerde damar ters eğimli
    let ara = 0, tas = 0;
    if (tahta) { const k = Math.min(tahtaN - 1, Math.floor(u / tahtaG)), ic = u - k * tahtaG, [kay, kt, ku] = tahta[k], L = V / boyN, vv = (v + kay) % L; ara = ic < Math.max(1.6, pu * 0.8) || vv < Math.max(1.6, pv * 0.8) ? 1 : 0; tas = kt + Math.sin((Math.floor((v + kay) / L) % boyN + ku) * 9.7) * 0.6; v += kay + k * 377; u += ku * U; }
    const a = u / U, b = v / V, e = eg(a * egU, b * egV), e2 = eg2(a * egU * 3, b * egV * 4);
    const u2 = ahsap ? u + e * 26 + e2 * 5 : u + e * 12, v2 = ahsap ? v : v + e2 * 12;
    for (const k of kat) t += k.f(u2 * k.ku, v2 * k.kv) * k.g;
    if (o.tur === 'k') { // kemerli damar: iç içe geçen halkalar; orta bandın dışında düz damara karışır
      let du = Math.abs(u - merkez); du = Math.min(du, U - du) + e * 14 + e2 * 4;
      const R = (Math.sqrt(du * du + 1600) - 40) * kDik / V + b, m = Math.max(0, 1 - Math.abs(du) / (kemer * 2.6));
      t += halka(R * halkaN, 0.5) * top * hGuc * m * (2 - m);
    }
    if (ahsap && pu < 2.2) t += lif(u2 * lifU, v * lifV) * top * 0.16; // ince lif çizgileri
    if (damar) {
      const x1 = a * c1 + b * egim, y1 = b * c2, w1 = damar[2](a * c1 * 3, b * c2 * 4), w2 = damar[3](a * c1 * 11, b * c2 * 15), or = 0.5 + 0.5 * damar[4](a * c1, b * c2);
      t = t * 0.5 + yon * top * (damar[0](x1 + w1 * 0.12 + w2 * 0.03, y1 + w1 * 0.1 + w2 * 0.04, 0.02 + 0.05 * or * or) * 4.5 + damar[1](x1 * 3 + w1 * 0.3 + w2 * 0.1, y1 * 3 + w2 * 0.12, 0.04) * 1.2 * or);
    }
    if (o.tur === 'd') t += top * 0.8 * (Math.sin(u * 2.1) * (0.6 + e2) + Math.sin(v * 2.1) * (0.6 - e2)) * (pu < 1.4 ? 1 : 0.3);
    if (tane) { const x1 = u / U * t1 + e2 * 0.6, y1 = v / V * t2 + e * 0.6; t = t * 0.3 + top * (tane[0](x1, y1) * 0.8 + tane[1](x1 * 2, y1 * 2) * 0.4); }
    if (tahta) t = ara ? -Infinity : t * 0.75 + tas * top * 0.35;
    F[i] = t;
  }
  // tonların dağılımı: en koyu ve en açık paylar ölçülen tonlara oturur
  let en0 = Infinity, en1 = -Infinity; for (let i = 0; i < n; i++) { if (F[i] < en0 && F[i] !== -Infinity) en0 = F[i]; if (F[i] > en1) en1 = F[i]; }
  if (tahta) for (let i = 0; i < n; i++) if (F[i] === -Infinity) F[i] = en0; // tahta araları en koyu ton
  const B = 512, say = new Float64Array(B + 1), kb = (B - 1e-3) / (en1 - en0 || 1); for (let i = 0; i < n; i++) say[((F[i] - en0) * kb | 0) + 1]++;
  for (let i = 1; i <= B; i++) say[i] += say[i - 1];
  const yer = [0.02, 0.25, 0.5, 0.75, 0.98], renk = new Uint8ClampedArray(B * 3), px = new Uint8ClampedArray(n * 4);
  if (o.tur === 'b') for (const [p, q] of [[0, 1], [4, 3]]) o.ton[p] = o.ton[p].map((v, c) => o.ton[q][c] + (v - o.ton[q][c]) * 0.6); // beneklerin uçları yumuşar
  for (let i = 0; i < B; i++) { const q = (say[i] + say[i + 1]) / 2 / n; let k = 0; while (k < 3 && q > yer[k + 1]) k++; const s = Math.max(0, Math.min(1, (q - yer[k]) / (yer[k + 1] - yer[k]))); for (let c = 0; c < 3; c++) renk[i * 3 + c] = o.ton[k][c] + (o.ton[k + 1][c] - o.ton[k][c]) * s; }
  for (let i = 0, j = 0; i < n; i++, j += 4) { const k = ((F[i] - en0) * kb | 0) * 3; px[j] = renk[k]; px[j + 1] = renk[k + 1]; px[j + 2] = renk[k + 2]; px[j + 3] = 255; }
  return px;
}

// Çizim ve fotoğraf için doku tuvali: desenin bir yinelenmesi, 2 mm'de bir piksel (büyük taş plakada daha seyrek)
const sinir = (v, a, b) => Math.max(a, Math.min(b, v));
function tuval(id, w, h, sec) {
  if (typeof document === 'undefined') return null;
  const px = desenPikselleri(id, { w, h, ...sec }); if (!px) return null;
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  c.getContext('2d', { willReadFrequently: true }).putImageData(new ImageData(px, w, h), 0, 0);
  return c;
}
export const desenTuvali = (id, en, boy, yatay) => tuval(id, sinir(Math.round(en / 2), 192, 640), sinir(Math.round(boy / 2), 192, 900), { mmW: en, mmH: boy, en, boy, yatay });

// Katalog kartının ve teklifin küçük resmi (veri adresi). Görünen alan: levhada ve dokumada yakın, taş plakada geniş.
const kucukler = new Map();
export function desenKucuk(id, en, boy, yatay, genis = 360) {
  if (typeof document === 'undefined' || !desenVar(id)) return '';
  let a = kucukler.get(id);
  if (a === undefined) { const W = 132, H = 92, mmW = Math.min(en, genis), c = tuval(id, W, H, { mmW, mmH: mmW * H / W, en, boy, yatay }); kucukler.set(id, a = c ? c.toDataURL('image/jpeg', 0.82) : ''); }
  return a;
}
// Uzun listelerde desen yalnızca kart ekrana gelince çizilir. desenKucukGec hazır resmi, yoksa çizim isteğini ("ciz:…") döndürür;
// resimAlani bunu img etiketinin alanına çevirir; desenleriDoldur listedeki bekleyen kartları izler ve görünenleri parça parça çizer.
export const desenKucukGec = (id, en, boy, yatay, genis = 360) => kucukler.get(id) || (desenVar(id) ? 'ciz:' + [id, en, boy, yatay ? 1 : 0, genis].join(',') : '');
export const resimAlani = adres => adres.startsWith('ciz:') ? `data-ciz="${adres.slice(4)}"` : `src="${adres}"`;
const izleyenler = new WeakMap(), bekleyen = new Set(); let calisan = false;
function bekleyeniCiz() {
  const son = performance.now() + 24;
  for (const im of bekleyen) {
    bekleyen.delete(im);
    if (im.isConnected && im.dataset.ciz) { const [id, en, boy, yatay, genis] = im.dataset.ciz.split(','); delete im.dataset.ciz; im.src = desenKucuk(id, +en, +boy, yatay === '1', +genis); }
    if (performance.now() > son) break;
  }
  if (bekleyen.size) setTimeout(bekleyeniCiz, 0); else calisan = false;
}
const siraya = im => { bekleyen.add(im); if (!calisan) { calisan = true; setTimeout(bekleyeniCiz, 0); } };
export function desenleriDoldur(kok) {
  izleyenler.get(kok)?.disconnect(); izleyenler.delete(kok); // her listenin kendi izleyicisi vardır
  const l = kok.querySelectorAll('img[data-ciz]'); if (!l.length) return;
  if (typeof IntersectionObserver === 'undefined') { l.forEach(siraya); return; }
  const izleyen = new IntersectionObserver(g => { for (const x of g) if (x.isIntersecting) { izleyen.unobserve(x.target); siraya(x.target); } }, { rootMargin: '300px' });
  izleyenler.set(kok, izleyen);
  l.forEach(im => izleyen.observe(im));
}
