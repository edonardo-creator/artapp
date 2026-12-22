// Yedek: projeler, fiyatlar, firma bilgisi, stoklar ve öbür ayarlar tek dosyada. Hem cihazın yedeği hem ortak deponun
// (sunucu.js) günlük yedeği aynı biçimdedir. Geri yüklemede hiçbir şey silinmez: yalnız eksikler eklenir, farklı sürümler
// ayrı kopya olarak kalır. Ayarlar ancak istenirse yedektekiyle değiştirilir.
export const YEDEK_TUR = 'ARTAPP yedek';
// Yedeğe giren ayarlar (localStorage anahtarı → ad). Ekranın düzeni, eşitleme durumu gibi cihaza özgü kayıtlar girmez.
export const YEDEK_AYARLAR = {
  'kurgu.fiyat.v1': 'Fiyatlar', 'kurgu.firma.v1': 'Firma bilgisi', 'kurgu.tedarik.v1': 'Tedarikçiler ve hırdavat stoğu', 'kurgu.artik.v1': 'Artık levha stoğu',
  'kurgu.modullerim.v1': 'Kayıtlı modüller', 'kurgu.standart.v1': 'Atölye standardı', 'kurgu.isleme.v1': 'Delik ve işleme ayarları', 'kurgu.olcu.v1': 'Ölçü ayarı',
  'kurgu.birim.v1': 'Birim', 'kurgu.yerinde.v1': 'Yerinde ölçü taslağı',
};
// ortak depodaki ayar adı → localStorage anahtarı
export const SUNUCU_AYAR = { modullerim: 'kurgu.modullerim.v1', standart: 'kurgu.standart.v1', firma: 'kurgu.firma.v1', fiyat: 'kurgu.fiyat.v1', tedarik: 'kurgu.tedarik.v1', artik: 'kurgu.artik.v1' };

const kayitMi = k => k && typeof k === 'object' && typeof k.id === 'string' && k.proje && typeof k.proje === 'object' && Array.isArray(k.proje.moduller);

// depo: { anahtar: metin } (localStorage'ın kopyası)
export function yedekOlustur(depo, { tarih = Date.now(), kaynak = 'cihaz' } = {}) {
  let kitaplik = [];
  try { kitaplik = JSON.parse(depo['kurgu.kitaplik.v1'] || '[]'); } catch { kitaplik = []; }
  const ayarlar = {};
  for (const a of Object.keys(YEDEK_AYARLAR)) if (typeof depo[a] === 'string' && depo[a] !== '') ayarlar[a] = depo[a];
  return { tur: YEDEK_TUR, surum: 1, kaynak, tarih, kitaplik: (Array.isArray(kitaplik) ? kitaplik : []).filter(kayitMi).map(({ id, ad, tarih: t, proje }) => ({ id, ad, tarih: t, proje })), ayarlar };
}

// Dosya metni → yedek; tanınmazsa hata fırlatır
export function yedekCoz(metin) {
  let y;
  try { y = JSON.parse(metin); } catch { throw new Error('Dosya okunamadı: ARTAPP yedeği değil.'); }
  if (!y || y.tur !== YEDEK_TUR || !Array.isArray(y.kitaplik)) throw new Error('Bu dosya bir ARTAPP yedeği değil.');
  const ayarlar = {};
  for (const [a, v] of Object.entries(y.ayarlar && typeof y.ayarlar === 'object' ? y.ayarlar : {})) if (YEDEK_AYARLAR[a] && typeof v === 'string') ayarlar[a] = v;
  return { ...y, tarih: Number(y.tarih) || 0, kitaplik: y.kitaplik.filter(kayitMi), ayarlar };
}

export const yedekOzet = y => ({ tarih: y.tarih, kaynak: y.kaynak, proje: y.kitaplik.length, ayar: Object.keys(y.ayarlar).map(a => YEDEK_AYARLAR[a]) });

// Geri yükleme planı. mevcut: kitaplık kayıtları; mevcutAyar: { anahtar: metin }
// Dönen: { ekle: [kayıt], kopya: [kayıt], ayni: n, ayarYeni: [anahtar] (cihazda yok), ayarFark: [anahtar] (cihazdakinden farklı) }
export function geriYuklemePlani(mevcut, mevcutAyar, yedek) {
  const M = new Map(mevcut.map(k => [k.id, k])), ekle = [], kopya = [];
  let ayni = 0;
  for (const k of yedek.kitaplik) {
    const m = M.get(k.id);
    if (!m) ekle.push(k);
    else if (m.tarih === k.tarih || JSON.stringify(m.proje) === JSON.stringify(k.proje)) ayni++;
    else kopya.push(k);
  }
  const ayarYeni = [], ayarFark = [];
  for (const [a, v] of Object.entries(yedek.ayarlar)) { if (!mevcutAyar[a]) ayarYeni.push(a); else if (mevcutAyar[a] !== v) ayarFark.push(a); }
  return { ekle, kopya, ayni, ayarYeni, ayarFark };
}

// Planı kitaplığa uygular: yeni kitaplık. Kopyalar yeni kimlikle, adına yedeğin günü eklenerek konur; tarih yenilenir ki ortak depoya da gitsin.
export function geriYukle(mevcut, plan, { simdi = Date.now(), kimlik, gunYazi = '' } = {}) {
  const out = [...mevcut];
  let t = simdi;
  for (const k of plan.ekle) out.push({ id: k.id, ad: k.ad, tarih: ++t, proje: k.proje });
  for (const k of plan.kopya) {
    const id = kimlik(), ad = `${k.ad || k.proje.ad || 'Adsız'} (yedek${gunYazi ? ' ' + gunYazi : ''})`;
    out.push({ id, ad, tarih: ++t, proje: { ...k.proje, id, ad } });
  }
  return out;
}

// Dosya adları: haftanın günü ile döner (7 dosya) ve ayın kopyası; eski dosya silinmez, üstüne yazılır
const GUN = ['Pazar', 'Pazartesi', 'Sali', 'Carsamba', 'Persembe', 'Cuma', 'Cumartesi'];
export function yedekDosyaAdlari(t = new Date()) {
  const ay = `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}`;
  return [`ARTAPP-yedek-${GUN[t.getDay()]}.json`, `ARTAPP-yedek-${ay}.json`];
}
export const gunAnahtari = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

// Ekranda "Yedekler" sayfası. d: { cihaz: { proje, ayar }, ic: [{ anahtar, tarih, proje }], klasor: { ad, izin } | null, klasorDestek, son: { ic, klasor, indirme }, sunucu }
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const zaman = t => t ? new Date(t).toLocaleString('tr-TR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
export function yedekSayfa(d) {
  const ic = d.ic.length ? `<table class="maliyetTablo ydTablo"><tbody>${d.ic.map(x => `<tr><td>${x.anahtar.startsWith('once-') ? 'Geri yüklemeden önce · ' : ''}${kac(zaman(x.tarih))}</td><td class="sag">${x.proje} proje</td><td class="sag"><button type="button" class="mini" data-yd-ic-indir="${kac(x.anahtar)}">İndir</button> <button type="button" class="mini" data-yd-ic-yukle="${kac(x.anahtar)}">Geri yükle</button></td></tr>`).join('')}</tbody></table>`
    : '<p class="aciklama">Henüz iç yedek yok; uygulama açıkken her gün kendiliğinden alınır.</p>';
  const klasor = !d.klasorDestek ? '<p class="aciklama">Bu tarayıcı bir klasöre kendiliğinden yazamıyor (bilgisayarda Chrome ya da Edge gerekir). “Yedeği indir” ile dosyayı alıp güvenli bir yere koyun.</p>'
    : d.klasor ? `<p>Seçili klasör: <b>${kac(d.klasor.ad)}</b>${d.son.klasor ? ` · son yazılan ${kac(zaman(d.son.klasor))}` : ''}</p>
      ${d.klasor.izin === 'granted' ? '' : '<p class="ydUyari">Tarayıcı bu klasöre yazmak için yeniden izin istiyor. <button type="button" data-yd-izin="1">İzin ver</button></p>'}
      <p><button type="button" data-yd-klasor-yaz="1">Şimdi klasöre yaz</button> <button type="button" class="mini" data-yd-klasor="1">Başka klasör seç</button> <button type="button" class="mini" data-yd-klasor-birak="1">Klasörü bırak</button></p>`
    : '<p><button type="button" class="ana" data-yd-klasor="1">Yedek klasörü seç</button></p><p class="aciklama">Seçtiğiniz klasöre (ör. Belgeler › ARTAPP yedek ya da bir USB bellek, Google Drive veya OneDrive klasörü) her gün kendiliğinden bir yedek yazılır.</p>';
  return `<section class="sayfa maliyet ydSayfa"><header><h1>Yedekler<small>Projeler, fiyatlar, firma bilgisi, stoklar ve ayarlar tek dosyada</small></h1><span>Bu cihazda ${d.cihaz.proje} proje</span></header>
    <h2 class="araBaslik">Yedek dosyası</h2>
    <p><button type="button" class="ana" data-yd-indir="1">Yedeği indir</button> <label class="dugme ydYukle">Yedekten geri yükle<input type="file" accept=".json,application/json" data-yd-dosya="1" hidden></label></p>
    <p class="aciklama">${d.son.indirme ? `Son indirilen yedek: ${kac(zaman(d.son.indirme))}. ` : ''}Geri yüklemede hiçbir proje silinmez: bu cihazda olmayan projeler eklenir, değişmiş olanlar “(yedek)” adıyla ayrı kopya olarak konur. Fiyat ve ayarlar ancak siz onaylarsanız değişir.</p>
    <h2 class="araBaslik">Kendiliğinden klasöre yedek</h2>${klasor}
    <h2 class="araBaslik">Bu cihazdaki günlük yedekler</h2>${ic}
    <p class="aciklama">Son 7 günün yedeği bu tarayıcıda saklanır; yanlışlıkla silinen ya da bozulan bir projeyi geri getirir. Cihaz bozulur ya da kaybolursa işe yaramaz: onun için klasöre yedek, indirilen dosya ya da ortak depo gerekir.${d.sunucu ? ' Ortak depoya bağlısınız: atölyedeki bilgisayar da her gün “veri › yedek” klasörüne bütün işlerin yedeğini yazar.' : ''}</p></section>`;
}
