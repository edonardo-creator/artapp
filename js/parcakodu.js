// Parça kodu: etiketteki karekodun içeriği. Modülün tel görünüşü ve okutulan parçanın yeri karekodun içinde taşınır:
// telefon atölyedeki bilgisayara, projeye ya da bir sunucuya bağlanmadan çizer. Kod adresin # işaretinden sonrasındadır; tarayıcı
// bu bölümü internete göndermez. Müşteri ve proje adı koda YAZILMAZ.
// Biçim: bitler → başına 1 konup tek büyük sayı → yalnız rakam (karekodun sayı kipinde en az yeri tutar).
//   sürüm 4 · bayrak (küçük parçalar çıkarıldı) 1 · etiket no 14 · modül no 10 · boy, en 13 · kalınlık 7 · modül ölçüsü 3 × 13 · parça ve modül adı (6 bitlik harfler)
//   · her eksende köşe çizelgesi (adet 8, ilk 14, sonra farklar) · kutu sayısı 8 · kırmızı kutu sayısı 4 · kutular (kapak mı 1, altı çizelge sırası)
// Kutular modülün kendi koordinatındadır (mm): x soldan sağa, y modülün altından yukarı, z arkadan öne. Kırmızı kutular (okutulan parça) başta durur.
import { karekod } from './karekod.js';

export const PARCA_ADRES = 'https://edonardo-creator.github.io/artapp/parca.html#'; // yayın kopyasındaki sayfa (parca.html)
const SURUM = 1, KAY = 4000; // KAY: eksi koordinat payı
const HARF = ' abcçdefgğhıijklmnoöpqrsştuüvwxyz0123456789.,-/()×·:+%'; // sonrası: büyük harf işareti
const BUYUK = HARF.length, FARK = [5, 7, 10, 13];
const sinirla = (v, n) => Math.max(0, Math.min(2 ** n - 1, Math.round(Number(v) || 0)));
const bitSay = n => Math.max(1, Math.ceil(Math.log2(Math.max(2, n))));

// v: { no, modulNo, ad, modul, boy, en, kalinlik, w, h, d, kirmizi: [[x, y, z, sx, sy, sz]], kutular: [{ k: [x, y, z, sx, sy, sz], on }], eksik }
export function parcaKodla(v) {
  let b = '';
  const ekle = (d, n) => { b += sinirla(d, n).toString(2).padStart(n, '0'); };
  const yazi = t => {
    const l = [];
    for (const c of String(t || '').replace(/[–—]/g, '-')) {
      const k = c.toLocaleLowerCase('tr'), i = HARF.indexOf(k);
      if (i < 0) continue;
      if (k !== c) l.push(BUYUK);
      l.push(i);
    }
    const kes = l.slice(0, 63); ekle(kes.length, 6); for (const i of kes) ekle(i, 6);
  };
  ekle(SURUM, 4); ekle(v.eksik ? 1 : 0, 1); ekle(v.no, 14); ekle(v.modulNo, 10); ekle(v.boy, 13); ekle(v.en, 13); ekle(v.kalinlik, 7);
  for (const a of [v.w, v.h, v.d]) ekle(a, 13);
  yazi(v.ad); yazi(v.modul);
  const hepsi = [...v.kirmizi.map(k => ({ k, on: 0 })), ...v.kutular].map(o => ({ on: o.on, u: [0, 1, 2].map(i => [Math.round(o.k[i]) + KAY, Math.round(o.k[i] + o.k[i + 3]) + KAY]) }));
  const cizelge = [0, 1, 2].map(i => [...new Set(hepsi.flatMap(o => o.u[i]))].sort((a, c) => a - c));
  for (const c of cizelge) {
    ekle(c.length, 8); ekle(c[0], 14);
    for (let i = 1; i < c.length; i++) { const f = c[i] - c[i - 1], s = FARK.findIndex(n => f < 2 ** n); ekle(s, 2); ekle(f, FARK[s]); }
  }
  ekle(hepsi.length, 8); ekle(v.kirmizi.length, 4);
  for (const o of hepsi) { ekle(o.on ? 1 : 0, 1); o.u.forEach((u, i) => { const n = bitSay(cizelge[i].length); for (const d of u) ekle(cizelge[i].indexOf(d), n); }); }
  return BigInt('0b1' + b).toString();
}

// Rakamlar → { no, modulNo, ad, modul, boy, en, kalinlik, w, h, d, kirmizi: [[x, y, z, sx, sy, sz]], kutular: [{ k, on }], eksik }; kod bozuksa null
export function parcaCoz(rakam) {
  try {
    if (!/^[1-9]\d{20,3000}$/.test(rakam)) return null;
    const b = BigInt(rakam).toString(2).slice(1);
    let p = 0;
    const al = n => { if (p + n > b.length) throw new Error('eksik'); const d = parseInt(b.slice(p, p + n), 2); p += n; return d; };
    const yazi = () => { let t = '', buyuk = false; for (let n = al(6); n > 0; n--) { const i = al(6); if (i === BUYUK) { buyuk = true; continue; } const c = HARF[i]; if (c == null) throw new Error('harf'); t += buyuk ? c.toLocaleUpperCase('tr') : c; buyuk = false; } return t; };
    if (al(4) !== SURUM) return null;
    const v = { eksik: !!al(1), no: al(14), modulNo: al(10), boy: al(13), en: al(13), kalinlik: al(7), w: al(13), h: al(13), d: al(13) };
    v.ad = yazi(); v.modul = yazi();
    const cizelge = [0, 1, 2].map(() => { const n = al(8), c = [al(14)]; for (let i = 1; i < n; i++) c.push(c[i - 1] + al(FARK[al(2)])); return c.map(d => d - KAY); });
    const n = al(8), r = al(4), hepsi = [];
    for (let i = 0; i < n; i++) {
      const on = al(1), k = [];
      cizelge.forEach((c, e) => { const g = bitSay(c.length), a = c[al(g)], z = c[al(g)]; if (a == null || z == null) throw new Error('sıra'); k[e] = a; k[e + 3] = z - a; });
      hepsi.push({ k, on: !!on });
    }
    if (p !== b.length || !r || r > n) return null;
    v.kirmizi = hepsi.slice(0, r).map(o => o.k); v.kutular = hepsi.slice(r);
    return v;
  } catch { return null; }
}

// Etiketin karekodu. yer: karekoda ayrılan kare (mm). Etiket resmi 8 nokta/mm basılır: kareler tam nokta katıdır (0,5 ya da 0,375 mm).
// Önce iri kare, sonra daha çok hata düzeltme denenir; modül çok parçalıysa en küçük parçalar çıkarılır.
// Dönen: { kod (karekod), b (bir karenin ölçüsü, mm), adres, cikan (çıkarılan kutu sayısı) }
export function parcaKarekodu(v, yer = 24.5) {
  const secenek = [0.5, 0.375].flatMap(b => ['M', 'L'].map(duzey => ({ b, duzey, enCok: Math.floor((yer / b + 1e-6 - 17) / 4) })));
  const kutular = [...v.kutular];
  for (let cikan = 0; ; cikan++) {
    const rakam = parcaKodla({ ...v, kutular, eksik: cikan > 0 });
    for (const s of secenek) { const kod = karekod([PARCA_ADRES, { rakam }], s); if (kod) return { kod, b: s.b, adres: PARCA_ADRES + rakam, cikan }; }
    if (!kutular.length) return null;
    let en = 0; kutular.forEach((o, i) => { const h = q => q.k[3] * q.k[4] * q.k[5]; if (h(o) < h(kutular[en])) en = i; });
    kutular.splice(en, 1);
  }
}
