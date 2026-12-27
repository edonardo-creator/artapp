// Şişelik ölçüleri. Çapraz şişelik: gözün köşelerini birleştiren iki tahta, ortada yarı yarıya geçer. Yatay gözlü şişelik: dikmeler ve raflar
// birbirine yarı yarıya geçen bir kafestir, her göze bir şişe girer. Ölçüler mm; T levha kalınlığı, D şişeliğin derinliği.
const GOZ = 100;            // bir şişenin gözü: şişe çapı 75–90 mm
export const GECME_PAY = 0.4; // geçme yuvasının levhadan fazlası
export const SISE_KG = 1.3;
const yuv = v => Math.round(v * 10) / 10;

// W × H göz. n: yan yana kaç çapraz; w: birinin eni; L: tahtanın boyu (uçları düz kesilir, iki köşesi duvara değer); yuva: geçme yuvasının eni
export function caprazOlcu(W, H, T) {
  const n = Math.max(1, Math.round(W / H)), w = (W - (n - 1) * T) / n, o = Math.max(w / H, H / w), L = Math.hypot(w, H) - T * o - 1, a = 2 * Math.atan2(H, w);
  return { n, w, h: H, L: yuv(L), dik: T * Math.hypot(w, H) / w, yuva: yuv(T / Math.sin(a) + T * Math.abs(Math.cos(a) / Math.sin(a)) + GECME_PAY), sise: n * 4 * Math.floor(w * H / 4 / 9000) };
}
export function kafesOlcu(W, H, T) {
  const say = v => Math.max(1, Math.floor((v + T) / (GOZ + T))), nx = say(W), ny = say(H);
  return { nx, ny, gw: (W - (nx - 1) * T) / nx, gh: (H - (ny - 1) * T) / ny, sise: nx * ny };
}
// Yarı yarıya geçen tahtanın dış hattı [[boy, en], …]. orta: yuvaların ortaları (boy boyunca); on: yuva ön kenardan mı açılır
export function gecmeHat(boy, en, orta, yuva, on) {
  const der = en / 2 + 1, l = [];
  for (const o of orta) l.push(...(on ? [[o - yuva / 2, en], [o - yuva / 2, en - der], [o + yuva / 2, en - der], [o + yuva / 2, en]] : [[o - yuva / 2, 0], [o - yuva / 2, der], [o + yuva / 2, der], [o + yuva / 2, 0]]));
  return (on ? [[0, 0], [boy, 0], [boy, en], ...[...l].reverse(), [0, en]] : [[0, 0], ...l, [boy, 0], [boy, en], [0, en]]).map(p => p.map(yuv));
}
