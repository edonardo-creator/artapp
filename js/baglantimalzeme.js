// Bağlantı malzemesi: vida (boy boy), kavela, bağlantı cıvatası, raf pimi, dübel ve tutkal. Adetler çizimdeki gerçek deliklerden ve takılan donanımdan sayılır.
// Boylar atölyede yaygın kullanılanlardır; hırdavat listesindeki tahmini "Vida" kalemine dokunmaz. Kayıt ortak tedarik ayarındadır: baglanti = { pay, kutu: { anahtar: adet } }.
import { KAPAK_K, TANIM, T, ARK, parcalar, projeAyarla } from './moduller.js';
import { modulNumaralari } from './kesim.js';
import { modulIslemleri, islemeKurali } from './isleme.js';
import { hirdavatListesi, projeHirdavati } from './maliyet.js';
import { odaGorunumleri } from './odalar.js';
import { asmaPlani } from './asma.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), tam = (v, a, b, d) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= a && n <= b ? Math.round(n) : d; };
export const BAG_TUR = {
  konf: ['Konfirmat vida 7 × 50', 'Gövde birleşimi (alından)'], govde: ['Sunta vidası 4 × ', 'Gövde birleşimi (alından)'], yuz: ['Sunta vidası 4 × ', 'Üst üste gelen levhalar: tabla, çekmece önü, çıta'],
  kucuk: ['Sunta vidası 3,5 × 16', 'Menteşe, ray, ayak, köşebent, askı'], arkalik: ['Sunta vidası 3,5 × 25', 'Arkalık ve çekmece tabanı'],
  kulp: ['Kulp vidası M4 × ', 'Kulp (çoğu kulpla birlikte gelir)'], baglanti: ['Dolap bağlantı cıvatası M4 × 28–35', 'Yan yana dolapları birbirine bağlama'],
  kavela: ['Ahşap kavela ', 'Gövde birleşimi'], pim: ['Raf pimi', 'Ayarlı raflar'], pimcam: ['Cam raf pimi (vantuzlu)', 'Cam raflar'], rafix: ['Rafix takımı (gövde ve cıvata)', 'Raf bağlantısı'],
  dubel: ['Duvar dübeli ve vidası', 'Üst dolap askısı ve duvara sabitleme'], tutkal: ['Ahşap tutkalı', 'Kavela ve yapıştırılan levha'],
};
const SIRA = Object.keys(BAG_TUR);
// Vida öbür levhanın alnına değil yüzüne giriyorsa boyu kısadır: ucu çıkmaz
const YUZE = /^vida: (masa tablası|yüksek tabla|oturma tablası|üst kapama tablası|çıta|kayıtlar|korkuluk dikmesi)$/;
const BOYLAR = [16, 20, 25, 30, 35, 40, 45, 50, 60, 70], enCok = v => BOYLAR.filter(b => b <= v).pop() || 16, KULP_BOY = [16, 20, 22, 25, 28, 30, 35, 40, 45];
export const alinVidasi = t => enCok(t + 33), yuzVidasi = (t, oteki = T) => enCok(t + oteki - 4), kulpVidasi = t => KULP_BOY.find(b => b >= t + 4) || 45;
export function baglantiAyari(a) {
  const kutu = {}; for (const [k, v] of Object.entries(a?.kutu && typeof a.kutu === 'object' ? a.kutu : {}).slice(0, 60)) { const n = tam(v, 1, 1e5, 0); if (n && k !== '__proto__') kutu[k.slice(0, 30)] = n; }
  return { pay: tam(a?.pay, 0, 100, 10), kutu };
}
export const bagAdi = a => { const [k, b] = a.split('|'), [ad, yer] = BAG_TUR[k]; return { ad: ad + (b || ''), yer, birim: k === 'tutkal' ? 'g' : 'adet' }; };

// Tek dolabın bağlantı malzemesi: { anahtar: adet }
export function dolapBaglantisi(m, p) {
  const o = {}, ekle = (a, n) => { if (n > 0) o[a] = (o[a] || 0) + n; }, R = islemeKurali(p), ps = parcalar(m);
  let kanal = false, kavela = 0;
  for (const P of modulIslemleri(m, R)) for (const i of P.islem) {
    if (i.ac === 'arkalık kanalı') kanal = true;
    if (i.t !== 'delik') continue;
    if (i.ac.startsWith('vida: ')) YUZE.test(i.ac) ? ekle('yuz|' + yuzVidasi(P.kalinlik), 1) : R.vidaCap >= 4.5 ? ekle('konf', 1) : ekle('govde|' + alinVidasi(P.kalinlik), 1);
    else if (i.ac.startsWith('kavela: ')) kavela++;
    else if (/^kulp( |$)/.test(i.ac)) ekle('kulp|' + kulpVidasi(P.kalinlik), 1);
    else if (i.ac === 'rafix yuvası') ekle('rafix', 1);
  }
  if (kavela) { ekle(`kavela|${R.kavelaCap} × ${Math.floor((R.kavelaDerin + R.kavelaAlin) / 5) * 5}`, kavela); ekle('tutkal', kavela); }
  for (const h of hirdavatListesi({ ...p, moduller: [m], kapakListe: null, ayar: { ...p.ayar, led: false } })) {
    const k = h.anahtar.split('|')[0], n = Math.ceil(h.miktar);
    if (k === 'mentese' || k === 'ayak' || k === 'metalayak' || k === 'kosebent' || k === 'sandikamort') ekle('kucuk', 4 * n);
    else if (k === 'sandikmentese') ekle('kucuk', 6 * n);
    else if (k === 'ray') ekle('kucuk', 12 * n);
    else if (h.anahtar === 'aski') ekle('kucuk', 3 * n);
    else if (h.anahtar === 'rafpimi') ekle('pim', n);
    else if (h.anahtar === 'rafpimi|cam') ekle('pimcam', n);
    if (/^(aski\|(sabit|agir)|kosebent\|(ranza|duvaryatak|cocuk|makine)|dubel\|lambri)$/.test(h.anahtar) || (h.anahtar === 'kosebent' && /duvara/.test(h.ad))) ekle('dubel', n);
  }
  projeAyarla(p.ayar);
  const cevre = (a, b) => 2 * Math.ceil(a / 200) + 2 * Math.ceil(b / 200);
  for (const q of ps) {
    if (q.ad === 'Çekmece kasası' && p.ayar?.uretim?.ray !== 'tandembox') { ekle('govde|' + alinVidasi(T), 8); ekle('arkalik', cevre(q.cephe ? q.sz : q.sx, q.cephe ? q.sx : q.sz)); }
    if (q.ad === 'Çekmece önü' || q.ad === 'İç çekmece önü') ekle('yuz|' + yuzVidasi(T, Math.min(q.sx, q.sz)), 4);
    if (q.ad === 'Arkalık' && !kanal && q.mat === 'govde' && Number.isFinite(q.sx) && q.sz <= ARK + 0.5) ekle('arkalik', cevre(q.sx, q.sy));
  }
  const kusak = ps.filter(q => q.ad === 'Yatak kuşağı').length; ekle('govde|' + alinVidasi(T), kusak * ps.filter(q => q.ad === 'Yatak çıtası').length); // yatak çıtası her kuşağa bir vida
  for (const q of ps) if (/^Lambri (çıtası|kaydı|dikmesi)$/.test(q.ad)) ekle('yuz|' + yuzVidasi(T, KAPAK_K), Math.ceil(Math.max(q.sx, q.sy) / 500) + 1);
  if (m.tip === 'sal_masa') for (const q of ps.filter(q => q.ad === 'Masa ayağı').slice(0, 2)) ekle('tutkal', Math.round(q.sy * q.sz / 1e6 * 150)); // iki kat ayak: m² başına 150 g
  return o;
}
// Yan yana duran iki gövde: alt ve üst dolapta 2, boy dolapta 4 cıvata
export function dolapBaglari(l) {
  const g = l.filter(m => m.duvar && m.duvar !== 'ada' && ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif) && !/^(panel|kapama|dolgu|davlumbaz|buzdolabi)/.test(m.tip) && parcalar(m).some(q => q.ad === 'Alt tabla' || q.ad === 'Üst tabla')), out = [];
  for (const a of g) for (const b of g) if (a !== b && a.duvar === b.duvar && Math.abs(a.x + a.w - b.x) <= 3) { const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (h >= 200) out.push([a, b, h > 1200 ? 4 : 2]); }
  return out;
}
// Bütün proje: { toplam: { anahtar: adet }, dolaplar: [{ oda, no, ad, o }] }
export function baglantiListesi(p) {
  const toplam = {}, dolaplar = [], ekle = o => { for (const [a, n] of Object.entries(o)) toplam[a] = (toplam[a] || 0) + n; }, G = odaGorunumleri(p); let mentese = 0;
  for (const g of G) {
    const q = g.proje; projeAyarla(q.ayar);
    const { no, sirali } = modulNumaralari(q);
    for (const m of sirali) { const o = dolapBaglantisi(m, q); if (Object.keys(o).length) { dolaplar.push({ oda: G.length > 1 ? g.ad : '', no: no[m.id] || 0, ad: TANIM[m.tip].ad, w: Math.round(m.w), o }); ekle(o); } }
    ekle({ baglanti: dolapBaglari(q.moduller).reduce((t, x) => t + x[2], 0), dubel: asmaPlani(q).reduce((t, d) => t + d.noktalar.length + 2 * d.boy.length, 0) });
    mentese += hirdavatListesi(q).filter(k => /^mentese/.test(k.anahtar)).reduce((t, k) => t + k.miktar, 0);
  }
  const fazla = projeHirdavati(p).filter(k => /^mentese/.test(k.anahtar)).reduce((t, k) => t + k.miktar, 0) - mentese; // kapak yenilemede alınan yeni menteşeler
  if (fazla > 0) ekle({ kucuk: 4 * fazla });
  projeAyarla(p.ayar);
  for (const k of Object.keys(toplam)) if (!toplam[k]) delete toplam[k];
  return { toplam, dolaplar };
}
const sirala = l => l.sort((a, b) => SIRA.indexOf(a.split('|')[0]) - SIRA.indexOf(b.split('|')[0]) || a.localeCompare(b, 'tr', { numeric: true }));
export function baglantiSatirlari(L, ayar) {
  const A = baglantiAyari(ayar);
  return sirala(Object.keys(L.toplam)).map(k => { const net = L.toplam[k], al = Math.ceil(net * (1 + A.pay / 100)), kutu = k === 'tutkal' ? 0 : A.kutu[k] || 0; return { k, ...bagAdi(k), net, al, kutu, kutuSay: kutu ? Math.ceil(al / kutu) : 0 }; });
}
export const baglantiMetni = (p, L, ayar) => [`*Bağlantı malzemesi* · ${p.ad || ''}`.trim(), ...baglantiSatirlari(L, ayar).map(s => `• ${s.ad}: ${s.kutu ? `${s.kutuSay} kutu (${s.kutu}’lük)` : `${s.al} ${s.birim}`}`)].join('\n');

export function baglantiSayfa(p, ayar) {
  const A = baglantiAyari(ayar), L = baglantiListesi(p), S = baglantiSatirlari(L, ayar), y = n => n.toLocaleString('tr-TR'), sut = S.filter(s => !['tutkal', 'dubel', 'baglanti'].includes(s.k.split('|')[0]));
  const kisa = k => { const [a, b] = k.split('|'); return ({ konf: '7 × 50', govde: `4 × ${b}`, yuz: `4 × ${b} (tabla, ön)`, kucuk: '3,5 × 16', arkalik: '3,5 × 25', kulp: `Kulp M4 × ${b}`, kavela: `Kavela ${b}`, pim: 'Raf pimi', pimcam: 'Cam pimi', rafix: 'Rafix' })[a]; };
  return `<div class="sayfa pgSayfa bmSayfa"><header><h1>Bağlantı malzemesi</h1><span>${kac(p.ad || '')}</span></header>
  ${S.length ? `<div class="kagitAyar ekranda"><label class="alan"><span>Yedek payı %</span><input type="number" inputmode="numeric" min="0" max="100" data-bm="pay" value="${A.pay}"></label><button type="button" class="pgDugme" data-bmis="kopya">Listeyi kopyala</button></div>
  <div class="tabloKap"><table class="pgTablo bmTablo"><thead><tr><th>Malzeme</th><th>Nerede</th><th>Çizimden</th><th>Alınacak</th><th class="ekranda">Kutuda kaç adet</th><th>Kutu</th></tr></thead><tbody>${S.map(s => `<tr><td><b>${kac(s.ad)}</b></td><td>${kac(s.yer)}</td><td>${y(s.net)}</td><td>${y(s.al)} ${s.birim === 'g' ? 'g' : ''}</td><td class="ekranda">${s.birim === 'g' ? '' : `<input class="fiyatGiris" type="number" inputmode="numeric" min="1" step="1" data-bm="${kac(s.k)}" value="${s.kutu || ''}" placeholder="—" aria-label="${kac(s.ad)} kutu adedi">`}</td><td>${s.kutuSay ? `<b>${y(s.kutuSay)}</b>` : ''}</td></tr>`).join('')}</tbody></table></div>
  <h2>Dolap dolap (poşetlemek için, yedek payı hariç)</h2>
  <div class="tabloKap"><table class="pgTablo bmTablo bmDolap"><thead><tr><th>No</th><th>Dolap</th>${sut.map(s => `<th>${kac(kisa(s.k))}</th>`).join('')}</tr></thead><tbody>${L.dolaplar.map(d => `<tr><td><b>${d.no || ''}</b></td><td>${d.oda ? kac(d.oda) + ' · ' : ''}${kac(d.ad)} ${d.w}</td>${sut.map(s => `<td>${d.o[s.k] ? y(d.o[s.k]) : ''}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : '<p class="aciklama">Çizimde dolap yok. Dolap ekleyince vida, kavela ve pim adetleri burada çıkar.</p>'}
  <p class="aciklama">Gövde vidası, kavela ve kulp deliği çizimdeki yerlerinden tek tek sayılır. Menteşe, ray, ayak, çekmece kasası ve arkalık vidası takılan adede göre hesaplanır. Kalkar kapak, sürgü ve iç donanımın vidaları kendi kutusundan çıkar, listede yoktur. Duvar vidasının boyunu duvarın cinsine göre Asma planı sayfasından seçin.</p></div>`;
}
