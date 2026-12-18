// Masaüstü düzeni: geniş ekranda (html öğesinde "genis" sınıfı) ekranın büyüklüğünden yararlanan yerleşim. Biçimleri css/masaustu.css içindedir.
//   - başlıkta menü çubuğu (MENULER): "⋯" menüsündeki her iş konusuna göre bir menüdedir
//   - 3B çizimin altında canlı, ölçülü plan ve duvar görünüşü: tıklanan modül seçilir, sürüklenen taşınır, bekleyen modül tıklanan yere konur
//   - sağ panelin üstünde numaralı modül listesi ve duvar dolulukları
//   - kataloglar çizimi örtmeden solda açılır (pencere yerine yan panel)
//   - panellerin kenarları sürüklenerek genişletilir; ölçüler bu cihazda saklanır (kurgu.masaustu.v1)
// Dar ekranda, telefonda ve "Sade düzen" ile "Klasik düzen"de bunların hiçbiri görünmez. Modül yüklenirken belgeye dokunmaz: sınamalar Node'da çalışır.
import { TANIM } from './moduller.js';
import { DUVARLAR, DUVAR_LISTE, duvarBoyu, xEksenli } from './yerlesim.js';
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
  ['Proje', ['yeni', 'projelerAc', '-', 'indir', 'ac', 'paylas', 'ornek', '-', 'standartKisayol', 'temaDegis', 'yardimAc']],
  ['Müşteri', ['teklifAc', 'dosyaAc', '-', 'vitrinAc', 'sunumAc']],
  ['Üretim', ['teknikAc', '-', 'kesimAc', 'planAc', 'etiketAc', 'islemeAc', 'montajAc', '-', 'maliyetAc', 'aktarAc']],
  ['Katalog', [{ ad: 'Renk ve malzeme', ikon: 'renk', katalog: 'renk' }, 'tezgahAc', { ad: 'Kapak modelleri', ikon: 'modul', katalog: 'kapak' }, { ad: 'Kulplar', ikon: 'ayar', katalog: 'kulp' }, 'aksAc', { ad: 'Taç modelleri', ikon: 'katman', katalog: 'tac' }, '-', 'dekorAc']],
  ['Görüntü', ['gorsel', 'fotoAc', 'renderAc']],
  ['Düzen', [{ ad: 'Plan ve duvar görünüşü', pano: 'iki' }, { ad: 'Modül listesi', pano: 'liste' }, { ad: 'Sol panel', pano: 'sol' }, { ad: 'Sağ panel', pano: 'sag' }, '-', { ad: 'Başlangıç düzenine dön', ikon: 'geri', sifirla: 1 }]],
];

// ---- Modül listesinin verisi: duvar duvar, çizimdeki numaralarıyla ----
export function duvarGruplari(p) {
  const { no } = modulNumaralari(p);
  return [...DUVAR_LISTE, 'ada'].map(d => {
    const boy = d === 'ada' ? 0 : duvarBoyu(d, p.oda), hepsi = p.moduller.filter(m => m.duvar === d);
    return { duvar: d, ad: d === 'ada' ? 'Ada ve serbest' : DUVARLAR[d], boy, dolu: d === 'ada' ? 0 : hepsi.filter(m => m.y === 0).reduce((t, m) => t + m.w, 0),
      moduller: hepsi.sort((a, b) => (no[a.id] || 1e6) - (no[b.id] || 1e6) || a.y - b.y || a.x - b.x).map(m => ({ id: m.id, no: no[m.id] || 0, ad: TANIM[m.tip].ad, w: m.w, h: m.h, d: m.d })) };
  }).filter(g => g.moduller.length);
}

// ---- Durum ----
const ANAHTAR = 'kurgu.masaustu.v1';
const VARSAYILAN = { sol: 0, sag: 0, alt: 36, liste: 40, kapali: {} }; // sol ve sag 0: ekranın genişliğine göre
let D = { ...VARSAYILAN }, b = null, sonUy = [];
const sinir = (v, en, cok) => Math.min(cok, Math.max(en, v));
function oku() {
  try { const k = JSON.parse(localStorage.getItem(ANAHTAR) || '{}'); D = { ...VARSAYILAN, ...k, kapali: { ...(k.kapali || {}) } }; } catch { D = { ...VARSAYILAN, kapali: {} }; }
  for (const a of ['sol', 'sag', 'alt', 'liste']) if (!Number.isFinite(D[a])) D[a] = VARSAYILAN[a];
}
const yaz = () => { try { localStorage.setItem(ANAHTAR, JSON.stringify(D)); } catch { /* depolama kapalı olabilir */ } };
// Kullanıcı seçmediyse: alçak ya da dar ekranda (küçük dizüstü) çizim şeridi kapalı başlar, 3B çizime yer kalır
const kapaliMi = ad => D.kapali[ad] ?? (ad === 'iki' && (innerHeight < 760 || innerWidth < 1400));
const panelEn = ad => D[ad] ? sinir(D[ad], 250, Math.round(innerWidth * 0.34)) : Math.round(sinir(innerWidth * 0.175, 290, 345));

function yerlestir() {
  const h = document.documentElement, g = genisUygun(innerWidth, innerHeight, h.dataset.duzen), degisti = g !== h.classList.contains('genis');
  h.classList.toggle('genis', g);
  for (const ad of ['sol', 'sag', 'iki', 'liste']) h.classList.toggle(`m-${ad}-yok`, kapaliMi(ad));
  h.style.setProperty('--m-sol', panelEn('sol') + 'px');
  h.style.setProperty('--m-sag', panelEn('sag') + 'px');
  h.style.setProperty('--m-alt', sinir(D.alt, 20, 70) + '%');
  h.style.setProperty('--m-liste', sinir(D.liste, 12, 75) + '%');
  for (const k of document.querySelectorAll('.bolucu')) {
    const ad = k.dataset.b, kapali = ad === 'alt' ? kapaliMi('iki') : ad === 'liste' ? kapaliMi('liste') : kapaliMi(ad);
    k.setAttribute('aria-valuenow', String(Math.round(ad === 'sol' || ad === 'sag' ? panelEn(ad) : D[ad])));
    k.title = kapali ? 'Paneli açmak için tıklayın' : 'Sürükleyerek boyutlandırın; çift tıklayınca panel kapanır';
  }
  if (!g && degisti) katalogKapat();
  return degisti;
}
function panoDegis(ad, ac = kapaliMi(ad)) {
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
      else D[ad] = sinir(bas.deger + (ad === 'alt' ? -dy : dy) / bas.yuk * 100, ad === 'alt' ? 20 : 12, ad === 'alt' ? 70 : 75);
      yerlestir();
    };
    const basla = () => ({ deger: ad === 'sol' || ad === 'sag' ? panelEn(ad) : D[ad], yuk: (ad === 'alt' ? $('main') : $('#sag')).clientHeight || 1 });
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
    k.addEventListener('dblclick', () => { // kapalı paneli açan çift tıklama onu hemen geri kapatmasın
      if (!kapaliMi(pano) && performance.now() - acilma > 600) panoDegis(pano, false);
    });
    k.addEventListener('keydown', e => {
      const y = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key];
      if (y) { e.preventDefault(); e.stopPropagation(); bas = basla(); olcu(...y); bas = null; yaz(); }
      else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); panoDegis(pano); }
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
    if (o.pano) { panoDegis(o.pano); return; } // işaretli öğede menü açık kalır: birkaç panel art arda açılıp kapatılabilir
    ac(-1);
    if (typeof o === 'string') document.getElementById(o).click();
    else if (o.katalog) b.katalog(o.katalog);
    else if (o.sifirla) { D = { ...VARSAYILAN, kapali: {} }; yaz(); yerlestir(); menuIsaretle(); b.yenile(); }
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
function menuIsaretle() { document.querySelectorAll('#menuCubuk [data-pano]').forEach(d => d.setAttribute('aria-checked', String(!kapaliMi(d.dataset.pano)))); }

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
  const html = `<div class="ml-bas"><h2>Modül listesi</h2><small>${adet} dolap</small></div><div class="ml-govde">` + (g.length ? g.map(q => {
    const tasan = q.dolu > q.boy;
    return `<section><h3><span>${q.ad}</span>${q.boy ? `<em class="${tasan ? 'tasan' : ''}" title="Duvardaki alt sıranın doluluğu: ${q.dolu} / ${q.boy} mm">${tasan ? `taşma ${q.dolu - q.boy} mm` : q.dolu === q.boy ? 'dolu' : `boş ${q.boy - q.dolu} mm`}</em>` : ''}</h3>
      ${q.boy ? `<div class="cubuk${tasan ? ' tasan' : ''}"><i style="width:${Math.min(100, q.dolu / q.boy * 100)}%"></i></div>` : ''}
      ${q.moduller.map(m => `<div class="ml-satir${secililer.has(m.id) ? ' secili' : ''}${gizli.has(m.id) ? ' kapali' : ''}${uyari.has(m.id) ? ' uyari' : ''}"><button type="button" data-ml="${m.id}" aria-pressed="${secililer.has(m.id)}" title="${kac(m.ad)} · ${m.w} × ${m.h} × ${m.d} mm${uyari.has(m.id) ? ' · ' + kac(uyari.get(m.id)) : ''}"><i>${m.no || '·'}</i><span>${kac(m.ad)}</span><em>${uyari.has(m.id) ? '⚠ ' : ''}${m.w}</em></button>
        <button type="button" class="ikon gozDugme${gizli.has(m.id) ? ' kapali' : ''}" data-mg="${m.id}" aria-label="${kac(m.ad)}: ${gizli.has(m.id) ? 'göster' : 'gizle'}" title="${gizli.has(m.id) ? 'Göster' : 'Çizimde gizle'}">${ikon(gizli.has(m.id) ? 'gozkapali' : 'goz')}</button></div>`).join('')}</section>`;
  }).join('') : '<p class="ipucu">Henüz modül yok. Soldaki katalogdan bir modüle, sonra çizimde bir duvara tıklayın.</p>') + '</div>';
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
const pano = [{ ad: 'plan' }, { ad: 'arka' }].map(o => ({ ...o, yakin: 1, kx: 0, ky: 0, c: null })); // kx, ky: kaydırma (mm)
let sonSecili = null, cizimKare = 0;
const gorunusAdlari = p => [['plan', 'Plan'], ...DUVAR_LISTE.filter(d => p.moduller.some(m => m.duvar === d)).map(d => [d, DUVARLAR[d].replace(' duvar', '')]),
  ...adaYonleri(p).map((y, i, l) => ['ada' + y, l.length > 1 ? `Ada ${i + 1}` : 'Ada'])];
function ikiCiz() { cancelAnimationFrame(cizimKare); cizimKare = requestAnimationFrame(() => pano.forEach((_, i) => panoCiz(i))); }
function panoCiz(i) {
  const o = pano[i], kap = document.querySelector(`#iki [data-cz="${i}"]`), alan = kap?.querySelector('.cz-alan');
  if (!genisMi() || !alan || !alan.clientWidth) return;
  const p = b.proje(), adlar = gorunusAdlari(p), { secililer } = b.secim();
  if (!adlar.some(a => a[0] === o.ad)) { o.ad = i && adlar[1] ? adlar[1][0] : 'plan'; o.yakin = 1; o.kx = o.ky = 0; }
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
}
// Bekleyen modülün oturacağı yer iki çizimde de kesikli kutuyla gösterilir
export function hayaletCiz(y) {
  if (!genisMi()) return;
  pano.forEach((o, i) => {
    const svg = document.querySelector(`#iki [data-cz="${i}"] svg`);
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
    });
    let t = null;
    alan.addEventListener('pointerdown', e => {
      if (e.button !== 0 && e.button !== 1) return;
      const r = e.button === 0 ? e.target.closest('[data-id]') : null, id = r && !b.bekliyor() ? r.dataset.id : null, m = id && b.proje().moduller.find(q => q.id === id);
      // Dokunmatik ekranda 3B'deki kural: parmak çizimi kaydırır, dokununca modül seçilir, yalnızca seçili modül sürüklenir
      const dokunSec = id && e.pointerType === 'touch' && !b.secim().secililer.has(id) ? id : null;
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
    alan.addEventListener('wheel', e => { // imlecin altındaki nokta yerinde kalarak yakınlaşır
      e.preventDefault();
      if (!o.c) return;
      const n = mm(o, alan, e), yeni = sinir(o.yakin * Math.exp(-e.deltaY * 0.0015), 1, 12), r = alan.getBoundingClientRect(), ol = o.c.olcek / yeni;
      const cx = n.x - (e.clientX - r.left - r.width / 2) * ol, cy = n.y - (e.clientY - r.top - r.height / 2) * ol;
      o.yakin = yeni;
      if (yeni === 1) { o.kx = o.ky = 0; } else { o.kx = cx - o.c.kutu[0] - o.c.kutu[2] / 2; o.ky = cy - o.c.kutu[1] - o.c.kutu[3] / 2; }
      panoCiz(i);
    }, { passive: false });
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
    if (hedef && o.ad !== 'plan' && o.ad !== hedef && gorunusAdlari(p).some(a => a[0] === hedef)) { o.ad = hedef; o.yakin = 1; o.kx = o.ky = 0; }
  }
  listeCiz(uy);
  ikiCiz();
}
