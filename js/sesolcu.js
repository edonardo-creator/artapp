// Ölçüyü sesle yazma: yerinde ölçü ekranında söylenen cümleyi oda ölçüsüne ya da duvardaki öğeye çevirir
// ("sol duvar üç yüz kırk iki", "pencere köşeden yüz yirmi genişlik doksan"). Yalnızca metinle çalışır; dinlemeyi tarayıcı yapar.
// Okunan ölçü hemen yazılmaz: beklemeye alınır, kullanıcı "tamam" deyince ya da düğmeye basınca yazılır.
import { sade } from './seslikomut.js';
import { OLCU_DUVARLARI, OLCU_TURLERI, ALAN_ADI, ogeVarsayilan } from './yerindeolcu.js';

const SAYI = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90, yuz: 100, bin: 1000 };
const TUR = [[/^pencere/, 'pencere'], [/^kapi/, 'kapi'], [/^kolon/, 'kolon'], [/^kiris/, 'kiris'], [/^(gider|pissu)/, 'gider'], [/^(su|musluk)$|^(su|musluk)(yu|yun|lugu?)?$/, 'su_giris'], [/^(dogalgaz|gaz)/, 'dogalgaz'], [/^priz/, 'priz']];
const ALAN = [[/^(kose|uzakli)/, 'x'], [/^(genis|en$|eni|enin)/, 'w'], [/^(yerden|denizli|zeminden)/, 'y'], [/^(yuksek|boy|sark|tavandan)/, 'h'], [/^(derin|cikinti|duvardan)/, 'd']];
const SINIR = { arka: 1500, sol: 1500, sag: 1500, on: 1500, tavan: 500, x: 1500, w: 700, y: 300, h: 400, d: 150 }; // birimsiz söylenen sayı bu kadar santimetreyi aşıyorsa milimetredir
const EN_COK = 20000;
export const ODA_SIRA = [['arka', 'Arka duvar'], ['sol', 'Sol duvar'], ['h', 'Tavan yüksekliği'], ['sag', 'Sağ duvar'], ['on', 'Ön duvar']];
const ODA_ADI = Object.fromEntries(ODA_SIRA);

// Cümleyi parçalar: söz → metin, sayı → { n, k (virgülden sonra kaç hane), b (birim) }
export function parcala(metin) {
  const l = sade(metin).replace(/pis su/g, 'pissu').replace(/dogal gaz/g, 'dogalgaz').replace(/(\d)([a-z])/g, '$1 $2').replace(/(\d)\s*[x×*]\s*(\d)/g, '$1 $2').split(' ').filter(Boolean), cik = [];
  let acik = false; // son sayı hâlâ büyüyebilir mi (yüz + kırk + iki)
  for (let i = 0; i < l.length; i++) {
    const k = l[i], son = cik.at(-1), sayi = son && typeof son === 'object' ? son : null;
    if (k === 'on' && /^duvar/.test(l[i + 1] || '')) { cik.push('on'); acik = false; continue; } // "ön duvar"
    if (/^(virgul|nokta)$/.test(k) && sayi && acik) { const v = sayiOku(l[i + 1]); if (v !== null && v < 100) { const y = String(v); sayi.n += v / 10 ** y.length; sayi.k = y.length; i++; acik = false; continue; } }
    if (/^bucuk/.test(k)) { if (sayi) { sayi.n += sayi.son === 'metre' ? 0 : 0.5; if (sayi.son === 'metre') sayi.ek = 500; else sayi.k = 1; acik = false; } continue; }
    if (k === 'yarim') { cik.push({ n: 0.5, k: 1 }); acik = false; continue; }
    if (/^(m|metre\w*)$/.test(k)) { if (sayi && !sayi.b) { sayi.b = 'm'; sayi.son = 'metre'; acik = false; } continue; }
    if (/^(cm|santim\w*)$/.test(k)) { if (sayi && !sayi.b) { sayi.b = 'cm'; acik = false; } continue; }
    if (/^(mm|milim\w*)$/.test(k)) { if (sayi && !sayi.b) { sayi.b = 'mm'; acik = false; } continue; }
    const v = sayiOku(k);
    if (v === null) { cik.push(k); acik = false; continue; }
    if (k === 'bir' && TUR.some(([r]) => r.test(l[i + 1] || ''))) continue; // "bir pencere"
    if (sayi && acik && Number.isInteger(v) && Number.isInteger(sayi.n)) {
      const n = sayi.n, yuzler = n % 1000;
      if (v === 1000 && n > 0 && n < 1000) { sayi.n = n * 1000; continue; }
      if (v === 100 && yuzler > 0 && yuzler < 10) { sayi.n = n - yuzler + yuzler * 100; continue; }
      if ((n % 1000 === 0 && n > 0 && v < 1000) || (n % 100 === 0 && n > 0 && v < 100) || (n % 10 === 0 && n % 100 > 0 && v > 0 && v < 10)) { sayi.n = n + v; continue; }
    }
    cik.push({ n: v, k: /[.,]/.test(k) ? k.split(/[.,]/)[1].length : 0 }); acik = !/[.,]/.test(k);
  }
  return cik;
}
function sayiOku(k) {
  if (k === undefined) return null;
  if (Object.hasOwn(SAYI, k)) return SAYI[k];
  return /^\d+([.,]\d+)?$/.test(k) ? Number(k.replace(',', '.')) : null;
}
// Sayıyı milimetreye çevirir; ardından gelen sayı da kullanıldıysa [mm, 2] döner ("üç metre kırk iki", "üç kırk iki")
export function mmOku(a, b, alan) {
  const sinir = SINIR[alan] || 1500, kalan = x => x && typeof x === 'object' && x.b !== 'm' && x.n < 100;
  if (a.b === 'm') { if (a.ek) return [Math.round(a.n * 1000 + a.ek), 1]; if (Number.isInteger(a.n) && kalan(b)) return [Math.round(a.n * 1000 + b.n * (b.b === 'mm' ? 1 : 10)), 2]; return [Math.round(a.n * 1000), 1]; }
  if (a.b === 'cm') return b?.b === 'mm' && b.n < 10 ? [Math.round(a.n * 10 + b.n), 2] : [Math.round(a.n * 10), 1];
  if (a.b === 'mm') return [Math.round(a.n), 1];
  if (Number.isInteger(a.n) && a.n > 0 && a.n < 10 && b && typeof b === 'object' && b.b !== 'm' && b.b !== 'mm' && b.n >= 10 && b.n < 100 && sinir >= 300) return [Math.round(a.n * 1000 + b.n * 10), 2];
  if (a.k >= 2 && a.n < 10) return [Math.round(a.n * 1000), 1]; // "3,42"
  return [Math.round(a.n > sinir ? a.n : a.n * 10), 1];
}

const adet = (t, d, bekleyen) => t.ogeler[d].length + bekleyen.filter(o => o.tur === 'oge' && o.duvar === d && o.i === null).length;
export const siradakiOda = (t, bekleyen) => ODA_SIRA.find(([a]) => t.oda[a] === null && !bekleyen.some(o => o.tur === 'oda' && o.alan === a)) || null;
export const alanAdi = (tur, a) => { const T = OLCU_TURLERI[tur]; return a === 'x' ? (T.orta ? 'Köşeden ortasına' : 'Köşeden kenarına') : a === 'y' && T.yAd ? T.yAd : a === 'h' && T.hAd ? T.hAd : ALAN_ADI[a]; };
// Öğenin henüz söylenmemiş ilk ölçüsü
export const siradakiAlan = o => OLCU_TURLERI[o.oge].alanlar.find(a => o.deger[a] === undefined) || null;

// Bekleyen ölçülerin okunur hâli
export function bekleyenYazi(o, yaz = v => `${v} mm`) {
  if (o.tur === 'oda') return `${ODA_ADI[o.alan]}: ${yaz(o.mm)}`;
  if (o.tur === 'not') return `Not: ${o.yazi}`;
  const l = OLCU_TURLERI[o.oge].alanlar.filter(a => o.deger[a] !== undefined).map(a => `${alanAdi(o.oge, a).toLocaleLowerCase('tr')} ${yaz(o.deger[a])}`);
  return `${OLCU_TURLERI[o.oge].ad}${o.i === null ? '' : ` (${o.i + 1}. öğe)`}${l.length ? ': ' + l.join(', ') : ''}`;
}
// Bekleyenleri taslağa işler; köşeden uzaklığı söylenmemiş öğe boş kalır, ekranda eksik diye görünür
export function bekleyenIsle(t, bekleyen) {
  for (const o of bekleyen) {
    if (o.tur === 'oda') t.oda[o.alan] = o.mm;
    else if (o.tur === 'not') t.not = [t.not, o.yazi].filter(Boolean).join('\n').slice(0, 1000);
    else if (o.i === null) { if (t.ogeler[o.duvar].length < 30) t.ogeler[o.duvar].push({ ...ogeVarsayilan(o.oge), x: null, ...o.deger }); }
    else if (t.ogeler[o.duvar][o.i]) Object.assign(t.ogeler[o.duvar][o.i], o.deger);
  }
  return t;
}

// durum: { taslak, adim (0 oda, 1–4 duvarlar, 5 özet), bekleyen }. Dönen: { is, bekleyen, yazi, adim? } ya da null (anlaşılmadı)
// is: bekle (ölçü okundu) | yaz (onaylandı) | git (adım değişir) | sil (son okunan silindi) | uyar
export function olcuCoz(metin, { taslak: t, adim, bekleyen = [] }) {
  const m = sade(metin), don = (is, yazi, ek = {}) => ({ is, bekleyen, yazi, ...ek }); if (!m) return null;
  const not = /^\s*not(?:\s+(?:al|yaz|et))?\s*[:,]?\s+(.+)$/i.exec(String(metin)); if (not) return { is: 'bekle', bekleyen: [...bekleyen, { tur: 'not', yazi: not[1].trim().slice(0, 300) }], yazi: 'Not okundu' };
  if (/^(tamam|evet|dogru|yaz|kaydet|onayla)( (tamam|evet|dogru|yaz|kaydet|onayla|hepsini))*$/.test(m)) return bekleyen.length ? don('yaz', 'Yazıldı') : don('uyar', 'Yazılacak bir ölçü yok.');
  if (/^(yanlis|hayir|olmadi|sil|geri al|iptal|onu sil|vazgec)( oldu)?$/.test(m)) return bekleyen.length ? { is: 'sil', bekleyen: bekleyen.slice(0, -1), yazi: 'Son okunan silindi' } : don('uyar', 'Silinecek bir ölçü yok. Yazılmış ölçüyü ekrandan düzeltin.');
  if (/^(hepsini sil|temizle)$/.test(m)) return { is: 'sil', bekleyen: [], yazi: 'Okunanlar silindi' };
  const git = a => bekleyen.length ? don('uyar', 'Önce okunan ölçüleri onaylayın: “tamam” deyin.') : don('git', a === 0 ? 'Oda' : OLCU_DUVARLARI[a - 1]?.[1] || 'Özet', { adim: a });
  if (/^(ileri|devam|sonraki|gec|siradaki)( duvar\w*)?$/.test(m)) return git(Math.min(OLCU_DUVARLARI.length + 1, adim + 1));
  if (/^(geri|onceki|geri don)( duvar\w*)?$/.test(m)) return git(Math.max(0, adim - 1));

  const l = parcala(metin), yeni = structuredClone(bekleyen), duvar = OLCU_DUVARLARI[adim - 1]?.[0];
  const dv = [['arka', 'arka'], ['sol', 'sol'], ['sag', 'sag'], ['on', 'on']], duvarMi = i => dv.find(([k]) => l[i] === k && (/^duvar/.test(l[i + 1] || '') || (adim === 0 && typeof l[i + 1] === 'object')))?.[1];
  if (!l.some(x => typeof x === 'object')) { // sayı yok: duvara git ya da öğe başlat
    const d = l.map((_, i) => duvarMi(i)).find(Boolean); if (d) return git(1 + OLCU_DUVARLARI.findIndex(x => x[0] === d));
    if (/^(oda|ozet)$/.test(m)) return git(m === 'oda' ? 0 : OLCU_DUVARLARI.length + 1);
  }
  let hedef = null, oge = null, degisti = 0, sorun = ''; // hedef: sıradaki sayının yazılacağı yer
  if (duvar) { const s = yeni.filter(o => o.tur === 'oge' && o.duvar === duvar).at(-1); oge = s || null; }
  const sonOge = tur => { // aynı türden son öğe: önce bekleyenler, sonra duvarda yazılı olanlar
    const s = yeni.filter(o => o.tur === 'oge' && o.duvar === duvar && o.oge === tur).at(-1); if (s) return s;
    const i = t.ogeler[duvar].findLastIndex(g => g.tur === tur); if (i < 0) return null;
    const o = { tur: 'oge', duvar, i, oge: tur, deger: {} }; yeni.push(o); return o;
  };
  for (let i = 0; i < l.length; i++) {
    const k = l[i];
    if (typeof k === 'object') {
      const h = hedef || (adim === 0 ? { oda: siradakiOda(t, yeni)?.[0] } : oge ? { alan: siradakiAlan(oge) } : {}); hedef = null;
      if (!h.oda && !h.alan) { sorun = duvar ? (oge ? 'Bu öğenin ölçüleri tamam. Yeni öğenin adını söyleyin.' : 'Önce neyi ölçtüğünüzü söyleyin: pencere, kapı, kolon, kiriş, su, gider, doğalgaz ya da priz.') : 'Bu ölçünün nereye ait olduğunu söyleyin: arka duvar, sol duvar, tavan…'; continue; }
      const alan = h.oda ? (h.oda === 'h' ? 'tavan' : h.oda) : h.alan, [mm, kac] = mmOku(k, l[i + 1], alan); i += kac - 1;
      if (mm > EN_COK || (mm <= 0 && alan !== 'x' && alan !== 'y')) { sorun = 'Bu ölçü olamaz; bir daha söyleyin.'; continue; }
      if (h.oda) { const e = yeni.find(o => o.tur === 'oda' && o.alan === h.oda); if (e) e.mm = mm; else yeni.push({ tur: 'oda', alan: h.oda, mm }); degisti++; }
      else if (!OLCU_TURLERI[oge.oge].alanlar.includes(h.alan)) sorun = `${OLCU_TURLERI[oge.oge].ad} için bu ölçü sorulmuyor.`;
      else { oge.deger[h.alan] = mm; degisti++; }
      continue;
    }
    const d = duvarMi(i); if (d) { hedef = { oda: d }; if (/^duvar/.test(l[i + 1] || '')) i++; continue; }
    if (/^tavan(?!dan)/.test(k)) { hedef = { oda: 'h' }; if (/^(yuksek|boy)/.test(l[i + 1] || '')) i++; continue; }
    if (adim === 0 && /^yuksek/.test(k)) { hedef = { oda: 'h' }; continue; }
    if (!duvar) { if (TUR.some(([r]) => r.test(k))) return don('uyar', 'Pencere, kapı ve tesisat için önce duvara geçin: “arka duvar” deyin.'); continue; }
    const tur = TUR.find(([r]) => r.test(k))?.[1];
    if (tur) {
      const son = TUR.find(([r]) => r.test(typeof l[i + 1] === 'string' ? l[i + 1] : ''))?.[1]; if (son === tur || (tur === 'su_giris' && son === 'gider')) continue; // "pis su gideri"
      if (tur === 'su_giris' && /^giris/.test(l[i + 1] || '')) i++;
      const s = /^(genisligi|eni|yuksekligi|boyu|derinligi|cikintisi)$/.test(l[i + 1] || '') ? sonOge(tur) : null; // "pencere genişliği doksan": var olan pencere
      if (s) oge = s; else { if (adet(t, duvar, yeni) >= 30) { sorun = 'Bu duvarda en çok 30 öğe olur.'; continue; } yeni.push(oge = { tur: 'oge', duvar, i: null, oge: tur, deger: {} }); degisti++; }
      hedef = null; continue;
    }
    const a = ALAN.find(([r]) => r.test(k))?.[1];
    if (a) {
      if (!oge) { sorun = 'Önce öğenin adını söyleyin: pencere, kapı, kolon…'; continue; }
      hedef = { alan: a };
      if (a === 'y' && /^yuksek/.test(l[i + 1] || '')) i++; // "yerden yüksekliği"
      if (a === 'x') while (/^(kenar|orta|uzakli)/.test(l[i + 1] || '')) i++;
    }
  }
  if (!degisti) return sorun ? don('uyar', sorun) : null;
  return { is: 'bekle', bekleyen: yeni.filter(o => o.tur !== 'oge' || o.i === null || Object.keys(o.deger).length), yazi: sorun };
}
// Ekrandaki "sıradaki ne" yazısı
export function siradakiYazi({ taslak: t, adim, bekleyen = [] }) {
  if (adim === 0) { const s = siradakiOda(t, bekleyen); return s ? `Sıradaki: ${s[1].toLocaleLowerCase('tr')}. Yalnız sayıyı söylemeniz yeter.` : 'Oda ölçüleri tamam. “İleri” deyin.'; }
  const d = OLCU_DUVARLARI[adim - 1]?.[0]; if (!d) return '“Not zemin bozuk” diyerek not ekleyebilirsiniz.';
  const o = bekleyen.filter(x => x.tur === 'oge' && x.duvar === d).at(-1), a = o && siradakiAlan(o);
  return a ? `Sıradaki: ${OLCU_TURLERI[o.oge].ad.toLocaleLowerCase('tr')}, ${alanAdi(o.oge, a).toLocaleLowerCase('tr')}.` : 'Öğenin adıyla başlayın: “pencere köşeden yüz yirmi genişlik doksan”.';
}
