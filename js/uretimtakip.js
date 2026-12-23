// Üretim takibi: parça etiketleri aşama aşama işaretlenir (kesildi, bantlandı, delindi, paketlendi).
// Atölyede telefonla etiketteki karekod okutulur ya da etiket numarası yazılır; işaretler projenin iş bilgisinde durur (P.is.uretim).
import { parcaEtiketleri } from './etiket.js';
import { parcaCoz } from './parcakodu.js';
import { isBilgisi } from './istakip.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const ASAMALAR = [['kesim', 'Kesildi', 1], ['bant', 'Bantlandı', 2], ['delik', 'Delindi', 4], ['paket', 'Paketlendi', 8]];
const BIT = Object.fromEntries(ASAMALAR.map(a => [a[0], a[2]]));
const bantli = e => (e.bant || []).some(Boolean);

// Projenin etiketleri ve her birinin aşamaları
export function uretimDurumu(p) {
  const is = isBilgisi(p), { etiketler } = parcaEtiketleri(p);
  const liste = etiketler.map(e => ({ no: e.no, ad: e.ad, modulNo: e.modulNo, modul: (e.oda ? e.oda + ' · ' : '') + (e.modul || 'Serbest parça'), boy: e.boy, en: e.en, kalinlik: e.kalinlik,
    bant: bantli(e), durum: is.uretim[e.no] || 0 }));
  // bandı olmayan parçada bant aşaması sayılmaz
  const gerekli = (x, a) => a !== 'bant' || x.bant;
  const ozet = ASAMALAR.map(([a, ad, b]) => { const g = liste.filter(x => gerekli(x, a)); return { asama: a, ad, toplam: g.length, yapilan: g.filter(x => x.durum & b).length }; });
  const bitti = liste.length > 0 && liste.every(x => x.durum & BIT.paket);
  return { liste, ozet, bitti };
}

// Okutulan karekodun ya da yazılan numaranın hangi etikete ait olduğu: { no } ya da { hata }
export function etiketBul(p, metin, liste = uretimDurumu(p).liste) {
  const t = String(metin || '').trim();
  if (/^\d{1,5}$/.test(t)) { const e = liste.find(x => x.no === Number(t)); return e ? { no: e.no } : { hata: `Bu işte ${t} numaralı etiket yok.` }; }
  const rakam = t.includes('#') ? t.slice(t.lastIndexOf('#') + 1) : t;
  const v = /^\d{21,}$/.test(rakam) ? parcaCoz(rakam) : null;
  if (!v) return { hata: 'Karekod okunamadı ya da bir parça etiketi değil.' };
  const e = liste.find(x => x.no === v.no);
  if (!e || e.boy !== v.boy || e.en !== v.en) return { hata: `Okutulan etiket (No ${v.no}, ${v.boy} × ${v.en}) bu işe ait değil. Doğru işi açın.` };
  return { no: e.no };
}

// Aşama işaretlemek: yeni uretim nesnesi (is.uretim değiştirilmez). acik false ise işaret kaldırılır.
export function asamaIsaretle(uretim, no, asama, acik = true) {
  const b = BIT[asama], u = { ...uretim }, v = (u[no] || 0);
  if (!b) return u;
  const y = acik ? v | b : v & ~b;
  if (y) u[no] = y; else delete u[no];
  return u;
}

export function uretimSayfa(p, firma = {}, { asama = 'kesim', son = null, kamera = false } = {}) {
  const U = uretimDurumu(p), b = BIT[asama] || 1, adi = Object.fromEntries(ASAMALAR.map(a => [a[0], a[1]]));
  const gruplar = [];
  for (const x of U.liste) { let g = gruplar.find(y => y.modul === x.modul && y.modulNo === x.modulNo); if (!g) gruplar.push(g = { modul: x.modul, modulNo: x.modulNo, liste: [] }); g.liste.push(x); }
  const satir = x => `<tr class="${x.durum & b ? 'tamam' : ''}"><td><b>${x.no}</b></td><td>${kac(x.ad)}<small>${x.boy} × ${x.en} × ${x.kalinlik}</small></td>${ASAMALAR.map(([a, ad, bit]) =>
    a === 'bant' && !x.bant ? '<td class="ut-yok" title="Bandı yok">—</td>' : `<td><input type="checkbox" data-ut-isaret="${x.no}|${a}"${x.durum & bit ? ' checked' : ''} aria-label="${x.no} ${ad}"></td>`).join('')}</tr>`;
  return `<section class="sayfa maliyet uretimTakip"><header><h1>Üretim takibi<small>${kac([p.ad, p.bilgi?.musteri].filter(Boolean).join(' · '))}</small></h1><span>${U.liste.length} parça${U.bitti ? '<br><b>Hepsi paketlendi</b>' : ''}</span></header>
    <div class="ut-asamalar yazdirma" role="group" aria-label="Hangi aşamadasınız">${ASAMALAR.map(([a, ad]) => `<button type="button" data-ut-asama="${a}" class="${a === asama ? 'secili' : ''}" aria-pressed="${a === asama}">${ad}</button>`).join('')}</div>
    <div class="ut-okut yazdirma">${kamera ? '<button type="button" class="ana" data-ut-okut="1">Karekod okut</button>' : ''}
      <label class="alan"><span>Etiket no</span><input type="text" inputmode="numeric" autocomplete="off" data-ut-no="1" placeholder="ör. 12" aria-label="Etiket numarası"></label>
      <button type="button" data-ut-yaz="1">${kac(adi[asama])} olarak işaretle</button></div>
    ${son ? `<p class="ut-son ${son.hata ? 'hata' : 'tamam'}" role="status">${kac(son.hata || son.yazi)}</p>` : ''}
    <div class="ut-ozet">${U.ozet.map(o => `<div><span>${o.ad}</span><b>${o.yapilan} / ${o.toplam}</b><i style="width:${o.toplam ? Math.round(o.yapilan / o.toplam * 100) : 0}%"></i></div>`).join('')}</div>
    <p class="yazdirma"><button type="button" class="mini" data-ut-hepsi="${asama}">Bütün parçaları “${kac(adi[asama])}” işaretle</button> <button type="button" class="mini" data-mk-ac="yeniden">Bozulan parçayı yeniden kes</button></p>
    ${gruplar.map(g => `<h2 class="araBaslik">${g.modulNo ? `No ${g.modulNo} · ` : ''}${kac(g.modul)}</h2>
      <table class="maliyetTablo utTablo"><thead><tr><th>Etiket</th><th>Parça</th>${ASAMALAR.map(a => `<th>${a[1]}</th>`).join('')}</tr></thead><tbody>${g.liste.map(satir).join('')}</tbody></table>`).join('') || '<p class="aciklama">Bu projede kesilecek parça yok.</p>'}
    <p class="aciklama">Önce bulunduğunuz aşamayı seçin (ör. Bantlandı), sonra parçanın etiketindeki karekodu okutun ya da etiket numarasını yazın. İşaretler projeyle kaydedilir; ortak depoda atölyedeki öbür cihazlarda da görünür. Etiket numaraları proje değişince değişebilir: üretime başladıktan sonra dolap eklemeyin.</p></section>`;
}
