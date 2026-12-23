// Gönyesiz duvar: köşede 3-4-5 yöntemiyle ölçülen üç uzunluktan köşe açısı, dolabın arkasında ve yanında kalacak boşluk, tezgah ve kapama payı.
// Şakul: duvarın 2 metrede ne kadar yattığı. Çizimdeki oda dik köşeli kalır; bu sayfa farkı yazar. 3B kütüphaneye bağlı değildir.
// Kayıt odanın kendindedir: p.oda.gonye = { kose: { 'arka-sol': { a, b, c } }, sakul: { arka: mm } }
import { TANIM, KAPAK_K } from './moduller.js';
import { duvarBoyu, kutu } from './yerlesim.js';

export const KOSELER = { 'arka-sol': 'Arka – sol köşe', 'arka-sag': 'Arka – sağ köşe', 'on-sol': 'Ön – sol köşe', 'on-sag': 'Ön – sağ köşe' };
const DUVAR_AD = { arka: 'arka duvar', sol: 'sol duvar', sag: 'sağ duvar', on: 'ön duvar' }, SAKUL_BOY = 2000;
export const ONEMSIZ = 3, SILIKON = 6, COK = 15; // mm: gözle görülmez · silikon ve süpürgelik kapatır · bundan çoğunda kapama ya da derin tezgah gerekir
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (v, n = 0) => Number(v).toLocaleString('tr-TR', { minimumFractionDigits: n, maximumFractionDigits: n, useGrouping: false });
const sinir = (v, az, cok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= az && n <= cok ? Math.round(n * 10) / 10 : null; };

export function gonyeAyari(p) {
  const g = p.oda?.gonye || {}, kose = {}, sakul = {};
  for (const k of Object.keys(KOSELER)) { const o = g.kose?.[k] || {}; kose[k] = { a: sinir(o.a, 300, 4000) || 1200, b: sinir(o.b, 300, 4000) || 900, c: sinir(o.c, 300, 6000) }; }
  for (const d of Object.keys(DUVAR_AD)) sakul[d] = sinir(g.sakul?.[d], -100, 100) || 0;
  return { kose, sakul };
}
// Köşe açısı (°); üç ölçü üçgen kurmuyorsa ya da açı 75–105 dışındaysa null (ölçü yanlış alınmıştır)
export function koseAcisi({ a, b, c }) {
  if (!a || !b || !c) return null;
  const k = (a * a + b * b - c * c) / (2 * a * b);
  if (!(k > -1 && k < 1)) return null;
  const aci = Math.acos(k) * 180 / Math.PI;
  return aci >= 75 && aci <= 105 ? Math.round(aci * 100) / 100 : null;
}

const DOLAP = m => ['alt', 'boy', 'ust'].includes(TANIM[m.tip]?.sinif) && m.duvar !== 'ada';
// Duvardaki dolap sırasının köşeye en yakın ucu ve en uzak ucu (köşeden mm)
function sira(p, duvar, sonda, sinif) {
  const L = duvarBoyu(duvar, p.oda), l = p.moduller.filter(m => m.duvar === duvar && DOLAP(m) && sinif.includes(TANIM[m.tip].sinif)).map(m => sonda ? [L - m.x - m.w, L - m.x, m] : [m.x, m.x + m.w, m]);
  // köşe dolabı iki duvara da yaslanır: komşu duvarda da köşeden başlar
  return l.length ? { yakin: Math.min(...l.map(x => x[0])), uzak: Math.max(...l.map(x => x[1])), derin: Math.max(...l.map(x => x[2].d)) + KAPAK_K } : null;
}

// Köşe köşe sonuçlar: [{ kose, ad, ana, yan, aci, fark (mm/m), acik (90'dan büyük), kol: { L, bosluk } | null, uc: { derin, pay } | null, tezgah }]
export function gonyeSonuclari(p) {
  const g = gonyeAyari(p), out = [];
  for (const [kose, ad] of Object.entries(KOSELER)) {
    const o = g.kose[kose], aci = koseAcisi(o), [ana, yan] = kose.split('-');
    if (!o.c) continue;
    if (aci == null) { out.push({ kose, ad, ana, yan, aci: null }); continue; }
    const t = Math.tan(Math.abs(aci - 90) * Math.PI / 180), acik = aci > 90;
    const A = sira(p, ana, yan === 'sag', ['alt', 'boy']) || sira(p, ana, yan === 'sag', ['ust']), B = sira(p, yan, ana === 'on', ['alt', 'boy']) || sira(p, yan, ana === 'on', ['ust']);
    const r = { kose, ad, ana, yan, aci, fark: Math.round(t * 1000 * 10) / 10, acik, kol: null, uc: null, tezgah: 0 };
    const kosede = p.moduller.some(m => /_(l?kose|kavis)$/.test(m.tip) && DOLAP(m) && (() => { const k = kutu(m, p.oda); return (yan === 'sol' ? k.x0 < 100 : k.x1 > p.oda.w - 100) && (ana === 'arka' ? k.z0 < 100 : k.z1 > p.oda.d - 100); })());
    if (B && (A && A.yakin < 100 || kosede) && B.yakin < 1200) r.kol = { L: Math.round(B.uzak), bosluk: Math.round(B.uzak * t) };
    if (A && A.yakin < 100 || kosede) r.uc = { derin: A?.derin || B?.derin || 0, pay: Math.round((A?.derin || B?.derin || 0) * t) };
    if (r.kol) r.tezgah = Math.ceil(r.kol.bosluk);
    out.push(r);
  }
  return out;
}
// Yatan duvarlar: [{ duvar, mm (2 m'de), one (üstü odaya yatık), h, bosluk }]
export function sakulSonuclari(p) {
  const g = gonyeAyari(p);
  return Object.entries(g.sakul).filter(([, v]) => v).map(([duvar, v]) => {
    const h = Math.max(0, ...p.moduller.filter(m => m.duvar === duvar && DOLAP(m)).map(m => m.h)); // her dolap duvara kendi değdiği yerden ayarlanır: kendi boyu sayılır
    return { duvar, mm: Math.abs(v), one: v > 0, h: Math.round(h), bosluk: Math.round(h * Math.abs(v) / SAKUL_BOY) };
  });
}

const derece = a => sayi(a, 1) + '°';
const care = b => b <= ONEMSIZ ? 'Önemsiz.' : b <= SILIKON ? 'Silikon ya da süpürgelik kapatır.' : b <= COK ? 'Tezgahın arkasını duvara alıştırın; açıkta kalan yanı kapamayla kapatın.' : 'Daha derin tezgah kestirin, açık uca kapama koyun.';
// Bir köşenin yazıları
export function koseYazilari(r) {
  if (r.aci == null) return ['Bu üç ölçü bir köşe oluşturmuyor. Yeniden ölçün.'];
  const l = [`Köşe ${derece(r.aci)}: gönyeden ${sayi(Math.abs(r.aci - 90), 1)}° ${r.acik ? 'açık' : 'kapalı'}, metrede ${sayi(r.fark, 1)} mm.`];
  if (r.fark < 1) return ['Köşe gönyesinde; pay gerekmez.'];
  if (r.kol) l.push(`${DUVAR_AD[r.yan][0].toLocaleUpperCase('tr')}${DUVAR_AD[r.yan].slice(1)}daki sıra gönyesinde kurulursa ${r.acik ? `duvardan uzaklaşır: köşede 0, ${sayi(r.kol.L)} mm sonra` : 'köşede duvara yanaşmaz: uçta 0, köşede'} ${r.kol.bosluk} mm boşluk kalır. ${care(r.kol.bosluk)}`);
  if (r.uc && r.uc.pay > ONEMSIZ) l.push(r.acik ? `Dolabın yanıyla ${DUVAR_AD[r.yan]} arası arkada 0, önde ${r.uc.pay} mm açılır; görünen yere kapama koyun.` : `${DUVAR_AD[r.ana][0].toLocaleUpperCase('tr')}${DUVAR_AD[r.ana].slice(1)}daki sıraya köşede en az ${r.uc.pay} mm pay bırakın: duvar öne doğru daralıyor, dolap yerine girmez.`);
  if (r.tezgah > SILIKON) l.push(`Tezgahçıya söyleyin: ${DUVAR_AD[r.yan]} kolunun arka kenarı ${r.acik ? 'uçta' : 'köşede'} ${r.tezgah} mm daha derin kesilecek.`);
  return l;
}
export const sakulYazisi = r => `${DUVAR_AD[r.duvar][0].toLocaleUpperCase('tr')}${DUVAR_AD[r.duvar].slice(1)}: üstü ${r.one ? 'odaya doğru yatık' : 'geriye kaçık'}, 2 metrede ${sayi(r.mm)} mm. ` + (r.h ? `${sayi(r.h)} mm boyundaki dolap şakulünde kurulursa ${r.one ? 'altta' : 'üstte'} ${r.bosluk} mm boşluk kalır. ${r.bosluk <= SILIKON ? 'Askı ayarı ya da ince takoz kapatır.' : 'Arkasına takoz koyun, yanını duvara alıştırılmış kapamayla kapatın.'}` : 'Bu duvarda dolap yok.');
// Öbür sayfalara (tezgah planı, montaj kartı) giden kısa notlar
export const gonyeNotlari = p => [...gonyeSonuclari(p).filter(r => r.aci != null && r.fark >= 1).flatMap(r => koseYazilari(r).map((y, i) => i ? y : `${r.ad}. ${y}`)), ...sakulSonuclari(p).filter(r => r.h && r.bosluk > ONEMSIZ).map(sakulYazisi)];
export function gonyeMaddeleri(p) {
  return [...gonyeSonuclari(p).filter(r => r.aci != null && Math.max(r.kol?.bosluk || 0, r.uc && !r.acik ? r.uc.pay : 0) > SILIKON).map(r => ({ tur: 'uyari', mesaj: `${r.ad} ${derece(r.aci)}: ${r.kol && r.kol.bosluk > SILIKON ? `dolap arkasında ${r.kol.bosluk} mm boşluk kalır` : `köşede ${r.uc.pay} mm pay gerekir`}. Ayrıntısı “Duvar gönyesi” sayfasında.` })),
    ...sakulSonuclari(p).filter(r => r.h && r.bosluk > COK).map(r => ({ tur: 'uyari', mesaj: `${DUVAR_AD[r.duvar][0].toLocaleUpperCase('tr')}${DUVAR_AD[r.duvar].slice(1)} şakulünde değil: dolap ${r.one ? 'altında' : 'üstünde'} ${r.bosluk} mm boşluk kalır.` }))];
}

// Köşenin üstten görünüşü: kesik çizgi gönye, kalın çizgi gerçek duvar (eğim büyütülerek çizilir)
function koseSvg(r) {
  const W = 230, H = 170, sag = r.yan === 'sag', on = r.ana === 'on', X = x => sag ? W - x : x, Y = y => on ? H - y : y, o = 26, e = Math.min(24, Math.max(6, Math.abs(r.aci - 90) * 7)) * (r.acik ? -1 : 1), son = H - 14;
  const B = Math.min(50, H / 3), n = (x, y) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`;
  return `<svg class="gnSvg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${kac(r.ad)} ${derece(r.aci)}"><polygon class="gnDolap" points="${n(o + (r.acik ? 0 : e), o)} ${n(W - 10, o)} ${n(W - 10, o + B)} ${n(o + (r.acik ? 0 : e), o + B)}"/>${r.kol ? `<polygon class="gnDolap" points="${n(o + (r.acik ? 0 : e), o + B)} ${n(o + (r.acik ? 0 : e) + B, o + B)} ${n(o + (r.acik ? 0 : e) + B, son)} ${n(o + (r.acik ? 0 : e), son)}"/>` : ''}
    <polygon class="gnBosluk" points="${r.acik ? `${n(o, o)} ${n(o, son)} ${n(o + e, son)}` : `${n(o, o)} ${n(o + e, o)} ${n(o + e, son)}`}"/><line class="gnKesik" x1="${X(o)}" y1="${Y(o)}" x2="${X(o)}" y2="${Y(son)}"/><polyline class="gnDuvar" points="${n(W - 6, o)} ${n(o, o)} ${n(o + e, son)}"/><text x="${X(o + 74)}" y="${Y(o + B + 34)}" text-anchor="middle">${derece(r.aci)}</text></svg>`;
}

export function gonyeSayfa(p) {
  const g = gonyeAyari(p), S = gonyeSonuclari(p), Z = sakulSonuclari(p), tarih = new Date().toLocaleDateString('tr-TR');
  const gir = (k, a, ad) => `<label class="alan"><span>${ad}</span><input type="number" data-gn="${k}.${a}" value="${g.kose[k][a] ?? ''}" min="300" max="6000" step="1" inputmode="numeric"><em>mm</em></label>`;
  const kose = Object.entries(KOSELER).map(([k, ad]) => {
    const r = S.find(x => x.kose === k), [ana, yan] = k.split('-');
    return `<div class="gnKose"><h2 class="araBaslik">${ad}</h2><div class="kagitAyar yazdirma">${gir(k, 'a', DUVAR_AD[ana][0].toLocaleUpperCase('tr') + DUVAR_AD[ana].slice(1) + 'da')}${gir(k, 'b', DUVAR_AD[yan][0].toLocaleUpperCase('tr') + DUVAR_AD[yan].slice(1) + 'da')}${gir(k, 'c', 'İki işaretin arası')}</div>
      ${r ? `<div class="gnSonuc${r.aci == null || r.fark * 0.6 > COK ? ' dikkat' : ''}">${r.aci != null && r.fark >= 1 ? koseSvg(r) : ''}<ul class="duzListe">${koseYazilari(r).map(y => `<li>${kac(y)}</li>`).join('')}</ul></div>` : `<p class="aciklama yazdirma">Gönyesinde olsaydı iki işaretin arası ${sayi(Math.hypot(g.kose[k].a, g.kose[k].b))} mm olurdu.</p>`}</div>`;
  }).join('');
  return `<section class="sayfa maliyet gonye"><header><h1>${kac(p.ad)}</h1><span>Duvar gönyesi ve şakulü</span><span>${tarih}</span></header>
    <p class="aciklama yazdirma"><b>Nasıl ölçülür.</b> Köşeden arka duvarda 1200 mm, yan duvarda 900 mm işaretleyin; iki işaretin arasını ölçüp yazın. Tezgah yüksekliğinde ölçün. İşaretler ne kadar uzaksa sonuç o kadar doğru olur; başka uzunlukta işaretlediyseniz kutuları değiştirin. 1 mm okuma hatası açıyı yaklaşık 0,1° değiştirir.</p>
    <div class="gnKoseler">${kose}</div>
    <h2 class="araBaslik">Duvar şakulü</h2><p class="aciklama yazdirma">2 metrelik teraziyi duvara dayayın, üstte ya da altta kalan boşluğu yazın. Üstü odaya doğru yatıksa artı (+), geriye kaçıksa eksi (−) yazın.</p>
    <div class="kagitAyar yazdirma">${Object.entries(DUVAR_AD).map(([d, ad]) => `<label class="alan"><span>${ad[0].toLocaleUpperCase('tr') + ad.slice(1)}</span><input type="number" data-gn="sakul.${d}" value="${g.sakul[d] || ''}" min="-100" max="100" step="1"><em>mm</em></label>`).join('')}</div>
    ${Z.length ? `<ul class="duzListe">${Z.map(r => `<li>${kac(sakulYazisi(r))}</li>`).join('')}</ul>` : ''}
    <p class="aciklama">Çizimdeki oda dik köşeli kalır, dolap ölçüleri değişmez. Hesap dolapların ön ve arka duvara yaslandığını, yan duvardaki sıranın ona gönyeli kurulduğunu varsayar. Bu notlar tezgah planında ve montaj kartında da yazar.</p></section>`;
}
