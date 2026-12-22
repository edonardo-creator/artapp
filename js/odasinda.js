// Müşterinin odasında göster: müşterinin çektiği fotoğrafta odanın köşeleri işaretlenir, kameranın yeri bulunur ve çizilen dolaplar
// fotoğrafın üstüne aynı bakıştan çizilir. Fotoğraf cihazdan çıkmaz; projeye de kaydedilmez.
import { kameraBul, kameraBasla, izdusum, kameraEksen } from './izdusum.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const BAKIS = { on: 'Karşıdan', sol: 'Sol arka köşeye doğru', sag: 'Sağ arka köşeye doğru' };
let pen, sec, kur, c = null, tut = null, zaman = 0, sira = 0;

// Fotoğrafta aranabilecek, yeri bilinen noktalar: odanın köşeleri, köşeden 1 metre, pencere ve kapı köşeleri
export function odaNoktalari(p) {
  const { w, d, h } = p.oda, l = [];
  const ek = (id, ad, x, y, z) => l.push({ id, ad, p: [x, y, z] });
  for (const [a, x] of [['sol', 0], ['sag', w]]) for (const [b, y] of [['alt', 0], ['ust', h]]) {
    ek(`arka.${a}.${b}`, `${a === 'sol' ? 'Sol' : 'Sağ'} arka köşe, ${b === 'alt' ? 'yer' : 'tavan'}`, x, y, 0);
    ek(`on.${a}.${b}`, `${a === 'sol' ? 'Sol' : 'Sağ'} ön köşe, ${b === 'alt' ? 'yer' : 'tavan'}`, x, y, d);
  }
  for (const [a, x] of [['sol', 0], ['sag', w]]) if (d > 1300) ek(`metre.${a}`, `${a === 'sol' ? 'Sol' : 'Sağ'} duvar dibinde, arka köşeden 1 metre`, x, 0, 1000);
  for (const m of p.moduller) if (m.tip === 'pencere' || m.tip === 'kapi') for (const [i, a, y] of [[0, m.x, m.y], [1, m.x + m.w, m.y], [2, m.x, m.y + m.h], [3, m.x + m.w, m.y + m.h]]) {
    const q = m.duvar === 'arka' ? [a, y, 0] : m.duvar === 'on' ? [a, y, d] : m.duvar === 'sol' ? [0, y, a] : m.duvar === 'sag' ? [w, y, a] : null;
    if (q) ek(`${m.id}.${i}`, `${m.tip === 'kapi' ? 'Kapı' : 'Pencere'} köşesi`, ...q);
  }
  return l;
}
export function bakisKamera(oda, oran, bakis) {
  const k = kameraBasla(oda, oran);
  if (bakis === 'sol') return { ...k, x: oda.w * 0.85, z: oda.d * 0.9, yaw: -0.6 };
  if (bakis === 'sag') return { ...k, x: oda.w * 0.15, z: oda.d * 0.9, yaw: 0.6 };
  return k;
}
// Siyah ve beyaz zeminde çizilen iki kareden saydam katman; isik: parlaklık, sicak: −1..1
export function katmanAyir(siyah, beyaz, isik = 1, sicak = 0) {
  const o = new Uint8ClampedArray(siyah.length), r = isik * (1 + 0.12 * sicak), g = isik, b = isik * (1 - 0.12 * sicak);
  for (let i = 0; i < o.length; i += 4) {
    const a = 255 - Math.max(0, Math.min(255, (beyaz[i] - siyah[i] + beyaz[i + 1] - siyah[i + 1] + beyaz[i + 2] - siyah[i + 2]) / 3));
    if (a < 2) continue;
    const k = 255 / a; o[i] = siyah[i] * k * r; o[i + 1] = siyah[i + 1] * k * g; o[i + 2] = siyah[i + 2] * k * b; o[i + 3] = a;
  }
  return o;
}

// sec: { fotoKucult, proje(), basla(), bitir(), kare(kamera, W, H, secenek) → { siyah, beyaz }, indir(veri), paylas(veri), kapak(veri), bildir }
export function odasindaBagla(pencere, secenek) {
  pen = pencere; sec = secenek; kur = pen.querySelector.bind(pen);
  pen.addEventListener('click', tik); pen.addEventListener('change', degis); pen.addEventListener('input', e => { if (e.target.type === 'range' && c) { c[e.target.dataset.om] = Number(e.target.value); geciktir(); } });
  pen.addEventListener('close', () => { clearTimeout(zaman); sec.bitir(); });
  const s = kur('#omSvg'); s.addEventListener('pointerdown', bas); s.addEventListener('pointermove', gez); s.addEventListener('pointerup', birak); s.addEventListener('pointercancel', () => { tut = null; });
}
export function odasindaAc() { sec.basla(); pen.showModal(); const p = sec.proje(); if (c && (c.id !== p.id || JSON.stringify(c.oda) !== JSON.stringify(p.oda))) c = null; ciz(); if (c) coz(); }

const uv = (x, y) => [(x - c.gw / 2) / c.gh, (c.gh / 2 - y) / c.gh], px = q => [q[0] * c.gh + c.gw / 2, c.gh / 2 - q[1] * c.gh];
function coz() {
  const N = odaNoktalari(sec.proje()).filter(n => c.igne[n.id]).map(n => ({ p: n.p, u: c.igne[n.id][0], v: c.igne[n.id][1] }));
  const bas_ = bakisKamera(c.oda, c.gw / c.gh, c.bakis); c.kam = N.length ? kameraBul(N, bas_) : { ...bas_, sapma: 0 };
  telCiz(); durum(); geciktir();
}
function durum() {
  const n = Object.keys(c.igne).length, e = kur('#omDurum');
  e.className = 'isUyari u-' + (n >= 4 && c.kam.sapma < 0.012 ? 'iyi' : 'bekliyor');
  e.textContent = n < 4 ? `${n} nokta yerinde. En az dört noktayı fotoğraftaki yerine sürükleyin.` : c.kam.sapma < 0.012 ? `${n} nokta yerinde, bakış oturdu.` : `Noktalar birbirini tutmuyor (en çok ${Math.round(c.kam.sapma * 100)}% kayık). Odanın ölçüsü ile fotoğraf aynı mı, noktalar doğru köşede mi, bakın.`;
}
function telCiz() {
  const E = kameraEksen(c.kam), { w, d, h } = c.oda, r = 9 / (kur('#omSvg').getScreenCTM()?.a || 1), kal = r / 4;
  const cizgi = (a, b) => { // odanın kenarı: kameranın arkasında kalan kısmı atılır
    const s = []; for (let i = 0; i <= 24; i++) { const q = izdusum(c.kam, a.map((v, j) => v + (b[j] - v) * i / 24), E); if (q && Math.abs(q[0]) < 6 && Math.abs(q[1]) < 6) s.push(px(q).join(',')); else if (s.length) break; }
    return s.length > 1 ? `<polyline points="${s.join(' ')}" fill="none" stroke="#ff7a1a" stroke-width="${kal}" stroke-dasharray="${r} ${r / 2}" pointer-events="none"/>` : '';
  };
  let s = '';
  for (const [x, z, x2, z2] of [[0, 0, w, 0], [0, 0, 0, d], [w, 0, w, d]]) for (const y of [0, h]) s += cizgi([x, y, z], [x2, y, z2]);
  for (const x of [0, w]) s += cizgi([x, 0, 0], [x, h, 0]);
  for (const n of odaNoktalari(sec.proje())) {
    const ig = c.igne[n.id], q = ig || izdusum(c.kam, n.p, E); if (!q) continue;
    const [x, y] = px(q); if (!ig && !n.id.startsWith('arka.') && (x < -c.gw * 0.02 || x > c.gw * 1.02 || y < -c.gh * 0.02 || y > c.gh * 1.02)) continue;
    const k = [Math.max(r, Math.min(c.gw - r, x)), Math.max(r, Math.min(c.gh - r, y))];
    s += `<circle cx="${k[0]}" cy="${k[1]}" r="${r * 1.9}" fill="transparent" data-om-nokta="${kac(n.id)}"><title>${kac(n.ad)}</title></circle><circle cx="${k[0]}" cy="${k[1]}" r="${r}" fill="${ig ? '#ff7a1a' : '#fff'}" fill-opacity="${ig ? .55 : .6}" stroke="${ig ? '#b34700' : '#3d4a57'}" stroke-width="${kal}" pointer-events="none"/><circle cx="${k[0]}" cy="${k[1]}" r="${kal * .7}" fill="#12202e" pointer-events="none"/>`;
  }
  kur('#omTel').innerHTML = c.telGizli ? '' : s;
}
const geciktir = () => { clearTimeout(zaman); zaman = setTimeout(() => goster(), 180); };
async function birlestir(W) {
  const w = Math.round(W), h = Math.round(W * c.gh / c.gw), k = sec.kare(c.kam, w, h, { duvar: c.duvar, zemin: c.zemin, golge: c.golge }); if (!k) return null;
  const t = document.createElement('canvas'); t.width = w; t.height = h; const g = t.getContext('2d'); g.drawImage(c.im, 0, 0, w, h);
  const a = document.createElement('canvas'); a.width = w; a.height = h; a.getContext('2d').putImageData(new ImageData(katmanAyir(k.siyah, k.beyaz, c.isik, c.sicak), w, h), 0, 0); g.drawImage(a, 0, 0);
  return t;
}
async function goster() {
  if (!c || !pen.open) return; const no = ++sira;
  try { const t = await birlestir(Math.min(1100, c.gw)); if (t && no === sira) kur('#omResim').setAttribute('href', t.toDataURL('image/jpeg', 0.88)); } catch (h) { console.error(h); }
}
function ciz() {
  kur('#omAlan').hidden = !c; kur('#omAyar').hidden = !c; for (const a of ['#omIndir', '#omPaylas', '#omKapak']) kur(a).disabled = !c; kur('#omPaylas').hidden = !navigator.canShare;
  kur('#omBas').innerHTML = `<p class="ipucu kisa">${c ? 'Turuncu çizgiler çizimdeki odadır. Yuvarlakları tutup fotoğrafta <b>aynı köşenin üstüne</b> sürükleyin; dört nokta yetince dolaplar yerine oturur. Zaten yerindeyse dokunmanız yeter; bir daha dokunursanız nokta bırakılır.' : 'Müşterinin mutfağının fotoğrafını seçin. En iyisi: telefonu yatay ve düz tutup, arka duvarın iki köşesi ve yer görünecek kadar geriden çekmek. Çizimdeki odanın ölçüsü gerçek odayla aynı olmalı.'}</p><p class="dugmeSira"><button type="button" class="${c ? '' : 'ana'}" data-om-dosya="1">${c ? 'Başka fotoğraf' : 'Fotoğraf seç'}</button>${c ? '<button type="button" data-om-sifirla="1">Noktaları baştan koy</button>' : ''}</p>`;
  if (!c) return;
  const on = (ad, yazi) => `<label class="onay duz"><input type="checkbox" data-om="${ad}"${c[ad] ? ' checked' : ''}> ${yazi}</label>`, kay = (ad, yazi, a, b) => `<label class="alan"><span>${yazi}</span><input type="range" min="${a}" max="${b}" step="0.02" value="${c[ad]}" data-om="${ad}"></label>`;
  kur('#omAyar').innerHTML = `<label class="alan"><span>Fotoğraf nereye bakıyor</span><select data-om="bakis">${Object.entries(BAKIS).map(([k, v]) => `<option value="${k}"${k === c.bakis ? ' selected' : ''}>${v}</option>`).join('')}</select></label>${kay('isik', 'Dolapların ışığı', 0.5, 1.5)}${kay('sicak', 'Soğuk – sıcak', -1, 1)}
    ${on('golge', 'Gölge düşür')}${on('duvar', 'Eski dolapları kapat: duvarları çizimdeki renge boya')}${on('zemin', 'Zemini de çizimdekiyle değiştir')}${on('telGizli', 'Yuvarlakları gizle')}`;
  kur('#omSvg').setAttribute('viewBox', `0 0 ${c.gw} ${c.gh}`); const im = kur('#omResim'); im.setAttribute('width', c.gw); im.setAttribute('height', c.gh); if (!im.getAttribute('href') || c.yeni) { im.setAttribute('href', c.im.src); c.yeni = false; }
}
const yer = e => { const m = kur('#omSvg').getScreenCTM(); return [(e.clientX - m.e) / m.a, (e.clientY - m.f) / m.d]; };
function bas(e) { const id = e.target.dataset?.omNokta; if (!id || e.button) return; e.preventDefault(); kur('#omSvg').setPointerCapture(e.pointerId); tut = { id, x: e.clientX, y: e.clientY, oynadi: false }; }
function gez(e) {
  if (!tut || (!tut.oynadi && Math.hypot(e.clientX - tut.x, e.clientY - tut.y) < 4)) return;
  tut.oynadi = true; const [x, y] = yer(e); c.igne[tut.id] = uv(Math.max(0, Math.min(c.gw, x)), Math.max(0, Math.min(c.gh, y))); coz();
}
function birak() { const t = tut; tut = null; if (!t) return; if (!t.oynadi) { if (c.igne[t.id]) delete c.igne[t.id]; else { const s = kur(`[data-om-nokta="${CSS.escape(t.id)}"]`); if (s) c.igne[t.id] = uv(Number(s.getAttribute('cx')), Number(s.getAttribute('cy'))); } } coz(); }
function degis(e) {
  if (e.target.id === 'omDosya') { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (!/^image\//.test(f.type)) { sec.bildir('Bu bir fotoğraf değil.'); return; } sec.fotoKucult(f, 2000, 0.86).then(v => { const i = new Image(); i.onload = () => { const p = sec.proje(); c = { id: p.id, oda: { ...p.oda }, im: i, gw: i.width, gh: i.height, igne: {}, bakis: 'on', isik: 1, sicak: 0, golge: true, duvar: false, zemin: false, telGizli: false, yeni: true }; ciz(); coz(); }; i.src = v; }, () => sec.bildir('Fotoğraf okunamadı.')); return; }
  const a = e.target.dataset.om; if (!a || !c || e.target.type === 'range') return;
  if (a === 'bakis') { c.bakis = e.target.value; c.igne = {}; coz(); return; }
  c[a] = e.target.checked; if (a === 'telGizli') telCiz(); else geciktir();
}
async function tik(e) {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.omDosya) kur('#omDosya').click();
  else if (b.dataset.omSifirla) { c.igne = {}; coz(); }
  else if (['omIndir', 'omPaylas', 'omKapak'].includes(b.id) && c) {
    clearTimeout(zaman); const t = await birlestir(c.gw); if (!t) return; const v = t.toDataURL('image/jpeg', 0.92);
    if (b.id === 'omIndir') sec.indir(v); else if (b.id === 'omPaylas') sec.paylas(v); else sec.kapak(v);
  }
}
