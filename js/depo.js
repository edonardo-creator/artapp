// Depolama karnesi ve “nereye ne konur” önerisi: dolapların içindeki raf gözleri ve çekmeceler çizimdeki parçalardan okunur. 3B kütüphaneye bağlı değildir.
import { TANIM, T, parcalar } from './moduller.js';
import { modulNumaralari } from './kesim.js';
import { odaGorunumleri } from './odalar.js';
import { kutu } from './yerlesim.js';
import { boyOlculeri, bolge, BOLGE_ADI, kullananBoyu, tezgahYuksekligi, BOY_SINIR, TEZGAH_PAYI } from './ergonomi.js';

const CIHAZ = new Set(['alt_bulasik', 'alt_camasir', 'alt_solo', 'buzdolabi', 'boy_ankastre', 'boy_camasir', 'davlumbaz', 'davlumbaz_ada', 'ves_panel', 'ves_ayna', 'tv_panel', 'ban_ayna', 'panel_yan', 'panel_yatay', 'dolgu', 'kapama_kavis', 'sal_kitapmer', 'gen_baslik', 'gen_yatak', 'gen_cift', 'gen_ranza', 'gen_yuksek', 'gen_yeryatak', 'gen_besik', 'gen_duvaryatak', 'sal_lambri', 'sal_lambriyarim', 'tv_somine']);
const ONCIHAZ = /^(Fırın|Mikrodalga|Kahve makinesi|Isıtma çekmecesi|Çamaşır makinesi|Kurutma makinesi)$/; // ön yüzü bu olan bölüm depo değildir
const ortak = (a, b) => Math.max(0, Math.min(a.x + a.sx, b.x + b.sx) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.z + a.sz, b.z + b.sz) - Math.max(a.z, b.z));
const kasaMi = q => q.ad === 'Çekmece kasası', plakaMi = q => /raf|tabla|taban/i.test(q.ad) && !/üst tabla/i.test(q.ad) && q.sy <= 40 && Math.min(q.sx, q.sz) >= 120 && !/tepsi|çekmece|batarya|fırın/i.test(q.ad);

// Bir dolabın gözleri: [{ tur: 'raf' | 'cekmece' | 'aski', x (dolabın içinde), en, y (yerden), h, alan (m²), litre }], alttan üste
export function dolapGozleri(m) {
  if (!['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif) || CIHAZ.has(m.tip)) return [];
  const P = parcalar(m).filter(q => [q.x, q.y, q.z, q.sx, q.sy, q.sz].every(Number.isFinite)), out = [], kasa = P.filter(kasaMi), boru = parcalar(m).filter(q => /askı/i.test(q.ad) && !/askılık|ayak/i.test(q.ad));
  for (const q of kasa) out.push({ tur: 'cekmece', x: q.x, en: q.sx, y: m.y + q.y, h: q.sy, alan: (q.sx - 2 * T) * (q.sz - 2 * T) / 1e6 });
  const yatay = P.filter(q => q.sy <= 40 && Math.min(q.sx, q.sz) >= 120 && /raf|tabla|taban/i.test(q.ad));
  // geniş tabla üstündeki dikmelerden bölünür: her bölme ayrı gözdür
  const bol = q => { const l = P.filter(o => o.sx <= 40 && o.sy > 100 && o.sz >= 120 && o.y <= q.y + q.sy + 5 && o.y + o.sy > q.y + q.sy + 60 && o.x > q.x + 60 && o.x + o.sx < q.x + q.sx - 60).sort((a, b) => a.x - b.x), out = []; let x = q.x; for (const o of l) { if (o.x - x > 60) out.push({ ...q, x, sx: o.x - x, asil: q }); x = Math.max(x, o.x + o.sx); } out.push({ ...q, x, sx: q.x + q.sx - x, asil: q }); return out; };
  for (const q of P.filter(plakaMi).flatMap(bol)) {
    let alan = q.sx * q.sz, ustu = q.y + q.sy, tavan = Math.min(m.h - T, ...yatay.filter(o => o !== q.asil && o.y >= ustu - 1 && ortak(q, o) > alan * 0.3).map(o => o.y));
    const K = kasa.filter(o => o.y >= ustu - 1 && o.y < tavan && ortak(q, o) > 0), dolu = K.filter(o => o.y < ustu + 60).reduce((t, o) => t + ortak(q, o), 0) / alan; // çekmeceler tabanın bir bölümünü ya da tamamını kaplar
    if (dolu > 0.6) continue;
    if (dolu > 0.1) alan *= 1 - dolu; else tavan = Math.min(tavan, ...K.filter(o => ortak(q, o) > alan * 0.3).map(o => o.y));
    for (const o of P.filter(o => ONCIHAZ.test(o.ad) && o.sy > 100 && o.x < q.x + q.sx / 2 && o.x + o.sx > q.x + q.sx / 2).sort((a, b) => a.y - b.y)) { if (o.y + o.sy <= ustu || o.y >= tavan) continue; if (o.y > ustu + 100) { tavan = o.y; break; } ustu = o.y + o.sy; }
    const h = tavan - ustu;
    if (h < 60) continue;
    const goz = { ...q, y: ustu, sy: h };
    if (P.some(o => o !== q.asil && !kasaMi(o) && !yatay.includes(o) && !/^(kapak|çekmece|yan|sol yan|sağ yan|arkalık|dikme|kulp|ayna|cam)/i.test(o.ad) && ortak(goz, o) * Math.max(0, Math.min(tavan, o.y + o.sy) - Math.max(ustu, o.y)) > alan * h * 0.3)) continue; // cihaz gözü
    const aski = h > 700 && boru.some(b => b.y > ustu && b.y < tavan && (b.x ?? 0) < q.x + q.sx && (b.x ?? 0) + (b.sx || 0) >= q.x);
    out.push({ tur: aski ? 'aski' : 'raf', y: m.y + ustu, h, x: q.x, en: q.sx, alan: alan / 1e6 });
  }
  if (/_lkose$/.test(m.tip)) for (let i = out.length - 1; i > 0; i--) { const j = out.findIndex((o, k) => k < i && o.tur === 'raf' && out[i].tur === 'raf' && Math.abs(o.y - out[i].y) < 2); if (j >= 0) { out[j].alan += out[i].alan; out.splice(i, 1); } } // köşenin iki kolu tek gözdür
  for (const g of out) { g.y = Math.round(g.y); g.h = Math.round(g.h); g.litre = g.alan * g.h * (m.tip === 'alt_evye' ? 0.5 : 1); } // evye altının yarısını tekne ve gider alır
  return out.sort((a, b) => a.y - b.y);
}

const yer = g => g.tur === 'aski' ? g.y + Math.min(g.h - 60, 1700) : g.y + (g.tur === 'cekmece' ? g.h : 0); // elin gittiği yükseklik
export function depoOzeti(p, B = boyOlculeri(kullananBoyu(p) || 165)) {
  const R = { litre: 0, raf: 0, cekmece: 0, cekmeceAlan: 0, aski: 0, bolge: { kolay: 0, egil: 0, uzan: 0, tabure: 0 } };
  for (const o of odaGorunumleri(p)) for (const m of o.proje.moduller) for (const g of dolapGozleri(m)) {
    R.litre += g.litre; R.bolge[bolge(yer(g), B)] += g.litre;
    if (g.tur === 'cekmece') { R.cekmece++; R.cekmeceAlan += g.alan; } else if (g.tur === 'aski') R.aski += g.en / 1000; else R.raf += g.alan;
  }
  return R;
}

// ---- nereye ne konur ----
const MUTFAK = {
  sigCek: { ocak: ['Kepçe, spatula, bıçak', 'Streç, folyo, poşet'], su: ['Çatal, kaşık, bıçak', 'Kepçe, açacak, süzgeç'], ote: ['Streç, folyo, poşet', 'Peçete, örtü, mum', 'Ufak tefek'] },
  ortaCek: { ocak: ['Baharat, yağ, tuz', 'Tava, kapak'], su: ['Bardak, fincan', 'Kurulama bezi'], ote: ['Saklama kapları', 'Hamur işi gereçleri', 'Kahvaltılık'] },
  derinCek: { ocak: ['Tencere', 'Tava, kapak'], su: ['Tabak, kase'], ote: ['Saklama kapları', 'Bakliyat, un, şeker', 'Küçük ev aletleri'] },
  alt: { ocak: ['Tencere, tepsi', 'Büyük tava, düdüklü', 'Fırın kapları, borcam'], su: ['Büyük kaplar, süzgeç', 'Yedek deterjan, poşet', 'Tencere, tepsi'], ote: ['Küçük ev aletleri', 'Büyük kaplar', 'Yedek içecek'] },
  ust: { ocak: ['Baharat, yağ', 'Çay, kahve', 'Bakliyat, makarna'], su: ['Tabak, kase', 'Bardak, fincan', 'Servis tabakları', 'Sürahi, kadeh', 'Saklama kapları'], ote: ['Kahvaltılık, kuru gıda', 'Servis takımı', 'Çay, kahve', 'Kek kalıbı, borcam'] },
};
const yakin = (a, b) => { const X = Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Z = Math.max(0, a.z0 - b.z1, b.z0 - a.z1); return Math.hypot(X, Z); };
// Tek odanın önerisi: [{ m, no, goz: [{ ad, ne, bolge }] }] üstten alta; mutfak ve gardırop dolapları için
export function nereyeNe(p, B = boyOlculeri(kullananBoyu(p) || 165)) {
  const L = p.moduller, { no } = modulNumaralari(p), K = f => L.filter(f).map(m => kutu(m, p.oda)), ocak = K(m => ['alt_ocak', 'alt_firin', 'alt_solo'].includes(m.tip) && m.ocakTip !== 'yok'), su = K(m => ['alt_evye', 'alt_bulasik'].includes(m.tip)), sayac = {}, out = [];
  const mutfak = ocak.length || su.length, sec = (tur, kim) => { const l = MUTFAK[tur][kim], a = tur + kim; sayac[a] = (sayac[a] ?? -1) + 1; return l[sayac[a] % l.length]; };
  for (const m of L) {
    const gar = /^gar_|^boy_gardirop$/.test(m.tip); if (!gar && !(mutfak && /^(alt|ust|boy)_/.test(m.tip) && !['alt_tv', 'alt_banyo', 'ust_ayna', 'boy_vestiyer'].includes(m.tip))) continue;
    const G = dolapGozleri(m); if (!G.length) continue;
    const k = kutu(m, p.oda), en = l => Math.min(Infinity, ...l.map(o => yakin(k, o))), o = en(ocak), s = en(su), kim = Math.min(o, s) > 650 ? 'ote' : o < s ? 'ocak' : 'su', sinif = TANIM[m.tip].sinif; let rn = 0, cn = 0;
    const ustten = [...G].reverse(), goz = (sinif === 'ust' ? G : ustten).map(g => { // en kullanışlı eşya üst dolapta en alta, ötekilerde en üste yazılır
      const b = bolge(yer(g), B), ad = g.tur === 'cekmece' ? `${ustten.filter(o => o.tur === 'cekmece').indexOf(g) + 1}. çekmece` : g.tur === 'aski' ? 'Askı' : `${ustten.filter(o => o.tur === 'raf').indexOf(g) + 1}. göz`; if (g.tur === 'cekmece') cn++; else rn++; let ne;
      if (gar) ne = g.tur === 'aski' ? (g.h >= 1300 ? 'Elbise, palto' : 'Gömlek, ceket, pantolon') : g.tur === 'cekmece' ? (cn % 2 ? 'İç çamaşırı, çorap' : 'Tişört, pijama') : b === 'tabure' || b === 'uzan' ? 'Yorgan, mevsimlik giysi' : b === 'egil' ? 'Ayakkabı, çanta' : 'Kazak, tişört';
      else if (m.tip === 'alt_evye') ne = g.tur === 'cekmece' ? 'Bulaşık süngeri, bez' : 'Çöp kovası, temizlik malzemesi (çocuk kilidi takın)';
      else if (b === 'tabure') ne = 'Yılda birkaç kez kullanılanlar';
      else if (g.tur === 'cekmece') ne = sec(g.h <= 130 ? 'sigCek' : g.h <= 220 ? 'ortaCek' : 'derinCek', kim);
      else if (sinif === 'boy') ne = b === 'uzan' ? 'Yedek kuru gıda' : b === 'egil' ? 'İçecek, ağır paketler' : ['Bakliyat, makarna', 'Un, şeker, konserve', 'Atıştırmalık, kahvaltılık'][rn % 3];
      else if (sinif === 'ust') ne = b === 'uzan' ? 'Az kullanılan servis takımı' : sec('ust', kim);
      else ne = sec('alt', kim);
      return { ad, ne, bolge: b, tur: g.tur };
    }); if (sinif === 'ust') goz.reverse();
    out.push({ m, no: no[m.id] || 0, goz });
  }
  return out.sort((a, b) => a.no - b.no);
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), yuv = (v, n = 1) => String(Math.round(v * 10 ** n) / 10 ** n).replace('.', ',');
export function ergonomiSayfa(p, firma = {}) {
  const boy = kullananBoyu(p), B = boyOlculeri(boy || 165), Z = tezgahYuksekligi(p), D = depoOzeti(p, B), tarih = new Date().toLocaleDateString('tr-TR'), O = odaGorunumleri(p), fark = Z ? Z - B.tezgah : 0, yuzde = k => D.litre ? Math.round(D.bolge[k] / D.litre * 100) : 0;
  const bas = (y, ek = '') => `<header><h1>${kac(p.ad)}${ek}</h1><span>${y}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
  const tezgah = !Z ? '' : Math.abs(fark) <= TEZGAH_PAYI ? `<p><b>Tezgah ${Z} mm: uygun.</b> ${boy || 165} cm boya önerilen ${B.tezgah} mm.</p>`
    : `<p><b>Tezgah ${Z} mm: ${boy || 165} cm boya göre ${Math.abs(fark)} mm ${fark > 0 ? 'yüksek' : 'alçak'}.</b> Önerilen ${B.tezgah} mm.</p>${boy ? `<p class="yazdirma"><button type="button" class="ana" data-eg-tezgah="${B.tezgah}">Tezgahı ${B.tezgah} mm yap</button></p><p class="aciklama yazdirma">Fark bazadan alınır, yetmezse gövdeden. Üst ve boy dolapların tepesi yerinde kalır; tezgah ile üst dolap arası ${Math.abs(fark)} mm ${fark > 0 ? 'artar' : 'azalır'}. Gömme bulaşık makinesinin istediği yüksekliğe bakın; davlumbaz ocağa çok yaklaşırsa Denetim yazar.</p>` : ''}`;
  const kart = (d, a) => `<div><b>${d}</b><span>${a}</span></div>`;
  let ne = '';
  for (const o of O) {
    const L = nereyeNe(o.proje, B); if (!L.length) continue;
    ne += `<section class="sayfa maliyet egNe">${bas((o.ad ? kac(o.ad) + ' · ' : '') + 'Nereye ne konur')}<div class="egDolaplar">${L.map(d => `<div class="egDolap"><b>${d.no ? `No ${d.no} ` : ''}${kac(TANIM[d.m.tip].ad)}</b><ul>${d.goz.map(g => `<li${g.bolge === 'kolay' ? ' class="egKolay"' : ''}><i>${g.ad}</i>${kac(g.ne)}</li>`).join('')}</ul></div>`).join('')}</div>
      <p class="aciklama">Gözler ve çekmeceler üstten sayılır; dolap numaraları teknik çizimdekiyle aynıdır. Koyu yazılanlar ${boy || 165} cm boyundaki birinin eğilmeden, uzanmadan ulaştığı yerlerdir. Öneridir, dilediğiniz gibi değiştirin.</p></section>`;
  }
  return `<section class="sayfa maliyet ergo">${bas('Ergonomi ve depolama')}
    <div class="kagitAyar yazdirma"><label class="alan"><span>Mutfağı en çok kullananın boyu</span><input type="number" data-eg-boy="1" value="${boy || ''}" min="${BOY_SINIR[0]}" max="${BOY_SINIR[1]}" step="1" placeholder="165" inputmode="numeric"><em>cm</em></label></div>
    ${boy ? '' : '<p class="aciklama yazdirma">Boy yazılmadı; hesap 165 cm sayılarak yapıldı.</p>'}
    ${tezgah ? `<h2 class="araBaslik">Tezgah yüksekliği</h2>${tezgah}` : ''}
    <h2 class="araBaslik">Depolama</h2>${D.litre ? `<div class="egKart">${kart(Math.round(D.litre) + ' litre', 'toplam dolap içi')}${kart(yuv(D.raf) + ' m²', 'raf ve taban')}${kart(D.cekmece, `çekmece${D.cekmece ? `, ${yuv(D.cekmeceAlan)} m²` : ''}`)}${D.aski ? kart(yuv(D.aski) + ' m', 'askı') : ''}</div>
    <div class="egCubuk" role="img" aria-label="Erişim payları">${Object.keys(BOLGE_ADI).filter(yuzde).map(k => `<i class="eg-${k}" style="width:${yuzde(k)}%"></i>`).join('')}</div>
    <ul class="egAnahtar">${Object.keys(BOLGE_ADI).map(k => `<li><i class="eg-${k}"></i>${BOLGE_ADI[k]} %${yuzde(k)}</li>`).join('')}</ul>
    <p class="aciklama">${B.egil} mm'nin altı eğilerek, ${B.rahat} mm'ye kadar kolay, ${B.enCok} mm'ye kadar uzanarak, üstü tabureyle kullanılır. Evye altının yarısı sayılır; cihazların ve kavisli dolapların yeri sayılmaz. Oranlar genel kabuldür, kişiye göre birkaç santim değişir.</p>` : '<p>Bu projede dolap yok.</p>'}</section>${ne}`;
}
