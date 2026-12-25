// Serbest parça: dolap çizmeden, yalnız ölçüsü verilen levha parçaları (raf, yan, panel). Kesim listesine, plana, etikete, bantlamaya ve CNC programına girer.
// Kayıt projededir: p.serbest = { malzeme, renk, kalinlik, teklif, satir: [{ id, ad, malzeme, renk, kalinlik, boy, en, adet, bb, be }] }. bb: bantlanan boy kenarı sayısı (0–2), be: bantlanan en kenarı sayısı (0–2).
import { listeOku } from './kapaklistesi.js';
import { renkAdi } from './renkler.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ara = (v, a, b, y) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(b, Math.max(a, n)) : y; };
const RENK = r => /^#[0-9a-f]{6}$/i.test(r || '');
export const SERBEST_MALZEME = { Gövde: 'Gövde levhası', Kapak: 'Kapak levhası', Arkalık: 'Arkalık' };
const projeRengi = (p, m) => (m === 'Kapak' ? p?.renk?.kapak : p?.renk?.govde) || '#ffffff', kalin = m => m === 'Arkalık' ? 8 : 18, mal = m => Object.hasOwn(SERBEST_MALZEME, m) ? m : 'Gövde';

export function serbestListesi(p) {
  const h = p?.serbest || {}, m = mal(h.malzeme), n = v => Math.round(Number(v) * 10) / 10;
  return { malzeme: m, renk: RENK(h.renk) ? h.renk : projeRengi(p, m), kalinlik: ara(h.kalinlik, 3, 50, kalin(m)), ...(h.teklif ? { teklif: true } : null),
    satir: (Array.isArray(h.satir) ? h.satir : []).filter(s => s && s.boy > 0 && s.en > 0).slice(0, 400).map((s, i) => { const k = mal(s.malzeme || m); return { id: String(s.id || i), ad: String(s.ad || '').slice(0, 40), malzeme: k, renk: RENK(s.renk) ? s.renk : projeRengi(p, k),
      kalinlik: ara(s.kalinlik, 3, 50, kalin(k)), boy: n(s.boy), en: n(s.en), adet: Math.round(ara(s.adet, 1, 999, 1)), bb: Math.round(ara(s.bb, 0, 2, 0)), be: Math.round(ara(s.be, 0, 2, 0)) }; }) };
}
// Yazılı liste: her satır bir parça; kenar bandı da yazılabilir ("4 kenar", "2 boy", "1 boy 2 en", "bantsız"). o: { birim, sira, bb, be }
export function serbestOku(metin, o = {}) {
  const ham = String(metin || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean), satir = [], okunmayan = [], L = ham.map(h => {
    let s = h.toLocaleLowerCase('tr'), bb = null, be = null;
    s = s.replace(/bantsız|bant yok/g, () => { bb = be = 0; return ' '; }).replace(/(?:4|dört)\s*kenar(?:ı)?/g, () => { bb = be = 2; return ' '; });
    s = s.replace(/([12])\s*boy(?![a-zçğıöşü])/g, (_, n) => { bb = +n; be ??= 0; return ' '; }).replace(/([12])\s*en(?![a-zçğıöşü])/g, (_, n) => { be = +n; bb ??= 0; return ' '; }).replace(/\bbant(lı)?(?![a-zçğıöşü])/g, ' ');
    return { h, s: s.trim(), bb, be };
  });
  const birim = o.birim && o.birim !== 'oto' ? o.birim : listeOku(L.map(x => x.s).join('\n'), { ...o, birim: 'oto' }).birim;
  for (const x of L) {
    const r = listeOku(x.s, { ...o, birim }).satir[0];
    if (!r || r.boy2 || r.boy < 30 || r.en < 20 || r.boy > 5600 || r.en > 2200) { if (/\d/.test(x.h)) okunmayan.push(x.h); continue; }
    const ad = r.ad ? r.ad[0].toLocaleUpperCase('tr') + r.ad.slice(1) : '';
    satir.push({ ad, boy: r.boy, en: r.en, adet: r.adet, bb: x.bb ?? (Number(o.bb) || 0), be: x.be ?? (Number(o.be) || 0) });
  }
  return { satir, okunmayan, birim };
}
// Kesim listesinin satırları. kn: bantlı kenarlar [üst boy, alt boy, sol en, sağ en]
export const serbestKesim = p => serbestListesi(p).satir.map((s, i) => ({ malzeme: s.malzeme, renk: s.renk, kalinlik: s.kalinlik, ad: `S${i + 1} ${s.ad || 'Parça'}`, boy: s.boy, en: s.en, adet: s.adet, bant: s.bb * s.boy + s.be * s.en, serbest: i + 1, kn: '' + (s.bb > 0 ? 1 : 0) + (s.bb > 1 ? 1 : 0) + (s.be > 0 ? 1 : 0) + (s.be > 1 ? 1 : 0) }));
export const kenarSay = kn => ({ boy: Number(kn[0]) + Number(kn[1]), en: Number(kn[2]) + Number(kn[3]) });
export const kenarYazi = kn => { const k = kenarSay(kn); return k.boy + k.en === 4 ? '4 kenar' : [k.boy && `${k.boy} boy`, k.en && `${k.en} en`].filter(Boolean).join(' + ') + ' kenarı'; };

const sec = (ozn, l, d) => `<select ${ozn}>${l.map(([k, a]) => `<option value="${kac(k)}"${String(k) === String(d) ? ' selected' : ''}>${kac(a)}</option>`).join('')}</select>`;
const KENAR = [[0, 'yok'], [1, '1 kenar'], [2, '2 kenar']];
export function serbestSayfa(p, { metin = '', birim = 'oto', sira = 'boy-en', bb = 0, be = 0, okunmayan = [] } = {}, teklif = '') {
  const L = serbestListesi(p), top = L.satir.reduce((t, s) => t + s.adet, 0), alan = L.satir.reduce((t, s) => t + s.boy * s.en * s.adet / 1e6, 0), bant = serbestKesim(p).reduce((t, s) => t + s.bant * s.adet / 1000, 0), y = (n, b = 2) => n.toLocaleString('tr-TR', { maximumFractionDigits: b });
  const inp = (s, k, tur, d) => `<input type="${tur}" data-sb-satir="${kac(s.id)}|${k}" value="${kac(d)}" aria-label="${{ ad: 'Ad', boy: 'Boy', en: 'En', adet: 'Adet', kalinlik: 'Kalınlık', renk: 'Renk' }[k]}"${tur === 'number' ? ' inputmode="decimal" step="any"' : ''}>`;
  return `<div class="sayfa pgSayfa kaSayfa sbSayfa"><header><h1>Serbest parça</h1><span>${kac(p.ad || '')}${top ? ` · ${top} parça · ${y(alan)} m² · ${y(bant, 1)} m bant` : ''}</span></header>
  <p class="aciklama">Dolap çizmeden levhadan kesilecek raf, yan ve paneller için. Ölçüleri yazın ya da Excel’den, mesajdan yapıştırın; her satır bir parçadır.</p>
  <div class="ekranda"><textarea class="kaMetin" data-sb="metin" rows="6" aria-label="Parça ölçüleri" placeholder="Raf 764 x 300 x 4  1 boy&#10;Yan 720 x 560 2 adet 2 boy 1 en&#10;1200 x 400 4 kenar">${kac(metin)}</textarea>
  <div class="kagitAyar"><label class="alan"><span>Levha</span>${sec('data-sb-ayar="malzeme"', Object.entries(SERBEST_MALZEME), L.malzeme)}</label><label class="alan"><span>Renk${renkAdi(L.renk) ? `: ${kac(renkAdi(L.renk))}` : ''}</span><input type="color" data-sb-ayar="renk" value="${L.renk}"></label><label class="alan"><span>Kalınlık (mm)</span><input type="number" data-sb-ayar="kalinlik" value="${L.kalinlik}" min="3" max="50"></label>
    <label class="alan"><span>Birim</span>${sec('data-sb="birim"', [['oto', 'Kendisi anlasın'], ['mm', 'mm'], ['cm', 'cm']], birim)}</label><label class="alan"><span>Sıra</span>${sec('data-sb="sira"', [['boy-en', 'Boy × en'], ['en-boy', 'En × boy']], sira)}</label>
    <label class="alan"><span>Boy kenarı bandı (yazmayanlarda)</span>${sec('data-sb="bb"', KENAR, bb)}</label><label class="alan"><span>En kenarı bandı (yazmayanlarda)</span>${sec('data-sb="be"', KENAR, be)}</label></div>
  <div class="pgDugme"><button type="button" class="birincil" data-sb-is="ekle">Listeye ekle</button></div>${okunmayan.length ? `<p class="pgSonuc kotu"><b>${okunmayan.length} satır okunamadı:</b> ${okunmayan.slice(0, 6).map(kac).join(' · ')}</p>` : ''}</div>
  ${L.satir.length ? `<div class="tabloKap"><table class="pgTablo klTablo sbTablo"><thead><tr><th>No</th><th>Ad</th><th>Levha</th><th>Renk</th><th>Kalınlık</th><th>Boy</th><th>En</th><th>Adet</th><th>Boy bandı</th><th>En bandı</th><th class="ekranda"></th></tr></thead><tbody>${L.satir.map((s, i) => `<tr><td>S${i + 1}</td><td>${inp(s, 'ad', 'text', s.ad)}</td><td>${sec(`data-sb-satir="${kac(s.id)}|malzeme" aria-label="Levha"`, Object.entries(SERBEST_MALZEME), s.malzeme)}</td><td>${inp(s, 'renk', 'color', s.renk)}</td><td>${inp(s, 'kalinlik', 'number', s.kalinlik)}</td><td>${inp(s, 'boy', 'number', s.boy)}</td><td>${inp(s, 'en', 'number', s.en)}</td><td>${inp(s, 'adet', 'number', s.adet)}</td><td>${sec(`data-sb-satir="${kac(s.id)}|bb" aria-label="Boy kenarı bandı"`, KENAR, s.bb)}</td><td>${sec(`data-sb-satir="${kac(s.id)}|be" aria-label="En kenarı bandı"`, KENAR, s.be)}</td><td class="ekranda"><button type="button" data-sb-sil="${kac(s.id)}" aria-label="S${i + 1} parçasını sil">Sil</button></td></tr>`).join('')}</tbody></table></div>
  <div class="pgDugme ekranda"><button type="button" class="birincil" data-kl-git="program">CNC programları</button><button type="button" data-kl-git="plan">Kesim planı</button><button type="button" data-kl-git="etiket">Etiketler</button><button type="button" data-kl-git="bant">Bantlama listesi</button><button type="button" data-sb-is="bosalt">Listeyi boşalt</button></div>
  ${teklif}<p class="aciklama">Parçalar bu projenin kesim listesine, planına, etiketlerine, maliyetine ve CNC programına eklenir. Boy, desen yönündeki ölçüdür. Ölçüler bitmiş ölçüdür; delik ve kanal açılmaz.</p>` : ''}</div>`;
}
