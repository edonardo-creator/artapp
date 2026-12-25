// Dövizle alınan malzeme: fiyatı dolar ya da euro olan kalemler. Kuru yazınca maliyetteki TL fiyatları kendiliğinden yenilenir.
// Kayıt ortak tedarik ayarındadır: doviz = { kur: { USD, EUR }, tarih, liste: { kalem anahtarı: { p, f, ad, birim } } }. Kur internetten çekilmez, elle yazılır.
export const PARA = { USD: ['Dolar', '$'], EUR: ['Euro', '€'] };
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), poz = (v, cok) => { const n = Number(v); return Number.isFinite(n) && n > 0 ? Math.min(cok, Math.round(n * 1e4) / 1e4) : 0; };
export function dovizAyari(a) {
  const liste = {};
  for (const [k, v] of Object.entries(a?.liste && typeof a.liste === 'object' ? a.liste : {}).slice(0, 400)) if (v && Object.hasOwn(PARA, v.p) && k !== '__proto__') liste[k.slice(0, 120)] = { p: v.p, f: poz(v.f, 1e6), ad: String(v.ad || '').slice(0, 120), birim: String(v.birim || '').slice(0, 12) };
  return { kur: { USD: poz(a?.kur?.USD, 1e5), EUR: poz(a?.kur?.EUR, 1e5) }, tarih: /^\d{4}-\d\d-\d\d$/.test(a?.tarih || '') ? a.tarih : '', liste };
}
export const dovizTl = (v, D) => v && v.f > 0 && D.kur[v.p] > 0 ? Math.round(v.f * D.kur[v.p] * 100) / 100 : 0;
// Fiyat listesinin üstüne döviz kalemlerinin bugünkü TL karşılığını yazar (kuru ya da fiyatı olmayan kalem eski TL fiyatında kalır)
export function dovizUygula(fiyat, a) {
  if (!a?.liste) return fiyat;
  const D = dovizAyari(a), f = { ...fiyat };
  for (const [k, v] of Object.entries(D.liste)) { const t = dovizTl(v, D); if (t) f[k] = t; }
  return f;
}
export const kurGunu = (D, bugun) => D.tarih ? Math.round((Date.parse(bugun) - Date.parse(D.tarih)) / 864e5) : -1;

// kalemler: [{ anahtar, ad, birim, fiyat (TL) }]; etki: [{ ad, eski, yeni }] (kur değişince teklif aşamasındaki işler)
export function dovizSayfa(ayar, kalemler, bugun, etki = null) {
  const D = dovizAyari(ayar), var_ = new Set(kalemler.map(k => k.anahtar)), L = [...kalemler, ...Object.entries(D.liste).filter(([k]) => !var_.has(k)).map(([k, v]) => ({ anahtar: k, ad: v.ad || k, birim: v.birim, fiyat: 0 }))], gun = kurGunu(D, bugun), n = Object.keys(D.liste).length;
  const y = v => v.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }), satir = k => { const v = D.liste[k.anahtar], t = v ? dovizTl(v, D) || k.fiyat : k.fiyat;
    return `<tr${v ? ' class="dvVar"' : ''}><td>${kac(k.ad)}</td><td>${kac(k.birim)}</td><td><select data-dv-p="${kac(k.anahtar)}" aria-label="${kac(k.ad)} para birimi"><option value="">TL</option>${Object.entries(PARA).map(([p, [ad]]) => `<option value="${p}"${v?.p === p ? ' selected' : ''}>${ad}</option>`).join('')}</select></td><td>${v ? `<input class="fiyatGiris" type="number" inputmode="decimal" min="0" step="any" data-dv-f="${kac(k.anahtar)}" value="${v.f || ''}" placeholder="0" aria-label="${kac(k.ad)} döviz fiyatı"> ${PARA[v.p][1]}` : '—'}</td><td>${t ? '₺' + y(t) : '—'}</td></tr>`; };
  return `<div class="sayfa pgSayfa dvSayfa"><header><h1>Dövizle alınan malzeme</h1><span>${n ? `${n} kalem dövizle` : ''}</span></header>
  <p class="aciklama">Dolar ya da euroyla aldığınız kalemin para birimini seçip fiyatını yazın. Kuru değiştirdiğinizde maliyet, sipariş ve maliyete göre hazırlanan teklifler kendiliğinden yenilenir.</p>
  <div class="kagitAyar ekranda">${Object.entries(PARA).map(([p, [ad]]) => `<label class="alan"><span>1 ${ad} kaç TL</span><input type="number" inputmode="decimal" min="0" step="any" data-dv="${p}" value="${D.kur[p] || ''}" placeholder="kuru yazın"></label>`).join('')}</div>
  ${n && !Object.values(D.liste).every(v => D.kur[v.p] > 0) ? '<p class="pgSonuc kotu">Kuru yazılmayan kalemler eski TL fiyatıyla hesaplanıyor.</p>' : ''}${gun > 7 ? `<p class="pgSonuc kotu">Kur ${gun} gün önce yazıldı. Teklif vermeden önce yenileyin.</p>` : gun >= 0 ? `<p class="pgSonuc iyi">Kur ${gun ? `${gun} gün önce` : 'bugün'} yazıldı.</p>` : ''}
  ${etki?.length ? `<h2>Kur değişince teklifler</h2><ul class="tgListe">${etki.slice(0, 12).map(e => `<li>${kac(e.ad)}: ₺${y(e.eski)} → <b>₺${y(e.yeni)}</b></li>`).join('')}</ul>` : ''}
  ${L.length ? `<div class="tabloKap"><table class="pgTablo dvTablo"><thead><tr><th>Kalem</th><th>Birim</th><th>Para</th><th>Döviz fiyatı</th><th>TL karşılığı</th></tr></thead><tbody>${[...L].sort((a, b) => !!D.liste[b.anahtar] - !!D.liste[a.anahtar]).map(satir).join('')}</tbody></table></div>` : '<p class="aciklama">Listede kalem yok: önce bir iş açın, malzemeleri burada çıkar.</p>'}
  <p class="aciklama">Kur kendiliğinden güncellenmez; bankanızın ya da tedarikçinizin kurunu yazın. Metre fiyatıyla verdiğiniz teklifler satış fiyatınıza göredir, kurdan etkilenmez.</p></div>`;
}
