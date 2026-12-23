// Tesisatçıya ölçülü plan: priz, su, gider ve doğalgaz noktaları duvar duvar, köşeden ve yerden ölçüleriyle. Cihazların yerine göre
// eksik noktalar önerilir; kullanıcı beğendiğini çizime ekler. Öneriler alışılmış yerlerdir, yönetmelik ya da cihaz kılavuzu yerine geçmez.
import { TANIM, yeniModul, projeAyarla } from './moduller.js';
import { DUVARLAR, DUVAR_LISTE, duvarBoyu, kutu, tesisatMi } from './yerlesim.js';
import { odaGorunumleri } from './odalar.js';
import { ozelYerlesim, AGACLI } from './moduller.js';
import { tesisatSvg } from './teknik.js';
import { olc } from './birim.js';
import { ledPrizleri } from './led.js';

export const TESISAT_KIM = { '': 'Hepsi', elektrik: 'Elektrikçi', su: 'Su tesisatçısı', gaz: 'Doğalgazcı' };
const KIM = { priz: 'elektrik', anahtar: 'elektrik', su_giris: 'su', gider: 'su', dogalgaz: 'gaz' };
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const noktaMi = m => tesisatMi(m) && KIM[m.tip];
const CIHAZLI = new Set(['alt_firin', 'alt_solo', 'alt_ocak', 'alt_bulasik', 'alt_camasir']);
const LAVABO = new Set(['alt_banyo', 'ban_kapak', 'ban_canak', 'ban_cift']);

// Bir modülün istediği noktalar: [tip, x (modül içinde merkez), y (yerden merkez), açıklama]
function istekler(m, komsu) {
  const o = m.w / 2, ust = m.y + m.h, l = [], ocakTip = m.ocakTip || 'gaz4';
  const yan = komsu ? [komsu.x + (komsu.x > m.x ? Math.min(150, komsu.w / 2) : Math.max(komsu.w - 150, komsu.w / 2)) - m.x, 500, ' (yandaki dolabın içinde)'] : [o, 100, ' (baza hizasında, cihazın arkasında)'];
  const ocak = () => { if (ocakTip === 'yok') return; if (/^gaz/.test(ocakTip)) { l.push(['dogalgaz', yan[0], komsu ? 650 : 700, 'Ocak' + (komsu ? yan[2] : '')], ['priz', yan[0] + (komsu ? (komsu.x > m.x ? 120 : -120) : 120), yan[1], 'Ocak çakmağı' + yan[2]]); } else l.push(['priz', yan[0], yan[1], 'Elektrikli ocak, ayrı hat' + yan[2]]); };
  switch (m.tip) {
    case 'alt_evye': l.push(['su_giris', o, 550, 'Evye bataryası'], ['gider', o, 400, 'Evye gideri']); break;
    case 'alt_bulasik': l.push(['priz', yan[0], yan[1], 'Bulaşık makinesi' + yan[2]]); break;
    case 'alt_firin': l.push(['priz', yan[0], komsu ? 350 : 100, 'Fırın, ayrı hat' + yan[2]]); ocak(); break;
    case 'alt_solo': l.push(['priz', yan[0], komsu ? 350 : 100, 'Solo fırın, ayrı hat' + yan[2]]); ocak(); break;
    case 'alt_ocak': ocak(); break;
    case 'alt_camasir': if (m.makTip === 'kurutma') l.push(['priz', yan[0], yan[1], 'Kurutma makinesi' + yan[2]]); else l.push(['su_giris', yan[0], 650, 'Çamaşır makinesi' + (komsu ? yan[2] : '')], ['gider', yan[0], 500, 'Çamaşır makinesi gideri' + (komsu ? yan[2] : '')], ['priz', yan[0], komsu ? 300 : 1000, 'Çamaşır makinesi' + (komsu ? yan[2] : '')]); break;
    case 'boy_camasir': l.push(['su_giris', o, 700, 'Çamaşır makinesi'], ['gider', o, 550, 'Çamaşır makinesi gideri'], ['priz', o - 100, ust - 200, 'Çamaşır makinesi (üst bölmede)'], ['priz', o + 100, ust - 200, 'Kurutma makinesi (üst bölmede)']); break;
    case 'boy_firin': l.push(['priz', o - 100, ust - 200, 'Fırın, ayrı hat (üst bölmede)']); if (m.kule !== 'firin') l.push(['priz', o + 100, ust - 200, (m.kule === 'cift' ? 'İkinci fırın, ayrı hat' : 'Mikrodalga') + ' (üst bölmede)']); break;
    case 'buzdolabi': case 'boy_ankastre': l.push(['priz', o, m.tip === 'boy_ankastre' ? ust - 150 : ust + 100, 'Buzdolabı' + (m.tip === 'boy_ankastre' ? ' (üst bölmede)' : ' (üstünde)')]); break;
    case 'ust_mikro': l.push(['priz', o, ust - 100, 'Mikrodalga']); break;
    case 'davlumbaz': l.push(['priz', o, ust - 120, 'Davlumbaz']); break;
    case 'tv': l.push(['priz', o, m.y + m.h / 2, 'Televizyon ve anten']); break;
  }
  if (LAVABO.has(m.tip)) for (const x of m.tip === 'ban_cift' ? [m.w / 4, m.w * 3 / 4] : [o]) l.push(['su_giris', x, 550, 'Lavabo bataryası'], ['gider', x, 450, 'Lavabo gideri']);
  if (AGACLI.has(m.tip)) { let n = 0; for (const h of ozelYerlesim(m).hucreler) if (['firin', 'mikro', 'kahve'].includes(h.don)) l.push(['priz', o - 100 + 100 * n++, ust - 200, { firin: 'Fırın, ayrı hat', mikro: 'Mikrodalga', kahve: 'Kahve makinesi' }[h.don] + ' (üst bölmede)']); if (m.tip === 'boy_kahve') l.push(['priz', o, 1150, 'Kahve köşesi (açık bölmede)']); }
  return l;
}
const YAKIN = 450; // aynı türden bir nokta bu kadar yakındaysa cihazın noktası var sayılır

// Tek odanın önerileri: { duvarda: [{ tip, duvar, x, y, not }] (x, y merkez), adada: [{ ad, x, z, not }] }
export function tesisatOnerisi(p) {
  projeAyarla(p.ayar);
  const duvarda = [], adada = [], H = p.oda.h;
  for (const m of p.moduller) {
    if (m.duvar !== 'ada') continue;
    const l = istekler(m, null); if (!l.length) continue;
    const k = kutu(m, p.oda);
    adada.push({ ad: TANIM[m.tip].ad, x: Math.round((k.x0 + k.x1) / 2), z: Math.round((k.z0 + k.z1) / 2), not: [...new Set(l.map(([t, , , n]) => (t === 'gider' ? 'gider' : t === 'su_giris' ? 'su' : t === 'dogalgaz' ? 'doğalgaz' : 'elektrik') + ': ' + n.replace(/ \(.*/, '')))].join('; ') });
  }
  const isik = ledPrizleri(p);
  for (const d of DUVAR_LISTE) {
    const L = duvarBoyu(d, p.oda), l = p.moduller.filter(m => m.duvar === d), var_ = l.filter(noktaMi).map(m => ({ tip: m.tip, x: m.x + m.w / 2, y: m.y + m.h / 2, dolu: false }));
    const alt = l.filter(m => TANIM[m.tip].sinif === 'alt' && m.y < 300 && m.w >= 200).sort((a, b) => a.x - b.x), yapi = l.filter(m => ['pencere', 'kapi', 'kolon', 'nis'].includes(m.tip));
    const ekle = (tip, x, y, not) => {
      const w = TANIM[tip].w, h = TANIM[tip].h;
      x = Math.round(Math.min(L - w / 2 - 20, Math.max(w / 2 + 20, x))); y = Math.round(Math.min(H - h / 2 - 20, Math.max(h / 2 + 20, y)));
      const v = var_.filter(o => !o.dolu && o.tip === tip && Math.abs(o.x - x) < YAKIN && Math.abs(o.y - y) < 900).sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x))[0];
      if (v) { v.dolu = true; return; }
      duvarda.push({ tip, duvar: d, x, y, not });
    };
    for (const m of l) {
      const yanda = alt.filter(o => o !== m && !CIHAZLI.has(o.tip) && (Math.abs(o.x + o.w - m.x) < 40 || Math.abs(m.x + m.w - o.x) < 40)).sort((a, b) => (b.tip === 'alt_evye') - (a.tip === 'alt_evye'))[0];
      for (const [t, x, y, n] of istekler(m, CIHAZLI.has(m.tip) ? yanda : null)) ekle(t, m.x + x, y, n);
    }
    for (const o of isik) if (o.duvar === d) ekle('priz', o.x, o.y, o.not);
    // tezgah üstü prizler: evye ve ocaktan en az 30 cm uzakta, yaklaşık 120 cm'de bir
    const islak = alt.filter(m => ['alt_evye', 'alt_ocak', 'alt_firin', 'alt_solo'].includes(m.tip) && (m.tip === 'alt_evye' || m.ocakTip !== 'yok')).map(m => [m.x - 300, m.x + m.w + 300]);
    const bosMu = x => !islak.some(([a, b]) => x > a && x < b) && !yapi.some(o => x > o.x - 60 && x < o.x + o.w + 60 && 1100 > o.y - 60 && 1100 < o.y + o.h + 60);
    let son = -1e9;
    if (alt.some(m => m.tip === 'alt_evye' || CIHAZLI.has(m.tip)) || p.moduller.some(m => m.tip === 'alt_evye')) for (const m of alt) if (TANIM[m.tip].tezgah && !LAVABO.has(m.tip) && !/^(tv|ves|gen|cal)/.test(m.tip) && !['panel_yan', 'dolgu', 'kapama_kavis'].includes(m.tip)) for (let x = m.x + Math.min(150, m.w / 2); x <= m.x + m.w - 60; x += 100) if (x - son >= 1200 && bosMu(x)) { ekle('priz', x, 1100, 'Tezgah üstü'); son = x; }
  }
  return { duvarda, adada };
}
// Önerilen noktaları modül olarak verir (çizime eklenecek)
export const oneriModulleri = l => l.map(o => { const m = yeniModul(o.tip); return Object.assign(m, { duvar: o.duvar, x: o.x - m.w / 2, y: o.y - m.h / 2, not: o.not }); });

const siraKim = ['elektrik', 'su', 'gaz'];
export function tesisatSayfa(p, firma = {}, kim = '') {
  const b = p.bilgi || {}, odalar = odaGorunumleri(p), tarih = new Date().toLocaleDateString('tr-TR'); let govde = '', oneriSay = 0, no = 0, varSay = 0;
  odalar.forEach(g => {
    const q = g.proje, O = tesisatOnerisi(q), acik = q.moduller === p.moduller || odalar.length === 1;
    if (acik) oneriSay = O.duvarda.length;
    const baslik = alt => `<header><h1>${kac(p.ad)}<small>${kac([b.musteri, b.adres].filter(Boolean).join(' · '))}</small></h1><span>${g.ad ? kac(g.ad) + ' · ' : ''}${alt}</span><span>${kac(firma.ad || '')} ${tarih}</span></header>`;
    for (const d of DUVAR_LISTE) {
      const L = duvarBoyu(d, q.oda), ters = d === 'sol' || d === 'on';
      const l = [...q.moduller.filter(m => m.duvar === d && noktaMi(m)).map(m => ({ tip: m.tip, x: m.x + m.w / 2, y: m.y + m.h / 2, not: m.not || '' })), ...O.duvarda.filter(o => o.duvar === d).map(o => ({ ...o, oneri: true }))]
        .filter(n => !kim || KIM[n.tip] === kim).map(n => ({ ...n, soldan: ters ? L - n.x : n.x })).sort((a, c) => siraKim.indexOf(KIM[a.tip]) - siraKim.indexOf(KIM[c.tip]) || a.soldan - c.soldan);
      if (!l.length) continue;
      varSay += l.filter(n => !n.oneri).length;
      for (const n of l) n.no = ++no;
      govde += `<section class="sayfa maliyet tsSayfa">${baslik(DUVARLAR[d])}${tesisatSvg(q, d, l)}
        <table class="maliyetTablo tsTablo"><thead><tr><th>No</th><th>Nokta</th><th>Ne için</th><th class="sag">Soldan</th><th class="sag">Sağdan</th><th class="sag">Yerden</th></tr></thead><tbody>${l.map(n => `<tr${n.oneri ? ' class="tsOneri"' : ''}><td>${n.no}</td><td>${kac(TANIM[n.tip].ad)}</td><td>${kac(n.not)}${n.oneri ? ' <small>(öneri)</small>' : ''}</td><td class="sag">${olc(n.soldan)}</td><td class="sag">${olc(L - n.soldan)}</td><td class="sag">${olc(n.y)}</td></tr>`).join('')}</tbody></table>
        <p class="aciklama">Ölçüler noktanın merkezine, bitmiş duvar ve bitmiş zemine göredir; duvara oda içinden bakılır.</p></section>`;
    }
    if (O.adada.length) govde += `<section class="sayfa maliyet">${baslik('Zeminden gelecek hatlar (ada)')}<table class="maliyetTablo"><thead><tr><th>Dolap</th><th>Gereken</th><th class="sag">Sol duvardan</th><th class="sag">Arka duvardan</th></tr></thead><tbody>${O.adada.map(a => `<tr><td>${kac(a.ad)}</td><td>${kac(a.not)}</td><td class="sag">${olc(a.x)}</td><td class="sag">${olc(a.z)}</td></tr>`).join('')}</tbody></table><p class="aciklama">Ölçüler dolabın ortasınadır; hatlar şap dökülmeden önce çekilmelidir.</p></section>`;
  });
  return `<section class="sayfa maliyet tk-giris yazdirma"><header><h1>Tesisat planı<small>Bu bölüm baskıya çıkmaz.</small></h1><span>${varSay} nokta çizimde</span></header>
    <div class="kagitAyar"><label class="alan"><span>Kime verilecek</span><select data-ts-kim="1">${Object.entries(TESISAT_KIM).map(([k, a]) => `<option value="${k}"${k === kim ? ' selected' : ''}>${a}</option>`).join('')}</select></label></div>
    ${oneriSay ? `<p><button type="button" class="ana" data-ts-ekle="1">Önerilen ${oneriSay} noktayı çizime ekle</button></p>` : '<p>Açık odadaki cihazların bütün noktaları çizimde.</p>'}
    <p class="aciklama">“Öneri” yazan noktalar cihazların yerine göre hesaplandı ve henüz çizimde değil. Ekledikten sonra çizimde noktaya tıklayıp yerini ve notunu değiştirebilir, istemediğinizi silebilirsiniz.${odalar.length > 1 ? ' Öneriler açık odaya eklenir; öteki odalar için o odayı açın.' : ''} Cihazın kendi montaj kılavuzu başka bir yer istiyorsa kılavuza uyun; elektrik ve doğalgaz işini yetkili kişi yapmalıdır.</p></section>${govde || '<section class="sayfa maliyet"><p>Gösterilecek nokta yok. Evye, fırın gibi cihazlı dolapları ekleyince noktalar önerilir.</p></section>'}`;
}
