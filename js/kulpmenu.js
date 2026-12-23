// Kulp yeri menüsü: modül panelinde, çoklu seçimde ve tasarım tahtasında aynı menü kullanılır. Burada menünün görünümü (HTML, SVG) ve
// seçimin modüle yazılması vardır; tıklama ve sürükleme ana.js'te bağlanır. Kulpun nereye oturduğunu kulpyer.js hesaplar.
import { kulpYerleri, parcalar, TANIM, alanlar } from './moduller.js';
import { kulpPaylari, konumdanYer, yanKaydi, dikKaydi, yerYaz, yerTemiz, sigarMi, noktasalMi, KULP_TURLERI } from './kulpyer.js';
import { kulpAraligi, kulpBilgisi } from './kulplar.js';
import { golaAyari, golaRengi, golaSecimi, GOLA_RENKLERI, GOLA_HAZIR, GOLA_SINIR, GOLA_SURUM, SARKIK_OLUR, KENDIN_TURLERI, KENDIN_ALAN, KENDIN_SINIR, kendinAyari, kendindenMi } from './kulpsuz.js';
import { parcaRengi } from './ortak.js';
import { dugumBul, ozelMi } from './tasarim.js';
import { menteseHizalari, islemeKurali } from './isleme.js';

const n1 = v => Math.round(v * 10) / 10;
const mm = v => String(n1(v)).replace('.', ',');
const SINIF = { alt: 'alt', ust: 'üst', boy: 'boy' };
const TEKIL = { kapak: 'kapak', kalkar: 'kapak', duser: 'kapak', cekmece: 'çekmece', makine: 'ön yüz' }, COGUL = { kapak: 'kapaklar', kalkar: 'kapaklar', duser: 'kapaklar', cekmece: 'çekmeceler', makine: 'ön yüzler' };

// Modülün kulplu ön yüzleri. id: yol|anahtar. Yana bakan kapak (L köşe) önden görünmez: çizimde öbür kapağın yanına açılmış olarak konur
// (u = k × yerel konum + s).
export function kulpOnleri(m) {
  const l = kulpYerleri(m), on = l.filter(e => !e.bakis), x0 = Math.min(...on.map(e => e.panel.X0), m.w), x1 = Math.max(...on.map(e => e.panel.X1), 0);
  return l.map(e => ({ ...e, id: e.yol + '|' + e.anahtar, k: e.bakis === 'x+' ? -1 : 1, s: e.bakis === 'x+' ? x0 - 24 + e.panel.X0 : e.bakis ? x1 + 24 - e.panel.X0 : 0 }));
}
const u = (e, v) => e.k * v + e.s;
// Seçili ön yüz: verilen kimlik, yoksa (tahtada) o bölmenin ilki, yoksa modülün ilki
export const kulpSecili = (onler, id, yol = null) => onler.find(e => e.id === id) || (yol != null ? onler.find(e => e.yol === yol) : null) || onler[0] || null;
// Kulpun ekrandaki köşesi: { yan: sol | orta | sag, dik: ust | orta | alt }
export function kulpKosesi(e) {
  const { X0, Y0, X1, Y1 } = e.panel, { cx, cy } = e.kulp, a = cx - (X0 + X1) / 2, b = cy - (Y0 + Y1) / 2;
  return { yan: Math.abs(a) < 2 ? 'orta' : a * e.k < 0 ? 'sol' : 'sag', dik: Math.abs(b) < 2 ? 'orta' : b < 0 ? 'alt' : 'ust' };
}
const cevir = (e, yan) => e.k < 0 && yan !== 'orta' ? (yan === 'sol' ? 'sag' : 'sol') : yan; // ekrandaki yan ↔ kapağın kendi ekseni

const KOSE_PAY = 120;
// Menüdeki bir işlemin vereceği yer. is: 'yer.<yan>.<dik>' (dokuz nokta) | 'yon.<dikey|yatay>' | 'yanPay' | 'dikPay' (deger: mm)
export function yeniYer(e, is, deger) {
  const simdi = konumdanYer(e, e.kulp.cx, e.kulp.cy, { adim: 0.1, oturma: 2 }), yon = e.kulp.dikey ? 'dikey' : 'yatay', eski = e.ayar || null;
  if (is.startsWith('yer.')) {
    const [, yan, dik] = is.split('.'), kalan = v => v >= 15 && v <= KOSE_PAY ? v : null; // elle verilmiş küçük kenar payı yeni köşede de geçerli; ortalara sürüklenmiş kulp gerçekten köşeye gider
    return yerTemiz({ yan: yanKaydi(e.tur, cevir(e, yan), e.solda), dik: dikKaydi(dik, e.el), yon, yanPay: kalan(eski?.yanPay), dikPay: kalan(eski?.dikPay) });
  }
  if (is.startsWith('yon.')) { // kulp döner: köşesi aynı kalır, uç ve orta uzaklıkları yer değiştirir
    const y = is.slice(4);
    return yerTemiz({ yan: eski?.yan || simdi.yan, dik: eski?.dik || simdi.dik, yon: y, ...(y === yon ? { yanPay: eski?.yanPay, dikPay: eski?.dikPay } : { yanPay: eski?.dikPay, dikPay: eski?.yanPay }) });
  }
  return yerTemiz({ ...simdi, [is]: deger });
}

// Yeri modüle yazar (yer null: siler). kapsam: 'tek' yalnız bu ön yüz | 'bolme' özel modülün bu bölmesi | 'tur' modüldeki aynı türün hepsi
export function kulpYeriYaz(m, e, yer, kapsam = 'tur') {
  if (ozelMi(m) && Array.isArray(m.satirlar)) m.satirlar = JSON.parse(JSON.stringify(m.satirlar)); // çoğaltılmış modüller aynı listeyi paylaşabilir
  const sil = (o, tek, tur) => { for (const a of Object.keys(o.kulpYer?.tek || {})) if (tek && a.replace(/\d+$/, '') === e.tur) yerYaz(o, 'tek.' + a, null); if (tur) yerYaz(o, e.tur, null); };
  const gez = (liste, fn) => { for (const s of liste || []) { fn(s); gez(s.satirlar, fn); gez(s.sutunlar, fn); } };
  const sahip = (kapsam !== 'tur' && e.yol !== '' && dugumBul(m, e.yol)?.dugum) || m;
  if (kapsam === 'tek') yerYaz(sahip, 'tek.' + e.anahtar, yer);
  else {
    if (kapsam === 'tur') gez(ozelMi(m) ? m.satirlar : null, s => sil(s, true, true));
    sil(sahip, true, false);
    yerYaz(sahip, e.tur, yer);
  }
}
// Projedeki bütün alt | üst | boy dolapların ayarı: kendi ayarı olanlar da buna uyar, sonradan eklenenler de. yer null: proje ayarı kalkar.
export function sinifaYaz(p, sinif, tur, yer) {
  const hepsi = { ...(p.ayar.kulpYer || {}) }, s = { ...(hepsi[sinif] || {}) };
  if (yer) s[tur] = yerTemiz(yer); else delete s[tur];
  if (Object.keys(s).length) hepsi[sinif] = s; else delete hepsi[sinif];
  if (Object.keys(hepsi).length) p.ayar.kulpYer = hepsi; else delete p.ayar.kulpYer;
  if (yer) for (const m of p.moduller) if (TANIM[m.tip]?.sinif === sinif) kulpYeriYaz(m, { tur, yol: '' }, null, 'tur');
}

// Vida deliklerinin kapak üstündeki yerleri (delme için): kapağın solundan ve üstünden, mm. Delik açılmayan modelde (kenar profili, boy kulp) null
export function kulpDelikleri(m, e) {
  const kod = m.kulp || 'cubuk', { cx, cy, L, dikey } = e.kulp, b = kulpBilgisi(kod).bicim;
  if (b === 'boy' || b === 'tir') return null;
  const ara = kulpAraligi(kod, L), { X0, X1, Y1 } = e.panel, sol = x => n1(e.k > 0 ? x - X0 : X1 - x);
  return { ara, nokta: (ara ? [-ara / 2, ara / 2] : [0]).map(d => ({ x: cx + (dikey ? 0 : d), y: cy + (dikey ? d : 0) })).map(p => ({ ...p, sol: sol(p.x), ust: n1(Y1 - p.y) })).sort((a, c) => a.sol - c.sol || a.ust - c.ust) };
}
// Kulp deliği menteşe yuvasına (Ø35) denk geliyor mu; kapağın dışına düşüyor mu
export function kulpSorunu(m, e, p) {
  const d = kulpDelikleri(m, e), kod = m.kulp || 'cubuk', uzun = e.kulp.dikey ? e.panel.Y1 - e.panel.Y0 : e.panel.X1 - e.panel.X0;
  if (!sigarMi(kod, uzun)) return 'Kulp bu yönde kapağa sığmıyor: kısaltılmış çizildi. Daha kısa model seçin ya da kulpu çevirin.';
  if (!d) return '';
  const { X0, Y0, X1, Y1 } = e.panel;
  if (d.nokta.some(q => q.x < X0 + 8 || q.x > X1 - 8 || q.y < Y0 + 8 || q.y > Y1 - 8)) return 'Vida deliği kapağın kenarına çok yakın: kulpu içeri alın.';
  if ((e.mentese === 'sol' || e.mentese === 'sag') && e.tur === 'kapak') {
    const R = islemeKurali(p), yx = e.mentese === 'sol' ? X0 + R.yuvaKenar : X1 - R.yuvaKenar, sinir = R.yuvaCap / 2 + R.kulpCap / 2 + 2;
    if (menteseHizalari(Y1 - Y0, R, X1 - X0).some(h => d.nokta.some(q => Math.hypot(q.x - yx, q.y - (Y0 + h)) < sinir))) return 'Kulpun vida deliği menteşe yuvasına denk geliyor: kulpu kaydırın.';
  }
  return '';
}

// Menüdeki küçük çizim: modülün önü, tıklanan kapaklar ve sürüklenen kulp. kilavuz: sürüklerken ortaya oturma çizgileri
export function kulpCizimi(m, secili, r = {}, { kilavuz = false, yol = null } = {}) {
  const onler = kulpOnleri(m), S = kulpSecili(onler, secili, yol);
  if (!S) return '';
  const yan = onler.some(e => e.bakis), kenar = onler.flatMap(e => [u(e, e.panel.X0), u(e, e.panel.X1)]), x0 = yan ? Math.min(...kenar) : 0, x1 = yan ? Math.max(...kenar) : m.w, pay = Math.max(x1 - x0, m.h) * 0.02, H = m.h;
  const dik = (X0, Y0, X1, Y1, ek) => `<rect x="${n1(Math.min(X0, X1))}" y="${n1(H - Y1)}" width="${n1(Math.abs(X1 - X0))}" height="${n1(Y1 - Y0)}"${ek}/>`;
  let s = `<svg class="ky-svg" viewBox="${n1(x0 - pay)} ${n1(-pay)} ${n1(x1 - x0 + 2 * pay)} ${n1(H + 2 * pay)}" xmlns="http://www.w3.org/2000/svg" style="aspect-ratio:${n1(x1 - x0 + 2 * pay)}/${n1(H + 2 * pay)}">`;
  if (!yan) s += dik(0, 0, m.w, H, ' class="ky-govde"');
  for (const q of parcalar(m).filter(q => q.tur === 'kapak' && q.mat !== 'kulp' && !q.sekil && !q.bakis && !q.sus && Number.isFinite(q.sx)).sort((a, b) => a.z + a.sz - b.z - b.sz))
    s += dik(q.x, q.y, q.x + q.sx, q.y + q.sy, ` class="ky-parca" fill="${q.mat === 'cam' ? '#bcd3dc' : parcaRengi(q, m, r) || '#d9d4c9'}"`);
  for (const e of onler) {
    const { X0, Y0, X1, Y1 } = e.panel;
    s += dik(u(e, X0), Y0, u(e, X1), Y1, ` class="ky-on${e.id === S.id ? ' secili' : ''}" data-ky-on="${e.id}"${e.bakis ? ` style="fill:${m.kapakRenk || (TANIM[m.tip].sinif === 'ust' ? r.ustKapak : r.kapak) || '#d9d4c9'}"` : ''}`);
  }
  if (kilavuz) {
    const { X0, Y0, X1, Y1 } = S.panel, kose = kulpKosesi(S);
    if (kose.yan === 'orta') s += `<line class="ky-orta" x1="${n1(u(S, (X0 + X1) / 2))}" x2="${n1(u(S, (X0 + X1) / 2))}" y1="${n1(H - Y1)}" y2="${n1(H - Y0)}"/>`;
    if (kose.dik === 'orta') s += `<line class="ky-orta" x1="${n1(u(S, X0))}" x2="${n1(u(S, X1))}" y1="${n1(H - (Y0 + Y1) / 2)}" y2="${n1(H - (Y0 + Y1) / 2)}"/>`;
  }
  const ince = Math.max(x1 - x0, H) / 60; // küçük çizimde kulp bundan ince görünmez
  for (const e of onler) {
    const { cx, cy, L, dikey, nokta } = e.kulp, en = Math.max(ince, 14), a = nokta ? Math.max(en, 30) : dikey ? en : L, b = nokta ? a : dikey ? L : en, sec = e.id === S.id, tut = Math.max(ince * 2.4, 40);
    s += `<g class="ky-kulp${sec ? ' secili' : ''}" data-ky-kulp="${e.id}"><title>${sec ? 'Sürükleyin: kulpun yeri' : 'Tıklayın: bu kulpu seçer'}</title>`
      + dik(u(e, cx) - a / 2 - tut / 2, cy - b / 2 - tut / 2, u(e, cx) + a / 2 + tut / 2, cy + b / 2 + tut / 2, ' class="ky-tut"')
      + `<rect class="ky-cubuk" x="${n1(u(e, cx) - a / 2)}" y="${n1(H - cy - b / 2)}" width="${n1(a)}" height="${n1(b)}" rx="${n1(Math.min(a, b) / 2)}"/></g>`;
  }
  return s + '</svg>';
}
// Çizimdeki nokta (çizim birimi) → kapağın kendi ekseninde kulpun ortası
export const cizimdenKonum = (m, e, x, y) => ({ cx: (x - e.s) / e.k, cy: m.h - y });

// ---- Kulp türü: ayrı kulp, gola profili, kapağın kendinden, kulpsuz ----
export const KULP_TUR = { kulp: 'Kulp', gola: 'Gola', kendin: 'Kendinden', yok: 'Kulpsuz' };
export const kulpTuru = kod => kod === 'gola' ? 'gola' : kendindenMi(kod) ? 'kendin' : kulpBilgisi(kod || 'cubuk').bicim === 'yok' ? 'yok' : 'kulp';
const secici = (ad, is, secenek, secili) => `<div class="kt-satir"><span>${ad}</span><div class="secici" role="group" aria-label="${ad}">${secenek.map(([k, t]) => `<button type="button" data-kt="${is}.${k}" class="${k === secili ? 'aktif' : ''}">${t}</button>`).join('')}</div></div>`;
const olcuAlani = (kok, k, [alt, ust, ad], v) => `<label class="alan"><span>${ad}</span><input type="number" inputmode="decimal" data-kt-olcu="${kok}.${k}" value="${v}" min="${alt}" max="${ust}" step="1"><em>mm</em></label>`;
// liste: ayarı değişecek dolaplar (kulplu olanlar). Üstte tür seçimi; gola ve kendinden kulpta o türün ayarları. tahta: proje ölçüleri gösterilmez
export function kulpTurMenu(liste, p, { tahta = false, acik = false } = {}) {
  const turler = new Set(liste.map(o => kulpTuru(o.kulp))), tur = turler.size > 1 ? '' : [...turler][0];
  let h = `<div class="secici kt-tur" role="group" aria-label="Kulp türü">${Object.entries(KULP_TUR).map(([k, ad]) => `<button type="button" data-kt="tur.${k}" class="${k === tur ? 'aktif' : ''}">${ad}</button>`).join('')}</div>`;
  if (tur === 'gola') return h + golaMenu(liste, p, tahta, acik);
  if (tur === 'kendin') return h + kendinMenu(liste, p, tahta, acik);
  if (tur === 'yok') h += '<p class="ipucu kisa">Kapaklara kulp takılmaz; bas-aç mekanizmayla açılır.</p>';
  return h;
}
const hepsiDugme = ad => `<div class="dugmeler ky-dugme"><button type="button" data-kt="hepsi" title="Projedeki bütün dolapların kulbu bu seçime döner">${ad}</button></div>`;
function golaMenu(liste, p, tahta, acik) {
  const A = golaAyari(p.ayar), ortak = fn => { const s = new Set(liste.map(fn)); return s.size > 1 ? '' : [...s][0]; }, renk = ortak(o => golaRengi(o, A)?.kod || '');
  let h = `<div class="kt-satir"><span>Profil rengi</span><div class="kt-renk" role="group" aria-label="Profil rengi">${GOLA_RENKLERI.map(([k, ad, r]) => `<button type="button" data-kt="renk.${k}" class="${k === renk ? 'aktif' : ''}"><i class="kt-${k}" style="--r:${r}"></i>${ad}</button>`).join('')}</div></div>`;
  if (!A.yeni) return h + '<p class="ipucu kisa">Bu projedeki gola eski ölçüyle, ince şerit olarak çiziliyor. Gerçek profile geçince kapak ölçüleri değişir: kapak ve çekmece önleri kısalır, yan panellere profil kertmesi gelir.</p>'
    + (tahta ? '' : '<div class="dugmeler ky-dugme"><button type="button" data-kt="golaYeni">Gerçek gola profiline geç</button></div>');
  const ps = liste.map(o => [o, parcalar(o)]), cek = ps.filter(([, l]) => l.filter(q => q.ad === 'Çekmece önü').length > 1).map(e => e[0]), sark = liste.filter(o => SARKIK_OLUR.has(o.tip)), boy = liste.filter(o => TANIM[o.tip].sinif === 'boy' && alanlar(o).mentese);
  const bir = (l, fn) => { const s = new Set(l.map(fn)); return s.size > 1 ? null : [...s][0]; };
  if (cek.length) h += secici('Çekmecelerde', 'cekmece', [['her', 'Her çekmecede'], ['iki', 'İki çekmecede bir']], bir(cek, o => golaSecimi(o, A, 'cekmece')));
  if (sark.length) h += secici('Üst dolapta', 'ustKapak', [['basac', 'Bas-aç'], ['sarkik', 'Alttan tutulan']], bir(sark, o => golaSecimi(o, A, 'ustKapak')));
  if (boy.length) {
    const s = bir(boy, o => o.gola?.dikey || '');
    h += `<label class="alan"><span>Dikey profil</span><select data-kt-sec="dikey">${s == null ? '<option value="-" selected>Karışık</option>' : ''}${[['', 'Yok (bas-aç)'], ['sol', 'Solunda'], ['sag', 'Sağında'], ['k-sol', 'Soldaki komşu dolapta'], ['k-sag', 'Sağdaki komşu dolapta']].map(([k, t]) => `<option value="${k}"${k === s ? ' selected' : ''}>${t}</option>`).join('')}</select></label>`;
  }
  if (!ps.some(([, l]) => l.some(q => q.gola)) && !sark.length && !boy.length) h += '<p class="ipucu kisa">Bu dolapta gola profili yoktur; kapağı bas-aç mekanizmayla açılır.</p>';
  if (!tahta) {
    h += `<details class="kt-olcu"${acik ? ' open' : ''}><summary>Profil ölçüleri · L ${mm(A.L)}, C ${mm(A.C)} mm</summary><div class="secici">${GOLA_HAZIR.map(([ad, o, ipucu], i) => `<button type="button" data-kt="hazir.${i}" title="${ipucu}" class="${o.L === A.L && o.C === A.C ? 'aktif' : ''}">${ad}</button>`).join('')}</div>${Object.entries(GOLA_SINIR).map(([k, s]) => olcuAlani('gola', k, s, A[k])).join('')}<p class="ipucu kisa">Ölçüler bütün projede geçerlidir. Aldığınız profilin ölçüsünü yazın; kapak boyu ve CNC kertmesi buna göre değişir.</p></details>`;
    h += hepsiDugme('Bütün dolapları böyle golalı yap');
  }
  return h;
}
function kendinMenu(liste, p, tahta, acik) {
  const kodlar = new Set(liste.map(o => o.kulp)), kod = kodlar.size > 1 ? '' : [...kodlar][0], A = kendinAyari(p.ayar), ps = liste.map(o => [o, parcalar(o).filter(q => q.kendin)]);
  const bir = (l, fn) => { const s = new Set(l.map(fn)); return s.size > 1 ? null : [...s][0]; };
  let h = `<div class="secici" role="group" aria-label="Kendinden kulp biçimi">${[['jkulp', 'J kulp'], ['pah', '45° pah'], ['oyma', 'Parmak oyması']].map(([k, ad]) => `<button type="button" data-kt="kendin.${k}" class="${k === kod ? 'aktif' : ''}" title="${KENDIN_TURLERI[k]}">${ad}</button>`).join('')}</div>`;
  const kapakli = ps.filter(([, l]) => l.some(q => q.ad === 'Kapak' && q.mentese !== 'ust')).map(e => e[0]), cek = ps.filter(([, l]) => l.some(q => q.ad === 'Çekmece önü')).map(e => e[0]);
  if (!ps.some(e => e[1].length)) return h + '<p class="sorun">⚠ Bu dolabın kapağına uygulanamaz: cam, alüminyum çerçeveli, kavisli ya da tutamaklı modelde kendinden kulp açılmaz.</p>';
  if (kapakli.length) h += secici('Kapakta', 'kenar.kapak', [['', 'Kendi yeri'], ['ust', 'Üst'], ['alt', 'Alt'], ['yan', 'Yan']], bir(kapakli, o => o.kendin?.kapak || ''));
  if (cek.length) h += secici('Çekmecede', 'kenar.cekmece', [['', 'Üst'], ['alt', 'Alt']], bir(cek, o => o.kendin?.cekmece === 'alt' ? 'alt' : ''));
  if (!tahta) {
    if (kod) h += `<details class="kt-olcu"${acik ? ' open' : ''}><summary>Ölçüler · ${KENDIN_ALAN[kod].map(k => mm(A[k])).join(' × ')} mm</summary>${KENDIN_ALAN[kod].map(k => olcuAlani('kendin', k, KENDIN_SINIR[k], A[k])).join('')}<p class="ipucu kisa">Ölçüler bütün projede geçerlidir. ${kod === 'oyma' ? 'Oyma, kapağın dış hattıyla birlikte CNC\'de kesilir.' : 'Özel bıçak ister: ölçüyü elinizdeki bıçağa göre verin. Yeri işleme föyüne yazılır, CNC programına girmez.'}</p></details>`;
    if (kod) h += hepsiDugme('Bütün dolapları böyle yap');
  }
  return h;
}
// Menüdeki seçimi dolaba yazar. Dönen: değişti mi. (Proje ayarları ana.js'te)
const yazAlt = (m, kok, alan, v) => { const o = { ...(m[kok] || {}) }; if (v) o[alan] = v; else delete o[alan]; if (Object.keys(o).length) m[kok] = o; else delete m[kok]; };
export function kulpTurYaz(m, is, p) {
  const [alan, a, b] = is.split('.'), A = golaAyari(p.ayar);
  if (alan === 'tur') {
    if (kulpTuru(m.kulp) === a) return;
    m.kulp = a === 'gola' ? 'gola' : a === 'kendin' ? 'jkulp' : a === 'yok' ? 'yok' : kulpTuru(p.ayar.kulp) === 'kulp' ? p.ayar.kulp || 'cubuk' : 'cubuk';
  } else if (alan === 'renk') { if (m.kulp === 'gola') yazAlt(m, 'gola', 'renk', a === A.renk ? '' : a); }
  else if (alan === 'cekmece' || alan === 'ustKapak') yazAlt(m, 'gola', alan, a === A[alan] ? '' : a);
  else if (alan === 'dikey') {
    if (TANIM[m.tip].sinif !== 'boy' || !alanlar(m).mentese) return;
    yazAlt(m, 'gola', 'dikey', a || '');
    if (a) m.mentese = a.endsWith('sol') ? 'sag' : 'sol'; // kapak profilin olduğu yandan tutulur, menteşe karşıdadır
  } else if (alan === 'kendin') m.kulp = a;
  else if (alan === 'kenar') yazAlt(m, 'kendin', a, b || '');
}
// Projede önceden çizilmiş gola yoksa gerçek ölçülü profil açılır; varsa kullanıcı kendisi geçer (kapak ölçüleri değişir)
export function golaHazirla(p) {
  if (golaAyari(p.ayar).yeni || JSON.stringify(p).includes('"kulp":"gola"')) return;
  p.ayar.gola = { ...(p.ayar.gola || {}), olcu: GOLA_SURUM };
}
// Dolabın kulp seçimini projenin tamamına yayar
export function kulpHepsineYaz(p, m) {
  const kod = m.kulp, A = golaAyari(p.ayar), { gola, kendin } = m;
  if (kod === 'gola') {
    p.ayar.gola = { ...(p.ayar.gola || {}), renk: golaRengi(m, A)?.kod, cekmece: golaSecimi(m, A, 'cekmece'), ustKapak: golaSecimi(m, A, 'ustKapak') };
    if (!p.ayar.gola.renk) delete p.ayar.gola.renk;
  }
  p.ayar.kulp = kod;
  for (const o of p.moduller) {
    o.kulp = kod;
    if (kod === 'gola') { if (o.gola) { if (o.gola.dikey) o.gola = { dikey: o.gola.dikey }; else delete o.gola; } }
    else if (kendindenMi(kod)) { if (kendin) o.kendin = { ...kendin }; else delete o.kendin; }
  }
}

const nedenYok = m => {
  const k = m.kulp || 'cubuk', b = kulpBilgisi(k).bicim;
  return k === 'gola' ? 'Gola profilli dolapta ayrı kulp yoktur; kapak kanaldan açılır.' : b === 'yok' ? 'Bu dolap kulpsuz. Kulp takmak için yukarıdan bir model seçin.'
    : parcalar(m).some(q => q.tur === 'kapak' && !q.sekil) ? 'Bu kapak modelinin tutamağı kendindedir; ayrı kulp takılmaz.' : 'Bu dolapta kulp takılan kapak yok.';
};
// Kapsam seçenekleri: yalnızca anlamlı olanlar
export function kulpKapsamlari(m, onler, S, coklu = null) {
  if (coklu) return [['tur', '']];
  const ayni = onler.filter(e => e.tur === S.tur), bolmede = ayni.filter(e => e.yol === S.yol), l = [];
  if (ozelMi(m) ? bolmede.length > 1 : ayni.length > 1) l.push(['tek', `Yalnız bu ${TEKIL[S.tur]}`]);
  if (ozelMi(m) && ayni.length > bolmede.length) l.push(['bolme', 'Bu bölme']);
  l.push(['tur', ayni.length > 1 ? `Bütün ${COGUL[S.tur]}` : `Bu ${TEKIL[S.tur]}`]);
  return l;
}
export const gecerliKapsam = (secenek, istenen) => secenek.some(k => k[0] === istenen) ? istenen : secenek[secenek.length - 1][0];

// Kenar uzaklığı alanları (yatayda ve düşeyde)
export function kulpPayHtml(m, S) {
  const kose = kulpKosesi(S), py = kulpPaylari(S), nokta = S.kulp.nokta, dikey = S.kulp.dikey;
  const alan = (a, ad, deger, uc) => ad ? `<label class="alan" title="Kapağın kenarından ${uc && !nokta ? `kulpun ${uc} ucuna kadar` : 'kulpun ortasına kadar'}"><span>${ad}</span><input type="number" inputmode="decimal" data-ky="${a}" value="${deger}" min="0" step="5"><em>mm</em></label>`
    : `<label class="alan"><span>${a === 'yanPay' ? 'Yatayda' : 'Düşeyde'}</span><input type="text" value="Ortada" disabled><em></em></label>`;
  return `<div class="ky-pay">${alan('yanPay', { sol: 'Soldan', sag: 'Sağdan' }[kose.yan], py[cevir(S, kose.yan)], !dikey && 'yan')}${alan('dikPay', { ust: 'Üstten', alt: 'Alttan' }[kose.dik], py[kose.dik], dikey && (kose.dik === 'ust' ? 'üst' : 'alt'))}</div>`;
}
// Çoklu seçim: { m: menüde gösterilen dolap, tur: ayarlanan ön yüz türü, turler: seçili dolaplarda bulunanlar, sayi: o türden dolap sayısı }.
// istenen türde kulbu olan dolap gösterilir (kapaklı ve çekmeceli dolaplar birlikte seçilmiş olabilir); tek dolapta tur boştur
export function kulpCoklu(liste, m, istenen = '') {
  if (liste.length < 2) return { m, tur: '', turler: [], sayi: 0 };
  const l = liste.map(o => [o, new Set(kulpYerleri(o).map(e => e.tur))]), turler = Object.keys(KULP_TURLERI).filter(t => l.some(e => e[1].has(t)));
  const tur = turler.includes(istenen) ? istenen : turler[0] || '', uyan = l.filter(e => e[1].has(tur));
  return { m: (uyan.find(e => e[0] === m) || uyan[0] || [m])[0], tur, turler, sayi: uyan.length };
}

// Menünün tamamı. secili, kapsam: menünün durumu; coklu: kulpCoklu sonucu (tek dolapta null); tahta: tasarım tahtasında (çizim tahtanın kendisidir; yol: seçili bölme)
export function kulpMenu(m, p, { secili = '', kapsam = 'tur', coklu = null, tahta = false, yol = null } = {}) {
  const onler = kulpOnleri(m);
  if (!onler.length) return `<p class="ipucu kisa">${nedenYok(m)}</p>`;
  const S = kulpSecili(coklu?.tur ? onler.filter(e => e.tur === coklu.tur) : onler, secili, yol);
  if (tahta && yol != null && yol !== '' && S.yol !== yol) return '<p class="ipucu kisa">Seçili bölmede kulp yok. Kulplu bir bölmeye tıklayın.</p>';
  const sec = kulpKapsamlari(m, onler, S, coklu), K = gecerliKapsam(sec, kapsam), kose = kulpKosesi(S), kod = m.kulp || 'cubuk', bicim = kulpBilgisi(kod).bicim, sinif = TANIM[m.tip].sinif;
  const nokta = noktasalMi(kod), dikey = S.kulp.dikey;
  const d = kulpDelikleri(m, S), sorun = kulpSorunu(m, S, p), ayarli = onler.some(e => e.tur === S.tur && e.kaynak && e.kaynak !== 'proje');
  const nokt = ['ust', 'orta', 'alt'].flatMap(dk => ['sol', 'orta', 'sag'].map(yn => {
    const ad = `${{ ust: 'Üst', orta: 'Orta', alt: 'Alt' }[dk]} ${{ sol: 'sol', orta: 'orta', sag: 'sağ' }[yn]}`;
    return `<button type="button" data-ky-is="yer.${yn}.${dk}" class="${kose.yan === yn && kose.dik === dk ? 'aktif' : ''}" aria-label="Kulp yeri: ${ad}" title="${ad}"><i></i></button>`;
  })).join('');
  let h = coklu?.turler.length > 1 ? `<div class="secici ky-kapsam" role="group" aria-label="Hangi ön yüzler">${coklu.turler.map(t => `<button type="button" data-ky-is="tur.${t}" class="${t === S.tur ? 'aktif' : ''}">${KULP_TURLERI[t]}</button>`).join('')}</div>` : '';
  h += `<div class="ky${tahta ? ' ky-tahta' : ''}">`;
  if (!tahta) h += `<div class="ky-cizim">${kulpCizimi(m, S.id, p.renk, {})}</div>`;
  h += `<div class="ky-sag"><div class="ky-izgara" role="group" aria-label="Kulpun kapaktaki yeri">${nokt}</div>`
    + (nokta ? '' : `<div class="secici ky-yon"><button type="button" data-ky-is="yon.dikey" class="${dikey ? 'aktif' : ''}">Dikey</button><button type="button" data-ky-is="yon.yatay" class="${dikey ? '' : 'aktif'}">Yatay</button></div>`) + '</div></div>';
  if (sec.length > 1) h += `<div class="secici ky-kapsam" role="group" aria-label="Nereye uygulansın">${sec.map(([k, ad]) => `<button type="button" data-ky-is="kapsam.${k}" class="${k === K ? 'aktif' : ''}">${ad}</button>`).join('')}</div>`;
  else if (coklu) h += `<p class="ipucu kisa">Değişiklik ${coklu.sayi} dolabın ${{ kapak: 'bütün kapaklarına', kalkar: 'kapağına', duser: 'aşağı açılan kapaklarına', cekmece: 'bütün çekmecelerine', makine: 'ön yüzüne' }[S.tur]} uygulanır.</p>`;
  h += kulpPayHtml(m, S);
  if (bicim === 'tir') h += '<p class="ipucu kisa">Kenar profili seçtiğiniz kenara yapışık durur.</p>';
  if (sorun) h += `<p class="sorun">⚠ ${sorun}</p>`;
  if (d) { // delme ölçüleri: kapağın önünden bakınca
    const sollar = [...new Set(d.nokta.map(q => mm(q.sol)))].join(' ve '), ustler = [...new Set(d.nokta.map(q => mm(q.ust)))].join(' ve ');
    h += `<p class="ipucu kisa ky-delik">Vida deliği: soldan <b>${sollar}</b>, üstten <b>${ustler}</b> mm${d.ara ? ` (aralık ${mm(d.ara)})` : ''}</p>`;
  }
  const dugme = [];
  if (ayarli) dugme.push(`<button type="button" data-ky-is="sifirla" title="Elle verilen yeri kaldırır">${S.kaynak && S.kaynak !== 'proje' && K === 'tek' ? `Bu ${TEKIL[S.tur]} varsayılana` : 'Varsayılana dön'}</button>`);
  if (!tahta && SINIF[sinif]) {
    if (S.ayar && S.kaynak !== 'proje') dugme.push(`<button type="button" data-ky-is="sinif" title="Projedeki bütün ${SINIF[sinif]} dolapların ${COGUL[S.tur]} için aynı yer; sonradan eklenenler de böyle gelir">Bütün ${SINIF[sinif]} dolaplara uygula</button>`);
    if (S.kaynak === 'proje') dugme.push(`<button type="button" data-ky-is="projeSil" title="Bütün ${SINIF[sinif]} dolaplar için verilmiş yeri kaldırır">Projedeki ayarı kaldır</button>`);
  }
  if (dugme.length) h += `<div class="dugmeler ky-dugme">${dugme.join('')}</div>`;
  if (S.kaynak === 'proje') h += `<p class="ipucu kisa">Bu yer projedeki bütün ${SINIF[sinif]} dolaplar için verilmiş.</p>`;
  return h;
}
