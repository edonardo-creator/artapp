// Bozulan ya da eksik çıkan parçayı yeniden kesmek: parçalar etiket numarasıyla işaretlenir (P.is.yeniden), önce artık stoğunda yer aranır,
// etiket ve CNC makine dosyası yalnızca bu parçalar için çıkar. Parçanın kimliği etiketin numarası değil kendisidir (ölçü, malzeme, dolap):
// çizim sonradan değişse de doğru parça bulunur, bulunamazsa söylenir.
import { projeAyarla } from './moduller.js';
import { planAyari, grupAyari, yerlestir, levhaSvg, levhaAnahtari, parcaYonu, programAdi, CNC_PAY } from './kesimplan.js';
import { parcaEtiketleri, etiketSvg } from './etiket.js';
import { cncParcalari } from './islemefoy.js';
import { islemOzeti } from './isleme.js';
import { camMalzemeAdi } from './camliste.js';
import { MAKINE } from './makinekodu.js';
import { isBilgisi } from './istakip.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const NEDENLER = [['kirik', 'Kırıldı / çizildi'], ['yanlis', 'Yanlış kesildi'], ['eksik', 'Eksik çıktı'], ['olcu', 'Ölçü tutmadı']];
const NEDEN_ADI = Object.fromEntries(NEDENLER);
const anahtar = s => [s.malzeme, s.tur || '', s.renk, s.kalinlik, s.ad, s.boy, s.en].join('|');
export const kalemYap = (e, id, neden, tarih) => ({ id, no: e.no, malzeme: e.malzeme, tur: e.tur || '', renk: e.renk, kalinlik: e.kalinlik, ad: e.ad, boy: e.boy, en: e.en, modulNo: e.modulNo || 0, modul: e.modul || '', oda: e.oda || '', neden, tarih, bitti: '' });

// Bekleyen kalemlerin çizimdeki karşılığı: { kalem, etiket, e (cncParcalari öğesi) }; karşılığı yoksa etiket boştur
export function yenidenCoz(p, kalemler, etiketler = parcaEtiketleri(p).etiketler) {
  const havuz = new Map(); for (const e of cncParcalari(p)) { if (e.kalan) continue; const k = anahtar(e.s); (havuz.get(k) || havuz.set(k, []).get(k)).push(e); }
  projeAyarla(p.ayar);
  // aynı ölçülü parçalarda sıra: etiketin n'incisi parçanın n'incisidir (etiket ve makine dosyası da böyle eşler)
  const sayac = new Map(), sira = new Map(), kullanilan = new Set();
  for (const t of [...etiketler].sort((a, b) => a.no - b.no)) { const k = anahtar(t), n = sayac.get(k) || 0; sayac.set(k, n + 1); sira.set(t.no, n); }
  const ayni = (t, k) => anahtar(t) === anahtar(k) && (t.modulNo || 0) === k.modulNo && (t.oda || '') === k.oda && !kullanilan.has(t.no);
  return kalemler.map(kalem => {
    const etiket = etiketler.find(t => t.no === kalem.no && ayni(t, kalem)) || etiketler.find(t => ayni(t, kalem)) || null;
    if (!etiket) return { kalem, etiket: null, e: null };
    kullanilan.add(etiket.no);
    const l = havuz.get(anahtar(etiket)) || [], n = l[sira.get(etiket.no)];
    return { kalem, etiket, e: n && (n.no || 0) === (etiket.modulNo || 0) ? n : l.find(x => (x.no || 0) === (etiket.modulNo || 0)) || null };
  });
}

// Yeniden kesilecek parçaların planı. stok: artık stoğu; başka işe ayrılmış artık kullanılmaz.
// Önce hepsini alan en küçük artık, yoksa artıklar büyükten küçüğe, kalan yeni levhaya.
export function yenidenPlani(p, cozulen, stok = []) {
  const a0 = planAyari(p), ayar = { ...a0, testere: Math.max(a0.testere, CNC_PAY.freze), kenar: Math.max(a0.kenar, MAKINE.kenar) }, m = new Map();
  for (const x of cozulen) { const s = x.etiket; if (!s) continue; const k = levhaAnahtari(s); (m.get(k) || m.set(k, []).get(k)).push(s); }
  let sira = 0;
  const gruplar = [...m.entries()].map(([k, l]) => {
    const g = { malzeme: l[0].malzeme, tur: l[0].tur || '', renk: l[0].renk, kalinlik: l[0].kalinlik, ad: l[0].malzeme, anahtar: k, olcu: (({ boy, en }) => ({ boy, en }))(grupAyari(ayar, k)) };
    const yon = parcaYonu(ayar, g), don = yon === 'serbest' || (yon === 'kapak' && g.malzeme !== 'Kapak');
    let kalan = l.map(s => ({ ad: String(s.no), boy: s.boy, en: s.en, adet: 1, don }));
    const uygun = stok.filter(a => levhaAnahtari(a) === k && (!a.proje || a.proje === p.id)).sort((x, y) => x.boy * x.en - y.boy * y.en), stokLevha = [];
    const dene = a => yerlestir(kalan, { ...ayar, boy: a.boy, en: a.en }), koy = (a, lv) => { const kon = new Set(lv.konan.map(c => c.ad)); kalan = kalan.filter(s => !kon.has(s.ad)); stokLevha.push({ ...lv, stok: a.id, olcu: { boy: a.boy, en: a.en }, doluluk: Math.round(lv.dolu / (a.boy * a.en / 1e6) * 100) }); };
    const tam = uygun.map(a => [a, dene(a)]).find(([, y]) => y.levhalar.length === 1 && !y.sigmayan.length);
    if (tam) koy(tam[0], tam[1].levhalar[0]);
    else for (const a of [...uygun].reverse()) { if (!kalan.length) break; const y = dene(a); if (y.levhalar.length) koy(a, y.levhalar.reduce((e, x) => x.dolu > e.dolu ? x : e)); }
    const y = kalan.length ? yerlestir(kalan, grupAyari(ayar, k)) : { levhalar: [], sigmayan: [] };
    for (const lv of [...y.levhalar, ...stokLevha]) { lv.program = programAdi(p, g, ++sira).replace(/-L(\d+)/, '-Y$1'); for (const c of lv.konan) { const s = l.find(q => String(q.no) === c.ad); c.no = s.no; c.ad = s.ad; } }
    return { ...g, levhalar: y.levhalar, stokLevha, sigmayan: y.sigmayan.map(q => ({ ...q, ad: l.find(s => String(s.no) === q.ad)?.ad || q.ad })) };
  });
  return { ayar, gruplar, levha: gruplar.reduce((t, g) => t + g.levhalar.length, 0), stok: gruplar.reduce((t, g) => t + g.stokLevha.length, 0) };
}
// makinekodu.js makineProgramlari için: plan ve her numaranın parçası, etiketi
export function yenidenMakine(cozulen, plan) {
  const etiket = new Map(), parca = new Map();
  for (const { etiket: t, e } of cozulen) { if (!t) continue; parca.set(t.no, e); etiket.set(t.no, t); }
  for (const g of plan.gruplar) for (const [l, on] of [[g.levhalar, 'Y'], [g.stokLevha, 'A']]) l.forEach((lv, i) => { for (const c of lv.konan) etiket.set(c.no, { ...etiket.get(c.no), levha: on + (i + 1), levhaSayisi: on + l.length }); });
  return { plan, etiket, parca };
}

export function yenidenSayfa(p, firma = {}, { stok = [], son = null, kamera = false, neden = 'kirik', acikModul = '' } = {}) {
  const { etiketler } = parcaEtiketleri(p), hepsi = isBilgisi(p).yeniden, bekleyen = hepsi.filter(k => !k.bitti), biten = hepsi.filter(k => k.bitti);
  const C = yenidenCoz(p, bekleyen, etiketler), plan = yenidenPlani(p, C, stok), M = yenidenMakine(C, plan), tarih = new Date().toLocaleDateString('tr-TR'); projeAyarla(p.ayar);
  const gun = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR') : '', baslik = alt => `<header><h1>${kac(p.ad)}<small>${kac(p.bilgi?.musteri || '')}</small></h1><span>${alt}</span><span>${tarih}</span></header>`;
  const isaretli = new Set(C.filter(x => x.etiket).map(x => x.etiket.no)), modulAdi = e => `${e.oda ? e.oda + ' · ' : ''}${e.modulNo ? `No ${e.modulNo} · ` : ''}${e.modul || 'Serbest parça'}`, gruplar = new Map();
  for (const e of etiketler) { const k = modulAdi(e); (gruplar.get(k) || gruplar.set(k, []).get(k)).push(e); }
  let h = `<section class="sayfa maliyet uretimTakip yenidenKes">${baslik('Yeniden kesilecekler')}
    <div class="ut-okut yazdirma">${kamera ? '<button type="button" class="ana" data-ut-okut="1">Karekod okut</button>' : ''}
      <label class="alan"><span>Etiket no</span><input type="text" inputmode="numeric" autocomplete="off" data-ut-no="1" placeholder="ör. 12" aria-label="Etiket numarası"></label>
      <label class="alan"><span>Neden</span><select data-yk-neden="1">${NEDENLER.map(([k, a]) => `<option value="${k}"${k === neden ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
      <button type="button" data-ut-yaz="1">Listeye ekle</button></div>
    ${son ? `<p class="ut-son ${son.hata ? 'hata' : 'tamam'}" role="status">${kac(son.hata || son.yazi)}</p>` : ''}
    <details class="yazdirma ykSec"${acikModul ? ' open' : ''}><summary>Etiketi yoksa dolabından seçin</summary>${[...gruplar].map(([ad, l]) => `<details data-yk-modul="${kac(ad)}"${ad === acikModul ? ' open' : ''}><summary>${kac(ad)}</summary><div>${l.map(e => `<label class="onay duz"><input type="checkbox" data-yk-no="${e.no}"${isaretli.has(e.no) ? ' checked' : ''}> <b>${e.no}</b> ${kac(e.ad)} ${e.boy} × ${e.en} × ${e.kalinlik}</label>`).join('')}</div></details>`).join('')}</details>`;
  if (!bekleyen.length) h += `<p>${etiketler.length ? 'Yeniden kesilecek parça yok.' : 'Bu projede levhadan kesilen parça yok.'}</p>`;
  else {
    h += `<table class="maliyetTablo tzTablo"><thead><tr><th>Etiket</th><th>Parça</th><th>Dolap</th><th>Malzeme</th><th>İşleme</th><th>Neden</th><th class="yazdirma"></th></tr></thead><tbody>${C.map(({ kalem: k, etiket: t, e }) => `<tr><td><b>${t ? t.no : k.no}</b></td><td>${kac(k.ad)}<br><small>${k.boy} × ${k.en} × ${k.kalinlik} mm</small></td><td>${kac(modulAdi(k))}</td><td>${kac(camMalzemeAdi(k))}</td><td>${t ? kac(e ? islemOzeti(e.P) : '') || '—' : '<b>Çizimde artık yok</b>'}</td><td>${kac(NEDEN_ADI[k.neden] || '')}<br><small>${gun(k.tarih)}</small></td><td class="yazdirma"><button type="button" class="mini" data-yk-sil="${kac(k.id)}" aria-label="Listeden çıkar">Çıkar</button></td></tr>`).join('')}</tbody></table>
    ${C.some(x => !x.etiket) ? '<p class="aciklama"><b>Çizimde artık yok</b> yazan parçanın ölçüsü ya da dolabı değişmiş: plana ve makine dosyasına girmez. Listeden çıkarıp yeni parçayı seçin.</p>' : ''}
    ${plan.gruplar.length ? `<ul class="duzListe">${plan.gruplar.map(g => `<li><b>${kac(camMalzemeAdi(g))}</b> ${[g.stokLevha.length ? `stoktaki artıktan: ${g.stokLevha.map(l => `${l.olcu.boy} × ${l.olcu.en} mm`).join(', ')}` : '', g.levhalar.length ? `<b>${g.levhalar.length} yeni levha gerekiyor</b>${g.stokLevha.length ? '' : ' (uyan artık yok)'}` : '', g.sigmayan.length ? `${g.sigmayan.length} parça levhaya sığmıyor` : ''].filter(Boolean).join(' · ')}</li>`).join('')}</ul>
    <p class="ykIs yazdirma"><button type="button" class="ana" data-yk-cnc="1">CNC makine dosyası</button><button type="button" data-yk-etiket="1">Etiketleri yazdır</button><button type="button" data-yk-bitti="1">Hepsi kesildi</button></p>` : ''}`;
  }
  if (biten.length) h += `<h2 class="araBaslik">Yeniden kesilmiş parçalar</h2><table class="maliyetTablo tzTablo"><tbody>${biten.map(k => `<tr><td>${kac(k.ad)} ${k.boy} × ${k.en}</td><td>${kac(modulAdi(k))}</td><td>${kac(NEDEN_ADI[k.neden] || '')}</td><td>${gun(k.bitti)}</td></tr>`).join('')}</tbody></table>`;
  h += `<p class="aciklama yazdirma">Listeye eklenen parçanın üretim takibindeki işaretleri silinir; “Hepsi kesildi” deyince kesildi olarak işaretlenir, kullanılan artık stoktan düşer, kalan parçası stoğa girer. Artık stoğu “Kesim planı” sayfasındadır.</p></section>`;
  for (const g of plan.gruplar) for (const [l, stokta] of [[g.stokLevha, true], [g.levhalar, false]]) l.forEach((lv, i) => {
    h += `<section class="sayfa levhaSayfa">${baslik(`${kac(camMalzemeAdi(g))} — ${stokta ? 'stoktaki artık' : 'yeni levha'} ${i + 1} / ${l.length}`)}${levhaSvg(lv, { ...plan.ayar, ...(lv.olcu || g.olcu || {}) })}<p class="aciklama">${lv.konan.length} parça${lv.artik ? ` · kalan ${lv.artik.w} × ${lv.artik.h} mm` : ''} · CNC programı <b>${kac(lv.program)}</b></p></section>`;
  });
  const bilgi = { firma: firma.ad || '', logo: firma.logo || '', proje: p.ad || '', musteri: p.bilgi?.musteri || '' }, l = [...M.etiket.values()];
  if (l.length) h += `<div class="etkIzgara">${l.map((e, i) => `<figure class="etk">${etiketSvg(e, bilgi, bilgi.logo ? (i ? 'kullan' : 'tanim') : '')}</figure>`).join('')}</div>`;
  return h;
}
