// Dolabı çizilmeyen işlerin (kapak yenileme ve ölçülü parça) teklif kalemleri. Satış fiyatları ortak fiyat listesindedir ("satis|kapakis|…", "satis|parca|…").
import { kapakListesi } from './kapaklistesi.js';
import { serbestListesi, serbestKesim } from './serbest.js';
import { kapakStili } from './kapaklar.js';
import { islemeKurali, menteseHizalari } from './isleme.js';
import { uretimAyari } from './uretim.js';

export const KAPAK_ISI = 'Kapak yenileme', PARCA_ISI = 'Ölçülü parça';
const yuv = n => Math.round(n * 100) / 100, kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), tl = n => '₺' + n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
// Yeni menteşe adedi: menteşeli her kapağın boyuna göre (işleme kuralıyla aynı sayı)
export function yeniMentese(p) {
  const L = kapakListesi(p), R = islemeKurali(p);
  return L.satir.reduce((t, s) => t + (s.men === 'yok' ? 0 : s.adet * menteseHizalari(s.men === 'sag' ? s.boy2 || s.boy : s.boy, R, s.en, L.kalinlik).length), 0);
}
// [{ grup, anahtar, ad, miktar, birim }]
export function listeKalemleri(p) {
  const out = [];
  if (p?.kapakListe?.teklif && p.kapakListe.satir?.length) {
    const L = kapakListesi(p), tur = uretimAyari(p).kapak, adet = L.satir.reduce((t, s) => t + s.adet, 0), ekle = (k, ad, miktar, birim) => miktar > 0 && out.push({ grup: KAPAK_ISI, anahtar: 'satis|kapakis|' + k, ad, miktar: yuv(miktar), birim });
    ekle(`${kapakStili(L.model).ozel ? 'model' : 'duz'}|${tur}`, `Yeni kapak, ${kapakStili(L.model).ozel ? kapakStili(L.model).ad : 'düz'} (${tur}, ${L.kalinlik} mm, ${adet} adet)`, L.satir.reduce((t, s) => t + Math.max(s.boy, s.boy2 || 0) * s.en * s.adet / 1e6, 0), 'm²');
    if (L.takma) ekle('takma', 'Eski kapağı sökme, yenisini takıp ayarlama', adet, 'kapak');
    if (L.yeniMentese) ekle('mentese', 'Yeni menteşe', yeniMentese(p), 'adet');
    if (L.yeniKulp) ekle('kulp', 'Yeni kulp', adet, 'adet');
  }
  if (p?.serbest?.teklif && p.serbest.satir?.length) {
    const m = new Map(), L = serbestListesi(p), U = uretimAyari(p); let bant = 0;
    for (const s of L.satir) { const tur = s.malzeme === 'Kapak' ? U.kapak : s.malzeme === 'Gövde' ? U.govde : 'Arkalık', k = `${tur}|${s.kalinlik}`; m.set(k, (m.get(k) || 0) + s.boy * s.en * s.adet / 1e6); }
    for (const s of serbestKesim(p)) bant += s.bant * s.adet / 1000;
    for (const [k, a] of m) out.push({ grup: PARCA_ISI, anahtar: 'satis|parca|' + k, ad: `${k.replace('|', ', ')} mm, ölçüye kesilmiş`, miktar: Math.max(0.01, yuv(a)), birim: 'm²' });
    if (bant > 0) out.push({ grup: PARCA_ISI, anahtar: 'satis|parca|bant', ad: 'Kenar bantlama', miktar: Math.max(0.01, yuv(bant)), birim: 'm' });
  }
  return out;
}
// Ölçüden kapak ve Serbest parça sayfalarındaki teklif bölümü. ne: 'kapak' | 'parca'
export function listeTeklifBolumu(p, fiyat = {}, ne = 'kapak') {
  const kapak = ne === 'kapak', acik = kapak ? !!p.kapakListe?.teklif : !!p.serbest?.teklif, L = kapak ? kapakListesi(p) : null, k = listeKalemleri(p).filter(x => x.grup === (kapak ? KAPAK_ISI : PARCA_ISI)), f = a => Math.max(0, Number(fiyat[a]) || 0), top = yuv(k.reduce((t, x) => t + yuv(x.miktar * f(x.anahtar)), 0));
  const kutu = (alan, ad, d) => `<label class="alan onay"><input type="checkbox" data-lt="${ne}|${alan}"${d ? ' checked' : ''}><span>${ad}</span></label>`;
  return `<h2>${kapak ? 'Kapak yenileme teklifi' : 'Parça teklifi'}</h2><div class="kagitAyar ekranda">${kutu('teklif', 'Teklife yaz', acik)}${acik && kapak ? kutu('takma', 'Sökme ve takma bizden', L.takma) + kutu('yeniMentese', 'Menteşeler yenilensin', L.yeniMentese) + kutu('yeniKulp', 'Kulplar yenilensin', L.yeniKulp) : ''}</div>
  ${acik ? `<div class="tabloKap"><table class="pgTablo ltTablo"><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim satış fiyatı (TL)</th><th>Tutar</th></tr></thead><tbody>${k.map(x => `<tr><td>${kac(x.ad)}</td><td>${x.miktar.toLocaleString('tr-TR')} ${x.birim}</td><td><input class="fiyatGiris" type="number" inputmode="decimal" min="0" step="any" data-fiyat="${kac(x.anahtar)}" value="${f(x.anahtar) || ''}" placeholder="0" aria-label="${kac(x.ad)} birim satış fiyatı"></td><td>${f(x.anahtar) ? tl(yuv(x.miktar * f(x.anahtar))) : '—'}</td></tr>`).join('')}<tr><th colspan="3">Toplam (KDV hariç)</th><th>${top ? tl(top) : '—'}</th></tr></tbody></table></div>
  <div class="pgDugme ekranda"><button type="button" class="birincil" data-kl-git="teklif">Teklif dosyasını aç</button></div>` : `<p class="aciklama ekranda">${kapak ? 'Mutfağın dolabı kalıp yalnız kapakları değişecekse işaretleyin: kapaklar, sökme takma, menteşe ve kulp teklife kalem olarak yazılır.' : 'Başkası için ölçüye göre parça kesiyorsanız işaretleyin: metrekare ve bant teklife kalem olarak yazılır.'}</p>`}`;
}
