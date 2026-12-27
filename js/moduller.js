// Modül kataloğu ve parametrik parça üretimi. Tüm ölçüler milimetredir.
// Yerel eksen: x = genişlik, y = yükseklik, z = derinlik (arka 0, ön +z).
// Her modül gerçek panellerden (yan, tabla, raf, kapak...) kurulur; ileride
// kesim listesi doğrudan bu parçalardan çıkarılabilir.

import { kapakDeseni } from './ozelkapak.js';
import { oymaKoy } from './oyma.js';
import { kapiYapMi, kapiOlcu, pervazTasma, KASA_K, PAY_GOR, KANAT_ARA, ALT_ARA } from './ickapi.js';
import { KAPAK_MODELLERI, ozelKapaklariKur, kapakParcalari, kapakStili, camliMi, aluminyumMu, kulpsuzMu, camAyari, camTuru, camOpak } from './kapaklar.js';
import { kulpParcaliMi, kulpParcalari, kulpBilgisi } from './kulplar.js';
import { yerBul, kulpKonumu, noktasalMi } from './kulpyer.js';
import { golaAyari, golaRengi, golaSecimi, golaAralari, golaKertme, GOLA_DIKEY, GOLA_YAN_PAY, KAPAK_SARKMA, SARKIK_OLUR, kendinAyari, kendindenMi, kendinKenari, kendinYeri, kendinKaydi, kendinAlani } from './kulpsuz.js';
import { aksesuarModeli, aksesuarParcalari } from './aksesuarmodel.js';
import { aksListesi, aksSecenek, aksCekmeli, aksDiz, aksParcalari, aksSigar, aksSira, aksEnUygun, aksYeni, aksOlcu, donKarsiligi, modulAksesuarlari, aksBaglanti } from './dolapaksesuar.js';
import { aksesuarGrubu } from './aksesuarlar.js';
import { cihazCizer, CIHAZ_RENK } from './cihazlar.js';
import { caprazOlcu, kafesOlcu, gecmeHat, GECME_PAY } from './sarap.js';
import { gizliOlcu, GIZLI_PAY } from './gizlikapi.js';

// Atölye standartları. Projeye göre değişebilir: standartAyarla() ile güncellenir ve bu dosyayı
// içe aktaran her yer yeni değeri görür (canlı bağlama). Varsayılanlar STANDART_VARSAYILAN'da.
// Arkalık bağlantısı: arkalikKanal 1 ise arkalık yanların ve tablaların kanalına girer (atölyenin CAM kütüphanesindeki düzen:
// kanal arka kenardan 11,5 mm içeride, 8 mm derin; genişlik arkalık kalınlığı + 0,5 mm), 0 ise gövdenin arkasına çakılır.
// Başlangıç ölçüleri atölyenin kendi standardıdır (2026-11-22; kaynak: "benim projem" içindeki atolye-standartlari.json, kullanıcı onaylı):
// baza 150, alt dolap gövdesi 720 yüksek ve 580 derin, tezgah 30 kalın ve 630 geniş (580 + 50 taşma), üst dolap 720 yüksek ve 330 derin (gövde),
// dolap bitişi (genel yükseklik) 2220, taç 80 (taç dahil mutfak bitişi 2300). altGovde, altDerin, ustYuk ve ustDerin yalnızca yeni eklenen dolabın ölçüsünü belirler (yeniModul).
export const STANDART_VARSAYILAN = { govde: 18, arkalik: 8, kapak: 18, baza: 150, altGovde: 720, altDerin: 580, tezgah: 30, tezgahTasma: 50, bosluk: 1.5,
  ustKot: 1500, ustYuk: 720, ustDerin: 330, ustHat: 2220, tac: 80, arkalikKanal: 1, kanalArka: 11.5, kanalDerin: 8 };
// 2026-11-22'den önceki başlangıç ölçüleri. Ölçü sürümü taşımayan (o günden önce kaydedilmiş) projede std içinde bulunmayan alanlar buradan
// okunur; böylece eski projelerin parça ölçüleri değişmez ve onlara eklenen dolap eski ölçüsünde gelir. O projelerde alt dolabın bazalı
// yüksekliği sabit 860 mm idi: baza değiştirilmişse gövde 860 − baza olur.
export const STANDART_ONCEKI = { ...STANDART_VARSAYILAN, baza: 100, altGovde: 760, altDerin: 560, tezgah: 40, tezgahTasma: 40, bosluk: 2, ustYuk: 700, ustDerin: 320, ustHat: 2200, tac: 50 };
const ONCEKI_ALT_YUK = 860;
export const OLCU_SURUM = 8; // yeni projenin ayar.olcu değeri. 8: ayrıca bağlantı kuralı (2026-12-24). 7: ayrıca TV, lavabo ve kavisli bitiş dolabı kuralı (2026-12-24). 6: ayrıca dik kayıt kuralı (2026-12-24). 5: ayrıca cihaz dolabı kuralı (2026-12-24). 2: yeni ölçü kuralları (2026-11-22). 3: ayrıca köşe gövdesi kuralı (2026-11-23). 4: ayrıca L köşe kuralı (2026-12-12)
const YENI_KURAL_SURUM = 2;   // bu sürümden itibaren std içinde eksik alan başlangıç ölçüsünden okunur ve yeni ölçü kuralları geçerlidir
const KOSE_KURAL_SURUM = 3;   // bu sürümden itibaren L köşe ve kavisli gövdede arkalık kanallıdır, raf hareketli raf ölçüsündedir
const CIHAZ_KURAL_SURUM = 5, KAYIT_KURAL_SURUM = 6, DOLAP_KURAL_SURUM = 7, BAGLANTI_KURAL_SURUM = 8;
// Cihaz dolabı kuralı: bulaşık makinesi gövdesiz (yalnız önü ve bazası), fırının ve mikrodalganın altında raf, ankastre buzdolabına tek boydan niş; cihaz raflarının
// arkası hava için HAVA_PAYI kadar açıktır. Yeni projelerde etkindir; önceki projede “Cihaz yerleri” sayfasındaki düğme açar (ayar.cihazKural).
export let CIHAZ_KURAL = false;
// Dik kayıt kuralı: evye ve ocak dolabında ön ve arka kayıt dik durur; yatık kayıt evye teknesinin ve ocağın altına giriyordu. Yeni projelerde etkindir;
// önceki projede “Cihaz yerleri” sayfasındaki düğme açar (ayar.kayitKural).
export let KAYIT_KURAL = false;
// Dolap kuralı: TV ünitesinin yanı üst tablanın altında biter; gömme lavabolu dolapta kayıtlar dik, üst çekmece teknenin altındadır; kavisli bitişin
// tablaları ve rafı kesim listesinde ve CNC dosyasındadır (kavisLevha). Yeni projelerde etkindir; önceki projede ayar.dolapKural açar.
export let DOLAP_KURAL = false;
// Bağlantı kuralı: kör köşe dolabında kapağın menteşesi için dikme (KOSE_DIKME derinlikte) ve kör panelin vidaları; cihazın altındaki raf ve şapkalık pime
// oturmaz, yandan vidalanır; düşer kapağın menteşe tabanı alt tablada işaretlidir. Yeni projelerde etkindir; önceki projede ayar.baglantiKural açar.
export let BAGLANTI_KURAL = false;
export const KOSE_DIKME = 80;
export const DIK_KAYIT = 80; // kayıdın yüksekliği: üst menteşenin üstünde kalır
export const HAVA_PAYI = 50, BUZ_NIS = 1780, FIRIN_NIS = 600; // ankastre buzdolabı nişi 1772–1788 mm; tezgah altı fırın nişi en az 600 mm
const LKOSE_KURAL_SURUM = 4;  // bu sürümden itibaren L köşe kapakları kendi yan paneline menteşelidir, kulp köşe tarafındadır, raf tek parça L'dir
export const STANDART_SINIR = { // [en az, en çok]
  govde: [12, 25], arkalik: [3, 18], kapak: [16, 25], baza: [60, 200], tezgah: [12, 80], tezgahTasma: [20, 80], bosluk: [1, 5], ustKot: [1200, 1800], ustHat: [1900, 2700],
  altGovde: [400, 1000], altDerin: [300, 800], ustYuk: [300, 1200], ustDerin: [200, 600], tac: [20, 200],
  arkalikKanal: [0, 1], kanalArka: [5, 40], kanalDerin: [3, 12],
};
export let T = 18;        // gövde levha kalınlığı
export let ARK = 8;       // arkalık kalınlığı
export let ARK_KANAL = true;  // arkalık kanala mı girer (false: arkadan çakılır)
export let KANAL_ARKA = 11.5; // kanalın arka kenardan uzaklığı
export let KANAL_DERIN = 8;   // kanal derinliği (arkalığın levhaya girdiği pay)
export let GZ = 0;        // gövdenin çevre parçalarının (yan, alt ve üst tabla) başladığı derinlik: çakmada arkalığın önü, kanallıda 0
export let IC = 20;       // dolabın içinin başladığı derinlik (arkalığın ön yüzü); raf, dikme, kayıt ve çekmece buradan başlar
export let KAPAK_K = 18;  // kapak kalınlığı
export let BAZA = 100;    // baza yüksekliği (buradaki ilk değerler önceki ölçülerdir; proje açılınca projeAyarla ile değişir)
export let ALT_GOVDE = 760;   // yeni alt dolabın gövde yüksekliği (bazasız)
export let ALT_DERIN = 560;   // yeni alt ve boy dolabın gövde derinliği (kapaksız)
export let UST_YUK = 700;     // yeni üst dolabın yüksekliği
export let UST_DERIN = 320;   // yeni üst dolabın gövde derinliği
export let TEZGAH_K = 40; // tezgah kalınlığı
export let TEZGAH_TASMA = 40; // tezgahın gövdeden öne taşması (kapak dahil)
export let UST_KOT = 1500;    // üst dolapların alt kotu (yeni eklenenler için)
export let UST_HAT = 2200;    // genel yükseklik: üst ve boy dolapların üst kenarının hizalandığı kot
export let TAC = 50;          // taç (kornis) yüksekliği: "Kornis" açıkken üst ve boy dolabın üstüne çizilir; mutfak bitişi = genel yükseklik + taç
export let B = 2;                // kapak boşluğu: kapağın her kenarındaki pay
// Yeni ölçü kuralları (2026-11-22, eB Creator'ın örnek CAM listesinden): yalnızca yeni ölçü sürümündeki projelerde etkindir (ayar.olcu >= OLCU_SURUM).
// İki kapak arası 2 × boşluk, hareketli raf iç genişlikten 2 mm dar ve gövdeden 20 mm kısa, üç çekmecede 1/2 + 1/4 + 1/4, çekmece kutusu ray boyunda,
// duvara dayalı dolaplarda baza tek parça (kesim listesi). Eski projeler önceki kurallarla kalır: parça ölçüleri değişmez.
export let YENI_KURAL = false;
// Köşe gövdesi kuralı (2026-11-23): L köşe ve kavisli bitiş dolabında arkalık, düz gövdedeki gibi yanların ve tablaların kanalına girer
// (atölye standardında arkalık kanallıysa) ve raf hareketli raf ölçüsünde kesilir (yanlardan 1 mm dar, önden 20 mm kısa, arkalığa dayalı).
// Yalnızca ayar.olcu >= 3 olan projelerde etkindir; önceki projelerde köşe gövdesi çakma arkalıklı ve tabla ölçüsünde raflı kalır.
export let KOSE_KURAL = false;
// L köşe kuralı (2026-12-12; kullanıcının atölyesine göre): L köşe dolabının iki kapağı ayrı ayrı menteşelidir (her kapak kendi yan paneline,
// köşenin karşısındaki uca), kulp köşe tarafındadır; raf tek parça L biçimli kesilir (CNC dış hattı L, listede ve kesim planında dış ölçü).
// Yalnızca ayar.olcu >= 4 olan projelerde etkindir; önceki projelerde kapaklara menteşe yazılmaz, kulp dış uçtadır, raf iki parçadır.
export let LKOSE_KURAL = false;
// Ray türüne göre çekmece kutusu (yalnızca yeni ölçü kurallarında). Kaynak: atölyenin CAM kütüphanesindeki ray ayarları
// (DEFAULT_HELPERS/CEKMECE BLUM TANDEM …, CEKMECE BLUM TANDEMBOX …/DRAWER_DEFAULT: DRAWER_TOTAL_GAP_WID, DRAWER_PANELS_WID_DIFF, DRAWER_PANELS_HEI_DIFF_BOTTOM);
// teleskopik rayda eB Creator'ın örnek CAM listesindeki ölçü (her yanda 13 mm) korunur: arşivdeki teleskopik kaydı gizli rayın kopyasıdır (toplam 10 mm), teleskopik raya uymaz.
//   bosluk: gövde iç genişliği − kutu genişliği (tabanın eni); alt: ön ve arka parçanın yandan alçaklığı;
//   kutu: metal yanlı hazır kutu çekmece (yan ve ön kesilmez; taban ve arka gövde levhasından); arkaFark: arkanın tabandan darlığı; arkaYuk: hazır arka yükseklikleri
export const RAY_OLCU = {
  teleskopik: { bosluk: 26, alt: 10 },
  tandem: { bosluk: 10, alt: 20 },
  tandembox: { bosluk: 75, alt: 0, kutu: true, arkaFark: 10, arkaYuk: [69, 84, 116, 199] },
};
export let RAY = 'teleskopik'; // projenin ray türü (ayar.uretim.ray); projeAyarla ile etkinleşir

// Kapak modeli (stil): projenin tüm kapak ve çekmece önlerine uygulanır; üst ve boy dolaplara ayrı model seçilebilir,
// modül de kendi modelini seçebilir. Stil listesi kapaklar.js içindedir.
export { KAPAK_MODELLERI };
export let KAPAK_MODEL = 'duz';
let KAPAK_MODEL_UST = '', KAPAK_MODEL_BOY = '', CAM_AYAR = camAyari(null), KULP_YER = null; // KULP_YER: projenin kulp yerleri ({ alt, ust, boy }; kulpyer.js)
export let GOLA = golaAyari(null), KENDIN = kendinAyari(null); // gola profilinin ve kendinden kulpun proje ayarları (kulpsuz.js)

// Projenin ayarlarını (atölye standartları, kapak modelleri, cam ve alüminyum seçimi) etkin kılar.
// Çizim, teknik çizim ve aktarım bunu çağırır.
export function projeAyarla(ayar) {
  ozelKapaklariKur(ayar?.ozelKapaklar);
  KAPAK_MODEL = KAPAK_MODELLERI[ayar?.kapakModel] ? ayar.kapakModel : 'duz';
  KAPAK_MODEL_UST = KAPAK_MODELLERI[ayar?.kapakModelUst] ? ayar.kapakModelUst : '';
  KAPAK_MODEL_BOY = KAPAK_MODELLERI[ayar?.kapakModelBoy] ? ayar.kapakModelBoy : '';
  CAM_AYAR = camAyari(ayar);
  KULP_YER = ayar?.kulpYer || null; GOLA = golaAyari(ayar); KENDIN = kendinAyari(ayar);
  RAY = RAY_OLCU[ayar?.uretim?.ray] ? ayar.uretim.ray : 'teleskopik';
  CIHAZ_KURAL = ayar?.olcu >= CIHAZ_KURAL_SURUM || !!ayar?.cihazKural;
  KAYIT_KURAL = ayar?.olcu >= KAYIT_KURAL_SURUM || !!ayar?.kayitKural;
  DOLAP_KURAL = ayar?.olcu >= DOLAP_KURAL_SURUM || !!ayar?.dolapKural;
  BAGLANTI_KURAL = ayar?.olcu >= BAGLANTI_KURAL_SURUM || !!ayar?.baglantiKural;
  return standartAyarla(ayar?.std, ayar?.olcu);
}
// Modülün kapak stili: modüle özel seçim, yoksa sırasına (üst, boy) özel proje seçimi, yoksa projenin genel modeli
export function modulKapakStili(m) {
  if (KAPAK_MODELLERI[m.kapakModel]) return m.kapakModel;
  const s = TANIM[m.tip]?.sinif;
  return (s === 'ust' && KAPAK_MODEL_UST) || (s === 'boy' && KAPAK_MODEL_BOY) || KAPAK_MODEL;
}

// Verilen standartları (eksik ya da sınır dışı değerlerde varsayılanı) etkin kılar; etkin değerleri döndürür.
// surum: projenin ayar.olcu değeri. 2'den küçükse (eski proje) eksik alanlar önceki ölçülerden okunur; 3'ten küçükse köşe gövdesi önceki kurgudadır.
export function standartAyarla(s = {}, surum = 0) {
  const eski = !(surum >= YENI_KURAL_SURUM);
  YENI_KURAL = !eski; KOSE_KURAL = surum >= KOSE_KURAL_SURUM; LKOSE_KURAL = surum >= LKOSE_KURAL_SURUM;
  const al = ad => {
    const v = Number(s?.[ad]), [a, b] = STANDART_SINIR[ad];
    if (Number.isFinite(v) && v >= a && v <= b) return v;
    if (!eski) return STANDART_VARSAYILAN[ad];
    return ad === 'altGovde' ? ONCEKI_ALT_YUK - BAZA : STANDART_ONCEKI[ad];
  };
  T = al('govde'); ARK = al('arkalik'); KAPAK_K = al('kapak'); BAZA = al('baza');
  ALT_GOVDE = al('altGovde'); ALT_DERIN = al('altDerin'); UST_YUK = al('ustYuk'); UST_DERIN = al('ustDerin');
  ARK_KANAL = al('arkalikKanal') >= 0.5 && ARK < T; KANAL_ARKA = al('kanalArka'); KANAL_DERIN = Math.min(al('kanalDerin'), T - 5);
  GZ = ARK_KANAL ? 0 : ARK; IC = ARK_KANAL ? KANAL_ARKA + ARK + 0.5 : ARK; // kanallıda kanalın ön kenarı
  TEZGAH_K = al('tezgah'); TEZGAH_TASMA = al('tezgahTasma'); B = al('bosluk'); UST_KOT = al('ustKot'); UST_HAT = al('ustHat'); TAC = al('tac');
  return { govde: T, arkalik: ARK, kapak: KAPAK_K, baza: BAZA, altGovde: ALT_GOVDE, altDerin: ALT_DERIN, tezgah: TEZGAH_K, tezgahTasma: TEZGAH_TASMA, bosluk: B,
    ustKot: UST_KOT, ustYuk: UST_YUK, ustDerin: UST_DERIN, ustHat: UST_HAT, tac: TAC,
    arkalikKanal: ARK_KANAL ? 1 : 0, kanalArka: KANAL_ARKA, kanalDerin: KANAL_DERIN };
}
export const BOLMELI = new Set(['alt_kapak', 'ust_kapak', 'ust_tepe', 'ust_cam', 'ust_acik', 'boy_kiler', 'boy_gardirop']);
// Kalkar kapak (yukarı açılan tek kapak) seçilebilen üst dolaplar
export const KALKAR_OLUR = new Set(['ust_kapak', 'ust_tepe', 'ust_buzustu', 'ust_cam']);
// Üst kör köşe dolabının kör bölümü: komşu duvardaki dolabın derinliği + kapak + kulp payı (50 mm); kapağa en az 250 mm kalır
export const ustKorPay = m => Math.max(100, Math.min(m.d + 50, m.w - 250));

// grup: alt | ust | boy | cihaz   —   tezgah: üstüne tezgah gelir mi
// Dolap ölçüleri başlangıç standardıyla (STANDART_VARSAYILAN) yazılıdır; yeni modül projenin etkin standardına çevrilir (standartOlcu).
export const KATALOG = [
  { tip: 'alt_kapak',   ad: 'Alt dolap',            grup: 'Alt dolaplar', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, kapak: 1, raf: 1, tezgah: true },
  { tip: 'alt_cekmece', ad: 'Çekmeceli dolap',      grup: 'Alt dolaplar', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, cekmece: 3, tezgah: true },
  { tip: 'alt_evye',    ad: 'Evye dolabı',          grup: 'Alt dolaplar', sinif: 'alt', w: 800, h: 870, d: 580, y: 0, kapak: 2, raf: 0, tezgah: true },
  { tip: 'alt_ocak',    ad: 'Ocak dolabı',          grup: 'Alt dolaplar', sinif: 'alt', w: 900, h: 870, d: 580, y: 0, cekmece: 2, tezgah: true },
  { tip: 'alt_firin',   ad: 'Ankastre fırın (alt)', grup: 'Alt dolaplar', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, tezgah: true },
  { tip: 'alt_bulasik', ad: 'Bulaşık makinesi',     grup: 'Alt dolaplar', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, tezgah: true },
  { tip: 'alt_kose',    ad: 'Kör köşe dolabı',      grup: 'Alt dolaplar', sinif: 'alt', w: 1050, h: 870, d: 580, y: 0, raf: 1, tezgah: true, korYon: 'sol' },
  { tip: 'alt_lkose',   ad: 'L köşe dolabı',        grup: 'Alt dolaplar', sinif: 'alt', w: 900, h: 870, d: 900, kol: 580, y: 0, raf: 1, korYon: 'sol' },
  { tip: 'alt_kavis',   ad: 'Kavisli bitiş dolabı', grup: 'Alt dolaplar', sinif: 'alt', w: 580, h: 870, d: 580, y: 0, raf: 1, korYon: 'sag' },

  { tip: 'alt_camasir', ad: 'Çamaşır makinesi',     grup: 'Cihazlar', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, tezgah: true },
  // Bahçe ve teras mutfağı. disMekan: baza yerine ayarlı ayak, suya dayanıklı levha; alt dolapların hepsinde açılabilir
  { tip: 'alt_mangal',  ad: 'Mangal dolabı (bahçe)', grup: 'Bahçe ve teras', sinif: 'alt', w: 900, h: 870, d: 580, y: 0, kapak: 2, ara: 'barbeku izgara dis mekan mutfak teras', ek: { disMekan: 1, govdeMalzeme: 'Su kontrplağı', kapakMalzeme: 'PVC levha', mangalTip: 'gaz' } },
  { tip: 'alt_buzalti', ad: 'Buzdolabı bölmesi (tezgah altı)', grup: 'Bahçe ve teras', sinif: 'alt', w: 660, h: 870, d: 580, y: 0, tezgah: true, ara: 'mini buzdolabi sogutucu bahce teras dis mekan', ek: { disMekan: 1, govdeMalzeme: 'Su kontrplağı', kapakMalzeme: 'PVC levha' } },
  { tip: 'alt_sarap',   ad: 'Şarap dolabı',         grup: 'Cihazlar', sinif: 'alt', w: 300, h: 870, d: 580, y: 0, tezgah: true },
  { tip: 'alt_solo',    ad: 'Solo fırın (ocaklı)',  grup: 'Cihazlar', sinif: 'alt', w: 600, h: 850, d: 600, y: 0 },
  { tip: 'boy_camasir', ad: 'Çamaşır + kurutma kulesi', grup: 'Cihazlar', sinif: 'boy', w: 650, h: 2220, d: 600, y: 0 },
  { tip: 'alt_sise',    ad: 'Şişelik',              grup: 'Alt dolaplar', sinif: 'alt', w: 300, h: 870, d: 580, y: 0, raf: 5, tezgah: true, ek: { siseTip: 'cek' }, ara: 'baharatlık çekmeli' },
  // Dolap sırasının ucunda önü ve dış yanı açık raf; korYon: açık yan
  { tip: 'alt_uc',      ad: 'Açık uç rafı (alt)',   grup: 'Alt dolaplar', sinif: 'alt', w: 300, h: 870, d: 580, y: 0, raf: 2, tezgah: true, korYon: 'sag' },
  { tip: 'ust_uc',      ad: 'Açık uç rafı (üst)',   grup: 'Üst dolaplar', sinif: 'ust', w: 300, h: 720, d: 330, y: 1500, raf: 2, korYon: 'sag' },

  { tip: 'ust_kavis',   ad: 'Kavisli üst bitiş',    grup: 'Üst dolaplar', sinif: 'ust', w: 330, h: 720, d: 330, y: 1500, raf: 2, korYon: 'sag' },
  { tip: 'ust_kavis_acik', ad: 'Kavisli açık raf',  grup: 'Üst dolaplar', sinif: 'ust', w: 330, h: 720, d: 330, y: 1500, raf: 2, korYon: 'sag' },
  { tip: 'ust_mikro',   ad: 'Mikrodalga dolabı',    grup: 'Üst dolaplar', sinif: 'ust', w: 600, h: 900, d: 380, y: 1320, kapak: 1 },
  { tip: 'ust_lkose',   ad: 'L köşe üst dolap',    grup: 'Üst dolaplar', sinif: 'ust', w: 650, h: 720, d: 650, kol: 330, y: 1500, raf: 2, korYon: 'sol' },
  { tip: 'ust_kapak',   ad: 'Üst dolap',           grup: 'Üst dolaplar', sinif: 'ust', w: 600, h: 720, d: 330, y: 1500, kapak: 1, raf: 2 },
  // Buzdolabının üstünü kapatır: derin gövde, üst kenarı genel yükseklik hattına hizalanır
  { tip: 'ust_buzustu', ad: 'Buzdolabı üstü dolap', grup: 'Üst dolaplar', sinif: 'ust', w: 700, h: 320, d: 580, y: 1900, kapak: 2, raf: 0 },
  { tip: 'ust_kose',    ad: 'Üst kör köşe dolap',   grup: 'Üst dolaplar', sinif: 'ust', w: 800, h: 720, d: 330, y: 1500, raf: 2, korYon: 'sol', ara: 'köşe kör' },
  { tip: 'ust_tepe',    ad: 'Tepe dolabı',         grup: 'Üst dolaplar', sinif: 'ust', w: 600, h: 500, d: 330, y: 2220, kapak: 1, raf: 0 },
  { tip: 'ust_cam',     ad: 'Camlı üst dolap',     grup: 'Üst dolaplar', sinif: 'ust', w: 800, h: 720, d: 330, y: 1500, kapak: 2, raf: 2 },
  { tip: 'ust_acik',    ad: 'Açık raf',             grup: 'Üst dolaplar', sinif: 'ust', w: 600, h: 720, d: 300, y: 1500, raf: 2 },
  { tip: 'davlumbaz',   ad: 'Davlumbaz',            grup: 'Üst dolaplar', sinif: 'ust', w: 900, h: 720, d: 480, y: 1500 },

  { tip: 'davlumbaz_ada', ad: 'Ada davlumbazı',     grup: 'Üst dolaplar', sinif: 'ust', w: 900, h: 1100, d: 600, y: 1600 },

  // Tezgah üstü yarım boy dolap: tezgahın üstüne oturur, üst kenarı genel yükseklik hattındadır (kot ve yükseklik tezgaha göre ayarlanır: tezgahaOturt)
  { tip: 'ust_tz_kapak', ad: 'Tezgah üstü dolap (kapaklı)', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 600, h: 1320, d: 330, y: 900,
    agac: { satirlar: [{ tur: 'kapak2', raf: 3 }] } },
  { tip: 'ust_tz_cam',  ad: 'Tezgah üstü camlı dolap', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 600, h: 1320, d: 330, y: 900,
    agac: { satirlar: [{ tur: 'cam2', raf: 3 }] } },
  { tip: 'ust_tz_camraf', ad: 'Tezgah üstü camlı, cam raflı', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 600, h: 1320, d: 330, y: 900,
    agac: { camRaf: 1, icLed: 1, satirlar: [{ tur: 'cam2', raf: 3 }] } },
  { tip: 'ust_tz_cekmece', ad: 'Tezgah üstü, altı çekmeceli', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 600, h: 1320, d: 330, y: 900,
    agac: { satirlar: [{ tur: 'cekmece', adet: 2, h: 340 }, { tur: 'kapak2', raf: 2 }] } },
  { tip: 'ust_tz_camcek', ad: 'Tezgah üstü camlı, altı çekmeceli, cam raflı', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 600, h: 1320, d: 330, y: 900,
    agac: { camRaf: 1, icLed: 1, satirlar: [{ tur: 'cekmece', adet: 2, h: 340 }, { tur: 'cam2', raf: 2 }] } },
  { tip: 'ust_tz_surgu', ad: 'Küçük ev aletleri dolabı (sürme kapaklı)', grup: 'Tezgah üstü yarım boy', sinif: 'ust', w: 900, h: 1320, d: 450, y: 900,
    agac: { onYuz: 'surgu2', satirlar: [{ tur: 'acik', h: 520 }, { tur: 'acik', raf: 1 }] } },

  { tip: 'boy_kiler',   ad: 'Boy dolap (kiler)',   grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, kapak: 1, raf: 4 },
  { tip: 'boy_cekkiler', ad: 'Dar çekmeli kiler',  grup: 'Boy dolaplar', sinif: 'boy', w: 300, h: 2220, d: 580, y: 0, ek: { donanim: 'kiler' } },
  { tip: 'boy_kahve',   ad: 'Nişli boy dolap (kahve köşesi)', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, ara: 'kahve makinesi açık göz',
    agac: { icLed: 1, satirlar: [{ tur: 'cekmece', adet: 3, h: 780 }, { tur: 'acik', h: 520 }, { tur: 'kapak2', raf: 2 }] } },
  // Cihazlı boy dolaplar: cihaz da bir bölmedir (don: firin | mikro | kahve); altı ve üstü çekmece, kapak, tepsilik olarak değiştirilir
  { tip: 'boy_firmik',  ad: 'Fırın + mikrodalga dolabı', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, ara: 'ankastre kule',
    agac: { satirlar: [{ tur: 'cekmece', adet: 2, h: 620 }, { tur: 'acik', don: 'firin', h: 595 }, { tur: 'acik', don: 'mikro', h: 390 }, { tur: 'kapak1', raf: 1 }] } },
  { tip: 'boy_firtek',  ad: 'Fırın dolabı',         grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, ara: 'ankastre kule',
    agac: { satirlar: [{ tur: 'cekmece', adet: 2, h: 620 }, { tur: 'acik', don: 'firin', h: 595 }, { tur: 'kapak1', raf: 2 }] } },
  { tip: 'boy_firtepsi', ad: 'Fırın dolabı (tepsilik ve gizli çekmece)', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, ara: 'ankastre kule dikme',
    agac: { satirlar: [{ tur: 'kapak1', onYuz: 'kapak1', h: 720, sutunlar: [{ tur: 'acik', satirlar: [{ tur: 'acik', don: 'tepsi' }, { tur: 'acik', don: 'cekmece', donAdet: 1, h: 190 }] }] }, { tur: 'acik', don: 'firin', h: 595 }, { tur: 'kapak1', raf: 2 }] } },
  { tip: 'boy_mikro',   ad: 'Mikrodalga dolabı (boy)', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, ara: 'ankastre kule',
    agac: { satirlar: [{ tur: 'cekmece', adet: 3, h: 800 }, { tur: 'kapak1', raf: 1, h: 340 }, { tur: 'acik', don: 'mikro', h: 390 }, { tur: 'kapak1', raf: 1 }] } },
  { tip: 'boy_lkose',   ad: 'Köşe boy dolap (L)',   grup: 'Boy dolaplar', sinif: 'boy', w: 900, h: 2220, d: 900, kol: 580, y: 0, raf: 4, korYon: 'sol' },
  { tip: 'boy_firin',   ad: 'Fırın + mikrodalga kulesi', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0, gizli: true },
  { tip: 'buzdolabi',   ad: 'Buzdolabı',            grup: 'Boy dolaplar', sinif: 'boy', w: 700, h: 1900, d: 640, y: 0 },
  { tip: 'boy_egik',    ad: 'Üstü eğik dolap (merdiven altı)', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 1700, d: 580, y: 0, kapak: 1, raf: 2, korYon: 'sol', ara: 'merdiven altı çatı katı eğimli eğik', ek: { alcak: 1200 } },
  { tip: 'boy_cepkahve', ad: 'Kahve köşesi (kapağı içeri giren)', grup: 'Boy dolaplar', sinif: 'boy', w: 1240, h: 2220, d: 650, y: 0, ara: 'gizli kaybolan yana kayan cep kapak pocket', ek: { kulp: 'yok' },
    agac: { onYuz: 'cep2', satirlar: [{ tur: 'acik', h: 780, sutunlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3 }, { tur: 'acik', raf: 1 }] }, { tur: 'acik', h: 620 }, { tur: 'acik', sutunlar: [{ tur: 'acik', raf: 1 }, { tur: 'acik', raf: 1 }] }] } },
  { tip: 'boy_cepmutfak', ad: 'Gizli mutfak dolabı (kapağı içeri giren)', grup: 'Boy dolaplar', sinif: 'boy', w: 1360, h: 2220, d: 710, y: 0, ara: 'gizli kaybolan yana kayan cep kapak pocket kahvalti', ek: { kulp: 'yok' },
    agac: { onYuz: 'cep2', satirlar: [{ tur: 'acik', h: 780, sutunlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3 }, { tur: 'acik', raf: 1 }] }, { tur: 'acik', h: 560 }, { tur: 'acik', h: 400, sutunlar: [{ tur: 'acik', don: 'mikro', w: 600 }, { tur: 'acik', raf: 1 }] }, { tur: 'acik', sutunlar: [{ tur: 'acik', w: 600 }, { tur: 'acik' }] }] } },
  { tip: 'boy_ankastre', ad: 'Ankastre buzdolabı dolabı', grup: 'Boy dolaplar', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0 },

  // Mutfak dışı mobilya
  // agac: bölme ağacıyla (ozelYerlesim) kurulan hazır modül; tasarım tahtasında bölmeleri düzenlenebilir. Değeri yeni modülün başlangıç düzenidir:
  //   satirlar, onYuz (bölme ağacı), lavabo (LAVABOLAR), ustu (USTLER)
  { tip: 'gar_aski',    ad: 'Gardırop (askılı)',    grup: 'Gardırop', sinif: 'boy', w: 900, h: 2200, d: 600, y: 0,
    agac: { onYuz: 'kapak2', satirlar: [{ tur: 'acik', raf: 1, h: 480 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 360 }] } },
  { tip: 'gar_cift',    ad: 'Gardırop (çift askılı)', grup: 'Gardırop', sinif: 'boy', w: 900, h: 2200, d: 600, y: 0,
    agac: { onYuz: 'kapak2', satirlar: [{ tur: 'acik', aski: true }, { tur: 'acik', aski: true }] } },
  { tip: 'gar_raf',     ad: 'Gardırop (raflı)',     grup: 'Gardırop', sinif: 'boy', w: 500, h: 2200, d: 600, y: 0,
    agac: { onYuz: 'kapak1', satirlar: [{ tur: 'acik', raf: 5 }] } },
  { tip: 'gar_cekmece', ad: 'Gardırop (iç çekmeceli)', grup: 'Gardırop', sinif: 'boy', w: 900, h: 2200, d: 600, y: 0,
    agac: { onYuz: 'kapak2', satirlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3, h: 600 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 360 }] } },
  { tip: 'gar_kombine', ad: 'Gardırop (4 kapaklı)', grup: 'Gardırop', sinif: 'boy', w: 1800, h: 2200, d: 600, y: 0,
    agac: { satirlar: [{ tur: 'kapak2', sutunlar: [
      { tur: 'kapak2', onYuz: 'kapak2', satirlar: [{ tur: 'acik', raf: 1, h: 480 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 360 }] },
      { tur: 'kapak2', onYuz: 'kapak2', satirlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3, h: 600 }, { tur: 'acik', raf: 3 }, { tur: 'acik', h: 360 }] }] }] } },
  { tip: 'gar_ayna',    ad: 'Gardırop (aynalı)',    grup: 'Gardırop', sinif: 'boy', w: 900, h: 2200, d: 600, y: 0,
    agac: { onYuz: 'ayna2', satirlar: [{ tur: 'acik', don: 'pantolon', h: 700 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 340 }] } },
  { tip: 'gar_surgu',   ad: 'Sürgülü gardırop (2 kapak)', grup: 'Gardırop', sinif: 'boy', w: 2000, h: 2200, d: 650, y: 0,
    agac: { onYuz: 'surgu2', satirlar: [{ tur: 'acik', sutunlar: [
      { tur: 'acik', w: 980, satirlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3, h: 600 }, { tur: 'acik', aski: true }] }, { tur: 'acik', raf: 4 }] }, { tur: 'acik', h: 360 }] } },
  { tip: 'gar_surgu3',  ad: 'Sürgülü gardırop (3 kapak, aynalı)', grup: 'Gardırop', sinif: 'boy', w: 2700, h: 2200, d: 650, y: 0,
    agac: { onYuz: 'surgu3a', satirlar: [{ tur: 'acik', sutunlar: [
      { tur: 'acik', w: 930, aski: true }, { tur: 'acik', satirlar: [{ tur: 'acik', don: 'cekmece', donAdet: 3, h: 600 }, { tur: 'acik', raf: 2 }] },
      { tur: 'acik', w: 930, satirlar: [{ tur: 'acik', raf: 1, h: 480 }, { tur: 'acik', aski: true }] }] }, { tur: 'acik', h: 360 }] } },
  { tip: 'gar_lkose',   ad: 'Köşe gardırop (L)',    grup: 'Gardırop', sinif: 'boy', w: 1100, h: 2200, d: 1100, kol: 600, y: 0, raf: 1, korYon: 'sol' },
  { tip: 'gar_acik',    ad: 'Giyinme odası ünitesi (açık)', grup: 'Gardırop', sinif: 'boy', w: 1000, h: 2200, d: 550, y: 0,
    agac: { satirlar: [{ tur: 'cekmece', adet: 3, h: 600 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 360 }] } },
  { tip: 'gar_ada',     ad: 'Takı adası (camlı, çekmeceli)', grup: 'Gardırop', sinif: 'alt', w: 1200, h: 900, d: 550, y: 0, ara: 'giyinme odasi ada saat gozluk kravat mucevher', ek: { musteri: 1, cekBol: ['goz', 'goz'] },
    agac: { ustu: 'cam', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 3 }, { tur: 'cekmece', adet: 3 }] }, { tur: 'cekmece', h: 170, sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'cekmece', adet: 1 }] }] } },
  { tip: 'gar_puf',     ad: 'Oturma pufu (sandıklı)', grup: 'Gardırop', sinif: 'alt', w: 900, h: 420, d: 450, y: 0, ara: 'giyinme odasi bank oturak' },
  { tip: 'gar_ust',     ad: 'Yüklük (gardırop üstü)', grup: 'Gardırop', sinif: 'ust', w: 900, h: 450, d: 600, y: 2200,
    agac: { satirlar: [{ tur: 'kapak2' }] } },
  { tip: 'boy_gardirop', ad: 'Gardırop',            grup: 'Gardırop', sinif: 'boy', w: 1000, h: 2400, d: 600, y: 0, kapak: 2, raf: 0 },

  { tip: 'boy_vestiyer', ad: 'Vestiyer',            grup: 'Vestiyer', sinif: 'boy', w: 900, h: 2200, d: 380, y: 0, kapak: 2 },
  { tip: 'ves_port',    ad: 'Portmanto (dolap + askılık)', grup: 'Vestiyer', sinif: 'boy', w: 1600, h: 2200, d: 400, y: 0,
    agac: { satirlar: [{ tur: 'acik', sutunlar: [
      { tur: 'kapak1', w: 600, onYuz: 'kapak1', satirlar: [{ tur: 'acik', raf: 1, h: 480 }, { tur: 'acik', don: 'cekaski' }, { tur: 'acik', h: 360 }] },
      { tur: 'acik', satirlar: [{ tur: 'cekmece', adet: 1, h: 330 }, { tur: 'acik', don: 'kanca' }, { tur: 'kapak2', h: 450 }] }] }] } },
  { tip: 'ves_mont',    ad: 'Mont dolabı',          grup: 'Vestiyer', sinif: 'boy', w: 700, h: 2200, d: 400, y: 0,
    agac: { onYuz: 'kapak2', satirlar: [{ tur: 'acik', raf: 1, h: 480 }, { tur: 'acik', don: 'cekaski' }, { tur: 'acik', h: 360 }] } },
  { tip: 'ves_devrik',  ad: 'Ayakkabılık (devrik kapaklı)', grup: 'Vestiyer', sinif: 'alt', w: 700, h: 1200, d: 240, y: 0,
    agac: { satirlar: [{ tur: 'devrik', adet: 3 }] } },
  { tip: 'ves_ayakkabi', ad: 'Ayakkabı dolabı (raflı)', grup: 'Vestiyer', sinif: 'alt', w: 800, h: 1100, d: 360, y: 0,
    agac: { satirlar: [{ tur: 'kapak2', raf: 4 }] } },
  { tip: 'ves_oturak',  ad: 'Oturaklı ayakkabılık', grup: 'Vestiyer', sinif: 'alt', w: 1000, h: 430, d: 400, y: 0,
    agac: { ustu: 'minder', satirlar: [{ tur: 'kapak2' }] } },
  { tip: 'ves_panel',   ad: 'Askılık paneli',       grup: 'Vestiyer', sinif: 'ust', w: 1000, h: 1300, d: 250, y: 600 },
  { tip: 'ves_ayna',    ad: 'Boy aynası',           grup: 'Vestiyer', sinif: 'ust', w: 500, h: 1700, d: 30, y: 300 },

  // TV ünitesi: alt dolaplar, yan ve üst dolaplar, duvar rafı, arka panel ve televizyonun kendisi
  { tip: 'tv_alt',      ad: 'TV alt dolabı (düşer kapaklı)', grup: 'TV ünitesi', sinif: 'alt', w: 1800, h: 450, d: 400, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'duser', sutunlar: [{ tur: 'duser' }, { tur: 'acik', raf: 1 }, { tur: 'duser' }] }] } },
  { tip: 'tv_cekmece',  ad: 'TV alt dolabı (çekmeceli)', grup: 'TV ünitesi', sinif: 'alt', w: 1800, h: 450, d: 400, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 2 }, { tur: 'duser' }, { tur: 'cekmece', adet: 2 }] }] } },
  { tip: 'tv_asma',     ad: 'Asma TV dolabı',       grup: 'TV ünitesi', sinif: 'alt', w: 1800, h: 350, d: 380, y: 250,
    agac: { satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'duser' }, { tur: 'cekmece', adet: 1 }] }] } },
  { tip: 'tv_somine',   ad: 'Şömineli TV dolabı',   grup: 'TV ünitesi', sinif: 'alt', w: 2000, h: 600, d: 420, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak1', sutunlar: [{ tur: 'kapak1', raf: 1, w: 480 }, { tur: 'acik', don: 'somine' }, { tur: 'kapak1', raf: 1, w: 480, mentese: 'sag' }] }] } },
  { tip: 'alt_tv',      ad: 'TV ünitesi (ayaklı)',  grup: 'TV ünitesi', sinif: 'alt', w: 1800, h: 480, d: 420, y: 0, kapak: 1 },
  { tip: 'tv_boy',      ad: 'TV yan boy dolabı',    grup: 'TV ünitesi', sinif: 'boy', w: 450, h: 2100, d: 400, y: 0,
    agac: { satirlar: [{ tur: 'kapak1', raf: 1, h: 600 }, { tur: 'kapak1', raf: 3 }] } },
  { tip: 'tv_vitrin',   ad: 'Vitrin (camlı, ışıklı)', grup: 'TV ünitesi', sinif: 'boy', w: 500, h: 2100, d: 400, y: 0,
    agac: { icLed: 1, satirlar: [{ tur: 'cekmece', adet: 2, h: 550 }, { tur: 'cam1', raf: 3 }] } },
  { tip: 'tv_kitap',    ad: 'Kitaplık (açık raflı)', grup: 'TV ünitesi', sinif: 'boy', w: 800, h: 2100, d: 320, y: 0,
    agac: { satirlar: [{ tur: 'kapak2', h: 550 }, { tur: 'acik', raf: 3 }] } },
  { tip: 'tv_ust',      ad: 'TV üst dolabı (kalkar kapaklı)', grup: 'TV ünitesi', sinif: 'ust', w: 1800, h: 350, d: 320, y: 1800,
    agac: { satirlar: [{ tur: 'kalkar', sutunlar: [{ tur: 'kalkar' }, { tur: 'kalkar' }] }] } },
  { tip: 'tv_kutu',     ad: 'Açık kutu raf',        grup: 'TV ünitesi', sinif: 'ust', w: 900, h: 350, d: 260, y: 1500,
    agac: { satirlar: [{ tur: 'acik' }] } },
  { tip: 'tv_raf',      ad: 'Duvar rafı (gizli askılı)', grup: 'TV ünitesi', sinif: 'ust', w: 900, h: 36, d: 240, y: 1500 },
  { tip: 'tv_panel',    ad: 'TV arka paneli',       grup: 'TV ünitesi', sinif: 'ust', w: 1800, h: 1400, d: 36, y: 600 },
  // Çalışma ve yatak odası. ek: yeni modülün başlangıç ayarları (keson: masanın çekmeceli bölümü)
  { tip: 'gen_masa',    ad: 'Çalışma masası',       grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1400, h: 750, d: 600, y: 0, ek: { keson: 'sag', kablo: 1 } },
  { tip: 'gen_lkose',   ad: 'Köşe çalışma masası (L)', grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1700, h: 750, d: 1500, kol: 600, y: 0, korYon: 'sol', ek: { keson: 'var', kablo: 1 } },
  { tip: 'gen_ust',     ad: 'Masa üstü kitaplık',   grup: 'Çalışma ve yatak odası', sinif: 'ust', w: 1400, h: 900, d: 260, y: 750,
    agac: { satirlar: [{ tur: 'acik', h: 420 }, { tur: 'acik', sutunlar: [{ tur: 'acik', raf: 1 }, { tur: 'kapak1' }, { tur: 'acik', raf: 1 }] }] } },
  { tip: 'gen_yazici',  ad: 'Yazıcı dolabı',        grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 600, h: 732, d: 500, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak2' }, { tur: 'acik', h: 320 }] } },
  { tip: 'gen_boy',     ad: 'Kitaplık (altı kapaklı)', grup: 'Çalışma ve yatak odası', sinif: 'boy', w: 800, h: 2100, d: 320, y: 0,
    agac: { satirlar: [{ tur: 'kapak2', raf: 1, h: 650 }, { tur: 'acik', raf: 3 }] } },
  { tip: 'gen_cepcalis', ad: 'Çalışma dolabı (kapağı içeri giren)', grup: 'Çalışma ve yatak odası', sinif: 'boy', w: 1240, h: 2100, d: 650, y: 0, ara: 'gizli masa ofis kaybolan yana kayan cep kapak pocket', ek: { kulp: 'yok' },
    agac: { onYuz: 'cep2', satirlar: [{ tur: 'acik', h: 740 }, { tur: 'acik', h: 560 }, { tur: 'acik', h: 200, sutunlar: [{ tur: 'acik', don: 'cekmece', donAdet: 1 }, { tur: 'acik' }, { tur: 'acik', don: 'cekmece', donAdet: 1 }] }, { tur: 'acik', sutunlar: [{ tur: 'acik', raf: 1 }, { tur: 'acik', raf: 1 }] }] } },
  { tip: 'gen_sifonyer', ad: 'Şifonyer',            grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1000, h: 850, d: 450, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 4 }, { tur: 'cekmece', adet: 4 }] }] } },
  { tip: 'gen_komodin', ad: 'Komodin',              grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 450, h: 480, d: 400, y: 0,
    agac: { ustu: 'tabla', satirlar: [{ tur: 'cekmece', adet: 2 }] } },
  { tip: 'gen_sifayna', ad: 'Aynalı şifonyer',      grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1000, h: 1700, d: 450, y: 0, cekmece: 3, ek: { kot: 850 } },
  { tip: 'gen_makyaj',  ad: 'Makyaj masası',        grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1000, h: 1450, d: 450, y: 0, ek: { kot: 750, aynali: 1 } },
  { tip: 'gen_yatak',   ad: 'Baza (tek kişilik)',   grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 900, h: 1000, d: 1920, y: 0 },
  // Yatak başı paneli: duvar lambrisinin yatak odasına göre hazırı; önünde yatak ve komodin durur
  { tip: 'gen_baslik',  ad: 'Yatak başı ve duvar paneli', grup: 'Çalışma ve yatak odası', sinif: 'ust', w: 2500, h: 1200, d: 84, y: 0, ara: 'yatak basligi doseme kapitone kumas deri panel', ek: { lamTip: 'doseme', dosEn: 300, dosSira: 1, citaEn: 40, citaAra: 20, supurge: 0, pervaz: 0, arkaIsik: 1 } },
  { tip: 'gen_cift',    ad: 'Baza (çift kişilik)',  grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1600, h: 1000, d: 2020, y: 0 },
  // yatakYon: '' dikey (uzun kenarı ayakta) | yatay; yatakKal: yatağın kalınlığı
  { tip: 'gen_duvaryatak', ad: 'Duvar yatağı (dolaba kapanan)', grup: 'Çalışma ve yatak odası', sinif: 'boy', w: 1702, h: 2169, d: 400, y: 0, ara: 'katlanir dolap yatak misafir gizli', ek: { yatakYon: '', yatakKal: 200 } },
  { tip: 'gen_ranza',   ad: 'Ranza',                grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 980, h: 1700, d: 1940, y: 0, ek: { korYon: 'sag' } },

  // Üstte yatak, altında masa ve dolap; yanında her basamağı çekmece olan merdiven. Uzun kenarı duvara dayanır
  { tip: 'gen_yuksek',  ad: 'Yüksek yatak (altı masalı)', grup: 'Çalışma ve yatak odası', sinif: 'boy', w: 2390, h: 1850, d: 940, y: 0, ara: 'asma yatak ranza genc calisma merdivenli', ek: { korYon: 'sag', kablo: 1, mentese: 'sag' } },
  // Çocuk odası. Beşikte çubuk araları 45–65 mm, yatak yanlarında açıklık en çok 60 mm olacak biçimde hesaplanır
  { tip: 'gen_yeryatak', ad: 'Yer yatağı (Montessori)', grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 958, h: 620, d: 1940, y: 0, ara: 'cocuk bebek alcak yatak korkuluk', ek: { korYon: 'sag' } },
  { tip: 'gen_besik',   ad: 'Beşik',                grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1240, h: 950, d: 680, y: 0, ara: 'bebek cocuk karyola yatak', ek: { besikKat: '' } },
  { tip: 'gen_altdeg',  ad: 'Alt değiştirme üstlü şifonyer', grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 900, h: 1000, d: 560, y: 0, cekmece: 4, ara: 'bebek cocuk bez degistirme' },
  { tip: 'gen_oyuncak', ad: 'Oyuncak dolabı',       grup: 'Çalışma ve yatak odası', sinif: 'alt', w: 1200, h: 900, d: 400, y: 0, ara: 'cocuk bebek kitaplik alcak raf',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'cekmece', h: 300, sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'cekmece', adet: 1 }] }, { tur: 'acik', sutunlar: [{ tur: 'acik', raf: 1 }, { tur: 'acik', raf: 1 }, { tur: 'acik', raf: 1 }] }] } },

  // Dükkan ve ofis. Banko ve masalarda ön yüz çalışan tarafıdır; müşteri paneli arkada durur
  { tip: 'duk_banko',   ad: 'Satış bankosu',        grup: 'Dükkan ve ofis', sinif: 'alt', w: 1500, h: 882, d: 500, y: 0, ara: 'kasa tezgah', ek: { musteri: 1 },
    agac: { ustu: 'tabla', satirlar: [{ tur: 'acik', sutunlar: [{ tur: 'cekmece', adet: 3, w: 590 }, { tur: 'acik', raf: 1 }] }] } },
  { tip: 'duk_resepsiyon', ad: 'Resepsiyon bankosu', grup: 'Dükkan ve ofis', sinif: 'alt', w: 1800, h: 1100, d: 750, y: 0, ara: 'karsilama', ek: { kot: 750, keson: 'sag', kablo: 1 } },
  { tip: 'duk_raf',     ad: 'Raf reyonu (altı depolu)', grup: 'Dükkan ve ofis', sinif: 'boy', w: 800, h: 2200, d: 400, y: 0, ara: 'market magaza',
    agac: { satirlar: [{ tur: 'kapak2', h: 550 }, { tur: 'acik', raf: 4 }] } },
  { tip: 'duk_gondol',  ad: 'Orta reyon (iki yüzlü)', grup: 'Dükkan ve ofis', sinif: 'alt', w: 800, h: 1400, d: 700, y: 0, raf: 3, ara: 'gondol market magaza' },
  { tip: 'duk_giyim',   ad: 'Giyim reyonu (askılı)', grup: 'Dükkan ve ofis', sinif: 'boy', w: 1000, h: 2200, d: 550, y: 0, ara: 'magaza butik',
    agac: { satirlar: [{ tur: 'acik', raf: 1, h: 500 }, { tur: 'acik', aski: true }, { tur: 'acik', h: 350 }] } },
  { tip: 'duk_teshir',  ad: 'Teşhir dolabı (camlı, ışıklı)', grup: 'Dükkan ve ofis', sinif: 'boy', w: 800, h: 2000, d: 400, y: 0, ara: 'vitrin magaza',
    agac: { camRaf: 1, icLed: 1, satirlar: [{ tur: 'kapak2', h: 450 }, { tur: 'cam2', raf: 3 }] } },
  { tip: 'duk_yonetici', ad: 'Yönetici masası (önü kapalı)', grup: 'Dükkan ve ofis', sinif: 'alt', w: 1800, h: 750, d: 800, y: 0, ara: 'ofis buro', ek: { keson: 'iki', kablo: 1 } },
  { tip: 'duk_masa',    ad: 'Ofis masası (metal ayaklı)', grup: 'Dükkan ve ofis', sinif: 'alt', w: 1400, h: 750, d: 700, y: 0, ara: 'buro', ek: { perde: 1, kablo: 1 } },
  { tip: 'duk_toplanti', ad: 'Toplantı masası',     grup: 'Dükkan ve ofis', sinif: 'alt', w: 2000, h: 750, d: 1000, y: 0, ara: 'ofis buro' },
  { tip: 'duk_dosya',   ad: 'Dosya dolabı',         grup: 'Dükkan ve ofis', sinif: 'boy', w: 800, h: 1800, d: 400, y: 0, ara: 'ofis buro klasor',
    agac: { satirlar: [{ tur: 'kapak2', raf: 1, h: 760 }, { tur: 'acik', raf: 2 }] } },

  // Salon ve balkon. kot: sedirde oturma tahtasının üstü; kolluk: '' | sol | sag | iki; ayakTip: '' (levha ayak) | metal; citaYon: '' (dikey) | yatay
  { tip: 'sal_bank',    ad: 'Oturma bankı (sandıklı)', grup: 'Salon ve balkon', sinif: 'alt', w: 1200, h: 430, d: 450, y: 0, ara: 'sandik puf oturak minder' },
  { tip: 'sal_bankcek', ad: 'Oturma bankı (çekmeceli)', grup: 'Salon ve balkon', sinif: 'alt', w: 1200, h: 412, d: 450, y: 0, ara: 'oturak minder',
    agac: { ustu: 'minder', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'cekmece', adet: 1 }] }] } },
  { tip: 'sal_sedir',   ad: 'Sedir (sandıklı, sırtlıklı)', grup: 'Salon ve balkon', sinif: 'alt', w: 1900, h: 850, d: 750, y: 0, ara: 'divan koltuk makat', ek: { kot: 400, kolluk: 'iki' } },
  { tip: 'sal_lkose',   ad: 'Köşe oturma (L, sandıklı)', grup: 'Salon ve balkon', sinif: 'alt', w: 1800, h: 850, d: 1500, kol: 480, y: 0, korYon: 'sol', ara: 'mutfak banki kose bank sedir divan kahvalti', ek: { kot: 430, sirtlik: 1, kolluk: '' } }, // sırtlıksızda (sirtlik: 0) yükseklik oturma tahtasınındır
  { tip: 'sal_masa',    ad: 'Yemek masası (imalat)', grup: 'Salon ve balkon', sinif: 'alt', w: 1600, h: 750, d: 850, y: 0, ara: 'mutfak masasi', ek: { ayakTip: '' } },
  { tip: 'sal_petek',   ad: 'Petek kapatma',        grup: 'Salon ve balkon', sinif: 'alt', w: 1200, h: 850, d: 220, y: 0, ara: 'kalorifer radyator', ek: { citaYon: '', citaEn: 40, citaAra: 20 } },
  // Duvar lambrisi. lamTip: '' çıtalı | duz | kaset (çerçeveli); supurge ve pervaz: 1 var, 0 yok
  { tip: 'sal_lambri',  ad: 'Duvar lambrisi', grup: 'Salon ve balkon', sinif: 'ust', w: 2400, h: 2600, d: 54, y: 0, ara: 'duvar paneli kaplama cita', ek: { lamTip: '', citaEn: 40, citaAra: 20, supurge: 1, pervaz: 0 } },
  { tip: 'sal_lambriyarim', ad: 'Duvar lambrisi (yarım boy)', grup: 'Salon ve balkon', sinif: 'ust', w: 2400, h: 1100, d: 54, y: 0, ara: 'duvar paneli kaplama bordur kasetli cerceveli', ek: { lamTip: 'kaset', citaEn: 40, citaAra: 20, supurge: 1, pervaz: 1 } },
  { tip: 'sal_balkon',  ad: 'Balkon dolabı',        grup: 'Salon ve balkon', sinif: 'boy', w: 800, h: 1900, d: 400, y: 100, ara: 'kiler', ek: { ayakli: 1 },
    agac: { satirlar: [{ tur: 'kapak2', raf: 4 }] } },
  { tip: 'sal_balkonalt', ad: 'Balkon alt dolabı',  grup: 'Salon ve balkon', sinif: 'alt', w: 900, h: 780, d: 450, y: 100, ek: { ayakli: 1 },
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak2', raf: 1 }] } },
  { tip: 'sal_temizlik', ad: 'Temizlik dolabı (süpürge bölmeli)', grup: 'Salon ve balkon', sinif: 'boy', w: 800, h: 1900, d: 400, y: 100, ara: 'balkon supurge deterjan', ek: { ayakli: 1 },
    agac: { satirlar: [{ tur: 'acik', sutunlar: [{ tur: 'kapak1', w: 330 }, { tur: 'kapak1', raf: 4 }] }] } },
  // Kütüphane: altı kapaklı, üstü raflı; en üst gözün altındaki sabit raf merdiven rayını taşır. Merdiven dolapların önünde rayda kayar (merYer: raydaki yeri, soldan %)
  { tip: 'sal_kitap',   ad: 'Kütüphane dolabı',     grup: 'Salon ve balkon', sinif: 'boy', w: 800, h: 2400, d: 320, y: 0, ara: 'kitaplik kitap raf',
    agac: { satirlar: [{ tur: 'kapak2', raf: 1, h: 700 }, { tur: 'acik', raf: 3 }, { tur: 'acik', h: 340 }] } },
  { tip: 'sal_kitapmer', ad: 'Raylı kütüphane merdiveni', grup: 'Salon ve balkon', sinif: 'boy', w: 2400, h: 2160, d: 650, y: 0, ara: 'kitaplik merdiven ray kayar', ek: { merYer: 25, govdeMalzeme: 'Kontrplak' } },

  // Gizli kapı: geçişin önünde dönerek öne açılan kitaplık ya da panel (gizlikapi.js). gizliTip: '' kitaplık | panel
  { tip: 'sal_gizli',   ad: 'Gizli kapılı kitaplık', grup: 'Salon ve balkon', sinif: 'boy', w: 1000, h: 2200, d: 300, y: 0, raf: 5, ara: 'gizli kapi gecis kitaplik panel oda kiler', ek: { gizliTip: '' } },

  // Ev barı: şişeler yatay durur; çapraz ve gözlü şişelik ile kadeh askısı bölmeye takılan düzendir (don), her dolaba konabilir
  { tip: 'bar_banko',   ad: 'Bar bankosu',          grup: 'Ev barı', sinif: 'alt', w: 1600, h: 1100, d: 700, y: 0, ara: 'bar tezgah ada amerikan' },
  { tip: 'bar_alt',     ad: 'Bar alt dolabı (şişelikli)', grup: 'Ev barı', sinif: 'alt', w: 1500, h: 862, d: 400, y: 0, ara: 'icki sarap konsol',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'acik', sutunlar: [{ tur: 'acik', don: 'sisekare', w: 500 }, { tur: 'cekmece', adet: 3 }, { tur: 'kapak1', raf: 1 }] }] } },
  { tip: 'bar_sise',    ad: 'Şarap dolabı (çapraz ve gözlü raflı)', grup: 'Ev barı', sinif: 'boy', w: 600, h: 2100, d: 400, y: 0, ara: 'sarap sise raf kav icki',
    agac: { satirlar: [{ tur: 'kapak1', raf: 1, h: 620 }, { tur: 'acik', don: 'sisekare' }, { tur: 'acik', don: 'sisecapraz', h: 582 }] } },
  { tip: 'bar_dolap',   ad: 'İçki dolabı (camlı, ışıklı)', grup: 'Ev barı', sinif: 'boy', w: 600, h: 2100, d: 400, y: 0, ara: 'vitrin icki viski bar',
    agac: { camRaf: 1, icLed: 1, satirlar: [{ tur: 'kapak1', raf: 1, h: 620 }, { tur: 'cam1', raf: 4 }] } },
  { tip: 'bar_kadeh',   ad: 'Kadeh askılı raf',     grup: 'Ev barı', sinif: 'ust', w: 900, h: 700, d: 330, y: 1400, ara: 'kadehlik bardak bar raf',
    agac: { icLed: 1, satirlar: [{ tur: 'acik', don: 'kadeh', h: 250 }, { tur: 'acik', raf: 1 }] } },

  // Kuaför ve klinik. Karşılama bankosu dükkan grubundadır (duk_resepsiyon)
  { tip: 'kua_tezgah',  ad: 'Kuaför tezgahı (aynalı)', grup: 'Kuaför ve klinik', sinif: 'alt', w: 1100, h: 2000, d: 380, y: 0, ara: 'berber guzellik salonu ayna koltuk', ek: { kot: 820, aynali: 1, kablo: 1 } },
  { tip: 'kua_malzeme', ad: 'Malzeme dolabı (kuaför)', grup: 'Kuaför ve klinik', sinif: 'boy', w: 600, h: 2100, d: 400, y: 0, ara: 'berber guzellik boya havlu',
    agac: { satirlar: [{ tur: 'kapak1', raf: 1, h: 620 }, { tur: 'cekmece', adet: 2, h: 320 }, { tur: 'acik', raf: 3 }] } },
  { tip: 'kli_muayene', ad: 'Muayene odası dolabı', grup: 'Kuaför ve klinik', sinif: 'alt', w: 1500, h: 862, d: 500, y: 0, ara: 'doktor poliklinik dis hekimi',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak1', sutunlar: [{ tur: 'kapak1', raf: 1 }, { tur: 'cekmece', adet: 4 }, { tur: 'kapak1', raf: 1, mentese: 'sag' }] }] } },
  { tip: 'kli_ilac',    ad: 'İlaç dolabı (kilitli, camlı)', grup: 'Kuaför ve klinik', sinif: 'boy', w: 800, h: 2000, d: 400, y: 0, ara: 'ecza doktor poliklinik kilit',
    agac: { camRaf: 1, satirlar: [{ tur: 'kapak2', raf: 1, h: 700 }, { tur: 'cam2', raf: 3 }] } },

  // Karavan: bütün önler bas-kilitlidir (karavan.js)
  { tip: 'kar_mutfak',  ad: 'Karavan mutfağı',      grup: 'Karavan', sinif: 'alt', w: 1000, h: 850, d: 450, y: 0, ara: 'karavan kamp evye ocak minibus', ek: { govdeMalzeme: 'Hafif kontrplak', kapakMalzeme: 'Hafif kontrplak' },
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak1', sutunlar: [{ tur: 'kapak1', raf: 1 }, { tur: 'acik', satirlar: [{ tur: 'cekmece', adet: 2 }, { tur: 'sabit', h: 130 }] }] }] } },
  { tip: 'kar_ust',     ad: 'Karavan üst dolabı',   grup: 'Karavan', sinif: 'ust', w: 900, h: 350, d: 300, y: 1450, ara: 'karavan kalkar', ek: { govdeMalzeme: 'Hafif kontrplak', kapakMalzeme: 'Hafif kontrplak' },
    agac: { satirlar: [{ tur: 'kalkar' }] } },
  { tip: 'kar_boy',     ad: 'Karavan gardırobu',    grup: 'Karavan', sinif: 'boy', w: 500, h: 1900, d: 500, y: 0, ara: 'karavan elbise aski', ek: { govdeMalzeme: 'Hafif kontrplak', kapakMalzeme: 'Hafif kontrplak' },
    agac: { satirlar: [{ tur: 'cekmece', adet: 1, h: 250 }, { tur: 'kapak1', aski: true }] } },
  { tip: 'kar_yatak',   ad: 'Karavan yatak altı deposu', grup: 'Karavan', sinif: 'alt', w: 1900, h: 400, d: 700, y: 0, ara: 'karavan yatak oturma depo sandik', ek: { govdeMalzeme: 'Hafif kontrplak', kapakMalzeme: 'Hafif kontrplak' },
    agac: { ustu: 'minder', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'kapak2' }, { tur: 'cekmece', adet: 1 }] }] } },

  // Çamaşır ve ütü odası: makinelerin üstüne tezgah, renklilere ve beyazlara ayrı sepet, açılır ütü masası
  { tip: 'pet_kum',     ad: 'Kum kabı dolabı (gizli)', grup: 'Kedi ve köpek', sinif: 'alt', w: 950, h: 560, d: 500, y: 0, ara: 'kedi tuvaleti kum evcil hayvan',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'gecit', sutunlar: [{ tur: 'gecit', w: 320 }, { tur: 'kapak1', mentese: 'sag' }] }] } },
  { tip: 'pet_mama',    ad: 'Mama istasyonu (çekmeceli)', grup: 'Kedi ve köpek', sinif: 'alt', w: 700, h: 320, d: 380, y: 0, ara: 'kedi kopek mama su kabi evcil hayvan',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'sabit', h: 100 }] } },
  { tip: 'pet_yatak',   ad: 'Köpek yatağı dolabı (altı yatak)', grup: 'Kedi ve köpek', sinif: 'alt', w: 1000, h: 882, d: 580, y: 0, ara: 'kedi kopek kulube yuva evcil hayvan',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'acik', h: 560 }, { tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'cekmece', adet: 1 }] }] } },
  { tip: 'pet_yol',     ad: 'Kedi yolu (duvar basamakları)', grup: 'Kedi ve köpek', sinif: 'ust', w: 2200, h: 1250, d: 280, y: 450, ara: 'kedi merdiveni raf tirmanma evcil hayvan', ek: { basamak: 5, korYon: 'sag' } },
  { tip: 'cam_makine',  ad: 'Makine dolabı (yanı katlanan tezgahlı)', grup: 'Çamaşır ve ütü odası', sinif: 'alt', w: 1340, h: 900, d: 660, y: 0, ara: 'camasir kurutma makinesi katlanir tezgah banko', ek: { korYon: 'sag' } },
  { tip: 'cam_sepet',   ad: 'Çamaşır sepeti dolabı (iki gözlü)', grup: 'Çamaşır ve ütü odası', sinif: 'alt', w: 1000, h: 882, d: 560, y: 0, ara: 'kirli camasir sepet deterjan renkli beyaz',
    agac: { ustu: 'tabla', satirlar: [{ tur: 'kapak1', sutunlar: [{ tur: 'kapak1', don: 'sepet' }, { tur: 'kapak1', don: 'sepet' }] }, { tur: 'cekmece', h: 170, sutunlar: [{ tur: 'cekmece', adet: 1 }, { tur: 'cekmece', adet: 1 }] }] } },
  { tip: 'cam_utu',     ad: 'Ütü dolabı (açılır ütü masalı)', grup: 'Çamaşır ve ütü odası', sinif: 'boy', w: 500, h: 2200, d: 400, y: 0, ara: 'utu masasi katlanir', ek: { mentese: 'sag' } },
  { tip: 'cam_boy',     ad: 'Deterjan ve temizlik dolabı', grup: 'Çamaşır ve ütü odası', sinif: 'boy', w: 600, h: 2200, d: 400, y: 0, ara: 'supurge kova camasir utu',
    agac: { satirlar: [{ tur: 'acik', sutunlar: [{ tur: 'kapak1', w: 280 }, { tur: 'kapak1', raf: 5 }] }] } },
  { tip: 'cam_ust',     ad: 'Askı borulu üst dolap', grup: 'Çamaşır ve ütü odası', sinif: 'ust', w: 900, h: 700, d: 330, y: 1500, kapak: 2, raf: 1, ara: 'camasir kurutma aski boru gomlek' },

  { tip: 'alt_banyo',   ad: 'Banyo dolabı (lavabolu)', grup: 'Banyo', sinif: 'alt', w: 800, h: 550, d: 460, y: 300, cekmece: 2 },
  { tip: 'ban_kapak',   ad: 'Lavabo dolabı (kapaklı)', grup: 'Banyo', sinif: 'alt', w: 800, h: 550, d: 460, y: 300,
    agac: { lavabo: 'etajer', satirlar: [{ tur: 'kapak2' }] } },
  { tip: 'ban_canak',   ad: 'Çanak lavabolu dolap', grup: 'Banyo', sinif: 'alt', w: 1000, h: 500, d: 480, y: 250,
    agac: { lavabo: 'canak', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 2 }, { tur: 'acik', raf: 1, w: 300 }] }] } },
  { tip: 'ban_cift',    ad: 'Çift lavabolu dolap',  grup: 'Banyo', sinif: 'alt', w: 1300, h: 550, d: 480, y: 300,
    agac: { lavabo: 'cift', satirlar: [{ tur: 'cekmece', sutunlar: [{ tur: 'cekmece', adet: 2 }, { tur: 'cekmece', adet: 2 }] }] } },
  { tip: 'ban_boy',     ad: 'Banyo boy dolabı',     grup: 'Banyo', sinif: 'boy', w: 350, h: 1650, d: 330, y: 300,
    agac: { satirlar: [{ tur: 'kapak1', raf: 1 }, { tur: 'acik', h: 350 }, { tur: 'kapak1', raf: 1 }] } },
  { tip: 'ban_sepet',   ad: 'Kirli sepetli boy dolap', grup: 'Banyo', sinif: 'boy', w: 450, h: 1950, d: 450, y: 0,
    agac: { satirlar: [{ tur: 'kapak1', don: 'sepet', h: 650 }, { tur: 'cekmece', adet: 1, h: 200 }, { tur: 'kapak1', raf: 3 }] } },
  { tip: 'ban_camasir', ad: 'Çamaşır makinesi dolabı', grup: 'Banyo', sinif: 'boy', w: 700, h: 2200, d: 680, y: 0,
    agac: { satirlar: [{ tur: 'kapak2', don: 'makine', h: 920 }, { tur: 'kapak2', raf: 2 }] } },
  { tip: 'ban_ust',     ad: 'Banyo üst dolabı',     grup: 'Banyo', sinif: 'ust', w: 600, h: 700, d: 200, y: 1250,
    agac: { satirlar: [{ tur: 'kapak2', raf: 2 }] } },
  { tip: 'ban_ayna',    ad: 'Işıklı ayna',          grup: 'Banyo', sinif: 'ust', w: 800, h: 700, d: 40, y: 1250 },
  { tip: 'ust_ayna',    ad: 'Aynalı dolap',         grup: 'Banyo', sinif: 'ust', w: 800, h: 700, d: 150, y: 1250, kapak: 2, raf: 2 },
  { tip: 'tv',          ad: 'Televizyon',           grup: 'TV ünitesi', sinif: 'dekor', w: 1230, h: 710, d: 60, y: 750 },

  // Serbest ölçülü özel modül: bölmelerini (alttan üste) kullanıcı kurar
  { tip: 'ozel_alt',    ad: 'Özel modül (alt)',     grup: 'Özel modül', sinif: 'alt', w: 600, h: 870, d: 580, y: 0, tezgah: true },
  { tip: 'ozel_ust',    ad: 'Özel modül (üst)',     grup: 'Özel modül', sinif: 'ust', w: 600, h: 720, d: 330, y: 1500 },
  { tip: 'ozel_boy',    ad: 'Özel modül (boy)',     grup: 'Özel modül', sinif: 'boy', w: 600, h: 2220, d: 580, y: 0 },

  // Ölçü ve not: duvardaki işaretler; çakışma sayılmaz, teknik çizimde ve DXF'te görünür
  { tip: 'not_yazi',    ad: 'Yazılı not',           grup: 'Ölçü ve not', sinif: 'tesisat', w: 120, h: 120, d: 6, y: 1700, kisa: 'N' },
  { tip: 'olcu_cizgi',  ad: 'Ölçü çizgisi',         grup: 'Ölçü ve not', sinif: 'tesisat', w: 1000, h: 40, d: 6, y: 1200, kisa: 'Ö' },

  // Bitiş parçaları: sıranın ucunu kapatır ya da dolap ile duvar arasını doldurur
  { tip: 'panel_yan',   ad: 'Harici yan panel',     grup: 'Bitiş parçaları', sinif: 'alt', w: 18, h: 870, d: 600, y: 0, tezgah: true, ara: 'yan bitiş paneli kapama dış yan' },
  { tip: 'kapama_kavis', ad: 'Kavisli kapama',      grup: 'Bitiş parçaları', sinif: 'alt', w: 300, h: 870, d: 600, y: 0, korYon: 'sag', ara: 'kavisli bitiş paneli yuvarlak harici yan oval radyus' },
  { tip: 'panel_yatay', ad: 'Yatay ahşap panel',    grup: 'Bitiş parçaları', sinif: 'alt', w: 1200, h: 18, d: 600, y: 1400, ara: 'düz panel alt kapama üst kapama ara tabla harici' },
  { tip: 'dolgu',       ad: 'Duvar dolgusu',        grup: 'Bitiş parçaları', sinif: 'alt', w: 80, h: 870, d: 580, y: 0, tezgah: true },

  // Tesisat noktaları: duvardaki işaretler. Dolaplarla çakışma sayılmaz; priz ve anahtar dolap arkasında kalırsa uyarı verir.
  { tip: 'priz',        ad: 'Priz',                 grup: 'Tesisat', sinif: 'tesisat', w: 80, h: 80, d: 12, y: 1100, kisa: 'P' },
  { tip: 'anahtar',     ad: 'Anahtar',              grup: 'Tesisat', sinif: 'tesisat', w: 80, h: 80, d: 12, y: 1050, kisa: 'A' },
  { tip: 'su_giris',    ad: 'Su girişi (sıcak/soğuk)', grup: 'Tesisat', sinif: 'tesisat', w: 160, h: 60, d: 30, y: 550, kisa: 'S' },
  { tip: 'gider',       ad: 'Pis su gideri',        grup: 'Tesisat', sinif: 'tesisat', w: 90, h: 90, d: 30, y: 400, kisa: 'G' },
  { tip: 'dogalgaz',    ad: 'Doğalgaz noktası',     grup: 'Tesisat', sinif: 'tesisat', w: 70, h: 110, d: 40, y: 700, kisa: 'DG' },

  // Yapı öğeleri: dolap değildir, ama aynı şekilde yerleşir ve dolapların çakışmasını engeller
  { tip: 'pencere',     ad: 'Pencere',              grup: 'Oda öğeleri', sinif: 'yapi', w: 1200, h: 1200, d: 40, y: 1000 },
  { tip: 'kapi',        ad: 'Kapı',                 grup: 'Oda öğeleri', sinif: 'yapi', w: 900, h: 2100, d: 40, y: 0, ara: 'ic kapi oda kapisi kasa pervaz surgulu' },
  { tip: 'kolon',       ad: 'Kolon / çıkıntı',      grup: 'Oda öğeleri', sinif: 'yapi', w: 400, h: 2700, d: 400, y: 0 },
  { tip: 'kiris',       ad: 'Kiriş',                grup: 'Oda öğeleri', sinif: 'yapi', w: 2000, h: 400, d: 300, y: 2300 },
  // Duvarın içine gömülü raf boşluğu. d odaya taşan pay (yok denecek kadar), derin duvarın içindeki derinliktir.
  { tip: 'nis',         ad: 'Niş (duvar içi)',      grup: 'Oda öğeleri', sinif: 'yapi', w: 600, h: 400, d: 10, y: 1100, derin: 150 },
  // Köşeye konan dolu blok: dikdörtgen odayı L biçimine çevirir. Dolap bununla kertilmez, çakışamaz.
  { tip: 'girinti',     ad: 'Oda girintisi (L oda)', grup: 'Oda öğeleri', sinif: 'yapi', w: 1500, h: 2700, d: 1200, y: 0 },

  // Dekor: sunum içindir, serbest yerleşir, parça listesine girmez
  { tip: 'tabure',      ad: 'Bar taburesi',         grup: 'Dekor', sinif: 'dekor', w: 380, h: 750, d: 380, y: 0 },
  { tip: 'masa',        ad: 'Yemek masası',         grup: 'Dekor', sinif: 'dekor', w: 1400, h: 750, d: 800, y: 0 },
  { tip: 'sandalye',    ad: 'Sandalye',             grup: 'Dekor', sinif: 'dekor', w: 450, h: 860, d: 480, y: 0 },
  { tip: 'sarkit',      ad: 'Sarkıt lamba',         grup: 'Dekor', sinif: 'dekor', w: 300, h: 700, d: 300, y: 2000 },
  { tip: 'spot',        ad: 'Tavan spotu',          grup: 'Dekor', sinif: 'dekor', w: 100, h: 20, d: 100, y: 2680 },
  { tip: 'plafonyer',   ad: 'Tavan lambası',        grup: 'Dekor', sinif: 'dekor', w: 400, h: 70, d: 400, y: 2630 },
];

export const TANIM = Object.fromEntries(KATALOG.map(k => [k.tip, k]));
// Bölme ağacıyla kurulan modüller: özel modüller ve hazır gardırop, vestiyer, banyo modülleri
export const AGACLI = new Set(KATALOG.filter(k => k.agac || k.grup === 'Özel modül').map(k => k.tip));
// Hazır gardırop, vestiyer, banyo ve TV ünitesi modülleri: mutfağın taç, ışık ve yükseklik hizası bunlara uygulanmaz
export const MOBILYA = /^(gar|ves|ban|tv|gen|duk|sal|cam|pet|bar|kua|kli|kar)_/;
export const TABANSIZ = new Set(['alt_buzalti', 'gen_cepcalis', 'pet_kum', 'pet_mama', 'pet_yatak']); // bazası yoktur, yanları yere iner
export const yatakMi = m => m?.tip === 'gen_yatak' || m?.tip === 'gen_cift' || m?.tip === 'gen_ranza' || m?.tip === 'gen_yuksek' || m?.tip === 'gen_yeryatak';
export const BESIK_KOT = { '': 200, ust: 480 }, ALTDEG_KENAR = 100; // beşikte yatağın altı; alt değiştirme yerinin kenar yüksekliği
export function besikOlcu(m) { // iç: yatağın yeri; çubuk sayısı aralık 60 mm'yi geçmeyecek kadar
  const L = m.w - 2 * KAPAK_K, C = 40, n = Math.max(1, Math.ceil((L - 60) / (C + 60))), kot = BESIK_KOT[m.besikKat || ''] ?? 200;
  return { L, C, n, ara: (L - n * C) / (n + 1), kot, ic: m.d - 4 * KAPAK_K, kenar: m.h - kot };
}
export const yuksekYatakMi = m => m?.tip === 'gen_yuksek';
export const YUKSEK_MERDIVEN = 450; // yanındaki basamaklı çekmecelerin eni
export const YUKSEK_GECIS = 400;    // merdivenden yatağa geçilen açıklık
export function yuksekOlcu(m) { // yu: yatağın altı; n basamak, her biri s yüksekliğinde (yatağın kenarı da son adım); bw: yatak bölümünün eni
  const yu = m.h - 400, n = Math.max(2, Math.ceil((yu + 60) / 260) - 1), bw = m.w - YUKSEK_MERDIVEN;
  return { yu, n, s: (yu + 60) / (n + 1), bw, basma: Math.round(m.d / n), alt: yu - T - 80, cw: Math.min(500, Math.max(350, bw - 2 * KAPAK_K - 1000)), der: Math.min(600, m.d - 80) };
}
// Çekmece içi bölmeler: h bölmenin yüksekliği; en, boy bir gözün hedef ölçüsü
export const CEKMECE_BOLME = { kasik: { ad: 'Kaşıklık', h: 60, en: 85 }, bicak: { ad: 'Bıçaklık ve kepçelik', h: 60, en: 110 }, tabak: { ad: 'Tabaklık', h: 130, en: 280, boy: 280 }, goz: { ad: 'Küçük gözler', h: 90, en: 130, boy: 150 } };
export const cekmeceKasalari = l => l.filter(q => q.ad === 'Çekmece kasası').sort((a, b) => Math.abs(a.y - b.y) > 5 ? b.y - a.y : a.x - b.x); // üstten alta, soldan sağa
// Çamaşır odası. Makine dolabı: bw gövdenin eni (yanındaki katlanan tezgah hariç), n makine sayısı, L açılınca kazanılan tezgah. Ütü dolabı: kot ütü yüksekliği
export const KATLAMA_PAY = 40; // katlanır konsolun kapalıyken kapladığı yer
export function camMakineOlcu(m) { const bw = m.w - KATLAMA_PAY - KAPAK_K, n = bw - 3 * T >= 1220 ? 2 : 1; return { bw, n, goz: (bw - (n + 1) * T) / n, L: Math.max(200, Math.min(500, m.h - KAPAK_K - 150)) }; }
export const utuOlcu = m => { const kot = Math.min(880, m.h - 700); return { kot, L: Math.min(1200, m.h - kot - T - 40), en: Math.min(380, m.w - 2 * T - 30) }; };
export const masaMi = m => m?.tip === 'gen_masa' || m?.tip === 'gen_lkose';
export const metalMasaMi = m => m?.tip === 'duk_masa' || m?.tip === 'duk_toplanti' || (m?.tip === 'sal_masa' && m.ayakTip === 'metal'); // hazır metal iskelete oturan tabla
export const bankoMasaMi = m => m?.tip === 'duk_resepsiyon' || m?.tip === 'duk_yonetici'; // müşteri tarafı kapalı, çekmeceli masa
export const sandikliMi = m => m?.tip === 'sal_bank' || m?.tip === 'sal_sedir' || m?.tip === 'sal_lkose' || m?.tip === 'gar_puf'; // oturma tahtası menteşeli kapak olan sandık
export const kosOturma = m => ({ kol: Math.min(Math.max(350, m.kol || 480), m.w - 500, m.d - 500), sirt: m.sirtlik !== 0 && m.sirtlik !== '0' }); // köşe oturma: kolların derinliği
export const oturmaKotu = m => m.tip === 'sal_sedir' || (m.tip === 'sal_lkose' && kosOturma(m).sirt) ? Math.min(Math.max(300, m.kot || 400), m.h - 100) : m.h; // oturma tahtasının üst yüzü (minder hariç)
export const ORTAYA = /^(duk_(banko|resepsiyon|gondol|yonetici|toplanti)|bar_banko|sal_masa|gar_(ada|puf))$/; // katalogdan eklenince odanın ortasına konur
export const barTasma = m => Math.min(250, Math.max(120, m.d - 450)); // bar tablasının konuklara doğru taşması
export const kadehRayi = W => Math.max(1, Math.floor(W / 105)); // yan yana kadeh sırası
export const calismaKotu = m => m.tip === 'duk_resepsiyon' ? Math.min(m.kot || 750, m.h - 150) : m.h; // çalışanın oturduğu tablanın üst yüzü
export const UST_GOZ = 300; // resepsiyonda müşteri tarafındaki yüksek tablanın altındaki gözün derinliği
// Yatak ölçüleri (cm): en × boy. Bazanın eni yatağın eni, derinliği yatağın boyu + 20 mm'dir; ranzada merdiven ve iki baş levhası eklenir
export const YATAK_OLCULERI = ['90x190', '90x200', '100x200', '120x200', '140x190', '140x200', '150x200', '160x200', '180x200'];
export const RANZA_MERDIVEN = 80; // merdivenin yatağın dışına taşan payı (modülün genişliğine dahildir)
// Dolaba kapanan duvar yatağı. Yatağın kasası ön panele bağlıdır; ikisi birlikte yanlardaki pivotun (py, pz) çevresinde 90° öne iner.
// ix, iy: kasanın içinin köşesi, iw × ih: kasanın içi, zf: ön panelin arka yüzü, zd: kasanın arka kenarı, alt: yatak açıkken ön panelin yerden yüksekliği
export const duvarYatakMi = m => m?.tip === 'gen_duvaryatak';
const DY = { alt: 80, py: 260, on: 70, pay: 10, ust: 25, kusak: 80, bosluk: 10 };
export function duvarYatakOlcu(m) {
  const K = KAPAK_K, { w, h, d } = m, zf = d - K, kal = Math.max(80, Number(m.yatakKal) || 200), pz = d - DY.on, ustu = h - T - 4;
  return { K, kal, zf, zd: zf - DY.kusak - T - 60, ix: T + DY.pay + K, iy: DY.alt + K, iw: w - 2 * (T + DY.pay + K), ih: h - T - DY.ust - DY.alt - 2 * K, py: DY.py, pz, y0: DY.alt, ustu, zy: zf - DY.kusak - T - kal,
    alt: DY.py - DY.on, erim: pz + ustu - DY.py, yuzu: DY.py - DY.on + K + DY.kusak + T + kal, yatay: m.yatakYon === 'yatay' };
}
// Dolabın en az derinliği: yatağın alt arka köşesi dönerken arkalığa değmesin
export const duvarYatakDerin = m => Math.ceil(Math.max(DY.on + IC + 8 + Math.hypot(DY.py - DY.alt - KAPAK_K - DY.bosluk / 2, Math.max(80, Number(m.yatakKal) || 200) + KAPAK_K + DY.kusak + T - DY.on), KAPAK_K + DY.kusak + T + Math.max(80, Number(m.yatakKal) || 200) + IC + T + 8));
// Hareketli kısmın yatak hariç ağırlığı (kg): kaldırma takımı buna göre seçilir
export const duvarYatakAgirlik = m => Math.round(parcalar(m).filter(q => q.ac && (q.mat === 'govde' || q.mat === 'kapak')).reduce((t, q) => t + q.sx * q.sy * q.sz / 1e9 * 720, 0));
export const DIS_OLUR = new Set(['alt_kapak', 'alt_cekmece', 'alt_evye', 'alt_ocak', 'alt_mangal', 'alt_buzalti']); // dış mekâna uyarlanabilen alt dolaplar
export const MANGAL_YUK = 260; // gömme mangalın tezgahın altında kalan boyu
export const kitapMerMi = m => m?.tip === 'sal_kitapmer';
// Raylı merdiven: ry rayın ortası (yerden), zu ve za yan tahtanın üstte ve altta başladığı yer, ze yatay kesiti, boy gerçek boyu, aci yerle açısı; n basamak, araları s
export function kitapMerOlcu(m) {
  const EN = 100, gen = Math.min(420, m.w), ry = m.h - 110, zu = 55, H = m.h - 15; let ze = EN, za = m.d - ze;
  for (let i = 0; i < 4; i++) { ze = EN * Math.hypot(H, za - zu) / H; za = Math.max(zu, m.d - ze); }
  const n = Math.max(2, Math.ceil(ry / 280) - 1), yer = Math.min(100, Math.max(0, Number(m.merYer) || 0));
  return { EN, gen, ry, zu, za, ze, H, boy: Math.hypot(H, za - zu), aci: Math.atan2(H, za - zu) * 180 / Math.PI, n, s: ry / (n + 1), x: Math.round((m.w - gen) * yer / 100) };
}
export const lambriMi = m => m?.tip === 'gen_baslik' || m?.tip === 'sal_lambri' || m?.tip === 'sal_lambriyarim';
export const DOSEME_RENK = { bej: ['Bej', '#cdbfa9'], gri: ['Gri', '#9b9c9e'], antrasit: ['Antrasit', '#55585d'], lacivert: ['Lacivert', '#3b4a63'], yesil: ['Haki yeşil', '#6f7a63'], taba: ['Taba', '#9c6b45'], bordo: ['Bordo', '#6e3a3f'], krem: ['Krem', '#e9e1d3'] };
export const SUNGER = 30; // döşeme panosunun sünger ve kumaş kalınlığı
export const LAMBRI_AD = { doseme: 'döşemeli', '': 'çıtalı', duz: 'düz', kaset: 'çerçeveli' };
export const lambriDerin = m => m.lamTip === 'doseme' ? 3 * T + SUNGER : (m.lamTip === 'duz' ? 1 : 2) * KAPAK_K + T; // altlık çıtası ve levhalarla en az kalınlık
// Lambrinin altında kalan priz ve anahtarlar: ortası, lambriye karşıdan bakınca sol alt köşesinden (mm; sol ve ön duvarda x karşıdan bakanın sağından başlar)
export const lambriPrizleri = (m, moduller) => m.duvar === 'ada' ? [] : moduller.filter(o => (o.tip === 'priz' || o.tip === 'anahtar') && o.duvar === m.duvar && o.x + o.w > m.x && o.x < m.x + m.w && o.y + o.h > m.y && o.y < m.y + m.h)
  .map(o => ({ id: o.id, ad: TANIM[o.tip].ad, x: Math.round(m.duvar === 'sol' || m.duvar === 'on' ? m.x + m.w - o.x - o.w / 2 : o.x + o.w / 2 - m.x), y: Math.round(o.y + o.h / 2 - m.y) })).sort((a, b) => a.x - b.x || a.y - b.y);
const yatakPay = m => duvarYatakMi(m) ? [2 * (T + DY.pay + KAPAK_K) + DY.bosluk, T + DY.ust + DY.alt + 2 * KAPAK_K + DY.bosluk] : m.tip === 'gen_ranza' ? [RANZA_MERDIVEN, 40] : m.tip === 'gen_yuksek' ? [40, 40 + YUKSEK_MERDIVEN] : m.tip === 'gen_yeryatak' ? [58, 40] : [0, 20];
export const yatakSecenekleri = m => m.tip === 'gen_ranza' || m.tip === 'gen_yuksek' || m.tip === 'gen_yeryatak' || (duvarYatakMi(m) && m.yatakYon === 'yatay') ? YATAK_OLCULERI.slice(0, 4) : YATAK_OLCULERI;
export function yatakOlcusu(m) { if (m.tip === 'gen_yuksek') m = { ...m, w: m.d, d: m.w }; const [a, b] = yatakPay(m), D = duvarYatakMi(m), en = (m.w - a) / 10, boy = ((D ? m.h : m.d) - b) / 10, o = D && m.yatakYon === 'yatay' ? boy + 'x' + en : en + 'x' + boy; return yatakSecenekleri(m).includes(o) ? o : ''; }
export function yatakOlcuVer(m, o) { if (m.tip === 'gen_yuksek') { const y = { tip: 'gen_yuksek' }, [a, b] = yatakPay(y), [en, boy] = String(o).split('x').map(Number); if (en > 0 && boy > 0) { m.d = en * 10 + a; m.w = boy * 10 + b; } return; } const [a, b] = yatakPay(m), [en, boy] = String(o).split('x').map(Number); if (en > 0 && boy > 0) { const Y = duvarYatakMi(m) && m.yatakYon === 'yatay'; m.w = (Y ? boy : en) * 10 + a; m[duvarYatakMi(m) ? 'h' : 'd'] = (Y ? en : boy) * 10 + b; } }
// Bazanın altı: '' sandıklı (kaldırma takımlı) | 'sag' | 'sol' | 'iki' yana açılan çekmeceli. m.cekmece 1 ise çekmece yalnızca ayak tarafındadır
export const cekmeceliBazaMi = m => (m?.tip === 'gen_yatak' || m?.tip === 'gen_cift') && !!m.bazaTip;
export const bazaYanlari = m => !cekmeceliBazaMi(m) ? [] : m.bazaTip === 'iki' && m.w >= 1400 ? ['sag', 'sol'] : [m.bazaTip === 'sol' ? 'sol' : 'sag'];
// Yana bakan bölümün parçaları (cephe: 'x+' | 'x-'): bölüme karşıdan bakınca düz dolap gibi ölçülür. Kesim ve işleme hesabı bu yerel okumayı kullanır.
export const yerelModul = m => ({ ...m, w: m.d, d: m.w });
export function yerelCephe(q, m) {
  const art = q.cephe === 'x+', n = o => ({ ...o, x: art ? m.d - (o.z ?? 0) : o.z ?? 0, z: art ? o.x : m.w - o.x });
  return { ...q, x: art ? m.d - q.z - q.sz : q.z, z: art ? q.x : m.w - q.x - q.sx, sx: q.sz, sz: q.sx, cephe: undefined, bakis: undefined,
    ...(q.ekDelik ? { ekDelik: q.ekDelik.map(n) } : null), ...(q.delikler ? { delikler: q.delikler.map(n) } : null) };
}
export const geriCephe = ([x, y, z, sx, sy, sz], cephe, m) => cephe === 'x+' ? [z, y, m.d - x - sx, sz, sy, sx] : [m.w - z - sz, y, x, sz, sy, sx];
export const YATAK_KOT = 320; // bazanın üst kenarı (yatağın altı)
// Çalışma masasının çekmeceli bölümleri (keson): [[x0, genişlik]]; diz boşluğu en az 600 mm kalacak kadar geniş
export function masaKesonlari(m) {
  if (m.tip === 'gen_lkose') return m.keson ? masaKesonlari({ ...m, tip: 'gen_masa', keson: m.korYon === 'sag' ? 'sol' : 'sag' }) : []; // köşenin karşı ucunda
  const n = m.keson === 'iki' ? 2 : m.keson === 'sol' || m.keson === 'sag' ? 1 : 0, en = n ? Math.min(450, Math.floor((m.w - T - 600) / n)) : 0;
  if (en < 280) return [];
  return m.keson === 'iki' ? [[0, en], [m.w - en, en]] : [[m.keson === 'sol' ? 0 : m.w - en, en]];
}

// Tezgahın üstüne oturan yarım boy dolaplar. TEZGAH_PAYI: alttaki kapak ve çekmecenin tezgaha sürtmemesi için kapak boşluğuna eklenen pay
export const tezgahUstuMu = m => /^ust_tz_/.test(m?.tip || '');
export const TEZGAH_PAYI = 3;
export const RAF_MALZEME = { 0: 'Levha (gövde malzemesi)', 1: 'Cam (8 mm temperli)' };
export const CAM_RAF_K = 8; // cam raf: temperli cam kalınlığı (raf pimine oturur)
// Tezgah üstü dolabın kotunu altındaki tezgaha göre ayarlar; üst kenarı yerinde kalır. Altta tezgahlı dolap yoksa m'nin kotu değişmez.
// duvar ve x verilmezse modülün kendi yeri; x null ise duvardaki ilk tezgahlı dolap esas alınır. Dönen: { y, h }
export function tezgahaOturt(m, moduller, duvar = m.duvar, x = m.x) {
  const ayni = moduller.filter(o => o.id !== m.id && o.duvar === duvar && o.duvar !== 'ada' && TANIM[o.tip]?.tezgah && !['panel_yan', 'dolgu'].includes(o.tip));
  const alt = (x == null ? null : ayni.find(o => o.x < x + m.w - 5 && o.x + o.w > x + 5)) || (x == null ? ayni[0] : null);
  if (!alt) return { y: m.y, h: m.h };
  const y = alt.y + alt.h + TEZGAH_K, h = m.y + m.h - y;
  return h >= 300 ? { y, h } : { y, h: m.h };
}

// Kavisli kapama: R kavis yarıçapı, a ön yüzdeki, b yandaki düz bölüm, n kaburga (üst, alt ve en çok 400 mm arayla ortadakiler)
export function kavisOlcu(m) {
  const R = Math.min(m.w, m.d);
  return { R, a: m.w - R, b: m.d - R, n: Math.max(2, Math.ceil(m.h / 400) + 1), yay: Math.round(R * Math.PI / 2) };
}
// Kaburgalar: kavis yüzünün yapıştığı gövde levhaları. Kutu dış ölçüdür; dis: [[x, z], …] kavisli dış hat (modülün ekseninde, 10 mm'lik kirişlerle)
export function kavisKaburga(m) {
  const { R, a, b, n } = kavisOlcu(m), K = KAPAK_K, r = R - K, sx = m.w - K, sz = m.d - K, c = v => m.korYon === 'sol' ? m.w - v : v;
  if (r < 20) return [];
  const dis = [[0, 0], [sx, 0]], s = Math.max(6, Math.ceil(r * Math.PI / 2 / 10));
  for (let i = 0; i <= s; i++) { const t = Math.PI / 2 * i / s, q = [a + r * Math.cos(t), b + r * Math.sin(t)]; if (Math.hypot(q[0] - dis.at(-1)[0], q[1] - dis.at(-1)[1]) > 1) dis.push(q); }
  if (a > 1) dis.push([0, sz]);
  return Array.from({ length: n }, (_, i) => ({ ad: 'Kavis kaburgası', x: m.korYon === 'sol' ? K : 0, y: (m.h - T) * i / (n - 1), z: 0, sx, sy: T, sz, mat: 'govde', tur: 'govde', dis: dis.map(([x, z]) => [c(x), z]) }));
}
// Yerde duran, tezgah altı boyundaki kavisli kapamanın üstünde tezgah vardır
// Kavisli bitiş dolabının tablaları ve rafı: yan panelden başlar, önü kavislidir. Kutu dış ölçüdür; dis: [[x, z], …] dış hat; on: bantlanan ön kenarın boyu (mm)
export function kavisLevha(m) {
  if (!DOLAP_KURAL || !/^(alt|ust)_kavis/.test(m.tip)) return [];
  const { w, d, h } = m, { R, a, b } = kavisOlcu(m), Y0 = m.tip === 'alt_kavis' ? BAZA : 0, sol = m.korYon === 'sol', c = v => sol ? w - v : v;
  const levha = (ad, y, x0, z0, cx, cz, rx, rz, kisa) => { // kisa: kavis yanındaki kısa yan panel (x, z'ye kadar)
    const son = cx + rx, dis = kisa ? [[x0, z0], [kisa[0], z0], [kisa[0], kisa[1]], [son, kisa[1]]] : [[x0, z0], [son, z0]], s = Math.max(6, Math.ceil(Math.max(rx, rz) * Math.PI / 20)); let on = 0;
    const ek = (x, z, yay) => { const p = dis.at(-1), u = Math.hypot(x - p[0], z - p[1]); if (u > 0.5) { dis.push([x, z]); if (yay) on += u; } };
    ek(son, cz, false);
    for (let i = 1; i <= s; i++) { const t = Math.PI / 2 * i / s, x = cx + rx * Math.cos(t), z = cz + rz * Math.sin(t); if (x <= x0) { const k = Math.min(1, (x0 - cx) / rx); ek(x0, cz + rz * Math.sqrt(1 - k * k), true); break; } ek(x, z, true); }
    if (dis.at(-1)[0] > x0 + 0.5) ek(x0, dis.at(-1)[1], true);
    const sz = Math.max(...dis.map(p => p[1])) - z0, sx = son - x0;
    return { ad, x: sol ? w - son : x0, y, z: z0, sx, sy: T, sz, mat: 'govde', tur: 'govde', on, dis: dis.map(([x, z]) => [c(x), z]) };
  };
  const kisa = b > 0.5 ? [w - T, b] : null, l = [levha('Alt tabla', Y0, T, 0, a, b, R, R, kisa), levha('Üst tabla', h - T, T, 0, a, b, R, R, kisa)], ic = KOSE_KURAL && ARK_KANAL ? IC : ARK, cx = Math.max(a, T + 1), cz = Math.max(b, ic);
  for (let i = 1; i <= (m.raf || 0); i++) l.push(levha('Raf', Y0 + T + (h - Y0 - 2 * T) * i / (m.raf + 1), T + 1, ic, cx, cz, a + R - 20 - cx, b + R - 20 - cz, null));
  return l;
}
export const kavisTezgahi = m => m.tip === 'kapama_kavis' && m.y === 0 && m.h <= 1000;
export const PANEL_TIP = new Set(['panel_yan', 'panel_yatay', 'dolgu', 'kapama_kavis']); // tek levhalık bitiş parçaları: ölçüleri küçük olabilir

let sayac = 0;
export function yeniKimlik() {
  sayac += 1;
  return 'm' + Date.now().toString(36) + sayac.toString(36);
}

// Katalogdaki standart ölçüler projenin etkin standardına çevrilir: katalogda başlangıç standardındaki değeri taşıyan ölçü
// (alt dolap yüksekliği ve derinliği, üst dolap yüksekliği, derinliği ve kotu, boy dolap yüksekliği) etkin değeri alır,
// kendine özgü ölçüler (cihaz, mutfak dışı mobilya) olduğu gibi kalır. Böylece başka ölçüyle çalışan ya da önceki ölçülerle
// kaydedilmiş projeye eklenen dolap o projenin ölçüsünde gelir.
function standartOlcu(k) {
  const V = STANDART_VARSAYILAN, es = (v, std, etkin) => v === std ? etkin : v;
  let { w, h, d, y, kol } = k;
  const kavis = k.tip.includes('kavis');
  if (k.sinif === 'alt') {
    h = es(h, V.baza + V.altGovde, BAZA + ALT_GOVDE);
    d = k.tip.startsWith('panel_ya') || k.tip === 'kapama_kavis' ? es(d, V.altDerin + V.kapak + 2, ALT_DERIN + KAPAK_K + 2) : es(d, V.altDerin, ALT_DERIN); // yan panel kapağı da örter
    kol = es(kol, V.altDerin, ALT_DERIN);
    if (kavis) w = es(w, V.altDerin, ALT_DERIN);
  } else if (k.sinif === 'ust') {
    h = es(h, V.ustYuk, UST_YUK);
    d = d === V.ustDerin ? UST_DERIN : es(d, V.altDerin, ALT_DERIN); // buzdolabı üstü dolap alt dolap derinliğindedir
    kol = es(kol, V.ustDerin, UST_DERIN);
    if (kavis) w = es(w, V.ustDerin, UST_DERIN);
    if (/^ust_tz_/.test(k.tip)) { y = BAZA + ALT_GOVDE + TEZGAH_K; h = Math.max(300, UST_HAT - y); } // tezgahın üstünden genel yüksekliğe
    else if (y === V.ustKot) y = UST_KOT;                                  // üst dolap standart kota konur
    else if (k.tip === 'ust_tepe') y = UST_HAT;                       // tepe dolabı genel yüksekliğin üstünde başlar
    else if (k.tip === 'ust_mikro') y = UST_HAT - h;                  // üst kenarı genel yükseklikte
    else if (k.tip === 'ust_buzustu') h = Math.max(150, UST_HAT - y); // buzdolabının üstünden genel yüksekliğe
  } else if (k.sinif === 'boy') {
    h = es(h, V.ustHat, UST_HAT); d = es(d, V.altDerin, ALT_DERIN);
  }
  return { w, h, d, y, kol };
}

export function yeniModul(tip) {
  const k = TANIM[tip], o = standartOlcu(k);
  const m = { id: yeniKimlik(), tip, duvar: 'arka', x: 0, z: 0, rot: 0,
    w: o.w, h: o.h, d: o.d, y: o.y, kulp: 'cubuk', mentese: 'sol',
    govdeRenk: null, kapakRenk: null };
  if (k.kapak != null) m.kapak = k.kapak;
  if (k.cekmece != null) m.cekmece = k.cekmece;
  if (k.raf != null) m.raf = k.raf;
  if (k.korYon) m.korYon = k.korYon;
  if (k.kol) m.kol = o.kol;
  if (k.derin) m.derin = k.derin;
  if (OZEL_VARSAYILAN[tip]) m.satirlar = OZEL_VARSAYILAN[tip].map(s => ({ ...s }));
  if (k.ek) Object.assign(m, k.ek);
  if (k.agac) Object.assign(m, JSON.parse(JSON.stringify(k.agac)), { ozelSurum: 2 });
  return m;
}

// Özel modül: bölmeler alttan üste sıralanır. Her bölmenin türü ve (istenirse) yüksekliği vardır;
// yüksekliği boş bırakılan bölmeler kalan yeri eşit paylaşır.
export const OZEL_TURLER = { sabit: 'Sabit ön (açılmaz)', gecit: 'Sabit ön, hayvan geçişli', acik: 'Açık (raf)', kapak1: 'Tek kapak', kapak2: 'Çift kapak', cam1: 'Camlı tek kapak', cam2: 'Camlı çift kapak', cam: 'Camlı kapak (genişliğe göre)', cekmece: 'Çekmece',
  ayna1: 'Aynalı tek kapak', ayna2: 'Aynalı çift kapak', devrik: 'Devrik kapak (ayakkabılık)', duser: 'Düşer kapak (aşağı açılır)', kalkar: 'Kalkar kapak (yukarı açılır)' };
// Modülün tamamını örten sürgülü kapak (m.onYuz): [ad, kapak sayısı, aynalı kapağın sırası (yoksa -1)]
export const SURGULER = { surgu2: ['Sürgülü 2 kapak', 2, -1], surgu2a: ['Sürgülü 2 kapak, biri aynalı', 2, 1], surgu3: ['Sürgülü 3 kapak', 3, -1], surgu3a: ['Sürgülü 3 kapak, ortası aynalı', 3, 1] };
// Sürgü payları (mm). derin: rayların gövdenin önünde kapladığı derinlik (atölyenin ray dolap ayarı: 600 gövdede 520 raf ve dikme);
// ust, alt: ray yükseklikleri; binme: kapakların birbirinin üstüne binmesi; giren: kapağın üst raya girmesi; profil: yan tutamak profilinin yüz genişliği
export const SURGU_OLCU = { derin: 80, ust: 40, alt: 12, binme: 30, giren: 22, profil: 26 };
export const surguluMu = m => !!SURGULER[m?.onYuz];
// Kapağı içeri giren dolap (cepli): iki kapak 90° açılır, sonra gövdenin iki yanındaki cebe kayıp kaybolur. Cebin net eni (m.cepPay) hazır ray
// takımına göredir. Kulp cebe sığmaz; kapaklar bas-aç ya da kenardan tutulur. Dönen: { net, dik (cep dikmesinin ortası), lw (kapağın eni), sigar (kapağın sığdığı derinlik) }
export const CEPLI = { cep2: 'Yana girip kaybolan 2 kapak' };
export const cepliMi = m => !!CEPLI[m?.onYuz];
export const cepOlcu = m => { const net = Math.min(200, Math.max(40, Number(m.cepPay) || 70)); return { net, dik: T + net + T / 2, lw: (m.w - 4 * B) / 2, sigar: m.d - IC }; };
// Sürgülü dolapta kapakların açabildiği yerler: [[x0, x1], …] (modülün içinde, soldan). Çekmeli donanım bunlardan birinin içinde kalmalıdır.
export function surguAcikliklari(m) {
  const n = SURGULER[m.onYuz][1], b = SURGU_OLCU.binme, dw = (m.w - 2 * T + (n - 1) * b) / n;
  return Array.from({ length: n }, (_, i) => [T + i * (dw - b) + (i ? b : 0), T + (i + 1) * (dw - b) + (i === n - 1 ? b : 0)]);
}
export const AYNA_K = 4; // ayna camı kalınlığı
// Bölmenin içine takılan donanım (bölmenin don alanı; iç çekmecede sayı donAdet)
export const IC_DONANIM = { cekmece: 'İç çekmece', pantolon: 'Pantolonluk (çekmeli)', ayakkabi: 'Ayakkabılık teli (çekmeli)', tel: 'Tel sepet (çekmeli)', sepet: 'Kirli çamaşır sepeti', cekaski: 'Çekmeli askı (öne doğru)',
  asansor: 'Askı asansörü', kravat: 'Kravat ve kemer askısı', kanca: 'Askı kancaları', utu: 'Ütü masası (katlanır)', kasa: 'Çelik kasa', makine: 'Çamaşır makinesi', somine: 'Elektrikli şömine',
  firin: 'Ankastre fırın', mikro: 'Ankastre mikrodalga', kahve: 'Ankastre kahve makinesi', tepsi: 'Tepsilik (dikmeli)',
  sisecapraz: 'Şişelik (çapraz)', sisekare: 'Şişelik (yatay gözlü)', kadeh: 'Kadeh askısı' };
// Bölmeye takılan cihaz ve ahşap düzenler: hırdavat listesinde yer almaz (cihazı müşteri alır, tepsiliğin dikmeleri kesim listesindedir)
const RAFLI_CIHAZ = new Set(['firin', 'mikro', 'kahve']); // rafa oturan ankastre cihazlar
export const IC_CIHAZ = new Set(['makine', 'somine', 'firin', 'mikro', 'kahve']);
export const tepsiSayisi = W => Math.max(1, Math.min(8, Math.round(W / 110) - 1)); // tepsiliğin dikme sayısı: aralar yaklaşık 9–10 cm
// Çekmeli tel donanımın kat sayısı (H: bölmenin net yüksekliği); ötekiler tek takımdır
export const donKat = (don, H) => don === 'ayakkabi' ? Math.max(1, Math.floor(H / 220)) : don === 'tel' ? Math.max(1, Math.round(H / 320)) : 1;
// Sürgülü dolabın sütunlarını kapakların açtığı yerlere göre ayarlar (sütun sayısı kapak sayısı kadarsa); genişlik değişince çağrılır
export function surguUyarla(m) {
  if (!surguluMu(m) || !Array.isArray(m.satirlar)) return m;
  const ac = surguAcikliklari(m), sira = m.satirlar.find(s => s.sutunlar?.length === ac.length);
  if (!sira || ac[0][1] < 250) return m;
  // ortadaki sütunda çekmeli donanım varsa dikmeler orta kapağın açtığı yerin dışına alınır
  const ic = ac.length > 2 ? JSON.stringify(sira.sutunlar[1]) : '', orta = !!ic && ([...IC_CEKMELI].some(d => ic.includes(`"don":"${d}"`)) || [...ic.matchAll(/"g":"(a\d{3})"/g)].some(q => aksCekmeli({ g: q[1] })));
  sira.sutunlar.forEach((s, i) => { if (i === 0 || (i === ac.length - 1 && i > 1)) s.w = orta ? Math.ceil(ac[1][0] - T / 2) : Math.floor(ac[0][1]); });
  return m;
}
export const IC_CEKMELI = new Set(['cekmece', 'pantolon', 'ayakkabi', 'tel', 'sepet']); // kapağın ardından öne çekilir: kapak geniş açılı menteşe ister
// Lavabo (m.lavabo): [ad, lavabo sayısı, tezgahlı mı]
export const gommeLavabo = m => !!LAVABOLAR[m.lavabo] && !m.lavabo.endsWith('canak'); // teknesi dolabın içine inen lavabo
export const LAVABOLAR = { etajer: ['Etajerli lavabo', 1, false], cift: ['Etajerli çift lavabo', 2, false], canak: ['Tezgah üstü çanak lavabo', 1, true], ciftcanak: ['Tezgah üstü çift çanak lavabo', 2, true], gomme: ['Tezgah altı lavabo', 1, true] };
// Levhanın içinden kesilen boşluk (q.bosluk: [{ ac, hat }]): hat parçanın sol alt köşesinden, dik duran ön parçada x–y, yan parçada z–y, yatay parçada x–z
export const gecitOlcu = m => ({ en: Math.max(120, Number(m.gecitEn) || 200), boy: Math.max(150, Number(m.gecitBoy) || 260) }); // kedi ya da köpek geçişi: üstü yuvarlak kapı
const kemerHat = (x, y, en, boy) => { const r = Math.min(en / 2, boy), n = 16; return [[x, y], [x + en, y], ...Array.from({ length: n + 1 }, (_, i) => [x + en / 2 + en / 2 * Math.cos(Math.PI * i / n), y + boy - r + r * Math.sin(Math.PI * i / n)])]; };
const daireHat = (x, y, r) => Array.from({ length: 32 }, (_, i) => [x + r * Math.cos(Math.PI * i / 16), y + r * Math.sin(Math.PI * i / 16)]);
export const kapCapi = m => Math.max(80, Math.min(Number(m.kapCap) || 180, m.w / 2 - 60, m.d - 100)); // mama kabının tabladaki deliği
export function basamakOlcu(m) { // kedi yolu: n basamak, eşit adımla yükselir
  const n = Math.max(2, Math.min(10, Math.round(Number(m.basamak) || 5))), en = Math.max(250, Math.min(m.w, Number(m.basamakEn) || 420));
  return { n, en, dx: (m.w - en) / (n - 1), dy: (m.h - KAPAK_K) / (n - 1) };
}
export const UST_CAM = 8; // takı adasının cam üstü
export const USTLER = { tabla: 'Üst tabla (kapak malzemesi)', minder: 'Oturma tablası ve minder', cam: 'Cam üst (çekmecenin içi görünür)' }; // m.ustu
// Bölmeyi örten ön yüzün kapak sayısı (camlı kapakta genişlik 600 mm ve üstünde çift); ön yüzü kapak olmayan türde 0
export const ozelKapakSayisi = (tur, genislik) => SURGULER[tur] ? SURGULER[tur][1] : CEPLI[tur] ? 2 : tur === 'duser' || tur === 'kalkar' || tur === 'kapak1' || tur === 'cam1' || tur === 'ayna1' ? 1 : tur === 'kapak2' || tur === 'cam2' || tur === 'ayna2' ? 2 : tur === 'cam' ? (genislik >= 600 ? 2 : 1) : 0;
export const ISARETLER = new Set(['not_yazi', 'olcu_cizgi']);
const OZEL_VARSAYILAN = {
  ozel_alt: [{ tur: 'kapak1' }, { tur: 'cekmece', h: 180 }],
  ozel_ust: [{ tur: 'kapak1' }, { tur: 'acik', h: 250 }],
  ozel_boy: [{ tur: 'kapak1', h: 760 }, { tur: 'acik', h: 400 }, { tur: 'kapak1' }],
};
// Bir sıradaki bölmelerin boyları: ölçüsü verilenler korunur, boş bırakılanlar kalanı eşit paylaşır, son bölme kalanı alır.
// Sığmayan ölçüler orantılı küçülür (ölçüsüz her bölmeye en az 80 mm kalır). anahtar: satırda 'h', sütunda 'w'.
export function ozelPaylas(liste, toplam, anahtar) {
  let sabit = 0, oto = 0;
  for (const s of liste) { if (s?.[anahtar] > 0) sabit += s[anahtar]; else oto++; }
  const oran = sabit > toplam - oto * 80 ? Math.max(0.05, (toplam - oto * 80) / sabit) : 1;
  const otoB = oto ? (toplam - sabit * oran) / oto : 0;
  const out = [];
  let t = 0;
  liste.forEach((s, i) => { const v = i === liste.length - 1 ? toplam - t : (s?.[anahtar] > 0 ? s[anahtar] * oran : otoB); out.push(v); t += v; });
  return out;
}
// Dönen: [{ y, h, tur }]  y: modülün altından bölmenin altına (baza dahil). Yalnızca en dıştaki (üst üste) bölmeler.
export function ozelSatirlar(m) {
  const taban = TANIM[m.tip].sinif !== 'ust' && m.y === 0 && !TABANSIZ.has(m.tip) ? BAZA : 0;
  const liste = (Array.isArray(m.satirlar) && m.satirlar.length ? m.satirlar : [{ tur: 'kapak1' }]).slice(0, OZEL_SINIR.cocuk);
  const ic = Math.max(100, m.h - taban), boy = ozelPaylas(liste, ic, 'h');
  const out = [];
  let y = taban;
  liste.forEach((s, i) => { out.push({ y, h: i === liste.length - 1 ? m.h - y : boy[i], tur: OZEL_TURLER[s?.tur] ? s.tur : 'acik' }); y += boy[i]; });
  return out;
}

// Özel modülün bölme ağacı (tasarım tahtası): m.satirlar alttan üste satırlardır. Bir satır yan yana bölünürse sutunlar listesi olur
// (soldan sağa, genişliği w); bir sütun yeniden üst üste bölünürse onun da satirlar listesi olur, böyle sürer. Bölünmemiş bölme bir hücredir:
//   tur     ön yüzü (OZEL_TURLER)          raf    hareketli raf sayısı (çekmecede yok)     aski   askı borusu (bölmenin üstünde)
//   camRaf  1: bölmenin rafları cam, 0: levha (yoksa modülün ayarı, m.camRaf)
//   adet    çekmece sayısı (çekmecede)     mentese  tek kapakta menteşe yönü ('sol' | 'sag'; yoksa modülün ayarı)
// Bölünmüş bölmede (ve modülün kendisinde, m.onYuz) onYuz verilirse tek ön yüz bütün alt bölmeleri örter (gardırop, kiler): alt bölmeler
// yalnızca iç düzendir (raf, askı, ara tabla, dikme), kendi ön yüzleri çizilmez. levhasiz: bölmeyle öncekinin arasında ara tabla ya da dikme
// yoktur, yalnızca ön yüz bölünür (üst üste iki kapaklı kiler).
export const OZEL_SINIR = { cocuk: 8, derin: 4, hucre: 48 };
const ozelCocuk = l => (Array.isArray(l) ? l.filter(s => s && typeof s === 'object') : []).slice(0, OZEL_SINIR.cocuk);
const OZEL_ON = new Set(['kapak1', 'kapak2', 'cam1', 'cam2', 'cam', 'ayna1', 'ayna2']);
const ozelCoklu = tur => tur === 'cekmece' || tur === 'devrik'; // bir bölmede üst üste birden çok ön
// Hücre, bölücü ve ön yüzler, ağaçtaki sırasıyla. Ölçüler modülün ön yüzündedir: x soldan, y alttan (baza dahil); bölme sınırları bölücü
// levhanın ortasından geçer, dış sınırlar gövdenin dış yüzüdür. yol: bölmenin ağaçtaki yeri ('2' üçüncü satır, '2.1' onun ikinci sütunu; '' modül).
//   hücre:  { hucre: true, x0, x1, y0, y1, ic: { x0, x1, y0, y1 } (levhaların arasındaki net boşluk), tur, kapak, raf, aski, adet, mentese, ortulu, yol }
//   bölücü: { bolucu: 'yatay', x0, x1, y, ic0, ic1, levha, ortulu, yol } (ara tabla) | { bolucu: 'dikey', y0, y1, x, ic0, ic1, levha, ortulu, yol } (dikme)
//           ic0–ic1 levhanın boyu; bölücünün yolu ondan sonra gelen bölmenin yoludur (o bölmenin altındaki ya da solundaki sınır)
//   ön yüz: { on: true, x0, x1, y0, y1, tur, kapak, mentese, yol } (birden çok bölmeyi örten kapak)
// bolgeler: her bölmenin (bölünmüş olanlar dahil) sınırları ve kenarlarındaki levha payı { x0, x1, y0, y1, kl, kr, kb, kt }
export function ozelYerlesim(m) {
  const taban = TANIM[m.tip].sinif !== 'ust' && m.y === 0 && !TABANSIZ.has(m.tip) ? BAZA : 0;
  const ogeler = [], bolgeler = {};
  let hucre = 0;
  const gez = (liste, yon, R, yol, derin, ortulu) => {
    const dik = yon === 'y', boy = ozelPaylas(liste, dik ? R.y1 - R.y0 : R.x1 - R.x0, dik ? 'h' : 'w');
    let a = dik ? R.y0 : R.x0, kOnce = dik ? R.kb : R.kl;
    liste.forEach((s, i) => {
      const son = i === liste.length - 1, b = son ? (dik ? R.y1 : R.x1) : a + boy[i], y = [...yol, i], ad = y.join('.');
      const ustCihaz = !son && dik && CIHAZ_KURAL && RAFLI_CIHAZ.has(liste[i + 1].don) && !RAFLI_CIHAZ.has(s.don); // cihaz rafın üstüne oturur: raf ek yerinin altında kalır, niş daralmaz
      const kSonra = son ? (dik ? R.kt : R.kr) : liste[i + 1].levhasiz ? 0 : ustCihaz ? T : T / 2;
      if (i) ogeler.push(dik ? { bolucu: 'yatay', ...(CIHAZ_KURAL && RAFLI_CIHAZ.has(s.don) && !RAFLI_CIHAZ.has(liste[i - 1].don) ? { kay: T / 2 } : null), ...(CIHAZ_KURAL && (RAFLI_CIHAZ.has(s.don) || RAFLI_CIHAZ.has(liste[i - 1].don)) ? { hava: true } : null), x0: R.x0, x1: R.x1, y: a, ic0: R.x0 + R.kl, ic1: R.x1 - R.kr, levha: !s.levhasiz, ortulu, yol: ad }
        : { bolucu: 'dikey', y0: R.y0, y1: R.y1, x: a, ic0: R.y0 + R.kb, ic1: R.y1 - R.kt, levha: !s.levhasiz, ortulu, yol: ad });
      const C = dik ? { x0: R.x0, x1: R.x1, y0: a, y1: b, kl: R.kl, kr: R.kr, kb: kOnce, kt: kSonra } : { x0: a, x1: b, y0: R.y0, y1: R.y1, kl: kOnce, kr: kSonra, kb: R.kb, kt: R.kt };
      bolgeler[ad] = C;
      const alt = ozelCocuk(dik ? s.sutunlar : s.satirlar);
      const mentese = s.mentese === 'sol' || s.mentese === 'sag' ? s.mentese : null;
      const tekIc = alt.length === 1 && ozelCocuk(dik ? alt[0].satirlar : alt[0].sutunlar).length >= 2; // tek sütun içinde üst üste bölmeler: bir kapağın arkasına iki ayrı göz kurmak için
      if ((alt.length >= 2 || tekIc) && derin < OZEL_SINIR.derin && hucre + alt.length <= OZEL_SINIR.hucre) {
        const on = !ortulu && OZEL_ON.has(s.onYuz) ? s.onYuz : null;
        if (on) ogeler.push({ on: true, x0: C.x0, x1: C.x1, y0: C.y0, y1: C.y1, tur: on, kapak: ozelKapakSayisi(on, C.x1 - C.x0), mentese, yol: ad, kulpYer: s.kulpYer });
        gez(alt, dik ? 'x' : 'y', C, y, derin + 1, ortulu || !!on);
      } else {
        hucre++;
        const tur = OZEL_TURLER[s.tur] ? s.tur : 'acik';
        ogeler.push({ hucre: true, x0: C.x0, x1: C.x1, y0: C.y0, y1: C.y1, ic: { x0: C.x0 + C.kl, x1: C.x1 - C.kr, y0: C.y0 + C.kb, y1: C.y1 - C.kt },
          tur, kapak: ortulu ? 0 : ozelKapakSayisi(tur, C.x1 - C.x0), yol: ad, ortulu, kulpYer: s.kulpYer, camRaf: !!(s.camRaf ?? m.camRaf),
          raf: ozelCoklu(tur) && !ortulu ? 0 : Math.max(0, Math.min(8, Math.round(Number(s.raf) || 0))), aski: (!ozelCoklu(tur) || ortulu) && !!s.aski,
          ...(IC_DONANIM[s.don] && (!ozelCoklu(tur) || ortulu) ? { don: s.don, donAdet: Math.max(1, Math.min(6, Math.round(Number(s.donAdet) || (s.don === 'cekmece' ? 3 : 1)))), raf: 0 } : null), // donanım rafın yerini alır
          ...(s.aks && !IC_DONANIM[s.don] && (!ozelCoklu(tur) || ortulu) && aksListesi(s).length ? { aks: aksListesi(s) } : null), // takılı katalog ürünleri (dolapaksesuar.js)
          adet: ozelCoklu(tur) && !ortulu ? Math.max(1, Math.min(5, Math.round(Number(s.adet) || 1))) : 0, mentese });
      }
      a = b; kOnce = ustCihaz && !liste[i + 1].levhasiz ? 0 : kSonra;
    });
  };
  const cp = cepliMi(m) ? cepOlcu(m).dik : 0, kok = ozelCocuk(m.satirlar), R = { x0: 0, x1: m.w, y0: taban, y1: Math.max(m.h, taban + 100), kl: T, kr: T, kb: T, kt: T };
  bolgeler[''] = R;
  const on = OZEL_ON.has(m.onYuz) || surguluMu(m) || cp ? m.onYuz : null; // sürgü ve cep yalnızca modülün bütününe takılır
  if (on) ogeler.push({ on: true, x0: 0, x1: m.w, y0: taban, y1: R.y1, tur: on, kapak: ozelKapakSayisi(on, m.w), mentese: null, yol: '', kulpYer: m.kulpYer });
  if (cp) for (const x of [cp, m.w - cp]) ogeler.push({ bolucu: 'dikey', cep: true, y0: taban, y1: R.y1, x, ic0: taban + T, ic1: R.y1 - T, levha: true, ortulu: true, yol: '' });
  gez(kok.length ? kok : [{ tur: 'kapak1' }], 'y', cp ? { ...R, x0: cp, x1: m.w - cp, kl: T / 2, kr: T / 2 } : R, [], 1, !!on);
  return { taban, ogeler, bolgeler, hucreler: ogeler.filter(o => o.hucre), bolucular: ogeler.filter(o => o.bolucu && !o.cep), onler: ogeler.filter(o => o.on) };
}
// Hücrenin içine ürün takarken kullanılan net ölçüsü: { W, H, D (arkalıktan rafın ön kenarına), raflar, T, aski } (yükseklikler hücrenin tabanından)
export function hucreOlcusu(m, o) {
  const H = o.ic.y1 - o.ic.y0, boru = o.aski && H > 300 && !o.aks?.some(it => aksSecenek(it.g)?.askisiz);
  return { W: o.ic.x1 - o.ic.x0, H, D: m.d - (surguluMu(m) ? SURGU_OLCU.derin : 0) - IC, T, aski: boru, raflar: Array.from({ length: o.raf }, (_, i) => H * (i + 1) / (o.raf + 1) - T / 2) };
}
// Bölmeyi örten menteşeli kapaklar: kapağa takılan ürün bunlardan birinin arkasına gelir. ps: modülün parçaları. Dönen: [{ q: kapak, x0, x1 }]
const bolmeKapaklari = (o, ps) => ps.filter(q => q.mentese && q.ac && (o.ic.y0 + o.ic.y1) / 2 > q.y - 5 && (o.ic.y0 + o.ic.y1) / 2 < q.y + q.sy + 5)
  .map(q => ({ q, x0: Math.max(o.ic.x0, q.x), x1: Math.min(o.ic.x1, q.x + q.sx) })).filter(q => q.x1 - q.x0 > 100);
// Ürün bu bölmeye takılabilir mi? o: ozelYerlesim hücresi; haric: sayılmayacak takılı ürünün sırası (kendisi denetlenirken).
// Dönen: { ok, neden, bosluk (yan takoz payı), duser (bölmeye düşer kapak konacak), dar (asılı giysinin yerini daraltıyor) }
export function aksDene(m, o, kimlik, sira, haric = -1, y = null) {
  const a = aksSecenek(kimlik), oteki = (o.aks || []).filter((_, i) => i !== haric), yeni = aksYeni(kimlik, sira), red = neden => ({ ok: false, neden });
  if (!yeni) return red('Dolaba takılmaz; projeye eklenir.');
  if (!o.ortulu && ozelCoklu(o.tur)) return red('Çekmeceli ya da devrik kapaklı bölmeye takılmaz.');
  const c = hucreOlcusu(m, { ...o, aks: [...oteki, yeni] });
  let duser = false;
  if (a.kapakli) {
    const kap = bolmeKapaklari(o, parcalar(m)), n = oteki.filter(it => aksSecenek(it.g).kapakli).length;
    if (kap.length) { const uyan = kap.filter(q => aksSigar(kimlik, sira, { ...c, W: q.x1 - q.x0 - 10 }).ok); if (uyan.length <= n) return red(uyan.length ? 'Kapakların arkasında boş yer kalmadı.' : aksSigar(kimlik, sira, { ...c, W: Math.max(...kap.map(q => q.x1 - q.x0)) - 10 }).neden.replace('Bölme', 'Kapağın arkası')); }
    else if (!o.ortulu && o.tur === 'acik' && !n) duser = true;
    else return red('Menteşeli bir kapağın arkasına takılır; bu bölmede öyle bir kapak yok.');
  }
  const s = aksSigar(kimlik, sira, c);
  if (!s.ok) return s;
  if (surguluMu(m) && aksCekmeli(yeni) && !surguAcikliklari(m).some(([p, q]) => o.ic.x0 >= p - 0.5 && o.ic.x1 <= q + 0.5)) return red('Sürgülü kapakların açtığı yere sığmıyor; açılırken kapağa çarpar.');
  const l = [...oteki, y == null ? yeni : { ...yeni, y }], { sorun, dar } = aksDiz(l, c)[l.length - 1];
  return sorun ? red(sorun[0].toLocaleUpperCase('tr') + sorun.slice(1)) : { ...s, duser, dar };
}
// Ailenin bu bölmeye takılabilen en büyük kalemi: { sira, sonuc }; yoksa sira -1 ve en küçük kalemin nedeni
export function aksSec(m, o, kimlik, ek = '') {
  let en = -1, puan = -1, sonuc = null;
  aksesuarGrubu(kimlik)[5].forEach((k, i) => {
    const s = aksDene(m, o, kimlik, i), q = aksOlcu(kimlik, i);
    if (!s.ok) { if (!sonuc && q) sonuc = s; return; }
    const p = q.w1 * 1e4 + q.h0 + q.d / 1e3 + (k[1] === ek ? 1e-4 : 0);
    if (p > puan) { puan = p; en = i; sonuc = s; }
  });
  return { sira: en, sonuc: sonuc || { ok: false, neden: 'Dolaba takılmaz; projeye eklenir.' } };
}
export const bolmeDugumu = (m, yol) => String(yol).split('.').reduce((s, i, j) => s?.[j % 2 ? 'sutunlar' : 'satirlar']?.[i], m) || null;
// Ürünü bölmeye takar (uyuyorsa). Askı borusunun yerini alan üründe boru çizilmez; düşer kapak isteyen ürün açık bölmeye kapağını da koyar
export function aksTak(m, yol, kimlik, sira, renk = '') {
  const o = ozelYerlesim(m).hucreler.find(h => h.yol === yol), d = bolmeDugumu(m, yol), s = o && d && !o.don && (o.aks?.length || 0) < 8 ? aksDene(m, o, kimlik, sira) : null;
  if (!s?.ok) return false;
  if (s.duser) d.tur = 'duser';
  d.aks = [...(o.aks || []), aksYeni(kimlik, sira, renk)];
  return true;
}
// Bölmelerdeki genel iç donanımı (pantolonluk, tel sepet…) katalog ürününe çevirir; uyan ürünü olmayan bölme olduğu gibi kalır.
// Dönen: { cevrilen, kalan } bölme sayıları
export function donCevir(m) {
  const say = { cevrilen: 0, kalan: 0 };
  if (AGACLI.has(m.tip)) for (const o of ozelYerlesim(m).hucreler) {
    const aileler = o.don ? donKarsiligi(o.don) : [], d = bolmeDugumu(m, o.yol);
    if (!aileler.length || !d) continue;
    const bos = { ...o, don: undefined, donAdet: undefined, aks: undefined }, aile = aileler.find(a => aksSec(m, bos, a).sira >= 0);
    if (!aile) { say.kalan++; continue; }
    const adet = o.don === 'cekmece' ? o.donAdet : donKat(o.don, o.ic.y1 - o.ic.y0), once = [];
    for (let i = 0; i < adet; i++) { const s = aksSec(m, { ...bos, aks: once }, aile).sira; if (s < 0) break; once.push(aksYeni(aile, s)); }
    delete d.don; delete d.donAdet; d.aks = once;
    say.cevrilen++;
  }
  return say;
}
// Sürgülü dolapta çekmeceli sütunun dikmelerini ürünün genişliğine yaklaştırır: iç genişlik 620, 720, 820 ya da 920 mm'ye iner
function surguDaralt(m) {
  const sira = m.satirlar.find(s => s.sutunlar?.length > 1), o = ozelYerlesim(m).hucreler.find(h => h.don === 'cekmece');
  if (!sira || !o) return;
  const i = Number(o.yol.split('.')[1]), W = o.ic.x1 - o.ic.x0, hedef = [920, 820, 720, 620].find(v => v <= W), son = sira.sutunlar.length - 1;
  if (!hedef || W - hedef > 100) return;
  const fark = Math.ceil(W - hedef), w = j => sira.sutunlar[j].w;
  if (i === 0 && w(0)) sira.sutunlar[0].w -= fark;
  else if (i === 1 && son === 2 && w(0) && w(2)) { sira.sutunlar[0].w += Math.ceil(fark / 2); sira.sutunlar[2].w += Math.ceil(fark / 2); }
}
// Hazır donatma: dolabın bölmelerine yerlerine uygun ürünleri takar (askının olduğu yere asansör, alttaki raflı bölmeye ayakkabılık, kapağın arkasına
// çamaşır sepeti…). Dolu bölmeye ve cihaz yerine dokunmaz. kur: yeni kurulan dolaptır; uygun ürün için alt askı borusu ya da tek raf kaldırılabilir.
// Dönen: takılan ürün sayısı
export function aksDonat(m, kur = false) {
  if (!AGACLI.has(m.tip)) return 0;
  const once = modulAksesuarlari(m).length, grup = m.tip.slice(0, 4);
  const dene = (yol, aileler) => aileler.some(g => { const o = ozelYerlesim(m).hucreler.find(h => h.yol === yol), i = o ? aksSec(m, o, g).sira : -1; return i >= 0 && aksTak(m, yol, g, i); });
  // alanı geçici olarak kaldırıp dener; ürün uymazsa eski hali kalır
  const yerine = (yol, alan, aileler) => { const d = bolmeDugumu(m, yol), eski = d[alan]; delete d[alan]; if (dene(yol, aileler)) return true; d[alan] = eski; return false; };
  if (donCevir(m).kalan && kur && surguluMu(m)) { surguDaralt(m); donCevir(m); }
  for (const o of ozelYerlesim(m).hucreler) {
    if (o.aks?.length) continue;
    if (o.don) { if (o.don === 'sepet') yerine(o.yol, 'don', ['a200', 'a201']); continue; }
    if (grup === 'gar_') {
      if (o.aski) {
        if (m.y + o.ic.y1 >= 1750) { if (!modulAksesuarlari(m).some(x => x.it.g === 'a146')) dene(o.yol, ['a146']); }
        else if (kur && yerine(o.yol, 'aski', ['a150', 'a149', 'a158'])) dene(o.yol, ['a187', 'a188']);
      } else if (o.raf && o.ic.y0 < 400 && o.ic.y1 - o.ic.y0 < 800) dene(o.yol, ['a187', 'a188']);
      else if (o.raf > 1) dene(o.yol, ['a172', 'a173', 'a177']);
    } else if (grup === 'ves_') {
      if (o.ic.y0 < 400) (kur && o.raf === 1 && yerine(o.yol, 'raf', ['a186', 'a185'])) || dene(o.yol, ['a186', 'a185', 'a184']);
    } else if (grup === 'ban_' && !m.lavabo) { // lavabonun altında sifon vardır; oraya ürünü kullanıcı kendisi takar
      if (!o.raf && (o.ortulu || o.tur !== 'acik')) dene(o.yol, ['a200', 'a201']);
      else if (o.raf > 1) dene(o.yol, ['a177', 'a172']);
      else if (o.tur === 'acik') dene(o.yol, ['a202']);
    }
  }
  return modulAksesuarlari(m).length - once;
}
// Dolabın ölçüsü değişince takılı ürünler aynı ailenin yeni bölmeye uyan kalemine geçer (kod ve liste fiyatı da değişir); uyanı yoksa ürün
// olduğu gibi kalır ve çizim denetimi uyarır. Dönen: değişen ürün sayısı
export function aksUyarla(m) {
  let n = 0;
  if (AGACLI.has(m.tip)) for (const o of ozelYerlesim(m).hucreler) {
    if (!o.aks) continue;
    const c = hucreOlcusu(m, o), dugum = bolmeDugumu(m, o.yol);
    if (!dugum?.aks) continue;
    dugum.aks = o.aks.map(it => {
      const i = aksSira(it), j = aksSigar(it.g, i, c).ok ? -1 : aksEnUygun(it.g, c, aksesuarGrubu(it.g)[5][i][1]);
      if (j < 0) return it;
      n++;
      return { ...aksYeni(it.g, j, it.renk), ...(it.s ? { s: it.s } : null) };
    });
  }
  return n;
}
// TV arka panelinin parçaları. panelTip: '' düz | 'cita' önünde dikey çıtalar (citaEn, citaAra); panelBol: yan yana parça sayısı (0: otomatik,
// parça 1250 mm'yi geçmez); kablo 0 değilse televizyonun arkasında ve altta kablo deliği. z: panel levhasının arka yüzünün derinliği
export const KABLO_CAP = 60, PANEL_EN_UZUN = 2780;
export function panelBolumleri(m) {
  const { w, h, d } = m, cita = m.panelTip === 'cita', z = Math.max(0, d - KAPAK_K * (cita ? 2 : 1)), derz = 3;
  const n = Math.max(1, Math.min(8, Math.round(Number(m.panelBol) || 0) || Math.ceil(w / 1250))), s = Math.ceil(h / PANEL_EN_UZUN), pw = (w - derz * (n - 1)) / n, ph = (h - derz * (s - 1)) / s, parca = [];
  for (let j = 0; j < s; j++) for (let i = 0; i < n; i++) parca.push({ x: i * (pw + derz), y: j * (ph + derz), w: pw, h: ph });
  const delik = [];
  if (m.kablo !== 0 && w >= 400 && h >= 400) {
    let x = w / 2;
    if (n % 2 === 0) x += 100; // parça birleşimine denk gelmesin
    const ust = Math.min(h - 120, Math.max(220, 1080 - m.y));
    delik.push({ x, y: ust }, { x, y: 80 });
  }
  const l = [];
  if (cita) {
    const en = Math.min(120, Math.max(15, Number(m.citaEn) || 30)), ara = Math.min(120, Math.max(5, Number(m.citaAra) || 15)), k = Math.max(1, Math.floor((w + ara) / (en + ara))), bas = (w - k * en - (k - 1) * ara) / 2;
    for (let j = 0; j < s; j++) for (let i = 0; i < k; i++) l.push({ x: bas + i * (en + ara), y: j * (ph + derz), w: en, h: ph });
  }
  return { z, parca, delik, cita: l };
}
// Modülün kulpları ve durdukları yerler (kulp yeri menüsü için); kulpsuz, gola ve kendinden kulplu kapakta boştur
export function kulpYerleri(m) { const l = []; parcalar(m, l); return l; }
// Özel modülün ön yüzündeki çizgiler (görünüş ve DXF için; modülün ön yüzü ölçüsünde): bölme sınırları, çift kapakta orta çizgi,
// çekmece araları; açık bölmede raflar ya da (rafsızsa) çapraz (kesik: true). Örtülen bölmelerin çizgileri çizilmez.
// Kendi kurulumu olan sade modüllerin ön görünüş çizgileri: [[x1, y1, x2, y2]], modülün sol alt köşesinden; başka tipte null
const aynaKotu = m => Math.min(m.kot || (m.tip === 'gen_makyaj' ? 750 : 850), m.h); // aynalı mobilyada üst tablanın üst yüzü
export function kurulumCizgileri(m) {
  if (m.tip === 'sal_gizli' || m.tip === 'bar_banko') return parcalar(m).filter(q => q.sx > 5 && (m.tip === 'sal_gizli' ? /^((Sol|Sağ|Üst) kasa|(Sol|Sağ) yan|(Alt|Üst|Ara) tabla|Raf|Kapama çıtası|Gizli kapı paneli)$/ : /^((Sol|Sağ) yan|Dikme|Bar tablası|Çekmece önü|Kapak)$/).test(q.ad)).flatMap(q => [[q.x, q.y, q.x + q.sx, q.y], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy], [q.x + q.sx, q.y + q.sy, q.x, q.y + q.sy], [q.x, q.y + q.sy, q.x, q.y]]);
  if (m.tip === 'alt_mangal' || m.tip === 'alt_buzalti') return parcalar(m).filter(q => /^((Sol|Sağ) yan|Kapak|Mangal paneli|Buzdolabı (kapısı|camı))$/.test(q.ad) && q.sx > 5).flatMap(q => [[q.x, q.y, q.x + q.sx, q.y], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy], [q.x + q.sx, q.y + q.sy, q.x, q.y + q.sy], [q.x, q.y + q.sy, q.x, q.y]]);
  if (kitapMerMi(m)) return parcalar(m).filter(q => /^(Kütüphane merdiveni|Merdiven rayı)/.test(q.ad)).flatMap(q => [[q.x, q.y, q.x + q.sx, q.y], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy], [q.x + q.sx, q.y + q.sy, q.x, q.y + q.sy], [q.x, q.y + q.sy, q.x, q.y]]);
  if (m.tip === 'pet_yol') return parcalar(m).filter(q => q.ad === 'Kedi basamağı').flatMap(q => { const [a, b, c, d] = [q.x, q.y, q.x + q.sx, q.y + q.sy]; return [[a, b, c, b], [c, b, c, d], [c, d, a, d], [a, d, a, b]]; });
  if (bankoMasaMi(m)) {
    const kot = calismaKotu(m), o = kurulumCizgileri({ ...m, tip: 'gen_masa', h: kot, d: m.d - KAPAK_K });
    if (kot < m.h) { o.push([0, kot, m.w, kot], [0, m.h - KAPAK_K, m.w, m.h - KAPAK_K]); for (const q of parcalar(m)) if (/^Üst göz (yanı|dikmesi)$/.test(q.ad)) { const x = q.x < 1 ? T : q.x; o.push([x, q.y, x, q.y + q.sy]); } }
    return o;
  }
  if (metalMasaMi(m)) return [[0, m.h - KAPAK_K, m.w, m.h - KAPAK_K], ...parcalar(m).filter(q => q.ad === 'Metal masa ayağı' && q.z > m.d / 2).flatMap(q => [[q.x, 0, q.x, q.sy], [q.x + q.sx, 0, q.x + q.sx, q.sy]])];
  if (sandikliMi(m) || lambriMi(m) || duvarYatakMi(m) || m.tip === 'sal_petek' || m.tip === 'sal_masa') return parcalar(m).filter(q => /^((Sol|Sağ) yan|Üst tabla|Yatak ön paneli|Yatak ayağı|Döşeme|Lambri (levhası|çıtası|süpürgeliği|pervazı|kaydı|dikmesi)|Bank önü|Oturma kapağı|Sedir (kolu|sırtlığı)|Köşe sırtlığı|Petek (çıtası|tablası)|Masa (ayağı|tablası|kuşağı))$/.test(q.ad)).flatMap(q => [[q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy], ...(q.y > 1 ? [[q.x, q.y, q.x + q.sx, q.y]] : [])]);
  if (m.tip === 'duk_gondol') return [[T, 0, T, m.h], [m.w - T, 0, m.w - T, m.h], ...parcalar(m).filter(q => /^(Raf|Alt tabla|Üst tabla)$/.test(q.ad) && q.z + q.sz > m.d / 2 + T).map(q => [T, q.y + q.sy, m.w - T, q.y + q.sy])];
  if (masaMi(m)) { // üst tabla, yanlar ve kesonun çekmeceleri
    const H = m.h - KAPAK_K, o = [[0, H, m.w, H], [T, 0, T, H], [m.w - T, 0, m.w - T, H]], on = parcalar(m).filter(q => q.ad === 'Çekmece önü');
    for (const [a, en] of masaKesonlari(m)) { o.push([a || en, 0, a || en, H]); for (const q of on) if (q.x >= a && q.x < a + en) o.push([a, q.y, a + en, q.y]); }
    return o;
  }
  if (m.tip === 'gen_makyaj' || m.tip === 'kua_tezgah' || m.tip === 'gen_sifayna') {
    const H = aynaKotu(m), ps = parcalar(m), o = [[0, H, m.w, H], [0, H - KAPAK_K, m.w, H - KAPAK_K]];
    for (const q of ps) if (q.ad === 'Çekmece önü') o.push([q.x, q.y, q.x + q.sx, q.y], [q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy]);
      else if (q.ad === 'Ayna') o.push([q.x, q.y, q.x + q.sx, q.y], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy], [q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy]);
    if (m.tip !== 'gen_sifayna') o.push([T, 0, T, H - KAPAK_K], [m.w - T, 0, m.w - T, H - KAPAK_K]);
    return o;
  }
  if (m.tip === 'gen_ranza') return parcalar(m).filter(q => /^(Ranza ayak ucu|Merdiven yanı)$/.test(q.ad)).flatMap(q => [[q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy]]);
  if (yuksekYatakMi(m)) return parcalar(m).filter(q => /^(Yatak yan levhası|Yatak yanı|Korkuluk|Çekmece önü|Kapak|Basamak|Masa tablası)$/.test(q.ad) && (q.tur !== 'govde' || q.z + q.sz > m.d * 0.5 || q.ad === 'Basamak')).flatMap(q => [[q.x, q.y, q.x + q.sx, q.y], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy], [q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy]]);
  if (m.tip === 'gen_yeryatak') return [[0, 200, m.w, 200], [0, 80, m.w, 80]];
  if (m.tip === 'gen_besik') return parcalar(m).filter(q => /^(Beşik kuşağı|Beşik çubuğu)$/.test(q.ad) && q.z > m.d / 2).flatMap(q => q.sx > q.sy ? [[q.x, q.y, q.x + q.sx, q.y], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy]] : [[q.x, q.y, q.x, q.y + q.sy], [q.x + q.sx, q.y, q.x + q.sx, q.y + q.sy]]);
  if (m.tip === 'cam_makine') { const O = camMakineOlcu(m), s = m.korYon === 'sol' ? m.w - O.bw : 0, H = m.h - KAPAK_K; return [[0, H, m.w, H], ...Array.from({ length: O.n + 1 }, (_, i) => { const x = s + i * (O.goz + T) + T / 2; return [x, 0, x, H]; })]; }
  if (m.tip === 'cam_utu') return [[0, BAZA, m.w, BAZA]];
  if (m.tip === 'cam_ust') return [[0, 150, m.w, 150], ...(m.kapak === 1 ? [] : [[m.w / 2, 150, m.w / 2, m.h]])];
  if (m.tip === 'gen_altdeg') return parcalar(m).filter(q => /^(Çekmece önü|Şifonyer tablası)$/.test(q.ad)).flatMap(q => [[q.x, q.y, q.x + q.sx, q.y], [q.x, q.y + q.sy, q.x + q.sx, q.y + q.sy]]);
  if (yatakMi(m)) return [[0, YATAK_KOT, m.w, YATAK_KOT], [0, YATAK_KOT + 200, m.w, YATAK_KOT + 200]];
  if (m.tip === 'alt_uc' || m.tip === 'ust_uc') {
    const a = m.korYon === 'sol' ? m.w - T : T;
    return [...parcalar(m).filter(q => /tabla$/.test(q.ad)).map(q => [q.x, q.y, q.x + q.sx, q.y]), [a, m.tip === 'alt_uc' ? BAZA : 0, a, m.h]];
  }
  return null;
}
export function ozelOnCizgileri(m) {
  const L = ozelYerlesim(m), out = [];
  const orta = o => { if (o.kapak === 2) out.push({ x1: (o.x0 + o.x1) / 2, y1: o.y0, x2: (o.x0 + o.x1) / 2, y2: o.y1 }); else if (o.kapak === 3) for (const i of [1, 2]) { const x = o.x0 + (o.x1 - o.x0) * i / 3; out.push({ x1: x, y1: o.y0, x2: x, y2: o.y1 }); } };
  for (const o of L.ogeler) {
    if (o.bolucu) { if (!o.ortulu) out.push(o.bolucu === 'yatay' ? { x1: o.x0, y1: o.y, x2: o.x1, y2: o.y } : { x1: o.x, y1: o.y0, x2: o.x, y2: o.y1 }); continue; }
    if (o.on) { orta(o); continue; }
    if (o.ortulu) continue;
    orta(o);
    if (o.tur === 'duser' || o.tur === 'kalkar') { const xm = (o.x0 + o.x1) / 2, [m0, m1] = o.tur === 'duser' ? [o.y0, o.y1] : [o.y1, o.y0]; out.push({ x1: o.x0, y1: m1, x2: xm, y2: m0, kesik: true }, { x1: xm, y1: m0, x2: o.x1, y2: m1, kesik: true }); } // açılış üçgeni: tepe menteşe tarafında
    for (let i = 1; i < o.adet; i++) { const y = o.y0 + (o.y1 - o.y0) * i / o.adet; out.push({ x1: o.x0, y1: y, x2: o.x1, y2: y }); }
    if (o.tur === 'acik' && o.raf) for (let i = 1; i <= o.raf; i++) { const y = o.ic.y0 + (o.ic.y1 - o.ic.y0) * i / (o.raf + 1); out.push({ x1: o.ic.x0, y1: y, x2: o.ic.x1, y2: y, kesik: true }); }
    else if (o.tur === 'acik') out.push({ x1: o.x0, y1: o.y0, x2: o.x1, y2: o.y1, kesik: true });
  }
  return out;
}

// Dolap içi donanım: modül tipine göre takılabilecek hazır aksesuarlar. Kapaklar açıkken ya da gizliyken görünür,
// teknik çizimde ve sunum dosyasında adıyla yazar. Donanım takılan dolapta raf çizilmez.
export const DONANIMLAR = {
  sepet: 'Tel sepetler (çekmeli)', cop: 'Çöp kovası (çekmeli)', baharat: 'Baharatlık / şişelik (çekmeli)', deterjan: 'Deterjanlık ve çöp kovası',
  tabaklik: 'Tabaklık (damlalıklı)', sihirli: 'Sihirli köşe', doner: 'Döner sepet', kiler: 'Kiler sepetleri (çekmeli)',
};
const DONANIM_TIP = {
  alt_kapak: ['sepet', 'cop', 'baharat'], alt_evye: ['deterjan', 'cop'], ust_kapak: ['tabaklik'], ust_cam: ['tabaklik'],
  alt_kose: ['sihirli'], alt_lkose: ['doner'], boy_kiler: ['kiler'], boy_cekkiler: ['kiler'],
};
// Bir tipe takılabilen donanımlar: { anahtar: ad } ya da hiç yoksa null
export function donanimSecenekleri(tip) {
  const l = DONANIM_TIP[tip];
  return l ? Object.fromEntries(l.map(a => [a, DONANIMLAR[a]])) : null;
}
export const donanimAdi = m => (m.donanim && donanimSecenekleri(m.tip)?.[m.donanim]) || '';

// Katalogdan dolaba takılmış aksesuarlar (modül kimliği → projedeki aksesuar kaydı). 3B çizim, parçaları üretmeden önce projeyi
// bağlar ve iş bitince çözer (aksesuarBagla(null)): bağlıyken iç donanım ürünün gerçek biçimiyle (aksesuarmodel.js) üretilir.
// Bağlı değilken (teknik çizim, montaj şablonu, kesim, maliyet) iç donanım eskisi gibi genel biçimiyle üretilir.
let AKS_BAG = new Map();
export function aksesuarBagla(p) {
  AKS_BAG = new Map();
  for (const x of Array.isArray(p?.aksesuar) ? p.aksesuar : []) if (x && x.modul && x.g) AKS_BAG.set(x.modul, x);
}

// Bir modülün tüm parçalarını üretir.
// Parça: { ad, x, y, z, sx, sy, sz, mat, tur }  veya silindir: { sekil:'sil', x, y, z, r, h, mat, tur }
// mat: govde | kapak | baza | inox | siyah | koyu | cam | kulp     tur: govde | kapak | kulp | cihaz
// kayit: dizi verilirse modülün kulplarının yerleri içine yazılır (kulpYerleri)
// Üstü eğik dolap: m.h yüksek yanın, m.alcak alçak yanın dış yüksekliği; m.korYon alçak taraf. ust(x): eğimin x'teki yüksekliği (dolabın altından)
export const EGIK_EN_AZ = 350; // alçak yan bundan kısa olamaz: baza, iki tabla ve kullanılabilir iç boşluk
export const EGIK_VIDA = 12; // bu eğimden dikte yan panelden dik giren vida eğik tablanın yüzünden çıkar: delik verilmez, elde açılı vidalanır
export function egikOlcu(m) {
  const a = Math.max(EGIK_EN_AZ, Math.min(m.h, Number(m.alcak) || m.h)), sol = m.korYon === 'sag' ? m.h : a, sag = m.korYon === 'sag' ? a : m.h, tan = (sag - sol) / m.w, cos = 1 / Math.hypot(1, tan);
  return { sol, sag, tan, cos, aci: Math.atan(Math.abs(tan)) * 180 / Math.PI, ust: x => sol + tan * x, tabla: (m.w - 2 * T) / cos + T * Math.abs(tan), net: (m.w - 2 * T) / cos }; // tabla: iki ucu eğik kesilmeden önceki boy
}
export function parcalar(m, kayit = null) { const P = parcalarHam(m, kayit); return m.oyma ? oymaKoy(m, P) : P; }
function parcalarHam(m, kayit = null) {
  const donanimli = !!donanimAdi(m);
  if (donanimli && m.raf) m = { ...m, raf: 0 }; // donanım rafların yerini alır
  const P = [];
  const { w, h, d } = m;
  const k = (ad, x, y, z, sx, sy, sz, mat, tur = 'govde') => {
    if (sx > 0 && sy > 0 && sz > 0) P.push({ ad, x, y, z, sx, sy, sz, mat, tur });
  };
  const sil = (ad, x, y, z, r, hh, mat) => P.push({ ad, sekil: 'sil', x, y, z, r, h: hh, mat, tur: 'cihaz' });
  // Kulp: cubuk | boy (boydan boya) | gola (kulpsuz, kanal profili) | jkulp, pah, oyma (kapağın kendinden) | yok
  const kulpTip = m.tip.startsWith('kar_') ? 'yok' : m.kulp || 'cubuk'; // karavanda önler bas-kilitlidir
  const kulpYeni = kulpTip !== 'cubuk' && kulpParcaliMi(kulpTip); // katalogdan ya da yeni genel modellerden seçilmiş kulp
  const kulpVar = kulpTip === 'cubuk' || kulpTip === 'boy' || kulpYeni;
  const gola = kulpTip === 'gola', golaY = gola && GOLA.yeni, golaRenk = gola ? golaRengi(m, GOLA) : null; // golaY: gerçek ölçülü profil; değilse önceki projelerin şerit çizimi
  if (golaY && TANIM[m.tip]?.sinif === 'boy') { const l = dikeyGola(); if (l) return l; }
  // Gola profili parçası. tip: L | C; y0…y1: ön yüzler arasında görünen boşluk. Profil gövdeye bağlıdır, kapakla birlikte açılmaz.
  const serit = (tip, x, ww, y0, y1, zOn = d) => {
    k('Gola kanalı', x, y0, zOn - GOLA.der, ww, y1 - y0, GOLA.der + 1, golaRenk.mat, 'cihaz');
    Object.assign(P[P.length - 1], { gola: tip, der: GOLA.der, kert: golaKertme(tip, y0, y1, GOLA), renk: golaRenk.renk });
  };
  // Önden tutulan sıranın üstündeki profil: gövdenin en üstünde L, iki ön yüzün arasında C. Dönen: ön yüzün üstünde kalacak boşluk
  const golaTepe = (ust, x, ww, tip = ust >= (m.tip === 'alt_tv' ? h - T : h) - 1 || m.tip === 'boy_vestiyer' ? 'L' : 'C') => {
    if (tip === 'L') { serit('L', x, ww, ust - GOLA.ust, ust); return GOLA.ust; }
    serit('C', x, ww, ust - GOLA.ara, ust + B); return GOLA.ara;
  };
  // Kulpun alışılmış yeri. tur: kapak | kalkar | cekmece | makine; el: alışılmış kenar (ust | alt | orta). Kullanıcının seçtiği yer en sonda uygulanır.
  const kulpK = (tur, el, x, y, z, sx, sy, sz) => { const n = P.length; k('Kulp', x, y, z, sx, sy, sz, 'kulp', 'kulp'); if (P.length > n) P[n].ky = { tur, el }; };

  // Gövde (kasa): y0 kotundan başlayan hh yüksekliğinde kutu
  // Arkalık: çakmada gövdenin arkasına çakılır (dış ölçüde). Kanallıda yanların ve tablaların kanalına girer (kanalın dibine kadar);
  // üst tablası olmayan (kayıtlı) gövdede üst kenara kadar çıkar ve arka kayıta arkadan tutturulur.
  const arkalik = (y0, hh, ustTam = true) => {
    if (!ARK_KANAL) { k('Arkalık', 0, y0, 0, w, hh, ARK, 'govde'); return; }
    const et = T - KANAL_DERIN; // kanalın dibinde levhadan kalan et
    k('Arkalık', et, y0 + et, KANAL_ARKA, w - 2 * et, hh - et - (ustTam ? et : 0), ARK, 'govde');
  };
  // Hareketli raf. Yeni kuralda iç genişlikten 2 mm dar (her yanda 1 mm), gövde derinliğinden 20 mm kısa, arkalığa dayalı.
  // xa, xb: rafın girdiği iç boşluğun iki yanı (varsayılan gövdenin iki yan paneli arası; özel modülde dikme ile yan arası)
  // D: iç derinlik (sürgülü dolapta rayların payı kadar az)
  // cam: temperli cam raf. Kalınlığı levhadan az, yanlardan 1,5 mm dar, önden 25 mm içeride; pimleri levha rafla aynı yerdedir
  const rafKoy = (y, xa = T, xb = w - T, D = d, cam = !!m.camRaf) => cam ? k('Cam raf', xa + 1.5, y, IC + 2, xb - xa - 3, CAM_RAF_K, D - 25 - IC - 2, 'cam') : YENI_KURAL ? k('Raf', xa + 1, y, IC, xb - xa - 2, T, Math.min(D - 20, D - IC), 'govde') : k('Raf', xa, y, IC + 10, xb - xa, T, D - IC - 40, 'govde');
  const kasa = (y0, hh, ustTam, raf = 0) => {
    arkalik(y0, hh, ustTam);
    k('Sol yan', 0, y0, GZ, T, hh, d - GZ, 'govde');
    k('Sağ yan', w - T, y0, GZ, T, hh, d - GZ, 'govde');
    k('Alt tabla', T, y0, GZ, w - 2 * T, T, d - GZ, 'govde');
    if (ustTam) k('Üst tabla', T, y0 + hh - T, GZ, w - 2 * T, T, d - GZ, 'govde');
    else if (KAYIT_KURAL && (m.tip === 'alt_evye' || m.tip === 'alt_ocak') || DOLAP_KURAL && gommeLavabo(m)) {
      k('Ön kayıt', T, y0 + hh - DIK_KAYIT, d - T, w - 2 * T, DIK_KAYIT, T, 'govde');
      k('Arka kayıt', T, y0 + hh - DIK_KAYIT, IC, w - 2 * T, DIK_KAYIT, T, 'govde');
    } else {
      k('Ön kayıt', T, y0 + hh - T, d - 100, w - 2 * T, T, 100, 'govde');
      k('Arka kayıt', T, y0 + hh - T, IC, w - 2 * T, T, 100, 'govde');
    }
    for (let i = 1; i <= raf; i++) {
      const y = y0 + T + (hh - 2 * T) * i / (raf + 1);
      rafKoy(y);
    }
    // Dikmeler: tek gövdeyi eşit bölmelere ayırır (yekpare geniş modül)
    for (let i = 1; i <= bolme; i++) k('Dikme', w * i / (bolme + 1) - T / 2, y0 + T, IC, T, hh - 2 * T, d - IC, 'govde');
  };
  const bolme = BOLMELI.has(m.tip) ? Math.max(0, m.bolme || 0) : 0;
  // Her bölmeye ayrı kapak takımı
  const bolmeKapak = (y0, hh, kulpKot, cam = false) => {
    const bw = w / (bolme + 1);
    for (let i = 0; i <= bolme; i++) {
      // Bölmeye özel iç düzen: kapak1 | kapak2 | cekmece | acik; yoksa modülün genel kapak ayarı
      const ic = bolme ? m.bolmeIc?.[i] : null;
      if (ic === 'acik') continue;
      if (ic === 'cekmece' && kulpKot === 'ust') cekmeceler(y0, hh, 3, i * bw, bw); // çekmece yalnızca alt sırada
      else kapaklar(i * bw, y0, bw, hh, ic === 'kapak1' ? 1 : ic === 'kapak2' ? 2 : ic === 'cekmece' ? 1 : m.kapak, kulpKot, cam);
    }
  };
  const disAyak = () => { for (const x of w > 900 ? [45, w / 2, w - 45] : [45, w - 45]) for (const z of [60, d - 70]) { sil('Ayarlı ayak tabanı', x, 0, z, 28, 8, 'inox'); sil('Ayarlı ayak', x, 8, z, 17, BAZA - 8, 'inox'); } };
  const baza = () => m.disMekan && DIS_OLUR.has(m.tip) ? disAyak() : k('Baza', 0, 0, 40, w, BAZA, d - 90, 'baza');
  // Parçanın hesapla bulunmayan delikleri (modül koordinatında). cap 'vida': işleme kurallarındaki gövde vidası çapı; der 0: boydan boya
  const ekDelik = (q, ac, l, cap = 'vida', der = 0) => { if (q && l.length) (q.ekDelik ||= []).push(...l.map(([x, y, z]) => ({ x, y, z, cap, der, ac }))); };
  // Kör köşe dolabı: menteşe dikmesi kapağın arkasında, kör panelin bittiği yerdedir (yan paneldeki gibi tam binen kapak); raf onun arkasında biter.
  // Kör panel yan panelin, alt tablanın ve üst tablanın (kayıdın) ön kenarına vidalanır; vidalar komşu dolabın arkasında kalan bölümdedir
  const koseBagla = (y0, solKor, kor, golali) => {
    if (!BAGLANTI_KURAL || kor < T) return; // çok dar dolap: kapağın menteşe kenarı yan panelde kalır
    const xd = solKor ? kor : w - kor - T, son = Math.min(kor, d + KAPAK_K) - 30, X = v => solKor ? v : w - v, ust = P.find(q => q.ad === 'Üst tabla' || q.ad === 'Ön kayıt'), panel = P.find(q => q.ad === 'Kör panel');
    const cekmeli = m.donanim === 'sihirli'; // kapak mekanizmaya bağlıdır: menteşe yok, açıklık boş kalır
    if (!cekmeli) k('Dikme', xd, y0 + T, d - KOSE_DIKME, T, h - y0 - 2 * T, KOSE_DIKME, 'govde');
    if (!cekmeli) for (const q of P) if (q.ad === 'Raf' || q.ad === 'Cam raf') q.sz = Math.min(q.sz, d - KOSE_DIKME - 5 - q.z);
    const xs = son < T + 10 ? [] : vidaYer(T, son, 60, 250).map(X), ys = vidaYer(y0 + T, panel.y + panel.sy - T, 80, 300);
    ekDelik(panel, 'vida: yan panel', ys.map(y => [X(T / 2), y, d])); if (xs.length) ekDelik(panel, 'vida: alt tabla', xs.map(x => [x, y0 + T / 2, d]));
    if (xs.length && ust && !golali) ekDelik(panel, 'vida: ' + ust.ad.toLocaleLowerCase('tr'), xs.map(x => [x, ust.y + T / 2, d]));
  };
  const vidaYer = (a, b, pay = 60, adim = 400) => { const n = Math.max(1, Math.ceil((b - a - 2 * pay) / adim)); return b - a < 2 * pay + 60 ? [(a + b) / 2] : Array.from({ length: n + 1 }, (_, i) => a + pay + (b - a - 2 * pay) * i / n); };
  const sonuncu = ad => P.filter(q => q.ad === ad).pop();
  // Mobilyanın içindeki bölüm: kendi başına bir modül gibi kurulur, sonra yerine kaydırılır. Dönen: bölümün parçaları
  const bolum = (o, dx, dy = 0, dz = 0) => {
    const l = parcalar({ ...m, id: undefined, donanim: '', korYon: undefined, bolme: 0, cekBol: undefined, ...o }, null), eks = new Set();
    for (const q of l) {
      q.x += dx; q.y += dy; q.z += dz; q.bolum = true;
      if (q.ad === 'Sol yan') q.icYon = 1; else if (q.ad === 'Sağ yan') q.icYon = -1; // iç yüz: bölümün kendi içine bakar
      for (const a of [q.ekDelik, q.delikler]) if (a) for (const n of a) { n.x += dx; n.y += dy; if (n.z != null) n.z += dz; }
      if (q.kulpYer) { const a = q.kulpYer, d = a.dikey; a.cu += d ? dy : dx; a.cv += d ? dx : dy; a.z += dz; }
      if (q.ac && !eks.has(q.ac)) { eks.add(q.ac); q.ac.x += dx; if (q.ac.y != null) q.ac.y += dy; q.ac.z += dz; }
      P.push(q);
    }
    return l;
  };

  // Kapak(lar): x0'dan başlayan ww genişliğinde, y0 kotunda hh yüksekliğinde
  // kulpKot: 'ust' | 'alt' | 'orta'
  // Kapak modeli: modüle özel seçim yoksa projenin modeli
  const model = modulKapakStili(m), KK = kapakStili(model).kalinlik || KAPAK_K; // KK: bu modelin kapak kalınlığı (22 mm'lik modeller var)
  const ustSira = TANIM[m.tip]?.sinif === 'ust', kulpTak = kulpVar && !kulpsuzMu(model); // kendinden kulplu modele kulp takılmaz
  // Ön panel (kapak ya da çekmece önü): parçaları kapak kataloğundan gelir. İlk parça her zaman tam boydadır.
  const onPanel = (ad, x, y, pw, ph, d = m.d) => { // d: panelin durduğu ön yüz (varsayılan gövde derinliği)
    for (const q of kapakParcalari(model, { ad, x, y, pw, ph, d, K: KK, altKulp: ustSira, cam: CAM_AYAR })) P.push(q);
  };
  // Yana (+x) bakan ön panel: L köşe dolabının ikinci kolundaki kapak. pd: panelin z boyunca genişliği.
  // Öne bakan panel gibi kurulur, sonra genişlik ekseni z'ye, kalınlık ekseni x'e çevrilir.
  const yanPanel = (ad, x, y, z, pd, ph) => {
    for (const q of kapakParcalari(model, { ad, x: z, y, pw: pd, ph, d: x, K: KK, altKulp: ustSira, cam: CAM_AYAR })) P.push({ ...q, x: q.z, z: q.x, sx: q.sz, sz: q.sx });
  };
  // Ön yüzü kurar; kulp kapağın kendindense tutma kenarı işlenir ve 45° pahta ölçü parmak boşluğu kadar kısalır. Öbür kulplarda yalnızca paneldir.
  // tur: kapak | kalkar | cekmece | makine; el: dolabın alışılmış tutma kenarı; ham: kapak modeli uygulanmayan düz ön (makine önü gibi);
  // yana: L köşenin ikinci kolu (önden bakışta sol uç z'nin büyük tarafıdır)
  const kendin = kendindenMi(kulpTip);
  const onKur = (ad, tur, el, mentese, x, y, pw, ph, { on = d, pay = B, bolen = 1, ham = false, yana = false, tutmaz = false } = {}) => {
    const K = ham ? KAPAK_K : KK, olur = kendin && !tutmaz && (ham || (!kulpsuzMu(model) && !aluminyumMu(model) && !camliMi(model)));
    const kenar = olur ? kendinKenari(m.kendin, tur, el, mentese) : '', n = P.length;
    if (olur) {
      const r = kendinYeri(kulpTip, kenar, { x: yana ? -(x + pw) : x, y, w: pw, h: ph }, KENDIN, pay, bolen);
      ({ y, w: pw, h: ph } = r); x = yana ? -(r.x + pw) : r.x;
    }
    if (ham) k(ad, x, y, on, pw, ph, K, 'kapak', 'kapak'); else if (yana) yanPanel(ad, on, y, x, pw, ph); else onPanel(ad, x, y, pw, ph, on);
    if (!olur || P.length === n) return;
    const q = P[n]; q.kendin = kendinKaydi(kulpTip, kenar, KENDIN);
    if (kulpTip === 'pah') return; // pah arkadadır, önden görünmez
    const [ax, ay, aw, ah] = kendinAlani(q.kendin, pw, ph, K); // çizgi görünüşlerde tutamağın yeri; 3B çizim gerçek biçimi çizer (sahne.js)
    P.push({ ad: ad + ' tutamağı', ...(yana ? { x: on + K, z: x + pw - ax - aw, sx: 0.6, sz: aw } : { x: x + ax, z: on + K, sx: aw, sz: 0.6 }), y: y + ay, sy: ah, mat: 'kapak', tur: 'kapak', sus: true, ton: kulpTip === 'oyma' ? 0.4 : 0.62, ...(q.kabartma ? null : { kab: 1 }) });
  };
  // yon: tek kapağın menteşe yönü (özel modülün bölmesine verilmişse); yoksa modülün ayarı
  // ayna: kapağın yüzüne ayna yapıştırılır (kapak düz levhadır)
  // flap: 'alt' düşer kapak (menteşe altta, aşağı açılır) | 'ust' kalkar kapak; özel modülün bölmesinden gelir
  // Katlanır kapağın açık duruşu: üst parça 100° kalkar, alt parça ona katlanmış, öne doğru hafif eğik durur. İki dönüşün toplamı tek merkezli
  // bir dönüşe eşittir; merkez (alt parça için) buradan hesaplanır. y, kh: parçanın alt kotu ve boyu; i: 0 alt, 1 üst parça
  const katliAcilis = (x, y, kh, ara, i) => {
    const A = 1.75, t = 0.35;
    if (i) return { x, y: y + kh, z: d, yon: 'ust', aci: A };
    const L = kh + ara, hy = y + kh + L, fy = y + kh + ara / 2, dy = fy - hy, gy = hy + dy * Math.cos(A), gz = d - dy * Math.sin(A); // kat yerinin açıkken geldiği nokta
    // c = R(c − F) + G → (I − R)(c − F) = G − F
    const a = 1 - Math.cos(t), b = Math.sin(t), ry = gy - fy, rz = gz - d, D = a * a + b * b;
    return { x, y: fy + (a * ry + b * rz) / D, z: d + (a * rz - b * ry) / D, yon: 'ust', aci: t };
  };
  const kapaklar = (x0, y0, ww, hh, n, kulpKot, cam = false, yon = null, ayna = false, flap = '') => {
    const citali = !cam && model === 'cita'; // cam çıtalı: camlı kapak + ortadan artı biçiminde çıta
    if (citali) cam = true;
    const duser = flap === 'alt', kalkar = flap === 'ust' || (!!m.kalkar && KALKAR_OLUR.has(m.tip)); // yukarı açılan tek kapak: menteşe üstte, kulp altta yatay
    const katli = kalkar && Number(m.kalkar) === 2 && flap !== 'ust' && hh >= 400; // katlanır kalkar: üst üste iki parça, ortadan katlanarak kalkar
    if (kalkar || duser) n = 1;
    const ara = YENI_KURAL ? 2 * B : B, dw = (ww - 2 * B - ara * (n - 1)) / n; // yeni kuralda her kapak kendi yerinden 2 × boşluk küçüktür
    const g = gola && !golaY && kulpKot === 'ust' ? 30 : 0; // önceki projelerde gola: alt dolap kapağının üstünde şerit
    if (g) golaEski(x0 + B, y0 + hh - B - g, ww - 2 * B, g);
    const tepe = golaY && kulpKot === 'ust' ? golaTepe(y0 + hh, x0, ww) : B + g;
    // üst dolapta kapak alttan tutulacaksa gövdenin altına iner; değilse bas-aç açılır
    const sarkik = golaY && kulpKot === 'alt' && y0 < 1 && SARKIK_OLUR.has(m.tip) && golaSecimi(m, GOLA, 'ustKapak') === 'sarkik', dip = sarkik ? -KAPAK_SARKMA : B;
    for (let i = 0; i < (katli ? 2 : n); i++) {
      const boyu = hh - dip - tepe, yari = (boyu - ara) / 2, x = x0 + B + (katli ? 0 : i * (dw + ara)), y = y0 + dip + (katli ? i * (yari + ara) : 0), kh = katli ? yari : boyu;
      const menteseYan = kalkar ? 'ust' : duser ? 'alt' : n === 1 ? (yon || m.mentese) : i === 0 ? 'sol' : 'sag';
      const ilk = P.length; // bu kapağa ait parçalar (kapak, çerçeve, cam, kulp) birlikte açılır
      if (cam && !camliMi(model)) { // camlı dolabın kendi çerçevesi; model camlıysa çerçeve ve cam katalogdan gelir
        const c = 55;
        k('Kapak çerçeve', x, y, d, c, kh, KAPAK_K, 'kapak', 'kapak');
        k('Kapak çerçeve', x + dw - c, y, d, c, kh, KAPAK_K, 'kapak', 'kapak');
        k('Kapak çerçeve', x + c, y, d, dw - 2 * c, c, KAPAK_K, 'kapak', 'kapak');
        k('Kapak çerçeve', x + c, y + kh - c, d, dw - 2 * c, c, KAPAK_K, 'kapak', 'kapak');
        if (citali && dw > 2 * c + 80 && kh > 2 * c + 80) {
          k('Kapak çıtası', x + dw / 2 - 10, y + c, d + 4, 20, kh - 2 * c, KAPAK_K - 6, 'kapak', 'kapak');
          k('Kapak çıtası', x + c, y + kh / 2 - 10, d + 4, dw - 2 * c, 20, KAPAK_K - 6, 'kapak', 'kapak');
        }
        k('Kapak camı', x, y, d + 6, dw, kh, 5, 'cam', 'kapak');
        P[P.length - 1].mentese = menteseYan; // açılış yönü gösterimi için
      } else {
        onKur('Kapak', kalkar ? 'kalkar' : duser ? 'duser' : 'kapak', kulpKot, menteseYan, x, y, dw, kh, { ...(n > 1 ? { bolen: kendinYanda(kulpKot) ? 2 : 1, pay: kendinYanda(kulpKot) ? ara : B } : null), ham: ayna, tutmaz: katli && i > 0 });
        P[ilk].mentese = menteseYan; // ilk parça tam boy panel
        if (ayna) { const q = P[ilk], i = kendin ? 45 : 2; k('Ayna', q.x + i, q.y + i, d + KAPAK_K, q.sx - 2 * i, q.sy - 2 * i, AYNA_K, 'ayna', 'kapak'); } // kapağın kendinden kulpu aynanın dışında kalır
      }
      if (sarkik && !(katli && i)) P[ilk].sarkma = KAPAK_SARKMA;
      if (katli) { const q = P.slice(ilk).find(r => r.mentese) || P[ilk]; q.katli = i ? 'ust' : 'alt'; }
      if (kulpTak && katli && i) { /* katlanır kapağın kulbu alt parçadadır */ } else if (kulpTak && kalkar) {
        const boy = kulpTip === 'boy' ? dw - 24 : Math.min(200, dw - 120);
        kulpK('kalkar', 'alt', x + dw / 2 - boy / 2, y + 28, d + KK, boy, 12, 26);
      } else if (kulpTak && duser) {
        const boy = kulpTip === 'boy' ? dw - 24 : Math.min(200, dw - 120);
        kulpK('duser', 'ust', x + dw / 2 - boy / 2, y + kh - 45, d + KK, boy, 12, 26);
      } else if (kulpTak) {
        // tek kapakta menteşenin karşı tarafına, çift kapakta ortaya
        const sagda = menteseYan === 'sol', zk = ayna ? d + KAPAK_K + AYNA_K : d + KK;
        const kx = sagda ? x + dw - 40 : x + 28;
        const uzun = kulpTip === 'boy';
        const boy = uzun ? kh - 24 : Math.min(160, kh - 60);
        const ky = uzun ? y + 12 : kulpKot === 'ust' ? y + kh - 40 - boy : kulpKot === 'alt' ? y + 40 : y + kh / 2 - boy / 2;
        kulpK('kapak', kulpKot === 'ust' ? 'ust' : kulpKot === 'alt' ? 'alt' : 'orta', kx, ky, zk, 12, boy, 26);
      }
      const ac = katli ? katliAcilis(x, y, kh, ara, i) : kalkar ? { x, y: y + kh, z: d, yon: 'ust' } : duser ? { x, y, z: d, yon: 'alt', aci: 1.5 } : { x: menteseYan === 'sol' ? x : x + dw, z: d, yon: menteseYan };
      for (let j = ilk; j < P.length; j++) P[j].ac = ac;
    }
  };
  // x0, ww: çekmecelerin kapladığı yatay aralık (varsayılan tüm gövde; bölmeli dolapta tek bölme)
  // ic: kutunun girdiği iç boşluk { x0, w } (verilmezse iki yanda birer levha kalınlığı içeride; özel modülde dikmenin yarısı)
  const cekmeceler = (y0, hh, n, x0 = 0, ww = w, ic = null) => {
    const ix = ic ? ic.x0 : x0 + T, iw = ic ? ic.w : ww - 2 * T;
    // Yeni kuralda üç çekmecenin alttaki yüksek (1/2), üsttekiler alçaktır (1/4 + 1/4); her ön kendi yerinden 2 × boşluk küçüktür.
    const oran = YENI_KURAL && n === 3 ? [0.5, 0.25, 0.25] : Array(n).fill(1 / n), esit = (hh - B * (n + 1)) / n;
    let yer = y0;
    const yerler = golaY ? golaCekmece(y0, hh, n, x0, ww, oran) : null, duz = YENI_KURAL ? 2 * B : B; // duz: iki ön arasındaki normal boşluk
    for (let i = 0; i < n; i++) {
      const ch = yerler ? yerler[i].ch : YENI_KURAL ? hh * oran[i] - 2 * B : esit, y = yerler ? yerler[i].y : YENI_KURAL ? yer + B : y0 + B + i * (esit + B);
      yer += hh * oran[i];
      const g = gola && !golaY ? 24 : 0;
      const ilk = P.length;
      onKur('Çekmece önü', 'cekmece', 'ust', '', x0 + B, y, ww - 2 * B, ch - g, { pay: (m.kendin?.cekmece === 'alt' ? i === 0 : i === n - 1) ? B : duz });
      if (g) golaEski(x0 + B, y + ch - g, ww - 2 * B, g);
      if (YENI_KURAL) { // kutu: yan boşluk ray türüne göre (teleskopik her yanda 13 mm), yükseklik önden 57 mm az, derinlik ray boyuna (50 mm adım) iner
        const bos = d - IC - 40, kd = bos >= 250 ? Math.floor(bos / 50) * 50 : bos, yb = RAY_OLCU[RAY].bosluk / 2;
        k('Çekmece kasası', ix + yb, y + 20, d - 10 - kd, iw - 2 * yb, Math.max(40, ch - 57), kd, 'govde');
      } else k('Çekmece kasası', ix + 12, y + 20, IC + 30, iw - 24, Math.max(40, ch - 60), d - IC - 40, 'govde');
      if (kulpTak) {
        const boy = kulpTip === 'boy' ? ww - 2 * B - 24 : Math.min(200, ww - 120);
        kulpK('cekmece', 'ust', x0 + ww / 2 - boy / 2, y + ch - 45, d + KK, boy, 12, 26);
      }
      // açık gösterimde çekmece öne çekilir; üstteki daha az, alttaki daha çok
      for (let j = ilk; j < P.length; j++) P[j].cek = 140 + (n - 1 - i) * 90;
    }
  };
  const kendinYanda = el => kendin && kendinKenari(m.kendin, 'kapak', el, 'sol') === 'sag'; // çift kapakta tutamaklar ortada karşılıklı mı
  const golaEski = (x, y, ww, hh) => { k('Gola kanalı', x, y, d, ww, hh, 5, golaRenk ? golaRenk.mat : 'koyu', 'kapak'); if (golaRenk) P[P.length - 1].renk = golaRenk.renk; };
  // Golalı çekmece takımı: ön yüzlerin yükseklikleri profil boşlukları düşüldükten sonra alışılmış oranla bölünür
  const golaCekmece = (y0, hh, n, x0, ww, oran) => {
    const tepe = golaTepe(y0 + hh, x0, ww), C = golaAralari(n, golaSecimi(m, GOLA, 'cekmece')), duz = YENI_KURAL ? 2 * B : B;
    const net = hh - B - tepe - C.size * GOLA.ara - (n - 1 - C.size) * duz, out = [];
    let y = y0 + B;
    for (let i = 0; i < n; i++) {
      const ch = net * oran[i];
      out.push({ y, ch }); y += ch;
      if (C.has(i)) serit('C', x0, ww, y, y + GOLA.ara);
      y += C.has(i) ? GOLA.ara : duz;
    }
    return out;
  };
  // Ankastre fırın veya mikrodalga önü
  const cihaz = cihazCizer(k, P, m);
  // Cihazın üstüne oturduğu raf: yeni kuralda arkasından hava geçer
  const cihazRafi = y => { const z = CIHAZ_KURAL ? IC + HAVA_PAYI : IC; k('Ara raf', T, y, z, w - 2 * T, T, d - z, 'govde'); };
  const cihazOnu = (y0, hh, ad) => (ad === 'Mikrodalga' ? cihaz.mikro : cihaz.firin)(B, y0 + B, d, w - 2 * B, hh - 2 * B, ad);

  const ustKot = h + TEZGAH_K; // tezgah üstü (alt modüller için)

  switch (AGACLI.has(m.tip) ? 'ozel' : m.tip) {
    case 'alt_kapak':
      baza(); kasa(BAZA, h - BAZA, false, m.raf);
      bolmeKapak(BAZA, h - BAZA, 'ust');
      break;
    case 'alt_cekmece':
      baza(); kasa(BAZA, h - BAZA, false, 0);
      cekmeceler(BAZA, h - BAZA, m.cekmece);
      break;
    case 'alt_evye': {
      baza(); kasa(BAZA, h - BAZA, false, 0);
      kapaklar(0, BAZA, w, h - BAZA, m.kapak, 'ust');
      evye();
      break;
    }
    case 'alt_ocak': {
      baza(); kasa(BAZA, h - BAZA, false, 0);
      cekmeceler(BAZA, h - BAZA, m.cekmece);
      if (KAYIT_KURAL) for (const q of P) if (q.ad === 'Çekmece kasası') q.sy = Math.min(q.sy, Math.max(40, h - DIK_KAYIT - 5 - q.y)); // üst çekmece dik kayıdın altından geçer
      ocak();
      break;
    }
    case 'alt_mangal': { // gömme mangal sabit rafta durur; arkası açık, kapakların altında ve üstünde hava aralığı
      disAyak();
      const yr = h - MANGAL_YUK, gaz = m.mangalTip !== 'komur', ust = h + TEZGAH_K;
      k('Sol yan', 0, BAZA, 0, T, h - BAZA, d, 'govde'); k('Sağ yan', w - T, BAZA, 0, T, h - BAZA, d, 'govde');
      k('Alt tabla', T, BAZA, 0, w - 2 * T, T, d, 'govde'); k('Ara raf', T, yr - T, 0, w - 2 * T, T, d, 'govde');
      k('Arka kayıt', T, yr - T - 100, 0, w - 2 * T, 100, T, 'govde');
      kapaklar(0, BAZA + 25, w, yr - 40 - BAZA - 25, m.kapak || 2, 'ust');
      const G = (ad, ...a) => k(ad, ...a, 'cihaz');
      G('Mangal gövdesi', T + 6, yr, 30, w - 2 * T - 12, h - yr, d - 30, 'inox');
      G('Mangal paneli', 4, yr + 4, d, w - 8, h - yr - 8, 14, 'inox');
      G('Mangal üst çerçevesi', 0, h, 0, w, TEZGAH_K + 6, d + 30, 'inox');
      G('Izgara', 40, ust + 6, 70, w - 80, 6, d - 120, 'siyah'); for (let i = 0; i < 18; i++) G('Izgara teli', 44 + i * (w - 96) / 17, ust + 12, 72, 8, 5, d - 124, 'inox');
      G('Mangal kapağı', 20, ust + 12, 24, w - 40, 210, 60, 'inox'); G('Mangal kapağı', 20, ust + 180, 60, w - 40, 60, 210, 'inox'); G('Mangal kapağı kulpu', 80, ust + 200, 270, w - 160, 16, 22, 'siyah'); // açık duran kapak
      if (gaz) for (let i = 0; i < 4; i++) cihaz.dugme('Mangal düğmesi', w * (i + 0.8) / 4.6, yr + (h - yr) * 0.5, d + 14, 24, 'siyah');
      else { G('Kül çekmecesi', w * 0.2, yr + 40, d + 14, w * 0.6, 120, 8, 'siyah'); cihaz.tutamak('Kül çekmecesi kulpu', w * 0.35, yr + 95, d + 22, w * 0.3); }
      if (gaz) { sil('Gaz tüpü', w * 0.3, BAZA + T, d * 0.45, 140, 330, 'krom'); sil('Gaz tüpü başlığı', w * 0.3, BAZA + T + 330, d * 0.45, 45, 45, 'siyah'); }
      break;
    }
    case 'alt_buzalti': { // yanları yere iner, önü ve arkası açık; buzdolabı yerde durur
      k('Sol yan', 0, 0, 0, T, h, d, 'govde'); k('Sağ yan', w - T, 0, 0, T, h, d, 'govde');
      k('Ön kayıt', T, h - T, d - 100, w - 2 * T, T, 100, 'govde'); k('Arka kayıt', T, h - T, 0, w - 2 * T, T, 100, 'govde');
      const bw = Math.min(600, w - 2 * T - 10), bh = Math.min(820, h - T - 20), x = (w - bw) / 2, z = Math.max(30, d - 560), on = d - 25;
      k('Buzdolabı gövdesi', x, 15, z, bw, bh - 15, on - z, 'siyah', 'cihaz'); k('Buzdolabı kapısı', x, 90, on, bw, bh - 92, 22, 'inox', 'cihaz'); k('Buzdolabı camı', x + 45, 135, on + 22, bw - 90, bh - 180, 3, 'siyah', 'cihaz'); P[P.length - 1].renk = '#22303a';
      for (const y of [0.3, 0.52, 0.74]) k('Buzdolabı rafı', x + 50, 135 + (bh - 180) * y, on + 25, bw - 100, 4, 1, 'inox', 'cihaz');
      cihaz.dikTutamak('Buzdolabı kulpu', x + bw - 34, bh * 0.45, on + 22, bh * 0.42);
      for (const a of [x + 10, x + bw - 50]) k('Buzdolabı ayağı', a, 0, on - 60, 40, 15, 40, 'siyah', 'cihaz');
      break;
    }
    case 'alt_firin': {
      baza(); kasa(BAZA, h - BAZA, false, 0);
      const nis = Math.min(CIHAZ_KURAL ? FIRIN_NIS : 595, h - BAZA - 60), fh = Math.min(595, nis);
      const ch = h - BAZA - nis;
      if (CIHAZ_KURAL) { // fırın rafa oturur; ön kayıt nişi 600'ün altına düşürdüğü için konmaz
        const i = P.findIndex(q => q.ad === 'Ön kayıt'); if (i >= 0) P.splice(i, 1);
        cihazRafi(BAZA + ch - T);
      }
      k('Çekmece önü', B, BAZA + B, d, w - 2 * B, ch - B, KAPAK_K, 'kapak', 'kapak');
      cihazOnu(BAZA + ch, fh, 'Fırın');
      ocak();
      break;
    }
    case 'alt_camasir': // tezgah altında duran makine: gövde, camlı kapak, kumanda şeridi
      makine(0, Math.min(h - 10, 850), 0, d, 2, w - 4, m.makTip === 'kurutma' ? 'kurutma' : 'camasir');
      break;
    case 'boy_camasir': { // altta çamaşır, üstte kurutma makinesi; en üstte kapaklı bölme
      baza(); kasa(BAZA, h - BAZA, true, 0);
      const mh = Math.min(850, (h - BAZA - 200) / 2);
      makine(BAZA + T, mh, 30);
      k('Ara raf', T, BAZA + T + mh, IC, w - 2 * T, T, d - IC, 'govde');
      makine(BAZA + 2 * T + mh, mh, 30, d, T + 4, w - 2 * T - 8, 'kurutma');
      k('Ara raf', T, BAZA + 2 * T + 2 * mh, IC, w - 2 * T, T, d - IC, 'govde');
      const kalan = h - (BAZA + 3 * T + 2 * mh);
      if (kalan > 80) kapaklar(0, h - kalan, w, kalan, w >= 600 ? 2 : 1, 'alt');
      break;
    }
    case 'alt_sarap': { // camlı kapak, ahşap raflar
      baza();
      k('Şarap dolabı gövdesi', 2, BAZA, 20, w - 4, h - BAZA - 4, d - 20, 'siyah', 'cihaz');
      const n = Math.max(3, Math.round((h - BAZA) / 130));
      for (let i = 1; i < n; i++) k('Şişe rafı', 22, BAZA + (h - BAZA) * i / n, d - 6, w - 44, 10, 4, 'ahsap', 'cihaz');
      k('Cam kapak', B + 14, BAZA + 20, d + 2, w - 2 * B - 28, h - BAZA - 44, 6, 'cam', 'cihaz');
      k('Kapak çerçevesi', B, BAZA + B, d, w - 2 * B, 20, 12, 'siyah', 'cihaz');
      k('Kapak çerçevesi', B, h - 26, d, w - 2 * B, 20, 12, 'siyah', 'cihaz');
      k('Kapak çerçevesi', B, BAZA + B, d, 14, h - BAZA - 8, 12, 'siyah', 'cihaz');
      k('Kapak çerçevesi', w - B - 14, BAZA + B, d, 14, h - BAZA - 8, 12, 'siyah', 'cihaz');
      k('Kulp', w - B - 34, BAZA + (h - BAZA) / 2 - 150, d + 12, 12, 300, 26, 'inox', 'cihaz');
      break;
    }
    case 'alt_solo': { // kendi ayağında duran fırın: üstünde ocak, önünde düğmeler
      const [cm, cr] = cihazRengi('inox'), dk = cm === 'inox' ? 'koyu' : 'inox', C = (ad, ...a) => cihaz.ek(ad, ...a.slice(0, 7), cr ? { renk: cr } : null);
      C('Fırın gövdesi', 2, 0, 20, w - 4, h - 6, d - 20, cm);
      if (!cihaz.fotoOn('firin', 2, 0, d, w - 4, h - 6)) {
        C('Düğme paneli', 2, h - 130, d, w - 4, 120, 10, cm); cihaz.ek('Fırın aralığı', 2, h - 134, d, w - 4, 4, 1, 'koyu');
        C('Fırın kapağı', 2, 154, d, w - 4, h - 288, 12, cm); cihaz.ek('Fırın camı', 46, 200, d + 12, w - 92, h - 420, 3, 'siyah'); cihaz.ek('Fırın penceresi', 74, 226, d + 15, w - 148, h - 472, 1, 'siyah', { renk: '#2a2d33' });
        cihaz.tutamak('Fırın kulpu', 50, h - 186, d + 12, w - 100);
        for (let i = 0; i < 6; i++) if (i !== 2 && i !== 3) cihaz.dugme('Düğme', w * (i + 0.6) / 6.2, h - 70, d + 10, 19, dk);
        cihaz.ek('Fırın ekranı', w / 2 - 55, h - 90, d + 10, 110, 40, 1, 'siyah');
        cihaz.ek('Çekmece aralığı', 2, 150, d, w - 4, 4, 1, 'koyu'); C('Alt çekmece', 6, 20, d, w - 12, 130, 8, cm);
      }
      ocak(h - 6, d - 110);
      break;
    }
    case 'alt_bulasik':
      // bulTip: yarim (kumandası açıkta, ön yüz kapak malzemesinden) | tam (ankastre: ön yüz boydan boya, kumanda kapağın üst kenarında gizli) | solo (kendi kapağıyla; dolap parçası yok)
      if (m.bulTip === 'solo') {
        const [cm, cr] = cihazRengi('inox');
        const mh = Math.min(h, 890) - 4; // ayakları 820–890 mm arası ayarlanır: tezgahın altına kadar yükselir
        cihaz.ek('Bulaşık makinesi gövdesi', 2, 20, 20, w - 4, mh - 20, d - 20, 'koyu');
        cihaz.bulasik(2, 0, d, w - 4, mh, cm, cr ? { renk: cr } : null);
        break;
      }
      baza();
      if (CIHAZ_KURAL) cihaz.ek('Bulaşık makinesi gövdesi', 2, BAZA, 25, w - 4, h - BAZA - 6, d - 26, 'koyu'); // makine iki dolabın arasına girer: gövde kesilmez
      else kasa(BAZA, h - BAZA, false, 0);
      if (golaY) { k('Makine önü', B, BAZA + B, d, w - 2 * B, h - BAZA - B - golaTepe(h, 0, w), KAPAK_K, 'kapak', 'kapak'); break; } // tam boy ön: kumanda makinenin üst kenarında, profilin arkasındadır
      if (m.bulTip === 'tam') {
        onKur('Makine önü', 'makine', 'ust', '', B, BAZA + B, w - 2 * B, h - BAZA - 2 * B);
        if (kulpTak) kulpK('makine', 'ust', w / 2 - 100, h - 60, d + KK, 200, 12, 26);
        break;
      }
      onKur('Makine önü', 'makine', 'ust', '', B, BAZA + B, w - 2 * B, h - BAZA - 2 * B - 60, { ham: true });
      k('Kontrol paneli', B, h - 60, d, w - 2 * B, 60 - B, KAPAK_K, 'inox', 'cihaz');
      cihaz.ek('Ekran', w * 0.42, h - 46, d + KAPAK_K, w * 0.16, 28, 1, 'siyah'); for (const f of [0.1, 0.72, 0.79, 0.86]) cihaz.daire('Program tuşu', w * f, h - 32, d + KAPAK_K, 8, 3, 'koyu');
      if (kulpVar) kulpK('makine', 'ust', w / 2 - 100, h - 120, d + KAPAK_K, 200, 12, 26);
      break;
    case 'alt_kose': {
      baza(); kasa(BAZA, h - BAZA, false, m.raf);
      const kw = Math.max(150, Math.min(450, w - 300)), kor = w - kw; // kör bölüm komşu duvarın dolabının arkasında kalır
      const solKor = m.korYon === 'sol';
      k('Kör panel', solKor ? 0 : kw, BAZA, d, kor, h - BAZA - (golaY ? golaTepe(h, solKor ? 0 : kw, kor) : 0), KAPAK_K, 'govde');
      const eski = m.mentese;
      m.mentese = solKor ? 'sol' : 'sag';
      kapaklar(solKor ? kor : 0, BAZA, kw, h - BAZA, 1, 'ust');
      koseBagla(BAZA, solKor, kor, !!golaY);
      m.mentese = eski;
      break;
    }
    case 'alt_lkose': case 'ust_lkose': case 'gar_lkose': case 'boy_lkose': {
      // L gövde: A kolu duvar boyunca (x 0..w, z 0..kd), B kolu komşu duvar boyunca (x 0..kd, z kd..d).
      // Köşe varsayılan olarak solda; korYon 'sag' ise tüm parçalar aynalanır.
      const ust = m.tip === 'ust_lkose', boyLk = m.tip === 'boy_lkose';
      const y0 = ust ? 0 : BAZA, hh = h - y0, kd = Math.min(m.kol || 560, w - 150, d - 150);
      if (!ust) {
        k('Baza', 0, 0, 40, w, BAZA, kd - 90, 'baza');
        k('Baza', 40, 0, kd - 50, kd - 90, BAZA, d - kd + 50, 'baza');
      }
      // Arkalık iki parçadır (iki duvara bakar). Önceki projelerde ve çakma standardında gövdenin arkasına çakılır.
      // Köşe gövdesi kuralında (kanallı): yanlar ve tablalar duvara kadar uzanır, arkalıklar onların kanalına girer;
      // A kolundaki arkalık köşeye kadar gider, B kolundaki ona önden dayanır (köşede iki arkalık birbirine tutturulur).
      const kanalli = KOSE_KURAL && ARK_KANAL, g = kanalli ? 0 : ARK; // g: gövde parçalarının duvardan başladığı yer
      if (kanalli) {
        const et = T - KANAL_DERIN; // kanalın dibinde levhadan kalan et
        // boylar tam milimetredir: kanala giren uç tam ölçüde, köşedeki uçta 1 mm'den az pay kalır
        const uzA = Math.floor(w - et - KANAL_ARKA), uzB = Math.floor(d - et - KANAL_ARKA - ARK);
        k('Arkalık', w - et - uzA, y0 + et, KANAL_ARKA, uzA, hh - 2 * et, ARK, 'govde');
        k('Arkalık', KANAL_ARKA, y0 + et, d - et - uzB, ARK, hh - 2 * et, uzB, 'govde');
      } else {
        k('Arkalık', 0, y0, 0, w, hh, ARK, 'govde');
        k('Arkalık', 0, y0, ARK, ARK, hh, d - ARK, 'govde');
      }
      k('Yan', w - T, y0, g, T, hh, kd - g, 'govde');
      k('Yan', g, y0, d - T, kd - g, hh, T, 'govde');
      const tabla = (ad, y) => {
        k(ad, g, y, g, w - T - g, T, kd - g, 'govde');
        k(ad, g, y, kd, kd - g, T, d - kd - T, 'govde');
      };
      tabla('Alt tabla', y0); tabla('Üst tabla', y0 + hh - T);
      // Raf iki kutudur. Köşe gövdesi kuralında düz gövdedeki hareketli raf gibi: yan panelden 1 mm dar, önden 20 mm kısa, arkalığa dayalı.
      // L köşe kuralında iki kutu tek parçadır (lRaf: 'A' ana kol, 'B' ikinci kol; lRafNo aynı): kesim listesi ve işleme föyü onları
      // tek L parça olarak yazar, 3B çizim iki kutuyu yan yana çizer.
      let lNo = 0;
      const lRaf = y => {
        if (!KOSE_KURAL) { tabla('Raf', y); return; }
        const ic = kanalli ? IC : ARK, on = kd - 20, no = ++lNo;
        k('Raf', ic, y, ic, w - T - 1 - ic, T, on - ic, 'govde');
        if (LKOSE_KURAL) Object.assign(P[P.length - 1], { lRaf: 'A', lRafNo: no });
        k('Raf', ic, y, on, on - ic, T, d - T - 1 - on, 'govde');
        if (LKOSE_KURAL) Object.assign(P[P.length - 1], { lRaf: 'B', lRafNo: no });
      };
      const gar = m.tip === 'gar_lkose';
      if (gar) { // köşe gardırop: üstte şapkalık, altında iki kolda askı borusu; öbür raflar altta üst üste (ayakkabı)
        const ys = h - 380, by = ys - 90;
        for (let i = 1; i <= (m.raf || 0); i++) lRaf(i === 1 ? ys : y0 + T + 220 * (i - 1));
        k('Askı borusu', kd * 0.5, by, kd / 2 - 12, w - T - kd * 0.5, 25, 25, 'inox', 'cihaz');
        k('Askı borusu', kd / 2 - 12, by, kd * 0.5 + 25, 25, 25, d - T - kd * 0.5 - 25, 'inox', 'cihaz');
      } else for (let i = 1; i <= (m.raf || 0); i++) lRaf(y0 + T + (hh - 2 * T) * i / (m.raf + 1));
      const golaL = golaY && !ust && !gar && !boyLk; // tezgâh altında L profil iki kol boyunca köşede birleşir
      if (golaL) {
        const D = GOLA.der, [yanA, yanB] = P.filter(q => q.ad === 'Yan'), [ta, tb] = P.filter(q => q.ad === 'Üst tabla');
        serit('L', kd - D, w - kd + D, h - GOLA.ust, h, kd);
        P.push({ ...P[P.length - 1], z: kd - D, sx: D + 1, sz: d - kd + D, bakis: 'x+' });
        const [a, b] = P[P.length - 1].kert;
        yanA.oyuk = { yon: 'z', l: [{ y0: a - yanA.y, y1: b - yanA.y, der: D }] }; yanB.oyuk = { yon: 'x+', l: [{ y0: a - yanB.y, y1: b - yanB.y, der: D }] };
        ta.sz -= D; Object.assign(tb, { z: tb.z - D, sz: tb.sz + D, sx: tb.sx - D }); // üst tablanın ön kenarı profil kadar geride
      }
      if (gar && m.acik) { if (m.korYon === 'sag') aynala(0); break; } // giyinme odasının köşesi: kapaksız
      const ky = y0 + B, kh = hh - B - (golaL ? GOLA.ust : B), aBas = P.length, elL = ust ? 'alt' : boyLk ? 'orta' : 'ust';
      onKur('Kapak', 'kapak', elL, LKOSE_KURAL ? 'sag' : '', kd + KAPAK_K, ky, w - kd - KAPAK_K - B, kh, { on: kd });
      const bBas = P.length;
      onKur('Kapak', 'kapak', elL, LKOSE_KURAL ? 'sol' : '', kd, ky, d - kd - B, kh, { on: kd, yana: true });
      const bSon = P.length;
      for (let j = bBas; j < bSon; j++) P[j].bakis = 'x+'; // yana bakan kapak: 3B çizimde kabartması ve açılış işareti yan yüzdedir
      // L köşe kuralında her kapak kendi yan paneline (köşenin karşısındaki uca) menteşelenir; kulp köşe tarafındadır. A kapağı sağ ucundan
      // menteşelidir; B kapağının yönü o kolun işleme okumasındaki (çeyrek tur döndürülmüş) yöndür: menteşe ucu (z = d) solda kalır.
      // B kapağı düşey eksende −1,75 radyan döner: köşedeki ucu dışarı (+x) açılır. Önceki projelerde menteşe yazılmaz, kulp dış uçtadır.
      const acA = LKOSE_KURAL ? { x: w - B, z: kd, yon: 'sag' } : null, acB = LKOSE_KURAL ? { x: kd, z: d - B, yon: 'don', aci: -1.75 } : null;
      if (LKOSE_KURAL) {
        for (let j = aBas; j < bBas; j++) P[j].ac = acA;
        for (let j = bBas; j < bSon; j++) P[j].ac = acB;
        P[aBas].mentese = 'sag'; P[bBas].mentese = 'sol';
      }
      if (kulpVar) {
        const boy = Math.min(160, kh - 60), kyy = ust ? ky + 40 : boyLk ? ky + kh / 2 - boy / 2 : ky + kh - 40 - boy;
        kulpK('kapak', elL, LKOSE_KURAL ? kd + KAPAK_K + 44 : w - 45, kyy, kd + KAPAK_K, 12, boy, 26); // yeni kuralda kulbun ortası kapağın köşe kenarından 50 mm
        if (acA) P[P.length - 1].ac = acA;
        kulpK('kapak', elL, kd + KAPAK_K, kyy, LKOSE_KURAL ? kd + KAPAK_K + 44 : d - 57, 26, boy, 12); // B kapağının görünen yüzü A kapağının önünden başlar
        P[P.length - 1].bakis = 'x+'; // yana bakan kulp: 3B çizimde gerçek biçimi yana döndürülür
        if (acB) P[P.length - 1].ac = acB;
      }
      if (m.korYon === 'sag') aynala(0);
      break;
    }
    case 'boy_gardirop': { // üstte şapkalık rafı, altında askı borusu
      baza(); kasa(BAZA, h - BAZA, true, 0);
      k('Şapkalık rafı', T, h - 380, IC + 10, w - 2 * T, T, d - IC - 40, 'govde');
      k('Askı borusu', T, h - 470, d / 2, w - 2 * T, 25, 25, 'inox', 'cihaz');
      for (let i = 1; i <= (m.raf || 0); i++) rafKoy(BAZA + T + (h - 500 - BAZA) * i / (m.raf + 1));
      bolmeKapak(BAZA, h - BAZA, 'orta');
      break;
    }
    case 'boy_vestiyer': { // altta ayakkabılık, ortada askılı sırt paneli, üstte açık raf
      const altH = 480, ustH = 340;
      baza();
      k('Sırt paneli', 0, BAZA, 0, w, h - BAZA, T, 'govde');
      k('Sol yan', 0, BAZA, T, T, h - BAZA, d - T, 'govde');
      k('Sağ yan', w - T, BAZA, T, T, h - BAZA, d - T, 'govde');
      for (const y of [BAZA, BAZA + altH, h - ustH, h - T]) k('Tabla', T, y, T, w - 2 * T, T, d - T, 'govde');
      kapaklar(0, BAZA, w, altH + T, m.kapak, 'ust');
      const n = Math.max(3, Math.round(w / 220));
      for (let i = 0; i < n; i++) k('Askı', w * (i + 0.5) / n - 12, h - ustH - 220, T, 24, 24, 70, 'inox', 'cihaz');
      break;
    }
    case 'alt_tv': { // alçak ünite: ayaklı, üç bölmeli
      const ay = 80;
      for (const x of [40, w - 90]) for (const z of [40, d - 90]) k('Ayak', x, 0, z, 50, ay, 50, 'koyu', 'cihaz');
      arkalik(ay, h - ay - (ARK_KANAL ? T : 0), false);
      const yh = h - ay - (DOLAP_KURAL ? T : 0); // üst tabla yanların üstüne oturur
      k('Sol yan', 0, ay, GZ, T, yh, d - GZ, 'govde');
      k('Sağ yan', w - T, ay, GZ, T, yh, d - GZ, 'govde');
      k('Alt tabla', T, ay, GZ, w - 2 * T, T, d - GZ, 'govde');
      k('Üst tabla', 0, h - T, 0, w, T, d + KAPAK_K, 'kapak');
      for (const i of [1, 2]) k('Dikme', w * i / 3 - T / 2, ay + T, IC, T, h - ay - 2 * T, d - IC, 'govde');
      for (let i = 0; i < 3; i++) kapaklar(i * w / 3, ay, w / 3, h - ay - T, i === 1 ? 2 : 1, 'ust');
      break;
    }
    case 'alt_banyo': { // duvara asılı; üstünde lavabo ve batarya
      kasa(0, h, true, 0);
      cekmeceler(0, h, m.cekmece);
      k('Lavabo tablası', -10, h, 0, w + 20, 30, d + 30, 'seramik', 'cihaz');
      k('Lavabo çanağı', w * 0.2, h + 30, 110, w * 0.6, 2, d - 170, 'inox', 'cihaz');
      sil('Batarya', w / 2, h + 30, 60, 15, 190, 'inox');
      k('Batarya ağzı', w / 2 - 8, h + 200, 60, 16, 14, 130, 'inox', 'cihaz');
      break;
    }
    case 'ust_ayna': {
      kasa(0, h, true, m.raf);
      const dw = w / m.kapak;
      for (let i = 0; i < m.kapak; i++) {
        const ilk = P.length, yan = m.kapak === 1 ? m.mentese : i === 0 ? 'sol' : 'sag';
        k('Aynalı kapak', i * dw + B, B, d, dw - 2 * B, h - 2 * B, KAPAK_K, 'ayna', 'kapak');
        P[P.length - 1].mentese = yan;
        const ac = { x: yan === 'sol' ? i * dw + B : (i + 1) * dw - B, z: d, yon: yan };
        for (let j = ilk; j < P.length; j++) P[j].ac = ac;
      }
      break;
    }
    case 'ves_panel': { // duvara asılan askılık: sırt paneli, üstte şapkalık, önde kancalar
      const n = Math.max(3, Math.round(w / 180));
      k('Askılık paneli', 0, 0, 0, w, h - KAPAK_K, KAPAK_K, 'kapak');
      k('Şapkalık', 0, h - KAPAK_K, 0, w, KAPAK_K, d, 'kapak');
      for (let i = 0; i < n; i++) kanca(w * (i + 0.5) / n, h - 330, KAPAK_K);
      break;
    }
    case 'pet_yol': { // duvara gizli taşıyıcıyla asılan basamaklar, üstünde kaymaz örtü
      const O = basamakOlcu(m);
      for (let i = 0; i < O.n; i++) { k('Kedi basamağı', i * O.dx, i * O.dy, 0, O.en, KAPAK_K, d, 'kapak'); k('Basamak örtüsü', i * O.dx + 15, i * O.dy + KAPAK_K, 15, O.en - 30, 5, d - 30, 'kumas', 'cihaz'); }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'tv_raf': { // üst üste yapıştırılan levhalar; içinde gizli taşıyıcı
      const n = Math.max(1, Math.round(h / KAPAK_K));
      for (let i = 0; i < n; i++) k('Duvar rafı', 0, i * KAPAK_K, 0, w, KAPAK_K, d, 'kapak');
      break;
    }
    case 'tv_panel': { // duvarda altlık çıtaları, önünde panel; istenirse üstünde dikey çıtalar, arkasında ışık
      const B2 = panelBolumleri(m), kat = Math.floor((B2.z + 0.01) / T), ce = Math.min(60, w / 4);
      for (const q of B2.parca) {
        const xs = [q.x + 30, ...(q.w > 700 ? Array.from({ length: Math.ceil(q.w / 600) - 1 }, (_, i, a) => q.x + q.w * (i + 1) / Math.ceil(q.w / 600) - ce / 2) : []), q.x + q.w - 30 - ce];
        for (let i = 0; i < kat; i++) for (const x of xs) k('Panel altlığı', x, q.y + 30, B2.z - (i + 1) * T, ce, q.h - 60, T, 'govde');
        k('TV paneli', q.x, q.y, B2.z, q.w, q.h, KAPAK_K, 'kapak');
        const del = B2.delik.filter(o => o.x > q.x && o.x < q.x + q.w && o.y > q.y && o.y < q.y + q.h);
        if (del.length && P[P.length - 1].ad === 'TV paneli') P[P.length - 1].delikler = del;
      }
      for (const o of B2.delik) k('Kablo geçişi', o.x - KABLO_CAP / 2, o.y - KABLO_CAP / 2, B2.z + KAPAK_K, KABLO_CAP, KABLO_CAP, 2, 'siyah', 'cihaz');
      for (const c of B2.cita) k('Panel çıtası', c.x, c.y, B2.z + KAPAK_K, c.w, c.h, KAPAK_K, 'kapak');
      if (m.arkaIsik) { k('Panel ışığı', 0, h, 4, w, 6, 10, 'isik', 'cihaz'); for (const x of [-6, w]) k('Panel ışığı', x, 0, 4, 6, h, 10, 'isik', 'cihaz'); }
      break;
    }
    case 'ves_ayna': case 'ban_ayna': { // levhaya yapıştırılmış ayna; banyoda kenarında ışık
      const led = m.tip === 'ban_ayna', ak = Math.max(5, d - KAPAK_K - AYNA_K), i = led ? 30 : 0;
      k('Ayna arkalığı', i, i, ak, w - 2 * i, h - 2 * i, KAPAK_K, 'kapak');
      if (led) { // aynanın arkasındaki çerçeve boyunca
        for (const y of [i - 10, h - i]) k('Ayna ışığı', i, y, ak + 6, w - 2 * i, 10, 10, 'isik', 'cihaz');
        for (const x of [i - 10, w - i]) k('Ayna ışığı', x, i, ak + 6, 10, h - 2 * i, 10, 'isik', 'cihaz');
      }
      for (const x of [w * 0.2 - 20, w * 0.8 - 20]) k('Ayna askısı', x, h - i - 160, 0, 40, 100, ak, 'inox', 'cihaz');
      k('Ayna', 0, 0, ak + KAPAK_K, w, h, AYNA_K, 'ayna');
      break;
    }
    case 'ozel': {
      // Bölme ağacı (tasarım tahtası): bölücü levhalar bölmenin iç boşluğunu boydan boya geçer; ön yüzler bölme sınırlarına göre kurulur.
      // İç boşluk: gövdenin dış yüzünde bir levha kalınlığı, bölücünün ortasında yarım levha kalınlığı içeride.
      const { taban: y0, ogeler } = ozelYerlesim(m);
      const surgu = surguluMu(m), D = surgu ? d - SURGU_OLCU.derin : d; // D: raf, dikme ve tablaların ön kenarı
      if (y0 > 0) baza();
      kasa(y0, h - y0, m.tip !== 'ozel_alt' && !LAVABOLAR[m.lavabo] && m.ustu !== 'cam', 0); // camlı ve lavabolu dolabın üstü açıktır (kayıtlı)
      // Kapağın ardında çekmeli donanım varsa kapak tam açılmalı: geniş açılı menteşe
      const genis = (o, bas) => { if (ogeler.some(c => c.hucre && (IC_CEKMELI.has(c.don) || c.aks?.some(aksCekmeli)) && (o.yol === '' || c.yol === o.yol || c.yol.startsWith(o.yol + '.')))) for (let j = bas; j < P.length; j++) if (P[j].mentese) P[j].genis = true; };
      for (const o of ogeler) {
        if (o.bolucu) { // levhasız sınırda yalnızca ön yüz bölünür
          if (!o.levha) continue;
          if (o.bolucu === 'yatay') k('Ara tabla', o.ic0, o.y - T / 2 - (o.kay || 0), IC + (o.hava ? HAVA_PAYI : 0), o.ic1 - o.ic0, T, D - IC - (o.hava ? HAVA_PAYI : 0), 'govde');
          else k(o.cep ? 'Cep dikmesi' : 'Dikme', o.x - T / 2, o.ic0, IC, T, o.ic1 - o.ic0, D - IC, 'govde');
          continue;
        }
        // kulp: alçak bölmede üstte, yüksek bölmede altta. Tasarım tahtasında düzenlenmiş modülde (ozelSurum 2) 1,5 m'den uzun ve el hizasını
        // (900–1300 mm) kaplayan kapağın kulbu ortadadır; önceki özel modüller eski kuralla kalır.
        const bw = o.x1 - o.x0, bh = o.y1 - o.y0, ya = m.y + o.y0, yb = m.y + o.y1, kot = m.ozelSurum >= 2 && bh > 1500 && ya < 900 && yb > 1300 ? 'orta' : (ya + yb) / 2 < 1100 ? 'ust' : 'alt';
        const ilk = P.length, yerli = () => { for (let j = ilk; j < P.length; j++) if (P[j].ky) Object.assign(P[j].ky, { yol: o.yol, sahip: o.kulpYer }); }; // kulp yeri bölmede saklanır
        if (o.on && surgu) { surguKapak(y0, o.tur); continue; }
        if (o.on && cepliMi(m)) { cepKapak(y0); continue; }
        if (o.on) { const tp = tezgahUstuMu(m) && o.y0 < 1 ? TEZGAH_PAYI : 0; kapaklar(o.x0, o.y0 + tp, bw, bh - tp, o.kapak, kot, o.tur.startsWith('cam'), o.mentese, o.tur.startsWith('ayna')); yerli(); genis(o, ilk); continue; }
        const { ic } = o;
        for (let i = 1; i <= o.raf; i++) rafKoy(ic.y0 + (ic.y1 - ic.y0) * i / (o.raf + 1) - T / 2, ic.x0, ic.x1, D, o.camRaf);
        if (o.don) hucreDonanimi(o, D);
        if (m.icLed && !o.ortulu && !o.don && (o.tur === 'acik' || o.tur.startsWith('cam'))) for (let i = o.camRaf ? o.raf + 1 : 1; i <= o.raf + 1; i++) // her gözün üstünde, önde ışık şeridi; cam raf ışığı geçirir, tek şerit en üstte yeter
          k('Raf ışığı', ic.x0 + 6, ic.y0 + (ic.y1 - ic.y0) * i / (o.raf + 1) - (i <= o.raf ? T / 2 : 0) - 7, D - 45, ic.x1 - ic.x0 - 12, 7, 12, 'isik', 'cihaz');
        if (o.aski && ic.y1 - ic.y0 > 300 && !o.aks?.some(it => aksSecenek(it.g).askisiz)) k('Askı borusu', ic.x0, ic.y1 - 85, D / 2, ic.x1 - ic.x0, 25, 25, 'inox', 'cihaz');
        if (o.ortulu) continue; // ön yüzü üstteki bölmenin kapağıdır
        const tp = tezgahUstuMu(m) && o.y0 < 1 ? TEZGAH_PAYI : 0; // tezgaha oturan dolapta en alttaki ön yüz biraz yukarıda başlar
        if (o.tur === 'cekmece') cekmeceler(o.y0 + tp, bh - tp, o.adet, o.x0, bw, { x0: ic.x0, w: ic.x1 - ic.x0 });
        else if (o.tur === 'sabit' || o.tur === 'gecit') {
          k(o.tur === 'gecit' ? 'Geçit paneli' : 'Sabit ön', o.x0 + B, o.y0 + tp + B, d, bw - 2 * B, bh - tp - 2 * B, KAPAK_K, 'kapak', 'kapak');
          if (o.tur === 'gecit') { const q = P[P.length - 1], G = gecitOlcu(m), en = Math.min(G.en, q.sx - 60), y = ic.y0 - q.y + 40; if (en >= 80 && q.sy - y - 60 >= 100) q.bosluk = [{ ac: 'hayvan geçişi', hat: kemerHat((q.sx - en) / 2, y, en, Math.min(G.boy, q.sy - y - 60)) }]; }
        }
        else if (o.tur === 'devrik') devrikKapak(o);
        else if (o.kapak) { const flap = o.tur === 'duser' ? 'alt' : o.tur === 'kalkar' ? 'ust' : ''; kapaklar(o.x0, o.y0 + tp, bw, bh - tp, o.kapak, flap ? (flap === 'alt' ? 'ust' : 'alt') : kot, o.tur.startsWith('cam'), o.mentese, o.tur.startsWith('ayna'), flap); genis(o, ilk); }
        yerli();
      }
      if (ogeler.some(o => o.aks)) dolapAksesuarlari(ogeler.filter(o => o.aks), D);
      if (m.tip === 'pet_kum') { // girişten sonra bir dönüş daha: kum patiden dökülür, kabın yanındaki dikmede ikinci geçit
        const H = ogeler.filter(o => o.hucre), i = H.findIndex(o => o.tur === 'gecit'), g = H[i], n = H[i + 1];
        if (n && Math.abs(n.y0 - g.y0) < 1 && Math.abs(n.y1 - g.y1) < 1) {
          const q = P.find(q => q.ad === 'Dikme' && Math.abs(q.x + T / 2 - g.x1) < 1), G = gecitOlcu(m), nw = n.ic.x1 - n.ic.x0, en = q && Math.min(G.en, q.sz - 120);
          if (q && en >= 80) q.bosluk = [{ ac: 'hayvan geçişi', hat: kemerHat(60, 60, en, Math.min(G.boy, q.sy - 120)) }];
          const kw = Math.min(460, nw - 40), kd = Math.min(360, D - 80); k('Kum kabı', n.ic.x1 - 20 - kw, n.ic.y0, D - 40 - kd, kw, 150, kd, 'baza', 'cihaz'); k('Kum', n.ic.x1 - 20 - kw + 10, n.ic.y0 + 150, D - 30 - kd, kw - 20, 4, kd - 20, 'kumas', 'cihaz');
        }
      }
      if (m.tip === 'bar_kadeh') { const i = P.findIndex(q => q.ad === 'Alt tabla'); if (i >= 0) P.splice(i, 1); } // altı açık: kadehler ara tablanın altından asılır
      if (m.tip === 'kli_ilac') for (const q of P.filter(q => q.mentese === 'sag')) { P.push({ ad: 'Dolap kilidi', x: q.x + 14, y: q.y + q.sy / 2 - 9, z: q.z + q.sz, sx: 18, sy: 18, sz: 4, mat: 'inox', tur: 'cihaz', yuvarlak: 'z', ac: q.ac }); }
      if (m.tip.startsWith('kar_')) for (const q of P.filter(q => (q.ad === 'Kapak' || q.ad === 'Çekmece önü') && q.sx >= 80 && q.sy >= 80)) { // bas-kilit: çekmecede ve kalkar kapakta ortada, yandan açılanda menteşenin karşısında
        const r = 13, orta = q.ad !== 'Kapak' || !['sol', 'sag'].includes(q.mentese), x = orta ? q.sx / 2 : q.mentese === 'sol' ? q.sx - 45 : 45, y = q.ad === 'Kapak' && orta ? 45 : q.sy - 45;
        q.bosluk = [{ ac: 'bas-kilit deliği Ø26', hat: daireHat(x, y, r) }];
        P.push({ ad: 'Bas-kilit', x: q.x + x - 15, y: q.y + y - 15, z: q.z + q.sz, sx: 30, sy: 30, sz: 6, mat: 'inox', tur: 'cihaz', yuvarlak: 'z', ...(q.ac ? { ac: q.ac } : null), ...(q.cek != null ? { cek: q.cek } : null) });
      }
      if (m.tip === 'kar_mutfak' && w >= 700) { // evye kapaklı bölmenin, ocak çekmecelerin üstünde
        const y = h + KAPAK_K, ew = Math.min(400, w / 2 - 60), ed = Math.min(350, d - 80), z = 40, cek = P.find(q => q.ad === 'Çekmece önü'), solda = !!cek && cek.x + cek.sx / 2 < w / 2, o2 = w * (solda ? 0.25 : 0.75) - ew / 2, e1 = w * (solda ? 0.75 : 0.25) - ew / 2;
        k('Karavan evyesi', e1, y, z, ew, 4, ed, 'inox', 'cihaz'); k('Evye tekne içi', e1 + 25, y + 4, z + 25, ew - 50, 1, ed - 50, 'koyu', 'cihaz'); sil('Batarya', e1 + ew / 2, y + 4, z + 14, 9, 170, 'inox'); k('Batarya ağzı', e1 + ew / 2 - 7, y + 160, z + 14, 14, 12, 130, 'inox', 'cihaz');
        k('Karavan ocağı', o2, y, z, ew, 5, ed, 'siyah', 'cihaz'); for (const f of [0.28, 0.72]) { sil('Ocak gözü', o2 + ew * f, y + 5, z + ed * 0.5, 55, 8, 'koyu'); sil('Ocak gözü içi', o2 + ew * f, y + 13, z + ed * 0.5, 28, 5, 'inox'); }
      }
      if (m.tip === 'pet_yatak') { const o = ogeler.find(o => o.hucre && o.tur === 'acik'); if (o) k('Hayvan minderi', o.ic.x0 + 15, o.ic.y0, IC + 15, o.ic.x1 - o.ic.x0 - 30, 90, D - IC - 30, 'kumas', 'cihaz'); }
      if (m.ustu === 'cam') k('Cam üst', 0, h, 0, w, UST_CAM, d + KAPAK_K, 'cam');
      else if (USTLER[m.ustu] && !LAVABOLAR[m.lavabo]) {
        k(m.ustu === 'minder' ? 'Oturma tablası' : 'Üst kapama tablası', 0, h, 0, w, KAPAK_K, d + KAPAK_K, 'kapak');
        if (BAGLANTI_KURAL) { // alttan, gövdenin üst tablasından ya da kayıtlarından vidalanır; dikmenin üstüne gelen vida yana kayar
          const dik = P.filter(q => q.ad === 'Dikme' && q.y + q.sy > h - T - 2).map(q => q.x + q.sx / 2), xs = vidaYer(T, w - T, 60, 500).map(x => { const c = dik.find(c => Math.abs(c - x) < 30); return c == null ? x : c + (x < c ? -40 : 40); });
          for (const q of P) if (q.ad === 'Üst tabla' || q.ad === 'Ön kayıt' || q.ad === 'Arka kayıt') ekDelik(q, 'vida: ' + (m.ustu === 'minder' ? 'oturma tablası' : 'üst kapama tablası'), xs.flatMap(x => (q.ad === 'Üst tabla' && q.sz >= 280 ? [q.z + 90, q.z + q.sz - 90] : [q.z + q.sz / 2]).map(z => [x, 0, z])));
        }
        if (m.tip === 'pet_mama') { // iki kap: tablada ve altındaki gövde tablasında delik, kap kenarından asılı durur
          const r = kapCapi(m) / 2, z = d / 2 + 5;
          for (const q of P) if (q.ad === 'Üst tabla' || q.ad === 'Üst kapama tablası') q.bosluk = [w * 0.27, w * 0.73].map(x => ({ ac: 'mama kabı deliği', hat: daireHat(x - q.x, z - q.z, r) }));
          for (const x of [w * 0.27, w * 0.73]) { P.push({ ad: 'Mama kabı', sekil: 'sil', x, y: h + KAPAK_K, z, r: r + 9, h: 4, mat: 'inox', tur: 'cihaz' }); P.push({ ad: 'Mama kabı içi', sekil: 'sil', x, y: h + KAPAK_K + 4, z, r: r - 4, h: 1, mat: 'koyu', tur: 'cihaz' }); }
        }
        if (m.ustu === 'minder') k('Minder', 8, h + KAPAK_K, 8, w - 16, 45, d + KAPAK_K - 16, 'kumas', 'cihaz');
      }
      if ((m.tip === 'duk_banko' || m.tip === 'gar_ada') && m.duvar === 'ada' && m.musteri !== 0) k(m.tip === 'gar_ada' ? 'Ada arka paneli' : 'Müşteri paneli', 0, 0, -KAPAK_K, w, h, KAPAK_K, 'kapak'); // ortada duran bankonun müşteriye bakan yüzü
      if (LAVABOLAR[m.lavabo]) {
        const kas = P.filter(q => q.ad === 'Çekmece kasası'), tepe = Math.max(...kas.map(q => q.y));
        for (const q of kas) if (q.y > tepe - 5) q.sifon = true; // en üstteki çekmece sifonun yerini boş bırakır
        lavaboKur();
        if (DOLAP_KURAL && gommeLavabo(m)) { // çekmece teknenin, dikme dik kayıdın altında kalır
          const dip = Math.min(...P.filter(q => q.ad === 'Lavabo teknesi').map(q => q.y));
          for (const q of kas) q.sy = Math.min(q.sy, Math.max(40, dip - 5 - q.y));
          for (const q of P) if (q.ad === 'Dikme' && q.y + q.sy > h - DIK_KAYIT) q.sy = h - DIK_KAYIT - q.y;
        }
      }
      if (m.ayakli && m.y > 60) for (const x of [25, w - 55]) for (const z of [40, d - 60]) k('Metal ayak', x, -m.y, z, 30, m.y, 30, 'siyah', 'cihaz');
      break;
    }
    case 'not_yazi':
      k('Not etiketi', 0, 0, 0, w, h, d, 'sari', 'tesisat');
      break;
    case 'olcu_cizgi': // m.on: ölçü dolabın önünden alındıysa çizginin duvardan uzaklığı
      if (w >= h) { // yatay ölçü: çizgi ve iki uçta işaret
        k('Ölçü çizgisi', 0, h / 2 - 3, m.on || 0, w, 6, d, 'mavi', 'tesisat');
        k('Ölçü ucu', 0, 0, m.on || 0, 6, h, d, 'mavi', 'tesisat'); k('Ölçü ucu', w - 6, 0, m.on || 0, 6, h, d, 'mavi', 'tesisat');
      } else {
        k('Ölçü çizgisi', w / 2 - 3, 0, m.on || 0, 6, h, d, 'mavi', 'tesisat');
        k('Ölçü ucu', 0, 0, m.on || 0, w, 6, d, 'mavi', 'tesisat'); k('Ölçü ucu', 0, h - 6, m.on || 0, w, 6, d, 'mavi', 'tesisat');
      }
      break;
    case 'priz':
      k('Priz kapağı', 0, 0, 0, w, h, d, 'dograma', 'tesisat');
      k('Priz yuvası', w * 0.2, h * 0.2, d, w * 0.6, h * 0.6, 2, 'koyu', 'tesisat');
      break;
    case 'anahtar':
      k('Anahtar kapağı', 0, 0, 0, w, h, d, 'dograma', 'tesisat');
      k('Anahtar tuşu', w * 0.3, h * 0.15, d, w * 0.4, h * 0.7, 4, 'inox', 'tesisat');
      break;
    case 'su_giris':
      k('Soğuk su', 0, 0, 0, w * 0.35, h, d, 'mavi', 'tesisat');
      k('Sıcak su', w * 0.65, 0, 0, w * 0.35, h, d, 'kirmizi', 'tesisat');
      break;
    case 'gider':
      k('Gider', 0, 0, 0, w, h, d, 'koyu', 'tesisat');
      k('Gider ağzı', w * 0.2, h * 0.2, d, w * 0.6, h * 0.6, 3, 'siyah', 'tesisat');
      break;
    case 'dogalgaz':
      k('Gaz borusu', w * 0.3, 0, 0, w * 0.4, h, d * 0.6, 'sari', 'tesisat');
      k('Gaz vanası', 0, h * 0.35, d * 0.5, w, h * 0.3, d * 0.5, 'sari', 'tesisat');
      break;
    case 'spot':
      sil('Spot gövdesi', w / 2, 6, d / 2, w / 2, h - 6, 'inox');
      sil('Spot ışığı', w / 2, 0, d / 2, w * 0.36, 6, 'isik');
      break;
    case 'plafonyer':
      sil('Lamba tabanı', w / 2, h - 16, d / 2, w * 0.3, 16, 'inox');
      sil('Lamba camı', w / 2, 0, d / 2, w / 2, h - 16, 'isik');
      break;
    case 'tv':
      k('Ekran çerçevesi', 0, 0, 0, w, h, d, 'siyah', 'dekor');
      k('Ekran', 18, 18, d, w - 36, h - 36, 2, 'koyu', 'dekor');
      break;
    case 'panel_yan':
      k('Yan bitiş paneli', 0, 0, 0, w, h, d, 'kapak', 'kapak');
      break;
    case 'kapama_kavis': { // sıranın açık ucunu yuvarlak kapatır: düz ön (a), çeyrek daire (R), düz yan (b). Kaburgalar kavisKaburga'dadır
      const { R, a, b, n } = kavisOlcu(m), K = KAPAK_K;
      P.push({ ad: 'Kavisli kapama', sekil: 'ceyrek', x: a, y: 0, z: b, rx: R, rz: R, h, mat: 'kapak', tur: 'kapak' });
      if (b > 0) k('Yan bitiş paneli', w - K, 0, 0, K, h, b, 'kapak', 'kapak');
      if (a > 0) k('Ön kapama paneli', 0, 0, d - K, a, h, K, 'kapak', 'kapak');
      for (const y of [0, h - T]) { // üstten ve alttan görünen kaburganın düz bölümü; kendisi ayrıca kesildiği için süs sayılır
        if (b > 0) { k('Kapama tablası', 0, y, 0, w - K, T, b, 'govde'); P[P.length - 1].sus = 1; }
        if (a > 0) { k('Kapama tablası', 0, y, b, a, T, R - K, 'govde'); P[P.length - 1].sus = 1; }
      }
      if (kavisTezgahi(m)) {
        const tas = Math.max(0, TEZGAH_TASMA - KAPAK_K - 2); // derinliği kapağı da örter: taşmanın kalanı
        k('Tezgah', 0, h, 0, a, TEZGAH_K, d + tas, 'tezgah', 'tezgah');
        k('Tezgah', a, h, 0, R, TEZGAH_K, b, 'tezgah', 'tezgah');
        P.push({ ad: 'Tezgah', sekil: 'ceyrek', x: a, y: h, z: b, rx: R, rz: R + tas, h: TEZGAH_K, mat: 'tezgah', tur: 'tezgah' });
      }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'panel_yatay':
      k('Yatay panel', 0, 0, 0, w, h, d, 'kapak', 'kapak');
      break;
    case 'dolgu': // yalnızca ön yüzde şerit; arkası boş (duvar payı)
      k('Dolgu baza', 0, 0, d - 50, w, BAZA, T, 'baza');
      k('Duvar dolgusu', 0, m.y === 0 ? BAZA : 0, d, w, m.y === 0 ? h - BAZA : h, KAPAK_K, 'kapak', 'kapak');
      break;
    case 'alt_sise': { // siseTip: cek (kapağı öne çekilen tel şişelik) | kapak (menteşeli kapak, içi raflı) | yoksa kapaksız, sık raflı
      baza(); kasa(BAZA, h - BAZA, false, m.siseTip === 'cek' ? 0 : m.raf);
      if (!m.siseTip) break;
      const ilk = P.length;
      kapaklar(0, BAZA, w, h - BAZA, 1, 'ust');
      if (m.siseTip !== 'cek') break;
      for (const q of P.slice(ilk)) if (q.tur === 'kulp' && q.mat === 'kulp' && !['boy', 'gola'].includes(kulpTip)) q.x = w / 2 - q.sx / 2; // kulp kapağın ortasında: çekerek açılır
      siselik();
      const cek = Math.min(d - 120, 430);
      for (let i = ilk; i < P.length; i++) if (!P[i].gola) { delete P[i].ac; delete P[i].mentese; P[i].cek = cek; if (P[i].tur === 'kapak') P[i].onBagli = true; }
      break;
    }
    case 'ust_mikro': { // altta mikrodalga nişi, üstte kapaklı bölme
      kasa(0, h, true, 0);
      const nis = Math.min(400, h - 200);
      k('Ara raf', T, nis, IC, w - 2 * T, T, d - IC, 'govde');
      k('Mikrodalga gövdesi', T + 20, T + 4, 40, w - 2 * T - 40, nis - T - 30, d - 68, 'siyah', 'cihaz');
      cihaz.mikro(T + 20, T + 4, d - 28, w - 2 * T - 40, nis - T - 30);
      kapaklar(0, nis + T, w, h - nis - T, m.kapak, 'alt');
      break;
    }
    case 'boy_ankastre': { // ankastre buzdolabı dolabı: iki boydan kapak
      baza(); kasa(BAZA, h - BAZA, true, 0);
      const altH = Math.round((h - BAZA) * 0.36);
      if (!CIHAZ_KURAL) k('Ara raf', T, BAZA + altH - T, IC, w - 2 * T, T, d - IC, 'govde');
      else if (h - BAZA - 3 * T - BUZ_NIS >= 60) cihazRafi(BAZA + T + BUZ_NIS); // buzdolabı tek boydan nişe girer, üstünde küçük göz kalır
      kapaklar(0, BAZA, w, altH, 1, 'ust');
      kapaklar(0, BAZA + altH, w, h - BAZA - altH, 1, 'orta');
      break;
    }
    case 'alt_kavis': case 'ust_kavis': case 'ust_kavis_acik': {
      // Bitiş dolabı: dış ön köşe çeyrek daire. a: düz bölüm, b: kavisin duvara uzaklığı. Kavis varsayılan sağda.
      const R = Math.min(w, d), a = w - R, b = d - R;
      const cey = (ad, y, hh, rx, rz, mat, tur = 'govde') =>
        P.push({ ad, sekil: 'ceyrek', x: a, y, z: b, rx, rz, h: hh, mat, tur });
      const dilim = (ad, y, hh, mat, tur, tas = 0) => {
        const x0 = DOLAP_KURAL && tur === 'govde' ? T : 0; // tablalar yanların arasındadır
        k(ad, x0, y, 0, a - x0, hh, d + tas, mat, tur);
        k(ad, Math.max(a, x0), y, 0, a + R - x0 - Math.max(a, x0), hh, b, mat, tur);
        cey(ad, y, hh, R, R + tas, mat, tur);
      };
      // Alt: bazalı, kapaklı, tezgahlı. Üst: bazasız. Açık: kapaksız kavisli raf.
      const altMi = m.tip === 'alt_kavis', acik = m.tip === 'ust_kavis_acik', Y0 = altMi ? BAZA : 0;
      if (altMi) {
        k('Baza', 0, 0, 40, a, BAZA, d - 90, 'baza');
        k('Baza', a, 0, 40, R - 50, BAZA, b - 40, 'baza');
        cey('Baza', 0, BAZA, R - 50, R - 50, 'baza');
      }
      // Köşe gövdesi kuralında (kanallı): yan panel duvara kadar uzanır, arkalık yanın ve tablaların kanalına girer.
      // Kavis tarafında yan panel yoksa (kavis duvara kadar iniyorsa) arkalığın o ucu serbesttir, alt ve üst tablanın kanalı taşır.
      const kanalli = KOSE_KURAL && ARK_KANAL, g = kanalli ? 0 : ARK;
      if (kanalli) {
        const et = T - KANAL_DERIN, sagYan = b >= KANAL_ARKA + ARK + 10; // kavis tarafında kanal açılacak kadar derin yan panel var mı
        k('Arkalık', et, Y0 + et, KANAL_ARKA, (sagYan ? w - et : w - 1) - et, h - Y0 - 2 * et, ARK, 'govde');
      } else k('Arkalık', 0, Y0, 0, w, h - Y0, ARK, 'govde');
      k('Yan', 0, Y0, g, T, h - Y0, d - g, 'govde');
      k('Yan', w - T, Y0, g, T, h - Y0, b - g, 'govde');
      dilim('Alt tabla', Y0, T, 'govde', 'govde');
      dilim('Üst tabla', h - T, T, 'govde', 'govde');
      // Raf: köşe gövdesi kuralında yan panelden 1 mm içeride başlar, arkalığa dayanır, ön kenarı (kavis dahil) 20 mm içeridedir
      const kavisRaf = y => {
        if (!KOSE_KURAL) { dilim('Raf', y, T, 'govde', 'govde'); return; }
        const ic = kanalli ? IC : ARK, x0 = T + 1, cx = Math.max(a, x0), cz = Math.max(b, ic), ucX = a + R - 20, ucZ = b + R - 20;
        k('Raf', x0, y, ic, a - x0, T, d - 20 - ic, 'govde');
        k('Raf', cx, y, ic, ucX - cx, T, cz - ic, 'govde');
        if (ucX - cx > 0 && ucZ - cz > 0) P.push({ ad: 'Raf', sekil: 'ceyrek', x: cx, y, z: cz, rx: ucX - cx, rz: ucZ - cz, h: T, mat: 'govde', tur: 'govde' });
      };
      for (let i = 1; i <= (m.raf || 0); i++) kavisRaf(Y0 + T + (h - Y0 - 2 * T) * i / (m.raf + 1));
      const ky = Y0 + B, kh = h - Y0 - 2 * B;
      if (!acik) {
        if (a >= 150) {
          onPanel('Kapak', B, ky, a - 2 * B, kh);
          if (kulpVar) { const boy = Math.min(160, kh - 60); kulpK('kapak', altMi ? 'ust' : 'alt', 28, altMi ? ky + kh - 40 - boy : ky + 40, d + KAPAK_K, 12, boy, 26); }
        } else k('Dolgu', 0, ky, d, a, kh, KAPAK_K, 'kapak', 'kapak');
        cey('Kavisli kapak', ky, kh, R + 2, R + KAPAK_K, 'kapak', 'kapak');
        // Kapak modeli kavisli yüzeyde: çerçeveli modellerde alt ve üst kuşak ile iki uçta dikme, kanallıda dikey kanallar
        const c = model === 'cerceve' ? 70 : model === 'ince' ? 28 : 0;
        if (c && kh > 2 * c + 40 && R > 2 * c + 40) {
          cey('Kapak çerçevesi', ky, c, R + 8, R + KAPAK_K + 6, 'kapak', 'kapak');
          cey('Kapak çerçevesi', ky + kh - c, c, R + 8, R + KAPAK_K + 6, 'kapak', 'kapak');
          k('Kapak çerçevesi', a + R + 2, ky + c, b, 6, kh - 2 * c, c, 'kapak', 'kapak');
          k('Kapak çerçevesi', a, ky + c, b + R + KAPAK_K, c, kh - 2 * c, 6, 'kapak', 'kapak');
        } else if (model === 'kanal') {
          const n = Math.max(3, Math.round(R * Math.PI / 2 / 70));
          for (let i = 1; i < n; i++) {
            const t = Math.PI / 2 * i / n;
            k('Kanal', a + (R + 2) * Math.cos(t) - 1.5, ky + 4, b + (R + KAPAK_K) * Math.sin(t) - 1.5, 3, kh - 8, 3, 'koyu', 'kapak');
          }
        }
      }
      if (altMi) dilim('Tezgah', h, TEZGAH_K, 'tezgah', 'tezgah', TEZGAH_TASMA);
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'ust_kapak': case 'ust_tepe': case 'ust_buzustu':
      kasa(0, h, true, m.raf);
      bolmeKapak(0, h, 'alt');
      break;
    case 'ust_kose': { // kör bölüm komşu duvarın üst dolabının arkasında kalır: o dolabın derinliği, kapağı ve açılma payı kadar
      kasa(0, h, true, m.raf);
      const kor = ustKorPay(m), kw = w - kor, solKor = m.korYon === 'sol', eski = m.mentese;
      k('Kör panel', solKor ? 0 : kw, 0, d, kor, h, KAPAK_K, 'govde');
      m.mentese = solKor ? 'sol' : 'sag';
      kapaklar(solKor ? kor : 0, 0, kw, h, kw >= 620 ? 2 : 1, 'alt');
      koseBagla(0, solKor, kor, false);
      m.mentese = eski;
      break;
    }
    case 'ust_cam':
      kasa(0, h, true, m.raf);
      bolmeKapak(0, h, 'alt', true);
      break;
    case 'ust_acik':
      kasa(0, h, true, m.raf);
      break;
    case 'davlumbaz': {
      const bw = Math.min(300, w - 100), tur = m.davTip || 'baca';
      if (tur === 'gomme') { // aspiratör dolabın içinde: dışarıdan üst dolap gibi görünür
        const gd = Math.min(d, 320);
        arkalik(40, h - 40, true);
        k('Sol yan', 0, 40, GZ, T, h - 40, gd - GZ, 'govde');
        k('Sağ yan', w - T, 40, GZ, T, h - 40, gd - GZ, 'govde');
        k('Alt tabla', T, 40, GZ, w - 2 * T, T, gd - GZ, 'govde');
        k('Üst tabla', T, h - T, GZ, w - 2 * T, T, gd - GZ, 'govde');
        const n = w >= 700 ? 2 : 1, ara = YENI_KURAL ? 2 * B : B, dw = (w - 2 * B - ara * (n - 1)) / n; // yeni kuralda iki kapak arası 2 × boşluk
        for (let i = 0; i < n; i++) {
          onKur('Kapak', 'kapak', 'alt', n === 1 || i === 1 ? 'sag' : 'sol', B + i * (dw + ara), 40 + B, dw, h - 40 - 2 * B, { on: gd, ham: true });
          if (kulpVar) kulpK('kapak', 'alt', n === 1 ? B + dw - 40 : i === 0 ? B + dw - 40 : B + ara + dw + 28, 40 + B + 40, gd + KAPAK_K, 12, 160, 26);
        }
        k('Aspiratör', 20, 0, 30, w - 40, 40, gd - 10, 'inox', 'cihaz');
        k('Filtre', 50, -4, 60, w - 100, 4, gd - 80, 'koyu', 'cihaz');
      } else if (tur === 'kutu') { // kutu gövde: kalın paslanmaz blok + baca
        k('Davlumbaz gövdesi', 0, 0, 0, w, 260, d, 'inox', 'cihaz');
        k('Filtre', 40, -4, 60, w - 80, 4, d - 120, 'koyu', 'cihaz');
        k('Baca', (w - bw) / 2, 260, 0, bw, h - 260, 260, 'inox', 'cihaz');
      } else if (tur === 'cam') { // dikey siyah camlı duvar tipi
        k('Davlumbaz gövdesi', 0, 80, 0, w, 420, 110, 'siyah', 'cihaz');
        k('Davlumbaz camı', 30, 110, 110, w - 60, 360, 5, 'koyu', 'cihaz');
        k('Emiş ağzı', 20, 40, 0, w - 40, 40, 200, 'inox', 'cihaz');
        k('Baca', (w - bw) / 2, 500, 0, bw, h - 500, 220, 'inox', 'cihaz');
      } else {
        k('Davlumbaz gövdesi', 0, 0, 0, w, 60, d, 'inox', 'cihaz');
        k('Filtre', 40, -4, 60, w - 80, 4, d - 120, 'koyu', 'cihaz');
        k('Baca', (w - bw) / 2, 60, 0, bw, h - 60, 260, 'inox', 'cihaz');
      }
      break;
    }
    case 'davlumbaz_ada': { // tavandan sarkar: gövde altta ortalı, baca tavana kadar
      k('Davlumbaz gövdesi', 0, 0, 0, w, 70, d, 'inox', 'cihaz');
      k('Filtre', 50, -4, 50, w - 100, 4, d - 100, 'koyu', 'cihaz');
      const bw = Math.min(320, w - 120, d - 120);
      k('Baca', (w - bw) / 2, 70, (d - bw) / 2, bw, h - 70, bw, 'inox', 'cihaz');
      break;
    }
    case 'boy_kiler': {
      baza(); kasa(BAZA, h - BAZA, true, m.raf);
      const altH = Math.round((h - BAZA) * 0.6);
      bolmeKapak(BAZA, altH, 'ust');
      bolmeKapak(BAZA + altH, h - BAZA - altH, 'alt');
      break;
    }
    case 'boy_egik': { // üstü eğik: yanlar farklı boyda, üst tabla eğimli, kapak ve arkalık yamuk (kesim ve işleme kesim.js, isleme.js'te 'egik' biçiminden okunur)
      const E = egikOlcu(m), dt = T / E.cos, y0 = BAZA;
      const eg = (ad, x, y, z, sx, sz, u, a, mat, tur = 'govde') => { P.push({ ad, sekil: 'egik', x, y, z, sx, sy: Math.max(u[0], u[1]) - y, sz, mat, tur, e: { eksen: 'x', a0: a ? a[0] - y : 0, a1: a ? a[1] - y : 0, u0: u[0] - y, u1: u[1] - y } }); return P[P.length - 1]; };
      baza();
      if (ARK_KANAL) { const et = T - KANAL_DERIN; eg('Arkalık', et, y0 + et, KANAL_ARKA, w - 2 * et, ARK, [E.ust(et) - dt, E.ust(w - et) - dt], null, 'govde'); } else eg('Arkalık', 0, y0, 0, w, ARK, [E.ust(0), E.ust(w)], null, 'govde');
      const yl = eg('Sol yan', 0, y0, GZ, T, d - GZ, [E.ust(0), E.ust(T)], null, 'govde'), yr = eg('Sağ yan', w - T, y0, GZ, T, d - GZ, [E.ust(w - T), E.ust(w)], null, 'govde');
      k('Alt tabla', T, y0, GZ, w - 2 * T, T, d - GZ, 'govde');
      const t0 = E.ust(T), t1 = E.ust(w - T), ut = eg('Eğik üst tabla', T, Math.min(t0, t1) - dt, GZ, w - 2 * T, d - GZ, [t0, t1], [t0 - dt, t1 - dt], 'govde'), zs = vidaYer(GZ, d, 60, 6000);
      if (E.aci <= EGIK_VIDA) { ekDelik(yl, 'vida: eğik üst tabla', zs.map(z => [0, t0 - dt / 2, z])); ekDelik(yr, 'vida: eğik üst tabla', zs.map(z => [0, t1 - dt / 2, z])); ut.ekAlin = 2 * zs.length; }
      const ic = Math.min(t0, t1) - dt - y0 - T, rn = Math.min(m.raf || 0, Math.max(0, Math.floor((ic + T) / (150 + T)) - 1)); // raflar alçak yanın boyuna kadar, dolabı boydan boya geçer
      for (let i = 1; i <= rn; i++) rafKoy(y0 + T + (ic + T) * i / (rn + 1) - T);
      if (m.kapak) {
        const x = B, dw = w - 2 * B, y = y0 + B, pay = B / E.cos, uz = [E.ust(x) - pay, E.ust(x + dw) - pay], men = Math.abs(E.sag - E.sol) < 1 ? m.mentese : E.sag > E.sol ? 'sag' : 'sol'; // menteşe yüksek yanda
        const q = eg('Kapak', x, y, d, dw, KAPAK_K, uz, null, 'kapak', 'kapak'), ac = { x: men === 'sol' ? x : x + dw, z: d, yon: men }; q.mentese = men; q.ac = ac;
        const oz = kapakStili(model).ozel, De = oz && kapakDeseni(oz, dw, q.sy, { u0: q.e.u0, u1: q.e.u1 }); // kapak atölyesi modeli: gözlerin üstü de eğimi izler
        if (De?.hucre.length) q.ozel = oz;
        if (De?.cam) { const c = De.cam, t = camTuru(CAM_AYAR.tur), g = eg('Kapak camı (yuvalı)', x + c.x, y + c.y, d + Math.max(0, oz.yuvaDer - oz.camK), c.w, oz.camK, [y + c.y + c.u0, y + c.y + c.u1], null, camOpak(t[0]) ? (t[0] === 'ayna' ? 'ayna' : 'siyah') : 'cam', 'kapak'); g.ac = ac; g.renk = t[2]; g.camTur = t[0]; g.camYuzey = CAM_AYAR.yuzey; }
        else if (De?.hucre.length) for (const h of De.hucre) h.hat.forEach(([ax, ay], i) => { const [bx, by] = h.hat[(i + 1) % h.hat.length], n = ax === bx || ay === by ? 1 : Math.ceil(Math.abs(bx - ax) / 12); // çizgiler (eğik kenar basamak basamak)
          for (let s = 0; s < n; s++) { const x0 = ax + (bx - ax) * s / n, x1 = ax + (bx - ax) * (s + 1) / n, y0 = ay + (by - ay) * s / n, y1 = ay + (by - ay) * (s + 1) / n; P.push({ ad: 'Kapak süsü', x: x + Math.min(x0, x1) - 1, y: y + Math.min(y0, y1) - 1, z: d + KAPAK_K, sx: Math.abs(x1 - x0) + 2, sy: Math.abs(y1 - y0) + 2, sz: 0.6, mat: 'kapak', tur: 'kapak', sus: true, ton: 0.6, ac }); } });
        if (kulpVar) {
          const kx = men === 'sol' ? x + dw - 40 : x + 28, enUst = Math.min(E.ust(kx), E.ust(kx + 12)) - pay - 40, boy = kulpTip === 'boy' ? enUst + 28 - y : Math.min(160, enUst - y - 40), n = P.length;
          kulpK('kapak', 'orta', kx, kulpTip === 'boy' ? y + 12 : Math.min(enUst - boy, 1050 - boy / 2), d + KAPAK_K, 12, boy, 26); if (P[n]) P[n].ac = ac;
        }
      }
      break;
    }
    case 'boy_cekkiler': { // tek boy ön yüz; arkasındaki sepetlerle birlikte öne çekilir, kulbu ortadadır
      baza(); kasa(BAZA, h - BAZA, true, 0);
      kapaklar(0, BAZA, w, h - BAZA, 1, 'orta');
      if (m.donanim) for (const q of P) if (q.tur === 'kulp' && q.mat === 'kulp' && kulpTip !== 'boy') q.x = w / 2 - q.sx / 2;
      break;
    }
    case 'alt_uc': case 'ust_uc': { // ucu açık raf: yan paneli dolap tarafında, kalın sırt paneli; raflar sabittir
      const alt = m.tip === 'alt_uc', y0 = alt ? BAZA : 0, hh = h - y0, n = Math.max(0, m.raf || 0);
      if (alt) { k('Baza', 0, 0, 40, w - 50, BAZA, d - 90, 'baza'); k('Baza', w - 50 - T, 0, 40, T, BAZA, d - 90 - T, 'baza'); }
      k('Yan', 0, y0, 0, T, hh, d, 'govde');
      k('Sırt paneli', T, y0, 0, w - T, hh, T, 'govde');
      for (let i = 0; i <= n + 1; i++) { k(i === 0 ? 'Alt tabla' : i > n ? 'Üst tabla' : 'Ara tabla', T, y0 + (hh - T) * i / (n + 1), T, w - T, T, d - T, 'govde'); const q = P[P.length - 1]; q.ucBant = true;
        const xs = vidaYer(T, w, 40, 250); ekDelik(sonuncu('Sırt paneli'), 'vida: ' + q.ad.toLocaleLowerCase('tr'), xs.map(x => [x, q.y + T / 2, 0])); q.ekAlin = xs.length; } // tablalar sırttan da vidalanır
      { const ys = vidaYer(y0 + T, y0 + hh - T, 120, 350); ekDelik(sonuncu('Yan'), 'vida: sırt paneli', ys.map(y => [0, y, T / 2])); if (sonuncu('Sırt paneli')) sonuncu('Sırt paneli').ekAlin = ys.length; }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'gen_masa': { // yanlar yere iner, üst tabla kapak malzemesinden; keson: çekmeceli bölüm
      const H = h - KAPAK_K, kes = masaKesonlari(m);
      k('Sol yan', 0, 0, GZ, T, H, d - GZ, 'govde'); k('Sağ yan', w - T, 0, GZ, T, H, d - GZ, 'govde');
      k('Ön kayıt', T, H - T, d - 100, w - 2 * T, T, 100, 'govde'); k('Arka kayıt', T, H - T, IC, w - 2 * T, T, 100, 'govde');
      let da = T, db = w - T; // diz boşluğunun iki yanı
      for (const [x0, en] of kes) {
        const sol = x0 === 0, et = T - KANAL_DERIN;
        k('Dikme', sol ? en - T : x0, 0, GZ, T, H - T, d - GZ, 'govde');
        if (sol) da = en; else db = x0;
        k('Alt tabla', x0 + T, BAZA, GZ, en - 2 * T, T, d - GZ, 'govde');
        if (ARK_KANAL) k('Arkalık', x0 + et, BAZA + et, KANAL_ARKA, en - 2 * et, H - T - BAZA - et, ARK, 'govde'); else k('Arkalık', x0, BAZA, 0, en, H - BAZA, ARK, 'govde');
        k('Keson bazası', x0 + T, 0, d - 50 - T, en - 2 * T, BAZA, T, 'govde');
        cekmeceler(BAZA, H - BAZA, 3, x0, en, { x0: x0 + T, w: en - 2 * T });
      }
      k('Masa perdesi', da, H - T - 350, IC, db - da, 350, T, 'govde');
      masaBagla(P, H, da, db);
      k('Masa tablası', 0, H, 0, w, KAPAK_K, d + KAPAK_K, 'kapak');
      kabloAc(P[P.length - 1], w, H + KAPAK_K, kes);
      break;
    }
    case 'duk_yonetici': case 'duk_resepsiyon': { // çekmeceli masa + müşteri tarafında yere inen panel; resepsiyonda panelin üstünde yüksek tabla ve altında açık göz
      const K = KAPAK_K, kot = calismaKotu(m), yuksek = kot < h, ust = h - K;
      for (const q of parcalar({ ...m, tip: 'gen_masa', h: kot, d: d - K }, kayit)) P.push(q);
      for (const q of P) {
        q.z += K;
        for (const l of [q.ekDelik, q.delikler]) if (l) for (const n of l) n.z += K;
        if (q.ac?.z != null) q.ac = { ...q.ac, z: q.ac.z + K };
      }
      k('Müşteri paneli', 0, 0, 0, w, yuksek ? ust : kot, K, 'kapak');
      if (!yuksek) { for (const q of P) if (q.ad === 'Müşteri paneli') q.sy = kot; break; }
      const tabla = sonuncu('Masa tablası'), gz = Math.min(UST_GOZ, d - K - 250), gh = ust - kot, zs = vidaYer(K, K + gz, 50), orta = w > 1200;
      const yanlar = [['Üst göz yanı', 0], ['Üst göz yanı', w - T], ...(orta ? [['Üst göz dikmesi', w / 2 - T / 2]] : [])];
      k('Üst göz tablası', T, ust - T, K, w - 2 * T, T, gz, 'govde');
      const ug = sonuncu('Üst göz tablası');
      for (const [ad, x] of yanlar) { k(ad, x, kot, K, T, ad === 'Üst göz yanı' ? gh : gh - T, gz, 'govde'); ekDelik(tabla, 'vida: ' + ad.toLocaleLowerCase('tr'), zs.map(z => [x + T / 2, 0, z])); P[P.length - 1].ekAlin = zs.length; }
      ekDelik(ug, 'vida: yüksek tabla', vidaYer(T, w - T).flatMap(x => (Math.abs(x - w / 2) < 40 && orta ? [x + 50] : [x]).flatMap(x => [K + 50, K + gz - 50].map(z => [x, 0, z]))));
      k('Yüksek tabla', 0, ust, 0, w, K, K + gz + 20, 'kapak');
      break;
    }
    case 'duk_masa': case 'duk_toplanti': { // hazır metal iskelet (60 × 30 profil) üstünde tek tabla
      const H = h - KAPAK_K, a = 60, ic = 30, X = [ic, w - ic - a], Z = [ic, d - ic - ic];
      k('Masa tablası', 0, H, 0, w, KAPAK_K, d, 'kapak');
      if (m.kablo) kabloAc(P[P.length - 1], w, h, []);
      for (const x of X) { for (const z of Z) k('Metal masa ayağı', x, 0, z, a, H - 30, 30, 'siyah', 'cihaz'); k('Metal iskelet', x, H - 30, ic, a, 30, d - 2 * ic, 'siyah', 'cihaz'); }
      for (const z of Z) k('Metal iskelet', ic + a, H - 30, z, w - 2 * (ic + a), 30, 30, 'siyah', 'cihaz');
      if (m.perde) k('Masa perdesi', ic + a, H - 30 - 350, ic + 6, w - 2 * (ic + a), 350, T, 'govde');
      break;
    }
    case 'sal_bank': case 'sal_sedir': { // sandık: yanlar yere iner, oturma kapağı arkadaki sabit şeride menteşelidir
      const K = KAPAK_K, kot = oturmaKotu(m), H = kot - K, sirt = m.tip === 'sal_sedir', kl = sirt ? m.kolluk : '', a = kl === 'sol' || kl === 'iki' ? K : 0, b = w - (kl === 'sag' || kl === 'iki' ? K : 0), za = sirt ? K : 0, L = b - a, y0 = 60, n = L > 1200 ? 2 : 1, serit = 90;
      if (sirt) k('Sedir sırtlığı', 0, 0, 0, w, h, K, 'kapak');
      for (const x of [...(a ? [0] : []), ...(b < w ? [b] : [])]) k('Sedir kolu', x, 0, za, K, Math.min(h, kot + 220), d - za, 'kapak');
      k('Sol yan', a, 0, za, T, H, d - K - za, 'govde'); const sol = sonuncu('Sol yan'); k('Sağ yan', b - T, 0, za, T, H, d - K - za, 'govde'); const sag = sonuncu('Sağ yan');
      k('Alt tabla', a + T, y0, za, L - 2 * T, T, d - K - za, 'govde'); const alt = sonuncu('Alt tabla');
      k('Sandık arkası', a + T, y0 + T, za, L - 2 * T, H - y0 - T, T, 'govde'); const arka = sonuncu('Sandık arkası');
      if (n > 1) k('Dikme', a + L / 2 - T / 2, y0 + T, za + T, T, H - y0 - T, d - K - za - T, 'govde');
      const ys = vidaYer(y0 + T, H, 50, 250), xs = vidaYer(a + T, b - T, 90, 400).map(x => n > 1 && Math.abs(x - a - L / 2) < 30 ? x + 45 : x);
      for (const S of [sol, sag]) ekDelik(S, 'vida: sandık arkası', ys.map(y => [0, y, za + T / 2]));
      ekDelik(alt, 'vida: sandık arkası', xs.map(x => [x, 0, za + T / 2])); arka.ekAlin = 2 * ys.length + xs.length;
      k('Bank önü', a, 0, d - K, L, H, K, 'kapak');
      k('Arka şerit', a, H, za, L, K, serit, 'kapak');
      const ilk = P.length, kw = (L - 3 * (n - 1)) / n;
      for (let i = 0; i < n; i++) { k('Oturma kapağı', a + i * (kw + 3), H, za + serit + 2, kw, K, d - za - serit - 2, 'kapak'); k('Minder', a + i * (kw + 3) + 5, kot, za + serit + 6, kw - 10, 50, d - za - serit - 12, 'kumas', 'cihaz'); }
      for (let j = ilk; j < P.length; j++) P[j].ac = { x: 0, y: kot, z: za + serit, yon: 'ust', aci: 1.2 };
      if (sirt) for (let i = 0; i < Math.max(2, Math.round(L / 600)); i++) { const s = Math.max(2, Math.round(L / 600)); k('Sırt minderi', a + i * L / s + 8, kot + 52, K, L / s - 16, Math.min(380, h - kot - 60), 85, 'kumas', 'cihaz'); }
      break;
    }
    case 'gar_puf': { // odanın ortasında durur: dört yüzü de kapak malzemesidir
      for (const q of parcalarHam({ ...m, tip: 'sal_bank' })) P.push(/^(Sol yan|Sağ yan|Sandık arkası)$/.test(q.ad) ? { ...q, mat: 'kapak' } : q);
      break;
    }
    case 'sal_lkose': { // iki sandıklı oturma köşede L olur: duvar boyundaki kol köşeyi de alır (köşe sandıktır), yan kol ona dayanır
      const { kol, sirt } = kosOturma(m), ucKol = sirt && m.kolluk === 'iki', kot = oturmaKotu(m), sag = m.korYon === 'sag', T_ = sirt ? { tip: 'sal_sedir', kot } : { tip: 'sal_bank', h: kot };
      const A = parcalarHam({ ...m, ...T_, d: kol, kolluk: ucKol ? 'iki' : 'sol', korYon: undefined }), B = parcalarHam({ ...m, ...T_, w: m.d - kol, d: kol, kolluk: ucKol ? 'sol' : '', korYon: undefined });
      if (sirt) { const q = A.find(q => q.ad === 'Sedir kolu' && q.x === 0); q.ad = 'Köşe sırtlığı'; q.sy = h; }
      const bas = P.length; P.push(...A); if (sirt) { const b = A.find(q => q.ad === 'Sırt minderi'); k('Sırt minderi', KAPAK_K, b.y, KAPAK_K + 93, 85, b.sy, kol - KAPAK_K - 101, 'kumas', 'cihaz'); } // köşenin yan minderi
      for (const q of B) { // yan kol: kendi önünden bakışla kurulur, komşu duvara çevrilir (yerelCephe'nin tersi)
        const n = o => ({ ...o, x: o.z ?? 0, z: m.d - o.x }), r = { ...q, x: q.z, z: m.d - q.x - q.sx, sx: q.sz, sz: q.sx, cephe: 'x+' };
        if (q.ekDelik) r.ekDelik = q.ekDelik.map(n);
        if (q.ac) { delete r.ac; r.hg = { oge: 'yankol', don: { p: [q.ac.z, q.ac.y, 0], eksen: 'z', aci: q.ac.aci } }; }
        P.push(r);
      }
      const ortak = P.find(q => q.hg?.oge === 'yankol')?.hg; for (const q of P) if (q.hg?.oge === 'yankol') q.hg = ortak;
      if (sag) aynala(bas);
      break;
    }
    case 'sal_masa': { // levha ayaklı yemek masası: her ayak iki kat levha; kuşaklar iç kata dıştan vidalanır, dış kat vidaları kapatır
      if (metalMasaMi(m)) { for (const q of parcalar({ ...m, tip: 'duk_toplanti', ayakTip: undefined }, kayit)) P.push(q); break; }
      const K = KAPAK_K, H = h - K, ic = Math.min(200, Math.round(w * 0.1)), ad = d - 2 * Math.min(100, Math.round(d * 0.1)), z0 = (d - ad) / 2, x1 = ic + 2 * K, x2 = w - ic - 2 * K, kz = Math.min(160, ad / 4);
      for (const [x, icte] of [[ic, 0], [ic + K, 1], [x2, 1], [x2 + K, 0]]) { k('Masa ayağı', x, 0, z0, K, H, ad, 'kapak'); if (icte) ekDelik(P[P.length - 1], 'vida: masa kuşağı', [d / 2 - kz, d / 2 + kz].flatMap(z => [35, 95].map(y => [0, H - 130 + y, z]))); }
      for (const z of [d / 2 - kz, d / 2 + kz]) { k('Masa kuşağı', x1, H - 130, z - K / 2, x2 - x1, 130, K, 'kapak'); P[P.length - 1].ekAlin = 4; }
      k('Masa tablası', 0, H, 0, w, K, d, 'kapak');
      break;
    }
    case 'gen_duvaryatak': { // yatak kasası + ön panel birlikte öne iner; takım yan panele bağlanır, katlanır ayak kapalıyken çekme koludur
      const O = duvarYatakOlcu(m), { K, zf, zd, ix, iy, iw, ih, py, pz } = O, iz = IC, sonY = iy + ih, sonX = ix + iw, bz = zf - zd;
      k('Sol yan', 0, 0, GZ, T, h, d - GZ, 'govde'); const sol = sonuncu('Sol yan'); k('Sağ yan', w - T, 0, GZ, T, h, d - GZ, 'govde'); const sag = sonuncu('Sağ yan');
      k('Üst tabla', T, h - T, GZ, w - 2 * T, T, d - GZ, 'govde'); k('Alt tabla', T, 42, GZ, w - 2 * T, T, d - GZ, 'govde');
      k('Alt kuşak', T, 0, d - T - 20, w - 2 * T, 42, T, 'govde'); P[P.length - 1].ekAlin = 2;
      k('Duvar kuşağı', T, h - T - 110, iz, w - 2 * T, 110, T, 'govde'); P[P.length - 1].ekAlin = 4;
      for (const S of [sol, sag]) { ekDelik(S, 'vida: alt kuşak', [[0, 21, d - T / 2 - 20]]); ekDelik(S, 'vida: duvar kuşağı', [30, 80].map(y => [0, h - T - 110 + y, iz + T / 2])); }
      arkalik(42, h - 42);
      for (const x of [T, w - T - 9]) k('Yatak takımı', x, py - 60, pz - 45, 9, 120, 90, 'siyah', 'cihaz');
      const ilk = P.length;
      k('Yatak kasası yanı', ix - K, O.y0, zd, K, ih + 2 * K, bz, 'kapak'); const ky = [P[P.length - 1]]; k('Yatak kasası yanı', sonX, O.y0, zd, K, ih + 2 * K, bz, 'kapak'); ky.push(P[P.length - 1]);
      const kb = []; for (const y of [O.y0, sonY]) { k('Yatak kasası başı', ix, y, zd, iw, K, bz, 'kapak'); const q = P[P.length - 1]; q.ekAlin = 6; kb.push(q); }
      for (const S of ky) ekDelik(S, 'vida: kasa başı', [O.y0 + K / 2, sonY + K / 2].flatMap(y => [28, bz / 2, bz - 28].map(z => [0, y, zd + z])));
      const L = O.yatay ? iw : ih, kisa = O.yatay ? ih : iw, a0 = O.yatay ? ix : iy, ks = vidaYer(a0, a0 + L, 150, 450), n = Math.max(2, Math.ceil((kisa + 60) / 140)), ls = Array.from({ length: n }, (_, i) => (O.yatay ? iy : ix) + 4 + i * (kisa - 8 - 80) / (n - 1)); // kuşaklar kısa yönde, çıtalar uzun yönde
      for (const c of ks) { if (O.yatay) k('Yatak kuşağı', c - T / 2, iy, zf - DY.kusak, T, ih, DY.kusak, 'govde'); else k('Yatak kuşağı', ix, c - T / 2, zf - DY.kusak, iw, T, DY.kusak, 'govde'); P[P.length - 1].ekAlin = 4; }
      for (const S of O.yatay ? kb : ky) ekDelik(S, 'vida: yatak kuşağı', ks.flatMap(c => [22, 58].map(z => O.yatay ? [c, 0, zf - DY.kusak + z] : [0, c, zf - DY.kusak + z])));
      for (const v of ls) if (O.yatay) k('Yatak çıtası', ix + 2, v, zf - DY.kusak - T, iw - 4, 80, T, 'govde'); else k('Yatak çıtası', v, iy + 2, zf - DY.kusak - T, 80, ih - 4, T, 'govde');
      k('Yatak', ix + DY.bosluk / 2, iy + DY.bosluk / 2, O.zy, iw - DY.bosluk, ih - DY.bosluk, O.kal, 'kumas', 'cihaz');
      const pn = O.yatay ? 1 : Math.ceil((w - 2 * T - 6) / 1250), pw = (w - 2 * T - 6 - 3 * (pn - 1)) / pn;
      for (let i = 0; i < pn; i++) k('Yatak ön paneli', T + 3 + i * (pw + 3), O.y0, zf, pw, O.ustu - O.y0, K, 'kapak');
      const ac = { x: 0, y: py, z: pz, yon: 'alt', aci: Math.PI / 2 }, A = O.alt, yh = O.ustu - A - 60, a1 = P.length;
      for (let j = ilk; j < a1; j++) P[j].ac = ac;
      const ax = Math.round(w * 0.15); k('Yatak ayağı', ax, yh, d, 25, A, 25, 'siyah', 'cihaz'); k('Yatak ayağı', w - ax - 25, yh, d, 25, A, 25, 'siyah', 'cihaz'); k('Yatak ayağı', ax + 25, yh + A - 25, d, w - 2 * ax - 50, 25, 25, 'siyah', 'cihaz');
      const ac2 = { x: 0, y: (yh + A) / 2, z: (d + 25 + pz + yh - py - 12) / 2, yon: 'alt', aci: Math.PI }; // kapalıyken panelin üstünde yukarı, açıkken yere iner
      for (let j = a1; j < P.length; j++) P[j].ac = ac2;
      break;
    }
    case 'gen_baslik': case 'sal_lambri': case 'sal_lambriyarim': { // duvarda altlık çıtaları, üstünde zemin levhası, en önde çıta ya da çerçeve; süpürgelik en öndedir
      const K = KAPAK_K, tur = m.lamTip || '', duz = tur === 'duz', H = h - (m.pervaz ? K : 0), sup = m.supurge === 0 ? 0 : 80, dos = tur === 'doseme', z1 = d - K, bk = duz ? K : tur ? K : T, zp = dos ? d - SUNGER - 2 * T : duz ? z1 : z1 - bk, y0 = duz ? sup : 0, kat = Math.floor((zp + 0.01) / T), derz = 3;
      const n = Math.max(1, Math.min(12, Math.round(Number(m.panelBol) || 0) || Math.ceil(w / 1250))), s = Math.ceil((H - y0) / PANEL_EN_UZUN), pw = (w - derz * (n - 1)) / n, ph = (H - y0 - derz * (s - 1)) / s, ce = Math.min(60, w / 4), pw1 = Math.ceil(w / PANEL_EN_UZUN);
      for (let j = 0; j < s; j++) for (let i = 0; i < n; i++) {
        const x0 = i * (pw + derz), y = y0 + j * (ph + derz), ara = Math.max(1, Math.ceil((pw - 60 - ce) / 600));
        for (let a = 0; a < kat; a++) for (let e = 0; e <= ara; e++) k('Lambri altlığı', x0 + Math.min(30, (pw - ce) / 2) + (pw - ce - 2 * Math.min(30, (pw - ce) / 2)) * e / ara, y + 30, zp - (a + 1) * T, ce, ph - 60, T, 'govde');
        k('Lambri levhası', x0, y, zp, pw, ph, !dos && (duz || tur) ? K : T, !dos && (duz || tur) ? 'kapak' : 'govde');
      }
      if (sup) for (let i = 0; i < pw1; i++) k('Lambri süpürgeliği', i * w / pw1, 0, z1, w / pw1, sup, K, 'kapak');
      if (m.pervaz) for (let i = 0; i < pw1; i++) k('Lambri pervazı', i * w / pw1, H, 0, w / pw1, K, d, 'kapak');
      if (m.arkaIsik) k('Panel ışığı', 0, h, 4, w, 6, 10, 'isik', 'cihaz');
      if (dos) { // kumaş kaplı panolar levhaya geçme klipsle takılır, sökülüp yıkanır ya da değiştirilir
        const c = Math.max(1, Math.round(w / Math.max(100, Number(m.dosEn) || 300))), r = Math.max(1, Math.min(8, Math.round(Number(m.dosSira) || 1))), pe = w / c, py = (H - sup) / r;
        for (let j = 0; j < r; j++) for (let i = 0; i < c; i++) {
          k('Döşeme panosu', i * pe + 2, sup + j * py + 2, zp + T, pe - 4, py - 4, T, 'govde');
          k('Döşeme', i * pe + 2, sup + j * py + 2, zp + 2 * T, pe - 4, py - 4, SUNGER, 'kumas', 'cihaz'); P[P.length - 1].renk = m.dosRenk || DOSEME_RENK.bej[1];
        }
      } else if (!tur) {
        const en = Math.min(w, Math.max(15, Number(m.citaEn) || 40)), ara = Math.max(5, Number(m.citaAra) || 20), c = Math.max(1, Math.floor((w + ara) / (en + ara))), ad = c > 1 ? (w - en) / (c - 1) : 0, bol = Math.ceil((H - sup) / PANEL_EN_UZUN), boy = (H - sup) / bol;
        for (let j = 0; j < bol; j++) for (let i = 0; i < c; i++) k('Lambri çıtası', i * ad, sup + j * boy, z1, en, boy, K, 'kapak');
      } else if (tur === 'kaset') {
        const c = 80, g = Math.max(1, Math.round((w - c) / 600)), xs = Array.from({ length: g + 1 }, (_, i) => i * (w - c) / g), ys = [sup, ...(H > 1600 ? [900] : []), H - c]; // yatay kayıtlar, aralarında dikmeler
        const ek = [0]; for (let i = 1; i < pw1; i++) ek.push(xs.reduce((a, x) => Math.abs(x + c / 2 - i * w / pw1) < Math.abs(a - i * w / pw1) ? x + c / 2 : a, 0)); ek.push(w); // uzun duvarda kaydın eki dikmenin ortasına gelir
        for (const y of ys) for (let i = 0; i + 1 < ek.length; i++) k('Lambri kaydı', ek[i], y, z1, ek[i + 1] - ek[i], c, K, 'kapak');
        for (let j = 0; j + 1 < ys.length; j++) for (const x of xs) k('Lambri dikmesi', x, ys[j] + c, z1, c, ys[j + 1] - ys[j] - c, K, 'kapak');
      }
      break;
    }
    case 'sal_kitapmer': { // ray dolapların önüne vidalanan ayaklarda durur; merdivenin üstü raya makarayla asılır, altı tekerlekle yürür
      const O = kitapMerOlcu(m), z = y => O.za + (O.zu - O.za) * (y - 15) / O.H, bs = Math.max(2, Math.ceil(w / 900) + 1);
      k('Merdiven rayı', 0, O.ry - 13, 40, w, 26, 12, 'siyah', 'cihaz');
      for (let i = 0; i < bs; i++) k('Ray ayağı', Math.min(w - 40, Math.max(10, i * w / (bs - 1) - 15)), O.ry - 20, 0, 30, 40, 40, 'siyah', 'cihaz');
      for (const x of [O.x, O.x + T, O.x + O.gen - 2 * T, O.x + O.gen - T]) P.push({ ad: 'Kütüphane merdiveni yanı', x, y: 15, z: O.zu, sx: T, sy: O.H, sz: O.za + O.ze - O.zu, mat: 'govde', tur: 'govde', sekil: 'yatik', yt: { alt: O.za - O.zu, ust: 0, en: O.ze }, kes: [O.boy, O.EN, T] });
      for (let i = 1; i <= O.n; i++) for (const a of [0, 1]) k('Kütüphane merdiveni basamağı', O.x + 2 * T, i * O.s - (a + 1) * T, z(i * O.s - T) + O.ze / 2 - O.EN / 2, O.gen - 4 * T, T, O.EN, 'govde');
      for (const x of [O.x + 2 * T, O.x + O.gen - 2 * T - 12]) {
        k('Merdiven makarası', x, O.ry - 22, 34, 12, 60, 40, 'siyah', 'cihaz'); k('Merdiven tekerleği', x, 0, z(40) + O.ze / 2 - 35, 12, 70, 70, 'siyah', 'cihaz');
      }
      break;
    }
    case 'sal_petek': { // çıtalar arkadaki kuşaklara vidalanır; bu ön panel yanların arasına geçer ve sökülür. Altı ve üstü hava için açıktır
      const K = KAPAK_K, H = h - K, yb = 80, yu = H - 60, z1 = d - K, zk = z1 - T, en = Math.max(20, m.citaEn || 40), ara = Math.max(8, m.citaAra || 20), yatay = m.citaYon === 'yatay', boy = yatay ? yu - yb : w, n = Math.max(2, Math.floor((boy + ara) / (en + ara))), ad = (boy - en) / (n - 1);
      k('Petek yanı', 0, 0, 0, K, H, z1 - 2, 'kapak'); const sol = sonuncu('Petek yanı'); k('Petek yanı', w - K, 0, 0, K, H, z1 - 2, 'kapak'); const sag = sonuncu('Petek yanı');
      k('Petek tablası', 0, H, 0, w, K, d, 'kapak');
      k('Petek arka kuşağı', K, H - 80, 0, w - 2 * K, 80, T, 'govde'); P[P.length - 1].ekAlin = 4;
      for (const S of [sol, sag]) ekDelik(S, 'vida: arka kuşak', [20, 60].map(y => [0, H - 80 + y, T / 2]));
      for (const [i, x] of [100, w - 100 - 60].entries()) k('Petek', i ? w / 2 + 2 : 110, 120, 45, w / 2 - 112, Math.max(100, H - 260), Math.max(20, Math.min(100, zk - 60)), 'seramik', 'cihaz');
      const ks = yatay ? vidaYer(K + 32, w - K - 32, 0, 600) : vidaYer(yb + 40, yu - 40, 0, 500); // kuşakların orta çizgileri
      const cs = Array.from({ length: n }, (_, i) => i * ad);
      for (const c of ks) {
        if (yatay) k('Petek kuşağı', c - 30, yb, zk, 60, yu - yb, T, 'govde'); else k('Petek kuşağı', K + 2, c - 30, zk, w - 2 * K - 4, 60, T, 'govde');
        const q = P[P.length - 1];
        ekDelik(q, 'vida: çıta', cs.map(v => yatay ? [c, yb + v + en / 2, 0] : [v + en / 2, c, 0]).filter(([x, y]) => x > q.x + 6 && x < q.x + q.sx - 6 && y > q.y + 6 && y < q.y + q.sy - 6));
      }
      for (const v of cs) if (yatay) k('Petek çıtası', 0, yb + v, z1, w, en, K, 'kapak'); else k('Petek çıtası', v, yb, z1, en, yu - yb, K, 'kapak');
      break;
    }
    case 'sal_gizli': { // sabit kasa + ön köşesinden dönen kanat (kitaplık ya da panel); kanadın bütün parçaları aynı mille döner
      const O = gizliOlcu(m), ac = { x: O.px, z: d, yon: O.sag ? 'sag' : 'sol' }, y0 = GIZLI_PAY.alt;
      k('Sol kasa', 0, 0, 0, T, h, d, 'govde'); k('Sağ kasa', w - T, 0, 0, T, h, d, 'govde'); k('Üst kasa', T, h - T, 0, w - 2 * T, T, d, 'govde');
      for (const q of P) { q.kafes = true; if (q.ad !== 'Üst kasa') ekDelik(q, 'vida: üst kasa', vidaYer(0, d, 50, 200).map(z => [q.x + T / 2, h - T / 2, z])); }
      const n = P.length;
      if (O.panel) { // önde tek levha, arkasında çerçeve
        const C = 80, z = d - T, ic = O.W - 2 * C, c = (ad, x, y, sx, sy) => k(ad, x, y, z, sx, sy, T, 'govde');
        c('Kanat çerçevesi', O.x0, y0, C, O.H); c('Kanat çerçevesi', O.x0 + O.W - C, y0, C, O.H);
        for (const y of [y0, y0 + (O.H - C) / 2, y0 + O.H - C]) c('Kanat kuşağı', O.x0 + C, y, ic, C);
        k('Gizli kapı paneli', O.sag ? 0 : O.x0, y0, d, O.W + O.bos + T, O.H, KAPAK_K, 'kapak');
      } else {
        const alt = Math.ceil(O.raf / 2);
        bolum({ tip: 'gen_ust', w: O.W, h: O.H, d: O.D, y: 0, ustu: '', icLed: 0, ozelSurum: 2, satirlar: [alt - 1, O.raf - alt].map((raf, i) => ({ tur: 'acik', h: i ? undefined : Math.round(O.H * alt / (O.raf + 1)), ...(O.W > 780 ? { sutunlar: [{ tur: 'acik', raf }, { tur: 'acik', raf }] } : { raf }) })) /* geniş kanatta orta dikme: raf sarkmaz, kanat gönyesinde kalır */ }, O.x0, y0);
        const en = O.bos + 2 * T;
        k('Kapama çıtası', O.sag ? 0 : O.x0 + O.W - T, y0, d, en, O.H, T, 'govde'); // kitaplığın renginde: dikiş belli olmaz
        ekDelik(P[P.length - 1], 'vida: kitaplığın yanı', vidaYer(y0, y0 + O.H, 80, 400).map(y => [O.sag ? O.x0 + T / 2 : O.x0 + O.W - T / 2, y, d]));
      }
      for (let i = n; i < P.length; i++) P[i].ac = ac;
      break;
    }
    case 'bar_banko': { // z = 0 konuk tarafı: tabla konuklara doğru taşar, panel arkasındaki dolap çalışan tarafına açılır
      const K = KAPAK_K, tas = barTasma(m), D = d - tas - K, H = h - K, cok = w >= 1300, ck = Math.min(500, Math.round(w / 3)), ters = m.mentese === 'sag', dolap = en => en > 620 ? { tur: 'kapak2', raf: 2 } : { tur: 'kapak1', raf: 2, mentese: ters ? 'sol' : 'sag' }; // ters: ayna çevrilmiş banko
      bolum({ tip: 'bar_alt', w, h: H, d: D, ustu: '', icLed: 0, ozelSurum: 2, satirlar: [{ tur: 'acik', sutunlar: (l => ters ? l.reverse() : l)(cok ? [{ tur: 'cekmece', adet: 3, w: ck }, { tur: 'acik', don: 'sisekare', w: ck }, dolap(w - 2 * ck)] : [{ tur: 'cekmece', adet: 3 }, dolap(w / 2)]) }] }, 0, 0, tas + K);
      k('Müşteri paneli', 0, 0, tas, w, H, K, 'kapak');
      k('Bar tablası', 0, H, 0, w, K, d + K, 'kapak');
      const ust = P.find(q => q.ad === 'Üst tabla'); if (ust) { const dik = P.filter(q => q.ad === 'Dikme').map(q => q.x + q.sx / 2); ekDelik(ust, 'vida: bar tablası', vidaYer(T, w - T).map(x => { const c = dik.find(c => Math.abs(c - x) < 30); return c == null ? x : c + (x < c ? -40 : 40); }).flatMap(x => [ust.z + 60, ust.z + ust.sz - 60].map(z => [x, 0, z]))); }
      for (let i = 0, n = Math.max(2, Math.ceil(w / 600)); i < n; i++) { const x = 100 + (w - 230) * i / (n - 1); k('Tabla konsolu', x, H - 6, 30, 30, 6, tas - 30, 'siyah', 'cihaz'); k('Tabla konsolu ayağı', x, H - 180, tas - 6, 30, 180, 6, 'siyah', 'cihaz'); k('Ayak borusu ayağı', x, 160, tas - 110, 20, 20, 110, 'inox', 'cihaz'); }
      k('Ayak borusu', 40, 150, tas - 130, w - 80, 40, 40, 'inox', 'cihaz'); P[P.length - 1].yuvarlak = 'x';
      break;
    }
    case 'duk_gondol': { // iki yanı da açık orta reyon: ortada sırt paneli, iki yüzünde pimli raflar
      const dh = (d - T) / 2, ys = vidaYer(BAZA + T, h - T, 100, 350), xs = vidaYer(T, w - T, 60, 300);
      k('Sol yan', 0, 0, 0, T, h, d, 'govde'); const sol = sonuncu('Sol yan'); k('Sağ yan', w - T, 0, 0, T, h, d, 'govde'); const sag = sonuncu('Sağ yan');
      sol.ikiBant = sag.ikiBant = true;
      k('Üst tabla', T, h - T, 0, w - 2 * T, T, d, 'govde'); const ut = sonuncu('Üst tabla'); ut.ikiBant = true;
      k('Sırt paneli', T, BAZA, dh, w - 2 * T, h - T - BAZA, T, 'govde'); const sirt = sonuncu('Sırt paneli');
      for (const S of [sol, sag]) ekDelik(S, 'vida: sırt paneli', ys.map(y => [0, y, d / 2]));
      ekDelik(ut, 'vida: sırt paneli', xs.map(x => [x, 0, d / 2]));
      sirt.ekAlin = 2 * ys.length + xs.length;
      const n = Math.max(0, m.raf || 0), bos = h - BAZA - 2 * T;
      for (const z of [0, dh + T]) {
        k('Alt tabla', T, BAZA, z, w - 2 * T, T, dh, 'govde');
        k('Baza ön paneli', T, 0, z ? d - 40 - T : 40, w - 2 * T, BAZA, T, 'govde');
        for (const S of [sol, sag]) ekDelik(S, 'vida: baza', [BAZA / 2].map(y => [0, y, (z ? d - 40 : 40 + T) - T / 2]));
        P[P.length - 1].ekAlin = 2;
        for (let i = 1; i <= n; i++) k('Raf', T + 1, BAZA + T + (bos + T) * i / (n + 1) - T, z ? z + 1 : 20, w - 2 * T - 2, T, dh - 21, 'govde');
      }
      break;
    }
    case 'gen_lkose': { // duvar boyunca masa + köşede ona eklenen yan kol; iki tabla köşede birleşir
      const H = h - KAPAK_K, kol = Math.min(m.kol || 600, d - 500), sagda = m.korYon === 'sag', son = d - T;
      for (const q of parcalar({ ...m, tip: 'gen_masa', d: kol, keson: m.keson ? (sagda ? 'sol' : 'sag') : '', korYon: undefined }, kayit)) P.push(q);
      const bas = P.length;
      k('Yan kol ayağı', 0, 0, son, kol, H, T, 'govde');
      k('Ön kayıt', kol - 100, H - T, kol, 100, T, son - kol, 'govde'); k('Arka kayıt', IC, H - T, kol, 100, T, son - kol, 'govde');
      const [on, arka] = P.slice(-2), zs = vidaYer(kol, son);
      k('Masa perdesi', IC, H - T - 350, kol, T, 350, son - kol, 'govde');
      ekDelik(sonuncu('Yan kol ayağı'), 'vida: masa perdesi', [60, 175, 290].map(y => [IC + T / 2, H - T - 350 + y, 0])); P[P.length - 1].ekAlin = 3;
      for (const [q, x] of [[on, kol - 50], [arka, IC + 60]]) ekDelik(q, 'vida: masa tablası', zs.map(z => [x, 0, z]));
      ekDelik(arka, 'vida: masa perdesi', zs.map(z => [IC + T / 2, 0, z + 40 > son - 20 ? z - 40 : z + 40]));
      k('Yan tabla', 0, H, kol + KAPAK_K, kol + KAPAK_K, KAPAK_K, d - kol - KAPAK_K, 'kapak');
      for (let j = bas; j < P.length; j++) P[j].cephe = 'x+';
      const px = IC + T + 4; // birleşim plakası: iki kolun kayıtlarını alttan bağlar; köşenin ucunda metal ayak
      k('Birleşim plakası', px, H - 2 * T, kol - 100, kol - px, T, 200, 'govde');
      ekDelik(P[P.length - 1], 'vida: kayıtlar', [kol - 50].flatMap(z => vidaYer(px, kol, 60, 250).map(x => [x, 0, z])).concat([IC + 70, kol - 50].flatMap(x => [kol + 30, kol + 75].map(z => [x, 0, z]))));
      sil('Metal masa ayağı', kol - 60, 0, kol + 50, 30, H - 2 * T, 'siyah');
      if (sagda) aynala(bas);
      break;
    }
    case 'gen_makyaj': case 'kua_tezgah': { // ince çekmeceli masa; üst tablanın arkasında ayna levhası durur
      const ust = aynaKotu(m), H = ust - KAPAK_K, iki = w >= 800, hh = 138;
      k('Sol yan', 0, 0, GZ, T, H, d - GZ, 'govde'); k('Sağ yan', w - T, 0, GZ, T, H, d - GZ, 'govde');
      k('Ön kayıt', T, H - T, d - 100, w - 2 * T, T, 100, 'govde'); k('Arka kayıt', T, H - T, IC, w - 2 * T, T, 100, 'govde');
      if (iki) k('Dikme', w / 2 - T / 2, H - hh, IC + T, T, hh - T, d - IC - T, 'govde');
      k('Masa perdesi', T, H - T - 350, IC, w - 2 * T, 350, T, 'govde');
      masaBagla(P, H, T, w - T);
      if (iki) { cekmeceler(H - hh, hh, 1, 0, w / 2, { x0: T, w: w / 2 - 1.5 * T }); cekmeceler(H - hh, hh, 1, w / 2, w / 2, { x0: w / 2 + T / 2, w: w / 2 - 1.5 * T }); }
      else cekmeceler(H - hh, hh, 1);
      k('Masa tablası', 0, H, 0, w, KAPAK_K, d + KAPAK_K, 'kapak');
      if (m.kablo) kabloAc(sonuncu('Masa tablası'), w, ust, []);
      if (m.aynali) aynaLevhasi(ust, sonuncu('Masa tablası'));
      break;
    }
    case 'gen_sifayna': { // çekmeceli gövde, üstünde ayna levhası
      const ust = aynaKotu(m), hh = ust - KAPAK_K - BAZA, n = Math.max(2, Math.min(5, m.cekmece || 3)), iki = w > 700;
      baza(); kasa(BAZA, hh, true, 0);
      if (iki) k('Dikme', w / 2 - T / 2, BAZA + T, IC, T, hh - 2 * T, d - IC, 'govde');
      if (iki) { cekmeceler(BAZA, hh, n, 0, w / 2, { x0: T, w: w / 2 - 1.5 * T }); cekmeceler(BAZA, hh, n, w / 2, w / 2, { x0: w / 2 + T / 2, w: w / 2 - 1.5 * T }); }
      else cekmeceler(BAZA, hh, n);
      k('Üst örtü', 0, ust - KAPAK_K, 0, w, KAPAK_K, d + KAPAK_K, 'kapak');
      aynaLevhasi(ust, sonuncu('Üst örtü'));
      break;
    }
    case 'ic_kutu': { // yalnızca bölüm olarak kullanılır (bolum): m.alt baza yüksekliği, m.icTur kapak | cekmece | acik, m.kapak, m.cekmece, m.raf
      const y0 = m.alt || 0;
      if (m.bazali) baza();
      kasa(y0, h - y0, true, m.raf || 0);
      if (y0 && m.altAcik) for (const q of P) { if (/^(Sol|Sağ) yan$/.test(q.ad)) { q.y = 0; q.sy = h; } }
      else if (y0 && !m.bazali) { for (const q of P) if (/^(Sol|Sağ) yan$/.test(q.ad)) { q.y = 0; q.sy = h; } k('Keson bazası', T, 0, d - 50 - T, w - 2 * T, y0, T, 'govde'); }
      if (m.icTur === 'cekmece') cekmeceler(y0, h - y0, m.cekmece || 1); else if (m.icTur === 'kapak') kapaklar(0, y0, w, h - y0, m.kapak || 1, m.kulpKot || 'orta');
      break;
    }
    case 'gen_yuksek': { // yatak dört levhayla taşınır; altında masa ve kapaklı dolap, yanında üst üste basamak kutuları
      const K = KAPAK_K, { yu, n, s, bw, cw, der } = yuksekOlcu(m), L = bw - 2 * K, G = YUKSEK_GECIS, SW = YUKSEK_MERDIVEN;
      k('Yatak yan levhası', 0, 0, 0, K, h, d, 'kapak'); const sol = P[P.length - 1];
      k('Yatak yan levhası', bw - K, 0, G, K, h, d - G, 'kapak'); const on = P[P.length - 1];
      k('Yatak yan levhası', bw - K, 0, 0, K, yu + 60, G, 'kapak'); const arka = P[P.length - 1];
      // Kuşak, korkuluk ve arka levha iki uçtaki levhalara M6 cıvata ve silindir somunla bağlanır (ranzadaki gibi)
      const bagla = (q, uc, ys) => { ekDelik(uc, 'bağlantı cıvatası', ys.map(y => [0, y, q.z + K / 2]), 7); ekDelik(q, 'silindir somun', ys.map(y => [uc === sol ? K + 34 : bw - K - 34, y, 0]), 10); };
      k('Yatak arka levhası', K, yu - 140, 0, L, 540, K, 'kapak'); bagla(sonuncu('Yatak arka levhası'), sol, [yu - 95, yu + 130, yu + 355]); bagla(sonuncu('Yatak arka levhası'), arka, [yu - 95, yu + 15]);
      k('Yatak yanı', K, yu - 140, d - K, L, 200, K, 'kapak'); for (const u of [sol, on]) bagla(P[P.length - 1], u, [yu - 95, yu + 15]);
      for (const y of [yu + 120, yu + 270]) { k('Korkuluk', K, y, d - K, L, 90, K, 'kapak'); for (const u of [sol, on]) bagla(P[P.length - 1], u, [y + 45]); }
      for (const [z, ad] of [[K, 'vida: yatak arka levhası'], [d - K - T, 'vida: yatak yanı']]) { k('Yatak çıtası', K, yu - T - 40, z, L, 40, T, 'govde'); ekDelik(P[P.length - 1], ad, vidaYer(K, K + L, 80, 300).map(x => [x, yu - T - 20, 0])); }
      for (const i of [1, 2]) k('Yatak kuşağı', K + L * i / 3 - T / 2, yu - T - 80, K + T, T, 80, d - 2 * K - 2 * T, 'govde');
      k('Yatak tablası', K + 2, yu - T, K + 2, L - 4, T, d - 2 * K - 4, 'govde');
      k('Yatak', K + 4, yu, K + 4, L - 8, 180, d - 2 * K - 8, 'kumas', 'cihaz'); k('Yastık', K + 30, yu + 180, d / 2 - 300, 360, 100, 600, 'kumas', 'cihaz');
      // Altı: masa solda, kapaklı dolap merdiven tarafında; ikisi de levhalara içeriden vidalanır
      const vid = (l, ad, ac, x, y0, y1, z0, z1) => ekDelik(l.find(q => q.ad === ad), ac, vidaYer(y0, y1, 80, 450).flatMap(y => [z0 + 60, z1 - 60].map(z => [x, y, z])));
      const mw = L - cw, masa = bolum({ tip: 'gen_masa', w: mw, h: 750, d: der, keson: '' }, K);
      vid(masa, 'Sol yan', 'vida: yatak yan levhası', K, 0, 640, IC, der); vid(masa, 'Sağ yan', 'vida: yanındaki dolap', K + mw, 0, 640, IC, der);
      const dolap = bolum({ tip: 'ic_kutu', w: cw, h: yu - 150, d: der - 40, alt: BAZA, icTur: 'kapak', kapak: 1, raf: 4, mentese: (m.mentese === 'sag') === (m.korYon === 'sol') ? 'sol' : 'sag', ...(m.korYon === 'sol' && m.kulpYer ? { kulpYer: Object.fromEntries(Object.entries(m.kulpYer).map(([a, y]) => [a, y?.yan === 'sol' || y?.yan === 'sag' ? { ...y, yan: y.yan === 'sol' ? 'sag' : 'sol' } : y])) } : null) }, K + mw), yk = [BAZA + 40, yu - 190];
      vid(dolap, 'Sağ yan', 'vida: yatak yan levhası', bw - K, ...yk, IC + 60, der - 100);
      // Merdiven: üst üste oturan kutular; her kutunun üstü bir basamak. Sığ kalan üst kutu açık gözdür
      for (let i = 1; i <= n; i++) {
        const di = Math.round(d * (n - i + 1) / n), kut = bolum({ tip: 'ic_kutu', w: SW, h: s - K, d: di, icTur: di - IC - 40 >= 250 ? 'cekmece' : 'acik', cekmece: 1, raf: 0 }, bw, s * (i - 1)), ust = kut.find(q => q.ad === 'Üst tabla'), alt = kut.find(q => q.ad === 'Alt tabla');
        const zs = di > 300 ? [70, di / 2, di - 70] : [50, di - 50], v = [T + 60, SW - T - 60].flatMap(x => zs.map(z => [bw + x, 0, z]));
        ekDelik(ust, 'vida: basamak', v); if (i > 1) ekDelik(alt, 'vida: alttaki basamak', v.map(([x, y, z]) => [x > bw + SW / 2 ? x - 40 : x + 40, y, z]));
        ekDelik(kut.find(q => q.ad === 'Sol yan'), 'vida: yatak yan levhası', [60, di - 60].flatMap(z => Math.abs(z - G) < 30 ? [z + 40] : [z]).map(z => [0, s * (i - 1) + (s - K) / 2, z]));
        k('Basamak', bw, s * i - K, 0, SW, K, di + (kut.some(q => q.ad === 'Çekmece önü') ? K : 0), 'kapak');
      }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'gen_yeryatak': { // yatak yere yakın: çocuk kendi çıkar. Bir uzun yan boydan, öbür yan yalnız baş tarafında korkuluklu
      const K = KAPAK_K, bw = w - K, yu = 80, L = d - 2 * K, KL = Math.round(Math.min(800, L * 0.42));
      k('Yatak başlığı', 0, 0, 0, bw, h, K, 'kapak'); const bas = P[P.length - 1];
      k('Yatak ayak ucu', 0, 0, d - K, bw, h, K, 'kapak'); const ayak = P[P.length - 1];
      const bagla = (q, uclar, ys) => { for (const u of uclar) { ekDelik(u, 'bağlantı cıvatası', ys.map(y => [q.x + K / 2, y, 0]), 7); ekDelik(q, 'silindir somun', ys.map(y => [0, y, u === bas ? K + 34 : d - K - 34]), 10); } };
      let ust = 0;
      for (let y = 260; y + 90 <= h - 20 && y < 560; y += 150) { // korkuluk araları 60 mm
        k('Korkuluk', 0, y, K, K, 90, L, 'kapak'); bagla(P[P.length - 1], [bas, ayak], [y + 45]);
        k('Korkuluk', bw - K, y, K, K, 90, KL, 'kapak'); bagla(P[P.length - 1], [bas], [y + 45]); ekDelik(P[P.length - 1], 'vida: korkuluk dikmesi', [25, 65].map(v => [0, y + v, K + KL - 45]));
        ust = y + 90;
      }
      for (const x of [0, bw - K]) {
        k('Yatak yanı', x, 0, K, K, 200, L, 'kapak'); bagla(P[P.length - 1], [bas, ayak], [45, 155]);
        if (x && ust) ekDelik(P[P.length - 1], 'vida: korkuluk dikmesi', [25, 175].map(v => [0, v, K + KL - 45]));
        k('Yatak çıtası', x ? bw - K - T : K, yu - T - 40, K, T, 40, L, 'govde'); ekDelik(P[P.length - 1], 'vida: yatak yanı', vidaYer(K, K + L, 80, 300).map(z => [0, yu - T - 20, z]));
      }
      if (ust) k('Korkuluk dikmesi', bw, 0, K + KL - 90, K, ust, 90, 'kapak');
      for (const i of [1, 2]) k('Yatak kuşağı', K + T, 0, K + L * i / 3 - T / 2, bw - 2 * K - 2 * T, yu - T, T, 'govde');
      k('Yatak tablası', K + 2, yu - T, K + 2, bw - 2 * K - 4, T, L - 4, 'govde');
      k('Yatak', K + 4, yu, K + 4, bw - 2 * K - 8, 140, L - 8, 'kumas', 'cihaz'); k('Yastık', bw / 2 - 280, yu + 140, K + 30, 560, 80, 340, 'kumas', 'cihaz');
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'gen_besik': { // çubuklar kuşakların iç yüzünde: içeride basamak olacak yatay çıkıntı kalmaz
      const K = KAPAK_K, { L, C, n, ara, kot, ic } = besikOlcu(m), y0 = 100, KU = 90;
      k('Beşik başlığı', 0, 0, 0, K, h, d, 'kapak'); const sol = P[P.length - 1]; k('Beşik başlığı', w - K, 0, 0, K, h, d, 'kapak'); const sag = P[P.length - 1];
      for (const z of [0, d - K]) {
        for (const y of [y0, h - KU]) {
          k('Beşik kuşağı', K, y, z, L, KU, K, 'kapak'); const q = P[P.length - 1], ys = [y + 24, y + KU - 24];
          for (const u of [sol, sag]) { ekDelik(u, 'bağlantı cıvatası', ys.map(v => [0, v, z + K / 2]), 7); ekDelik(q, 'silindir somun', ys.map(v => [u === sol ? K + 34 : w - K - 34, v, 0]), 10); }
        }
        for (let i = 0; i < n; i++) { const x = K + ara + i * (C + ara); k('Beşik çubuğu', x, y0, z ? d - 2 * K : K, C, h - y0, K, 'kapak'); ekDelik(P[P.length - 1], 'vida: beşik kuşağı', [y0 + 45, h - 45].map(y => [x + C / 2, y, 0])); }
      }
      for (const x of [K, w - K - T]) { k('Yatak çıtası', x, kot - T - 40, 2 * K, T, 40, ic, 'govde'); ekDelik(P[P.length - 1], 'vida: beşik başlığı', [60, ic / 2, ic - 60].map(z => [0, kot - T - 20, 2 * K + z])); }
      k('Yatak tablası', K + 2, kot - T, 2 * K + 2, L - 4, T, ic - 4, 'govde'); const tb = P[P.length - 1];
      for (const i of [1, 2]) { const z = 2 * K + ic * i / 3; k('Yatak kuşağı', K + T + 5, kot - T - 60, z - T / 2, L - 2 * T - 10, 60, T, 'govde'); ekDelik(tb, 'vida: yatak kuşağı', vidaYer(K + T, w - K - T, 80, 300).map(x => [x, 0, z])); }
      k('Yatak', K + 4, kot, 2 * K + 4, L - 8, 110, ic - 8, 'kumas', 'cihaz');
      break;
    }
    case 'gen_altdeg': { // çekmeceli gövde, üstünde üç yanı yüksek kenarlı değiştirme yeri
      const K = KAPAK_K, E = ALTDEG_KENAR, gh = h - E - K, D = d + K;
      const g = bolum({ tip: 'ic_kutu', w, h: gh, d, alt: BAZA, icTur: 'cekmece', cekmece: m.cekmece || 4 }, 0), ust = g.find(q => q.ad === 'Üst tabla');
      k('Şifonyer tablası', 0, gh, 0, w, K, D, 'kapak'); const tb = P[P.length - 1];
      if (ust) ekDelik(ust, 'vida: şifonyer tablası', [80, w / 2, w - 80].flatMap(x => [80, d - 80].map(z => [x, 0, z])));
      k('Alt değiştirme kenarı', 0, gh + K, 0, K, E, D, 'kapak'); k('Alt değiştirme kenarı', w - K, gh + K, 0, K, E, D, 'kapak'); k('Alt değiştirme kenarı', K, gh + K, 0, w - 2 * K, E, K, 'kapak');
      ekDelik(tb, 'vida: alt değiştirme kenarı', [...[K / 2, w - K / 2].flatMap(x => vidaYer(0, D, 60, 250).map(z => [x, 0, z])), ...vidaYer(K, w - K, 80, 300).map(x => [x, 0, K / 2])]);
      k('Alt değiştirme minderi', K + 10, gh + K, K + 10, Math.min(800, w - 2 * K - 20), 40, D - K - 20, 'kumas', 'cihaz');
      break;
    }
    case 'cam_makine': { // yanlar yere iner, makineler aralarında; tezgahın ucundaki parça konsolla yana açılır
      const K = KAPAK_K, { bw, n, goz, L } = camMakineOlcu(m), H = h - K, mh = Math.min(850, H - 15), ds = d - 20;
      for (let i = 0; i <= n; i++) k(!i ? 'Sol yan' : i === n ? 'Sağ yan' : 'Dikme', i * (goz + T), 0, 0, T, H, ds, 'govde');
      for (let i = 0; i < n; i++) {
        const x = i * (goz + T) + T;
        k('Duvar kuşağı', x, H - 120, 0, goz, 120, T, 'govde');
        for (const S of P.filter(q => q.sx === T && q.sy === H && (Math.abs(q.x + T - x) < 1 || Math.abs(q.x - x - goz) < 1))) ekDelik(S, 'vida: duvar kuşağı', [40, 90].map(v => [0, H - 120 + v + (i ? 12 : 0), T / 2]));
        makine(0, mh, T + 30, d - T - 40, x + 4, goz - 8, i ? 'kurutma' : 'camasir');
      }
      k('Tezgah tablası', 0, H, 0, w, K, d, 'kapak'); const tb = P[P.length - 1];
      for (let i = 0; i < n; i++) k('Üst kayıt', i * (goz + T) + T, H - T, d - 20 - 100, goz, T, 100, 'govde');
      for (const q of P.filter(q => q.ad === 'Üst kayıt')) ekDelik(q, 'vida: tezgah tablası', [80, goz / 2, goz - 80].map(v => [q.x + v, 0, q.z + 50]));
      k('Katlanır tezgah', w - K, H - L, 20, K, L, d - 40, 'kapak'); const kt = P[P.length - 1];
      kt.hg = { oge: 'katlanir', don: { p: [w, H + K, 0], eksen: 'z', aci: Math.PI / 2 } };
      for (const z of [140, d - 160]) { k('Katlanır konsol', bw, H - 320, z, 30, 300, 20, 'inox', 'cihaz'); }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'cam_ust': { // kapaklı üst dolap; yanlar aşağı uzar, aralarındaki borunun altı açıktır: asılan gömlek serbest sarkar
      const a = Math.min(150, h - 300);
      bolum({ tip: 'ic_kutu', w, h, d, alt: a, altAcik: true, icTur: 'kapak', kapak: m.kapak || 2, raf: m.raf ?? 1, kulpKot: 'alt' }, 0);
      k('Askı borusu', T, 50, d / 2 - 12, w - 2 * T, 25, 25, 'inox', 'cihaz');
      break;
    }
    case 'cam_utu': { // boydan kapağın arkasında dik duran ütü tablası; kapak açılınca öne iner
      const { kot, L, en } = utuOlcu(m), x = (w - en) / 2, z = d - T - 60;
      const g = bolum({ tip: 'ic_kutu', w, h, d, alt: BAZA, bazali: true, icTur: 'kapak', kapak: 1, raf: 0, kulpKot: 'orta' }, 0);
      k('Ara tabla', T, kot - T - 1, IC, w - 2 * T, T, d - IC - 40, 'govde'); k('Ara tabla', T, BAZA + (kot - BAZA) / 2, IC, w - 2 * T, T, d - IC - 40, 'govde');
      k('Ütü masası kayıtı', T, kot, z - T - 1, w - 2 * T, 100, T, 'govde'); const ky = P[P.length - 1];
      for (const [ad, y] of [['Sol yan', 30], ['Sağ yan', 30]]) ekDelik(g.find(q => q.ad === ad), 'vida: ütü masası kayıtı', [y, 70].map(v => [0, kot + v, ky.z + T / 2]));
      k('Ütü tablası', x, kot + 6, z, en, L, T, 'kapak'); const ut = P[P.length - 1]; ut.hg = { oge: 'utu', don: { p: [0, kot + T, z + T], eksen: 'x', aci: Math.PI / 2 } };
      k('Ütü örtüsü', x + 4, kot + 60, z - 6, en - 8, L - 70, 6, 'kumas', 'cihaz'); P[P.length - 1].hg = ut.hg;
      break;
    }
    case 'gen_ranza': { // iki yatak; yüksek baş ve ayak levhaları, üstte iki yanda korkuluk, ayak tarafında merdiven
      const K = KAPAK_K, bw = w - RANZA_MERDIVEN, L = d - 2 * K, ust = Math.max(YATAK_KOT + 700, h - 400), bosluk = 400, z0 = d - K - bosluk;
      k('Ranza başlığı', 0, 0, 0, bw, h, K, 'kapak'); const uc1 = sonuncu('Ranza başlığı');
      k('Ranza ayak ucu', 0, 0, d - K, bw, h, K, 'kapak'); const uc2 = sonuncu('Ranza ayak ucu');
      // Yan kuşak ve korkuluk baş levhalarına M6 cıvata ve silindir somunla bağlanır: levhada boydan Ø7, kuşakta uçtan 34 mm içeride Ø10
      const bagla = (q, uclar) => {
        const ys = q.sy > 150 ? [q.y + 45, q.y + q.sy - 45] : [q.y + q.sy / 2];
        for (const u of uclar) { ekDelik(u, 'bağlantı cıvatası', ys.map(y => [q.x + K / 2, y, 0]), 7); ekDelik(q, 'silindir somun', ys.map(y => [0, y, u === uc1 ? K + 34 : d - K - 34]), 10); }
      };
      for (const yu of [YATAK_KOT, ust]) {
        for (const x of [0, bw - K]) {
          k('Yatak yanı', x, yu - 140, K, K, 200, L, 'kapak'); const q = P[P.length - 1]; bagla(q, [uc1, uc2]);
          if (x) ekDelik(q, 'vida: merdiven', [z0 + K / 2, z0 + bosluk - K - K / 2].flatMap(z => [yu - 110, yu + 30].map(y => [0, y, z])));
          if (x && yu === ust) ekDelik(q, 'vida: korkuluk dikmesi', [yu - 110, yu + 30].map(y => [0, y, z0 - 45]));
          k('Yatak çıtası', x ? bw - K - T : K, yu - T - 40, K, T, 40, L, 'govde');
          ekDelik(P[P.length - 1], 'vida: yatak yanı', vidaYer(K, K + L, 80, 300).map(z => [0, yu - T - 20, z]));
        }
        k('Baza kayıtı', K + T, yu - T - 80, d / 2 - T / 2, bw - 2 * K - 2 * T, 80, T, 'govde');
        k('Yatak tablası', K + 2, yu - T, K + 2, bw - 2 * K - 4, T, L - 4, 'govde');
        k('Yatak', K + 4, yu, K + 4, bw - 2 * K - 8, 180, L - 8, 'kumas', 'cihaz'); k('Yastık', bw / 2 - 300, yu + 180, K + 30, 600, 100, 360, 'kumas', 'cihaz');
      }
      for (const y of [ust + 120, ust + 270]) { // korkuluk: boşluklar 60 mm; yatağın üstünden en az 160 mm yükselir
        k('Korkuluk', 0, y, K, K, 90, L, 'kapak'); bagla(P[P.length - 1], [uc1, uc2]);
        k('Korkuluk', bw - K, y, K, K, 90, z0 - K, 'kapak'); bagla(P[P.length - 1], [uc1]); ekDelik(P[P.length - 1], 'vida: korkuluk dikmesi', [25, 65].map(v => [0, y + v, z0 - 45]));
      }
      k('Korkuluk dikmesi', bw, ust - 140, z0 - 90, K, 500, 90, 'kapak');
      const ad = Math.max(3, Math.round((ust + 60) / 260)), adim = (ust + 60) / ad, mw = bosluk - K;
      for (const z of [z0, z0 + mw - K]) { k('Merdiven yanı', bw, 0, z, RANZA_MERDIVEN, ust + 360, K, 'kapak'); for (let i = 1; i < ad; i++) ekDelik(P[P.length - 1], 'vida: basamak', [20, 60].map(v => [bw + v, adim * i - K / 2, 0])); }
      for (let i = 1; i < ad; i++) { k('Basamak', bw, adim * i - K, z0 + K, RANZA_MERDIVEN, K, mw - 2 * K, 'kapak'); P[P.length - 1].ekAlin = 4; }
      if (m.korYon === 'sol') aynala(0);
      break;
    }
    case 'gen_yatak': case 'gen_cift': { // sandıklı baza: başlık duvarda; yatağın altındaki tabla amortisörle kalkar
      const K = KAPAK_K, yb = 50, yu = YATAK_KOT, L = d - 2 * K, enli = w > 1200;
      if (cekmeceliBazaMi(m)) { cekmeceliBaza(K, yb, yu, L, enli); break; }
      k('Baza başlığı', 0, 0, 0, w, h, K, 'kapak');
      k('Baza yanı', 0, yb, K, K, yu - yb, L, 'kapak'); k('Baza yanı', w - K, yb, K, K, yu - yb, L, 'kapak');
      k('Baza ayak ucu', 0, yb, d - K, w, yu - yb, K, 'kapak');
      for (const i of [0, 1]) k('Baza tabanı', K, yb, K + i * L / 2, w - 2 * K, ARK, L / 2, 'govde');
      k('Baza kayıtı', K, yb + ARK, d / 2 - T / 2, w - 2 * K, 120, T, 'govde');
      for (const x of enli ? [40, w / 2 - 25, w - 90] : [40, w - 90]) for (const z of [60, d - 110]) k('Baza ayağı', x, 0, z, 50, yb, 50, 'siyah', 'cihaz');
      const ilk = P.length, n = enli ? 2 : 1, tw = (w - 2 * K - 6 - 3 * (n - 1)) / n;
      for (let i = 0; i < n; i++) k('Yatak tablası', K + 3 + i * (tw + 3), yu - T, K + 3, tw, T, L - 6, 'govde');
      k('Yatak', 4, yu, K + 4, w - 8, 200, d - K - 8, 'kumas', 'cihaz');
      for (let i = 0; i < n; i++) k('Yastık', w * (i + 0.5) / n - 300, yu + 200, K + 40, 600, 110, 380, 'kumas', 'cihaz');
      const ac = { x: 0, y: yu, z: K, yon: 'ust', aci: 0.6 };
      for (let j = ilk; j < P.length; j++) P[j].ac = ac;
      break;
    }
    case 'boy_firin': {
      baza(); kasa(BAZA, h - BAZA, true, 0);
      // kule: ikili (fırın + mikrodalga) | firin (yalnız fırın) | cift (iki fırın)
      const altH = m.kule === 'cift' ? 420 : 620, fh = 595, mh = m.kule === 'firin' ? 0 : m.kule === 'cift' ? 595 : 390;
      onKur('Çekmece önü', 'cekmece', 'ust', '', B, BAZA + B, w - 2 * B, altH - B - (golaY ? golaTepe(BAZA + altH, 0, w, 'L') : B), { ham: true });
      if (kulpVar) kulpK('cekmece', 'ust', w / 2 - 100, BAZA + altH - 50, d + KAPAK_K, 200, 12, 26);
      cihazRafi(BAZA + altH - T);
      if (CIHAZ_KURAL && mh) cihazRafi(BAZA + altH + fh - T / 2);
      cihazOnu(BAZA + altH, fh, 'Fırın');
      if (mh) cihazOnu(BAZA + altH + fh, mh, m.kule === 'cift' ? 'Üst fırın' : 'Mikrodalga');
      cihazRafi(BAZA + altH + fh + mh);
      const kalan = h - BAZA - altH - fh - mh;
      if (kalan > 80) kapaklar(0, h - kalan, w, kalan, 1, 'alt');
      break;
    }
    case 'buzdolabi': {
      // buzTip: alt (dondurucu altta) | ust (dondurucu üstte) | tek (tek kapı) | cift (gardırop tipi) | fransiz (üstte çift kapı, altta çekmece)
      const [cm, cr] = cihazRengi('inox'), km = cm === 'inox' ? 'koyu' : 'inox', tur = m.buzTip || 'alt';
      cihaz.ek('Buzdolabı gövdesi', 5, 0, 20, w - 10, h, d - 20, cm === 'inox' ? 'koyu' : cm, cr ? { renk: cr } : null);
      if (cihaz.fotoOn('buz', 5, 20, d + 38, w - 10, h - 24)) { k('Buzdolabı kapağı', 5, 20, d, w - 10, h - 24, 38, cm, 'cihaz'); break; }
      const kapi = (ad, x, y, ww, hh) => cihaz.ek(ad, x, y, d, ww, hh, 40, cm, cr ? { renk: cr } : null);
      const kulp = (x, y, boy) => cihaz.dikTutamak('Kulp', x, y, d + 40, boy, 14, km);
      const yari = (w - 14) / 2;
      if (tur === 'tek') { kapi('Buzdolabı kapağı', 5, 20, w - 10, h - 24); kulp(45, h * 0.35, Math.min(600, h * 0.35)); }
      else if (tur === 'cift') {
        kapi('Dondurucu kapağı', 5, 20, yari, h - 24); kapi('Soğutucu kapağı', 9 + yari, 20, yari, h - 24);
        kulp(yari - 25, h * 0.3, Math.min(700, h * 0.4)); kulp(yari + 25, h * 0.3, Math.min(700, h * 0.4));
        k('Su sebili', 5 + yari * 0.25, h * 0.58, d + 40, yari * 0.5, 230, 3, 'koyu', 'cihaz');
      } else if (tur === 'fransiz') {
        const dh = Math.round(h * 0.34);
        kapi('Dondurucu çekmecesi', 5, 20, w - 10, dh - 24);
        k('Kulp', 60, dh - 70, d + 40, w - 120, 14, 30, km, 'cihaz');
        kapi('Soğutucu kapağı', 5, dh, yari, h - dh - 4); kapi('Soğutucu kapağı', 9 + yari, dh, yari, h - dh - 4);
        kulp(yari - 25, dh + 60, Math.min(600, h - dh - 200)); kulp(yari + 25, dh + 60, Math.min(600, h - dh - 200));
      } else {
        const ustte = tur === 'ust', dh = Math.round(h * (ustte ? 0.7 : 0.36)); // dh: iki kapağın birleştiği kot
        kapi(ustte ? 'Soğutucu kapağı' : 'Dondurucu kapağı', 5, 20, w - 10, dh - 24);
        kapi(ustte ? 'Dondurucu kapağı' : 'Soğutucu kapağı', 5, dh, w - 10, h - dh - 4);
        kulp(45, dh - Math.min(320, dh * 0.5), Math.min(280, dh * 0.4)); kulp(45, dh + 40, Math.min(420, (h - dh) * 0.6));
      }
      break;
    }
    case 'pencere': {
      const c = 60;
      // Duvarda gerçek boşluk açılır (sahne.js); burada yalnızca doğrama ve cam var
      k('Kasa', 0, 0, 3, c, h, d - 3, 'dograma', 'yapi');
      k('Kasa', w - c, 0, 3, c, h, d - 3, 'dograma', 'yapi');
      k('Kasa', c, 0, 3, w - 2 * c, c, d - 3, 'dograma', 'yapi');
      k('Kasa', c, h - c, 3, w - 2 * c, c, d - 3, 'dograma', 'yapi');
      // pencereTip: cift (ortada bir kayıt) | tek (sabit, kayıtsız) | uc (iki kayıt, üç bölme)
      // pencereTip: cift | tek | uc | surme (iki kanat, biri diğerinin önünde kayar)
      const bolmeSayisi = m.pencereTip === 'tek' ? 1 : m.pencereTip === 'uc' ? 3 : m.pencereTip === 'surme' ? 2 : (w > 900 ? 2 : 1);
      if (m.pencereTip === 'surme') { // öndeki kanadın çerçevesi: sağ yarıyı kaplar, biraz önde durur
        k('Sürme kanat', w / 2 - 20, c, d, 45, h - 2 * c, 14, 'dograma', 'yapi'); k('Sürme kanat', w - c - 45, c, d, 45, h - 2 * c, 14, 'dograma', 'yapi');
        k('Sürme kanat', w / 2 + 25, c, d, w / 2 - c - 70, 45, 14, 'dograma', 'yapi'); k('Sürme kanat', w / 2 + 25, h - c - 45, d, w / 2 - c - 70, 45, 14, 'dograma', 'yapi');
        k('Sürme kolu', w / 2 - 12, h / 2 - 60, d + 14, 14, 120, 22, 'kulp', 'kulp');
      }
      for (let i = 1; i < bolmeSayisi; i++) k('Orta kayıt', w * i / bolmeSayisi - c / 2, c, 3, c, h - 2 * c, d - 3, 'dograma', 'yapi');
      k('Cam', c, c, d / 2, w - 2 * c, h - 2 * c, 5, 'cam', 'yapi');
      if (m.denizlik) k('Denizlik', -40, -32, 0, w + 80, 32, 190, 'seramik', 'yapi'); // pencerenin altında, odaya taşan mermer tabla
      // perde: stor (üstten inen düz kumaş) | jaluzi (yatay şeritler) | tul (kornişten yere inen tül)
      if (m.perde === 'stor') {
        k('Stor kasası', 0, h - 75, d, w, 75, 70, 'dograma', 'yapi');
        k('Stor', 15, Math.round(h * 0.52), d + 22, w - 30, h - 75 - Math.round(h * 0.52), 4, 'kumas', 'yapi');
        k('Stor çıtası', 15, Math.round(h * 0.52) - 22, d + 16, w - 30, 22, 16, 'dograma', 'yapi');
      } else if (m.perde === 'jaluzi') {
        k('Jaluzi kasası', 10, h - 50, d, w - 20, 50, 50, 'dograma', 'yapi');
        const n = Math.min(40, Math.floor((h - 90) / 42));
        for (let i = 0; i < n; i++) k('Jaluzi şeridi', 25, 40 + i * (h - 90) / n, d + 12, w - 50, 3, 26, 'dograma', 'yapi');
      } else if (m.perde === 'tul') {
        k('Korniş', -120, h + 70, d + 50, w + 240, 28, 36, 'inox', 'yapi');
        k('Tül', -100, 40 - m.y, d + 62, w + 200, m.y + h + 30, 10, 'tul', 'yapi');
      }
      break;
    }
    case 'kapi': {
      const O = kapiYapMi(m) ? kapiOlcu(m) : null, c = O ? O.pay + KASA_K : 70, on = O ? 0 : d; // on: kanadın ön yüzü
      if (O) { // atölyede yapılan kapı gerçek ölçüsüyle: kasa duvarın içinde, pervaz duvar yüzünde
        const D_ = O.duvarK, t = pervazTasma(m), g = O.pay + KASA_K - PAY_GOR, pk = KASA_K, da = O.dayama;
        k('Kasa', O.pay, 0, -D_, KASA_K, h - O.pay, D_, 'dograma', 'yapi'); k('Kasa', w - c, 0, -D_, KASA_K, h - O.pay, D_, 'dograma', 'yapi');
        k('Kasa', c, h - c, -D_, w - 2 * c, KASA_K, D_, 'dograma', 'yapi');
        if (da >= 20) { k('Dayama çıtası', c, 0, -D_, KASA_K, O.icBoy, da, 'dograma', 'yapi'); k('Dayama çıtası', w - c - KASA_K, 0, -D_, KASA_K, O.icBoy, da, 'dograma', 'yapi'); k('Dayama çıtası', c + KASA_K, O.icBoy - KASA_K, -D_, O.ic - 2 * KASA_K, KASA_K, da, 'dograma', 'yapi'); }
        for (const z of O.yuz === 2 ? [0, -D_ - pk] : [0]) { k('Pervaz', -t, 0, z, O.en, O.pust, pk, 'dograma', 'yapi'); k('Pervaz', w - g, 0, z, O.en, O.pust, pk, 'dograma', 'yapi'); k('Pervaz', -t, O.pust, z, w + 2 * t, O.en, pk, 'dograma', 'yapi'); }
      } else {
        k('Kasa', 0, 0, 0, c, h, d, 'dograma', 'yapi');
        k('Kasa', w - c, 0, 0, c, h, d, 'dograma', 'yapi');
        k('Kasa', c, h - c, 0, w - 2 * c, c, d, 'dograma', 'yapi');
      }
      // Kanat kapalı çizilir. "Kapakları aç" seçilince içe açılan kanatlar menteşesinden odaya doğru döner;
      // açılma alanı ayrıca uyarılarda ve çakışma gidermede boş tutulur.
      // kapiTip: ic (içe açılan, varsayılan) | cift (çift kanat, içe) | dis (dışa açılan) | surgu (sürgülü)
      const kanat = w - 2 * c, solM = m.mentese !== 'sag', kal = O ? 40 : 36, kz = on - kal, y0 = O ? ALT_ARA : 0;
      // x0'dan başlayan gen genişliğinde kanat; mSol: menteşesi solda mı; acilir: içe döner mi
      const kanatEkle = (x0, gen, mSol, acilir) => {
        const ilk = P.length, kh = O ? O.kanatBoy : h - c, model = m.kapiTip === 'balkon' ? 'balkon' : m.kapiModel || 'duz';
        if (model === 'balkon' || model === 'camli') {
          // çerçeveli kanat: balkon kapısında doğrama rengi ve boydan cam; camlı iç kapıda altı dolu, üstü cam
          const cer = model === 'balkon' ? 85 : 110, mat = model === 'balkon' ? 'dograma' : 'ahsap', altDolu = model === 'balkon' ? 0 : Math.round(kh * 0.38);
          k('Kapı kanadı', x0, 0, kz, cer, kh, kal, mat, 'yapi'); k('Kapı kanadı', x0 + gen - cer, 0, kz, cer, kh, kal, mat, 'yapi');
          k('Kapı kanadı', x0 + cer, 0, kz, gen - 2 * cer, Math.max(cer, altDolu), kal, mat, 'yapi'); k('Kapı kanadı', x0 + cer, kh - cer, kz, gen - 2 * cer, cer, kal, mat, 'yapi');
          k('Kapı camı', x0 + cer, Math.max(cer, altDolu), kz + kal / 2 - 3, gen - 2 * cer, kh - cer - Math.max(cer, altDolu), 6, 'cam', 'yapi');
        } else {
          k('Kapı kanadı', x0, 0, kz, gen, kh, kal, 'ahsap', 'yapi');
          if (model === 'panelli' && gen > 360) { // iki kabartma tabla: altta kısa, üstte uzun
            const pay = 110, pg = gen - 2 * pay, altH = Math.round(kh * 0.3);
            k('Kapı tablası', x0 + pay, pay, on, pg, altH, 7, 'ahsap', 'yapi');
            k('Kapı tablası', x0 + pay, pay + altH + 110, on, pg, kh - 2 * pay - altH - 110, 7, 'ahsap', 'yapi');
          }
        }
        for (let j = ilk; j < P.length; j++) P[j].y += y0;
        k('Kapı kolu', mSol ? x0 + gen - 130 : x0 + 40, 1000, on, 90, 18, 45, 'kulp', 'kulp');
        if (acilir) { const ac = { x: mSol ? x0 : x0 + gen, z: on, yon: mSol ? 'sol' : 'sag' }; for (let j = ilk; j < P.length; j++) P[j].ac = ac; }
      };
      if (O && m.kapiTip === 'surgu') {
        const x = c - 30, kay = solM ? -O.kanatEn : 0;
        k('Sürgü rayı', x + kay, O.pust + O.en + 10, KASA_K, O.kanatEn * 2, 40, 30, 'inox', 'yapi');
        k('Kapı kanadı', x, ALT_ARA, KASA_K + 4, O.kanatEn, O.kanatBoy, 40, 'ahsap', 'yapi');
        k('Kapı kolu', solM ? x + O.kanatEn - 80 : x + 60, 950, KASA_K + 44, 20, 220, 30, 'kulp', 'kulp');
      } else if (O) { for (let i = 0; i < O.adet; i++) kanatEkle(c + KANAT_ARA + i * (O.kanatEn + KANAT_ARA), O.kanatEn, O.cift ? i === 0 : solM, m.kapiTip !== 'dis'); }
      else if (m.kapiTip === 'cift') { kanatEkle(c, kanat / 2 - 1, true, true); kanatEkle(c + kanat / 2 + 1, kanat / 2 - 1, false, true); }
      else if (m.kapiTip === 'dis') { k('Eşik', c, 0, 0, kanat, 12, d, 'dograma', 'yapi'); kanatEkle(c, kanat, solM, false); } // dışa açılır: içeriden kapalı görünür
      else if (m.kapiTip === 'surgu') { // kanat açıklığı kapatır; ray kayacağı yana doğru uzanır
        k('Sürgü rayı', solM ? -kanat : c, h - c + 10, d, kanat * 2 + c, 40, 30, 'inox', 'yapi');
        k('Kapı kanadı', c - 20, 0, d + 4, kanat + 40, h - c, 36, 'ahsap', 'yapi');
        k('Kapı kolu', solM ? w - c - 60 : c + 20, 950, d + 40, 20, 220, 30, 'kulp', 'kulp');
      } else kanatEkle(c, kanat, solM, true);
      break;
    }
    case 'nis': { // duvar yüzeyinin (z = 0) arkasında kalan kutu: arka, iki yan, alt ve üst
      const g = Math.max(50, m.derin || 150), e = 12;
      k('Niş arkası', 0, 0, -g, w, h, e, 'duvar', 'yapi');
      k('Niş yanı', 0, 0, -g + e, e, h, g - e, 'duvar', 'yapi');
      k('Niş yanı', w - e, 0, -g + e, e, h, g - e, 'duvar', 'yapi');
      k('Niş tabanı', e, 0, -g + e, w - 2 * e, e, g - e, 'ahsap', 'yapi');
      k('Niş üstü', e, h - e, -g + e, w - 2 * e, e, g - e, 'duvar', 'yapi');
      break;
    }
    case 'kolon': case 'kiris': case 'girinti':
      k(TANIM[m.tip].ad, 0, 0, 0, w, h, d, 'duvar', 'yapi');
      break;
    case 'tabure': {
      const r = Math.min(w, d) / 2;
      sil('Taban', w / 2, 0, d / 2, r * 0.9, 16, 'koyu');
      sil('Ayak', w / 2, 16, d / 2, 22, h - 76, 'inox');
      sil('Ayaklık', w / 2, h * 0.36, d / 2, r * 0.7, 12, 'inox');
      sil('Oturak', w / 2, h - 60, d / 2, r, 60, 'siyah');
      break;
    }
    case 'masa': {
      const a = 60;
      k('Tabla', 0, h - 36, 0, w, 36, d, 'ahsap', 'dekor');
      for (const [x, z] of [[40, 40], [w - 40 - a, 40], [40, d - 40 - a], [w - 40 - a, d - 40 - a]]) k('Ayak', x, 0, z, a, h - 36, a, 'koyu', 'dekor');
      break;
    }
    case 'sandalye': {
      const oy = Math.min(460, h - 300), a = 36; // sırtlık arkada (z=0), oturak öne bakar
      k('Oturak', 0, oy, 30, w, 50, d - 30, 'koyu', 'dekor');
      k('Sırtlık', 20, oy + 180, 0, w - 40, h - oy - 180, 32, 'koyu', 'dekor');
      k('Sırt ayağı', 20, 0, 0, a, oy + 180, a, 'ahsap', 'dekor');
      k('Sırt ayağı', w - 20 - a, 0, 0, a, oy + 180, a, 'ahsap', 'dekor');
      k('Ön ayak', 20, 0, d - a - 10, a, oy, a, 'ahsap', 'dekor');
      k('Ön ayak', w - 20 - a, 0, d - a - 10, a, oy, a, 'ahsap', 'dekor');
      break;
    }
    case 'sarkit': {
      const r = Math.min(w, d) / 2, ah = Math.min(180, h * 0.4);
      sil('Kablo', w / 2, ah, d / 2, 5, h - ah, 'koyu');
      sil('Abajur', w / 2, 0, d / 2, r, ah, 'koyu');
      sil('Ampul', w / 2, -14, d / 2, r * 0.45, 14, 'isik');
      break;
    }
  }
  if (donanimli) { const bas = P.length, urun = AKS_BAG.get(m.id), ozel = urun ? urunDonanimi(urun) : null; if (ozel) urunHareketi(ozel, bas); else { donanim(); donanimHareketi(bas); } }
  if (golaY) golaGovde();
  const kulpKayit = kulpleriYerlestir();
  // Katalogdan seçilmiş kulp: önce standart çubuk yerine konur, sonra o çubuğun durduğu yere göre seçilen modelin parçalarıyla
  // değiştirilir. Kulpun kapağı, aynı açılış (ya da çekilme) bilgisini taşıyan ön panel parçalarından bulunur.
  if (kulpYeni) for (let i = 0; i < P.length; i++) {
    const q = P[i];
    if (q.tur !== 'kulp' || q.mat !== 'kulp' || q.sekil || q.kulpKod || q.kulpEk || q.sz !== 26) continue; // yana bakan kapağın kulpu olduğu gibi kalır
    const es = P.filter(r => r !== q && r.tur === 'kapak' && (q.ac ? r.ac === q.ac : q.cek != null && r.cek === q.cek)), ozelYer = kulpKayit.get(q), sb = ozelYer?.ayar ? ozelYer : null;
    if (sb) { // yeri kullanıcı seçmiş: kendi kapağının sınırlarıyla kurulur
      const yeni = kulpParcalari(kulpTip, { a0: q.x, b0: q.y, a1: q.x + q.sx, b1: q.y + q.sy, ...sb.panel, z: q.z, serbest: true }).map(r => ({ ...r, ...(q.ac ? { ac: q.ac } : null), ...(q.cek != null ? { cek: q.cek } : null) }));
      gercekYer(sb, yeni); P.splice(i, 1, ...yeni); i += yeni.length - 1; continue;
    }
    const X0 = es.length ? Math.min(...es.map(r => r.x)) : q.x - 200, X1 = es.length ? Math.max(...es.map(r => r.x + r.sx)) : q.x + q.sx + 200;
    const Y0 = es.length ? Math.min(...es.map(r => r.y)) : q.y - 200, Y1 = es.length ? Math.max(...es.map(r => r.y + r.sy)) : q.y + q.sy + 200;
    const yeni = kulpParcalari(kulpTip, { a0: q.x, b0: q.y, a1: q.x + q.sx, b1: q.y + q.sy, X0, Y0, X1, Y1, z: q.z })
      .map(r => ({ ...r, ...(q.ac ? { ac: q.ac } : null), ...(q.cek != null ? { cek: q.cek } : null) }));
    if (ozelYer) gercekYer(ozelYer, yeni);
    P.splice(i, 1, ...yeni);
    i += yeni.length - 1;
  }
  if (Array.isArray(kayit)) kayit.push(...kulpKayit.values());
  cekmeceBolmeleri();
  // Camlı ve açık üst dolapta raf ışığı: her levha rafın ve üst tablanın altında, önde şerit (cam rafta ışık aşağı geçer, yalnız üstte)
  if (m.icLed && (m.tip === 'ust_cam' || m.tip === 'ust_acik')) for (const q of P.filter(o => ['Raf', 'Üst tabla'].includes(o.ad) && o.mat === 'govde' && o.sx > 60)) k('Raf ışığı', T + 6, q.y - 7, d - 45, w - 2 * T - 12, 7, 12, 'isik', 'cihaz');
  return P;

  // Çekmecenin içine kendi levhadan kesilen bölmeler: ölçüsü kasanın iç ölçüsünden, göz sayısı kullanım yerinden çıkar.
  // Uzun bölmeler çekmece boyunca, ara bölmeler aralarında durur; takım çekmeceye gevşek oturur ve çıkarılıp yıkanır.
  function cekmeceBolmeleri() {
    const kasalar = cekmeceKasalari(P); if (!Array.isArray(m.cekBol) || RAY_OLCU[RAY]?.kutu) return;
    kasalar.forEach((q, i) => {
      const tur = m.cekBol[i], B = CEKMECE_BOLME[tur]; if (!B || q.bolmeli || q.cephe) return;
      const x0 = q.x + T + 2, z0 = q.z + T + 2, iw = q.sx - 2 * T - 4, il = q.sz - 2 * T - 4, y = q.y + RAY_OLCU[RAY].alt, bosH = q.sy - RAY_OLCU[RAY].alt - 5, H = Math.min(B.h, bosH);
      if (iw < 150 || il < 200 || H < 35) return;
      q.bolmeli = true;
      const ek = (ad, x, yy, z, sx, sy, sz) => { k(ad, x, yy, z, sx, sy, sz, 'govde'); const r = P[P.length - 1]; r.icBolme = true; if (q.cek != null) r.cek = q.cek; if (q.ac) r.ac = q.ac; return r; };
      const boyuna = (xs, za, L) => xs.map(x => ek('Çekmece bölmesi', x, y, za, T, H, L));
      const kat = (L, hedef) => Math.max(1, Math.round((L + T) / (hedef + T)));
      if (tur === 'tabak' || tur === 'goz') { // kare gözler: uzun bölmeler boydan, aralarında kısa parçalar
        // Tabaklıkta göz tabağa göredir (28 cm); artan yer 9 cm'den genişse kâse gözü olur. Küçük gözler eşit bölünür
        const gozler = (L, hedef) => { if (tur === 'goz') { const n = kat(L, hedef); return Array(n).fill((L - (n - 1) * T) / n); } const n = Math.floor((L + T) / (hedef + T)), art = L - n * (hedef + T); return !n ? [L] : art >= 90 ? [...Array(n).fill(hedef), art] : Array(n).fill((L - (n - 1) * T) / n); };
        const X = gozler(iw, B.en), Z = gozler(il, B.boy), n = X.length, r = Z.length, bas = (l, i) => l.slice(0, i).reduce((t, v) => t + v + T, 0);
        const uz = boyuna(Array.from({ length: n - 1 }, (_, a) => x0 + bas(X, a + 1) - T), z0, il);
        for (let a = 0; a < n; a++) for (let b = 0; b < r - 1; b++) {
          const z = z0 + il - bas(Z, b + 1); ek('Çekmece ara bölmesi', x0 + bas(X, a), y, z, X[a], H, T);
          if (a > 0) ekDelik(uz[a - 1], 'vida: ara bölme', [[0, y + H * 0.3, z + T / 2]]); if (a < n - 1) ekDelik(uz[a], 'vida: ara bölme', [[0, y + H * 0.7, z + T / 2]]); // iki yandan gelen vida aynı yere düşmez
        }
        return;
      }
      // Kaşıklık ve bıçaklık: önde ve arkada birer şerit, aralarında boyuna bölmeler; derin çekmecede arkada enine bir göz kalır
      const arkada = il > 330 + 3 * T + 70 ? il - 330 - 3 * T : 0, za = z0 + T + (arkada ? arkada + T : 0), L = z0 + il - T - za;
      const serit = [z0, ...(arkada ? [z0 + T + arkada] : []), z0 + il - T].map(z => ek('Çekmece ara bölmesi', x0, y, z, iw, H, T)), tut = serit.slice(-2);
      const bicak = tur === 'bicak' ? Math.max(2, Math.min(8, Math.floor((iw * 0.5 + 8) / (T + 8)))) : 0, bw = bicak ? bicak * T + (bicak - 1) * 8 : 0; // bıçak çıtalarının arası 8 mm: bıçak ağzı aşağıda durur
      const bas = bicak ? x0 + bw + T + 16 : x0, kal = x0 + iw - bas, n = kat(kal, B.en), g = (kal - (n - 1) * T) / n;
      const xs = [...(bicak ? [x0 + bw + 16] : []), ...Array.from({ length: n - 1 }, (_, a) => bas + g + a * (g + T))];
      boyuna(xs, za, L); for (const s of tut) if (xs.length) ekDelik(s, 'vida: çekmece bölmesi', xs.flatMap(x => (H > 50 ? [H * 0.28, H * 0.72] : [H / 2]).map(v => [x + T / 2, y + v, 0])));
      if (bicak) {
        const bl = Math.min(L - 8, 300), alt = [za + 30, za + bl - 90].map(z => ek('Bıçaklık altlığı', x0 + 4, y, z, bw, T, 60)), by = y + T, bh = Math.max(20, H - T);
        for (let a = 0; a < bicak; a++) { ek('Bıçaklık çıtası', x0 + 4 + a * (T + 8), by, za + 4, T, bh, bl); for (const t of alt) ekDelik(t, 'vida: bıçaklık çıtası', [[x0 + 4 + a * (T + 8) + T / 2, 0, t.z + 30]]); }
      }
    });
  }

  // Boy dolabın dikey gola profili. 'sol' | 'sag': 30 mm'lik profil bu dolabın o yanında, iki dolabın arasında durur ve dolabın eninden alınır;
  // 'k-sol' | 'k-sag': profil komşu dolaptadır. İkisinde de o taraftaki yan panel önden 12 mm kısalır, parmak kapağın arkasına girer.
  function dikeyGola() {
    const s = /^(k-)?(sol|sag)$/.exec(m.gola?.dikey || ''), pay = s && !s[1] ? GOLA_DIKEY : 0;
    if (!s || w - pay < 250) return null;
    const sol = s[2] === 'sol', l = parcalar({ ...m, w: w - pay, gola: { ...m.gola, dikey: '' } }, kayit), eksen = new Set();
    for (const q of l) {
      if (sol && pay) { q.x += pay; if (q.ac) eksen.add(q.ac); }
      if (q.ad === (sol ? 'Sol yan' : 'Sağ yan')) q.sz -= GOLA_YAN_PAY;
      if (q.ad === 'Baza' && pay) { q.sx += pay; if (sol) q.x -= pay; }
    }
    for (const a of eksen) a.x += pay;
    const r = golaRengi(m, GOLA);
    if (pay) l.push({ ad: 'Gola kanalı', x: sol ? 0 : w - pay, y: BAZA, z: d - GOLA.der, sx: pay, sy: h - BAZA, sz: GOLA.der + 1, mat: r.mat, tur: 'cihaz', gola: 'D', der: GOLA.der, renk: r.renk });
    return l;
  }
  // Golanın gövdedeki yeri: yan yana bölmelerin profilleri tek parça olur; profilin geçtiği yükseklikteki tabla, kayıt ve raf ön kenarı profil
  // kadar geri çekilir (ön kayıt geriye kayar); yan panel ve dikmelere oyuk yazılır (3B çizim; CNC kertmesini isleme.js hesaplar)
  function golaGovde() {
    if (String(m.tip).endsWith('_lkose')) return; // köşede gövde kendi kurulumunda işlenir
    const l = P.filter(q => q.gola).sort((a, b) => a.y - b.y || a.x - b.x), son = [];
    for (const g of l) {
      const o = son.find(e => e.gola === g.gola && Math.abs(e.y - g.y) < 0.5 && Math.abs(e.sy - g.sy) < 0.5 && Math.abs(e.x + e.sx - g.x) < 1);
      if (o) { o.sx = g.x + g.sx - o.x; P.splice(P.indexOf(g), 1); } else son.push(g);
    }
    for (const q of P) {
      if (q.mat !== 'govde' || q.sekil || q.ad === 'Çekmece kasası' || q.ad === 'Kör panel') continue;
      const dik = q.sx < q.sy && q.sx < q.sz, yatik = q.sy < q.sx && q.sy < q.sz;
      for (const g of son) {
        const [a, b] = g.kert, tasan = q.z + q.sz - g.z;
        if (tasan < 0.5 || q.x > g.x + g.sx - 1 || q.x + q.sx < g.x + 1 || q.y > b - 0.5 || q.y + q.sy < a + 0.5) continue;
        if (yatik) { if (q.ad === 'Ön kayıt') q.z -= tasan; else q.sz -= tasan; }
        else if (q.ad === 'Ön kayıt') q.z -= tasan; // dik kayıt profilin arkasına çekilir
        else if (dik) (q.oyuk ||= { yon: 'z', l: [] }).l.push({ y0: Math.max(0, a - q.y), y1: Math.min(q.sy, b - q.y), der: g.der });
      }
    }
  }

  // Kulpun çizildiği yer kayda geçer (kenar profili kenara oturur, uzun model kapağın içinde kayar)
  function gercekYer(e, yeni) { const s = yeni[0]?.kulpYer; if (s) Object.assign(e.kulp, { cx: s.dikey ? s.cv : s.cu, cy: s.dikey ? s.cu : s.cv, L: s.L }); }

  // Kullanıcının seçtiği kulp yerleri (kulpyer.js). Kulpun ön yüzü: aynı açılışı paylaşan ve kulpu içine alan en büyük ön parça. Yer, modülün
  // parçaları bittikten sonra uygulanır; yan yana aynalanan köşe dolaplarında da doğru kenara düşer. Ayar yoksa kutu olduğu gibi kalır.
  // Dönen: Map (kulp parçası → { anahtar, tur, yol, el, solda, bakis, panel, kulp, ayar, kaynak })
  function kulpleriYerlestir() {
    const harita = new Map(), say = {}, sinif = TANIM[m.tip]?.sinif;
    for (const q of P) {
      if (!q.ky) continue;
      const { tur, el, yol = '', sahip = m.kulpYer } = q.ky, yana = !!q.bakis, ax = yana ? 'z' : 'x', as = yana ? 'sz' : 'sx';
      delete q.ky;
      const cx = q[ax] + q[as] / 2, cy = q.y + q.sy / 2, dikey = q.sy > q[as], sira = say[yol + '|' + tur] = (say[yol + '|' + tur] ?? -1) + 1, anahtar = tur + sira;
      let on = null;
      for (const r of P) if (r.tur === 'kapak' && !r.sekil && r.mat !== 'kulp' && r.bakis === q.bakis && r.ac === q.ac && r.cek === q.cek && r[ax] <= cx && r[ax] + r[as] >= cx && r.y <= cy && r.y + r.sy >= cy
        && (!on || r[as] * r.sy > on[as] * on.sy + 1)) on = r;
      if (!on) continue;
      const panel = { X0: on[ax], Y0: on.y, X1: on[ax] + on[as], Y1: on.y + on.sy };
      if (yana) { // L köşede yana bakan kapağın köşedeki ucu öbür kapağın kalınlığı kadar örtülüdür: yer görünen yüzde aranır
        const komsu = P.find(r => r.ad === 'Kapak' && r.tur === 'kapak' && !r.bakis);
        if (komsu) panel.X0 = Math.max(panel.X0, Math.min(panel.X1 - 60, komsu.z + komsu.sz));
      }
      const solda = on.mentese === 'sol' ? false : on.mentese === 'sag' ? true : cx < (panel.X0 + panel.X1) / 2, bulunan = kulpTip === 'gola' ? null : yerBul(tur, anahtar, sahip, m.kulpYer, KULP_YER?.[sinif]);
      const e = { anahtar, tur, yol, el, solda: yana ? cx < (panel.X0 + panel.X1) / 2 : solda, bakis: q.bakis || '', mentese: on.mentese || '', panel, kulp: { cx, cy, L: Math.max(q[as], q.sy), dikey, nokta: noktasalMi(kulpTip) }, ayar: bulunan?.yer || null, kaynak: bulunan?.kaynak || '' };
      if (yana && kulpYeni) e.kulp.L = noktasalMi(kulpTip) ? e.kulp.L : Math.min(kulpBilgisi(kulpTip).boy || 160, e.kulp.L + 120); // yana bakan katalog kulpunun çizimdeki boyu
      if (bulunan) {
        const n = kulpKonumu(bulunan.yer, { tur, kod: kulpTip, dikey, panel, el, solda: e.solda }), boyu = noktasalMi(kulpTip) ? 12 : n.L;
        const a = n.dikey ? 12 : boyu, b = n.dikey ? boyu : 12;
        Object.assign(q, { [ax]: n.cx - a / 2, [as]: a, y: n.cy - b / 2, sy: b });
        if (yana) q.kulpL = n.L; // 3B çizim yana bakan kulpun boyunu buradan okur
        Object.assign(e.kulp, { cx: n.cx, cy: n.cy, L: n.L, dikey: n.dikey });
      }
      harita.set(q, e);
    }
    return harita;
  }

  // Katalogdan takılmış ürün: gerçek biçimi (aksesuarmodel.js). Ürünün düzeni dolabın iç donanım türüne uymuyorsa null (genel biçim çizilir).
  function urunDonanimi(urun) {
    const md = aksesuarModeli(urun.g);
    if (!md || !md.turler.includes(m.donanim)) return null;
    const ust = TANIM[m.tip].sinif === 'ust', kapi = P.find(q => q.ad === 'Kapak' && q.tur === 'kapak'), kd = Math.min(m.kol || 560, w - 150, d - 150), cx0 = kd * 0.66;
    return aksesuarParcalari(urun, { w, h, d, T, y0: (ust ? 0 : BAZA) + T, y1: h - T, z0: IC + 12, kapi: kapi ? { x0: kapi.x, x1: kapi.x + kapi.sx } : null,
      mil: { x: m.korYon === 'sag' ? w - cx0 : cx0, z: kd * 0.66, r: Math.min(kd * 0.62, 330) }, sagda: m.korYon === 'sag', kapakYon: m.mentese });
  }
  // Ürünün parçaları eklenir; ön kapak mekanizmaya bağlıysa menteşeyle açılmaz, donanımla birlikte hareket eder
  function urunHareketi(s, bas) {
    const onler = P.slice(0, bas).filter(q => q.tur === 'kapak' || q.tur === 'kulp');
    P.push(...s.parcalar);
    if (s.kapakCek) for (const q of onler) { delete q.ac; delete q.mentese; q.cek = s.kapakCek; if (q.tur === 'kapak') q.onBagli = true; }
    if (s.kapakAc) for (const q of onler) { delete q.mentese; q.ac = s.kapakAc; if (q.tur === 'kapak') q.onBagli = true; }
  }

  // Çekmeli şişelik: iki yanında taşıyıcı, katlarda tel raf ve dik duran şişeler
  function siselik() {
    const x0 = T + 12, ww = w - 2 * T - 24, z0 = IC + 20, dd = d - IC - 45, y0 = BAZA + T + 12, H = h - T - y0 - 20, n = H > 520 ? 2 : 1, t = (ad, x, y, z, sx, sy, sz, mat = 'inox') => k(ad, x, y, z, sx, sy, sz, mat, 'cihaz');
    if (ww < 60) return;
    t('Şişelik taşıyıcısı', x0, y0, z0 + dd - 8, ww, H, 6); t('Şişelik taşıyıcısı', x0, y0, z0, 6, H, 6); t('Şişelik taşıyıcısı', x0 + ww - 6, y0, z0, 6, H, 6);
    const cap = Math.min(76, ww - 16), adet = Math.max(2, Math.floor((dd - 20) / (cap + 12))), sira = Math.max(1, Math.floor(ww / (cap + 8)));
    for (let i = 0; i < n; i++) {
      const y = y0 + 6 + i * H / n;
      t('Şişelik tabanı', x0, y, z0, ww, 5, dd);
      for (const yy of [y + 50, y + 110]) { t('Şişelik teli', x0, yy, z0, 4, 5, dd); t('Şişelik teli', x0 + ww - 4, yy, z0, 4, 5, dd); }
      for (let j = 0; j < adet; j++) for (let s = 0; s < sira; s++) {
        const cx = x0 + ww * (s + 0.5) / sira, cz = z0 + 10 + (dd - 20) * (j + 0.5) / adet, r = cap / 2, c = ['#24452f', '#3a2418', '#d8cf9a', '#1f2c3c'][(i + j + s) % 4], sh = Math.min(210, H / n - 110);
        if (sh < 60) continue;
        sil('Şişe', cx, y + 5, cz, r, sh, 'cam'); P[P.length - 1].renk = c; P[P.length - 1].mat = 'siyah';
        sil('Şişe boynu', cx, y + 5 + sh, cz, r * 0.38, 70, 'siyah'); P[P.length - 1].renk = c;
      }
    }
  }

  // Dolap içi donanım parçaları (hepsi paslanmaz tel ya da koyu plastik; kertmeye ve ölçüye etkisi yok)
  function donanim() {
    const ust = TANIM[m.tip].sinif === 'ust', y0 = (ust ? 0 : BAZA) + T, y1 = h - T;
    const x0 = T + 14, ww = w - 2 * T - 28, z0 = IC + 20, dd = d - IC - 50;
    const tel = (ad, x, y, z, sx, sy, sz) => k(ad, x, y, z, sx, sy, sz, 'inox', 'cihaz');
    const sepet = (y, yuk = 90, x = x0, gen = ww, zz = z0, der = dd) => {
      tel('Sepet tabanı', x, y, zz, gen, 5, der);
      tel('Sepet önü', x, y, zz + der - 6, gen, yuk, 6); tel('Sepet arkası', x, y, zz, gen, yuk, 6);
      tel('Sepet yanı', x, y, zz, 6, yuk, der); tel('Sepet yanı', x + gen - 6, y, zz, 6, yuk, der);
    };
    const kova = (x, gen) => k('Çöp kovası', x, y0 + 18, z0 + 20, gen, Math.min(380, y1 - y0 - 90), dd - 40, 'koyu', 'cihaz');
    switch (m.donanim) {
      case 'sepet':
        for (let i = 0; i < 3; i++) sepet(y0 + 20 + (y1 - y0 - 40) * i / 3);
        break;
      case 'kiler': {
        const n = Math.max(3, Math.round((y1 - y0) / 380));
        for (let i = 0; i < n; i++) sepet(y0 + 20 + (y1 - y0 - 40) * i / n, 110);
        break;
      }
      case 'cop':
        sepet(y0 + 8, 40);
        if (ww >= 360) { kova(x0 + 10, ww / 2 - 16); kova(x0 + ww / 2 + 6, ww / 2 - 16); } else kova(x0 + 10, ww - 20);
        break;
      case 'deterjan':
        sepet(y0 + 8, 40);
        kova(x0 + 10, ww * 0.5 - 16);
        sepet(y0 + 30, 130, x0 + ww * 0.55, ww * 0.45);
        break;
      case 'baharat':
        tel('Taşıyıcı çerçeve', x0, y0 + 10, z0 + dd - 8, 8, y1 - y0 - 20, 8); tel('Taşıyıcı çerçeve', x0 + ww - 8, y0 + 10, z0 + dd - 8, 8, y1 - y0 - 20, 8);
        for (let i = 0; i < 3; i++) sepet(y0 + 20 + (y1 - y0 - 40) * i / 3, 70);
        break;
      case 'tabaklik': {
        k('Damlalık tepsisi', x0, y0 + 6, z0, ww, 10, dd, 'koyu', 'cihaz');
        const n = Math.max(4, Math.floor(ww / 30));
        tel('Tabaklık rayı', x0, y0 + 50, z0 + 30, ww, 5, 5); tel('Tabaklık rayı', x0, y0 + 50, z0 + dd - 40, ww, 5, 5);
        for (let i = 0; i <= n; i++) tel('Tabak teli', x0 + (ww - 4) * i / n, y0 + 50, z0 + 30, 4, 120, 4);
        sepet(y0 + (y1 - y0) * 0.55, 30); // bardaklık
        break;
      }
      case 'sihirli': { // iki katta ikişer tepsi: biri kapak tarafında, biri kör bölümde
        const yari = w / 2 - T - 24;
        for (const y of [y0 + 30, y0 + (y1 - y0) * 0.52]) { sepet(y, 80, T + 14, yari); sepet(y, 80, w / 2 + 10, yari); }
        tel('Mekanizma mili', w / 2 - 8, y0, z0 + dd / 2, 16, y1 - y0, 16);
        break;
      }
      case 'doner': { // köşede dönen iki yuvarlak tabla
        const kd = Math.min(m.kol || 560, w - 150, d - 150), r = Math.min(kd * 0.62, 330);
        const cx0 = kd * 0.66, cx = m.korYon === 'sag' ? w - cx0 : cx0, cz = kd * 0.66;
        P.push({ ad: 'Döner mil', sekil: 'sil', x: cx, y: y0, z: cz, r: 14, h: y1 - y0, mat: 'inox', tur: 'cihaz' });
        for (const y of [y0 + 30, y0 + (y1 - y0) * 0.52]) {
          P.push({ ad: 'Döner tabla', sekil: 'sil', x: cx, y, z: cz, r, h: 8, mat: 'inox', tur: 'cihaz' });
          P.push({ ad: 'Tabla kenarı', sekil: 'sil', x: cx, y: y + 8, z: cz, r: r, h: 3, mat: 'koyu', tur: 'cihaz' });
        }
        break;
      }
    }
  }

  // Donanımın "açık" gösterimdeki hareketi. bas: donanım parçalarının P içindeki başlangıcı.
  //   cek: öne çekilme (mm)   kay: yana kayma (mm)   ac: { x, z, yon: 'don', aci } düşey eksen çevresinde dönme
  // Çekmeli donanımda (çöp kovası, baharatlık, kiler) kapak mekanizmaya bağlıdır: menteşeyle açılmaz, donanımla birlikte dışarı çıkar.
  function donanimHareketi(bas) {
    const don = P.slice(bas), onler = P.slice(0, bas).filter(q => q.tur === 'kapak' || q.tur === 'kulp');
    const birlikte = mm => { for (const q of [...onler, ...don]) { delete q.ac; delete q.mentese; q.cek = mm; if (q.tur === 'kapak') q.onBagli = true; } }; // onBagli: kapak mekanizmaya bağlı, menteşe gerekmez
    const kat = q => q.y; // aynı kattaki sepet parçaları aynı kadar çıkar
    switch (m.donanim) {
      case 'cop': case 'baharat': birlikte(Math.min(d - 120, 430)); break;
      case 'kiler': birlikte(Math.min(d - 100, 460)); break;
      case 'sepet': { // menteşeli kapağın arkasındaki tel sepetler: üstteki az, alttaki çok çekilir
        const katlar = [...new Set(don.map(q => Math.round(kat(q) / 60)))].sort((a, b) => a - b);
        for (const q of don) q.cek = Math.min(d - 150, 360) - katlar.indexOf(Math.round(kat(q) / 60)) * 70;
        break;
      }
      case 'deterjan': for (const q of don) q.cek = Math.min(d - 180, 300); break;
      case 'sihirli': { // kapak tarafındaki tepsiler kapakla birlikte dışarı çıkar, kör bölümdekiler boşalan yere kayar
        const kapi = onler.find(q => q.ad === 'Kapak');
        if (!kapi) break;
        const k0 = kapi.x, k1 = kapi.x + kapi.sx, km = (k0 + k1) / 2;
        for (const q of don) {
          const orta = q.x + q.sx / 2;
          if (q.ad === 'Mekanizma mili') continue;
          if (orta > k0 && orta < k1) q.cek = Math.min(d - 100, 430); else q.kay = (km > w / 2 ? 1 : -1) * (w / 2 - 20);
        }
        for (const q of onler) if (q.ac || q.mentese) { delete q.ac; delete q.mentese; q.cek = Math.min(d - 100, 430); if (q.tur === 'kapak') q.onBagli = true; }
        break;
      }
      case 'doner': { // köşe döner sepet: iki kapak tablalara bağlıdır, hepsi mil çevresinde içeri döner; tablalar öne gelir
        const mil = don.find(q => q.ad === 'Döner mil');
        if (!mil) break;
        const ac = { x: mil.x, z: mil.z, yon: 'don', aci: m.korYon === 'sag' ? -2.2 : 2.2 };
        for (const q of [...onler, ...don]) { delete q.mentese; q.ac = ac; if (q.tur === 'kapak') q.onBagli = true; }
        break;
      }
    }
  }

  // Duvar kancası: plaka, üstte uzun, altta kısa kol. x: ortası, z: bağlandığı yüz
  function kanca(x, y, z) {
    k('Askı kancası', x - 12, y, z, 24, 110, 5, 'siyah', 'cihaz');
    for (const [dy, uz] of [[80, 55], [15, 32]]) { k('Kanca kolu', x - 5, y + dy, z + 5, 10, 10, uz, 'siyah', 'cihaz'); k('Kanca ucu', x - 7, y + dy, z + uz, 14, 26, 8, 'siyah', 'cihaz'); }
  }
  // Sürgülü kapaklar: yan panellerin arasında, alt ve üst tablaya bağlı iki kanallı rayda. Baştan birinci ve üçüncü kapak arka, ikinci ön kanaldadır.
  // Kapak iki yanından tutamak profiline geçer; kulp takılmaz.
  function surguKapak(y0, tur) {
    const S = SURGU_OLCU, [, n, aynali] = SURGULER[tur], W = w - 2 * T, dw = (W + (n - 1) * S.binme) / n, ya = y0 + T + S.alt, yb = h - T - S.ust + S.giren, z0 = d - S.derin;
    k('Sürgü alt rayı', T, y0 + T, z0 + 4, W, S.alt - 2, S.derin - 8, 'inox', 'cihaz');
    k('Sürgü üst rayı', T, h - T - S.ust, d - 5, W, S.ust, 4, 'inox', 'cihaz'); // önden görünen yüzü
    k('Sürgü üst rayı tabanı', T, h - T - 4, z0 + 4, W, 4, S.derin - 10, 'inox', 'cihaz');
    for (let i = 0; i < n; i++) {
      const on = i % 2 === 1, x = T + i * (dw - S.binme), z = on ? d - 14 - KAPAK_K : z0 + 10, bas = P.length;
      k('Sürgü kapak', x + 5, ya, z, dw - 10, yb - ya, KAPAK_K, 'kapak', 'kapak');
      if (i === aynali) k('Ayna', x + S.profil, ya + 2, z + KAPAK_K, dw - 2 * S.profil, yb - ya - 4, AYNA_K, 'ayna', 'kapak');
      for (const xx of [x, x + dw - S.profil]) { k('Sürgü kapak profili', xx, ya, z + KAPAK_K, S.profil, yb - ya, 6, 'inox', 'kapak'); P[P.length - 1].sus = true; }
      if (on) for (let j = bas; j < P.length; j++) P[j].kay = -(dw - S.binme); // açık gösterimde öndeki kapak soldakinin önüne kayar
    }
  }
  // Cebe giren kapaklar: önce menteşesinde 90° döner (hg), sonra taşıyıcısıyla cebin içine kayar (hg.ust)
  function cepKapak(y0) {
    const C = cepOlcu(m), px = T + (C.net + KAPAK_K) / 2, bas = P.length;
    for (const sag of [0, 1]) {
      const ilk = P.length, oge = sag ? 'cepSag' : 'cepSol';
      onKur('Cep kapağı', 'kapak', 'orta', sag ? 'sag' : 'sol', B + sag * (C.lw + 2 * B), y0 + B, C.lw, h - y0 - 2 * B);
      const hg = { oge, t: [0, 0.6], don: { p: [sag ? w - px : px, 0, d], eksen: 'y', aci: sag ? Math.PI / 2 : -Math.PI / 2 }, ust: { oge, kapak: true, t: [0.6, 1], ek: [0, 0, -(C.lw + B - px)] } };
      for (let j = ilk; j < P.length; j++) { P[j].hg = hg; delete P[j].mentese; }
    }
    for (const y of [y0 + T, h - T - 30]) for (const x of [T + 4, w - T - C.net + 4]) k('Cep rayı', x, y, IC + 10, C.net - 8, 30, d - IC - 30, 'inox', 'cihaz');
    return bas;
  }
  // Devrik kapaklı ayakkabılık: her kapak alt kenarından öne devrilir, ayakkabı gözü kapağa bağlıdır
  function devrikKapak(o) {
    const n = o.adet, ch = (o.y1 - o.y0) / n, { x0, x1 } = o.ic, gz = Math.max(60, d - IC - 30);
    for (let i = 0; i < n; i++) {
      const y = o.y0 + i * ch, bas = P.length, kw = o.x1 - o.x0 - 2 * B, kh = ch - 2 * B, ac = { x: 0, y: y + B, z: d, yon: 'alt' };
      onKur('Devrik kapak', 'cekmece', 'ust', '', o.x0 + B, y + B, kw, kh, { pay: 2 * B });
      P[bas].devrik = true;
      if (kulpTak) { const boy = kulpTip === 'boy' ? kw - 24 : Math.min(200, kw - 120); kulpK('cekmece', 'ust', (o.x0 + o.x1) / 2 - boy / 2, y + B + kh - 45, d + KK, boy, 12, 26); }
      for (const f of [0.12, 0.52]) { // iki katlı tepsi
        k('Ayakkabı gözü', x0 + 12, y + ch * f, d - gz, x1 - x0 - 24, 6, gz - 4, 'koyu', 'cihaz');
        k('Ayakkabı gözü arkası', x0 + 12, y + ch * f, d - gz, x1 - x0 - 24, ch * 0.2, 6, 'koyu', 'cihaz');
      }
      for (let j = bas; j < P.length; j++) P[j].ac = ac;
    }
  }
  // Bölmelere takılı katalog ürünleri. Kapağa takılan ürün, bölmeyi örten kapağın dönüşüyle açılır. "Kapaklar açık" gösterimde üst üste duran
  // çekmelilerin üsttekileri daha az çekilir ki alttakiler de görünsün (hg.dur); oynatmada her biri sonuna kadar açılır.
  function dolapAksesuarlari(hucreler, D) {
    const cekilen = [];
    for (const o of hucreler) {
      const { ic } = o, c = hucreOlcusu(m, o), yer = aksDiz(o.aks, c), kapaklar = bolmeKapaklari(o, P);
      o.aks.forEach((it, i) => {
        let kapak = null, dusen = null, x0 = ic.x0, x1 = ic.x1;
        if (aksSecenek(it.g).kapakli) {
          const en = aksOlcu(it.g, aksSira(it)).w0, n = kapaklar.findIndex(q => q.x1 - q.x0 - 10 >= en - 1), e = n < 0 ? null : kapaklar.splice(n, 1)[0], a = e?.q.ac;
          if (e) ({ x0, x1 } = e);
          if (a?.yon === 'alt') { a.aci = Math.min(a.aci ?? 0.6, 0.7); dusen = e.q; } // sepetli düşer kapak yarım açılır
          if (a) kapak = a.yon === 'alt' || a.yon === 'ust' ? { p: [0, a.y, a.z], eksen: 'x', aci: a.yon === 'alt' ? a.aci : -1.2 } : { p: [a.x, 0, a.z], eksen: 'y', aci: a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75) };
        }
        const l = aksParcalari(it, { x0, x1, y: ic.y0 + yer[i].y, h: yer[i].h, zb: IC + 2, zf: D, kapak }), oge = o.yol + '/' + i;
        if (l.length) l[0].baglanti = { it, yol: o.yol, taban: ic.y0, on: D, x0, x1, alt: ic.y0 + yer[i].y, ust: ic.y0 + yer[i].y + yer[i].h, ...aksBaglanti(it, { x0, x1, y0: ic.y0, y1: ic.y1, y: ic.y0 + yer[i].y, h: yer[i].h, zb: IC, zf: D, kapak: dusen && { y: dusen.y, z: dusen.z } }) }; // vida yerleri (isleme.js)
        for (const hg of new Set(l.map(q => q.hg).filter(Boolean))) { for (let g = hg; g; g = g.ust) g.oge = oge; if (aksCekmeli(it) && !hg.ust && !hg.don) cekilen.push({ hg, x0: ic.x0, x1: ic.x1, y: ic.y0 + yer[i].y }); }
        P.push(...l);
      });
    }
    for (const q of cekilen) q.hg.dur = Math.max(0.35, 1 - 0.22 * cekilen.filter(r => r.hg !== q.hg && r.y < q.y && r.x0 < q.x1 && r.x1 > q.x0).length);
  }
  // Bölmenin içindeki donanım (o.don). D: iç derinlik. Çekmeliler "açık" gösterimde öne gelir (cek).
  function hucreDonanimi(o, D) {
    const { x0, x1, y0, y1 } = o.ic, W = x1 - x0, H = y1 - y0, z0 = IC + 15, dd = D - z0 - 20;
    if (W < 120 || H < 100 || dd < 80) return;
    const sise = (cx, cy, D1, renk) => { const l = Math.min(200, D1 - 90), kare = 64; t('Şişe', cx - kare / 2, cy - kare / 2, IC + D1 - l - 85, kare, kare, l, 'siyah'); P[P.length - 1].renk = renk; P[P.length - 1].yuvarlak = 'z'; t('Şişe boynu', cx - 14, cy - 14, IC + D1 - 85, 28, 28, 80, 'siyah'); P[P.length - 1].renk = renk; P[P.length - 1].yuvarlak = 'z'; };
    const bas = P.length, t = (ad, x, y, z, sx, sy, sz, mat = 'inox') => k(ad, x, y, z, sx, sy, sz, mat, 'cihaz'), cek = (v, b = bas) => { for (let j = b; j < P.length; j++) P[j].cek = v; };
    const tepsi = (y, yuk) => { // tel sepet
      t('Sepet tabanı', x0 + 14, y, z0, W - 28, 5, dd); t('Sepet önü', x0 + 14, y, z0 + dd - 6, W - 28, yuk, 6); t('Sepet arkası', x0 + 14, y, z0, W - 28, yuk, 6);
      t('Sepet yanı', x0 + 14, y, z0, 6, yuk, dd); t('Sepet yanı', x1 - 20, y, z0, 6, yuk, dd);
    };
    const katlar = (n, yuk) => { for (let i = 0; i < n; i++) { const b = P.length; tepsi(y0 + 20 + i * H / n, yuk); cek(Math.min(dd - 40, 120 + (n - 1 - i) * 80), b); } };
    switch (o.don) {
      case 'cekmece': { // önü gövde levhasından; üstünde parmak boşluğu vardır, kulp takılmaz. Ön yüzü kapağın 10 mm arkasındadır.
        const n = o.donAdet, ch = H / n, zf = D - 10 - T, bos = zf - IC - 20, kd = bos >= 250 ? Math.floor(bos / 50) * 50 : bos, yb = YENI_KURAL ? RAY_OLCU[RAY].bosluk / 2 : 12;
        for (let i = 0; i < n; i++) {
          const y = y0 + i * ch, b = P.length, oh = Math.max(50, ch - 30);
          k('İç çekmece önü', x0 + 3, y + 3, zf, W - 6, oh, T, 'govde');
          k('Çekmece kasası', x0 + yb, y + 23, zf - kd, W - 2 * yb, Math.max(40, oh - 40), kd, 'govde');
          cek(140 + (n - 1 - i) * 90, b);
        }
        break;
      }
      case 'pantolon': { // üstte çerçeve, arasında sıra sıra çubuk
        const y = y1 - 60, n = Math.max(4, Math.floor((W - 60) / 70));
        t('Pantolonluk çerçevesi', x0 + 14, y, z0 + dd - 14, W - 28, 24, 14); t('Pantolonluk çerçevesi', x0 + 14, y, z0, W - 28, 24, 14);
        t('Pantolonluk rayı', x0 + 4, y, z0, 10, 24, dd, 'koyu'); t('Pantolonluk rayı', x1 - 14, y, z0, 10, 24, dd, 'koyu');
        for (let i = 0; i < n; i++) t('Pantolon çubuğu', x0 + 30 + (W - 68) * i / (n - 1), y + 4, z0 + 14, 8, 8, dd - 28);
        cek(Math.min(dd - 60, 380)); break;
      }
      case 'ayakkabi': katlar(donKat('ayakkabi', H), 45); break;
      case 'tel': katlar(donKat('tel', H), 130); break;
      case 'sepet': { // raylı taşıyıcıda kumaş torba
        const yuk = Math.min(H - 70, 520);
        t('Sepet taşıyıcısı', x0 + 14, y0 + 10, z0, W - 28, 12, dd); t('Kirli sepeti', x0 + 30, y0 + 22, z0 + 20, W - 60, yuk, dd - 40, 'kumas');
        t('Sepet çemberi', x0 + 26, y0 + 22 + yuk, z0 + 16, W - 52, 10, dd - 32); cek(Math.min(dd - 60, 320)); break;
      }
      case 'cekaski': { // sığ dolapta askılar öne doğru dizilir
        const x = (x0 + x1) / 2;
        t('Çekmeli askı gövdesi', x - 20, y1 - 40, z0, 40, 32, dd, 'koyu'); t('Çekmeli askı borusu', x - 10, y1 - 62, z0 + 10, 20, 12, dd - 10); t('Çekmeli askı tutamağı', x - 16, y1 - 66, z0 + dd, 32, 24, 8); cek(Math.min(dd - 40, 300)); break;
      }
      case 'asansor': { // aşağı çekilen boru
        const y = y1 - 110;
        for (const x of [x0 + 4, x1 - 40]) t('Askı asansörü gövdesi', x, Math.max(y0, y - 160), D / 2 - 40, 36, Math.min(260, H - 20), 90, 'koyu');
        t('Askı asansörü borusu', x0 + 40, y, D / 2 - 12, W - 80, 25, 25); t('Asansör çekme kolu', (x0 + x1) / 2 - 6, Math.max(y0, y - 300), D / 2, 12, Math.min(300, H - 110), 12); break;
      }
      case 'kravat': t('Kravatlık gövdesi', x0 + 4, y1 - 130, z0, 22, 50, dd, 'koyu'); for (let i = 0; i < 8; i++) t('Kravat çubuğu', x0 + 26, y1 - 112, z0 + 15 + (dd - 40) * i / 7, 70, 7, 7); cek(Math.min(dd - 60, 300)); break;
      case 'kanca': { const n = Math.max(2, Math.round(W / 180)); for (let i = 0; i < n; i++) kanca(x0 + W * (i + 0.5) / n, Math.max(y0 + 5, y1 - 230), IC); break; }
      case 'utu': t('Ütü masası mekanizması', (x0 + x1) / 2 - 50, y0 + H * 0.3, z0, 100, 60, dd * 0.5, 'koyu'); t('Ütü masası', (x0 + x1) / 2 - Math.min(150, W / 2 - 30), y0 + 40, z0 + dd * 0.5, Math.min(300, W - 60), Math.min(1100, H - 80), 30, 'seramik'); break;
      case 'kasa': { const kw = Math.min(420, W - 40), kh = Math.min(260, H - 30), kz = Math.min(360, dd - 12); t('Çelik kasa', x0 + 20, y0 + 2, z0, kw, kh, kz, 'koyu'); t('Kasa kapağı', x0 + 28, y0 + 10, z0 + kz, kw - 16, kh - 16, 6, 'siyah'); t('Kasa tuşları', x0 + kw * 0.65, y0 + kh / 2 - 25, z0 + kz + 6, 50, 60, 4); break; }
      case 'somine': { // öne dayalı gömme cihaz; yanlarda 25, üstte 10 mm hava payı
        const sw = W - 50, sh = Math.min(H - 12, 560), sz = Math.min(dd, 220), z = D - sz, n = Math.max(5, Math.round(sw / 110));
        t('Şömine gövdesi', x0 + 25, y0 + 1, z, sw, sh, sz - 30, 'siyah'); t('Şömine çerçevesi', x0 + 25, y0 + 1, D - 30, sw, 24, 26, 'siyah'); t('Şömine çerçevesi', x0 + 25, y0 + sh - 23, D - 30, sw, 24, 26, 'siyah');
        for (const x of [x0 + 25, x1 - 49]) t('Şömine çerçevesi', x, y0 + 25, D - 30, 24, sh - 48, 26, 'siyah');
        t('Şömine közü', x0 + 60, y0 + 28, D - 26, sw - 70, 14, 10, 'alev');
        for (let i = 0; i < n * 2; i++) t('Şömine alevi', x0 + 64 + (sw - 92) * i / (n * 2), y0 + 40, D - 24, (sw - 92) / n * 0.22, (sh - 90) * [0.3, 0.55, 0.4, 0.75, 0.5, 0.65, 0.35][i % 7], 6, 'alev');
        break;
      }
      case 'makine': makine(y0, Math.min(850, H - 10), 1, D - 45, x0 + 4, W - 8); break;
      case 'firin': case 'mikro': case 'kahve': { // açık gözde cihazın çerçevesi dolabın yüzüne oturur; kapak arkasındaysa iç boşlukta durur
        const acik = o.tur === 'acik' && !o.ortulu, en = { firin: 600, mikro: 400, kahve: 465 }[o.don], cx = acik ? o.x0 + B : x0 + 2, cw = acik ? o.x1 - o.x0 - 2 * B : W - 4, cy = acik ? o.y0 + B : y0, ch = Math.min(en, acik ? o.y1 - o.y0 - 2 * B : H - 4), cz = acik ? D : D - 50;
        t('Cihaz gövdesi', x0 + 2, y0, 60, W - 4, Math.min(ch - 20, H - 4), cz - 60, 'koyu');
        cihaz[o.don](cx, cy, cz, cw, ch); break;
      }
      case 'sisecapraz': { // her karede iki tahta çapraz durur, ortada yarı yarıya geçer; kareler dikmeyle ayrılır
        const D1 = D - IC - 5, O = caprazOlcu(W, H, T), renk = ['#22331f', '#4a1620', '#6d5a1c'];
        for (let i = 0; i < O.n; i++) {
          const a = x0 + i * (O.w + T);
          if (i) k('Dikme', a - T, y0, IC, T, H, D - IC, 'govde');
          for (const [on, u, v] of [[true, 0, H - O.dik], [false, H - O.dik, 0]]) P.push({ ad: 'Şişelik çaprazı', sekil: 'egik', x: a, y: y0, z: IC, sx: O.w, sy: H, sz: D1, mat: 'govde', tur: 'govde', e: { eksen: 'x', a0: u, a1: v, u0: u + O.dik, u1: v + O.dik }, kes: [O.L, D1, T], kesBant: O.L, capraz: gecmeHat(O.L, D1, [O.L / 2], O.yuva, on) });
          for (const [fx, fy] of [[0.5, 0.12], [0.41, 0.2], [0.59, 0.2], [0.12, 0.5], [0.88, 0.5], [0.5, 0.64]]) sise(a + O.w * fx, y0 + H * fy, D1, renk[Math.round(fx * 10) % 3]);
        }
        break;
      }
      case 'sisekare': { // dikme ve raf kafesi: ikisi de derinliğin yarısına kadar yarıktır, birbirine geçer
        const D1 = D - IC - 5, O = kafesOlcu(W, H, T), dik = Array.from({ length: O.nx - 1 }, (_, i) => (i + 1) * O.gw + i * T), yat = Array.from({ length: O.ny - 1 }, (_, i) => (i + 1) * O.gh + i * T), yv = T + GECME_PAY;
        for (const x of dik) { k('Şişelik dikmesi', x0 + x, y0, IC, T, H, D1, 'govde'); Object.assign(P[P.length - 1], { kafes: true, disHat: gecmeHat(H, D1, yat.map(y => y + T / 2), yv, true).map(([a, b]) => ({ y: a, z: b })) }); }
        for (const y of yat) { k('Şişelik rafı', x0, y0 + y, IC, W, T, D1, 'govde'); Object.assign(P[P.length - 1], { kafes: true, disHat: gecmeHat(W, D1, dik.map(x => x + T / 2), yv, false).map(([a, b]) => ({ x: a, z: b })) }); }
        for (let i = 0; i < O.nx; i++) for (let j = 0; j < O.ny; j++) if ((i * 3 + j * 2) % 5 !== 1) sise(x0 + i * (O.gw + T) + O.gw / 2, y0 + j * (O.gh + T) + 41, D1, ['#22331f', '#4a1620', '#6d5a1c'][(i + j) % 3]);
        break;
      }
      case 'kadeh': { // rayların arasına ayağından asılan kadehler; bölmenin üst levhasına alttan vidalanır
        const n = kadehRayi(W), ad = Math.max(1, Math.floor((D - IC - 40) / 95));
        for (let i = 0; i < n; i++) {
          const cx = x0 + W * (i + 0.5) / n;
          for (const s of [-1, 1]) t('Kadeh rayı', cx + s * 26 - 9, y1 - 22, IC + 20, 18, 4, D - IC - 30); t('Kadeh rayı sırtı', cx - 35, y1 - 6, IC + 20, 70, 5, D - IC - 30);
          for (let j = 0; j < ad; j++) { const cz = IC + 65 + j * 95; sil('Kadeh ayağı', cx, y1 - 17, cz, 33, 3, 'cam'); sil('Kadeh sapı', cx, y1 - 92, cz, 4, 75, 'cam'); sil('Kadeh', cx, y1 - 182, cz, 37, 90, 'cam'); }
        }
        break;
      }
      case 'tepsi': { // tepsiler dik durur: gövde levhasından dikmeler; gerçek dikmedir, kesim listesinde ve işlemede yer alır
        const n = tepsiSayisi(W);
        for (let i = 1; i <= n; i++) k('Dikme', x0 + (W + T) * i / (n + 1) - T, y0, IC, T, H, D - IC - 20, 'govde');
        for (let i = 0; i < n; i++) { const a = x0 + (W + T) * i / (n + 1); t('Tepsi', a + 30 + (i % 2) * 14, y0 + 2, z0 + 10, 5, Math.min(H - 20, 330 - (i % 3) * 40), Math.min(dd - 20, 420), i % 2 ? 'inox' : 'koyu'); }
        break;
      }
    }
  }
  // Lavabo, tezgahı ve bataryası. Lavabo dolabın üstünden aşağı iner; çanak lavabo tezgahın üstünde durur.
  function lavaboKur() {
    const [, n, tezgahli] = LAVABOLAR[m.lavabo], son = d + KAPAK_K + 6, kal = tezgahli ? 30 : 22, mat = tezgahli ? 'tezgah' : 'seramik', ad = tezgahli ? 'Lavabo tezgahı' : 'Lavabo tablası';
    const ust = h + kal, gen = w / n;
    if (m.lavabo.endsWith('canak')) {
      k(ad, 0, h, 0, w, kal, son, mat, 'cihaz');
      for (let i = 0; i < n; i++) {
        const r = Math.max(90, Math.min(195, (son - 130) / 2, gen / 2 - 30)), cx = gen * (i + 0.5), cz = 110 + r;
        sil('Lavabo çanağı', cx, ust, cz, r, 120, 'seramik'); sil('Lavabo içi', cx, ust + 120, cz, r - 14, 1, 'inox'); batarya2(cx, ust, 60, 290, 150);
      }
      return;
    }
    const goz = Array.from({ length: n }, (_, i) => { const cx = gen * (i + 0.5), bw = Math.min(gen - 90, 560); return { cx, x0: cx - bw / 2, x1: cx + bw / 2 }; }), z0 = 135, onKayit = DOLAP_KURAL && P.find(q => q.gola && q.kert[1] > h - DIK_KAYIT), z1 = Math.min(son - 55, onKayit ? onKayit.z - T - 12 : Infinity); // golalı dolapta ön kayıt profilin arkasındadır
    k(ad, 0, h, 0, w, kal, z0, mat, 'cihaz'); k(ad, 0, h, z1, w, kal, son - z1, mat, 'cihaz'); // gözün çevresindeki tabla: arka, ön, yanlar
    const xs = [0, ...goz.flatMap(g => [g.x0, g.x1]), w];
    for (let i = 0; i < xs.length; i += 2) k(ad, xs[i], h, z0, xs[i + 1] - xs[i], kal, z1 - z0, mat, 'cihaz');
    for (const g of goz) {
      const dip = ust - 125, bw = g.x1 - g.x0, S = (x, y, z, sx, sy, sz) => k('Lavabo teknesi', x, y, z, sx, sy, sz, 'seramik', 'cihaz');
      S(g.x0, dip, z0, bw, 10, z1 - z0); S(g.x0 - 10, dip, z0, 10, 125 - kal, z1 - z0); S(g.x1, dip, z0, 10, 125 - kal, z1 - z0); S(g.x0, dip, z0 - 10, bw, 125 - kal, 10); S(g.x0, dip, z1, bw, 125 - kal, 10);
      sil('Süzgeç', g.cx, dip + 10, (z0 + z1) / 2, 32, 2, 'inox'); batarya2(g.cx, ust, 70, 170, 125);
    }
  }
  function batarya2(x, y, z, yuk, uz) { sil('Batarya', x, y, z, 16, yuk, 'inox'); k('Batarya ağzı', x - 9, y + yuk - 22, z, 18, 14, uz, 'inox', 'cihaz'); k('Batarya kolu', x - 5, y + yuk, z - 30, 10, 8, 45, 'inox', 'cihaz'); }

  // Masanın vidaları: kayıtlar alttan tablaya, perde yanlara ve üstündeki arka kayıta bağlanır. da, db: perdenin iki ucu
  function masaBagla(l, H, da, db) {
    const dik = P.filter(q => q.ad === 'Dikme').map(q => q.x + q.sx / 2), xs = vidaYer(T, w - T).map(x => { const c = dik.find(c => Math.abs(c - x) < 15); return c == null ? x : c + (x < c ? -30 : 30); }), bul = ad => l.find(q => q.ad === ad), // keson dikmesinin vidasıyla üst üste gelmesin
      on = bul('Ön kayıt'), arka = bul('Arka kayıt'), perde = bul('Masa perdesi');
    ekDelik(on, 'vida: masa tablası', xs.map(x => [x, 0, on.z + on.sz / 2]));
    ekDelik(arka, 'vida: masa tablası', xs.map(x => [x, 0, arka.z + 65]));
    if (!perde) return;
    ekDelik(arka, 'vida: masa perdesi', vidaYer(da, db, 100).map(x => [x, 0, IC + T / 2]));
    for (const S of [l.find(q => q.sx === T && Math.abs(q.x + T - da) < 1 && q.sy > 300), l.find(q => q.sx === T && Math.abs(q.x - db) < 1 && q.sy > 300)]) ekDelik(S, 'vida: masa perdesi', [60, 175, 290].map(y => [0, perde.y + y, IC + T / 2]));
    perde.ekAlin = 6;
  }
  // Masa tablasında kablo geçişi (Ø60, kapaklı): arka kayıtın önünde. kablo: 1 ortada | 2 diz boşluğunun iki yanında | 0 yok
  function kabloAc(tabla, w, ustY, kes) {
    const n = Number(m.kablo) || 0;
    if (!n || !tabla) return;
    const a = kes.find(e => e[0] === 0)?.[1] || T, b = kes.find(e => e[0] > 0)?.[0] || w - T, z = IC + 100 + KABLO_CAP / 2 + 10, xs = n === 2 ? [a + 100, b - 100] : [(a + b) / 2];
    tabla.delikler = xs.map(x => ({ x, y: 0, z }));
    for (const x of xs) k('Kablo geçişi', x - KABLO_CAP / 2, ustY, z - KABLO_CAP / 2, KABLO_CAP, 2, KABLO_CAP, 'siyah', 'cihaz');
  }
  // Üst tablanın arkasında ayakta duran ayna levhası: tablanın altından vidalanır, üstü duvara bağlanır
  function aynaLevhasi(ust, tabla) {
    if (h - ust < 200) return;
    k('Ayna levhası', 0, ust, 0, w, h - ust, KAPAK_K, 'kapak');
    k('Ayna', 30, ust + 30, KAPAK_K, w - 60, h - ust - 60, AYNA_K, 'ayna', 'kapak');
    ekDelik(tabla, 'vida: ayna levhası', vidaYer(0, w, 80, 350).map(x => [x, 0, KAPAK_K / 2]));
  }
  // Çekmeceli baza: yatağın altında yana (+x) bakan alçak bir dolap; iki yanlıysa iki dolap sırt sırta. Parçaları cephe ile işaretlenir.
  function cekmeceliBaza(K, yb, yu, L, enli) {
    const iki = bazaYanlari(m).length === 2, tekGoz = Number(m.cekmece) === 1, xa = iki ? w / 2 : K, D1 = w - K - xa, ic = yu - yb - T, orta = K + L / 2;
    k('Baza başlığı', 0, 0, 0, w, h, K, 'kapak');
    k('Baza ayak ucu', 0, yb, d - K, w, yu - yb, K, 'kapak');
    if (!iki) k('Baza yanı', 0, yb, K, K, yu - yb, L, 'kapak');
    for (const x of enli ? [40, w / 2 - 25, w - 90] : [40, w - 90]) for (const z of [60, d / 2 - 25, d - 110]) k('Baza ayağı', x, 0, z, 50, yb, 50, 'siyah', 'cihaz');
    const bas = P.length;
    const uc = (ad, z) => { k(ad, xa, yb, z, D1, ic, T, 'govde'); ekDelik(P[P.length - 1], z < orta ? 'vida: baza başlığı' : 'vida: ayak ucu', vidaYer(xa, xa + D1, 80, 350).map(x => [x, yb + ic - 50, 0])); };
    uc('Sol yan', d - K - T); uc('Sağ yan', K);
    k('Alt tabla', xa, yb, K + T, D1, T, L - 2 * T, 'govde');
    k('Dikme', xa, yb + T, orta - T / 2, D1, ic - T, T, 'govde');
    const tn = !iki && enli ? 2 : 1;
    for (let i = 0; i < tn; i++) k('Yatak tablası', xa + i * D1 / tn, yu - T, K, D1 / tn, T, L, 'govde');
    const tutak = kulpTak ? 2 : 25; // kulp yoksa (gola, kulpsuz) önün üstünde parmak boşluğu kalır
    const rayPay = YENI_KURAL ? RAY_OLCU[RAY].bosluk / 2 : 12, bos = Math.min(D1 - 60, 540), kd = bos >= 250 ? Math.floor(bos / 50) * 50 : bos;
    [[orta, d - K - T, orta], [K + T, orta, K]].forEach(([a, b, on], i) => {
      const za = i ? a : a + T / 2, zb = i ? b - T / 2 : b, y = yb + B, ch = yu - tutak - y, ilk = P.length;
      if (tekGoz && i) { k('Baza ön paneli', w - K, y, on + B, K, ch, L / 2 - 2 * B, 'kapak', 'kapak'); return; } // baş taraf kapalı: önüne komodin gelir
      yanPanel('Çekmece önü', w - K, y, on + B, L / 2 - 2 * B, ch);
      k('Çekmece kasası', w - K - 10 - kd, y + 20, za + rayPay, kd, Math.max(40, ch - 57), zb - za - 2 * rayPay, 'govde');
      if (kulpTak) { const boy = kulpTip === 'boy' ? L / 2 - 2 * B - 24 : 200; kulpK('cekmece', 'ust', w - K + KK, y + ch - 45, on + L / 4 - boy / 2, 26, 12, boy); }
      for (let j = ilk; j < P.length; j++) { P[j].kay = kd - 60 - i * 40; if (P[j].tur !== 'govde') P[j].bakis = 'x+'; }
    });
    for (let j = bas; j < P.length; j++) P[j].cephe = 'x+';
    if (iki) { const n = P.length; P.push(...P.slice(bas).map(q => ({ ...q, ...(q.ekDelik ? { ekDelik: q.ekDelik.map(o => ({ ...o })) } : null), ...(q.ky ? { ky: { ...q.ky } } : null) }))); aynala(n); }
    else if (m.bazaTip === 'sol') aynala(0);
    k('Yatak', 4, yu, K + 4, w - 8, 200, d - K - 8, 'kumas', 'cihaz');
    for (let i = 0; i < (enli ? 2 : 1); i++) k('Yastık', w * (i + 0.5) / (enli ? 2 : 1) - 300, yu + 200, K + 40, 600, 110, 380, 'kumas', 'cihaz');
  }

  // bas'tan sonraki parçaları x ekseninde aynalar
  // Menteşe yönü, yana bakış ve açılış ekseni de aynalanır (aynı eksen nesnesini paylaşan parçalarda bir kez)
  function aynala(bas) {
    const eksenler = new Set(), eksenler2 = new Set();
    for (let i = bas; i < P.length; i++) {
      const p = P[i];
      if (p.sekil === 'ceyrek') { p.x = w - p.x; p.ayna = true; }
      else if (p.sekil === 'sil') p.x = w - p.x;
      else { p.x = w - p.x - p.sx; if (p.bosluk && p.sx > T + 5) p.bosluk = p.bosluk.map(b => ({ ...b, hat: b.hat.map(([a, c]) => [p.sx - a, c]).reverse() })); }
      if (p.mentese === 'sol' || p.mentese === 'sag') p.mentese = p.mentese === 'sol' ? 'sag' : 'sol';
      if (p.hg?.don) eksenler2.add(p.hg);
      if (p.icYon) p.icYon = -p.icYon;
      if (p.kulpYer) p.kulpYer = { ...p.kulpYer, ...(p.kulpYer.dikey ? { cv: w - p.kulpYer.cv } : { cu: w - p.kulpYer.cu }) };
      if (p.bakis) p.bakis = p.bakis === 'x+' ? 'x-' : 'x+';
      if (p.cephe) { p.cephe = p.cephe === 'x+' ? 'x-' : 'x+'; if (/^(Sol|Sağ) yan$/.test(p.ad)) p.ad = p.ad === 'Sol yan' ? 'Sağ yan' : 'Sol yan'; } // bölüme karşıdan bakınca
      if (p.kay) p.kay = -p.kay;
      if (p.ekDelik) p.ekDelik = p.ekDelik.map(o => ({ ...o, x: w - o.x }));
      if (p.oyuk && p.oyuk.yon !== 'z') p.oyuk = { ...p.oyuk, yon: p.oyuk.yon === 'x+' ? 'x-' : 'x+' };
      if (p.kendin && (p.kendin.kenar === 'sol' || p.kendin.kenar === 'sag')) p.kendin = { ...p.kendin, kenar: p.kendin.kenar === 'sol' ? 'sag' : 'sol' };
      if (p.ac) eksenler.add(p.ac);
    }
    for (const h of eksenler2) { h.don.p = [w - h.don.p[0], h.don.p[1], h.don.p[2]]; if (h.don.eksen !== 'x') h.don.aci = -h.don.aci; }
    for (const a of eksenler) { a.x = w - a.x; if (a.yon === 'sol' || a.yon === 'sag') a.yon = a.yon === 'sol' ? 'sag' : 'sol'; if (a.aci != null) a.aci = -a.aci; }
  }

  // Cihaz gövde rengi: modüle özel seçim yoksa tipin varsayılanı
  function cihazRengi(varsayilan) { const r = CIHAZ_RENK[m.cihazRenk]; return r ? [r[1], r[2]] : [varsayilan]; } // [malzeme, sabit renk]

  // Çamaşır / kurutma makinesi önü: y0 kotunda hh yüksekliğinde; ic: gövdenin kasa içinde kalan payı
  // on: makinenin ön yüzü (varsayılan gövdenin önü); x0, ww: yatay yeri (özel bölmede)
  function makine(y0, hh, ic = 0, on = d, x0 = ic ? T + 4 : 2, ww = w - 2 * x0, tur = 'camasir') {
    const [cm, cr] = cihazRengi('seramik'), o = cr ? { renk: cr } : null;
    cihaz.ek('Makine gövdesi', x0, y0, 20, ww, hh, on - 20, cm, o);
    cihaz.makine(x0, y0, on, ww, hh, cm, o, tur);
  }

  // Ocak. ocakTip: gaz4 | gaz5 (geniş, ortada wok gözü) | cam4 (cam seramik / indüksiyon) | gaz2, cam2 (domino) | yok
  function ocak(y = ustKot, derinlik = 500) {
    const tur = m.ocakTip || 'gaz4';
    if (tur === 'yok') return;
    const cam = tur.startsWith('cam');
    const ow = Math.min(w - 20, tur === 'gaz5' ? 860 : tur.endsWith('2') ? 290 : 580), od = derinlik, ox = (w - ow) / 2, oz = 60;
    const om = cam ? (m.ocakRenk === 'beyaz' ? 'seramik' : 'siyah') : m.ocakRenk === 'inox' ? 'inox' : m.ocakRenk === 'beyaz' ? 'seramik' : 'siyah', acik = om !== 'siyah';
    k('Ocak', ox, y, oz, ow, cam ? 4 : 6, od, om, 'cihaz');
    if (cihaz.fotoUst('ocak', ox, y + (cam ? 4 : 6), oz, ow, od)) return;
    const g = tur === 'gaz5' ? [[0.16, 0.28, 70], [0.16, 0.72, 60], [0.5, 0.48, 105], [0.84, 0.28, 60], [0.84, 0.72, 70]]
      : tur.endsWith('2') ? [[0.5, 0.27, 75], [0.5, 0.7, 60]]
      : [[0.27, 0.28, 85], [0.73, 0.28, 70], [0.27, 0.74, 70], [0.73, 0.74, 85]];
    if (cam) { // düz cam: ısıtma bölgeleri ince halka, önde dokunmatik şerit
      const hal = acik ? 'inox' : 'koyu';
      for (const [fx, fz, r] of g) { const cx = ox + ow * fx, cz = oz + od * fz * 0.9; sil('Isıtma bölgesi', cx, y + 4, cz, r + 10, 0.5, hal); sil('Isıtma bölgesi içi', cx, y + 4.5, cz, r + 7, 0.4, om); sil('Isıtma bölgesi', cx, y + 4.9, cz, r * 0.5, 0.3, hal); sil('Isıtma bölgesi içi', cx, y + 5.2, cz, r * 0.5 - 2.5, 0.3, om); }
      const ky = oz + od - 46; for (const f of [0.22, 0.34, 0.5, 0.66, 0.78]) sil('Dokunmatik tuş', ox + ow * f, y + 4, ky + 12, f === 0.5 ? 13 : 8, 0.6, hal);
      k('Dokunmatik kumanda', ox + ow * 0.3, y + 4, ky + 28, ow * 0.4, 0.6, 2, hal, 'cihaz');
    } else {
      for (const [fx, fz, r] of g) {
        const cx = ox + ow * fx, cz = oz + od * fz * 0.9;
        sil('Ocak gözü', cx, y + 6, cz, r * 0.82, 3, acik ? 'inox' : 'koyu'); sil('Bek', cx, y + 9, cz, r * 0.5, 8, 'inox'); sil('Bek kapağı', cx, y + 17, cz, r * 0.4, 6, 'siyah');
        // döküm ızgara: dört ayaklı artı ve çevresindeki çerçeve
        const c = r + 22, I = (x, z, sx, sz) => k('Izgara', x, y + 26, z, sx, 8, sz, 'siyah', 'cihaz');
        I(cx - c, cz - 4, c * 0.72, 8); I(cx + c * 0.28, cz - 4, c * 0.72, 8); I(cx - 4, cz - c, 8, c * 0.72); I(cx - 4, cz + c * 0.28, 8, c * 0.72);
        I(cx - c, cz - c, 2 * c, 8); I(cx - c, cz + c - 8, 2 * c, 8); I(cx - c, cz - c, 8, 2 * c); I(cx + c - 8, cz - c, 8, 2 * c);
        for (const [a, b] of [[-c, -c], [c - 8, -c], [-c, c - 8], [c - 8, c - 8]]) k('Izgara ayağı', cx + a, y + 6, cz + b, 8, 20, 8, 'siyah', 'cihaz');
      }
      const n = g.length; // düğmeler ön kenarda
      for (let i = 0; i < n; i++) { const dx = ox + ow / 2 + (i - (n - 1) / 2) * 46; sil('Ocak düğmesi tabanı', dx, y + 6, oz + od - 26, 17, 3, 'koyu'); sil('Ocak düğmesi', dx, y + 9, oz + od - 26, 14, 18, acik ? 'siyah' : 'inox'); }
    }
  }

  // Evye. evye: tek | genis | bucuk | cift | damla (damlalık sağda) | damlaSol | yuvarlak    evyeMat: inox | granit | beyaz
  function evye() {
    const tur = m.evye || 'tek', pm = m.evyeMat === 'granit' ? 'siyah' : ['beyaz', 'gri', 'krem'].includes(m.evyeMat) ? 'seramik' : 'inox';
    const pr = { gri: '#6d7177', krem: '#ddd0b4' }[m.evyeMat] || null, im = pm, boya = (bas, o) => { for (const q of P.slice(bas)) if (q.mat === pm && o) q.renk = o; }, ilkEvye = P.length;
    const bm = { siyah: ['siyah', null], pirinc: ['krom', '#b9924a'] }[m.bataryaRenk] || ['krom', null];
    const ed = 440, ez = 70;
    const batarya = (x, z) => {
      const n = P.length;
      sil('Batarya tabanı', x, ustKot + 3, z, 25, 8, bm[0]); sil('Batarya gövdesi', x, ustKot + 11, z, 19, 60, bm[0]); sil('Batarya', x, ustKot + 71, z, 11, 225, bm[0]);
      for (let i = 0; i < 7; i++) { const a = Math.PI * (i + 0.5) / 7, r = 80; k('Batarya kavisi', x - 10, ustKot + 286 + r * Math.sin(a) * 0.62, z + r - r * Math.cos(a) - 16, 20, 20, 32, bm[0], 'cihaz'); } // öne kıvrılan ağız
      sil('Batarya ağzı', x, ustKot + 232, z + 160, 12, 62, bm[0]);
      k('Batarya kolu', x + 18, ustKot + 44, z - 5, 62, 10, 10, bm[0], 'cihaz');
      if (bm[1]) for (const q of P.slice(n)) q.renk = bm[1];
    };
    // Tekne: kenarı, koyulaşan yan yüzleri ve tabanı (derinlik etkisi), süzgeci
    const tekne = (x, z, en, boy) => {
      const koyu = [0.82, 0.66, 0.9], c = [[0, 1.5, koyu[0]], [14, 2, koyu[1]], [30, 2.5, koyu[2]]];
      for (const [p, y, ton] of c) { k(p ? 'Evye tekne içi' : 'Evye teknesi', x + p, ustKot + 3, z + p, en - 2 * p, y, boy - 2 * p, im, 'cihaz'); P[P.length - 1].ton = ton; }
      sil('Süzgeç', x + en / 2, ustKot + 5.5, z + boy / 2, 44, 1, 'krom'); sil('Süzgeç içi', x + en / 2, ustKot + 6.5, z + boy / 2, 32, 0.6, 'koyu');
    };
    if (tur === 'yuvarlak') {
      const r = Math.min(225, w / 2 - 60);
      sil('Evye', w / 2, ustKot, ez + ed / 2 + 20, r, 3, pm);
      for (const [p, y, ton] of [[25, 1.5, 0.82], [38, 2, 0.66], [54, 2.5, 0.9]]) { sil(p > 25 ? 'Evye tekne içi' : 'Evye teknesi', w / 2, ustKot + 3, ez + ed / 2 + 20, r - p, y, im); P[P.length - 1].ton = ton; }
      sil('Süzgeç', w / 2, ustKot + 5.5, ez + ed / 2 + 20, 44, 1, 'krom');
      boya(ilkEvye, pr); batarya(w / 2, ez + 20);
      return;
    }
    const ew = Math.min(w - 120, 760), ex = (w - ew) / 2;
    // tekneler: [başlangıç oranı, genişlik oranı]; batarya yeri; batarya arkada mı (tekne arkadan kısalır)
    const tekGenis = [[[0.04, 0.92]], 0.5, true];
    const [tekneler, bx, arkada] = { genis: tekGenis, damla: tekGenis, damlaSol: tekGenis,
      bucuk: [[[0.04, 0.54], [0.62, 0.34]], 0.6, true], cift: [[[0.04, 0.44], [0.52, 0.44]], 0.5, true] }[tur] || [[[0.04, 0.55]], 0.78, false];
    k('Evye', ex, ustKot, ez, ew, 3, ed, pm, 'cihaz');
    if (cihaz.fotoUst('evye', ex, ustKot + 3, ez, ew, ed)) { boya(ilkEvye, pr); return; }
    for (const [a, g] of tekneler) tekne(ex + ew * a, ez + (arkada ? 85 : 25), ew * g, ed - (arkada ? 110 : 50));
    boya(ilkEvye, pr); batarya(ex + ew * bx, ez + 40);
    if (tur === 'damla' || tur === 'damlaSol') { // damlalık komşu dolabın üstüne uzanır
      const dw = 420, dx = tur === 'damla' ? ex + ew : ex - dw;
      k('Damlalık', dx, ustKot, ez, dw, 3, ed, pm, 'cihaz');
      for (let i = 1; i <= 6; i++) k('Damlalık oluğu', dx + dw * i / 7 - 6, ustKot + 3, ez + 40, 12, 1.2, ed - 80, im, 'cihaz');
    }
  }
}

// Modül tipine göre düzenlenebilen alanlar (dinamik özellik paneli için)
export function alanlar(m) {
  const a = { donanim: donanimSecenekleri(m.tip), kapak: false, cekmece: false, raf: false, kulp: true, mentese: false, korYon: false, kapakRenk: true, govdeRenk: true,
    bolme: BOLMELI.has(m.tip) };
  switch (m.tip) {
    case 'sal_gizli': a.kulp = false; a.gizli = true; a.raf = m.gizliTip !== 'panel'; a.mentese = true; if (m.gizliTip === 'panel') a.kapakRenk = true; break;
    case 'bar_banko': a.kapakRenk = true; break;
    case 'kua_tezgah': a.kot = true; a.aynali = true; break;
    case 'kapi':
      a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; a.mentese = m.kapiTip !== 'cift' && m.kapiTip !== 'dis'; a.kapiTip = true; a.kapiModel = m.kapiTip !== 'surgu' && m.kapiTip !== 'balkon'; break;
    case 'pencere':
      a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; a.pencereTip = true; break;
    case 'gar_lkose': a.raf = true; a.korYon = true; a.acikOlur = true; if (m.acik) { a.kulp = false; a.kapakRenk = false; } break;
    case 'gar_puf': a.kulp = false; a.govdeRenk = false; break;
    case 'tv_panel': a.panel = true; a.kulp = false; a.govdeRenk = false; break;
    case 'pet_yol': a.kulp = false; a.govdeRenk = false; a.korYon = true; a.basamak = true; break;
    case 'tv_raf': a.kulp = false; a.govdeRenk = false; break;
    case 'alt_uc': case 'ust_uc': a.raf = true; a.korYon = true; a.kulp = false; a.kapakRenk = false; break;
    case 'boy_lkose': a.raf = true; a.korYon = true; break;
    case 'boy_cekkiler': a.mentese = !m.donanim; break;
    case 'boy_egik': a.raf = true; a.korYon = true; a.egik = true; break;
    case 'gen_masa': a.keson = true; a.kulp = masaKesonlari(m).length > 0; break;
    case 'duk_yonetici': a.keson = true; a.kulp = masaKesonlari(m).length > 0; break;
    case 'duk_resepsiyon': a.keson = true; a.kot = true; a.kulp = masaKesonlari(m).length > 0; break;
    case 'duk_masa': case 'duk_toplanti': a.kulp = false; a.govdeRenk = !!m.perde; a.perde = true; break;
    case 'sal_bank': a.kulp = false; break;
    case 'sal_sedir': a.kulp = false; a.kot = true; a.kolluk = true; break;
    case 'sal_lkose': a.kulp = false; a.kot = kosOturma(m).sirt; a.kolluk = kosOturma(m).sirt; a.sirtlik = true; a.korYon = true; break;
    case 'sal_masa': a.kulp = false; a.govdeRenk = false; a.ayakTip = true; break;
    case 'sal_petek': a.kulp = false; a.cita = true; break;
    case 'alt_mangal': a.kapak = true; a.mentese = m.kapak === 1; a.mangal = true; break;
    case 'alt_buzalti': a.kulp = false; a.kapakRenk = false; break;
    case 'sal_kitapmer': a.kulp = false; a.kapakRenk = false; a.kitapMer = true; break;
    case 'gen_baslik': case 'sal_lambri': case 'sal_lambriyarim': a.kulp = false; a.lambri = true; if (m.lamTip === 'doseme') a.kapakRenk = false; break;
    case 'gen_duvaryatak': a.kulp = false; a.yatak = true; a.duvarYatak = true; break;
    case 'duk_gondol': a.raf = true; a.kulp = false; a.kapakRenk = false; break;
    case 'gen_lkose': a.keson = true; a.korYon = true; a.kulp = masaKesonlari(m).length > 0; break;
    case 'gen_yatak': case 'gen_cift': a.yatak = true; a.bazaTip = true; a.kulp = cekmeceliBazaMi(m); break;
    case 'gen_ranza': a.yatak = true; a.korYon = true; a.kulp = false; break;
    case 'gen_yuksek': a.yatak = true; a.korYon = true; a.mentese = true; break;
    case 'gen_yeryatak': a.yatak = true; a.korYon = true; a.kulp = false; break;
    case 'cam_makine': a.korYon = true; a.kulp = false; break;
    case 'cam_utu': a.mentese = true; break;
    case 'cam_ust': a.kapak = true; a.raf = true; a.mentese = m.kapak === 1; break;
    case 'gen_besik': a.besikKat = true; a.kulp = false; break;
    case 'gen_altdeg': a.cekmece = true; break;
    case 'gen_makyaj': a.kot = true; a.aynali = true; break;
    case 'gen_sifayna': a.kot = true; a.cekmece = true; break;
    case 'ves_panel': case 'ves_ayna': case 'ban_ayna': a.kulp = false; a.govdeRenk = false; break;
    case 'not_yazi': case 'olcu_cizgi':
    case 'priz': case 'anahtar': case 'su_giris': case 'gider': case 'dogalgaz':
      a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'kolon': case 'kiris': case 'girinti': case 'nis':
    case 'tabure': case 'masa': case 'sandalye': case 'sarkit': case 'spot': case 'plafonyer':
      a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'alt_kapak': case 'ust_kapak': case 'ust_tepe': case 'ust_buzustu': case 'ust_cam': case 'boy_kiler':
      a.kapak = true; a.raf = true; a.mentese = m.kapak === 1; break;
    case 'alt_evye': a.kapak = true; a.mentese = m.kapak === 1; a.evye = true; break;
    case 'alt_ocak': a.cekmece = true; a.ocak = true; break;
    case 'alt_firin': a.ocak = true; a.firinStil = true; break;
    case 'alt_bulasik': a.bulTip = true; if (m.bulTip === 'solo') { a.cihazRenk = true; a.kulp = false; a.govdeRenk = false; a.kapakRenk = false; } break;
    case 'alt_solo': a.ocak = true; a.cihazRenk = true; a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'alt_camasir': a.cihazRenk = true; a.makTip = true; a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'boy_camasir': a.cihazRenk = true; break;
    case 'alt_sarap': a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'boy_firin': a.kule = true; a.firinStil = true; a.mikroStil = m.kule !== 'firin' && m.kule !== 'cift'; break;
    case 'alt_cekmece': a.cekmece = true; break;
    case 'alt_kose': case 'alt_lkose': case 'ust_lkose': case 'alt_kavis': case 'ust_kavis': case 'ust_kose': a.raf = true; a.korYon = true; break;
    case 'ust_kavis_acik': a.raf = true; a.korYon = true; a.kulp = false; a.kapakRenk = false; break;
    case 'alt_sise': a.siseTip = true; if (m.siseTip !== 'cek') a.raf = true; if (!m.siseTip) { a.kulp = false; a.kapakRenk = false; } else if (m.siseTip === 'kapak') a.mentese = true; break;
    case 'boy_gardirop': a.kapak = true; a.raf = true; a.mentese = m.kapak === 1; break;
    case 'boy_vestiyer': a.kapak = true; a.mentese = m.kapak === 1; break;
    case 'alt_banyo': a.cekmece = true; break;
    case 'ust_ayna': a.kapak = true; a.raf = true; a.mentese = m.kapak === 1; a.kulp = false; a.kapakRenk = false; break;
    case 'tv': a.inc = true; a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'panel_yan': case 'panel_yatay': a.kulp = false; a.govdeRenk = false; break;
    case 'kapama_kavis': a.kulp = false; a.korYon = true; break;
    case 'dolgu': a.kulp = false; a.govdeRenk = false; break;
    case 'ust_mikro': a.kapak = true; a.mikroStil = true; a.mentese = m.kapak === 1; break;
    case 'boy_ankastre': a.mentese = true; break;
    case 'ust_acik': a.icLed = true; a.raf = true; a.kulp = false; a.kapakRenk = false; break;
    case 'davlumbaz': a.davTip = true; if (m.davTip !== 'gomme') { a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; } break;
    case 'buzdolabi': a.buzTip = true; a.cihazRenk = true; a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
    case 'davlumbaz_ada': a.kulp = false; a.kapakRenk = false; a.govdeRenk = false; break;
  }
  if (AGACLI.has(m.tip)) { const don = new Set(ozelYerlesim(m).hucreler.map(o => o.don)); if (don.has('firin')) a.firinStil = true; if (don.has('mikro') || don.has('kahve')) a.mikroStil = true; if (don.has('makine')) a.cihazRenk = true; }
  if (m.tip === 'duk_banko' || m.tip === 'gar_ada') a.musteri = true;
  if (cepliMi(m)) { a.kulp = false; a.cepPay = true; }
  if (AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => o.tur === 'gecit')) a.gecit = true;
  if (m.tip === 'pet_mama') a.kapCap = true;
  if (AGACLI.has(m.tip)) { a.ozel = true; a.mentese = !surguluMu(m) && !cepliMi(m); a.lavabo = TANIM[m.tip].sinif === 'alt' && !['Gardırop', 'Özel modül', 'TV ünitesi', 'Çalışma ve yatak odası', 'Dükkan ve ofis', 'Salon ve balkon', 'Çamaşır ve ütü odası', 'Kedi ve köpek', 'Ev barı', 'Kuaför ve klinik', 'Karavan'].includes(TANIM[m.tip].grup); a.ustu = /^(tv|gen|sal|cam|bar|kli|kar)_|^gar_ada$|^pet_/.test(m.tip) && TANIM[m.tip].sinif === 'alt'; a.icLed = TANIM[m.tip].grup !== 'Banyo'; }
  if (m.tip === 'ust_cam') a.icLed = true;
  if (m.tip.startsWith('kar_')) a.kulp = false;
  a.camRaf = m.tip === 'ust_cam' || m.tip === 'ust_acik' || (AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => o.raf)); // raf levha ya da cam
  if (KALKAR_OLUR.has(m.tip)) { a.kalkar = true; if (m.kalkar) a.mentese = false; }
  return a;
}
