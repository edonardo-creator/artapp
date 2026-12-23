// Kabul levhası: makinenin ölçüsünü doğrulayan küçük deneme işi. Üç parça; delik grupları, tek delik, kanal, iki geçişli küçük parça ve L kesim.
// Program gerçek işlerle aynı koddan geçer (levhaProgrami); ölçüler kâğıda yazılıp kumpasla karşılaştırılır.
import { levhaProgrami, matkapCaplari, MAKINE, takimlar } from './makinekodu.js';
import { programDenetle, kontrolKodu } from './programoku.js';

export const KABUL = { lx: 800, ly: 600, lz: 18 };
export function kabulLevhasi(o = {}) {
  const lz = Math.min(40, Math.max(8, Number(o.lz) || KABUL.lz)), lx = Math.min(3660, Math.max(540, Number(o.lx) || KABUL.lx)), ly = Math.min(2100, Math.max(540, Number(o.ly) || KABUL.ly));
  const d = (x, y, cap, der, ac) => ({ t: 'delik', x, y, cap, der, ac }), P = (ad, boy, en, islem, ek) => ({ ad, malzeme: 'Gövde', boy, en, kalinlik: lz, islem, alin: 0, alinKavela: 0, ...ek }), pim = Math.min(14, lz - 4), kd = Math.min(8, lz - 4), F = MAKINE.freze.cap, pay = Math.ceil(F), ekM = takimlar.matkap.slice(0, 5);
  const a = P('A plakası', 500, 300, [d(50, 50, 3, 0, 'vida'), d(450, 50, 3, 0, 'vida'), d(50, 250, 3, 0, 'vida'), d(450, 250, 3, 0, 'vida'),
    ...[0, 32, 64].map(k => d(100 + k, 150, 5, pim, 'raf pimi')), ...[0, 32, 64].map(k => d(230, 118 + k, 5, pim, 'raf pimi')),
    d(300, 210, 5, 0, 'kulp'), d(428, 210, 5, 0, 'kulp'), ...(o.mentese ? [d(400, 110, 35, 13, 'menteşe yuvası')] : []), ...ekM.map((m, i) => d(110 + 60 * i, 255, m.cap, Math.min(10, lz - 4), 'deneme')), { t: 'kanal', x0: 0, x1: 500, y0: 20, y1: 20 + F, der: kd }]);
  const b = P('B plakası', 150, 100, [d(75, 50, 5, 0, 'delik')]), c = P('C plakası', 300, 200, [], { dis: [[0, 0], [300, 0], [300, 80], [120, 80], [120, 200], [0, 200]] });
  const y1 = ly - 310, parcalar = [{ x: 10, y: y1, w: 500, h: 300, P: a, no: 1 }, { x: 10, y: y1 - 100 - pay, w: 150, h: 100, P: b, no: 2 }, { x: 160 + pay, y: y1 - 200 - pay, w: 300, h: 200, P: c, no: 3 }];
  const prg = levhaProgrami({ lx, ly, lz, parcalar }, { mentese: !!o.mentese, tarih: o.tarih }), denetim = programDenetle(prg.metin, parcalar, prg.atlanan, matkapCaplari());
  const olculer = [['A', 'Boy', 500], ['A', 'En', 300], ['A', 'Köşeden köşeye (iki çapraz da)', 583.1], ['A', '3 mm deliklerin yatay aralığı', 400], ['A', '3 mm deliklerin dikey aralığı', 200], ['A', 'Raf pimi aralığı (yatay ve dikey üçlü)', 32],
    ['A', 'Yatay üçlünün ilk deliği, sol kenardan', 100], ['A', 'Dikey üçlünün alt deliği, alt kenardan', 118], ['A', 'Raf pimi derinliği', pim], ['A', 'Kulp delikleri arası', 128], ['A', 'Kanalın alt kenardan başlangıcı', 20], ['A', 'Kanal genişliği', F], ['A', 'Kanal derinliği', kd],
    ...(o.mentese ? [['A', 'Menteşe yuvası çapı', 35], ['A', 'Menteşe yuvası derinliği', 13], ['A', 'Yuvanın ortası, alt kenardan', 110]] : []), ...ekM.map((m, i) => ['A', `${String(m.cap).replace('.', ',')} mm deliğin çapı, sol kenardan ${110 + 60 * i} mm`, m.cap]), ['B', 'Boy × en', '150 × 100'], ['C', 'Kısa kolun eni', 80], ['C', 'Uzun kolun eni', 120]];
  return { ad: 'KABUL-LEVHASI', lx, ly, lz, parcalar, ...prg, denetim, kod: kontrolKodu(prg.metin), olculer };
}
