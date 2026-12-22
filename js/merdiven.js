// "Merdiven altı ve çatı eğimi" penceresi: eğimin iki ucundaki yükseklikten, eğimi izleyen yan yana dolaplar (boy_egik) kurar.
import { EGIK_EN_AZ } from './moduller.js';
import { duvarBoyu, cakisanlar } from './yerlesim.js';
import { birim, birimMetin, kutuDeger, kutudan } from './birim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SOLU = { arka: 'sol', sag: 'arka', on: 'sag', sol: 'on' }, SAGI = { arka: 'sag', sag: 'on', on: 'sol', sol: 'arka' }; // duvara karşıdan bakınca solda ve sağda kalan duvar
const TERS = new Set(['sol', 'on']); // bu duvarlarda konum, karşıdan bakışta sağdan başlar

// o: { duvar, taraf: 'sol' | 'sag' (alçak uç, duvara karşıdan bakınca), bas (sol köşeden), boy, alcak, yuksek (eğimin iki ucundaki yükseklik), pay, d, adet, raf, kapak }
// kur(): boş boy_egik modülü. Dönen: { moduller, uyari: [yazı], bosluk (alçak uçta dolapsız kalan boy), aci } ya da { hata }
export function merdivenAlti(o, oda, kur) {
  const L = duvarBoyu(o.duvar, oda), fark = o.yuksek - o.alcak, uyari = [];
  if (!(o.boy > 0) || !(o.alcak >= 0) || !(o.yuksek > 0)) return { hata: 'Eğimin boyunu ve iki ucundaki yüksekliği yazın.' };
  if (fark < 0) return { hata: 'Yüksek uç, alçak uçtan yüksek olmalı. Eğim ters yöndeyse “Alçak uç” seçimini değiştirin.' };
  if (o.yuksek > oda.h + 1) return { hata: `Yüksek uç tavandan yüksek olamaz (tavan ${birimMetin(oda.h)}).` };
  if (o.bas < 0 || o.bas + o.boy > L + 1) return { hata: `Bu duvar ${birimMetin(L)}; başlangıç ile boyun toplamı bunu geçiyor.` };
  if (o.yuksek - o.pay < EGIK_EN_AZ) return { hata: `Yüksek uçta bile dolap için yer yok; en az ${birimMetin(EGIK_EN_AZ + o.pay)} gerekir.` };
  const h = t => o.alcak + fark * t / o.boy - o.pay; // t: alçak uçtan uzaklık
  const t0 = h(0) >= EGIK_EN_AZ ? 0 : Math.ceil((EGIK_EN_AZ + o.pay - o.alcak) * o.boy / fark), net = o.boy - t0, adet = Math.max(1, Math.round(o.adet || Math.ceil(net / 600)));
  if (net / adet < 200) return { hata: `Dolap başına ${birimMetin(Math.max(0, Math.round(net / adet)))} düşüyor. Dolap sayısını azaltın ya da eğimin boyunu düzeltin.` };
  if (net / adet > 1200) return { hata: `Dolap başına ${birimMetin(Math.round(net / adet))} düşüyor. Dolap sayısını artırın.` };
  const aci = Math.atan(fark / o.boy) * 180 / Math.PI, moduller = [];
  for (let i = 0; i < adet; i++) {
    const a = t0 + Math.round(net * i / adet), b = t0 + Math.round(net * (i + 1) / adet), w = b - a, sol = o.bas + (o.taraf === 'sag' ? o.boy - b : a);
    moduller.push({ ...kur(), duvar: o.duvar, w, d: o.d, y: 0, h: Math.floor(h(b)), alcak: Math.floor(h(a)), korYon: o.taraf, raf: o.raf, kapak: o.kapak ? 1 : 0, x: Math.round(TERS.has(o.duvar) ? L - sol - w : sol) });
  }
  if (t0) uyari.push(`Alçak uçta ${birimMetin(t0)} boş kalır: orada yükseklik dolap için yetmiyor (en az ${birimMetin(EGIK_EN_AZ)}). Ön yüzünü dolgu parçasıyla kapatabilirsiniz.`);
  if (o.kapak && net / adet > 600) uyari.push(`Kapaklar ${birimMetin(Math.round(net / adet))} geniş olur; tek kapakta 600 mm’den dar tutmak menteşeyi yormaz. Dolap sayısını artırmayı düşünün.`);
  if (aci > 45) uyari.push('Eğim 45°’den dik: çoğu yatar daire testere bu açıyla kesemez.');
  return { moduller, uyari, bosluk: t0, aci };
}

// Odanın çatı eğimi seçilen duvar boyunca gidiyorsa pencerenin başlangıç değerleri; değilse null
export function catidan(duvar, p) {
  const e = p.ayar?.egim, L = duvarBoyu(duvar, p.oda);
  if (!e?.duvar || (e.duvar !== SOLU[duvar] && e.duvar !== SAGI[duvar])) return null;
  const boy = Math.min(e.mesafe, L), taraf = e.duvar === SOLU[duvar] ? 'sol' : 'sag';
  return { taraf, boy, bas: taraf === 'sol' ? 0 : L - boy, alcak: e.dusuk, yuksek: Math.round(e.dusuk + (p.oda.h - e.dusuk) * boy / Math.max(1, e.mesafe)) };
}

let pen, sec, c = null;
// sec: { proje(), duvar(), sablon(), ekle(moduller) }
export function merdivenBagla(pencere, secenek) {
  pen = pencere; sec = secenek;
  pen.addEventListener('input', e => { const a = e.target.dataset.mr; if (!a || e.target.tagName === 'SELECT') return; c[a] = a === 'adet' ? Math.round(+e.target.value || 0) : kutudan(e.target.value) || 0; sonucCiz(); });
  pen.addEventListener('change', e => { const a = e.target.dataset.mr; if (!a || e.target.tagName !== 'SELECT') return; c[a] = ['raf', 'kapak'].includes(a) ? +e.target.value : e.target.value; if (a === 'duvar') { baslangic(); ciz(); } else sonucCiz(); });
  pen.querySelector('#mrKur').onclick = () => { const s = hesap(); if (s.hata || s.cakisan) return; pen.close(); sec.ekle(s.moduller); };
}
export function merdivenAc() {
  const d = sec.duvar();
  c = { duvar: d === 'ada' ? 'arka' : d, taraf: 'sol', bas: 0, boy: 2400, alcak: 400, yuksek: 2000, pay: 15, d: 580, adet: 4, raf: 2, kapak: 1 };
  baslangic(); ciz(); pen.showModal();
}
function baslangic() {
  const p = sec.proje(), ct = catidan(c.duvar, p), L = duvarBoyu(c.duvar, p.oda);
  if (ct) Object.assign(c, ct); else { c.boy = Math.min(c.boy, L); c.bas = Math.min(c.bas, L - c.boy); c.yuksek = Math.min(c.yuksek, p.oda.h); }
  c.catida = !!ct;
}
function hesap() {
  const p = sec.proje(), s = merdivenAlti(c, p.oda, sec.sablon);
  if (!s.hata) s.cakisan = s.moduller.some(m => cakisanlar(m, p.moduller, p.oda, true).length);
  return s;
}
const olcu = (ad, yazi) => `<label class="alan"><span>${yazi} (${birim()})</span><input type="number" inputmode="decimal" step="any" min="0" data-mr="${ad}" value="${kutuDeger(c[ad])}"></label>`;
const secim = (ad, yazi, l) => `<label class="alan"><span>${yazi}</span><select data-mr="${ad}">${Object.entries(l).map(([k, v]) => `<option value="${k}"${String(k) === String(c[ad]) ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;
function ciz() {
  pen.querySelector('#mrYazi').innerHTML = (c.catida ? '<p class="ipucu kisa">Ölçüler odanın çatı eğiminden alındı; gerekiyorsa düzeltin.</p>' : '') + `<div class="form ikili">${secim('duvar', 'Duvar', { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar' })}${secim('taraf', 'Alçak uç (karşıdan bakınca)', { sol: 'Solda', sag: 'Sağda' })}
    ${olcu('bas', 'Sol köşeden uzaklık')}${olcu('boy', 'Eğimin yerdeki boyu')}${olcu('alcak', 'Alçak uçta yükseklik')}${olcu('yuksek', 'Yüksek uçta yükseklik')}
    <label class="alan"><span>Dolap sayısı</span><input type="number" inputmode="numeric" min="1" max="12" data-mr="adet" value="${c.adet}"></label>${olcu('d', 'Derinlik')}
    ${olcu('pay', 'Üstte montaj payı')}${secim('kapak', 'Ön yüz', { 1: 'Kapaklı', 0: 'Açık' })}${secim('raf', 'Raf (her dolapta)', { 0: 'Yok', 1: '1', 2: '2', 3: '3', 4: '4' })}</div>`;
  sonucCiz();
}
function sonucCiz() {
  const s = hesap(), k = pen.querySelector('#mrSonuc');
  pen.querySelector('#mrKur').disabled = !!(s.hata || s.cakisan);
  if (s.hata) { k.innerHTML = `<p class="isUyari u-gecikti">${kac(s.hata)}</p>`; return; }
  const W = c.boy, H = c.yuksek, f = Math.max(W, H) / 26, sag = c.taraf === 'sag', X = t => sag ? W - t : t; let t = s.bosluk;
  const kutular = s.moduller.map(m => { const a = t, b = t += m.w; return `<polygon points="${X(a)},${H} ${X(b)},${H} ${X(b)},${H - m.h} ${X(a)},${H - m.alcak}" class="mrDolap"/><text x="${X((a + b) / 2)}" y="${H - m.alcak / 2 + f * 0.35}" font-size="${f}" text-anchor="middle">${kutuDeger(m.w)}</text>`; }).join('');
  k.innerHTML = `<svg class="mrSvg" viewBox="${-f} ${-f} ${W + 2 * f} ${H + 2 * f}" role="img" aria-label="Dolapların önden görünüşü">${kutular}<path d="M${X(0)} ${H - c.alcak}L${X(W)} ${H - c.yuksek}" class="mrEgim"/><path d="M0 ${H}H${W}" class="mrYer"/></svg>
    <p><b>${s.moduller.length} dolap</b>, eğim ${String(Math.round(s.aci * 10) / 10).replace('.', ',')}°. Yükseklikler ${birimMetin(s.moduller[0].alcak)} – ${birimMetin(s.moduller.at(-1).h)}.</p>
    ${s.cakisan ? '<p class="isUyari u-gecikti">Bu yerde başka bir dolap, kapı ya da pencere var. Başlangıcı ya da duvarı değiştirin.</p>' : ''}${s.uyari.map(u => `<p class="isUyari u-bekliyor">${kac(u)}</p>`).join('')}`;
}
