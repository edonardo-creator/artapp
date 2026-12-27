// Kapak ağırlığı ve askı yükü: menteşe sayısı ağırlığa yetiyor mu, kalkar mekanizması hangi güçte olmalı, üst dolap duvara kaç kg bindirir.
// Menteşe başına yükler ve dolap içi yük genel kabuldür; ürünün kendi tablosu esastır. 3B kütüphaneye bağlı değildir.
import { TANIM, parcalar } from './moduller.js';
import { modulKesimi, modulNumaralari } from './kesim.js';
import { menteseSayisi, menteseIhtiyaci, islemeKurali, parcaKg } from './isleme.js';
import { odaGorunumleri } from './odalar.js';
import { RAF_YUK } from './sehim.js';

export const ASKI_SINIR = 65, KAPAK_EN = 600, UYARI_PAYI = 1.25; // UYARI_PAYI: tabloyu bu kadar aşmadan uyarılmaz; askı başına yük sınırı (kg), menteşe tablolarının geçerli olduğu kapak eni (mm)
const DOLAP = m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif), y1 = v => Math.round(v * 10) / 10;
const kapakMi = q => !q.onBagli && !q.sekil && q.mentese && Number.isFinite(q.sx) && Number.isFinite(q.sy) && q.sz <= 40;

// Tek odanın kapakları: [{ m, boy, en, kg, yon, var_, gerek }] ve kalkarları: [{ m, boy, en, kg, guc, katli }]
export function kapakYukleri(p) {
  const R = islemeKurali(p), kapak = [], kalkar = [];
  for (const m of p.moduller.filter(DOLAP)) {
    const Q = parcalar(m).filter(kapakMi);
    for (const q of Q) {
      if (q.katli === 'alt') continue;
      const kg = parcaKg(q.sy, q.sx, q.sz);
      if (q.mentese === 'ust') { const es = q.katli ? Q.find(o => o.katli === 'alt' && Math.abs(o.x - q.x) < 2) : null, boy = q.sy + (es ? es.sy : 0), top = kg + (es ? parcaKg(es.sy, es.sx, es.sz) : 0); kalkar.push({ m, boy: Math.round(boy), en: Math.round(q.sx), kg: y1(top), guc: Math.round(boy * top / 10) * 10, katli: !!es }); }
      else if (q.mentese === 'sol' || q.mentese === 'sag') kapak.push({ m, boy: Math.round(q.sy), en: Math.round(q.sx), kg: y1(kg), yon: q.mentese, var_: menteseSayisi(q.sy, R, q.sx, q.sz), gerek: Math.max(menteseSayisi(q.sy), menteseIhtiyaci(kg, q.sx)) });
    }
  }
  return { kapak, kalkar };
}
// Duvara asılan üst dolaplar: [{ m, bos, dolu, aski }] ; aski: askı başına yük (kg)
export function askiYukleri(p) {
  return p.moduller.filter(m => TANIM[m.tip]?.sinif === 'ust' && m.duvar !== 'ada' && !/^(davlumbaz|panel|kapama|dolgu|sal_lambri|gen_baslik)/.test(m.tip)).map(m => ({ m, ...askiYuku(m, p) }));
}
export function askiYuku(m, p) {
    const bos = modulKesimi(m, p).parcalar.reduce((t, s) => t + parcaKg(s.boy, s.en, s.kalinlik) * s.adet * (s.malzeme === 'Cam' ? 2500 / 720 : 1), 0);
    const kat = 1 + parcalar(m).filter(q => /^(Raf|Cam raf)$/.test(q.ad)).length, dolu = bos + m.w * m.d / 1e6 * RAF_YUK.mutfak * kat;
    return { bos: Math.round(bos), dolu: Math.round(dolu), aski: Math.round(dolu / 2) };
}
export function agirlikMaddeleri(p) {
  const out = [], gor = new Set();
  for (const k of kapakYukleri(p).kapak) if (Math.max(menteseSayisi(k.boy), menteseIhtiyaci(k.kg / UYARI_PAYI, k.en)) > k.var_ && !gor.has(k.m.id)) { gor.add(k.m.id); out.push({ tur: 'uyari', id: k.m.id, duzelt: { ayar: 'menteseAgir', yazi: 'Ağırlığa göre say' }, mesaj: `${TANIM[k.m.tip].ad}: ${k.boy} × ${k.en} mm kapak yaklaşık ${String(k.kg).replace('.', ',')} kg; ${k.var_} menteşe az gelir, ${k.gerek} menteşe önerilir.` }); }
  for (const a of askiYukleri(p)) if (a.aski > ASKI_SINIR) out.push({ tur: 'uyari', id: a.m.id, mesaj: `${TANIM[a.m.tip].ad}: dolu hâli yaklaşık ${a.dolu} kg, askı başına ${a.aski} kg. Ortaya üçüncü askı koyun ya da dolabı ikiye bölün.` });
  return out;
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), tr = v => String(v).replace('.', ',');
// Donanım reçetesinin sonundaki bölüm
export function yukBolumu(p) {
  const O = odaGorunumleri(p), K = [], F = new Map(), A = [];
  for (const o of O) {
    const { no } = modulNumaralari(o.proje), Y = kapakYukleri(o.proje), ad = m => `${o.ad ? o.ad + ' · ' : ''}No ${no[m.id] || '—'} ${TANIM[m.tip].ad}`;
    for (const k of Y.kalkar) K.push({ ...k, ad: ad(k.m) });
    for (const k of Y.kapak) { const a = [k.boy, k.en, k.kg, k.var_, k.gerek].join('|'), e = F.get(a) || F.set(a, { ...k, adet: 0 }).get(a); e.adet++; }
    for (const a of askiYukleri(o.proje)) A.push({ ...a, ad: ad(a.m) });
  }
  if (!K.length && !F.size && !A.length) return '';
  const tablo = (bas, sat) => `<div class="tabloKap"><table class="maliyetTablo"><thead><tr>${bas.map((b, i) => `<th${i ? ' class="sag"' : ''}>${b}</th>`).join('')}</tr></thead><tbody>${sat.map(s => `<tr>${s.map((h, i) => `<td${i ? ' class="sag"' : ''}>${h}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  return `${F.size ? `<h2 class="araBaslik">Kapak ağırlığı ve menteşe</h2>${tablo(['Kapak (boy × en)', 'Adet', 'Ağırlık', 'Menteşe', 'Önerilen'], [...F.values()].sort((a, b) => b.kg - a.kg).map(k => [`${k.boy} × ${k.en} mm`, k.adet, tr(k.kg) + ' kg', k.var_, k.gerek > k.var_ ? `<b class="eksik">${k.gerek}</b>` : k.gerek]))}` : ''}
    ${K.length ? `<h2 class="araBaslik">Kalkar kapak gücü</h2>${tablo(['Dolap', 'Kapak', 'Ağırlık', 'Güç faktörü'], K.map(k => [kac(k.ad) + (k.katli ? ' (katlanır)' : ''), `${k.boy} × ${k.en} mm`, tr(k.kg) + ' kg', k.guc]))}<p class="aciklama">Güç faktörü: kapak yüksekliği (mm) × kapak ağırlığı (kg). Mekanizmanın kutusundaki aralık bu sayıyı içine almalıdır. Kulpun ağırlığı dahil değildir; ağır kulpta iki katını kapak ağırlığına ekleyin.</p>` : ''}
    ${A.length ? `<h2 class="araBaslik">Üst dolapların duvara yükü</h2>${tablo(['Dolap', 'Boş', 'Dolu', 'Askı başına'], A.map(a => [kac(a.ad), a.bos + ' kg', a.dolu + ' kg', a.aski > ASKI_SINIR ? `<b class="eksik">${a.aski} kg</b>` : a.aski + ' kg']))}<p class="aciklama">Dolu ağırlık her rafa ${RAF_YUK.mutfak} kg/m² eşya sayılarak bulunur. Askının ve dübelin taşıma değeri bundan büyük olmalıdır. Alçıpan duvarda taşıyıcı profile ya da arkadaki ahşap takviyeye vidalayın; delikli tuğla ve gazbetonda kimyasal dübel kullanın.</p>` : ''}
    <p class="aciklama">Ağırlıklar levha 720 kg/m³ sayılarak bulunur, yaklaşıktır. Önerilen menteşe sayısı genel tablodur (6 kg'a kadar 2, 12 kg'a kadar 3, 17 kg'a kadar 4, üstünde 5; ${KAPAK_EN} mm'den geniş kapakta yük eniyle artar). Menteşe üreticisinin tablosu esastır.</p>`;
}
