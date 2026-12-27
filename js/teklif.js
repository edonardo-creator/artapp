// Teklif dosyası: müşteriye verilecek fiyat teklifi (A4 dikey). Sayfa düzeni ve fiyat mantığı aynı sahibin eB Creator
// uygulamasındaki teklif dosyasıyla aynıdır: kapak, özet ve genel toplam, proje çizimleri, ölçü listesi, fiyat dökümü, şartlar, onay.
// Fiyat: dolaplar sıra (alt, üst, boy) ve kapak modeline göre metre (mtül) fiyatıyla, tezgah metreyle; cihazlar, iç donanım ve
// aksesuarlar adetle; montaj ve nakliye tek kalem. Ara toplamdan iskonto düşülür, üstüne KDV eklenir.
// Metre fiyatı girilmemişse ve maliyet sayfasında maliyet + kâr hesabı varsa mobilya tek kalem olarak o tutarla yazılır.
import { cepliMi, lambriMi, LAMBRI_AD, TANIM, AGACLI, projeAyarla, modulKapakStili, surguluMu, bazaYanlari } from './moduller.js';
import { KAPAK_MODELLERI, camliMi, camAyari, camTuru, camOpak, CAM_YUZEYLERI } from './kapaklar.js';
import { kulpSecimAdi } from './kulpsuz.js';
import { kesimListesi } from './kesim.js';
import { odaGorunumleri } from './odalar.js';
import { listeKalemleri, KAPAK_ISI, PARCA_ISI } from './listeteklif.js';
import { kapakListesi } from './kapaklistesi.js';
import { serbestListesi, SERBEST_MALZEME } from './serbest.js';
import { kapakStili } from './kapaklar.js';
import { cihazListesi } from './sunumdosya.js';
import { projeHirdavati, maliyet, maliyetAyari, tl } from './maliyet.js';
import { taclar } from './tac.js';
import { planSvg, gorunusSvg } from './teknik.js';
import { DUVARLAR, DUVAR_LISTE } from './yerlesim.js';
import { kapiYapMi, kapiAnahtari, kapiAdi } from './ickapi.js';
import { SABIT } from './ortak.js';
import { aksesuarListesi, aksesuarGrubu } from './aksesuarlar.js';
import { modulAksesuarlari, aksAdi as takiliAdi, aksSira } from './dolapaksesuar.js';
import { tezgahAdi } from './tezgahkatalog.js';
import { renkAdi } from './renkler.js';
import { malzemeRenkten, malzemeOnizleme } from './malzemeler.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const yuv = n => Math.round(n * 100) / 100;
const sayi = (n, b = 2) => (Math.round(n * 10 ** b) / 10 ** b).toLocaleString('tr-TR');
const SIRA = { alt: 'Alt dolap', ust: 'Üst dolap', boy: 'Boy dolap' };
// Metre hesabına giren modüller: gövdeli dolaplar (cihaz yuvaları dahil); solo cihazlar, davlumbaz ve bitiş parçaları girmez
const metreyeGirer = m => { const t = TANIM[m.tip]; return !!t && ['alt', 'ust', 'boy'].includes(t.sinif) && !['Cihazlar', 'Bitiş parçaları'].includes(t.grup) && !['buzdolabi', 'davlumbaz', 'davlumbaz_ada'].includes(m.tip); };
// Gardırop, vestiyer ve banyo kendi fiyat kalemleriyle yazılır; mutfak dolapları sıraya göre
const URUN = { gardirop: 'Gardırop', vestiyer: 'Vestiyer', banyo: 'Banyo', tv: 'TV ünitesi', genc: 'Çalışma ve yatak odası', dukkan: 'Dükkan ve ofis', salon: 'Salon ve balkon', camasir: 'Çamaşır ve ütü odası', pet: 'Kedi ve köpek', bar: 'Ev barı', isyeri: 'Kuaför ve klinik', karavan: 'Karavan', kapi: 'İç kapı' }, DOLAP_GRUPLARI = new Set(['Dolaplar', ...Object.values(URUN), KAPAK_ISI, PARCA_ISI]);
const urunu = m => /^gar_|^boy_gardirop$/.test(m.tip) ? 'gardirop' : /^ves_|^boy_vestiyer$/.test(m.tip) ? 'vestiyer' : /^ban_|^(alt_banyo|ust_ayna)$/.test(m.tip) ? 'banyo' : /^tv_|^alt_tv$/.test(m.tip) ? 'tv' : /^gen_/.test(m.tip) ? 'genc' : /^duk_/.test(m.tip) ? 'dukkan' : /^sal_/.test(m.tip) ? 'salon' : /^cam_/.test(m.tip) ? 'camasir' : /^pet_/.test(m.tip) ? 'pet' : /^bar_/.test(m.tip) ? 'bar' : /^(kua|kli)_/.test(m.tip) ? 'isyeri' : /^kar_/.test(m.tip) ? 'karavan' : '';
const ADETLE = new Set(['ban_ayna', 'ves_ayna', 'tv_raf', 'gen_masa', 'gen_lkose', 'gen_makyaj', 'gen_sifayna', 'gen_yatak', 'gen_cift', 'gen_ranza', 'gen_yuksek', 'gen_yeryatak', 'gen_besik', 'gen_altdeg', 'gen_duvaryatak', 'duk_resepsiyon', 'duk_yonetici', 'duk_masa', 'duk_toplanti', 'duk_gondol', 'pet_kum', 'pet_mama', 'pet_yatak', 'pet_yol', 'gar_ada', 'gar_puf', 'sal_lkose', 'sal_bank', 'sal_sedir', 'sal_masa', 'sal_petek', 'sal_kitapmer', 'sal_gizli', 'bar_banko', 'kua_tezgah']); // dolap olmayan ayna ve duvar rafı: ölçüsüyle, adetle
const URUN_ADI = { bar: { alt: 'Bar alt dolabı', ust: 'Kadeh askılı raf', boy: 'Şarap ve içki dolabı' }, isyeri: { alt: 'Muayene odası dolabı', boy: 'Malzeme ve ilaç dolabı' }, karavan: { alt: 'Karavan mutfağı ve yatak altı deposu', ust: 'Karavan üst dolabı', boy: 'Karavan gardırobu' }, pet: { alt: 'Evcil hayvan mobilyası', ust: 'Kedi yolu' }, camasir: { alt: 'Makine ve çamaşır sepeti dolabı', ust: 'Çamaşır odası üst dolabı', boy: 'Ütü ve temizlik dolabı' }, salon: { alt: 'Çekmeceli bank ve balkon alt dolabı', boy: 'Kütüphane, balkon ve temizlik dolabı' }, gardirop: { boy: 'Gardırop', ust: 'Yüklük (gardırop üstü)' }, vestiyer: { boy: 'Vestiyer', alt: 'Ayakkabılık ve oturak', ust: 'Askılık paneli' }, banyo: { alt: 'Lavabo dolabı', ust: 'Banyo üst dolabı', boy: 'Banyo boy dolabı' }, tv: { alt: 'TV alt dolabı', ust: 'TV üst dolabı ve kutu raf', boy: 'TV yan dolabı, vitrin ve kitaplık' }, genc: { alt: 'Komodin, şifonyer ve yazıcı dolabı', ust: 'Masa üstü kitaplık', boy: 'Kitaplık' }, dukkan: { alt: 'Satış bankosu', ust: 'Duvar dolabı', boy: 'Raf reyonu, teşhir ve dosya dolabı' } };
const adetBoyu = m => /^(gen|duk|sal)_/.test(m.tip) && !['duk_gondol', 'sal_petek', 'sal_kitapmer', 'sal_gizli', 'gen_duvaryatak'].includes(m.tip) ? m.d : m.h; // masa ve baza eni × derinliğiyle, ayna ve raf eni × yüksekliğiyle yazılır
// Projedeki dolapların ürün ürün toplam genişliği (metre; bütün odalar). Kesim listesi kurulmadığı için hızlıdır.
export function dolapMetresi(p) {
  const out = {};
  for (const g of odaGorunumleri(p)) for (const m of g.proje.moduller) if (metreyeGirer(m) && !ADETLE.has(m.tip)) { const u = urunu(m) || 'mutfak'; out[u] = (out[u] || 0) + (/lkose$/.test(m.tip) && TANIM[m.tip].sinif === 'boy' ? onMetre(m) : m.w / 1000); }
  return out;
}
const acikMi = m => m.tip === 'gar_acik' || m.tip === 'duk_giyim';
// Gardırop ve vestiyerin kapak türü ayrı fiyatlanır: sürgülü, aynalı, sürgülü aynalı, açık
const kapakTuru = m => cepliMi(m) ? 'cep' : surguluMu(m) ? (/a$/.test(m.onYuz) ? 'surguayna' : 'surgu') : /^ayna/.test(m.onYuz || '') ? 'ayna' : acikMi(m) ? 'acik' : '';
const TUR_ADI = { cep: 'kapağı içeri giren', surgu: 'sürgülü', surguayna: 'sürgülü aynalı', ayna: 'aynalı', acik: 'açık' };
const onMetre = m => (/^(gar|boy)_lkose$/.test(m.tip) ? m.w + m.d - (m.kol || 600) : m.w) / 1000; // köşe gardırop iki duvardaki ön boyuyla
const aksAdi = x => x.ad + ([x.kod, x.renk].filter(Boolean).length ? ` (${[x.kod, x.renk].filter(Boolean).join(', ')})` : '');

// Teklif numarası: projeye yazılmışsa o, yoksa tarih ve proje kimliğinden türetilir (aynı gün aynı proje için değişmez)
export function teklifNo(p, tarih = new Date()) {
  const yazili = String(p.ayar?.maliyet?.no || '').trim();
  if (yazili) return yazili.slice(0, 24);
  const g = `${tarih.getFullYear()}${String(tarih.getMonth() + 1).padStart(2, '0')}${String(tarih.getDate()).padStart(2, '0')}`;
  let h = 0;
  for (const c of String(p.id || p.ad || '')) h = (h * 31 + c.charCodeAt(0)) % 90;
  return `T-${g}-${h + 10}`;
}

// Teklifin kalemleri ve toplamları. fiyat: ortak fiyat listesi ({ anahtar: birim fiyat }).
// Dönen: { kalemler: [{ grup, anahtar, ad, miktar, birim, fiyat, tutar }], girisler (fiyatı listeden gelen bütün kalemler), aksesuar,
//          araToplam, iskonto, kdv, genelToplam, ayar, yontem: 'metre' | 'maliyet', fiyatsiz }
export function teklifVerisi(p, fiyat = {}, { metreyle = false } = {}) {
  const metre = new Map(), urun = new Map(), m2 = maliyetAyari(p).gardBirim === 1, cihaz = new Map(), moduller = new Map(), hepsi = [], tac = new Map();
  let tezgah = 0;
  for (const g of odaGorunumleri(p)) {
    projeAyarla(g.proje.ayar);
    for (const m of g.proje.moduller) {
      moduller.set(m.id, m); hepsi.push(m);
      if (kapiYapMi(m)) { const an = kapiAnahtari(m); (urun.get(an) || urun.set(an, { grup: URUN.kapi, m: 0, birim: 'adet', yedek: '', ad: kapiAdi(m) + ' (kasa, pervaz ve kol dahil)' }).get(an)).m++; }
      if (!metreyeGirer(m)) continue;
      const u = urunu(m);
      if (u) {
        const s = TANIM[m.tip].sinif, stil = modulKapakStili(m), tur = kapakTuru(m), lam = lambriMi(m), panel = lam ? LAMBRI_AD[m.lamTip || ''] : m.tip === 'tv_panel' ? (m.panelTip === 'cita' ? 'çıtalı' : 'düz') : '', alan = !!panel || (m2 && !['banyo', 'tv', 'genc', 'dukkan', 'salon'].includes(u));
        const cekli = bazaYanlari(m).length ? ', çekmeceli' : '', an = ADETLE.has(m.tip) ? `adet|${m.tip}|${m.w}x${adetBoyu(m)}${cekli && '|' + bazaYanlari(m).length}` : [alan ? 'm2' : 'mtul', u, lam ? (m.tip === 'gen_baslik' ? 'baslik' : 'lambri') + (m.lamTip || 'cita') : panel ? (m.panelTip === 'cita' ? 'panelcita' : 'panel') : s, tur, panel ? '' : stil].filter(Boolean).join('|');
        const e = urun.get(an) || urun.set(an, { grup: URUN[u], m: 0, birim: ADETLE.has(m.tip) ? 'adet' : alan ? 'm²' : 'mtül', yedek: ADETLE.has(m.tip) || alan ? '' : `mtul|${s}|${stil}`,
          ad: ADETLE.has(m.tip) ? `${TANIM[m.tip].ad.replace(/ \(.*/, '')}${cekli}, ${sayi(m.w / 10, 1)} × ${sayi(adetBoyu(m) / 10, 1)} cm` : panel ? `${m.tip === 'gen_baslik' ? 'Yatak başı paneli' : lam ? 'Duvar lambrisi' : 'TV arka paneli'}, ${panel}` : [URUN_ADI[u][s], TUR_ADI[tur], m.tip === 'ves_panel' || acikMi(m) ? '' : `${KAPAK_MODELLERI[stil] || 'Düz'} kapak`].filter(Boolean).join(', ') }).get(an);
        e.m += ADETLE.has(m.tip) ? 1 : alan ? onMetre(m) * m.h / 1000 : onMetre(m);
        continue;
      }
      const a = `mtul|${TANIM[m.tip].sinif}|${modulKapakStili(m)}`;
      metre.set(a, (metre.get(a) || 0) + (m.tip === 'boy_lkose' ? onMetre(m) : m.w / 1000));
    }
    for (const c of cihazListesi(g.proje)) {
      const [, ad, n] = /^(.*?)(?: × (\d+))?$/.exec(c);
      if (!/^İç donanım/.test(ad)) cihaz.set(ad, (cihaz.get(ad) || 0) + (Number(n) || 1));
    }
    for (const s of kesimListesi(g.proje).satirlar) if (s.malzeme === 'Tezgah' && s.ad !== 'Tezgah süpürgeliği') tezgah += s.boy * s.adet / 1000;
    projeAyarla(g.proje.ayar);
    const tc = taclar(g.proje);
    if (tc.metre > 0) { const an = 'mtul|tac|' + tc.ayar.kod, e = tac.get(an) || tac.set(an, { ad: `Taç, ${tc.ayar.ad} (${tc.ayar.yuk} mm)`, m: 0 }).get(an); e.m += tc.metre; }
  }
  projeAyarla(p.ayar);
  const a = maliyetAyari(p), aksesuar = aksesuarListesi(p);
  const girisler = [];
  const oku = a => { const f = Number(fiyat[a]); return Number.isFinite(f) && f > 0 ? f : 0; };
  // yedek: kendi fiyatı boşsa geçerli olan mutfak dolabı fiyatı (ayrı kalem yokken verilmiş teklifler değişmesin)
  const ekle = (grup, anahtar, ad, miktar, birim, yedek = '') => {
    if (!(miktar > 0)) return;
    const kendi = oku(anahtar), bf = kendi || (yedek ? oku(yedek) : 0);
    girisler.push({ grup, anahtar, ad, miktar, birim, fiyat: bf, tutar: yuv(miktar * bf), ...(bf && !kendi ? { yedek: true } : {}) });
  };
  for (const s of ['alt', 'ust', 'boy']) for (const [an, m] of metre) { const [, sira, stil] = an.split('|'); if (sira === s) ekle('Dolaplar', an, `${SIRA[s]}, ${KAPAK_MODELLERI[stil] || 'Düz'} kapak`, yuv(m), 'mtül'); }
  ekle('Dolaplar', 'mtul|tezgah', 'Tezgah, ' + tezgahAdi(p), yuv(tezgah), 'mtül');
  for (const [an, e] of tac) ekle('Dolaplar', an, e.ad, yuv(e.m), 'mtül');
  for (const g of Object.values(URUN)) for (const [an, e] of urun) if (e.grup === g) ekle(g, an, e.ad, yuv(e.m), e.birim, e.yedek);
  const listeIsi = listeKalemleri(p); // dolabı çizilmeyen işler: kapak yenileme, ölçülü parça
  for (const k of listeIsi) ekle(k.grup, k.anahtar, k.ad, k.miktar, k.birim);
  for (const [ad, n] of cihaz) ekle('Cihazlar', 'cihaz|' + ad, ad, n, 'adet');
  // katalogdan seçilip dolaba takılmış aksesuar o dolabın iç donanımıdır: genel iç donanım satırında ikinci kez sayılmaz
  const takili = new Map();
  for (const x of aksesuar) { const m = x.modul && moduller.get(x.modul); if (m && x.hareket && m.donanim === x.hareket) takili.set(x.hareket, (takili.get(x.hareket) || 0) + 1); }
  const hird = projeHirdavati(p);
  for (const h of hird) if (/^(lavabo\||lavaboTezgah$|batarya$)/.test(h.anahtar)) ekle('Lavabo ve batarya', 'satis|' + h.anahtar, h.ad, h.miktar, h.birim);
  for (const h of hird) if (h.anahtar.startsWith('donanim|')) ekle('İç donanım', 'satis|' + h.anahtar, h.ad, h.miktar - (takili.get(h.anahtar.slice(8)) || 0), h.birim);
  for (const h of hird) if (/^(surgu\||cep\||icdon\||devrik$)/.test(h.anahtar)) ekle('İç donanım', 'satis|' + h.anahtar, h.anahtar.startsWith('surgu|') ? `Sürgülü kapak takımı (${h.anahtar.slice(6)} kapak, raylarıyla)` : h.ad, h.miktar, h.birim);
  projeAyarla(p.ayar);
  let kalemler = girisler.map(k => ({ ...k })), yontem = 'metre';
  if (!metreyle && !kalemler.some(k => DOLAP_GRUPLARI.has(k.grup) && k.fiyat)) { // metre fiyatı yok: maliyet + kâr hesabı varsa mobilya tek kalem
    const M = maliyet(p, fiyat);
    projeAyarla(p.ayar);
    if (M.araToplam > 0) {
      yontem = 'maliyet';
      kalemler = [{ grup: 'Dolaplar', anahtar: '', ad: listeIsi.length && !urun.size && !metre.size ? `${listeIsi[0].grup} (malzeme, donanım ve işçilik)` : `${urun.size && !metre.size ? 'Mobilya (dolaplar' : 'Mutfak mobilyası (dolaplar'}${tezgah > 0 ? ', tezgah' : ''}, donanım, montaj ve nakliye)`, miktar: 1, birim: 'takım', fiyat: M.araToplam, tutar: M.araToplam },
        // lavabo ve sürgü takımı maliyete alış fiyatıyla girdiyse ikinci kez yazılmaz
        ...kalemler.filter(k => !DOLAP_GRUPLARI.has(k.grup) && !(/^satis\|(lavabo|batarya|surgu|cep|icdon|devrik)/.test(k.anahtar) && oku(k.anahtar.slice(6)) > 0))];
    }
  }
  // dolap bölmelerine takılı ürünler (bütün odalar): aynı kod, renk ve fiyattakiler tek satır
  const takiliUrun = new Map();
  for (const m of hepsi) if (AGACLI.has(m.tip)) for (const { it } of modulAksesuarlari(m)) {
    const an = [it.g, it.kod, it.renk, it.f].join('|');
    (takiliUrun.get(an) || takiliUrun.set(an, { anahtar: an, g: it.g, kod: it.kod, ad: takiliAdi(it), renk: it.renk, adet: 0, fiyat: it.f, liste: aksesuarGrubu(it.g)[5][aksSira(it)][4] }).get(an)).adet++;
  }
  const takilar = [...takiliUrun.values()], aksHepsi = [...aksesuar, ...takilar];
  for (const x of aksHepsi) kalemler.push({ grup: 'Aksesuar', anahtar: '', ad: aksAdi(x), miktar: x.adet, birim: 'adet', fiyat: x.fiyat, tutar: yuv(x.adet * x.fiyat) });
  const aksToplam = aksHepsi.reduce((t, x) => t + x.adet * x.fiyat, 0);
  if (a.aksIskonto > 0 && aksToplam > 0) kalemler.push({ grup: 'Aksesuar', anahtar: '', ad: `Aksesuar iskontosu %${sayi(a.aksIskonto)}`, miktar: 1, birim: '', fiyat: -yuv(aksToplam * a.aksIskonto / 100), tutar: -yuv(aksToplam * a.aksIskonto / 100), eksi: true });
  if (yontem === 'metre' && a.nakliye > 0) kalemler.push({ grup: 'Hizmet', anahtar: '', ad: 'Montaj ve nakliye', miktar: 1, birim: 'hizmet', fiyat: a.nakliye, tutar: a.nakliye });
  const araToplam = yuv(kalemler.reduce((t, k) => t + k.tutar, 0)), iskonto = yuv(araToplam * a.iskonto / 100), kdv = yuv((araToplam - iskonto) * a.kdv / 100);
  return { kalemler, girisler, aksesuar, takilar, araToplam, iskonto, kdv, genelToplam: yuv(araToplam - iskonto + kdv), ayar: a, yontem, tezgahVar: tezgah > 0, gardVar: [...urun.values()].some(e => !['Banyo', 'TV ünitesi', 'Çalışma ve yatak odası'].includes(e.grup) && e.birim !== 'adet'),
    fiyatsiz: girisler.filter(k => !k.fiyat && (yontem === 'metre' || !DOLAP_GRUPLARI.has(k.grup))).length };
}

// Birden çok odalı işte her odanın payı, iskontolu ve KDV dahil: [{ ad, tutar }]. Odaya bağlı olmayan kalemler (montaj, odaya konmamış aksesuar, ölçü listeleri) "Ortak kalemler"dir.
export function odaToplamlari(p, fiyat = {}, T = teklifVerisi(p, fiyat)) {
  const G = odaGorunumleri(p); if (G.length < 2 || T.yontem !== 'metre' || !(T.genelToplam > 0)) return [];
  const a = T.ayar, son = n => yuv(n * (1 - a.iskonto / 100) * (1 + a.kdv / 100)), L = [];
  for (const g of G) {
    const id = new Set(g.proje.moduller.map(m => m.id)), q = { ...g.proje, odalar: undefined, aktifOda: 0, kapakListe: null, serbest: null, aksesuar: (Array.isArray(p.aksesuar) ? p.aksesuar : []).filter(x => x?.modul && id.has(x.modul)), ayar: { ...g.proje.ayar, maliyet: { ...(p.ayar?.maliyet || {}), nakliye: 0 } } };
    const t = teklifVerisi(q, fiyat, { metreyle: true }).araToplam; if (t > 0) L.push({ ad: g.ad || 'Oda', tutar: son(t) });
  }
  projeAyarla(p.ayar);
  if (L.length < 2) return [];
  const kalan = yuv(T.genelToplam - L.reduce((t, x) => t + x.tutar, 0));
  if (Math.abs(kalan) < 0.01) return L;
  if (Math.abs(kalan) < Math.max(5, T.genelToplam * 0.0005)) L[L.length - 1].tutar = yuv(L[L.length - 1].tutar + kalan); else L.push({ ad: a.nakliye > 0 ? 'Ortak kalemler (montaj, nakliye)' : 'Ortak kalemler', tutar: kalan }); // metre yuvarlamasından kalan kuruşlar son odaya yazılır
  return L;
}

// Ölçü listesi satırları: her oda için modüller (yer, ad, ölçü cm, kapak modeli, kapak rengi)
function olcuSatirlari(p) {
  const out = [];
  for (const g of odaGorunumleri(p)) {
    projeAyarla(g.proje.ayar);
    for (const d of [...DUVAR_LISTE, 'ada']) for (const m of g.proje.moduller.filter(o => o.duvar === d).sort((x, y) => x.y - y.y || x.x - y.x)) {
      const t = TANIM[m.tip];
      if (kapiYapMi(m)) out.push({ yer: (g.ad ? g.ad + ' · ' : '') + String(DUVARLAR[d] || '').replace(' (serbest)', ''), ad: 'İç kapı', olcu: `${sayi(m.w / 10, 1)} × ${sayi(m.h / 10, 1)} (boşluk)`, kapak: kapiAdi(m).replace('İç kapı, ', ''), renk: m.kanatRenk || SABIT.ahsap });
      if (!t || !['alt', 'ust', 'boy'].includes(t.sinif) || t.grup === 'Bitiş parçaları') continue;
      const stil = metreyeGirer(m) ? modulKapakStili(m) : '';
      const renk = stil ? (m.kapakRenk || (t.sinif === 'ust' ? g.proje.renk.ustKapak : g.proje.renk.kapak)) : '';
      out.push({ yer: (g.ad ? g.ad + ' · ' : '') + String(DUVARLAR[d] || '').replace(' (serbest)', ''), ad: t.ad, olcu: `${sayi(m.w / 10, 1)} × ${sayi(m.h / 10, 1)} × ${sayi(m.d / 10, 1)}`, kapak: !stil || ADETLE.has(m.tip) || m.tip === 'ves_panel' ? '—' : acikMi(m) ? 'Açık' : KAPAK_MODELLERI[stil] + (kapakTuru(m) ? ', ' + TUR_ADI[kapakTuru(m)] : ''), renk });
    }
  }
  projeAyarla(p.ayar);
  if (p.kapakListe?.teklif) { const L = kapakListesi(p); L.satir.forEach((s, i) => out.push({ yer: s.ad || 'Kapak listesi', ad: `Kapak L${i + 1} · ${s.adet} adet`, olcu: `${sayi(s.en / 10, 1)} × ${s.boy2 ? sayi(s.boy / 10, 1) + '–' + sayi(s.boy2 / 10, 1) : sayi(s.boy / 10, 1)} × ${sayi(L.kalinlik / 10, 1)}`, kapak: kapakStili(L.model).ozel ? kapakStili(L.model).ad : 'Düz', renk: L.renk })); }
  if (p.serbest?.teklif) serbestListesi(p).satir.forEach((s, i) => out.push({ yer: 'Ölçülü parça', ad: `S${i + 1} ${s.ad || 'Parça'} · ${s.adet} adet`, olcu: `${sayi(s.en / 10, 1)} × ${sayi(s.boy / 10, 1)} × ${sayi(s.kalinlik / 10, 1)}`, kapak: SERBEST_MALZEME[s.malzeme], renk: s.renk }));
  return out;
}

// Teklif ayarları ve satış fiyatları: ekranda teklif sayfalarının üstünde görünür, baskıya çıkmaz.
// Kutular: data-fiyat (ortak fiyat listesi), data-maliyet (projenin teklif ayarı), data-aks="sıra.alan" (projedeki aksesuar)
export function teklifGiris(p, fiyat = {}) {
  const T = teklifVerisi(p, fiyat), a = T.ayar;
  const kutu = (tur, ad, deger, etiket, ek = '', yer = '0') => `<input class="fiyatGiris" type="number" inputmode="decimal" min="0" step="any" data-${tur}="${kac(ad)}" value="${deger || ''}" placeholder="${yer}" aria-label="${kac(etiket)}" ${ek}>`;
  const metin = (ad, etiket, deger, yer, uz) => `<label class="alan genis"><span>${etiket}</span><input type="text" maxlength="${uz}" data-maliyet="${ad}" value="${kac(deger)}" placeholder="${kac(yer)}"></label>`;
  const sayiAlan = (ad, etiket, deger, birim) => `<label class="alan"><span>${etiket}</span><input type="number" min="0" step="any" inputmode="decimal" data-maliyet="${ad}" value="${deger || ''}" placeholder="0"><em>${birim}</em></label>`;
  let satirlar = '', grup = '';
  for (const k of T.girisler) {
    if (k.grup !== grup) { grup = k.grup; satirlar += `<tr class="grupSatir"><th colspan="5">${grup}</th></tr>`; }
    satirlar += `<tr><td>${kac(k.ad)}</td><td>${sayi(k.miktar)}</td><td>${k.birim}</td><td>${kutu('fiyat', k.anahtar, k.yedek ? '' : k.fiyat, k.ad + ' birim satış fiyatı', k.yedek ? `data-yedek title="Boş: mutfak dolabının metre fiyatı (${tl(k.fiyat)}) kullanılıyor"` : '', k.yedek ? sayi(k.fiyat) : '0')}</td><td>${k.fiyat ? tl(k.tutar) : '—'}</td></tr>`;
  }
  if (T.takilar.length) satirlar += '<tr class="grupSatir"><th colspan="5">Dolaplara takılı aksesuarlar</th></tr>' + T.takilar.map(x => {
    const renkler = aksesuarGrubu(x.g)[3];
    return `<tr><td>${kac(x.ad)} <small>${kac(x.kod)} · liste ${tl(x.liste)}</small> ${renkler.length > 1 ? `<select data-takili="renk|${kac(x.anahtar)}" aria-label="Renk">${renkler.map(r => `<option${r === x.renk ? ' selected' : ''}>${kac(r)}</option>`).join('')}</select>` : kac(x.renk)}</td>
      <td title="Adedi dolaplardan sayılır">${x.adet}</td><td>adet</td><td>${kutu('takili', 'f|' + x.anahtar, x.fiyat, x.ad + ' birim fiyatı')}</td><td>${x.fiyat ? tl(x.adet * x.fiyat) : '—'}</td></tr>`;
  }).join('');
  if (T.aksesuar.length) satirlar += '<tr class="grupSatir"><th colspan="5">Aksesuar</th></tr>' + T.aksesuar.map((x, i) => {
    const renkler = aksesuarGrubu(x.g)?.[3] || [];
    const renk = renkler.length > 1 ? `<select data-aks="${i}.renk" aria-label="Renk">${renkler.map(r => `<option${r === x.renk ? ' selected' : ''}>${kac(r)}</option>`).join('')}</select>` : '';
    return `<tr><td>${kac(x.ad)}${x.kod ? ` <small>${kac(x.kod)}${x.liste ? ' · liste ' + tl(x.liste) : ''}</small>` : ''} ${renk} <button type="button" class="mini" data-aks-sil="${i}" title="Bu aksesuarı projeden çıkarır">×</button></td>
      <td>${kutu('aks', i + '.adet', x.adet, x.ad + ' adedi', 'step="1"')}</td><td>adet</td><td>${kutu('aks', i + '.fiyat', x.fiyat, x.ad + ' birim fiyatı')}</td><td>${x.fiyat ? tl(x.adet * x.fiyat) : '—'}</td></tr>`;
  }).join('');
  return `<section class="sayfa maliyet tk-giris yazdirma"><header><h1>Teklif ayarları<small>Bu bölüm baskıya çıkmaz; müşteri yalnızca aşağıdaki sayfaları görür.</small></h1><span>Genel toplam ${T.genelToplam > 0 ? tl(T.genelToplam) : '—'}</span></header>
    <table class="maliyetTablo"><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim</th><th>Birim satış fiyatı (TL)</th><th>Tutar</th></tr></thead><tbody>${satirlar || '<tr><td colspan="5">Bu projede fiyatlanacak dolap yok.</td></tr>'}</tbody></table>
    <p class="aciklama">${T.yontem === 'maliyet' ? '<b>Metre fiyatı girilmedi:</b> teklifte mobilya tek kalem olarak “Maliyet” sayfasındaki satış fiyatıyla (maliyet + kâr) yazılıyor. Dolap ve tezgah için metre fiyatı girerseniz döküm metre hesabına döner.'
      : 'Dolaplar genişliklerinin toplamıyla (metre), kapak modeline göre ayrı ayrı fiyatlanır. Fiyatı boş bırakılan dolap kalemi teklifte fiyatsız (—) görünür ve toplama girmez.'}
      ${T.girisler.some(k => k.yedek) ? 'Gardırop, vestiyer, banyo ve TV ünitesinde soluk yazılı fiyat mutfak dolabının metre fiyatıdır; kutuya yazınca o ürünün kendi fiyatı geçerli olur.' : ''}
      Fiyatı girilmeyen cihaz, lavabo ve batarya teklife yazılmaz; fiyatı girilmeyen iç donanım “Dahil” olarak görünür.
      Buradaki satış fiyatları bütün projelerde ortaktır; aksesuar fiyatları bu projeye özeldir. Firma adı, iletişim satırı ve logo “Atölye standartları ve firma bilgisi” penceresinden gelir.</p>
    <div class="kagitAyar">
      ${sayiAlan('nakliye', 'Montaj ve nakliye', a.nakliye, 'TL')}${sayiAlan('iskonto', 'İskonto', a.iskonto, '%')}${sayiAlan('kdv', 'KDV', a.kdv, '%')}
      ${T.gardVar ? `<label class="alan"><span>Gardırop birimi</span><select data-maliyet="gardBirim" title="Gardırop ve vestiyerin fiyat birimi; her birimin kendi fiyatı saklanır"><option value="0">Metre (mtül)</option><option value="1"${a.gardBirim === 1 ? ' selected' : ''}>Metrekare (ön yüz)</option></select></label>` : ''}
      ${odaGorunumleri(p).length > 1 ? `<label class="alan"><span>Odaların ayrı toplamı</span><select data-maliyet="odaOzet"><option value="1">Teklifte görünsün</option><option value="0"${Number(a.odaOzet) === 0 ? ' selected' : ''}>Görünmesin</option></select></label>` : ''}
      ${T.aksesuar.length ? sayiAlan('aksIskonto', 'Aksesuar iskontosu', a.aksIskonto, '%') : ''}${sayiAlan('gecerlilik', 'Geçerlilik', a.gecerlilik, 'gün')}
      <label class="alan"><span>Teklif no</span><input type="text" maxlength="24" data-maliyet="no" value="${kac(a.no)}" placeholder="${kac(teklifNo({ ...p, ayar: {} }))}"></label>
      ${metin('teslim', 'Teslim süresi', a.teslim, 'ör. onaydan sonra 4 hafta', 80)}${metin('odeme', 'Ödeme', a.odeme, 'ör. %50 peşin, kalanı teslimde', 200)}${metin('not', 'Not', a.not, 'teklife yazılacak ek not', 400)}
    </div>
    <div class="dugmeler"><button type="button" data-aks-ac="proje">Aksesuar kataloğu…</button><button type="button" data-teklif="gorsel" title="Kapaktaki ve özetteki görüntüyü ekrandaki bakıştan yeniden alır">Görüntüyü yenile</button></div></section>`;
}

// Teklif dosyasının sayfaları. firma: { ad, iletisim, logo }. gorsel: kapakta ve özette kullanılacak görüntü (data URL; boş olabilir).
export function teklifSayfa(p, fiyat = {}, firma = {}, gorsel = '') {
  const T = teklifVerisi(p, fiyat), a = T.ayar, b = p.bilgi || {}, no = teklifNo(p), tarih = new Date().toLocaleDateString('tr-TR');
  const logo = /^data:image\/(png|jpeg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(firma.logo || '') ? firma.logo : '';
  const firmaAd = kac(firma.ad || ''), iletisim = kac(firma.iletisim || '');
  const resim = /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(gorsel) ? `<img src="${gorsel}" alt="3B görünüm">` : '<div class="tk-bos">Görüntü yok</div>';
  const sayfalar = [];
  const ust = baslik => `<div class="tk-ust"><div>${logo ? `<img src="${logo}" alt="">` : ''}<div><b>${firmaAd}</b><span>${iletisim}</span></div></div><div><b>${baslik}</b><span>${kac(no)} · ${tarih}</span></div></div>`;
  const sayfa = (baslik, govde) => sayfalar.push(`${ust(baslik)}<div class="tk-govde">${govde}</div>`);
  const ds = p.desen || {}, cam = camAyari(p.ayar);
  const stilAdi = alan => KAPAK_MODELLERI[p.ayar?.[alan]] || KAPAK_MODELLERI[p.ayar?.kapakModel] || KAPAK_MODELLERI.duz;
  // renk kutusu: gerçek desenli malzemede desenin kendisi görünür
  const renkKutu = r => { const on = r && malzemeOnizleme(malzemeRenkten(r)); return r ? `<i class="tk-renk" style="background:${kac(r)}${on ? ` url(${kac(on)}) center/cover` : ''}"></i>` : ''; };
  const camli = ['kapakModel', 'kapakModelUst', 'kapakModelBoy'].some(x => camliMi(p.ayar?.[x] || ''));

  // 2. sayfa: özet ve genel toplam
  sayfa('FİYAT TEKLİFİ', `<h1>${kac(p.ad)}</h1><p class="tk-alt">${b.musteri ? 'Sayın ' + kac(b.musteri) : ''}${b.musteri && b.adres ? ' · ' : ''}${kac(b.adres || '')}</p>
    <div class="tk-resim">${resim}</div><p class="tk-not">3B görünüm. Görsel temsilidir.</p>
    <div class="tk-toplam"><div><span>Genel toplam (KDV dahil)</span><b>${T.genelToplam > 0 ? tl(T.genelToplam) : '—'}</b></div>
      <div><span>Teklif geçerliliği: ${sayi(a.gecerlilik, 0)} gün</span>${a.teslim ? `<span>Teslim: ${kac(a.teslim)}</span>` : ''}</div></div>
    <table class="tk-bilgi"><tbody>
      <tr><th>Kapak modeli</th><td>Alt: ${kac(stilAdi('kapakModel'))} · Üst: ${kac(stilAdi('kapakModelUst'))} · Boy: ${kac(stilAdi('kapakModelBoy'))}</td></tr>
      <tr><th>Renkler</th><td>${[['kapak', 'Alt kapak'], ['ustKapak', 'Üst kapak'], ['govde', 'Gövde']].map(([a, ad]) => renkKutu(p.renk?.[a]) + ad + (renkAdi(p.renk?.[a]) ? ' (' + kac(renkAdi(p.renk[a])) + ')' : '')).join(' · ')}</td></tr>
      <tr><th>${T.tezgahVar ? 'Tezgah / kulp' : 'Kulp'}</th><td>${T.tezgahVar ? `${renkKutu(p.renk?.tezgah)}${kac(tezgahAdi(p, { kodlu: false }))} tezgah · ` : ''}${kac(kulpSecimAdi(p.ayar?.kulp || 'cubuk', p.ayar))}</td></tr>
      ${camli ? `<tr><th>Cam</th><td>${kac(camTuru(cam.tur)[1])}${cam.yuzey !== 'duz' && !camOpak(cam.tur) ? ' · ' + kac(CAM_YUZEYLERI.find(y => y[0] === cam.yuzey)[1]) + ' yüzey' : ''}</td></tr>` : ''}</tbody></table>`);

  // Proje çizimleri: her oda için plan ve duvar görünüşleri (sayfa başına iki çizim)
  const cizimler = [];
  for (const g of odaGorunumleri(p)) {
    if (!g.proje.moduller.length) continue;
    const on = g.ad ? kac(g.ad) + ' · ' : '';
    cizimler.push([on + 'Yerleşim planı (üstten görünüş)', planSvg(g.proje)]);
    for (const d of DUVAR_LISTE) { const s = gorunusSvg(g.proje, d); if (s) cizimler.push([`${on}${DUVARLAR[d]} görünüşü · ${sayi((d === 'arka' || d === 'on' ? g.proje.oda.w : g.proje.oda.d) / 10, 0)} cm`, s]); }
  }
  projeAyarla(p.ayar);
  for (let i = 0; i < cizimler.length; i += 2) sayfa('PROJE ÇİZİMLERİ', cizimler.slice(i, i + 2).map(([ad, svg]) => `<h3>${ad}</h3><div class="tk-cizim sayfa">${svg}</div>`).join('')
    + (i + 2 >= cizimler.length ? '<p class="tk-not">Çizim ölçüleri milimetredir. Kesin ölçüler yerinde ölçüm sonrası netleşir.</p>' : ''));

  // Ölçü listesi: sayfa başına 30 satır; aksesuar tablosu son sayfaya (sığmazsa yeni sayfaya)
  const olcu = olcuSatirlari(p), SATIR = 30;
  const aksSay = T.aksesuar.length + T.takilar.length, aksTablo = aksSay ? `<h2>Aksesuarlar</h2><table class="tk-tablo"><thead><tr><th>Ürün</th><th>Kod / renk</th><th>Adet</th></tr></thead><tbody>${[...T.aksesuar, ...T.takilar].map(x => `<tr><td>${kac(x.ad)}</td><td>${kac([x.kod, x.renk].filter(Boolean).join(', ') || '—')}</td><td>${x.adet}</td></tr>`).join('')}</tbody></table>` : '';
  const olcuSayfa = Math.max(1, Math.ceil(olcu.length / SATIR));
  for (let n = 0; n < olcuSayfa; n++) {
    const dilim = olcu.slice(n * SATIR, (n + 1) * SATIR), son = n === olcuSayfa - 1, sigar = son && dilim.length + aksSay + 4 <= SATIR;
    sayfa('ÖLÇÜ LİSTESİ', `${n ? '' : '<h2>Modüller</h2>'}<table class="tk-tablo"><thead><tr><th>Yer</th><th>Modül</th><th>G × Y × D (cm)</th><th>Kapak</th><th>Renk</th></tr></thead><tbody>`
      + (dilim.map(s => `<tr><td>${kac(s.yer)}</td><td>${kac(s.ad)}</td><td>${s.olcu}</td><td>${kac(s.kapak)}</td><td>${renkKutu(s.renk) || '—'}</td></tr>`).join('') || '<tr><td colspan="5">Bu projede dolap yok.</td></tr>') + '</tbody></table>' + (sigar ? aksTablo : ''));
    if (son && !sigar && aksTablo) sayfa('ÖLÇÜ LİSTESİ', aksTablo);
  }

  // Fiyat dökümü, toplamlar ve şartlar: uzun dökümde toplam ve şartlar ayrı sayfaya geçer
  const satir = k => `<tr><td>${kac(k.ad)}</td><td>${k.eksi ? '' : sayi(k.miktar)}</td><td>${k.birim}</td><td>${k.eksi ? '' : k.fiyat ? tl(k.fiyat) : '—'}</td><td>${k.fiyat ? tl(k.tutar) : k.grup === 'İç donanım' ? 'Dahil' : '—'}</td></tr>`;
  // fiyatı girilmemiş cihaz teklife yazılmaz (kapsam dışı); fiyatsız iç donanım dolap fiyatına dahildir
  const dokum = T.kalemler.filter(k => k.fiyat || !['Cihazlar', 'Lavabo ve batarya'].includes(k.grup));
  const KALEM = 26, parca = [];
  for (let i = 0; i < Math.max(1, dokum.length); i += KALEM) parca.push(dokum.slice(i, i + KALEM));
  // son sayfaya toplamlar, şartlar ve onay da sığmalı: kalem ve şart satırlarının toplam yükü 15 satırı aşarsa bunlar yeni sayfaya geçer
  const satirYuku = t => t ? Math.ceil(t.length / 80) : 0;
  if (parca[parca.length - 1].length + (a.iskonto ? 1 : 0) + satirYuku(a.teslim) + satirYuku(a.odeme) + satirYuku(a.not) + (Number(a.odaOzet) === 0 || odaGorunumleri(p).length < 2 ? 0 : odaGorunumleri(p).length + 3) > 15) parca.push([]);
  const odaL = Number(a.odaOzet) === 0 ? [] : odaToplamlari(p, fiyat, T);
  const sonuc = `${odaL.length ? `<h2>Odalara göre</h2><table class="tk-tablo tk-oda"><thead><tr><th>Oda</th><th>Tutar (KDV dahil)</th></tr></thead><tbody>${odaL.map(o => `<tr><td>${kac(o.ad)}</td><td>${tl(o.tutar)}</td></tr>`).join('')}</tbody></table>` : ''}<table class="tk-sonuc"><tbody><tr><th>Ara toplam</th><td>${tl(T.araToplam)}</td></tr>
        ${a.iskonto ? `<tr><th>İskonto %${sayi(a.iskonto)}</th><td>−${tl(T.iskonto)}</td></tr>` : ''}
        <tr><th>KDV %${sayi(a.kdv)}</th><td>${tl(T.kdv)}</td></tr><tr class="tk-genel"><th>Genel toplam</th><td>${tl(T.genelToplam)}</td></tr></tbody></table>
      <h2>Şartlar</h2><table class="tk-bilgi"><tbody><tr><th>Geçerlilik</th><td>Bu teklif ${sayi(a.gecerlilik, 0)} gün geçerlidir.</td></tr>
        ${a.teslim ? `<tr><th>Teslim süresi</th><td>${kac(a.teslim)}</td></tr>` : ''}${a.odeme ? `<tr><th>Ödeme</th><td>${kac(a.odeme)}</td></tr>` : ''}${a.not ? `<tr><th>Not</th><td>${kac(a.not)}</td></tr>` : ''}
        <tr><th>Kapsam</th><td>Beyaz eşya, ankastre cihazlar, evye, lavabo ve batarya fiyat dökümünde fiyatıyla yazmıyorsa teklife dahil değildir. Ölçü, renk ve malzeme bu dosyadaki tasarıma göredir; değişiklikte fiyat yeniden hesaplanır.</td></tr></tbody></table>
      <div class="tk-onay"><div>Firma onayı</div><div>Müşteri onayı</div></div>`;
  parca.forEach((kl, i) => {
    const son = i === parca.length - 1;
    sayfa('FİYAT TEKLİFİ', (kl.length || parca.length === 1 ? `${i ? '' : '<h2>Fiyat dökümü</h2>'}<table class="tk-tablo tk-fiyat"><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim</th><th>Birim fiyat</th><th>Tutar</th></tr></thead><tbody>${kl.map(satir).join('') || '<tr><td colspan="5">Fiyat girilmedi.</td></tr>'}</tbody></table>` : '') + (son ? sonuc : ''));
  });

  const toplam = sayfalar.length + 1, adres = [firma.ad, firma.iletisim].filter(Boolean).map(kac).join(' · ');
  const kapak = `<section class="tk tk-kapak"><div class="tk-cerceve"><i class="tk-kose a"></i><i class="tk-kose b"></i><i class="tk-kose c"></i><i class="tk-kose d"></i>
    ${logo ? `<img class="tk-logo" src="${logo}" alt="">` : ''}${firmaAd ? `<p class="tk-firma">${firmaAd}</p>` : ''}<h1>Teklif Dosyası</h1><div class="tk-ayrac"></div>
    <table><tbody>${b.musteri ? `<tr><th>Sayın</th><td>${kac(b.musteri)}</td></tr>` : ''}<tr><th>Proje</th><td>${kac(p.ad)}</td></tr><tr><th>Teklif no</th><td>${kac(no)}</td></tr><tr><th>Tarih</th><td>${tarih}</td></tr></tbody></table>
    <div class="tk-resim">${resim}</div>
    <p class="tk-iletisim">${iletisim || '&nbsp;'}</p><p class="tk-gecerli">Bu teklif ${sayi(a.gecerlilik, 0)} gün geçerlidir.</p></div></section>`;
  return kapak + sayfalar.map((s, i) => `<section class="tk">${s}<div class="tk-alt2"><span>${adres}</span><span>Sayfa ${i + 2} / ${toplam}</span></div></section>`).join('');
}
