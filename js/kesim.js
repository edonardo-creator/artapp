// Kesim listesi: çizimdeki dolapların levha parçaları (ölçü, adet, malzeme, kenar bandı), tezgahlar ve özet.
// Parçalar 3B çizimde kullanılan aynı parça üreticisinden (parcalar) gelir; çizim ile liste birbirini tutar.
import { bahceNotlari } from './bahce.js';
import { gizliNotlari } from './gizlikapi.js';
import { karavanNotlari } from './karavan.js';
import { basamakOlcu, kapCapi, cepliMi, kitapMerMi, kitapMerOlcu, cepOlcu, besikOlcu, camMakineOlcu, utuOlcu, lambriMi, lambriPrizleri, LAMBRI_AD, duvarYatakMi, duvarYatakOlcu, duvarYatakAgirlik, sandikliMi, BAGLANTI_KURAL, kavisLevha, gommeLavabo, DOLAP_KURAL, CIHAZ_KURAL, KAYIT_KURAL, EGIK_VIDA, egikOlcu, kavisOlcu, kavisKaburga, TANIM, parcalar, projeAyarla, donanimAdi, modulKapakStili, T, ARK, TEZGAH_K, KAPAK_K, GOLA, AYNA_K, CAM_RAF_K, LAVABOLAR, AGACLI, ozelYerlesim, surguluMu, masaKesonlari, yatakMi, masaMi, bankoMasaMi, metalMasaMi, cekmeceliBazaMi, bazaYanlari, yerelCephe, yerelModul, geriCephe, YENI_KURAL, RAY, RAY_OLCU, KOSE_KURAL, LKOSE_KURAL, ARK_KANAL, KANAL_ARKA, KANAL_DERIN } from './moduller.js';
import { kapakStili, aluminyumMu, boyaliMi, camTuru, camAyari } from './kapaklar.js';
import { kapakListesi, listeParcalari } from './kapaklistesi.js';
import { serbestKesim, kenarYazi } from './serbest.js';
import { kapiListesi, kapiKesimi } from './ickapi.js';
import { DUVAR_LISTE, egikDuzlem, EGIK_OLUR } from './yerlesim.js';
import { parcaRengi, tezgahlar, adaEkleri, tezgahSupurgelikleri, yatayBoyEkseni, YATAY_PARCA, bazaKosuda, bazaKosulari } from './ortak.js';
import { kertmeOlculeri } from './kertme.js';
import { odaGorunumleri } from './odalar.js';
import { modulIslemleri, islemOzeti, islemeKurali } from './isleme.js';
import { taclar, tacParcalari, TAC_EN_UZUN, TAC_ALT_EN } from './tac.js';
import { uretimAyari, modulMalzemesi, ozelTur, BANTSIZ_KAPAK } from './uretim.js';
import { KENDIN_TURLERI, golaRengi } from './kulpsuz.js';

import { kesimPlani, levhaAnahtari } from './kesimplan.js'; // karşılıklı içe aktarma: ikisi de yalnız işlev içinde kullanır
export const LEVHA = { boy: 2800, en: 2100, fire: 0.15 }; // tahmini levha sayısı için: levha ölçüsü ve fire payı
const dolapMi = m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif);
const yuv = n => Math.round(n);
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Teknik çizimdeki numaralarla aynı sıra: arka, sol, sağ, ön, ada; her duvarda alttan üste ve soldan sağa
export function modulNumaralari(p) {
  const no = {}, sirali = [];
  let n = 0;
  for (const d of [...DUVAR_LISTE, 'ada'])
    for (const m of p.moduller.filter(o => o.duvar === d && dolapMi(o)).sort((a, b) => kitapMerMi(a) - kitapMerMi(b) || a.y - b.y || a.x - b.x)) { no[m.id] = ++n; sirali.push(m); }
  return { no, sirali };
}

// Bir modülün levha parçaları: [{ malzeme, tur, renk, kalinlik, ad, boy, en, adet, bant (mm) }] ve elle bakılacaklar.
// tur: gövde ve kapak parçasında malzeme türü (Suntalam, MDFlam, Lake…): modüle özel seçim, yoksa projenin türü; öbür malzemelerde boş.
export function modulKesimi(m, p) {
  const out = [], ozel = [], kavisli = [], mm = modulMalzemesi(m, p), yer = [], kaynak = [];
  let simdi = null; // satırı yazılan çizim parçası
  const yerleri = (q, ad, en, adet) => q.cephe ? parcaYerleri(yerelCephe(q, m), ps, ad, en, adet, m).map(l => l.map(n => geriCephe(n, q.cephe, m))) : parcaYerleri(q, ps, ad, en, adet, m); // yana bakan bölüm kendi önünden ölçülür
  const ekle = (malzeme, renk, kalinlik, ad, boy, en, bant = 0, adet = 1) => (yer.push(yerleri(simdi, ad, en, adet)), kaynak.push(simdi), out).push({ malzeme, tur: malzeme === 'Gövde' ? mm.govde : malzeme === 'Kapak' ? mm.kapak : '', renk, kalinlik: yuv(kalinlik), ad, boy: yuv(boy), en: yuv(en), adet, bant: yuv(bant) });
  const r = p.renk || {}, ps = parcalar(m), kavLevha = kavisLevha(m), kavAd = new Set(kavLevha.map(q => q.ad));
  for (const q of kavLevha) { simdi = q; ekle('Gövde', parcaRengi(q, m, r), T, 'Kavisli ' + q.ad.toLocaleLowerCase('tr'), Math.max(q.sx, q.sz), Math.min(q.sx, q.sz), yuv(q.on)); }
  for (const ham of ps) {
    if (kavAd.has(ham.ad)) continue; // kavisli dış hattıyla yukarıda yazıldı
    simdi = ham;
    const q = ham.cephe ? yerelCephe(ham, m) : ham;
    if (q.sus || q.tur === 'kulp' || q.tur === 'cihaz' || q.mat === 'tezgah') continue; // süsleme ayrı kesilen parça değildir
    if (q.lRaf === 'B') continue; // L köşe kuralında tek parça L rafın ikinci kolu: birinci kolun satırındadır
    if (q.lRaf === 'A') { // tek parça L raf: dış ölçüsüyle; bant köşenin iki yanındaki ön kenarlara
      const b = ps.find(o => o.lRaf === 'B' && o.lRafNo === q.lRafNo), L = lRafOlcu(q, b);
      ekle('Gövde', parcaRengi(q, m, r), Math.min(q.sx, q.sy, q.sz), 'L raf', L.boy, L.en, L.bant);
      continue;
    }
    if (q.camTur) { // katalogdan gelen kapak camı: türüyle birlikte yazılır (lakobel ve ayna da camdır)
      ekle('Cam', '', Math.min(q.sx, q.sy, q.sz), `${q.ad} · ${camTuru(q.camTur)[1]}`, q.sy, Math.max(Math.min(q.sx, q.sz) > 30 ? Math.min(q.sx, q.sz) : 0, q.sx > q.sz ? q.sx : q.sz));
      continue;
    }
    if (q.mat === 'ayna') { // ayna camı; tek parça çizilen aynalı kapakta arkasındaki kapak levhası da kesilir
      if (q.ad === 'Aynalı kapak') { const en = q.sx, rk = parcaRengi({ ...q, mat: 'kapak' }, m, r); ekle('Kapak', rk, q.sz, 'Aynalı kapak', q.sy, en, BANTSIZ_KAPAK.has(mm.kapak) ? 0 : 2 * (q.sy + en)); }
      ekle('Cam', '', AYNA_K, 'Ayna', q.sy, q.sx);
      continue;
    }
    if (!['govde', 'kapak', 'baza', 'cam'].includes(q.mat)) continue;
    if (q.ad === 'Eğik üst tabla') { const E = egikOlcu(m); ekle('Gövde', parcaRengi(q, m, r), T, q.ad, E.tabla, q.sz, yuv(E.tabla)); continue; }
    if (q.kes) { ekle('Gövde', parcaRengi(q, m, r), q.kes[2], q.ad, q.kes[0], q.kes[1], q.kesBant || 0); continue; } // yatık duran tahta: gerçek boyu ve eni
    if (q.sekil && q.sekil !== 'egik') { kavisli.push(q.ad.toLocaleLowerCase('tr')); continue; }
    const renk = q.mat === 'cam' ? '' : parcaRengi(q, m, r);
    if (q.ad === 'Çekmece kasası') { // çizimde tek kutu; listede gövde levhasından kasa parçalarına açılır
      const ro = YENI_KURAL ? RAY_OLCU[RAY] : null; // ray türüne göre ölçü yalnızca yeni kurallarda
      if (ro?.kutu) { // metal yanlı hazır kutu çekmece: yan ve ön kesilmez; taban ve arka gövde levhasından (arka, sığan en yüksek hazır ölçüde)
        const ay = [...ro.arkaYuk].reverse().find(v => v <= q.sy) || ro.arkaYuk[0];
        ekle('Gövde', renk, T, 'Çekmece tabanı', q.sx, q.sz);
        ekle('Gövde', renk, T, 'Çekmece arkası', q.sx - ro.arkaFark, ay, q.sx - ro.arkaFark);
        continue;
      }
      ekle('Gövde', renk, T, 'Çekmece yanı', q.sz, q.sy, q.sz, 2);
      ekle('Gövde', renk, T, 'Çekmece ön–arka', q.sx - 2 * T, ro ? q.sy - ro.alt : q.sy, q.sx - 2 * T, 2); // yeni kuralda ön ve arka yandan alçak (teleskopik 10, gizli ray 20 mm)
      ekle('Arkalık', renk, ARK, 'Çekmece tabanı', YENI_KURAL ? q.sx : q.sz, YENI_KURAL ? q.sz : q.sx); // yeni kuralda genişlik önce (örnek CAM listesi: 538 × 500)
      continue;
    }
    const enKucuk = Math.min(q.sx, q.sy, q.sz);
    if (q.mat === 'baza') { // çizimde dolu blok; kesilecek olan ön yüzdeki baza levhasıdır
      if (q.sx > 25 && bazaKosuda(m)) continue; // duvara dayalı düz dolap (yeni kural): baza koşu olarak tek parça yazılır (kesimListesi)
      const l = bazaLevhasi(q, ps, m), bb = Math.max(l[3], l[5]);
      ekle('Baza', renk, enKucuk <= 25 ? enKucuk : T, 'Baza önü', bb, q.sy, YENI_KURAL ? bb : 0); // yeni kuralda üst kenarı bantlı
      continue;
    }
    if (enKucuk > 25) { ozel.push(`${q.ad}: levha değil (${yuv(q.sx)} × ${yuv(q.sy)} × ${yuv(q.sz)} mm), elle bakın`); continue; }
    // kalınlık en küçük ölçüdür; dik duran parçada boy yüksekliktir (desen yönü), yatay gövde parçasında dolabın önüne bakan kenar, öbür yatay parçalarda uzun kenar
    const dik = q.sy !== enKucuk;
    const kalan = q.sx === enKucuk ? [q.sy, q.sz] : q.sy === enKucuk ? [q.sx, q.sz] : [q.sx, q.sy];
    // dar çıtada (çerçeve, kayıt) boy her zaman uzun kenardır
    const serit = Math.min(...kalan) < 120;
    let boy = dik && !serit ? q.sy : Math.max(...kalan), en = dik && !serit ? (q.sx === enKucuk ? q.sz : q.sx) : Math.min(...kalan);
    if (!dik && q.mat === 'govde') [boy, en] = yatayBoyEkseni(q, ham.cephe ? yerelModul(m) : m) === 'x' ? [q.sx, q.sz] : [q.sz, q.sx]; // tabla ve raf: ön kenar boydur, bant oraya yazılır
    if (q.ad === 'İç çekmece önü') [boy, en] = [q.sx, q.sy]; // dolabın içindeki çekmecenin önü: uzun üst kenarı bantlı
    if (YATAY_PARCA.test(q.ad)) [boy, en] = [Math.max(q.sx, q.sz), q.sy]; // yatay parçalar: desen ve görünen kenar boyunca
    if (q.mat === 'cam') { ekle('Cam', '', enKucuk, q.ad, boy, en); continue; }
    // görünen yüz: dört kenar bantlı; boyalı (lake) kapakta bant yok; çerçeveli modelde kalınlık kapağın tam kalınlığıdır
    if (q.mat === 'kapak') {
      const islenen = q.kendin && q.kendin.tip !== 'oyma' ? q.kendin.kenar : ''; // J kulp ve pah açılan kenar bantlanmaz: öbür üç kenar
      ekle('Kapak', renk, q.kk || enKucuk, q.ad, boy, en, q.bantsiz || BANTSIZ_KAPAK.has(mm.kapak) ? 0 : 2 * (boy + en) - (islenen ? (islenen === 'sol' || islenen === 'sag' ? q.sy : Math.max(q.sx, q.sz)) : 0));
      const s = out[out.length - 1];
      if (islenen && s.bant) s.kb = { ust: 3, alt: 2, sol: 1, sag: 0, 'ust-y': 0, 'alt-y': 1, 'sol-y': 2, 'sag-y': 3 }[islenen + (boy === q.sy ? '' : '-y')]; // bantsız kenarın sırası: [üst, alt, sol, sağ], boy yatay
      continue;
    } // lake, membran ve masif kapakta bant yok
    if (enKucuk <= ARK + 0.5 && ARK < T) { ekle('Arkalık', renk, enKucuk, q.ad, boy, en); continue; }
    if (q.ucBant) { ekle('Gövde', renk, enKucuk, q.ad, boy, en, boy + en); out[out.length - 1].yb = q.x < 1 ? 2 : 3; continue; } // açık uç rafı: ön kenarla birlikte açık yanın kenarı da bantlı (yb: bandın sırası, sol ya da sağ)
    if (q.ikiBant) { ekle('Gövde', renk, enKucuk, q.ad, boy, en, 2 * boy); out[out.length - 1].yb = 1; continue; } // iki yüzü de açık reyon: iki boy kenarı bantlı
    ekle('Gövde', renk, enKucuk, q.ad, boy, en, /^(Panel altlığı|Keson bazası|Baza kayıtı|Yatak tablası|Yatak çıtası|Yatak kuşağı|Lambri altlığı|Döşeme panosu|Kütüphane merdiveni basamağı|Bıçaklık altlığı|Birleşim plakası)$/.test(q.ad) ? 0 : boy); // (altlık görünmez, bantsızdır) gövde parçası: öne bakan kenar (boy) bantlı
  }
  const camRaf = ps.filter(q => q.ad === 'Cam raf');
  if (camRaf.length) ozel.push(`Cam raf (${camRaf.length} adet, ${CAM_RAF_K} mm) camcıdan temperli ve kenarları rodajlı istenir; cam raf pimine oturur${camRaf.some(q => q.sx > 900) ? '. 900 mm’den uzun cam raf ortadan desteklenmeli' : ''}`);
  if (m.tip === 'kapama_kavis') {
    const o = kavisOlcu(m);
    for (const q of kavisKaburga(m)) { simdi = q; ekle('Gövde', parcaRengi(q, m, r), T, q.ad, q.sx, q.sz); }
    ozel.push(`Kavisli kapama, yarıçap ${o.R} mm: kavis yüzü esnek (bükülebilir) MDF’den ${yuv(o.yay)} × ${yuv(m.h)} mm, toplam ${yuv(KAPAK_K)} mm kalınlıkta (örneğin iki kat) kaburgalara sarılıp yapıştırılır; listede ve kesim planında yok. Kaplamayı ya da boyayı kapakla aynı seçin`);
    ozel.push('Kavis kaburgası listede dış ölçüsüyle (dikdörtgen) yer alır; CNC dosyasında kavisli dış hatlıdır. Kaburgalar dolabın yan paneline içeriden vidalanır');
  } else if (kavLevha.length) {
    const o = kavisOlcu(m), by = ps.find(q => q.ad === 'Kavisli kapak'), bz = ps.find(q => q.ad === 'Baza' && q.sekil);
    ozel.push('Kavisli tabla ve raf listede dış ölçüsüyle (dikdörtgen) yer alır; CNC dosyasında kavisli dış hatlıdır, yan panele vidalanır. Rafı arkalığın arkasından da vidalayın');
    if (by) ozel.push(`Kavisli kapak: esnek (bükülebilir) MDF’den ${yuv(Math.round((o.R + KAPAK_K) * Math.PI / 2))} × ${yuv(by.h)} mm, toplam ${yuv(KAPAK_K)} mm kalınlıkta (örneğin iki kat); tablaların kavisine yapıştırılır, listede ve kesim planında yok`);
    if (bz) ozel.push(`Kavisli baza: esnek MDF’den ${yuv(Math.round(bz.rx * Math.PI / 2))} × ${yuv(bz.h)} mm, listede yok`);
  } else if (kavisli.length) ozel.push(`Kavisli parçalar şablonla kesilir, listede yok: ${[...new Set(kavisli)].join(', ')}`);
  // Köşe gövdesi kuralı (kanallı arkalık): föyde çıkmayan, elde yapılacak işler
  if (DOLAP_KURAL && gommeLavabo(m) && ps.some(q => q.ad === 'Ön kayıt')) ozel.push(`Ön ve arka kayıt dik durur: lavabo teknesi aralarına iner${ps.some(q => q.ad === 'Dikme') ? '. Dikme kayıtların altında biter, üstünü kayıda köşebentle bağlayın' : ''}`);
  if (KOSE_KURAL && ARK_KANAL && !kavLevha.length && /^(alt|ust)_kavis/.test(m.tip)) ozel.push(`Kavisli alt ve üst tablada arkalık kanalı elde açılır: arka kenardan ${String(KANAL_ARKA).replace('.', ',')} mm içeride, ${String(KANAL_DERIN).replace('.', ',')} mm derin`);
  if (KOSE_KURAL && ARK_KANAL && String(m.tip).endsWith('_lkose') && !/^(gen|sal)_/.test(m.tip)) ozel.push(LKOSE_KURAL ? 'L köşe: iki arkalık köşede birbirine dayanır (orada kanal yoktur), elde tutturulur' : 'L köşe: iki arkalık köşede birbirine dayanır (orada kanal yoktur), elde tutturulur; raf iki parçadır');
  if (LKOSE_KURAL && ps.some(q => q.lRaf === 'A')) ozel.push('L raf tek parçadır: CNC dosyasında L dış hatlıdır; bu listede ve kesim planında dış ölçüsüyle (dikdörtgen) yer alır');
  if (kertmeOlculeri(m, p).length) ozel.push('Kolon ya da kiriş için kertme var: ölçüsü teknik çizimde, modül ayrıntılarında');
  if (m.tip === 'boy_egik') {
    const E = egikOlcu(m), on = v => String(Math.round(v * 10) / 10).replace('.', ','), kp = ps.find(q => q.ad === 'Kapak'), ar = ps.find(q => q.ad === 'Arkalık'), yl = ps.find(q => q.ad === 'Sol yan'), yr = ps.find(q => q.ad === 'Sağ yan');
    if (E.aci > 0.05) {
      ozel.push(`Üst eğim ${on(E.aci)}°. Yan panellerin üst kenarı testere ${on(E.aci)}° yatırılarak kesilir: sol yan dışta ${on(yl.e.u0)}, içte ${on(yl.e.u1)} mm; sağ yan içte ${on(yr.e.u0)}, dışta ${on(yr.e.u1)} mm (listede ve CNC dosyasında uzun yüzün ölçüsü var, uç düz kesilidir)`);
      ozel.push(`Eğik üst tabla: listedeki boy kaba ölçüdür; iki ucu da ${on(E.aci)}° ve birbirine paralel kesilir, kesimden sonra her yüzü ${on(E.net)} mm`);
      ozel.push(`Yamuk parçalar (listede dış ölçüsüyle, CNC dosyasında eğik dış hattıyla): arkalık solda ${on(ar.e.u0)}, sağda ${on(ar.e.u1)} mm${kp ? `; kapak solda ${on(kp.e.u0)}, sağda ${on(kp.e.u1)} mm (önden bakışta)` : ''}`);
      if (E.aci > EGIK_VIDA) ozel.push('Eğik üst tablanın vidası CNC’de delinmez: dik giren vida tablanın yüzünden çıkar. Tablanın doğrultusunda açılı vidalayın ya da içeriden takozla bağlayın');
      if (E.aci > 45) ozel.push('Eğim 45°’den dik: çoğu yatar daire testere bu açıyla kesemez, parçaları elde ya da CNC’de kesmeyi planlayın');
      ozel.push('Üretimden önce bir dolabı deneme kesimiyle toplayın ve eğimi yerinde şablonla karşılaştırın');
    }
    if (ps.filter(q => q.ad === 'Raf' || q.ad === 'Cam raf').length < (m.raf || 0)) ozel.push('İstenen rafların hepsi alçak yanın boyuna sığmadı; sığanlar kondu');
    if (kp && !ps.some(q => q.tur === 'kulp')) ozel.push('Eğik kapakta bu kulp türü uygulanmaz: kapak kulpsuzdur, bas-aç kullanın ya da çubuk kulp seçin');
    if (kp && kapakStili(modulKapakStili(m)).gorunum !== 'duz' && !kp.ozel) ozel.push('Eğik kapak düz levhadır; çerçeveli ya da camlı model bu biçimde ayrıca sipariş edilir');
  }
  { const c = ps.find(q => q.ad === 'Kapak camı (yuvalı)' && q.sekil === 'egik'); if (c) ozel.push(`Kapak camının üstü eğik kesilir: solda ${Math.round(c.e.u0)}, sağda ${Math.round(c.e.u1)} mm (önden bakışta); listede uzun kenarı yazar`); }
  if (m.egikKes && EGIK_OLUR.has(m.tip) && egikDuzlem(m, p)) ozel.push('Üstü eğimli tavana göre kesilir: ölçü ve açı teknik çizimde');
  const tut = ps.filter(q => q.kendin), gola = ps.filter(q => q.gola);
  if (tut.length) {
    const k = tut[0].kendin, on = v => String(v).replace('.', ',');
    ozel.push(`Kulp kapağın kendinden: ${KENDIN_TURLERI[k.tip]} (${tut.length} kapak)${k.tip === 'jkulp' ? `, ön yüzde ${on(k.der)} mm derin, ${on(k.yuk)} mm yüksek oluk; oluklu kenar bantlanmaz` : k.tip === 'oyma' ? `, ${on(k.gen)} × ${on(k.yuk)} mm; oymanın kenarı bantlanır ya da boyanır` : '; pahlı kenar bantlanmaz'}. Yeri işleme föyünde`);
  }
  if (gola.length) ozel.push(`Gola profili${golaRengi(m, GOLA) ? ' (' + golaRengi(m, GOLA).kod + ')' : ''}: hazır alınır, boyu hırdavat listesinde${ps.some(q => q.oyuk) ? '; yan panel kertmesi işleme föyünde' : ''}`);
  if (ps.some(q => q.sifon)) ozel.push('Üstteki çekmece sifonun çevresinde U biçiminde kesilir: tabanı ve arkası sifonun geldiği yerde boşaltılır (yerini tesisata göre işaretleyin)');
  if (ps.some(q => /^(Sabit ön|Geçit paneli)$/.test(q.ad))) ozel.push('Sabit ön parça gövdeye içeriden köşebentle bağlanır; delikleri föyde yoktur, yerinde işaretlenir');
  if (ps.some(q => q.bosluk)) ozel.push(m.tip === 'pet_mama' ? `Mama kabı deliği Ø${Math.round(kapCapi(m))}: kabın gövdesi bu delikten geçer, kenarı üstte kalır. Kesmeden önce alacağınız kabı ölçün` : 'Hayvan geçişi levhanın içinden kesilir (yeri işleme föyünde). Kenarını yuvarlatın, bantlayın ya da boyayın; kesik kenar açıkta kalmasın');
  if (m.tip === 'pet_yol') { const O = basamakOlcu(m); ozel.push(`Kedi yolu: ${O.n} basamak, her biri ${yuv(O.dx)} mm yana ${yuv(O.dy)} mm yukarı. Gizli taşıyıcının deliği arka kenardan delinir, föyde yoktur. Kedi atlayınca yük birkaç katına çıkar: taşıyıcıyı dolu duvara ya da alçıpanın profiline bağlayın`); }
  if (cepliMi(m)) { const C = cepOlcu(m); ozel.push(`Kapağı içeri giren dolap: yan cepler net ${C.net} mm, kapak ${Math.round(C.lw)} mm. Cep payını, kapak boyunu ve menteşe yuvalarını alacağınız ray takımının montaj föyüyle karşılaştırıp kesin; takımın delikleri föyde yoktur`); }
  if (surguluMu(m)) ozel.push('Sürgü: kapak ölçüsü genel ray payına göredir (yanlarda 5, üst rayda 22 mm); alacağınız sürgü takımının kataloğuyla karşılaştırıp kesin');
  if (ps.some(q => q.devrik)) ozel.push('Devrik ayakkabılık: gözler mekanizmayla hazır gelir, listede yok; gövde derinliğini mekanizmanın ölçüsüyle karşılaştırın');
  if (LAVABOLAR[m.lavabo]) ozel.push(`${LAVABOLAR[m.lavabo][0]}${LAVABOLAR[m.lavabo][2] ? ' ve tezgahı' : ''} hazır alınır; arkalıkta su ve gider deliği yerinde açılır`);
  if (AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => o.don === 'makine')) ozel.push('Çamaşır makinesi bölmesi: arkalıkta su, gider ve priz için açıklık bırakın; makinenin ağırlığı alt tablada kalmasın, ortaya da ayak koyun');
  if (AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => ['firin', 'mikro', 'kahve'].includes(o.don))) ozel.push('Ankastre cihaz bölmesi: arkalıkta havalandırma ve priz için açıklık bırakın; bölmenin net ölçüsünü cihazın montaj kılavuzuyla karşılaştırmadan kesmeyin');
  if (CIHAZ_KURAL && m.tip === 'alt_bulasik' && m.bulTip !== 'solo') ozel.push('Bulaşık makinesinin gövdesi yoktur: makine iki dolabın arasına girer, yalnız önü ve bazası kesilir. Sıranın ucundaysa yanına panel koyun');
  if (CIHAZ_KURAL && m.tip === 'alt_firin' && m.ocakTip !== 'yok') ozel.push('Ocağın gövdesi arka kayıda denk gelirse kayıttan o kadar kertin');
  if (KAYIT_KURAL && (m.tip === 'alt_evye' || m.tip === 'alt_ocak')) ozel.push('Ön ve arka kayıt dik durur, uçlarından vidalanır: tezgahın altında evye ve ocak için yer kalır');
  if (CIHAZ_KURAL && ['alt_firin', 'boy_firin', 'boy_ankastre'].includes(m.tip)) ozel.push('Ankastre cihaz dolabı: arkalıkta hava ve priz için açıklık bırakın; nişin ölçüsü “Cihaz yerleri” sayfasındadır, cihazın kılavuzuyla karşılaştırmadan kesmeyin');
  if (ps.some(q => q.katli)) ozel.push('Katlanır kalkar kapak: iki parça arasındaki orta menteşelerin ve mekanizmanın delikleri föyde yoktur, alınan mekanizmanın şablonuyla açılır');
  if (m.tip === 'alt_sise' && m.siseTip === 'cek') ozel.push('Çekmeli şişelik hazır alınır; kapak mekanizmanın önüne, kendi bağlantı parçasıyla takılır');
  if (m.tip === 'tv_panel') {
    const pr = ps.filter(q => q.ad === 'TV paneli'), kg = Math.max(0, ...pr.map(q => q.sx * q.sy * q.sz / 1e9 * 720));
    ozel.push(`TV paneli: altlık çıtaları duvara dübellenir, panel önden takılır; en ağır parça yaklaşık ${Math.round(kg)} kg. Televizyon askısı panele değil, duvara ulaşan vidayla bağlanır`);
    if (pr.some(q => q.delikler)) ozel.push('Kablo deliği Ø60: yeri işleme föyünde; kapağı hırdavat listesinde' + (m.panelTip === 'cita' ? '. Deliğin önüne gelen çıta yerinde kesilir' : ''));
  }
  if (m.tip === 'tv_panel' && m.panelTip === 'cita') ozel.push('Panel çıtaları dar parçadır: kenar bandı makinesinin alabildiği en dar ölçüye bakın; hazır kaplı çıta da kullanılabilir. Çıtalar panele arkadan vidalanır ya da yapıştırılır');
  if (/^tv_(alt|asma|cekmece|somine)$/.test(m.tip)) ozel.push('Arkalıkta ve dikmelerin arka kenarında kablo geçişi yerinde açılır (fiş geçecek kadar, yaklaşık Ø60); cihaz konan gözün arkasında hava açıklığı bırakın');
  if (m.tip === 'alt_uc' || m.tip === 'ust_uc') ozel.push('Açık uç rafı: tablalar yan panele ve arkadan sırt paneline vidalanır; delikleri işleme föyünde');
  if (masaMi(m) || m.tip === 'gen_makyaj' || m.tip === 'kua_tezgah') ozel.push('Masa: perde yanlara ve üstündeki arka kayıta, tabla en son kayıtların altından vidalanır; delikleri işleme föyünde. Tablaya giren vida 30 mm’yi geçmesin');
  if (masaMi(m) && ps.some(q => q.ad === 'Kablo geçişi')) ozel.push('Tabladaki Ø60 kablo deliğinin yeri işleme föyünde; kapağı hırdavat listesinde');
  if (ps.some(q => q.ad === 'Ada arka paneli')) ozel.push('Ada arka paneli gövdeye içeriden köşebentle bağlanır; delikleri föyde yoktur, yerinde işaretlenir');
  if (ps.some(q => q.ad === 'Cam üst')) ozel.push('Cam üst: 8 mm temperli, dört kenarı rodajlı. Gövdenin üstüne saydam vantuz ve silikon noktalarıyla oturur; ölçüyü ada kurulduktan sonra teyit edin');
  if (ps.some(q => q.ad === 'Müşteri paneli')) ozel.push('Müşteri paneli gövdeye içeriden köşebentle bağlanır; delikleri föyde yoktur, yerinde işaretlenir. Desenli levhada panelin deseni dik durur');
  if (m.tip === 'duk_resepsiyon') ozel.push('Resepsiyon: üst gözün yanları masa tablasının altından, yüksek tabla üst göz tablasının altından vidalanır; delikleri işleme föyünde');
  if (bankoMasaMi(m)) ozel.push('Masa: perde yanlara ve üstündeki arka kayıta, tabla kayıtların altından vidalanır; delikleri işleme föyünde. Tablaya giren vida 30 mm’yi geçmesin');
  if (metalMasaMi(m)) ozel.push('Metal iskelet hazır alınır ya da kaynakçıya yaptırılır; tabla vidalarının yeri iskelete göre işaretlenir, föyde yoktur' + (m.kablo ? '. Tabladaki Ø60 kablo deliğinin yeri föydedir' : ''));
  if (sandikliMi(m)) ozel.push('Sandıklı oturma: ön panel ve arka şerit gövdeye içeriden köşebentle bağlanır, sandık menteşesi arka şeride takılır; bunların delikleri föyde yoktur. Kapağı amortisörle açık duracak biçimde kurun: kendiliğinden inen kapak el sıkıştırır' + (m.tip === 'sal_sedir' ? '. Sırtlık ve kollar gövdeye içeriden vidalanır' : m.tip === 'sal_lkose' ? '. Köşe oturma: iki kol ayrı sandık olarak kurulur, yerinde birbirine içeriden vidalanır' : ''));
  if (m.tip === 'sal_masa' && !metalMasaMi(m)) ozel.push('Yemek masası: kuşaklar önce ayağın iç katına vidalanır (delikleri föyde), sonra dış kat yapıştırılıp vidalar kapatılır. Tabla kuşaklara köşebentle bağlanır');
  if (m.tip === 'sal_petek') ozel.push(`Petek kapatma: iç net ölçü ${yuv(m.w - 2 * KAPAK_K)} × ${yuv(m.h - KAPAK_K)} mm, derinlik ${yuv(m.d - KAPAK_K - T)} mm; petek, vana ve borunun sığdığını yerinde ölçün. Ön panel sökülür, altı 80 mm ve üstü 60 mm hava için açıktır. Çıtalar kuşaklara arkadan vidalanır; dar çıtada kenar bandı makinesinin en dar ölçüsüne bakın`);
  if (duvarYatakMi(m)) {
    const O = duvarYatakOlcu(m);
    ozel.push(`Duvar yatağı: ${yuv(O.iw - 10)} × ${yuv(O.ih - 10)} mm yatağa göredir, kalınlığı en çok ${yuv(O.kal)} mm. Öne inen kısım yatak hariç yaklaşık ${duvarYatakAgirlik(m)} kg; kaldırma takımını bu ağırlığa ve yatağa göre seçin`);
    ozel.push(`Dönme noktası çizimde yerden ${yuv(O.py)} mm, dolabın önünden ${yuv(m.d - O.pz)} mm içeridedir. Takımın kendi ölçüsü farklıysa kesmeden önce ona uyun; takımın delikleri föyde yoktur, kendi şablonuyla açılır`);
    ozel.push('Ön panel yatak kuşaklarına içeriden köşebentle bağlanır, çıtalar kuşakların üstüne vidalanır; delikleri föyde yoktur. Dolabı yatağı takmadan önce duvar kuşağından taşıyıcı duvara bağlayın: bağlanmayan dolap yatak inerken devrilir. Alçıpan duvarda profile ya da arkaya konan takviyeye vidalayın');
  }
  ozel.push(...bahceNotlari(m), ...gizliNotlari(m), ...karavanNotlari(m));
  if (ps.some(q => q.capraz)) ozel.push('Çapraz şişelik: iki tahta ortalarındaki yarıktan birbirine geçer; biri önden, öbürü arkadan yarıktır, dış hatları CNC dosyasındadır. Uçları düz kesilir ve gözün köşelerine dayanır, vida istemez. Önce tek parça kesip gözde deneyin');
  if (ps.some(q => q.kafes && q.disHat)) ozel.push('Yatay gözlü şişelik: dikmeler önden, raflar arkadan derinliğin yarısına kadar yarıktır; kafes tezgahta geçirilip gövdeye arkalık takılmadan sürülür. Bir göz yaklaşık 10 × 10 cm’dir, şişe çapınızı ölçüp karşılaştırın');
  if (ps.some(q => q.ad === 'Kadeh rayı')) ozel.push('Kadeh askısı: raylar üstteki levhaya alttan vidalanır (vida 16 mm’yi geçmesin); aralığı elinizdeki kadehin ayağına göre verin, delikleri föyde yoktur');
  if (m.tip === 'bar_banko') ozel.push('Bar bankosu: tabla gövdenin üst tablasından alttan vidalanır (delikleri föyde), konuk tarafına taşan kısmı konsollar taşır. Konsol ve ayak borusunun yerini müşteri panelinde dikmelere denk getirin; delikleri föyde yoktur');
  if (m.tip === 'kua_tezgah') ozel.push('Kuaför tezgahı: tablanın arkasında en az iki priz ve kablo geçişi bırakın; fön makinesi ve tıraş makinesi için ayrı hat isteyin');
  if (m.tip === 'kli_ilac') ozel.push('İlaç dolabı: kilit yuvası alınan kilidin şablonuyla açılır, föyde yoktur. Çift kapakta soldaki kapağa içeriden sürgü takın, yoksa kilit tek başına kapatmaz');
  if (kitapMerMi(m)) {
    const O = kitapMerOlcu(m), z = v => String(Math.round(v * 10) / 10).replace('.', ',');
    ozel.push(`Merdiven: yanlar ve basamaklar ikişer kat yapıştırılıp ${2 * T} mm yapılır; en az 18 mm kontrplak ya da masif kullanın, suntalam ve MDF insan yükünü taşımaz. Kenarları yapıştırdıktan sonra bantlayın ya da yuvarlatıp cilalayın`);
    ozel.push(`Merdiven yerle ${z(O.aci)}° açı yapar: yan tahtaların iki ucu ${z(90 - O.aci)}° eğik kesilir, basamaklar yere paralel takılır. Basamak arası ${z(O.s)} mm. Basamağı yanın 10 mm içine gömün ya da her ucundan üç vida ve tutkalla bağlayın; delikleri föyde yoktur`);
    ozel.push(`Rayın ortası yerden ${z(O.ry)} mm; ray ayakları dolabın sabit rafına ve yanlarına gelmeli, pimli rafa bağlanmaz. Merdivenin üst ucu raydan çıkmasın diye takımın emniyet kancasını takın; ray boyunca zemin düz olmalı. Dolapları duvara bağlayın: merdivene çıkan kişi dolabı öne çeker`);
  }
  if (lambriMi(m)) {
    const pr = lambriPrizleri(m, p?.moduller || []);
    if (m.lamTip === 'doseme') ozel.push('Döşeme panoları: ölçü panonun levhasınındır; 25–30 mm sünger yapıştırılır, kumaş ya da deri arkaya çevrilip zımbalanır. Kumaş için her kenardan en az 60 mm pay bırakın. Panolar arka levhaya geçme klipsle takılır: aralarındaki 4 mm kumaşın kalınlığı içindir, kalın kumaşta panoyu küçültün');
    if (m.tip === 'gen_baslik' && m.arkaIsik) ozel.push('Panelin üstünde LED şerit vardır: kabloyu panel takılmadan duvardan çıkarın, trafoyu komodinin ya da yatağın arkasında ulaşılır bir yere koyun');
    ozel.push(`${m.tip === 'gen_baslik' ? 'Yatak başı paneli' : 'Duvar lambrisi'} (${LAMBRI_AD[m.lamTip || '']}): altlık çıtaları terazisinde duvara dübellenir, levha altlığa yapıştırılıp vidalanır${m.lamTip === 'duz' || m.lamTip === 'doseme' ? '' : '. Öndeki parçaları levhaya yerdeyken arkadan vidalayın'}. Duvarın eğriliğini altlığın arkasına takoz koyarak alın; levhaların arası 3 mm boştur`);
    if (!m.lamTip) ozel.push('Lambri çıtaları dar parçadır: kenar bandı makinesinin alabildiği en dar ölçüye bakın; hazır kaplı çıta da kullanılabilir');
    if (pr.length) ozel.push(`Lambriye denk gelen priz ve anahtarlar (ortası, karşıdan bakınca lambrinin sol alt köşesinden): ${pr.map(o => `${o.ad.toLocaleLowerCase('tr')} ${o.x} × ${o.y}`).join(', ')} mm. Deliği yerinde ölçüp açın, föyde yoktur`);
  }
  if (/^sal_(balkon|balkonalt|temizlik)$/.test(m.tip)) ozel.push('Balkon dolabı: açık balkonda neme dayanıklı levha seçin, kesilen bütün kenarları bantlayın ya da yalıtın; duvarla arasında hava payı bırakın');
  if (m.tip === 'duk_gondol') ozel.push('Orta reyon: sırt paneli iki yandan ve üst tabladan vidalanır; yanların ve üst tablanın iki uzun kenarı da bantlı' + (m.h > 2 * m.d ? '. Boyu derinliğinin iki katını geçiyor: yere sabitleyin' : ''));
  if (m.tip === 'gen_lkose') ozel.push('L masa: iki tabla köşede tezgah birleştirme cıvatasıyla bağlanır, cıvata yuvası elde açılır; birleşim plakası kayıtlara alttan vidalanır, köşede metal ayak durur');
  if (ps.some(q => q.ad === 'Ayna levhası')) ozel.push('Ayna levhası üst tablanın altından vidalanır ve üstten duvara bağlanır; ayna levhaya yapıştırılır');
  if (m.tip === 'gen_masa') {
    const bos = m.w - masaKesonlari(m).reduce((t, k) => t + k[1], 0);
    if (bos > 1250) ozel.push(`Tablanın altı ${Math.round(bos)} mm boş: 18 mm tabla ortada sarkabilir, ortaya dikme ya da ikinci keson koyun`);
  }
  if (ps.some(q => q.bolmeli)) ozel.push('Çekmece içi bölmeler: takım çekmecenin dışında vidalanıp tutkallanır (delikleri işleme föyünde), içine gevşek oturur. Kasanın gerçek iç ölçüsünü ölçüp boyuna göre alıştırın; altına keçe ya da kaymaz örtü serin');
  if (m.tip === 'cam_makine') { const O = camMakineOlcu(m); ozel.push(`Makine dolabı: ${O.n} makine gözü, her biri net ${yuv(O.goz)} mm; makinelerin ölçüsünü ve arkadaki su, gider payını yerinde doğrulayın. Yan uçtaki ${yuv(O.L)} mm tezgah yaprak menteşeyle tablaya, katlanır konsolla yan panele bağlanır; bunların delikleri takımın şablonuyla açılır, föyde yoktur. Kanat yük taşıyacağı için konsolların kapasitesine bakın`); }
  if (m.tip === 'cam_utu') { const U = utuOlcu(m); ozel.push(`Ütü dolabı: ütü tablası ${yuv(U.en)} × ${yuv(U.L)} mm, yerden ${yuv(U.kot)} mm’de öne açılır; uç köşeleri yuvarlatılır, üstüne keçe ve kumaş gerilir. Menteşe ve destek kolunun delikleri takımın şablonuyla açılır. Dolabı duvara bağlayın; ütüyü sıcakken kapalı dolaba koymayın`); }
  if (m.tip === 'gen_besik') { const B = besikOlcu(m); ozel.push(`Beşik: çubuk araları ${yuv(B.ara * 10) / 10} mm, yatağın altından üst kenara ${yuv(B.kenar)} mm. Çubuklar kuşaklara içeriden vidalanır, vida başları tapayla kapatılır; kuşaklar başlıklara M6 cıvata ve silindir somunla bağlanır (delikleri işleme föyünde). Bütün kenar ve köşeleri yuvarlatın; yatağın kalınlığı 120 mm’yi geçmesin, yanlarında 30 mm’den geniş boşluk kalmasın. Satışa sunulacaksa TS EN 716 deneyi ayrıca gerekir`); }
  if (m.tip === 'gen_altdeg') ozel.push('Alt değiştirme üstlü şifonyer: kenarlar tablaya alttan, tabla gövdeye içeriden vidalanır (delikleri işleme föyünde). Devrilmemesi için arkasından duvara bağlayın; kenarların ön köşelerini yuvarlatın');
  if (m.tip === 'gen_oyuncak') ozel.push('Oyuncak dolabı: çocuk tırmanabilir, arkasından duvara bağlayın; çekmecelerde yavaş kapanan ray kullanın');
  if (m.tip === 'gen_yeryatak') ozel.push('Yer yatağı: yanlar ve korkuluklar uç levhalarına M6 cıvata ve silindir somunla bağlanır, korkuluk dikmeleri yana içeriden vidalanır (delikleri işleme föyünde). Yatağın altı hava alsın diye tablaya birkaç Ø30 delik açın; açıkta kalan köşeleri yuvarlatın');
  else if (m.tip === 'gen_yuksek') ozel.push('Yüksek yatak: yatağı taşıyan levhalar M6 cıvata ve silindir somunla bağlanır; altındaki masa, dolap ve basamak kutuları levhalara içeriden vidalanır (delikleri işleme föyünde). Duvara da sabitleyin. Yatağın kalınlığı 180 mm’yi geçmesin; merdivenin açık yanına tutamak takın. Çocuk için yapılıyorsa TS EN 747 ölçülerini ayrıca kontrol edin');
  else if (m.tip === 'gen_ranza') ozel.push('Ranza: kuşak ve korkuluklar baş levhalarına M6 cıvata ve silindir somunla bağlanır (delikleri işleme föyünde), duvara da sabitlenir. Üst yatağın kalınlığı 180 mm’yi geçmesin; çocuk için yapılıyorsa TS EN 747 ölçülerini ayrıca kontrol edin');
  else if (cekmeceliBazaMi(m)) ozel.push('Çekmeceli baza: alttaki dolap başlığa ve ayak ucuna içeriden vidalanır (delikleri işleme föyünde)' + (bazaYanlari(m).length === 1 ? '; çekmecesiz yan köşe bağlantı demiriyle bağlanır' : '') + '. Yatağın ölçüsünü kesmeden önce doğrulayın');
  else if (yatakMi(m)) ozel.push('Baza: yanlar, başlık ve ayak ucu köşe bağlantı demiriyle birleşir, delikleri föyde yoktur. Kaldırma mekanizmasının yerini alacağınız takımın şablonuna göre işaretleyin; yatağın ölçüsünü kesmeden önce doğrulayın');
  if (/^(tv_(boy|vitrin|kitap)|gen_boy|duk_(raf|giyim|teshir|dosya)|sal_(balkon|temizlik))$/.test(m.tip)) ozel.push('Devrilmeye karşı üstten duvara bağlanır');
  if (ps.some(q => q.mentese === 'alt')) ozel.push('Düşer kapak: menteşe yuvası kapağın alt kenarında (föyde); ' + (BAGLANTI_KURAL ? 'menteşe tabanının yeri altındaki tablada işaretli; makas yan panele üreticinin ölçüsüyle elde takılır' : 'menteşe tabanı alt tablaya, makas yan panele üreticinin ölçüsüyle elde takılır'));
  if (ps.some(q => q.mentese === 'ust' && !q.katli)) ozel.push('Kalkar kapak: mekanizmanın delikleri föyde yoktur, alınan mekanizmanın şablonuyla açılır; mekanizma ayrıca menteşe istiyorsa hırdavata ekleyin');
  if (BAGLANTI_KURAL && ps.some(q => q.mentese === 'alt') && TANIM[m.tip].sinif === 'ust' && p?.ayar?.led && p.ayar.isleme?.ledKanal >= 0.5) ozel.push('Dolabın altındaki LED kanalı menteşe tabanlarının altına gelebilir: tabanı takan vida 10 mm’yi geçmesin');
  if (BAGLANTI_KURAL && ps.some(q => /^(Üst kapama|Oturma) tablası$/.test(q.ad))) ozel.push('Üst kapama ya da oturma tablası alttan vidalanır (delikleri işleme föyünde); vidanın bu tablaya giren ucu 15 mm’yi, 18 mm levhada boyu 30 mm’yi geçmesin');
  if (BAGLANTI_KURAL && m.tip === 'alt_kose' && m.donanim === 'sihirli') ozel.push('Sihirli köşe: kapak mekanizmaya bağlı sayılır, menteşe yuvası ve dikme çizilmez. Bağımsız ya da döner tablalı ürün alındıysa kapak menteşelidir; menteşenin yerini ürünün montaj kılavuzuna göre belirleyin');
  if (BAGLANTI_KURAL && /^(alt|ust)_kose$/.test(m.tip) && ps.some(q => q.ad === 'Raf' && q.sz < 140)) ozel.push('Kör köşenin rafı dikmenin arkasında dar kalıyor: rafı elde sabitleyin ya da kaldırın');
  if (BAGLANTI_KURAL && ps.some(q => q.ad === 'Kör panel' && q.ekDelik)) ozel.push('Kör köşe: ' + (ps.some(q => q.ad === 'Dikme') ? 'kapağın menteşesi içerideki dikmeye takılır, ' : '') + 'kör panel gövdenin ön kenarına vidalanır; vida başları komşu dolabın arkasında kalır');
  if (m.tip === 'alt_tv') ozel.push('Üst tabla yanlara ve dikmelere içeriden köşebentle bağlanır; delikleri föyde yoktur');
  if (AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => o.don === 'somine')) ozel.push('Elektrikli şömine hazır alınır: göz ölçüsünü ve hava payını cihazın montaj kılavuzuyla karşılaştırmadan kesmeyin');
  if (donanimAdi(m)) ozel.push('İç donanım: ' + donanimAdi(m) + ' (hazır alınır, listede yok)');
  { // kapak modeli düz değilse not düşülür: alüminyum çerçeve ayrıca sipariş edilir, lake kapak boyalıdır
    const stil = modulKapakStili(m), st = kapakStili(stil), onVar = out.some(s => s.malzeme === 'Kapak' || s.malzeme === 'Cam');
    if (onVar && aluminyumMu(stil)) ozel.push(`Kapak: ${st.ad}. Alüminyum profil ve cam ayrıca sipariş edilir; listede yalnızca cam ölçüsü var`);
    else if (onVar && boyaliMi(stil)) ozel.push(`Kapak modeli: ${st.ad}. Boyalı (lake) kapak, kenar bandı yok`);
    else if (onVar && st.gorunum !== 'duz') ozel.push(`Kapak modeli: ${st.ad}`);
  }
  for (const s of out) if (Math.max(s.boy, s.en) > LEVHA.boy || Math.min(s.boy, s.en) > LEVHA.en) ozel.push(`${s.ad} ${s.boy} × ${s.en} mm levhadan büyük: ekli yapılır`);
  return { parcalar: out, ozel, yer, kaynak, ps, m };
}

// Çizimde dolu blok olan bazanın kesilecek levhası, yerinde: [x, y, z, sx, sy, sz]. Düz dolapta bloğun ön yüzü boydan boya.
// L köşede yalnız görünen iki ön yüz: ana kolun levhası köşede öbürünün arkasına bir levha kalınlığı girer, ikinci kolunki ona dayanır.
// Kavisli bitişte kavisin arkasındaki blok yandan görünür: levhası yan yüzdedir (kavisin kendisi şablonla kesilir).
function bazaLevhasi(q, ps, m) {
  const { x, y, z, sx, sy, sz } = q;
  if (sx <= 25 || sz <= 25) return [x, y, z, sx, sy, sz];
  const bloklar = ps.filter(o => o.mat === 'baza' && !o.sekil), sag = m.korYon === 'sag';
  if (/_lkose$/.test(m.tip) && bloklar.length === 2) {
    const [a, b] = bloklar, ic = sag ? b.x : b.x + b.sx; // ic: ikinci kolun ön yüzünün yeri
    if (q === b) return [sag ? ic : ic - T, y, z, T, sy, sz];
    return sag ? [x, y, z + sz - T, ic + T - x, sy, T] : [ic - T, y, z + sz - T, x + sx - ic + T, sy, T];
  }
  if (/kavis/.test(m.tip) && z + sz < m.d - 51) return [m.korYon === 'sol' ? x : x + sx - T, y, z, T, sy, sz];
  return [x, y, z + sz - T, sx, sy, T];
}

// Kesim satırındaki her parçanın modüldeki yeri (parça etiketindeki karekod için): adet kadar kutu listesi, [[[x, y, z, sx, sy, sz], …], …].
// Çizimde tek kutu olan çekmece kasası ve dolu blok olan baza, kesilen parçanın yerine ayrılır; tek parça L raf iki kutudur.
function parcaYerleri(q, ps, ad, en, adet, m) {
  const kutu = o => [o.x, o.y, o.z, o.sx, o.sy, o.sz], { x, y, z, sx, sy, sz } = q;
  if (q.lRaf === 'A') return [[kutu(q), kutu(ps.find(o => o.lRaf === 'B' && o.lRafNo === q.lRafNo))]];
  if (q.ad === 'Çekmece kasası') {
    if (ad === 'Çekmece yanı') return [[[x, y, z, T, sy, sz]], [[x + sx - T, y, z, T, sy, sz]]];
    if (ad === 'Çekmece ön–arka') return [[[x + T, y, z + sz - T, sx - 2 * T, en, T]], [[x + T, y, z, sx - 2 * T, en, T]]]; // CAM adlarının sırası: ön, arka
    if (ad === 'Çekmece arkası') return [[[x + RAY_OLCU[RAY].arkaFark / 2, y, z, sx - RAY_OLCU[RAY].arkaFark, en, T]]];
    return [[[x, y, z, sx, ad === 'Çekmece tabanı' && RAY_OLCU[RAY]?.kutu && YENI_KURAL ? T : ARK, sz]]];
  }
  if (q.mat === 'baza') return [[bazaLevhasi(q, ps, m)]];
  return Array.from({ length: adet }, () => [kutu(q)]);
}
// Modülün tel görünüşü, bir parçası ayrılmış: k = modulKesimi(m, p), i: satır, j: o satırın kaçıncı parçası.
// Dönen: { kirmizi: [kutu] (parçanın kendisi), kutular: [{ k: kutu, on: kapak mı }] (modülün öbür parçaları) }. Kulp, cihaz, aksesuar ve tezgah çizilmez.
export function telKutulari(k, i, j) {
  const q0 = k.kaynak[i], kutular = [];
  for (const q of k.ps) {
    if (q.sus || q.mat === 'tezgah' || !['govde', 'kapak'].includes(q.tur) || !['govde', 'kapak', 'baza', 'cam', 'ayna'].includes(q.mat) || ![q.x, q.y, q.z, q.sx, q.sy, q.sz].every(Number.isFinite)) continue;
    if (q === q0) { // çekmece kasası: okutulan parçanın yanında kasanın öbür parçaları da tek tek görünür
      if (q.ad === 'Çekmece kasası') k.kaynak.forEach((o, a) => { if (o === q0) k.yer[a].forEach((l, b) => { if (a !== i || b !== j) for (const n of l) kutular.push({ k: n, on: false }); }); });
      continue;
    }
    if (q0.lRaf === 'A' && q.lRaf === 'B' && q.lRafNo === q0.lRafNo) continue;
    kutular.push({ k: (q.mat === 'baza' ? bazaLevhasi(q, k.ps, k.m) : [q.x, q.y, q.z, q.sx, q.sy, q.sz]), on: q.tur === 'kapak' });
  }
  return { kirmizi: k.yer[i][j], kutular };
}

// Tek parça L rafın dış ölçüsü: iki kutunun birleşimi. Boy uzun kenardır; bant köşenin iki yanındaki ön kenarların toplamıdır
// (ana kolun önünde ikinci kolun kapatmadığı kısım ve ikinci kolun ön kenarı).
export function lRafOlcu(a, b) {
  const ex = Math.max(a.x + a.sx, b.x + b.sx) - Math.min(a.x, b.x), ez = Math.max(a.z + a.sz, b.z + b.sz) - Math.min(a.z, b.z);
  return { boy: yuv(Math.max(ex, ez)), en: yuv(Math.min(ex, ez)), bant: yuv(a.sx - b.sx + b.sz) };
}

// Aynı parçaları birleştirir: malzeme, tür, renk, kalınlık, ad ve ölçüsü aynı olanlar tek satır olur
function birlestir(liste) {
  const m = new Map();
  for (const s of liste) {
    const a = [s.malzeme, s.tur || '', s.renk, s.kalinlik, s.ad, s.boy, s.en, s.kb ?? '', s.yb ?? '', ...(s.kn ? [s.kn] : [])].join('|');
    const k = m.get(a);
    if (k) { k.adet += s.adet; k.bant += s.bant * s.adet; if (s.no && !k.moduller.includes(s.no)) k.moduller.push(s.no); }
    else m.set(a, { ...s, bant: s.bant * s.adet, moduller: s.no ? [s.no] : [] });
  }
  const sira = ['Gövde', 'Kapak', 'Arkalık', 'Baza', 'Cam', 'Tezgah'];
  return [...m.values()].sort((a, b) => sira.indexOf(a.malzeme) - sira.indexOf(b.malzeme) || String(a.tur || '').localeCompare(b.tur || '') || String(a.renk).localeCompare(b.renk) || b.kalinlik - a.kalinlik || b.boy - a.boy || b.en - a.en || a.ad.localeCompare(b.ad, 'tr'));
}
export function ozetle(satirlar) {
  const m = new Map();
  for (const s of satirlar) {
    const a = [s.malzeme, s.tur || '', s.renk, s.kalinlik].join('|');
    const k = m.get(a) || m.set(a, { malzeme: s.malzeme, tur: s.tur || '', renk: s.renk, kalinlik: s.kalinlik, adet: 0, alan: 0, bant: 0 }).get(a);
    k.adet += s.adet; k.alan += s.boy * s.en * s.adet / 1e6; k.bant += s.bant / 1000;
  }
  return [...m.values()].map(k => ({ ...k, alan: Math.round(k.alan * 100) / 100, bant: Math.round(k.bant * 10) / 10,
    levha: ['Cam', 'Tezgah'].includes(k.malzeme) ? null : Math.ceil(k.alan / (LEVHA.boy * LEVHA.en / 1e6 * (1 - LEVHA.fire))) }));
}

// Tek odanın (tek oda görünümündeki projenin) kesim listesi
export function kesimListesi(p) {
  projeAyarla(p.ayar);
  const { no, sirali } = modulNumaralari(p), ham = [], ozel = [];
  for (const m of sirali) {
    const k = modulKesimi(m, p);
    for (const s of k.parcalar) ham.push({ ...s, no: no[m.id] });
    for (const o of k.ozel) ozel.push({ no: no[m.id], modul: TANIM[m.tip].ad, not: o });
  }
  if (p.kapakListe?.satir?.length) { // ölçü listesinden gelen kapaklar (kapaklistesi.js): dolaba bağlı değildir
    const L = kapakListesi(p), U = uretimAyari(p), ct = camTuru(camAyari(p.ayar).tur)[1];
    for (const x of listeParcalari(p, islemeKurali(p))) {
      ham.push({ malzeme: 'Kapak', renk: L.renk, kalinlik: L.kalinlik, ad: x.P.ad, boy: x.P.boy, en: x.P.en, adet: x.s.adet, bant: BANTSIZ_KAPAK.has(U.kapak) ? 0 : 2 * (x.P.boy + x.P.en), liste: x.no, model: kapakStili(L.model).ad, islem0: islemOzeti(x.P) });
      if (x.cam) ham.push({ malzeme: 'Cam', renk: '', kalinlik: x.cam.k, ad: `${x.P.ad} camı (yuvalı) · ${ct}`, boy: yuv(x.cam.boy), en: yuv(x.cam.en), adet: x.s.adet, bant: 0 });
      if (x.s.boy2) ozel.push({ no: '—', modul: 'Kapak listesi', not: `${x.P.ad}: üstü eğik, solda ${x.s.boy}, sağda ${x.s.boy2} mm (önden bakışta)${x.cam?.not ? '; camı ' + x.cam.not : ''}. Listede dış ölçüsüyle yazar` });
    }
  }
  if (p.serbest?.satir?.length) ham.push(...serbestKesim(p)); // serbest parçalar (serbest.js): dolaba bağlı değildir
  for (const { m, no: kn } of kapiListesi(p, [...DUVAR_LISTE, 'ada'])) if (kn) for (const s of kapiKesimi(m)) ham.push({ malzeme: 'Kapak', tur: s.tur, renk: parcaRengi({ mat: s.mat }, m, p.renk || {}), kalinlik: s.kalinlik, ad: `${kn} ${s.ad}`, boy: s.boy, en: s.en, adet: s.adet, bant: s.bant, kapi: kn, ...(s.bant ? { kn: s.kn } : {}) }); // iç kapı (ickapi.js): atölyede yapılanlar
  const r = p.renk || {}, kapakBantsiz = BANTSIZ_KAPAK.has(uretimAyari(p).kapak); // projenin kapak türü bantsızsa taç ve ada panelleri de bantsızdır
  for (const b of bazaKosulari(p)) { // tek parça baza: bitişik dolaplar boyunca, levha boyundan uzunu bölünür; üst kenarı bantlı
    let kalan = b.boy;
    while (kalan > 0) { const L = Math.min(kalan, TAC_EN_UZUN); ham.push({ malzeme: 'Baza', renk: r.baza || '', kalinlik: yuv(T), ad: 'Baza', boy: L, en: b.h, adet: 1, bant: L }); kalan -= L; }
  }
  for (const t of tezgahlar(p)) {
    const a = t.x1 - t.x0, b = t.z1 - t.z0;
    ham.push({ malzeme: 'Tezgah', renk: r.tezgah || '', kalinlik: TEZGAH_K, ad: 'Tezgah', boy: yuv(Math.max(a, b)), en: yuv(Math.min(a, b)), adet: 1, bant: 0 });
  }
  for (const e of tezgahSupurgelikleri(p)) {
    const o = [e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0].sort((a, b) => a - b);
    ham.push({ malzeme: 'Tezgah', renk: r.tezgah || '', kalinlik: yuv(o[0]), ad: 'Tezgah süpürgeliği', boy: yuv(o[2]), en: yuv(o[1]), adet: 1, bant: 0 });
  }
  for (const e of adaEkleri(p)) {
    const o = [e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0].sort((a, b) => a - b);
    if (e.tur === 'bar') ham.push({ malzeme: 'Tezgah', renk: r.tezgah || '', kalinlik: yuv(o[0]), ad: 'Bar tablası', boy: yuv(o[2]), en: yuv(o[1]), adet: 1, bant: 0 });
    else ham.push({ malzeme: 'Kapak', renk: r.kapak || '', kalinlik: yuv(o[0]), ad: e.y0 > 0 ? 'Bar dikme paneli' : 'Ada bitiş paneli', boy: yuv(o[2]), en: yuv(o[1]), adet: 1, bant: kapakBantsiz ? 0 : 2 * yuv(o[2] + o[1]) });
  }
  { // Taç: düz MDF taç kapak levhasından, ön + alt iki parça kesilir (koşular ve açıkta kalan uçlardaki yan dönüşler); hazır (lake) taç listede yoktur, metresi not düşülür
    const tc = taclar(p);
    for (const t of tacParcalari(tc)) {
      const boyali = boyaliMi(modulKapakStili(t.ilk)) || kapakBantsiz;
      ham.push({ malzeme: 'Kapak', renk: t.renk || '', kalinlik: yuv(KAPAK_K), ad: t.ad, boy: t.boy, en: t.en, adet: 1, bant: boyali || t.alt ? 0 : 2 * (t.boy + t.en) }); // alt parça dolabın üstüne yatar: bantsız yazılır
    }
    const m = String(tc.metre).replace('.', ',');
    if (tc.ayar.hazir && tc.metre > 0) ozel.push({ no: '—', modul: 'Taç', not: `${tc.ayar.ad} (${tc.ayar.yuk} mm): ${m} m hazır alınır, listede yok. Fire ve köşe birleşimi payını ekleyin` });
    else if (tc.metre > 0) ozel.push({ no: '—', modul: 'Taç', not: `Düz MDF taç ${m} m (ön parça ${tc.ayar.yuk} mm + alt parça ${TAC_ALT_EN} mm): boylar görünen net boydur, köşe birleşimi (gönye) ve alıştırma payını ekleyin${tc.kosular.some(k => k.boy > TAC_EN_UZUN) ? `; ${TAC_EN_UZUN} mm'den uzun koşu ekli yapılır, parçaları ayrı yazıldı` : ''}` });
  }
  { const U = uretimAyari(p); for (const s of ham) if (s.tur == null) s.tur = s.malzeme === 'Gövde' ? U.govde : s.malzeme === 'Kapak' ? U.kapak : ''; } // dolaba bağlı olmayan parçalar (taç, ada paneli) projenin türündedir
  const satirlar = birlestir(ham);
  // her satırın işleme özeti (delik, yuva, kertme): aynı parça farklı dolaplarda farklı işleniyorsa hepsi yazılır
  const islem = new Map();
  const kural = islemeKurali(p);
  for (const m of sirali) for (const P of modulIslemleri(m, kural)) {
    const oz = islemOzeti(P);
    if (!oz) continue;
    const a = [P.malzeme, P.ad, P.boy, P.en, P.kalinlik].join('|'), k = islem.get(a) || islem.set(a, new Set()).get(a);
    k.add(oz);
  }
  for (const s of satirlar) if (s.islem0) { s.islem = s.islem0; delete s.islem0; } else s.islem = [...(islem.get([s.malzeme, s.ad, s.boy, s.en, s.kalinlik].join('|')) || [])].join(' / ');
  return { satirlar, ozel, ozet: ozetle(satirlar), modul: sirali.length };
}

export const BANT_YAZI = s => !s.bant ? '—' : s.kn ? kenarYazi(s.kn) : s.malzeme === 'Kapak' ? (s.kb >= 0 ? '3 kenar' : '4 kenar') : s.yb === 1 ? '2 boy kenarı' : s.yb ? '2 kenar (ön ve açık yan)' : s.ad === 'L raf' ? '2 iç kenar (ön)' : s.malzeme === 'Baza' || /^(Çekmece|İç çekmece)/.test(s.ad) ? '1 boy kenarı (üst)' : '1 boy kenarı (ön)';
// Parçanın küçük şeması: bantlanacak kenarlar kalın ve renkli (kapakta dört kenar, gövde parçasında öne bakan boy kenarı)
export function bantSema(s) {
  if (!s.bant) return '';
  const W = 34, H = 20, o = Math.max(0.3, Math.min(1, s.en / Math.max(1, s.boy))), w = W - 4, h = Math.max(5, Math.round((H - 4) * o)), x = 2, y = (H - h) / 2;
  const kenar = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#1f7ae0" stroke-width="2.6" stroke-linecap="round"/>`;
  const dort = s.malzeme === 'Kapak';
  if (s.kn) return `<svg class="bantSema" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#9aa3ad" stroke-width="1"/>${[[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]].filter((_, i) => s.kn[i] === '1').map(k => kenar(...k)).join('')}</svg>`; // serbest parça
  if (s.kb >= 0) // kendinden kulplu kapak: tutamak açılan kenar dışında üç kenar
    return `<svg class="bantSema" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#9aa3ad" stroke-width="1"/>${[[x, y, x + w, y], [x, y + h, x + w, y + h], [x, y, x, y + h], [x + w, y, x + w, y + h]].filter((_, i) => i !== s.kb).map(k => kenar(...k)).join('')}</svg>`;
  if (s.ad === 'L raf') { // L biçim: bantlanan iki iç kenar
    const a = 8, b = H - 4;
    return `<svg class="bantSema" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><path d="M2 2 H${W - 2} V${2 + a} H${2 + a + 6} V${b + 2} H2 Z" fill="#fff" stroke="#9aa3ad" stroke-width="1"/>${kenar(2 + a + 6, 2 + a, W - 2, 2 + a)}${kenar(2 + a + 6, 2 + a, 2 + a + 6, b + 2)}</svg>`;
  }
  return `<svg class="bantSema" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="#9aa3ad" stroke-width="1"/>${kenar(x, y + h, x + w, y + h)}${s.yb === 1 ? kenar(x, y, x + w, y) : s.yb ? kenar(s.yb === 2 ? x : x + w, y, s.yb === 2 ? x : x + w, y + h) : ''}${dort ? kenar(x, y, x + w, y) + kenar(x, y, x, y + h) + kenar(x + w, y, x + w, y + h) : ''}</svg>`;
}
const renkKutu = r => r ? `<i class="renkKutu" style="background:${kac(r)}"></i>` : '';

// Yazdırılabilir sayfalar: her oda için kesim listesi ve özet; birden çok oda varsa sonda toplam
export function kesimSayfa(p) {
  const tarih = new Date().toLocaleDateString('tr-TR'), odalar = odaGorunumleri(p), U = uretimAyari(p);
  const malzemeAdi = s => s.malzeme + (ozelTur(s, U) ? ' · ' + kac(s.tur) : ''); // projenin türünden farklı malzeme adıyla yazılır
  const baslik = (alt, oda) => `<header><h1>${kac(p.ad)}</h1><span>${oda ? kac(oda) + ' — ' : ''}${alt}</span><span>${tarih}</span></header>`;
  // levha sayısı kesim planından gelir (bütün odalar birlikte planlanır); birden çok odada oda özetinde alandan tahmin yazar
  const plan = new Map(kesimPlani(p).gruplar.map(g => [g.anahtar, g]));
  const ozetTablo = (oz, hep = odalar.length === 1) => `<table class="kesimOzet"><thead><tr><th>Malzeme</th><th>Kalınlık</th><th>Parça</th><th>Alan (m²)</th><th>${hep ? 'Levha · fire' : 'Tahmini levha'}</th><th>Kenar bandı (m)</th></tr></thead><tbody>`
    + oz.map(k => `<tr><td>${renkKutu(k.renk)}${malzemeAdi(k)}</td><td>${k.kalinlik}</td><td>${k.adet}</td><td>${k.alan.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td><td>${k.levha == null ? '—' : hep && plan.get(levhaAnahtari(k)) ? `${plan.get(levhaAnahtari(k)).levhalar.length} · %${plan.get(levhaAnahtari(k)).fire}` : k.levha}</td><td>${k.bant ? k.bant.toLocaleString('tr-TR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) : '—'}</td></tr>`).join('') + `</tbody></table>`;
  let h = '', hepsi = [];
  for (const g of odalar) {
    const k = kesimListesi(g.proje);
    if (!k.satirlar.length) continue;
    hepsi = hepsi.concat(k.satirlar);
    h += `<section class="sayfa">${baslik('Kesim listesi', g.ad)}
      <table class="kesim"><thead><tr><th>Malzeme</th><th>Parça</th><th>Boy</th><th>En</th><th>Kalınlık</th><th>Adet</th><th>Kenar bandı</th><th>İşleme</th><th>Modül no</th></tr></thead><tbody>`
      + k.satirlar.map(s => `<tr><td>${renkKutu(s.renk)}${malzemeAdi(s)}</td><td>${kac(s.ad)}</td><td>${s.boy}</td><td>${s.en}</td><td>${s.kalinlik}</td><td>${s.adet}</td><td>${bantSema(s)}${BANT_YAZI(s)}</td><td class="islemHucre">${kac(s.islem || '—')}</td><td>${s.moduller.join(', ')}</td></tr>`).join('')
      + `</tbody></table>
      <p class="aciklama">Ölçüler mm, bitmiş (bantlı) ölçüdür. Boy: dik parçada yükseklik; tabla ve rafta dolabın önüne bakan kenar (bant bu kenardadır, en ise derinliktir); öbür yatay parçalarda uzun kenar. Modül no teknik çizimdeki numaradır. ${k.modul} modül, ${k.satirlar.reduce((t, s) => t + s.adet, 0)} parça.</p></section>
      <section class="sayfa">${baslik('Kesim özeti', g.ad)}${ozetTablo(k.ozet)}
      ${k.ozel.length ? `<h2 class="araBaslik">Elle bakılacaklar</h2><table><thead><tr><th>Modül no</th><th>Modül</th><th>Not</th></tr></thead><tbody>${k.ozel.map(o => `<tr><td>${o.no}</td><td>${kac(o.modul)}</td><td>${kac(o.not)}</td></tr>`).join('')}</tbody></table>` : ''}
      ${VARSAYIM}</section>`;
  }
  if (!h) return `<section class="sayfa">${baslik('Kesim listesi')}<p class="aciklama">Bu projede kesilecek dolap yok.</p></section>`;
  if (odalar.length > 1) h += `<section class="sayfa">${baslik('Kesim özeti — bütün odalar')}${ozetTablo(ozetle(hepsi), true)}${VARSAYIM}</section>`;
  return h;
}
const VARSAYIM = `<p class="aciklama"><b>Hesap varsayımları.</b> Levha kalınlıkları ve baza yüksekliği atölye standartlarından alınır. Levha sayısı ve fire kesim planından gelir (fire: saklanacak artık ayrıldıktan sonra talaşa ve kırpıntıya giden pay). “Tahmini levha” yazan oda özetinde sayı ${LEVHA.boy} × ${LEVHA.en} mm levha ve %${LEVHA.fire * 100} fire payıyla alandan hesaplanır.
  Kenar bandı: kapak, çekmece önü ve bitiş panellerinde dört kenar; gövde parçalarında öne bakan kenar (listede “boy” yazan kenar). Çekmece kasaları gövde levhasından hesaplanır; hazır çekmece sistemi kullanıyorsanız bu satırları çıkarın.
  Arkalık ölçüsü “Atölye standartları”ndaki bağlantıya göredir: kanallıda kanalın dibine kadar girecek ölçüde, çakmada gövdenin dış ölçüsünde.
  Baza duvara dayalı bitişik dolaplarda tek parça yazılır (2780 mm'den uzunu bölünür) ve üst kenarı bantlıdır; L köşe, kavisli ve ada dolaplarında, ayrıca 22 Kasım 2026'dan önceki projelerde modül başına ayrı yazılır. L köşede iki parçadır: görünen iki ön yüz; biri köşede öbürünün arkasına bir levha kalınlığı girer. Taç bitişik dolapların üstünde tek parça yazılır; açıkta kalan uçlara yan dönüş parçası eklenir. Düz MDF taç kapak levhasındandır ve iki parçadır: dört kenarı bantlı ön parça ve dolabın üstüne yatan, bantsız yazılan ${TAC_ALT_EN} mm'lik alt parça; lake taç hazır alınır.
  Menteşe, ray, kulp ve cihazlar bu listede yoktur.</p>`;

// Kesim programlarına ve Excel'e aktarmak için (noktalı virgülle ayrılmış, bütün odalar)
export function kesimCsv(p) {
  const s = ['Oda;Malzeme;Renk;Kalınlık;Parça;Boy;En;Adet;Kenar bandı;Modül no;İşleme'];
  for (const g of odaGorunumleri(p))
    for (const k of kesimListesi(g.proje).satirlar)
      s.push([g.ad || '', k.malzeme, k.renk || '', k.kalinlik, k.ad, k.boy, k.en, k.adet, BANT_YAZI(k), k.moduller.join(' '), k.islem || ''].map(v => /[;"\n]/.test(String(v)) ? `"${String(v).replace(/"/g, '""')}"` : v).join(';'));
  return '﻿' + s.join('\r\n') + '\r\n';
}
