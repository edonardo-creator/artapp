// Gerçek malzeme kataloğu: levha ve kapak dekorları, tezgahlar, zemin ve duvar kaplamaları; gerçek doku resimleriyle.
// Veri ve resimler proje kökündeki malzeme-uret.mjs ile üretilir (kaynak: bu bilgisayarda kurulu çizim programının malzeme kitaplığı).
//
// Malzemenin kimliği renktir: her malzemenin, başka hiçbir malzemede ve uygulamanın kendi renklerinde bulunmayan bir imza rengi
// vardır (ortalama renginden gözle ayırt edilemeyecek kadar kaydırılmış). Bir yüzeyin rengi (proje.renk.kapak, modülün kapakRenk
// alanı…) bu imza olduğunda çizim o malzemenin dokusunu kullanır, listeler malzemenin adını yazar. Böylece proje dosyasının yapısı
// değişmez; rengi elle değiştirmek malzemeyi kendiliğinden kaldırır, geri al / yinele ve hazır görünümler olduğu gibi çalışır.
//
// Renk kataloğundaki levha dekorları (panel, MDF lam, sunta lam; desen-veri.js) da aynı yoldan tanınır: dekorun katalogdaki rengi onun
// kimliğidir. Böylece dekor seçilmiş yüzeyler ve önceden kaydedilmiş projeler kendiliğinden gerçek desenle çizilir.
import { MALZEME, MALZEME_BOLUMLERI } from './malzeme-veri.js';
import { DESEN } from './desen-veri.js';
export { MALZEME_BOLUMLERI };

// Yayın kopyasında (internet) false yapılır: doku ve önizleme resimleri orada yoktur; malzemeler adlarıyla ve imza rengiyle görünür.
export const MALZEME_RESIMLI = false;
export const DESEN_RESIMLI = false; // levha dekorlarının desen resimleri (img/desen); yayın kopyasında o da kapanır

const kayit = k => ({ id: k[0], bolum: k[1], marka: k[2], ad: k[3], renk: k[4], en: k[5], boy: k[6], damar: k[7], parlak: !!k[8], dokulu: !!k[9] && MALZEME_RESIMLI });
const renkten = new Map(MALZEME.map(k => [k[4], k]));
// Levha dekorunun kaydı: malzeme kaydıyla aynı biçimde. dekor: renk kataloğunun dekoru; resimli: küçük resmi var (desensiz ama ışıltılı
// yüzeylerde doku yoktur, küçük resim vardır)
const dekorKayit = k => ({ id: k[1] || 'r' + k[0].slice(1), bolum: k[2], marka: k[3], ad: k[4], renk: k[0], en: k[5], boy: k[6], damar: k[7], parlak: !!k[8], dokulu: !!k[9] && DESEN_RESIMLI, dekor: true, resimli: !!k[1] && DESEN_RESIMLI });
const dekordan = new Map(DESEN.map(k => [k[0], k]));
const duzDekor = k => !k[1] && !k[8]; // desensiz ve mat dekor yalnızca bir renktir (ör. #ffffff); malzeme sayılmaz, adı renk kataloğundan gelir
const hexDuz = h => String(h || '').toLowerCase();

// Renk bir malzemenin imzası ya da desenli ya da parlak bir levha dekorunun rengiyse onun kaydı, değilse null
export const malzemeRenkten = hex => { const h = hexDuz(hex), k = renkten.get(h), d = k ? null : dekordan.get(h); return k ? kayit(k) : d && !duzDekor(d) ? dekorKayit(d) : null; };
// Listelerde ve CAM parça listesinde yazılan ad (yalnızca ürün adı); tam ad markayı da içerir
export const malzemeAdi = hex => renkten.get(hexDuz(hex))?.[3] || '';
export const malzemeTamAdi = hex => { const k = renkten.get(hexDuz(hex)); return k ? `${k[3]} · ${k[2]}` : ''; };
// Ürün adı ve (biliniyorsa) markası: kayıttan
export const malzemeYazisi = m => m ? m.ad + (m.marka ? ' · ' + m.marka : '') : '';
// Resim yolları (dokusuz, düz renkli malzemede resim yoktur)
export const malzemeOnizleme = m => m?.dekor ? (m.resimli ? `img/desen/k/${m.id}.jpg` : '') : m?.dokulu ? `img/malzeme/k/${m.id}.jpg` : '';
export const malzemeDokusu = m => m?.dokulu ? `img/${m.dekor ? 'desen' : 'malzeme'}/d/${m.id}.jpg` : '';
// Levha dekorunun katalogdaki üreticisi ('' ise bilinmiyor ya da genel renk)
export const dekorMarkasi = hex => dekordan.get(hexDuz(hex))?.[3] || '';

// Bölümdeki markalar: [[marka, adet], …]
export function malzemeMarkalari(bolum) {
  const say = new Map();
  for (const k of MALZEME) if (k[1] === bolum) say.set(k[2], (say.get(k[2]) || 0) + 1);
  return [...say];
}
const sade = s => String(s).toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
// Bölüme, markaya ve yazıya göre süzer. Yazı adın ya da markanın içinde geçer; birden çok sözcük yazılırsa hepsi aranır.
// Bölüm boşsa bütün bölümlerde arar.
export function malzemeAra(bolum = '', marka = '', yazi = '') {
  const sozcukler = sade(yazi).split(/\s+/).filter(Boolean);
  return MALZEME.filter(k => (!bolum || k[1] === bolum) && (!marka || k[2] === marka) && sozcukler.every(s => sade(k[3] + ' ' + k[2]).includes(s))).map(kayit);
}
export const malzemeSayisi = () => MALZEME.length;

// Dokunun bir yüzeye oturtulması: yüzeyin iki kenarı (u, v; mm) ve damarın yüzeyde uzanması istenen yön ('u' | 'v').
// Resimdeki damar yönü istenen yöne uymuyorsa doku çeyrek tur döner. Dönen: { don, ru, rv } (ru, rv: three.js yineleme sayıları).
export function dokuYerlesimi(m, uMm, vMm, damarYon = 'v') {
  const don = !!m.damar && ((m.damar === 'y') !== (damarYon === 'v'));
  const adim = v => Math.max(0.05, Math.round(v * 20) / 20);
  // three.js'te dönmüş dokuda resmin eni yüzeyin v kenarı, boyu u kenarı boyunca ilerler
  return { don, ru: adim((don ? vMm : uMm) / m.en), rv: adim((don ? uMm : vMm) / m.boy) };
}
