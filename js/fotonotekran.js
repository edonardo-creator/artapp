// Fotoğrafın üstüne yazma penceresi: araç seç, parmakla çiz, ölçüyü yaz. Hesap ve çizim fotonot.js'tedir.
import { fotoSvg, isaretSvg, isaretBul, tasi, olcuYaz, cizimTemiz, FN_ARAC, FN_RENK, FN_YER, CIZGI_SINIR } from './fotonot.js';
import { birim, kutudan, kutuDeger } from './birim.js';

let pen, q, f = null, bitince = null, sil_ = null, arac = 'olcu', renk = 'kirmizi', sec = -1, geri = [], bas = null, taslak = null, basta = '';
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function fotoNotBagla(pencere) {
  pen = pencere; q = pen.querySelector.bind(pen);
  pen.addEventListener('click', tik);
  pen.addEventListener('input', e => { if (e.target.id === 'fnYazi' && f?.ciz[sec]) { f.ciz[sec] = cizimTemiz(olcuYaz(f.ciz[sec], e.target.value, kutudan)); resim(); } if (e.target.id === 'fnAd') f.ad = e.target.value; });
  pen.addEventListener('change', e => { if (e.target.id === 'fnYer') f.yer = e.target.value; });
  pen.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'fnYazi') { e.preventDefault(); sec = -1; ciz(); } else if ((e.key === 'Delete') && e.target.tagName !== 'INPUT' && sec >= 0) isaretSil(); });
  pen.addEventListener('cancel', e => { if (degisti() && !confirm('Yazdıklarınız kaydedilmeden kapatılsın mı?')) e.preventDefault(); });
  pen.addEventListener('close', () => { f = null; q('#fnAlan').innerHTML = ''; });
  const a = q('#fnAlan');
  a.addEventListener('pointerdown', basla); a.addEventListener('pointermove', gez); a.addEventListener('pointerup', birak); a.addEventListener('pointercancel', () => { bas = taslak = null; ciz(); });
}
// foto: temiz kayıt; kaydet(foto): "Kaydet" denince; sil(): fotoğraf silinince
export function fotoNotAc(foto, { kaydet, sil }) {
  f = JSON.parse(JSON.stringify(foto)); bitince = kaydet; sil_ = sil; sec = -1; geri = []; basta = JSON.stringify([f.ciz, f.ad, f.yer]);
  q('#fnYer').innerHTML = Object.entries(FN_YER).map(([k, v]) => `<option value="${k}"${k === f.yer ? ' selected' : ''}>${v}</option>`).join(''); q('#fnAd').value = f.ad || '';
  ciz(); pen.showModal();
}
const degisti = () => f && JSON.stringify([f.ciz, f.ad, f.yer]) !== basta;
const kopya = () => { geri.push(JSON.stringify(f.ciz)); if (geri.length > 60) geri.shift(); };
function isaretSil() { kopya(); f.ciz.splice(sec, 1); sec = -1; ciz(); }

function resim() { q('#fnAlan').innerHTML = fotoSvg(f, { secili: sec, ek: taslak ? isaretSvg(taslak, 'yeni') : '' }); }
function ciz(odak) {
  if (!f) return;
  q('#fnAraclar').innerHTML = Object.entries(FN_ARAC).map(([k, v]) => `<button type="button" data-fn-arac="${k}" aria-pressed="${k === arac}">${v}</button>`).join('');
  q('#fnRenkler').innerHTML = Object.entries(FN_RENK).map(([k, [ad, r]]) => `<button type="button" class="fnRenk" data-fn-renk="${k}" aria-label="${ad}" title="${ad}" aria-pressed="${k === renk}"><span style="background:${r}"></span></button>`).join('');
  const s = f.ciz[sec];
  q('#fnYaziSatir').innerHTML = s && s.t !== 'kalem' ? `<label class="alan"><span>${s.t === 'olcu' ? 'Ölçü' : 'Yazı'}</span><input id="fnYazi" ${s.t === 'olcu' ? 'inputmode="decimal"' : 'maxlength="120"'} autocomplete="off" value="${kac(s.mm ? String(kutuDeger(s.mm)).replace('.', ',') : s.yazi || '')}" placeholder="${s.t === 'olcu' ? 'ör. ' + kutuDeger(1250) : s.t === 'not' ? 'ör. Priz sökülecek' : 'isteğe bağlı'}"><em>${s.t === 'olcu' ? birim() : ''}</em></label><button type="button" data-fn-is="sil">Bunu sil</button>`
    : s ? '<span class="ipucu kisa">Çizgi seçildi.</span><button type="button" data-fn-is="sil">Bunu sil</button>'
    : `<span class="ipucu kisa">${{ olcu: 'Ölçünün bir ucundan öbür ucuna parmağınızı sürükleyin, sonra sayıyı yazın.', ok: 'Göstermek istediğiniz yere doğru sürükleyin.', not: 'Notun duracağı yere dokunun.', kutu: 'Köşeden köşeye sürükleyin.', kalem: 'Parmağınızla serbestçe çizin.' }[arac]} Yazılmış bir işarete dokununca düzeltilir.</span>`;
  q('#fnGeri').disabled = !geri.length;
  resim();
  if (odak) q('#fnYazi')?.focus();
}
const yer = e => { const r = q('#fnAlan svg').getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 1000, (e.clientY - r.top) / r.width * 1000]; };
function basla(e) {
  if (e.button || !f || bas) return;
  e.preventDefault(); const p = yer(e), uc = e.target.dataset?.fnUc;
  try { q('#fnAlan').setPointerCapture(e.pointerId); } catch { /* işaretçi bırakılmış olabilir */ }
  bas = { id: e.pointerId, p, uc, x: e.clientX, y: e.clientY, once: JSON.stringify(f.ciz), i: uc ? sec : isaretBul(f, p) };
}
function gez(e) {
  if (!bas || e.pointerId !== bas.id) return;
  const p = yer(e);
  if (!bas.oynadi && Math.hypot(e.clientX - bas.x, e.clientY - bas.y) < 6) return;
  bas.oynadi = true;
  if (bas.uc) { f.ciz[sec] = cizimTemiz({ ...f.ciz[sec], [bas.uc]: p }); resim(); return; }
  if (bas.i >= 0 && bas.i === sec) { f.ciz[sec] = tasi(JSON.parse(bas.once)[sec], p[0] - bas.p[0], p[1] - bas.p[1]); resim(); return; } // seçili işaret gövdesinden taşınır
  if (arac === 'kalem') { const n = taslak?.n || [...bas.p]; if (n.length < 600 && Math.hypot(p[0] - n[n.length - 2], p[1] - n[n.length - 1]) > 5) n.push(...p); taslak = { t: 'kalem', r: renk, n }; } else if (arac !== 'not') taslak = { t: arac, r: renk, a: bas.p, b: p };
  resim();
}
function birak(e) {
  if (!bas || e.pointerId !== bas.id) return;
  const b = bas, t = taslak; bas = taslak = null;
  if (b.uc || (b.oynadi && b.i >= 0 && b.i === sec)) { geri.push(b.once); ciz(); return; }
  if (!b.oynadi && b.i >= 0) { sec = b.i; ciz(true); return; }
  if (f.ciz.length >= CIZGI_SINIR) { sec = -1; ciz(); return; }
  const y = arac === 'not' ? cizimTemiz({ t: 'not', r: renk, a: yer(e) }) : t ? cizimTemiz(t) : null;
  if (!y || (y.b && Math.hypot(y.b[0] - y.a[0], y.b[1] - y.a[1]) < 25)) { sec = -1; ciz(); return; }
  kopya(); f.ciz.push(y); sec = y.t === 'kalem' ? -1 : f.ciz.length - 1; ciz(y.t === 'olcu' || y.t === 'not');
}
function tik(e) {
  const b = e.target.closest('button'); if (!b || !f) return;
  if (b.dataset.fnArac) { arac = b.dataset.fnArac; sec = -1; ciz(); }
  else if (b.dataset.fnRenk) { renk = b.dataset.fnRenk; if (f.ciz[sec]) { kopya(); f.ciz[sec].r = renk; } ciz(); }
  else if (b.dataset.fnIs === 'sil' && sec >= 0) isaretSil();
  else if (b.id === 'fnGeri' && geri.length) { f.ciz = JSON.parse(geri.pop()); sec = -1; ciz(); }
  else if (b.id === 'fnSil') { if (confirm('Bu fotoğraf ve üstüne yazılanlar silinsin mi?')) { const s = sil_; pen.close(); s?.(); } }
  else if (b.id === 'fnKapat') { if (!degisti() || confirm('Yazdıklarınız kaydedilmeden kapatılsın mı?')) pen.close(); }
  else if (b.id === 'fnKaydet') { const s = f, k = bitince; s.ciz = s.ciz.filter(c => c.t !== 'not' || c.yazi); pen.close(); k?.(s); }
}
