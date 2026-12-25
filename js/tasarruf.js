// Levha tasarrufu: dolap derinliğinde ya da üst hatta küçük bir kısaltma kaç levha kazandırır. Her aday için gerçek kesim planı yeniden kurulur;
// yeni uyarı çıkaran ya da çakışma yaratan aday önerilmez. Yalnız açık odadaki dolaplar değişir, levha sayısı bütün projenindir. 3B kütüphaneye bağlı değildir.
import { TANIM, AGACLI } from './moduller.js';
import { kesimPlani } from './kesimplan.js';
import { uyarilar } from './yerlesim.js';
import { denetle } from './denetim.js';
import { enAzYukseklik } from './duzelt.js';

export const TS_AZ = { alt: 550, boy: 550, ust: 280 }; // inilecek en az derinlik (mm): ankastre cihaz ve tabak için
export const SON_LEVHA = 20; // doluluğu bundan az olan levha "neredeyse boş" sayılır (%)
const DERIN = [10, 20, 30], HAT = [20, 40, 60];
const sinif = m => TANIM[m.tip]?.sinif, DUZ = m => m.duvar !== 'ada' && !/_l?kose$|kavis|_uc$|^(panel|kapama|dolgu|davlumbaz)|^gen_|^duk_|^sal_/.test(m.tip) && !m.egik;
const levhaliMi = m => !['buzdolabi', 'alt_solo', 'alt_bulasik', 'alt_camasir', 'boy_camasir'].includes(m.tip);

// Adaylar: [{ tur, eksi, yazi, degis: Map(id → alanlar) }], küçük değişiklikten büyüğe
export function tasarrufAdaylari(p) {
  const L = p.moduller.filter(m => DUZ(m) && levhaliMi(m)), out = [];
  const derinlik = (tur, ad, l) => {
    if (!l.length) return null;
    const d = Math.max(...l.map(m => m.d)), sira = l.filter(m => m.d === d);
    return DERIN.filter(e => d - e >= TS_AZ[tur]).map(e => ({ tur, eksi: e, yazi: `${ad} derinliği ${d} mm yerine ${d - e} mm`, degis: new Map(sira.map(m => [m.id, { d: d - e }])) }));
  };
  // alt ve boy dolapların önü aynı hizadaysa birlikte kısalır
  const altlar = p.moduller.filter(m => sinif(m) === 'alt' && DUZ(m) && m.y < 300), boylar = L.filter(m => sinif(m) === 'boy'), enD = l => Math.max(0, ...l.map(m => m.d)), hiza = altlar.length && enD(altlar) === enD(boylar);
  const A = derinlik('alt', hiza ? 'Alt ve boy dolapların' : 'Alt dolapların', hiza ? [...altlar, ...boylar] : altlar) || [], U = derinlik('ust', 'Üst dolapların', L.filter(m => sinif(m) === 'ust')) || [], B = hiza ? [] : derinlik('boy', 'Boy dolapların', boylar) || [];
  out.push(...A, ...U, ...B);
  // üst hat: tepesi en yüksekte biten dolapların hepsi birlikte kısalır
  const tepeli = p.moduller.filter(m => ['ust', 'boy'].includes(sinif(m))), tepe = Math.max(0, ...tepeli.map(m => m.y + m.h)), hat = tepeli.filter(m => Math.abs(m.y + m.h - tepe) < 1);
  if (hat.length && hat.every(m => !AGACLI.has(m.tip) && DUZ(m) && levhaliMi(m))) for (const e of HAT) if (hat.every(m => m.h - e >= enAzYukseklik(m)))
    out.push({ tur: 'hat', eksi: e, yazi: `Üst hat yerden ${tepe} mm yerine ${tepe - e} mm`, degis: new Map(hat.map(m => [m.id, { h: m.h - e }])) });
  for (let i = 0; i < Math.min(A.length, U.length); i++) out.push({ tur: 'ikisi', eksi: A[i].eksi, yazi: `${A[i].yazi}, ${U[i].yazi.toLocaleLowerCase('tr')}`, degis: new Map([...A[i].degis, ...U[i].degis]) });
  return out;
}
export const tasarrufUygula = (p, a) => ({ ...p, moduller: p.moduller.map(m => a.degis.has(m.id) ? { ...m, ...a.degis.get(m.id) } : m) });

const ozet = plan => new Map(plan.gruplar.map(g => [g.anahtar, { ad: `${g.ad} ${g.kalinlik} mm`, renk: g.renk, n: g.levhalar.length }]));
const sorun = p => uyarilar(p).length + denetle(p).maddeler.filter(m => m.tur === 'uyari').length;

// Tek tek ilerleyen arama: her adımda { bitti, sira, toplam } verir, sonunda { levha, liste, son } döner (arayüz arada nefes alır).
// liste: [{ aday, levha, kazanc, gruplar: [{ ad, renk, once, sonra }] }]; aynı türde en küçük değişiklik yazılır, daha büyüğü ancak daha çok kazandırıyorsa
export function* tasarrufAra(p, ekler = []) {
  const ilk = kesimPlani(p, ekler), O = ozet(ilk), S = sorun(p), adaylar = tasarrufAdaylari(p), liste = [];
  for (const [i, a] of adaylar.entries()) {
    yield { sira: i + 1, toplam: adaylar.length };
    const q = tasarrufUygula(p, a), plan = kesimPlani(q, ekler), kazanc = ilk.levha - plan.levha;
    if (kazanc < 1 || plan.gruplar.some(g => g.sigmayan.length > (ilk.gruplar.find(o => o.anahtar === g.anahtar)?.sigmayan.length || 0)) || liste.some(x => (x.aday.tur === a.tur || a.tur === 'ikisi') && x.kazanc >= kazanc) || sorun(q) > S) continue;
    const Y = ozet(plan);
    liste.push({ aday: a, levha: plan.levha, kazanc, gruplar: [...O].filter(([k, g]) => (Y.get(k)?.n || 0) !== g.n).map(([k, g]) => ({ ad: g.ad, renk: g.renk, once: g.n, sonra: Y.get(k)?.n || 0 })) });
  }
  liste.sort((x, y) => y.kazanc - x.kazanc || x.aday.eksi - y.aday.eksi);
  return { levha: ilk.levha, aday: adaylar.length, liste, son: sonLevhalar(ilk) };
}
// Neredeyse boş levhalar: üstündeki birkaç parça artıktan kesilirse levha açılmaz
export const sonLevhalar = plan => plan.gruplar.flatMap(g => g.levhalar.filter(l => l.doluluk <= SON_LEVHA).map(l => ({ ad: `${g.ad} ${g.kalinlik} mm`, renk: g.renk, doluluk: l.doluluk, parcalar: l.konan.map(c => `${c.ad} ${c.boy} × ${c.en}`) })));

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Kesim planı özetindeki bölüm. durum: null | { sira, toplam } | { sonuc } | { uygulandi: yazı }
export function tasarrufBolumu(durum) {
  const bas = '<div class="tsBolum yazdirma"><h2 class="araBaslik">Levha tasarrufu</h2>', dugme = y => `<button type="button" data-ts="ara">${y}</button>`;
  if (durum?.toplam) return `${bas}<p class="aciklama" role="status">Deneniyor: ${durum.sira} / ${durum.toplam}</p></div>`;
  if (!durum?.sonuc) return `${bas}${durum?.uygulandi ? `<p><b>Uygulandı:</b> ${kac(durum.uygulandi)}. Beğenmezseniz geri alın.</p>` : ''}<p class="aciklama">Dolap derinliğini ya da üst hattı birkaç santim kısaltmak bazen bir levha kazandırır. Program denesin, siz karar verin.</p>${dugme('Tasarruf ara')}</div>`;
  const r = durum.sonuc;
  return `${bas}${r.liste.length ? `<ul class="tsListe">${r.liste.map((x, i) => `<li><span><b>${kac(x.aday.yazi)}</b><br>${x.kazanc} levha kazandırır: ${x.gruplar.map(g => `${kac(g.ad)} ${g.once} → ${g.sonra}`).join(', ')}</span><button type="button" data-ts="${i}">Uygula</button></li>`).join('')}</ul>` : `<p>${r.aday ? 'Küçük bir ölçü değişikliği levha kazandırmıyor.' : 'Bu projede denenecek dolap yok.'}</p>`}
    ${r.son.length ? `<p class="aciklama"><b>Neredeyse boş levha:</b> ${r.son.map(s => `${kac(s.ad)} (doluluk %${s.doluluk}): ${s.parcalar.slice(0, 4).map(kac).join(', ')}${s.parcalar.length > 4 ? ` ve ${s.parcalar.length - 4} parça daha` : ''}`).join(' · ')}. Elinizde bu parçaları çıkaracak artık varsa yeni levha açmayın.</p>` : ''}
    <p class="aciklama">Açık odadaki dolaplar denendi. Ölçüyü değiştirmeden önce cihazların gömme derinliğine ve kullandığınız ray boyuna bakın.</p>${dugme('Yeniden ara')}</div>`;
}
