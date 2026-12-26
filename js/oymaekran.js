// Yazı ve şekil oyma penceresi: çizginin kaynağı (yazı, hazır şekil, resim, elle çizim), yeri ve derinliği. Hesaplar oyma.js içindedir.
import { SEKIL, OYMA_DER, izSur, oymaSakla, kaynakCizgileri, oymaYerlestir, oymaParcalari, oymaDerinligi, oymaUyarilari, oymaKutusu } from './oyma.js';

const $ = s => document.querySelector(s), kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), sinir = (v, a, b) => Math.min(b, Math.max(a, v));
export const YAZI_TIPI = { tek: ['Tek çizgi (büyük harf)', ''], kalin: ['Kalın düz', '700 240px "Arial Black", Arial, "Roboto", sans-serif'], tirnak: ['Tırnaklı', '700 240px Georgia, "Noto Serif", serif'], el: ['El yazısı', '400 240px "Segoe Script", "Snell Roundhand", "Dancing Script", "Brush Script MT", cursive'] };
let bag = null, o = null, l = [], resim = null, el = [], no = 0;

const cizgiler = hat => hat.map(c => { let d = ''; for (let i = 0; i < c.n.length; i += 2) d += `${i ? 'L' : 'M'}${c.n[i]} ${1000 - c.n[i + 1]}`; return d + (c.a ? '' : 'Z'); }).join('');
// Tuvaldeki açıklık: beyaz zemin üstünde koyu olan yer çizgi olur
function isikAl(w, h, ciz) {
  const t = document.createElement('canvas'); t.width = w; t.height = h; const x = t.getContext('2d', { willReadFrequently: true }); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.fillStyle = '#000'; ciz(x);
  const d = x.getImageData(0, 0, w, h).data, a = new Float32Array(w * h), b = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = 0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2];
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { let s = 0, n = 0; for (let q = Math.max(0, j - 1); q <= Math.min(h - 1, j + 1); q++) for (let p = Math.max(0, i - 1); p <= Math.min(w - 1, i + 1); p++) { s += a[q * w + p]; n++; } b[j * w + i] = s / n; } // kumlu resimde tek tük nokta çizgi olmasın
  return b;
}
const kapaliYap = v => v.map(n => ({ acik: false, n }));
function kaynak() {
  if (o.tur === 'sekil' || (o.tur === 'yazi' && (o.font || 'tek') === 'tek')) return kaynakCizgileri(o);
  if (o.tur === 'yazi') {
    const f = (YAZI_TIPI[o.font] || YAZI_TIPI.kalin)[1], yazi = String(o.yazi || '').trim(); if (!yazi) return [];
    const olc = document.createElement('canvas').getContext('2d'); olc.font = f; const w = Math.min(4000, Math.ceil(olc.measureText(yazi).width) + 160), h = 420;
    return oymaSakla(kapaliYap(izSur(isikAl(w, h, x => { x.font = f; x.textBaseline = 'alphabetic'; x.fillText(yazi, 80, 290); }), w, h, 128)), { tol: 2 });
  }
  if (o.tur === 'elle') return oymaSakla(el.map(n => ({ acik: true, n })), { tol: 3 });
  if (!resim) return o.hat || [];
  const { w, h, al } = resim, a = Number($('#oyEsik').value), ters = $('#oyTers').checked;
  return oymaSakla(kapaliYap(izSur(ters ? al.map(v => 255 - v) : al, w, h, ters ? 255 - a : a)), { tol: 1.6 });
}
function ciz() {
  const hedefSec = $('#oyHedef'), s = i => o.hedef === '' || Number(o.hedef) === i, x0 = Math.min(...l.map(q => q.x)), x1 = Math.max(...l.map(q => q.x + q.sx)), y0 = Math.min(...l.map(q => q.y)), y1 = Math.max(...l.map(q => q.y + q.sy)), pay = Math.max(x1 - x0, y1 - y0) * 0.03, der = oymaDerinligi(o);
  const n = parseInt(bag.renk.slice(1), 16), koyu = ((n >> 16) * 0.3 + (n >> 8 & 255) * 0.59 + (n & 255) * 0.11) < 120, cz = koyu ? '#ffffff' : '#1b2530';
  let g = '';
  l.forEach((q, i) => {
    g += `<g data-oq="${i}"><rect x="${q.x}" y="${-q.y - q.sy}" width="${q.sx}" height="${q.sy}" fill="${kac(bag.renk)}" stroke="#56616c" stroke-width="${pay / 8}" opacity="${s(i) ? 1 : 0.45}"/>`;
    if (s(i)) for (const h of oymaYerlestir(o, q.sx, q.sy).hatlar) g += `<${h.acik ? 'polyline' : 'polygon'} points="${h.hat.map(([a, b]) => `${q.x + a},${-q.y - b}`).join(' ')}" fill="none" stroke="${cz}" stroke-width="${Math.max(der * 2, pay / 7)}" stroke-linejoin="round" stroke-linecap="round" opacity=".8"/>`;
    g += '</g>';
  });
  $('#oyOn').innerHTML = `<svg viewBox="${x0 - pay} ${-y1 - pay} ${x1 - x0 + 2 * pay} ${y1 - y0 + 2 * pay}" role="img" aria-label="Kapakların önden görünüşü">${g}</svg>`;
  hedefSec.disabled = l.length < 2;
  const y = oymaYerlestir(o, l[s(0) ? 0 : Number(o.hedef)].sx, l[s(0) ? 0 : Number(o.hedef)].sy), bos = !o.hat?.length;
  $('#oyBilgi').innerHTML = bos ? (o.tur === 'yazi' ? 'Yazıyı girin.' : o.tur === 'resim' ? 'Zemini açık, şekli koyu bir resim seçin.' : 'Kutunun içine parmağınızla ya da fareyle çizin.') : `Ölçüsü ${y.en} × ${y.boy} mm.` + oymaUyarilari(o, l).map(u => `<br><b>${kac(u)}</b>`).join('');
  $('#oyUygula').disabled = bos;
}
function alanlar() {
  document.querySelectorAll('#oyTur button').forEach(b => b.setAttribute('aria-pressed', b.dataset.oyt === o.tur));
  document.querySelectorAll('#oyma [data-oyb]').forEach(b => { b.hidden = b.dataset.oyb !== o.tur; });
  document.querySelectorAll('#oySekil button').forEach(b => b.setAttribute('aria-pressed', b.dataset.oys === (o.sekil || 'kalp')));
}
const yenile = () => { o.hat = kaynak(); alanlar(); ciz(); };
function elCiz() { const t = $('#oyTuval'), x = t.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, t.width, t.height); x.strokeStyle = '#1b2530'; x.lineWidth = 4; x.lineCap = x.lineJoin = 'round'; for (const n of el) { x.beginPath(); n.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](a, t.height - b)); x.stroke(); } }

// b: { modul, parcalar: P, renk, kaydet(oyma | null) }
export function oymaAc(b) {
  bag = b; l = oymaParcalari(b.parcalar); if (!l.length) return false;
  const v = b.modul.oyma; o = v ? structuredClone(v) : { tur: 'yazi', yazi: '', font: 'tek', sekil: 'kalp', hat: [], boy: 100, x: 0, y: 0, don: 0, der: 2, hedef: l.length > 1 ? '0' : '' }; if (Number(o.hedef) >= l.length) o.hedef = '';
  resim = null; el = []; if (o.tur === 'elle' && v) { const k = oymaKutusu(v.hat), s = Math.min(560 / Math.max(1, k.w), 260 / Math.max(1, k.h)); el = v.hat.map(c => { const n = []; for (let i = 0; i < c.n.length; i += 2) n.push([20 + c.n[i] * s, 20 + c.n[i + 1] * s]); return n; }); }
  $('#oyYazi').value = o.yazi || ''; $('#oyFont').innerHTML = Object.entries(YAZI_TIPI).map(([k, [ad]]) => `<option value="${k}">${ad}</option>`).join(''); $('#oyFont').value = o.font || 'tek';
  if (!$('#oySekil').children.length) $('#oySekil').innerHTML = Object.entries(SEKIL).map(([k, [ad]]) => { const h = kaynakCizgileri({ tur: 'sekil', sekil: k }), q = oymaKutusu(h); return `<button type="button" data-oys="${k}" title="${ad}" aria-label="${ad}"><svg viewBox="-60 -60 ${q.w + 120} 1120"><path d="${cizgiler(h)}" fill="none" stroke="currentColor" stroke-width="45" stroke-linejoin="round"/></svg></button>`; }).join('');
  $('#oyHedef').innerHTML = '<option value="">Hepsine</option>' + l.map((q, i) => `<option value="${i}">${i + 1}. ${kac(q.ad.toLocaleLowerCase('tr'))} (${Math.round(q.sx)} × ${Math.round(q.sy)})</option>`).join(''); $('#oyHedef').value = o.hedef ?? '';
  $('#oyBoy').value = o.boy; $('#oyDer').value = o.der; $('#oyDon').value = o.don || 0; $('#oyResim').value = ''; $('#oySil').hidden = !v; elCiz(); alanlar(); ciz(); $('#oyma').showModal();
  return true;
}
export function oymaBagla() {
  const d = $('#oyma'); $('#oyDer').min = OYMA_DER[0]; $('#oyDer').max = OYMA_DER[1];
  d.addEventListener('click', e => {
    const t = e.target.closest('[data-oyt]'), s = e.target.closest('[data-oys]');
    if (t) { o.tur = t.dataset.oyt; if (o.tur === 'resim') o.hat = []; yenile(); }
    else if (s) { o.sekil = s.dataset.oys; yenile(); }
    else if (e.target.id === 'oyGeri') { el.pop(); elCiz(); yenile(); } else if (e.target.id === 'oyTemizle') { el = []; elCiz(); yenile(); }
    else if (e.target.id === 'oyOrtala') { o.x = o.y = 0; ciz(); }
    else if (e.target.id === 'oyUygula') { d.close(); bag.kaydet({ ...o, boy: sinir(Number(o.boy) || 100, 10, 2500), der: oymaDerinligi(o) }); } else if (e.target.id === 'oySil') { d.close(); bag.kaydet(null); }
  });
  d.addEventListener('input', e => {
    const v = e.target.value; switch (e.target.id) {
      case 'oyYazi': o.yazi = v.slice(0, 60); return yenile(); case 'oyFont': o.font = v; return yenile(); case 'oyEsik': case 'oyTers': return yenile();
      case 'oyHedef': o.hedef = v; return ciz(); case 'oyBoy': o.boy = Number(v) || 100; return ciz(); case 'oyDer': o.der = Number(v) || 2; return ciz(); case 'oyDon': o.don = Number(v); return ciz();
    }
  });
  $('#oyResim').addEventListener('change', async e => {
    const f = e.target.files[0]; if (!f) return; const s = ++no;
    try { const r = await createImageBitmap(f), k = Math.min(1, 520 / Math.max(r.width, r.height)), w = Math.max(8, Math.round(r.width * k)), h = Math.max(8, Math.round(r.height * k)); if (s !== no) return; resim = { w, h, al: isikAl(w, h, x => x.drawImage(r, 0, 0, w, h)) }; yenile(); } catch { $('#oyBilgi').textContent = 'Bu dosya resim olarak açılamadı.'; }
  });
  // Elle çizim
  const t = $('#oyTuval'); let n = null; const yer = e => { const r = t.getBoundingClientRect(); return [(e.clientX - r.left) * t.width / r.width, t.height - (e.clientY - r.top) * t.height / r.height]; };
  t.addEventListener('pointerdown', e => { t.setPointerCapture(e.pointerId); el.push(n = [yer(e)]); });
  t.addEventListener('pointermove', e => { if (!n) return; const p = yer(e), q = n.at(-1); if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 2) { n.push(p); elCiz(); } });
  for (const a of ['pointerup', 'pointercancel']) t.addEventListener(a, () => { if (!n) return; if (n.length < 2) el.pop(); n = null; elCiz(); yenile(); });
  // Önizlemede sürükleyerek yerini değiştirme; dokunulan kapak seçilir
  let s = null; const on = $('#oyOn');
  on.addEventListener('pointerdown', e => { const g = e.target.closest('[data-oq]'); if (!g) return; if (o.hedef !== '') { o.hedef = g.dataset.oq; $('#oyHedef').value = o.hedef; } const m = on.querySelector('svg').getScreenCTM(); s = { x: e.clientX, y: e.clientY, k: 1 / m.a, a: Number(o.x) || 0, b: Number(o.y) || 0, q: l[Number(g.dataset.oq)] }; on.setPointerCapture(e.pointerId); ciz(); });
  on.addEventListener('pointermove', e => { if (!s) return; const y = oymaYerlestir(o, s.q.sx, s.q.sy), p = 25, X = Math.max(0, (s.q.sx - y.en) / 2 - p), Y = Math.max(0, (s.q.sy - y.boy) / 2 - p), tut = v => Math.abs(v) < s.q.sx / 40 ? 0 : Math.round(v); o.x = tut(sinir(s.a + (e.clientX - s.x) * s.k, -X, X)); o.y = tut(sinir(s.b - (e.clientY - s.y) * s.k, -Y, Y)); ciz(); });
  for (const a of ['pointerup', 'pointercancel']) on.addEventListener(a, () => { s = null; });
}
