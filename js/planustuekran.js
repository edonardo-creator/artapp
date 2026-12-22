// "Planın üstünden çiz" penceresi: resim, ölçek, duvar köşeleri, kapı pencere ve özet adımları. Hesap planustu.js'tedir.
import { plandanOda } from './planustu.js';
import { OLCU_TURLERI, planSvg } from './yerindeolcu.js';
import { birim, birimMetin, kutuDeger, kutudan, olcB } from './birim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ADIM = ['Resim', 'Ölçek', 'Duvarlar', 'Kapı, pencere', 'Özet'], RENK = { pencere: '#1768c4', kapi: '#a35a00', kolon: '#667085', kiris: '#667085', su_giris: '#2e90fa', gider: '#475467', dogalgaz: '#c2410c', priz: '#0e9f6e' };
const YONLER = ['resimde üstteki duvar', 'resimde soldaki duvar', 'resimde alttaki duvar', 'resimde sağdaki duvar'];
const bos = () => ({ resim: '', gw: 0, gh: 0, olcek: { a: null, b: null, mm: 0 }, kose: [], yon: 0, w: 0, d: 0, h: 2700, oge: [], tur: 'kapi', yarim: null, adim: 0 });
let c = bos(), pen, sec, kur, yakin = 1, tut = null;

// sec: { fotoKucult, kur({ oda, taslak, girinti, yeniOda }), bildir, projeAdi() }
export function planUstuBagla(pencere, secenek) {
  pen = pencere; sec = secenek; kur = pen.querySelector.bind(pen);
  pen.addEventListener('click', tik); pen.addEventListener('change', degis);
  const alan = kur('#puAlan');
  alan.addEventListener('pointerdown', bas); alan.addEventListener('pointermove', gez); alan.addEventListener('pointerup', birak); alan.addEventListener('pointercancel', () => { tut = null; });
}
export function planUstuAc() { ciz(); pen.showModal(); if (c.resim) requestAnimationFrame(sigdir); }

const sonuc = () => plandanOda({ ...c, olcek: c.olcek.a && c.olcek.b ? c.olcek : null, w: c.w || 0, d: c.d || 0 });
const engel = () => c.adim === 0 ? (c.resim ? '' : 'Önce planın resmini seçin.') : c.adim === 1 ? (c.olcek.a && c.olcek.b && c.olcek.mm > 0 ? '' : 'İki noktaya dokunun ve aradaki ölçüyü yazın.') : c.adim >= 2 ? sonuc().hata || '' : '';
const kutu = (ad, yazi, mm, ek = '') => `<label class="alan"><span>${yazi}</span><input type="number" inputmode="decimal" step="any" min="0" data-pu="${ad}" value="${mm ? kutuDeger(mm) : ''}" ${ek}><em>${birim()}</em></label>`;

function ciz() {
  kur('#puAdimlar').innerHTML = ADIM.map((a, i) => `<li class="${i === c.adim ? 'simdi' : i < c.adim ? 'gecti' : ''}"><button type="button" data-pu-git="${i}">${a}</button></li>`).join('');
  const s = c.adim >= 2 ? sonuc() : null; let h = '';
  if (c.adim === 0) h = `<p class="ipucu kisa">Mimarın planının ya da kağıda çizilmiş krokinin fotoğrafını seçin. Kağıdı düz bir yere koyup <b>tam üstten</b> çekin. Plan PDF ise ekran görüntüsünü alıp onu seçin.</p>
    <p class="dugmeSira"><button type="button" class="ana" data-pu-dosya="1">${c.resim ? 'Başka resim seç' : 'Resim seç'}</button>${c.resim ? '<button type="button" data-pu-sifirla="1">Baştan başla</button>' : ''}</p>`;
  else if (c.adim === 1) h = `<p class="ipucu kisa">Planda ölçüsü yazan bir duvarın <b>iki ucuna</b> dokunun, sonra o ölçüyü yazın. Uzun bir ölçü seçerseniz sonuç daha doğru olur. Noktaları sürükleyerek düzeltebilirsiniz.</p>
    <div class="form ikili">${kutu('mm', 'Bu iki nokta arası', c.olcek.mm, 'placeholder="ör. 4200"')}</div>`;
  else if (c.adim === 2) h = `<p class="ipucu kisa">Odanın <b>iç köşelerine sırayla</b> dokunun; duvar boyunca dönerek gidin. L biçimli odada altı köşe olur. Köşeler sürüklenir.</p>
    <p class="dugmeSira"><button type="button" data-pu-gerial="kose" ${c.kose.length ? '' : 'disabled'}>Son köşeyi sil</button></p>
    ${s.hata ? (c.kose.length ? `<p class="isUyari u-bekliyor">${kac(s.hata)}</p>` : '') : `<p><b>Oda ${olcB(s.w)} × ${olcB(s.d)}</b>${s.girinti.length ? ', girintili' : ''}</p>`}`;
  else if (c.adim === 3) h = `<p class="ipucu kisa">Türü seçin; kapı ve pencerede <b>iki ucuna</b>, kolonda karşılıklı iki köşesine, su, gider, doğalgaz ve prizde yerine dokunun. Yoksa “İleri”ye geçin.</p>
    <div class="yoEkle">${Object.entries(OLCU_TURLERI).filter(([k]) => k !== 'kiris').map(([k, v]) => `<button type="button" data-pu-tur="${k}" aria-pressed="${k === c.tur}" class="${k === c.tur ? 'ana' : ''}">${v.ad}</button>`).join('')}</div>
    <p class="dugmeSira"><button type="button" data-pu-gerial="oge" ${c.oge.length || c.yarim ? '' : 'disabled'}>Son işareti sil</button> <small>${c.yarim ? 'Şimdi öbür ucuna dokunun.' : c.oge.length ? c.oge.length + ' işaret' : ''}</small></p>`;
  else {
    const t = s.hata ? null : { oda: { arka: s.w, sol: s.d, h: c.h }, ogeler: s.ogeler, girinti: s.girinti };
    h = s.hata ? `<p class="isUyari u-gecikti">${kac(s.hata)}</p>` : `<div class="form ikili">${kutu('w', 'Arka duvar', s.w)}${kutu('d', 'Yan duvar', s.d)}${kutu('h', 'Tavan yüksekliği', c.h)}<label class="alan"><span>Arka duvar</span><select data-pu="yon">${YONLER.map((y, i) => `<option value="${i}"${i === c.yon ? ' selected' : ''}>${y}</option>`).join('')}</select></label></div>
      <p class="ipucu kisa">Dolapların çoğunun geleceği duvarı arka duvar seçin. Ölçüyü buradan düzeltebilirsiniz; kapı ve pencereler de ona göre yer değiştirir. Planda yazmayan pencere yüksekliklerini çizimde ayarlayın.</p>
      ${s.uyari.map(u => `<p class="isUyari u-bekliyor">${kac(u)}</p>`).join('')}
      <div class="puOzet">${planSvg(t)}</div>
      ${s.girinti.length ? `<p>Oda girintisi: ${s.girinti.map(g => `${olcB(g.w)} × ${olcB(g.d)}`).join(', ')}</p>` : ''}
      <label class="onay duz"><input type="checkbox" data-pu-sec="oda"> Açık projeye yeni oda olarak ekle (“${kac(sec.projeAdi())}”)</label>
      <p class="isUyari u-bekliyor">Üretimden önce odayı yerinde ölçün: plandaki ölçü ile sıvalı duvar arasında fark olur.</p>`;
  }
  kur('#puYazi').innerHTML = birimMetin(h);
  const resimli = c.resim && c.adim < 4; kur('#puAlan').hidden = !resimli; kur('#puYakin').hidden = !resimli;
  if (resimli) resimCiz();
  kur('#puGeri').disabled = c.adim === 0; kur('#puIleri').textContent = c.adim === 4 ? 'Odayı oluştur' : 'İleri ›'; kur('#puIleri').disabled = !!engel();
}
const katman = () => {
  const r = 9 / yakin * c.gw / 900 * (window.innerWidth < 600 ? 1.9 : 1), kal = r / 3.2, nok = (p, ad, renk, yazi) => `<circle cx="${p[0]}" cy="${p[1]}" r="${r}" fill="${renk}" fill-opacity=".35" stroke="${renk}" stroke-width="${kal}" data-pu-nokta="${ad}"/><circle cx="${p[0]}" cy="${p[1]}" r="${kal / 1.5}" fill="${renk}" pointer-events="none"/>${yazi ? `<text x="${p[0] + r * 1.3}" y="${p[1] - r}" font-size="${r * 2}" fill="${renk}" stroke="#fff" stroke-width="${kal}" paint-order="stroke" font-weight="700" pointer-events="none">${yazi}</text>` : ''}`;
  const cz = (a, b, renk) => `<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${renk}" stroke-width="${kal * 1.3}" pointer-events="none"/>`;
  let s = '';
  if (c.adim >= 2 && c.kose.length > 1) s += `<polygon points="${c.kose.map(p => p.join(',')).join(' ')}" fill="#1768c4" fill-opacity=".1" stroke="#1768c4" stroke-width="${kal * 1.2}" pointer-events="none"/>`;
  if (c.adim === 1) { const { a, b } = c.olcek; if (a && b) s += cz(a, b, '#c2410c'); if (a) s += nok(a, 'olcek.a', '#c2410c'); if (b) s += nok(b, 'olcek.b', '#c2410c'); }
  if (c.adim === 2) c.kose.forEach((p, i) => { s += nok(p, 'kose.' + i, '#1768c4', i + 1); });
  if (c.adim === 3) { c.oge.forEach((o, i) => { const k = RENK[o.tur]; if (o.b) s += cz(o.a, o.b, k) + nok(o.b, `oge.${i}.b`, k); s += nok(o.a, `oge.${i}.a`, k, OLCU_TURLERI[o.tur].ad); }); if (c.yarim) s += nok(c.yarim, 'yarim', RENK[c.tur]); }
  return s;
};
function resimCiz() {
  const svg = kur('#puSvg'); svg.setAttribute('viewBox', `0 0 ${c.gw} ${c.gh}`);
  const im = kur('#puResim'); if (im.getAttribute('href') !== c.resim) im.setAttribute('href', c.resim); im.setAttribute('width', c.gw); im.setAttribute('height', c.gh);
  kur('#puKatman').innerHTML = katman();
}
function sigdir() { yakin = 1; boyut(); }
function boyut(orta) { const a = kur('#puAlan'), svg = kur('#puSvg'), en = Math.min(a.clientWidth, a.clientHeight * c.gw / c.gh) || 300, o = orta || [(a.scrollLeft + a.clientWidth / 2) / (svg.clientWidth || 1), (a.scrollTop + a.clientHeight / 2) / (svg.clientHeight || 1)]; svg.style.width = en * yakin + 'px'; svg.style.height = en * yakin * c.gh / c.gw + 'px'; a.scrollLeft = o[0] * svg.clientWidth - a.clientWidth / 2; a.scrollTop = o[1] * svg.clientHeight - a.clientHeight / 2; resimCiz(); }
const yer = e => { const r = kur('#puSvg').getBoundingClientRect(); return [Math.max(0, Math.min(c.gw, (e.clientX - r.left) / r.width * c.gw)), Math.max(0, Math.min(c.gh, (e.clientY - r.top) / r.height * c.gh))]; };
function bas(e) {
  if (e.button) return;
  const ad = e.target.dataset?.puNokta; tut = { ad, x: e.clientX, y: e.clientY, oynadi: false };
  if (ad) { e.preventDefault(); kur('#puAlan').setPointerCapture(e.pointerId); }
}
function noktaKoy(ad, p) { const [a, b, d] = ad.split('.'); if (a === 'olcek') c.olcek[b] = p; else if (a === 'kose') c.kose[b] = p; else if (a === 'oge') c.oge[b][d] = p; else c.yarim = p; }
function gez(e) {
  if (!tut) return;
  if (!tut.oynadi && Math.hypot(e.clientX - tut.x, e.clientY - tut.y) < 5) return;
  tut.oynadi = true; if (tut.ad) { noktaKoy(tut.ad, yer(e)); c.w = c.d = 0; kur('#puKatman').innerHTML = katman(); }
}
function birak(e) {
  const t = tut; tut = null; if (!t) return;
  if (t.ad || t.oynadi) { if (t.ad) ciz(); return; } // boş yerde sürükleme resmi kaydırır
  const p = yer(e);
  if (c.adim === 1) { if (!c.olcek.a || c.olcek.b) { c.olcek.a = p; c.olcek.b = null; } else c.olcek.b = p; }
  else if (c.adim === 2) { if (c.kose.length < 12) c.kose.push(p); }
  else if (c.adim === 3) { if (c.oge.length >= 40) return; if (OLCU_TURLERI[c.tur].orta) c.oge.push({ tur: c.tur, a: p }); else if (c.yarim) { c.oge.push({ tur: c.tur, a: c.yarim, b: p }); c.yarim = null; } else c.yarim = p; }
  else return;
  c.w = c.d = 0; ciz(); if (c.adim === 1 && c.olcek.b && !c.olcek.mm) kur('[data-pu="mm"]')?.focus();
}
function degis(e) {
  const a = e.target.dataset.pu; if (e.target.id === 'puDosya') { dosya(e.target); return; }
  if (!a) return;
  if (a === 'yon') { c.yon = Number(e.target.value) || 0; c.w = c.d = 0; }
  else { const v = Math.round(kutudan(e.target.value)) || 0; if (a === 'mm') { c.olcek.mm = v; c.w = c.d = 0; } else if (a === 'h') c.h = Math.max(2000, Math.min(6000, v || 2700)); else c[a] = v; }
  ciz();
}
function dosya(el) {
  const f = el.files[0]; el.value = ''; if (!f) return;
  if (!/^image\//.test(f.type)) { sec.bildir('Bu bir resim değil. PDF planın ekran görüntüsünü alıp onu seçin.'); return; }
  sec.fotoKucult(f, 2200, 0.8).then(v => { const i = new Image(); i.onload = () => { c = { ...bos(), h: c.h, resim: v, gw: i.width, gh: i.height, adim: 1 }; ciz(); sigdir(); }; i.src = v; }, () => sec.bildir('Resim okunamadı.'));
}
function tik(e) {
  const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
  if (d.puDosya) kur('#puDosya').click();
  else if (d.puSifirla) { c = bos(); ciz(); }
  else if (d.puGit) { const i = Number(d.puGit), eski = c.adim; while (c.adim < i && !engel()) c.adim++; if (i < c.adim) c.adim = i; if (c.adim !== eski) ciz(); if (c.adim < i) sec.bildir(engel()); }
  else if (d.puTur) { c.tur = d.puTur; c.yarim = null; ciz(); }
  else if (d.puGerial) { if (d.puGerial === 'kose') c.kose.pop(); else if (c.yarim) c.yarim = null; else c.oge.pop(); c.w = c.d = 0; ciz(); }
  else if (d.puYakin) { yakin = Math.max(1, Math.min(8, yakin * (d.puYakin === '+' ? 1.5 : 1 / 1.5))); boyut(); }
  else if (b.id === 'puGeri') { c.adim--; ciz(); }
  else if (b.id === 'puIleri') {
    if (engel()) return;
    if (c.adim < 4) { c.adim++; ciz(); return; }
    const s = sonuc(); sec.kur({ taslak: { oda: { arka: s.w, sol: s.d, h: c.h }, ogeler: s.ogeler }, girinti: s.girinti, yeniOda: !!kur('[data-pu-sec="oda"]')?.checked }); c = bos(); pen.close();
  }
}
