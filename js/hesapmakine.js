// Usta hesap makinesi: atölyede ve montajda sık yapılan hesaplar. Projeye bağlı değildir; yazılan değerler cihazda kalır.
import { rafSarkmasi, enUzunAciklik, RAF_YUK, RAF_E, SARKMA_ORAN } from './sehim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const y1 = v => (Math.round(v * 10) / 10).toLocaleString('tr-TR', { useGrouping: false }), y2 = v => (Math.round(v * 100) / 100).toLocaleString('tr-TR'), mm = v => y1(v) + ' mm', der = r => r * 180 / Math.PI;
export const OZGUL = { sunta: ['Sunta / suntalam', 680], mdf: ['MDF', 750], kontrplak: ['Kontrplak', 600], masif: ['Masif (kayın, meşe)', 720], cam: ['Cam', 2500], kuvars: ['Kuvars / granit', 2600] };

// n eşit göz: raf ya da dikme aralığı. ilk: her parçanın başladığı yer (alttan ya da soldan)
export function esitBol(L, n, k) { const g = (L - n * k) / (n + 1); return n >= 1 && g > 0 ? { goz: g, ilk: Array.from({ length: n }, (_, i) => (i + 1) * g + i * k) } : null; }
// Çıta dizme: uc 'dolu' (iki uçta çıta) | 'bos' (iki uçta boşluk). Aralık, istenene en yakın olacak biçimde eşitlenir
export function citaDiz(L, en, ara, uc) {
  if (!(L > 0 && en > 0 && ara >= 0) || en > L) return null;
  const n = Math.max(uc === 'bos' ? 1 : 2, Math.round(uc === 'bos' ? (L - ara) / (en + ara) : (L + ara) / (en + ara))), hes = n => (L - n * en) / (uc === 'bos' ? n + 1 : n - 1); let s = n; while (s > 1 && hes(s) < 0) s--;
  if (uc !== 'bos' && s < 2) return null;
  const a = hes(s), b = uc === 'bos' ? a : 0; return { n: s, ara: a, ilk: Array.from({ length: s }, (_, i) => b + i * (en + a)) };
}
export const kapakOlcu = (w, h, nx, ny, kenar, ara) => { const en = (w - 2 * kenar - (nx - 1) * ara) / nx, boy = (h - 2 * kenar - (ny - 1) * ara) / ny; return en > 0 && boy > 0 ? { en, boy } : null; };
// Üç kenardan köşe açısı (köşegen karşıdaki kenardır)
export const koseAcisi = (a, b, c) => { const k = (a * a + b * b - c * c) / (2 * a * b); return a > 0 && b > 0 && c > 0 && Math.abs(k) < 1 ? der(Math.acos(k)) : null; };
// Yay: kiriş (iki ucun arası) ve sehim (ortadaki yükseklik)
export function yay(k, s) { if (!(k > 0 && s > 0) || s > k / 2 + 0.01) return null; const r = (k * k / 4 + s * s) / (2 * s); return { r, boy: 2 * r * Math.asin(Math.min(1, k / (2 * r))) }; }
// Levhadan kaç aynı parça: sıra sıra (giyotin) kesim; döndürülebilirse iki yön ve artan şerit birlikte denenir
export function levhadan(LB, LE, b, e, testere, don) {
  const say = (L, p) => Math.max(0, Math.floor((L + testere) / (p + testere))), blok = (B, E, x, z) => say(B, x) * say(E, z);
  if (!(LB > 0 && LE > 0 && b > 0 && e > 0 && testere >= 0)) return null;
  let n = blok(LB, LE, b, e);
  if (don) for (const [x, z] of [[b, e], [e, b]]) {
    n = Math.max(n, blok(LB, LE, x, z));
    for (let i = 1; i <= say(LB, x); i++) n = Math.max(n, i * say(LE, z) + blok(LB - i * (x + testere), LE, z, x));
    for (let i = 1; i <= say(LE, z); i++) n = Math.max(n, i * say(LB, x) + blok(LB, LE - i * (z + testere), z, x));
  }
  return { n, fire: 100 * (1 - n * b * e / (LB * LE)) };
}

const S = (k, ad, ilk, ek = 'mm') => ({ k, ad, ilk, ek }), C = (k, ad, ilk, sec) => ({ k, ad, ilk, sec });
const liste = l => l.length > 24 ? l.slice(0, 24).map(y1).join(' · ') + ' …' : l.map(y1).join(' · ');
const serit = (L, l, k) => `<svg class="hsSerit" viewBox="0 0 300 26" preserveAspectRatio="none" aria-hidden="true"><rect x="0.5" y="0.5" width="299" height="25" fill="#fff" stroke="#9aa3ad"/>${l.slice(0, 200).map(x => `<rect x="${(x / L * 300).toFixed(2)}" y="1" width="${Math.max(0.8, k / L * 300).toFixed(2)}" height="24" fill="#c98b5b"/>`).join('')}</svg>`;
const OLMAZ = '<p class="hsYok">Bu ölçülerle olmuyor; sayıları kontrol edin.</p>', buyuk = (a, b) => `<p class="hsSonuc"><span>${a}</span><b>${b}</b></p>`;
// Her bölüm: [ad, açıklama, alanlar, sonuç]
export const HESAPLAR = {
  bol: ['Eşit aralık (raf, dikme)', 'İki levha arasındaki net açıklığı eşit gözlere böler.', [S('L', 'Net açıklık', 720), S('n', 'Raf ya da dikme sayısı', 2, 'adet'), S('k', 'Kalınlığı', 18)], v => { const r = esitBol(v.L, Math.round(v.n), v.k); return r ? buyuk('Her göz', mm(r.goz)) + serit(v.L, r.ilk, v.k) + `<p>Parçaların başladığı yer (alttan ya da soldan): <b>${liste(r.ilk)}</b> mm</p>` : OLMAZ; }],
  cita: ['Çıta dizme', 'Çıtaları istediğiniz aralığa en yakın, eşit aralıkla dizer.', [S('L', 'Toplam boy', 1200), S('en', 'Çıta eni', 40), S('ara', 'İstenen aralık', 20), C('uc', 'Uçlar', 'dolu', { dolu: 'Çıtayla başlar, çıtayla biter', bos: 'Boşlukla başlar, boşlukla biter' })], v => { const r = citaDiz(v.L, v.en, v.ara, v.uc); return r ? buyuk('Çıta', r.n + ' adet') + buyuk('Aralık', mm(r.ara)) + serit(v.L, r.ilk, v.en) + `<p>Çıtaların başladığı yer: <b>${liste(r.ilk)}</b> mm</p>` : OLMAZ; }],
  kapak: ['Kapak ölçüsü', 'Gövdenin önünü örten kapakların ölçüsü.', [S('w', 'Gövde eni', 800), S('h', 'Gövde boyu', 720), S('nx', 'Yan yana', 2, 'adet'), S('ny', 'Üst üste', 1, 'adet'), S('kenar', 'Dış kenar boşluğu', 1.5), S('ara', 'Kapak arası', 3)], v => { const r = kapakOlcu(v.w, v.h, Math.max(1, Math.round(v.nx)), Math.max(1, Math.round(v.ny)), v.kenar, v.ara); return r ? buyuk('Kapak (boy × en)', `${y1(r.boy)} × ${mm(r.en)}`) + '<p>Bitmiş ölçüdür; kenar bandı kalınlığı düşülmemiştir.</p>' : OLMAZ; }],
  gonye: ['Gönye ve köşegen', 'Gövdenin ya da duvar köşesinin gönyesi. Ölçtüğünüz köşegeni yazarsanız köşenin açısını verir.', [S('a', 'Birinci kenar', 800), S('b', 'İkinci kenar', 600), S('c', 'Ölçülen köşegen (isteğe bağlı)', '')], v => { if (!(v.a > 0 && v.b > 0)) return OLMAZ; const t = Math.hypot(v.a, v.b), k = v.c > 0 ? koseAcisi(v.a, v.b, v.c) : 0; return buyuk('Gönyeliyse köşegen', mm(t)) + (v.c > 0 ? k ? buyuk('Köşenin açısı', y1(k) + '°') + `<p>${Math.abs(k - 90) < 0.15 ? 'Köşe gönyesinde.' : `Köşe ${k > 90 ? 'açık' : 'kapalı'}: ${y1(v.b)} mm’de ${mm(Math.abs(v.b * Math.cos(k * Math.PI / 180)))} kaçıyor.`}</p>` : OLMAZ : ''); }],
  egim: ['Eğim', 'Rampa, çatı altı ve eğik kesim için açı ve eğik boy.', [S('b', 'Yatay boy', 1000), S('h', 'Yükselme', 100)], v => v.b > 0 && v.h >= 0 ? buyuk('Açı', y1(der(Math.atan2(v.h, v.b))) + '°') + buyuk('Eğik boy', mm(Math.hypot(v.b, v.h))) + `<p>Eğim %${y1(100 * v.h / v.b)}</p>` : OLMAZ],
  yay: ['Yay ve kemer', 'İki ucun arasını ve ortadaki yüksekliği yazın; pergel açıklığı ve yay boyu çıksın.', [S('k', 'İki ucun arası', 900), S('s', 'Ortadaki yükseklik', 120)], v => { const r = yay(v.k, v.s); return r ? buyuk('Yarıçap', mm(r.r)) + buyuk('Yay boyu', mm(r.boy)) : '<p class="hsYok">Yükseklik, iki ucun arasının yarısından çok olamaz.</p>'; }],
  levha: ['Levhadan kaç parça', 'Bir levhadan çıkan aynı ölçüde parça.', [S('LB', 'Levha boyu', 2800), S('LE', 'Levha eni', 2100), S('b', 'Parça boyu', 720), S('e', 'Parça eni', 560), S('t', 'Testere payı', 4), C('don', 'Desen', '', { '': 'Yönü önemli', don: 'Yönü önemsiz (dönebilir)' }), S('adet', 'Kaç parça gerek (isteğe bağlı)', '', 'adet')], v => { const r = levhadan(v.LB, v.LE, v.b, v.e, v.t || 0, v.don === 'don'); return r ? r.n ? buyuk('Bir levhadan', r.n + ' parça') + `<p>Fire %${y1(r.fire)}${v.adet > 0 ? ` · ${Math.ceil(v.adet)} parça için <b>${Math.ceil(v.adet / r.n)} levha</b>` : ''}. Kenar temizleme payı düşülmemiştir.</p>` : '<p class="hsYok">Parça levhaya sığmıyor.</p>' : OLMAZ; }],
  raf: ['Raf sarkması', 'Rafın yükle zamanla ne kadar sarkacağı.', [S('L', 'Raf boyu', 800), S('t', 'Kalınlık', 18), C('m', 'Levha', 'sunta', { sunta: 'Sunta', mdf: 'MDF', kontrplak: 'Kontrplak' }), C('y', 'Yük', 'kitap', { hafif: 'Hafif eşya', giysi: 'Giysi', mutfak: 'Mutfak eşyası', kitap: 'Kitap' })], v => { if (!(v.L > 0 && v.t > 0)) return OLMAZ; const s = rafSarkmasi(v.L, v.t, RAF_YUK[v.y], RAF_E[v.m]), k = enUzunAciklik(v.t, RAF_YUK[v.y], RAF_E[v.m]); return buyuk('Sarkma', 'yaklaşık ' + mm(s)) + `<p>${s > v.L / SARKMA_ORAN ? 'Gözle görülür sarkar. ' : 'Uygun. '}Bu levhayla desteksiz en çok <b>${k} mm</b> önerilir.</p>`; }],
  kilo: ['Ağırlık', 'Levha, cam ya da taş parçanın ağırlığı.', [S('b', 'Boy', 2000), S('e', 'En', 600), S('t', 'Kalınlık', 18), S('n', 'Adet', 1, 'adet'), C('m', 'Malzeme', 'sunta', Object.fromEntries(Object.entries(OZGUL).map(([k, v]) => [k, v[0]])))], v => { const k = v.b * v.e * v.t / 1e9 * OZGUL[v.m][1] * v.n; return k > 0 ? buyuk('Ağırlık', 'yaklaşık ' + y1(k) + ' kg') + `<p>Alan ${y2(v.b * v.e * v.n / 1e6)} m²</p>` : OLMAZ; }],
  bant: ['Kenar bandı', 'Aynı ölçüdeki parçalara gereken bant.', [S('b', 'Boy', 720), S('e', 'En', 400), S('n', 'Adet', 10, 'adet'), S('kb', 'Bantlı boy kenarı', 2, 'adet'), S('ke', 'Bantlı en kenarı', 2, 'adet'), S('pay', 'Kenar başına pay', 40)], v => { const kb = Math.min(2, Math.max(0, Math.round(v.kb || 0))), ke = Math.min(2, Math.max(0, Math.round(v.ke || 0))), t = v.n * (kb * (v.b + (v.pay || 0)) + ke * (v.e + (v.pay || 0))) / 1000; return t > 0 ? buyuk('Gereken bant', y1(t) + ' m') : OLMAZ; }],
  kdv: ['KDV', 'Tutara KDV ekler ya da KDV’yi ayırır.', [S('t', 'Tutar', 10000, '₺'), S('o', 'KDV oranı', 20, '%'), C('y', 'Tutar', 'haric', { haric: 'KDV hariç', dahil: 'KDV dahil' })], v => { if (!(v.t > 0 && v.o >= 0)) return OLMAZ; const n = v.y === 'dahil' ? v.t / (1 + v.o / 100) : v.t, p = x => '₺' + x.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); return buyuk('KDV hariç', p(n)) + buyuk('KDV', p(n * v.o / 100)) + buyuk('KDV dahil', p(n * (1 + v.o / 100))); }],
};
export function hesapDegerleri(kayit, b) {
  const o = {};
  for (const f of HESAPLAR[b][2]) { const v = kayit?.[b]?.[f.k]; if (f.sec) o[f.k] = Object.hasOwn(f.sec, v ?? '\0') ? v : f.ilk; else if (v === undefined || v === null) o[f.k] = f.ilk; else { const n = Number(String(v).replace(',', '.')); o[f.k] = String(v).trim() === '' ? '' : Number.isFinite(n) && Math.abs(n) <= 1e9 ? n : f.ilk; } }
  return o;
}
// Boş bırakılan sayı sıfır sayılır; sonuç yazısı her zaman düzgün döner
export const hesapSonucu = (kayit, b) => { const v = hesapDegerleri(kayit, b); for (const f of HESAPLAR[b][2]) if (!f.sec) v[f.k] = Math.max(0, Number(v[f.k]) || 0); if (b === 'bol' && v.n > 200 || b === 'cita' && v.L / (v.en + v.ara) > 5000) return OLMAZ; return HESAPLAR[b][3](v); };
export function hesapSayfa(kayit) {
  return `<div class="sayfa pgSayfa hsSayfa"><header><h1>Usta hesap makinesi</h1><span>Ölçüler mm</span></header>
  <p class="aciklama ekranda">Sayıyı değiştirince sonuç hemen yenilenir. Bu hesaplar çizimi değiştirmez.</p>
  <div class="hsIzgara">${Object.entries(HESAPLAR).map(([b, [ad, ac, alan]]) => { const v = hesapDegerleri(kayit, b); return `<section class="hsKart"><h2>${ad}</h2><p class="aciklama">${ac}</p><div class="hsAlan">${alan.map(f => `<label><span>${f.ad}</span>${f.sec ? `<select data-hs="${b}|${f.k}">${Object.entries(f.sec).map(([k, a]) => `<option value="${k}"${k === v[f.k] ? ' selected' : ''}>${a}</option>`).join('')}</select>` : `<i><input type="number" inputmode="decimal" min="0" step="any" data-hs="${b}|${f.k}" value="${kac(v[f.k])}"><em>${f.ek}</em></i>`}</label>`).join('')}</div><output data-hs-sonuc="${b}">${hesapSonucu(kayit, b)}</output></section>`; }).join('')}</div></div>`;
}
