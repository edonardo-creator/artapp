// Ayırma listesi: levhadan çıkan parça hangi dolabın rafına ya da arabasına konacak; dolap dolap eksik denetimi.
// Donanım reçetesi: hırdavat kalemlerinin atölyede kullanılan markası ve ürün kodu (bütün projelerde ortak: tedarik ayarındaki recete).
import { parcaEtiketleri } from './etiket.js';
import { projeHirdavati } from './maliyet.js';
import { camMalzemeAdi } from './camliste.js';
import { yukBolumu } from './kapakagirlik.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const yer = e => e.modulNo ? { sira: e.modulNo, ad: `No ${e.modulNo}`, tam: `${e.oda ? e.oda + ' · ' : ''}No ${e.modulNo} · ${e.modul}` } : { sira: 1e5, ad: e.modul || 'Serbest', tam: `${e.oda ? e.oda + ' · ' : ''}${e.modul || 'Serbest parça'}` };

// { levhalar: [{ ad, parcalar: [{ no, ad, boy, en, yer, tam }] }], dolaplar: [{ ad, parcalar: [{ no, ad, boy, en, levha }] }] }
export function ayirmaListesi(p) {
  const { etiketler } = parcaEtiketleri(p), L = new Map(), D = new Map();
  for (const e of etiketler) {
    const malz = camMalzemeAdi(e), la = `${malz}|${e.levha}`, y = yer(e), da = y.tam;
    (L.get(la) || L.set(la, { malzeme: malz, renk: e.renk, levha: e.levha, sayi: e.levhaSayisi, parcalar: [] }).get(la)).parcalar.push({ no: e.no, ad: e.ad, boy: e.boy, en: e.en, bant: (e.bant || []).filter(Boolean).length, yer: y.ad, tam: y.tam });
    (D.get(da) || D.set(da, { ad: y.tam, sira: y.sira, oda: e.oda || '', parcalar: [] }).get(da)).parcalar.push({ no: e.no, ad: e.ad, boy: e.boy, en: e.en, kalinlik: e.kalinlik, levha: e.levha ? `${malz} · ${e.levha}` : '—' });
  }
  return { sayi: etiketler.length, levhalar: [...L.values()], dolaplar: [...D.values()].sort((a, b) => a.oda.localeCompare(b.oda, 'tr') || a.sira - b.sira || a.ad.localeCompare(b.ad, 'tr')) };
}
export function ayirmaSayfa(p) {
  const A = ayirmaListesi(p), tarih = new Date().toLocaleDateString('tr-TR'), bas = ad => `<header><h1>${kac(p.ad)}<small>${ad}</small></h1><span>${A.sayi} parça · ${tarih}</span></header>`;
  if (!A.sayi) return `<section class="sayfa">${bas('Ayırma listesi')}<p class="aciklama">Bu projede levha parçası yok.</p></section>`;
  return `<section class="sayfa maliyet ayirma">${bas('Ayırma listesi · levha levha')}<p class="aciklama">Levha makineden inince parçalar bu sırayla ayrılır. <b>No</b> etiketteki parça numarası, <b>Yeri</b> parçanın konacağı dolabın rafı ya da arabasıdır.</p>
    ${A.levhalar.map(l => `<div class="ay-grup"><h2 class="araBaslik">${l.renk ? `<i class="renkKutu" style="background:${kac(l.renk)}"></i>` : ''}${kac(l.malzeme)} · ${l.levha ? `levha ${l.levha} / ${l.sayi}` : 'levhaya sığmayan'}</h2><table class="maliyetTablo"><thead><tr><th></th><th>No</th><th>Parça</th><th>Ölçü</th><th>Bant</th><th>Yeri</th></tr></thead><tbody>${l.parcalar.map(x => `<tr><td class="ay-kutu">☐</td><td><b>${x.no}</b></td><td>${kac(x.ad)}</td><td>${x.boy} × ${x.en}</td><td>${x.bant ? x.bant + ' kenar' : '—'}</td><td><b title="${kac(x.tam)}">${kac(x.yer)}</b></td></tr>`).join('')}</tbody></table></div>`).join('')}</section>
  <section class="sayfa maliyet ayirma">${bas('Ayırma listesi · dolap dolap')}<p class="aciklama">Toplamaya başlamadan dolabın bütün parçaları yerinde mi, buradan bakılır.</p>
    ${A.dolaplar.map(d => `<div class="ay-grup"><h2 class="araBaslik">${kac(d.ad)} · ${d.parcalar.length} parça</h2><table class="maliyetTablo"><thead><tr><th></th><th>No</th><th>Parça</th><th>Ölçü</th><th>Levha</th></tr></thead><tbody>${d.parcalar.map(x => `<tr><td class="ay-kutu">☐</td><td><b>${x.no}</b></td><td>${kac(x.ad)}</td><td>${x.boy} × ${x.en} × ${x.kalinlik}</td><td>${kac(x.levha)}</td></tr>`).join('')}</tbody></table></div>`).join('')}</section>`;
}

export const receteYazi = r => [r?.marka, r?.kod].filter(Boolean).join(' ');
export function receteAyari(h) {
  const o = {}; for (const [k, v] of Object.entries(h && typeof h === 'object' ? h : {}).slice(0, 600)) { const marka = String(v?.marka || '').trim().slice(0, 40), kod = String(v?.kod || '').trim().slice(0, 40); if (marka || kod) o[String(k).slice(0, 120)] = { marka, kod }; } return o;
}
export function receteSayfa(p, recete = {}) {
  const l = projeHirdavati(p).filter(k => !k.anahtar.startsWith('aksesuar|')), dolu = l.filter(k => recete[k.anahtar]).length, g = (k, a, ad, ph) => `<input type="text" data-recete="${kac(k.anahtar)}|${a}" value="${kac(recete[k.anahtar]?.[a] || '')}" placeholder="${ph}" maxlength="40" aria-label="${kac(k.ad)} ${ad}">`;
  return `<section class="sayfa maliyet recete"><header><h1>Donanım reçetesi<small>${kac(p.ad)}</small></h1><span>${dolu} / ${l.length} kalemin ürünü yazılı</span></header>
    <p class="aciklama">Çizimdeki her donanımın yerine atölyede hangi ürünü kullandığınızı bir kez yazın. Marka ve kod bütün projelerde geçerlidir; tedarikçi siparişinde, mesajında ve montaj şablonunda kalemin yanında görünür.</p>
    ${l.length ? `<div class="tabloKap"><table class="maliyetTablo"><thead><tr><th>Donanım</th><th class="sag">Bu işte</th><th>Marka</th><th>Ürün kodu</th></tr></thead><tbody>${l.map(k => `<tr><td>${kac(k.ad)}</td><td class="sag">${String(k.miktar).replace('.', ',')} ${kac(k.birim)}</td><td>${g(k, 'marka', 'markası', 'marka')}</td><td>${g(k, 'kod', 'kodu', 'kod')}</td></tr>`).join('')}</tbody></table></div>` : '<p>Bu projede donanım yok. Dolap ekleyince kalemleri burada görünür.</p>'}
    ${yukBolumu(p)}</section>`;
}
