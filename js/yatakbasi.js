// Yatak başı paneli: yatağın ve komodinlerin arkasındaki duvarı kaplar. Yerini, başucu prizlerini ve denetimini verir.
import { TANIM, yeniModul, yatakMi } from './moduller.js';

export const PRIZ_PAY = 120, PRIZ_BOS = 550; // prizin komodinin üstünden yüksekliği; komodin yoksa yerden yüksekliği (mm)
const komodinMi = m => m.tip === 'gen_komodin';
const yatayBindi = (a, b) => a.x < b.x + b.w - 5 && a.x + a.w > b.x + 5;
// Duvardaki yatak ve ona bitişik komodinler: { yatak, sol, sag, a, b }; yoksa null
export function yatakDizisi(p, duvar, x = null) {
  const l = p.moduller.filter(m => m.duvar === duvar && duvar !== 'ada' && yatakMi(m) && m.tip !== 'gen_ranza' && m.tip !== 'gen_yuksek').sort((a, b) => x == null ? b.w - a.w : Math.abs(a.x + a.w / 2 - x) - Math.abs(b.x + b.w / 2 - x)), y = l[0];
  if (!y) return null;
  const k = p.moduller.filter(m => m.duvar === duvar && komodinMi(m)), sol = k.find(m => Math.abs(m.x + m.w - y.x) <= 80), sag = k.find(m => Math.abs(y.x + y.w - m.x) <= 80);
  return { yatak: y, sol, sag, a: sol ? sol.x : y.x, b: sag ? sag.x + sag.w : y.x + y.w };
}
// Paneli yatağın arkasına ortalar: komodinleri de örter, pencere varsa altında biter. Duvarda yatak yoksa false
export function baslikYeri(p, m, duvar) {
  const d = [duvar, 'arka', 'sol', 'sag', 'on'].find(d => yatakDizisi(p, d)); if (!d) return false;
  const D = yatakDizisi(p, d, m.duvar === d && m.w ? m.x + m.w / 2 : null);
  m.duvar = d; m.x = D.a; m.w = D.b - D.a; m.y = 0;
  const alt = Math.min(p.oda.h, ...p.moduller.filter(o => o.duvar === d && o.tip === 'pencere' && yatayBindi(o, m)).map(o => o.y)); m.h = Math.min(m.h, alt);
  m.one = 0; delete m.one;
  return true;
}
// Başucuna iki priz: komodinin üstüne, komodin yoksa yatağın kenarının dışına. Yanında priz olan taraf atlanır. Dönen: yeni prizler
export function basucuPrizleri(p, m) {
  const D = yatakDizisi(p, m.duvar, m.x + m.w / 2); if (!D) return [];
  const yeni = [], w = TANIM.priz.w;
  for (const [k, orta] of [[D.sol, D.sol ? D.sol.x + D.sol.w / 2 : D.yatak.x - 120], [D.sag, D.sag ? D.sag.x + D.sag.w / 2 : D.yatak.x + D.yatak.w + 120]]) {
    const x = Math.round(orta - w / 2), y = k ? k.y + k.h + PRIZ_PAY : PRIZ_BOS;
    if (x < m.x + 10 || x + w > m.x + m.w - 10 || y + w > m.y + m.h - 20) continue;
    if (p.moduller.some(o => (o.tip === 'priz' || o.tip === 'anahtar') && o.duvar === m.duvar && Math.abs(o.x - x) < 250 && o.y < m.y + m.h && o.y > (k ? k.h : 300))) continue;
    yeni.push({ ...yeniModul('priz'), duvar: m.duvar, x, y });
  }
  return yeni;
}
// Denetim: [[mesaj, tür]]
export function baslikDenetimi(p, m) {
  const out = [], D = yatakDizisi(p, m.duvar, m.x + m.w / 2);
  if (!D) return [['duvarında yatak yok; yatağı koyunca “Yatağa ortala” düğmesi paneli yerine getirir.', 'bilgi']];
  if (m.x > D.yatak.x + 5 || m.x + m.w < D.yatak.x + D.yatak.w - 5) out.push(['yatağın eninden kısa kalıyor; “Yatağa ortala” düğmesine basın.', 'uyari']);
  else for (const k of [D.sol, D.sag]) if (k && yatayBindi(k, m) && (k.x < m.x - 5 || k.x + k.w > m.x + m.w + 5)) { out.push(['bir komodinin ortasında bitiyor; komodinin yarısı duvara, yarısı panele dayanır. “Yatağa ortala” düğmesine basın.', 'uyari']); break; }
  if (m.y + m.h < D.yatak.y + D.yatak.h + 50) out.push([`panelin üstü yatağın kendi başlığından yalnız ${Math.round(m.y + m.h - D.yatak.y - D.yatak.h)} mm yüksek; paneli yükseltin ya da yatağın başlığını alçaltın.`, 'bilgi']);
  if (basucuPrizleri(p, m).length) out.push(['başucunda priz yok; telefon ve lamba için “Başucu prizlerini koy” düğmesini kullanın.', 'bilgi']);
  return out;
}
