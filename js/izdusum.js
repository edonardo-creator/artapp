// Resim ile oda arasındaki dönüşümler: dört köşeden düzlem eşlemesi (plan fotoğrafı) ve köşelerden kamera bulma (müşterinin odası).
// Ekrana ve 3B kütüphaneye bağlı değildir.

// Doğrusal denklem takımı (Gauss, satır seçmeli); çözüm yoksa null
export function coz(A, b) {
  const n = b.length, M = A.map((s, i) => [...s, b[i]]);
  for (let c = 0; c < n; c++) {
    let e = c; for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[e][c])) e = r;
    if (Math.abs(M[e][c]) < 1e-12) return null;
    [M[c], M[e]] = [M[e], M[c]];
    for (let r = 0; r < n; r++) if (r !== c) { const k = M[r][c] / M[c][c]; if (k) for (let j = c; j <= n; j++) M[r][j] -= k * M[c][j]; }
  }
  return M.map((s, i) => s[n] / s[i]);
}
// Dört noktayı dört noktaya götüren eşleme: H = [a..h], 1
export function eslemeBul(P, Q) {
  const A = [], b = [];
  P.forEach(([x, y], i) => { const [u, v] = Q[i]; A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(u, v); });
  return coz(A, b);
}
export const eslemeUygula = (H, [x, y]) => { const w = H[6] * x + H[7] * y + 1; return [(H[0] * x + H[1] * y + H[2]) / w, (H[3] * x + H[4] * y + H[5]) / w]; };

// Kamera: { x, y, z (oda mm), yaw, pitch, roll (radyan), f (resim yüksekliğine göre odak) }. yaw 0: arka duvara (−z) bakar.
export function kameraEksen(k) {
  const cy = Math.cos(k.yaw), sy = Math.sin(k.yaw), cp = Math.cos(k.pitch), sp = Math.sin(k.pitch), cr = Math.cos(k.roll), sr = Math.sin(k.roll);
  const ileri = [sy * cp, sp, -cy * cp], sag0 = [cy, 0, sy], ust0 = [-sy * sp, cp, cy * sp];
  return { ileri, sag: sag0.map((v, i) => v * cr + ust0[i] * sr), ust: ust0.map((v, i) => v * cr - sag0[i] * sr) };
}
// Odadaki nokta → resim (merkez 0,0; y yukarı; birim: resim yüksekliği). Kameranın arkasındaysa null
export function izdusum(k, p, E = kameraEksen(k)) {
  const d = [p[0] - k.x, p[1] - k.y, p[2] - k.z], ic = a => a[0] * d[0] + a[1] * d[1] + a[2] * d[2], z = ic(E.ileri);
  return z < 50 ? null : [k.f * ic(E.sag) / z, k.f * ic(E.ust) / z, z];
}
// Telefonun başlangıç kamerası: odanın önünde, göz hizasında
export const kameraBasla = (oda, oran = 4 / 3) => ({ x: oda.w / 2, y: 1500, z: Math.max(oda.d * 0.95, 2600), yaw: 0, pitch: -0.05, roll: 0, f: oran >= 1 ? 0.72 * oran : 0.72 });

// İşaretlenen noktalardan kamera (Levenberg–Marquardt). n: [{ p: [x,y,z], u, v }]; bas: başlangıç. Az noktada odak ve duruş başlangıca yakın tutulur.
export function kameraBul(n, bas) {
  const AD = ['x', 'y', 'z', 'yaw', 'pitch', 'roll', 'f'], OL = [1000, 1000, 1000, 0.3, 0.3, 0.3, 0.3]; // değişken ölçekleri
  const zayif = n.length >= 4 ? [2e-3, 2e-3, 2e-3, 2e-3, 2e-3, 0.02, 0.05] : [0.02, 0.03, 0.02, 0.02, 0.03, 0.2, 0.4]; // başlangıçtan ayrılmanın bedeli
  const kalan = k => {
    const E = kameraEksen(k), r = [];
    for (const { p, u, v } of n) { const q = izdusum(k, p, E); if (q) r.push(q[0] - u, q[1] - v); else r.push(3, 3); }
    AD.forEach((a, i) => r.push(zayif[i] * (k[a] - bas[a]) / OL[i] * 0.3));
    return r;
  };
  const kare = r => r.reduce((t, v) => t + v * v, 0);
  let k = { ...bas }, r = kalan(k), e = kare(r), mu = 1e-2;
  for (let adim = 0; adim < 120; adim++) {
    const J = AD.map((a, i) => { const h = OL[i] * 1e-5, r2 = kalan({ ...k, [a]: k[a] + h }); return r2.map((v, j) => (v - r[j]) / 1e-5); });
    const g = J.map(s => -s.reduce((t, v, j) => t + v * r[j], 0)), N = J.map(s => J.map(t => s.reduce((q, v, j) => q + v * t[j], 0)));
    let oldu = false;
    for (let dene = 0; dene < 8 && !oldu; dene++) {
      const d = coz(N.map((s, i) => s.map((v, j) => i === j ? v * (1 + mu) + 1e-9 : v)), g);
      if (d) {
        const y = { ...k }; AD.forEach((a, i) => { y[a] += d[i] * OL[i]; });
        y.f = Math.max(0.3, Math.min(4, y.f)); y.pitch = Math.max(-1.3, Math.min(1.3, y.pitch));
        const r2 = kalan(y), e2 = kare(r2);
        if (e2 < e) { oldu = true; const az = e - e2 < 1e-12; k = y; r = r2; e = e2; mu = Math.max(1e-7, mu / 4); if (az) adim = 999; break; }
      }
      mu *= 5;
    }
    if (!oldu) break;
  }
  const E = kameraEksen(k), sapma = n.length ? Math.max(...n.map(({ p, u, v }) => { const q = izdusum(k, p, E); return q ? Math.hypot(q[0] - u, q[1] - v) : 9; })) : 0;
  return { ...k, sapma }; // sapma: en kötü noktanın resimdeki uzaklığı (resim yüksekliğinin oranı)
}
