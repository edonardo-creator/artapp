// Müşteri bilgi formu: müşterinin telefonunda açılan form.html ile atölyedeki sayfanın (formis.js) ortak dili. Cevap hiçbir sunucuya gitmez:
// müşterinin WhatsApp'ında hazır mesaj olur; son satırındaki kod atölyede yapıştırılınca iş ve çizim başlar.
// Müşterinin telefonunda hemen açılsın diye yalnız küçük dosyaları çağırır.
import { b64, b64coz } from './baglanti.js';

const KOD = 'ARTAPP-FORM:';
const kis = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
// Duvardaki yer: bas, ölçünün başladığı uç (arka ve ön duvarda sol, yan duvarlarda karşı duvar tarafı)
export const YER = { bas: 0.2, orta: 0.5, son: 0.8 }, yerler = d => d === 'sol' || d === 'sag' ? [['bas', 'Karşı duvara yakın'], ['orta', 'Ortada'], ['son', 'Arkaya yakın']] : [['bas', 'Solda'], ['orta', 'Ortada'], ['son', 'Sağda']];
const DUVAR = [['arka', 'Karşı duvarda'], ['sol', 'Sol duvarda'], ['sag', 'Sağ duvarda'], ['on', 'Arkamdaki duvarda']];
export const URUN = [['mutfak', 'Mutfak'], ['gardirop', 'Gardırop'], ['banyo', 'Banyo dolabı'], ['vestiyer', 'Vestiyer'], ['tv', 'TV ünitesi'], ['diger', 'Başka bir mobilya']];
// Sorular: [alan, tür, soru, seçenekler ya da birim, hangi ürünlerde (boşsa hepsinde), açıklama]
export const SORULAR = [
  ['sekil', 'tek', 'Mutfağın şekli nasıl olsun?', [['duz', 'Tek duvar'], ['l', 'L (köşeli)'], ['u', 'U (üç duvar)'], ['paralel', 'Karşılıklı'], ['', 'Bilmiyorum']], ['mutfak']],
  ['a', 'sayi', { mutfak: 'Karşı duvar kaç cm?', '': 'Mobilyanın geleceği duvar kaç cm?' }, 'cm', null, 'Yaklaşık ölçü yeter; kesin ölçüyü biz alacağız.'],
  ['b', 'sayi', 'Yan duvar kaç cm?', 'cm', ['mutfak', 'gardirop', 'banyo']],
  ['h', 'sayi', 'Tavan kaç cm?', 'cm', null],
  ['pen', 'yer', 'Pencere nerede?', DUVAR, ['mutfak', 'gardirop', 'banyo']],
  ['kapi', 'yer', 'Kapı nerede?', DUVAR, ['mutfak', 'gardirop', 'banyo']],
  ['su', 'yer', 'Musluk (su girişi) nerede?', DUVAR, ['mutfak']],
  ['cihaz', 'cok', 'Hangileri olacak?', [['bulasik', 'Bulaşık makinesi'], ['ankfirin', 'Ankastre fırın'], ['solofirin', 'Ocaklı fırın (solo)'], ['mikro', 'Mikrodalga'], ['ankbuz', 'Ankastre buzdolabı'], ['camasir', 'Çamaşır makinesi'], ['kahve', 'Ankastre kahve makinesi']], ['mutfak']],
  ['kadin', 'sayi', 'Dolabı kaç kadın kullanacak?', 'kişi', ['gardirop']], ['erkek', 'sayi', 'Kaç erkek kullanacak?', 'kişi', ['gardirop']], ['cocuk', 'sayi', 'Kaç çocuk kullanacak?', 'kişi', ['gardirop']],
  ['kapak', 'tek', 'Kapağı nasıl olsun?', [['kapakli', 'Açılır kapaklı'], ['surgu', 'Sürgülü'], ['', 'Bilmiyorum']], ['gardirop']],
  ['tarz', 'tek', 'Nasıl bir görünüm istersiniz?', [['duz', 'Sade, düz kapak'], ['cerceve', 'Çerçeveli, klasik'], ['ahsap', 'Ahşap görünümlü'], ['', 'Kararsızım']], null],
  ['renk', 'yazi', 'Düşündüğünüz renk', 'ör. beyaz ve açık meşe', null],
  ['eski', 'tek', 'Şu an yerinde eski mobilya var mı?', [['var', 'Var, sökülecek'], ['yok', 'Yok, yer boş'], ['yeni', 'İnşaat sürüyor']], null],
  ['kat', 'tek', 'Eve çıkış nasıl?', [['zemin', 'Zemin kat'], ['asansor', 'Asansör var'], ['merdiven', 'Merdivenle çıkılıyor']], null],
  ['zaman', 'tek', 'Ne zaman olsun istersiniz?', [['hemen', 'Bir ay içinde'], ['uc', '1–3 ay içinde'], ['sonra', 'Daha sonra'], ['', 'Fiyata bakıyorum']], null],
];
export const soruVar = (s, urun) => !s[4] || s[4].includes(urun);
export const soruAdi = (s, urun) => typeof s[2] === 'string' ? s[2] : s[2][urun] || s[2][''];
const SAYI = { a: [50, 1500], b: [50, 1500], h: [180, 600], kadin: [0, 8], erkek: [0, 8], cocuk: [0, 8] };

// Güvenli biçim: dışarıdan yapıştırılan metin olduğu için tanınmayan her şey atılır
export function formTemiz(c) {
  if (!c || typeof c !== 'object' || !URUN.some(u => u[0] === c.urun)) return null;
  const o = { id: kis(c.id, 24).replace(/[^\w-]/g, ''), urun: c.urun, ad: kis(c.ad, 80), tel: kis(c.tel, 40), adres: kis(c.adres, 160), not: kis(c.not, 800), tarih: /^\d{4}-\d\d-\d\d$/.test(c.tarih) ? c.tarih : '' };
  for (const s of SORULAR) {
    const [k, t, , sec] = s, v = c[k]; if (!soruVar(s, c.urun) || v == null || v === '') continue;
    if (t === 'sayi') { const n = Math.round(Number(String(v).replace(',', '.'))); if (Number.isFinite(n) && n >= SAYI[k][0] && n <= SAYI[k][1]) o[k] = n; }
    else if (t === 'yazi') { const y = kis(v, 120); if (y) o[k] = y; }
    else if (t === 'tek') { if (sec.some(x => x[0] === v)) o[k] = v; }
    else if (t === 'cok') { const l = Array.isArray(v) ? sec.map(x => x[0]).filter(x => v.includes(x)) : []; if (l.length) o[k] = l; }
    else if (t === 'yer') { const [d, y] = Array.isArray(v) ? v : []; if (sec.some(x => x[0] === d)) o[k] = [d, Object.hasOwn(YER, y) ? y : 'orta']; }
  }
  return o;
}
const KISA = { sekil: 'Şekil', a: 'Duvar', b: 'Yan duvar', h: 'Tavan', pen: 'Pencere', kapi: 'Kapı', su: 'Su girişi', cihaz: 'Cihazlar', kadin: 'Kadın', erkek: 'Erkek', cocuk: 'Çocuk', kapak: 'Kapak', tarz: 'Görünüm', renk: 'Renk', eski: 'Eski mobilya', kat: 'Eve çıkış', zaman: 'Zaman' };
const adi = (l, k) => l.find(x => x[0] === k)?.[1] || '';
// Okunur satırlar: [[soru, cevap]]
export function formSatirlari(c) {
  const l = [];
  for (const s of SORULAR) {
    const [k, t, , sec] = s, v = c[k]; if (v == null || !soruVar(s, c.urun)) continue;
    l.push([k === 'a' && c.urun === 'mutfak' ? 'Karşı duvar' : KISA[k],
      t === 'sayi' ? `${v} ${sec}` : t === 'yazi' ? v : t === 'tek' ? adi(sec, v) : t === 'cok' ? v.map(x => adi(sec, x)).join(', ') : `${adi(sec, v[0])}, ${adi(yerler(v[0]), v[1]).toLocaleLowerCase('tr')}`]);
  }
  return l;
}
export function formMetni(ham) {
  const c = formTemiz(ham); if (!c) return '';
  return [`📋 ${adi(URUN, c.urun)} için bilgi formu`, c.ad, c.tel && `Telefon: ${c.tel}`, c.adres && `Adres: ${c.adres}`, ...formSatirlari(c).map(([k, v]) => `• ${k}: ${v}`), c.not && `Not: ${c.not}`].filter(Boolean).join('\n')
    + '\n\n' + KOD + b64(new TextEncoder().encode(JSON.stringify(c)));
}
export function formCoz(metin) {
  const m = String(metin || '').replace(/\u200b/g, '').match(/ARTAPP-FORM:\s*([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try { return formTemiz(JSON.parse(new TextDecoder().decode(b64coz(m[1])))); } catch { return null; }
}
// Bağlantıda yalnız firmanın adı, iletişim yazısı ve cevabın gideceği numara vardır
export function formBaglantisi(bas, { ad = '', iletisim = '', tel = '' } = {}) { return bas + 'form.html#' + b64(new TextEncoder().encode(JSON.stringify({ f: kis(ad, 80), i: kis(iletisim, 120), t: String(tel).replace(/\D/g, '').slice(0, 15) }))); }
export function formFirma(ozet) {
  try { const v = JSON.parse(new TextDecoder().decode(b64coz(String(ozet || '').replace(/^#/, '')))); return { ad: kis(v.f, 80), iletisim: kis(v.i, 120), tel: String(v.t || '').replace(/\D/g, '').slice(0, 15) }; } catch { return null; }
}
// Müşterinin tarifiyle odanın küçük planı (üstten; karşı duvar yukarıda)
export function formPlani(c) {
  const W = Number(c.a) || 400, D = Number(c.b) || 300, s = 260 / Math.max(W, D), w = Math.max(90, W * s), d = Math.max(90, D * s), yaz = (x, y, m, ek = '') => `<text x="${x}" y="${y}" text-anchor="middle" font-size="13" fill="#4d5966"${ek}>${m}</text>`;
  let g = `<rect width="${w}" height="${d}" fill="#faf9f6" stroke="#344054" stroke-width="5"/>` + yaz(w / 2, -12, 'Karşı duvar') + yaz(w / 2, d - 14, 'siz ↑');
  for (const [k, ad, renk, en] of [['pen', 'Pencere', '#3d8fd1', 60], ['kapi', 'Kapı', '#b07a45', 46], ['su', 'Su', '#1f7ae0', 14]]) {
    const [y, u] = c[k] || []; if (!DUVAR.some(x => x[0] === y)) continue;
    const yatay = y === 'arka' || y === 'on', L = yatay ? w : d, o = Math.max(en / 2, Math.min(L - en / 2, L * (YER[u] || 0.5))), x = yatay ? o : y === 'sol' ? 0 : w, z = yatay ? (y === 'arka' ? 0 : d) : o;
    g += (k === 'su' ? `<circle cx="${x}" cy="${z}" r="7" fill="${renk}" stroke="#fff" stroke-width="2"/>` : `<rect x="${x - (yatay ? en / 2 : 5)}" y="${z - (yatay ? 5 : en / 2)}" width="${yatay ? en : 10}" height="${yatay ? 10 : en}" fill="${renk}"/>`)
      + yaz(yatay ? x : y === 'sol' ? 10 : w - 10, yatay ? (y === 'arka' ? (k === 'su' ? 40 : 22) : d + 20) : z + 4, ad, yatay ? '' : ` style="text-anchor:${y === 'sol' ? 'start' : 'end'}"`);
  }
  return `<svg viewBox="-20 -30 ${w + 40} ${d + 58}" role="img" aria-label="Tarif ettiğiniz odanın üstten görünüşü">${g}</svg>`;
}
