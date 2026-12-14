// Görünürlük (göz ikonu): çizimdeki duvar, tavan, kapı, pencere, dolap ve öbür öğelerin gizlenip yeniden gösterilmesi.
// Yalnızca ekrandaki çizimi etkiler: gizlenen öğe projeden silinmez; teknik çizimde, kesim listesinde, CNC dosyasında ve teklifte yer alır.
// Gizliler bir kümede (Set) tutulur: modüllerin kimliği ve aşağıdaki yapı anahtarları. Küme projeye yazılmaz (ana.js'te oda başına, oturumluktur).
// Bu dosyada ekran kodu yoktur; hesaplar sınanabilir.
import { TANIM } from './moduller.js';
import { DUVARLAR, DUVAR_LISTE, xEksenli } from './yerlesim.js';

// Modül olmayan, çizimde kendiliğinden kurulan öğeler
export const YAPI = {
  ...Object.fromEntries(DUVAR_LISTE.map(d => ['duvar:' + d, DUVARLAR[d]])),
  tavan: 'Tavan', zemin: 'Zemin', tezgah: 'Tezgah', arasi: 'Tezgah arası kaplama', tac: 'Taç', supurgelik: 'Oda süpürgeliği', adaEk: 'Ada paneli ve bar',
};
export const yapiMi = a => Object.hasOwn(YAPI, a || '');
// Çizimde tıklanarak ya da listeden seçilebilen yüzeyler (vurgusu çizilir)
export const yuzeyMi = a => a === 'tavan' || a === 'zemin' || /^duvar:/.test(a || '');

// Duvar gizlenince ona gömülü kapı, pencere ve niş de gizlenir (havada kalmasınlar); dolaplar kalır
export const duvarEkleri = (p, anahtar) => {
  const d = /^duvar:(.+)$/.exec(anahtar || '')?.[1];
  return d ? p.moduller.filter(m => m.duvar === d && ['kapi', 'pencere', 'nis'].includes(m.tip)).map(m => m.id) : [];
};

// Göz düğmesi: anahtarlardan biri bile gizliyse hepsi gösterilir, hiçbiri gizli değilse hepsi gizlenir. Dönen: sonuçta gizli mi
export function gozCevir(p, kume, anahtarlar) {
  const gizle = !anahtarlar.some(a => kume.has(a));
  for (const a of anahtarlar.flatMap(x => [x, ...duvarEkleri(p, x)])) if (gizle) kume.add(a); else kume.delete(a);
  return gizle;
}

const GRUP_ADI = { kapi: 'Kapılar', pencere: 'Pencereler' };
const LAMBA = new Set(['sarkit', 'spot', 'plafonyer']);
// Modülün listedeki satırı: [bölüm, satır adı]
function satirYeri(m) {
  const t = TANIM[m.tip];
  if (GRUP_ADI[m.tip]) return ['Oda', GRUP_ADI[m.tip]];
  if (t.sinif === 'yapi') return ['Oda', 'Kolon, kiriş, niş'];
  if (LAMBA.has(m.tip)) return ['Eşya', 'Lambalar'];
  if (t.sinif === 'dekor') return ['Eşya', 'Masa, sandalye ve öbür eşya'];
  if (t.grup === 'Ölçü ve not') return ['Eşya', 'Notlar ve ölçü çizgileri'];
  if (t.sinif === 'tesisat') return ['Oda', 'Tesisat noktaları'];
  if (t.grup === 'Cihazlar' || t.grup === 'Bitiş parçaları') return ['Dolaplar', t.grup];
  return ['Dolaplar', t.sinif === 'ust' ? 'Üst dolaplar' : t.sinif === 'boy' ? 'Boy dolaplar' : 'Alt dolaplar'];
}
const SIRA = ['Pencereler', 'Kapılar', 'Kolon, kiriş, niş', 'Tesisat noktaları', 'Alt dolaplar', 'Üst dolaplar', 'Boy dolaplar', 'Cihazlar', 'Bitiş parçaları', 'Masa, sandalye ve öbür eşya', 'Lambalar', 'Notlar ve ölçü çizgileri'];

export const modulAdi = m => `${TANIM[m.tip].ad} · ${Math.round(m.w)} · ${m.duvar === 'ada' ? 'serbest' : DUVARLAR[m.duvar]}`;

// Görünürlük penceresinin satırları: [{ baslik, satirlar: [{ ad, anahtarlar, adet, gizli, tekler: [{ id, ad }] }] }]
// Projede bulunmayan tür listeye girmez. tekler: yalnızca bir bölümü gizli olan satırda, gizli öğelerin kendileri.
// yapilar: çizimde kurulan ek öğeler (tezgah, taç…); var olanları çağıran bildirir
export function gorunurlukListesi(p, kume, yapilar = {}) {
  const yapi = a => ({ ad: YAPI[a], anahtarlar: [a], adet: 1, gizli: kume.has(a) ? 1 : 0, tekler: [] });
  const bolum = { Oda: [...DUVAR_LISTE.map(d => yapi('duvar:' + d)), yapi('tavan'), yapi('zemin')], Dolaplar: [], Eşya: [] };
  const satir = new Map();
  for (const m of p.moduller) {
    const [b, ad] = satirYeri(m);
    let s = satir.get(ad);
    if (!s) satir.set(ad, s = { b, ad, anahtarlar: [], adet: 0, gizli: 0, tekler: [] });
    s.anahtarlar.push(m.id); s.adet++;
    if (kume.has(m.id)) { s.gizli++; s.tekler.push({ id: m.id, ad: modulAdi(m) }); }
  }
  for (const ad of SIRA) {
    const s = satir.get(ad);
    if (!s) continue;
    if (s.gizli === s.adet) s.tekler = []; // hepsi gizli: satırın gözü yeter
    const { b, ...r } = s;
    bolum[b].push(r);
  }
  if (yapilar.supurgelik) bolum.Oda.push(yapi('supurgelik'));
  for (const a of ['tezgah', 'arasi', 'tac', 'adaEk']) if (yapilar[a]) bolum.Dolaplar.push(yapi(a));
  return Object.entries(bolum).filter(([, s]) => s.length).map(([baslik, satirlar]) => ({ baslik, satirlar }));
}

// Projede karşılığı olan gizli öğe sayısı (silinmiş modüller sayılmaz)
export const gizliSay = (p, kume) => [...kume].filter(yapiMi).length + p.moduller.filter(m => kume.has(m.id)).length;

// Işının odadan çıktığı yüzey. Duvarlar yalnızca içeriden görünür; oda dışbükey bir kutu olduğu için ekranda görünen yüzey,
// ışının odadan çıktığı yüzeydir. o: ışının başı, d: yönü (mm ekseninde). Dönen: 'duvar:arka' …, 'tavan', 'zemin' ya da null (oda ıskalandı)
export function cikisYuzeyi(o, d, p) {
  const { w: W, d: D, h: H } = p.oda;
  let giris = 0, cikis = Infinity, ad = null;
  for (const [k, boy, az, cok] of [['x', W, 'duvar:sol', 'duvar:sag'], ['y', H, 'zemin', 'tavan'], ['z', D, 'duvar:arka', 'duvar:on']]) {
    if (Math.abs(d[k]) < 1e-9) { if (o[k] < 0 || o[k] > boy) return null; continue; }
    const t0 = -o[k] / d[k], t1 = (boy - o[k]) / d[k];
    giris = Math.max(giris, Math.min(t0, t1));
    if (Math.max(t0, t1) < cikis) { cikis = Math.max(t0, t1); ad = d[k] > 0 ? cok : az; }
  }
  if (!ad || cikis <= giris) return null;
  if (!/^duvar:/.test(ad)) return ad;
  // eğimli ve asma tavan duvarın üst kısmını örter: oraya denk gelen nokta tavandır
  const n = { x: o.x + d.x * cikis, y: o.y + d.y * cikis, z: o.z + d.z * cikis }, eg = p.ayar?.egim;
  if (p.ayar?.asmaTavan && n.y > H - 150) return 'tavan';
  if (eg?.duvar) {
    const x = eg.duvar === 'sol' || eg.duvar === 'sag', uzak = { arka: n.z, on: D - n.z, sol: n.x, sag: W - n.x }[eg.duvar], mes = Math.min(eg.mesafe, x ? W : D);
    if (uzak < mes && n.y > eg.dusuk + (H - eg.dusuk) * uzak / mes) return 'tavan';
  }
  return ad;
}

// Yüzeyin dört köşesi (mm, oda ekseninde); pay: odanın içine doğru kaydırma (vurgu yüzeyin hemen önünde çizilsin)
export function yuzeyKoseleri(anahtar, oda, pay = 0) {
  const { w: W, d: D, h: H } = oda;
  if (anahtar === 'zemin' || anahtar === 'tavan') { const y = anahtar === 'zemin' ? pay : H - pay; return [[0, y, 0], [W, y, 0], [W, y, D], [0, y, D]]; }
  const ad = anahtar.slice(6), v = { arka: pay, on: D - pay, sol: pay, sag: W - pay }[ad];
  return xEksenli(ad) ? [[0, 0, v], [W, 0, v], [W, H, v], [0, H, v]] : [[v, 0, 0], [v, 0, D], [v, H, D], [v, H, 0]];
}
