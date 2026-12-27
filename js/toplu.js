// Toplu konut: aynı mutfağın birçok dairede yapılması. Çizim bir kez yapılır; dairelerin bir kısmı aynadaki eşidir.
// aynaProje: projenin sağı soluna çevrilmiş eşi (odalar, dolaplar, kapı pencere, tesisat). topluProje: seçilen daireleri tek projede
// oda oda toplar; kesim planı, etiket, CNC dosyası, sipariş böylece tek projedeki gibi çalışır, etikette dairenin numarası yazar.
import { odaGorunumleri } from './odalar.js';
import { yeniKimlik, projeAyarla, TANIM, kulpYerleri } from './moduller.js';
import { kulpTekTasi, dugumBul } from './tasarim.js';
import { yerAyna, yerTemiz, yerYaz } from './kulpyer.js';
import { kesimPlani } from './kesimplan.js';
import { aksesuarGrubu } from './aksesuarlar.js';

const T = { sol: 'sag', sag: 'sol' }, ters = v => T[v] || v;
const yanli = y => /^(sol|sag)$/.test(yerTemiz(y)?.yan || '');
const kopya = v => JSON.parse(JSON.stringify(v));

// Katalog ürününün öbür yana takılanı: ürünün sol ve sağ kalemi ayrıysa aynı ölçüdeki karşı kalem, değilse takıldığı yan değişir
function aynaUrun(it) {
  const l = aksesuarGrubu(it.g)?.[5] || [], e = l.find(k => k[0] === it.kod), es = e && { Sol: 'Sağ', Sağ: 'Sol' }[e[1]];
  if (es) { const j = l.find(k => k[1] === es && k[2] === e[2]); return j ? { ...it, kod: j[0], f: j[4] } : it; }
  const { s, ...k } = it; return s === 'sag' ? k : { ...k, s: 'sag' };
}
const karsiKalem = a => { const k = aynaUrun(a); return k.kod !== a.kod ? k : a; };
// Bölme ağacı: sütunların sırası, tek kapağın menteşesi ve takılı ürünler çevrilir. levhasiz işareti iki bölmenin arasındaki sınıra aittir.
function aynaAgac(s) {
  if (s.mentese) s.mentese = ters(s.mentese);
  if (Array.isArray(s.aks)) s.aks = s.aks.map(aynaUrun);
  for (const x of s.satirlar || []) aynaAgac(x);
  if (Array.isArray(s.sutunlar)) {
    const l = s.sutunlar, sinir = l.map(x => x.levhasiz);
    l.forEach(aynaAgac); l.reverse();
    l.forEach((x, i) => { delete x.levhasiz; if (i && sinir[l.length - i]) x.levhasiz = sinir[l.length - i]; });
  }
}

// Modülün kendi içindeki sağ sol çevirisi (yeri değişmez)
// ortak: projenin bu sınıftaki ortak kulp yeri ayarı; "sol" ya da "sağ" yazılmışsa çevrilmişi dolabın kendisine yazılır
export function aynaModul(m, ortak = null) {
  for (const [tur, y] of Object.entries(ortak || {})) if (yanli(y) && !yerTemiz(m.kulpYer?.[tur])) m = { ...m, kulpYer: { ...m.kulpYer, [tur]: yerTemiz(y) } };
  const k = kopya(m);
  for (const a of ['mentese', 'korYon', 'keson', 'bazaTip']) if (k[a]) k[a] = ters(k[a]);
  if (Array.isArray(k.bolmeIc)) { const n = (k.bolme || 0) + 1; k.bolmeIc = Array.from({ length: n }, (_, i) => m.bolmeIc[n - 1 - i] ?? null); }
  if (k.tip === 'sal_kitapmer') k.merYer = 100 - (Number(k.merYer) || 0);
  if (Array.isArray(k.satirlar)) for (const s of k.satirlar) aynaAgac(s);
  kulpTekTasi(m, k, true);
  // yana bakan kapakta (L köşenin kolu, baza çekmecesi) önden arkaya sıra değişmez: kulp eski yerinde kalır
  for (const o of kulpYerleri(k)) if (o.bakis && yanli(o.ayar)) yerYaz(o.yol === '' ? k : dugumBul(k, o.yol).dugum, 'tek.' + o.anahtar, yerAyna(o.ayar));
  if (k.evye === 'damla') k.evye = 'damlaSol'; else if (k.evye === 'damlaSol') k.evye = 'damla';
  return k;
}

// Odanın ölçülen köşeleri ve duvarları (gönye, zemin kotu) da yer değiştirir
const aynaAnahtar = o => o && Object.fromEntries(Object.entries(o).map(([k, v]) => [k.split('-').map(ters).join('-'), v]));
function aynaOlcu(oda) {
  const o = kopya(oda);
  if (o.gonye) { o.gonye.kose = aynaAnahtar(o.gonye.kose); o.gonye.sakul = aynaAnahtar(o.gonye.sakul); }
  if (o.kot?.nokta) o.kot.nokta = aynaAnahtar(o.kot.nokta);
  return o;
}
// Bir odanın eşi. kulpYer: projenin ortak kulp yeri ayarı; "sol" ya da "sağ" diye yazılmışsa çevrilmişi dolapların kendisine yazılır
export function aynaOda(v, kulpYer) {
  const W = v.oda.w, moduller = v.moduller.map(m => {
    const k = aynaModul(m, kulpYer?.[TANIM[m.tip]?.sinif]);
    if (m.duvar === 'arka' || m.duvar === 'on') k.x = W - m.x - m.w;
    else if (m.duvar === 'sol' || m.duvar === 'sag') k.duvar = ters(m.duvar);
    else { const r = m.rot || 0; k.x = W - m.x - (r % 2 ? m.d : m.w); if (r % 2) k.rot = 4 - r; }
    return k;
  });
  return { oda: aynaOlcu(v.oda), moduller, bakislar: [], asmaTavan: v.asmaTavan || 0, egim: v.egim ? { ...v.egim, duvar: ters(v.egim.duvar) } : null };
}
const odaVerisi = q => ({ oda: q.oda, moduller: q.moduller, bakislar: [], egim: q.ayar?.egim || null, asmaTavan: q.ayar?.asmaTavan || 0 });

// Odaları listeye dizip projeyi kurar: ilk oda açık odadır
function odalariKoy(p, liste) {
  const [ilk] = liste;
  return { ...p, bakislar: [], aktifOda: 0, oda: ilk.veri.oda, moduller: ilk.veri.moduller, ayar: { ...(p.ayar || {}), egim: ilk.veri.egim, asmaTavan: ilk.veri.asmaTavan },
    odalar: liste.map((o, i) => i ? { id: 'o' + i, ad: o.ad, veri: o.veri } : { id: 'o0', ad: o.ad }) };
}
// Açık odayı yerinde aynalar: dolaplar, kapı pencere, tesisat, eğimli tavan ve ölçülen köşeler sağ sol yer değiştirir. Kayıtlı bakışlar eski yönü gösterdiği için silinir.
export function odaAynala(p) {
  projeAyarla(p.ayar);
  const v = aynaOda(odaVerisi(p), p.ayar?.kulpYer), id = new Set(p.moduller.map(m => m.id));
  p.oda = v.oda; p.moduller = v.moduller; p.bakislar = []; p.ayar = { ...(p.ayar || {}), egim: v.egim };
  if (Array.isArray(p.aksesuar)) p.aksesuar = p.aksesuar.map(a => a?.modul && id.has(a.modul) ? karsiKalem(a) : a);
}
export function aynaProje(p) {
  projeAyarla(p.ayar);
  const q = odalariKoy(p, odaGorunumleri(p).map((g, i) => ({ ad: p.odalar?.[i]?.ad || 'Oda 1', veri: aynaOda(odaVerisi(g.proje), p.ayar?.kulpYer) })));
  if (Array.isArray(p.aksesuar)) q.aksesuar = p.aksesuar.map(a => a?.modul ? karsiKalem(a) : a);
  delete q.secenekler;
  return q;
}
// Aynalı daire ayrı bir proje olarak (çizimi, montaj şablonu, 3B görünüşü için)
export function aynaliYeni(p) {
  const q = aynaProje(p); q.id = yeniKimlik(); q.ad = `${p.ad || 'Proje'} (aynalı)`;
  for (const o of q.odalar) o.id = yeniKimlik();
  delete q.toplu; delete q.is; q.ayar = { ...q.ayar }; delete q.ayar.hirdavatDusulen;
  if (q.ayar.kesim) { const { artik, ...k } = q.ayar.kesim; q.ayar.kesim = k; }
  return kopya(q);
}

export const DAIRE_SINIR = 400;
export const DAIRE_DURUM = [['bekler', 'Bekliyor'], ['kesildi', 'Kesildi'], ['montaj', 'Monte edildi'], ['teslim', 'Teslim edildi']];
const DURUMU = new Set(DAIRE_DURUM.map(d => d[0]));
// p.toplu: { parti (birlikte kesilen daire sayısı), iskonto (%), daire: [{ ad, ayna, durum, tarih, not }] }
export function topluAyari(p) {
  const t = p?.toplu || {}, say = (v, az, cok, yok) => v !== '' && v != null && Number.isFinite(Number(v)) ? Math.min(cok, Math.max(az, Number(v))) : yok;
  return { parti: Math.round(say(t.parti, 1, 20, 4)), iskonto: say(t.iskonto, 0, 100, 0),
    daire: (Array.isArray(t.daire) ? t.daire : []).filter(d => d && typeof d === 'object').slice(0, DAIRE_SINIR).map(d => ({ ad: String(d.ad ?? '').slice(0, 20), ayna: d.ayna === true, durum: DURUMU.has(d.durum) ? d.durum : 'bekler', tarih: /^\d{4}-\d\d-\d\d$/.test(d.tarih) ? d.tarih : '', not: String(d.not || '').slice(0, 120) })) };
}
// Daire listesi kurmak: "A-" ön ekiyle 1'den; ayna: '' | 'cift' | 'tek' (numarası çift ya da tek olanlar aynadaki eşidir)
export const daireKur = ({ adet, on = '', bas = 1, ayna = '' }) => Array.from({ length: Math.min(DAIRE_SINIR, Math.max(0, Math.round(adet) || 0)) }, (_, i) => { const n = bas + i; return { ad: String(on) + n, ayna: ayna === (n % 2 ? 'tek' : 'cift'), durum: 'bekler', tarih: '', not: '' }; });
export function partiler(p) {
  const A = topluAyari(p), out = [];
  for (let i = 0; i < A.daire.length; i += A.parti) out.push(A.daire.slice(i, i + A.parti).map((d, j) => ({ ...d, sira: i + j })));
  return out;
}
// Seçilen daireler tek projede: her dairenin her odası bir oda, adı daire numarasıdır. Aynı karışımdaki partilerin planı aynı çıksın diye önce düz, sonra aynalı daireler dizilir.
export function topluProje(p, daireler, no = 0) {
  const duz = odaGorunumleri(p).map((g, i) => ({ ad: (p.odalar?.length || 0) > 1 ? p.odalar[i].ad : '', veri: odaVerisi(g.proje) }));
  const eslik = daireler.some(d => d.ayna) ? odaGorunumleri(p).map((g, i) => ({ ad: duz[i].ad, veri: aynaOda(duz[i].veri, p.ayar?.kulpYer) })) : null;
  const liste = [...daireler.filter(d => !d.ayna), ...daireler.filter(d => d.ayna)].flatMap((d, k) => (d.ayna ? eslik : duz).map(o => ({ ad: ['D ' + (d.ad || '?'), o.ad].filter(Boolean).join(' '), veri: { ...o.veri, moduller: o.veri.moduller.map(m => ({ ...kopya(m), id: `${m.id}-${k}` })) } })));
  if (liste.length === 1) liste.push({ ad: '', veri: { oda: { ...liste[0].veri.oda }, moduller: [], bakislar: [], egim: null, asmaTavan: 0 } }); // oda adı yalnızca birden çok odada yazılır
  const q = odalariKoy(p, liste), { artik, ...kesim } = q.ayar.kesim || {};
  q.ayar = { ...q.ayar, kesim }; delete q.ayar.hirdavatDusulen; delete q.toplu; delete q.is; delete q.secenekler;
  q.id = `${p.id}-p${no}`; q.ad = `${p.ad || 'Proje'}${no ? ` P${no}` : ''}`;
  // dolaba bağlı ürün her dairede kendi dolabına, bağlı olmayan toplam adetle
  const sirali = [...daireler.filter(d => !d.ayna), ...daireler.filter(d => d.ayna)];
  if (Array.isArray(p.aksesuar)) q.aksesuar = p.aksesuar.flatMap(a => !a?.modul ? [{ ...a, adet: (Number(a?.adet) || 1) * daireler.length }] : sirali.map((d, k) => ({ ...(d.ayna ? karsiKalem(a) : a), modul: `${a.modul}-${k}` })));
  return q;
}
// Partilerin levha sayısı ve tek tek kesilseydi gereken
export function topluOzet(p) {
  const P = partiler(p), tek = P.length ? kesimPlani(topluProje(p, [{ ad: '1' }])).levha : 0;
  const levha = P.map((l, i) => kesimPlani(topluProje(p, l, i + 1)).levha); projeAyarla(p.ayar);
  return { partiler: P, levha, toplam: levha.reduce((a, b) => a + b, 0), tek, ayri: tek * P.reduce((t, l) => t + l.length, 0) };
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tl = n => new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(n);
const gun = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR') : '';
// birim: bir dairenin teklif tutarı (0: fiyat girilmemiş)
export function topluSayfa(p, { birim = 0 } = {}) {
  const A = topluAyari(p), D = A.daire, O = topluOzet(p), ayna = D.filter(d => d.ayna).length, bas = alt => `<header><h1>${kac(p.ad)}<small>${kac(p.bilgi?.musteri || '')}</small></h1><span>${alt}</span><span>${new Date().toLocaleDateString('tr-TR')}</span></header>`;
  const kur = `<form class="kagitAyar yazdirma tpKur" onsubmit="return false"><label class="alan"><span>Kaç daire</span><input type="number" data-tpk="adet" min="1" max="${DAIRE_SINIR}" value="${D.length || 10}" inputmode="numeric"></label><label class="alan"><span>Ön ek</span><input type="text" data-tpk="on" maxlength="10" placeholder="ör. A-"></label><label class="alan"><span>İlk numara</span><input type="number" data-tpk="bas" value="1" min="0" max="9999" inputmode="numeric"></label>
    <label class="alan"><span>Aynalı daireler</span><select data-tpk="ayna"><option value="">Yok</option><option value="cift">Çift numaralar</option><option value="tek">Tek numaralar</option></select></label><button type="button" data-tp-kur="1">${D.length ? 'Listeyi yeniden kur' : 'Daire listesini kur'}</button></form>`;
  if (!D.length) return `<section class="sayfa maliyet topluIs">${bas('Toplu konut')}<p>Bu çizim kaç dairede yapılacak? Listeyi kurunca kesim, etiket, CNC dosyası ve sipariş bütün daireler için çıkar; her parçanın etiketinde daire numarası yazar.</p>${kur}<p class="aciklama">Aynalı daire, bu mutfağın sağı solu yer değiştirmiş eşidir (karşılıklı daireler). Çizimi bir kez yaparsınız.</p></section>`;
  const say = k => D.filter(d => d.durum === k).length, brut = birim * D.length, net = brut * (1 - A.iskonto / 100);
  let h = `<section class="sayfa maliyet topluIs">${bas('Toplu konut')}
    <p><b>${D.length} daire</b>${ayna ? ` (${ayna} aynalı)` : ''} · ${O.partiler.length} parti · <b>${O.toplam} levha</b>${O.ayri > O.toplam ? ` · tek tek kesmeye göre ${O.ayri - O.toplam} levha az` : ''}</p>
    <p>${DAIRE_DURUM.map(([k, a]) => `${a}: <b>${say(k)}</b>`).join(' · ')}</p>
    ${birim ? `<p class="yazdirma">Daire başı teklif ${tl(birim)} × ${D.length} = ${tl(brut)}${A.iskonto ? ` · %${String(A.iskonto).replace('.', ',')} toplu iş iskontosuyla <b>${tl(net)}</b> (daire başı ${tl(net / D.length)})` : ''}</p>` : ''}
    <form class="kagitAyar yazdirma" onsubmit="return false"><label class="alan"><span>Birlikte kesilen daire</span><input type="number" data-tp="parti" min="1" max="20" value="${A.parti}" inputmode="numeric"></label><label class="alan"><span>Toplu iş iskontosu</span><input type="number" data-tp="iskonto" min="0" max="100" step="0.5" value="${A.iskonto}" inputmode="decimal"><em>%</em></label>
      <button type="button" data-tp-gor="siparis|0">Bütün işin malzeme siparişi</button>${ayna ? '<button type="button" data-tp-ayna="1">Aynalı daireyi ayrı proje aç</button>' : ''}</form>
    <h2 class="araBaslik yazdirma">Partiler</h2><table class="maliyetTablo tzTablo yazdirma"><tbody>${O.partiler.map((l, i) => `<tr><td><b>Parti ${i + 1}</b><br><small>${kac(l.map(d => d.ad).join(', '))}</small></td><td>${O.levha[i]} levha</td><td><span class="ykIs">${[['plan', 'Kesim planı'], ['etiket', 'Etiketler'], ['tezgah', 'Tezgah planı'], ['cnc', 'CNC dosyası']].map(([k, a]) => `<button type="button" class="mini" data-tp-gor="${k}|${i + 1}">${a}</button>`).join('')}${l.some(d => d.durum === 'bekler') ? `<button type="button" class="mini" data-tp-kesildi="${i + 1}">Kesildi</button>` : ''}</span></td></tr>`).join('')}</tbody></table>
    <h2 class="araBaslik">Daireler</h2><div class="gr-kaydir"><table class="maliyetTablo tzTablo tpDaire"><thead><tr><th>Daire</th><th>Aynalı</th><th>Durum</th><th>Tarih</th><th>Not</th><th class="tpImza">Teslim alan, imza</th></tr></thead><tbody>${D.map((d, i) => `<tr><td><input type="text" data-tpd="${i}|ad" maxlength="20" value="${kac(d.ad)}" aria-label="Daire numarası"></td><td><input type="checkbox" data-tpd="${i}|ayna"${d.ayna ? ' checked' : ''} aria-label="${kac(d.ad)} aynalı"></td><td><select data-tpd="${i}|durum" aria-label="${kac(d.ad)} durumu">${DAIRE_DURUM.map(([k, a]) => `<option value="${k}"${k === d.durum ? ' selected' : ''}>${a}</option>`).join('')}</select></td><td>${gun(d.tarih)}</td><td><input type="text" data-tpd="${i}|not" maxlength="120" value="${kac(d.not)}" aria-label="${kac(d.ad)} notu"></td><td class="tpImza"></td></tr>`).join('')}</tbody></table></div>
    <details class="yazdirma ykSec"><summary>Daire listesini yeniden kur</summary>${kur}</details>
    <p class="aciklama yazdirma">Etiketteki “D 12”, 12 numaralı dairedir. Levha sayısı her parti kendi içinde kesilecekmiş gibi hesaplanır; parti büyüdükçe fire azalır, ayırmak zorlaşır. Daire numarasını ya da parti sayısını kesimden sonra değiştirmeyin: etiketler değişir. Teslimde bu sayfayı yazdırıp imzalatabilirsiniz.</p></section>`;
  return h;
}
