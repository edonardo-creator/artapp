// Atölye panosu: açık işler hangi aşamada, haftada kaç parça çıkıyor, makinede ne kadar iş bekliyor, hangi levhadan ne kadar gidiyor.
// Veri iş takibinden (istakip.js), üretim takibindeki işaretlerden (uretimtakip.js) ve kesim planından gelir.
import { isBilgisi, DURUM_ADI } from './istakip.js';
import { uretimDurumu, ASAMALAR } from './uretimtakip.js';
import { kesimPlani } from './kesimplan.js';
import { SURE_DK, GUNLUK_SAAT } from './sure.js';
import { camMalzemeAdi } from './camliste.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (n, b = 1) => (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
const gunEkle = (g, n) => { const t = new Date(g + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10); };
export const haftaBasi = g => gunEkle(g, -((new Date(g + 'T12:00:00Z').getUTCDay() + 6) % 7)); // pazartesi
const gunYazi = g => new Date(g + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', timeZone: 'UTC' });

// kayitlar: [{ id, ad, musteri, proje }]; hiz: atölyenin üretim süresi katsayısı (100 = ortalama)
export function panoVerisi(kayitlar, bugun, { hiz = 100, haftaSayisi = 8 } = {}) {
  const buHafta = haftaBasi(bugun), haftalar = Array.from({ length: haftaSayisi }, (_, i) => ({ bas: gunEkle(buHafta, (i - haftaSayisi + 1) * 7), kesim: 0, bant: 0, delik: 0, paket: 0 })), H = new Map(haftalar.map(h => [h.bas, h]));
  const isler = [], levha = new Map();
  for (const k of kayitlar) {
    const is = isBilgisi(k.proje);
    for (const [g, s] of Object.entries(is.gunluk || {})) { const h = H.get(haftaBasi(g)); if (h) for (const [a] of ASAMALAR) h[a] += s[a] || 0; }
    if (!['onay', 'uretim'].includes(is.durum)) continue;
    let U, plan; try { U = uretimDurumu(k.proje); plan = kesimPlani(k.proje); } catch { continue; }
    if (!U.liste.length) continue;
    const L = plan.gruplar.reduce((t, g) => t + g.levhalar.length, 0), kes = U.ozet[0], kalanOran = kes.toplam ? 1 - kes.yapilan / kes.toplam : 0, bas = ASAMALAR.findIndex(([a]) => { const o = U.ozet.find(x => x.asama === a); return o.yapilan < o.toplam; });
    isler.push({ id: k.id, ad: k.musteri || k.ad || 'Adsız', durum: is.durum, parca: U.liste.length, ozet: U.ozet, asama: bas < 0 ? 'bitti' : ASAMALAR[bas][0], levha: L, makineDk: Math.round(L * SURE_DK.levha * hiz / 100 * kalanOran), montaj: is.tarih.montaj || '' });
    for (const g of plan.gruplar) { if (!g.levhalar.length || kalanOran <= 0) continue; const ad = camMalzemeAdi(g), x = levha.get(ad) || levha.set(ad, { ad, renk: g.renk, levha: 0, fire: 0, isler: new Set() }).get(ad); x.levha += g.levhalar.length; x.fire += g.fire * g.levhalar.length; x.isler.add(k.id); }
  }
  isler.sort((a, b) => (a.montaj || '9').localeCompare(b.montaj || '9') || a.ad.localeCompare(b.ad, 'tr'));
  const l = [...levha.values()].map(({ isler: s, ...x }) => ({ ...x, is: s.size, fire: Math.round(x.fire / x.levha) })).sort((a, b) => b.levha - a.levha), top = l.reduce((t, x) => t + x.levha, 0), dk = isler.reduce((t, x) => t + x.makineDk, 0);
  const dolu = haftalar.slice(0, -1).filter(h => h.paket > 0), ort = dolu.length ? Math.round(dolu.reduce((t, h) => t + h.paket, 0) / dolu.length) : 0, kalan = isler.reduce((t, x) => t + x.parca - x.ozet.at(-1).yapilan, 0);
  return { isler, haftalar, levhalar: l, levhaToplam: top, fire: top ? Math.round(l.reduce((t, x) => t + x.fire * x.levha, 0) / top) : 0, makineDk: dk, makineGun: dk ? Math.max(.1, Math.round(dk / 60 / GUNLUK_SAAT * 10) / 10) : 0, kalanParca: kalan, haftaOrt: ort };
}

const SUTUN = [['kesim', 'Kesilecek'], ['bant', 'Bantlanacak'], ['delik', 'Delinecek'], ['paket', 'Paketlenecek'], ['bitti', 'Montaja hazır']];
export function panoSayfa(V, firma = {}, { bugun }) {
  const kutu = (b, d, a = '') => `<div class="gr-kutu"><small>${b}</small><b>${d}</b>${a ? `<small>${a}</small>` : ''}</div>`, enCok = Math.max(1, ...V.haftalar.map(h => Math.max(h.kesim, h.paket)));
  const cubuk = (n, s) => n > 0 ? `<span class="gr-cubuk ${s}" style="width:${Math.round(n / enCok * 100)}%"></span>` : '';
  const kart = x => { const y = x.ozet.at(-1), oran = Math.round(x.ozet.reduce((t, o) => t + o.yapilan, 0) / Math.max(1, x.ozet.reduce((t, o) => t + o.toplam, 0)) * 100), gec = x.montaj && x.montaj < bugun; return `<button type="button" class="pn-kart${gec ? ' gec' : ''}" data-pn-is="${kac(x.id)}"><b>${kac(x.ad)}</b><span class="pn-dolu"><i style="width:${oran}%"></i></span><small>${x.parca} parça · ${x.levha} levha · %${oran}${y.yapilan ? ` · ${y.yapilan} paketli` : ''}</small>${x.montaj ? `<small>${gec ? 'Montaj günü geçti: ' : 'Montaj '}${gunYazi(x.montaj)}</small>` : ''}</button>`; };
  return `<section class="sayfa maliyet pano"><header><h1>Atölye panosu<small>${kac(firma.ad || '')}</small></h1><span>${new Date(bugun + 'T12:00:00Z').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })}</span></header>
    <div class="gr-kutular">${kutu('Açık iş', V.isler.length, 'onaylanan ve üretimde')}${kutu('Paketlenmeyi bekleyen', V.kalanParca + ' parça', V.haftaOrt ? `haftada ortalama ${V.haftaOrt} parça paketleniyor` : '')}${kutu('Makinede bekleyen', V.makineDk ? `${sayi(V.makineDk / 60)} saat` : '—', V.makineDk ? `yaklaşık ${sayi(V.makineGun)} iş günü` : '')}${kutu('Kesilecek levha', V.levhaToplam || '—', V.levhaToplam ? `ortalama fire %${V.fire}` : '')}</div>
    <h2 class="araBaslik">İşler hangi aşamada</h2>
    ${V.isler.length ? `<div class="pn-akis">${SUTUN.map(([a, ad]) => { const l = V.isler.filter(x => x.asama === a); return `<div class="pn-sutun"><h3>${ad} <small>${l.length}</small></h3>${l.map(kart).join('') || '<p>—</p>'}</div>`; }).join('')}</div>` : '<p class="aciklama">Onaylanmış ya da üretimde iş yok. İşin durumunu “Projeler › İş” penceresinden “Onaylandı” yapınca burada görünür.</p>'}
    <h2 class="araBaslik">Haftalık üretim</h2><table class="maliyetTablo"><thead><tr><th>Hafta</th>${ASAMALAR.map(a => `<th class="sag">${a[1]}</th>`).join('')}<th class="pn-cubukH"></th></tr></thead><tbody>${V.haftalar.slice().reverse().map((h, i) => `<tr><td>${i ? gunYazi(h.bas) + ' haftası' : 'Bu hafta'}</td>${ASAMALAR.map(([a]) => `<td class="sag">${h[a] || '—'}</td>`).join('')}<td class="pn-cubukH">${cubuk(h.kesim, 'gr-teslim')}${cubuk(h.paket, 'gr-tahsilat')}</td></tr>`).join('')}</tbody></table>
    <p class="gr-anahtar"><span class="gr-cubuk gr-teslim"></span> kesilen <span class="gr-cubuk gr-tahsilat"></span> paketlenen parça</p>
    <h2 class="araBaslik">Kesilecek levhalar</h2>${V.levhalar.length ? `<table class="maliyetTablo"><thead><tr><th>Levha</th><th class="sag">Adet</th><th class="sag">Fire</th><th class="sag">Kaç işte</th></tr></thead><tbody>${V.levhalar.map(x => `<tr><td>${x.renk ? `<i class="renkKutu" style="background:${kac(x.renk)}"></i>` : ''}${kac(x.ad)}</td><td class="sag">${x.levha}</td><td class="sag">%${x.fire}</td><td class="sag">${x.is}</td></tr>`).join('')}</tbody></table>` : '<p class="aciklama">Kesim bekleyen levha yok.</p>'}
    <p class="aciklama">Haftalık sayılar “Üretim takibi” sayfasında ya da karekod okutularak işaretlenen parçalardan toplanır; bu sayım 23 Aralık 2026 güncellemesiyle başladı, önceki işaretlerin günü bilinmediği için haftalara yazılmaz. Makine süresi levha başına ${SURE_DK.levha} dakika üzerinden tahmindir, takvimdeki üretim süresi yüzdesiyle değişir. Kesimi süren işte levhaların tamamı listelenir.</p></section>`;
}
