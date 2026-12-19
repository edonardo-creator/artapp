// Kulpun kapak üstündeki yeri: kullanıcının seçtiği köşe, kenar uzaklıkları ve duruş (dikey, yatay). Çizim, teknik resim ve CNC delikleri
// aynı parçalardan üretildiği için yer tek yerde, parça üreticisinin sonunda (moduller.js parcalar) uygulanır. Bu dosya yalnızca hesaptır.
//
// Ayarın taşındığı yerler (kulpYer alanı), önce gelen geçerlidir:
//   modül.kulpYer.tek[anahtar]   yalnız o kapak (anahtar: tür + sıra, ör. kapak1, cekmece0). Özel modülde bölmenin kendisindedir (satirlar[i].kulpYer.tek)
//   bölme.kulpYer[tür]           özel modülün o bölmesindeki ön yüzler
//   modül.kulpYer[tür]           modülün o türdeki bütün ön yüzleri
//   ayar.kulpYer[sınıf][tür]     projedeki bütün alt | ust | boy dolaplar (kendi ayarı olmayanlar; sonradan eklenenler dahil)
// Hiçbiri yoksa kulp öteden beri durduğu yerdedir.
//
// Bir yer: { yan, dik, yanPay, dikPay, yon }
//   yan   tutma (menteşenin karşı kenarı) | mentese | sol | sag | orta      dik   el (kulbun alışılmış kenarı: alt dolapta üst, üst dolapta alt)
//   | ters (öbür kenar) | ust | alt | orta. "tutma" ve "el" sayesinde çift kapakta, boy dolapta ve başka dolaplarda ayar kendiliğinden simetrik olur.
//   yanPay, dikPay   o kenardan uzaklık (mm): kulbun boyu yönünde ucuna, enine yönde ortasına kadar; düğme kulpta iki yönde de ortasına kadar
//   yon   dikey | yatay | yok (ön yüzün alışılmış duruşu)
import { kulpBilgisi, kulpEni } from './kulplar.js';

export const KULP_TURLERI = { kapak: 'Kapaklar', kalkar: 'Yukarı açılan kapak', duser: 'Aşağı açılan kapak', cekmece: 'Çekmeceler', makine: 'Makine önü' };
const YAN = new Set(['tutma', 'mentese', 'sol', 'sag', 'orta']), DIK = new Set(['el', 'ters', 'ust', 'alt', 'orta']), YON = new Set(['dikey', 'yatay']);
export const PAY_UC = 40, PAY_EN = 34; // verilmemiş uzaklıklar: kulbun ucu 40, ortası 34 mm (öteden beri kullanılan kapak kulpu yeri)
const pay = v => v === '' || v == null || !Number.isFinite(Number(v)) ? null : Math.max(0, Math.min(3000, Math.round(Number(v) * 10) / 10));

// Kayıttan gelen yer: tanınmayan değerler atılır; hiçbir şey kalmazsa null
export function yerTemiz(y) {
  if (!y || typeof y !== 'object') return null;
  if (!YAN.has(y.yan) || !DIK.has(y.dik)) return null;
  const t = { yan: y.yan, dik: y.dik }, a = pay(y.yanPay), b = pay(y.dikPay);
  if (a != null) t.yanPay = a;
  if (b != null) t.dikPay = b;
  if (YON.has(y.yon)) t.yon = y.yon;
  return t;
}
// Geçerli ayar ve nereden geldiği: { yer, kaynak: 'tek' | 'bolme' | 'modul' | 'proje' } ya da null
export function yerBul(tur, anahtar, sahip, modul, proje) {
  for (const [kaynak, y] of [['tek', sahip?.tek?.[anahtar]], ['bolme', sahip !== modul ? sahip?.[tur] : null], ['modul', modul?.[tur]], ['proje', proje?.[tur]]]) { const t = yerTemiz(y); if (t) return { yer: t, kaynak }; }
  return null;
}

export const noktasalMi = kod => ['knob', 'ring'].includes(kulpBilgisi(kod).bicim);
// Kulpun ön yüzdeki boyu: katalogdaki boy (temel çubuk kapakta 160, yatay ön yüzde 200; boy kulp kenardan kenara); kapağa sığmazsa kısalır
export function kulpBoyu(kod, tur, uzun) {
  const b = kulpBilgisi(kod);
  if (noktasalMi(kod)) return kulpEni(kod);
  if (b.bicim === 'boy') return Math.max(30, uzun - 24);
  return Math.max(30, Math.min(kod === 'cubuk' ? (tur === 'kapak' ? 160 : 200) : b.boy || 160, uzun - 10));
}
export const sigarMi = (kod, uzun) => noktasalMi(kod) || kulpBilgisi(kod).bicim === 'boy' || (kulpBilgisi(kod).boy || 160) <= uzun - 10;

// Ön yüzün düzleminde kulpun yeri. o: { tur, kod, dikey (alışılmış duruş), panel: { X0, Y0, X1, Y1 }, el: 'ust' | 'alt' | 'orta', solda (tutma kenarı solda mı) }
// Dönen: { cx, cy, L, dikey, en } (kulbun ortası, boyu, duruşu, eni)
export function kulpKonumu(yer, { tur, kod, dikey, panel: { X0, Y0, X1, Y1 }, el, solda }) {
  const nokta = noktasalMi(kod), dik = yer.yon ? yer.yon === 'dikey' : dikey, L = kulpBoyu(kod, tur, dik ? Y1 - Y0 : X1 - X0), en = kulpEni(kod);
  const boyunca = nokta ? 0 : L / 2; // uzaklığın ölçüldüğü nokta: kulbun ucu (boyunca), ortası (enine)
  const yan = yer.yan === 'tutma' ? (solda ? 'sol' : 'sag') : yer.yan === 'mentese' ? (solda ? 'sag' : 'sol') : yer.yan;
  // alışılmış yeri ortada olan uzun kapakta (boy dolap) "el" kenarı yoktur: orta
  const dk = yer.dik === 'el' ? el : yer.dik === 'ters' ? (el === 'ust' ? 'alt' : el === 'alt' ? 'ust' : 'orta') : yer.dik;
  const yp = (yer.yanPay ?? (dik || nokta ? PAY_EN : PAY_UC)) + (dik ? 0 : boyunca), dp = (yer.dikPay ?? (dik || nokta ? PAY_UC : PAY_EN)) + (dik ? boyunca : 0);
  const sinirla = (v, a, b, yari) => b - a <= 2 * yari ? (a + b) / 2 : Math.min(Math.max(v, a + yari), b - yari); // kulp ön yüzün dışına taşmaz
  const cx = sinirla(yan === 'sol' ? X0 + yp : yan === 'sag' ? X1 - yp : (X0 + X1) / 2, X0, X1, dik || nokta ? en / 2 : L / 2);
  const cy = sinirla(dk === 'alt' ? Y0 + dp : dk === 'ust' ? Y1 - dp : (Y0 + Y1) / 2, Y0, Y1, dik && !nokta ? L / 2 : en / 2);
  return { cx, cy, L, dikey: dik, en };
}

// Ekranda gösterilen kenar uzaklıkları (mm): { sol, sag, ust, alt }; ölçü kuralı yukarıdaki gibidir (uç ya da orta)
export function kulpPaylari({ panel: { X0, Y0, X1, Y1 }, kulp: { cx, cy, L, dikey, nokta } }) {
  const hx = dikey || nokta ? 0 : L / 2, hy = dikey && !nokta ? L / 2 : 0, y = v => Math.round(v * 10) / 10;
  return { sol: y(cx - hx - X0), sag: y(X1 - cx - hx), alt: y(cy - hy - Y0), ust: y(Y1 - cy - hy) };
}

// Ön yüzün sol | orta | sağ ve üst | orta | alt seçimini kayda çevirir (kapakta menteşeye, dolabın alışılmış kenarına göre)
export const yanKaydi = (tur, yan, solda) => yan === 'orta' || tur !== 'kapak' ? yan : (yan === 'sol') === !!solda ? 'tutma' : 'mentese';
export const dikKaydi = (dik, el) => dik === 'orta' || el === 'orta' ? dik : dik === el ? 'el' : 'ters';

// Sürüklenen kulpun ortasından kayıt: 5 mm adımla, ortaya yaklaşınca ortaya oturur. Uzaklık yakın kenardan yazılır; dolabın ölçüsü değişince korunur.
export function konumdanYer(e, cx, cy, { adim = 5, oturma = 14 } = {}) {
  const { X0, Y0, X1, Y1 } = e.panel, { L, dikey, nokta } = e.kulp, mx = (X0 + X1) / 2, my = (Y0 + Y1) / 2;
  const hx = dikey || nokta ? 0 : L / 2, hy = dikey && !nokta ? L / 2 : 0, yuv = v => Math.max(0, Math.round(v / adim) * adim);
  const yan = Math.abs(cx - mx) <= oturma ? 'orta' : cx < mx ? 'sol' : 'sag', dik = Math.abs(cy - my) <= oturma ? 'orta' : cy < my ? 'alt' : 'ust';
  const y = { yan: yanKaydi(e.tur, yan, e.solda), dik: dikKaydi(dik, e.el), yon: dikey ? 'dikey' : 'yatay' };
  if (yan !== 'orta') y.yanPay = yuv((yan === 'sol' ? cx - X0 : X1 - cx) - hx);
  if (dik !== 'orta') y.dikPay = yuv((dik === 'alt' ? cy - Y0 : Y1 - cy) - hy);
  return y;
}

// Modülün kulpYer alanına yazma ve silme. sahip: ayarı taşıyan nesne (modül ya da özel modülün bölmesi); boş kalan alan kaldırılır.
// Eski nesne değiştirilmez, yenisi yazılır: çoğaltılmış modüller aynı nesneyi paylaşabilir.
export function yerYaz(sahip, alan, yer) { // alan: tür adı ya da 'tek.' + anahtar
  const k = { ...(sahip.kulpYer && typeof sahip.kulpYer === 'object' ? sahip.kulpYer : null) }, t = yer && yerTemiz(yer);
  if (alan.startsWith('tek.')) { const tek = { ...(k.tek || {}) }; if (t) tek[alan.slice(4)] = t; else delete tek[alan.slice(4)]; k.tek = tek; if (!Object.keys(tek).length) delete k.tek; }
  else if (t) k[alan] = t; else delete k[alan];
  if (Object.keys(k).length) sahip.kulpYer = k; else delete sahip.kulpYer;
}
// Aynalanmış ayar: adıyla verilmiş sol ve sağ yer değiştirir (menteşeye göre verilenler zaten kendiliğinden döner)
export function yerAyna(y) { const t = yerTemiz(y); if (t && (t.yan === 'sol' || t.yan === 'sag')) t.yan = t.yan === 'sol' ? 'sag' : 'sol'; return t; }
