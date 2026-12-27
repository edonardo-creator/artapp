// Açılış denetimi: kapak ve çekmeceler açılırken duvara, komşu dolaba ya da onun kulpuna çarpıyor mu?
// Kapak menteşesinin çevresinde 2 derecelik adımlarla döndürülür, çekmece 10 mm'lik adımlarla çekilir; ön yüzün ve kulpun üstündeki noktalar engellerle karşılaştırılır.
// Yukarı açılan (kalkar), katlanan ve köşe kapakları denetlenmez. 3B kütüphaneye bağlı değildir.
import { TANIM, TEZGAH_K, TEZGAH_TASMA, IC_CEKMELI, ozelYerlesim, AGACLI, parcalar, duvarYatakOlcu } from './moduller.js';
import { kutu, yerelKutu, yerelNokta, engelMi } from './yerlesim.js';

export const ACI_YETER = 80, ACI_IC = 90, PAY_COK = 120; // kapak en az bu kadar açılmalı; içinde çekmeli donanım varsa tam 90°; aranan en geniş dolgu payı (mm)
const DOLAP = m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif) && !['panel_yatay', 'kapama_kavis', 'dolgu', 'panel_yan'].includes(m.tip);
export const cekmeBoyu = d => Math.min(500, Math.max(200, Math.floor((d - 50) / 50) * 50)); // çekmecenin dışarı çıkan boyu: ray boyu kadar

// Bir modülün öbürlerine engel olan kutuları (oda koordinatı)
function engelKutulari(m, oda) {
  if (engelMi(m)) return [{ ...kutu(m, oda), ne: TANIM[m.tip].ad.toLocaleLowerCase('tr'), id: m.id }];
  if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif) || m.tip === 'sal_kitapmer') return []; // rayda kayan merdiven kenara çekilir
  const ad = TANIM[m.tip].ad, L = [], P = parcalar(m).filter(q => !q.sekil && q.sx > 0), koy = (q, ne) => L.push({ ...yerelKutu(m, oda, q.x, q.x + q.sx, q.z, q.z + q.sz), y0: m.y + q.y, y1: m.y + q.y + q.sy, ne, id: m.id });
  if (m.tip.endsWith('_lkose')) for (const q of P) koy(q, q.tur === 'kulp' ? `“${ad}” kulpuna` : `“${ad}” dolabına`); // köşe dolabının önü boştur: kare kutu sayılmaz
  else {
    const on = Math.max(m.d, ...P.filter(q => q.tur === 'kapak').map(q => q.z + q.sz));
    L.push({ ...yerelKutu(m, oda, 0, m.w, 0, on), y0: m.y, y1: m.y + m.h, ne: `“${ad}” dolabına`, id: m.id });
    for (const q of P) if (q.tur === 'kulp' || (/kulp/i.test(q.ad) && q.z >= m.d)) koy(q, `“${ad}” kulpuna`);
  }
  if (TANIM[m.tip].tezgah) L.push({ ...yerelKutu(m, oda, 0, m.w, 0, m.d + TEZGAH_TASMA), y0: m.y + m.h, y1: m.y + m.h + TEZGAH_K, ne: 'tezgaha', id: m.id });
  return L;
}

// Modülün açılan önleri: [{ tur: 'kapak' | 'duser' | 'cekmece', q, kulp: [parça] }]
export function acilanOnler(m) {
  const P = parcalar(m), L = [];
  if (m.tip === 'gen_duvaryatak') return L; // yatak öne iner: yatakInis
  for (const q of P) {
    if (q.sekil || q.tur !== 'kapak' || !(q.sz <= 40) || q.sx < 60) continue;
    const ayni = o => o.tur === 'kulp' && !o.sekil && o.x >= q.x - 1 && o.x + o.sx <= q.x + q.sx + 1 && o.y >= q.y - 40 && o.y + o.sy <= q.y + q.sy + 40, kulp = P.filter(ayni);
    if (q.ac && ['sol', 'sag', 'alt'].includes(q.ac.yon)) L.push({ tur: q.ac.yon === 'alt' ? 'duser' : 'kapak', q, kulp });
    else if (q.cek && /[Çç]ekmece/.test(q.ad)) L.push({ tur: 'cekmece', q, kulp });
  }
  return L;
}

// Duvar yatağı inerken ve açıkken nereye değiyor: { erim: dolabın önünden yatağın ucuna (mm), bos: ayak ucunda kalan boşluk, ne: çarptığı şey ya da null }
export function yatakInis(m, p) {
  const O = duvarYatakOlcu(m), R = O.ustu - O.py, son = O.pz + R, { oda } = p; let ne = null, kim = null, bos = Infinity;
  const E = p.moduller.filter(o => o.id !== m.id && o.tip !== 'sal_kitapmer' && (engelMi(o) || ['alt', 'ust', 'boy', 'yapi'].includes(TANIM[o.tip]?.sinif) || o.tip === 'sarkit') && !['kapi', 'pencere', 'nis', 'girinti'].includes(o.tip)).map(o => ({ o, k: kutu(o, oda) }));
  const serit = (z0, z1) => yerelKutu(m, oda, 2, m.w - 2, z0, z1), kes = (a, k) => a.x0 < k.x1 - 2 && a.x1 > k.x0 + 2 && a.z0 < k.z1 - 2 && a.z1 > k.z0 + 2, disi = a => a.x0 < -1 || a.z0 < -1 || a.x1 > oda.w + 1 || a.z1 > oda.d + 1;
  for (let z = m.d + 30; z < son + 1500; z += 25) {
    const a = serit(z, z + 25), acik = z < son, ust = acik ? O.py + Math.sqrt(Math.max(0, R * R - (z - O.pz) ** 2)) : 1800;
    const c = disi(a) ? { ne: 'duvara' } : E.find(({ o, k }) => kes(a, k) && o.y + (o.h || 0) > (acik ? O.alt - 5 : 0) && o.y < m.y + ust);
    if (!c) continue;
    if (acik) { ne = c.ne || `“${TANIM[c.o.tip].ad}” modülüne`; kim = c.o?.id || null; } else bos = Math.max(0, Math.round(z - son));
    break;
  }
  return { erim: Math.round(son - m.d), bos: ne ? 0 : bos, ne, kim };
}

const icinde = (k, x, z) => x > k.x0 + 2 && x < k.x1 - 2 && z > k.z0 + 2 && z < k.z1 - 2;
// Bir ön yüz nereye kadar açılıyor: { yol (° ya da mm), tam, ne } ; ne: çarptığı şey ya da null
function dene(m, e, oda, E) {
  const { q, kulp } = e, y0 = m.y + q.y + 2, y1 = m.y + q.y + q.sy - 2, dikey = k => k.y0 < y1 && k.y1 > y0;
  const engel = E.filter(k => k.id !== m.id && dikey(k)), carp = (lx, lz) => {
    const [x, z] = yerelNokta(m, oda, lx, lz);
    if (x < -1 || z < -1 || x > oda.w + 1 || z > oda.d + 1) return { ne: 'duvara', id: null };
    return engel.find(k => icinde(k, x, z)) || null;
  };
  const cikinti = Math.max(0, ...kulp.map(o => o.z + o.sz - q.z - q.sz)), on = q.z + q.sz;
  if (e.tur !== 'kapak') {
    const tam = e.tur === 'duser' ? q.sy : cekmeBoyu(m.d), xs = [];
    for (let x = q.x + 1; x < q.x + q.sx - 1; x += 20) xs.push(x);
    xs.push(q.x + q.sx - 1);
    const ks = e.tur === 'duser' ? [] : kulp.flatMap(o => [o.x, o.x + o.sx / 2, o.x + o.sx]);
    for (let s = 0; s <= tam; s += 10) {
      const c = xs.map(x => carp(x, on + s)).find(Boolean) || ks.map(x => carp(x, on + cikinti + s)).find(Boolean);
      if (c) return { yol: Math.max(0, s - 10), tam, ne: c.ne, kim: c.id };
    }
    return { yol: tam, tam, ne: null };
  }
  const sol = q.ac.yon === 'sol', eks = q.ac.x, uz = sol ? q.x + q.sx - eks : eks - q.x, yon = sol ? 1 : -1, tam = 90, nok = [];
  for (let r = 40; r < uz; r += 20) nok.push([r, 0]);
  nok.push([uz - 1, 0]);
  for (const o of kulp) for (const x of [o.x, o.x + o.sx]) nok.push([Math.abs(x - eks), q.sz + cikinti]); // kulpun dış yüzü
  for (let a = 4; a <= tam; a += 2) {
    const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180);
    const v = nok.map(([r, h]) => carp(eks + yon * (r * c - h * s), q.ac.z + r * s + h * c)).find(Boolean);
    if (v) return { yol: a - 2, tam, ne: v.ne, kim: v.id };
  }
  return { yol: tam, tam, ne: null };
}

const icCekmeli = m => { try { return AGACLI.has(m.tip) && ozelYerlesim(m).some(o => IC_CEKMELI.has(o.don)); } catch { return false; } };
const eksik = (m, s, tur, ic) => !!s.ne && (tur === 'kapak' ? s.yol < (ic ? ACI_IC : ACI_YETER) : s.yol < s.tam);

// Tam açılamayan ön yüzler: modül başına en kötüsü. [{ id, tur, yol, tam, ne, cozum: 'mentese' | 'pay' | '', pay }]
export function acilisSorunlari(p) {
  const { oda } = p, M = p.moduller.filter(DOLAP), E = p.moduller.flatMap(m => engelKutulari(m, oda)), out = [];
  for (const m of M) {
    const ic = icCekmeli(m), kotu = (k, sinir = null) => {
      let en = null;
      for (const e of acilanOnler(k)) { const s = dene(k, e, oda, sinir || E); if (eksik(k, s, e.tur, ic) && (!en || s.yol / s.tam < en.yol / en.tam)) en = { ...s, tur: e.tur }; }
      return en;
    };
    const s = kotu(m);
    if (!s) continue;
    const r = { id: m.id, tip: m.tip, tur: s.tur, yol: s.yol, tam: s.tam, ne: s.ne, cozum: '', pay: 0 };
    const ters = { ...m, mentese: m.mentese === 'sag' ? 'sol' : 'sag' };
    if (s.tur === 'kapak' && m.mentese && !kotu(ters)) { r.cozum = 'mentese'; r.yeni = ters.mentese; }
    else if (m.duvar !== 'ada') for (let d = 10; d <= PAY_COK && !r.pay; d += 10) for (const y of [d, -d]) if (!kotu({ ...m, x: m.x + y }, E.filter(k => k.id === s.kim))) { r.cozum = 'pay'; r.pay = d; r.yon = Math.sign(y); break; }
    out.push(r);
  }
  return out;
}

export function acilisMaddeleri(p) {
  return acilisSorunlari(p).map(s => {
    const ne = s.tur === 'cekmece' ? 'çekmece' : 'kapak', cozum = s.cozum === 'mentese' ? ` Menteşeyi ${s.yeni === 'sag' ? 'sağa' : 'sola'} alın.` : s.cozum === 'pay' ? ` Araya yaklaşık ${s.pay} mm dolgu koyun.` : ' Önündeki boşluğu artırın.';
    const duzelt = s.cozum === 'mentese' ? { degis: { mentese: s.yeni }, yazi: 'Menteşeyi çevir' } : s.cozum === 'pay' ? { x: [s.yon * s.pay, s.yon * (s.pay + 10)], yazi: `${s.pay} mm kaydır` } : null;
    return { tur: 'uyari', id: s.id, ...(duzelt ? { duzelt } : null), mesaj: `${TANIM[s.tip].ad}: ${ne} açılırken ${s.ne} çarpıyor, ${s.tur === 'kapak' ? `en çok ${s.yol}° açılır` : `${s.tam} mm yerine ${s.yol} mm açılır`}.${cozum}` };
  });
}
