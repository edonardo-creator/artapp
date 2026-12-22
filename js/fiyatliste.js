// Fiyat listesini dosyadan almak: tedarikçinin Excel (.xlsx) ya da CSV listesi okunur, satırlar maliyet kalemleriyle eşleştirilir,
// seçilen kalemlerin fiyatı bir kerede güncellenir. Eşleştirmeler saklanır: gelecek ayın listesi tek seferde oturur.
// Dosya tarayıcıda okunur, hiçbir yere gönderilmez; Excel'i açmak için ek program gerekmez (zip ve XML burada çözülür).

// ---- Dosyayı okumak: satırlar (metin dizileri) ----
export async function tabloOku(ad, veri) {
  const u8 = veri instanceof Uint8Array ? veri : new Uint8Array(veri);
  if (u8[0] === 0x50 && u8[1] === 0x4b) return xlsxOku(u8);
  if (/\.xls$/i.test(ad)) throw new Error('Eski Excel biçimi (.xls) okunamıyor. Excel’de “Farklı kaydet › Excel Çalışma Kitabı (.xlsx)” ya da CSV seçin.');
  let metin;
  try { metin = new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch { metin = new TextDecoder('windows-1254').decode(u8); }
  return csvOku(metin.replace(/^\uFEFF/, ''));
}

export function csvOku(metin) {
  const ilk = metin.split(/\r?\n/).slice(0, 20).join('\n');
  const ayrac = [';', '\t', ','].map(a => [a, ilk.split(a).length]).sort((a, b) => b[1] - a[1])[0][0];
  const satirlar = []; let s = [], h = '', tirnak = false;
  for (let i = 0; i < metin.length; i++) {
    const c = metin[i];
    if (tirnak) { if (c === '"') { if (metin[i + 1] === '"') { h += '"'; i++; } else tirnak = false; } else h += c; continue; }
    if (c === '"' && h === '') tirnak = true;
    else if (c === ayrac) { s.push(h); h = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && metin[i + 1] === '\n') i++; s.push(h); satirlar.push(s); s = []; h = ''; }
    else h += c;
  }
  if (h !== '' || s.length) { s.push(h); satirlar.push(s); }
  return satirlar.map(r => r.map(x => x.trim())).filter(r => r.some(Boolean)).slice(0, 20000);
}

// Zip içinden dosyalar: { ad: Uint8Array } (yalnız istenenler açılır)
async function zipAc(u8, istenen) {
  const g = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let son = -1;
  for (let i = u8.length - 22; i >= Math.max(0, u8.length - 65600); i--) if (g.getUint32(i, true) === 0x06054b50) { son = i; break; }
  if (son < 0) throw new Error('Excel dosyası okunamadı (bozuk ya da şifreli olabilir).');
  let p = g.getUint32(son + 16, true);
  const n = g.getUint16(son + 10, true), cikan = {};
  for (let k = 0; k < n; k++) {
    if (g.getUint32(p, true) !== 0x02014b50) break;
    const yontem = g.getUint16(p + 10, true), boy = g.getUint32(p + 20, true), adBoy = g.getUint16(p + 28, true), ekBoy = g.getUint16(p + 30, true), notBoy = g.getUint16(p + 32, true), yer = g.getUint32(p + 42, true);
    const ad = new TextDecoder().decode(u8.subarray(p + 46, p + 46 + adBoy));
    p += 46 + adBoy + ekBoy + notBoy;
    if (!istenen(ad)) continue;
    const bas = yer + 30 + g.getUint16(yer + 26, true) + g.getUint16(yer + 28, true), ham = u8.subarray(bas, bas + boy);
    if (yontem === 0) cikan[ad] = ham;
    else if (yontem === 8) cikan[ad] = new Uint8Array(await new Response(new Blob([ham]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  }
  return cikan;
}
const xmlCoz = s => s.replace(/&(lt|gt|quot|apos|amp|#\d+|#x[0-9a-f]+);/gi, (t, e) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' }[e.toLowerCase()] ?? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1)))));
const metinler = x => [...x.matchAll(/<t(?:\s[^>]*)?>([\s\S]*?)<\/t>/g)].map(m => xmlCoz(m[1])).join('');
async function xlsxOku(u8) {
  const z = await zipAc(u8, ad => ad === 'xl/sharedStrings.xml' || /^xl\/worksheets\/sheet\d+\.xml$/.test(ad));
  const sayfa = Object.keys(z).filter(a => a.includes('worksheets')).sort((a, b) => parseInt(a.match(/\d+/)) - parseInt(b.match(/\d+/)))[0];
  if (!sayfa) throw new Error('Excel dosyasında sayfa bulunamadı.');
  const dc = new TextDecoder(), ortak = z['xl/sharedStrings.xml'] ? [...dc.decode(z['xl/sharedStrings.xml']).matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => metinler(m[1])) : [];
  const satirlar = [];
  for (const r of dc.decode(z[sayfa]).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)) {
    const s = [];
    for (const c of r[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)) {
      const ref = /r="([A-Z]+)\d+"/.exec(c[1])?.[1], tur = /t="(\w+)"/.exec(c[1])?.[1], ic = c[2] || '';
      const v = /<v>([\s\S]*?)<\/v>/.exec(ic)?.[1];
      const deger = tur === 's' ? ortak[Number(v)] ?? '' : tur === 'inlineStr' ? metinler(ic) : v != null ? xmlCoz(v) : '';
      const sut = ref ? [...ref].reduce((t, h) => t * 26 + h.charCodeAt(0) - 64, 0) - 1 : s.length;
      s[sut] = String(deger).trim();
    }
    satirlar.push(Array.from(s, x => x ?? ''));
  }
  return satirlar.filter(r => r.some(Boolean)).slice(0, 20000);
}

// ---- Sayı ve sütunlar ----
export function sayiOku(s) {
  let t = String(s ?? '').replace(/[^\d,.\-]/g, '');
  if (!/\d/.test(t)) return NaN;
  const v = t.lastIndexOf(','), n = t.lastIndexOf('.');
  if (v >= 0 && n >= 0) t = v > n ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, '');
  else if (v >= 0) t = /^-?\d{1,3}(,\d{3})+$/.test(t) && t.split(',').length > 2 ? t.replace(/,/g, '') : t.replace(/,(?=.*,)/g, '').replace(',', '.');
  else if (n >= 0 && /^-?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
  return Number(t);
}
const BASLIK = { ad: /ürün|urun|açıklama|aciklama|malzeme|tanım|tanim|cins|stok ad|ad[ıi]|description|name/i, fiyat: /fiyat|tutar|liste|price|net|birim f/i, kod: /kod|anahtar|code|stok no/i };
// Başlık satırı ve sütunlar: { baslik (satır sırası, yoksa -1), ad, fiyat, kod (-1: yok) }
export function sutunTahmin(rows) {
  const sayisal = x => x !== '' && Number.isFinite(sayiOku(x)) && !/[a-zçğıöşü]{3,}/i.test(x);
  let baslik = -1;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const r = rows[i];
    if (r.filter(x => x && !sayisal(x)).length >= 2 && (BASLIK.ad.test(r.join(' ')) || BASLIK.fiyat.test(r.join(' ')))) { baslik = i; break; }
  }
  const govde = rows.slice(baslik + 1, baslik + 200), sutun = Math.max(0, ...rows.slice(0, 200).map(r => r.length));
  const H = baslik >= 0 ? rows[baslik] : [];
  const bul = re => H.findIndex(h => re.test(h || ''));
  let fiyat = bul(BASLIK.fiyat), ad = bul(BASLIK.ad), kod = bul(BASLIK.kod);
  if (kod === ad || kod === fiyat) kod = -1;
  if (fiyat < 0) { let iyi = -1, en = 0; for (let c = 0; c < sutun; c++) { const k = govde.filter(r => sayisal(r[c] || '')).length; if (k >= en && k > 0) { en = k; iyi = c; } } fiyat = iyi; }
  if (ad < 0 || ad === fiyat) { let iyi = -1, en = 0; for (let c = 0; c < sutun; c++) { if (c === fiyat || c === kod) continue; const k = govde.reduce((t, r) => t + (sayisal(r[c] || '') ? 0 : (r[c] || '').length), 0); if (k > en) { en = k; iyi = c; } } ad = iyi; }
  return { baslik, ad, fiyat, kod, sutun, adlar: Array.from({ length: sutun }, (x, c) => H[c] || `Sütun ${String.fromCharCode(65 + (c % 26))}`) };
}
// Satırlar → [{ ad, kod, fiyat }] (fiyatı okunmayanlar atlanır)
export function listeSatirlari(rows, s) {
  return rows.slice(s.baslik + 1).map(r => ({ ad: String(r[s.ad] ?? '').trim(), kod: s.kod >= 0 ? String(r[s.kod] ?? '').trim() : '', fiyat: sayiOku(r[s.fiyat]) }))
    .filter(x => (x.ad || x.kod) && x.fiyat > 0);
}

// ---- Eşleştirme ----
const HARF = { ç: 'c', ğ: 'g', ı: 'i', i: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i', û: 'u' };
// ölçü birimleri ve tedarikçi listesinde geçmeyen, kalemin yerini anlatan sözcükler (gövde, kapak levhası…) sayılmaz
const BOS = new Set(['mm', 'cm', 'adet', 've', 'ile', 'icin', 'li', 'lu', 'lik', 'luk', 'm', 'm2', 'mtul', 'tl', 'x', 'govde', 'levha', 'levhasi', 'tahmini', 'fire', 'payiyla', 'takim']);
export const normal = s => String(s || '').toLocaleLowerCase('tr').replace(/[çğıiöşüâîû]/g, c => HARF[c] || c).replace(/(\d)([a-z])/g, '$1 $2').replace(/([a-z])(\d)/g, '$1 $2').replace(/[^a-z0-9]+/g, ' ').trim();
const kelimeler = s => normal(s.replace(/#[0-9a-f]{3,8}\b/gi, ' ')).split(' ').filter(k => k && !BOS.has(k));
export function benzerlik(a, b) {
  const A = new Set(kelimeler(a)), B = new Set(kelimeler(b));
  if (!A.size || !B.size) return 0;
  let ortak = 0; for (const k of A) if (B.has(k) || [...B].some(x => x.length > 3 && k.length > 3 && (x.startsWith(k) || k.startsWith(x)))) ortak++;
  const kapsar = ortak / A.size, jac = ortak / (A.size + B.size - ortak);
  const sayilar = [...A].filter(k => /^\d+$/.test(k));
  const ceza = sayilar.length && !sayilar.every(k => B.has(k)) ? 0.5 : 1; // kalınlık, boy gibi sayılar tutmalı
  return Math.round((0.7 * kapsar + 0.3 * jac) * ceza * 100) / 100;
}
// kalemler: [{ anahtar, ad, birim, fiyat }]; esle: { anahtar: dosyadaki ürün adı (normal) }
// Dönen her kalem için: { ...kalem, secenek: [{ i, puan }] (en iyi 12), sec: satır sırası ya da -1, kaynak: 'kod' | 'kayitli' | 'tahmin' | '' , uygula }
export function eslestir(kalemler, satirlar, esle = {}) {
  const kodla = new Map(satirlar.map((s, i) => [s.kod, i]).filter(([k]) => k)), adla = new Map(satirlar.map((s, i) => [normal(s.ad), i]));
  return kalemler.map(k => {
    const puanli = satirlar.map((s, i) => ({ i, puan: benzerlik(k.ad, s.ad) })).filter(x => x.puan > 0.2).sort((a, b) => b.puan - a.puan).slice(0, 12);
    let sec = -1, kaynak = '';
    if (kodla.has(k.anahtar)) { sec = kodla.get(k.anahtar); kaynak = 'kod'; }
    else if (esle[k.anahtar] && adla.has(esle[k.anahtar])) { sec = adla.get(esle[k.anahtar]); kaynak = 'kayitli'; }
    else if (puanli[0]?.puan >= 0.6) { sec = puanli[0].i; kaynak = 'tahmin'; }
    if (sec >= 0 && !puanli.some(x => x.i === sec)) puanli.unshift({ i: sec, puan: benzerlik(k.ad, satirlar[sec].ad) });
    return { ...k, secenek: puanli, sec, kaynak, uygula: kaynak === 'kod' || kaynak === 'kayitli' || (kaynak === 'tahmin' && puanli[0].puan >= 0.85) };
  });
}
// Dosyadaki fiyattan atölyenin fiyatı: iskonto düşülür, KDV eklenir
export const yeniFiyat = (f, { iskonto = 0, kdv = 0 } = {}) => Math.round(f * (1 - iskonto / 100) * (1 + kdv / 100) * 100) / 100;

// Dışa aktarma: Excel'in Türkçe ayarıyla açılan CSV (noktalı virgül, UTF-8 imli)
export function fiyatCsv(kalemler) {
  const h = s => /[;"\n]/.test(String(s)) ? `"${String(s).replace(/"/g, '""')}"` : String(s);
  return '\uFEFF' + [['Anahtar', 'Kalem', 'Birim', 'Fiyat'], ...kalemler.map(k => [k.anahtar, k.ad, k.birim, k.fiyat ? String(k.fiyat).replace('.', ',') : ''])].map(r => r.map(h).join(';')).join('\r\n');
}

// ---- Sayfa ----
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const para = n => n ? n.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '—';
// d: { kalemSayisi, dosya: { ad, satirSayisi } | null, sutun, rows, eslesme (eslestir sonucu), satirlar, iskonto, kdv, sonuc: { degisen, etki: [{ ad, eski, yeni }] } | null }
export function fiyatListeSayfa(d) {
  const dosya = d.dosya ? (() => {
    const S = d.sutun, secim = (alan, bos) => `<select data-fl-sutun="${alan}">${bos ? '<option value="-1">— yok</option>' : ''}${S.adlar.map((a, c) => `<option value="${c}"${S[alan] === c ? ' selected' : ''}>${kac(a)}</option>`).join('')}</select>`;
    const ornek = d.satirlar.slice(0, 3).map(s => `${kac(s.ad || s.kod)} → ${para(s.fiyat)}`).join(' · ');
    const E = d.eslesme, uygun = E.filter(k => k.uygula && k.sec >= 0);
    const satir = k => {
      const s = k.sec >= 0 ? d.satirlar[k.sec] : null, y = s ? yeniFiyat(s.fiyat, d) : 0, fark = s && k.fiyat ? Math.round((y - k.fiyat) / k.fiyat * 1000) / 10 : null;
      return `<tr class="${k.uygula && s ? 'flSecili' : ''}"><td><input type="checkbox" data-fl-uygula="${kac(k.anahtar)}"${k.uygula && s ? ' checked' : ''}${s ? '' : ' disabled'} aria-label="${kac(k.ad)} uygulansın"></td>
        <td>${kac(k.ad)} <small>${kac(k.birim)}</small></td><td class="sag">${para(k.fiyat)}</td>
        <td><select data-fl-sec="${kac(k.anahtar)}"><option value="-1">— eşleştirme yok</option>${k.secenek.map(x => `<option value="${x.i}"${x.i === k.sec ? ' selected' : ''}>${kac(d.satirlar[x.i].ad || d.satirlar[x.i].kod)} · ${para(d.satirlar[x.i].fiyat)}</option>`).join('')}</select>${k.kaynak ? `<small class="flKaynak">${{ kod: 'anahtarla', kayitli: 'geçen sefer seçilen', tahmin: 'benzer ad' }[k.kaynak]}</small>` : ''}</td>
        <td class="sag"><b>${s ? para(y) : '—'}</b></td><td class="sag${fark > 0 ? ' flArti' : fark < 0 ? ' flEksi' : ''}">${fark == null ? '' : (fark > 0 ? '+' : '') + fark.toLocaleString('tr-TR') + '%'}</td></tr>`;
    };
    return `<h2 class="araBaslik">${kac(d.dosya.ad)} · ${d.satirlar.length} fiyatlı satır</h2>
      <div class="kagitAyar flAyar"><label class="alan"><span>Ürün adı sütunu</span>${secim('ad')}</label><label class="alan"><span>Fiyat sütunu</span>${secim('fiyat')}</label><label class="alan"><span>Kod sütunu</span>${secim('kod', true)}</label>
        <label class="alan"><span>İskonto %</span><input type="number" min="0" max="90" step="0.5" data-fl-iskonto="1" value="${d.iskonto || ''}" placeholder="0"></label><label class="alan"><span>KDV ekle %</span><input type="number" min="0" max="40" step="1" data-fl-kdv="1" value="${d.kdv || ''}" placeholder="0"></label></div>
      <p class="aciklama">İlk satırlar: ${ornek || 'fiyat okunamadı; sütunları seçin'}. Listedeki fiyat KDV hariçse “KDV ekle”ye 20 yazın; size özel iskontoyu da yazın.</p>
      <div class="gr-kaydir"><table class="maliyetTablo flTablo"><thead><tr><th></th><th>Kalem</th><th class="sag">Şimdiki</th><th>Dosyadaki ürün</th><th class="sag">Yeni</th><th class="sag">Değişim</th></tr></thead><tbody>${E.map(satir).join('')}</tbody></table></div>
      <p><button type="button" class="ana" data-fl-uygula-hepsi="1"${uygun.length ? '' : ' disabled'}>Seçilen ${uygun.length} kalemin fiyatını güncelle</button> <button type="button" class="mini" data-fl-temizle="1">Dosyayı kapat</button></p>`;
  })() : '';
  const sonuc = d.sonuc ? `<div class="flSonuc"><p><b>${d.sonuc.degisen} kalemin fiyatı güncellendi.</b> <button type="button" class="mini" data-fl-geri="1">Geri al</button></p>
    ${d.sonuc.etki.length ? `<table class="maliyetTablo"><thead><tr><th>Teklif</th><th class="sag">Önce</th><th class="sag">Şimdi</th><th class="sag">Fark</th></tr></thead><tbody>${d.sonuc.etki.map(e => `<tr><td>${kac(e.ad)}</td><td class="sag">${para(e.eski)}</td><td class="sag">${para(e.yeni)}</td><td class="sag">${e.eski ? ((e.yeni - e.eski) / e.eski * 100).toLocaleString('tr-TR', { maximumFractionDigits: 1 }) + '%' : ''}</td></tr>`).join('')}</tbody></table>
    <p class="aciklama">Teklif aşamasındaki işlerin genel toplamı (KDV dahil) yeni fiyatlarla hesaplanır. Müşteriye verilmiş bir teklifin fiyatını korumak için iş takibinde “Anlaşılan fiyat”ı yazın.</p>` : ''}</div>` : '';
  return `<section class="sayfa maliyet tk-giris yazdirma flSayfa"><header><h1>Fiyat listesini dosyadan al<small>Bu bölüm baskıya çıkmaz. Dosya bu cihazda okunur, hiçbir yere gönderilmez.</small></h1><span>${d.kalemSayisi} kalem</span></header>
    ${sonuc}
    <p><label class="dugme ydYukle">Tedarikçinin listesini seç (Excel ya da CSV)<input type="file" accept=".xlsx,.csv,.txt,.xls" data-fl-dosya="1" hidden></label> <button type="button" data-fl-disa="1">Fiyat listemi Excel’e aktar</button></p>
    <p class="aciklama">Listede bu projenin maliyet kalemleri ve daha önce eşleştirdikleriniz görünür. Her kalem için dosyadaki en benzer ürün önerilir; doğru olanı seçip işaretleyin. Seçtikleriniz saklanır: gelecek ay aynı tedarikçinin yeni listesini seçtiğinizde kalemler kendiliğinden eşleşir. “Fiyat listemi Excel’e aktar” ile çıkan dosyayı doldurup geri seçerseniz kalemler anahtarından eşleşir.</p>
    ${dosya}</section>`;
}
