// Levha ölçüsü karşılaştırma: aynı iş, atölyenin alabildiği levha ölçüleriyle ayrı ayrı planlanır; levha sayısı, alınan alan ve fire yan yana gelir.
// Her malzemenin levhası ayrı ölçüde olabilir (ayar.kesim.olculer, kesimplan.js grupAyari). 3B kütüphaneye bağlı değildir.
import { kesimPlani, grupAyari, planAyari, PLAN_SINIR } from './kesimplan.js';
import { maliyet } from './maliyet.js';

export const LEVHA_OLCULERI = [[2800, 2100], [3660, 1830], [3660, 2100], [2800, 2070], [2800, 1220], [2440, 1220]];
export const olcuYazi = o => `${o[0]} × ${o[1]}`;
// Atölyenin alabildiği ölçüler: [{ o: [boy, en], acik }]; ham: ortak tedarik ayarındaki liste
export function levhaListesi(ham) {
  const l = (Array.isArray(ham) ? ham : []).map(x => ({ o: [Math.round(Number(x?.o?.[0])), Math.round(Number(x?.o?.[1]))], acik: x?.acik !== false })).filter(x => olcuGecerli(x.o)).slice(0, 14);
  return l.length ? l : LEVHA_OLCULERI.map((o, i) => ({ o, acik: i < 3 }));
}
export const olcuGecerli = o => Array.isArray(o) && o[0] >= o[1] && o[0] >= PLAN_SINIR.boy[0] && o[0] <= PLAN_SINIR.boy[1] && o[1] >= PLAN_SINIR.en[0] && o[1] <= PLAN_SINIR.en[1];

const yuv = v => Math.round(v * 100) / 100;
const topla = (gruplar, ad) => yuv(gruplar.reduce((t, g) => t + g[ad], 0));
// Adım adım: her ölçüde { sira, toplam } verir, sonunda { simdi, satirlar, karma } döner. olculer: [[boy, en]]
export function* levhaAra(p, ekler = [], olculer = [], fiyat = {}) {
  const a = planAyari(p), M = maliyet(p, fiyat), planla = kesim => kesimPlani({ ...p, ayar: { ...(p.ayar || {}), kesim: { ...(p.ayar?.kesim || {}), ...kesim } } }, ekler);
  // m² fiyatı: girilmiş levha fiyatının şimdiki ölçüye bölümü; öteki ölçülerde m² fiyatı aynı sayılır
  const simdi = planla({}), m2 = new Map(simdi.gruplar.map(g => { const k = M.kalemler.find(x => x.grup === 'Levha' && x.renk === g.renk && x.anahtar.startsWith(`levha|${g.malzeme}|${g.kalinlik}`) && (x.anahtar.split('|')[3] || '') === (g.tur && x.anahtar.endsWith('|' + g.tur) ? g.tur : '')), o = grupAyari(a, g.anahtar); return [g.anahtar, k?.fiyat ? k.fiyat / (o.boy * o.en / 1e6) : 0]; }));
  const ozet = plan => { const G = plan.gruplar.map(g => { const o = g.olcu, brut = g.levhalar.length * o.boy * o.en / 1e6; return { anahtar: g.anahtar, ad: g.ad, renk: g.renk, kalinlik: g.kalinlik, olcu: [o.boy, o.en], levha: g.levhalar.length, alinan: brut, parca: g.alan, artik: g.artik, sigmayan: g.sigmayan.reduce((t, s) => t + s.adet, 0), tutar: brut * (m2.get(g.anahtar) || 0) }; }); return toplamli(G); };
  const satirlar = [], liste = [...new Map(olculer.filter(olcuGecerli).map(o => [o.join('x'), o])).values()];
  for (const [i, o] of liste.entries()) { yield { sira: i + 1, toplam: liste.length }; satirlar.push({ olcu: o, ...ozet(planla({ boy: o[0], en: o[1], olculer: {} })) }); }
  // her malzeme kendi en iyi ölçüsünden: sığmayan parça bırakmayan, en az alan alınan; eşitlikte daha az levha
  const karmaG = (satirlar[0]?.gruplar || []).map(g => satirlar.map(s => s.gruplar.find(x => x.anahtar === g.anahtar)).filter(Boolean).sort((x, y) => x.sigmayan - y.sigmayan || x.alinan - y.alinan || x.levha - y.levha)[0]);
  satirlar.sort((x, y) => x.sigmayan - y.sigmayan || x.alinan - y.alinan || x.levha - y.levha);
  return { simdi: ozet(simdi), satirlar, karma: karmaG.length > 1 && new Set(karmaG.map(g => g.olcu.join())).size > 1 ? toplamli(karmaG) : null, fiyatli: [...m2.values()].every(v => v > 0) && m2.size > 0 };
}
function toplamli(gruplar) {
  const alinan = topla(gruplar, 'alinan'), parca = topla(gruplar, 'parca'), artik = topla(gruplar, 'artik');
  return { gruplar, levha: gruplar.reduce((t, g) => t + g.levha, 0), alinan, artik, sigmayan: gruplar.reduce((t, g) => t + g.sigmayan, 0), fire: alinan > artik ? Math.max(0, Math.round((1 - parca / (alinan - artik)) * 100)) : 0, tutar: Math.round(topla(gruplar, 'tutar')) };
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sy = v => v.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), tl = v => v.toLocaleString('tr-TR') + ' TL';
// Kesim planı özetindeki bölüm. durum: null | { sira, toplam } | { sonuc } | { uygulandi }; liste: levhaListesi()
export function levhaBolumu(durum, liste, plan) {
  const a = plan.ayar, sec = [...new Map([[a.boy, a.en], ...liste.filter(x => x.acik).map(x => x.o), ...Object.values(a.olculer || {}).map(o => [o.boy, o.en])].map(o => [o.join('x'), o])).values()];
  let h = `<div class="lkBolum yazdirma"><h2 class="araBaslik">Levha ölçüsünü karşılaştır</h2><p class="aciklama">Tedarikçinizden alabildiğiniz ölçüleri işaretleyin; program işi her biriyle ayrı ayrı planlasın.</p>
    <div class="kagitAyar planEk">${liste.map((x, i) => `<span class="lkOlcu"><label class="onay duz"><input type="checkbox" data-lk-ac="${i}"${x.acik ? ' checked' : ''}> ${olcuYazi(x.o)}</label><button type="button" class="mini" data-lk-sil="${i}" aria-label="${olcuYazi(x.o)} ölçüsünü listeden çıkar" title="Listeden çıkar">×</button></span>`).join('')}
      <span class="lkOlcu"><input type="number" inputmode="numeric" data-lk-yeni="boy" aria-label="Yeni levha boyu (mm)" placeholder="boy"> × <input type="number" inputmode="numeric" data-lk-yeni="en" aria-label="Yeni levha eni (mm)" placeholder="en"><button type="button" class="mini" data-lk="ekle">Ölçü ekle</button></span></div>`;
  if (plan.gruplar.length > 1 || a.olculer) h += `<details class="acilir"${a.olculer ? ' open' : ''}><summary>Malzemeye göre levha ölçüsü</summary><div class="kagitAyar">${plan.gruplar.map(g => { const o = a.olculer?.[g.anahtar], v = o ? `${o.boy}x${o.en}` : ''; return `<label class="alan genis"><span>${kac(g.ad)} ${g.kalinlik} mm</span><select data-lk-grup="${kac(g.anahtar)}"><option value="">Genel ölçü (${olcuYazi([a.boy, a.en])})</option>${sec.map(q => `<option value="${q.join('x')}"${v === q.join('x') ? ' selected' : ''}>${olcuYazi(q)}</option>`).join('')}</select></label>`; }).join('')}</div></details>`;
  if (durum?.toplam) return `${h}<p class="aciklama" role="status">Planlanıyor: ${durum.sira} / ${durum.toplam}</p></div>`;
  if (!durum?.sonuc) return `${h}${durum?.uygulandi ? `<p><b>Uygulandı:</b> ${kac(durum.uygulandi)}. Levha fiyatı ölçüye göre değişir; Hırdavat ve maliyet sayfasındaki levha fiyatlarını yeni ölçününkiyle değiştirin.</p>` : ''}<button type="button" data-lk="ara">Karşılaştır</button></div>`;
  const R = durum.sonuc, eniyi = R.satirlar[0], ayniMi = s => !a.olculer && s.olcu[0] === a.boy && s.olcu[1] === a.en;
  const satir = (ad, s, dugme, sinif = '') => `<tr${sinif}><td>${ad}</td><td>${s.levha}</td><td>${sy(s.alinan)}</td><td>${sy(s.artik)}</td><td>%${s.fire}</td>${R.fiyatli ? `<td>${tl(s.tutar)}</td>` : ''}<td>${s.sigmayan ? `${s.sigmayan} parça sığmıyor` : dugme}</td></tr>`;
  h += `<div class="lkTablo"><table class="kesimOzet"><thead><tr><th>Levha (mm)</th><th>Levha</th><th>Alınan (m²)</th><th>Artık (m²)</th><th>Fire</th>${R.fiyatli ? '<th>Yaklaşık tutar</th>' : ''}<th></th></tr></thead><tbody>
    ${R.karma && R.karma.alinan < eniyi.alinan - 0.01 ? satir('<b>Her malzeme kendi ölçüsünden</b>', R.karma, '<button type="button" class="mini" data-lk="karma">Bunu kullan</button>', ' class="lkEn"') : ''}
    ${R.satirlar.map((s, i) => satir(`<b>${olcuYazi(s.olcu)}</b>`, s, ayniMi(s) ? 'Şimdiki' : `<button type="button" class="mini" data-lk="${i}">Bunu kullan</button>`, !i && !(R.karma && R.karma.alinan < eniyi.alinan - 0.01) ? ' class="lkEn"' : '')).join('')}</tbody></table></div>`;
  if (R.karma && R.karma.alinan < eniyi.alinan - 0.01) h += `<p class="aciklama"><b>Her malzeme kendi ölçüsünden:</b> ${R.karma.gruplar.map(g => `${kac(g.ad)} ${g.kalinlik} mm: ${g.levha} × ${olcuYazi(g.olcu)}`).join(' · ')}</p>`;
  const fark = yuv(R.simdi.alinan - Math.min(eniyi.alinan, R.karma?.alinan ?? 1e9));
  return `${h}<p class="aciklama">${fark > 0.05 ? `En iyi seçenek şimdikinden <b>${sy(fark)} m² daha az levha</b> aldırır.` : 'Şimdiki ölçü zaten en az levhayı aldırıyor.'} Sıralama alınan alana göredir. ${R.fiyatli ? 'Tutar, girdiğiniz levha fiyatının m² karşılığıyla hesaplandı; başka ölçünün fiyatını tedarikçinizden sorun.' : 'Tutar için maliyet sayfasında levha fiyatlarını girin.'} Uzun levhanın makinenizin tablasına sığdığından emin olun.</p><button type="button" data-lk="ara">Yeniden karşılaştır</button></div>`;
}
