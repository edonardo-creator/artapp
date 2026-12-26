// Kapağın ön yüz programı: kapak atölyesindeki çizgi, düz göbek ve kabarık göbek. Levha programı kapağın arka yüzünü işler;
// bu program kesilmiş kapak çevrilip makinenin sıfır köşesine tek başına bağlandığında çalışır. Her programda tek takım vardır.
import { MAKINE, programMetni, s3 } from './makinekodu.js';
import { programOku, kontrolKodu } from './programoku.js';
import { vGenisligi } from './takim.js';

const icinde = (v, x, y) => { let ic = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const [xi, yi] = v[i], [xj, yj] = v[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic; } return ic; };
const alan2 = v => v.reduce((t, a, i) => { const b = v[(i + 1) % v.length]; return t + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;
const uzak = (v, x, y, acik) => { let d = Infinity; for (let i = 0; i < v.length - (acik ? 1 : 0); i++) { const a = v[i], b = v[(i + 1) % v.length], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy)); } return d; };

export const onYuzTakimi = i => i.t === 'oluk' ? 'v' : /kabarık/.test(i.ac) ? 'profil' : 'freze';
// Gözün kenarından r içerideki kapalı yol. Kemerin kısa kenarları içeride yok olabilir: o kenar atılır, komşuları uzatılır; içeri bakan köşede bıçak köşenin çevresinden döner.
function icYol(hat, r) {
  let v = alan2(hat) < 0 ? [...hat].reverse() : [...hat];
  while (v.length >= 3) {
    const n = v.length, k = v.map((p, i) => { const q = v[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]), d = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return { p, q, d, n: [-d[1], d[0]] }; }), bas = [], son = [];
    for (let i = 0; i < n; i++) {
      const o = k[(i - 1 + n) % n], c = k[i], kr = o.d[0] * c.d[1] - o.d[1] * c.d[0], P = c.p;
      if (kr < -0.02) { son[i] = [P[0] + r * o.n[0], P[1] + r * o.n[1]]; bas[i] = [P[0] + r * c.n[0], P[1] + r * c.n[1]]; }
      else { const w = 1 + o.n[0] * c.n[0] + o.n[1] * c.n[1]; son[i] = bas[i] = [P[0] + r * (o.n[0] + c.n[0]) / w, P[1] + r * (o.n[1] + c.n[1]) / w]; }
    }
    let en = -1, kisa = 0.01; for (let i = 0; i < n; i++) { const e = son[(i + 1) % n], L = (e[0] - bas[i][0]) * k[i].d[0] + (e[1] - bas[i][1]) * k[i].d[1]; if (L < kisa) { kisa = L; en = i; } }
    if (en >= 0) { // yok olan kenar: iki komşusunun kesişimi
      const o = k[(en - 1 + n) % n], c = k[(en + 1) % n], D = o.d[0] * c.d[1] - o.d[1] * c.d[0]; if (Math.abs(D) < 1e-6) return null;
      const t = ((c.p[0] - o.p[0]) * c.d[1] - (c.p[1] - o.p[1]) * c.d[0]) / D, X = [o.p[0] + o.d[0] * t, o.p[1] + o.d[1] * t]; if (Math.hypot(X[0] - k[en].p[0], X[1] - k[en].p[1]) > 4 * r) return null;
      v = v.filter((_, i) => i !== (en + 1) % n); v[v.indexOf(k[en].p)] = X; continue;
    }
    const out = [];
    for (let i = 0; i < n; i++) { if (son[i] !== bas[i]) { let a = Math.atan2(son[i][1] - v[i][1], son[i][0] - v[i][0]), b = Math.atan2(bas[i][1] - v[i][1], bas[i][0] - v[i][0]); while (b > a) b -= 2 * Math.PI; for (let j = 0; j < 8; j++) out.push([v[i][0] + r * Math.cos(a + (b - a) * j / 8), v[i][1] + r * Math.sin(a + (b - a) * j / 8)]); } out.push(bas[i]); }
    return alan2(out) > 1 && out.every(([x, y]) => icinde(hat, x, y) && uzak(hat, x, y) > r - 0.1) ? [...out, out[0]] : null;
  }
  return null;
}
// Düz göbek: önce çevre, sonra içi 0,8 çap aralıkla taranır
function oymaYolu(hat, r) {
  const cevre = icYol(hat, r); if (!cevre) return null;
  const ys = hat.map(p => p[1]), xs = hat.map(p => p[0]), y0 = Math.min(...ys) + r + 0.3, y1 = Math.max(...ys) - r - 0.3, X0 = Math.min(...xs), X1 = Math.max(...xs), out = [cevre], n = Math.max(1, Math.ceil((y1 - y0) / (1.6 * r))), uygun = (x, y) => icinde(hat, x, y) && uzak(hat, x, y) >= r + 0.29; let l = null;
  for (let j = 0; j <= n; j++) {
    const y = y0 + (y1 - y0) * j / n, ara = []; let bas = null, son = 0;
    for (let x = X0 + r + 0.3; x <= X1 - r - 0.29; x += 1) { if (uygun(x, y)) { bas ??= x; son = x; } else if (bas !== null) { ara.push([bas, son]); bas = null; } }
    if (bas !== null) ara.push([bas, Math.min(X1 - r - 0.3, son + 1) > son && uygun(X1 - r - 0.3, y) ? X1 - r - 0.3 : son]);
    for (const [a, b] of ara) {
      const p = l?.at(-1), sag = p && Math.abs(p[0] - b) < Math.abs(p[0] - a), q = sag ? [[b, y], [a, y]] : [[a, y], [b, y]];
      if (p && [0.25, 0.5, 0.75].every(t => uygun(p[0] + (q[0][0] - p[0]) * t, p[1] + (q[0][1] - p[1]) * t))) l.push(...q); else { l = q; out.push(l); }
    }
  }
  return out;
}

// P: işlemeli kapak (P.arka.islem ön yüzün işlemleri). Dönen: { metin, tur, takim, eksik: takım türü | '', hata: [] } ya da null (ön yüzünde iş yok)
export function onYuzProgrami(P, T, o = {}) {
  const l = (P.arka?.islem || []).filter(i => i.hat); if (!l.length || P.arka.yuz !== 'ön yüz') return null;
  const tur = onYuzTakimi(l[0]), K = tur === 'freze' ? { ...T.freze } : T[tur], hata = []; if (l.some(i => onYuzTakimi(i) !== tur)) return { metin: '', tur, takim: K, eksik: '', hata: ['Bir kapakta iki ayrı bıçak var'] };
  if (!K.kod) return { metin: '', tur, takim: K, eksik: tur, hata };
  const r = K.cap / 2, satir = [], M = MAKINE; let N = 0, yer = ['', ''];
  const yaz = s => { N += 10; satir.push(`N${N} ${s}`); }, g1 = (p, f, zi) => { const X = s3(p[0]), Y = s3(p[1]); let s = 'G1'; if (X !== yer[0]) s += ' X' + X; if (Y !== yer[1]) s += ' Y' + Y; if (zi != null) s += ' ZI' + s3(zi); if (s !== 'G1') yaz(`${s} F${f}`); yer = [X, Y]; };
  yaz('XO0 YO0 G0'); yaz(`PAN=1 ST1="${K.kod}" L=PATC`);
  for (const i of l) {
    const der = Math.min(i.der, P.kalinlik - 3), yollar = tur === 'v' ? [i.acik ? i.hat : [...i.hat, i.hat[0]]] : tur === 'profil' ? [icYol(i.hat, r)] : oymaYolu(i.hat, r);
    if (!yollar || yollar.some(y => !y)) { hata.push(`Göz bu bıçak için dar (${String(K.cap).replace('.', ',')} mm): ölçüyü büyütün ya da daha ince bıçak yazın`); continue; }
    const pas = tur === 'freze' ? Math.max(1, Math.ceil(der / 8)) : 1; // frezeyle bir geçişte en çok 8 mm
    for (let k = 1; k <= pas; k++) for (const y of yollar) {
      const z = M.yaklasma + der * k / pas, L = z + y.reduce((t, q, j) => t + (j ? Math.hypot(q[0] - y[j - 1][0], q[1] - y[j - 1][1]) : 0), 0);
      yaz(`TP=1 X${s3(y[0][0])} Y${s3(y[0][1])} QVR=${K.devir} G40 PRF=${s3(-M.yaklasma)} QVD=2 QVF=2 L=PON PLOO=${Math.round(L)}`); yer = [s3(y[0][0]), s3(y[0][1])];
      g1(y[0], K.dalma, z); for (const q of y.slice(1)) g1(q, K.kesme); yaz(`QUP=${s3(M.kalkma)} L=PUP`);
    }
  }
  yaz(`QUP=${s3(M.kalkma)} L=POFF`); yaz('L=PMOFF');
  const metin = programMetni({ lx: P.boy, ly: P.en, lz: P.kalinlik }, [], [`;TAKIM CAGIRMA ADI=${K.kod}, TAKIM ADI=${K.kod}, CAP=${K.cap.toFixed(2)}`], satir, o.tarih);
  return { metin, tur, takim: K, eksik: '', hata };
}

// Ön yüz programını geri okuyup kapağın çizgileriyle karşılaştırır (levha programlarının denetimiyle aynı biçimde sonuç)
export function onYuzDenetle(metin, P, T) {
  const oku = programOku(metin), hata = [...oku.hata], ekle = s => { if (hata.length < 20 && !hata.includes(s)) hata.push(s); }, l = P.arka.islem.filter(i => i.hat), tur = onYuzTakimi(l[0]), K = T[tur], r = K.cap / 2;
  if (oku.delikler.length) ekle('Ön yüz programında delik var');
  if (Math.abs(oku.levha.lx - P.boy) > 0.05 || Math.abs(oku.levha.ly - P.en) > 0.05 || Math.abs(oku.levha.lz - P.kalinlik) > 0.05) ekle('Programdaki levha ölçüsü kapağın ölçüsü değil');
  const gor = l.map(() => []);
  for (const y of oku.yollar) {
    if (y.ad !== K.kod) ekle(`Yol yanlış takımla açılıyor: ${y.ad}`);
    const kes = y.nokta.filter(p => p[2] > 0.01), g = l.findIndex(i => kes.length && (tur === 'v' ? kes.every(p => uzak(i.hat, p[0], p[1], i.acik) < 0.1) : icinde(i.hat, kes[0][0], kes[0][1]) || uzak(i.hat, kes[0][0], kes[0][1]) < 0.1));
    if (g < 0) { ekle('Bir yol hiçbir çizginin ya da göbeğin yerinde değil'); continue; }
    const i = l[g], der = Math.min(i.der, P.kalinlik - 3); if (y.enDerin > der + 0.05) ekle(`Oyma fazla derin: ${y.enDerin} mm (çizimde ${der} mm)`);
    if (y.enDerin > der - 0.05) gor[g].push(kes);
    for (let j = 1; j < kes.length; j++) { const a = kes[j - 1], b = kes[j], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 5)); for (let q = 0; q <= n; q++) { const x = a[0] + (b[0] - a[0]) * q / n, yy = a[1] + (b[1] - a[1]) * q / n, d = uzak(i.hat, x, yy, i.acik); if (tur === 'v' ? d > 0.1 : (!icinde(i.hat, x, yy) || d < r - 0.15)) { ekle(tur === 'v' ? 'Bıçak çizginin dışına çıkıyor' : 'Bıçak göbeğin kenarını aşıyor'); break; } } }
    if (tur === 'v') y.cap = Math.max(0.6, vGenisligi(K, der));
  }
  l.forEach((i, g) => {
    const y = gor[g], yakin = (x, yy) => y.some(k => { for (let j = 1; j < k.length; j++) { const a = k[j - 1], b = k[j], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (yy - a[1]) * dy) / (dx * dx + dy * dy || 1))); if (Math.hypot(x - a[0] - t * dx, yy - a[1] - t * dy) <= (tur === 'v' ? 0.1 : r + 0.05)) return true; } return false; });
    if (tur === 'v') { if (!i.hat.every(([x, yy], j) => { const b = i.hat[i.acik ? Math.min(j + 1, i.hat.length - 1) : (j + 1) % i.hat.length]; return yakin(x, yy) && yakin((x + b[0]) / 2, (yy + b[1]) / 2); })) ekle('Çizginin bir bölümü açılmıyor'); return; }
    const xs = i.hat.map(p => p[0]), ys = i.hat.map(p => p[1]), ad = 9; let eksik = 0; // iç köşede bıçağın yarıçapı kalır: kenara r'den yakın nokta aranmaz
    if (tur === 'freze') { for (let x = Math.min(...xs) + ad / 2; x < Math.max(...xs); x += ad) for (let yy = Math.min(...ys) + ad / 2; yy < Math.max(...ys); yy += ad) if (icinde(i.hat, x, yy) && uzak(i.hat, x, yy) > r && !yakin(x, yy)) eksik++; }
    else if (!y.length) eksik = 1;
    if (eksik) ekle('Göbeğin bir bölümü oyulmuyor');
  });
  return { oku, hata, uyari: [], delik: 0, beklenen: 0, kontur: 0, sure: oku.sure };
}

// Projedeki (ya da listedeki) levha programlarından ön yüz işleri: aynı kapaklar tek programdır
export function onYuzIsleri(programlar, T, o = {}) {
  const m = new Map(), on = String(programlar[0]?.ad || 'ARTAPP').replace(/-L\d+-.*$/, '').slice(0, 24) || 'ARTAPP';
  for (const g of programlar) for (const c of g.parcalar) {
    const Q = onYuzProgrami(c.P, T, o); if (!Q) continue; const k = Q.metin ? kontrolKodu(Q.metin) : [c.P.boy, c.P.en, c.P.kalinlik, JSON.stringify(c.P.arka.islem)].join();
    const x = m.get(k) || m.set(k, { ...Q, on: true, grup: g.grup, parcalar: [c], nolar: [], adet: 0, atlanan: [], sayim: {}, etiketler: [] }).get(k); x.adet++; x.nolar.push(c.no);
  }
  return [...m.values()].map((x, i) => ({ ...x, ad: `${on}-ON${String(i + 1).padStart(2, '0')}` }));
}
