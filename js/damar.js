// Damar devamı: ahşap desenli kapaklarda desen yandaki ve üstteki kapağa kesilmeden sürer. Birlikte duran kapaklar kesim planında tek blok gibi
// yan yana yerleşir; levhada aralarında yalnız freze payı kalır. 3B çizimde de doku blok boyunca kesilmeden gider.
// Kapak arka yüzü yukarıda işlenir: levhada X dolabın altından üstüne, makinenin Y'si dolabın solundan sağına gider (isleme.js); planda Y aşağı baktığı
// için bloktaki en sağdaki kapak en üstte yazar. 3B kütüphaneye bağlı değildir.
import { modulKesimi, modulNumaralari } from './kesim.js';
import { malzemeRenkten } from './malzemeler.js';

export const DAMAR_YON = { '': 'Yok (en az fire)', dikey: 'Üst üste kapak ve çekmecelerde', yatay: 'Yan yana kapaklarda', ikisi: 'Üst üste ve yan yana' };
export const DAMAR_ARALIK = 12; // aradaki boşluk bundan çoksa desen sürdürülmez (mm)
export const damarliMi = (renk, p) => !!malzemeRenkten(renk)?.damar || (!malzemeRenkten(renk)?.dokulu && p.desen?.kapak === 'ahsap');

// Parça kimliği: aynı dolapta ölçüsü aynı parçalardan kaçıncısı. Etiket ve makine programı bloktaki kapağı bununla bulur.
export function kimlikci() {
  const say = new Map();
  return (oda, no, s) => { const a = [oda || '', no, s.malzeme, s.tur || '', s.renk, s.kalinlik, s.ad, s.boy, s.en].join('|'), n = say.get(a) || 0; say.set(a, n + 1); return a + '|' + n; };
}
// Havuzdan parça alır: kimliği yazılıysa kendisini, değilse sıradakini
export function kimAl(dizi, kim, damar) {
  if (!dizi?.length) return undefined;
  const i = kim ? dizi.findIndex(x => x.kim === kim) : damar ? dizi.findIndex(x => !x.kim) : 0;
  return dizi.splice(Math.max(0, i), 1)[0];
}

// Dolabın önden bakışta soldan sağa giden eksendeki başlangıcı ve durduğu düzlem
const sol = m => m.duvar === 'arka' || m.duvar === 'sag' ? m.x : m.duvar === 'sol' || m.duvar === 'on' ? -(m.x + m.w) : [m.x, -(m.z + m.w), -(m.x + m.w), m.z][m.rot || 0];
const duzlem = m => [m.duvar, m.duvar === 'ada' ? (m.rot || 0) + ':' + [m.z + m.d, m.x + m.d, m.z, m.x][m.rot || 0] : (m.one || 0) + m.d].join(':');

// Tek odanın damarlı kapakları. ayar: planAyari() çıktısı (levha ölçüsü bloğun sınırıdır). oda: odanın adı
// Dönen: { bloklar: [{ grup, boy, en, uyeler: [{ m, s, kim, x, y, u, v, dx, dy }] }], tekler: [{ grup, m, s, kim }] } ; u, v: bloğun sol altından gerçek uzaklık (3B), dx, dy: levhadaki yeri
export function damarGruplari(p, ayar, oda = '') {
  const { no, sirali } = modulNumaralari(p), kim = kimlikci(), hepsi = [], tekler = [], bloklar = [];
  const k = ayar.testere, ol = g => ayar.olculer?.[g] || ayar, Wg = g => ol(g).boy - 2 * ayar.kenar, Hg = g => ol(g).en - 2 * ayar.kenar; // malzemeye özel levha ölçüsü olabilir
  for (const m of sirali) {
    const K = modulKesimi(m, p);
    K.parcalar.forEach((s, i) => {
      for (let j = 0; j < s.adet; j++) {
        const id = kim(oda, no[m.id], s), q = K.kaynak[i], b = K.yer[i]?.[j]?.[0];
        if (s.malzeme !== 'Kapak' || !damarliMi(s.renk, p) || ayar.duz.includes([s.malzeme, s.tur || '', s.renk, s.kalinlik].join('|'))) continue;
        const e = { grup: [s.malzeme, s.tur || '', s.renk, s.kalinlik].join('|'), m, s, kim: id };
        const on = q && b && q.tur === 'kapak' && !q.cephe && !q.sekil && b[5] <= 40 && b[2] + b[5] >= m.d && s.boy === Math.round(b[4]) && s.en === Math.round(b[3]) && !m.tip.endsWith('_lkose') && s.boy <= Wg(e.grup) && s.en <= Hg(e.grup);
        if (on) hepsi.push({ ...e, x: b[0], y: b[1], X: sol(m) + b[0], Y: m.y + b[1], d: duzlem(m) }); else tekler.push(e);
      }
    });
  }
  const dikey = ayar.damar === 'dikey' || ayar.damar === 'ikisi', yatay = ayar.damar === 'yatay' || ayar.damar === 'ikisi', yakin = (a, b, t = 1.5) => Math.abs(a - b) <= t, bitisik = v => v > -1 && v <= DAMAR_ARALIK;
  // sütunlar: aynı düzlemde, aynı sol kenar ve ende üst üste duranlar
  hepsi.sort((a, b) => a.X - b.X || a.Y - b.Y);
  const sutunlar = [];
  for (const e of hepsi) {
    const c = dikey && sutunlar.find(c => { const z = c.l[c.l.length - 1]; return z.d === e.d && z.grup === e.grup && yakin(z.X, e.X) && z.s.en === e.s.en && bitisik(e.Y - z.Y - z.s.boy) && c.boy + k + e.s.boy <= Wg(z.grup); });
    if (c) { c.l.push(e); c.boy += k + e.s.boy; } else sutunlar.push({ l: [e], boy: e.s.boy });
  }
  const alt = c => c.l[0].Y, ust = c => { const z = c.l[c.l.length - 1]; return z.Y + z.s.boy; }, siralar = [];
  for (const c of sutunlar) {
    const r = yatay && siralar.find(r => { const z = r.c[r.c.length - 1], a = z.l[0], b = c.l[0]; return a.d === b.d && a.grup === b.grup && yakin(alt(z), alt(c), 3) && yakin(ust(z), ust(c), 3) && bitisik(b.X - a.X - a.s.en) && r.en + k + b.s.en <= Hg(a.grup); });
    if (r) { r.c.push(c); r.en += k + c.l[0].s.en; } else siralar.push({ c: [c], en: c.l[0].s.en });
  }
  for (const r of siralar) {
    if (r.c.length === 1 && r.c[0].l.length === 1) { const { grup, m, s, kim: id } = r.c[0].l[0]; tekler.push({ grup, m, s, kim: id }); continue; }
    const u0 = r.c[0].l[0].X, v0 = Math.min(...r.c.map(alt)), uyeler = [];
    let dy = r.en;
    for (const c of r.c) { let dx = 0; dy -= c.l[0].s.en; for (const e of c.l) { uyeler.push({ m: e.m, s: e.s, kim: e.kim, x: e.x, y: e.y, u: e.X - u0, v: e.Y - v0, dx, dy }); dx += e.s.boy + k; } dy -= k; }
    bloklar.push({ grup: r.c[0].l[0].grup, boy: Math.max(...r.c.map(c => c.boy)), en: r.en, uyeler });
  }
  return { bloklar, tekler };
}

// Kesim planının damarlı satırları: bloklar tek parça gibi, öbürleri kimliğiyle tek tek. Map: grup → [satır]
export function damarSatirlari(p, ayar, oda, ek = '') {
  const G = damarGruplari(p, ayar, oda), M = new Map(), koy = (g, s) => (M.get(g) || M.set(g, []).get(g)).push(s);
  for (const b of G.bloklar) koy(b.grup, { ad: `Damar bloğu ${b.uyeler[0].kim}`, boy: b.boy, en: b.en, adet: 1, don: false, blok: b.uyeler.map(e => ({ ad: e.s.ad + ek, boy: e.s.boy, en: e.s.en, dx: e.dx, dy: e.dy, kim: e.kim })) });
  for (const e of G.tekler) koy(e.grup, { ad: e.s.ad + ek, boy: e.s.boy, en: e.s.en, adet: 1, don: false, kim: e.kim });
  return M;
}
