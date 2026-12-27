// Masaüstü düzeni: geniş ekranda (html öğesinde "genis" sınıfı) ekranın büyüklüğünden yararlanan yerleşim. Biçimleri css/masaustu.css içindedir.
//   - başlıkta menü çubuğu (MENULER): "⋯" menüsündeki her iş konusuna göre bir menüdedir
//   - çizim alanının yerleşimi (alanSec): yalnız 3B, çizimler altta, çizimler yanda, dört görünüş; her çizim tek başına büyütülür (buyut),
//     bu sırada 3B köşede küçük kalır; geniş çizimde (odakAyarla) yan paneller kenara çekilir, kenar sekmesiyle çizimin üstüne açılır
//   - 3B çizimin altında ya da yanında canlı, ölçülü plan ve duvar görünüşleri: tıklanan modül seçilir, sürüklenen taşınır, bekleyen modül tıklanan yere konur
//   - sağ panelin üstünde numaralı modül listesi ve duvar dolulukları
//   - kataloglar çizimi örtmeden solda açılır (pencere yerine yan panel)
//   - panellerin kenarları sürüklenerek genişletilir; ölçüler bu cihazda saklanır (kurgu.masaustu.v1)
// Dar ekranda, telefonda ve "Sade düzen" ile "Klasik düzen"de bunların hiçbiri görünmez. Modül yüklenirken belgeye dokunmaz: sınamalar Node'da çalışır.
import { TANIM } from './moduller.js';
import { siradaMi, DUVARLAR, DUVAR_LISTE, duvarBoyu, xEksenli } from './yerlesim.js';
import { olc, birimMetin } from './birim.js';
import { canliCizim, modulNumaralari, adaYonleri } from './teknik.js';

const $ = s => document.querySelector(s);
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ikon = ad => `<svg class="ik" aria-hidden="true"><use href="#i-${ad}"/></svg>`;

// ---- Ne zaman açık: ekran yeterince genişse ve sade ya da klasik düzen seçilmediyse ----
export const GENIS_EN = 1200, GENIS_BOY = 600;
export const genisUygun = (en, boy, duzen) => en >= GENIS_EN && boy >= GENIS_BOY && duzen !== 'klasik' && duzen !== 'sade';
export const genisMi = () => typeof document !== 'undefined' && document.documentElement.classList.contains('genis');

// ---- Menü çubuğu ----
// Öğe: düğme kimliği (adı ve simgesi o düğmeden alınır), '-' (çizgi) ya da { ad, ikon, tikla: seçici } / { ad, pano } (aç–kapa işaretli)
export const MENULER = [
  ['Proje', ['yeni', 'oneriAc', 'gardiropAc', 'yerOneriAc', 'odaOneriAc', 'yerindeAc', 'fotoNotAc', 'planUstuAc', 'merdivenAc', 'projelerAc', 'bugunAc', 'panoAc', 'takvimAc', 'iscilikAc', 'gelirAc', 'yedekAc', '-', 'indir', 'ac', 'paylas', 'ornek', '-', 'standartKisayol', 'temaDegis', '-', 'baslangicAc', 'kilavuzAc', 'yardimAc']],
  ['Müşteri', ['musteriAc', 'formAc', 'hizliAc', 'teslimGunAc', '-', 'teklifAc', 'secenekAc', 'ergoAc', 'dosyaAc', 'sozlesmeAc', 'tutanakAc', 'bakimAc', '-', 'vitrinAc', 'odasindaAc', 'arAcDugme', 'baglantiAc', 'cevapAc', 'sunumAc']],
  ['Üretim', ['teknikAc', 'tesisatAc', 'ledAc', 'tezgahPlanAc', 'gonyeAc', 'zeminAc', 'cihazYeriAc', 'asmaAc', 'fayansAc', '-', 'kesimAc', 'planAc', 'hazirAc', 'etiketAc', 'bantAc', 'profilAc', 'ayirmaAc', 'uretimAc', 'yenidenAc', 'topluAc', 'islemeAc', 'programAc', 'takimAc', 'kapakAtolyeAc', 'kapakListeAc', 'serbestAc', 'kapiListeAc', 'montajAc', 'montajKartAc', 'ustaLinkAc', '-', 'hesapAc', 'denemeAc', 'denemeKur', '-', 'maliyetAc', 'bagMalzemeAc', 'receteAc', 'fiyatListeAc', 'dovizAc', 'siparisAc', 'kapakSipAc', 'camAc', 'aktarAc']],
  ['Katalog', [{ ad: 'Renk ve malzeme', ikon: 'renk', katalog: 'renk' }, 'tezgahAc', { ad: 'Kapak modelleri', ikon: 'modul', katalog: 'kapak' }, { ad: 'Kulplar', ikon: 'ayar', katalog: 'kulp' }, 'aksAc', { ad: 'Taç modelleri', ikon: 'katman', katalog: 'tac' }, '-', 'dekorAc']],
  ['Görüntü', ['gorsel', 'fotoAc', 'renderAc', '-', 'geziAc', 'videoAc', '-', 'sesAc']],
  ['Düzen', [{ ad: 'Yalnız 3B çizim', alan: 'tek' }, { ad: 'Çizimler altta', alan: 'alt' }, { ad: 'Çizimler yanda', alan: 'yan' }, { ad: 'Dört görünüş', alan: 'dort' }, '-',
    { ad: 'Geniş çizim (G)', pano: 'odak' }, { ad: 'Köşede küçük 3B', pano: 'mini' }, { ad: 'Tam ekran', pano: 'tam' }, '-', { ad: 'Modül listesi', pano: 'liste' }, { ad: 'Sol panel', pano: 'sol' }, { ad: 'Sağ panel', pano: 'sag' }, '-', { ad: 'Başlangıç düzenine dön', ikon: 'geri', sifirla: 1 }]],
];

// ---- Modül listesinin verisi: duvar duvar, çizimdeki numaralarıyla ----
export function duvarGruplari(p) {
  const { no } = modulNumaralari(p);
  return [...DUVAR_LISTE, 'ada'].map(d => {
    const boy = d === 'ada' ? 0 : duvarBoyu(d, p.oda), hepsi = p.moduller.filter(m => m.duvar === d);
    return { duvar: d, ad: d === 'ada' ? 'Ada ve serbest' : DUVARLAR[d], boy, dolu: d === 'ada' ? 0 : hepsi.filter(siradaMi).reduce((t, m) => t + m.w, 0),
      moduller: hepsi.sort((a, b) => (no[a.id] || 1e6) - (no[b.id] || 1e6) || a.y - b.y || a.x - b.x).map(m => ({ id: m.id, no: no[m.id] || 0, ad: TANIM[m.tip].ad, w: m.w, h: m.h, d: m.d })) };
  }).filter(g => g.moduller.length);
}

// ---- Çizim alanının yerleşimi ----
// Her yerleşimin iki ölçüsü vardır: alt sıranın yüksekliği ve sağ sütunun genişliği (yüzde), [durumdaki adı, başlangıcı]
export const ALANLAR = {
  alt: { boy: ['alt', 36], en: ['altEn', 55] }, // 3B üstte, altında iki çizim
  yan: { boy: ['yanBoy', 50], en: ['yanEn', 42] }, // 3B solda, sağında üst üste iki çizim
  dort: { boy: ['dortBoy', 50], en: ['dortEn', 50] }, // 3B, plan ve iki duvar
};
export const ALAN_SINIR = { boy: [15, 85], en: [20, 80] };
const DAR_SERIT = 680; // çizimler alttayken iki çizim yan yana bundan dar bir alana sığmaz: tek çizim kalır

// ---- Durum ----
const ANAHTAR = 'kurgu.masaustu.v1';
const VARSAYILAN = { sol: 0, sag: 0, liste: 40, alan: 'alt', mini: true, kapali: {}, ...Object.fromEntries(Object.values(ALANLAR).flatMap(a => [a.boy, a.en])) }; // sol ve sag 0: ekranın genişliğine göre
let D = { ...VARSAYILAN }, b = null, sonUy = [];
let odak = false, buyuk = null, cek = ''; // geniş çizim; büyütülen çizim ('uc', 0, 1, 2 ya da null); çizimin üstüne açılan yan panel ('sol', 'sag')
const sinir = (v, en, cok) => Math.min(cok, Math.max(en, v));
function oku() {
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR) || '{}'); D = { ...VARSAYILAN, ...k, kapali: { ...(k.kapali || {}) } }; } catch { D = { ...VARSAYILAN, kapali: {} }; }
  for (const a in VARSAYILAN) if (typeof VARSAYILAN[a] === 'number' && !Number.isFinite(D[a])) D[a] = VARSAYILAN[a];
  if (!ALANLAR[D.alan]) D.alan = VARSAYILAN.alan;
}
const yaz = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); } catch { /* depolama kapalı olabilir */ } };
// Kullanıcı seçmediyse: alçak ya da dar ekranda (küçük dizüstü) çizim şeridi kapalı başlar, 3B çizime yer kalır
const kapaliMi = ad => ad === 'ara' ? false : odak && (ad === 'sol' || ad === 'sag') ? true : D.kapali[ad] ?? (ad === 'iki' && (innerHeight < 760 || innerWidth < 1400));
const alanEn = () => innerWidth - (document.documentElement.classList.contains('kilavuz-acik') && innerWidth >= 1100 ? 430 : 0); // kılavuz yanda açıkken çizime kalan en (stil.css ile aynı)
const panelEn = ad => D[ad] ? sinir(D[ad], 250, Math.round(alanEn() * 0.34)) : Math.round(sinir(alanEn() * 0.175, alanEn() < 1100 ? 250 : 290, 345));

const alanAdi = () => kapaliMi('iki') ? 'tek' : D.alan;
const ortaEn = () => alanEn() - (kapaliMi('sol') ? 0 : panelEn('sol') + 10) - (kapaliMi('sag') ? 0 : panelEn('sag') + 10) - 20;
const pay = ad => sinir(D[ALANLAR[D.alan][ad][0]], ...ALAN_SINIR[ad]);

function yerlestir() {
  const h = document.documentElement, g = genisUygun(innerWidth, innerHeight, h.dataset.duzen), degisti = g !== h.classList.contains('genis');
  h.classList.toggle('genis', g);
  for (const ad of ['sol', 'sag', 'iki', 'liste']) h.classList.toggle(`m-${ad}-yok`, kapaliMi(ad));
  for (const ad of ['sol', 'sag']) { h.style.setProperty('--m-' + ad, panelEn(ad) + 'px'); h.style.setProperty(`--m-${ad}-en`, panelEn(ad) + 'px'); }
  h.style.setProperty('--m-ust', 100 - pay('boy') + 'fr'); h.style.setProperty('--m-alt', pay('boy') + 'fr');
  h.style.setProperty('--m-a', 100 - pay('en') + 'fr'); h.style.setProperty('--m-b', pay('en') + 'fr');
  h.dataset.alan = alanAdi();
  if (buyuk === null) delete h.dataset.buyuk; else h.dataset.buyuk = buyuk;
  h.classList.toggle('m-odak', odak); h.classList.toggle('m-mini-yok', !D.mini);
  h.classList.toggle('m-dar', ortaEn() < DAR_SERIT);
  for (const ad of ['sol', 'sag']) h.classList.toggle('m-cek-' + ad, odak && cek === ad);
  h.style.setProperty('--m-liste', sinir(D.liste, 12, 75) + '%');
  for (const k of document.querySelectorAll('.bolucu')) {
    const ad = k.dataset.b, kapali = kapaliMi(ad === 'alt' ? 'iki' : ad);
    k.setAttribute('aria-valuenow', String(Math.round(ad === 'sol' || ad === 'sag' ? panelEn(ad) : ad === 'alt' ? pay('boy') : ad === 'ara' ? pay('en') : D[ad])));
    k.title = ad === 'ara' ? 'Sürükleyerek boyutlandırın; çift tıklayınca başlangıç boyuna döner' : kapali ? 'Paneli açmak için tıklayın' : 'Sürükleyerek boyutlandırın; çift tıklayınca panel kapanır';
  }
  if (!g && degisti) katalogKapat();
  alanIsaretle(g);
  return degisti;
}
// Düğmelerin durumu ve alt bilginin (modül yerleştirme şeridi, ölçü önerileri) yeri: plan ya da görünüş büyükken onun üstünde durur
function alanIsaretle(g) {
  document.querySelectorAll('[data-alan-sec]').forEach(d => d.setAttribute('aria-pressed', String(d.dataset.alanSec === alanAdi())));
  $('#odakDugme').setAttribute('aria-pressed', String(odak));
  document.querySelectorAll('.kenarSekme').forEach(d => d.setAttribute('aria-expanded', String(cek === d.dataset.ks)));
  document.querySelectorAll('[data-buyut]').forEach(d => {
    if (d.closest('#miniArac')) return;
    const acik = String(buyuk) === d.dataset.buyut, ad = acik ? 'Önceki boyuna dön (F ya da Esc)' : 'Bu çizimi büyüt (F)';
    d.setAttribute('aria-pressed', String(acik)); d.title = ad; d.setAttribute('aria-label', ad);
    d.querySelector('use').setAttribute('href', acik ? '#i-kucult' : '#i-buyut');
  });
  const bilgi = $('.alt-bilgi'), yer = g && typeof buyuk === 'number' ? $(`#iki [data-cz="${buyuk}"]`) : $('#orta');
  if (bilgi && bilgi.parentElement !== yer) yer.append(bilgi);
}
const tazele = () => { yaz(); yerlestir(); menuIsaretle(); b.yenile(); };
export function alanSec(ad) {
  buyuk = null;
  D.kapali.iki = ad === 'tek';
  if (ad !== 'tek') D.alan = ad;
  tazele();
}
// Bir çizimi bütün çizim alanına yayar; aynı çizim için yeniden çağrılınca önceki yerleşime döner. Ad verilmezse farenin altındaki çizim
export function buyut(ad) {
  if (ad === undefined) { const k = $('#iki .cz:hover'); ad = buyuk !== null ? buyuk : k ? Number(k.dataset.cz) : 'uc'; }
  if (buyuk === null && ad === 'uc' && alanAdi() === 'tek') return;
  buyuk = buyuk === ad ? null : ad;
  if (typeof ad === 'number') { pano[ad].yakin = 1; pano[ad].kx = pano[ad].ky = 0; } // boyu değişen çizim sığdırılmış olarak açılır
  tazele();
}
export function odakAyarla(ac = !odak) { odak = ac; cek = ''; tazele(); }
export function cekmeceAc(ad, ac = cek !== ad) {
  if (!odak) { panoDegis(ad, true); return; }
  cek = ac ? ad : ''; yerlestir(); menuIsaretle(); b.yenile();
}
// Esc: önce açık yan panel, sonra büyütülmüş çizim, sonra geniş çizim kapanır. Kapatacak bir şey yoksa false
export function alanGeri() {
  if (!genisMi()) return false;
  if (cek) cekmeceAc(cek, false); else if (buyuk !== null) buyut(buyuk); else if (odak) odakAyarla(false); else return false;
  return true;
}
// Tanıtım turu bölümleri göstereceği için büyütülmüş çizimden ve geniş çizimden çıkar
export function alanSifirla() { odak = false; buyuk = null; cek = ''; tazele(); }
function panoDegis(ad, ac = kapaliMi(ad)) {
  if (ad === 'odak') { odakAyarla(); return; }
  if (ad === 'mini') { D.mini = !D.mini; tazele(); return; }
  if (ad === 'tam') { if (document.fullscreenElement) document.exitFullscreen?.(); else document.documentElement.requestFullscreen?.().catch(() => {}); return; }
  if (odak && (ad === 'sol' || ad === 'sag')) { cekmeceAc(ad); return; }
  if (ad === 'iki') buyuk = null;
  D.kapali[ad] = !ac; if (ac) acilma = performance.now(); yaz(); yerlestir(); menuIsaretle(); b.yenile();
}

// ---- Sürüklenen panel kenarları ----
function boluculer() {
  for (const k of document.querySelectorAll('.bolucu')) {
    const ad = k.dataset.b, pano = ad === 'alt' ? 'iki' : ad;
    let bas = null;
    const olcu = (dx, dy) => {
      if (ad === 'sol') D.sol = sinir(bas.deger + dx, 250, innerWidth * 0.34);
      else if (ad === 'sag') D.sag = sinir(bas.deger - dx, 250, innerWidth * 0.34);
      else if (ad === 'liste') D.liste = sinir(bas.deger + dy / bas.yuk * 100, 12, 75);
      else { const yon = ad === 'alt' ? 'boy' : 'en'; D[ALANLAR[D.alan][yon][0]] = sinir(bas.deger - (ad === 'alt' ? dy / bas.yuk : dx / ortaEn()) * 100, ...ALAN_SINIR[yon]); }
      yerlestir();
    };
    const basla = () => ({ deger: ad === 'sol' || ad === 'sag' ? panelEn(ad) : ad === 'alt' ? pay('boy') : ad === 'ara' ? pay('en') : D[ad], yuk: (ad === 'alt' ? $('main') : $('#sag')).clientHeight || 1 });
    k.addEventListener('pointerdown', e => {
      if (e.button !== 0) return;
      bas = { x: e.clientX, y: e.clientY, oynadi: false, ...basla() };
      try { k.setPointerCapture(e.pointerId); } catch { /* yakalama olmadan da çalışır */ }
    });
    k.addEventListener('pointermove', e => {
      if (!bas || kapaliMi(pano)) return;
      const dx = e.clientX - bas.x, dy = e.clientY - bas.y;
      if (!bas.oynadi && Math.hypot(dx, dy) < 4) return;
      bas.oynadi = true; k.classList.add('suruklenen'); olcu(dx, dy);
    });
    const bitir = e => {
      if (!bas) return;
      const n = bas; bas = null; k.classList.remove('suruklenen');
      if (n.oynadi) yaz(); else if (e.type === 'pointerup' && kapaliMi(pano)) panoDegis(pano, true);
    };
    k.addEventListener('pointerup', bitir); k.addEventListener('pointercancel', bitir);
    k.addEventListener('dblclick', () => {
      if (ad === 'ara') { const [a, ilk] = ALANLAR[D.alan].en; D[a] = ilk; yaz(); yerlestir(); return; }
      // kapalı paneli açan çift tıklama onu hemen geri kapatmasın
      if (!kapaliMi(pano) && performance.now() - acilma > 600) panoDegis(pano, false);
    });
    k.addEventListener('keydown', e => {
      const y = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (y) { e.preventDefault(); e.stopPropagation(); bas = basla(); olcu(...y); bas = null; yaz(); }
      else if ((e.key === 'Enter' || e.key === ' ') && ad !== 'ara') { e.preventDefault(); e.stopPropagation(); panoDegis(pano); }
    });
  }
}
let acilma = -1e9;

// ---- Menü çubuğu ----
const menuMetni = o => typeof o !== 'string' ? { ad: o.ad, ikon: o.ikon || '', baslik: '' } : (() => {
  const d = document.getElementById(o), u = d?.querySelector('use')?.getAttribute('href') || '';
  return d ? { ad: d.textContent.trim(), ikon: u.replace('#i-', ''), baslik: d.title } : null;
})();
function menuKur() {
  const kap = $('#menuCubuk');
  kap.innerHTML = MENULER.map(([ad, ogeler], i) => `<div class="mc-sarma"><button type="button" class="mc-bas" data-mc="${i}" aria-haspopup="menu" aria-expanded="false">${ad}</button>
    <div class="menu" role="menu" aria-label="${ad}" hidden>${ogeler.map((o, j) => {
    if (o === '-') return '<hr>';
    const m = menuMetni(o);
    if (!m) return '';
    if (o.alan) return `<button type="button" role="menuitemradio" aria-checked="false" data-mo="${i}.${j}" data-alan-menu="${o.alan}"><i class="mc-tik"></i>${kac(m.ad)}</button>`;
    return o.pano ? `<button type="button" role="menuitemcheckbox" aria-checked="true" data-mo="${i}.${j}" data-pano="${o.pano}"><i class="mc-tik"></i>${kac(m.ad)}</button>`
      : `<button type="button" role="menuitem" data-mo="${i}.${j}"${m.baslik ? ` title="${kac(m.baslik)}"` : ''}>${m.ikon ? ikon(m.ikon) : ''}${kac(m.ad)}</button>`;
  }).join('')}</div></div>`).join('');
  const baslar = [...kap.querySelectorAll('.mc-bas')];
  let acik = -1;
  const ac = (i, odak = false) => {
    acik = i;
    baslar.forEach((d, j) => { d.setAttribute('aria-expanded', String(i === j)); d.nextElementSibling.hidden = i !== j; });
    if (i >= 0) { menuIsaretle(); if (odak) baslar[i].nextElementSibling.querySelector('button')?.focus(); }
  };
  kap.addEventListener('click', e => {
    const bas = e.target.closest('.mc-bas'), oge = e.target.closest('[data-mo]');
    if (bas) { const i = Number(bas.dataset.mc); ac(i === acik ? -1 : i); return; }
    if (!oge) return;
    const [i, j] = oge.dataset.mo.split('.').map(Number), o = MENULER[i][1][j];
    if (o.alan) { alanSec(o.alan); return; }
    if (o.pano) { panoDegis(o.pano); return; } // işaretli öğede menü açık kalır: birkaç panel art arda açılıp kapatılabilir
    ac(-1);
    if (typeof o === 'string') document.getElementById(o).click();
    else if (o.katalog) b.katalog(o.katalog);
    else if (o.sifirla) { D = { ...VARSAYILAN, kapali: {} }; alanSifirla(); }
  });
  kap.addEventListener('pointerover', e => { const d = e.target.closest('.mc-bas'); if (d && acik >= 0 && Number(d.dataset.mc) !== acik) ac(Number(d.dataset.mc)); });
  kap.addEventListener('keydown', e => {
    if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Escape', 'Home', 'End'].includes(e.key)) return;
    const n = baslar.length, simdi = acik >= 0 ? acik : Math.max(0, baslar.indexOf(document.activeElement));
    if (e.key === 'Escape') { if (acik < 0) return; const d = baslar[acik]; ac(-1); d.focus(); }
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const y = (simdi + (e.key === 'ArrowRight' ? 1 : n - 1)) % n; if (acik >= 0) ac(y, true); else baslar[y].focus(); }
    else if (acik < 0) ac(simdi, true);
    else {
      const l = [...baslar[acik].nextElementSibling.querySelectorAll('button')], k = l.indexOf(document.activeElement);
      l[e.key === 'Home' ? 0 : e.key === 'End' ? l.length - 1 : (k + (e.key === 'ArrowDown' ? 1 : l.length - 1) + (k < 0 && e.key === 'ArrowUp' ? 1 : 0)) % l.length]?.focus();
    }
    e.preventDefault(); e.stopPropagation(); // ok tuşları seçili modülü kaydırmasın
  });
  document.addEventListener('pointerdown', e => { if (acik >= 0 && !e.target.closest('#menuCubuk')) ac(-1); });
}
function menuIsaretle() {
  const acik = { odak, mini: D.mini, tam: !!document.fullscreenElement, ...(odak ? { sol: cek === 'sol', sag: cek === 'sag' } : {}) };
  document.querySelectorAll('#menuCubuk [data-pano]').forEach(d => d.setAttribute('aria-checked', String(acik[d.dataset.pano] ?? !kapaliMi(d.dataset.pano))));
  document.querySelectorAll('#menuCubuk [data-alan-menu]').forEach(d => d.setAttribute('aria-checked', String(d.dataset.alanMenu === alanAdi())));
}

// ---- Yan panel olarak açılan kataloglar ----
export const YANDA = ['renkKatalog', 'tezgahKatalog', 'kapakKatalog', 'kulpKatalog', 'aksKatalog', 'tacKatalog', 'dekorAyar'];
export const yandaki = () => typeof document === 'undefined' ? null : document.querySelector('dialog.yanda[open]');
// Pencere açar: geniş ekranda solda, çizimi örtmeden; öbür ekranlarda eskisi gibi ortada
export function katalogAc(d) {
  if (d.open) return;
  katalogKapat();
  if (!genisMi() || document.querySelector('dialog:modal')) { d.classList.remove('yanda'); d.showModal(); return; } // açık bir pencerenin (tasarım tahtası) üstünde de ortada açılır
  d.classList.add('yanda');
  document.documentElement.classList.add('m-katalog');
  d.show();
}
export function katalogKapat() { const d = yandaki(); if (d) d.close(); return !!d; }
function kataloglar() {
  for (const ad of YANDA) {
    const d = document.getElementById(ad), x = document.createElement('button');
    x.type = 'button'; x.className = 'ikon yandaKapat'; x.setAttribute('aria-label', 'Kataloğu kapat'); x.title = 'Kapat (Esc)'; x.innerHTML = ikon('kapat');
    x.onclick = () => d.close();
    d.append(x); // sona: pencere açılınca odak kapatma düğmesine değil içeriğe gitsin
    // close olayı sonradan gelir: bu arada başka katalog yanda açılmış olabilir
    d.addEventListener('close', () => { d.classList.remove('yanda'); if (!yandaki()) document.documentElement.classList.remove('m-katalog'); });
  }
}

// ---- Modül listesi ----
function listeCiz(uy) {
  const kap = $('#mListe');
  if (!genisMi() || kapaliMi('liste')) { kap.innerHTML = listeHtml = ''; return; }
  const p = b.proje(), { secililer, gizli } = b.secim(), uyari = new Map(uy.map(u => [u.id, u.mesaj])), g = duvarGruplari(p);
  const adet = g.reduce((t, q) => t + q.moduller.filter(m => m.no).length, 0);
  const html = birimMetin(`<div class="ml-bas"><h2>Modül listesi</h2><small>${adet} dolap</small></div><div class="ml-govde">` + (g.length ? g.map(q => {
    const tasan = q.dolu > q.boy;
    return `<section><h3><span>${q.ad}</span>${q.boy ? `<em class="${tasan ? 'tasan' : ''}" title="Duvardaki alt sıranın doluluğu: ${q.dolu} / ${q.boy} mm">${tasan ? `taşma ${q.dolu - q.boy} mm` : q.dolu === q.boy ? 'dolu' : `boş ${q.boy - q.dolu} mm`}</em>` : ''}</h3>
      ${q.boy ? `<div class="cubuk${tasan ? ' tasan' : ''}"><i style="width:${Math.min(100, q.dolu / q.boy * 100)}%"></i></div>` : ''}
      ${q.moduller.map(m => `<div class="ml-satir${secililer.has(m.id) ? ' secili' : ''}${gizli.has(m.id) ? ' kapali' : ''}${uyari.has(m.id) ? ' uyari' : ''}"><button type="button" data-ml="${m.id}" aria-pressed="${secililer.has(m.id)}" title="${kac(m.ad)} · ${m.w} × ${m.h} × ${m.d} mm${uyari.has(m.id) ? ' · ' + kac(uyari.get(m.id)) : ''}"><i>${m.no || '·'}</i><span>${kac(m.ad)}</span><em>${uyari.has(m.id) ? '⚠ ' : ''}${olc(m.w)}</em></button>
        <button type="button" class="ikon gozDugme${gizli.has(m.id) ? ' kapali' : ''}" data-mg="${m.id}" aria-label="${kac(m.ad)}: ${gizli.has(m.id) ? 'göster' : 'gizle'}" title="${gizli.has(m.id) ? 'Göster' : 'Çizimde gizle'}">${ikon(gizli.has(m.id) ? 'gozkapali' : 'goz')}</button></div>`).join('')}</section>`;
  }).join('') : '<p class="ipucu">Henüz modül yok. Soldaki katalogdan bir modüle, sonra çizimde bir duvara tıklayın.</p>') + '</div>');
  if (html === listeHtml) return; // sürüklerken liste çoğu zaman değişmez
  const odak = kap.contains(document.activeElement) ? document.activeElement.closest('[data-ml]')?.dataset.ml : null, kay = kap.querySelector('.ml-govde')?.scrollTop || 0;
  kap.innerHTML = listeHtml = html;
  kap.querySelector('.ml-govde').scrollTop = kay;
  if (odak) kap.querySelector(`[data-ml="${CSS.escape(odak)}"]`)?.focus({ preventScroll: true });
  const iz = [...secililer].join();
  if (iz !== listeIz) { listeIz = iz; kap.querySelector('.ml-satir.secili')?.scrollIntoView({ block: 'nearest' }); }
}
let listeIz = '', listeHtml = '';

// ---- Canlı plan ve duvar görünüşü ----
const pano = [{ ad: 'plan' }, { ad: 'arka' }, { ad: 'sol' }].map(o => ({ ...o, yakin: 1, kx: 0, ky: 0, c: null })); // kx, ky: kaydırma (mm)
let sonSecili = null, cizimKare = 0;
const gorunusAdlari = p => [['plan', 'Plan'], ...DUVAR_LISTE.filter(d => p.moduller.some(m => m.duvar === d)).map(d => [d, DUVARLAR[d].replace(' duvar', '')]),
  ...adaYonleri(p).map((y, i, l) => ['ada' + y, l.length > 1 ? `Ada ${i + 1}` : 'Ada'])];
function ikiCiz() { cancelAnimationFrame(cizimKare); cizimKare = requestAnimationFrame(() => pano.forEach((_, i) => panoCiz(i))); }
function panoCiz(i) {
  const o = pano[i], kap = document.querySelector(`#iki [data-cz="${i}"]`), alan = kap?.querySelector('.cz-alan');
  if (!genisMi() || !alan || !alan.clientWidth) return;
  const p = b.proje(), adlar = gorunusAdlari(p), { secililer } = b.secim();
  if (!adlar.some(a => a[0] === o.ad)) { o.ad = i ? (adlar.slice(1).find(a => !pano.some((q, j) => j && j !== i && q.ad === a[0])) || adlar[1] || adlar[0])[0] : 'plan'; o.yakin = 1; o.kx = o.ky = 0; }
  const sec = adlar.map(([k, ad]) => `<button type="button" data-cz-ad="${k}" class="${k === o.ad ? 'aktif' : ''}" aria-pressed="${k === o.ad}">${ad}</button>`).join('');
  const s = kap.querySelector('.secici');
  if (s.innerHTML !== sec) s.innerHTML = sec;
  const gen = alan.clientWidth, yuk = alan.clientHeight, c = canliCizim(p, o.ad, gen, yuk, o.yakin);
  o.c = c;
  if (!c) { alan.innerHTML = ''; return; }
  const ol = c.olcek / o.yakin, en = gen * ol, boy = yuk * ol;
  const x = c.kutu[0] + c.kutu[2] / 2 + o.kx - en / 2, y = c.kutu[1] + c.kutu[3] / 2 + o.ky - boy / 2;
  Object.assign(o, { ol, x, y });
  const uyari = new Set(sonUy.map(u => u.id)), ad = new Map(p.moduller.map(m => [m.id, m]));
  alan.innerHTML = `<svg viewBox="${[x, y, en, boy].map(v => Math.round(v * 10) / 10).join(' ')}" style="--yz:${Math.round(78 * c.yazi)}px" role="img" aria-label="${kac(adlar.find(a => a[0] === o.ad)[1])} çizimi">${c.ic}
    <g>${c.alanlar.map(a => `<rect data-id="${kac(a.id)}" x="${a.x}" y="${a.y}" width="${a.w}" height="${a.h}" class="cz-mod${secililer.has(a.id) ? ' secili' : ''}${uyari.has(a.id) ? ' uyari' : ''}"><title>${kac(TANIM[ad.get(a.id)?.tip]?.ad)} · ${ad.get(a.id)?.w} × ${ad.get(a.id)?.h} × ${ad.get(a.id)?.d} mm</title></rect>`).join('')}</g></svg>`;
  kap.classList.toggle('yakin', o.yakin !== 1 || !!o.kx || !!o.ky);
  if (sonHiza && o.ad === 'plan') hizaCiz(...sonHiza);
}
// Bekleyen modülün oturacağı yer iki çizimde de kesikli kutuyla gösterilir
export function hayaletCiz(y) {
  if (!genisMi()) return;
  pano.forEach((o, i) => {
    const svg = document.querySelector(`#iki [data-cz="${i}"] .cz-alan svg`);
    svg?.querySelector('.cz-hayalet')?.remove();
    if (!svg || !y) return;
    const p = b.proje(), k = y.kutu;
    let r = null;
    if (o.ad === 'plan') r = [k.x0, k.z0, k.x1 - k.x0, k.z1 - k.z0];
    else if (o.ad === y.duvar) {
      const [a0, a1] = xEksenli(y.duvar) ? [k.x0, k.x1] : [k.z0, k.z1], L = duvarBoyu(y.duvar, p.oda), cevir = y.duvar === 'sol' || y.duvar === 'on';
      r = [cevir ? L - a1 : a0, p.oda.h - k.y1, a1 - a0, k.y1 - k.y0];
    }
    if (!r) return;
    const e = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    ['x', 'y', 'width', 'height'].forEach((ad, j) => e.setAttribute(ad, Math.max(j > 1 ? 1 : -1e5, r[j])));
    e.setAttribute('class', 'cz-hayalet' + (y.degisir ? ' degisir' : ''));
    svg.append(e);
  });
}
// Sürüklerken plan üstünde hizalama hatları ve boşluklar: h = { cizgiler: [{ x | z, a, b }], bosluk: [{ p, q, mm }] }; null ile silinir
let sonHiza = null; // çizim yenilenince hatlar da yeniden konur
export function hizaCiz(h, yaz = String) {
  sonHiza = h ? [h, yaz] : null;
  if (!genisMi()) return;
  pano.forEach((o, i) => {
    const svg = document.querySelector(`#iki [data-cz="${i}"] .cz-alan svg`);
    svg?.querySelector('.cz-hiza')?.remove();
    if (!svg || !h || o.ad !== 'plan') return;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'), b1 = 12 * (o.ol || 5);
    g.setAttribute('class', 'cz-hiza');
    g.innerHTML = h.cizgiler.map(c => c.x != null ? `<path class="hat" d="M${c.x} ${c.a}V${c.b}"/>` : `<path class="hat" d="M${c.a} ${c.z}H${c.b}"/>`).join('')
      + h.bosluk.map(b => `<path d="M${b.p}L${b.q}"/><text x="${(b.p[0] + b.q[0]) / 2}" y="${(b.p[1] + b.q[1]) / 2}" font-size="${b1}" stroke-width="${b1 / 3}" text-anchor="middle" dominant-baseline="central">${yaz(b.mm)}</text>`).join('');
    svg.append(g);
  });
}
// Ekran noktası → çizimdeki mm
const mm = (o, alan, e) => { const r = alan.getBoundingClientRect(); return { x: o.x + (e.clientX - r.left) * o.ol, y: o.y + (e.clientY - r.top) * o.ol }; };
// Çizimdeki nokta → modül yerleştirmenin beklediği oda noktası
function odaNoktasi(p, ad, n) {
  if (ad === 'plan') { const { w, d } = p.oda; return n.x > 0 && n.x < w && n.y > 0 && n.y < d ? { tur: 'zemin', x: n.x, z: n.y } : null; }
  if (!DUVARLAR[ad] || ad === 'ada') return null;
  const L = duvarBoyu(ad, p.oda), y = p.oda.h - n.y;
  return n.x > 0 && n.x < L && y > 0 && y < p.oda.h ? { tur: 'duvar', duvar: ad, a: ad === 'sol' || ad === 'on' ? L - n.x : n.x, y } : null;
}
// Çizimde (mm) yapılan kaydırma → modülün yeni yeri; taşıma 3B'deki sürüklemeyle aynı işlevden geçer
export function tasimaHedefi(ad, duvar, ilk, dx, dy) {
  if (ad === 'plan') return duvar === 'ada' ? { x: ilk.x + dx, z: (ilk.z || 0) + dy } : { x: ilk.x + (xEksenli(duvar) ? dx : dy) };
  if (ad.startsWith('ada')) { const y = Number(ad.slice(3)), k = y === 0 || y === 3 ? dx : -dx; return y % 2 === 0 ? { x: ilk.x + k, z: ilk.z || 0 } : { x: ilk.x, z: (ilk.z || 0) + k }; }
  return { x: ilk.x + (ad === 'sol' || ad === 'on' ? -dx : dx) };
}
function ikiKur() {
  document.querySelectorAll('#iki [data-cz]').forEach((kap, i) => {
    const o = pano[i], alan = kap.querySelector('.cz-alan');
    const sigdir = () => { o.yakin = 1; o.kx = o.ky = 0; panoCiz(i); };
    kap.querySelector('.cz-bas').addEventListener('click', e => {
      const s = e.target.closest('[data-cz-ad]');
      if (s) { o.ad = s.dataset.czAd; sigdir(); } else if (e.target.closest('[data-cz-sigdir]')) sigdir();
      const y = e.target.closest('[data-cz-yak]');
      if (y) { const r = alan.getBoundingClientRect(); yakinlas(Number(y.dataset.czYak), r.left + r.width / 2, r.top + r.height / 2); }
    });
    kap.querySelector('.cz-bas').addEventListener('dblclick', e => { if (!e.target.closest('button')) buyut(i); });
    // Ekrandaki (cx, cy) noktası yerinde kalarak yakınlaşır
    const yakinlas = (kat, cx, cy) => {
      if (!o.c) return;
      const n = mm(o, alan, { clientX: cx, clientY: cy }), yeni = sinir(o.yakin * kat, 1, 12), r = alan.getBoundingClientRect(), ol = o.c.olcek / yeni;
      const x = n.x - (cx - r.left - r.width / 2) * ol, y = n.y - (cy - r.top - r.height / 2) * ol;
      o.yakin = yeni;
      if (yeni === 1) { o.kx = o.ky = 0; } else { o.kx = x - o.c.kutu[0] - o.c.kutu[2] / 2; o.ky = y - o.c.kutu[1] - o.c.kutu[3] / 2; }
      panoCiz(i);
    };
    let t = null;
    alan.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.button !== 1) return;
      const r = e.button === 0 ? e.target.closest('[data-id]') : null, id = r && !b.bekliyor() ? r.dataset.id : null, m = id && b.proje().moduller.find(q => q.id === id);
      // Dokunmatik ekranda 3B'deki kural: parmak çizimi kaydırır, dokununca modül seçilir, yalnızca seçili modül sürüklenir
      // Kapı, pencere gibi oda öğeleri fareyle de önce seçilir; yeri kilitli modül hiç sürüklenmez
      const dokunSec = id && (m?.kilit || ((e.pointerType === 'touch' || TANIM[m?.tip]?.sinif === 'yapi') && !b.secim().secililer.has(id))) ? id : null;
      t = { x: e.clientX, y: e.clientY, kx: o.kx, ky: o.ky, ol: o.ol, id: dokunSec ? null : id, dokunSec, ilk: m ? { x: m.x, z: m.z } : null, duvar: m?.duvar, oynadi: false, orta: e.button === 1, esik: e.pointerType === 'touch' ? 10 : 5 };
      if (t.id) { const s = b.secim(); if (e.shiftKey) b.sec(id, true); else if (!s.secililer.has(id)) b.sec(id, false); }
      if (e.button === 1) e.preventDefault();
      try { alan.setPointerCapture(e.pointerId); } catch { /* yakalama olmadan da çalışır */ }
    });
    alan.addEventListener('pointermove', e => {
      if (!t) { if (b.bekliyor()) hayaletCiz(b.yerOnizle(odaNoktasi(b.proje(), o.ad, mm(o, alan, e)))); return; }
      const dx = e.clientX - t.x, dy = e.clientY - t.y;
      if (!t.oynadi && Math.hypot(dx, dy) < t.esik) return;
      if (!t.oynadi) { t.oynadi = true; if (t.id) b.tasiBasla(); alan.classList.add(t.id ? 'tasiniyor' : 'kayiyor'); }
      if (t.id) b.tasi(t.id, tasimaHedefi(o.ad, t.duvar, t.ilk, dx * t.ol, dy * t.ol));
      else { o.kx = t.kx - dx * t.ol; o.ky = t.ky - dy * t.ol; panoCiz(i); }
    });
    const bitir = e => {
      if (!t) return;
      const n = t; t = null; alan.classList.remove('tasiniyor', 'kayiyor');
      if (n.oynadi) { if (n.id) b.tasiBitti(); return; }
      if (e.type !== 'pointerup' || n.orta || n.id) return;
      if (b.bekliyor()) { const y = odaNoktasi(b.proje(), o.ad, mm(o, alan, e)); if (y) b.yerTiklandi(y); } else b.sec(n.dokunSec, false);
    };
    alan.addEventListener('pointerup', bitir); alan.addEventListener('pointercancel', bitir);
    alan.addEventListener('pointerleave', () => { if (!t && b.bekliyor()) hayaletCiz(b.yerOnizle(null)); });
    alan.addEventListener('wheel', e => { e.preventDefault(); yakinlas(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY); }, { passive: false });
    alan.addEventListener('dblclick', sigdir);
    alan.addEventListener('contextmenu', e => { // 3B çizimdeki sağ tık menüsü
      e.preventDefault();
      const r = e.target.closest('[data-id]');
      if (r && !b.bekliyor()) { if (!b.secim().secililer.has(r.dataset.id)) b.sec(r.dataset.id, false); b.sagMenu(e, r.dataset.id); }
    });
    new ResizeObserver(() => ikiCiz()).observe(alan);
  });
}

// ---- Kurulum ve yenileme ----
// baglam: { proje(), secim() → { secili, secililer, gizli }, sec(id, ekle), goz(id), tasiBasla(), tasi(id, yer), tasiBitti(), bekliyor(), yerOnizle(nokta), yerTiklandi(nokta), sagMenu(olay, id), katalog(ad), yenile() }
export function masaustuKur(baglam) {
  b = baglam;
  oku(); menuKur(); kataloglar(); boluculer(); ikiKur(); yerlestir(); menuIsaretle();
  $('#mListe').addEventListener('click', e => {
    const s = e.target.closest('[data-ml]'), g = e.target.closest('[data-mg]');
    if (g) b.goz(g.dataset.mg); else if (s) b.sec(s.dataset.ml, e.shiftKey || e.ctrlKey);
  });
  document.addEventListener('click', e => {
    const a = e.target.closest('[data-alan-sec]'), y = e.target.closest('[data-buyut]'), k = e.target.closest('.kenarSekme');
    if (a) alanSec(a.dataset.alanSec);
    else if (y) { const ad = y.dataset.buyut; buyut(ad === 'uc' ? ad : Number(ad)); }
    else if (k) cekmeceAc(k.dataset.ks);
    else if (e.target.closest('#odakDugme')) odakAyarla();
    else if (e.target.closest('[data-mini-kapat]')) { D.mini = false; tazele(); }
    else if (cek === 'sol' && b.bekliyor() && !$('#sol').contains(document.activeElement?.closest('input'))) cekmeceAc('sol', false); // modül seçildi: yerleştirmek için çizim açılsın
  });
  document.addEventListener('fullscreenchange', menuIsaretle);
  window.addEventListener('resize', () => { if (yerlestir()) b.yenile(); });
}
// Düzen seçimi değişince (Arayüz teması penceresi)
export function masaustuYenile() { yerlestir(); b?.yenile(); }
export { panoDegis };
export function masaustuCiz(uy) {
  if (!b || !genisMi()) return;
  sonUy = uy;
  const p = b.proje(), { secili } = b.secim(), m = secili && p.moduller.find(q => q.id === secili);
  // Seçim başka duvara geçince ikinci çizim o duvara döner; elle plan seçildiyse plan kalır
  if (secili !== sonSecili) {
    sonSecili = secili;
    const hedef = m ? (m.duvar === 'ada' ? 'ada' + (m.rot || 0) : m.duvar) : '', o = pano[1];
    const gorunen = D.alan === 'dort' && buyuk === null && pano[2].ad === hedef; // dört görünüşte o duvar zaten ekrandaysa çizimler yerinde kalır
    if (hedef && !gorunen && o.ad !== 'plan' && o.ad !== hedef && gorunusAdlari(p).some(a => a[0] === hedef)) { o.ad = hedef; o.yakin = 1; o.kx = o.ky = 0; }
  }
  listeCiz(uy);
  ikiCiz();
}
