// TV ünitesi kuralları: ekran ölçüleri, oturarak izleme yüksekliği, arka panelin önündeki modüllerin öne gelme payı ve denetim uyarıları.
// 3B kütüphaneye bağlı değildir.
import { rafArkasi } from './kitaplik.js';
import { kitapMerMi, lambriMi, TANIM, KAPAK_K, AGACLI, ozelYerlesim } from './moduller.js';
import { kutu, yon, panelCifti, kaplamaMi } from './yerlesim.js';

// Ekran boyu (inç): [genişlik, yükseklik (mm), yaklaşık ağırlık (kg), arka vida aralığı]. Yaygın modellerin yaklaşık ölçüsüdür; askı ve niş için cihazın kendi ölçüsü esastır.
export const TV_INC = { 43: [965, 560, 9, '200 × 200'], 50: [1120, 645, 12, '200 × 200'], 55: [1230, 710, 14, '300 × 200'], 65: [1450, 832, 21, '400 × 300'], 75: [1670, 960, 31, '400 × 400'], 85: [1900, 1090, 42, '600 × 400'] };
export const IZLEME = { orta: 1050, alt: 850, ust: 1300, uzaklik: 1.67, enYakin: 1.2 }; // ekran ortasının yerden yüksekliği (mm); izleme uzaklığı = köşegen × kat
export const TV_ESIK = { duserEn: 900, duserBoy: 500, kalkarEn: 1200, cihazDerin: 330, rafDerin: 300, rafUzun: 1500 };
export const tvInci = m => Object.keys(TV_INC).find(i => Math.abs(TV_INC[i][0] - m.w) <= 12 && Math.abs(TV_INC[i][1] - m.h) <= 12) || '';
export const tvKosegen = m => Math.hypot(m.w, m.h);
// Ekranın alt kenarı: ortası göz hizasında, altındaki dolabın üstünden en az 80 mm yukarıda
export const tvKotu = (h, alt = 0) => Math.round(Math.max(alt + 80, IZLEME.orta - h / 2) / 10) * 10;
export function tvOlcuVer(m, inc) {
  const o = TV_INC[inc];
  if (!o) return;
  m.x = Math.max(0, Math.round(m.x + (m.w - o[0]) / 2)); m.y = Math.max(0, Math.round(m.y + (m.h - o[1]) / 2));
  [m.w, m.h] = o;
}
export const ustKotu = m => m.y + m.h + (m.ustu === 'tabla' ? KAPAK_K : m.ustu === 'minder' ? 100 : 0); // dolabın üstü, kapama tablasıyla
const ayniYer = (a, b) => a.x < b.x + b.w - 5 && a.x + a.w > b.x + 5 && a.y < b.y + b.h - 5 && a.y + a.h > b.y + 5;
// TV altına gelen dolap: duvardaki alt sınıf modül
export const tvAlti = (p, m) => p.moduller.find(o => o.id !== m.id && o.duvar === m.duvar && TANIM[o.tip].sinif === 'alt' && o.x < m.x + m.w - 5 && o.x + o.w > m.x + 5 && o.y + o.h <= m.y + 5);
// Priz ve anahtar da lambrinin yüzünde görünür. Panelin önündeki dolap, raf ve televizyon panel kalınlığı kadar öne gelir (m.one). Panel yoksa alan silinir: öteki projeler değişmez.
export function panelOtur(p) {
  const paneller = p.moduller.filter(m => kaplamaMi(m) && m.duvar !== 'ada');
  for (const m of p.moduller) {
    const one = Math.max(0, ...paneller.filter(q => (panelCifti(m, q) || (lambriMi(q) && q.duvar === m.duvar && (m.tip === 'priz' || m.tip === 'anahtar'))) && ayniYer(m, q)).map(q => q.d));
    if (kitapMerMi(m)) { const d = Math.max(0, ...rafArkasi(p, m).map(o => o.d + (o.one || 0))); if (d) m.one = d; else delete m.one; continue; } // merdiven önündeki dolapların önünde durur
    if (one) m.one = one; else if ('one' in m) delete m.one;
  }
}
// Yeni eklenen televizyon ya da arka panel: duvardaki TV dolabının üstüne ortalanır. Uygun dolap yoksa false
export function tvYeri(p, m) {
  const alt = p.moduller.find(o => o.duvar === m.duvar && (/^tv_(alt|asma|cekmece|somine)$/.test(o.tip) || o.tip === 'alt_tv') && !p.moduller.some(q => q.tip === m.tip && q.duvar === o.duvar && q.x < o.x + o.w && q.x + q.w > o.x));
  if (!alt) return false;
  const ust = ustKotu(alt);
  if (m.tip === 'tv_panel') { m.x = alt.x; m.w = alt.w; m.y = ust; m.h = Math.max(500, Math.min(m.h, p.oda.h - ust - 50)); }
  else { m.x = Math.max(0, Math.round(alt.x + (alt.w - m.w) / 2)); m.y = tvKotu(m.h, ust); }
  return true;
}

export function tvMaddeleri(p) {
  const M = [], E = TV_ESIK;
  for (const m of p.moduller) {
    const ad = TANIM[m.tip].ad, ekle = (mesaj, tur = 'uyari') => { if (!M.some(o => o.mesaj === `${ad}: ${mesaj}` && o.id === m.id)) M.push({ tur, mesaj: `${ad}: ${mesaj}`, id: m.id }); };
    if (m.tip === 'tv' && m.duvar !== 'ada') {
      const orta = Math.round(m.y + m.h / 2), alt = tvAlti(p, m), k = kutu(m, p.oda), y = yon(m);
      if (orta < IZLEME.alt || orta > IZLEME.ust) ekle(`ekranın ortası yerden ${orta} mm; oturarak izlemek için ${IZLEME.alt}–${IZLEME.ust} mm arası önerilir.`);
      if (alt && alt.w < m.w) ekle(`altındaki dolaptan ${Math.round(m.w - alt.w)} mm geniş; dolabı genişletin ya da küçük ekran seçin.`);
      const uzak = y === 0 ? p.oda.d - k.z1 : y === 1 ? p.oda.w - k.x1 : y === 2 ? k.z0 : k.x0, goz = uzak - 500, kos = tvKosegen(m); // koltukta oturanın gözü karşı duvardan yaklaşık 500 mm önde
      if (goz < kos * IZLEME.enYakin) ekle(`karşı duvara dayalı koltuktan izleme uzaklığı yaklaşık ${Math.max(0, Math.round(goz / 100) / 10).toLocaleString('tr-TR')} m; bu ekran için ${(Math.round(kos * IZLEME.uzaklik / 100) / 10).toLocaleString('tr-TR')} m dolayı rahattır.`, 'bilgi');
      if (alt && AGACLI.has(alt.tip) && ozelYerlesim(alt).hucreler.some(o => o.don === 'somine')) ekle('altında elektrikli şömine var: sıcak havayı önden ve aşağıdan veren model seçin, cihazın montaj kılavuzundaki üst boşluğa uyun.', 'bilgi');
    }
    if (m.tip === 'tv_raf') {
      if (m.d > E.rafDerin) ekle(`derinlik ${m.d} mm; gizli askılı rafta ${E.rafDerin} mm'den derini öne doğru eğilir.`);
      if (m.w > E.rafUzun) ekle(`uzunluk ${m.w} mm; ${E.rafUzun} mm'den uzun raf için iki parça önerilir.`);
    }
    if (AGACLI.has(m.tip)) for (const o of ozelYerlesim(m).hucreler) {
      const g = Math.round(o.x1 - o.x0), h = Math.round(o.y1 - o.y0);
      if (o.ortulu) continue;
      if (o.tur === 'duser' && (g > E.duserEn || h > E.duserBoy)) ekle(`düşer kapak ${g} × ${h} mm; ${E.duserEn} × ${E.duserBoy} mm'den büyüğü ağırlaşır ve sarkar, bölmeyi ikiye ayırın.`);
      if (o.tur === 'kalkar' && g > E.kalkarEn) ekle(`kalkar kapak ${g} mm geniş; ${E.kalkarEn} mm'den sonra kapak esner, bölmeyi ikiye ayırın.`);
      if (/^tv_(alt|asma|cekmece|somine)$/.test(m.tip) && o.tur === 'acik' && !o.don && m.d - 20 < E.cihazDerin) ekle(`açık gözün derinliği yaklaşık ${m.d - 20} mm; alıcı ve oyun konsolu kablosuyla en az ${E.cihazDerin} mm ister.`);
      if (o.don === 'somine' && (g < 600 || h < 400)) ekle(`şömine gözü ${g} × ${h} mm; bu ölçüye uyan cihaz bulunduğunu kesmeden önce doğrulayın.`);
    }
  }
  return M;
}
