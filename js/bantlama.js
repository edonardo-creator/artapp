// Bantlama listesi: hangi parçanın hangi kenarına hangi bant, renk renk; metre, rulo ve makineye girmeyecek küçük parçalar.
// Ölçüler çizimdeki bitmiş ölçülerdir; bant kalınlığı yazılırsa parçanın bantsız (kesilecek) ölçüsü de yazılır.
import { odaGorunumleri } from './odalar.js';
import { kesimListesi, bantSema, BANT_YAZI } from './kesim.js';
import { parcaEtiketleri } from './etiket.js';
import { BANTSIZ_KAPAK } from './uretim.js';
import { kenarSay } from './serbest.js';
import { projeAyarla } from './moduller.js';

const sinir = (v, az, cok, d) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) && n >= az && n <= cok ? Math.round(n * 10) / 10 : d; };
export const bantAyari = p => { const a = p?.ayar?.bantlama || {}; return { govde: sinir(a.govde, 0, 3, 0), kapak: sinir(a.kapak, 0, 3, 0), uc: sinir(a.uc, 0, 200, 60), rulo: sinir(a.rulo, 10, 500, 100), kisa: sinir(a.kisa, 50, 400, 150), dar: sinir(a.dar, 30, 200, 70) }; };
const EN = [22, 28, 36, 42, 45, 54, 65, 100];
export const bantEni = k => EN.find(e => e >= k + 3) || Math.ceil(k + 4); // bant levhadan en az 3 mm geniş olur, fazlası tıraşlanır
// Bantlanan kenarlar: { boy, en } sayısı. Boşta kalan ölçü bandın toplam metresinden bulunur (L raf gibi)
export function bantKenar(s) {
  if (s.kn) return kenarSay(s.kn);
  if (s.malzeme === 'Kapak') { const k = { boy: 2, en: 2 }; if (s.kb >= 0) k[s.kb < 2 ? 'boy' : 'en']--; return k; }
  return s.ad === 'L raf' || /^Kavisli /.test(s.ad) ? null : s.yb === 1 ? { boy: 2, en: 0 } : s.yb ? { boy: 1, en: 1 } : { boy: 1, en: 0 };
}
export function bantPlani(p) {
  const A = bantAyari(p), G = new Map(), { etiketler } = parcaEtiketleri(p), ad = (m, r, k, a, b, e) => [m, r, k, a, b, e].join('|'), E = new Map();
  for (const e of etiketler) { const k = ad(e.malzeme, e.renk, e.kalinlik, e.ad, e.boy, e.en); (E.get(k) || E.set(k, []).get(k)).push(e.no); }
  projeAyarla(p.ayar);
  for (const o of odaGorunumleri(p)) for (const s of kesimListesi(o.proje).satirlar) {
    if (!s.bant || (s.malzeme === 'Kapak' && !s.kn && BANTSIZ_KAPAK.has(s.tur))) continue;
    const a = [s.malzeme, s.renk, s.kalinlik].join('|'), g = G.get(a) || G.set(a, { malzeme: s.malzeme, renk: s.renk, kalinlik: s.kalinlik, bantEn: bantEni(s.kalinlik), parca: new Map() }).get(a);
    const k = [s.ad, s.boy, s.en, s.kb, s.yb, s.kn].join('|'), v = g.parca.get(k);
    if (v) { v.adet += s.adet; v.bant += s.bant; } else g.parca.set(k, { ...s, no: E.get(ad(s.malzeme, s.renk, s.kalinlik, s.ad, s.boy, s.en)) || [] });
  }
  projeAyarla(p.ayar);
  const gruplar = [...G.values()].map(g => {
    const t = A[g.malzeme === 'Kapak' ? 'kapak' : 'govde'];
    const parca = [...g.parca.values()].map(s => {
      const k = bantKenar(s), kenar = k ? k.boy + k.en : 2, kes = k && t ? [s.boy - k.en * t, s.en - k.boy * t].map(v => Math.round(v * 10) / 10) : null;
      const kucuk = k && ((k.boy && s.boy < A.kisa) || (k.en && s.en < A.kisa) ? 'kısa' : k.boy && s.en < A.dar || k.en && s.boy < A.dar ? 'dar' : ''); // kenarı kısa ya da makinede tutunacak eni az
      return { ...s, kenar, kes, kucuk: kucuk || '' };
    }).sort((a, b) => b.boy - a.boy || b.en - a.en);
    const net = parca.reduce((x, s) => x + s.bant, 0) / 1000, metre = net + parca.reduce((x, s) => x + s.adet * s.kenar * A.uc, 0) / 1000;
    return { ...g, parca, net, metre: Math.ceil(metre), rulo: Math.ceil(metre / A.rulo), adet: parca.reduce((x, s) => x + s.adet, 0) };
  });
  return { ayar: A, gruplar };
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), say = v => Number(v).toLocaleString('tr-TR', { maximumFractionDigits: 1, useGrouping: false });
const nolar = l => { const o = []; for (const n of [...new Set(l)].sort((a, b) => a - b)) { const s = o[o.length - 1]; if (s && s[1] === n - 1) s[1] = n; else o.push([n, n]); } return o.map(([a, b]) => a === b ? a : `${a}–${b}`).join(', '); };
export function bantSayfa(p, firma = {}, renkAdi = r => r) {
  const { ayar: A, gruplar } = bantPlani(p), b = p.bilgi || {}, tarih = new Date().toLocaleDateString('tr-TR'), alan = (k, ad, br, az, cok, adim = 1) => `<label class="alan"><span>${ad}</span><input type="number" data-bn="${k}" value="${A[k]}" min="${az}" max="${cok}" step="${adim}" inputmode="decimal"><em>${br}</em></label>`;
  const bas = `<header><h1>${kac(p.ad)}<small>${kac(b.musteri || '')}</small></h1><span>Bantlama listesi</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  const form = `<form class="kagitAyar yazdirma" onsubmit="return false">${alan('govde', 'Gövde bandı kalınlığı', 'mm', 0, 3, 0.1)}${alan('kapak', 'Kapak bandı kalınlığı', 'mm', 0, 3, 0.1)}${alan('uc', 'Kenar başına fire', 'mm', 0, 200)}${alan('rulo', 'Rulo', 'm', 10, 500)}${alan('kisa', 'Makineye giren en kısa kenar', 'mm', 50, 400)}${alan('dar', 'Makineye giren en dar parça', 'mm', 30, 200)}</form>`;
  if (!gruplar.length) return `<section class="sayfa maliyet bantlama">${bas}${form}<p class="aciklama">Bu projede bantlanacak parça yok.</p></section>`;
  const rk = r => r ? `<i class="renkKutu" style="background:${kac(r)}"></i>` : '', kucuk = gruplar.flatMap(g => g.parca.filter(s => s.kucuk));
  return `<section class="sayfa maliyet bantlama">${bas}${form}
    <div class="tabloKap"><table class="maliyetTablo"><thead><tr><th>Bant</th><th class="sag">Bant eni</th><th class="sag">Parça</th><th class="sag">Net</th><th class="sag">Fireyle</th><th class="sag">Rulo</th></tr></thead><tbody>${gruplar.map(g => `<tr><td>${rk(g.renk)}${kac(g.malzeme)} · ${kac(renkAdi(g.renk) || 'renk seçilmedi')}, ${g.kalinlik} mm levha</td><td class="sag">${g.bantEn} mm</td><td class="sag">${g.adet}</td><td class="sag">${say(g.net)} m</td><td class="sag"><b>${g.metre} m</b></td><td class="sag">${g.rulo}</td></tr>`).join('')}</tbody></table></div>
    ${kucuk.length ? `<p><b>${kucuk.reduce((t, s) => t + s.adet, 0)} küçük parça makineye girmeyebilir.</b> Listede “elle” yazar: uzun şeritken bantlayıp sonra boyuna kesin ya da ütüyle elde yapıştırın.</p>` : ''}
    <p class="aciklama">Dört kenarı bantlanan parçada önce kısa kenarları, sonra uzun kenarları bantlayın; uzun bant kısa bandın ucunu örter. Kısa kenar ve dar parça sınırını makinenizin kitabından yazın.
      <b>Kesilecek ölçü:</b> programdaki bütün ölçüler bitmiş ölçüdür. Kesim planı, ölçü listesi ve CNC programı bant kalınlığını düşmez. Bant kalınlığını yazarsanız burada düşülmüş ölçü görünür; makineniz bantlamadan önce kenarı tıraşlıyorsa tıraşladığı kadarını geri ekleyin.</p></section>
    ${gruplar.map(g => `<section class="sayfa maliyet bantlama">${bas}<h2 class="araBaslik">${rk(g.renk)}${kac(g.malzeme)} · ${kac(renkAdi(g.renk) || 'renk seçilmedi')} · ${g.kalinlik} mm · bant ${g.bantEn} mm</h2>
      <div class="tabloKap"><table class="maliyetTablo tzTablo"><thead><tr><th>✓</th><th>Etiket no</th><th>Parça</th><th>Bitmiş ölçü</th>${g.parca.some(s => s.kes) ? '<th>Kesilecek</th>' : ''}<th>Adet</th><th>Bantlanacak kenar</th></tr></thead><tbody>${g.parca.map(s => `<tr><td><i class="bnKutu"></i></td><td>${nolar(s.no) || '—'}</td><td>${kac(s.ad)}${s.kucuk ? ` <b class="eksik">elle (${s.kucuk})</b>` : ''}</td><td>${s.boy} × ${s.en}</td>${g.parca.some(x => x.kes) ? `<td>${s.kes ? s.kes.map(say).join(' × ') : '—'}</td>` : ''}<td><b>${s.adet}</b></td><td>${bantSema(s)} ${kac(BANT_YAZI(s))}</td></tr>`).join('')}</tbody></table></div></section>`).join('')}`;
}
