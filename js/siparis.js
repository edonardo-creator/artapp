// Tedarikçi siparişi: projenin malzemeleri (levha, kenar bandı, tezgah, cam, hırdavat, aksesuar, boya)
// tedarikçilere göre ayrılır; her tedarikçi için yazdırılacak ya da mesajla gönderilecek sipariş formu çıkar.
// Tedarikçi listesi ve hangi kalemin kime gideceği bütün projelerde ortaktır (ayar: { liste, grup, kalem }).
import { maliyet, projeHirdavati } from './maliyet.js';
import { kesimListesi, modulNumaralari } from './kesim.js';
import { kesimPlani, planAyari } from './kesimplan.js';
import { odaGorunumleri } from './odalar.js';
import { projeAyarla, modulKapakStili, KAPAK_MODELLERI } from './moduller.js';
import { kulpAdi } from './kulplar.js';
import { uretimAyari, BANTSIZ_KAPAK, URETIM_SECENEK } from './uretim.js';
import { aksesuarListesi } from './aksesuarlar.js';
import { renkAdi } from './renkler.js';
import { tezgahAdi } from './tezgahkatalog.js';

export const SIPARIS_GRUPLARI = ['Levha', 'Kapak', 'Kenar bandı', 'Tezgah', 'Cam', 'Hırdavat', 'Aksesuar', 'Boya'];
export const BANT_PAYI = 0.1; // kenar bandında kesim ve uç payı

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sayi = (n, b = 2) => (Number(n) || 0).toLocaleString('tr-TR', { maximumFractionDigits: b });
const renkYazi = r => (r ? renkAdi(r) || 'renk kodu ' + String(r) : '');

// Ortak ayarın temizlenmiş kopyası
export function tedarikAyari(a) {
  const liste = (Array.isArray(a?.liste) ? a.liste : []).filter(t => t && t.id).slice(0, 40)
    .map(t => ({ id: String(t.id).slice(0, 24), ad: String(t.ad || '').slice(0, 60), tel: String(t.tel || '').slice(0, 30), not: String(t.not || '').slice(0, 120) }));
  const var_ = new Set(liste.map(t => t.id)), sec = o => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, v]) => var_.has(v)));
  const disKapak = Array.isArray(a?.disKapak) ? URETIM_SECENEK.kapak.filter(t => a.disKapak.includes(t)) : [...DIS_KAPAK];
  return { liste, grup: sec(a?.grup), kalem: sec(a?.kalem), disKapak };
}

// Projenin sipariş kalemleri: [{ grup, anahtar, ad, renk, olcu, miktar, birim }]
export function siparisKalemleri(p, fiyat = {}, ham = null) {
  const out = [], U = uretimAyari(p), dis = new Set(tedarikAyari(ham || {}).disKapak);
  const ekle = (grup, anahtar, ad, miktar, birim, renk = '', olcu = '') => { if (miktar > 0) out.push({ grup, anahtar, ad, renk, olcu, miktar, birim }); };
  // Levha: kesim planındaki levha sayısı (renk ve kalınlığa göre)
  const plan = kesimPlani(p), pa = planAyari(p);
  for (const g of plan.gruplar) {
    const tur = g.tur || (g.malzeme === 'Kapak' ? U.kapak : g.malzeme === 'Gövde' ? U.govde : '');
    if (g.malzeme === 'Kapak' && dis.has(tur)) continue; // hazır kapak: levha alınmaz, kapak atölyesine ölçüyle sipariş edilir
    ekle('Levha', `levha|${g.malzeme}|${tur}|${g.kalinlik}|${g.renk}`, `${g.malzeme} levhası ${sayi(g.kalinlik, 1)} mm${tur ? ' · ' + tur : ''}`, g.levhalar.length, 'levha', renkYazi(g.renk), `${pa.boy} × ${pa.en} mm`);
  }
  // Hazır kapak: lake, membran… kapaklar adet ve m² olarak (kapak kapak liste “Kapak siparişi” formundadır)
  const hazir = new Map(), KS = kapakSiparisi(p, { dis });
  for (const s of KS.satirlar) {
    const a = `${s.tur}|${s.renk}`, h = hazir.get(a) || hazir.set(a, { tur: s.tur, renk: s.renk, adet: 0, alan: 0 }).get(a);
    h.adet += s.adet; h.alan += s.boy * s.en * s.adet / 1e6;
  }
  for (const [a, h] of hazir) ekle('Kapak', 'kapak|' + a, `${h.tur} kapak (ölçüleri kapak siparişi formunda)`, h.adet, 'adet', renkYazi(h.renk), `${sayi(h.alan)} m²`);
  // Kenar bandı: levha rengine göre metre (kesim ve uç payıyla yukarı yuvarlanır)
  const bant = new Map();
  for (const o of odaGorunumleri(p)) {
    for (const s of kesimListesi(o.proje).satirlar) {
      const tur = s.malzeme === 'Kapak' ? s.tur || U.kapak : '';
      if (!s.bant || (s.malzeme === 'Kapak' && BANTSIZ_KAPAK.has(tur))) continue;
      const a = `${s.malzeme}|${s.renk}`;
      (bant.get(a) || bant.set(a, { malzeme: s.malzeme, renk: s.renk, m: 0 }).get(a)).m += s.bant / 1000;
    }
  }
  projeAyarla(p.ayar);
  for (const [a, b] of bant) ekle('Kenar bandı', 'bant|' + a, `${b.malzeme} kenar bandı`, Math.ceil(b.m * (1 + BANT_PAYI)), 'm', renkYazi(b.renk), 'levha rengiyle');
  // Tezgah, cam, hırdavat ve boya: maliyet hesabındaki miktarlar
  const M = maliyet(p, fiyat);
  projeAyarla(p.ayar);
  for (const k of M.kalemler) {
    if (k.grup === 'Tezgah') ekle('Tezgah', k.anahtar, k.anahtar === 'tezgah' ? 'Tezgah, ' + tezgahAdi(p) : k.ad, k.miktar, k.birim);
    else if (k.grup === 'Boya' && dis.has('Lake') && KS.adet && !KS.digerAdet) continue; // bütün kapaklar atölyeden hazır geliyor: boya alınmaz
    else if (k.grup === 'Cam' || k.grup === 'Hırdavat' || k.grup === 'Boya') ekle(k.grup, k.anahtar, k.ad, k.miktar, k.birim);
  }
  // Aksesuar: dolaplara takılı ürünler ve projeye katalogdan eklenenler
  for (const h of projeHirdavati(p)) if (h.anahtar.startsWith('aksesuar|')) ekle('Aksesuar', h.anahtar, h.ad, h.miktar, h.birim);
  projeAyarla(p.ayar);
  const aks = new Map();
  for (const x of aksesuarListesi(p)) {
    const a = `katalog|${x.kod || x.ad}|${x.renk}`, e = aks.get(a) || aks.set(a, { ad: x.ad + (x.kod ? ' · ' + x.kod : ''), renk: x.renk, adet: 0 }).get(a);
    e.adet += x.adet;
  }
  for (const [a, e] of aks) ekle('Aksesuar', a, e.ad, e.adet, 'adet', e.renk);
  return out;
}

// Dışarıdan, kapak atölyesinden hazır gelen kapak türlerinin başlangıç seçimi (levhası alınmaz, atölyeye ölçüyle sipariş edilir).
// Hangi türlerin dışarıdan geldiği ortak tedarik ayarındadır (disKapak); lake işaretli değilse kapaklar atölyede boyanır.
export const DIS_KAPAK = new Set(['Lake', 'Membran', 'Akrilik', 'Highgloss', 'Masif']);

// Kapak siparişi: kapak kapak liste (aynı ölçü, model, renk ve delikteki kapaklar tek satır). hepsi: melamin kapaklar da
export function kapakSiparisi(p, { hepsi = false, dis = DIS_KAPAK } = {}) {
  const U = uretimAyari(p), odalar = odaGorunumleri(p), satirlar = [];
  let digerAdet = 0;
  for (const o of odalar) {
    const op = o.proje, k = kesimListesi(op), { no, sirali } = modulNumaralari(op), modul = new Map(sirali.map(m => [no[m.id], m]));
    for (const s of k.satirlar) {
      if (s.malzeme !== 'Kapak') continue;
      const tur = s.tur || U.kapak;
      if (!hepsi && !dis.has(tur)) { digerAdet += s.adet; continue; }
      const md = s.moduller.map(n => modul.get(n)).filter(Boolean);
      const model = [...new Set(md.map(m => KAPAK_MODELLERI[modulKapakStili(m)]).filter(Boolean))].join(', ') || (md.length ? '' : 'Düz panel');
      const kulp = [...new Set(md.filter(m => m.kulp).map(m => kulpAdi(m.kulp)))].join(', ');
      satirlar.push({ oda: o.ad, moduller: s.moduller, ad: s.ad, model, kulp, tur, renk: s.renk, kalinlik: s.kalinlik, boy: s.boy, en: s.en, adet: s.adet, islem: islemYazi(s.islem) });
    }
  }
  projeAyarla(p.ayar);
  return { satirlar, adet: satirlar.reduce((t, s) => t + s.adet, 0), alan: satirlar.reduce((t, s) => t + s.boy * s.en * s.adet / 1e6, 0), digerAdet, cokOda: odalar.length > 1 };
}

// Kesim listesindeki işlem özeti: aynı işlemler farklı sırayla yazılmışsa bir kez, farklıysa “ya da” ile (ör. sağ ve sol menteşeli)
const islemYazi = t => [...new Set(String(t || '').split(' / ').filter(Boolean).map(x => x.split(' · ').sort((a, b) => /Ø35/.test(b) - /Ø35/.test(a) || a.localeCompare(b)).join(' · ')))].join(' ya da ');

// Kapak siparişinin mesaj metni
export function kapakMetni(K, b = {}) {
  const satir = [`${b.firma ? b.firma + ' — ' : ''}Kapak siparişi${b.no ? ' ' + b.no : ''}`, b.tarih ? 'Tarih: ' + b.tarih : '', b.proje ? 'İş: ' + b.proje : '', `Toplam: ${K.adet} kapak, ${sayi(K.alan)} m²`, 'Ölçüler mm, bitmiş kapak ölçüsü (boy × en).', ''].filter((x, i) => x || i === 5);
  K.satirlar.forEach((s, i) => satir.push(`${i + 1}. ${s.ad} ${s.boy} × ${s.en} × ${sayi(s.kalinlik, 1)} — ${s.adet} adet · ${[s.model, s.tur, renkYazi(s.renk)].filter(Boolean).join(' · ')}${s.islem ? ' · ' + s.islem : ''}${s.kulp ? ' · kulp: ' + s.kulp : ''}`));
  if (b.iletisim) satir.push('', b.iletisim);
  return satir.join('\n');
}

// Kapak siparişi sayfası: ekranda atölye seçimi ve gönderme (baskıya çıkmaz), ardından yazdırılacak form
export function kapakSiparisSayfa(p, firma = {}, ham = {}, { hepsi = false } = {}, tarih = new Date()) {
  const ayar = tedarikAyari(ham), dis = new Set(ayar.disKapak), K = kapakSiparisi(p, { hepsi, dis }), ted = ayar.liste.find(t => t.id === ayar.grup.Kapak) || null;
  const no = siparisNo(p, tarih).replace(/^S-/, 'K-'), gun = tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const b = p.bilgi || {}, is = [p.ad, b.musteri].filter(Boolean).join(' · '), tel = telefonNo(ted?.tel);
  const metin = kapakMetni(K, { firma: firma.ad, no, tarih: gun, proje: is, iletisim: firma.iletisim });
  const giris = `<section class="sayfa maliyet tk-giris yazdirma siparisGiris"><header><h1>Kapak atölyesi<small>Bu bölüm baskıya çıkmaz. Atölye seçimi bütün projelerde geçerlidir.</small></h1><span>${K.adet} kapak</span></header>
    <div class="kagitAyar">${ayar.liste.length ? `<label class="alan genis"><span>Kapak atölyesi</span><select data-ted-grup="Kapak"><option value="">Seçilmedi</option>${ayar.liste.map(t => `<option value="${kac(t.id)}"${t.id === ted?.id ? ' selected' : ''}>${kac(t.ad || 'Adsız tedarikçi')}</option>`).join('')}</select></label>` : '<span>Atölyeyi seçebilmek için önce “Tedarikçi siparişi” sayfasında “Tedarikçi ekle” ile kapak atölyenizi ekleyin.</span>'}
    <label class="onay"><input type="checkbox" data-kapak-hepsi="1"${hepsi ? ' checked' : ''}> Atölyede kesilen kapakları da listele</label></div>
    <div class="kagitAyar disKapak"><span>Atölyeden hazır gelen kapak türleri:</span>${URETIM_SECENEK.kapak.map(t => `<label class="onay"><input type="checkbox" data-dis-kapak="${t}"${dis.has(t) ? ' checked' : ''}> ${t}</label>`).join('')}</div>
    ${K.adet ? `<div class="spDugmeler"><button type="button" data-kapak-kopya="1">Sipariş metnini kopyala</button>${tel ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(metin)}" target="_blank" rel="noopener">WhatsApp ile gönder</a>` : `<small>${ted ? 'WhatsApp için atölyenin cep telefonunu Tedarikçi siparişi sayfasında yazın.' : 'WhatsApp ile göndermek için atölyeyi seçin.'}</small>`}</div>` : ''}
    <p class="aciklama">İşaretli türdeki kapaklar atölyeye ölçüyle sipariş edilir; bunların levhası malzeme siparişine yazılmaz, malzeme siparişinde “Kapak” kalemi olarak görünür. Lake işaretli değilse lake kapakların levhası ve boyası alınır (kendiniz boyarsınız). Kapak türünü Proje ayarlarındaki üretim malzemesinden ya da modülün kendi kapak malzemesinden değiştirebilirsiniz.${K.digerAdet && !hepsi ? ` Bu projede atölyede kesilecek ${K.digerAdet} kapak daha var (listede yok).` : ''}</p></section>`;
  if (!K.adet) return giris + `<section class="sayfa maliyet"><p>Bu projede kapak atölyesine gidecek kapak yok. Yukarıda işaretli türdeki kapaklar burada kapak kapak listelenir${K.digerAdet ? '; atölyede kesilen kapakları da listelemek için “Atölyede kesilen kapakları da listele” kutusunu işaretleyin' : ''}.</p></section>`;
  const modelYazi = s => [s.model, s.kulp ? 'kulp: ' + s.kulp : ''].filter(Boolean).join('<br>');
  const satirlar = K.satirlar.map((s, i) => `<tr><td>${i + 1}</td><td>${kac((K.cokOda && s.oda ? s.oda + ' · ' : '') + (s.moduller.join(', ') || '—'))}</td><td>${kac(s.ad)}</td><td>${modelYazi({ model: kac(s.model), kulp: kac(s.kulp) }) || '—'}</td><td>${kac([s.tur, renkYazi(s.renk)].filter(Boolean).join(' · '))}</td><td class="sag"><b>${s.boy}</b></td><td class="sag"><b>${s.en}</b></td><td class="sag">${sayi(s.kalinlik, 1)}</td><td class="sag"><b>${s.adet}</b></td><td class="islemHucre">${kac(s.islem || 'deliksiz')}</td></tr>`).join('');
  return giris + `<section class="sayfa maliyet siparisForm kapakForm"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Kapak siparişi<small>${kac(firma.ad || '')}${firma.iletisim ? ' · ' + kac(firma.iletisim) : ''}</small></h1><span>${no}<br>${gun}</span></header>
    <table class="spBilgi"><tbody><tr><th>Atölye</th><td>${ted ? kac(ted.ad || 'Adsız tedarikçi') + (ted.tel ? ' · ' + kac(ted.tel) : '') : '……………………………………'}</td></tr>${is ? `<tr><th>İş</th><td>${kac(is)}</td></tr>` : ''}<tr><th>Toplam</th><td><b>${K.adet} kapak</b> · ${sayi(K.alan)} m²</td></tr>${ted?.not ? `<tr><th>Not</th><td>${kac(ted.not)}</td></tr>` : ''}</tbody></table>
    <table class="maliyetTablo"><thead><tr><th>#</th><th>Modül</th><th>Parça</th><th>Model</th><th>Malzeme · renk</th><th class="sag">Boy</th><th class="sag">En</th><th class="sag">Kal.</th><th class="sag">Adet</th><th>Delik ve yuva</th></tr></thead><tbody>${satirlar}</tbody></table>
    <p class="aciklama">Ölçüler mm, bitmiş kapak ölçüsüdür. Boy dik yöndür (çekmece önünde yükseklik); desenli yüzeyde desen boy yönündedir. Modül numarası teknik çizimdeki numaradır. Delik ve yuva: Ø35 menteşe yuvası (kenardan merkeze 23 mm, 15 mm derin), Ø3 menteşe vida işareti, Ø5 kulp deliği; delik yerleri için İşleme föyünü de gönderin. Delikleri kendiniz açacaksanız atölyeye “deliksiz” yazın.</p>
    <p class="spImza"><span>Teslim tarihi: ……………………</span><span>Siparişi veren: ……………………</span><span>Teslim alan: ……………………</span></p></section>`;
}

// Kalemin tedarikçisi: önce kaleme özel seçim, yoksa grubunun tedarikçisi
export const kalemTedarikcisi = (k, ayar) => ayar.kalem[k.anahtar] || ayar.grup[k.grup] || '';

// Tedarikçilere göre siparişler: [{ ted ({ id, ad, tel } ya da null), kalemler }]; seçilmeyenler en sonda
export function siparisler(kalemler, ayar) {
  const m = new Map(ayar.liste.map(t => [t.id, { ted: t, kalemler: [] }])), bos = { ted: null, kalemler: [] };
  for (const k of kalemler) (m.get(kalemTedarikcisi(k, ayar)) || bos).kalemler.push(k);
  return [...m.values(), bos].filter(s => s.kalemler.length);
}

// Mesajla göndermek ya da kopyalamak için düz yazı
export function siparisMetni(s, b = {}) {
  const satir = [`${b.firma ? b.firma + ' — ' : ''}Malzeme siparişi${b.no ? ' ' + b.no : ''}`, b.tarih ? 'Tarih: ' + b.tarih : '', b.proje ? 'İş: ' + b.proje : '', ''].filter((x, i) => x || i === 3);
  let grup = '';
  for (const k of s.kalemler) {
    if (k.grup !== grup) { grup = k.grup; satir.push(`*${grup}*`); }
    satir.push(`- ${k.ad}${k.renk ? ', ' + k.renk : ''}${k.olcu ? ' (' + k.olcu + ')' : ''}: ${sayi(k.miktar)} ${k.birim}`);
  }
  if (b.iletisim) satir.push('', b.iletisim);
  return satir.join('\n');
}

// WhatsApp bağlantısı için telefon: Türkiye numarası 90 ile başlar (yalnızca rakam)
export function telefonNo(tel) {
  let d = String(tel || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '90' + d.slice(1);
  else if (d.length === 10 && d.startsWith('5')) d = '90' + d;
  return d.length >= 11 ? d : '';
}

// Sipariş numarası: proje kimliğinden ve günden (aynı gün aynı iş için değişmez)
export function siparisNo(p, tarih = new Date()) {
  let h = 0;
  for (const c of String(p.id || p.ad || '')) h = (h * 31 + c.charCodeAt(0)) % 900;
  return `S-${tarih.getFullYear()}${String(tarih.getMonth() + 1).padStart(2, '0')}${String(tarih.getDate()).padStart(2, '0')}-${h + 100}`;
}

// Sayfa: ekranda tedarikçi ayarları (baskıya çıkmaz), ardından her tedarikçi için bir sipariş formu
export function siparisSayfa(p, fiyat = {}, firma = {}, ham = {}, tarih = new Date()) {
  const ayar = tedarikAyari(ham), kalemler = siparisKalemleri(p, fiyat, ham), S = siparisler(kalemler, ayar);
  const no = siparisNo(p, tarih), gun = tarih.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const b = p.bilgi || {}, is = [p.ad, b.musteri].filter(Boolean).join(' · ');
  const secim = (veri, deger, bosYazi) => `<select ${veri}><option value="">${bosYazi}</option>${ayar.liste.map(t => `<option value="${kac(t.id)}"${t.id === deger ? ' selected' : ''}>${kac(t.ad || 'Adsız tedarikçi')}</option>`).join('')}</select>`;
  const gruplar = SIPARIS_GRUPLARI.filter(g => kalemler.some(k => k.grup === g));
  const giris = `<section class="sayfa maliyet tk-giris yazdirma siparisGiris"><header><h1>Tedarikçiler<small>Bu bölüm baskıya çıkmaz. Tedarikçi listesi ve seçimler bütün projelerde geçerlidir.</small></h1><span>${kalemler.length} kalem</span></header>
    <table class="maliyetTablo tedListe"><thead><tr><th>Tedarikçi</th><th>Telefon</th><th>Not</th><th></th></tr></thead><tbody>
    ${ayar.liste.map((t, i) => `<tr><td><input type="text" maxlength="60" data-ted-alan="${i}.ad" value="${kac(t.ad)}" placeholder="ör. Kaya Levha" aria-label="Tedarikçi adı"></td><td><input type="tel" maxlength="30" data-ted-alan="${i}.tel" value="${kac(t.tel)}" placeholder="0532 000 00 00" aria-label="Telefon"></td><td><input type="text" maxlength="120" data-ted-alan="${i}.not" value="${kac(t.not)}" placeholder="Ödeme, teslim günü…" aria-label="Not"></td><td><button type="button" class="mini tehlike" data-ted-sil="${i}" title="Tedarikçiyi listeden çıkarır">Sil</button></td></tr>`).join('')
      || '<tr><td colspan="4">Henüz tedarikçi yok. “Tedarikçi ekle” ile levhacınızı, hırdavatçınızı, camcınızı ekleyin.</td></tr>'}
    </tbody></table>
    <p><button type="button" data-ted-ekle="1">Tedarikçi ekle</button></p>
    ${ayar.liste.length && gruplar.length ? `<h2 class="araBaslik">Hangi malzeme kimden alınacak?</h2><div class="kagitAyar tedGrup">${gruplar.map(g => `<label class="alan"><span>${g}</span>${secim(`data-ted-grup="${kac(g)}"`, ayar.grup[g], 'Seçilmedi')}</label>`).join('')}</div>
    <details class="acilir"><summary>Tek tek kalem seç (bir kalem başka tedarikçiden gelecekse)</summary>
    <table class="maliyetTablo"><thead><tr><th>Kalem</th><th>Miktar</th><th>Tedarikçi</th></tr></thead><tbody>${kalemler.map(k => `<tr><td>${kac(k.ad)}${k.renk ? ` <small>${kac(k.renk)}</small>` : ''}</td><td>${sayi(k.miktar)} ${k.birim}</td><td>${secim(`data-ted-kalem="${kac(k.anahtar)}"`, ayar.kalem[k.anahtar], `Grubundaki (${kac(ayar.liste.find(t => t.id === ayar.grup[k.grup])?.ad || 'seçilmedi')})`)}</td></tr>`).join('')}</tbody></table></details>` : ''}
    <p class="aciklama">Levha sayısı kesim planından (${planAyari(p).boy} × ${planAyari(p).en} mm levha), kenar bandı kesim listesinden %${Math.round(BANT_PAYI * 100)} payla yukarı yuvarlanarak, hırdavat ve boya maliyet hesabından gelir. Elinizde artık levha ya da stok varsa siparişten önce miktarı kontrol edin.</p></section>`;
  const sayfalar = S.map((s, i) => {
    const ted = s.ted, baslik = ted ? kac(ted.ad || 'Adsız tedarikçi') : 'Tedarikçi seçilmedi';
    let satirlar = '', grup = '', n = 0;
    for (const k of s.kalemler) {
      if (k.grup !== grup) { grup = k.grup; satirlar += `<tr class="grupSatir"><th colspan="5">${kac(grup)}</th></tr>`; }
      satirlar += `<tr><td>${++n}</td><td>${kac(k.ad)}</td><td>${kac([k.renk, k.olcu].filter(Boolean).join(' · ')) || '—'}</td><td class="sag">${sayi(k.miktar)}</td><td>${kac(k.birim)}</td></tr>`;
    }
    const tel = telefonNo(ted?.tel);
    return `<section class="sayfa maliyet siparisForm"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Malzeme siparişi<small>${kac(firma.ad || '')}${firma.iletisim ? ' · ' + kac(firma.iletisim) : ''}</small></h1><span>${no}${S.length > 1 ? '/' + (i + 1) : ''}<br>${gun}</span></header>
      <table class="spBilgi"><tbody><tr><th>Tedarikçi</th><td>${baslik}${ted?.tel ? ' · ' + kac(ted.tel) : ''}</td></tr>${is ? `<tr><th>İş</th><td>${kac(is)}</td></tr>` : ''}${ted?.not ? `<tr><th>Not</th><td>${kac(ted.not)}</td></tr>` : ''}</tbody></table>
      <div class="yazdirma spDugmeler">${ted ? `<button type="button" data-ted-kopya="${kac(ted.id)}">Sipariş metnini kopyala</button>${tel ? `<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(siparisMetni(s, { firma: firma.ad, no, tarih: gun, proje: is, iletisim: firma.iletisim }))}" target="_blank" rel="noopener">WhatsApp ile gönder</a>` : '<small>WhatsApp için tedarikçinin cep telefonunu yazın.</small>'}` : '<small>Bu kalemler için yukarıdan tedarikçi seçin.</small>'}</div>
      <table class="maliyetTablo"><thead><tr><th>#</th><th>Malzeme</th><th>Renk · ölçü</th><th class="sag">Miktar</th><th>Birim</th></tr></thead><tbody>${satirlar}</tbody></table>
      <p class="spImza"><span>Teslim tarihi: ……………………</span><span>Siparişi veren: ……………………</span><span>Teslim alan: ……………………</span></p></section>`;
  }).join('');
  return giris + (sayfalar || '<section class="sayfa maliyet"><p>Bu projede sipariş edilecek malzeme yok.</p></section>');
}
