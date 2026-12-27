// Uygulama durumu, arayüz ve kayıt.
import { gecitOlcu, kapCapi, basamakOlcu, cepOlcu, sandikliMi, oturmaKotu, ORTAYA, aksDene, aksDonat, aksSec, aksTak, aksUyarla, donCevir, hucreOlcusu, bolmeDugumu, IC_DONANIM, RAF_MALZEME, tezgahUstuMu, tezgahaOturt, KAPAK_K, surguUyarla, OZEL_TURLER, LAVABOLAR, USTLER, AGACLI, MOBILYA, ozelOnCizgileri, ozelYerlesim, KATALOG, TANIM, PANEL_TIP, yeniModul, yeniKimlik, alanlar, parcalar, standartAyarla, projeAyarla, KAPAK_MODELLERI, STANDART_SINIR, STANDART_VARSAYILAN, UST_HAT, ALT_DERIN, OLCU_SURUM } from './moduller.js';
import { SABIT, tezgahlar, supurgelikler } from './ortak.js';
import { YAPI, yapiMi, yuzeyMi, gozCevir, gorunurlukListesi, gizliSay, yuzeyKoseleri } from './gorunurluk.js';
import { MODUL_RESIM } from './modulresim.js';
import { siradaMi, cakisanlar, koseMasasi, lambriAralik, lambriDuvari, DUVARLAR, DUVAR_LISTE, xEksenli, duvarBoyu, bosYerBul, tasimaCoz, uyarilar, kutu, boslukDoldur, serbestMi, bitisParcalari, bosAraliklar, yukseklikHizala, hizalamayiUygula, EGIK_OLUR } from './yerlesim.js';

const DESEN_KAPAK = { duz: 'Düz', ahsap: 'Ahşap' };
const DESEN_TEZGAH = { duz: 'Düz', mermer: 'Mermer', ahsap: 'Ahşap' };
const DESEN_ZEMIN = { duz: 'Düz', parke: 'Parke', karo: 'Karo (60 × 60)', mermer: 'Mermer', beton: 'Beton' };
const DESEN_ARASI = { duz: 'Düz (cam / boya)', metro: 'Metro fayans', fayans: 'Kare fayans (20 × 20)', mozaik: 'Mozaik', mermer: 'Mermer', tugla: 'Tuğla' };
const DESEN_DUVAR = { duz: 'Düz boya', kagit: 'Çizgili duvar kağıdı', tugla: 'Tuğla', beton: 'Brüt beton', fayans: 'Kare fayans (banyo)' };
// Hazır görünümler: tek seçimle renk ve desen takımı.
// Kapak, gövde ve baza renkleri renk kataloğundaki adlı renklerdir (Mat beyaz, Antrasit, Meşe…): CAM parça listesinde malzeme adı bu adla yazılır.
const GORUNUMLER = {
  'Antrasit + beyaz': { renk: { kapak: '#3b3f42', ustKapak: '#eceae4', govde: '#eceae4', tezgah: '#ecebe7', baza: '#3b3f42' }, desen: { kapak: 'duz', ustKapak: 'duz', tezgah: 'mermer' } },
  'Meşe + beyaz': { renk: { kapak: '#b88a5a', ustKapak: '#eceae4', govde: '#eceae4', tezgah: '#f0eeea', baza: '#3b3f42' }, desen: { kapak: 'ahsap', ustKapak: 'duz', tezgah: 'mermer' } },
  'Ceviz + krem': { renk: { kapak: '#6f4a30', ustKapak: '#d8cdbe', govde: '#d8cdbe', tezgah: '#d8d2c6', baza: '#1c1c1c' }, desen: { kapak: 'ahsap', ustKapak: 'duz', tezgah: 'duz' } },
  'Tam beyaz + ahşap tezgah': { renk: { kapak: '#eceae4', ustKapak: '#eceae4', govde: '#eceae4', tezgah: '#b98f62', baza: '#eceae4' }, desen: { kapak: 'duz', ustKapak: 'duz', tezgah: 'ahsap' } },
  'Adaçayı + meşe': { renk: { kapak: '#85a37c', ustKapak: '#b88a5a', govde: '#eceae4', tezgah: '#f1efea', baza: '#3b3f42' }, desen: { kapak: 'duz', ustKapak: 'ahsap', tezgah: 'mermer' } },
};
const EVYELER = { tek: 'Tek gözlü', genis: 'Tek geniş göz', bucuk: 'Bir buçuk gözlü', cift: 'Çift gözlü', damla: 'Damlalıklı (sağda)', damlaSol: 'Damlalıklı (solda)', yuvarlak: 'Yuvarlak' };
const OCAKLAR = { gaz4: 'Gazlı, 4 gözlü', gaz5: 'Gazlı, 5 gözlü (geniş)', cam4: 'Cam / indüksiyon, 4 gözlü', gaz2: 'Domino gazlı, 2 gözlü', cam2: 'Domino cam, 2 gözlü', yok: 'Ocak yok' };
import { KULP_GENEL, KULP_KATALOG, KULP_GRUPLARI, KULP_BICIMLERI, KULP_RENKLERI, kulpAdi, kulpOnizleme } from './kulplar.js';
import * as sahne from './sahne.js';
import { disYap } from './bahce.js';
import { baslikYeri, basucuPrizleri } from './yatakbasi.js';
import { merdivenYeri } from './kitaplik.js';
import { gizliOlcu, gizliAgirlik, gizliOturt } from './gizlikapi.js';
import { karavanMi, karavanAgirlik, mobilyaKg } from './karavan.js';
import { YERLESIMLER, DUZENLER, DONATILIR, mutfakOlustur } from './sablon.js';
import { TV_INC, tvInci, tvOlcuVer, tvYeri, panelOtur } from './tvunite.js';
import { teknikSayfa } from './teknik.js';
import { denetle } from './denetim.js';
import { olcuYapis, olcuArasi, olcuYazi } from './olcum.js';
import { hizala as eksenHizala, bilesenYazi } from './miknatis.js';
import { BIRIMLER, birim, birimAyarla, olc, olcB, kutuDeger, kutuAdim, kutudan, birimMetin, formBirimle, formMm } from './birim.js';
import { kertmeOlculeri, kertmePayi, engeller } from './kertme.js';
import { dxf, sketchupBetigi } from './aktar.js';
import { rehberBaslat, rehberGerekirse } from './rehber.js';
import { odaListesi, odaSec, odaEkle, odaSil, odaAdlandir, odaGorunumleri, odaKopyala, modulleriTasi } from './odalar.js';
import { sunumDosyasi } from './sunumdosya.js';
import { cakismalariGider, giderOzeti } from './duzelt.js';
import { hizala as yapistirAda, hizaCizgileri, cevreBosluk } from './hiza.js';
import { dondur, donerMi, KAYMA, ON_PAY, YAN_PAY } from './donme.js';
import { akilliPlanla, tezgahUstuKur } from './planla.js';
import { kesimSayfa, kesimCsv, modulNumaralari } from './kesim.js';
import { kesimPlaniSayfa, kesimPlani, planAyari, projeArtiklari, ARTIK_SINIR } from './kesimplan.js';
import { oturt, secenekUygula, bosaOturt, tasimaOnerileri } from './oturt.js';
import { etiketSayfa, parcaEtiketleri } from './etiket.js';
import { gelirRaporu, gelirSayfa } from './gelir.js';
import { montajKartSayfa, montajIlerleme, montajModulleri } from './montajkart.js';
import { kapiYapilir, kapiYapMi, kapiAyari, kapiOlcu, kapiSayfa, KAPI_LEVHA } from './ickapi.js';
import { teklifKaydi } from './teklifeskime.js';
import { USTA_EK, montajPaketi, montajMetni, montajCoz, montajKat } from './montajlink.js';
import { musteriListesi, musteriAra, musteriSayfa } from './musteri.js';
import { secenekSayfa, secenekListesi, secenekVerisi, secenekProje, ekrandakiSecenek, SECENEK_SINIR } from './secenek.js';
import { MESAJLAR, MESAJ_ALANLARI, mesajVerisi, mesajDoldur, mesajKalibi, mesajOner } from './mesaj.js';
import { tutanakSayfa, GARANTI_METNI } from './tutanak.js';
import { bugunRaporu, bugunSayfa } from './bugun.js';
import { arBagla, arAc, arTuru, arUstBagla } from './arekran.js';
import { odasindaBagla, odasindaAc } from './odasinda.js';
import { kameraEksen } from './izdusum.js';
import { planUstuBagla, planUstuAc } from './planustuekran.js';
import { merdivenBagla, merdivenAc } from './merdiven.js';
import { ledSayfa, ledAyari } from './led.js';
import { asmaSayfa, asmaAyari } from './asma.js';
import { profilSayfa } from './profil.js';
import { hizliAyar, hizliProje, hizliFiyatlar, gecmisMetre, hizliMesaj, hizliSayfa, aralikYazi, HF_TUR } from './hizlifiyat.js';
import { formSayfa, formdanProje, formdanHizli, formDavet } from './formis.js';
import { formCoz, formBaglantisi } from './form.js';
import { teslimAyari, teslimHesabi, teslimSayfa, teslimMesaji, gunEkle } from './teslimgun.js';
import { yerOnerileri, yerOneriSayfa, YER_ONERI } from './yeroneri.js';
import { odaOnerileri, odaOneriSayfa, ODA_ONERI, odaPlani } from './odaoneri.js';
import { gozYuksekligi } from './yuruyus.js';
import { ornekRenk, isikDuzeltme, isikUygula, yakinRenkler, yakinlik, rgbHex } from './renkbul.js';
import { oymaParcalari } from './oyma.js';
import { oymaAc, oymaBagla } from './oymaekran.js';
import { serbestListesi, serbestOku, serbestSayfa } from './serbest.js';
import { listeTeklifBolumu } from './listeteklif.js';
import { icsEtkinlikleri, icsDosyasi } from './takvimdosya.js';
import { baglantiAyari, baglantiListesi, baglantiMetni as bmMetni, baglantiSayfa } from './baglantimalzeme.js';
import { hesapSayfa, hesapSonucu } from './hesapmakine.js';
import { dovizAyari, dovizTl, dovizUygula, dovizSayfa } from './doviz.js';
import { baslangicSayfa } from './baslangic.js';
import { gardiroplar, gardiropSayfa } from './gardirop.js';
import { bantSayfa, bantAyari } from './bantlama.js';
import { ledSvg, asmaSvg } from './teknik.js';
import { oneriler, oneriOdasi, oneriSayfa, sabitMi } from './oneri.js';
import { fayansSayfa, fayansAyari } from './fayans.js';
import { gonyeSayfa, gonyeAyari } from './gonye.js';
import { cihazSayfa } from './cihazyeri.js';
import { kotSayfa, kotAyari } from './zemin.js';
import { bakimSayfa, bakimAyari } from './bakim.js';
import { fotoSayfa, fotoSvg, fotolarTemiz, hafiflet, geriKoy, FOTO_SINIR, FOTO_UZUNLUK } from './fotonot.js';
import { fotoNotBagla, fotoNotAc } from './fotonotekran.js';
import { levhaAra, levhaBolumu, levhaListesi, olcuGecerli, olcuYazi as levhaOlcuYazi } from './levhakarsi.js';
import { tasarrufAra, tasarrufBolumu } from './tasarruf.js';
import { duzeltmeler } from './denetimduzelt.js';
import { ergonomiSayfa } from './depo.js';
import { tezgahYukseltAlcalt, BOY_SINIR } from './ergonomi.js';
import { hazirlikListesi, hazirlikSayfa } from './hazirlik.js';
import { camSayfa, camSiparisi, camMetni, camAyarlari } from './cam.js';
import { komutCoz } from './seslikomut.js';
import { olcuCoz, bekleyenIsle, bekleyenYazi, siradakiYazi } from './sesolcu.js';
import { cizimOzu, iletisimTel, secimler, secimFarki, secimUygula, secimYazisi, cevapMetni, cevapCoz } from './onay.js';
import { topluAyari, daireKur, partiler, topluProje, topluSayfa, aynaliYeni, aynaModul, odaAynala } from './toplu.js';
import { yenidenSayfa, yenidenCoz, yenidenPlani, yenidenMakine, kalemYap } from './yeniden.js';
import { tezgahPlanSayfa, PLAKALAR, DELIK_SINIR } from './tezgahplan.js';
import { tesisatSayfa, tesisatOnerisi, oneriModulleri } from './tesisat.js';
import { sozlesmeSayfa, planBolumu, SOZLESME_METNI } from './sozlesme.js';
import { iscilikRaporu, iscilikSayfa, hizOnerisi, calismaGirisi, calismaSatiri } from './iscilik.js';
import { tabloOku, sutunTahmin, listeSatirlari, eslestir, yeniFiyat, fiyatCsv, fiyatListeSayfa, normal as flNormal } from './fiyatliste.js';
import { yedekOlustur, yedekCoz, yedekOzet, geriYuklemePlani, geriYukle, yedekDosyaAdlari, gunAnahtari, yedekSayfa, YEDEK_AYARLAR, SUNUCU_AYAR } from './yedek.js';
import { icYedekKaydet, icYedekler, icYedekOku, klasorKaydet, klasorOku, klasoreYaz, makineKlasoruKaydet, makineKlasoruOku } from './yedekdepo.js';
import { uretimSayfa, etiketBul, asamaIsaretle, uretimDurumu, ASAMALAR } from './uretimtakip.js';
import { maliyetAyari, maliyetSayfa, hazirKapakAyarla, maliyet, maliyetDegerleri, maliyetCsv, projeHirdavati } from './maliyet.js';
import { TAC_MODELLERI, tacAyari, tacResmi, tacRengi, taclar, tacCizgileri } from './tac.js';
import { FOTO_KALITE, fotoBaslat } from './foto.js';
import { GEZI_KALITE, EN_COK_NOKTA, onerilenNoktalar, noktaAdi, bosYer, ilkYon, geziDosyasi, kureEtiketi, kureBirlestir, YUZLER, KENAR } from './gezi.js';
import { fotoCanli, sahneIzi } from './fotocanli.js';
import { teklifSayfa, teklifGiris, teklifVerisi } from './teklif.js';
import { tumKalemler, siparisSayfa, siparisKalemleri, topluKalemler, siparisIsi, telefonNo, siparisler, siparisMetni, siparisNo, tedarikAyari, stoktanDus, stogaGeriKoy, kapakSiparisi, kapakSiparisSayfa, kapakMetni } from './siparis.js';
import { paylasimVerisi, kodla, coz, baglantiBasi, ON_EK, UZUN_SINIR } from './baglanti.js';
import { OLCU_DUVARLARI, OLCU_TURLERI, ALAN_ADI, ogeVarsayilan, taslakTemizle, olcuUyarilari, olcudenOda, duvarSvg, planSvg } from './yerindeolcu.js';
import { EKSIK_SINIR, EKSIK_FOTO_SINIR, eksikAcik, eksikYazi, takvimOlaylari, ayIzgarasi } from './istakip.js';
import { GIDER_TURLERI, montajCakismalari, garantiDurumu, SERVIS_SINIR, planKur, PLAN_SINIR, CALISMA_SINIR } from './istakip.js';
import { isSuresi, montajGunu } from './sure.js';
import { DURUMLAR, DURUM_ADI, TARIHLER, ODEME_TURLERI, isBilgisi, isOzeti, isPanosu, durumDegis, sonrakiDurum, bugunu } from './istakip.js';
import { AKSESUAR_GENEL, AKSESUAR_GRUPLARI, aksesuarAra, aksesuarKaydi, aksesuarListesi, aksesuarGrubu } from './aksesuarlar.js';
import { CIHAZ_ADI, CIHAZ_STIL, CIHAZ_RENK, OCAK_RENK, BATARYA_RENK, modulCihazlari, fotoGecerli } from './cihazlar.js';
import { CEKMECE_BOLME, cekmeceKasalari, RAY, RAY_OLCU, kitapMerOlcu, DIS_OLUR, DOSEME_RENK, lambriMi, lambriDerin, duvarYatakMi, duvarYatakDerin, duvarYatakOlcu, egikOlcu, EGIK_EN_AZ, donanimSecenekleri, yatakOlcusu, yatakOlcuVer, yatakSecenekleri } from './moduller.js';
import { tl } from './maliyet.js';
import { URETIM_SECENEK, uretimAyari } from './uretim.js';
import { TEZGAH_TEMEL, TEZGAH_MARKALARI, TEZGAH_GRUPLARI, TEZGAH_YUZEYLERI, tezgahListesi, tezgahBilgisi, tezgahSecimi, tezgahAdi } from './tezgahkatalog.js';
import { kapakResmi, aksesuarResmi } from './katalogresim.js';
import { kulpResmi } from './kulpresim.js';
import { AKSESUAR_RENK } from './aksesuarmodel.js';
import { BICIMLER, sahneler, videoHareketleri, kaydet as videoKaydet } from './video.js';
import { aksListesi, aksAdi, aksSecenek, aksSira, aksOlcu, aksDiz, aksHareketi, modulAksesuarlari, donKarsiligi } from './dolapaksesuar.js';
import { montajSayfa } from './montaj.js';
import { denemeSayfa, denemeKur } from './deneme.js';
import { tahtaSvg, tahtaPanel, teknikOnizleme, tahtaSayfa, bol, sil as bolmeSil, birlestir, boyVer, ozellikVer, sinirSurukle, ozeleCevir, cevrilirMi, ozelMi, TAHTA_SINIF, TEK_ON_MODUL, kulpTekTasi } from './tasarim.js';
import { kulpMenu, kulpPayHtml, kulpCizimi, kulpOnleri, kulpSecili as kyBul, kulpKapsamlari, gecerliKapsam, kulpYeriYaz, sinifaYaz, yeniYer, cizimdenKonum, kulpCoklu, kulpTurMenu, kulpTurYaz, kulpTuru, golaHazirla, kulpHepsineYaz } from './kulpmenu.js';
import { GOLA_RENKLERI, GOLA_HAZIR, GOLA_SURUM, golaAyari, golaRengi, kulpSecimAdi } from './kulpsuz.js';
import { konumdanYer } from './kulpyer.js';
import { islemeSayfa, cncPaketi } from './islemefoy.js';
import { makinePaketi, makineProgramlari, takimAyarla, takimlar } from './makinekodu.js';
import { takimSayfa } from './takimsayfa.js';
import { TAKIM_ADI, takimAyari, sayacAyari, matkapSorunu, programKullanimi, kullanimEkle, takimYenilendi, bakimYapildi, takimUyarilari, ORNEK_BAKIM } from './takim.js';
import { programDurumu, programSayfa, kabulSayfa, benzetimKur } from './programsayfa.js';
import { programOku } from './programoku.js';
import { kabulLevhasi } from './kabullevha.js';
import { kapakAtolyeSayfa, kapakListeSayfa, ornekProgram } from './kapakatolye.js';
import { HAZIR_KAPAK, ozelTamamla, yeniKod } from './ozelkapak.js';
import { listeOku, kapakListesi } from './kapaklistesi.js';
import { panoVerisi, panoSayfa } from './pano.js';
import { gunlukIsle } from './istakip.js';
import { cumleCoz, cumledenKur, cumleOzeti } from './cumle.js';
import { ayirmaSayfa, receteSayfa } from './ayirma.js';
import { camListesiCsv, modulKodListesiCsv, modulKodu } from './camliste.js';
import { islemeKurali, islemeTemeli, islemeVarsayilanKoy } from './isleme.js';
// bu cihazın işleme ölçüleri (yeni projelerin başlangıç ölçüsü)
try { islemeVarsayilanKoy(JSON.parse(localStorage.getItem('kurgu.isleme.v1') || '{}')); } catch { /* depolama kapalı ya da bozuk kayıt: uygulamanın ölçüleri */ }
import { DEKOR_GRUPLARI, dekorAyari } from './dekor.js';
import { RENK_GRUPLARI, renkAra, renkAdi } from './renkler.js';
import { MALZEME_BOLUMLERI, malzemeAra, malzemeMarkalari, malzemeRenkten, malzemeOnizleme, malzemeKartResmi, malzemeYazisi, dekorMarkasi } from './malzemeler.js';
import { resimAlani, desenleriDoldur } from './desen-ciz.js';
import { KAPAK_GRUPLARI, KAPAK_STILLERI, kapakOnizleme, camOnizleme, camOpak, kapakStili, camAyari, camTuru, alRengi, CAM_TURLERI, CAM_YUZEYLERI, AL_RENKLERI } from './kapaklar.js';
import { kilavuzKur, kilavuzAc, kilavuzKapat, kilavuzAcik, KONU } from './kilavuz.js';
import { masaustuKur, masaustuCiz, masaustuYenile, genisMi, katalogAc, katalogKapat, yandaki, panoDegis, hayaletCiz, hizaCiz, alanSec, buyut, odakAyarla, alanGeri, alanSifirla, cekmeceAc } from './masaustu.js';
import { esitKur, esitle, esitPlanla, esitSilindi, esitAyarDegisti, esitDurum, sonrakiTarih } from './esit.js';

const ANAHTAR = 'kurgu.proje.v1';
const $ = s => document.querySelector(s);

// Müşteriye gönderilen 3B bağlantıyla açıldı: çizim adresten gelir, bu cihazda hiçbir şey kaydedilmez ve eşitlenmez
const USTA = location.hash.startsWith(USTA_EK); // montajcı linkten açtı (montajlink.js)
const MISAFIR = USTA || location.hash.startsWith(ON_EK);
let P = MISAFIR ? bosProje() : yukle() || ornekProje();
let secili = null;            // birincil seçim (özellik paneli bunu gösterir)
let secililer = new Set();    // Shift ile çoklu seçim; guncelle() içinde secili ile tutarlı hale getirilir
let yapiSecili = null;        // modül olmayan seçili öğe: duvar, tavan, zemin, tezgah… (gorunurluk.js anahtarı); modül seçiliyken boştur
// Göz düğmesiyle gizlenen öğeler, oda başına bir küme. Yalnızca ekrandaki çizimi etkiler: projeye yazılmaz, sayfa yenilenince her şey görünür
const gizliOdalar = new Map();
let gizliOda = '', gizliDurdur = false; // gizliDurdur: teklif kapağı alınırken her şey görünür
const odaAnahtari = () => { const l = odaListesi(P); return P.id + '|' + l[P.aktifOda].id; };
const gizliler = () => { const a = odaAnahtari(); return gizliOdalar.get(a) || gizliOdalar.set(a, new Set()).get(a); };
let hedefDuvar = 'arka';
let bekleyen = null;   // katalogdan seçilmiş, çizimde tıklanacak yeri bekleyen modül: { anahtar, ad, sablon(), otomatik() }
let oneriDurum = null; // son yerleştirmenin ölçü önerileri: { id, ad, secenekler, aktif, durum, imza }
let tasimaHedef = null; // sürüklenen tek modülün son istenen yeri: { id, x } (bırakınca öneri üretmek için)
let gorunum = { mod: 'gercek', kapakGizle: false, olculer: true, acilis: false };
const gecmis = [], ileri = [];

// ---- Proje ------------------------------------------------------------------------

function bosProje() {
  return {
    surum: 1, id: yeniKimlik(), ad: 'Yeni mutfak',
    oda: { w: 4000, d: 3000, h: 2700 },
    renk: { govde: '#eceae4', kapak: '#3b3f42', ustKapak: '#eceae4', tezgah: '#d9d5cc', baza: '#3b3f42', duvar: '#f4f1ea', zemin: '#c9a77c', arasi: '#e4e8e2' },
    desen: { kapak: 'duz', ustKapak: 'duz', tezgah: 'mermer', zemin: 'parke' },
    ayar: { adaTasma: 250, kulp: 'cubuk', arasi: 1, olcu: OLCU_SURUM, gola: { olcu: GOLA_SURUM }, ...(kayitliStandart() ? { std: kayitliStandart() } : {}) },
    moduller: [],
  };
}

function ornekProje() {
  const p = bosProje();
  projeAyarla(p.ayar); // dolaplar yeni projenin standardındaki ölçülerle gelsin
  p.ad = 'Örnek mutfak — L + ada';
  p.oda = { w: 5000, d: 4000, h: 2800 };
  const e = (tip, duvar, x, ek = {}) => p.moduller.push({ ...yeniModul(tip), duvar, x, ...ek });
  e('alt_lkose', 'arka', 0, { w: 1050 });
  e('alt_cekmece', 'arka', 1050);
  e('alt_ocak', 'arka', 1650);
  e('alt_kapak', 'arka', 2550);
  e('alt_kapak', 'arka', 3150, { w: 550, mentese: 'sag' });
  e('boy_firin', 'arka', 3700);
  e('buzdolabi', 'arka', 4300);
  e('ust_buzustu', 'arka', 4300);
  e('ust_lkose', 'arka', 0, { w: 600 });
  e('ust_kapak', 'arka', 600, { mentese: 'sag' });
  e('ust_kapak', 'arka', 1200, { w: 450 });
  e('davlumbaz', 'arka', 1650);
  e('ust_cam', 'arka', 2550);
  e('ust_kapak', 'arka', 3350, { w: 350, mentese: 'sag' });
  e('alt_bulasik', 'sol', 900);
  e('alt_evye', 'sol', 1500);
  e('alt_cekmece', 'sol', 2300);
  e('alt_kavis', 'sol', 2900, { korYon: 'sol' });
  e('ust_acik', 'sol', 2300);
  e('pencere', 'sol', 1000);
  e('kapi', 'sag', 2900);
  for (const x of [1700, 2310, 2920]) e('tabure', 'ada', x, { z: 2400 });
  e('sarkit', 'ada', 2350, { z: 1880, y: p.oda.h - 700 });
  e('alt_kapak', 'ada', 1500, { z: 1750, rot: 2, w: 800, kapak: 2 });
  e('alt_cekmece', 'ada', 2300, { z: 1750, rot: 2 });
  e('alt_kapak', 'ada', 2900, { z: 1750, rot: 2 });
  return p;
}

function yukle() {
  try {
    const p = JSON.parse(localStorage.getItem(ANAHTAR));
    if (!(p && p.surum === 1 && Array.isArray(p.moduller))) return null;
    if (!p.id) p.id = yeniKimlik();
    return p;
  } catch { return null; }
}

// Proje kitaplığı: tarayıcıda saklanan tüm projeler. Açık proje her değişiklikte kitaplıkta da güncellenir.
const KITAPLIK = 'kurgu.kitaplik.v1';
function kitaplikOku() {
  try { const k = JSON.parse(localStorage.getItem(KITAPLIK)); return Array.isArray(k) ? k : []; } catch { return []; }
}
function kitaplikYaz(k) {
  try { localStorage.setItem(KITAPLIK, JSON.stringify(k)); return true; } catch { return false; }
}
function simdiKaydet() {
  clearTimeout(kayitZamani); kayitZamani = null;
  if (MISAFIR) return;
  if (ilkBekle) return; // yeni cihaz: ortak depoda proje var mı diye bakılana kadar örnek proje kaydedilmez
  const yeni = JSON.stringify(P);
  try { localStorage.setItem(ANAHTAR, yeni); } catch { /* depolama kapalı olabilir */ }
  const k = kitaplikOku(), i = k.findIndex(e => e.id === P.id);
  // İçerik değişmediyse tarih de değişmez: yalnızca seçim ya da görünüm değişince proje "değişmiş" sayılıp başka cihazlara gönderilmesin
  if (i >= 0 && JSON.stringify(k[i].proje) === yeni) return;
  const kayit = { id: P.id, ad: P.ad, tarih: sonrakiTarih(k[i]?.es), proje: P, ...(i >= 0 && k[i].es ? { es: k[i].es } : {}) };
  if (i >= 0) k[i] = kayit; else k.unshift(kayit);
  if (!kitaplikYaz(k) && !depoUyari) { depoUyari = true; bildir('Tarayıcının deposu doldu: son değişiklik bu cihaza kaydedilemedi. Bir yedek alın, sonra eski projelerden ya da fotoğraflardan silin.', 12000); }
  esitPlanla();
}
let depoUyari = false;
// Tarayıcı deposunda yer var mı: fotoğraf hem açık projede hem proje listesinde durduğu için iki kez sayılır (sınır yaklaşık 5 milyon karakter)
const depoYeri = ek => { try { let n = 0; for (let i = 0; i < localStorage.length; i++) { const a = localStorage.key(i); n += a.length + localStorage.getItem(a).length; } return n + 2 * ek < 4900000; } catch { return false; } };
const DEPO_DOLU = 'Tarayıcının deposunda yer kalmadı: fotoğraf eklenmedi. Eski projeleri ya da fotoğrafları silin.';
let kayitZamani = null;
let ilkBekle = false;
try { ilkBekle = !localStorage.getItem(ANAHTAR) && !kitaplikOku().length; } catch { /* depolama kapalı olabilir */ }
const kopyaAl = o => JSON.parse(JSON.stringify(o));

// Ortak projeler: eşitleme bir şey değiştirdiğinde ekran ona uyar
function esitSonra(s) {
  const k = kitaplikOku();
  if (ilkBekle) { // yeni cihazın ilk açılışı: ortak depoda proje varsa örnek yerine en son çalışılan açılır
    ilkBekle = false;
    if (k.length && !gecmis.length) { P = kopyaAl(k.sort((a, b) => b.tarih - a.tarih)[0].proje); secili = null; guncelle(); sahne.kamera('3b'); }
    else kaydet();
  } else if (s.silinen?.has(P.id)) {
    P = k.length ? kopyaAl(k.sort((a, b) => b.tarih - a.tarih)[0].proje) : bosProje();
    gecmis.length = 0; ileri.length = 0; secili = null;
    guncelle(); sahne.kamera('3b');
    bildir('Açık proje başka bir cihazda silindi.');
  } else if (s.degisen?.has(P.id)) {
    const e = k.find(x => x.id === P.id);
    if (e) {
      const oda = P.aktifOda;
      P = kopyaAl(e.proje);
      gecmis.length = 0; ileri.length = 0;
      odaDegistiyse(oda);
      bildir('Proje başka bir cihazda güncellendi.');
    }
  }
  if (s.cakisma?.length) bildir(`“${s.cakisma[0]}” iki cihazda ayrı ayrı değiştirilmiş. İki sürüm de Projeler listesinde duruyor.`, 9000);
  if (s.ayar?.has('modullerim')) katalogCiz();
  if ($('#projeler').open) projelerCiz();
}
const alert = yazi => window.alert(birimMetin(yazi)); // uyarılardaki ölçüler de seçili birimde
// Ölçü birimi (mm ya da cm) bu cihazda saklanır; proje hep mm ile yazılır
try { birimAyarla(localStorage.getItem('kurgu.birim.v1')); } catch { /* depolama kapalı olabilir */ }
function birimDegis(b) {
  if (b === birim()) return;
  birimAyarla(b);
  try { localStorage.setItem('kurgu.birim.v1', b); } catch { /* depolama kapalı olabilir */ }
  oneriKapat();
  $('#oda').dataset.yenile = '1'; $('#ozellik').dataset.id = '';
  katalogCiz(); guncelle();
  bildir(b === 'cm' ? 'Ölçüler artık santimetre. Kesim listesi, etiket ve CNC dosyaları milimetre kalır.' : 'Ölçüler milimetre.', 6000);
}
let bildirimZamani = null;
function bildir(metin, ms = 4500) {
  let b = $('#bildirim');
  if (!b) { b = document.createElement('div'); b.id = 'bildirim'; b.setAttribute('role', 'status'); b.onclick = () => { b.hidden = true; }; document.body.append(b); }
  b.textContent = birimMetin(metin); b.hidden = false;
  clearTimeout(bildirimZamani); bildirimZamani = setTimeout(() => { b.hidden = true; }, ms);
}
function kaydet() { // sürükleme sırasında her harekette yazmamak için geciktirilir
  if (!kayitZamani) kayitZamani = setTimeout(simdiKaydet, 400);
}
window.addEventListener('pagehide', () => { if (kayitZamani) simdiKaydet(); });

function projeAc(id) {
  const e = kitaplikOku().find(x => x.id === id);
  if (!e) return;
  if (kayitZamani) simdiKaydet();
  P = JSON.parse(JSON.stringify(e.proje));
  gecmis.length = 0; ileri.length = 0; secili = null;
  guncelle(); sahne.kamera('3b');
}
function projeKopyala(id) {
  const k = kitaplikOku(), e = k.find(x => x.id === id);
  if (!e) return;
  const p = JSON.parse(JSON.stringify(e.proje));
  p.id = yeniKimlik(); p.ad = e.ad + ' (kopya)';
  k.unshift({ id: p.id, ad: p.ad, tarih: Date.now(), proje: p });
  kitaplikYaz(k);
  esitPlanla(200);
}
function projeSil(id) {
  if (kayitZamani) simdiKaydet();
  const k = kitaplikOku().filter(x => x.id !== id);
  kitaplikYaz(k);
  esitSilindi(id); // ortak depodan ve öteki cihazlardan da kalkar
  if (id === P.id) { // açık proje silindiyse başka birine geç
    P = k.length ? JSON.parse(JSON.stringify(k[0].proje)) : bosProje();
    gecmis.length = 0; ileri.length = 0; secili = null;
    guncelle(); sahne.kamera('3b');
  }
}
const ESIT_METIN = {
  bagli: 'Projeler ortak: ARTAPP’in çalıştığı bilgisayarda saklanır ve aynı ağdaki bütün cihazlarda aynı liste görünür. Her değişiklik kendiliğinden kaydedilir.',
  yok: 'Ortak depoya şu an ulaşılamıyor. Değişiklikler bu cihazda saklanıyor; bağlantı gelince kendiliğinden eşitlenecek.',
  bilinmiyor: 'Projeler her değişiklikte kendiliğinden kaydedilir.',
  cihaz: 'Projeler yalnızca bu cihazda, bu tarayıcıda saklanır; her değişiklik kendiliğinden kaydedilir. Başka cihaza taşımak ya da yedeklemek için “⋯ › Paylaş” ya da “Dosyaya kaydet”, öbür cihazda “Dosyadan aç” kullanın.',
};
function projelerCiz() {
  if (kayitZamani) simdiKaydet();
  $('#esitDurum').textContent = ESIT_METIN[esitDurum()] + (globalThis.ARTAPP_SURUM ? ` Yayın sürümü: ${globalThis.ARTAPP_SURUM}.` : '');
  $('#esitDurum').dataset.durum = esitDurum();
  const k = kitaplikOku().filter(e => e?.proje?.oda && Array.isArray(e.proje.moduller)).sort((a, b) => b.tarih - a.tarih); // bozuk kayıt listeyi çökertmesin
  const bugun = bugunu(), ozetler = new Map(k.map(e => [e.id, isOzeti(e.proje, teklifToplami(e), bugun)]));
  const pano = isPanosu(k.map(e => ({ id: e.id, ad: e.ad, ozet: ozetler.get(e.id) })));
  const suz = isSuzgec, gorunen = k.filter(e => { const d = ozetler.get(e.id).durum; return suz === 'hepsi' || (suz === 'acik' ? !['teslim', 'iptal'].includes(d) : d === suz); });
  $('#isPano').innerHTML = k.length ? `<div class="isSuz" role="group" aria-label="İşleri süz">${[['hepsi', 'Tümü', k.length], ['acik', 'Açık işler', k.length - pano.sayi.teslim - pano.sayi.iptal], ...DURUMLAR.map(([d, a]) => [d, a, pano.sayi[d]]).filter(x => x[2])]
    .map(([d, a, n]) => `<button type="button" data-suz="${d}" class="${suz === d ? 'secili' : ''}" aria-pressed="${suz === d}">${a} <span>${n}</span></button>`).join('')}<button type="button" class="isTakvimDug" data-takvim="1">Takvim</button><button type="button" class="isTakvimDug" data-gelir="1">Gelir raporu</button></div>`
    + (pano.alacak > 0 ? `<p class="isAlacak">Onaylanan işlerde alınacak para: <b>${tl(pano.alacak)}</b></p>` : '')
    + (pano.dikkat.length ? `<ul class="isDikkat">${pano.dikkat.slice(0, 6).map(u => `<li class="u-${u.tur}"><button type="button" data-p="is" data-id="${u.id}">${kacis(u.ad)}</button> ${kacis(u.yazi)}</li>`).join('')}</ul>` : '') : '';
  $('#projeListe').innerHTML = gorunen.map(e => {
    const n = e.proje.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)).length;
    const ad = String(e.ad).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    const o = ozetler.get(e.id), musteri = e.proje.bilgi?.musteri ? kacis(e.proje.bilgi.musteri) + ' · ' : '';
    const para = o.anlasilan > 0 && !['teklif', 'verildi', 'iptal'].includes(o.durum) ? (o.kalan > 0.009 ? ` · kalan ${tl(o.kalan)}` : ' · ödendi') : o.anlasilan > 0 ? ` · ${tl(o.anlasilan)}` : '';
    return `<li class="${e.id === P.id ? 'acik' : ''}"><div><b>${ad}</b>
      <small>${musteri}${n} modül · ${e.proje.oda.w} × ${e.proje.oda.d} mm · ${new Date(e.tarih).toLocaleString('tr-TR', { dateStyle: 'short', timeStyle: 'short' })}${e.id === P.id ? ' · açık' : ''}</small>
      <small class="isSatir"><span class="isDurum d-${o.durum}">${o.durumAdi}</span>${para}${o.uyarilar.length ? ` · <em>${kacis(o.uyarilar[0].yazi)}</em>` : ''}</small></div>
      <button data-p="is" data-id="${e.id}" title="Durum, tarihler ve ödemeler">İş</button>
      <button data-p="ac" data-id="${e.id}"${e.id === P.id ? ' disabled' : ''}>Aç</button>
      <button data-p="kopya" data-id="${e.id}">Kopyala</button>
      <button data-p="sil" data-id="${e.id}" class="tehlike">Sil</button></li>`;
  }).join('') || (k.length ? '<li><small>Bu durumda iş yok.</small></li>' : '<li><small>Kayıtlı proje yok.</small></li>');
}

// ---- Müşteriye 3B bağlantı ----
let baglantiMetni = '';
function baglantiVerisi() {
  const v = paylasimVerisi(P, firmaOku());
  if ($('#bgCevap').checked) v.onay = { ref: P.id, oz: cizimOzu(v.proje), ...(telefonNo($('#bgTel').value) ? { tel: telefonNo($('#bgTel').value) } : {}) };
  return v;
}
async function baglantiAc() {
  const d = $('#baglantiPen');
  $('#bgAdres').value = 'Hazırlanıyor…';
  $('#bgTel').value = firmaOku().cevapTel ?? iletisimTel(firmaOku().iletisim);
  if (!d.open) d.showModal();
  try {
    baglantiMetni = baglantiBasi(location) + ON_EK + await kodla(baglantiVerisi());
  } catch { baglantiMetni = ''; }
  $('#bgAdres').value = baglantiMetni || 'Bağlantı hazırlanamadı.';
  const uzun = baglantiMetni.length > UZUN_SINIR, oda = odaListesi(P).length > 1;
  $('#bgBilgi').textContent = baglantiMetni ? `Bağlantı ${baglantiMetni.length.toLocaleString('tr-TR')} harf.${uzun ? ' Çok uzun: bazı mesaj uygulamaları kesebilir. Kopyalayıp e-postayla göndermeyi deneyin.' : ''}${oda ? ` Yalnızca açık oda (“${odaListesi(P)[P.aktifOda].ad}”) gönderilir.` : ''}` : '';
  $('#bgBilgi').classList.toggle('uyariYazi', uzun);
  $('#bgOnizle').href = baglantiMetni || '#';
  $('#bgPaylas').hidden = !navigator.share;
  $('#bgWhatsapp').href = 'https://wa.me/?text=' + encodeURIComponent('Mutfağınızın 3B görünümü: ' + baglantiMetni);
  $('#bgWhatsapp').hidden = uzun || !baglantiMetni;
}
async function misafirAc() {
  const v = await coz(location.hash);
  if (!v) { document.body.classList.add('misafir'); alert('Bu bağlantı bozuk ya da eksik kopyalanmış. Bağlantıyı gönderenden yeniden isteyin.'); return; }
  P = v.proje; P.id = yeniKimlik();
  if (v.onay && typeof v.onay === 'object') cv = { ref: String(v.onay.ref || ''), oz: String(v.onay.oz || ''), tel: telefonNo(v.onay.tel), once: secimler(P), istek: new Map(), secim: false, ad: '', not: '' };
  projeAyarla(P.ayar);
  gecmis.length = 0; ileri.length = 0; secili = null; $('#oda').dataset.yenile = '1';
  document.body.classList.add('misafir');
  const f = v.firma || {};
  $('#misafirFirma').textContent = f.ad || 'Mutfak tasarımı';
  $('#misafirIletisim').textContent = f.iletisim || '';
  document.title = (f.ad ? f.ad + ' — ' : '') + '3B görünüm';
  guncelle(); sahne.kamera('3b');
  vitrinAyarla(true); cvCubuk();
  bildir('Parmağınızla çevirip yakınlaştırabilirsiniz. Renk ve kapak seçeneklerini sol bölümden deneyin.', 7000);
}

// ---- Montajcıya link (montajlink.js) ----
let usta = null, ulMetin = ''; // usta: linki açan montajcı { ref, tel, ad, bitti }
const ustaAnahtar = () => 'kurgu.usta.' + usta.ref;
function ustaYaz() { try { localStorage.setItem(ustaAnahtar(), JSON.stringify({ montaj: isBilgisi(P).montaj, ad: usta.ad, bitti: usta.bitti })); } catch { /* depolama kapalı olabilir */ } }
async function ustaAc() {
  document.body.classList.add('misafir', 'usta');
  const v = await coz(location.hash.slice(USTA_EK.length));
  if (!v?.usta?.ref) { alert('Bu link bozuk ya da eksik kopyalanmış. Linki gönderenden yeniden isteyin.'); return; }
  P = v.proje; P.id = String(v.usta.ref).slice(0, 40); usta = { ref: P.id, tel: telefonNo(v.usta.tel), ad: '', bitti: false };
  try { const s = JSON.parse(localStorage.getItem(ustaAnahtar())); if (s) { P.is = { ...P.is, montaj: montajKat(isBilgisi({ is: { montaj: s.montaj } }).montaj, { ...isBilgisi(P).montaj, modul: Object.keys(isBilgisi(P).montaj.modul), kontrol: Object.keys(isBilgisi(P).montaj.kontrol), not: '' }) }; usta.ad = String(s.ad || '').slice(0, 60); usta.bitti = s.bitti === true; } } catch { /* ilk açılış */ }
  projeAyarla(P.ayar);
  gecmis.length = 0; ileri.length = 0; secili = null; $('#oda').dataset.yenile = '1';
  const f = v.firma || {};
  $('#misafirFirma').textContent = f.ad || 'Montaj';
  $('#misafirIletisim').textContent = P.ad || '';
  document.title = 'Montaj' + (P.ad ? ' — ' + P.ad : '');
  guncelle(); sahne.kamera('3b'); vitrinAyarla(true); $('#ustaKart').hidden = false;
  kagitAc('montajkart');
}
const ustaMetni = () => { usta.ad = $('#teknikIcerik [data-mk-usta="ad"]').value.trim(); ustaYaz(); return montajMetni(isBilgisi(P).montaj, { ref: usta.ref, ad: usta.ad, gun: bugunu(), bitti: usta.bitti, is: P.ad, toplam: montajIlerleme(P).modul }); };
async function ustaLinkCiz() {
  const o = { musteri: $('#ulMusteri').checked, not: $('#ulNot').checked, tel: telefonNo($('#ulTel').value) };
  $('#ulAdres').value = 'Hazırlanıyor…';
  try { ulMetin = baglantiBasi(location) + USTA_EK + await kodla(montajPaketi(P, firmaOku(), o)); } catch { ulMetin = ''; }
  $('#ulAdres').value = ulMetin || 'Link hazırlanamadı.';
  const uzun = ulMetin.length > UZUN_SINIR, n = montajModulleri(P).flatMap(g => g.liste).length; projeAyarla(P.ayar);
  $('#ulBilgi').textContent = `${n} dolap, ${odaListesi(P).length} oda. Link ${ulMetin.length.toLocaleString('tr-TR')} harf.${uzun ? ' Çok uzun: bazı mesaj uygulamaları kesebilir. Kopyalayıp e-postayla göndermeyi deneyin.' : ''}`;
  $('#ulBilgi').classList.toggle('uyariYazi', uzun);
  $('#ulOnizle').href = ulMetin || '#'; $('#ulPaylas').hidden = !navigator.share; $('#ulWhatsapp').hidden = uzun || !ulMetin;
  const is = isBilgisi(P);
  $('#ulWhatsapp').href = 'https://wa.me/?text=' + encodeURIComponent(`Montaj${o.musteri && P.ad ? ': ' + P.ad : ''}${is.tarih.montaj ? ` (${tarihYazi(is.tarih.montaj)})` : ''}\n${ulMetin}`);
}
function ustaLinkAc() {
  if (!montajModulleri(P).length) { projeAyarla(P.ayar); bildir('Bu projede montajı yapılacak dolap yok.'); return; }
  $('#ulTel').value = firmaOku().cevapTel ?? iletisimTel(firmaOku().iletisim);
  $('#ulNot').closest('label').hidden = !isBilgisi(P).not; $('#ulNot').checked = false;
  if (!$('#ustaPen').open) $('#ustaPen').showModal();
  ustaLinkCiz();
}
// Atölyede: montajcının mesajı işe yazılır. Dönen: uyarı metni ('' ise yazıldı)
function montajOku(metin) {
  const c = montajCoz(metin); if (!c) return null;
  if (c.ref !== P.id) { const e = kitaplikOku().find(x => x.id === c.ref); return e ? `Bu bilgi “${kacis(e.ad)}” işine ait. <button type="button" class="mini" data-cv="isAc" data-id="${kacis(e.id)}">O işi aç</button>` : 'Bu bilgi, bu cihazda bulunmayan bir işe ait.'; }
  isYaz(P.id, is => { const y = { ...is, montaj: montajKat(is.montaj, c) }; return ['onay', 'uretim'].includes(y.durum) && (c.modul.length || c.bitti) ? durumDegis(y, 'montaj') : y; });
  return '';
}

// ---- Müşterinin cevabı (onay.js): müşterinin ekranında onay ve istek, atölyede cevabı okuma ----
let cv = null; // bağlantıyı açan müşterinin cevabı
const cvAlt = (...l) => { $('#cvAlt').innerHTML = l.map(([is, ad, ana]) => `<button type="button" data-cv="${is}"${ana ? ' class="ana"' : ''}>${ad}</button>`).join(''); };
const cvAc = (baslik, icerik, ...dugme) => { $('#cvBaslik').textContent = baslik; $('#cvIcerik').innerHTML = icerik; cvAlt(...dugme); if (!$('#cevapPen').open) $('#cevapPen').showModal(); };
const cvNo = id => modulNumaralari(P).no[id] || 0;
const cvAd = id => { const m = P.moduller.find(x => x.id === id); return m ? TANIM[m.tip].ad : ''; };
function cvCubuk() {
  const k = $('#cevapCubuk'); k.hidden = !cv; if (!cv) return;
  k.innerHTML = cv.secim ? `<span>${cv.istek.size ? `${cv.istek.size} istek yazıldı. Başka dolaba dokunabilirsiniz.` : 'Değişmesini istediğiniz dolaba dokunun.'}</span><button type="button" data-cv="vazgec">Vazgeç</button><button type="button" class="ana" data-cv="gonder">Devam</button>`
    : '<button type="button" class="ana" data-cv="onayla">Beğendim, onaylıyorum</button><button type="button" data-cv="istek">Değişiklik isterim</button>';
  sahne.isaretAl(cv.secim ? cvDolap : null);
}
let cvId = '';
function cvDolap(id) {
  if (!cvNo(id)) return; cvId = id; // kapı, pencere, priz gibi numarasız öğeler işaretlenmez
  cvAc(`No ${cvNo(id)} · ${cvAd(id)}`, `<label class="alan genis"><span>Bu dolapta ne değişsin?</span><textarea id="cvYazi" rows="4" maxlength="400" placeholder="ör. Çekmeceli olsun">${kacis(cv.istek.get(id) || '')}</textarea></label>`, ...(cv.istek.has(id) ? [['istekSil', 'İsteği sil']] : []), ['kapat', 'Vazgeç'], ['istekYaz', 'Kaydet', 1]);
}
const cvVeri = () => ({ tur: cv.secim ? 'istek' : 'onay', ref: cv.ref, oz: cv.oz, ad: cv.ad, not: cv.not, tarih: bugunu(), istek: cv.secim ? [...cv.istek].map(([id, yazi]) => ({ id, no: cvNo(id), ad: cvAd(id), yazi })) : [], renk: secimFarki(cv.once, P) });
function cvGonder() {
  const f = secimFarki(cv.once, P);
  cvAc(cv.secim ? 'Değişiklik isteğiniz' : 'Tasarımı onaylıyorsunuz', `<label class="alan genis"><span>Adınız</span><input id="cvAdi" maxlength="60" autocomplete="name" value="${kacis(cv.ad)}"></label>
    ${cv.secim && cv.istek.size ? `<ul class="duzListe">${[...cv.istek].map(([id, y]) => `<li><b>No ${cvNo(id)} · ${kacis(cvAd(id))}</b> ${kacis(y)}</li>`).join('')}</ul>` : ''}
    ${f.length ? `<p>Seçtiğiniz renk ve modeller: ${f.map(x => kacis(secimYazisi(x))).join(' · ')}</p>` : ''}
    <label class="alan genis"><span>${cv.secim ? 'Genel isteğiniz (varsa)' : 'Notunuz (varsa)'}</span><textarea id="cvNotu" rows="3" maxlength="1000">${kacis(cv.not)}</textarea></label>
    <p class="ipucu kisa">“WhatsApp ile gönder” deyince mesaj hazır açılır; göndermek için WhatsApp’ta gönder düğmesine basın. Mesajın altındaki kodu silmeyin.</p>`, ['kapat', 'Geri'], ['kopya', 'Metni kopyala'], ['yolla', 'WhatsApp ile gönder', 1]);
}
function cvMetin() {
  cv.ad = $('#cvAdi').value.trim(); cv.not = $('#cvNotu').value.trim();
  const v = cvVeri();
  if (v.tur === 'istek' && !v.istek.length && !v.not && !v.renk.length) { bildir('Bir dolap işaretleyin ya da isteğinizi yazın.'); return ''; }
  return cevapMetni(v);
}
// Atölyede: yapıştırılan cevap işe yazılır
let cvUyari = '';
function cevapCiz() {
  const l = isBilgisi(P).cevap, simdi = cizimOzu(paylasimVerisi(P, {}).proje), durum = isBilgisi(P).durum;
  cvAc('Gelen mesajı işle', `<label class="alan genis"><span>WhatsApp’tan gelen mesajın tamamını yapıştırın</span><textarea id="cvGelen" rows="3"></textarea></label><p><button type="button" data-cv="oku" class="ana">Cevabı işle</button></p>
    ${cvUyari ? `<p class="uyariYazi" role="status">${cvUyari}</p>` : ''}
    ${[...l].reverse().map((c, t) => { const i = l.length - 1 - t; return `<section class="cvKart"><b>${c.tur === 'onay' ? 'Onayladı' : 'Değişiklik istedi'}</b> ${kacis(c.ad)} <small>${tarihYazi(c.tarih)}</small>
      ${c.oz !== simdi ? '<p class="ipucu kisa">Çizim, bağlantıyı gönderdiğinizden beri değişti; bu cevap gönderdiğiniz çizim içindir.</p>' : ''}
      ${c.istek.map((x, j) => `<div class="cvIstek"><label class="onay duz"><input type="checkbox" data-cv-bitti="${i}|${j}"${x.bitti ? ' checked' : ''}> ${x.no ? `No ${x.no} ` : ''}${kacis(x.ad)}: <b>${kacis(x.yazi)}</b></label><button type="button" class="mini" data-cv="goster" data-id="${kacis(x.id)}">Göster</button></div>`).join('')}
      ${c.not ? `<p>${kacis(c.not)}</p>` : ''}${c.renk.length ? `<p>${c.renk.map(x => kacis(secimYazisi(x))).join(' · ')} <button type="button" class="mini" data-cv="renk" data-i="${i}">Çizime uygula</button></p>` : ''}
      ${c.tur === 'onay' && durum === 'teklif' ? '<p><button type="button" data-cv="durum">İşi “Onaylandı” yap</button></p>' : ''}</section>`; }).join('') || '<p class="ipucu kisa">Henüz cevap yok. Müşteriye “3B bağlantı” gönderin; müşteri bağlantıda onaylar ya da dolaba dokunup isteğini yazar, size WhatsApp mesajı gelir.</p>'}
    <p class="ipucu kisa">Bu onay müşterinin mesajıdır, imzalı sözleşme yerine geçmez. İmza için “Sözleşme” sayfasını kullanın.</p>`, ['kapat', 'Kapat']);
}
function cevapOku() {
  const c = cevapCoz($('#cvGelen').value), mo = c ? null : montajOku($('#cvGelen').value); cvUyari = '';
  if (mo === '') { $('#cevapPen').close(); kagitAc('montajkart'); bildir('Montajcının bilgisi montaj kartına işlendi.'); return; }
  if (mo) { const m = $('#cvGelen').value; cvUyari = mo; cevapCiz(); $('#cvGelen').value = m; return; }
  if (!c) cvUyari = 'Bu mesajda cevap kodu bulunamadı. Mesajın tamamını, en alttaki “ARTAPP-CEVAP” satırıyla birlikte kopyalayın.';
  else if (c.ref !== P.id) { const e = kitaplikOku().find(x => x.id === c.ref); cvUyari = e ? `Bu cevap “${kacis(e.ad)}” işine ait. <button type="button" class="mini" data-cv="isAc" data-id="${kacis(e.id)}">O işi aç</button>` : 'Bu cevap, bu cihazda bulunmayan bir işe ait.'; }
  else if (isBilgisi(P).cevap.some(x => cevapMetni({ ...x, istek: x.istek.map(({ bitti, ...y }) => y) }) === cevapMetni(c))) cvUyari = 'Bu cevap zaten işlenmiş.';
  else { isYaz(P.id, is => ({ ...is, cevap: [...is.cevap, c].slice(-20) })); bildir('Müşterinin cevabı işe yazıldı.'); }
  const m = $('#cvGelen').value; cevapCiz(); if (cvUyari) $('#cvGelen').value = m;
}
function cvTik(e) {
  const d = e.target.closest('[data-cv]'); if (!d) return;
  const is = d.dataset.cv;
  if (is === 'kapat') $('#cevapPen').close();
  else if (is === 'onayla') cvGonder();
  else if (is === 'istek') { cv.secim = true; cvCubuk(); }
  else if (is === 'vazgec') { cv.secim = false; cv.istek.clear(); cvCubuk(); guncelle(); }
  else if (is === 'gonder') cvGonder();
  else if (is === 'istekYaz' || is === 'istekSil') { const y = is === 'istekYaz' ? $('#cvYazi').value.trim() : ''; if (y) cv.istek.set(cvId, y); else cv.istek.delete(cvId); $('#cevapPen').close(); cvCubuk(); guncelle(); }
  else if (is === 'yolla') { const m = cvMetin(); if (m) window.open(`https://wa.me/${cv.tel}?text=${encodeURIComponent(m)}`, '_blank', 'noopener'); }
  else if (is === 'kopya') { const m = cvMetin(); if (m) navigator.clipboard?.writeText(m).then(() => bildir('Metin kopyalandı; mesaja yapıştırıp gönderin.'), () => bildir('Kopyalanamadı.')); }
  else if (is === 'oku') cevapOku();
  else if (is === 'isAc') { cvUyari = ''; const m = $('#cvGelen').value; projeAc(d.dataset.id); cevapCiz(); $('#cvGelen').value = m; }
  else if (is === 'durum') { durumYap(P.id, 'onay'); cevapCiz(); }
  else if (is === 'renk') { const c = isBilgisi(P).cevap[d.dataset.i]; degistir(() => { P = secimUygula(P, c.renk); }); bildir('Müşterinin seçtiği renk ve modeller çizime uygulandı. Geri al ile dönebilirsiniz.'); cevapCiz(); }
  else if (is === 'goster') {
    const id = d.dataset.id, oda = odaListesi(P).findIndex((o, i) => (i === P.aktifOda ? P.moduller : o.veri?.moduller || []).some(m => m.id === id));
    if (oda < 0) { bildir('Bu dolap çizimde artık yok.'); return; }
    if (oda !== P.aktifOda) degistir(() => { odaSec(P, oda); });
    secili = id; secililer = new Set([id]); $('#cevapPen').close(); guncelle();
  }
}

// ---- Yerinde ölçü: müşterinin evinde odayı duvar duvar girme ----
const YO_ANAHTAR = 'kurgu.yerinde.v1';
let yoTaslak = null, yoAdim = 0, yoBekleyen = [];
function yoOku() { try { return taslakTemizle(JSON.parse(localStorage.getItem(YO_ANAHTAR)) || {}); } catch { return taslakTemizle({}); } }
function yoYaz() { try { localStorage.setItem(YO_ANAHTAR, JSON.stringify({ ...yoTaslak, adim: yoAdim })); } catch { /* depolama kapalı olabilir */ } }
const yoSon = OLCU_DUVARLARI.length + 1; // son adım: özet
const yoKutu = (ad, etiket, mm, ek = '') => `<label class="alan"><span>${etiket}</span><input type="number" inputmode="decimal" min="0" step="any" data-yo="${ad}" value="${mm === null || mm === undefined ? '' : kutuDeger(mm)}" ${ek}><em>${birim()}</em></label>`;
function yoCizimYenile() {
  const c = $('#yoCizim'), u = $('#yoUyari');
  const duvar = OLCU_DUVARLARI[yoAdim - 1]?.[0];
  if (c) c.innerHTML = birimMetin(yoAdim === 0 || yoAdim === yoSon ? planSvg(yoTaslak) : duvarSvg(yoTaslak, duvar));
  if (u) {
    const l = olcuUyarilari(yoTaslak).filter(x => yoAdim === yoSon || (yoAdim === 0 ? x.duvar === 'oda' && x.tur !== 'eksik' : x.duvar === duvar));
    u.innerHTML = birimMetin(l.map(x => `<p class="isUyari u-${x.tur === 'hata' ? 'gecikti' : 'bekliyor'}">${kacis(x.yazi)}</p>`).join(''));
  }
}
function yoCiz() {
  const t = yoTaslak, adlar = ['Oda', ...OLCU_DUVARLARI.map(d => d[1].replace(' duvar', '')), 'Özet'];
  $('#yoAdimlar').innerHTML = adlar.map((a, i) => `<li class="${i === yoAdim ? 'simdi' : i < yoAdim ? 'gecti' : ''}"><button type="button" data-yo-git="${i}">${a}${i > 0 && i < yoSon && t.ogeler[OLCU_DUVARLARI[i - 1][0]].length ? ` <small>${t.ogeler[OLCU_DUVARLARI[i - 1][0]].length}</small>` : ''}</button></li>`).join('');
  let h = '';
  if (yoAdim === 0) {
    h = `<p class="ipucu kisa">Dolapların çoğunun geleceği duvarın karşısına geçin: o duvar <b>arka duvar</b>, solunuzdaki <b>sol</b>, sağınızdaki <b>sağ duvar</b>dır. Karşılıklı duvarları ikisini de ölçerseniz oda dikdörtgen mi, görürsünüz.</p>
      <div class="form ikili yoForm">${yoKutu('oda.arka', 'Arka duvar', t.oda.arka, 'required')}${yoKutu('oda.sol', 'Sol duvar', t.oda.sol)}${yoKutu('oda.sag', 'Sağ duvar', t.oda.sag, 'placeholder="isteğe bağlı"')}${yoKutu('oda.on', 'Ön duvar', t.oda.on, 'placeholder="isteğe bağlı"')}${yoKutu('oda.h', 'Tavan yüksekliği', t.oda.h)}</div>
      <h3 class="araBaslik">Müşteri</h3>
      <div class="form ikili yoForm"><label class="alan genis"><span>Ad soyad</span><input type="text" maxlength="80" data-yo="musteri" value="${kacis(t.musteri)}" placeholder="ör. Ayşe Yılmaz"></label><label class="alan genis"><span>Adres</span><input type="text" maxlength="120" data-yo="adres" value="${kacis(t.adres)}" placeholder="Montaj adresi"></label><label class="alan genis"><span>Telefon</span><input type="tel" maxlength="30" data-yo="tel" value="${kacis(t.tel)}"></label></div>`;
  } else if (yoAdim < yoSon) {
    const [duvar, ad, kose] = OLCU_DUVARLARI[yoAdim - 1];
    h = `<p class="ipucu kisa"><b>${ad}:</b> yatay ölçüleri <b>${kose}</b> alın. Pencere, kapı ve kolonda köşeden kenarına; su, gider, doğalgaz ve prizde köşeden <b>ortasına</b> ölçün. Duvarda bir şey yoksa “İleri”ye geçin.</p>
      <ul class="yoOgeler">${t.ogeler[duvar].map((g, i) => { const T = OLCU_TURLERI[g.tur];
        return `<li><div class="yoOgeBas"><b>${i + 1}. ${T.ad}</b><button type="button" class="mini tehlike" data-yo-sil="${i}">Sil</button></div><div class="form ikili yoForm">${T.alanlar.map(a => yoKutu(`oge.${i}.${a}`, a === 'x' ? (T.orta ? 'Köşeden ortasına' : 'Köşeden kenarına') : a === 'y' && T.yAd ? T.yAd : a === 'h' && T.hAd ? T.hAd : ALAN_ADI[a], g[a], a === 'x' ? 'required' : '')).join('')}</div></li>`; }).join('')}</ul>
      <div class="yoEkle"><span>Ekle:</span>${Object.entries(OLCU_TURLERI).map(([k, v]) => `<button type="button" data-yo-ekle="${k}">${v.ad}</button>`).join('')}</div>`;
  } else {
    const n = OLCU_DUVARLARI.reduce((s, [d]) => s + t.ogeler[d].length, 0);
    h = `<p class="ipucu kisa">Oda ve ${n} öğe ölçüldü. “Odayı oluştur” yeni bir proje açar; müşteri bilgisi ve iş takibine “Ölçü alındı” notu yazılır. Sonra dolap yerleşimini seçersiniz; dolaplar pencere, kapı ve tesisata göre dizilir.</p>
      <label class="onay duz"><input type="checkbox" data-yo-sec="dolap" checked> Ardından dolap yerleşimini seç</label>
      <label class="onay duz"><input type="checkbox" data-yo-sec="oda"> Açık projeye yeni oda olarak ekle (“${kacis(P.ad)}”)</label>
      <h3 class="araBaslik">Ölçü notu</h3><textarea data-yo="not" rows="3" maxlength="1000" placeholder="Duvar eğrilikleri, sıva, zemin kotu, müşterinin istekleri…">${kacis(t.not)}</textarea>
      <p><button type="button" class="baglanti" data-yo-temizle="1">Ölçüyü sil ve baştan başla</button></p>`;
  }
  const yoYer = OLCU_DUVARLARI[yoAdim - 1]?.[0] || 'genel', yoF = t.fotolar.filter(f => yoAdim === yoSon || f.yer === yoYer || (yoAdim === 0 && !OLCU_DUVARLARI.some(d => d[0] === f.yer)));
  const fh = `<div class="yoFoto"><h3 class="araBaslik">Fotoğraf</h3>${yoF.length ? `<div class="yoFotolar">${yoF.map(f => `<button type="button" data-yo-foto="${kacis(f.id)}" aria-label="Fotoğrafı aç ve üstüne yaz">${fotoSvg(f)}</button>`).join('')}</div>` : ''}${t.fotolar.length < FOTO_SINIR ? `<label class="dugme">Fotoğraf çek, üstüne yaz<input type="file" accept="image/*" capture="environment" data-yo-fotoek="${yoYer}" hidden></label>` : ''}</div>`;
  $('#yoIcerik').innerHTML = birimMetin(h) + '<div id="yoCizim"></div><div id="yoUyari"></div>' + fh;
  $('#yoGeri').disabled = yoAdim === 0;
  $('#yoIleri').textContent = yoAdim === yoSon ? 'Odayı oluştur' : yoAdim === yoSon - 1 ? 'Özete geç ›' : 'İleri ›';
  yoCizimYenile(); yoSesCiz();
}
// Ölçüyü sesle yazma (sesolcu.js): okunan ölçü önce listede bekler, onaylanınca yazılır
function yoSesCiz() {
  $('#yoBekleyen').innerHTML = birimMetin(yoBekleyen.map((o, i) => `<li><span>${kacis(bekleyenYazi(o))}</span><button type="button" data-yo-bekleyen="${i}" aria-label="Bu ölçüyü sil">✕</button></li>`).join(''));
  $('#yoSesOnay').hidden = !yoBekleyen.length; $('#yoSirada').textContent = siradakiYazi({ taslak: yoTaslak, adim: yoAdim, bekleyen: yoBekleyen });
}
function yoSesIsle(metinler) {
  let r = null, soz = metinler[0] || ''; for (const m of metinler) { const s = olcuCoz(m, { taslak: yoTaslak, adim: yoAdim, bekleyen: yoBekleyen }); if (s && (!r || (r.is === 'uyar' && s.is !== 'uyar'))) { r = s; soz = m; } }
  $('#yoSoz').textContent = soz ? `“${soz}”` : '';
  if (!r) { sesDurum(yoAdim === 0 ? 'Anlayamadım. Örneğin “sol duvar üç yüz kırk iki” deyin.' : 'Anlayamadım. Örneğin “pencere köşeden yüz yirmi genişlik doksan” deyin.', 'hata'); return; }
  yoBekleyen = r.bekleyen;
  if (r.is === 'yaz') { yoSesYaz(); return; }
  if (r.is === 'git') { yoAdim = r.adim; yoYaz(); yoCiz(); sesDurum(r.yazi + '.', 'tamam'); return; }
  sesDurum(r.is === 'bekle' ? r.yazi || 'Doğruysa “tamam”, değilse “yanlış” deyin.' : r.yazi, r.is === 'uyar' || (r.is === 'bekle' && r.yazi && r.yazi !== 'Not okundu') ? 'hata' : 'tamam'); yoSesCiz();
}
function yoSesYaz() { const n = yoBekleyen.length; bekleyenIsle(yoTaslak, yoBekleyen); yoBekleyen = []; yoYaz(); yoCiz(); sesDurum(`${n} kayıt yazıldı.`, 'tamam'); if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60); }
function yoSesAc() {
  sesKapat(); sesYer = 'yo'; $('#yoSesKutu').hidden = false; $('#yoSesAc').hidden = true; $('#yoSoz').textContent = '';
  sesDurum(SesTanima ? '' : 'Bu tarayıcı ses tanımayı desteklemiyor. Ölçüyü aynı sözlerle yazabilirsiniz; ses için Chrome, Edge ya da Safari kullanın.');
  yoSesCiz(); sesCiz(); if (SesTanima) sesBasla(); else $('#yoSesMetin').focus();
}
function yoSesKapat() { if (sesYer === 'yo') sesDur(); sesYer = 'komut'; $('#yoSesKutu').hidden = true; $('#yoSesAc').hidden = false; $('#yoSesIzin').hidden = true; }
function yoSesBagla() {
  $('#yoSesAc').onclick = yoSesAc; $('#yoSesBitir').onclick = () => { if (yoBekleyen.length && !confirm('Onaylanmamış ölçüler silinsin mi?')) return; yoBekleyen = []; yoSesKapat(); };
  $('#yoSesDinle').onclick = () => { if (sesAcik) sesDur(); else sesBasla(); }; $('#yoSesKabul').onclick = sesKabul;
  $('#yoSesTamam').onclick = yoSesYaz;
  $('#yoBekleyen').addEventListener('click', e => { const b = e.target.closest('[data-yo-bekleyen]'); if (b) { yoBekleyen.splice(Number(b.dataset.yoBekleyen), 1); yoSesCiz(); } });
  const yap = () => { const v = $('#yoSesMetin').value.trim(); if (v) { yoSesIsle([v]); $('#yoSesMetin').value = ''; } };
  $('#yoSesYap').onclick = yap; $('#yoSesMetin').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); yap(); } };
  $('#yerinde').addEventListener('close', yoSesKapat);
}
function yerindeAc() {
  yoTaslak = yoOku(); yoAdim = Math.min(yoTaslak.adim, yoSon); yoBekleyen = []; sesKapat(); yoSesKapat();
  if ($('#sihirbaz').open) $('#sihirbaz').close();
  yoCiz();
  $('#yerinde').showModal();
}
function yerindeOlustur() {
  if (yoBekleyen.length) { bildir('Önce sesle okunan ölçüleri onaylayın ya da silin.'); $('#yoSesTamam').focus(); return; }
  const t = yoTaslak, engel = olcuUyarilari(t).filter(x => x.duvar === 'oda' && x.tur !== 'kare');
  if (engel.length) { alert(engel.map(x => x.yazi).join('\n')); yoAdim = 0; yoCiz(); return; }
  const { oda, moduller } = olcudenOda(t), odaOlarak = $('#yoIcerik [data-yo-sec="oda"]')?.checked, dolap = $('#yoIcerik [data-yo-sec="dolap"]')?.checked;
  const gun = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
  const not = [`Ölçü alındı: ${gun}.`, t.tel ? 'Telefon: ' + t.tel : '', t.not].filter(Boolean).join('\n');
  degistir(() => {
    if (odaOlarak) { if (t.fotolar.length) P.fotolar = [...fotolarTemiz(P.fotolar), ...t.fotolar].slice(0, FOTO_SINIR); odaEkle(P, t.musteri ? t.musteri + ' (ölçü)' : 'Ölçülen oda', oda); P.moduller.push(...moduller); }
    else {
      const yeni = bosProje();
      projeAyarla(yeni.ayar);
      yeni.oda = oda; yeni.moduller = moduller;
      yeni.ad = (t.musteri ? t.musteri + ' — ' : '') + 'ölçü ' + new Date().toLocaleDateString('tr-TR');
      yeni.bilgi = { ...(t.musteri ? { musteri: t.musteri } : {}), ...(t.adres ? { adres: t.adres } : {}), ...(t.tel ? { tel: t.tel } : {}) };
      yeni.is = { durum: 'teklif', tarih: { olcu: bugunu() }, not }; if (t.fotolar.length) yeni.fotolar = t.fotolar;
      P = yeni;
    }
    secili = null; $('#oda').dataset.yenile = '1';
  });
  sahne.kamera('3b');
  try { localStorage.removeItem(YO_ANAHTAR); } catch { /* yok say */ }
  $('#yerinde').close();
  bildir(`Oda oluşturuldu: ${olcB(oda.w)} × ${olcB(oda.d)}, ${moduller.length} öğe.`);
  if (dolap) setTimeout(() => sihirbazAc(false, '', true), 60);
}

// Planın üstünden çizilen oda: yeni proje ya da açık projeye yeni oda
function plandanKur({ taslak, girinti, yeniOda }) {
  const { oda, moduller } = olcudenOda(taslak);
  for (const g of girinti) moduller.push({ ...yeniModul('girinti'), duvar: g.duvar, x: g.x, w: g.w, d: g.d, y: 0, h: oda.h });
  degistir(() => {
    if (yeniOda) { odaEkle(P, 'Plandaki oda', oda); P.moduller.push(...moduller); }
    else {
      const yeni = bosProje(); projeAyarla(yeni.ayar);
      yeni.oda = oda; yeni.moduller = moduller; yeni.ad = 'Plandan ' + new Date().toLocaleDateString('tr-TR'); P = yeni;
    }
    secili = null; $('#oda').dataset.yenile = '1';
  });
  sahne.kamera('3b');
  bildir(`Oda plandan oluşturuldu: ${olcB(oda.w)} × ${olcB(oda.d)}, ${moduller.length} öğe.`);
  setTimeout(() => sihirbazAc(false, '', true), 60);
}

// ---- İş takibi: durum, tarihler, anlaşılan fiyat ve ödemeler (projenin `is` alanı) ----
let isSuzgec = 'hepsi', isAcikId = null, isDonus = '';
const teklifBellek = new Map();
// Teklifin genel toplamı (KDV dahil). Proje ya da fiyat listesi değişmedikçe yeniden hesaplanmaz.
function teklifToplami(e) {
  const f = fiyatOku(), proje = e.id === P.id ? P : e.proje;
  const an = JSON.stringify(f) + '|' + JSON.stringify([proje.moduller, proje.ayar, proje.odalar, proje.aksesuar, proje.renk, proje.oda]).length + '|' + (e.id === P.id ? JSON.stringify(P.moduller).length : e.tarih);
  const b = teklifBellek.get(e.id);
  if (b && b.an === an) return b.toplam;
  let toplam = 0;
  try { toplam = teklifVerisi(proje, f).genelToplam || 0; } catch { toplam = 0; }
  projeAyarla(P.ayar);
  teklifBellek.set(e.id, { an, toplam });
  return toplam;
}
function isKaydi(id) {
  if (id === P.id) return { id: P.id, ad: P.ad, proje: P, tarih: Date.now() };
  return kitaplikOku().find(x => x.id === id) || null;
}
// İş bilgisini değiştirir: açık projede geri alınabilir değişiklik, öteki projede kitaplıktaki kayıt
function isYaz(id, fn) {
  if (id === P.id) { degistir(() => { P.is = fn(isBilgisi(P)); }); return; }
  if (kayitZamani) simdiKaydet();
  const k = kitaplikOku(), e = k.find(x => x.id === id);
  if (!e) return;
  e.proje.is = fn(isBilgisi(e.proje));
  e.tarih = sonrakiTarih(e.es);
  kitaplikYaz(k);
  esitPlanla();
}
// Durum değişikliği: teklif verilirken (ya da doğrudan onaylanırken) çizimin özü ve tutarı saklanır; sonra değişirse uyarılır
function durumYap(id, yeni) {
  const e = isKaydi(id); if (!e) return;
  const toplam = teklifToplami(e), k = ['verildi', 'onay'].includes(yeni) ? teklifKaydi(e.proje, toplam, bugunu()) : null; projeAyarla(P.ayar);
  isYaz(id, is => { const y = durumDegis(is, yeni); if (yeni === 'verildi' && is.durum !== 'verildi') { if (is.teklif) y.tarih.verildi = bugunu(); y.teklif = k; } else if (yeni === 'onay' && !is.teklif) y.teklif = k; return y; });
}
// Teklifi yenile: şimdiki çizim ve tutar geçerli teklif olur, süresi bugünden başlar
const teklifDurumu = () => { // teklif sayfasının üstü: eskidiyse uyarı, verilmediyse işaretleme düğmesi
  const o = isOzeti(P, teklifToplami({ id: P.id, proje: P })); projeAyarla(P.ayar);
  const ic = o.eskime ? eskimeKutu(o, '<button type="button" class="ana" data-tk-durum="yenile">Teklifi yenile</button>') : o.durum === 'teklif' && o.teklifToplam > 0 ? '<div class="tkEski"><p>Bu teklifi müşteriye verdiğinizde işaretleyin: çizim ya da tutar sonradan değişirse, süresi dolarsa haber verilir.</p><button type="button" data-tk-durum="verildi">Teklif verildi olarak işaretle</button></div>'
    : o.durum === 'verildi' && o.teklif ? `<div class="tkEski"><p>Teklif ${tarihYazi(o.tarih.verildi || o.teklif.gun)} günü verildi; çizim ve tutar o günkü gibi.</p></div>` : '';
  return ic ? `<section class="sayfa maliyet yazdirma">${ic}</section>` : '';
};
function teklifYenile(id) {
  const e = isKaydi(id); if (!e) return;
  const k = teklifKaydi(e.proje, teklifToplami(e), bugunu()); projeAyarla(P.ayar);
  isYaz(id, is => ({ ...is, teklif: k, ...(is.durum === 'verildi' ? { tarih: { ...is.tarih, verildi: bugunu() } } : {}) }));
  bildir(`Teklif ${tarihYazi(bugunu())} tarihiyle yenilendi. Müşteriye yeni teklifi göndermeyi unutmayın.`, 5000);
}
const eskimeKutu = (o, dugme) => o.eskime ? `<div class="tkEski"><div>${o.eskime.satirlar.map(s => `<p class="isUyari u-${s.tur}">${kacis(s.yazi)}</p>`).join('')}</div>${dugme}</div>` : '';
const tarihYazi = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '';
function isCiz() {
  const e = isKaydi(isAcikId);
  if (!e) { $('#isTakip').close(); return; }
  const o = isOzeti(e.proje, teklifToplami(e)), sonra = sonrakiDurum(o.durum), b = e.proje.bilgi || {};
  $('#isBaslik').textContent = 'İş takibi: ' + (e.ad || 'Adsız');
  const odenme = o.anlasilan > 0 ? Math.max(0, Math.min(100, Math.round(o.alinan / o.anlasilan * 100))) : 0;
  $('#isIcerik').innerHTML = `<p class="ipucu kisa">${b.musteri ? kacis(b.musteri) + (b.adres ? ' · ' + kacis(b.adres) : '') : 'Müşteri adı yazılmamış (Oda › Müşteri).'}</p>
    <p><button type="button" data-ist-kart="1">Montaj günü kartı${e.id === P.id ? '' : ' (projeyi açar)'}</button> <button type="button" data-ist-tutanak="1">Teslim ve garanti belgesi</button> <button type="button" data-ist-sozlesme="1">Sözleşme</button></p>
    <h3 class="araBaslik">Durum</h3>
    <div class="isAdimlar" role="group" aria-label="İşin durumu">${DURUMLAR.map(([d, a]) => `<button type="button" data-ist-durum="${d}" class="d-${d}${o.durum === d ? ' secili' : ''}" aria-pressed="${o.durum === d}">${a}</button>`).join('')}</div>
    ${sonra ? `<button type="button" class="ana isSonraki" data-ist-durum="${sonra}">${DURUM_ADI[sonra]} olarak işaretle ›</button>` : ''}
    ${eskimeKutu(o, '<button type="button" data-ist-yenile="1" title="Şimdiki çizim ve tutar geçerli teklif olur">Teklifi yenile</button>')}
    ${o.uyarilar.filter(u => !o.eskime?.satirlar.includes(u)).map(u => `<p class="isUyari u-${u.tur}">${kacis(u.yazi)}</p>`).join('')}
    <h3 class="araBaslik">Müşteriye mesaj</h3>
    ${isMesajBolumu(e, o)}
    <h3 class="araBaslik">Tarihler</h3>
    <div class="form ikili">${TARIHLER.map(([k, a]) => `<label class="alan"><span>${a}</span><input type="date" data-ist-tarih="${k}" value="${o.tarih[k] || ''}"></label>`).join('')}</div>
    <h3 class="araBaslik">Montaj ekibi ve süre</h3>
    ${isSureBolumu(e, o)}
    <h3 class="araBaslik">Para</h3>
    <div class="isPara">
      <label class="alan"><span>Anlaşılan fiyat</span><input type="number" min="0" step="0.01" data-ist="tutar" value="${o.tutar || ''}" placeholder="${o.teklifToplam ? Math.round(o.teklifToplam) : 'TL'}"><em>TL</em></label>
      <p class="ipucu kisa">${o.teklifToplam ? `Teklifin genel toplamı ${tl(o.teklifToplam)} (KDV dahil). ${o.tutar ? 'Pazarlıkla değişen fiyat yazılmış.' : 'Boş bırakılırsa bu tutar geçerlidir.'}` : o.tutar ? 'Anlaşılan fiyat yazılmış (teklifte fiyat yok).' : 'Teklifte fiyat yok: anlaşılan fiyatı buraya yazın.'}</p>
      <div class="isToplam"><span>Anlaşılan <b>${tl(o.anlasilan)}</b></span><span>Alınan <b>${tl(o.alinan)}</b></span><span class="${o.kalan > 0.009 ? 'kalan' : 'tamam'}">Kalan <b>${tl(Math.max(0, o.kalan))}</b></span></div>
      <div class="isCubuk" role="img" aria-label="Ödenen yüzde ${odenme}"><i style="width:${odenme}%"></i></div>
    </div>
    <h3 class="araBaslik">Ödemeler</h3>
    <ul class="isOdemeler">${o.odemeler.map((x, i) => `<li><span>${tarihYazi(x.tarih) || 'Tarihsiz'}</span><span>${ODEME_TURLERI.find(t => t[0] === x.tur)[1]}</span><b>${tl(x.tutar)}</b><span class="not">${kacis(x.not)}</span><button type="button" class="tehlike" data-ist-sil="${i}" title="Bu ödemeyi siler">Sil</button></li>`).join('') || '<li><small>Henüz ödeme yazılmadı.</small></li>'}</ul>
    <div class="isYeni">
      <label class="alan"><span>Tarih</span><input type="date" name="ystTarih" value="${bugunu()}"></label>
      <label class="alan"><span>Ödeme</span><select name="ystTur">${ODEME_TURLERI.map(([k, a]) => `<option value="${k}">${a}</option>`).join('')}</select></label>
      <label class="alan"><span>Tutar</span><input type="number" min="0" step="0.01" name="ystTutar" placeholder="${o.kalan > 0.009 ? Math.round(o.kalan) : ''}"><em>TL</em></label>
      <label class="alan genis"><span>Not</span><input type="text" name="ystNot" maxlength="120" placeholder="ör. Kapora, ikinci taksit"></label>
      <button type="button" data-ist-ekle="1">Ödeme ekle</button>
    </div>
    <h3 class="araBaslik">Ödeme planı</h3>
    ${planBolumu(o)}
    <h3 class="araBaslik">İşçilik</h3>
    <ul class="isOdemeler">${o.calisma.map(calismaSatiri).join('') || '<li class="bos">Bu işe yazılmış çalışma yok.</li>'}</ul>
    ${calismaGirisi(tedarikOku().ustalar, { secili: caSon })}
    <h3 class="araBaslik">Giderler ve kârlılık</h3>
    ${isKarlilik(e, o)}
    <ul class="isOdemeler">${o.giderler.map((x, i) => `<li><span>${tarihYazi(x.tarih) || 'Tarihsiz'}</span><span>${GIDER_TURLERI.find(t => t[0] === x.tur)[1]}</span><b>${tl(x.tutar)}</b><span class="not">${kacis(x.not)}</span><button type="button" class="tehlike" data-gd-sil="${i}" title="Bu gideri sil" aria-label="Gideri sil">×</button></li>`).join('') || '<li class="bos">Henüz gider yazılmadı. Levha faturası, hırdavat, işçilik, nakliye gibi giderleri buraya yazın.</li>'}</ul>
    <div class="isYeni">
      <label class="alan"><span>Tarih</span><input type="date" name="gdTarih" value="${bugunu()}"></label>
      <label class="alan"><span>Gider</span><select name="gdTur">${GIDER_TURLERI.map(([k, a]) => `<option value="${k}">${a}</option>`).join('')}</select></label>
      <label class="alan"><span>Tutar</span><input type="number" min="0" step="0.01" name="gdTutar"><em>TL</em></label>
      <label class="alan genis"><span>Not</span><input type="text" name="gdNot" maxlength="120" placeholder="ör. Kaya Levha faturası 1234"></label>
      <button type="button" data-gd-ekle="1">Gider ekle</button>
    </div>
    ${['montaj', 'teslim'].includes(o.durum) || o.servis.length ? `<h3 class="araBaslik">Servis ve garanti</h3>${isServisBolumu(o)}` : ''}
    <h3 class="araBaslik">İş notu</h3>
    <textarea data-ist="not" rows="3" maxlength="2000" placeholder="Görüşme notları, ölçü günü, müşterinin istekleri…">${kacis(o.not)}</textarea>
    ${e.id === P.id ? '' : '<p class="ipucu kisa">Bu proje şu an açık değil; yazdıklarınız yine de projeye kaydedilir.</p>'}`;
}
// Müşteriye hazır mesaj: duruma göre önerilir, gönderilmeden önce kutuda düzeltilebilir
let msjSec = { id: '', tur: '' };
function mesajYazisi(e, tur, o = isOzeti(e.proje, teklifToplami(e))) {
  const T = tedarikOku(), proje = e.id === P.id ? P : e.proje;
  return mesajDoldur(mesajKalibi(tur, T.mesaj), mesajVerisi(proje, o, { firma: firmaOku().ad, gecerlilik: maliyetAyari(proje).gecerlilik, garanti: garantiDurumu(o.tarih.teslim, T.garanti.yil)?.bitis }));
}
function isMesajBolumu(e, o) {
  const ozel = tedarikOku().mesaj, tur = msjSec.id === e.id && msjSec.tur ? msjSec.tur : mesajOner(o, bugunu()), metin = mesajYazisi(e, tur, o), tel = telefonNo(e.proje.bilgi?.tel);
  return `<div class="isMesaj"><label class="alan"><span>Hangi mesaj</span><select data-msj-sec="1">${MESAJLAR.map(([k, a]) => `<option value="${k}"${k === tur ? ' selected' : ''}>${a}</option>`).join('')}</select></label>
    <textarea data-msj-metin="1" rows="7" aria-label="Mesaj">${kacis(metin)}</textarea>
    <p class="dugmeSira">${tel ? `<a class="dugme ana" data-msj-wa="${tel}" href="https://wa.me/${tel}?text=${encodeURIComponent(metin)}" target="_blank" rel="noopener">WhatsApp’ta aç</a>` : ''}<button type="button" data-msj-kopya="1">Kopyala</button></p>
    ${tel ? '' : '<p class="ipucu kisa">WhatsApp düğmesi için müşterinin telefonunu yazın (Oda › Müşteri).</p>'}
    <details class="acilir"><summary>Bu mesajın kalıbını değiştir${ozel[tur] ? ' (değiştirilmiş)' : ''}</summary><textarea data-msj-kalip="${tur}" rows="8" maxlength="1500" aria-label="Mesaj kalıbı">${kacis(mesajKalibi(tur, ozel))}</textarea>
      <p class="ipucu kisa">Süslü ayraçlı yazıların yerine işin bilgisi konur: ${Object.entries(MESAJ_ALANLARI).map(([k, a]) => `<b>{${k}}</b> ${a}`).join(', ')}. Bilgisi boş olan satır mesaja yazılmaz. Kalıp bütün işlerde geçerlidir.${ozel[tur] ? ` <button type="button" class="mini" data-msj-sifirla="${tur}">Hazır metne dön</button>` : ''}</p></details></div>`;
}
// Teslimden sonraki servis istekleri ve garanti durumu
function isServisBolumu(o) {
  const yil = tedarikOku().garanti.yil, G = garantiDurumu(o.tarih.teslim, yil);
  return `${G ? `<p class="isUyari u-${G.icinde ? 'tamam' : 'bekliyor'}">${G.icinde ? `Garanti ${tarihYazi(G.bitis)} gününe kadar sürüyor.` : `Garanti ${tarihYazi(G.bitis)} günü bitti.`}</p>` : ''}
    <ul class="isServis">${o.servis.map((s, i) => `<li class="${s.bitti ? 'bitti' : ''}"><div><b>${kacis(s.sorun)}</b><small>${s.tarih ? tarihYazi(s.tarih) + ' bildirildi' : ''}${s.bitti ? ' · ' + tarihYazi(s.bitti) + ' yapıldı' : ''}</small></div>
      ${s.bitti ? '' : `<label>Gidilecek gün <input type="date" data-sv-gun="${i}" value="${s.gun}"></label><button type="button" data-sv-bitti="${i}">Yapıldı</button>`}<button type="button" class="tehlike mini" data-sv-sil="${i}" aria-label="Servis kaydını sil">×</button></li>`).join('') || '<li class="bos">Servis kaydı yok. Teslimden sonra gelen arıza ve ayar isteklerini buraya yazın.</li>'}</ul>
    <div class="isYeni"><label class="alan genis"><span>Sorun</span><input type="text" name="svSorun" maxlength="400" placeholder="ör. Fırın dolabının kapağı sürtüyor"></label>
      <label class="alan"><span>Gidilecek gün</span><input type="date" name="svGun"></label><button type="button" data-sv-ekle="1">Servis kaydı ekle</button></div>`;
}
// ---- Teklif seçenekleri ----
let skGorsel = '';
const skKucult = veri => new Promise(ok => { const i = new Image(); i.onerror = () => ok(''); i.onload = () => { const k = Math.min(1, 640 / i.width), c = document.createElement('canvas'); c.width = Math.round(i.width * k); c.height = Math.round(i.height * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL('image/jpeg', 0.72)); }; i.src = veri; });
// Ekrandaki çizimin küçük resmi (seçenek kartında ve saklanan seçenekte)
async function skGorselAl() {
  skGorsel = '';
  const v = teklifGorselAl(true); if (!v) return;
  skGorsel = await skKucult(v);
  if (kagit === 'secenek') kagitYenidenKur();
}
function secenekYaz(fn) { degistir(() => { const l = secenekListesi(P); fn(l); P.secenekler = l; }); }
// ---- Otomatik mutfak önerisi: girilen oda bilgisi ve son üç öneri (çizime ancak "Bunu aç" ile geçer) ----
let onGirdi = {}, onListe = [];
function oneriAc(i) {
  const o = onListe[i]; if (!o) return;
  if (P.moduller.some(m => !sabitMi(m)) && !confirm(`Ekrandaki dolapların yerine “${o.ad}” önerisi gelsin mi? “Geri al” ile dönebilirsiniz.`)) return;
  degistir(() => { P.oda = { ...o.p.oda }; P.moduller = o.p.moduller.map(m => ({ ...m })); secili = null; secililer = new Set(); $('#oda').dataset.yenile = '1'; });
  $('#teknikKapat').click(); sahne.kamera('3b'); bildir(`“${o.ad}” açıldı. Her dolabı değiştirebilirsiniz.`);
}
function oneriSakla(i) {
  const o = onListe[i]; if (!o) return;
  if (secenekListesi(P).length >= SECENEK_SINIR) { bildir(`En çok ${SECENEK_SINIR} teklif seçeneği saklanır; önce birini silin.`); return; }
  secenekYaz(l => { l.push({ id: yeniKimlik(), ad: o.ad, not: o.not, tarih: Date.now(), gorsel: '', veri: secenekVerisi({ ...P, oda: { ...o.p.oda }, moduller: o.p.moduller }) }); });
  bildir(`“${o.ad}” teklif seçeneklerine eklendi.`);
}
// ---- Gardırop önerisi: girişler projede (ayar.gardirop) durur; öneri çizime ancak "Bunu aç" ile geçer ----
let gaListe = null;
function gardiropAc(i, o = gaListe?.liste[i], ad = `“${o?.ad}” gardırop`) {
  if (!o) return;
  const giden = P.moduller.length - (o.p.moduller.length - o.moduller.length);
  if (giden > 0 && !confirm(`Bu yerdeki ${giden} dolabın yerine ${ad} gelsin mi? “Geri al” ile dönebilirsiniz.`)) return;
  degistir(() => { P.moduller = o.p.moduller.map(m => ({ ...m })); secili = null; secililer = new Set(); });
  $('#teknikKapat').click(); sahne.kamera('3b'); bildir(`${ad} çizime kondu. Bölmeleri tasarım tahtasında değiştirebilirsiniz.`);
}
function gardiropSakla(i, o = gaListe?.liste[i], ad = o?.ad + ' gardırop') {
  if (!o) return false;
  if (secenekListesi(P).length >= SECENEK_SINIR) { bildir(`En çok ${SECENEK_SINIR} teklif seçeneği saklanır; önce birini silin.`); return false; }
  secenekYaz(l => { l.push({ id: yeniKimlik(), ad, not: o.not || '', tarih: Date.now(), gorsel: '', veri: secenekVerisi({ ...P, moduller: o.p.moduller }) }); });
  bildir(`“${ad}” teklif seçeneklerine eklendi.`); return true;
}
let yoListe = null; // banyo, vestiyer ve TV ünitesi önerileri
let ooListe = null; // yatak, genç ve çocuk odası önerileri
async function secenekEkle(ad) {
  if (!skGorsel) await skGorselAl();
  secenekYaz(l => { l.push({ id: yeniKimlik(), ad: ad || `Seçenek ${l.length + 1}`, not: '', tarih: Date.now(), gorsel: skGorsel, veri: secenekVerisi(P) }); });
  bildir('Seçenek saklandı. Çizimi değiştirip yeni hâlini de saklayabilirsiniz.'); kagitYenidenKur();
}
function secenekGec(id) {
  const s = secenekListesi(P).find(x => x.id === id); if (!s) return;
  if (!ekrandakiSecenek(P) && !confirm(`“${s.ad}” seçeneğine geçilsin mi? Ekrandaki çizim seçenek olarak saklanmamış; yalnızca “Geri al” ile dönebilirsiniz.`)) return;
  secili = null; secililer = new Set();
  degistir(() => { P = secenekProje(P, s); projeAyarla(P.ayar); });
  $('#oda').dataset.yenile = '1'; guncelle(); sahne.kamera('3b');
  bildir(`“${s.ad}” ekrana geldi.`); skGorselAl();
}
// ---- Teslim tutanağı ----
function tutanakYaz(fn) { isYaz(P.id, is => { const t = { ...is.tutanak }; fn(t); return { ...is, tutanak: t }; }); }
let tnCiziliyor = null, tnDolu = false;
function tnCiz(e) {
  const c = e.target.closest?.('[data-tn-tuval]');
  if (e.type === 'pointerdown' && c) {
    const k = c.getBoundingClientRect(), x = c.getContext('2d'); try { c.setPointerCapture(e.pointerId); } catch { /* sentetik olay */ }
    x.lineWidth = 5; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#12202e';
    tnCiziliyor = { c, k, x, n: [(e.clientX - k.left) * c.width / k.width, (e.clientY - k.top) * c.height / k.height] }; e.preventDefault();
  } else if (e.type === 'pointermove' && tnCiziliyor) {
    const { c, k, x, n } = tnCiziliyor, y = [(e.clientX - k.left) * c.width / k.width, (e.clientY - k.top) * c.height / k.height];
    x.beginPath(); x.moveTo(...n); x.lineTo(...y); x.stroke(); tnCiziliyor.n = y; tnDolu = true; e.preventDefault();
  } else if (e.type === 'pointerup' || e.type === 'pointercancel') tnCiziliyor = null;
}
function tnImzaKaydet() {
  const c = $('#teknikIcerik [data-tn-tuval]'); if (!c) return;
  if (!tnDolu) { bildir('Önce kutunun içine imza atılsın.'); return; }
  const k = document.createElement('canvas'); k.width = 600; k.height = 200; k.getContext('2d').drawImage(c, 0, 0, 600, 200);
  const imza = k.toDataURL('image/png');
  if (kagit === 'sozlesme') { const tutar = isOzeti(P, teklifToplami({ id: P.id, proje: P })).anlasilan; sozlesmeYaz(s => { s.imza = imza; s.imzaTutar = tutar; if (!s.tarih) s.tarih = isBilgisi(P).tarih.onay || bugunu(); }); }
  else tutanakYaz(t => { t.imza = imza; if (!t.tarih) t.tarih = isBilgisi(P).tarih.teslim || bugunu(); }); tnDolu = false;
  bildir('İmza kaydedildi.'); kagitYenidenKur();
}
// ---- Sözleşme ve ödeme planı (plan iş penceresinde de aynı bölümle düzenlenir) ----
function sozlesmeYaz(fn) { isYaz(P.id, is => { const s = { ...is.sozlesme }; fn(s); return { ...is, sozlesme: s }; }); }
function planTik(e, id, kok, ciz) {
  const b = e.target.closest('[data-pl-kur],[data-pl-ekle],[data-pl-sil],[data-pl-bosalt]'); if (!b) return false;
  const yaz = fn => { isYaz(id, is => ({ ...is, plan: fn(is.plan) })); ciz(); };
  if (b.dataset.plKur) {
    const k = isKaydi(id), toplam = isOzeti(k.proje, teklifToplami(k)).anlasilan, d = ad => kok.querySelector(`[name=${ad}]`).value;
    if (!(toplam > 0)) { bildir('Önce anlaşılan fiyat gerekli: teklifte fiyat yok ve anlaşılan fiyat yazılmamış.'); return true; }
    yaz(() => planKur(toplam, { kapora: d('plKapora'), taksit: d('plTaksit'), ilk: d('plGun') }));
  } else if (b.dataset.plEkle) { if (isBilgisi(isKaydi(id).proje).plan.length >= PLAN_SINIR) bildir(`Planda en çok ${PLAN_SINIR} ödeme olur.`); else yaz(l => [...l, { ad: 'Taksit', gun: '', tutar: 0 }]); }
  else if (b.dataset.plSil) yaz(l => l.filter((x, i) => i !== Number(b.dataset.plSil)));
  else if (confirm('Ödeme planı silinsin mi? Alınan ödemeler silinmez.')) yaz(() => []);
  return true;
}
function planDegis(el, id, ciz) {
  if (!el.dataset.pl) return false;
  const [i, ad] = el.dataset.pl.split('|');
  isYaz(id, is => ({ ...is, plan: is.plan.map((x, j) => j === Number(i) ? { ...x, [ad]: ad === 'tutar' ? Number(el.value) || 0 : el.value.trim() } : x) })); ciz(); return true;
}
// ---- İşçilik takibi ----
let caAy = '', caSon = {}, tsKim = '';
const caHazir = new Map(); // düzeltilmemiş süre tahminleri: id → { an, s }
function hazirSure(e) {
  const an = String(e.id === P.id ? gecmis.length + ':' + JSON.stringify(P.moduller).length : e.tarih), b = caHazir.get(e.id);
  if (b?.an === an) return b.s;
  let s = null; try { s = isSuresi(e.proje); } catch { s = null; }
  projeAyarla(P.ayar); caHazir.set(e.id, { an, s }); return s;
}
function iscilikHtml() {
  const T = tedarikOku(), kayit = takvimKayitlari(), bugun = bugunu(), hizIs = [];
  const l = kayit.map(e => { const is = isBilgisi(e.proje); return { id: e.id, ad: e.ad, musteri: e.musteri, durum: is.durum, calisma: is.calisma }; });
  for (const [i, k] of l.entries()) if (k.calisma.length && ['montaj', 'teslim'].includes(k.durum)) {
    const S = hazirSure(kayit[i]), saat = t => k.calisma.filter(c => c.tur === t).reduce((a, c) => a + c.saat, 0);
    if (S) hizIs.push({ uretim: { saat: saat('uretim'), tahmin: S.uretimSaat }, montaj: k.durum === 'teslim' ? { saat: saat('montaj'), tahmin: S.montajSaat } : null });
  }
  const isListe = l.filter(k => k.durum !== 'iptal').sort((a, b) => (b.id === P.id) - (a.id === P.id) || (a.durum === 'teslim') - (b.durum === 'teslim')).map(k => ({ id: k.id, yazi: [k.musteri, k.ad].filter(Boolean).join(' · ') || 'Adsız' }));
  return iscilikSayfa(iscilikRaporu(l, caAy || bugun.slice(0, 7)), { ustalar: T.ustalar, isListe, secili: caSon, hiz: hizOnerisi(hizIs), sure: T.sure, firma: firmaOku(), bugun });
}
function calismaEkle(kok, id) {
  const d = ad => kok.querySelector(`[name=${ad}]`)?.value || '', saat = Number(d('caSaat')), u = tedarikOku().ustalar.find(x => x.id === d('caKim')), hedef = id || d('caIs');
  if (!(saat > 0 && saat <= 24)) { kok.querySelector('[name=caSaat]').focus(); bildir('Kaç saat çalışıldığını yazın.'); return false; }
  if (!d('caGun')) { bildir('Günü seçin.'); return false; }
  if (!u || !hedef) return false;
  if (isBilgisi(isKaydi(hedef)?.proje).calisma.length >= CALISMA_SINIR) { bildir(`Bir işte en çok ${CALISMA_SINIR} çalışma kaydı saklanır.`); return false; }
  const yeni = { gun: d('caGun'), kim: u.ad || 'Adsız', saat, ucret: u.ucret, tur: d('caTur'), not: d('caNot').trim() };
  caSon = { kim: u.id, id: hedef, tur: yeni.tur, gun: yeni.gun };
  isYaz(hedef, is => ({ ...is, calisma: [...is.calisma, yeni] }));
  bildir(`${yeni.kim}: ${saat.toLocaleString('tr-TR')} saat yazıldı.`); return true;
}
function calismaSil(id, sira) { if (!confirm('Çalışma kaydı silinsin mi?')) return false; isYaz(id, is => ({ ...is, calisma: is.calisma.filter((c, j) => j !== sira) })); return true; }
// ---- Bugün ----
function bugunHtml() {
  const bugun = bugunu(), kayit = takvimKayitlari(), kim = new Map(kayit.map(e => [e.id, e]));
  const T = kayit.map(e => { const is = isBilgisi(e.proje); if (!is.tarih.montaj || is.montajGun || ['teslim', 'iptal'].includes(is.durum)) return e; const S = isSuresiOku(e); return { ...e, tahminiGun: S ? montajGunu(S.montajSaat, ekipKisi(is.ekip)) : 1 }; });
  const l = kayit.map(e => {
    const ozet = isOzeti(e.proje, teklifToplami(e), bugun), k = { id: e.id, ad: e.ad, musteri: e.musteri, ozet };
    if (ozet.durum === 'uretim') { try { const U = uretimDurumu(e.proje); k.parca = U.liste.length; k.paket = U.liste.filter(x => x.durum & 8).length; } catch { /* boş proje */ } projeAyarla(P.ayar); }
    return k;
  });
  const h = bugunSayfa(bugunRaporu(l, takvimOlaylari(T, bugun), bugun), firmaOku(), { tel: Object.fromEntries(kayit.map(e => [e.id, e.proje.bilgi?.tel || ''])), mesaj: (id, tur) => mesajYazisi(kim.get(id), tur), takim: (a => takimUyarilari(takimlar, a.sayac, bugun))(tedarikOku()) });
  projeAyarla(P.ayar); return h;
}
// Süre tahmini (proje değişmedikçe yeniden hesaplanmaz)
const sureBellek = new Map();
function isSuresiOku(e) {
  const proje = e.id === P.id ? P : e.proje, T = tedarikOku().sure;
  const an = JSON.stringify(T) + '|' + (e.id === P.id ? JSON.stringify([P.moduller, P.odalar, P.ayar]).length + ':' + gecmis.length : e.tarih);
  const b = sureBellek.get(e.id);
  if (b && b.an === an) return b.s;
  let s = null;
  try { s = isSuresi(proje, T); } catch { s = null; }
  projeAyarla(P.ayar);
  sureBellek.set(e.id, { an, s });
  return s;
}
const ekipKisi = id => tedarikOku().ekipler.find(x => x.id === id)?.kisi || 2;
function isSureBolumu(e, o) {
  const S = isSuresiOku(e), ekipler = tedarikOku().ekipler, kisi = ekipKisi(o.ekip), tahmin = S ? montajGunu(S.montajSaat, kisi) : 1;
  const yazi = S && S.montajSaat ? `Tahmin: atölyede yaklaşık <b>${S.uretimSaat.toLocaleString('tr-TR')} saat</b> (${S.parca} parça, ${S.levha} levha, ${S.bantMetre} m bant); montaj <b>${S.montajSaat.toLocaleString('tr-TR')} kişi-saat</b>, ${kisi} kişiyle <b>${tahmin} gün</b>.` : 'Projede dolap yok; süre tahmin edilemedi.';
  return `<p class="ipucu kisa">${yazi}</p>
    <div class="form ikili"><label class="alan"><span>Montaj ekibi</span><select data-ist-ekip="1"><option value="">${ekipler.length ? 'Seçilmedi' : 'Ekip yok (takvimden ekleyin)'}</option>${ekipler.map(x => `<option value="${kacis(x.id)}"${x.id === o.ekip ? ' selected' : ''}>${kacis(x.ad || 'Adsız ekip')} · ${x.kisi} kişi</option>`).join('')}</select></label>
    <label class="alan"><span>Montaj kaç gün</span><input type="number" min="1" max="30" step="1" data-ist="montajGun" value="${o.montajGun || ''}" placeholder="${tahmin}"></label></div>${['montaj', 'teslim', 'iptal'].includes(o.durum) ? '' : '<p class="dugmeSira"><button type="button" data-ist-gun="1">Teslim gününü hesapla</button><button type="button" data-ist-ics="1">Telefon takvimine ekle</button></p>'}`;
}
// Teklifteki tahmini maliyet ile yazılan gerçek giderlerin karşılaştırması
function isKarlilik(e, o) {
  let tahmini = 0;
  try { tahmini = maliyet(e.id === P.id ? P : e.proje, fiyatOku()).maliyetToplam; } catch { tahmini = 0; }
  projeAyarla(P.ayar);
  const kar = o.anlasilan - (o.gider > 0 ? o.gider : tahmini), yuzde = n => o.anlasilan > 0 ? ` <small>(%${Math.round(n / o.anlasilan * 100)})</small>` : '';
  const fark = o.gider - tahmini;
  return `<div class="isToplam isKar"><span>Tahmini maliyet <b>${tahmini ? tl(tahmini) : '—'}</b></span><span>Gerçek gider <b>${o.gider ? tl(o.gider) : '—'}</b></span><span class="${kar < 0 ? 'kalan' : 'tamam'}">${o.gider > 0 ? 'Kâr' : 'Tahmini kâr'} <b>${o.anlasilan && (o.gider > 0 || tahmini > 0) ? tl(kar) : '—'}</b>${o.gider > 0 || tahmini > 0 ? yuzde(kar) : ''}</span></div>
    <p class="ipucu kisa">${o.gider > 0 && tahmini > 0 ? `Giderler tahminin ${Math.abs(fark) < 0.5 ? 'tam üstünde' : `${tl(Math.abs(fark))} ${fark > 0 ? 'üstünde' : 'altında'} (%${Math.round(Math.abs(fark) / tahmini * 100)})`}. ` : ''}Tahmini maliyet, maliyet sayfasındaki malzeme, işçilik ve nakliyedir. Anlaşılan fiyat KDV dahilse giderleri de KDV dahil yazın.</p>`;
}
// ---- İş takvimi: ölçü, montaj, teslim günleri ve ödemeler ay ay ----
let tkAy = null, tkGun = null;
const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
function takvimKayitlari() {
  if (kayitZamani) simdiKaydet();
  const k = kitaplikOku().filter(e => e?.proje?.oda);
  if (!k.some(e => e.id === P.id)) k.push({ id: P.id, ad: P.ad, proje: P });
  return k.map(e => ({ id: e.id, ad: e.ad, musteri: e.proje.bilgi?.musteri || '', proje: e.proje }));
}
// ---- Hızlı fiyat: girişler bu cihazda durur (müşterinin adı ve telefonu hariç), projeye yazılmaz ----
let hfG = null, hfSon = null;
const hfOku = () => { if (!hfG) try { hfG = JSON.parse(localStorage.getItem('kurgu.hizli.v1')) || {}; } catch { hfG = {}; } return hfG; };
function hfYaz(g) { hfG = g; try { const { ad, tel, ...k } = g; localStorage.setItem('kurgu.hizli.v1', JSON.stringify(k)); } catch { /* depolama kapalı olabilir */ } }
function hfIcerik() {
  const A = hizliAyar(hfOku()), f = fiyatOku(), K = hizliProje(bosProje(), A), liste = hizliFiyatlar(K.p, A, f), G = gecmisMetre(takvimKayitlari().map(e => ({ ...e, toplam: teklifToplami(e) })), HF_TUR[A.tur][1]);
  hfSon = { A, K, liste }; const h = hizliSayfa(A, K, liste, G, firmaOku(), telefonNo(A.tel)); projeAyarla(P.ayar); return h;
}
// ---- Teslim günü: atölyenin sırasından "ne zaman biter" ----
let tgSec = '', tgSon = null;
const tgAyar = () => teslimAyari(tedarikOku().teslim), tgAyarYaz = fn => { tedarikYaz(a => { const t = teslimAyari(a.teslim); fn(t); a.teslim = t; }); kagitYenidenKur(); };
function tgIcerik() {
  const bugun = bugunu(), T = tedarikOku(), A = tgAyar(), kayit = takvimKayitlari(), ACIK = ['onay', 'uretim'], isler = [], bilinmeyen = [], adi = e => e.musteri || e.ad || 'Adsız';
  const L = kayit.map(e => ({ e, is: isBilgisi(e.proje) })), sorulur = L.filter(x => x.e.id === P.id ? !['montaj', 'teslim', 'iptal'].includes(x.is.durum) : ['teklif', 'verildi', ...ACIK].includes(x.is.durum) && !x.is.tarih.montaj).sort((a, b) => (b.e.id === P.id) - (a.e.id === P.id));
  const hizliVar = tgSec === 'hizli' || Object.keys(hfOku()).length > 0, secenek = [...sorulur.map(({ e, is }) => [e.id, `${e.ad || adi(e)}${e.id === P.id ? ' (açık çizim)' : ''} · ${DURUM_ADI[is.durum]}`]), ...(hizliVar ? [['hizli', 'Hızlı fiyattaki iş']] : [])];
  const secili = secenek.some(s => s[0] === tgSec) ? tgSec : secenek[0]?.[0] || '', dis = p => T.disKapak.includes(uretimAyari(p).kapak);
  let aday = null;
  if (secili === 'hizli') { const H = hizliAyar(hfOku()), p = hizliProje(bosProje(), H).p; const s = isSuresi(p, T.sure); if (s.uretimSaat) aday = { id: 'hizli', ad: H.ad || 'Hızlı fiyattaki iş', musteri: H.ad, is: HF_TUR[H.tur][0], tel: H.tel, saat: s.uretimSaat, montajGun: montajGunu(s.montajSaat), disKapak: dis(p) }; }
  for (const { e, is } of L) {
    const benim = e.id === secili; if (!benim && !ACIK.includes(is.durum)) continue;
    const p = e.id === P.id ? P : e.proje, S = isSuresiOku(e); if (!S?.uretimSaat) { if (!benim) bilinmeyen.push(adi(e)); continue; }
    let oran = 0; if (is.durum === 'uretim') { const o = uretimDurumu(p).ozet, t = o.reduce((n, x) => n + x.toplam, 0); oran = t ? o.reduce((n, x) => n + x.yapilan, 0) / t : 0; projeAyarla(P.ayar); }
    const saat = Math.round(S.uretimSaat * (1 - oran) * 10) / 10, mGun = is.montajGun || montajGunu(S.montajSaat, ekipKisi(is.ekip));
    if (benim) { aday = { id: e.id, ad: adi(e), musteri: e.musteri, is: e.ad || 'Siparişiniz', tel: p.bilgi?.tel, saat, montajGun: mGun, disKapak: dis(p), yazilabilir: true }; continue; }
    const gelir = n => is.siparis ? gunEkle(is.siparis, n) : is.durum === 'uretim' ? '' : gunEkle(bugun, n);
    isler.push({ id: e.id, ad: adi(e), saat, montajGun: mGun, montaj: is.tarih.montaj || '', onay: is.tarih.onay || '', levha: gelir(A.malzeme), kapak: dis(p) ? gelir(A.kapak) : '' });
  }
  const dolu = new Map(), gorulen = new Set(), sureli = L.map(({ e, is }) => { const S = is.tarih.montaj && !is.montajGun ? isSuresiOku(e) : null; return S ? { ...e, tahminiGun: montajGunu(S.montajSaat, ekipKisi(is.ekip)) } : e; });
  for (const o of takvimOlaylari(sureli, bugun)) if (o.tur === 'montaj' && o.gun >= bugun && o.id !== secili && !gorulen.has(o.gun + o.id)) { gorulen.add(o.gun + o.id); dolu.set(o.gun, (dolu.get(o.gun) || 0) + 1); }
  const ekip = Math.max(1, T.ekipler.length), R = teslimHesabi(isler, aday, { bugun, A, ekip, dolu });
  projeAyarla(P.ayar); tgSon = { aday, R, A, bugun };
  return teslimSayfa({ A, bugun, secenek, secili, aday, R, ekip, bilinmeyen, tel: telefonNo(aday?.tel), acik: !!$('#teknikIcerik .tgAyar')?.open }, firmaOku());
}
function tgTik(el) {
  const d = el.dataset, { aday, R, A, bugun } = tgSon || {};
  if (d.tgSil != null) { tgAyarYaz(t => { t.kapali.splice(Number(d.tgSil), 1); }); return; }
  if (d.tgEkle) { const al = id => $('#' + id).value, bas = al('tgBas'); if (!bas) { bildir('Kapalı günün başlangıcını seçin.'); return; } tgAyarYaz(t => { t.kapali.push({ bas, son: al('tgSon') || bas, ad: al('tgAd').trim() }); }); return; }
  if (!aday || !R?.son?.soyle) return;
  if (d.tgKopya) { navigator.clipboard?.writeText(teslimMesaji(aday, R.son.soyle[0], A, bugun, firmaOku())).then(() => bildir('Mesaj kopyalandı.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.')); return; }
  if (d.tgYaz) { isYaz(aday.id, is => ({ ...is, tarih: { ...is.tarih, montaj: d.tgYaz } })); bildir(`${aday.ad}: montaj günü ${tarihYazi(d.tgYaz)} olarak yazıldı; iş takviminde görünür.`, 6000); kagitYenidenKur(); }
}
// Yeni proje açar; önceki proje kayıtlı kalır. sonra: açılacak sayfa
function yeniIsAc(yeni, sonra, metin) {
  if (kayitZamani) simdiKaydet();
  degistir(() => { projeAyarla(yeni.ayar); P = yeni; secili = null; secililer = new Set(); $('#oda').dataset.yenile = '1'; });
  $('#teknikKapat').click(); guncelle(); sahne.kamera('3b'); bildir(metin, 6000);
  if (sonra) { onGirdi = {}; kagitAc(sonra); }
}
function hfTik(is) {
  const { A, K, liste } = hfSon || {}; if (!A) return;
  if (is === 'gun') { tgSec = 'hizli'; kagitAc('teslimgun'); return; }
  if (is === 'kopya') { navigator.clipboard?.writeText(hizliMesaj(A, liste, firmaOku())).then(() => bildir('Mesaj kopyalandı.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.')); return; }
  const l = liste.filter(x => !A.disi.includes(x.stil)), yeni = { ...K.p, id: yeniKimlik(), ad: [HF_TUR[A.tur][0], A.ad].filter(Boolean).join(' · '), bilgi: { ...(A.ad ? { musteri: A.ad } : {}), ...(A.tel ? { tel: A.tel } : {}) } };
  if (l[0]) yeni.ayar = { ...yeni.ayar, kapakModel: l[0].stil };
  yeni.is = { durum: 'teklif', tarih: {}, not: l.length ? `${tarihYazi(bugunu())} yaklaşık fiyat verildi: ${l.map(x => `${x.ad} ${aralikYazi(x)}`).join('; ')}` : '' };
  hfYaz({ ...hfG, ad: '', tel: '' });
  yeniIsAc(yeni, '', 'Yeni iş açıldı. Çizim örnektir; ölçüyü alınca odayı ve dolapları düzeltin.');
}
// ---- Müşteri bilgi formu ----
let fmV = { gelen: '', cevap: null, hata: '' };
const fmTel = () => firmaOku().cevapTel ?? iletisimTel(firmaOku().iletisim);
const fmAdres = () => { const t = telefonNo(fmTel()); return t ? formBaglantisi(baglantiBasi(location), { ...firmaOku(), tel: t }) : ''; };
const fmEski = c => c?.id ? kitaplikOku().find(e => e.proje?.bilgi?.form === c.id) || (P.bilgi?.form === c.id ? { id: P.id, ad: P.ad } : null) : null;
function fmIcerik() { const h = formSayfa({ ...fmV, tel: fmTel(), adres: fmAdres(), bos: bosProje(), eski: fmEski(fmV.cevap) }, firmaOku()); projeAyarla(P.ayar); return h; }
function fmTik(is) {
  const c = fmV.cevap;
  if (is === 'kopya') { navigator.clipboard?.writeText(fmAdres()).then(() => bildir('Form bağlantısı kopyalandı.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.')); return; }
  if (is === 'oku') {
    fmV.gelen = $('#teknikIcerik [data-fm=gelen]').value; fmV.cevap = formCoz(fmV.gelen);
    fmV.hata = fmV.cevap ? '' : 'Bu mesajda form kodu bulunamadı. Mesajın tamamını, en alttaki “ARTAPP-FORM” satırıyla birlikte kopyalayın.';
    kagitYenidenKur(); if (fmV.cevap) setTimeout(() => $('#teknikIcerik .fmSonuc')?.scrollIntoView({ block: 'start' }), 30); return;
  }
  if (!c) return;
  if (is === 'fiyat') { hfYaz({ ...hfOku(), duzen: '', pen: 0, ...formdanHizli(c) }); kagitAc('hizli'); return; }
  if (is === 'eski') { const e = fmEski(c); $('#teknikKapat').click(); if (e && e.id !== P.id) projeAc(e.id); return; }
  if (is !== 'ac' || (fmEski(c) && !confirm('Bu form için daha önce iş açılmış. Yine de yeni bir iş açılsın mı?'))) return;
  const yeni = formdanProje({ ...bosProje(), id: yeniKimlik() }, c).p; fmV = { gelen: '', cevap: null, hata: '' };
  yeniIsAc(yeni, { mutfak: 'oneri', gardirop: 'gardirop', banyo: 'yeroneri', vestiyer: 'yeroneri', tv: 'yeroneri' }[c.urun] || '', 'Yeni iş açıldı. Müşterinin cevapları iş takibindeki notta yazılı.');
}

// ---- Müşteri rehberi ----
let mrAra = '';
const mrListe = () => musteriListesi(takvimKayitlari().map(e => ({ ...e, teklifToplam: teklifToplami(e) })));
function musteriyeYeniIs(g) {
  if (!confirm(`${g.ad || 'Bu müşteri'} için yeni, boş bir proje açılsın mı? Şu anki proje kayıtlı kalır.`)) return;
  if (kayitZamani) simdiKaydet();
  degistir(() => {
    const yeni = bosProje();
    projeAyarla(yeni.ayar);
    yeni.ad = `${g.ad || 'Müşteri'} — yeni iş`;
    yeni.bilgi = { ...(g.ad ? { musteri: g.ad } : {}), ...(g.adres ? { adres: g.adres } : {}), ...(g.tel ? { tel: g.tel } : {}) };
    yeni.is = { durum: 'teklif', tarih: {} };
    P = yeni;
  });
  secili = null; $('#oda').dataset.yenile = '1';
  $('#teknikKapat').click(); guncelle(); sahne.kamera('3b');
  bildir(`${g.ad || 'Müşteri'} için yeni iş açıldı. Odayı ve dolapları ekleyin.`);
}

// ---- Fiyat listesini dosyadan almak ----
let fl = { iskonto: 0, kdv: 0 };
// Listelenecek kalemler: açık projenin maliyet kalemleri ve daha önce eşleştirilmiş olanlar
function flKalemler() {
  const f = fiyatOku(), m = new Map();
  try { for (const k of maliyet(P, f).kalemler) if (!m.has(k.anahtar)) m.set(k.anahtar, { anahtar: k.anahtar, ad: k.ad + (k.renk ? ' · ' + (renkAdi(k.renk) || k.renk) : ''), birim: k.birim, fiyat: Number(f[k.anahtar]) || 0 }); } catch { /* boş proje */ }
  projeAyarla(P.ayar);
  for (const [a, v] of Object.entries(tedarikOku().esle)) if (!m.has(a)) m.set(a, { anahtar: a, ad: v.ad || a, birim: '', fiyat: Number(f[a]) || 0 });
  return [...m.values()];
}
function flEsle() {
  if (!fl.rows) return;
  fl.satirlar = listeSatirlari(fl.rows, fl.sutun);
  fl.eslesme = eslestir(flKalemler(), fl.satirlar, Object.fromEntries(Object.entries(tedarikOku().esle).map(([a, v]) => [a, v.urun])));
}
// Teklif aşamasındaki işlerin genel toplamı (fiyat değişiminin etkisi)
function flTeklifler(f) {
  const out = [];
  for (const e of takvimKayitlari()) {
    const d = isBilgisi(e.id === P.id ? P : e.proje).durum;
    if (!['teklif', 'verildi'].includes(d)) continue;
    let t = 0; try { t = teklifVerisi(e.id === P.id ? P : e.proje, f).genelToplam || 0; } catch { t = 0; }
    out.push({ id: e.id, ad: e.ad || 'Adsız', t });
  }
  projeAyarla(P.ayar);
  return out;
}
function flUygula() {
  const sec = fl.eslesme.filter(k => k.uygula && k.sec >= 0);
  if (!sec.length || !confirm(`${sec.length} kalemin fiyatı dosyadaki fiyatla güncellensin mi?${fl.iskonto ? ` (%${fl.iskonto} iskonto düşülerek)` : ''}${fl.kdv ? ` (%${fl.kdv} KDV eklenerek)` : ''}`)) return;
  const onceki = fiyatOku(), f = { ...onceki }, once = flTeklifler(onceki);
  for (const k of sec) f[k.anahtar] = yeniFiyat(fl.satirlar[k.sec].fiyat, fl);
  try { localStorage.setItem('kurgu.fiyat.v1', JSON.stringify(f)); esitAyarDegisti('fiyat'); } catch { alert('Kaydedilemedi.'); return; }
  tedarikYaz(a => { for (const k of sec) a.esle[k.anahtar] = { ad: k.ad, urun: flNormal(fl.satirlar[k.sec].ad) }; });
  dovizdenCikar(sec.map(k => k.anahtar));
  const sonra = new Map(flTeklifler(f).map(x => [x.id, x.t]));
  fl.onceki = onceki;
  fl.sonuc = { degisen: sec.length, etki: once.map(x => ({ ad: x.ad, eski: x.t, yeni: sonra.get(x.id) || 0 })).filter(x => Math.abs(x.yeni - x.eski) > 0.009) };
  flEsle(); bildir(`${sec.length} kalemin fiyatı güncellendi.`); kagitYenidenKur();
}

// ---- Yedekler ----
const YD_DURUM = 'kurgu.yedek.v1'; // { ic, klasor, indirme }: son yedek zamanları (bu cihazda)
const ydSon = () => { try { return JSON.parse(localStorage.getItem(YD_DURUM)) || {}; } catch { return {}; } };
const ydSonYaz = (k, t = Date.now()) => { try { localStorage.setItem(YD_DURUM, JSON.stringify({ ...ydSon(), [k]: t })); } catch { /* depolama kapalı */ } };
function depoKopyasi() {
  const d = {};
  try { for (const a of ['kurgu.kitaplik.v1', ...Object.keys(YEDEK_AYARLAR)]) { const v = localStorage.getItem(a); if (v != null) d[a] = v; } } catch { /* depolama kapalı */ }
  return d;
}
const cihazYedegi = () => { simdiKaydet(); return yedekOlustur(depoKopyasi()); };
let ydDurum = null;
async function ydYenile() {
  const ic = await icYedekler().catch(() => []), k = await klasorOku();
  let izin = '';
  try { izin = k ? await k.queryPermission({ mode: 'readwrite' }) : ''; } catch { izin = 'denied'; }
  ydDurum = { cihaz: { proje: kitaplikOku().length }, ic, klasor: k ? { ad: k.name, izin } : null, klasorDestek: 'showDirectoryPicker' in window, son: ydSon(), sunucu: esitDurum() === 'bagli' };
  if (kagit === 'yedek') kagitYenidenKur();
}
function yedekIndir() {
  const y = cihazYedegi();
  indir(new Blob([JSON.stringify(y)], { type: 'application/json' }), `ARTAPP-yedek-${gunAnahtari()}.json`);
  ydSonYaz('indirme'); ydYenile();
}
// zorla: kullanıcı istedi (gün içinde yeniden yazar). İzin yoksa false döner; izin istemek kullanıcının dokunuşunu bekler.
async function klasorYedegi(zorla = false) {
  const k = await klasorOku();
  if (!k) return false;
  const son = ydSon().klasor;
  if (!zorla && son && gunAnahtari(new Date(son)) === gunAnahtari()) return true;
  try {
    if ((await k.queryPermission({ mode: 'readwrite' })) !== 'granted') return false;
    await klasoreYaz(k, yedekDosyaAdlari(), JSON.stringify(cihazYedegi()));
    ydSonYaz('klasor'); return true;
  } catch { return false; }
}
// Her gün bir kez: tarayıcının içine ve (seçildiyse) klasöre
async function otomatikYedek() {
  if (MISAFIR || ilkBekle) return;
  const son = ydSon().ic;
  if (!son || gunAnahtari(new Date(son)) !== gunAnahtari()) {
    const y = cihazYedegi();
    if (y.kitaplik.length) { try { await icYedekKaydet('gun-' + gunAnahtari(), y); ydSonYaz('ic'); } catch { /* IndexedDB kapalı */ } }
  }
  await klasorYedegi();
}
async function yedektenYukle(y) {
  const o = yedekOzet(y), gun = new Date(o.tarih).toLocaleDateString('tr-TR'), mevcut = kitaplikOku();
  const ayarDepo = depoKopyasi(), plan = geriYuklemePlani(mevcut, ayarDepo, y);
  if (!plan.ekle.length && !plan.kopya.length && !plan.ayarYeni.length && !plan.ayarFark.length) { alert(`Bu yedekteki her şey (${o.proje} proje) bu cihazda zaten var.`); return; }
  if (!confirm(`${gun} tarihli yedek (${o.kaynak === 'sunucu' ? 'ortak depo' : 'cihaz'}): ${o.proje} proje.\n\n` +
    `• Bu cihazda olmayan ${plan.ekle.length} proje eklenecek\n• Değişmiş ${plan.kopya.length} proje “(yedek)” adıyla ayrı kopya olarak eklenecek\n• ${plan.ayni} proje zaten aynı\n\nHiçbir proje silinmez. Devam edilsin mi?`)) return;
  const ayarAl = [...plan.ayarYeni];
  if (plan.ayarFark.length && confirm(`Şu ayarlar bu cihazdakinden farklı:\n${plan.ayarFark.map(a => '• ' + YEDEK_AYARLAR[a]).join('\n')}\n\nBunlar da yedektekiyle değiştirilsin mi? (İptal derseniz yalnız projeler eklenir.)`)) ayarAl.push(...plan.ayarFark);
  try { await icYedekKaydet('once-' + Date.now(), cihazYedegi()); } catch { /* IndexedDB yoksa da devam */ }
  const yeni = geriYukle(mevcut, plan, { kimlik: yeniKimlik, gunYazi: gun });
  if (!kitaplikYaz(yeni)) { alert('Kaydedilemedi: tarayıcının depolama alanı dolu olabilir.'); return; }
  const ortak = Object.fromEntries(Object.entries(SUNUCU_AYAR).map(([a, k]) => [k, a]));
  for (const a of ayarAl) { try { localStorage.setItem(a, y.ayarlar[a]); } catch { /* depolama dolu */ } if (ortak[a]) esitAyarDegisti(ortak[a]); }
  esitPlanla(500);
  alert(`Geri yüklendi: ${plan.ekle.length + plan.kopya.length} proje eklendi${ayarAl.length ? ', ' + ayarAl.length + ' ayar değişti' : ''}. Uygulama yenileniyor.`);
  setTimeout(() => location.reload(), 600);
}

// Üretim takibi: seçili aşama, son okutma sonucu, işaretleri yazmak
let utAsama = 'kesim', utSon = null;
function uretimYaz(fn) {
  isYaz(P.id, is => { const y = gunlukIsle(is, fn({ ...is.uretim })); return ['teklif', 'onay'].includes(y.durum) && Object.keys(y.uretim).length ? durumDegis(y, 'uretim') : y; });
}
// Okutulan karekod ya da yazılan numara: seçili aşamayı işaretler. Dönen: sonuç yazısı
// Yeniden kesilecek parçalar: numaradan ekle ya da çıkar
let ykNeden = 'kirik', ykModul = '';
function yenidenEkle(no) {
  const e = parcaEtiketleri(P).etiketler.find(x => x.no === no), bek = isBilgisi(P).yeniden.filter(k => !k.bitti), var_ = yenidenCoz(P, bek).some(x => x.etiket?.no === no); projeAyarla(P.ayar);
  if (!e) return { hata: `Bu işte ${no} numaralı etiket yok.` };
  if (var_) return { hata: `No ${no} zaten listede.` };
  isYaz(P.id, is => { const u = { ...is.uretim }; delete u[no]; return { ...is, uretim: u, yeniden: [...is.yeniden, kalemYap(e, yeniKimlik(), ykNeden, bugunu())] }; });
  return { yazi: `No ${no} · ${e.ad} yeniden kesilecekler listesine eklendi.` };
}
function yenidenHazirla() {
  const C = yenidenCoz(P, isBilgisi(P).yeniden.filter(k => !k.bitti)), plan = yenidenPlani(P, C, artikOku()); projeAyarla(P.ayar);
  return { C, plan };
}
function yenidenBitti() {
  const { C, plan } = yenidenHazirla(), kesilen = C.filter(x => x.etiket && !plan.gruplar.some(g => g.sigmayan.some(s => s.boy === x.etiket.boy && s.en === x.etiket.en && s.ad === x.etiket.ad))), artik = plan.gruplar.flatMap(g => g.stokLevha.map(l => ({ g, l })));
  if (!kesilen.length) { bildir('Kesilecek parça yok.'); return; }
  if (!confirm(`${kesilen.length} parça kesildi olarak işaretlensin mi?${artik.length ? ` Kullanılan ${artik.length} artık stoktan düşülecek.` : ''}`)) return;
  if (artik.length) artikYaz(l => { const biten = new Set(artik.map(x => x.l.stok)), k = l.filter(x => !biten.has(x.id)); for (const { g, l: lv } of artik) if (lv.artik) k.unshift({ id: yeniKimlik(), malzeme: g.malzeme, tur: g.tur, renk: g.renk, kalinlik: g.kalinlik, boy: lv.artik.w, en: lv.artik.h, kaynak: P.ad || '', tarih: bugunu() }); return k; });
  const kimlik = new Set(kesilen.map(x => x.kalem.id));
  isYaz(P.id, is => ({ ...gunlukIsle(is, kesilen.reduce((u, x) => asamaIsaretle(u, x.etiket.no, 'kesim'), is.uretim)), yeniden: is.yeniden.map(k => kimlik.has(k.id) ? { ...k, bitti: bugunu() } : k) }));
  utSon = { yazi: `${kesilen.length} parça yeniden kesildi.` }; kagitYenidenKur();
}
function utOkundu(metin) {
  const r = etiketBul(P, metin); projeAyarla(P.ayar);
  if (kagit === 'yeniden') {
    utSon = r.hata ? { hata: r.hata } : yenidenEkle(r.no); if (!utSon.hata) navigator.vibrate?.(60);
    kagitYenidenKur(); setTimeout(() => $('#teknikIcerik [data-ut-no]')?.focus({ preventScroll: true }), 50); return utSon;
  }
  const ad = ASAMALAR.find(a => a[0] === utAsama)[1];
  if (r.hata) utSon = { hata: r.hata };
  else { uretimYaz(u => asamaIsaretle(u, r.no, utAsama)); utSon = { yazi: `No ${r.no} “${ad}” işaretlendi.` }; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(60); }
  if (kagit === 'uretim') { kagitYenidenKur(); setTimeout(() => $('#teknikIcerik [data-ut-no]')?.focus({ preventScroll: true }), 50); }
  return utSon;
}
// Kamerayla karekod okuma (tarayıcının karekod okuyucusu varsa). Güvenli bağlantı yoksa fotoğraf çekilip okunur.
async function utKameraAc() {
  const okuyucu = new BarcodeDetector({ formats: ['qr_code'] });
  if (!(window.isSecureContext && navigator.mediaDevices?.getUserMedia)) {
    const g = document.createElement('input'); g.type = 'file'; g.accept = 'image/*'; g.capture = 'environment';
    g.onchange = async () => { try { const k = await okuyucu.detect(await createImageBitmap(g.files[0])); if (k[0]) utOkundu(k[0].rawValue); else bildir('Fotoğrafta karekod bulunamadı.'); } catch { bildir('Fotoğraf okunamadı.'); } };
    g.click(); return;
  }
  let akis;
  try { akis = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { bildir('Kamera açılamadı. Etiket numarasını yazın.'); return; }
  const d = document.createElement('dialog'); d.className = 'utKamera';
  d.innerHTML = '<video playsinline muted></video><p role="status">Etiketteki karekodu çerçeveye getirin.</p><button type="button">Kapat</button>';
  document.body.append(d); d.showModal();
  const v = d.querySelector('video'), y = d.querySelector('p'); v.srcObject = akis; await v.play().catch(() => {});
  let son = '', sonZaman = 0, acik = true;
  const kapat = () => { acik = false; akis.getTracks().forEach(t => t.stop()); d.remove(); };
  d.querySelector('button').onclick = kapat; d.addEventListener('cancel', kapat);
  const dongu = async () => {
    if (!acik) return;
    try { const k = await okuyucu.detect(v); const t = k[0]?.rawValue; if (t && (t !== son || Date.now() - sonZaman > 2500)) { son = t; sonZaman = Date.now(); const r = utOkundu(t); y.textContent = r.hata || r.yazi; y.className = r.hata ? 'hata' : 'tamam'; } } catch {}
    setTimeout(dongu, 250);
  };
  dongu();
}
// Montaj kartındaki işaretler: projenin iş bilgisine yazılır; ilk işaretle iş "Montajda" olur
function montajYaz(fn) {
  isYaz(P.id, is => { const y = { ...is, montaj: JSON.parse(JSON.stringify(is.montaj)) }; fn(y.montaj); return ['onay', 'uretim'].includes(y.durum) ? durumDegis(y, 'montaj') : y; });
  if (usta) ustaYaz();
}
// Telefondan çekilen fotoğrafı küçültür (en çok 1280 px, JPEG): projeyle saklanır
function fotoKucult(dosya, en = 1280, kalite = 0.7) {
  return new Promise((ok, hata) => {
    const r = new FileReader();
    r.onerror = hata;
    r.onload = () => {
      const i = new Image();
      i.onerror = hata;
      i.onload = () => {
        const k = Math.min(1, en / Math.max(i.width, i.height)), c = document.createElement('canvas');
        c.width = Math.round(i.width * k); c.height = Math.round(i.height * k);
        c.getContext('2d').drawImage(i, 0, 0, c.width, c.height);
        const v = c.toDataURL('image/jpeg', kalite);
        if (v.length > 580000 && en > 640) fotoKucult(dosya, Math.round(en * 0.75), 0.6).then(ok, hata); else ok(v);
      };
      i.src = r.result;
    };
    r.readAsDataURL(dosya);
  });
}
// Ölçü fotoğrafı (fotonot.js): küçültülür, ölçüsüyle okunur
async function fotoOku(dosya) {
  let v = await fotoKucult(dosya, 1200, 0.62);
  for (const [en, k] of [[1000, 0.58], [840, 0.55], [640, 0.5]]) if (v.length > FOTO_UZUNLUK) v = await fotoKucult(dosya, en, k);
  if (!depoYeri(v.length)) throw new Error(DEPO_DOLU);
  const i = new Image(); await new Promise((ok, hata) => { i.onload = ok; i.onerror = hata; i.src = v; });
  return { id: 'f' + Date.now().toString(36), v, w: i.width, h: i.height, yer: 'genel', ad: '', gun: bugunu(), ciz: [] };
}
function fotoDuzenle(id) {
  const f = fotolarTemiz(P.fotolar).find(x => x.id === id); if (!f) return;
  const yaz = fn => { degistir(() => { P.fotolar = fn(fotolarTemiz(P.fotolar)); if (!P.fotolar.length) delete P.fotolar; }); kagitYenidenKur(); };
  fotoNotAc(f, { kaydet: y => yaz(l => l.map(x => x.id === id ? y : x)), sil: () => yaz(l => l.filter(x => x.id !== id)) });
}
function fotoIndir(id) { // işaretleriyle tek resim
  const f = fotolarTemiz(P.fotolar).find(x => x.id === id); if (!f) return;
  const i = new Image(), H = Math.round(1600 * f.h / f.w);
  i.onload = () => { const c = document.createElement('canvas'); c.width = 1600; c.height = H; c.getContext('2d').drawImage(i, 0, 0, 1600, H); const a = document.createElement('a'); a.href = c.toDataURL('image/jpeg', 0.88); a.download = dosyaAdi('jpg').replace(/\.jpg$/, '-olcu-fotografi.jpg'); a.click(); };
  i.onerror = () => bildir('Resim hazırlanamadı.');
  i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(fotoSvg(f).replace('<svg ', `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="${H}" `));
}
function gelirAc() { gelirAy = ''; kagitAc('gelir'); }
function takvimCiz() {
  const bugun = bugunu(), T = tedarikOku(), ekipAd = new Map(T.ekipler.map(x => [x.id, x.ad || 'Adsız ekip']));
  const kayitlar = takvimKayitlari().map(e => {
    const is = isBilgisi(e.proje);
    if (!is.tarih.montaj || is.montajGun || ['teslim', 'iptal'].includes(is.durum)) return e;
    const S = isSuresiOku(e);
    return { ...e, tahminiGun: S ? montajGunu(S.montajSaat, ekipKisi(is.ekip)) : 1 };
  });
  const olaylar = takvimOlaylari(kayitlar, bugun).map(o => o.ekip && ekipAd.has(o.ekip) ? { ...o, yazi: o.yazi + ' · ' + ekipAd.get(o.ekip) } : o);
  const cakisma = montajCakismalari(olaylar, T.ekipler, bugun);
  const ekipAcik = $('#tkListe .tkEkip')?.open;
  const [y, a] = tkAy, onek = `${y}-${String(a).padStart(2, '0')}`;
  $('#tkAy').textContent = `${AYLAR[a - 1]} ${y}`;
  const gunde = new Map();
  for (const o of olaylar) { if (!gunde.has(o.gun)) gunde.set(o.gun, []); gunde.get(o.gun).push(o); }
  const nokta = o => `<i class="tv-${o.tur}${o.gecikti ? ' gec' : ''}" title="${kacis(o.ad + ': ' + o.yazi)}"></i>`;
  $('#tkIzgara').innerHTML = '<div class="tkHafta tkGunAd">' + ['Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt', 'Paz'].map(g => `<span>${g}</span>`).join('') + '</div>'
    + ayIzgarasi(y, a).map(h => '<div class="tkHafta">' + h.map(g => {
      if (!g) return '<span></span>';
      const l = gunde.get(g) || [], onemli = l.filter(o => o.tur !== 'odeme' && o.tur !== 'verildi');
      return `<button type="button" data-tk-gun="${g}" class="${g === bugun ? 'bugun' : ''}${g === tkGun ? ' secili' : ''}${l.length ? ' dolu' : ''}" aria-label="${Number(g.slice(8))} ${AYLAR[a - 1]}${l.length ? ', ' + l.length + ' iş' : ''}"><b>${Number(g.slice(8))}</b>${onemli.slice(0, 2).map(o => `<small class="tv-${o.tur}${o.gecikti ? ' gec' : ''}">${kacis(o.ad.split(' ')[0])}</small>`).join('')}<span class="tkNokta">${l.filter(o => !onemli.slice(0, 2).includes(o)).slice(0, 4).map(nokta).join('')}</span></button>`;
    }).join('') + '</div>').join('');
  const liste = olaylar.filter(o => tkGun ? o.gun === tkGun : o.gun.startsWith(onek));
  const baslik = tkGun ? tarihYazi(tkGun) : `${AYLAR[a - 1]} ayındaki işler`;
  const geciken = olaylar.filter(o => o.gecikti && !o.gun.startsWith(onek));
  $('#tkListe').innerHTML = `<h3 class="araBaslik">${baslik}${tkGun ? ' <button type="button" class="baglanti" data-tk-gun="">bütün ay</button>' : ''}</h3>`
    + (liste.length ? '<ul class="tkOlaylar">' + liste.map(o => `<li class="tv-${o.tur}${o.gecikti ? ' gec' : ''}${o.plan ? ' plan' : ''}"><span class="tkTarih">${tkGun ? '' : Number(o.gun.slice(8)) + ' ' + AYLAR[a - 1].slice(0, 3)}</span><span class="tkTur">${kacis(o.yazi)}${o.tutar ? ' ' + tl(o.tutar) : ''}</span><button type="button" data-p="is" data-id="${o.id}">${kacis(o.ad)}</button></li>`).join('') + '</ul>' : '<p class="ipucu kisa">Bu ' + (tkGun ? 'günde' : 'ayda') + ' yazılı iş yok. Tarihleri her projenin “İş” penceresinden girin.</p>')
    + cakisma.slice(0, 6).map(c => `<p class="isUyari u-gecikti">${tarihYazi(c.gun)}: ${c.tur === 'ekip' ? `${kacis(c.ekip)} aynı gün ${c.isler.length} işte (${c.isler.map(kacis).join(', ')})` : `${c.isler.length} montaj var, ${Math.max(1, T.ekipler.length)} ekip (${c.isler.map(kacis).join(', ')})`}</p>`).join('')
    + ekipBolumu(T)
    + (geciken.length ? `<p class="isUyari u-gecikti">Başka aylarda geciken ${geciken.length} iş var: ${geciken.slice(0, 3).map(o => kacis(o.ad + ' (' + tarihYazi(o.gun) + ')')).join(', ')}</p>` : '');
  if (ekipAcik && $('#tkListe .tkEkip')) $('#tkListe .tkEkip').open = true;
}
function ekipBolumu(T) {
  return `<details class="acilir tkEkip"${T.ekipler.length ? '' : ' open'}><summary>Montaj ekipleri ve süre ayarı (${T.ekipler.length} ekip)</summary>
    ${T.ekipler.map((x, i) => `<div class="tkEkipSatir"><input type="text" maxlength="40" data-ek-ad="${i}" value="${kacis(x.ad)}" placeholder="ör. Ahmet usta" aria-label="Ekip adı"><label>Kişi <input type="number" min="1" max="9" data-ek-kisi="${i}" value="${x.kisi}"></label><button type="button" class="tehlike mini" data-ek-sil="${i}" aria-label="Ekibi sil">×</button></div>`).join('')}
    <p><button type="button" data-ek-ekle="1">Ekip ekle</button></p>
    <div class="tkEkipSatir"><label>Üretim süresi % <input type="number" min="30" max="300" step="5" data-sure="uretim" value="${T.sure.uretim}"></label><label>Montaj süresi % <input type="number" min="30" max="300" step="5" data-sure="montaj" value="${T.sure.montaj}"></label></div>
    <p class="ipucu kisa">Ekibi iş penceresinde seçin; aynı güne iki iş düşerse burada uyarı çıkar. Süre tahmini parça ve dolap sayısından hesaplanır; işler atölyenizde tahminden uzun sürüyorsa 120, kısa sürüyorsa 80 gibi yazın.</p></details>`;
}
function takvimAc() {
  const b = bugunu();
  if (!tkAy) tkAy = [Number(b.slice(0, 4)), Number(b.slice(5, 7))];
  takvimCiz();
  if (!$('#takvim').open) $('#takvim').showModal();
}
function isAc(id) {
  isAcikId = id;
  isCiz();
  if (!$('#isTakip').open) $('#isTakip').showModal();
}

function gecmiseAt() {
  gecmis.push(JSON.stringify(P, hafiflet));
  if (gecmis.length > 100) gecmis.shift();
  ileri.length = 0;
}
function geriAl() {
  if (!gecmis.length) return;
  ileri.push(JSON.stringify(P, hafiflet));
  const oda = P.aktifOda;
  P = JSON.parse(gecmis.pop(), geriKoy);
  odaDegistiyse(oda);
}
function yinele() {
  if (!ileri.length) return;
  gecmis.push(JSON.stringify(P, hafiflet));
  const oda = P.aktifOda;
  P = JSON.parse(ileri.pop(), geriKoy);
  odaDegistiyse(oda);
}
// Geri al / yinele başka bir odaya döndürdüyse oda alanları ve kamera da o odaya uyar
function odaDegistiyse(onceki) {
  if (!P.moduller.some(m => m.id === secili)) secili = null;
  const degisti = (onceki || 0) !== (P.aktifOda || 0);
  if (degisti) document.querySelector('#oda').dataset.yenile = '1';
  guncelle();
  if (degisti) sahne.kamera('3b');
}

// Durumu değiştirip her şeyi yenile
function degistir(fn) {
  gecmiseAt();
  fn();
  for (const m of P.moduller) if (AGACLI.has(m.tip) && modulAksesuarlari(m).length) aksUyarla(m); // ölçüsü değişen bölmedeki ürün, uyan kaleme geçer
  guncelle();
}

const seciliModul = () => P.moduller.find(m => m.id === secili) || null;

// ---- Modül işlemleri ----------------------------------------------------------------

const yerYokBildir = () => bildir(`${DUVARLAR[hedefDuvar]} üzerinde bu modüle uygun boş yer yok (pencere, kapı ve kolon gözetildi). Modül yine de kondu: taşıyın ya da ölçüsünü değiştirin.`, 7000);
function modulEkle(tip, ek = null) { // ek: yerleşmeden önce verilecek ölçü ve adetler (sesle komut)
  let yerYok = false;
  degistir(() => {
    const m = yeniModul(tip);
    m.duvar = (TANIM[tip].sinif === 'dekor' && tip !== 'tv') || ORTAYA.test(tip) ? 'ada' : hedefDuvar; // dekor her zaman serbest yerleşir; televizyon duvara asılır
    if (m.duvar === 'ada') m.rot = TANIM[tip].sinif === 'dekor' ? 0 : 2;
    if (['sarkit', 'spot', 'plafonyer'].includes(tip)) m.y = P.oda.h - m.h;
    if (tip === 'davlumbaz_ada') { m.duvar = 'ada'; m.rot = 0; m.h = Math.max(300, P.oda.h - m.y); } // tavandan sarkar
    m.kulp = P.ayar.kulp || 'cubuk';
    if (ek) { Object.assign(m, ek); surguUyarla(m); }
    if (tip === 'kolon' || tip === 'girinti') m.h = P.oda.h;
    if (lambriMi(m)) m.h = Math.min(m.h, P.oda.h);
    yonAyarla(m);
    if (tip === 'kiris') m.y = P.oda.h - m.h;
    if (TANIM[tip].sinif === 'tesisat') { // tesisat hiçbir şeyle çakışmaz; üst üste binmesinler diye duvar boyunca aralıklı konur
      if (m.duvar === 'ada') m.duvar = 'arka';
      const ayni = P.moduller.filter(o => o.duvar === m.duvar && TANIM[o.tip].sinif === 'tesisat').length;
      m.x = Math.min(duvarBoyu(m.duvar, P.oda) - m.w, 300 + ayni * 250);
    } else if ((tip === 'tv' || tip === 'tv_panel') && tvYeri(P, m) || tip === 'sal_kitapmer' && merdivenYeri(P, m, hedefDuvar) || tip === 'sal_gizli' && gizliOturt(P, m, hedefDuvar) || tip === 'gen_baslik' && baslikYeri(P, m, hedefDuvar)) { // duvardaki TV dolabının üstüne ortalanır
    } else {
      // dolap: pencere önü, kapı önü ve açılma alanı, kolon ve tavan gözetilerek ilk uygun yere; uygun yer yoksa eski kuralla (uyarıyla) konur
      const yer = bosaOturt(P, m, m.duvar);
      if (yer) secenekUygula(m, yer);
      else { Object.assign(m, bosYerBul(m, P.moduller, P.oda)); yerYok = m.duvar !== 'ada' && ['alt', 'ust', 'boy'].includes(TANIM[tip].sinif); }
    }
    P.moduller.push(m);
    secili = m.id; secililer = new Set([m.id]); // yeni modül tek başına seçilir
  });
  if (yerYok) yerYokBildir();
  document.body.classList.remove('sayfa-tam'); // telefonda panel tam boydaysa yarıya iner: eklenen modül görünsün
}
// ---- Tıklanan yere oturtma: katalogdan seçilen modül, çizimde tıklanan duvara ya da zemine konur (oturt.js) ----
const modulImza = m => JSON.stringify([m.duvar, m.x, m.z, m.rot, m.y, m.w, m.h, m.d]);
// Yeni modülün ölçüleri hazır, yeri belirsiz hali
function modulSablonu(tip) {
  const m = yeniModul(tip);
  m.kulp = P.ayar.kulp || 'cubuk';
  if (['sarkit', 'spot', 'plafonyer'].includes(tip)) m.y = P.oda.h - m.h;
  if (tip === 'davlumbaz_ada') { m.rot = 0; m.h = Math.max(300, P.oda.h - m.y); } // tavandan sarkar
  if (tip === 'kolon' || tip === 'girinti') m.h = P.oda.h;
  if (lambriMi(m)) m.h = Math.min(m.h, P.oda.h);
  if (tip === 'kiris') m.y = P.oda.h - m.h;
  return m;
}
function katalogIsaretle() {
  for (const k of $('#katalog').querySelectorAll('.kart')) {
    const a = k.dataset.tip ? 't:' + k.dataset.tip : 'k:' + (k.querySelector('[data-kayit]')?.dataset.kayit || '');
    k.classList.toggle('bekliyor', !!bekleyen && a === bekleyen.anahtar);
  }
}
function yerSeritCiz() {
  const s = $('#yerSerit');
  s.hidden = !bekleyen;
  if (bekleyen) s.innerHTML = `<span><b>${kacis(bekleyen.ad)}</b> ${bekleyen.kopya ? 'hazır: konacağı yere tıklayın. Başka duvar ya da oda da olur.' : 'seçildi: koymak istediğiniz duvara ya da zemine tıklayın.'}</span>
    <span class="yerDugme"><button type="button" data-yer="oto" title="Ekleme yeri olarak seçili duvardaki ilk boş yere koyar (karta ikinci kez tıklamak da aynısını yapar)">Boş yere koy</button><button type="button" data-yer="vazgec" title="Esc">Vazgeç</button></span>`;
}
function yerlestirBitir() { bekleyen = null; sahne.yerIste(null); hayaletCiz(null); yerSeritCiz(); katalogIsaretle(); }
function yerlestirBasla(k) {
  if (bekleyen?.anahtar === k.anahtar) { const b = bekleyen; yerlestirBitir(); b.otomatik(); return; } // aynı karta ikinci tıklama: ilk boş yere koyar
  bekleyen = k;
  oneriKapat();
  sahne.yerIste(yerTiklandi, yerOnizle);
  document.body.classList.remove('sayfa-tam'); // telefonda panel tam boydaysa yarıya iner: çizim görünsün
  yerSeritCiz(); katalogIsaretle();
}
// İşaretçi gezerken: modülün oturacağı yer yarı saydam kutuyla gösterilir (yeşil: olduğu gibi, turuncu: ölçü ya da yer değişecek).
// Oturacağı yeri de döndürür: masaüstü düzenindeki plan ve görünüş aynı kutuyu çizer ({ kutu, duvar, degisir } ya da null)
function yerOnizle(nokta) {
  if (!bekleyen || !nokta) { sahne.hayalet(null); return null; }
  const m = bekleyen.sablon(), r = oturt(P, m, nokta), s = r.secenekler[0];
  if (!s) { sahne.hayalet(null); return null; }
  const yeni = { ...m, ...s.deg }, k = kutu(yeni, P.oda);
  sahne.hayalet(k, r.durum ? 0xd9a400 : 0x1f9d55); // sarı: ölçü ya da yer değişecek (turuncu artık vurgu rengi)
  return { kutu: k, duvar: yeni.duvar, degisir: !!r.durum };
}
function yerTiklandi(nokta) {
  if (!bekleyen) return;
  if (bekleyen.kopya) { const l = bekleyen.kopya; if (kopyaKoy(l, nokta)) yerlestirBitir(); return; }
  const m = bekleyen.sablon(), r = oturt(P, m, nokta), ad = bekleyen.ad;
  if (!r.secenekler.length) { bildir(r.mesaj || 'Buraya sığmıyor; başka bir yere tıklayın.', 7000); return; } // kip açık kalır
  yerlestirBitir();
  degistir(() => {
    secenekUygula(m, r.secenekler[0].deg);
    if (r.secenekler[0].deg.korYon == null) yonAyarla(m); // köşe ve kavis yönü seçenekte geliyorsa o geçerlidir
    P.moduller.push(m);
    if (m.duvar !== 'ada') hedefDuvar = m.duvar;
    secili = m.id; secililer = new Set([m.id]);
    oneriDurum = r.secenekler.length > 1 || r.durum ? { id: m.id, ad, secenekler: r.secenekler, aktif: 0, durum: r.durum, imza: modulImza(m) } : null;
  });
  oneriCiz();
}
function oneriCiz() {
  const k = $('#oneri'), o = oneriDurum;
  k.hidden = !o;
  if (!o) return;
  k.innerHTML = `<header><b>Ölçü önerileri</b><span>${kacis(o.ad)}</span><button type="button" data-oneri="kapat" aria-label="Önerileri kapat" title="Kapat">×</button></header>`
    + (o.durum ? `<p>${kacis(birimMetin(o.durum))}</p>` : '')
    + o.secenekler.map((s, i) => `<button type="button" class="${i === o.aktif ? 'aktif' : ''}" data-oneri="${i}"${i === o.aktif ? ' aria-pressed="true"' : ''}><b>${kacis(birimMetin(s.ad))}</b>${s.aciklama ? `<small>${kacis(birimMetin(s.aciklama))}</small>` : ''}</button>`).join('')
    + (o.secenekler.length > 1 ? '<small class="not">İşaretli olan geçerli. Ötekine tıklayınca modül o ölçüye ve yere geçer.</small>' : '');
}
function oneriKapat() { oneriDurum = null; const k = $('#oneri'); if (k) k.hidden = true; }
function oneriSec(i) {
  const o = oneriDurum, m = o && P.moduller.find(q => q.id === o.id), s = o?.secenekler[i];
  if (!m || !s) { oneriKapat(); return; }
  degistir(() => { secenekUygula(m, s.deg); if (s.deg.korYon == null) yonAyarla(m); if (m.duvar !== 'ada') hedefDuvar = m.duvar; o.aktif = i; o.imza = modulImza(m); });
  oneriCiz();
}
// Sürükleyip bırakılan dolap için öneri kutusu: hiçbir şey kendiliğinden değişmez, ilk seçenek "olduğu gibi kalsın"dır
function tasimaOner(h) {
  const m = P.moduller.find(o => o.id === h.id);
  if (!m || bekleyen || secililer.size > 1 || secili !== m.id) return;
  const r = tasimaOnerileri(P, m, h.x);
  if (!r) return;
  oneriDurum = { id: m.id, ad: TANIM[m.tip].ad, secenekler: r.secenekler, aktif: 0, durum: r.durum, imza: modulImza(m) };
  oneriCiz();
}
function duvarDoldur() {
  if (hedefDuvar === 'ada') return;
  const yeni = boslukDoldur(hedefDuvar, P, yeniModul);
  if (!yeni.length) { alert(DUVARLAR[hedefDuvar] + ' üzerinde dolap sığacak boş yer yok.'); return; }
  degistir(() => {
    for (const m of yeni) { m.kulp = P.ayar.kulp || 'cubuk'; P.moduller.push(m); }
    cakismalariGider(P, new Set(yeni.map(m => m.id))); // eklenenler kapının açılma alanına ya da eğimli tavana denk gelmesin
    secili = null;
  });
}
// Atölye standartları penceresi
// Depolama anahtarı işlevlerin içinde yazılı: bosProje() modül yüklenirken, bu satırlardan önce çağrılıyor.
const STANDART_ETIKET = {
  govde: 'Gövde levhası', arkalik: 'Arkalık', kapak: 'Kapak', bosluk: 'Kapak boşluğu (her kenarda)',
  baza: 'Baza yüksekliği', altGovde: 'Alt dolap gövde yüksekliği', altDerin: 'Alt ve boy dolap gövde derinliği',
  tezgah: 'Tezgah kalınlığı', tezgahTasma: 'Tezgah taşması (gövdeden öne)', ustKot: 'Üst dolap kotu', ustYuk: 'Üst dolap yüksekliği', ustDerin: 'Üst dolap gövde derinliği',
  ustHat: 'Genel yükseklik (dolap bitişi)', tac: 'Düz MDF taç yüksekliği',
  arkalikKanal: 'Arkalık bağlantısı', kanalArka: 'Kanal: arka kenardan', kanalDerin: 'Kanal derinliği',
};
function kayitliStandart() {
  try { const s = JSON.parse(localStorage.getItem('kurgu.standart.v1')); return s && typeof s === 'object' ? s : null; } catch { return null; }
}
function standartAc(degerler = standartAyarla(P.ayar.std, P.ayar.olcu)) {
  $('#standartAlan').innerHTML = Object.entries(STANDART_ETIKET).map(([ad, etiket]) => ad === 'arkalikKanal'
    ? `<label class="alan"><span>${etiket}</span><select name="${ad}"><option value="1"${degerler[ad] ? ' selected' : ''}>Kanallı (kanala girer)</option><option value="0"${degerler[ad] ? '' : ' selected'}>Çakma (arkadan çakılır)</option></select></label>`
    : `<label class="alan"><span>${etiket}</span><input type="number" name="${ad}" value="${degerler[ad]}" min="${STANDART_SINIR[ad][0]}" max="${STANDART_SINIR[ad][1]}" step="${ad === 'kanalArka' || ad === 'bosluk' ? 0.5 : 1}" required><em>mm</em></label>`).join('');
  formBirimle($('#standart form'));
  if (!$('#standart').open) { firmaAlanDoldur(); $('#standart').showModal(); }
}
function standartUygula(f) {
  const v = formMm(f), yeni = {};
  for (const ad of Object.keys(STANDART_ETIKET)) {
    const n = Number(v[ad]), [a, b] = STANDART_SINIR[ad];
    if (!(n >= a && n <= b)) { alert(`${STANDART_ETIKET[ad]} ${a}–${b} mm arasında olmalı.`); return false; }
    yeni[ad] = n;
  }
  const eskiKot = standartAyarla(P.ayar.std, P.ayar.olcu).ustKot;
  degistir(() => {
    P.ayar.std = yeni;
    // standart kotta duran üst dolaplar yeni kota taşınır; elle başka kota konmuş olanlara dokunulmaz
    if (yeni.ustKot !== eskiKot) for (const m of P.moduller) if (TANIM[m.tip].sinif === 'ust' && m.y === eskiKot) m.y = yeni.ustKot;
    standartAyarla(P.ayar.std, P.ayar.olcu);
    for (const m of P.moduller) if (tezgahUstuMu(m)) Object.assign(m, tezgahaOturt(m, P.moduller)); // tezgah kalınlığı değiştiyse dolap yine tezgaha oturur
  });
  firmaKaydet(v);
  if (v.varsayilan) { try { localStorage.setItem('kurgu.standart.v1', JSON.stringify(yeni)); esitAyarDegisti('standart'); } catch { /* depolama kapalı olabilir */ } }
  return true;
}

// Açıkta kalan sıra uçlarına yan panel, duvarla arada kalan dar boşluklara dolgu ekler
// Önce pencerede sorulur: hangi uçlara konacağı, kalınlığı ve derinliği kullanıcının seçimidir.
let panelAyar = { kalin: 18, derin: 'kapak', derinOzel: 600, bicim: 'duz', kavis: 300 }; // pencerede son yazılan ölçüler; tek tek eklenen paneller de bunu kullanır
try { const k = JSON.parse(localStorage.getItem('kurgu.panel.v1')); if (k && typeof k === 'object') panelAyar = { ...panelAyar, ...k }; } catch { /* depolama kapalı olabilir */ }
const panelDerin = govde => panelAyar.derin === 'govde' ? govde : panelAyar.derin === 'ozel' ? Math.max(50, Math.round(panelAyar.derinOzel) || 600) : govde + KAPAK_K;
let bitisAday = [];
function bitisEkle() {
  bitisCiz();
  $('#bitisPencere').showModal();
}
function bitisCiz(koru = null) {
  const bilgi = [];
  bitisAday = bitisParcalari(P, yeniModul, { kalin: panelAyar.kalin, derin: panelDerin, bilgi, kavis: panelAyar.bicim === 'kavis' ? panelAyar.kavis : 0 });
  const yuk = m => m.y >= 1000 ? 'üst sıra' : m.h > 1500 ? 'boy dolap' : 'alt sıra';
  $('#bitisListe').innerHTML = (bitisAday.length ? bitisAday.map((m, i) => {
    const ters = m.duvar === 'sol' || m.duvar === 'on', sag = (bilgi[i].uc === 'son') !== ters; // duvara odanın içinden bakınca
    return `<label class="onay"><input type="checkbox" data-bitis="${i}"${koru && !koru.has(bilgi[i].ad) ? '' : ' checked'}> <span><b>${DUVARLAR[m.duvar]}, ${yuk(m)}</b> · ${m.tip === 'dolgu' ? 'dolap ile duvar arasına dolgu' : `${sag ? 'sağ' : 'sol'} uca ${m.tip === 'kapama_kavis' ? 'kavisli kapama' : 'harici yan panel'}`} <small>${birimMetin(`${m.w} × ${m.h} × ${m.d} mm`)}</small></span></label>`;
  }).join('') : '<p class="ipucu">Açıkta kalan uç yok: sıra uçları duvara ya da başka bir dolaba dayanıyor. Tek bir dolabın yanına, altına ya da üstüne panel koymak için dolabı seçip sağdaki “Panel ekle” düğmelerini kullanın.</p>')
    + `<h3>Panel ölçüsü</h3><div class="form ikili">${secim('bp.bicim', 'Biçimi', panelAyar.bicim, { duz: 'Düz panel', kavis: 'Kavisli kapama' })}${panelAyar.bicim === 'kavis' ? sayi('bp.kavis', 'Kavis genişliği', panelAyar.kavis, { min: 60 }) : ''}${sayi('bp.kalin', 'Kalınlık', panelAyar.kalin, { step: 1, min: 3 })}${secim('bp.derin', 'Derinlik', panelAyar.derin, { kapak: 'Kapağı da örtsün', govde: 'Gövdeyle aynı', ozel: 'Ölçü yaz' })}`
    + (panelAyar.derin === 'ozel' ? sayi('bp.derinOzel', 'Panel derinliği', panelAyar.derinOzel, { min: 50 }) : '') + '</div>';
  bitisAday.bilgi = bilgi;
}
function bitisAyarDegis(el) {
  const ad = el.dataset.a.slice(3), v = el.dataset.mm ? Math.round(kutudan(el.value)) : el.value;
  if (el.dataset.mm && !(v >= 3)) return bitisCiz();
  panelAyar = { ...panelAyar, [ad]: ad === 'kalin' ? Math.min(100, v) : ad === 'kavis' ? Math.max(60, Math.min(900, v)) : v };
  try { localStorage.setItem('kurgu.panel.v1', JSON.stringify(panelAyar)); } catch { /* depolama kapalı olabilir */ }
  const isaretli = new Set([...document.querySelectorAll('#bitisListe [data-bitis]')].filter(k => k.checked).map(k => bitisAday.bilgi[k.dataset.bitis].ad));
  bitisCiz(isaretli);
}
function bitisUygula() {
  const yeni = [...document.querySelectorAll('#bitisListe [data-bitis]')].filter(k => k.checked).map(k => bitisAday[k.dataset.bitis]);
  if (!yeni.length) return;
  degistir(() => { P.moduller.push(...yeni); secili = null; });
  bildir(`${yeni.length} bitiş parçası eklendi. Birini seçince kalınlığını, derinliğini ve yerini değiştirebilirsiniz.`, 6000);
}

// Seçili dolabın (ya da yan yana seçili dolapların) yanına, altına veya üstüne panel koyar. yon: sol | sag (odanın içinden bakınca) | alt | ust
function panelEkle(yon) {
  const ana = seciliModul();
  if (!ana) return;
  if (ana.duvar === 'ada') { alert('Adadaki dolaplar için Görünüm sekmesindeki “Ada paneli” seçeneğini kullanın.'); return; }
  const grup = seciliModuller().filter(m => m.duvar === ana.duvar && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif) && !PANEL_TIP.has(m.tip));
  if (!grup.length) return;
  const x0 = Math.min(...grup.map(m => m.x)), x1 = Math.max(...grup.map(m => m.x + m.w)), y0 = Math.min(...grup.map(m => m.y)), y1 = Math.max(...grup.map(m => m.y + m.h));
  const kav = (yon === 'sol' || yon === 'sag') && panelAyar.bicim === 'kavis', k = kav ? panelAyar.kavis : panelAyar.kalin, d = panelDerin(Math.max(...grup.map(m => m.d))), kom = grup[0], ortak = { duvar: ana.duvar, kulp: 'yok', kapakRenk: kom.kapakRenk, d };
  const yeni = [];
  let daralt = null;
  if (yon === 'sol' || yon === 'sag') {
    const bas = (yon === 'sol') !== (ana.duvar === 'sol' || ana.duvar === 'on'); // duvar ekseninde başta mı
    const p = { ...yeniModul(kav ? 'kapama_kavis' : 'panel_yan'), ...ortak, w: k, h: y1 - y0, y: y0, x: Math.round(bas ? x0 - k : x1), ...(kav ? { korYon: yon } : null) };
    if (!serbestMi(p, P.moduller, P.oda)) {
      const uc = grup.find(m => bas ? m.x === x0 : m.x + m.w === x1);
      if (uc.w - k < 150 || !serbestMi({ ...p, x: Math.round(bas ? x0 : x1 - k) }, P.moduller.filter(m => !grup.includes(m)), P.oda)) { alert('Bu yanda panel için yer yok: orada başka bir öğe var.'); return; }
      if ( !confirm(birimMetin(`Bu yanda panel için yer yok. ${TANIM[uc.tip].ad} ${uc.w} mm yerine ${uc.w - k} mm yapılıp panel araya konsun mu?`))) return;
      daralt = { m: uc, x: bas ? uc.x + k : uc.x }; p.x = Math.round(bas ? x0 : x1 - k);
    }
    yeni.push(p);
  } else {
    if (yon === 'alt' && y0 < k) { alert('Dolap yerde duruyor; altına panel sığmaz. Dolabı yukarı alın ya da üst dolabı seçin.'); return; }
    if (yon === 'ust' && grup.some(m => TANIM[m.tip].tezgah)) { alert('Bu dolabın üstünde tezgah var; üst panel üst ve boy dolaplara konur.'); return; }
    const n = Math.ceil((x1 - x0) / 2780); // tam boy levhadan uzun panel eşit parçalara bölünür
    for (let i = 0; i < n; i++) {
      const a = Math.round(x0 + (x1 - x0) * i / n), b = Math.round(x0 + (x1 - x0) * (i + 1) / n);
      yeni.push({ ...yeniModul('panel_yatay'), ...ortak, x: a, w: b - a, h: k, y: yon === 'alt' ? y0 - k : y1 });
    }
    if (yeni.some(p => !serbestMi(p, P.moduller, P.oda))) { alert(`${yon === 'alt' ? 'Altında' : 'Üstünde'} panel için yer yok: orada başka bir öğe var.`); return; }
  }
  degistir(() => { if (daralt) { daralt.m.w -= k; daralt.m.x = daralt.x; surguUyarla(daralt.m); } P.moduller.push(...yeni); });
  bildir(`${kav ? 'Kavisli kapama' : 'Panel'} eklendi (${olcB(k)}). Ölçüsünü değiştirmek için panele tıklayın.`, 4500);
}
const panelBlok = liste => !liste.some(m => m.duvar !== 'ada' && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif) && !PANEL_TIP.has(m.tip)) ? '' : `<div class="blok"><h3>Panel ekle</h3>
  <div class="dugmeler iki"><button type="button" data-is="panelSol" title="Harici yan (kapama) paneli: dolabın sol yanına">Sol yanına</button><button type="button" data-is="panelSag" title="Harici yan (kapama) paneli: dolabın sağ yanına">Sağ yanına</button>
  <button type="button" data-is="panelAlt" title="Dolabın altına boydan boya yatay panel; birkaç dolap seçiliyse hepsinin altına tek panel">Altına</button><button type="button" data-is="panelUst" title="Dolabın üstüne yatay panel">Üstüne</button></div>
  ${secim('panelBicim', 'Yan panelin biçimi', panelAyar.bicim, { duz: 'Düz panel', kavis: 'Kavisli kapama' })}${panelAyar.bicim === 'kavis' ? `<label class="alan"><span>Kavis genişliği</span><input type="number" data-a="panelKavis" data-mm="1" value="${kutuDeger(panelAyar.kavis)}" min="${kutuAdim(60)}" step="${kutuAdim(10)}"><em>${birim()}</em></label>` : ''}
  <label class="alan"><span>Panel kalınlığı</span><input type="number" data-a="panelKalin" data-mm="1" value="${kutuDeger(panelAyar.kalin)}" min="${kutuAdim(3)}" step="${kutuAdim(1)}"><em>${birim()}</em></label></div>`;

// Kertik (kolon, kiriş): bırakılacak boşluk. Dolabın kendi payı yoksa projenin payı kullanılır
function kertikBlok(m) {
  const var_ = engeller(m, P).length > 0;
  if (!var_ && !m.kertmeYok) return '';
  if (m.kertmeYok) return `<div class="blok"><h3>Kertik</h3>${secim('kertmeYok', 'Kolona göre', 1, { 0: 'Kendiliğinden kes', 1: 'Kesme (kertiksiz)' })}</div>`;
  const g = kertmePayi(m, P);
  return `<div class="blok"><h3>Kertik</h3>${secim('kertmeYok', 'Kolona göre', 0, { 0: 'Kendiliğinden kes', 1: 'Kesme (kertiksiz)' })}
    <p class="ipucu kisa">Kolon ya da kiriş ile dolap arasında bırakılacak boşluk:</p>
    ${sayi('kertme.x', 'Yanda', g.x, { step: 1 })}${sayi('kertme.z', 'Derinlikte', g.z, { step: 1 })}${sayi('kertme.y', 'Yükseklikte', g.y, { step: 1 })}
    <div class="dugmeler iki"><button type="button" data-is="kertmeHepsi" title="Bu boşluğu projedeki bütün dolaplarda ve tezgahta kullanır">Hepsinde kullan</button>${m.kertmePay ? '<button type="button" data-is="kertmeSifirla" title="Bu dolabın kendi payını kaldırır">Proje payına dön</button>' : ''}</div>
    ${kertmeOlculeri(m, P).map(k => `<p class="kertmeNotu"><b>Kesilecek:</b> ${k.metin}</p>`).join('')}</div>`;
}

// Genel yükseklik: üst ve boy dolapların üst kenarı tek hatta toplanır, buzdolabının üstü dolapla kapatılır.
// yalniz verilirse yalnızca o buzdolabının üstü işlenir.
function genelHizala(yalniz = null) {
  const hat = Math.min(UST_HAT, P.oda.h - (P.ayar.asmaTavan ? 150 : 0));
  const sonuc = yukseklikHizala(P, yeniModul, hat, yalniz);
  sonuc.eklenen = sonuc.eklenen.filter(m => serbestMi(m, P.moduller, P.oda)); // üstünde başka bir şey varsa eklenmez
  if (!sonuc.degisen.length && !sonuc.eklenen.length) {
    const nerede = ' Genel yüksekliği "Atölye standartları" penceresinden değiştirebilirsiniz.';
    alert((yalniz ? 'Buzdolabının üstüne dolap sığmıyor ya da üstü zaten dolu.' : `Bütün dolaplar zaten ${hat} mm genel yüksekliğinde.`) + nerede);
    return;
  }
  let duzeltme = null;
  degistir(() => {
    hizalamayiUygula(P, sonuc);
    duzeltme = cakismalariGider(P, new Set([...sonuc.degisen.map(d => d.id), ...sonuc.eklenen.map(m => m.id)])); // eğimli tavana taşan olursa kısalt
    if (!yalniz) secili = null;
  });
  if (duzeltme?.toplam) setTimeout(() => alert(giderOzeti(duzeltme)), 30);
}

// Üst ve boy dolapların üstünü tavana kadar tepe dolabıyla kapatır
function tavanaTamamla() {
  const yeni = [];
  for (const m of P.moduller) {
    const t = TANIM[m.tip];
    if (!(t.sinif === 'ust' || t.sinif === 'boy') || m.tip.startsWith('davlumbaz') || m.tip === 'boy_egik') continue;
    const ust = m.y + m.h, kalan = P.oda.h - (P.ayar.asmaTavan ? 150 : 0) - ust; // asma tavan varsa onun altına kadar
    if (kalan < 150) continue;
    const lk = m.tip === 'ust_lkose';
    const tepe = { ...(lk ? m : yeniModul('ust_tepe')), id: yeniKimlik(), duvar: m.duvar, x: m.x, z: m.z, rot: m.rot,
      w: m.w, d: lk ? m.d : Math.min(m.d, ALT_DERIN), y: ust, h: kalan, kulp: m.kulp, kapakRenk: m.kapakRenk, govdeRenk: m.govdeRenk };
    if (!lk) { tepe.kapak = m.w >= 700 ? 2 : 1; tepe.mentese = m.mentese; }
    if (serbestMi(tepe, [...P.moduller, ...yeni], P.oda)) yeni.push(tepe);
  }
  if (!yeni.length) { alert('Tavana kadar tamamlanacak dolap bulunamadı.'); return; }
  degistir(() => { P.moduller.push(...yeni); cakismalariGider(P, new Set(yeni.map(m => m.id))); secili = null; });
}

// Uyarı çubuğundaki "Çakışmaları gider": pencere, kapı ve tavanla ilgili bütün çakışmaları düzeltir
const GIDERILIR = new Set(['pencerenin önünde', 'kapının önünde', 'kapının açılma alanında', 'sürgülü kapının kayma alanında', 'eğimli tavana sığmıyor', 'asma tavana sığmıyor', 'tavandan yüksek']);
function hepsiniGider() {
  let s = null;
  degistir(() => { s = cakismalariGider(P); secili = null; });
  setTimeout(() => alert(s.toplam ? giderOzeti(s) : 'Kendiliğinden giderilebilecek çakışma bulunamadı.'), 30);
}

// Yeni proje sihirbazı
function sihirbazDuzen() { // gardırop, vestiyer ve banyoda düzen seçimi; ada yalnızca mutfakta
  const d = $('#sihirbaz'), tip = d.querySelector('[name=tip]:checked')?.value, s = DUZENLER[tip], el = d.querySelector('[name=duzen]');
  el.innerHTML = Object.entries(s || {}).map(([k, v]) => `<option value="${k}">${v}</option>`).join('');
  el.closest('label').hidden = !s;
  d.querySelector('[name=ada]').closest('label').hidden = !['duz', 'l', 'u', 'paralel'].includes(tip);
  d.querySelector('[name=tezgahUstu]').closest('label').hidden = !['duz', 'l', 'u', 'paralel'].includes(tip);
  d.querySelector('[name=aksesuar]').closest('label').hidden = !DONATILIR.has(tip);
  const tavan = d.querySelector('[name=h]'); tavan.min = kutuDeger(tip === 'karavan' ? 1800 : 2000); // karavanın iç yüksekliği evden azdır
}
let sihirbazAyni = false; // yerinde ölçüden sonra: dolaplar açık odaya, ölçülen öğeler korunarak yerleşir
function sihirbazAc(odaOlarak = false, tip = '', ayni = false) {
  const d = $('#sihirbaz');
  sihirbazAyni = ayni;
  d.querySelector('[name=odaOlarak]').closest('label').hidden = ayni;
  d.querySelector('[name=koru]').closest('label').hidden = ayni;
  d.querySelector('[name=odaAd]').closest('label').hidden = ayni;
  $('#sihYerinde').hidden = ayni; $('#cumleDurum').hidden = true;
  if (tip) d.querySelector(`[name=tip][value="${tip}"]`).checked = true;
  sihirbazDuzen();
  d.querySelector('[name=odaOlarak]').checked = odaOlarak;
  d.querySelector('[name=koru]').checked = !odaOlarak;
  d.querySelector('[name=odaAd]').value = '';
  d.querySelector('h2').textContent = ayni ? 'Dolap yerleşimi' : odaOlarak ? 'Yeni oda' : 'Yeni çizim';
  if (ayni) d.querySelector('[name=koru]').checked = true;
  d.querySelector('[name=w]').value = P.oda.w;
  d.querySelector('[name=d]').value = P.oda.d;
  d.querySelector('[name=h]').value = P.oda.h;
  for (const ad of ['w', 'd', 'h']) d.querySelector(`[name=${ad}]`).value = kutuDeger(P.oda[ad]);
  formBirimle(d);
  for (const ad of ['w', 'd', 'h']) d.querySelector(`[name=${ad}]`).value = kutuDeger(P.oda[ad]);
  d.showModal();
}
function sihirbazUygula(f) {
  const v = formMm(f);
  const w = Number(v.w), dd = Number(v.d), h = Number(v.h);
  if (!(w >= 1200 && dd >= 1200 && h >= (v.tip === 'karavan' ? 1800 : 2000))) { alert(`Oda ölçüleri en az 1200 × 1200 mm, tavan en az ${v.tip === 'karavan' ? 1800 : 2000} mm olmalı.`); return false; }
  let notlar = [], takilan = 0;
  const donat = !!v.aksesuar && DONATILIR.has(v.tip);
  const yerlesimAdi = v.tip === 'bos' ? '' : YERLESIMLER[v.tip].replace(/ \(.*/, '');
  // Sihirbazda girilen yeni pencere ve kapı: duvara sığacak biçimde sınırlanır
  const girilen = [];
  const sinirla = (m, boy) => { m.w = Math.min(m.w, boy); m.x = Math.max(0, Math.min(Math.round(m.x), boy - m.w)); return m; };
  if (v.penDuvar) girilen.push(sinirla({ ...yeniModul('pencere'), duvar: v.penDuvar, x: Number(v.penX) || 0, w: Math.max(300, Number(v.penW) || 1200),
    y: Math.min(Math.max(0, Number(v.penY) || 1000), h - 400), h: Math.min(1200, h - 200 - Math.min(Math.max(0, Number(v.penY) || 1000), h - 400)) }, duvarBoyu(v.penDuvar, { w, d: dd })));
  if (v.kapDuvar) girilen.push(sinirla({ ...yeniModul('kapi'), duvar: v.kapDuvar, x: Number(v.kapX) || 0, h: Math.min(2100, h) }, duvarBoyu(v.kapDuvar, { w, d: dd })));
  const duzenle = hedef => { // dolaplar pencere, kapı ve tavana göre düzenlenir
    const n = akilliPlanla(hedef);
    if (n.length) notlar.push('Odadaki pencere, kapı ve tavana göre düzenlendi:', ...n.slice(0, 9).map(x => '• ' + x), ...(n.length > 9 ? [`… ve ${n.length - 9} değişiklik daha`] : []));
  };
  const tezgahUstu = hedef => { // seçilen çeşit, dolaplar son yerini aldıktan sonra üst sıraya yerleşir
    if (!v.tezgahUstu || !['duz', 'l', 'u', 'paralel'].includes(v.tip)) return;
    if (tezgahUstuKur(hedef, v.tezgahUstu)) return;
    if (v.tezgahUstu === 'ust_tz_surgu' && tezgahUstuKur(hedef, 'ust_tz_kapak')) notlar.push('Sürme kapaklı dolap en az 700 mm boş tezgah ister; yerine kapaklı tezgah üstü dolap kondu.');
    else notlar.push('Tezgah üstü dolap konmadı: evye ve ocaktan uzakta yeterli tezgah kalmadı.');
  };
  degistir(() => {
    if (sihirbazAyni) { // yerinde ölçülen oda: proje, müşteri ve iş bilgisi aynı kalır; ölçülen öğeler korunur
      const korunan = P.moduller.filter(m => ['yapi', 'tesisat'].includes(TANIM[m.tip].sinif) && m.duvar !== 'ada');
      P.oda = { w, d: dd, h };
      P.moduller = [];
      notlar = mutfakOlustur({ tip: v.tip, duzen: v.duzen, ada: !!v.ada, aksesuar: donat }, P);
      P.moduller.push(...korunan, ...girilen);
      duzenle(P);
      tezgahUstu(P);
    } else if (v.odaOlarak) { // açık projeye yeni oda: diğer odalar yerinde kalır
      odaEkle(P, v.odaAd || yerlesimAdi, { w, d: dd, h });
      notlar = mutfakOlustur({ tip: v.tip, duzen: v.duzen, ada: !!v.ada, aksesuar: donat }, P);
      P.moduller.push(...girilen);
      if (girilen.length) duzenle(P);
      tezgahUstu(P);
    } else {
      const yeni = bosProje();
      projeAyarla(yeni.ayar); // dolaplar yeni projenin standardındaki ölçülerle gelsin
      yeni.oda = { w, d: dd, h };
      yeni.ad = v.tip === 'bos' ? 'Yeni mutfak' : yerlesimAdi + (v.ada && !DUZENLER[v.tip] ? ' + ada' : '');
      // Odanın kendisi korunur: kapı, pencere, kolon, kiriş, niş, tesisat noktaları ve tavan ayarları yeni çizime taşınır
      const korunan = v.koru ? P.moduller.filter(m => ['yapi', 'tesisat'].includes(TANIM[m.tip].sinif) && m.duvar !== 'ada'
        && m.x >= 0 && m.x + m.w <= duvarBoyu(m.duvar, yeni.oda) && m.y + m.h <= h).map(m => ({ ...m })) : [];
      if (v.koru) { yeni.ayar.egim = P.ayar.egim ? { ...P.ayar.egim } : null; yeni.ayar.asmaTavan = P.ayar.asmaTavan || 0; }
      notlar = mutfakOlustur({ tip: v.tip, duzen: v.duzen, ada: !!v.ada, aksesuar: donat }, yeni);
      yeni.moduller.push(...korunan, ...girilen);
      if (korunan.length || girilen.length || yeni.ayar.egim || yeni.ayar.asmaTavan) duzenle(yeni);
      tezgahUstu(yeni);
      if (String(v.odaAd || '').trim()) odaAdlandir(yeni, 0, v.odaAd);
      P = yeni;
    }
    if (donat) takilan = P.moduller.reduce((t, m) => t + aksDonat(m, true), 0);
    secili = null; $('#oda').dataset.yenile = '1';
  });
  sahne.kamera('3b');
  if (donat) bildir(takilan ? `${takilan} aksesuar takıldı, liste tutarı ${tl(P.moduller.reduce((t, m) => t + (AGACLI.has(m.tip) ? modulAksesuarlari(m).reduce((s, x) => s + x.it.f, 0) : 0), 0))}. “▶ Aksesuar” düğmesi hareketli gösterir.` : 'Bu ölçülere uyan aksesuar bulunamadı; dolaplar aksesuarsız kuruldu.');
  if (notlar.length) setTimeout(() => alert(notlar.join('\n')), 50);
  return true;
}

// Tek cümleden bütün mutfak. sec: { w, d, h, koru, odaOlarak, odaAd, ayni } (sihirbazdaki seçimler). Dönen: hata yazısı ya da ''
function cumleUygula(soz, sec = {}) {
  const q = cumleCoz(soz); if (!q) return 'Cümleden mutfak çıkaramadım. Örneğin “Düz mutfak, duvar 3 metre, evye solda, fırın ocağın altında” yazın.';
  const oda = { w: q.w || sec.w || P.oda.w, d: q.d || sec.d || P.oda.d, h: q.h || sec.h || P.oda.h };
  if (!(oda.w >= 1200 && oda.d >= 1200 && oda.h >= 2000 && oda.w <= 15000 && oda.d <= 15000 && oda.h <= 6000)) return `Ölçüler uygun değil: duvar ${olcB(oda.w)}, derinlik ${olcB(oda.d)}, tavan ${olcB(oda.h)}. Duvar ve derinlik 1,2–15 m, tavan 2–6 m olmalı.`;
  let notlar = [];
  const korunan = l => l.filter(m => ['yapi', 'tesisat'].includes(TANIM[m.tip].sinif) && m.duvar !== 'ada' && m.x >= 0 && m.x + m.w <= duvarBoyu(m.duvar, oda) && m.y + m.h <= oda.h);
  degistir(() => {
    if (sec.ayni) { P.oda = oda; P.moduller = korunan(P.moduller); notlar = cumledenKur(q, P); }
    else if (sec.odaOlarak) { odaEkle(P, sec.odaAd || 'Mutfak', oda); notlar = cumledenKur(q, P); }
    else {
      const yeni = bosProje(); projeAyarla(yeni.ayar); yeni.oda = oda; yeni.ad = cumleOzeti(q, oda).split(',')[0];
      if (sec.koru) { yeni.moduller = korunan(P.moduller).map(m => ({ ...m })); yeni.ayar.egim = P.ayar.egim ? { ...P.ayar.egim } : null; yeni.ayar.asmaTavan = P.ayar.asmaTavan || 0; }
      notlar = cumledenKur(q, yeni); if (String(sec.odaAd || '').trim()) odaAdlandir(yeni, 0, sec.odaAd); P = yeni;
    }
    secili = null; $('#oda').dataset.yenile = '1';
  });
  sahne.kamera('3b'); bildir(`Kuruldu: ${cumleOzeti(q, oda)}${q.w ? '' : ' (ölçü söylenmedi, odanınki alındı)'}. Beğenmezseniz geri alın.`);
  if (notlar.length) setTimeout(() => alert(notlar.slice(0, 12).join('\n')), 50);
  return '';
}
function cumleKur() {
  const d = $('#sihirbaz'), v = formMm(d.querySelector('form')), h = cumleUygula($('#cumleYaz').value, { w: Number(v.w), d: Number(v.d), h: Number(v.h), koru: !!v.koru, odaOlarak: !!v.odaOlarak, odaAd: v.odaAd, ayni: sihirbazAyni });
  $('#cumleDurum').hidden = !h; $('#cumleDurum').textContent = h; if (!h) d.close();
}

const seciliModuller = () => P.moduller.filter(m => secililer.has(m.id));

// Köşe ve kavis tarafını duvara göre ayarla: köşe dolabında köşe arka köşede, kavisli dolapta kavis serbest uçta
function yonAyarla(m) {
  if (m.tip.endsWith('_lkose')) m.korYon = m.duvar === 'sol' || m.duvar === 'on' ? 'sag' : 'sol';
  if (/kavis|_uc$/.test(m.tip)) m.korYon = m.duvar === 'sol' ? 'sol' : 'sag';
}

// Çoklu seçimde sürükleme: tutulan modülle aynı yerdeki (aynı duvar ya da ada) seçili modüller birlikte kayar.
// Seçili olmayanlarla çakışacaksa ya da duvardan taşacaksa hareket yapılmaz.
let kilitSoylendi = false;
// Aynı duvardaki seçimin birlikte sola ve sağa kayabileceği en büyük uzaklık (mm). Bugün üst üste binen modül varsa null.
function serbestPay(liste) {
  const ids = new Set(liste.map(o => o.id)), dis = { oda: P.oda, moduller: P.moduller.filter(o => !ids.has(o.id)) };
  let sol = Infinity, sag = Infinity;
  for (const o of liste) {
    if (o.duvar === 'ada') return null;
    const ar = bosAraliklar(o.duvar, dis, o).find(([a, b]) => a <= o.x + 0.6 && b >= o.x + o.w - 0.6);
    if (!ar) return null;
    sol = Math.min(sol, o.x - ar[0]); sag = Math.min(sag, ar[1] - o.x - o.w);
  }
  return { sol: Math.max(0, Math.round(sol)), sag: Math.max(0, Math.round(sag)) };
}
// Seçimi duvar boyunca kaydırır. mm: eksi sola, artı sağa; sonsuz: komşuya ya da duvara dayanana kadar
function yanaKaydir(mm) {
  const liste = seciliModuller(), duvarlar = new Set(liste.map(o => o.duvar));
  if (!liste.length) return;
  if (duvarlar.size > 1 || duvarlar.has('ada')) { if (Number.isFinite(mm)) kaydir(mm, 0); else bildir('Yaslamak için aynı duvardaki dolapları seçin.', 5000); return; }
  if (liste.some(o => o.kilit)) { bildir('Seçilenlerden birinin yeri kilitli; kilidi Konum bölümünden açın.', 5000); return; }
  const s = serbestPay(liste);
  if (!s) { if (Number.isFinite(mm)) kaydir(mm, 0); else bildir('Seçilenlerden biri başka bir modülle üst üste; önce onu ayırın.', 5000); return; }
  const dx = Math.max(-s.sol, Math.min(s.sag, mm));
  if (!dx) { bildir(mm < 0 ? 'Bu yönde yer yok: solunda duvar ya da dolap var.' : 'Bu yönde yer yok: sağında duvar ya da dolap var.', 4000); return; }
  degistir(() => { for (const o of liste) o.x = Math.round(o.x + dx); });
  if (Number.isFinite(mm) && dx !== mm) bildir(`${olcB(Math.abs(dx))} kaydı; sonra komşuya dayandı.`, 4000);
}
// Seçili modülün duvarındaki sıranın hepsini seçer: yerdekiler ya da asılı duranlar
function siraSec(hepsi = false) {
  const m = seciliModul();
  if (!m) return;
  const dolap = o => ['alt', 'ust', 'boy'].includes(TANIM[o.tip].sinif);
  const l = P.moduller.filter(o => o.duvar === m.duvar && dolap(o) && !gizliler().has(o.id) && (hepsi || o.y < m.y + m.h && o.y + o.h > m.y));
  if (l.length < 2) { bildir('Bu duvarda seçilecek başka dolap yok.', 4000); return; }
  secililer = new Set(l.map(o => o.id)); secililer.add(m.id); $('#ozellik').dataset.id = ''; guncelle();
}
const kaydirHtml = liste => cevirHtml(liste) + kaydirSatirHtml(liste);
const kaydirSatirHtml = liste => { // kaydırma düğmeleri: tek modülde ve toplu seçimde aynı
  const duvarda = liste.every(o => o.duvar !== 'ada' && o.duvar === liste[0].duvar);
  return `<div class="kaydirSatir"><button type="button" data-is="kaySol" title="Yazılan ölçü kadar sola kaydırır">◀</button><input type="number" id="kayAdim" aria-label="Kaydırma adımı" value="${kutuDeger(kayAdim)}" step="${kutuAdim(10)}" min="0"><em>${birim()}</em><button type="button" data-is="kaySag" title="Yazılan ölçü kadar sağa kaydırır">▶</button></div>`
    + (duvarda ? `<div class="dugmeler iki"><button type="button" data-is="yaslaSol" title="Soldaki komşuya ya da duvara dayanana kadar kaydırır">⇤ Sola yasla</button><button type="button" data-is="yaslaSag" title="Sağdaki komşuya ya da duvara dayanana kadar kaydırır">Sağa yasla ⇥</button></div>` : '');
};
let kayAdim = 100;
function grupTasi(m, istenen) {
  const grup = seciliModuller().filter(o => o.duvar === m.duvar);
  const ada = m.duvar === 'ada';
  let dx = Math.round(istenen.x - m.x); const dz = ada ? Math.round((istenen.z ?? m.z) - m.z) : 0;
  if (!dx && !dz) return;
  if (grup.some(o => o.kilit)) { if (!kilitSoylendi) { kilitSoylendi = true; bildir('Seçilenlerden birinin yeri kilitli; kilidi Konum bölümünden açın.', 5000); } return; }
  if (!ada) { // komşuya ya da duvara 40 mm kala yapışır; fazla sürüklenirse dayandığı yerde kalır
    const s = serbestPay(grup);
    if (s) { dx = Math.max(-s.sol, Math.min(s.sag, dx)); if (Math.abs(dx - s.sag) <= 40) dx = s.sag; else if (Math.abs(dx + s.sol) <= 40) dx = -s.sol; if (!dx) return; }
  }
  const idler = new Set(grup.map(o => o.id));
  const digerleri = P.moduller.filter(o => !idler.has(o.id));
  const dene = (ddx, ddz) => {
    const adaylar = grup.map(o => ({ ...o, x: o.x + ddx, z: (o.z || 0) + ddz }));
    const boy = ada ? 0 : duvarBoyu(m.duvar, P.oda);
    for (const a of adaylar) {
      if (ada) { const k = kutu(a, P.oda); if (k.x0 < 0 || k.z0 < 0 || k.x1 > P.oda.w || k.z1 > P.oda.d) return false; }
      else if (a.x < 0 || a.x + a.w > boy) return false;
      if (!serbestMi(a, digerleri, P.oda)) return false;
    }
    grup.forEach((o, i) => { o.x = adaylar[i].x; if (ada) o.z = adaylar[i].z; });
    return true;
  };
  if (dene(dx, dz) || (ada && (dene(dx, 0) || dene(0, dz)))) guncelle();
}
function modulSil() {
  if (!secili) return;
  degistir(() => { P.moduller = P.moduller.filter(m => !secililer.has(m.id)); secili = null; });
}
function modulCogalt() {
  const liste = seciliModuller();
  if (!liste.length) return;
  degistir(() => {
    const yeni = new Set();
    for (const m of liste) {
      const k = { ...m, id: yeniKimlik() };
      Object.assign(k, bosYerBul(k, P.moduller, P.oda));
      P.moduller.push(k);
      yeni.add(k.id); secili = k.id;
    }
    secililer = yeni;
  });
}
// Pano: kopyalanan modüller. Oda ya da proje değişse de kalır; yapıştırınca açık odada boş yere oturur.
let pano = [];
function modulKopyala() {
  const liste = seciliModuller();
  if (liste.length) pano = liste.map(m => JSON.parse(JSON.stringify(m)));
  return liste.length;
}
function modulYapistir() {
  if (!pano.length) return;
  degistir(() => {
    const yeni = new Set();
    for (const m of pano) {
      const k = { ...JSON.parse(JSON.stringify(m)), id: yeniKimlik() };
      if (k.duvar !== 'ada' && k.x + k.w > duvarBoyu(k.duvar, P.oda)) k.x = 0;
      Object.assign(k, bosYerBul(k, P.moduller, P.oda));
      P.moduller.push(k);
      yeni.add(k.id); secili = k.id;
    }
    secililer = yeni;
  });
}
// Kopyaları gösterilen yere koyar: en soldaki tıklanan noktaya oturur, ötekiler ona göre aynı uzaklıkta kalır
function kopyaKoy(liste, nokta) {
  const kop = liste.map(m => ({ ...JSON.parse(JSON.stringify(m)), id: yeniKimlik(), kilit: 0 })).sort((a, b) => a.x - b.x || a.y - b.y), ana = kop[0], ilk = { ...ana };
  const r = oturt(P, ana, nokta), s = r.secenekler.find(o => (o.deg.w ?? ana.w) === ana.w && (o.deg.h ?? ana.h) === ana.h && (o.deg.d ?? ana.d) === ana.d) || (kop.length === 1 ? r.secenekler[0] : null);
  if (!s) { bildir(r.mesaj || 'Buraya sığmıyor; başka bir yere tıklayın.', 7000); return false; }
  let kayan = 0;
  degistir(() => {
    secenekUygula(ana, s.deg); if (s.deg.korYon == null) yonAyarla(ana);
    P.moduller.push(ana);
    for (const k of kop.slice(1)) {
      k.duvar = ana.duvar; if (ana.rot != null) k.rot = ana.rot;
      k.x = Math.round(ana.x + k.x - ilk.x); if (k.duvar === 'ada') k.z = Math.round((ana.z || 0) + (k.z || 0) - (ilk.z || 0));
      yonAyarla(k);
      if (k.x < 0 || (k.duvar !== 'ada' && k.x + k.w > duvarBoyu(k.duvar, P.oda)) || !serbestMi(k, P.moduller, P.oda)) { Object.assign(k, bosYerBul(k, P.moduller, P.oda)); kayan++; }
      P.moduller.push(k);
    }
    if (ana.duvar !== 'ada') hedefDuvar = ana.duvar;
    secili = ana.id; secililer = new Set(kop.map(k => k.id)); $('#ozellik').dataset.id = '';
  });
  if (kayan) bildir(`${kayan} modül aynı düzende sığmadı, en yakın boş yere kondu.`, 7000);
  return true;
}
// "Başka yere kopyala": seçilenler işaretçiye takılır, duvara ya da zemine tıklayınca oraya konur
function kopyaTasi() {
  const liste = seciliModuller();
  if (!liste.length) return;
  modulKopyala();
  const k = pano, ilk = [...k].sort((a, b) => a.x - b.x || a.y - b.y)[0];
  if (bekleyen) yerlestirBitir();
  yerlestirBasla({ anahtar: 'kopya:' + yeniKimlik(), ad: k.length > 1 ? `${k.length} modülün kopyası` : TANIM[ilk.tip].ad + ' kopyası', kopya: k, sablon: () => ({ ...JSON.parse(JSON.stringify(ilk)), id: 'kopya' }), otomatik: modulYapistir });
}
// Ayna kopya: modülün sağ-sol yönlü her ayarı ters çevrilmiş bir eşi yanındaki boş yere konur
function aynaKopya() {
  const liste = seciliModuller();
  if (!liste.length) return;
  degistir(() => {
    const yeni = new Set();
    for (const m of liste) {
      const k = { ...aynaModul(m, P.ayar.kulpYer?.[TANIM[m.tip]?.sinif]), id: yeniKimlik() }; // bölmeler, menteşe, köşe, keson, kulp ve takılı ürünler çevrilir
      Object.assign(k, bosYerBul(k, P.moduller, P.oda));
      P.moduller.push(k);
      yeni.add(k.id); secili = k.id;
    }
    secililer = yeni;
  });
}

// İki noktayla ölçü: duvarda iki tıklama arasına ölçü çizgisi eklenir. Noktalar 10 mm'ye ve o duvardaki
// modül kenarlarına (40 mm içinde) yapışır.
// Serbest ölçü (başlangıç): odadaki herhangi iki nokta, her yönde; mıknatıs köşe, kenar ortası ve kenara yapıştırır. Ölçüler çizimde
// araç açık kaldıkça durur, projeye kaydedilmez. "Duvara çizgi" eski yoldur: aynı duvarda yatay ya da dikey ölçü çizgisi ekler.
let olcuIlk = null, olcuSerbest = [], olcuSon = null;
const olcuTercih = (() => { try { return { tur: 'serbest', miknatis: true, ...JSON.parse(localStorage.getItem('kurgu.olcu.v1') || '{}') }; } catch { return { tur: 'serbest', miknatis: true }; } })();
const olcuKaydet = () => { try { localStorage.setItem('kurgu.olcu.v1', JSON.stringify(olcuTercih)); } catch { /* depolama kapalı olabilir */ } };
function olcuModu(acik) {
  olcuIlk = null; olcuSon = null;
  if (!acik) olcuSerbest = [];
  gosterimKapat(); // telefonda açık seçenekler çizimin üstünü örtmesin
  $('#olcuCiz').classList.toggle('aktif', acik);
  $('#olcuIpucu').hidden = !acik;
  if (acik && bekleyen) yerlestirBitir();
  sahne.noktaIste(null);
  if (!acik) return;
  const serbest = olcuTercih.tur === 'serbest';
  olcuIpucuYaz(serbest ? (olcuTercih.miknatis ? 'Başlangıç noktasına tıklayın. Mıknatıs köşeye ve kenara yapıştırır.' : 'Başlangıç noktasına tıklayın.') : 'Başlangıç noktasına tıklayın: dolabın kenarına ve tam ortasına yapışır.');
  sahne.noktaIste(serbest ? serbestNoktasi : olcuNoktasi, serbest ? serbestGezdir : olcuGezdir, serbest, olcuTercih.miknatis);
  if (serbest) serbestGoster(null);
}
const serbestGoster = (nokta, yazi) => sahne.serbestImlec({ nokta, ilk: olcuIlk, yazi, olcumler: olcuSerbest });
const serbestSon = (n, ilk) => n.shift && ilk ? { ...n, p: eksenHizala(ilk.p, n.p), ad: 'düz hizalı' } : n; // Shift: tek eksen boyunca
function serbestGezdir(n) {
  if (!n) { serbestGoster(null); return; }
  const q = serbestSon(n, olcuIlk);
  serbestGoster(q, olcuIlk ? bilesenYazi(olcuIlk.p, q.p) : q.ad);
}
function serbestNoktasi(n) {
  const q = serbestSon(n, olcuIlk);
  if (!olcuIlk) { olcuIlk = q; serbestGoster(q); olcuIpucuYaz(`Başlangıç: ${q.ad}. Bitiş noktasına tıklayın. Shift: düz hizalar, Alt: mıknatıssız.`); return; }
  if (Math.hypot(...q.p.map((v, i) => v - olcuIlk.p[i])) < 1) return;
  olcuSon = { p: olcuIlk.p, q: q.p, yazi: olcB(Math.hypot(...q.p.map((v, i) => v - olcuIlk.p[i]))), ayrinti: bilesenYazi(olcuIlk.p, q.p), bas: olcuIlk.ad, son: q.ad };
  olcuSerbest = [...olcuSerbest.slice(-7), olcuSon]; olcuIlk = null; // en çok sekiz ölçü çizimde kalır
  serbestGoster(null);
  olcuIpucuYaz(`${olcuSon.ayrinti}: ${olcuSon.bas} → ${olcuSon.son}. Yeni ölçü için yine tıklayın.`);
}
const olcuIpucuYaz = yazi => { const s = olcuTercih.tur === 'serbest';
  $('#olcuIpucu').innerHTML = `<span>${kacis(yazi)}</span><button type="button" data-olcu="tur" title="${s ? 'Aynı duvarda yatay ya da dikey ölçü çizgisi ekler; teknik çizime de girer' : 'Odadaki herhangi iki nokta arası, her yönde'}">${s ? 'Duvara çizgi' : 'Serbest ölçü'}</button>${s ? `<button type="button" data-olcu="miknatis" aria-pressed="${olcuTercih.miknatis}" title="Açıkken nokta köşeye, kenar ortasına ve kenara yapışır (Alt basılıyken geçici olarak kapanır)">Mıknatıs: ${olcuTercih.miknatis ? 'açık' : 'kapalı'}</button>${olcuSerbest.length ? '<button type="button" data-olcu="temizle">Temizle</button>' : ''}` : ''}<button type="button" data-olcu="karsi" title="Duvara tam karşıdan bakar; kenarlar üst üste binmez">Karşıdan bak</button><button type="button" data-olcu="bitir">Vazgeç</button>`; };
// İşaretçi gezerken: yapışılan yer mavi hatla, ilk noktadan sonra aradaki ölçü kırmızıyla gösterilir
function olcuGezdir(n) {
  if (!n) { sahne.olcuImlec(olcuIlk ? { ...olcuIlk, yazi: olcuYazi(olcuIlk, P.oda) } : null); return; }
  const q = olcuYapis(n, P);
  if (!olcuIlk || q.duvar !== olcuIlk.duvar) { sahne.olcuImlec({ ...q, yazi: olcuYazi(q, P.oda) }); return; }
  const o = olcuArasi(olcuIlk, q);
  sahne.olcuImlec({ ...q, on: Math.max(q.on, olcuIlk.on), ilk: olcuIlk, yatay: o.yatay, yazi: olcB(o.boy) + (o.yatay ? (q.yerA && ' · ' + q.yerA) : (q.yerY && ' · ' + q.yerY)) });
}
function olcuNoktasi(n) {
  const nokta = olcuYapis(n, P);
  if (!olcuIlk) { olcuIlk = nokta; sahne.olcuImlec({ ...nokta, yazi: olcuYazi(nokta, P.oda) }); olcuIpucuYaz(`Başlangıç: ${nokta.yerA || nokta.yerY || 'seçtiğiniz nokta'}. Şimdi bitiş noktasına tıklayın.`); return; }
  if (nokta.duvar !== olcuIlk.duvar) { olcuIpucuYaz('İki nokta aynı duvarda olmalı; bitiş noktasına yeniden tıklayın.'); return; }
  const dx = Math.abs(nokta.a - olcuIlk.a), dy = Math.abs(nokta.y - olcuIlk.y), ilk = olcuIlk;
  if (Math.max(dx, dy) < 10) return;
  olcuModu(false);
  degistir(() => {
    const m = yeniModul('olcu_cizgi');
    m.duvar = nokta.duvar; m.on = Math.max(ilk.on, nokta.on); // ölçü, alındığı dolabın önünde durur
    if (dx >= dy) Object.assign(m, { x: Math.min(ilk.a, nokta.a), w: dx, y: Math.max(0, ilk.y - 20), h: 40 });   // yatay: ilk noktanın kotunda
    else Object.assign(m, { x: Math.max(0, ilk.a - 20), w: 40, y: Math.min(ilk.y, nokta.y), h: dy });            // dikey: ilk noktanın hizasında
    P.moduller.push(m);
    secili = m.id; secililer = new Set([m.id]);
  });
}

// Tarayıcıda 3B çizim (WebGL) kapalıysa çizim alanında ne yapılacağı yazar; plan, ön görünüş, listeler ve çıktılar yine çalışır
function ucBoyutUyarisi() {
  const k = document.createElement('div');
  k.id = 'ucBoyutYok'; k.setAttribute('role', 'alert');
  k.innerHTML = `<b>3B çizim bu tarayıcıda açılamadı</b><p>Tarayıcının grafik hızlandırması (WebGL) kapalı. Plan ve ön görünüşler, modül listesi, kesim listesi ve öbür çıktılar çalışır.</p>
    <p><b>Chrome’da açmak için:</b> Ayarlar › Sistem › <b>“Kullanılabilir olduğunda grafik hızlandırmayı kullan”</b> açık olsun, sonra Chrome’u kapatıp yeniden açın. Açıksa ekran kartı sürücüsünü güncelleyin ya da Edge ile deneyin.</p>`;
  $('#tuval').after(k);
}

// Sağ tık menüsü: modülün üstünde modül işlemleri, boş yerde yapıştırma
// kimlik verilirse ekran noktasına bakılmaz (telefondaki seçim çubuğu); yukari: menü noktanın üstüne açılır
let menuNokta = null; // menünün açıldığı oda noktası: "buraya yapıştır" oraya koyar
let menuYuzey = null; // menü boş bir duvarda ya da tavanda açıldıysa o yüzey
function sagMenuAc(e, kimlik, yukari = false) {
  if (vitrinde()) return;
  const id = kimlik === undefined ? sahne.modulKimligi(e) : kimlik, menu = $('#sagMenu');
  menuNokta = !id && kimlik === undefined ? sahne.yerNoktasi(e) : null;
  menuYuzey = id || kimlik !== undefined ? null : sahne.yuzeyKimligi(e); // boş duvar ya da tavan
  if (id && !secililer.has(id)) { secili = id; secililer = new Set([id]); guncelle(); }
  const gizliAdet = gizliSay(P, gizliler());
  if (!id && !menuYuzey && !pano.length && !gizliAdet) { menu.hidden = true; return; }
  const n = id ? secililer.size : 0;
  const gozSatir = (id ? `<button data-sm="goz">${[...secililer].some(a => gizliler().has(a)) ? 'Göster' : 'Gizle'}${n > 1 ? ` (${n})` : ''}<kbd>H</kbd></button>` : menuYuzey ? `<button data-sm="goz">Gizle: ${YAPI[menuYuzey]}</button>` : '')
    + (gizliAdet ? `<button data-sm="hepsi">Hepsini göster (${gizliAdet})<kbd>Shift H</kbd></button>` : '');
  menu.innerHTML = (id ? `<button data-sm="cogalt">Çoğalt<kbd>Ctrl D</kbd></button><button data-sm="ayna" title="Menteşe ve köşe yönü ters çevrilmiş eşini ekler">Ayna kopya</button>
    <button data-sm="kopyaTasi" title="Kopyayı tıkladığınız duvara ya da zemine koyar">Başka yere kopyala…${n > 1 ? ` (${n})` : ''}<kbd>K</kbd></button>
    <button data-sm="kopyala">Kopyala${n > 1 ? ` (${n})` : ''}<kbd>Ctrl C</kbd></button><button data-sm="sira" title="Bu duvardaki aynı sırada duran dolapların hepsini seçer">Sıranın hepsini seç</button>
    ${seciliModuller().every(donerMi) ? '<button data-sm="cevirSag" title="Olduğu yerde sağa çeyrek tur">Sağa çevir<kbd>R</kbd></button><button data-sm="cevirSol" title="Olduğu yerde sola çeyrek tur">Sola çevir<kbd>Shift R</kbd></button>' : ''}
    <button data-sm="kilit">${P.moduller.find(o => o.id === id)?.kilit ? 'Yerinin kilidini aç' : 'Yerini kilitle'}</button>` : '')
    + (!id && !pano.length ? '' : `<button data-sm="yapistir"${pano.length ? '' : ' disabled'}>${menuNokta && pano.length ? 'Buraya yapıştır' : 'Yapıştır'}${pano.length > 1 ? ` (${pano.length})` : ''}<kbd>Ctrl V</kbd></button>`)
    + (gozSatir ? (id || pano.length ? '<hr>' : '') + gozSatir : '')
    + (id ? `<hr><button data-sm="sil" class="tehlike">Sil<kbd>Delete</kbd></button>` : '');
  menu.hidden = false;
  const r = $('#orta').getBoundingClientRect();
  const s = genisMi() ? $('main').getBoundingClientRect() : r; // menü fareyle aynı yerde açılır; geniş ekranda plan ve görünüşlerin üstüne de taşabilir
  menu.style.left = Math.max(s.left + 4, Math.min(e.clientX, s.right - menu.offsetWidth - 4)) - r.left + 'px';
  menu.style.top = Math.max(s.top + 4, Math.min(e.clientY - (yukari ? menu.offsetHeight : 0), s.bottom - menu.offsetHeight - 4)) - r.top + 'px';
}

function kilitCevir() {
  const l = seciliModuller(), v = l.some(m => !m.kilit) ? 1 : 0;
  degistir(() => { for (const m of l) m.kilit = v; }); panelTazele();
  bildir(v ? 'Yeri kilitlendi: çizimde sürüklenmez. Ölçü kutularından yine değişir.' : 'Kilit açıldı.', 4000);
}
// ---- Olduğu yerde çevirme (donme.js): masa, ranza, makyaj masası, banko, oturma bankı ve adadaki dolap ----
let donusMil = null; // art arda dönüşlerde ilk merkez korunur: yer açmak için yapılan kaymalar birikmez
const donusImza = () => JSON.stringify([...secililer].sort().map(id => { const m = P.moduller.find(o => o.id === id) || {}; return [id, m.duvar, m.x, m.z, m.rot, m.w, m.d]; }));
const YON_ADI = ['ön duvara', 'sağ duvara', 'arka duvara', 'sol duvara'];
function cevir(adim) { // 1 sola, -1 sağa, 2 ters
  const l = seciliModuller().filter(m => m.id !== secili), ana = seciliModul();
  if (ana) l.push(ana);
  if (!l.length || $('#teknik').hidden === false) return false;
  const banko = ana.tip === 'duk_banko' && ana.duvar !== 'ada' && ana.musteri !== 0, duvarda = ana.duvar !== 'ada';
  const r = dondur(P, l, adim, donusMil?.imza === donusImza() ? donusMil.mil : null);
  if (!r.yeni) {
    bildir(r.neden === 'kilit' ? 'Yeri kilitli; kilidi Konum bölümünden ya da sağ tık menüsünden açın.'
      : r.neden === 'donmez' ? 'Bu öğe duvara bağlıdır, olduğu yerde çevrilmez. Tek başına duran mobilyalar (masa, ranza, banko, oturma bankı) ve adadaki dolaplar çevrilir.'
      : r.neden === 'oda' ? 'Çevrilmedi: bu yönde odaya sığmıyor.' : `Çevrilmedi: ${birimMetin(`${KAYMA} mm`)} yakınında çevrilmiş haline yetecek boş yer yok. Çevresini açın ya da önce başka yere sürükleyin.`, 7000);
    return false;
  }
  degistir(() => { for (const y of r.yeni) { const m = P.moduller.find(o => o.id === y.id); if (!('one' in y)) delete m.one; Object.assign(m, y); } });
  donusMil = { imza: donusImza(), mil: r.mil };
  panelTazele();
  const m = seciliModul(), ek = r.yeni.length - l.length, ranza = m.tip === 'gen_ranza';
  bildir([m.duvar === 'ada' ? `Önü ${YON_ADI[m.rot || 0]} bakıyor.` : `Sırtı ${DUVARLAR[m.duvar].toLocaleLowerCase('tr')}a yaslandı.`,
    r.kayma >= 20 ? `Sığması ve ${ranza ? 'merdiven yanının' : 'önünün'} açık kalması için ${birimMetin(`${r.kayma} mm`)} kaydırıldı.` : '',
    ek ? `Yanındaki ${ek} parça da birlikte döndü.` : '',
    r.dar ? `Dikkat: ${ranza ? 'merdiven yanında' : 'önünde'} ${birimMetin(`${ranza ? YAN_PAY : ON_PAY} mm`)} boşluk kalmıyor.` : '',
    banko ? 'Duvardan ayrılan bankoya müşteri paneli eklendi; kesim listesine de girer.' : duvarda && m.duvar === 'ada' ? 'Artık serbest duruyor; tutup istediğiniz yere sürükleyebilirsiniz.' : ''].filter(Boolean).join(' '), 6000);
  return true;
}
const cevirHtml = l => l.length && l.every(donerMi) ? `<div class="dugmeler uc cevirSatir" role="group" aria-label="Olduğu yerde çevir"><button type="button" data-is="cevirSol" title="Olduğu yerde sola çeyrek tur (Shift R)"><svg class="ik" aria-hidden="true"><use href="#i-donsol"/></svg>Sola çevir</button><button type="button" data-is="cevirSag" title="Olduğu yerde sağa çeyrek tur (R)"><svg class="ik" aria-hidden="true"><use href="#i-donsag"/></svg>Sağa çevir</button><button type="button" data-is="cevirTers" title="Önünü arkasına çevirir">Ters çevir</button></div>` : '';
const cevirIs = is => { const a = { cevirSol: 1, cevirSag: -1, cevirTers: 2 }[is]; if (a) cevir(a); };
function kaydir(dx, dz) {
  const liste = seciliModuller();
  if (!liste.length) return;
  if (liste.some(m => m.kilit)) { bildir('Yeri kilitli; kilidi Konum bölümünden ya da sağ tık menüsünden açın.', 4000); return; }
  degistir(() => {
    for (const m of liste) Object.assign(m, m.duvar === 'ada' ? { x: m.x + dx, z: m.z + dz } : { x: m.x + (dx || dz) });
  });
}

// ---- Arayüz ----------------------------------------------------------------------------

function guncelle() {
  projeAyarla(P.ayar); // açık projenin atölye standartları ve kapak modeli tüm hesaplarda geçerli olsun
  panelOtur(P); // TV arka panelinin önündekiler panel kalınlığı kadar öne gelir
  if (oneriDurum) { // öneriler yalnızca yeni konan modül seçiliyken ve elle değiştirilmemişken geçerlidir
    const om = P.moduller.find(m => m.id === oneriDurum.id);
    if (!om || secili !== om.id || modulImza(om) !== oneriDurum.imza) oneriKapat();
  }
  kaydet();
  // Seçimi tutarlı tut: silinmiş modülleri at, birincil seçim kümede olsun
  const var_ = new Set(P.moduller.map(m => m.id));
  if (!var_.has(secili)) secili = null;
  if (!secili) secililer = new Set();
  else { secililer = new Set([...secililer].filter(id => var_.has(id))); secililer.add(secili); }
  if (secili || gizliOda !== odaAnahtari()) yapiSecili = null; // başka odaya geçince duvar seçimi bırakılır
  gizliOda = odaAnahtari();
  gorunum.gizli = gizliDurdur || vitrinde() ? new Set() : gizliler(); // müşteri gösteriminde her şey görünür
  gorunum.yapiSecili = yapiSecili;
  const uy = uyarilar(P);
  const den = denetle(P);
  sahne.ciz(P, { secili, secililer, uyari: new Set(uy.map(u => u.id)), ...gorunum,
    ucgen: gorunum.ucgen && den.ucgen ? { noktalar: den.ucgen, kenarlar: den.kenarlar } : null });
  denetimCiz(den);
  sonDenetim = den;
  $('#projeAd').value = P.ad;
  $('#dekor').checked = dekorAyari(P).acik;
  $('#geri').disabled = !gecmis.length;
  $('#ileri').disabled = !ileri.length;
  odaSekmeCiz(); bakisCiz(); odaCiz(); duvarCiz(uy); ozellikCiz(uy); ozetCiz(); gorunurlukCiz();
  masaustuCiz(uy); yandaTazele();
}

const sayi = (id, etiket, deger, ek = '') =>
  `<label class="alan"><span>${etiket}</span><input type="number" inputmode="numeric" data-a="${id}" data-mm="1" value="${kutuDeger(ek.ince ? deger : Math.round(deger))}" step="${birim() === 'cm' ? (ek.step || 10) / 10 : ek.step || 10}" min="${kutuAdim(ek.min ?? 0)}"><em>${birim()}</em></label>`;
const renk = (id, etiket, deger) =>
  `<label class="alan renk"><span>${etiket}</span><input type="color" data-a="${id}" value="${deger}"></label>`;
// Çekmece içi bölmeler: her çekmece için ayrı seçim; hazır kutu çekmecede (metal yanlı) bölme takımı kutuyla birlikte alınır
const cekBolListesi = m => TANIM[m.tip]?.sinif === 'yapi' || RAY_OLCU[RAY]?.kutu ? [] : cekmeceKasalari(parcalar(m)).filter(q => !q.cephe && q.sx > 190 && q.sz > 240);
function cekBolHtml(m) {
  const l = cekBolListesi(m); if (!l.length || l.length > 12) return '';
  const S = { '': 'Boş', ...Object.fromEntries(Object.entries(CEKMECE_BOLME).map(([k, b]) => [k, b.ad])) }, tek = l.every((q, i) => !i || Math.abs(q.y - l[i - 1].y) > 5);
  return `<details class="acilir cekBol"${m.cekBol ? ' open' : ''}><summary>Çekmece içi bölmeler${m.cekBol ? ` (${m.cekBol.filter(Boolean).length})` : ''}</summary>`
    + l.map((q, i) => secim('cekBol.' + i, l.length === 1 ? 'Çekmece' : tek ? `Üstten ${i + 1}.` : `${i + 1}. çekmece`, m.cekBol?.[i] || '', S)).join('')
    + `<div class="dugmeler"><button type="button" data-is="cekBolOner" title="Üstteki sığ çekmeceye kaşıklık, sonrakine bıçaklık, derin çekmecelere tabaklık koyar">Kendiliğinden doldur</button></div><p class="ipucu kisa">Bölmeler çekmecenin iç ölçüsüne göre gövde levhasından kesilir; kesim listesine ve CNC dosyasına girer.</p></details>`;
}
function koseMasaKoy() {
  const m = seciliModul(), y = m && koseMasasi(m, P.oda); if (!m) return; if (!y) return bildir('Kolların arası masaya dar. Kolları uzatın: masa için en az 60 cm gerekir.', 5000);
  const t = { ...modulSablonu('sal_masa'), ...y, duvar: 'ada', y: m.y }; if (cakisanlar(t, P.moduller, P.oda).length) return bildir('Köşe oturmanın önünde başka bir eşya var. Onu kaldırıp yeniden deneyin.', 5000);
  degistir(() => { P.moduller.push(t); }); bildir(`Masa kondu: ${olcB(y.w)} × ${olcB(y.d)}. Tıklayıp ölçüsünü değiştirebilirsiniz.`);
}
function oymaPenceresi() {
  const m = seciliModul(); if (!m) return;
  const ps = parcalar({ ...m, oyma: null }), rk = m.kapakRenk || P.renk?.[TANIM[m.tip].sinif === 'ust' ? 'ustKapak' : 'kapak'];
  if (!oymaAc({ modul: m, parcalar: ps, renk: /^#[0-9a-f]{6}$/i.test(rk || '') ? rk : '#e4e2da', kaydet: o => { degistir(() => { if (o) m.oyma = o; else delete m.oyma; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); } })) bildir('Bu dolapta oyma açılacak düz kapak yok (camlı ya da kapaksız).');
}
function cekBolOner() {
  const m = seciliModul(), l = m ? cekBolListesi(m) : []; if (!l.length) return;
  const mutfak = !MOBILYA.test(m.tip); let sig = 0;
  degistir(() => { m.cekBol = l.map(q => !mutfak ? 'goz' : q.sy >= 150 ? 'tabak' : ['kasik', 'bicak'][Math.min(1, sig++)]); });
  $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
}
const secim = (id, etiket, deger, secenekler) =>
  `<label class="alan"><span>${etiket}</span><select data-a="${id}">${Object.entries(secenekler).map(([k, v]) =>
    `<option value="${k}"${String(k) === String(deger) ? ' selected' : ''}>${v}</option>`).join('')}</select></label>`;

// Kayıtlı modüllerim: kullanıcının ayarlayıp adla sakladığı modüller (tarayıcıda, tüm projelerde ortak)
const MODULLERIM = 'kurgu.modullerim.v1';
function modullerimOku() {
  try { const k = JSON.parse(localStorage.getItem(MODULLERIM)); return Array.isArray(k) ? k.filter(e => TANIM[e.modul?.tip]) : []; } catch { return []; }
}
// m: kaydedilecek modül (varsayılan seçili modül; tasarım tahtası kendi modülünü verir). Dönen: verilen ad ya da null
function modulKaydet(m = seciliModul(), onerilen = '') {
  if (!m) return null;
  const ad = (prompt('Bu modül kütüphanenize hangi adla kaydedilsin?', onerilen || `${TANIM[m.tip].ad} ${m.w}`) || '').trim();
  if (!ad) return null;
  const { id, duvar, x, z, rot, ...ozellik } = m; // konum saklanmaz, yalnızca modülün kendisi
  const k = modullerimOku();
  k.unshift({ id: yeniKimlik(), ad: ad.slice(0, 40), modul: ozellik });
  try { localStorage.setItem(MODULLERIM, JSON.stringify(k)); } catch { alert('Kaydedilemedi: tarayıcı depolaması dolu ya da kapalı.'); return null; }
  esitAyarDegisti('modullerim');
  katalogCiz();
  return ad;
}
function kayitliEkle(kayitId) {
  const e = modullerimOku().find(k => k.id === kayitId);
  if (e) hazirModulEkle(e.modul);
}
// Ölçüleri ve ayarları hazır bir modülü (kayıtlı modül, tasarım tahtası) ekleme yerindeki ilk uygun boşluğa koyar
function hazirModulEkle(ozellik) {
  let yerYok = false;
  degistir(() => {
    const m = { ...yeniModul(ozellik.tip), ...JSON.parse(JSON.stringify(ozellik)), id: yeniKimlik() };
    m.duvar = TANIM[m.tip].sinif === 'dekor' ? 'ada' : hedefDuvar;
    if (m.duvar === 'ada') m.rot = TANIM[m.tip].sinif === 'dekor' ? 0 : 2;
    yonAyarla(m);
    const yer = bosaOturt(P, m, m.duvar);
    if (yer) secenekUygula(m, yer);
    else { Object.assign(m, bosYerBul(m, P.moduller, P.oda)); yerYok = m.duvar !== 'ada' && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif); }
    P.moduller.push(m);
    secili = m.id; secililer = new Set([m.id]);
  });
  if (yerYok) yerYokBildir();
  document.body.classList.remove('sayfa-tam');
}
function kayitliSil(kayitId) {
  const k = modullerimOku().filter(e => e.id !== kayitId);
  try { localStorage.setItem(MODULLERIM, JSON.stringify(k)); esitAyarDegisti('modullerim'); } catch { /* yok say */ }
  katalogCiz();
}

// ---- Modül tasarım tahtası (tasarim.js): özel modülün bölmeleri çizerek kurulur. Tahta modülün bir kopyasıyla çalışır;
// "Çizime uygula" projedeki modülün yerine yazar (hazır dolap özel modüle çevrilir), "Çizime ekle" yeni modülü tıklanan yere koyar ----
let tahta = null; // { m, hedef (projedeki modülün kimliği; yeni modülde null), secili (bölme yolu), notlar, gecmis (geri alma), ad, kirli }
function tahtaAc(kaynak) {
  projeAyarla(P.ayar);
  if (kaynak && typeof kaynak === 'object') { // projedeki modül
    const c = ozeleCevir(kaynak);
    if (!c) return;
    tahta = { m: c.modul, hedef: kaynak.id, cevrildi: !ozelMi(kaynak), secili: '0', notlar: c.notlar, gecmis: [], ad: '', kirli: false };
  } else { // yeni modül: alt | ust | boy
    const m = modulSablonu(TAHTA_SINIF[kaynak] || 'ozel_alt');
    m.ozelSurum = 2;
    tahta = { m, hedef: null, cevrildi: false, secili: '0', notlar: [], gecmis: [], ad: '', kirli: false };
  }
  tahtaGoster();
}
const tahtaAcik = () => !!tahta && $('#tahta').open;
function tahtaGoster() {
  if (!tahta) return;
  katalogKapat(); // yanda açık katalog tahtanın altında kalır: tahtadan yeniden açılır
  tahtaCiz();
  if (!$('#tahta').open) $('#tahta').showModal();
}
// yalnizCizim: sınır sürüklenirken yalnızca çizim yenilenir (panel ve teknik resim bırakınca)
function tahtaCiz(yalnizCizim = false) {
  const t = tahta;
  projeAyarla(P.ayar);
  const ky = kyBul(kulpOnleri(t.m), t.kulp, t.secili);
  $('#thCizim').innerHTML = tahtaSvg(t.m, t.secili, P.renk, ky && (t.secili === '' || ky.yol === t.secili) ? ky.id : '');
  if (yalnizCizim) return;
  const sekme = t.sekme || 'bolme', kisim = (k, ic) => `<div class="ozKisim"${k === sekme ? '' : ' hidden'}>${ic}</div>`;
  $('#thPanel').innerHTML = `<div class="secici ozSekme" role="tablist">${[['bolme', 'Bölme'], ['malzeme', 'Malzeme'], ['kulp', 'Kulp']].map(([k, ad]) => `<button type="button" role="tab" data-th-sekme="${k}" aria-selected="${k === sekme}" class="${k === sekme ? 'aktif' : ''}">${ad}</button>`).join('')}</div>`
    + kisim('bolme', tahtaPanel(t.m, t.secili, { yeni: !t.hedef, notlar: t.notlar })) + kisim('malzeme', malzemeBlok([t.m], t.m)) + kisim('kulp', kulpBlok([t.m], t.m));
  $('#thTeknik').innerHTML = teknikOnizleme(t.m);
  projeAyarla(P.ayar);
  $('#thBaslik').textContent = t.hedef ? (t.cevrildi ? 'Hazır dolap özel modüle çevrildi: “Çizime uygula” deyince çizimdeki dolabın yerine geçer.' : 'Çizimdeki modül: değişiklikler “Çizime uygula” deyince yazılır.')
    : 'Yeni modül: bitince “Çizime ekle” deyip çizimde koymak istediğiniz yere tıklayın.';
  $('#thGeri').disabled = !t.gecmis.length;
  $('#thUygula').textContent = t.hedef ? 'Çizime uygula' : 'Çizime ekle';
}
// Tahtadaki modülde bir işlem (geri alınabilir). fn null ya da false dönerse işlem yapılamamıştır; metin dönerse seçilecek bölmedir.
function tahtaDegistir(fn, olmazsa = '') {
  const once = JSON.stringify(tahta.m), sonuc = fn(tahta.m);
  if (sonuc === null || sonuc === false) { tahta.m = JSON.parse(once); if (olmazsa) bildir(olmazsa, 6000); return; }
  aksUyarla(tahta.m);
  if (JSON.stringify(tahta.m) !== once) { tahta.gecmis.push(once); if (tahta.gecmis.length > 80) tahta.gecmis.shift(); tahta.kirli = true; }
  if (typeof sonuc === 'string') tahta.secili = sonuc;
  tahtaCiz();
}
function tahtaAlan(el) {
  const a = el.dataset.th, m = tahta.m, v = el.type === 'checkbox' ? el.checked : el.value;
  const sayiAl = () => Math.round(el.dataset.mm ? kutudan(v) : Number(String(v).replace(',', '.')));
  if (a === 'sinif') return tahtaDegistir(m => { const o = modulSablonu(TAHTA_SINIF[v] || 'ozel_alt'); m.tip = o.tip; m.h = o.h; m.d = o.d; m.y = o.y; return true; });
  if (a === 'w' || a === 'h' || a === 'd') return tahtaDegistir(m => { const n = sayiAl(); if (!(n >= 150 && n <= (a === 'w' ? 3000 : a === 'h' ? 3000 : 1200))) return false; m[a] = n; surguUyarla(m); return true; }, 'Ölçü 150 mm ile ' + (a === 'd' ? '1200' : '3000') + ' mm arasında olmalı.');
  if (a === 'onYuz.') return tahtaDegistir(m => ozellikVer(m, '', 'onYuz', v));
  if (a === 'boy') return tahtaDegistir(m => boyVer(m, tahta.secili, v === '' ? 0 : sayiAl()));
  if (a === 'levha') return tahtaDegistir(m => ozellikVer(m, tahta.secili, 'levhasiz', !v));
  if (a === 'lavabo' || a === 'ustu') return tahtaDegistir(m => { if (v) m[a] = v; else delete m[a]; return true; });
  if (['tur', 'raf', 'camRaf', 'adet', 'mentese', 'aski', 'onYuz', 'don', 'donAdet'].includes(a)) return tahtaDegistir(m => ozellikVer(m, tahta.secili, a, v));
}
function tahtaIs(is) {
  const t = tahta, yol = t.secili;
  if (is === 'aksesuar') return aksKatalogAc('tahta');
  if (is.startsWith('bol.')) { const [, yon, n] = is.split('.'); return tahtaDegistir(m => bol(m, yol, yon, Number(n)), 'Bu bölme böyle bölünemiyor: bir sırada en çok 8, modülde en çok 48 bölme olur; iç içe en çok dört kat bölünür.'); }
  if (is === 'sil') return tahtaDegistir(m => bolmeSil(m, yol));
  if (is === 'birlestir') return tahtaDegistir(m => birlestir(m, yol));
  if (is === 'ust') { t.secili = String(yol).split('.').slice(0, -1).join('.'); return tahtaCiz(); }
  if (is === 'alt') { t.secili = yol === '' ? '0' : yol + '.0'; return tahtaCiz(); }
}
// Sınır sürükleme: işaretçinin çizimdeki yeri (mm) hesaplanır, sınırın iki yanındaki bölmenin ölçüsü 5 mm adımla yazılır
let tahtaSurukle = null;
function tahtaSinirBasla(e, el) {
  const svg = el.ownerSVGElement, ctm = svg?.getScreenCTM();
  if (!ctm) return;
  e.preventDefault();
  tahtaSurukle = { yol: el.dataset.sinir, yatay: el.classList.contains('y'), ters: ctm.inverse(), once: JSON.stringify(tahta.m), oynadi: false };
  el.classList.add('surukle');
}
function tahtaSinirOynat(e) {
  const s = tahtaSurukle;
  if (!s) return;
  const n = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.ters), konum = Math.round((s.yatay ? tahta.m.h - n.y : n.x) / 5) * 5;
  if (sinirSurukle(tahta.m, s.yol, konum)) { s.oynadi = true; tahtaCiz(true); $('#thCizim').querySelector(`[data-sinir="${s.yol}"]`)?.classList.add('surukle'); }
}
function tahtaSinirBirak() {
  const s = tahtaSurukle;
  if (!s) return;
  tahtaSurukle = null;
  if (s.oynadi && JSON.stringify(tahta.m) !== s.once) { tahta.gecmis.push(s.once); tahta.kirli = true; }
  tahtaCiz();
}
function tahtaUygula() {
  const t = tahta, m = JSON.parse(JSON.stringify(t.m));
  if (t.hedef) {
    const i = P.moduller.findIndex(o => o.id === t.hedef);
    if (i < 0) { bildir('Modül çizimde bulunamadı; “Kütüphaneme kaydet” ile saklayabilirsiniz.', 6000); return; }
    $('#tahta').close();
    degistir(() => { const e = P.moduller[i]; P.moduller[i] = { ...m, id: e.id, duvar: e.duvar, x: e.x, z: e.z, rot: e.rot }; secili = e.id; secililer = new Set([e.id]); });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
    tahta = null;
    bildir('Modül çizime uygulandı. Geri almak için Ctrl + Z.', 5000);
    return;
  }
  $('#tahta').close();
  tahta = null;
  yerlestirBasla({ anahtar: 'tahta:' + yeniKimlik(), ad: t.ad || TANIM[m.tip].ad, sablon: () => ({ ...JSON.parse(JSON.stringify(m)), id: yeniKimlik() }), otomatik: () => hazirModulEkle(m) });
}
function tahtaKapatSor() {
  if (tahta?.kirli && !confirm('Tahtadaki değişiklikler çizime uygulanmadı. Kapatılsın mı?')) return false;
  $('#tahta').close(); tahta = null;
  return true;
}

// Katalog kartındaki küçük resim. Bölme ağacıyla kurulan modüllerde gerçek ön yüz çizgileri (örtülü bölmelerde iç düzen), ötekilerde simge.
const simgeler = new Map();
function modulSimgesi(k) {
  if (MODUL_RESIM.has(k.tip)) return `<img class="simgeResim" src="img/modul/${k.tip}.webp" alt="" width="240" height="168" loading="lazy" decoding="async">`;
  return cizgiSimge(k);
}
function cizgiSimge(k) {
  if (k.tip === 'tv_panel') return `<svg class="simgeSvg" viewBox="0 0 60 48" aria-hidden="true"><rect x="3" y="3" width="54" height="42"/><path d="${[12, 21, 30, 39, 48].map(x => `M${x} 3V45`).join('')}"/></svg>`;
  const SIMGE = { pencere: 'M8 6H52V42H8ZM12 10H29V38H12ZM31 10H48V38H31ZM4 42H56V46H4Z', kapi: 'M14 3H46V46M14 3V46M18 7H42V46M18 7V46M37 26V31M6 46H54', kolon: 'M20 10L28 4H42V38L34 46H20ZM20 10H34V46M34 10L42 4M6 46H20M42 38H56', kiris: 'M4 12L14 5H56V17L46 24H4ZM4 12H46V24M46 12L56 5M10 24V46M50 21V46', nis: 'M5 5H55V45H5ZM15 13H45V35H15ZM15 13L20 17H40L45 13M20 17V31H40V17M15 35L20 31M45 35L40 31', girinti: 'M6 6H54V26H32V44H6Z', priz: 'M12 6H48V42H12ZM30 12A12 12 0 1 1 29.9 12ZM25 24H26M34 24H35', anahtar: 'M12 6H48V42H12ZM20 13H40V35H20ZM20 24H40M29 17H31', su_giris: 'M6 14H26V24H6ZM26 11H32V27H26ZM32 16H42Q48 16 48 24V30H42V26Q42 23 38 23H32M45 35V37M45 41V43', gider: 'M6 12H30V22H6ZM30 9H36V25H30ZM36 12H40Q50 12 50 22V44H40V25Q40 22 36 22', dogalgaz: 'M30 5Q44 20 44 31A14 14 0 0 1 16 31Q16 22 23 16Q24 22 28 24Q32 15 30 5Z', not_yazi: 'M8 6H52V34H30L20 44V34H8ZM15 15H45M15 24H36', olcu_cizgi: 'M6 14V34M54 14V34M6 24H54M6 24L13 20M6 24L13 28M54 24L47 20M54 24L47 28', gen_duvaryatak: 'M12 3H48V46H12ZM15 6H45V43H15ZM30 6V43M21 12V18H39V12', sal_lambri: 'M3 4H57V40H3ZM3 40H57V45H3ZM8 4V40M13 4V40M18 4V40M23 4V40M28 4V40M33 4V40M38 4V40M43 4V40M48 4V40M53 4V40', sal_lambriyarim: 'M2 14H58V17H2ZM3 17H57V42H3ZM3 42H57V46H3ZM7 21H20V38H7ZM24 21H37V38H24ZM41 21H53V38H41Z', sal_bank: 'M3 24H57V30H3ZM5 30V46H55V30M30 30V46M4 18H56V24H4Z', sal_sedir: 'M3 8H57V46H3ZM3 22H8V46M57 22H52V46M8 28H52M8 34H52M30 28V46', sal_masa: 'M2 12H58V16H2ZM10 16H15V46H10ZM45 16H50V46H45ZM15 16V23H45V16', sal_petek: 'M3 8H57V12H3ZM6 14V42M11 14V42M16 14V42M21 14V42M26 14V42M31 14V42M36 14V42M41 14V42M46 14V42M51 14V42M54 14V42', duk_resepsiyon: 'M3 8H57V12H3ZM5 12V22M55 12V22M3 22H57V26H3ZM5 26V45M55 26V45M40 26V45M40 32H55M40 38H55', duk_yonetici: 'M3 12H57V16H3ZM5 16V45H18V16M42 16V45H55V16M5 26H18M5 35H18M42 26H55M42 35H55M18 34H42', duk_masa: 'M3 12H57V16H3ZM7 16V45M11 16V45M49 16V45M53 16V45M11 32H49', duk_toplanti: 'M2 18L12 8H48L58 18V22H2ZM2 18H58M8 22V44M52 22V44', duk_gondol: 'M12 5H48V45H12ZM12 15H48M12 25H48M12 35H48M12 41H48', boy_egik: 'M16 46V24L46 4V46ZM16 40H46', kapama_kavis: 'M8 6H30C46 6 54 14 54 28V42M8 6V42H54M30 6V20', panel_yatay: 'M6 26L18 18H56L44 26ZM6 26V30H44V26M44 30L56 22V18', gen_lkose: 'M4 10H56V16H4ZM8 16V44M52 16V44M4 16L18 24V44M52 25H40V16M52 34H40V44', gen_ranza: 'M8 3V45M48 3V45M8 32H48M8 16H48M8 9H36M48 12H56V45M48 22H56M48 31H56', gen_makyaj: 'M12 4H48V22H12ZM6 24H54V30H6ZM9 30V46M51 30V46M30 24V30', gen_sifayna: 'M14 3H46V20H14ZM8 21H52V45H8ZM30 21V45M8 29H52M8 37H52', gen_masa: 'M3 12H57M6 12V44M54 12V44M38 12V44M38 22H54M38 33H54', gen_yatak: 'M4 6V44H56V30H4M4 24Q14 18 22 24H56V30', gen_cift: 'M4 4V44H56V30H4M4 24Q12 18 18 24Q26 18 32 24H56V30', alt_uc: 'M12 4V44H46M12 4H46M12 24H46M18 4V44', ust_uc: 'M12 8V40H44M12 8H44M12 24H44M18 8V40', boy_cekkiler: 'M22 2H38V46H22ZM30 18V30', boy_lkose: 'M6 4H54V24H26V44H6Z' }[k.tip];
  if (SIMGE) return `<svg class="simgeSvg" viewBox="0 0 60 48" aria-hidden="true"><path d="${SIMGE}" fill="none"/></svg>`;
  if (k.tip === 'tv_raf') return '<svg class="simgeSvg" viewBox="0 0 60 48" aria-hidden="true"><rect x="3" y="22" width="54" height="5"/></svg>';
  if (!AGACLI.has(k.tip) || k.grup === 'Özel modül') return `<i class="simge s-${k.sinif} t-${k.tip}"></i>`;
  if (!simgeler.has(k.tip)) {
    const m = yeniModul(k.tip), ortulu = /^kapak|^ayna/.test(m.onYuz || ''), iclik = !ortulu ? '' : ozelYerlesim(m).hucreler.map(o => { // örtülü dolapta içi: raf ve çekmece çizgileri, askı borusu
      const { x0, x1, y0, y1 } = o.ic, yat = y => `M${x0} ${m.h - y}H${x1}`, bol = (n, ust) => Array.from({ length: n }, (_, i) => yat(y0 + (ust - y0) * (i + 1) / (n + 1))).join('');
      return `M${x0} ${m.h - y0}H${x1}V${m.h - y1}H${x0}Z` + (o.raf ? bol(o.raf, y1) : '') + (o.don === 'cekmece' ? bol(o.donAdet - 1, y1) : o.don === 'pantolon' ? bol(1, y1) : '')
        + (o.aski ? `${yat(y1 - 90)}M${(x0 + x1) / 2} ${m.h - y1 + 90}l${-(x1 - x0) / 3.4} 190h${(x1 - x0) / 1.7}z` : '');
    }).join(''), ic = L => L.map(c => `M${c.x1} ${m.h - c.y1}L${c.x2} ${m.h - c.y2}`).join(''), l = ozelOnCizgileri(m);
    const ayna = /a$/.test(m.onYuz || '') ? `<rect class="ayna" x="${m.onYuz.startsWith('surgu') ? m.w * (m.onYuz === 'surgu3a' ? 1 / 3 : 0.5) : 0}" width="${m.onYuz === 'surgu3a' ? m.w / 3 : m.onYuz.startsWith('surgu') ? m.w / 2 : m.w}" height="${m.h}"/>` : '';
    simgeler.set(k.tip, `<svg class="simgeSvg" viewBox="-60 ${-60 - (m.lavabo ? 120 : 0)} ${m.w + 120} ${m.h + 120 + (m.lavabo ? 120 : 0)}" aria-hidden="true">${ortulu ? '' : ayna}<rect width="${m.w}" height="${m.h}"/><path d="${iclik || ic(l.filter(c => !c.kesik))}"/><path class="ince" d="${iclik ? '' : ic(l.filter(c => c.kesik))}"/>${m.lavabo ? `<path class="kalin" d="M-20 -30H${m.w + 20}"/>` : m.ustu === 'minder' ? `<path class="kalin" d="M10 -25H${m.w - 10}"/>` : ''}</svg>`);
  }
  return simgeler.get(k.tip);
}

function katalogCiz() {
  const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const benim = modullerimOku();
  const benimHtml = benim.length ? `<h3>Kayıtlı modüllerim</h3><div class="kartlar">${benim.map(e =>
    `<div class="kart kayitli"><button data-kayit="${e.id}" title="${kac(TANIM[e.modul.tip].ad)} · ${birimMetin(`${e.modul.w} × ${e.modul.h} × ${e.modul.d} mm`)}">
      <i class="simge s-${TANIM[e.modul.tip].sinif} t-${e.modul.tip}"></i><b>${kac(e.ad)}</b><small>${olcB(e.modul.w)}</small></button>
      <button class="mini" data-kayit-sil="${e.id}" title="Kütüphanemden sil" aria-label="${kac(e.ad)} kaydını sil">×</button></div>`).join('')}</div>` : '';
  const kart = k => `<button class="kart" data-tip="${k.tip}" title="${birimMetin(`${k.w} × ${k.h} × ${k.d} mm`)}">
    ${modulSimgesi(k)}<b>${k.ad}</b><small>${olcB(k.w)}</small></button>` + (k.tip === 'buzdolabi' ? `<button class="kart" data-takim="buz" title="Buzdolabı, iki yanında boydan yanak ve üstünde dolap: hepsi birden konur"><svg class="simgeSvg" viewBox="-60 -60 900 2340" aria-hidden="true"><path d="M0 0H36V2220H0ZM744 0H780V2220H744ZM36 0H744V300H36ZM390 0V300M50 330H730V2220H50ZM50 1500H730M680 1300V1450M680 1550V1700" fill="none"/></svg><b>Buzdolabı kabini (yanaklı, üst dolaplı)</b><small>${olcB(k.w + 2 * BUZ_HAVA + 2 * (panelAyar.kalin || KAPAK_K))}</small></button>` : '');
  // Arama: ad ve grup içinde, büyük-küçük harf ve Türkçe harf farkı gözetmeden
  const sade = s => s.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
  const aranan = sade($('#katalogAra').value.trim());
  if (aranan) {
    const bulunan = KATALOG.filter(k => !k.gizli && sade(k.ad + ' ' + k.grup + ' ' + (k.ara || '')).includes(aranan));
    const tacMi = aranan.length >= 2 && sade('taç korniş tepe süsü').split(' ').some(s => s.startsWith(aranan));
    if (tacMi) $('#katalog').innerHTML = tacKart() + (bulunan.length ? `<div class="kartlar">${bulunan.map(kart).join('')}</div>` : '');
    else $('#katalog').innerHTML = bulunan.length ? `<div class="kartlar">${bulunan.map(kart).join('')}</div>`
      : `<p class="ipucu kisa">“${kac($('#katalogAra').value.trim())}” için modül bulunamadı.</p>`;
    return;
  }
  // Sık kullanılanlar: en çok eklenen altı modül (en az üç farklı modül kullanıldıysa)
  const kullanim = kullanimOku();
  const sik = Object.entries(kullanim).filter(([tip]) => TANIM[tip] && !TANIM[tip].gizli).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([tip]) => TANIM[tip]);
  const sikHtml = sik.length >= 3 ? `<h3>Sık kullandıklarım</h3><div class="kartlar">${sik.map(kart).join('')}</div>` : '';
  const kapali = kapaliGruplar();
  const gruplar = {};
  for (const k of KATALOG) if (!k.gizli) (gruplar[k.grup] ||= []).push(k);
  const tahtaHtml = `<button type="button" class="tahtaGiris" data-tasarla="alt" title="Bölmeleri çizerek yeni bir dolap kurun: üst üste ve yan yana bölün, kapak, çekmece, raf verin"><b>+ Yeni modül tasarla</b><small>Tasarım tahtası: bölmeleri çizerek kurun, teknik resmini alın</small></button>`;
  $('#katalog').innerHTML = tahtaHtml + benimHtml + sikHtml + Object.entries(gruplar).map(([g, liste]) =>
    `<details data-grup="${g}"${kapali.includes(g) ? '' : ' open'}><summary>${g} <small>${liste.length}</small></summary>
      ${g === 'Bitiş parçaları' ? tacKart() : ''}<div class="kartlar">${liste.map(kart).join('')}</div></details>`).join('');
}
const tacKart = () => `<button type="button" class="tahtaGiris" data-tac-ac="1" title="Üst ve boy dolapların üstünde dönen taç"><b>Taç (korniş)…</b><small>${P.ayar.kornis ? 'Seçili: ' + kacis(tacAyari(P).ad) : 'Üst ve boy dolapların üstüne taç seçin'}</small></button>`;

// Kütüphane kullanım sayıları ve kapalı gruplar (tarayıcıda, tüm projelerde ortak)
function kullanimOku() {
  try { const k = JSON.parse(localStorage.getItem('kurgu.kullanim.v1')); return k && typeof k === 'object' ? k : {}; } catch { return {}; }
}
function kullanimArtir(tip) {
  const k = kullanimOku();
  k[tip] = (k[tip] || 0) + 1;
  try { localStorage.setItem('kurgu.kullanim.v1', JSON.stringify(k)); } catch { /* depolama kapalı olabilir */ }
}
function kapaliGruplar() {
  try { const k = JSON.parse(localStorage.getItem('kurgu.kapaliGrup.v1')); return Array.isArray(k) ? k : []; } catch { return []; }
}

const kacis = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const metin = (id, etiket, deger, ipucu = '') =>
  `<label class="alan metin"><span>${etiket}</span><input type="text" data-a="${id}" value="${kacis(deger)}" maxlength="200" placeholder="${ipucu}"></label>`;

// Kayıtlı bakışlar: açık odaya ait, en çok dört tane. Sunum PDF'i görüntüleri bunlardan alır.
function bakisCiz() {
  const b = P.bakislar || [];
  $('#bakisSec').innerHTML = `<option value="">Bakışlar (${b.length})</option>` + b.map((v, i) => `<option value="${i}">${i + 1}. ${String(v.ad).replace(/[&<>"]/g, '')}</option>`).join('')
    + `<option value="+">＋ Bu bakışı kaydet</option>` + (b.length ? `<option value="-">Kayıtlı bakışları sil</option>` : '');
}
function bakisIslemi(v) {
  $('#bakisSec').value = '';
  if (v === '') return;
  const b = P.bakislar || [];
  if (v === '+') {
    const bakis = sahne.bakisAl();
    if (!bakis) { alert('Plan görünüşü kaydedilemez; önce 3B ya da iç görünüşe geçin.'); return; }
    if (b.length >= 4) { alert('En çok dört bakış kaydedilebilir. Önce kayıtlı bakışları silin.'); return; }
    const ad = prompt('Bakışın adı (sunum dosyasında görüntünün altında yazar)', `Görünüm ${b.length + 1}`);
    if (ad === null) return;
    degistir(() => { P.bakislar = [...b, { ad: ad.trim().slice(0, 40) || `Görünüm ${b.length + 1}`, ...bakis }]; });
    return;
  }
  if (v === '-') { if (confirm('Bu odanın kayıtlı bakışları silinsin mi?')) degistir(() => { P.bakislar = []; }); return; }
  sahne.bakisKoy(b[Number(v)]);
}

// Firma bilgisi: sunum dosyasında kullanılır, tarayıcıda saklanır
// Tedarikçiler ve hangi malzemenin kimden alınacağı (bütün projelerde ortak, ortak depoyla eşitlenir)
function tedarikOku() {
  let a; try { a = tedarikAyari(JSON.parse(localStorage.getItem('kurgu.tedarik.v1'))); } catch { a = tedarikAyari({}); }
  takimAyarla(a.takim); return a; // takım tablosu bütün program hesaplarında geçerlidir
}
function tedarikYaz(fn) {
  const a = tedarikOku(); fn(a);
  try { localStorage.setItem('kurgu.tedarik.v1', JSON.stringify(tedarikAyari(a))); esitAyarDegisti('tedarik'); } catch { /* depolama kapalı olabilir */ }
}
// Artık stoğu: önceki işlerden kalan levha parçaları (bütün projeler için ortak; ortak ayar 'artik')
function artikOku() {
  try {
    const l = JSON.parse(localStorage.getItem('kurgu.artik.v1'));
    return (Array.isArray(l) ? l : []).filter(s => s && typeof s.id === 'string' && s.malzeme && Number(s.boy) > 0 && Number(s.en) > 0);
  } catch { return []; }
}
function artikYaz(fn) {
  const l = artikOku(); const y = fn(l) || l;
  try { localStorage.setItem('kurgu.artik.v1', JSON.stringify(y.slice(0, 500))); esitAyarDegisti('artik'); } catch { /* depolama kapalı olabilir */ }
}
function artikEkle(s) {
  const boy = Math.round(Number(s.boy)), en = Math.round(Number(s.en));
  if (!(boy >= ARTIK_SINIR[0] && en >= ARTIK_SINIR[0] && boy <= ARTIK_SINIR[1] && en <= ARTIK_SINIR[1])) { bildir(`Artığın iki kenarı da ${ARTIK_SINIR[0]}–${ARTIK_SINIR[1]} mm arasında olmalı.`); return false; }
  artikYaz(l => { l.unshift({ id: yeniKimlik(), malzeme: s.malzeme, tur: s.tur || '', renk: s.renk, kalinlik: Number(s.kalinlik), boy, en, kaynak: P.ad || '', tarih: bugunu() }); });
  bildir(`Artık stoğa eklendi: ${boy} × ${en} mm. Başka bir işin kesim planında kullanabilirsiniz.`);
  return true;
}
function firmaOku() {
  try { const f = JSON.parse(localStorage.getItem('kurgu.firma.v1')); return f && typeof f === 'object' ? f : {}; } catch { return {}; }
}
let firmaLogoGecici = null; // pencere açıkken seçilen logo; Uygula denince kaydedilir
function firmaAlanDoldur() {
  const f = firmaOku(), d = $('#standart');
  firmaLogoGecici = f.logo || '';
  d.querySelector('[name=firmaAd]').value = f.ad || '';
  d.querySelector('[name=firmaIletisim]').value = f.iletisim || '';
  $('#firmaLogo').value = '';
  firmaLogoCiz();
}
function firmaLogoCiz() {
  $('#firmaLogoOn').innerHTML = firmaLogoGecici ? `<img src="${firmaLogoGecici}" alt="Logo"><button type="button" class="mini" id="firmaLogoSil">Logoyu kaldır</button>` : '';
}
function firmaKaydet(v) {
  const f = { ad: String(v.firmaAd || '').trim().slice(0, 60), iletisim: String(v.firmaIletisim || '').trim().slice(0, 100), logo: firmaLogoGecici || '' };
  const onceki = JSON.stringify(firmaOku());
  try { localStorage.setItem('kurgu.firma.v1', JSON.stringify(f)); if (JSON.stringify(f) !== onceki) esitAyarDegisti('firma'); } catch { alert('Firma bilgisi kaydedilemedi: tarayıcı deposu dolu olabilir. Daha küçük bir logo deneyin.'); }
}

// Fiyat listesi: birim fiyatlar bütün projelerde ortaktır (tarayıcıda saklanır, ortak depoyla eşitlenir)
function fiyatOku() {
  hazirKapakAyarla(tedarikOku().disKapak); // maliyet, teklif ve gelir raporu hazır kapakları aynı biçimde hesaplasın
  try { const f = JSON.parse(localStorage.getItem('kurgu.fiyat.v1')); return f && typeof f === 'object' && !Array.isArray(f) ? dovizUygula(f, tedarikOku().doviz) : {}; } catch { return {}; }
}
// Kağıt görünümleri (teknik çizim, kesim listesi, kesim planı, maliyet): aynı katmanda gösterilir
let kagit = '';
let tpGor = null; // toplu konutta açık alt sayfa: { ne, no }
const tpAdi = () => `${P.ad || 'Proje'} · ${topluAyari(P).daire.length} daire`;
const tpPartiler = () => partiler(P).map((l, i) => topluProje(P, l, i + 1));
function tpSayfa() {
  if (!tpGor) { const h = topluSayfa(P, { birim: teklifToplami({ id: P.id }) }); projeAyarla(P.ayar); return h; }
  const { ne, no } = tpGor, L = tpPartiler(), q = L[no - 1], geri = `<p class="yazdirma tpGeri"><button type="button" data-tp-geri="1">‹ Toplu konut</button> ${no ? `Parti ${no}` : 'Bütün daireler'}</p>`;
  const h = ne === 'siparis' ? siparisSayfa(L[0], fiyatOku(), firmaOku(), tedarikOku(), new Date(), { ekler: L.slice(1), isAdi: tpAdi() }) : ne === 'plan' ? kesimPlaniSayfa(q) : ne === 'etiket' ? etiketSayfa(q, firmaOku()) : tezgahPlanSayfa(q, firmaOku());
  projeAyarla(P.ayar); return geri + h;
}
// Levha tasarrufu (tasarruf.js): sonuç, proje değişince düşer
let tsDurum = null, tsNo = 0;
const tsImza = () => JSON.stringify([P.id, P.aktifOda, P.moduller, P.ayar, P.renk, [...planEk]]);
function tasarrufTik(ne) {
  if (ne === 'ara') {
    const no = ++tsNo, imza = tsImza(), ara = tasarrufAra(P, kitaplikOku().filter(e => e?.id !== P.id && e?.proje?.oda && planEk.has(e.id)).map(e => e.proje));
    const adim = () => {
      if (no !== tsNo || kagit !== 'plan' || imza !== tsImza()) return;
      const r = ara.next(); projeAyarla(P.ayar);
      tsDurum = r.done ? { imza, sonuc: r.value } : { imza, ...r.value };
      if (r.done) kagitYenidenKur(); else { const b = $('#teknikIcerik .tsBolum'); if (b) b.outerHTML = tasarrufBolumu(tsDurum); setTimeout(adim, 0); }
    };
    adim(); return;
  }
  const a = tsDurum?.imza === tsImza() ? tsDurum.sonuc?.liste[Number(ne)]?.aday : null;
  if (!a) return;
  degistir(() => { for (const m of P.moduller) if (a.degis.has(m.id)) Object.assign(m, a.degis.get(m.id)); });
  tsDurum = { imza: tsImza(), uygulandi: a.yazi }; kagitYenidenKur();
}
// Levha ölçüsü karşılaştırma (levhakarsi.js)
let lkDurum = null, lkNo = 0;
const lkListeYaz = fn => { tedarikYaz(a => { const l = levhaListesi(a.levhalar); fn(l); a.levhalar = l; }); kagitYenidenKur(); };
const lkUygula = (kesim, yazi) => { degistir(() => { P.ayar = P.ayar || {}; const k = { ...(P.ayar.kesim || {}), ...kesim }; if (!k.olculer || !Object.keys(k.olculer).length) delete k.olculer; P.ayar.kesim = k; }); lkDurum = yazi ? { imza: tsImza(), uygulandi: yazi } : null; kagitYenidenKur(); };
function levhaTik(d) {
  if (d.lkSil != null) { lkListeYaz(l => l.splice(Number(d.lkSil), 1)); return; }
  if (d.lk === 'ekle') {
    const o = ['boy', 'en'].map(k => Math.round(Number($(`#teknikIcerik [data-lk-yeni="${k}"]`).value))).sort((x, y) => y - x);
    if (!olcuGecerli(o)) { bildir('Levha ölçüsünü milimetreyle yazın: boy 1000–4200, en 600–2200.'); return; }
    if (levhaListesi(tedarikOku().levhalar).some(x => x.o.join() === o.join())) { bildir('Bu ölçü listede var.'); return; }
    lkListeYaz(l => l.push({ o, acik: true })); return;
  }
  if (d.lk === 'ara') {
    const a = planAyari(P), l = [[a.boy, a.en], ...levhaListesi(tedarikOku().levhalar).filter(x => x.acik).map(x => x.o)];
    const no = ++lkNo, imza = tsImza(), ara = levhaAra(P, kitaplikOku().filter(e => e?.id !== P.id && e?.proje?.oda && planEk.has(e.id)).map(e => e.proje), l, fiyatOku());
    const adim = () => {
      if (no !== lkNo || kagit !== 'plan' || imza !== tsImza()) return;
      const r = ara.next(); projeAyarla(P.ayar);
      lkDurum = r.done ? { imza, sonuc: r.value } : { imza, ...r.value };
      if (r.done) kagitYenidenKur(); else { const s = $('#teknikIcerik .lkBolum [role=status]'), y = `Planlanıyor: ${r.value.sira} / ${r.value.toplam}`; if (s) s.textContent = y; else { const b = $('#teknikIcerik .lkBolum [data-lk=ara]'); if (b) b.outerHTML = `<p class="aciklama" role="status">${y}</p>`; } setTimeout(adim, 0); }
    };
    adim(); return;
  }
  const R = lkDurum?.imza === tsImza() ? lkDurum.sonuc : null; if (!R) return;
  if (d.lk === 'karma') lkUygula({ olculer: Object.fromEntries(R.karma.gruplar.map(g => [g.anahtar, { boy: g.olcu[0], en: g.olcu[1] }])) }, 'her malzeme kendi levha ölçüsünden');
  else { const s = R.satirlar[Number(d.lk)]; if (s) lkUygula({ boy: s.olcu[0], en: s.olcu[1], olculer: null }, `levha ${levhaOlcuYazi(s.olcu)} mm`); }
}
// Kesime hazır mı (hazirlik.js): ağır veriler sayfa açılırken bir kez toplanır, elle işaret konunca yeniden hesaplanmaz
let hzVeri = null, hzKoru = false;
function hazirlikHtml() {
  if (!hzKoru || !hzVeri) {
    const a = tedarikOku(), is = makineProgramlari(P), stokVar = Object.keys(a.stok || {}).length > 0;
    hzVeri = { sigmayan: is.sigmayan.length, levha: kesimPlani(P).levha, programlar: programDurumu(is), eksikOn: is.onYuz.filter(x => x.eksik).map(x => `${x.ad || 'Kapak'}: ${TAKIM_ADI[x.eksik]} yazılmamış`), takim: takimUyarilari(takimlar, a.sayac, bugunu()), stokVar,
      hirdavat: stokVar ? tumKalemler(P, fiyatOku(), { ...a, stokKullan: true }).filter(k => k.ihtiyac > 0 && k.miktar > 0) : [] };
  }
  hzKoru = false;
  const h = hazirlikSayfa(P, hazirlikListesi(P, hzVeri), firmaOku()); projeAyarla(P.ayar); return h;
}
const KAGIT = { fotolar: 'Ölçü fotoğrafları', bagmalzeme: 'Bağlantı malzemesi', hesap: 'Usta hesap makinesi', serbest: 'Serbest parça', doviz: 'Dövizle alınan malzeme', baslangic: 'Başlangıç listesi', teslimgun: 'Teslim günü', yeroneri: 'Banyo, vestiyer ve TV önerisi', odaoneri: 'Yatak ve genç odası önerisi', hizli: 'Hızlı fiyat', form: 'Müşteri bilgi formu', cihazyeri: 'Cihaz yerleri', zemin: 'Zemin eğimi', bakim: 'Bakım kılavuzu', asma: 'Asma planı', profil: 'Profil ve boru kesimi', gardirop: 'Gardırop önerisi', bant: 'Bantlama listesi', ergo: 'Ergonomi ve depolama', hazir: 'Kesime hazır mı', gonye: 'Duvar gönyesi', takim: 'Takım ve bakım', pano: 'Atölye panosu', ayirma: 'Ayırma listesi', recete: 'Donanım reçetesi', kapakatolye: 'Kapak atölyesi', kapakliste: 'Ölçüden kapak', program: 'CNC programları', kabul: 'Kabul levhası', oneri: 'Mutfak önerisi', fayans: 'Fayans ve zemin hesabı', cam: 'Cam ve ayna siparişi', led: 'LED ışık planı', toplu: 'Toplu konut', yeniden: 'Yeniden kesilecek parçalar', tezgahplan: 'Tezgah planı', tahta: 'Modül teknik resmi', teknik: 'Teknik çizim', kesim: 'Kesim listesi', plan: 'Kesim planı', etiket: 'Parça etiketleri', maliyet: 'Hırdavat ve maliyet', teklif: 'Teklif dosyası', montaj: 'Montaj şablonu', deneme: 'Atölye deneme sayfası', isleme: 'İşleme föyü', siparis: 'Tedarikçi siparişi', kapak: 'Kapak siparişi', gelir: 'Aylık gelir raporu', montajkart: 'Montaj günü kartı', kapilar: 'Kapı listesi', uretim: 'Üretim takibi', yedek: 'Yedekler', fiyatliste: 'Fiyat listesini dosyadan al', musteri: 'Müşteri rehberi', secenek: 'Teklif seçenekleri', tutanak: 'Teslim ve garanti belgesi', bugun: 'Bugün', sozlesme: 'Sipariş sözleşmesi', iscilik: 'İşçilik takibi', tesisat: 'Tesisat planı' };
// Tedarikçi siparişinde birlikte sipariş edilecek öbür işler (yalnızca bu oturumda)
const spEk = new Set();
function spToplu() {
  const l = takvimKayitlari().filter(e => e.id !== P.id && Array.isArray(e.proje.moduller) && e.proje.moduller.length).map(e => ({ e, is: isBilgisi(e.proje) })).filter(x => ['onay', 'uretim'].includes(x.is.durum) || spEk.has(x.e.id));
  for (const id of spEk) if (!l.some(x => x.e.id === id)) spEk.delete(id);
  return { ekler: l.filter(x => spEk.has(x.e.id)).map(x => x.e.proje), siparis: isBilgisi(P).siparis,
    isler: l.map(({ e, is }) => ({ id: e.id, ad: [e.ad, e.musteri].filter(Boolean).join(' · ') || 'Adsız', durum: DURUM_ADI[is.durum], siparis: is.siparis, secili: spEk.has(e.id) })) };
}
// Teklif dosyasının kapak görüntüsü: bu projenin son fotoğrafik görüntüsü varsa o, yoksa ekrandaki bakış (gerçekçi, seçimsiz, ölçüsüz)
let teklifGorsel = '', fotoSon = null;
let gelirAy = ''; // gelir raporunda gösterilen ay ('YYYY-AA'; boşsa bu ay)
let kapakHepsi = false; // kapak siparişinde melamin kapaklar da listelensin mi (yalnızca bu oturumda)
const planEk = new Set(); // kesim planında birlikte planlanan projelerin kimlikleri
function teklifGorselAl(ekrandan = false) {
  aksOynatAyarla(false); // resim kapaklar kapalı, aksesuarlar yerinde çekilir
  const canliVeri = canliResim();
  if (canliVeri) return canliVeri;
  if (!ekrandan && fotoSon && fotoSon.id === P.id) return fotoSon.veri;
  const onceki = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  let veri = '';
  try {
    secili = null; secililer = new Set(); yapiSecili = null; gizliDurdur = true;
    Object.assign(gorunum, { mod: 'gercek', olculer: false, acilis: false, ucgen: false, kapakAcik: false, kapakGizle: false });
    guncelle();
    veri = sahne.png(1600, 'image/jpeg');
  } catch (hata) { console.error(hata); }
  secili = onceki.secili; secililer = onceki.secililer; yapiSecili = onceki.yapiSecili; gizliDurdur = false;
  for (const a of Object.keys(gorunum)) if (!(a in onceki.gorunum)) delete gorunum[a];
  Object.assign(gorunum, onceki.gorunum);
  guncelle();
  return veri;
}
// Müşterinin odasında: pencere açıkken çizim temiz görünür (seçim, ölçü ve açık kapak yok), kapanınca eski haline döner
let odasindaOnce = null;
function odasindaBasla() {
  if (odasindaOnce) return;
  aksOynatAyarla(false); odasindaOnce = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  secili = null; secililer = new Set(); yapiSecili = null;
  Object.assign(gorunum, { mod: 'gercek', olculer: false, acilis: false, ucgen: false, kapakAcik: false, kapakGizle: false, aksam: false });
  guncelle();
}
function odasindaBitir() {
  const o = odasindaOnce; if (!o) return; odasindaOnce = null;
  secili = o.secili; secililer = o.secililer; yapiSecili = o.yapiSecili;
  for (const a of Object.keys(gorunum)) if (!(a in o.gorunum)) delete gorunum[a];
  Object.assign(gorunum, o.gorunum); guncelle();
}
// Teklif sayfaları A4 dikeydir (210 mm): dar ekranda sayfa ekrana sığacak kadar küçültülür
const teklifOlcek = () => document.documentElement.style.setProperty('--tk-olcek', String(Math.min(1, (window.innerWidth - 16) / 800)));
// Kağıt yeniden kurulur; yazılan kutunun odağı ve kaydırma yeri korunur
function kagitYenidenKur() {
  setTimeout(() => {
    const o = document.activeElement, ic = $('#teknikIcerik');
    const sec = o && ic.contains(o) ? ['fiyat', 'maliyet', 'aks', 'plan'].map(k => o.dataset[k] != null ? `[data-${k}="${CSS.escape(o.dataset[k])}"]` : '').find(Boolean) : '';
    const kay = $('#teknik').scrollTop;
    ic.innerHTML = kagitIcerik();
    if (['program', 'kabul', 'kapakatolye'].includes(kagit)) pgTuvalKur();
    $('#teknik').scrollTop = kay;
    if (sec) ic.querySelector(sec)?.focus();
  }, 0);
}
function aksesuarSil(i) {
  degistir(() => { const l = aksesuarListesi(P); l.splice(i, 1); P.aksesuar = l; });
  if (kagit === 'teklif') kagitYenidenKur();
}
const csBilgi = () => { const a = tedarikOku(), ted = a.liste.find(t => t.id === a.grup.Cam) || null; return { ted, tel: telefonNo(ted?.tel), no: siparisNo(P).replace(/^S-/, 'C-'), gun: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) }; };
function kagitIcerik() {
  if (kagit === 'tahta') { const h = tahta ? tahtaSayfa(tahta.m, P, tahta.ad) : ''; projeAyarla(P.ayar); return h; }
  if (kagit === 'musteri') { const L = mrListe(); return musteriSayfa(musteriAra(L, mrAra), { ara: mrAra, tumSayi: L.length }); }
  if (kagit === 'secenek') { const h = secenekSayfa(P, fiyatOku(), firmaOku(), skGorsel); projeAyarla(P.ayar); return h; }
  if (kagit === 'tutanak') { const h = tutanakSayfa(P, firmaOku(), { garanti: tedarikOku().garanti, teklifToplam: teklifToplami({ id: P.id, proje: P }) }); projeAyarla(P.ayar); return h; }
  if (kagit === 'bugun') return bugunHtml();
  if (kagit === 'toplu') return tpSayfa();
  if (kagit === 'yeniden') { const h = yenidenSayfa(P, firmaOku(), { stok: artikOku(), son: utSon, kamera: 'BarcodeDetector' in window, neden: ykNeden, acikModul: ykModul }); projeAyarla(P.ayar); return h; }
  if (kagit === 'oneri') { const q = oneriOdasi(P, onGirdi); onListe = oneriler(q); const h = oneriSayfa(P, onGirdi, onListe, fiyatOku(), firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'gardirop') { gaListe = gardiroplar(P); const h = gardiropSayfa(P, gaListe, fiyatOku(), firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'teslimgun') return tgIcerik();
  if (kagit === 'serbest') { const h = serbestSayfa(P, sbGirdi, listeTeklifBolumu(P, fiyatOku(), 'parca')); projeAyarla(P.ayar); return h; }
  if (kagit === 'bagmalzeme') { const h = baglantiSayfa(P, tedarikOku().baglanti); projeAyarla(P.ayar); return h; }
  if (kagit === 'hesap') return hesapSayfa(hsOku());
  if (kagit === 'doviz') return dovizSayfa(tedarikOku().doviz, flKalemler(), bugunu(), dvEtki);
  if (kagit === 'baslangic') return baslangicSayfa(bsDurum());
  if (kagit === 'odaoneri') { ooListe = odaOnerileri(P); const h = odaOneriSayfa(P, ooListe, fiyatOku(), firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'yeroneri') { yoListe = yerOnerileri(P); const h = yerOneriSayfa(P, yoListe, fiyatOku(), firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'hizli') return hfIcerik();
  if (kagit === 'form') return fmIcerik();
  if (kagit === 'profil') { const h = profilSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'ergo') { const h = ergonomiSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'hazir') return hazirlikHtml();
  if (kagit === 'asma') { const h = asmaSayfa(P, firmaOku(), asmaSvg); projeAyarla(P.ayar); return h; }
  if (kagit === 'bant') { const h = bantSayfa(P, firmaOku(), renkIsmi); projeAyarla(P.ayar); return h; }
  if (kagit === 'gonye') return gonyeSayfa(P);
  if (kagit === 'zemin') return kotSayfa(P);
  if (kagit === 'cihazyeri') { const h = cihazSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'bakim') { const h = bakimSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'fayans') { const h = fayansSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'takim') return takimSayfa(tedarikOku(), firmaOku(), { bugun: bugunu(), sorun: tkSorun });
  if (kagit === 'pano') { const V = panoVerisi(takvimKayitlari(), bugunu(), { hiz: tedarikOku().sure.uretim }); projeAyarla(P.ayar); return panoSayfa(V, firmaOku(), { bugun: bugunu() }); }
  if (kagit === 'ayirma') { const h = ayirmaSayfa(P); projeAyarla(P.ayar); return h; }
  if (kagit === 'recete') { const h = receteSayfa(P, tedarikOku().recete); projeAyarla(P.ayar); return h; }
  if (kagit === 'kapakatolye') { const h = kaSayfa(); projeAyarla(P.ayar); return h; }
  if (kagit === 'kapakliste') { const h = kapakListeSayfa(P, klGirdi, listeTeklifBolumu(P, fiyatOku(), 'kapak')); projeAyarla(P.ayar); return h; }
  if (kagit === 'program') { tedarikOku(); const is = makineProgramlari(P); pgListe = programDurumu(is); pgAcik = Math.min(pgAcik, Math.max(0, pgListe.length - 1)); const h = programSayfa(P, pgListe, { sigmayan: is.sigmayan.length, secilmeyen: pgSecilmeyen, acik: pgAcik, klasor: pgKlasor?.name || '', klasorVar: 'showDirectoryPicker' in window, eksikOn: is.onYuz.filter(x => x.eksik), kesilen: isBilgisi(P).kesilen }); projeAyarla(P.ayar); return h; }
  if (kagit === 'kabul') { pgKabul = kabulLevhasi(pgKabulAyar); return kabulSayfa(pgKabul, firmaOku()); }
  if (kagit === 'cam') { const h = camSayfa(P, firmaOku(), csBilgi()); projeAyarla(P.ayar); return h; }
  if (kagit === 'led') { const h = ledSayfa(P, firmaOku(), ledSvg); projeAyarla(P.ayar); return h; }
  if (kagit === 'tezgahplan') { const h = tezgahPlanSayfa(P, firmaOku()); projeAyarla(P.ayar); return h; }
  if (kagit === 'tesisat') { const h = tesisatSayfa(P, firmaOku(), tsKim); projeAyarla(P.ayar); return h; }
  if (kagit === 'sozlesme') { const h = sozlesmeSayfa(P, firmaOku(), fiyatOku(), { metin: tedarikOku().sozlesme.metin, teklifToplam: teklifToplami({ id: P.id, proje: P }) }); projeAyarla(P.ayar); return h; }
  if (kagit === 'iscilik') return iscilikHtml();
  if (kagit === 'fiyatliste') return fiyatListeSayfa({ ...fl, kalemSayisi: flKalemler().length });
  if (kagit === 'yedek') return yedekSayfa(ydDurum || { cihaz: { proje: kitaplikOku().length }, ic: [], klasor: null, klasorDestek: false, son: {}, sunucu: false });
  if (kagit === 'uretim') { const h = uretimSayfa(P, firmaOku(), { asama: utAsama, son: utSon, kamera: 'BarcodeDetector' in window }); projeAyarla(P.ayar); return h; }
  if (kagit === 'fotolar') return fotoSayfa(P);
  if (kagit === 'kapilar') { const h = kapiSayfa(P, odaGorunumleri(P)); projeAyarla(P.ayar); return h; }
  if (kagit === 'montajkart') { const h = montajKartSayfa(P, usta ? { ad: $('#misafirFirma').textContent } : firmaOku(), usta); projeAyarla(P.ayar); return h; }
  if (kagit === 'gelir') {
    const f = fiyatOku(), bugun = bugunu(), k = takvimKayitlari().map(e => ({ ...e, teklifToplam: teklifToplami(e) }));
    const R = gelirRaporu(k, gelirAy || bugun.slice(0, 7), { bugun, malzeme: e => maliyet(e.id === P.id ? P : e.proje, f).malzeme });
    projeAyarla(P.ayar); return gelirSayfa(R, firmaOku(), { bugun });
  }
  if (kagit === 'kapak') { const h = kapakSiparisSayfa(P, firmaOku(), tedarikOku(), { hepsi: kapakHepsi }); projeAyarla(P.ayar); return h; }
  if (kagit === 'siparis') { const h = siparisSayfa(P, fiyatOku(), firmaOku(), tedarikOku(), new Date(), spToplu()); projeAyarla(P.ayar); return h; }
  if (kagit === 'teklif') { const f = fiyatOku(), t = teklifDurumu() + teklifGiris(P, f) + birimMetin(teklifSayfa(P, f, firmaOku(), teklifGorsel)); projeAyarla(P.ayar); return t; }
  // kesim planında birlikte planlanacak projeler (yalnızca bu oturumda; projeye yazılmaz)
  const kitap = kagit === 'plan' ? kitaplikOku().filter(e => e?.id !== P.id && e?.proje?.oda && Array.isArray(e.proje.moduller)) : [];
  for (const id of planEk) if (!kitap.some(e => e.id === id)) planEk.delete(id);
  const h = kagit === 'etiket' ? etiketSayfa(P, firmaOku(), { boy: tedarikOku().etiketBoy, bas: etkBas }) : kagit === 'isleme' ? islemeSayfa(P) : kagit === 'montaj' ? montajSayfa(P, tedarikOku().recete) : kagit === 'deneme' ? denemeSayfa(P) : kagit === 'teknik' ? teknikSayfa(P) : kagit === 'kesim' ? kesimSayfa(P)
    : kagit === 'plan' ? kesimPlaniSayfa(P, kitap.filter(e => planEk.has(e.id)).map(e => e.proje), kitap.map(e => ({ id: e.id, ad: e.ad || e.proje.ad || 'Adsız', secili: planEk.has(e.id) })), artikOku(), pl => levhaBolumu(lkDurum?.imza === tsImza() ? lkDurum : null, levhaListesi(tedarikOku().levhalar), pl) + tasarrufBolumu(tsDurum?.imza === tsImza() ? tsDurum : null)) : maliyetSayfa(P, fiyatOku(), firmaOku());
  projeAyarla(P.ayar);
  return h;
}
// CNC programları: denetim, benzetim, makine klasörü ve kabul levhası (programsayfa.js, programoku.js, kabullevha.js)
let pgListe = [], pgAcik = 0, pgKlasor = null, pgKabul = null, pgKabulAyar = {}, pgOyna = null;
const pgSecilmeyen = new Set();
function pgTuvalKur() {
  pgOyna?.dur(); pgOyna = null;
  const t = $('#teknikIcerik [data-pg-tuval]'), metin = kagit === 'kapakatolye' ? kaPrg?.metin : kagit === 'kabul' ? pgKabul?.metin : pgListe[pgAcik]?.metin; if (!t || !metin) return;
  const d = $('#teknikIcerik [data-pg="oynat"]'), c = $('#teknikIcerik [data-pg-cubuk]'), o = $('#teknikIcerik [data-pg-an]');
  pgOyna = benzetimKur(t, kagit === 'program' && pgListe[pgAcik]?.on ? pgListe[pgAcik].denetim.oku : programOku(metin), { bitince: () => { if (d) d.textContent = 'Oynat'; }, ilerle: x => { if (c) c.value = Math.round(x * 1000); if (o) o.textContent = '%' + Math.round(x * 100); } });
}
async function pgKlasorSec() {
  const k = await showDirectoryPicker({ id: 'artapp-makine', mode: 'readwrite' }); pgKlasor = k; await makineKlasoruKaydet(k).catch(() => {}); return k;
}
async function pgGonder(dosyalar) {
  let k = pgKlasor;
  if (!k || (await k.requestPermission({ mode: 'readwrite' })) !== 'granted') k = await pgKlasorSec();
  for (const f of dosyalar) await klasoreYaz(k, [f.ad], f.veri);
  return k.name;
}
// Program makinede kesildi: parçalar üretim takibinde işaretlenir, takımların metresi ve delik sayısı artar; geri alınabilir
function pgKesildi(g) {
  if (!g) return; const K = isBilgisi(P).kesilen?.[g.ad], U = K || programKullanimi(g.denetim.oku, takimlar, g.on ? g.adet : 1), nolar = g.on ? [] : g.parcalar.map(c => c.no);
  tedarikYaz(a => { a.sayac = kullanimEkle(a.sayac, U, K ? -1 : 1); });
  isYaz(P.id, is => { const k = { ...(is.kesilen || {}) }; if (K) delete k[g.ad]; else k[g.ad] = { kod: g.kod, gun: bugunu(), ...U };
    const y = { ...gunlukIsle(is, nolar.reduce((u, no) => asamaIsaretle(u, no, 'kesim', !K), { ...is.uretim })), kesilen: k }; return !K && nolar.length && ['teklif', 'onay'].includes(y.durum) ? durumDegis(y, 'uretim') : y; });
  bildir(K ? `${g.ad}: kesildi işareti kaldırıldı.` : `${g.ad} kesildi. ${nolar.length ? `${nolar.length} parça üretim takibinde işaretlendi, takım` : 'Takım'} kullanımına eklendi.`); kagitYenidenKur();
}
// Takım ve bakım sayfası (takimsayfa.js)
let tkSorun = '';
function tkTik(b) {
  const d = b.dataset, oku = a => $(`#teknikIcerik [${a}]`)?.value.trim() || ''; tkSorun = '';
  if (d.tkIs === 'matkap') { const m = { cap: oku('data-tk-yeni="cap"'), t: oku('data-tk-yeni="t"'), devir: oku('data-tk-yeni="devir"') }; tkSorun = matkapSorunu(m, takimlar.matkap); if (!tkSorun) tedarikYaz(a => { const T = takimAyari(a.takim); T.matkap.push(m); a.takim = T; }); }
  else if (d.tkSil) tedarikYaz(a => { const T = takimAyari(a.takim); T.matkap = T.matkap.filter(m => String(m.cap) !== d.tkSil); a.takim = T; });
  else if (d.tkYenilendi) { const [k, is] = d.tkYenilendi.split('|'); tedarikYaz(a => { a.sayac = takimYenilendi(a.sayac, k, is, bugunu()); }); bildir(is === 'bilendi' ? 'Bileme yazıldı, sayaç sıfırlandı.' : 'Değişim yazıldı, sayaç sıfırlandı.'); }
  else if (d.tkYapildi) tedarikYaz(a => { a.sayac = bakimYapildi(a.sayac, d.tkYapildi, bugunu()); });
  else if (d.tkBsil) { if (!confirm('Bu bakım işi listeden silinsin mi?')) return; tedarikYaz(a => { const s = sayacAyari(a.sayac); s.bakim = s.bakim.filter(x => x.id !== d.tkBsil); a.sayac = s; }); }
  else if (d.tkIs === 'ornek') tedarikYaz(a => { const s = sayacAyari(a.sayac); s.bakim.push(...ORNEK_BAKIM.map(([ad, her, birim]) => ({ id: yeniKimlik(), ad, her, birim, son: '', sonDk: 0 }))); a.sayac = s; });
  else if (d.tkIs === 'bakim') { const ad = oku('data-tk-byeni="ad"'); if (!ad) return bildir('Önce bakım işinin adını yazın.'); tedarikYaz(a => { const s = sayacAyari(a.sayac); s.bakim.push({ id: yeniKimlik(), ad, her: oku('data-tk-byeni="her"'), birim: oku('data-tk-byeni="birim"'), son: bugunu(), sonDk: s.dk }); a.sayac = s; }); }
  kagitYenidenKur();
}
function tkDegisti(el) {
  if (el.dataset.tk) { const [k, alan] = el.dataset.tk.split('.'); tkSorun = ''; tedarikYaz(a => { const T = takimAyari(a.takim); T[k] = { ...T[k], [alan]: el.value.trim() }; a.takim = T; }); kagitYenidenKur(); return true; }
  if (el.dataset.tkSinir) { tedarikYaz(a => { const s = sayacAyari(a.sayac), x = s.takim[el.dataset.tkSinir] ||= { kul: 0, sinir: 0, gecmis: [] }; x.sinir = Number(el.value.replace(',', '.')) || 0; a.sayac = s; }); kagitYenidenKur(); return true; }
  return el.dataset.tkYeni !== undefined || el.dataset.tkByeni !== undefined;
}
async function pgTik(b) {
  const is = b.dataset.pg;
  if (b.dataset.pgAc !== undefined) { pgAcik = Number(b.dataset.pgAc); kagitYenidenKur(); $('#teknikIcerik .pgBenzetim')?.scrollIntoView({ block: 'start' }); return; }
  if (is === 'oynat') { if (pgOyna?.oynuyor) { pgOyna.dur(); b.textContent = 'Oynat'; } else { pgOyna?.oynat(); b.textContent = 'Durdur'; } return; }
  if (is === 'kabul') return kagitAc('kabul');
  if (is === 'takim') { tkSorun = ''; return kagitAc('takim'); }
  if (b.dataset.pgKes !== undefined) return pgKesildi(pgListe[Number(b.dataset.pgKes)]);
  if (is === 'geri') return kagitAc('program');
  b.disabled = true;
  try {
    if (is === 'klasor') { await pgKlasorSec(); kagitYenidenKur(); }
    else if (is === 'kabulIndir') { indir(new Blob([pgKabul.metin], { type: 'text/plain' }), pgKabul.ad + '.pcni'); bildir('Kabul levhasının programı indirildi.'); }
    else if (is === 'kabulGonder') { if (!('showDirectoryPicker' in window)) return bildir('Klasöre gönderme bilgisayarda Chrome ya da Edge ister. "Programı indir"i kullanın.', 7000); if (pgKabul.denetim.hata.length) return; const ad = await pgGonder([{ ad: pgKabul.ad + '.pcni', veri: pgKabul.metin }]); bildir(`Kabul levhası "${ad}" klasörüne yazıldı.`); }
    else if (is === 'zip' || is === 'gonder') {
      if (is === 'gonder' && !('showDirectoryPicker' in window)) return bildir('Klasöre gönderme bilgisayarda Chrome ya da Edge ister. "ZIP indir"i kullanın.', 7000);
      if (is === 'gonder' && (!pgKlasor || (await pgKlasor.requestPermission({ mode: 'readwrite' })) !== 'granted')) await pgKlasorSec(); // izin düğmeye basınca sorulur, paket sonra hazırlanır
      bildir('Programlar hazırlanıyor…', 20000);
      const sec = new Set(pgListe.filter(g => !pgSecilmeyen.has(g.ad) && !g.denetim.hata.length && !g.hata.length).map(g => g.ad)), k = await makinePaketi(P, { firma: firmaOku(), sec }); projeAyarla(P.ayar);
      if (is === 'zip') { indir(new Blob([k.veri], { type: 'application/zip' }), k.ad); bildir(`${k.levha + k.onYuz} program indirildi${k.atlanan ? ` · makinede yapılmayan ${k.atlanan} işlem (OKU.txt)` : ''}.`, 7000); }
      else { const ad = await pgGonder(k.dosyalar); kagitYenidenKur(); bildir(`${k.levha + k.onYuz} program "${ad}" klasörüne yazıldı${k.atlanan ? ` · makinede yapılmayan ${k.atlanan} işlem (OKU.txt)` : ''}.`, 7000); }
    }
  } catch (h) { if (h?.name !== 'AbortError') { console.error(h); bildir('Yazılamadı: ' + (h?.message || h), 9000); } }
  finally { b.disabled = false; }
}
function pgDegisti(el) {
  if (el.dataset.pgSec !== undefined) { el.checked ? pgSecilmeyen.delete(el.dataset.pgSec) : pgSecilmeyen.add(el.dataset.pgSec); kagitYenidenKur(); return true; }
  if (el.dataset.kb) { pgKabulAyar = { ...pgKabulAyar, [el.dataset.kb]: el.type === 'checkbox' ? el.checked : Number(el.value) }; kagitYenidenKur(); return true; }
  if (el.dataset.pgEgik !== undefined) { $('#teknikIcerik .pgSahne')?.classList.toggle('egik', el.checked); return true; }
  if (el.dataset.pgCubuk !== undefined) return true;
  return false;
}
// Kapak atölyesi ve ölçü listesinden kapak (kapakatolye.js, ozelkapak.js, kapaklistesi.js)
let etkBas = 1, kaModel = null, kaDegisti = false, kaOlcu = { boy: 716, en: 446, boy2: 0 }, kaPrg = null, klGirdi = {};
const kaProjede = () => P.ayar.ozelKapaklar || [], kaKitaplik = () => tedarikOku().kapakModel || [];
function kaSayfa() {
  if (!kaModel) kaModel = kaProjede()[0] ? ozelTamamla(kaProjede()[0]) : ozelTamamla({ ...HAZIR_KAPAK[0], kod: yeniKod() });
  const ayar = { ...P.ayar, ozelKapaklar: [...kaProjede().filter(m => m.kod !== kaModel.kod), kaModel] }, q = { ...P, ayar }; // taslak: yalnız bu hesapta
  projeAyarla(ayar); kaPrg = ornekProgram(kaModel, kaOlcu, q); projeAyarla(P.ayar);
  return kapakAtolyeSayfa(P, kaModel, { olcu: kaOlcu, kitaplik: kaKitaplik(), kayitli: kaProjede().some(m => m.kod === kaModel.kod), degisti: kaDegisti, program: kaPrg, secili: !!seciliModul() && kapakModelliMi(seciliModul()) });
}
function kapakAtolyeAc(kod = '') { const m = kod && kaProjede().find(x => x.kod === kod); if (m) { kaModel = ozelTamamla(m); kaDegisti = false; } kagitAc('kapakatolye'); }
const klYaz = fn => degistir(() => { const l = kapakListesi(P); fn(l); if (l.satir.length || l.model !== 'duz') P.kapakListe = l; else delete P.kapakListe; });
// ---- Serbest parça, teklif bölümü, döviz, başlangıç listesi ----
let sbGirdi = {}, dvEtki = null;
const sbYaz = fn => degistir(() => { const l = serbestListesi(P); fn(l); P.serbest = l; });
function sbTik(b) {
  const d = b.dataset;
  if (d.sbSil) { sbYaz(l => { l.satir = l.satir.filter(s => s.id !== d.sbSil); }); return kagitYenidenKur(); }
  if (d.sbIs === 'bosalt') { if (confirm('Serbest parçaların hepsi silinsin mi?\n(Geri al ile döndürülebilir.)')) { sbYaz(l => { l.satir = []; }); kagitYenidenKur(); } return; }
  const r = serbestOku($('#teknikIcerik [data-sb="metin"]').value, sbGirdi);
  if (r.satir.length) sbYaz(l => { l.satir.push(...r.satir.map(s => ({ ...s, id: yeniKimlik(), malzeme: l.malzeme, renk: l.renk, kalinlik: l.kalinlik }))); });
  sbGirdi = { ...sbGirdi, metin: r.okunmayan.join('\n'), okunmayan: r.okunmayan }; kagitYenidenKur();
  bildir(r.satir.length ? `${r.satir.length} satır eklendi (${r.birim} olarak okundu).` : 'Okunabilen ölçü yok. Örnek: Raf 764 x 300 x 4');
}
const hsOku = () => { try { const o = JSON.parse(localStorage.getItem('kurgu.hesap.v1')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
function hsDegisti(el) { // hesap makinesi: yalnız o bölümün sonucu yenilenir, yazılan kutu yerinde kalır
  const [b, k] = el.dataset.hs.split('|'), o = hsOku(); o[b] = { ...o[b], [k]: el.value };
  try { localStorage.setItem('kurgu.hesap.v1', JSON.stringify(o)); } catch { /* depolama kapalı */ }
  const s = $(`#teknikIcerik [data-hs-sonuc="${b}"]`); if (s) s.innerHTML = hesapSonucu(o, b);
}
function yeniSayfaDegisim(el) {
  const d = el.dataset, sy = v => Number(String(v).replace(',', '.'));
  if (d.hs) { hsDegisti(el); return true; }
  if (d.bm) { tedarikYaz(a => { const A = baglantiAyari(a.baglanti); if (d.bm === 'pay') A.pay = el.value === '' ? 10 : sy(el.value); else A.kutu[d.bm] = sy(el.value); a.baglanti = A; }); kagitYenidenKur(); return true; }
  if (d.sb) { sbGirdi = { ...sbGirdi, [d.sb]: el.value }; return true; }
  if (d.sbAyar) { sbYaz(l => { l[d.sbAyar] = el.type === 'number' ? sy(el.value) : el.value; if (d.sbAyar === 'malzeme') { delete l.renk; delete l.kalinlik; } }); kagitYenidenKur(); return true; }
  if (d.sbSatir) { const [id, k] = d.sbSatir.split('|'); sbYaz(l => { const s = l.satir.find(x => x.id === id), v = ['ad', 'malzeme', 'renk'].includes(k) ? el.value : sy(el.value); if (!s || (k === 'boy' && !(v >= 30 && v <= 5600)) || (k === 'en' && !(v >= 20 && v <= 2200))) return; s[k] = v; }); kagitYenidenKur(); return true; }
  if (d.lt) { const [ne, k] = d.lt.split('|'), a = ne === 'kapak' ? 'kapakListe' : 'serbest'; degistir(() => { const l = { ...P[a] }; if (el.checked) l[k] = true; else delete l[k]; P[a] = l; }); kagitYenidenKur(); return true; }
  if (d.dv || d.dvP !== undefined || d.dvF !== undefined) { dvDegisim(el); return true; }
  return false;
}
function dvDegisim(el) {
  const d = el.dataset, v = Math.max(0, Number(el.value) || 0), once = d.dv ? flTeklifler(fiyatOku()) : null;
  if (d.dvP !== undefined) {
    const k = flKalemler().find(x => x.anahtar === d.dvP), tl = fiyatOku()[d.dvP] || 0;
    if (!el.value && tl) fiyatYaz(d.dvP, tl); // TL'ye dönen kalem son karşılığıyla kalır
    tedarikYaz(a => { const D = dovizAyari(a.doviz); if (el.value) D.liste[d.dvP] = { p: el.value, f: D.kur[el.value] ? tl / D.kur[el.value] : 0, ad: k?.ad || D.liste[d.dvP]?.ad || '', birim: k?.birim || '' }; else delete D.liste[d.dvP]; a.doviz = D; });
  } else if (d.dvF !== undefined) tedarikYaz(a => { const D = dovizAyari(a.doviz); if (D.liste[d.dvF]) D.liste[d.dvF].f = v; a.doviz = D; });
  else { tedarikYaz(a => { const D = dovizAyari(a.doviz); D.kur[d.dv] = v; D.tarih = bugunu(); a.doviz = D; }); const s = new Map(flTeklifler(fiyatOku()).map(x => [x.id, x.t])); dvEtki = once.map(x => ({ ad: x.ad, eski: x.t, yeni: s.get(x.id) || 0 })).filter(x => Math.abs(x.yeni - x.eski) > 0.009); }
  kagitYenidenKur();
}
function fiyatYaz(anahtar, tl) { let f = {}; try { f = JSON.parse(localStorage.getItem('kurgu.fiyat.v1')) || {}; } catch { /* boş */ } f[anahtar] = tl; try { localStorage.setItem('kurgu.fiyat.v1', JSON.stringify(f)); esitAyarDegisti('fiyat'); } catch { /* depolama kapalı */ } }
// Fiyatı TL olarak elle yazılan kalem artık dövizle hesaplanmaz
function dovizdenCikar(anahtarlar) {
  const D = tedarikOku().doviz, l = anahtarlar.filter(k => D?.liste?.[k]); if (!l.length) return;
  tedarikYaz(a => { for (const k of l) delete a.doviz.liste[k]; }); bildir(l.length === 1 ? `“${D.liste[l[0]].ad}” artık TL fiyatıyla hesaplanıyor; dövize bağı kaldırıldı.` : `${l.length} kalemin döviz bağı kaldırıldı; TL fiyatı geçerli.`, 5000);
}
function bsDurum() {
  const f = fiyatOku(), F = firmaOku(), T = tedarikOku(), a = Object.keys(f).filter(k => f[k] > 0), son = ydSon();
  return { firma: F.ad, iletisim: F.iletisim, metre: a.filter(k => k.startsWith('mtul|')).length, alis: a.filter(k => !/^(mtul|m2|adet|cihaz|satis)\|/.test(k)).length, standart: !!localStorage.getItem('kurgu.standart.v1'), tedarikci: T.liste.length, teslim: !!T.teslim,
    isler: takvimKayitlari().filter(e => e.proje.moduller?.length || (e.proje.odalar || []).some(o => o.veri?.moduller?.length)).length, yedek: son.ic || son.klasor || son.indirme };
}
// Takvimi telefona aktarma: id verilirse yalnız o iş
async function takvimAktar(id = '') {
  const bugun = bugunu(), L = takvimKayitlari().filter(e => !id || e.id === id), m = new Map(L.map(e => [e.id, e]));
  const l = icsEtkinlikleri(takvimOlaylari(L.map(e => { const is = isBilgisi(e.proje), S = is.tarih.montaj && !is.montajGun ? isSuresiOku(e) : null; return S ? { ...e, tahminiGun: montajGunu(S.montajSaat, ekipKisi(is.ekip)) } : e; }), bugun), bugun, k => { const e = m.get(k), b = e?.proje.bilgi || {}; return { is: e?.ad, tel: b.tel, adres: b.adres }; });
  if (!l.length) { bildir(id ? 'Bu işte bugünden sonrası için ölçü, montaj, servis ya da taksit günü yok.' : 'Takvimde bugünden sonrası için ölçü, montaj, servis ya da taksit günü yok.', 5000); return; }
  const dosya = new File([icsDosyasi(l)], 'ARTAPP-takvim.ics', { type: 'text/calendar' });
  let paylas = false; try { paylas = matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [dosya] }); } catch { /* yok */ }
  if (paylas) try { await navigator.share({ files: [dosya], title: 'ARTAPP takvim' }); return; } catch (h) { if (h?.name === 'AbortError') return; }
  indir(dosya, dosya.name); bildir(`${l.length} gün takvim dosyasına yazıldı. Dosyayı telefonunuzda açıp “ekle” deyin.`, 6000);
}
function kaTik(b) {
  const d = b.dataset;
  if (d.kaHazir !== undefined) { kaModel = ozelTamamla({ ...HAZIR_KAPAK[d.kaHazir], kod: yeniKod() }); kaDegisti = true; return kagitYenidenKur(); }
  if (d.kaAc || d.kaKitap) { const m = (d.kaAc ? kaProjede() : kaKitaplik()).find(x => x.kod === (d.kaAc || d.kaKitap)); if (m) { kaModel = ozelTamamla(m); kaDegisti = false; } return kagitYenidenKur(); }
  if (d.klSil) { klYaz(l => { l.satir = l.satir.filter(s => s.id !== d.klSil); }); return kagitYenidenKur(); }
  if (d.klGit) return d.klGit === 'program' ? programAc() : kagitAc(d.klGit);
  if (d.klIs === 'model') return kapakAtolyeAc();
  if (d.klIs === 'bosalt') { if (confirm('Ölçü listesindeki bütün kapaklar silinsin mi?\n(Geri al ile döndürülebilir.)')) { klYaz(l => { l.satir = []; }); kagitYenidenKur(); } return; }
  if (d.klIs === 'ekle') {
    const r = listeOku($('#teknikIcerik [data-kl="metin"]').value, klGirdi);
    if (r.satir.length) klYaz(l => { l.satir.push(...r.satir.map(s => ({ ...s, id: yeniKimlik() }))); });
    klGirdi = { ...klGirdi, metin: r.okunmayan.join('\n'), okunmayan: r.okunmayan }; kagitYenidenKur();
    bildir(r.satir.length ? `${r.satir.length} satır eklendi (${r.birim} olarak okundu).` : 'Okunabilen ölçü yok. Örnek: 716 x 596 x 2'); return;
  }
  const is = d.kaIs, M = kaModel; if (!is) return;
  if (is === 'sil') {
    if (!confirm(`"${M.ad}" modeli silinsin mi? Bu projede kullanıldığı kapaklar düz kapağa döner.`)) return;
    degistir(() => {
      P.ayar.ozelKapaklar = kaProjede().filter(m => m.kod !== M.kod); if (!P.ayar.ozelKapaklar.length) delete P.ayar.ozelKapaklar;
      if (P.ayar.kapakModel === M.kod) P.ayar.kapakModel = 'duz'; for (const k of ['kapakModelUst', 'kapakModelBoy']) if (P.ayar[k] === M.kod) delete P.ayar[k];
      for (const l of [P.moduller, ...(P.odalar || []).map(o => o.veri?.moduller || [])]) for (const m of l) if (m.kapakModel === M.kod) delete m.kapakModel;
      if (P.kapakListe?.model === M.kod) P.kapakListe.model = 'duz';
    });
    tedarikYaz(a => { a.kapakModel = (a.kapakModel || []).filter(m => m.kod !== M.kod); }); kaModel = null; kaDegisti = false; kagitYenidenKur(); return bildir('Model silindi.');
  }
  const sm = is === 'modul' ? seciliModuller() : [];
  degistir(() => {
    const l = kaProjede(), i = l.findIndex(m => m.kod === M.kod); P.ayar.ozelKapaklar = i < 0 ? [...l, { ...M }] : l.map((m, j) => j === i ? { ...M } : m);
    if (is === 'hepsi') { P.ayar.kapakModel = M.kod; delete P.ayar.kapakModelUst; delete P.ayar.kapakModelBoy; }
    if (is === 'alt') { for (const k of ['kapakModelUst', 'kapakModelBoy']) if (!P.ayar[k]) P.ayar[k] = P.ayar.kapakModel || 'duz'; P.ayar.kapakModel = M.kod; } // öteki sıralar olduğu gibi kalır
    if (is === 'ust') P.ayar.kapakModelUst = M.kod; if (is === 'boy') P.ayar.kapakModelBoy = M.kod;
    for (const m of sm) m.kapakModel = M.kod;
    if (is === 'liste') P.kapakListe = { ...kapakListesi(P), model: M.kod };
  });
  tedarikYaz(a => { a.kapakModel = [...(a.kapakModel || []).filter(m => m.kod !== M.kod), { ...M }]; });
  kaDegisti = false; if (is === 'liste') return kagitAc('kapakliste');
  kagitYenidenKur(); bildir({ hepsi: 'Model bütün kapaklara uygulandı.', alt: 'Model alt dolaplara uygulandı.', ust: 'Model üst dolaplara uygulandı.', boy: 'Model boy dolaplara uygulandı.', modul: 'Model seçili dolaba uygulandı.', kaydet: 'Model kaydedildi.' }[is]);
}
function kaDegisim(el) {
  const d = el.dataset, sy = v => v === '' ? 0 : Number(String(v).replace(',', '.'));
  if (d.ka) { kaModel = ozelTamamla({ ...kaModel, [d.ka]: el.value }); kaDegisti = true; kagitYenidenKur(); return true; }
  if (d.kaOlcu) { const v = sy(el.value); kaOlcu = { ...kaOlcu, [d.kaOlcu]: d.kaOlcu === 'boy2' ? (v >= 150 ? Math.min(2700, v) : 0) : Math.min(d.kaOlcu === 'en' ? 1200 : 2700, Math.max(150, v || 150)) }; kagitYenidenKur(); return true; }
  if (d.kl) { klGirdi = { ...klGirdi, [d.kl]: el.value }; return true; }
  if (d.klAyar) { klYaz(l => { l[d.klAyar] = el.type === 'number' || d.klAyar === 'kulp' ? sy(el.value) : el.value; }); kagitYenidenKur(); return true; }
  if (d.klSatir) { const [id, k] = d.klSatir.split('|'); klYaz(l => { const s = l.satir.find(x => x.id === id); if (!s) return; const v = k === 'ad' || k === 'men' ? el.value : sy(el.value); if (['boy', 'en'].includes(k) && !(v >= 60 && v <= 3600)) return; s[k] = v; }); kagitYenidenKur(); return true; }
  return false;
}
function programAc() { pgAcik = 0; kagitAc('program'); makineKlasoruOku().then(k => { if (k && k !== pgKlasor) { pgKlasor = k; if (kagit === 'program') kagitYenidenKur(); } }).catch(() => {}); }
function kagitAc(tur) {
  if (kayitZamani) simdiKaydet();
  if (tur === 'teklif') { teklifGorsel = teklifGorselAl(); teklifOlcek(); }
  if (tur === 'secenek') skGorselAl();
  kagit = tur;
  $('#teknikBaslik').textContent = KAGIT[tur];
  $('#kesimCsvIndir').hidden = !(tur === 'kesim' || tur === 'maliyet');
  $('#teknikIcerik').innerHTML = kagitIcerik();
  $('#teknik').hidden = false; $('#teknik').scrollTop = 0;
  if (['program', 'kabul', 'kapakatolye'].includes(tur)) pgTuvalKur();
}
// Maliyet sayfasındaki hesaplanan hücreleri günceller (sayfa yeniden kurulmaz; yazılan kutu odağını korur)
function maliyetYenile() {
  const f = fiyatOku(), d = maliyetDegerleri(maliyet(P, f));
  projeAyarla(P.ayar);
  for (const el of $('#teknikIcerik').querySelectorAll('[data-d]')) {
    const v = d[el.dataset.d];
    if (v === undefined) continue;
    el.textContent = v;
    if (el.dataset.d === 'not') el.hidden = !v;
  }
  for (const el of $('#teknikIcerik').querySelectorAll('[data-w]')) if (d[el.dataset.w] !== undefined) el.style.width = d[el.dataset.w]; // gider dağılımı çubukları
  // aynı fiyat iki satırda olabilir (iki renkte aynı levha): öteki kutu da güncellensin
  for (const el of $('#teknikIcerik').querySelectorAll('[data-fiyat]')) if (el !== document.activeElement) el.value = f[el.dataset.fiyat] || '';
}
function kagitDegisti(e) {
  const el = e.target;
  if (pgDegisti(el) || kaDegisim(el) || tkDegisti(el)) return;
  if (el.dataset.etiketBoy) { etkBas = 1; tedarikYaz(a => { a.etiketBoy = el.value; }); kagitYenidenKur(); return; }
  if (el.dataset.etiketBas) { etkBas = Number(el.value) || 1; kagitYenidenKur(); return; }
  if (el.dataset.recete) { const i = el.dataset.recete.lastIndexOf('|'), a_ = el.dataset.recete.slice(0, i), alan = el.dataset.recete.slice(i + 1); tedarikYaz(a => { a.recete = { ...(a.recete || {}) }; a.recete[a_] = { ...(a.recete[a_] || {}), [alan]: el.value.trim() }; }); return; }
  if (el.dataset.tedAlan) { const [i, ad] = el.dataset.tedAlan.split('.'); tedarikYaz(a => { if (a.liste[i]) a.liste[i][ad] = el.value.trim(); }); kagitYenidenKur(); return; }
  if (el.dataset.disKapak) { tedarikYaz(a => { const s = new Set(a.disKapak); if (el.checked) s.add(el.dataset.disKapak); else s.delete(el.dataset.disKapak); a.disKapak = [...s]; }); kagitYenidenKur(); return; }
  if (el.dataset.hsMiktar) { // hırdavat stoğundaki miktar
    const v = Math.round((Number(el.value) || 0) * 100) / 100, k = el.dataset.hsMiktar;
    tedarikYaz(a => { a.stok = a.stok || {}; if (v > 0) a.stok[k] = { grup: el.dataset.hsGrup, ad: el.dataset.hsAd, birim: el.dataset.hsBirim, miktar: v }; else delete a.stok[k]; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.skAlan) { const [id, ad] = el.dataset.skAlan.split('|'); secenekYaz(l => { const s = l.find(x => x.id === id); if (s) s[ad] = el.value.trim(); }); kagitYenidenKur(); return; }
  if (planDegis(el, P.id, kagitYenidenKur)) return;
  if (el.dataset.sz) { sozlesmeYaz(s => { s[el.dataset.sz] = el.value.trim(); }); kagitYenidenKur(); return; }
  if (el.dataset.szMetin) { const v = el.value.trim(); tedarikYaz(a => { a.sozlesme = { metin: v === SOZLESME_METNI ? '' : v }; }); kagitYenidenKur(); return; }
  if (el.dataset.on) { onGirdi[el.dataset.on] = el.value; kagitYenidenKur(); return; }
  if (yeniSayfaDegisim(el)) return;
  if (el.dataset.tgIs) { tgSec = el.value; kagitYenidenKur(); return; }
  if (el.dataset.tg) { tgAyarYaz(t => { t[el.dataset.tg] = el.type === 'checkbox' ? el.checked : el.value; }); return; }
  if (el.dataset.oo) {
    degistir(() => { const g = { ...(P.ayar.odaOneri || {}) }, k = el.dataset.oo; if (el.value === '') delete g[k]; else g[k] = el.value; if (k === 'tur') delete g.yatak; P.ayar.odaOneri = g; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.yo) {
    degistir(() => { const g = { ...(P.ayar.yerOneri || {}) }, k = el.dataset.yo, v = el.type === 'checkbox' ? el.checked : el.value.trim(); if (v === '' || v === false) delete g[k]; else g[k] = ['bas', 'en'].includes(k) ? Math.round(Number(v)) : v; if (k === 'tur') delete g.duvar; if (k === 'tur' || k === 'duvar') { delete g.bas; delete g.en; } if (k === 'bas') delete g.en; P.ayar.yerOneri = g; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.hf) { hfYaz({ ...hfOku(), [el.dataset.hf]: el.type === 'checkbox' ? el.checked : el.value.trim(), ...(el.dataset.hf === 'tur' ? { a: '', b: '', duzen: '' } : {}) }); kagitYenidenKur(); return; }
  if (el.dataset.hfSec) { const s = new Set(hizliAyar(hfOku()).disi); if (el.checked) s.delete(el.dataset.hfSec); else s.add(el.dataset.hfSec); hfYaz({ ...hfOku(), disi: [...s] }); kagitYenidenKur(); return; }
  if (el.dataset.fm === 'gelen') { fmV.gelen = el.value; return; }
  if (el.dataset.fm === 'tel') { const t = el.value.trim(); if (t && !telefonNo(t)) { bildir('Numara anlaşılamadı. Örnek: 0532 000 00 00'); return; } try { localStorage.setItem('kurgu.firma.v1', JSON.stringify({ ...firmaOku(), cevapTel: t })); esitAyarDegisti('firma'); } catch { /* depolama kapalı olabilir */ } kagitYenidenKur(); return; }
  if (el.dataset.ga) {
    degistir(() => { const g = { ...(P.ayar.gardirop || {}) }, k = el.dataset.ga, v = el.value.trim(); if (v === '') delete g[k]; else g[k] = ['duvar', 'miktar'].includes(k) ? v : Math.round(Number(v)); if (k === 'duvar') { delete g.bas; delete g.en; } if (k === 'bas') delete g.en; P.ayar.gardirop = g; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.pf) {
    degistir(() => { const a = { ...(P.ayar.profil || {}) }, [k, t] = el.dataset.pf.split('.'), v = el.value.trim(), s = k === 'gola' ? v : v === '' ? null : Number(v); if (t) { a.boy = { ...(a.boy || {}) }; if (s == null) delete a.boy[t]; else a.boy[t] = s; } else if (s == null) delete a[k]; else a[k] = s; P.ayar.profil = a; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.egBoy) {
    const v = Math.round(Number(el.value)), [a, b] = BOY_SINIR; if (el.value.trim() && !(v >= a && v <= b)) { alert(`Boyu santimetre olarak yazın (${a}–${b}).`); kagitYenidenKur(); return; }
    degistir(() => { if (el.value.trim()) P.ayar.kullanan = v; else delete P.ayar.kullanan; }); kagitYenidenKur(); return;
  }
  if (el.dataset.asma) { degistir(() => { const a = asmaAyari(P), kg = { ...(P.ayar.asma?.kg || {}) }, [k, d] = el.dataset.asma.split('.'); if (k === 'kg') kg[d] = Number(el.value); else if (k === 'duvar') { a.duvar[d] = el.value; delete kg[d]; } else a[k] = k === 'yontem' ? el.value : Number(el.value); P.ayar.asma = { ...a, kg }; }); kagitYenidenKur(); return; }
  if (el.dataset.bn) { degistir(() => { P.ayar.bantlama = { ...bantAyari(P), [el.dataset.bn]: Number(el.value) }; P.ayar.bantlama = bantAyari(P); }); kagitYenidenKur(); return; }
  if (el.dataset.hz) { degistir(() => { P.ayar.hazir = { ...(P.ayar.hazir || {}), [el.dataset.hz]: el.checked ? 1 : 0 }; }); hzKoru = true; kagitYenidenKur(); return; }
  if (el.dataset.kt) {
    degistir(() => { const k = kotAyari(P), [a, b] = el.dataset.kt.split('.'), v = el.value.trim() === '' ? null : Number(el.value); if (b) k.nokta[b] = v; else k[a] = v; P.oda.kot = k; P.oda.kot = kotAyari(P); });
    kagitYenidenKur(); return;
  }
  if (el.dataset.bk) { degistir(() => { P.ayar.bakim = { ...bakimAyari(P), [el.dataset.bk]: el.value.trim() }; P.ayar.bakim = bakimAyari(P); }); kagitYenidenKur(); return; }
  if (el.dataset.cy) {
    const [id, tur, a] = el.dataset.cy.split('|'), v = Math.round(Number(el.value)) || 0;
    degistir(() => {
      const m = odaGorunumleri(P).flatMap(o => o.proje.moduller).find(o => o.id === id); if (!m) return;
      const n = { ...m.cihazNis }, t = { ...n[tur] }; if (v >= 100 && v <= 2500) t[a] = v; else delete t[a];
      if (Object.keys(t).length) n[tur] = t; else delete n[tur];
      if (Object.keys(n).length) m.cihazNis = n; else delete m.cihazNis;
    });
    kagitYenidenKur(); return;
  }
  if (el.dataset.gn) {
    degistir(() => { const g = gonyeAyari(P), [k, a] = el.dataset.gn.split('.'), v = el.value.trim() === '' ? null : Number(el.value); (k === 'sakul' ? g.sakul : g.kose[k])[a] = v; P.oda.gonye = g; P.oda.gonye = gonyeAyari(P); });
    kagitYenidenKur(); return;
  }
  if (el.dataset.fy || el.dataset.fyDuvar) {
    degistir(() => {
      const F = fayansAyari(P);
      if (el.dataset.fyDuvar) F.duvar.duvarlar = el.checked ? [...F.duvar.duvarlar, el.dataset.fyDuvar] : F.duvar.duvarlar.filter(d => d !== el.dataset.fyDuvar);
      else { const [y, a] = el.dataset.fy.split('.'); if (a === 'olcu') { if (el.value) [F[y].w, F[y].h] = el.value.split('x').map(Number); } else F[y][a] = el.type === 'checkbox' ? el.checked : a === 'duzen' ? el.value : Number(el.value); }
      P.ayar.fayans = F; P.ayar.fayans = fayansAyari(P);
    });
    kagitYenidenKur(); return;
  }
  if (el.dataset.cs) { degistir(() => { const a = el.dataset.cs, v = a === 'arasi' ? el.checked : ['tur', 'aynaKenar'].includes(a) ? el.value : Number(el.value); P.ayar.camSiparis = { ...camAyarlari(P), [a]: v }; P.ayar.camSiparis = camAyarlari(P); }); kagitYenidenKur(); return; }
  if (el.dataset.led) {
    const a = el.dataset.led;
    degistir(() => {
      if (a === 'led' || a === 'ledBaza') P.ayar[a] = el.checked ? 1 : 0;
      else if (a === 'raf') P.moduller.forEach(m => { if (alanlar(m).icLed && (!AGACLI.has(m.tip) || !el.checked || ozelYerlesim(m).hucreler.some(o => !o.don && (o.tur === 'acik' || String(o.tur).startsWith('cam'))))) { if (el.checked) m.icLed = 1; else delete m.icLed; } });
      else P.ayar.ledPlan = { ...ledAyari(P.ayar), [a]: a === 'teklif' ? el.checked : Number(el.value) };
    });
    kagitYenidenKur(); return;
  }
  if (el.dataset.ledKumanda) { degistir(() => { const l = ledAyari(P.ayar); l.kumanda[el.dataset.ledKumanda] = el.value; P.ayar.ledPlan = l; }); kagitYenidenKur(); return; }
  if (el.dataset.tp) { degistir(() => { P.toplu = { ...topluAyari(P), [el.dataset.tp]: Number(el.value) }; P.toplu = topluAyari(P); }); kagitYenidenKur(); return; }
  if (el.dataset.tpd) {
    const [i, alan] = el.dataset.tpd.split('|');
    degistir(() => { const T = topluAyari(P), d = T.daire[i]; if (!d) return; d[alan] = alan === 'ayna' ? el.checked : el.value; if (alan === 'durum') d.tarih = el.value === 'bekler' ? '' : bugunu(); P.toplu = topluAyari({ toplu: T }); });
    if (alan !== 'not') kagitYenidenKur(); return;
  }
  if (el.dataset.ykNeden) { ykNeden = el.value; return; }
  if (el.dataset.ykNo) {
    const no = Number(el.dataset.ykNo); ykModul = el.closest('[data-yk-modul]')?.dataset.ykModul || '';
    if (el.checked) utSon = yenidenEkle(no);
    else { const x = yenidenCoz(P, isBilgisi(P).yeniden.filter(k => !k.bitti)).find(y => y.etiket?.no === no); projeAyarla(P.ayar); if (x) isYaz(P.id, is => ({ ...is, yeniden: is.yeniden.filter(k => k.id !== x.kalem.id) })); utSon = null; }
    kagitYenidenKur(); return;
  }
  if (el.dataset.tzDelik) { // tezgaha açılacak delik: cihazın kılavuzundaki ölçü
    const [id, tur, k] = el.dataset.tzDelik.split('|'), n = Number(el.value);
    degistir(() => {
      const m = P.moduller.find(x => x.id === id) || (P.odalar || []).flatMap(o => o.veri?.moduller || []).find(x => x.id === id); if (!m) return;
      const t = { ...(m.tezgahDelik || {}) }, o = { ...(t[tur] || {}) };
      if (el.value !== '' && n >= DELIK_SINIR[0] && n <= DELIK_SINIR[1]) o[k] = Math.round(n); else delete o[k];
      if (Object.keys(o).length) t[tur] = o; else delete t[tur];
      if (Object.keys(t).length) m.tezgahDelik = t; else delete m.tezgahDelik;
    });
    kagitYenidenKur(); return;
  }
  if (el.dataset.tz) {
    const ad = el.dataset.tz, h = PLAKALAR[el.value];
    if (ad === 'hazir' && !h) return;
    degistir(() => { const t = { ...(P.ayar.tezgahPlaka || {}) }; if (ad === 'hazir') [, t.boy, t.en, t.testere, t.kenar] = h; else t[ad] = ad === 'damar' ? el.checked : el.value === '' ? null : Number(el.value); P.ayar.tezgahPlaka = t; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.tsKim) { tsKim = el.value; kagitYenidenKur(); return; }
  if (el.dataset.caAy) { caAy = el.value; kagitYenidenKur(); return; }
  if (el.dataset.us) { const [i, ad] = el.dataset.us.split('|'); tedarikYaz(a => { if (a.ustalar[i]) a.ustalar[i][ad] = ad === 'ucret' ? Number(el.value) || 0 : el.value.trim(); }); kagitYenidenKur(); $('#teknikIcerik .caAyar details').open = true; return; }
  if (el.dataset.tn) { tutanakYaz(t => { t[el.dataset.tn] = el.value.trim(); }); kagitYenidenKur(); return; }
  if (el.dataset.tnGaranti) { const v = el.value.trim(); tedarikYaz(a => { a.garanti = { ...a.garanti, [el.dataset.tnGaranti]: el.dataset.tnGaranti === 'metin' && v === GARANTI_METNI ? '' : v }; }); kagitYenidenKur(); return; }
  if (el.dataset.spEk) { if (el.checked) spEk.add(el.dataset.spEk); else spEk.delete(el.dataset.spEk); kagitYenidenKur(); return; }
  if (el.dataset.hsKullan) { tedarikYaz(a => { a.stokKullan = el.checked; }); kagitYenidenKur(); return; }
  if (el.dataset.flDosya) {
    const f = el.files?.[0]; el.value = ''; if (!f) return;
    f.arrayBuffer().then(b => tabloOku(f.name, b)).then(rows => {
      if (!rows.length) throw new Error('Dosyada satır bulunamadı.');
      fl = { ...fl, dosya: { ad: f.name }, rows, sutun: sutunTahmin(rows), sonuc: null }; flEsle(); kagitYenidenKur();
    }).catch(h => alert(h.message || 'Dosya okunamadı.'));
    return;
  }
  if (el.dataset.flSutun) { fl.sutun = { ...fl.sutun, [el.dataset.flSutun]: Number(el.value) }; flEsle(); kagitYenidenKur(); return; }
  if (el.dataset.flSec) { const k = fl.eslesme.find(x => x.anahtar === el.dataset.flSec); if (k) { k.sec = Number(el.value); k.kaynak = ''; k.uygula = k.sec >= 0; } kagitYenidenKur(); return; }
  if (el.dataset.flUygula) { const k = fl.eslesme.find(x => x.anahtar === el.dataset.flUygula); if (k) k.uygula = el.checked; kagitYenidenKur(); return; }
  if (el.dataset.flIskonto || el.dataset.flKdv) { fl[el.dataset.flIskonto ? 'iskonto' : 'kdv'] = Math.max(0, Number(el.value) || 0); kagitYenidenKur(); return; }
  if (el.dataset.ydDosya) {
    const f = el.files?.[0]; el.value = ''; if (!f) return;
    f.text().then(t => yedektenYukle(yedekCoz(t))).catch(h => alert(h.message));
    return;
  }
  if (el.dataset.utIsaret) {
    const [no, a] = el.dataset.utIsaret.split('|');
    uretimYaz(u => asamaIsaretle(u, Number(no), a, el.checked)); utSon = null; kagitYenidenKur(); return;
  }
  if (el.dataset.mkModul || el.dataset.mkKontrol) {
    const tur = el.dataset.mkModul ? 'modul' : 'kontrol', k = el.dataset.mkModul || el.dataset.mkKontrol;
    montajYaz(m => { if (el.checked) m[tur][k] = true; else delete m[tur][k]; }); kagitYenidenKur(); return;
  }
  if (el.dataset.kpYap) { // kapı listesinden “biz yapıyoruz” işareti; kapı başka odada olabilir
    const [o, id] = el.dataset.kpYap.split('|'), i = Number(o);
    degistir(() => { const m = (i === P.aktifOda || !P.odalar?.length ? P.moduller : P.odalar[i].veri.moduller).find(x => x.id === id); if (m) { if (el.checked) m.kapiYap = 1; else delete m.kapiYap; } });
    $('#ozellik').dataset.id = ''; kagitYenidenKur(); return;
  }
  if (el.dataset.mkUsta) { if (el.dataset.mkUsta === 'ad') usta.ad = el.value.trim(); else usta.bitti = el.checked; ustaYaz(); return; }
  if (el.dataset.mkeFoto) {
    const f = el.files?.[0], id = el.dataset.mkeFoto; if (!f) return;
    fotoKucult(f, 900, 0.6).then(v => v.length < 300000 ? v : fotoKucult(f, 640, 0.5)).then(v => { if (!depoYeri(v.length)) { bildir(DEPO_DOLU, 9000); return; } montajYaz(m => { const e = m.eksikler.find(x => x.id === id); if (e) e.foto = v; }); kagitYenidenKur(); bildir('Fotoğraf eklendi.'); }, () => bildir('Fotoğraf okunamadı.'));
    return;
  }
  if (el.dataset.fnEkle) { const f = el.files?.[0]; el.value = ''; if (f) fotoOku(f).then(x => { x.yer = 'genel'; fotoNotAc(x, { kaydet: y => { degistir(() => { P.fotolar = [...fotolarTemiz(P.fotolar), y].slice(0, FOTO_SINIR); }); kagitYenidenKur(); }, sil: () => {} }); }, h => bildir(h.message || 'Fotoğraf okunamadı.', 8000)); return; }
  if (el.dataset.mkEksik) { montajYaz(m => { m.eksik = el.value; }); return; }
  if (el.dataset.mkFoto) {
    const f = el.files?.[0]; if (!f) return;
    fotoKucult(f).then(v => { if (!depoYeri(v.length)) { bildir(DEPO_DOLU, 9000); return; } montajYaz(m => { m.foto.push({ v, gun: bugunu() }); }); kagitYenidenKur(); bildir('Fotoğraf eklendi.'); }, () => bildir('Fotoğraf okunamadı.'));
    return;
  }
  if (el.dataset.gelirAy) { gelirAy = el.value; kagitYenidenKur(); return; }
  if (el.dataset.kapakHepsi) { kapakHepsi = el.checked; kagitYenidenKur(); return; }
  if (el.dataset.tedGrup) { tedarikYaz(a => { if (el.value) a.grup[el.dataset.tedGrup] = el.value; else delete a.grup[el.dataset.tedGrup]; }); kagitYenidenKur(); return; }
  if (el.dataset.tedKalem) { tedarikYaz(a => { if (el.value) a.kalem[el.dataset.tedKalem] = el.value; else delete a.kalem[el.dataset.tedKalem]; }); kagitYenidenKur(); return; }
  if (el.dataset.stokKullan) { // stoktaki artığı bu projeye ayır ya da ayırmayı kaldır
    const id = el.dataset.stokKullan, s = artikOku().find(x => x.id === id);
    degistir(() => {
      const l = projeArtiklari(P).filter(a => a.id !== id);
      if (el.checked && s) l.push({ id: s.id, malzeme: s.malzeme, tur: s.tur || '', renk: s.renk, kalinlik: s.kalinlik, boy: s.boy, en: s.en });
      P.ayar.kesim = { ...(P.ayar.kesim || {}), artik: l };
      if (!l.length) delete P.ayar.kesim.artik;
    });
    if (s) artikYaz(st => { const x = st.find(y => y.id === id); if (x) { if (el.checked) { x.proje = P.id; x.projeAd = P.ad || ''; } else if (x.proje === P.id) { delete x.proje; delete x.projeAd; } } });
    kagitYenidenKur(); return;
  }
  if (el.dataset.planek) { if (el.checked) planEk.add(el.dataset.planek); else planEk.delete(el.dataset.planek); kagitYenidenKur(); return; }
  if (el.dataset.isleme) { // işleme kuralı: boş bırakılan kutu varsayılana döner
    const ad = el.dataset.isleme;
    degistir(() => { const i = { ...(P.ayar.isleme || {}) }; if (el.value.trim() === '') delete i[ad]; else i[ad] = Number(el.value); P.ayar.isleme = i; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.uretim) { degistir(() => { P.ayar.uretim = { ...(P.ayar.uretim || {}), [el.dataset.uretim]: el.value }; }); kagitYenidenKur(); return; }
  if (el.dataset.lkAc) { lkListeYaz(l => { l[Number(el.dataset.lkAc)].acik = el.checked; }); return; }
  if (el.dataset.lkYeni) return;
  if (el.dataset.lkGrup) { const o = el.value.split('x').map(Number), x = { ...(planAyari(P).olculer || {}) }; if (el.value) x[el.dataset.lkGrup] = { boy: o[0], en: o[1] }; else delete x[el.dataset.lkGrup]; lkUygula({ olculer: x }); return; }
  if (el.dataset.planduz) { // düz renk işaretlenen kapak levhasında parçalar döndürülebilir
    const a = el.dataset.planduz;
    degistir(() => { P.ayar = P.ayar || {}; const l = (P.ayar.kesim?.duz || []).filter(x => x !== a); P.ayar.kesim = { ...(P.ayar.kesim || {}), duz: el.checked ? [...l, a] : l }; });
    kagitYenidenKur(); return;
  }
  if (el.dataset.plan) {
    const ad = el.dataset.plan, metin = ad === 'yon' || ad === 'yontem' || ad === 'damar';
    if (!metin && el.value.trim() === '') { kagitYenidenKur(); return; } // boş bırakılan kutu eski değerine döner
    degistir(() => { P.ayar = P.ayar || {}; P.ayar.kesim = { ...(P.ayar.kesim || {}), [ad]: metin ? el.value : Number(el.value) }; });
    // odak bir sonraki kutuya geçtikten sonra sayfa yeniden kurulur ve odak aynı kutuya geri verilir
    setTimeout(() => {
      const odak = document.activeElement?.dataset?.plan, kay = $('#teknik').scrollTop;
      $('#teknikIcerik').innerHTML = kagitIcerik();
      $('#teknik').scrollTop = kay;
      if (odak) $('#teknikIcerik').querySelector(`[data-plan="${odak}"]`)?.focus();
    }, 0);
  } else if (el.dataset.fiyat) {
    const f = fiyatOku(), v = Number(el.value);
    if (v > 0) f[el.dataset.fiyat] = Math.round(v * 100) / 100; else delete f[el.dataset.fiyat];
    try { localStorage.setItem('kurgu.fiyat.v1', JSON.stringify(f)); esitAyarDegisti('fiyat'); } catch { /* depolama kapalı olabilir */ }
    dovizdenCikar([el.dataset.fiyat]);
    if (['teklif', 'kapakliste', 'serbest'].includes(kagit)) kagitYenidenKur(); else maliyetYenile();
  } else if (el.dataset.maliyet) {
    const ad = el.dataset.maliyet, metin = ['teslim', 'not', 'odeme', 'no'].includes(ad);
    degistir(() => { P.ayar = P.ayar || {}; P.ayar.maliyet = { ...(P.ayar.maliyet || {}), [ad]: metin ? el.value.trim() : Math.max(0, Number(el.value) || 0) }; });
    if (kagit === 'teklif') kagitYenidenKur(); else maliyetYenile();
  } else if (el.dataset.takili) { // dolaplara takılı ürün: "alan|g|kod|renk|f"; aynı satırdaki ürünlerin hepsine (bütün odalarda) yazılır
    const [alan, ...an] = el.dataset.takili.split('|'), anahtar = an.join('|');
    degistir(() => {
      const listeler = [P.moduller, ...(Array.isArray(P.odalar) ? P.odalar : []).filter((o, i) => i !== P.aktifOda && o.veri).map(o => o.veri.moduller)];
      for (const m of listeler.flat()) if (AGACLI.has(m.tip)) for (const { yol, i, it } of modulAksesuarlari(m)) {
        if ([it.g, it.kod, it.renk, it.f].join('|') !== anahtar) continue;
        const d = bolmeDugumu(m, yol), l = aksListesi(d);
        if (alan === 'renk') l[i].renk = el.value; else l[i].f = Math.max(0, Number(el.value) || 0);
        d.aks = l;
      }
    });
    kagitYenidenKur();
  } else if (el.dataset.aks) { // teklif ayarlarındaki aksesuar satırı: "sıra.alan"
    const [i, alan] = el.dataset.aks.split('.');
    degistir(() => {
      const l = aksesuarListesi(P), x = l[Number(i)];
      if (!x || !['renk', 'adet', 'fiyat'].includes(alan)) return;
      x[alan] = alan === 'renk' ? el.value : alan === 'adet' ? Math.max(1, Math.round(Number(el.value)) || 1) : Math.max(0, Number(el.value) || 0);
      P.aksesuar = l;
    });
    kagitYenidenKur();
  }
}

// Yüksek kalite görüntü: ekrandaki bakış gerçekçi görünümde, seçim ve ölçüler gizlenerek birçok kez çizilir
async function renderAl() {
  if (sahne.renderSuruyor()) return;
  const onceki = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  const telefon = window.matchMedia('(max-width: 900px), (max-height: 520px)').matches;
  let veri = null;
  try {
    secili = null; secililer = new Set(); yapiSecili = null; gorunum.mod = 'gercek'; gorunum.olculer = false; gorunum.acilis = false; gorunum.ucgen = false;
    guncelle();
    bildir('Yüksek kalite görüntü hazırlanıyor… %0', 60000);
    await new Promise(f => requestAnimationFrame(f));
    veri = await sahne.render({ genislik: telefon ? 1920 : 3840, ornek: telefon ? 24 : 48, ilerleme: o => bildir(`Yüksek kalite görüntü hazırlanıyor… %${Math.round(o * 100)}`, 60000) });
  } catch (hata) { console.error(hata); }
  secili = onceki.secili; secililer = onceki.secililer; yapiSecili = onceki.yapiSecili; Object.assign(gorunum, onceki.gorunum);
  guncelle();
  if (!veri) { bildir('Görüntü alınamadı. "Görsel al" ile deneyin.'); return; }
  indir(await (await fetch(veri)).blob(), dosyaAdi('png').replace(/\.png$/, '-render.png'));
  bildir('Görüntü kaydedildi.');
}

// Fotoğrafik görüntü: ekrandaki bakış ışın izlemeyle çizilir (foto.js). Sahne dökümü gerçekçi görünümde, seçimsiz, ölçüsüz
// ve kapaklar kapalı alınır; döküm alınınca ekran eski haline döner, hesap arka planda sürer.
let fotoIs = null;
function fotoAc() {
  const s = $('#fotoKalite');
  if (!s.options.length) {
    s.innerHTML = FOTO_KALITE.map((k, i) => `<option value="${i}">${k[0]} — ${k[1]} piksel, ${k[2]} örnek</option>`).join('');
    s.value = window.matchMedia('(max-width: 900px), (max-height: 520px)').matches ? '0' : '1';
  }
  $('#fotoIsik').value = gorunum.aksam ? 'aksam' : 'gunduz';
  $('#foto').showModal();
}
function fotoCalistir() {
  if (fotoIs) fotoIs.durdur(false);
  aksOynatAyarla(false);
  const onceki = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  let sc = null;
  try {
    secili = null; secililer = new Set(); yapiSecili = null;
    Object.assign(gorunum, { mod: 'gercek', olculer: false, acilis: false, ucgen: false, kapakAcik: false, kapakGizle: false, aksam: false });
    guncelle();
    const k = FOTO_KALITE[Number($('#fotoKalite').value)] || FOTO_KALITE[1];
    sc = sahne.fotoSahne({ W: k[1], aksam: $('#fotoIsik').value === 'aksam', spot: $('#fotoSpot').checked });
    if (sc) sc.hedef = k[2];
  } catch (hata) { console.error(hata); }
  secili = onceki.secili; secililer = onceki.secililer; yapiSecili = onceki.yapiSecili; gizliDurdur = false;
  for (const a of Object.keys(gorunum)) if (!(a in onceki.gorunum)) delete gorunum[a];
  Object.assign(gorunum, onceki.gorunum);
  guncelle();
  if (!sc) { $('#fotoDurum').textContent = 'Fotoğraf çekilemedi: üstten plan görünüşündeyseniz önce 3B bir bakışa geçin.'; return; }
  const hedef = sc.hedef; delete sc.hedef;
  $('#fotoBaslat').textContent = 'Yeniden başlat'; $('#fotoDurdur').disabled = false; $('#fotoKaydet').disabled = true;
  fotoIs = fotoBaslat(sc, {
    ornek: hedef, tuval: $('#fotoTuval'),
    durum: m => { $('#fotoDurum').textContent = m; },
    bitti: b => {
      $('#fotoDurdur').disabled = true; $('#fotoKaydet').disabled = !b.tamam;
      if (b.tamam) { try { fotoSon = { id: P.id, veri: $('#fotoTuval').toDataURL('image/jpeg', 0.9) }; } catch { /* görüntü alınamadıysa teklif ekran görüntüsünü kullanır */ } }
      $('#fotoDurum').textContent = b.tamam ? `Tamamlandı: ${b.W} × ${b.H} piksel, piksel başına ${b.ornek} örnek, ${b.sure} sn.` : 'Durduruldu: görüntü ilk geçişi bitmeden tamamlanamaz. Yeniden başlatın.';
    },
  });
}

// ---- 360 derece oda gezisi (gezi.js): noktalar planda seçilir, sırayla çekilir, tek dosyaya gömülür ----
let gez = null; // { l: noktalar, sec, is, cekilen: [{ …, resim, blob }], proje }
function geziPlanCiz() {
  const { l, sec } = gez, r = Math.max(P.oda.w, P.oda.d) / 24;
  $('#geziPlan').innerHTML = odaPlani(P).replace('</svg>', l.map((n, i) => `<g class="gn" data-gn="${i}"><path d="M${n.x} ${n.z}L${Math.round(n.x + Math.sin(n.yon - 0.5) * r * 2.6)} ${Math.round(n.z + Math.cos(n.yon - 0.5) * r * 2.6)}L${Math.round(n.x + Math.sin(n.yon + 0.5) * r * 2.6)} ${Math.round(n.z + Math.cos(n.yon + 0.5) * r * 2.6)}Z" fill="#1f6feb" opacity="${i === sec ? 0.35 : 0.15}"/><circle cx="${n.x}" cy="${n.z}" r="${Math.round(r)}" fill="${i === sec ? '#1f6feb' : '#5b6b7b'}" stroke="#fff" stroke-width="${Math.round(r / 6)}"/><text x="${n.x}" y="${Math.round(n.z + r * 0.38)}" font-size="${Math.round(r * 1.1)}" font-weight="700" text-anchor="middle" fill="#fff">${i + 1}</text></g>`).join('') + '</svg>');
  $('#geziAd').value = l[sec]?.ad || ''; $('#geziAd').disabled = $('#geziSil').disabled = !l[sec] || !!gez.is; $('#geziBaslat').disabled = !l.length;
}
const geziYaz = t => { $('#geziDurum').textContent = t; };
function geziOnizle() { // bitince resmin yerinde gezinin kendisi açılır
  const k = $('#gezi .geziKutu'); k.querySelector('iframe')?.remove(); k.classList.remove('acik'); $('#geziTuval').hidden = false; if (gez?.adres) { URL.revokeObjectURL(gez.adres); gez.adres = ''; }
  const tam = !!gez?.cekilen.length && !gez.is; $('#geziKaydet').disabled = $('#geziResim').disabled = !tam; if (!tam) return;
  gez.adres = URL.createObjectURL(geziBlob()); const f = document.createElement('iframe'); f.title = 'Gezinin önizlemesi'; f.src = gez.adres; k.append(f); k.classList.add('acik'); $('#geziTuval').hidden = true;
}
const geziBlob = () => { const f = firmaOku(); return new Blob([geziDosyasi({ baslik: P.ad || 'Oda gezisi', firma: { ad: f.ad, iletisim: f.iletisim }, noktalar: gez.cekilen, goz: gez.goz })], { type: 'text/html' }); };
function geziAc() {
  const s = $('#geziKalite'), dar = window.matchMedia('(max-width: 900px), (max-height: 520px)').matches;
  if (!s.options.length) { s.innerHTML = GEZI_KALITE.map((k, i) => `<option value="${i}">${k[0]} (${k[3]})</option>`).join(''); s.value = '0'; }
  if (!gez?.is) { if (gez?.proje !== P.id) { geziBitir(); gez = null; } gez = { l: gez?.l.map(n => ({ ...n, ...bosYer(P, n.x, n.z) })) || onerilenNoktalar(P), sec: 0, is: null, cekilen: gez?.cekilen || [], goz: gozYuksekligi(P), proje: P.id }; $('#geziIsik').value = gorunum.aksam ? 'aksam' : 'gunduz'; geziYaz(gez.l.length ? `${gez.l.length} nokta seçili. Önce çabuk kaliteyle deneyin; beğendiğiniz geziyi müşteriye gönderirken fotoğraf kalitesinde yeniden hazırlayın.` : 'Odada durulacak boş yer yok.'); }
  geziPlanCiz(); if (!gez.is) geziOnizle(); $('#gezi').showModal();
}
function geziBitir() { if (gez?.adres) URL.revokeObjectURL(gez.adres); $('#gezi .geziKutu iframe')?.remove(); }
function geziTikla(e) {
  if (gez.is) return;
  const g = e.target.closest('[data-gn]'); if (g) { gez.sec = Number(g.dataset.gn); geziPlanCiz(); return; }
  const svg = $('#geziPlan svg'), n = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if (n.x < 0 || n.y < 0 || n.x > P.oda.w || n.y > P.oda.d) return;
  if (gez.l.length >= EN_COK_NOKTA) { geziYaz(`En çok ${EN_COK_NOKTA} nokta konur. Önce birini silin.`); return; }
  const y = bosYer(P, n.x, n.y); if (!y) { geziYaz('Odada durulacak boş yer yok.'); return; }
  const u = { ...y, yon: ilkYon(P, y.x, y.z) }; u.ad = noktaAdi(P, u, gez.l); gez.l.push(u); gez.sec = gez.l.length - 1; geziPlanCiz();
}
async function geziDokum(is) { // sahne dökümü: gerçekçi görünüm, seçim ve ölçü yok, kapaklar kapalı; sonra ekran eski haline döner
  const onceki = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  try {
    secili = null; secililer = new Set(); yapiSecili = null;
    Object.assign(gorunum, { mod: 'gercek', olculer: false, acilis: false, ucgen: false, kapakAcik: false, kapakGizle: false, aksam: $('#geziKalite').value === '0' && $('#geziIsik').value === 'aksam' }); guncelle();
    return await is();
  } catch (hata) { console.error(hata); return null; } finally {
    secili = onceki.secili; secililer = onceki.secililer; yapiSecili = onceki.yapiSecili;
    for (const a of Object.keys(gorunum)) if (!(a in onceki.gorunum)) delete gorunum[a];
    Object.assign(gorunum, onceki.gorunum); guncelle();
  }
}
async function geziHazirla() {
  if (gez.is || !gez.l.length) return;
  aksOynatAyarla(false); if (gorunum.foto) $('#modSec [data-mod=gercek]').click();
  const [, W, ornek] = GEZI_KALITE[Number($('#geziKalite').value)] || GEZI_KALITE[1], t = $('#geziTuval'), kendi = gez;
  gez.cekilen = []; gez.is = { durdur() {} }; geziOnizle();
  const yer = n => ({ x: n.x, y: gez.goz, z: n.z }), yok = 'Gezi hazırlanamadı: bu tarayıcı 3B çizimi desteklemiyor.';
  // Çabuk: çizimin kendi görünümünden altı yön, sonra küreye serilir
  const cabuk = async () => {
    for (const [i, n] of gez.l.entries()) {
      if (kendi.kesildi) return false;
      geziYaz(`${i + 1} / ${gez.l.length} · ${n.ad} hazırlanıyor…`);
      const boy = Math.min(1100, W / 2.8 | 0), y = await sahne.kureYuzleri(yer(n), YUZLER, { boy, kenar: KENAR }); if (!y) return null;
      t.width = W; t.height = W / 2; t.getContext('2d').putImageData(new ImageData(kureBirlestir(y, boy, W), W, W / 2), 0, 0); if (!await topla(n, W)) return null;
    }
    return true;
  }; geziPlanCiz(); $('#geziBaslat').disabled = true; $('#geziDurdur').disabled = false;
  const bitti = ileti => { kendi.is = null; $('#geziDurdur').disabled = true; $('#geziBaslat').textContent = 'Yeniden hazırla'; geziPlanCiz(); geziOnizle(); geziYaz(ileti); };
  const hazir = () => `Hazır: ${kendi.cekilen.length} nokta. Resmi çevirerek deneyin, sonra kaydedip müşteriye gönderin.`;
  const topla = async (n, en) => {
    const blob = await new Promise(f => t.toBlob(f, 'image/jpeg', 0.86)); if (!blob) return false;
    kendi.cekilen.push({ ...n, blob, W: en, H: en / 2, resim: await new Promise(f => { const o = new FileReader(); o.onload = () => f(o.result); o.readAsDataURL(blob); }) });
    return true;
  };
  const cek = i => {
    const n = gez.l[i];
    gez.is = fotoBaslat(dokum[i], { ornek, tuval: t, durum: m => geziYaz(`${i + 1} / ${gez.l.length} · ${n.ad}: ${m}`),
      bitti: b => {
        if (!b.tamam || kendi.kesildi) { kendi.kesildi = false; kendi.cekilen = []; bitti('Durduruldu.'); return; }
        topla(n, b.W).then(sonuc => {
          if (!sonuc) { kendi.cekilen = []; bitti('Resim kaydedilemedi: telefonun belleği yetmedi. Daha düşük kaliteyle deneyin.'); return; }
          if (i + 1 < gez.l.length && !kendi.kesildi) { cek(i + 1); return; }
          kendi.kesildi = false; bitti(hazir());
        });
      } });
  };
  if (!ornek) { const s = await geziDokum(cabuk); kendi.kesildi = false; if (!s) kendi.cekilen = []; bitti(s ? hazir() : s === false ? 'Durduruldu.' : yok); return; }
  const dokum = await geziDokum(() => gez.l.map(n => sahne.fotoSahne({ W, aksam: $('#geziIsik').value === 'aksam', spot: $('#geziSpot').checked, kure: yer(n) }))); // çizim sonradan değişse de bütün noktalar aynı odayı gösterir
  if (!dokum || dokum.some(d => !d)) { bitti(yok); return; }
  cek(0);
}
async function geziResimler() {
  for (const n of gez.cekilen) { indir(new Blob([kureEtiketi(new Uint8Array(await n.blob.arrayBuffer()), n.W, n.H)], { type: 'image/jpeg' }), dosyaAdi('jpg').replace(/\.jpg$/, '-360-' + n.ad.toLocaleLowerCase('tr').replace(/[^a-z0-9ğüşıöç]+/g, '-') + '.jpg')); await new Promise(f => setTimeout(f, 350)); }
  bildir('360° resimler kaydedildi.');
}

// ---- Sunum videosu (video.js): sahneler sırayla kurulur, kareler çizilip dosyaya sıkıştırılır; bitince çizim eski haline döner ----
let videoDosya = null, videoDur = false, videoSuruyor = false;
const videoSecim = () => ({ bicim: $('#videoBicim').value, ...Object.fromEntries([...document.querySelectorAll('#video [data-vo]')].map(e => [e.dataset.vo, e.checked && !e.closest('label').hidden])), baslik: P.ad || '', firma: firmaOku() });
function videoAc() {
  const s = $('#videoBicim');
  if (!s.options.length) {
    s.innerHTML = Object.entries(BICIMLER).map(([k, v]) => `<option value="${k}">${kacis(v[0])}</option>`).join('');
    if (window.matchMedia('(max-width: 900px)').matches) s.value = 'dikey';
  }
  videoDosya = null; $('#videoKaydet').disabled = true; $('#videoPaylas').hidden = true; $('#videoOran').hidden = true;
  $('#videoKayitliSatir').hidden = !(P.bakislar || []).length;
  $('#videoAksamSatir').hidden = !P.ayar?.led && !P.moduller.some(m => ['sarkit', 'spot', 'plafonyer'].includes(m.tip)); // lambasız odada akşam sahnesi kapkara olur
  $('#videoDurum').textContent = P.moduller.length ? 'Biçimi ve içeriği seçip “Videoyu hazırla” deyin. Süre bilgisayara göre bir ile birkaç dakika arasındadır.' : 'Çizimde dolap yok; önce dolapları yerleştirin.';
  $('#videoBaslat').disabled = !P.moduller.length;
  const t = $('#videoTuval'); t.width = 960; t.height = 540;
  $('#video').showModal();
}
async function videoHazirla() {
  if (videoSuruyor) return;
  const ops = videoSecim(), onceki = { secili, secililer, yapiSecili, gorunum: { ...gorunum } };
  aksOynatAyarla(false);
  if (gorunum.foto) { canliKip(false); onceki.gorunum.foto = false; $('#modSec [data-mod=gercek]').click(); }
  const gorun = g => { // g: sahnenin görünümü
    sahne.aksesuarOynat(g.aks);
    Object.assign(gorunum, { mod: 'gercek', olculer: false, acilis: false, ucgen: false, kapakAcik: g.kapakAcik, kapakGizle: g.kapakGizle, aksam: g.aksam });
    guncelle();
  };
  if (!sahne.videoBasla()) { $('#videoDurum').textContent = 'Başka bir görüntü hazırlanıyor; bitince yeniden deneyin.'; return; }
  videoSuruyor = true; videoDur = false; videoDosya = null;
  document.querySelectorAll('#video select, #video [data-vo], #videoBaslat, #videoKaydet').forEach(e => { e.disabled = true; });
  $('#videoPaylas').hidden = true; $('#videoDurdur').disabled = false; $('#videoOran').hidden = false; $('#videoOran').value = 0;
  const basla = performance.now();
  let mesaj = '';
  try {
    secili = null; secililer = new Set(); yapiSecili = null; gizliDurdur = true;
    gorun({ kapakGizle: true, kapakAcik: false, aksam: false, aks: true });
    const hareketli = ops.aksesuar ? videoHareketleri(P, sahne.hareketliModuller()) : [];
    const logo = ops.yazi && ops.firma.logo ? await new Promise(f => { const i = new Image(); i.onload = () => f(i); i.onerror = () => f(null); i.src = ops.firma.logo; }) : null;
    const liste = sahneler(P, ops, sahne.videoBakis, hareketli);
    const sonuc = await videoKaydet({ liste, bicim: ops.bicim, tuval: $('#videoTuval'), baslik: ops.baslik, firma: ops.firma, logo, sahneKur: s => gorun(s.gorunum), kareCiz: sahne.videoKare, dur: () => videoDur,
      ilerleme: o => { $('#videoOran').value = o; const gecen = (performance.now() - basla) / 1000; $('#videoDurum').textContent = `Hazırlanıyor: %${Math.round(o * 100)}` + (o > 0.04 ? ` · yaklaşık ${Math.max(1, Math.round(gecen / o - gecen))} sn kaldı` : ''); } });
    if (sonuc) {
      videoDosya = sonuc;
      mesaj = `Video hazır: ${Math.round(sonuc.sure)} saniye, ${(sonuc.blob.size / 1048576).toLocaleString('tr-TR', { maximumFractionDigits: 1 })} MB (${sonuc.uzanti.toUpperCase()}).`;
    } else mesaj = 'Durduruldu.';
  } catch (hata) { console.error(hata); mesaj = 'Video hazırlanamadı: ' + (hata?.message || hata) + '. Chrome ya da Edge tarayıcısının güncel sürümüyle deneyin.'; }
  sahne.aksesuarOynat(false);
  secili = onceki.secili; secililer = onceki.secililer; yapiSecili = onceki.yapiSecili; gizliDurdur = false;
  for (const a of Object.keys(gorunum)) if (!(a in onceki.gorunum)) delete gorunum[a];
  Object.assign(gorunum, onceki.gorunum);
  sahne.videoBitir(); guncelle();
  videoSuruyor = false;
  document.querySelectorAll('#video select, #video [data-vo], #videoBaslat').forEach(e => { e.disabled = false; });
  $('#videoDurdur').disabled = true; $('#videoOran').hidden = true; $('#videoKaydet').disabled = !videoDosya; $('#videoDurum').textContent = mesaj;
  try { $('#videoPaylas').hidden = !(videoDosya && navigator.canShare?.({ files: [videoFile()] })); } catch { /* paylaşma yok */ }
}
const videoAdi = () => dosyaAdi(videoDosya.uzanti).replace(/(\.\w+)$/, '-video$1');
const videoFile = () => new File([videoDosya.blob], videoAdi(), { type: videoDosya.blob.type });

// ---- Foto kipi (canlı fotoğraf): çizim alanındaki bakış, sahne durunca arka planda ışın izlemeyle çizilir ve çizimin
// üstüne konur; kademe kademe netleşir. Kamera oynayınca ya da çizim değişince fotoğraf hemen kalkar, durunca yeniden başlar.
// Seçim gibi görüntüyü değiştirmeyen işlemlerde fotoğraf yerinde kalır (sahne dökümünün parmak izi aynıysa).
let canli = null, canliIz = null, canliGizli = true;
const canliRozet = (metin, oran = -1) => {
  const r = $('#fotoRozet');
  r.hidden = !metin;
  if (!metin) return;
  r.querySelector('span').textContent = metin;
  r.querySelector('i').style.width = oran < 0 ? '0' : Math.round(oran * 100) + '%';
  r.classList.toggle('hazir', oran >= 1);
};
// Ekrandaki bakışın dökümü ve kademeleri: çeyrek, yarım ve tam genişlik (aynı döküm, yalnızca görüntü boyu değişir)
function canliDokum() {
  const c = $('#tuval'), w = c.clientWidth, h = c.clientHeight;
  if (!w || !h) return null;
  const hafif = window.matchMedia('(max-width: 900px), (max-height: 520px)').matches || (navigator.hardwareConcurrency || 4) < 6;
  const WT = Math.max(160, Math.round(Math.min(w, hafif ? 720 : 1280) / 8) * 8);
  const sc = sahne.fotoSahne({ W: WT, H: Math.max(8, Math.round(WT * h / w)), aksam: !!gorunum.aksam, spot: true });
  if (!sc) return null;
  const boy = (W, ornek) => ({ ornek, sc: W === WT ? sc : { ...sc, cam: { ...sc.cam, W, H: Math.max(8, Math.round(W * h / w)), F: sc.cam.F * Math.max(8, Math.round(W * h / w)) / sc.cam.H } } });
  return { iz: sahneIzi(sc), kademeler: [boy(Math.round(WT / 32) * 8, 4), boy(Math.round(WT / 16) * 8, 6), boy(WT, hafif ? 24 : 64)] };
}
function canliGizle() {
  canliGizli = true;
  canli?.durakla();
  $('#fotoCanli').classList.remove('acik');
  $('#fotoIz').innerHTML = '';
  if (gorunum.foto) canliRozet('Foto: durunca çekilir');
}
// Seçili modüllerin sınır kutusu fotoğrafın üstüne çizilir (fotoğraf seçim çizgilerini örttüğü için)
function canliIzCiz() {
  const svg = $('#fotoIz'), c = $('#tuval'), r = c.getBoundingClientRect();
  let h = '';
  if (!canliGizli) for (const id of secililer) {
    const m = P.moduller.find(o => o.id === id);
    if (!m) continue;
    const k = kutu(m, P.oda), n = [];
    for (const x of [k.x0, k.x1]) for (const y of [m.y, m.y + m.h]) for (const z of [k.z0, k.z1]) n.push(sahne.ekranNoktasi(x, y, z));
    if (n.some(q => q.arkada || !Number.isFinite(q.x))) continue;
    for (const [a, b] of [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]])
      h += `<line x1="${(n[a].x - r.left).toFixed(1)}" y1="${(n[a].y - r.top).toFixed(1)}" x2="${(n[b].x - r.left).toFixed(1)}" y2="${(n[b].y - r.top).toFixed(1)}"/>`;
  }
  if (!canliGizli && yuzeyMi(yapiSecili)) {
    const n = yuzeyKoseleri(yapiSecili, P.oda, 4).map(k => sahne.ekranNoktasi(...k));
    n.forEach((a, i) => { const b = n[(i + 1) % 4]; if ([a, b].every(q => !q.arkada && Number.isFinite(q.x))) h += `<line x1="${(a.x - r.left).toFixed(1)}" y1="${(a.y - r.top).toFixed(1)}" x2="${(b.x - r.left).toFixed(1)}" y2="${(b.y - r.top).toFixed(1)}"/>`; });
  }
  svg.setAttribute('viewBox', `0 0 ${r.width} ${r.height}`);
  svg.innerHTML = h ? `<g class="alt">${h}</g><g>${h}</g>` : '';
}
function canliGoruntu(b) { // yeni görüntü tuvale kondu
  if (!gorunum.foto) return;
  if (canliGizli) { if (canli?.durum()?.durakli) return; canliGizli = false; }
  $('#fotoCanli').classList.add('acik');
  canliIzCiz();
  canliRozet(b.bitti ? 'Fotoğraf hazır' : `Fotoğraf netleşiyor · %${Math.max(1, Math.round(b.oran * 100))}`, b.bitti ? 1 : b.oran);
}
function canliDurgun() { // sahne durdu
  if (!gorunum.foto || !$('#teknik').hidden) return;
  const d = canliDokum();
  if (!d) { canliGizle(); canliRozet('Foto: yalnızca 3B bakışta çalışır'); return; }
  const s = canli?.durum();
  if (s && canliIz === d.iz) { // aynı görüntü: kaldığı yerden sürer
    canli.surdur();
    if (s.gosterilen) { canliGizli = false; $('#fotoCanli').classList.add('acik'); canliIzCiz(); canliRozet(s.tamam ? 'Fotoğraf hazır' : `Fotoğraf netleşiyor · %${Math.max(1, Math.round(s.oran * 100))}`, s.tamam ? 1 : s.oran); }
    return;
  }
  canli = canli || fotoCanli({ tuval: $('#fotoCanli'), goster: canliGoruntu });
  canliIz = d.iz; canliGizli = false;
  $('#fotoCanli').classList.remove('acik'); $('#fotoIz').innerHTML = '';
  if (!canli.cek(d.kademeler)) { canliRozet('Foto: bu tarayıcıda çalışmıyor'); return; }
  canliRozet('Fotoğraf çekiliyor…', 0);
}
function canliCizildi(kameraOynadi) { // çizim alanı yeniden çizildi
  if (!gorunum.foto || canliGizli) return;
  if (kameraOynadi) { canliGizle(); return; }
  const d = canliDokum(); // çizim yeniden kuruldu: görüntü gerçekten değiştiyse fotoğraf kalkar, değişmediyse (seçim) yerinde kalır
  if (!d || d.iz !== canliIz) canliGizle(); else canliIzCiz();
}
function canliKip(acik) {
  if (acik) aksOynatAyarla(false);
  gorunum.foto = !!acik;
  try { localStorage.setItem('kurgu.foto.v1', acik ? '1' : '0'); } catch { /* depolama kapalı olabilir */ }
  if (!acik) { canli?.kapat(); canli = null; canliIz = null; canliGizli = true; $('#fotoCanli').classList.remove('acik'); $('#fotoIz').innerHTML = ''; canliRozet(''); }
}
// Ekrandaki canlı fotoğraf (varsa ve görünüyorsa) JPEG olarak; yoksa boş
const canliResim = () => { try { return gorunum.foto && !canliGizli && canli?.durum()?.gosterilen ? $('#fotoCanli').toDataURL('image/jpeg', 0.92) : ''; } catch { return ''; } };

// Müşteri sunum dosyası: her odanın 3B görüntüleri alınır, sonra yazdırılabilir sayfalar kurulur.
// Görüntüler ölçüsüz, kapaklar kapalı, katı görünümde alınır; iş bitince ekran eski haline döner.
function dosyaAc() {
  aksOynatAyarla(false);
  if (kayitZamani) simdiKaydet();
  const odalar = [];
  try {
    for (const g of odaGorunumleri(P)) {
      const gorseller = [];
      if (g.proje.moduller.length) {
        projeAyarla(g.proje.ayar);
        const ops = { secili: null, secililer: new Set(), uyari: new Set(), mod: 'gercek', kapakGizle: false, kapakAcik: false, olculer: false, acilis: false, aksam: false, ucgen: null };
        sahne.ciz(g.proje, ops);
        // kayıtlı bakış varsa görüntüler onlardan, yoksa genel görünüm ve köşeden iç bakıştan alınır
        const kayitli = (g.proje.bakislar || []).slice(0, 4);
        for (const b of kayitli) { if (sahne.bakisKoy(b)) gorseller.push({ ad: b.ad, veri: sahne.png(1600) }); }
        // en az iki görüntü olsun: eksik kalanlar genel görünüm ve köşeden iç bakışla tamamlanır
        for (const [kam, ad] of [['kose', 'İçeriden bakış'], ['3b', 'Genel görünüm']]) {
          if (gorseller.length >= 2) break;
          sahne.kamera(kam); gorseller[kam === '3b' ? 'unshift' : 'push']({ ad, veri: sahne.png(1600) });
        }
        // lamba ya da tezgah ışığı varsa bir de akşam görüntüsü
        const isikli = g.proje.ayar?.led || g.proje.moduller.some(m => ['sarkit', 'spot', 'plafonyer'].includes(m.tip));
        if (isikli && gorseller.length < 4) {
          sahne.ciz(g.proje, { ...ops, aksam: true });
          if (kayitli.length) sahne.bakisKoy(kayitli[0]); else sahne.kamera('kose');
          gorseller.push({ ad: 'Akşam görünümü', veri: sahne.png(1600) });
        }
      }
      odalar.push({ ad: g.ad, proje: g.proje, gorseller });
    }
  } catch (hata) { console.error(hata); }
  guncelle(); sahne.kamera('3b'); // ekranı açık odaya geri çevir
  kagit = 'dosya';
  $('#kesimCsvIndir').hidden = true;
  $('#teknikBaslik').textContent = 'Sunum dosyası';
  $('#teknikIcerik').innerHTML = birimMetin(sunumDosyasi(P, odalar, firmaOku()));
  $('#teknik').hidden = false; $('#teknik').scrollTop = 0;
}

// Oda sekmeleri: projedeki odalar arasında geçiş, ekleme, adlandırma, silme
function odaSekmeCiz() {
  const liste = odaListesi(P);
  $('#odaSekme').innerHTML = `<div class="secici sar">` + liste.map((o, i) =>
    `<button data-oda="${i}" class="${i === P.aktifOda ? 'aktif' : ''}">${String(o.ad).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))}</button>`).join('') + `</div>
    <div class="dugmeler dort"><button data-oda="ekle" title="Projeye yeni bir oda ekler: kiler, banyo, ikinci mutfak…">+ Oda</button>
    <button data-oda="kopya" title="Açık odayı içindekilerle birlikte çoğaltır">Kopyala</button>
    <button data-oda="ayna" ${P.moduller.length ? '' : 'disabled'} title="Açık odanın sağını soluna çevirir: dolaplar, kapı pencere, tesisat">Aynala</button>
    <button data-oda="ad" title="Açık odanın adını değiştirir">Adlandır</button>
    <button data-oda="sil" class="tehlike" ${liste.length < 2 ? 'disabled' : ''} title="Açık odayı içindekilerle birlikte siler">Sil</button></div>`;
}
function odaIslemi(is) {
  const liste = odaListesi(P), i = P.aktifOda;
  if (is === 'ekle') return sihirbazAc(true);
  if (is === 'kopya') {
    degistir(() => { odaKopyala(P, i); secili = null; $('#oda').dataset.yenile = '1'; });
    sahne.kamera('3b');
    return;
  }
  if (is === 'ayna') {
    degistir(() => { odaAynala(P); secili = null; secililer = new Set(); $('#oda').dataset.yenile = '1'; });
    sahne.kamera('3b'); bildir('Odanın sağı soluna çevrildi. Yeniden basınca eski yönüne döner.');
    return;
  }
  if (is === 'ad') {
    const ad = prompt('Oda adı', liste[i].ad);
    if (ad && ad.trim()) degistir(() => odaAdlandir(P, i, ad));
    return;
  }
  if (is === 'sil') {
    if (liste.length < 2 || !confirm(`"${liste[i].ad}" odası içindeki ${P.moduller.length} öğeyle birlikte silinsin mi?\n(Geri al ile döndürülebilir.)`)) return;
    degistir(() => { odaSil(P, i); secili = null; $('#oda').dataset.yenile = '1'; });
    sahne.kamera('3b');
    return;
  }
  const hedef = Number(is);
  if (!Number.isInteger(hedef) || hedef === i) return;
  degistir(() => { odaSec(P, hedef); secili = null; $('#oda').dataset.yenile = '1'; });
  sahne.kamera('3b');
}

// Seçili modülleri başka odaya taşıma seçimi (birden çok oda varsa görünür)
function odayaTasiHtml() {
  const liste = odaListesi(P);
  if (liste.length < 2) return '';
  const sec = Object.fromEntries(liste.map((o, i) => [i, o.ad]).filter(([i]) => i !== P.aktifOda));
  return `<div class="blok">${secim('odayaTasi', 'Odaya taşı', '', { '': 'Seçin…', ...sec })}</div>`;
}
function odayaTasi(j) {
  const idler = [...secililer], liste = odaListesi(P);
  if (!idler.length || !liste[j]) return;
  let n = 0;
  degistir(() => {
    // hedef odada aynı duvarda ilk boş yere konur; duvar o odada kısa kalıyorsa yine aynı duvarda, uyarıyla kalır
    n = modulleriTasi(P, idler, j, (k, veri) => bosYerBul(k, veri.moduller, veri.oda));
    secili = null;
  });
  if (n) setTimeout(() => alert(`${n} öğe "${liste[j].ad}" odasına taşındı.`), 30);
}

function odaCiz() {
  const aktif = document.activeElement;
  // yazarken yeniden çizme; eğim seçimi alan ekleyip çıkardığı için o durumda yeniden çizilir
  if (aktif && $('#oda').contains(aktif) && !$('#oda').dataset.yenile) return;
  delete $('#oda').dataset.yenile;
  const b = P.bilgi || {};
  $('#oda').innerHTML = `<div class="grup-oda"><h3>Ölçüler</h3>` + secim('birim', 'Ölçü birimi', birim(), BIRIMLER) +
    sayi('oda.w', 'Arka duvar', P.oda.w, { min: 1000 }) + sayi('oda.d', 'Yan duvar', P.oda.d, { min: 1000 }) +
    sayi('oda.h', 'Tavan', P.oda.h, { min: 2000 }) + `<h3>Tavan</h3>` +
    secim('egim.duvar', 'Eğimli tavan', P.ayar.egim?.duvar || '', { '': 'Yok', arka: 'Arka duvara alçalır', sol: 'Sol duvara alçalır', sag: 'Sağ duvara alçalır', on: 'Ön duvara alçalır' }) +
    (P.ayar.egim?.duvar ? sayi('egim.dusuk', 'Duvardaki yük.', P.ayar.egim.dusuk, { min: 300 }) + sayi('egim.mesafe', 'Eğim boyu', P.ayar.egim.mesafe, { min: 200 }) : '') +
    secim('ayar.asmaTavan', 'Asma tavan', P.ayar.asmaTavan ? 1 : 0, { 0: 'Yok', 1: 'Kenarlarda (50 cm, 15 cm düşük)' }) + `<h3>Kertik</h3>` + sayi('ayar.kertme', 'Kolon payı', kertmePayi(null, P).x, { step: 1 }) + '<p class="ipucu kisa">Kolon ve kirişe denk gelen dolap ile tezgahta bırakılacak boşluk. Bir dolapta farklı olsun isterseniz dolabı seçip “Kertik” bölümünden yazın.</p>' + `<h3>Müşteri</h3>` +
    metin('bilgi.musteri', 'Müşteri', b.musteri, 'Ad soyad ya da firma') + metin('bilgi.adres', 'Adres', b.adres, 'Montaj adresi') + metin('bilgi.tel', 'Telefon', b.tel, 'Müşterinin cep telefonu') +
    metin('bilgi.not', 'Proje notu', b.not, 'Teknik çizimde görünür') + `</div><div class="grup-gorunum">` +
    secim('hazir', 'Hazır görünüm', '', { '': 'Seçin…', ...Object.fromEntries(Object.keys(GORUNUMLER).map(k => [k, k])) }) +
    `<h3>Renkler</h3><div class="renkler">` + renk('renk.kapak', 'Alt kapak', P.renk.kapak) + renk('renk.ustKapak', 'Üst kapak', P.renk.ustKapak) +
    renk('renk.govde', 'Gövde', P.renk.govde) + renk('renk.tezgah', 'Tezgah', P.renk.tezgah) +
    renk('renk.baza', 'Baza', P.renk.baza) + renk('renk.duvar', 'Duvar', P.renk.duvar) + renk('renk.zemin', 'Zemin', P.renk.zemin) +
    renk('renk.arasi', 'Tezgah arası', P.renk.arasi || '#e4e8e2') + (P.ayar.supurgelik ? renk('renk.supurgelik', 'Süpürgelik', P.renk.supurgelik || '#f3f2ee') : '') + `</div><button type="button" class="tam" data-renk-ac="1" title="Gerçek desenli panel, MDF lam ve sunta lam dekorları, RAL renkleri, tezgah plakaları, kapak camı, lake kapaklar, kulplar, zemin ve duvar kaplamaları">Renk ve malzeme kataloğu…</button>${malzemeOzeti()}<label class="alan"><span>Tezgah</span><button type="button" class="kapakSec" data-tezgah-ac="1" title="Tezgah kataloğunu açar: temel renkler ve plaka katalogları">${kacis(tezgahAdi(P, { kodlu: false }))}</button></label><h3>Desen ve kaplama</h3>` +
    secim('desen.kapak', 'Alt kapak', P.desen?.kapak || 'duz', DESEN_KAPAK) +
    secim('desen.ustKapak', 'Üst kapak', P.desen?.ustKapak || 'duz', DESEN_KAPAK) +
    secim('desen.tezgah', 'Tezgah', P.desen?.tezgah || 'duz', DESEN_TEZGAH) +
    secim('desen.zemin', 'Zemin', P.desen?.zemin || 'duz', DESEN_ZEMIN) +
    ((P.desen?.zemin || 'duz') !== 'duz' ? secim('desen.zeminYon', 'Döşeme yönü', P.desen?.zeminYon || '0', { 0: 'Yan duvar boyunca', 90: 'Arka duvar boyunca', 45: 'Çapraz' }) : '') +
    secim('desen.duvar', 'Duvar', P.desen?.duvar || 'duz', DESEN_DUVAR) +
    ((P.ayar.arasi ?? 1) ? secim('desen.arasi', 'Arası deseni', P.desen?.arasi || 'duz', DESEN_ARASI) : '') +
    secim('ayar.arasi', 'Tezgah arası', P.ayar.arasi ?? 1, { 1: 'Kaplama var', 0: 'Kaplama yok' }) + `<h3>Kapak modeli</h3>` +
    kapakDugme('kapakModel', 'Alt kapak') + kapakDugme('kapakModelUst', 'Üst kapak') + kapakDugme('kapakModelBoy', 'Boy kapak') +
    secim('ayar.camTur', 'Kapak camı', camAyari(P.ayar).tur, Object.fromEntries(CAM_TURLERI.map(c => [c[0], c[1]]))) +
    secim('ayar.camYuzey', 'Cam yüzeyi', camAyari(P.ayar).yuzey, Object.fromEntries(CAM_YUZEYLERI.map(c => [c[0], c[1]]))) +
    secim('ayar.camAl', 'Alüminyum', camAyari(P.ayar).al, Object.fromEntries(AL_RENKLERI.map(c => [c[0], c[1]]))) + `<h3>Ayrıntılar</h3>` +
    secim('ayar.led', 'Tezgah ışığı', P.ayar.led ? 1 : 0, { 0: 'Yok', 1: 'LED şerit' }) +
    secim('ayar.ledBaza', 'Baza ışığı', P.ayar.ledBaza ? 1 : 0, { 0: 'Yok', 1: 'LED şerit' }) +
    secim('ayar.adaPanel', 'Ada paneli', P.ayar.adaPanel ? 1 : 0, { 0: 'Yok', 1: 'Yan ve arka bitiş paneli' }) +
    secim('ayar.adaBar', 'Ada barı', P.ayar.adaBar ? 1 : 0, { 0: 'Yok', 1: 'Bar yükseltisi (110 cm)' }) +
    secim('ayar.tezgahKenar', 'Tezgah kenarı', P.ayar.tezgahKenar || 'duz', { duz: 'Düz', yuvarlak: 'Yuvarlak', damlalik: 'Damlalıklı (kabartma kenar)' }) +
    secim('ayar.tezgahSup', 'Tezgah süpürgeliği', P.ayar.tezgahSup || 0, { 0: 'Yok', 50: '5 cm', 100: '10 cm' }) +
    secim('ayar.supurgelik', 'Oda süpürgeliği', P.ayar.supurgelik || 0, { 0: 'Yok', 80: '8 cm', 120: '12 cm' }) +
    `<label class="alan"><span>Taç</span><button type="button" class="kapakSec" data-tac-ac="1" title="Taç kataloğunu açar: üst ve boy dolapların üstündeki taç">${P.ayar.kornis ? kacis(tacAyari(P).ad) : 'Yok'}</button></label>` +
    secim('ayar.bant', 'Işık bandı', P.ayar.bant ? 1 : 0, { 0: 'Yok', 1: 'Var' }) +
    `<label class="alan"><span>Tüm kulplar</span><button type="button" class="kapakSec" data-kulp="ayar" title="Kulp kataloğunu açar">${kulpSecimAdi(P.ayar.kulp || 'cubuk', P.ayar)}</button></label></div>`;
}

// Katalogların "seçili dolap" hedefi: tasarım tahtası açıkken tahtadaki modül, değilse çizimde seçili dolaplar
const hedefModul = () => tahtaAcik() ? tahta.m : seciliModul();
const hedefModuller = () => tahtaAcik() ? [tahta.m] : seciliModuller();
function hedefDegistir(fn) { // fn: hedef modüllerin listesiyle çağrılır; tek geri alma adımıdır
  if (tahtaAcik()) tahtaDegistir(m => { fn([m]); return true; });
  else degistir(() => { fn(seciliModuller()); $('#ozellik').dataset.id = ''; });
}
const panelTazele = () => { if (tahtaAcik()) return tahtaCiz(); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); };

// ---- Modülün malzemesi: seçim satırları (örneğiyle), son kullanılanlar, başka dolaplara uygulama ----
const renkIsmi = r => { const md = malzemeRenkten(r); return md ? md.ad : !r ? 'seçilmedi' : (renkAdi(r) || r).startsWith('#') ? `Özel ${r}` : renkAdi(r); };
const MODUL_MALZEME = ['kapakRenk', 'govdeRenk', 'kapakModel', 'kapakMalzeme', 'govdeMalzeme'], SINIF_ADI = { alt: 'alt', ust: 'üst', boy: 'boy' };
const kapakModelliMi = o => { const a = alanlar(o); return !!(a.kapak || a.cekmece || a.ozel); };
const malzemeAlani = (o, k) => k === 'kapakModel' ? kapakModelliMi(o) : !!alanlar(o)[k.replace('Malzeme', 'Renk')]; // bu alan bu modülde var mı
const projeRengi = (alan, m) => alan === 'govdeRenk' ? P.renk.govde : m && TANIM[m.tip].sinif === 'ust' ? P.renk.ustKapak : P.renk.kapak;
const SON_MALZEME = 'artapp.sonMalzeme.v1';
let mlzHedef = 'kapakRenk', mlzEkAcik = false; // mlzHedef: son kullanılanlar şeridinin uygulanacağı yer
const sonSecilenler = () => { try { const l = JSON.parse(localStorage.getItem(SON_MALZEME) || '[]'); return Array.isArray(l) ? l : []; } catch { return []; } };
function sonMalzemeEkle(renk) {
  try { localStorage.setItem(SON_MALZEME, JSON.stringify([renk, ...sonSecilenler().filter(r => r !== renk)].slice(0, 12))); } catch { /* depolama kapalı olabilir */ }
}
// Öneriler: levha dekorlarından desenli olanların aralıklı bir seçkisi (şerit hiç boş kalmasın)
let oneriDekor = null;
const onerilenler = () => { if (!oneriDekor) { const l = renkAra('Panel', '').map(r => r[2]).filter(r => malzemeKartResmi(malzemeRenkten(r))), adim = Math.max(1, Math.floor(l.length / 12)); oneriDekor = l.filter((_, i) => i % adim === 0); } return oneriDekor; };
// Bu projede kullanılanlar, katalogdan son seçilenler, sonra öneriler
function sonMalzemeler() {
  const say = new Map();
  for (const m of P.moduller) for (const r of [m.kapakRenk, m.govdeRenk]) if (r) say.set(r.toLowerCase(), (say.get(r.toLowerCase()) || 0) + 1);
  return [...new Set([P.renk.kapak, P.renk.ustKapak, P.renk.govde, ...[...say].sort((a, b) => b[1] - a[1]).map(e => e[0]), ...sonSecilenler(), ...onerilenler()].map(r => String(r || '').toLowerCase()).filter(r => /^#[0-9a-f]{6}$/.test(r)))].slice(0, 14);
}
const secSatir = (etiket, ornek, ad, veri, ipucu, sifirla) => `<div class="mlz"><button type="button" class="mlzSec" ${veri} title="${kacis(ipucu)}">${ornek}<span>${etiket}</span><b>${kacis(ad)}</b></button>${
  sifirla ? `<button type="button" class="mini" data-mlz="sifirla.${sifirla}" title="Proje ayarına dön" aria-label="${etiket}: proje ayarına dön">↺</button>` : ''}</div>`;
// liste: ayarı değişecek modüller, m: birincil modül; ek: bloğun sonundaki ayrıntılar (levha türü, serbest renk)
function malzemeBlok(liste, m, ek = '') {
  const ortak = k => { const v = new Set(liste.filter(o => malzemeAlani(o, k)).map(o => String(o[k] || ''))); return v.size > 1 ? null : [...v][0] || ''; }; // null: karışık
  const renkler = [['kapakRenk', 'Kapak'], ['govdeRenk', 'Gövde']].filter(([k]) => liste.some(o => malzemeAlani(o, k))), sinif = TANIM[m.tip].sinif;
  if (!renkler.length) return '';
  let h = renkler.map(([k, ad]) => {
    const r = ortak(k), goster = r || projeRengi(k, m);
    return secSatir(ad, r === null ? '<i class="karisik"></i>' : `<i style="${rkSwatch(goster, malzemeRenkten(goster))}"></i>`, r === null ? 'Karışık' : r ? renkIsmi(r) : 'Proje: ' + renkIsmi(goster),
      `data-renk-ac="1" data-renk-hedef="m:${k}"`, `${ad} malzemesini katalogdan seçin`, r === '' ? '' : k);
  }).join('');
  if (liste.some(kapakModelliMi)) {
    const k = ortak('kapakModel'), proje = P.ayar[{ ust: 'kapakModelUst', boy: 'kapakModelBoy' }[sinif]] || P.ayar.kapakModel || 'duz', kod = KAPAK_MODELLERI[k] ? k : KAPAK_MODELLERI[proje] ? proje : 'duz', resim = kapakResmi(kod);
    h += secSatir('Kapak modeli', k === null ? '<i class="karisik"></i>' : `<i class="cizim">${resim ? `<img src="${resim}" alt="">` : kapakOnizleme(kod, { renk: m.kapakRenk || projeRengi('kapakRenk', m), cam: camAyari(P.ayar) })}</i>`,
      k === null ? 'Karışık' : (k ? '' : 'Proje: ') + KAPAK_MODELLERI[kod], 'data-kapak="modul"', 'Kapak kataloğunu açar', k === '' ? '' : 'kapakModel');
  }
  if (!renkler.some(([k]) => k === mlzHedef)) mlzHedef = renkler[0][0];
  const simdi = String(ortak(mlzHedef) || '').toLowerCase();
  h += `<div class="mlzSon"><span>Son kullanılanlar ve öneriler</span>${renkler.length > 1 ? `<div class="secici">${renkler.map(([k, ad]) => `<button type="button" data-mlz="hedef.${k}" class="${k === mlzHedef ? 'aktif' : ''}" title="Aşağıdaki örneğe tıklayınca ${ad.toLocaleLowerCase('tr')} değişir">${ad}</button>`).join('')}</div>` : ''}</div>
    <div class="mlzSerit">${sonMalzemeler().map(r => `<button type="button" data-mlz="renk.${r}" class="${r === simdi ? 'aktif' : ''}" style="${rkSwatch(r, malzemeRenkten(r))}" title="${kacis(renkIsmi(r))}" aria-label="${kacis(renkIsmi(r))}"></button>`).join('')}</div>`;
  if (liste[0] !== tahta?.m && liste.length === 1 && SINIF_ADI[sinif] && MODUL_MALZEME.some(k => m[k])) h += `<label class="alan"><span>Aynısını</span><select data-mlz-uygula aria-label="Aynı malzemeyi başka dolaplara uygula"><option value="">Başka dolaplara da ver…</option>${
    m.duvar !== 'ada' ? `<option value="duvar">${DUVARLAR[m.duvar]}: bütün dolaplar</option>` : ''}<option value="sinif">Bütün ${SINIF_ADI[sinif]} dolaplar</option><option value="hepsi">Odadaki bütün dolaplar</option></select></label>`;
  return `<div class="blok mlz-blok"><h3>Malzeme</h3>${h}${ek ? `<details class="mlzEk"${mlzEkAcik ? ' open' : ''}><summary>Levha türü ve serbest renk</summary>${ek}</details>` : ''}</div>`;
}
function malzemeIslem(is) {
  const i = is.indexOf('.'), tur = is.slice(0, i), deger = is.slice(i + 1);
  if (tur === 'hedef') { mlzHedef = deger; panelTazele(); }
  else if (tur === 'sifirla') hedefDegistir(l => { for (const o of l) if (deger === 'kapakModel') delete o.kapakModel; else o[deger] = null; });
  else if (tur === 'renk') hedefDegistir(l => { for (const o of l) if (malzemeAlani(o, mlzHedef)) o[mlzHedef] = deger; });
}
// Seçili dolabın malzemesini (kapak, gövde, kapak modeli, levha türü) başka dolaplara da verir
function malzemeYay(kime) {
  const m = seciliModul();
  if (!m) return;
  const sinif = o => TANIM[o.tip].sinif, hedef = P.moduller.filter(o => o.id !== m.id && SINIF_ADI[sinif(o)] && MODUL_MALZEME.some(k => malzemeAlani(m, k) && malzemeAlani(o, k)) && (kime === 'hepsi' || (kime === 'duvar' ? o.duvar === m.duvar : sinif(o) === sinif(m))));
  if (!hedef.length) { bildir('Uygulanacak başka dolap yok.', 4000); panelTazele(); return; }
  degistir(() => {
    for (const o of hedef) for (const k of MODUL_MALZEME) if (malzemeAlani(m, k) && malzemeAlani(o, k)) { if (m[k]) o[k] = m[k]; else delete o[k]; }
    $('#ozellik').dataset.id = '';
  });
  bildir(`Malzeme ${hedef.length} dolaba daha verildi. Geri almak için Ctrl + Z.`, 5000);
}

// Özellik panelinin sekmeleri: ölçü ve düzen | malzeme | kulp. Seçilen sekme başka dolaba geçince de açık kalır (dolap dolap gezerek seçilebilsin)
let ozSekme = 'olcu';
const ozSekmeler = (ilk, malzeme, kulp) => {
  const l = [['olcu', ilk], malzeme && ['malzeme', 'Malzeme'], kulp && ['kulp', 'Kulp']].filter(Boolean);
  if (l.length < 2) return '';
  const acik = l.some(([k]) => k === ozSekme) ? ozSekme : 'olcu';
  return `<div class="secici ozSekme" role="tablist">${l.map(([k, ad]) => `<button type="button" role="tab" data-oz="${k}" aria-selected="${k === acik}" class="${k === acik ? 'aktif' : ''}">${ad}</button>`).join('')}</div>`;
};
const ozKisim = (ad, ic, sekme) => ic ? `<div class="ozKisim"${!sekme || (sekme.includes(`data-oz="${ozSekme}"`) ? ozSekme : 'olcu') === ad ? '' : ' hidden'}>${ic}</div>` : '';

// ---- Kulp yeri menüsü (kulpmenu.js): panelde, çoklu seçimde ve tasarım tahtasında ----
let kyDurum = { modul: '', secili: '', kapsam: 'tur', tur: '' }; // tur: çoklu seçimde ayarlanan ön yüzler (kapak, çekmece…)
const kyKimin = (liste, m) => liste.length > 1 ? liste.map(o => o.id).join() : m.id; // seçim değişince menünün durumu baştan başlar
function kyBaglam() { // menünün çalıştığı modül ve seçili ön yüz
  const t = tahtaAcik(), liste = hedefModuller(), ilk = hedefModul();
  if (!ilk) return null;
  if (!t && kyDurum.modul !== kyKimin(liste, ilk)) kyDurum = { modul: kyKimin(liste, ilk), secili: '', kapsam: 'tur', tur: '' };
  const d = t ? tahta : kyDurum, coklu = liste.length > 1 ? kulpCoklu(liste, ilk, d.tur) : null, m = coklu ? coklu.m : ilk, onler = kulpOnleri(m), S = kyBul(coklu ? onler.filter(e => e.tur === coklu.tur) : onler, d.kulp ?? d.secili, t ? tahta.secili : null);
  return { t, m, d, coklu, onler, S, kapsam: S ? gecerliKapsam(kulpKapsamlari(m, onler, S, coklu), d.kapsam || 'bolme') : 'tur' };
}
const kyIcerik = (liste, m) => {
  if (m === tahta?.m) return kulpMenu(m, P, { secili: tahta.kulp, kapsam: tahta.kapsam || 'bolme', tahta: true, yol: tahta.secili });
  const d = kyDurum.modul === kyKimin(liste, m) ? kyDurum : {}, coklu = liste.length > 1 ? kulpCoklu(liste, m, d.tur) : null;
  return kulpMenu(coklu ? coklu.m : m, P, { secili: d.secili, kapsam: d.kapsam, coklu });
};
function kulpBlok(liste, m) {
  const kulplu = liste.filter(o => alanlar(o).kulp && SINIF_ADI[TANIM[o.tip].sinif]);
  if (!kulplu.length) return '';
  const kodlar = new Set(kulplu.map(o => o.kulp || 'cubuk')), kod = kodlar.size > 1 ? null : [...kodlar][0], resim = kod && kulpResmi(kod);
  const tur = kod ? kulpTuru(kod) : new Set(kulplu.map(o => kulpTuru(o.kulp))).size > 1 ? '' : kulpTuru(kulplu[0].kulp), menu = kulpTurMenu(kulplu, P, { tahta: m === tahta?.m, acik: ktAcik });
  if (tur && tur !== 'kulp') return `<div class="blok ky-blok"><h3>Kulp</h3>${menu}</div>`;
  return '<div class="blok ky-blok"><h3>Kulp</h3>' + menu + secSatir('Model', kod ? `<i class="cizim">${resim ? `<img src="${resim}" alt="">` : kulpOnizleme(kod, P.renk.kulp || '#8a8f96')}</i>` : '<i class="karisik"></i>', kod ? kulpAdi(kod) : 'Karışık', 'data-kulp="modul"', 'Kulp kataloğunu açar', '')
    + `<div class="ky-icerik">${kyIcerik(liste, m)}</div></div>`;
}
// Kulp türü, gola ve kendinden kulp ayarları: dolabın seçimi seçili dolaplara, ölçüler projeye yazılır
let ktAcik = false; // ölçü bölümü açık mı
function kulpTurIslem(is, deger) {
  const uyan = m => alanlar(m).kulp && SINIF_ADI[TANIM[m.tip].sinif], [a, b] = is.split('.');
  if (a === 'golaYeni') { degistir(() => { P.ayar.gola = { ...(P.ayar.gola || {}), olcu: GOLA_SURUM }; $('#ozellik').dataset.id = ''; }); return bildir('Gola gerçek profil ölçüsüyle çiziliyor: kapak ve çekmece önü ölçüleri değişti. Geri almak için Ctrl + Z.', 6000); }
  if (a === 'hepsi') {
    const m = hedefModuller().find(uyan);
    if (!m) return;
    degistir(() => { kulpHepsineYaz(P, m); $('#ozellik').dataset.id = ''; });
    return bildir(`Bütün dolaplar: ${kulpSecimAdi(m.kulp, P.ayar, m)}. Yeni eklenenler de böyle gelir. Geri almak için Ctrl + Z.`, 6000);
  }
  if (a === 'hazir') return degistir(() => { P.ayar.gola = { ...(P.ayar.gola || {}), ...GOLA_HAZIR[b][1] }; $('#ozellik').dataset.id = ''; });
  if (a === 'olcu') { const k = is.split('.')[2]; return degistir(() => { P.ayar[b] = { ...(P.ayar[b] || {}), [k]: deger }; $('#ozellik').dataset.id = ''; }); }
  if (is === 'tur.gola' && tahtaAcik()) { golaHazirla(P); projeAyarla(P.ayar); }
  hedefDegistir(l => { if (is === 'tur.gola') golaHazirla(P); for (const m of l) if (uyan(m)) kulpTurYaz(m, is, P); });
}
function kulpIslem(is, deger) {
  const b = kyBaglam();
  if (!b?.S) return;
  const { m, S, kapsam, d } = b, sinif = TANIM[m.tip].sinif;
  if (is.startsWith('tur.')) { d.tur = is.slice(4); d.secili = ''; return panelTazele(); }
  if (is.startsWith('kapsam.')) { d.kapsam = is.slice(7); if (b.t) d.kulp = S.id; else d.secili = S.id; return panelTazele(); }
  if (is === 'sinif') {
    degistir(() => { sinifaYaz(P, sinif, S.tur, S.ayar); $('#ozellik').dataset.id = ''; });
    return bildir(`Kulp yeri projedeki bütün ${SINIF_ADI[sinif]} dolaplara uygulandı; yeni eklenenler de böyle gelir. Geri almak için Ctrl + Z.`, 6000);
  }
  if (is === 'projeSil') return degistir(() => { sinifaYaz(P, sinif, S.tur, null); $('#ozellik').dataset.id = ''; });
  const sil = is === 'sifirla', yer = sil ? null : yeniYer(S, is, deger);
  if (sil) kulpYaz(b, null, S.kaynak === kapsam ? kapsam : 'tur');
  else if (yer) kulpYaz(b, yer, kapsam);
}
function kulpYaz({ m, S }, yer, kapsam) {
  const { tur, yol, anahtar } = S;
  hedefDegistir(l => { for (const o of l) if (o.id === m.id) kulpYeriYaz(o, { tur, yol, anahtar }, yer, kapsam); else if (kulpOnleri(o).some(e => e.tur === tur)) kulpYeriYaz(o, { tur, yol: '' }, yer, 'tur'); });
}
// Kulpu sürükleme: menüdeki küçük çizimde ya da tahtada. Sürüklerken yalnızca çizim ve ölçüler yenilenir, bırakınca tek adımda yazılır
let kySurukle = null;
function kulpSurukleBasla(e, el, kap) {
  const b = kyBaglam(), ctm = el.ownerSVGElement?.getScreenCTM(), id = el.dataset.kyKulp || el.dataset.thKulp, S = b?.onler.find(o => o.id === id);
  if (!S || !ctm) return;
  e.preventDefault();
  const ters = ctm.inverse(), n = new DOMPoint(e.clientX, e.clientY).matrixTransform(ters), k = cizimdenKonum(b.m, S, n.x, n.y);
  if (b.t) { tahta.kulp = id; tahta.secili = S.yol; if (tahta.sekme !== 'kulp') { tahta.sekme = 'kulp'; tahtaCiz(); } } else b.d.secili = id;
  kySurukle = { ...b, S, kapsam: gecerliKapsam(kulpKapsamlari(b.m, b.onler, S, b.coklu), b.d.kapsam || 'bolme'), kap, ters, dx: S.kulp.cx - k.cx, dy: S.kulp.cy - k.cy, x: e.clientX, y: e.clientY, yer: null };
  try { kap.setPointerCapture(e.pointerId); } catch { /* işaretçi bırakılmış olabilir */ }
}
function kulpSurukleOynat(e) {
  const s = kySurukle;
  if (!s || (!s.yer && Math.hypot(e.clientX - s.x, e.clientY - s.y) < 3)) return;
  const n = new DOMPoint(e.clientX, e.clientY).matrixTransform(s.ters), k = cizimdenKonum(s.m, s.S, n.x, n.y), kopya = JSON.parse(JSON.stringify(s.m));
  s.yer = konumdanYer(s.S, k.cx + s.dx, k.cy + s.dy);
  kulpYeriYaz(kopya, s.S, s.yer, s.kapsam);
  s.kap.innerHTML = s.t ? tahtaSvg(kopya, tahta.secili, P.renk, s.S.id) : kulpCizimi(kopya, s.S.id, P.renk, { kilavuz: true });
  const simdi = kulpOnleri(kopya).find(o => o.id === s.S.id), pay = $(s.t ? '#thPanel' : '#ozellik').querySelector('.ky-pay');
  if (simdi && pay) pay.outerHTML = kulpPayHtml(kopya, simdi); // kenar uzaklıkları canlı yazılır
}
function kulpSurukleBirak(e) {
  const s = kySurukle;
  if (!s) return;
  if (s.yer && e?.type !== 'pointercancel') kulpYaz(s, s.yer, s.kapsam); else panelTazele();
  setTimeout(() => { kySurukle = null; }); // bırakmanın ardından gelen tıklama seçim sayılmasın
}

// Katalogdan seçim yapılınca: pencere kapanır; çizimin yanında açıksa açık kalır (art arda denenebilsin), yalnızca işaretler yenilenir
const secimSonu = (sec, ciz) => { if (yandaki() === $(sec)) ciz(); else $(sec).close(); };
// Yanda açık katalog, çizimde seçim ya da renk değişince güncel durumu gösterir
let yandaIz = '';
function yandaTazele() {
  const d = yandaki();
  if (!d) { yandaIz = ''; return; }
  const m = seciliModul(), iz = JSON.stringify([d.id, P.id, P.aktifOda, secili, [...secililer], d.id === 'aksKatalog' ? 0 : [P.renk, P.desen, P.ayar, m?.kulp, m?.kapakModel, m?.kapakRenk, m?.govdeRenk]]);
  if (iz === yandaIz) return;
  yandaIz = iz;
  const modulIcin = { kapakKatalog: kkHedef, kulpKatalog: kuHedef, aksKatalog: akHedef }[d.id] === 'modul';
  if (modulIcin && !m) { katalogKapat(); return; } // seçili dolap için açılmıştı, seçim bırakıldı
  ({ renkKatalog: () => renkKatalogCiz(false), kapakKatalog: kapakKatalogCiz, kulpKatalog: kulpKatalogCiz, tezgahKatalog: tezgahKatalogCiz, tacKatalog: tacKatalogAc, dekorAyar: dekorPencereCiz,
    aksKatalog: () => { if (modulIcin) aksKatalogAc('modul'); else if (akHedef === 'bolme' && !akTahta) { if (m && AGACLI.has(m.tip)) aksKatalogAc('bolme'); else if (secili || !akDolap()) katalogKapat(); } } })[d.id]?.();
}

// ---- Kapak kataloğu: küçük resimli seçim penceresi ----
// hedef: 'kapakModel' (alt kapaklar ve genel), 'kapakModelUst', 'kapakModelBoy' ya da 'modul' (seçili modüller)
const kapakDugme = (alan, etiket) => {
  const kod = P.ayar[alan] || '', ad = kod && KAPAK_MODELLERI[kod] ? KAPAK_MODELLERI[kod] : alan === 'kapakModel' ? KAPAK_MODELLERI.duz : 'Alt kapakla aynı';
  return `<label class="alan"><span>${etiket}</span><button type="button" class="kapakSec" data-kapak="${alan}" title="Kapak kataloğunu açar: ${ad}">${ad}</button></label>`;
};
let kkHedef = 'kapakModel', kkGrup = 'temel';
const kapakSecili = h => h === 'modul' ? (hedefModul()?.kapakModel || '') : (P.ayar[h] || (h === 'kapakModel' ? 'duz' : ''));
const kkSecili = () => kapakSecili(kkHedef);
function kapakModelKoy(hedef, kod) {
  if (hedef === 'modul') return hedefDegistir(l => { for (const m of l) if (kod) m.kapakModel = kod; else delete m.kapakModel; });
  degistir(() => {
    if (kod) P.ayar[hedef] = kod; else if (hedef === 'kapakModel') P.ayar.kapakModel = 'duz'; else delete P.ayar[hedef];
  });
}
const camKoy = (alan, deger) => degistir(() => { P.ayar.cam = { ...camAyari(P.ayar), [alan]: deger }; });
function kapakKatalogAc(hedef) {
  kkHedef = hedef;
  const secili = kkSecili();
  kkGrup = secili && KAPAK_MODELLERI[secili] ? kapakStili(secili).grup : 'temel';
  $('#kkBaslik').textContent = { kapakModel: 'Alt dolap kapakları. Üst ve boy dolaplara ayrı model seçilmediyse onlara da uygulanır.', kapakModelUst: 'Üst dolap kapakları.',
    kapakModelBoy: 'Boy dolap kapakları.', modul: 'Seçili modülün kapak ve çekmece önleri.' }[hedef];
  kapakKatalogCiz();
  katalogAc($('#kapakKatalog'));
}
function kapakKatalogCiz() {
  const secili = kkSecili(), cam = camAyari(P.ayar), m = kkHedef === 'modul' ? hedefModul() : null;
  const renk = m ? (m.kapakRenk || (TANIM[m.tip].sinif === 'ust' ? P.renk.ustKapak : P.renk.kapak)) : kkHedef === 'kapakModelUst' ? P.renk.ustKapak : P.renk.kapak;
  $('#kkGrup').innerHTML = KAPAK_GRUPLARI.map(([k, ad]) => `<button type="button" data-kk-grup="${k}" class="${k === kkGrup ? 'aktif' : ''}">${ad}</button>`).join('');
  const bos = kkHedef === 'kapakModel' ? '' : `<button type="button" class="kkKart${secili ? '' : ' secili'}" data-kk=""><span class="kkBos">—</span><b>${kkHedef === 'modul' ? 'Proje ayarı' : 'Alt kapakla aynı'}</b></button>`;
  $('#kkListe').innerHTML = (kkGrup === 'ozel' ? '<button type="button" class="kkKart" data-kk-yeni="1"><span class="kkBos">＋</span><b>Kapak atölyesinde çiz</b></button>' : bos) + KAPAK_STILLERI.filter(s => s[2] === kkGrup).map(s =>
    `<button type="button" class="kkKart${s[0] === secili ? ' secili' : ''}" data-kk="${s[0]}" title="${s[1]}">${kapakResmi(s[0]) ? `<img src="${kapakResmi(s[0])}" alt="" loading="lazy">` : kapakOnizleme(s[0], { renk, cam })}<b>${s[1]}</b></button>`).join('');
  const cip = (alan, liste, deger) => `<div class="kkCip">${liste.map(c => `<button type="button" data-kk-cam="${alan}:${c[0]}" class="${c[0] === deger ? 'aktif' : ''}"${alan === 'yuzey' ? ` title="${c[2]}"` : ''}>${alan === 'yuzey' ? '' : `<i style="background:${c[2]}"></i>`}${c[1]}</button>`).join('')}</div>`;
  $('#kkCam').hidden = kkGrup !== 'al' && kkGrup !== 'C';
  $('#kkCam').innerHTML = $('#kkCam').hidden ? '' : `<h3>Cam türü</h3>${cip('tur', CAM_TURLERI, cam.tur)}<h3>Cam yüzeyi</h3>${cip('yuzey', CAM_YUZEYLERI, cam.yuzey)}`
    + (kkGrup === 'al' ? `<h3>Alüminyum çerçeve rengi</h3>${cip('al', AL_RENKLERI, cam.al)}` : '') + `<p class="ipucu kisa">Cam ve çerçeve rengi projedeki bütün camlı kapaklara uygulanır.</p>`;
}
function kapakKatalogTik(e) {
  const g = e.target.closest('[data-kk-grup]'), c = e.target.closest('[data-kk-cam]'), k = e.target.closest('[data-kk]');
  if (g) { kkGrup = g.dataset.kkGrup; kapakKatalogCiz(); return; }
  if (e.target.closest('[data-kk-yeni]')) { $('#kapakKatalog').close(); kapakAtolyeAc(kapakStili(kkSecili()).ozel?.kod); return; }
  if (c) { const [alan, deger] = c.dataset.kkCam.split(':'); camKoy(alan, deger); kapakKatalogCiz(); return; }
  if (!k) return;
  kapakModelKoy(kkHedef, k.dataset.kk);
  secimSonu('#kapakKatalog', kapakKatalogCiz);
}

// ---- Taç kataloğu: eB Creator'daki taç modelleri. Seçim projeye yazılır (ayar.kornis: var / yok, ayar.tacModel: model) ----
function tacOnizleme(kod) {
  const c = tacCizgileri(kod), W = 120, H = 40, y = 6, h = 28;
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><rect x="4" y="${y}" width="${W - 8}" height="${h}" fill="#eceae4" stroke="#8a929b"/>${c.cizgi.map(o => `<line x1="4" x2="${W - 4}" y1="${y + h * o}" y2="${y + h * o}" stroke="#8a929b" stroke-width="0.8"/>`).join('')}</svg>`;
}
function tacKatalogAc() {
  const A = tacAyari(P), tc = taclar(P), duzYuk = tacAyari({ ayar: {} }).yuk;
  $('#tacBaslik').textContent = 'Taç üst ve boy dolapların üstünde döner; bitişik dolaplarda tek parçadır, açıkta kalan uçlara yan dönüş eklenir. Düz MDF taç ön + alt iki parça olarak kesim listesine ve levha hesabına girer; yüksekliği “Atölye standartları”ndan ayarlanır. '
    + 'Lake taçlar hazır alınır, maliyete metreyle girer.' + (A.var && tc.metre ? ` Bu odada taç: ${String(tc.metre).replace('.', ',')} m${tc.donusler.length ? ` (${tc.donusler.length} yan dönüş dahil)` : ''}.` : '');
  $('#tacListe').innerHTML = `<button type="button" class="kkKart${A.var ? '' : ' secili'}" data-tac=""><span class="kkBos">—</span><b>Taç yok</b></button>`
    + TAC_MODELLERI.map(t => `<button type="button" class="kkKart${A.var && A.kod === t[0] ? ' secili' : ''}" data-tac="${t[0]}" title="${t[4]}">${tacResmi(t[0]) ? `<img src="${tacResmi(t[0])}" alt="" loading="lazy">` : tacOnizleme(t[0])}<b>${t[1]} · ${t[2] || duzYuk} mm</b></button>`).join('');
  const secenek = [['', 'Üst kapak rengi', P.renk.ustKapak || P.renk.kapak], ['kapak', 'Alt ve boy kapak rengi', P.renk.kapak]], simdi = P.ayar.tacRenk === 'kapak' ? 'kapak' : '';
  $('#tacRenk').innerHTML = `<h3>Taç rengi</h3><div class="kkCip">${secenek.map(([k, ad, renk]) => `<button type="button" data-tac-renk="${k}" class="${k === simdi ? 'aktif' : ''}"><i style="background:${kacis(renk || tacRengi(P))}"></i>${ad}</button>`).join('')}</div>`;
  katalogAc($('#tacKatalog'));
}
function tacKatalogTik(e) {
  const c = e.target.closest('[data-tac-renk]');
  if (c) { const v = c.dataset.tacRenk; degistir(() => { if (v) P.ayar.tacRenk = v; else delete P.ayar.tacRenk; }); tacKatalogAc(); return; }
  const k = e.target.closest('[data-tac]');
  if (!k) return;
  const kod = k.dataset.tac;
  degistir(() => { if (kod) { P.ayar.kornis = 1; P.ayar.tacModel = kod; } else P.ayar.kornis = 0; });
  katalogCiz();
  secimSonu('#tacKatalog', tacKatalogAc);
}

// ---- Kulp kataloğu: genel modeller ve katalog (biçime göre süzülür). hedef: 'ayar' (bütün kulplar) ya da 'modul' (seçili modüller) ----
let kuHedef = 'ayar', kuGrup = 'Temel', kuBicim = '';
// Seçili kulp kodu; golada rengiyle: 'gola:siyah' (katalogda her renk ayrı seçenektir)
const kulpSecili = h => { const m = h === 'modul' ? hedefModul() : null, kod = (h === 'modul' ? m?.kulp : P.ayar.kulp) || 'cubuk'; return kod === 'gola' ? 'gola:' + (golaRengi(m, golaAyari(P.ayar))?.kod || '') : kod; };
const golaKartlari = GOLA_RENKLERI.map(([k, ad, r]) => ['gola:' + k, 'Gola profil · ' + ad, r]);
const kulpKartAdi = kod => kod.startsWith('gola') ? golaKartlari.find(g => g[0] === kod)?.[1] || 'Gola profil' : kulpAdi(kod);
const kulpKartCizimi = kod => kulpOnizleme(kod.split(':')[0], P.renk.kulp || '#8a8f96', golaKartlari.find(g => g[0] === kod)?.[2]);
const kuSecili = () => kulpSecili(kuHedef);
function kulpKoy(hedef, secim) {
  const [kod, renk] = secim.split(':');
  if (kod === 'gola' && hedef === 'modul' && tahtaAcik()) { golaHazirla(P); projeAyarla(P.ayar); }
  if (hedef === 'modul') return hedefDegistir(l => { if (kod === 'gola') golaHazirla(P); for (const m of l) { m.kulp = kod; if (renk) kulpTurYaz(m, 'renk.' + renk, P); } });
  degistir(() => {
    if (kod === 'gola') { golaHazirla(P); if (renk) { P.ayar.gola = { ...(P.ayar.gola || {}), renk }; for (const m of P.moduller) if (m.gola) kulpTurYaz(m, 'renk.' + renk, P); } }
    P.ayar.kulp = kod; for (const m of P.moduller) m.kulp = kod;
    if (renk) for (const m of P.moduller) if (m.gola) kulpTurYaz(m, 'renk.' + renk, P); // dolabın kendi rengi kalkar, projenin rengi geçer
    $('#ozellik').dataset.id = '';
  });
}
function kulpKatalogAc(hedef) {
  kuHedef = hedef; kuBicim = '';
  const k = KULP_KATALOG.find(e => e[0] === kuSecili());
  kuGrup = k ? k[3] : 'Temel';
  $('#kuBaslik').textContent = hedef === 'modul' ? 'Seçili modülün kulpu.' : 'Projedeki bütün kulplar. Modüllere ayrı kulp seçildiyse onlar da değişir.';
  kulpKatalogCiz();
  katalogAc($('#kulpKatalog'));
}
function kulpKatalogCiz() {
  const secili = kuSecili();
  $('#kuGrup').innerHTML = ['Temel', ...KULP_GRUPLARI].map(g => `<button type="button" data-ku-grup="${g}" class="${g === kuGrup ? 'aktif' : ''}">${g === 'Temel' ? 'Temel modeller' : g}</button>`).join('');
  const liste = kuGrup === 'Temel' ? KULP_GENEL.flatMap(k => k[0] === 'gola' ? golaKartlari.map(g => [g[0], 'gola', 0, 'Temel', g[1], '']) : [[k[0], k[2], k[3], 'Temel', k[1], '']]) : KULP_KATALOG.filter(k => k[3] === kuGrup);
  const bicimler = [...new Set(liste.map(k => k[1]))].filter(b => KULP_BICIMLERI[b]);
  if (kuBicim && !bicimler.includes(kuBicim)) kuBicim = '';
  $('#kuBicim').innerHTML = kuGrup === 'Temel' ? '' : [['', 'Hepsi'], ...bicimler.map(b => [b, KULP_BICIMLERI[b]])].map(([b, ad]) => `<button type="button" data-ku-bicim="${b}" class="${b === kuBicim ? 'aktif' : ''}">${ad}</button>`).join('');
  $('#kuListe').innerHTML = liste.filter(k => !kuBicim || k[1] === kuBicim).map(k =>
    `<button type="button" class="kkKart${k[0] === secili ? ' secili' : ''}" data-ku="${k[0]}">${kulpResmi(k[0]) ? `<img src="${kulpResmi(k[0])}" alt="" loading="lazy" width="70" height="70">` : kulpKartCizimi(k[0])}<b>${kulpKartAdi(k[0])}</b></button>`).join(''); // katalog satırında resim, temel modellerde çizim
  // "Kendi rengi": her kulp katalogdaki kendi kaplamasıyla çizilir (kulpmodel.js); bir renk seçilirse bütün kulplar o renge döner
  $('#kuRenk').innerHTML = `<button type="button" data-ku-renk="" class="${P.renk.kulp ? '' : 'aktif'}" title="Her kulp katalogdaki kendi kaplamasıyla çizilir"><i style="background:linear-gradient(135deg,#D2D5D8 0 34%,#8E6E3E 34% 67%,#1A1A1C 67%)"></i>Kendi rengi</button>` + KULP_RENKLERI.map(r => `<button type="button" data-ku-renk="${r[2]}" class="${r[2].toLowerCase() === String(P.renk.kulp || '').toLowerCase() ? 'aktif' : ''}"><i style="background:${r[2]}"></i>${r[1]}</button>`).join('');
}
function kulpKatalogTik(e) {
  const g = e.target.closest('[data-ku-grup]'), b = e.target.closest('[data-ku-bicim]'), r = e.target.closest('[data-ku-renk]'), k = e.target.closest('[data-ku]');
  if (g) { kuGrup = g.dataset.kuGrup; kuBicim = ''; kulpKatalogCiz(); return; }
  if (b) { kuBicim = b.dataset.kuBicim; kulpKatalogCiz(); return; }
  if (r) { degistir(() => { P.renk.kulp = r.dataset.kuRenk; }); kulpKatalogCiz(); return; }
  if (!k) return;
  kulpKoy(kuHedef, k.dataset.ku);
  secimSonu('#kulpKatalog', kulpKatalogCiz);
}

// ---- Sahne dekoru: eşyalar odanın düzenine göre kendiliğinden yerleşir (dekor.js); burada yalnızca açılıp kapatılır ve ayarlanır ----
function dekorDegistir(alan, deger) {
  degistir(() => { P.ayar.dekor = { ...dekorAyari(P), [alan]: deger }; });
  dekorPencereCiz();
}
function dekorPencereCiz() {
  const a = dekorAyari(P);
  $('#dkAcik').checked = a.acik;
  $('#dkGrup').innerHTML = DEKOR_GRUPLARI.map(([k, ad, acik]) => `<label class="onay duz" title="${acik}"><input type="checkbox" data-dk="${k}"${a[k] ? ' checked' : ''}> <span><b>${ad}</b><small>${acik}</small></span></label>`).join('');
  $('#dkYogunluk').innerHTML = [[1, 'Az'], [2, 'Orta'], [3, 'Çok']].map(([k, ad]) => `<button type="button" data-dk-yogunluk="${k}" class="${a.yogunluk === k ? 'aktif' : ''}">${ad}</button>`).join('');
}
function dekorPencereAc() { dekorPencereCiz(); katalogAc($('#dekorAyar')); }

// ---- Renk kataloğu: temel renkler, RAL ve levha dekorları. Önce hangi yüzeye uygulanacağı seçilir, sonra renk ----
const RENK_HEDEFLERI = [['kapak', 'Alt kapak'], ['ustKapak', 'Üst kapak'], ['govde', 'Gövde'], ['baza', 'Baza'], ['arasi', 'Tezgah arası'], ['duvar', 'Duvar'], ['zemin', 'Zemin'], ['tezgah', 'Tezgah']];
// Seçili dolap(lar)a özel hedefler: renk ya da malzeme yalnızca o dolabın kapağına ya da gövdesine uygulanır (dolabın "özel renk" alanı)
const MODUL_HEDEFLERI = [['m:kapakRenk', 'kapak'], ['m:govdeRenk', 'gövde']];
// Katalog: renkler (temel, RAL, dekor adları; yaklaşık ton) ve gerçek malzemeler (rkGrup 'M:bölüm'; doku resimleriyle).
// Gerçek malzeme seçilince yüzeyin rengi malzemenin imza rengi olur; çizim dokuyu o renkten tanır (malzemeler.js).
let rkHedef = 'kapak', rkGrup = 'Panel', rkYazi = '', rkMarka = '', rkSinir = 240;
const rkSeciliModuller = () => hedefModuller().filter(m => SINIF_ADI[TANIM[m.tip]?.sinif]);
// Seçili dolabın hedefleri başta gelir. Dolap için açılmış katalogda seçim bırakılırsa hedef değişmez: yeni bir dolaba tıklanınca ona uygulanır
const rkHedefler = () => {
  const ms = rkSeciliModuller(), t = tahtaAcik(), kim = t ? 'Bu modül' : ms.length > 1 ? `Seçili ${ms.length} dolap` : 'Seçili dolap';
  const ozel = MODUL_HEDEFLERI.filter(([k]) => ms.length ? ms.some(m => alanlar(m)[k.slice(2)]) : k === rkHedef).map(([k, ad]) => [k, `${kim}: ${ad}`]);
  return t ? ozel : [...ozel, ...RENK_HEDEFLERI];
};
const modulHedefi = () => tahtaAcik() ? 'Bu modül' : 'Seçili dolap'; // ürün bölümlerindeki düğmenin adı
const rkGorunen = h => rkHedefRengi(h) || (h.startsWith('m:') ? String(projeRengi(h.slice(2), hedefModul()) || '').toLowerCase() : ''); // dolabın kendi malzemesi yoksa projeninki
const rkHedefRengi = h => String((h.startsWith('m:') ? rkSeciliModuller().find(m => m[h.slice(2)])?.[h.slice(2)] : P.renk[h]) || '').toLowerCase();
// Aynı pencerede ürün katalogları: tezgah plakası, kapak camı, lake kapak, kulp. Bunların uygulanacağı yer renk hedeflerinden ayrıdır;
// seçim kendi penceresindeki seçimle aynı alanı değiştirir. baslik: düğme; suzgec: marka ya da grup listesi; bos: süzgeçsiz seçenek
const rkUrunHedef = { tezgah: 'tezgah', cam: 'cam', kapak: 'kapakModel', kulp: 'ayar' };
const rkSeciliVar = alan => rkSeciliModuller().some(m => alan(alanlar(m)));
const URUN_BOLUMLERI = {
  tezgah: { baslik: 'Tezgah plakası', bos: 'Bütün plakalar', ara: 'Plaka adı ara (ör. calacatta, cement)', hedefler: () => [['tezgah', 'Tezgah']],
    suzgec: () => Object.entries(TEZGAH_MARKALARI), liste: () => Object.keys(TEZGAH_MARKALARI).flatMap(m => tezgahListesi(m)).map(t => ({ kod: t.id, ad: t.ad, grup: t.marka, ek: TEZGAH_MARKALARI[t.marka], resim: t.kartResmi, renk: t.renk })),
    secili: () => [tezgahSecimi(P)?.id], koy: kod => tezgahPlakaKoy(kod) },
  cam: { baslik: 'Cam', bos: '', ara: '', hedefler: () => [['cam', 'Kapak camı']], suzgec: () => [],
    liste: () => { const c = camAyari(P.ayar); return [{ bolum: 'Cam türü' }, ...CAM_TURLERI.map(t => ({ kod: 'tur:' + t[0], ad: t[1], cizim: camOnizleme(t[0], c.yuzey) })), { bolum: 'Cam yüzeyi' }, ...CAM_YUZEYLERI.map(y => ({ kod: 'yuzey:' + y[0], ad: y[1], ipucu: y[2], cizim: camOnizleme(camOpak(c.tur) ? 'duz' : c.tur, y[0]) })),
      { bolum: 'Alüminyum çerçeve rengi' }, ...AL_RENKLERI.map(a => ({ kod: 'al:' + a[0], ad: a[1], renk: a[2] }))]; },
    secili: () => Object.entries(camAyari(P.ayar)).map(([k, v]) => k + ':' + v), koy: kod => camKoy(...kod.split(':')) },
  kapak: { baslik: 'Lake kapak', bos: 'Bütün kapak modelleri', ara: 'Model adı ya da numarası ara (ör. 2004, hasır, camlı)',
    hedefler: () => [...(rkSeciliVar(a => a.kapak || a.cekmece || a.ozel) ? [['modul', modulHedefi()]] : []), ...(tahtaAcik() ? [] : [['kapakModel', 'Alt kapak'], ['kapakModelUst', 'Üst kapak'], ['kapakModelBoy', 'Boy kapak']])],
    suzgec: () => [...KAPAK_GRUPLARI.slice(1), KAPAK_GRUPLARI[0]], liste: () => [...KAPAK_STILLERI.filter(s => s[2] !== 'temel'), ...KAPAK_STILLERI.filter(s => s[2] === 'temel')]
      .map(s => ({ kod: s[0], ad: s[1], grup: s[2], resim: kapakResmi(s[0]), cizim: kapakResmi(s[0]) ? '' : kapakOnizleme(s[0], { renk: P.renk.kapak, cam: camAyari(P.ayar) }) })),
    secili: h => [kapakSecili(h)], koy: (kod, h) => kapakModelKoy(h, kod) },
  kulp: { baslik: 'Kulp', bos: 'Bütün kulplar', ara: 'Kulp adı ya da kodu ara', hedefler: () => [...(rkSeciliVar(a => a.kulp) ? [['modul', modulHedefi()]] : []), ...(tahtaAcik() ? [] : [['ayar', 'Tüm kulplar']])],
    suzgec: () => [...KULP_GRUPLARI.map(g => [g, g]), ['kendin', 'Gola ve kendinden kulp']], liste: () => [...[...golaKartlari.map(g => g[0]), 'jkulp', 'pah', 'oyma'].map(k => ({ kod: k, ad: kulpKartAdi(k), grup: 'kendin', resim: '', cizim: kulpKartCizimi(k) })), ...KULP_KATALOG.map(k => ({ kod: k[0], ad: kulpAdi(k[0]), grup: k[3], resim: kulpResmi(k[0]), cizim: kulpResmi(k[0]) ? '' : kulpOnizleme(k[0], P.renk.kulp || '#8a8f96') }))],
    secili: h => [kulpSecili(h)], koy: (kod, h) => kulpKoy(h, kod) },
};
const rkUrun = () => rkGrup.startsWith('K:') ? rkGrup.slice(2) : '';
const rkSwatch = (renk, md) => { const on = malzemeOnizleme(md); return `background:${renk || '#fff'}${on ? ` url(${on}) center/cover` : ''}`; };
// ---- Fotoğraftan renk bulma (hesap: renkbul.js) ----
let rkf = null; // { veri, W, H, ham: [r, g, b], isik: düzeltme | null, beyaz: beyaza dokunma bekleniyor }
async function rkFotoYukle(dosya) {
  if (!dosya) return;
  try {
    const r = await createImageBitmap(dosya), k = Math.min(1, 1000 / Math.max(r.width, r.height)), t = $('#rkFotoTuval'); t.width = Math.max(1, Math.round(r.width * k)); t.height = Math.max(1, Math.round(r.height * k));
    const x = t.getContext('2d', { willReadFrequently: true }); x.drawImage(r, 0, 0, t.width, t.height); rkf = { veri: x.getImageData(0, 0, t.width, t.height).data, W: t.width, H: t.height, ham: null, isik: null, beyaz: false };
  } catch { return bildir('Bu dosya fotoğraf olarak açılamadı. JPG ya da PNG seçin.', 4500); }
  if (rkUrun()) { rkGrup = 'Panel'; rkMarka = ''; } $('#rkFotoIm').hidden = true; rkFotoYaz(); renkKatalogCiz();
}
const rkFotoRenk = () => rkf?.ham ? isikUygula(rkf.ham, rkf.isik) : null;
function rkFotoYaz(uyari = '') {
  const c = rkFotoRenk(); $('#renkKatalog').classList.toggle('rkFotoKip', !!rkf); $('#rkFotoAlan').hidden = !rkf; if (!rkf) return;
  $('#rkFotoBeyaz').setAttribute('aria-pressed', rkf.beyaz || !!rkf.isik); $('#rkFotoBeyaz').textContent = rkf.isik ? 'Düzeltmeyi kaldır' : 'Işığı düzelt';
  $('#rkFotoYazi').innerHTML = rkf.beyaz ? (uyari || 'Fotoğrafta gerçekte beyaz olan bir yere dokunun: tavan, duvar ya da kâğıt.') : !c ? (uyari || 'Fotoğrafta bulmak istediğiniz renge dokunun.')
    : `<i style="background:${rgbHex(c)}"></i>${rkf.isik ? 'Işığı düzeltilmiş renk. ' : ''}En yakın renkler aşağıda, yakından uzağa. Işık ve telefon rengi değiştirir: kesin seçimi kartelayla yapın.`;
}
function rkFotoTik(e) {
  if (!rkf) return; const t = $('#rkFotoTuval'), r = t.getBoundingClientRect(), x = Math.round((e.clientX - r.left) * rkf.W / r.width), y = Math.round((e.clientY - r.top) * rkf.H / r.height), c = ornekRenk(rkf.veri, rkf.W, rkf.H, x, y, Math.max(4, Math.round(rkf.W / 120))); if (!c) return;
  if (rkf.beyaz) { const k = isikDuzeltme(c); if (!k) return rkFotoYaz('Burası beyaz görünmüyor. Beyaz ve aydınlık bir yere dokunun.'); rkf.isik = k; rkf.beyaz = false; }
  else { rkf.ham = c; const im = $('#rkFotoIm'); im.hidden = false; im.style.left = x / rkf.W * 100 + '%'; im.style.top = y / rkf.H * 100 + '%'; }
  rkFotoYaz(); renkKatalogCiz(); $('#rkListe').scrollTop = 0;
}
function rkFotoAdaylari() { // uygulanacak yere göre: tezgaha tezgah, zemine zemin malzemesi önerilir
  const h = rkHedef, mal = b => malzemeAra(b, '', '').map(m => ({ renk: m.renk, ad: m.ad, ipucu: malzemeYazisi(m), resim: malzemeKartResmi(m) })), dekor = (l) => l.map(r => ({ renk: r[2], ad: r[1].replace(/^(Panel|MDF lam|Sunta lam) /, ''), ipucu: r[1] + (dekorMarkasi(r[2]) ? ' · ' + dekorMarkasi(r[2]) : ''), resim: malzemeKartResmi(malzemeRenkten(r[2])) }));
  return h === 'tezgah' ? mal('tezgah') : h === 'zemin' ? mal('zemin') : ['duvar', 'arasi'].includes(h) ? [...dekor([...renkAra('Temel'), ...renkAra('RAL')]), ...mal('duvar')] : [...dekor(renkAra()), ...mal('levha')];
}
function renkKatalogAc(yuzey = '') {
  if (rkf) { rkf = null; rkFotoYaz(); }
  rkYazi = ''; $('#rkAra').value = ''; rkSinir = 240;
  if (yuzey) { rkHedef = yuzey; if (rkUrun()) { rkGrup = 'Panel'; rkMarka = ''; } }
  if (!rkHedefler().some(h => h[0] === rkHedef)) rkHedef = tahtaAcik() ? rkHedefler()[0][0] : 'kapak';
  if (tahtaAcik() && ['tezgah', 'cam'].includes(rkUrun())) rkGrup = 'Panel';
  const md = malzemeRenkten(rkGorunen(rkHedef)); // yüzeyde gerçek malzeme varsa katalog onun bölümünde ve markasında açılır
  if (md && !rkUrun()) { rkGrup = md.dekor ? md.bolum : 'M:' + md.bolum; rkMarka = md.dekor ? '' : md.marka; }
  renkKatalogCiz();
  katalogAc($('#renkKatalog'));
}
// liste false ise kartlar yeniden kurulmaz, yalnızca seçim işareti ve üstteki yazılar güncellenir (seçince liste zıplamasın)
function renkKatalogCiz(liste = true) {
  const urun = rkUrun(), U = URUN_BOLUMLERI[urun], hedefler = U ? U.hedefler() : rkHedefler(), bolum = rkGrup.startsWith('M:') ? rkGrup.slice(2) : '';
  if (U) { if (!hedefler.some(h => h[0] === rkUrunHedef[urun])) rkUrunHedef[urun] = (hedefler.find(h => h[0] !== 'modul') || hedefler[0])[0]; } else if (!hedefler.some(h => h[0] === rkHedef)) rkHedef = tahtaAcik() ? hedefler[0][0] : 'kapak';
  const hedef = U ? rkUrunHedef[urun] : rkHedef, simdiki = U ? '' : rkHedefRengi(rkHedef), secili = U ? U.secili(hedef) : [simdiki];
  $('#rkHedef').innerHTML = hedefler.map(([k, ad]) => { const r = U ? '' : rkGorunen(k); return `<button type="button" data-rk-hedef="${k}" class="${k === hedef ? 'aktif' : ''}${k === 'modul' || k.startsWith('m:') ? ' ozel' : ''}">${U ? '' : `<i style="${rkSwatch(r, malzemeRenkten(r))}"></i>`}${ad}</button>`; }).join('');
  $('#rkGrup').innerHTML = [...RENK_GRUPLARI, ...Object.entries(URUN_BOLUMLERI).filter(([k]) => !tahtaAcik() || (k !== 'tezgah' && k !== 'cam')).map(([k, u]) => ['K:' + k, u.baslik]), ...MALZEME_BOLUMLERI.filter(([k]) => !tahtaAcik() || k === 'levha').map(([k, ad]) => ['M:' + k, ad + ' · tüm markalar'])]
    .map(([k, ad]) => `<button type="button" data-rk-grup="${k}" class="${k === rkGrup ? 'aktif' : ''}">${ad}</button>`).join('');
  for (const k of ['#rkHedef', '#rkGrup']) $(k).querySelector('.aktif')?.scrollIntoView({ block: 'nearest', inline: 'center' }); // telefonda yana kayan satırda seçili düğme görünsün
  if (!liste) $('#rkListe').querySelectorAll('[data-rk], [data-rk-urun]').forEach(b => b.classList.toggle('secili', secili.includes(b.dataset.rk ?? b.dataset.rkUrun)));
  else rkListeCiz(U, bolum, secili);
  $('#rkDurum').innerHTML = (U ? urunDurumu(urun, hedef) : renkDurumu(hedefler.find(h => h[0] === rkHedef)[1], simdiki, rkGorunen(rkHedef)))
    + (genisMi() && !tahtaAcik() && (!U || urun === 'kapak' || urun === 'kulp') ? ' <b>Kartı tutup çizimdeki dolabın üstüne de bırakabilirsiniz.</b>' : '');
}
// Üstteki süzgeç (marka, grup) ve kartlar
function rkListeCiz(U, bolum, secili) {
  // süzgeç satırı: [değer, ad, adet]; tek seçenek varsa gösterilmez
  const dekorlar = U || bolum ? [] : renkAra(rkYazi.trim() ? '' : rkGrup, rkYazi), urunler = U ? U.liste() : [];
  const markaSay = new Map(); for (const r of dekorlar) { const m = dekorMarkasi(r[2]); if (m) markaSay.set(m, (markaSay.get(m) || 0) + 1); }
  const suzgec = U ? U.suzgec().map(([k, ad]) => [k, ad, urunler.filter(u => u.grup === k).length]) : bolum ? malzemeMarkalari(bolum).map(([m, n]) => [m, m, n]) : [...markaSay].map(([m, n]) => [m, m, n]);
  if (rkMarka && !suzgec.some(m => m[0] === rkMarka)) rkMarka = '';
  $('#rkMarka').hidden = suzgec.length < 2;
  $('#rkMarka').innerHTML = `<option value="">${U ? U.bos : 'Bütün markalar'} (${suzgec.reduce((t, m) => t + m[2], 0)})</option>` + suzgec.map(([k, ad, n]) => `<option value="${kacis(k)}"${k === rkMarka ? ' selected' : ''}>${kacis(ad)} (${n})</option>`).join('');
  $('#rkAra').hidden = !!U && !U.ara;
  $('#rkAra').placeholder = U ? U.ara : bolum ? 'Malzeme adı ya da kodu ara (ör. ceviz, H1113, 8301)' : 'Renk, dekor adı ya da numarası ara (ör. 7016, ceviz, sonoma)';
  const kart = (veri, kod, ad, ipucu, ic, sinif = 'rkMalz') => `<button type="button" class="rkRenk ${sinif}${secili.includes(kod) ? ' secili' : ''}" ${veri}="${kacis(kod)}" title="${kacis(ipucu)}">${ic}<span>${kacis(ad)}</span></button>`;
  const kutucuk = (renk, on) => `<i style="background:${renk}">${on ? `<img loading="lazy" decoding="async" ${resimAlani(on)} alt="" onerror="this.remove()">` : ''}</i>`;
  let kartlar, yok;
  if (rkf) { // fotoğraftaki renge en yakınlar: düz renkler ve desenliler ayrı başlıkta
    const c = rkFotoRenk(), hepsi = c ? rkFotoAdaylari() : [], bol = (ad, l) => l.length ? [`<h3 class="rkBaslik">${ad}</h3>`, ...l.map(a => kart('data-rk', a.renk, `${a.ad} (${yakinlik(a.fark)})`, a.ipucu, kutucuk(a.renk, a.resim)))] : [];
    yok = 'Fotoğrafta bir renge dokununca en yakın renkler burada sıralanır.'; kartlar = [...bol('En yakın düz renkler', yakinRenkler(c || [0, 0, 0], hepsi.filter(a => !a.resim), 24)), ...bol('En yakın desenliler', yakinRenkler(c || [0, 0, 0], hepsi.filter(a => a.resim), 36))];
  } else if (U) {
    const y = aramaSade(rkYazi).split(/\s+/).filter(Boolean); yok = 'Bu adla ürün bulunamadı.';
    kartlar = urunler.filter(u => u.bolum || ((!rkMarka || u.grup === rkMarka) && y.every(s => aramaSade(u.ad + ' ' + (u.ek || '')).includes(s))))
      .map(u => u.bolum ? `<h3 class="rkBaslik">${u.bolum}</h3>` : kart('data-rk-urun', u.kod, u.ad, [u.ad, u.ek, u.ipucu].filter(Boolean).join(' · '), u.cizim ? `<i>${u.cizim}</i>` : kutucuk(u.renk || '#fff', u.resim), 'rkMalz rk-' + rkUrun()));
  } else if (bolum) { yok = 'Bu adla malzeme bulunamadı.'; kartlar = malzemeAra(bolum, rkMarka, rkYazi).map(m => kart('data-rk', m.renk, m.ad, malzemeYazisi(m), kutucuk(m.renk, malzemeKartResmi(m)))); }
  else { // renkler ve levha dekorları: gerçek desenli dekorlar önce, düz renkler arkasından kendi başlığıyla gelir
    yok = 'Bu adla renk bulunamadı.';
    const on = r => malzemeKartResmi(malzemeRenkten(r[2])), sec = dekorlar.filter(r => !rkMarka || dekorMarkasi(r[2]) === rkMarka), desenli = sec.filter(on), duz = sec.filter(r => !on(r));
    const yap = r => { const m = dekorMarkasi(r[2]); return kart('data-rk', r[2], r[1].replace(/^(Panel|MDF lam|Sunta lam) /, ''), r[1] + (m ? ' · ' + m : ''), kutucuk(r[2], on(r)), desenli.length ? 'rkMalz' : ''); };
    const baslik = (ad, l) => desenli.length && l.length ? [`<h3 class="rkBaslik">${ad} <small>(${l.length})</small></h3>`] : [];
    kartlar = [...baslik('Desenli', desenli), ...desenli.map(yap), ...baslik('Düz renkler', duz), ...duz.map(yap)];
  }
  const kalan = Math.max(0, kartlar.length - rkSinir);
  $('#rkListe').innerHTML = (kartlar.slice(0, rkSinir).join('') + (kalan ? `<button type="button" class="rkDaha" data-rk-daha="1">Daha fazla göster (${kalan} ürün daha)</button>` : '')) || `<p class="ipucu">${yok}</p>`;
  desenleriDoldur($('#rkListe'));
}
const aramaSade = s => String(s).toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
function renkDurumu(ad, simdiki, gorunen = '') {
  if (!simdiki && gorunen) return kacis(`${ad}: proje ayarı (${renkIsmi(gorunen)}). Bir ürüne tıklayınca yalnızca bu dolapta değişir.`);
  const md = malzemeRenkten(simdiki);
  if (!md) return kacis(`${ad}: ${renkAdi(simdiki) || simdiki || 'seçilmedi'}. Ekrandaki ton yaklaşıktır; kesin renk için kartelaya bakın.`);
  return kacis(`${ad}: ${malzemeYazisi(md)}. `) + (md.dekor
    ? `${md.dokulu ? `${md.cizim ? 'Yaklaşık desen (uygulamanın çizimi)' : 'Gerçek desen'}; çizimde yaklaşık ${md.en} × ${md.boy} mm’de bir yinelenir. ` : ''}${md.parlak ? 'Parlak yüzey. ' : ''}Ekrandaki ton yaklaşıktır; kesin renk için kartelaya bakın.`
    : md.dokulu ? `${md.cizim ? 'Yaklaşık desen (uygulamanın çizimi)' : 'Gerçek doku'}; çizimde ${md.en} × ${md.boy} mm ölçüsünde yinelenir.` : 'Düz renk.');
}
function urunDurumu(urun, hedef) {
  const c = camAyari(P.ayar);
  if (urun === 'tezgah') return `Tezgah: ${kacis(tezgahAdi(P, { kodlu: false }))}. Yüzey ve kalınlık: <button type="button" class="baglanti" data-tezgah-ac="1">Tezgah kataloğu</button>`;
  if (urun === 'cam') return kacis(`Kapak camı: ${camTuru(c.tur)[1]}, ${camOpak(c.tur) ? 'düz yüzey (yüzey deseni yalnızca saydam camlara uygulanır)' : CAM_YUZEYLERI.find(y => y[0] === c.yuzey)[1].toLocaleLowerCase('tr') + ' yüzey'}, ${alRengi(c.al)[1].toLocaleLowerCase('tr')} çerçeve. Projedeki bütün camlı kapaklara uygulanır; camlı kapak modelleri “Lake kapak” bölümündedir.`);
  const ad = URUN_BOLUMLERI[urun].hedefler().find(h => h[0] === hedef)[1];
  if (urun === 'kapak') { const k = kapakSecili(hedef); return kacis(`${ad}: ${k ? KAPAK_MODELLERI[k] : hedef === 'modul' ? 'proje ayarı' : 'alt kapakla aynı'}. Kapağın rengi renk bölümlerinden seçilir.`)
    + (k && hedef !== 'kapakModel' ? ` <button type="button" class="baglanti" data-rk-kaldir="1">${hedef === 'modul' ? 'Proje ayarına dön' : 'Alt kapakla aynı yap'}</button>` : ''); }
  return `${kacis(ad + ': ' + kulpKartAdi(kulpSecili(hedef)))}. Kulp rengi ve temel modeller: <button type="button" class="baglanti" data-kulp="${hedef}">Kulp kataloğu</button>`;
}
function renkKatalogTik(e) {
  const h = e.target.closest('[data-rk-hedef]'), g = e.target.closest('[data-rk-grup]'), r = e.target.closest('[data-rk]'), u = e.target.closest('[data-rk-urun]'), urun = rkUrun();
  if (h) { if (urun) rkUrunHedef[urun] = h.dataset.rkHedef; else rkHedef = h.dataset.rkHedef; renkKatalogCiz(!!rkf); return; }
  if (g) { rkGrup = g.dataset.rkGrup; rkYazi = ''; rkMarka = ''; $('#rkAra').value = ''; rkSinir = 240; renkKatalogCiz(); $('#rkListe').scrollTop = 0; return; }
  if (e.target.closest('[data-rk-daha]')) { rkSinir += 480; renkKatalogCiz(); return; }
  if (urun && e.target.closest('[data-rk-kaldir]')) { URUN_BOLUMLERI[urun].koy('', rkUrunHedef[urun]); renkKatalogCiz(false); return; }
  if (urun && u) { const yer = $('#rkListe').scrollTop; URUN_BOLUMLERI[urun].koy(u.dataset.rkUrun, rkUrunHedef[urun]); renkKatalogCiz(urun === 'cam'); $('#rkListe').scrollTop = yer; return; } // cam örnekleri seçilen tür ve yüzeyle yeniden çizilir
  if (!r) return;
  const renk = r.dataset.rk;
  if (rkHedef.startsWith('m:')) {
    const alan = rkHedef.slice(2);
    if (!rkSeciliModuller().length) { bildir('Önce çizimde bir dolaba tıklayın; malzeme ona uygulanır.', 4500); return; }
    hedefDegistir(() => { for (const m of rkSeciliModuller()) if (alanlar(m)[alan]) m[alan] = renk; });
  } else degistir(() => { P.renk[rkHedef] = renk; if (rkHedef === 'tezgah') delete P.ayar.tezgahSec; $('#oda').dataset.yenile = '1'; });
  sonMalzemeEkle(renk);
  renkKatalogCiz(false);
}
// Çizimin yanında açık katalogdan bir kartı tutup dolabın üstüne bırakma: malzeme, kapak modeli ya da kulp yalnızca o dolaba uygulanır
let malzemeTasinan = null; // { alan, deger }
const kartinYuku = b => b.dataset.rk != null ? { alan: /govde/i.test(rkHedef) ? 'govdeRenk' : 'kapakRenk', deger: b.dataset.rk }
  : b.dataset.rkUrun != null ? { kapak: { alan: 'kapakModel', deger: b.dataset.rkUrun }, kulp: { alan: 'kulp', deger: b.dataset.rkUrun } }[rkUrun()]
  : b.dataset.kk ? { alan: 'kapakModel', deger: b.dataset.kk } : b.dataset.ku ? { alan: 'kulp', deger: b.dataset.ku } : null;
function malzemeBirakKur() {
  const tuval = $('#tuval');
  for (const k of ['#renkKatalog', '#kapakKatalog', '#kulpKatalog']) {
    $(k).addEventListener('pointerdown', e => { const b = e.target.closest('.rkRenk, .kkKart'); if (b) b.draggable = yandaki() === $(k) && !!kartinYuku(b); });
    $(k).addEventListener('dragstart', e => {
      const b = e.target.closest?.('.rkRenk, .kkKart'), y = b && kartinYuku(b);
      if (!y) { e.preventDefault(); return; }
      malzemeTasinan = y; e.dataTransfer.effectAllowed = 'copy'; e.dataTransfer.setData('text/plain', b.textContent.trim());
    });
    $(k).addEventListener('dragend', () => { malzemeTasinan = null; sahne.hayalet(null); });
  }
  const altindaki = e => {
    const m = malzemeTasinan && P.moduller.find(o => o.id === sahne.modulKimligi(e));
    return m && SINIF_ADI[TANIM[m.tip].sinif] && (malzemeTasinan.alan === 'kulp' ? alanlar(m).kulp : malzemeAlani(m, malzemeTasinan.alan)) ? m : null;
  };
  tuval.addEventListener('dragover', e => {
    if (!malzemeTasinan) return;
    const m = altindaki(e);
    sahne.hayalet(m ? kutu(m, P.oda) : null); // hangi dolaba bırakılacağı vurgulanır
    if (m) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; }
  });
  tuval.addEventListener('dragleave', () => sahne.hayalet(null));
  tuval.addEventListener('drop', e => {
    const m = altindaki(e), y = malzemeTasinan;
    sahne.hayalet(null); malzemeTasinan = null;
    if (!m) return;
    e.preventDefault();
    degistir(() => { m[y.alan] = y.deger; secili = m.id; secililer = new Set([m.id]); $('#ozellik').dataset.id = ''; });
    if (y.alan.endsWith('Renk')) sonMalzemeEkle(y.deger);
  });
}
// Görünüm panelinde: gerçek malzeme atanmış yüzeylerin kısa özeti (ad ve önizleme)
function malzemeOzeti() {
  const s = RENK_HEDEFLERI.map(([k, ad]) => [ad, malzemeRenkten(P.renk[k])]).filter(e => e[1]);
  return s.length ? `<p class="malzOzet">${s.map(([ad, m]) => `<span title="${kacis(malzemeYazisi(m))}"><i style="${rkSwatch(m.renk, m)}"></i><b>${ad}</b> ${kacis(m.ad)}</span>`).join('')}</p>` : '';
}

// Masaüstü düzeninde hiçbir şey seçili değilken sağ panel: yüzeylerin malzemesi, kapak ve kulp seçimi, denetim sonucu
let sonDenetim = null;
function projeOzeti() {
  const plaka = tezgahSecimi(P);
  const satir = ([k, ad]) => {
    const r = rkHedefRengi(k), md = malzemeRenkten(r), isim = k === 'tezgah' && plaka ? tezgahAdi(P, { kodlu: false }) : renkIsmi(r);
    const zemin = k === 'tezgah' && plaka?.resim ? `background:${plaka.renk} url(${plaka.resim}) center/cover` : rkSwatch(r, md);
    return `<button type="button" class="poRenk" data-renk-ac="1" data-renk-hedef="${k}" title="${kacis(`${ad}: ${isim}. Değiştirmek için tıklayın`)}"><i style="${zemin}"></i><span>${ad}</span><b>${kacis(isim)}</b></button>`;
  };
  const im = { uyari: '⚠', iyi: '✓', bilgi: 'ℹ' }, den = sonDenetim?.maddeler || [];
  return `<h2>Proje özeti</h2><p class="parca">Bir modüle tıklayınca özellikleri burada açılır.</p>
    <div class="blok"><h3>Renk ve malzeme</h3>${RENK_HEDEFLERI.map(satir).join('')}</div>
    <div class="blok"><h3>Kapak ve kulp</h3>${kapakDugme('kapakModel', 'Alt kapak')}${kapakDugme('kapakModelUst', 'Üst kapak')}${kapakDugme('kapakModelBoy', 'Boy kapak')}
      <label class="alan"><span>Kulplar</span><button type="button" class="kapakSec" data-kulp="ayar" title="Kulp kataloğunu açar">${kulpSecimAdi(P.ayar.kulp || 'cubuk', P.ayar)}</button></label>
      <label class="alan"><span>Taç</span><button type="button" class="kapakSec" data-tac-ac="1" title="Taç kataloğunu açar">${P.ayar.kornis ? kacis(tacAyari(P).ad) : 'Yok'}</button></label></div>
    ${den.length ? `<div class="blok"><h3>Denetim</h3><ul class="poDen">${den.map(m => `<li class="d-${m.tur}"${m.id ? ` data-sec="${m.id}" tabindex="0" role="button" title="Çizimde seç"` : ''}><i>${im[m.tur]}</i>${m.mesaj}</li>`).join('')}</ul></div>` : ''}`;
}

// ---- Tezgah kataloğu: temel renkler ve iki üreticinin plakaları. Plaka seçilince yüzey ve kalınlık aynı pencerede seçilir ----
let tzMarka = 'temel', tzGrup = '';
function tezgahPlakaKoy(id) {
  const b = tezgahBilgisi(id);
  if (b) degistir(() => { P.ayar.tezgahSec = { id: b.id }; P.renk.tezgah = b.renk.toLowerCase(); P.desen = { ...(P.desen || {}), tezgah: 'duz' }; $('#oda').dataset.yenile = '1'; });
}
function tezgahKatalogAc() {
  const s = tezgahSecimi(P);
  tzMarka = s ? s.marka : 'temel'; tzGrup = s ? s.grup : '';
  tezgahKatalogCiz();
  katalogAc($('#tezgahKatalog'));
}
function tezgahKatalogCiz() {
  const s = tezgahSecimi(P), renk = String(P.renk.tezgah || '').toLowerCase(), desen = P.desen?.tezgah || 'duz';
  $('#tzMarka').innerHTML = [['temel', 'Temel renkler'], ...Object.entries(TEZGAH_MARKALARI)].map(([k, ad]) => `<button type="button" data-tz-marka="${k}" class="${k === tzMarka ? 'aktif' : ''}">${ad}${k === 'temel' ? '' : ` (${tezgahListesi(k).length})`}</button>`).join('');
  const gruplar = TEZGAH_GRUPLARI[tzMarka] || [];
  if (tzGrup && !gruplar.some(g => g[0] === tzGrup)) tzGrup = '';
  $('#tzGrup').innerHTML = gruplar.length ? [['', 'Hepsi'], ...gruplar].map(([k, ad]) => `<button type="button" data-tz-grup="${k}" class="${k === tzGrup ? 'aktif' : ''}">${ad}</button>`).join('') : '';
  $('#tzListe').innerHTML = tzMarka === 'temel'
    ? TEZGAH_TEMEL.map(t => `<button type="button" class="kkKart${!s && t[1] === renk && t[2] === desen ? ' secili' : ''}" data-tz-temel="${t[1]}|${t[2]}"><i class="tzRenk" style="background:${t[1]}"></i><b>${t[0]}</b></button>`).join('')
    : tezgahListesi(tzMarka, tzGrup).map(t => `<button type="button" class="kkKart${s?.id === t.id ? ' secili' : ''}" data-tz="${t.id}" title="${t.ad}">${t.kartResmi ? `<img ${resimAlani(t.kartResmi)} alt="" loading="lazy">` : `<i class="tzRenk" style="background:${t.renk}"></i>`}<b>${t.ad}</b></button>`).join('');
  desenleriDoldur($('#tzListe'));
  const cip = (alan, liste, deger) => `<div class="kkCip">${liste.map(([k, ad]) => `<button type="button" data-tz-ayar="${alan}:${k}" class="${k === deger ? 'aktif' : ''}">${ad}</button>`).join('')}</div>`;
  $('#tzSecim').innerHTML = s ? `<div class="tzSecili">${s.resim ? `<img src="${s.resim}" alt="">` : ''}<div><b>${TEZGAH_MARKALARI[s.marka]} · ${s.ad}</b><span>${(TEZGAH_GRUPLARI[s.marka].find(g => g[0] === s.grup) || ['', ''])[1]}${s.kod ? ` · ürün kodu ${s.kod}` : ''}${s.not ? ' · ' + s.not : ''}</span></div></div>
    <h3>Yüzey</h3>${cip('yuzey', Object.keys(s.yuzeyler).map(y => [y, TEZGAH_YUZEYLERI[y] || y]), s.yuzey)}<h3>Kalınlık</h3>${cip('kalinlik', Object.keys(s.yuzeyler[s.yuzey]).map(k => [k, k + ' mm']), s.kalinlik)}
    <p class="ipucu kisa">Plakanın resmi 3B çizimde ve fotoğrafta tezgahın dokusu olur. Kalınlık yalnızca teklife ve ürün koduna yansır; çizimdeki tezgah kalınlığı “Atölye standartları”ndan gelir.</p>`
    : '<p class="ipucu kisa">Temel renklerden birini seçin ya da bir kataloğa geçip plaka seçin. Renk ve deseni “Görünüm” sekmesinden elle de ayarlayabilirsiniz.</p>';
}
function tezgahKatalogTik(e) {
  const m = e.target.closest('[data-tz-marka]'), g = e.target.closest('[data-tz-grup]'), t = e.target.closest('[data-tz-temel]'), k = e.target.closest('[data-tz]'), a = e.target.closest('[data-tz-ayar]');
  if (m) { tzMarka = m.dataset.tzMarka; tzGrup = ''; tezgahKatalogCiz(); return; }
  if (g) { tzGrup = g.dataset.tzGrup; tezgahKatalogCiz(); return; }
  if (!t && !k && !a) return;
  if (k) tezgahPlakaKoy(k.dataset.tz);
  else degistir(() => {
    if (t) { const [renk, desen] = t.dataset.tzTemel.split('|'); P.renk.tezgah = renk; P.desen = { ...(P.desen || {}), tezgah: desen }; delete P.ayar.tezgahSec; }
    else { const [alan, deger] = a.dataset.tzAyar.split(':'); P.ayar.tezgahSec = { ...(P.ayar.tezgahSec || {}), [alan]: deger }; }
    $('#oda').dataset.yenile = '1';
  });
  tezgahKatalogCiz();
}

// ---- Aksesuar kataloğu: projeye aksesuar ekler. hedef 'modul' ise ürün seçili dolaba takılır: dolabın iç donanımı olur,
// "kapaklar açık" gösterimde açılışı görünür ----
let akHedef = 'proje', akGrup = '', akYazi = '';
function aksKatalogAc(hedef) {
  $('#akSeciliBaslik').textContent = hedef === 'bolme' || hedef === 'tahta' ? 'Bu dolaba takılı ürünler' : 'Projedeki aksesuarlar';
  if (hedef === 'bolme' || hedef === 'tahta') { if (aksBolmeAc(hedef === 'tahta')) { aksKatalogCiz(); katalogAc($('#aksKatalog')); } return; }
  akHedef = hedef === 'modul' && seciliModul() ? 'modul' : 'proje';
  akGrup = ''; akYazi = ''; $('#akAra').value = '';
  const m = akHedef === 'modul' ? seciliModul() : null;
  $('#akBaslik').textContent = m ? `Seçili dolap: ${TANIM[m.tip].ad}. Yalnızca bu dolaba takılabilen ürünler listelenir. Eklediğiniz ürün dolabın iç donanımı olur; “kapaklar açık” gösterimde açılışı görünür, teklifte kodu ve fiyatıyla yer alır.`
    : 'Eklediğiniz ürünler teklif dosyasında adet ve fiyatla yer alır. Fiyatlar katalogdaki liste fiyatıdır: güncelliğini denetleyin, gerekirse teklif ayarlarında değiştirin.';
  aksKatalogCiz();
  katalogAc($('#aksKatalog'));
}
function aksKatalogCiz() {
  $('#akUst').innerHTML = '';
  if (akHedef === 'bolme') {
    const m = akDolap();
    if (!m) { $('#aksKatalog').close(); return; }
    projeAyarla(P.ayar);
    const { ust, h } = akBolmeListesi(m);
    $('#akGrup').hidden = $('#akAra').hidden = false;
    $('#akGrup').innerHTML = ['', ...AK_GRUP].map(g => `<button type="button" data-ak-grup="${g}" class="${g === akGrup ? 'aktif' : ''}">${g || 'Tümü'}</button>`).join('');
    $('#akUst').innerHTML = ust; $('#akListe').innerHTML = h; $('#akSecili').innerHTML = akTakililar(m);
    return;
  }
  if (akHedef === 'proje' && P.moduller.some(m => AGACLI.has(m.tip))) $('#akUst').innerHTML = `<p class="ipucu kisa">Gardırop, vestiyer ve banyo ürünleri dolabın bölmesine takılır: dolabı seçip “Aksesuar yerleştir” deyin.</p>${P.moduller.some(m => AGACLI.has(m.tip) && ozelYerlesim(m).hucreler.some(o => donKarsiligi(o.don).length)) ? '<button type="button" class="mini" data-ak-cevir>Bu odadaki dolapların genel iç donanımını katalog ürününe çevir</button>' : ''}`;
  const m = akHedef === 'modul' ? seciliModul() : null, uygun = m ? Object.keys(donanimSecenekleri(m.tip) || {}) : null;
  const gruplar = uygun ? [] : ['', ...AKSESUAR_GRUPLARI, 'Genel'];
  $('#akGrup').hidden = !gruplar.length;
  $('#akGrup').innerHTML = gruplar.map(g => `<button type="button" data-ak-grup="${g}" class="${g === akGrup ? 'aktif' : ''}">${g || 'Tümü'}</button>`).join('');
  $('#akAra').hidden = akGrup === 'Genel';
  let h;
  if (akGrup === 'Genel') h = AKSESUAR_GENEL.map(a => `<div class="akSatir"><div><b>${a[1]}</b><span>Kodsuz; fiyatını teklif ayarlarında girersiniz</span></div><em></em><button type="button" class="mini" data-ak-ekle="${a[0]}|0">Ekle</button></div>`).join('');
  else h = aksesuarAra(akGrup, akYazi).filter(a => !uygun || uygun.includes(a[4])).map(a => {
    const f = a[5].map(k => k[4]).filter(Boolean), en = Math.min(...f), cok = Math.max(...f);
    const resim = aksesuarResmi(a[0]);
    return `<details class="akUrun${resim ? ' resimli' : ''}"><summary>${resim ? `<img src="${resim}" alt="" loading="lazy">` : ''}<b>${a[2]}</b><span>${a[1]} · ${a[5].length} ölçü · ${a[3].join(', ')}${f.length ? ` · ${tl(en)}${cok > en ? ' – ' + tl(cok) : ''}` : ''}</span></summary>${resim ? `<img class="akBuyuk" src="${resim}" alt="${a[2]}" loading="lazy">` : ''}` + a[5].map((k, i) =>
      `<div class="akSatir"><div><b>${k[0]}</b>${k[1] ? ' · ' + k[1] : ''}<span>${k[2] ? k[2] + ' mm' : ''}${k[3] ? ` · ${k[3] / 10} cm modül` : ''}</span></div><em>${k[4] ? tl(k[4]) : '—'}</em><button type="button" class="mini" data-ak-ekle="${a[0]}|${i}">Ekle</button></div>`).join('') + '</details>';
  }).join('') || '<p class="ipucu">Uygun ürün bulunamadı.</p>';
  $('#akListe').innerHTML = h;
  const secili = aksesuarListesi(P);
  $('#akSecili').innerHTML = secili.length ? secili.map((x, i) => `<div class="akSatir${aksesuarResmi(x.g) ? ' resimli' : ''}">${aksesuarResmi(x.g) ? `<img src="${aksesuarResmi(x.g)}" alt="" loading="lazy">` : ''}<div><b>${kacis(x.ad)}</b><span>${kacis([x.kod, x.renk, x.modul && P.moduller.some(o => o.id === x.modul) ? 'dolaba takılı' : ''].filter(Boolean).join(' · '))}</span></div><em>${x.adet} adet${x.fiyat ? ' × ' + tl(x.fiyat) : ''}</em>${(aksesuarGrubu(x.g)?.[3] || []).filter(r => AKSESUAR_RENK[r]).length > 1 ? `<button type="button" class="mini akRenk" data-ak-renk="${i}" title="Rengi değiştir: çizimde ve teklifte bu renkle görünür"><i style="background:${AKSESUAR_RENK[x.renk] || '#888'}"></i>${kacis(x.renk || 'Renk')}</button>` : ''}<button type="button" class="mini" data-ak-sil="${i}" title="Projeden çıkar">×</button></div>`).join('')
    : '<p class="ipucu">Henüz aksesuar eklenmedi.</p>';
}
function aksKatalogTik(e) {
  if (akHedef === 'bolme') { akBolmeTik(e); return; }
  if (e.target.closest('[data-ak-cevir]')) { donCevirme(() => P.moduller, fn => degistir(fn)); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); aksKatalogCiz(); if (kagit === 'teklif') kagitYenidenKur(); return; }
  const g = e.target.closest('[data-ak-grup]'), ek = e.target.closest('[data-ak-ekle]'), sil = e.target.closest('[data-ak-sil]'), rn = e.target.closest('[data-ak-renk]');
  if (g) { akGrup = g.dataset.akGrup; aksKatalogCiz(); return; }
  if (rn) { // ürünün katalogdaki renkleri arasında sırayla dolaşır
    degistir(() => { const l = aksesuarListesi(P), x = l[Number(rn.dataset.akRenk)], renkler = (aksesuarGrubu(x?.g)?.[3] || []).filter(r => AKSESUAR_RENK[r]); if (x && renkler.length) { x.renk = renkler[(renkler.indexOf(x.renk) + 1) % renkler.length]; P.aksesuar = l; } });
    aksKatalogCiz(); if (kagit === 'teklif') kagitYenidenKur(); return;
  }
  if (sil) { aksesuarSil(Number(sil.dataset.akSil)); aksKatalogCiz(); return; }
  if (!ek) return;
  const [kimlik, sira] = ek.dataset.akEkle.split('|'), kayit = aksesuarKaydi(kimlik, Number(sira));
  if (!kayit) return;
  const m = akHedef === 'modul' ? seciliModul() : null;
  degistir(() => {
    const liste = aksesuarListesi(P);
    if (m && kayit.hareket && donanimSecenekleri(m.tip)?.[kayit.hareket]) { // dolabın önceki katalog donanımı çıkar, yenisi takılır
      m.donanim = kayit.hareket;
      P.aksesuar = [...liste.filter(x => x.modul !== m.id), { ...kayit, modul: m.id }];
      $('#ozellik').dataset.id = '';
    } else {
      const ayni = liste.find(x => x.g === kayit.g && x.kod === kayit.kod && !x.modul);
      if (ayni) ayni.adet++; else liste.push(kayit);
      P.aksesuar = liste;
    }
  });
  aksKatalogCiz();
  if (kagit === 'teklif') kagitYenidenKur();
}

// ---- Dolap içi aksesuarlar: seçili dolabın (ya da tasarım tahtasındaki modülün) bölmesine katalog ürünü takma ----
let akYol = '', akTahta = false, akModul = '', akHepsi = false;
const AK_GRUP = AKSESUAR_GRUPLARI.slice(AKSESUAR_GRUPLARI.indexOf('Askı ve pantolonluk'));
const akDolap = () => akTahta ? tahta?.m : P.moduller.find(m => m.id === akModul);
const bolmeNo = yol => yol.split('.').map(v => Number(v) + 1).join(' › ');
const akBolmeler = m => ozelYerlesim(m).hucreler.filter(o => o.ortulu || (o.tur !== 'cekmece' && o.tur !== 'devrik'));
function aksBolmeAc(icTahta) {
  akTahta = !!icTahta && !!tahta;
  const m = akTahta ? tahta.m : seciliModul();
  if (!m || !AGACLI.has(m.tip)) return false;
  if (!akTahta && akModul !== m.id) akYol = '';
  akModul = akTahta ? '' : m.id; akHedef = 'bolme'; akYazi = ''; $('#akAra').value = '';
  if (!AK_GRUP.includes(akGrup)) akGrup = m.tip.startsWith('ban_') ? 'Banyo ve çamaşır' : '';
  const l = akBolmeler(m);
  if (akTahta) akYol = tahta.secili;
  if (!l.some(o => o.yol === akYol)) akYol = [...l].sort((a, b) => (b.ic.x1 - b.ic.x0) * (b.ic.y1 - b.ic.y0) * (b.don ? 0.1 : 1) - (a.ic.x1 - a.ic.x0) * (a.ic.y1 - a.ic.y0) * (a.don ? 0.1 : 1))[0]?.yol ?? '';
  $('#akBaslik').textContent = `${TANIM[m.tip].ad}: aşağıdaki çizimde bölmeyi seçin, uyan üründe “Tak” deyin. Ölçüsü bölmeye göre kendiliğinden seçilir; ürün kodu ve fiyatıyla teklife girer. Fiyatlar liste fiyatıdır (KDV hariç).`;
  return true;
}
// Dolapta değişiklik: tahtadaki modülde tahtanın, çizimdekinde projenin geri alma geçmişine yazılır
function akDegistir(fn) {
  if (akTahta) tahtaDegistir(m => { fn(m); return true; });
  else { degistir(() => { const m = akDolap(); if (m) fn(m); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); }
  aksKatalogCiz();
  if (kagit === 'teklif') kagitYenidenKur();
}
function akBolmeCiz(m) { // dolabın önden küçük çizimi: bölmeler tıklanır, takılı ürün sayısı üstünde yazar
  const L = ozelYerlesim(m), olur = new Set(akBolmeler(m).map(o => o.yol)), b = Math.max(m.w, m.h) / 16;
  return `<svg viewBox="${-m.w * 0.01} ${-m.h * 0.01} ${m.w * 1.02} ${m.h * 1.02}" role="group" aria-label="Dolabın bölmeleri"><rect width="${m.w}" height="${m.h}" class="akGovde"/>${L.hucreler.map(o => {
    const { x0, x1, y0, y1 } = o.ic, n = o.aks?.length || 0, ad = `Bölme ${bolmeNo(o.yol)}: ${Math.round(x1 - x0)} × ${Math.round(y1 - y0)} mm${n ? `, ${n} ürün takılı` : ''}`;
    return `<g${olur.has(o.yol) ? ` data-ak-yol="${o.yol}" tabindex="0" role="button" aria-pressed="${o.yol === akYol}" aria-label="${ad}"` : ' class="kapali"'}><title>${olur.has(o.yol) ? ad : 'Çekmece: aksesuar takılmaz'}</title><rect x="${x0}" y="${m.h - y1}" width="${x1 - x0}" height="${y1 - y0}"/>${
      o.raf ? Array.from({ length: o.raf }, (_, i) => `<path d="M${x0} ${m.h - y0 - (y1 - y0) * (i + 1) / (o.raf + 1)}H${x1}"/>`).join('') : ''}${o.aski ? `<path d="M${x0} ${m.h - y1 + 70}H${x1}"/>` : ''}${n || o.don ? `<text x="${(x0 + x1) / 2}" y="${m.h - (y0 + y1) / 2 + b * 0.35}" font-size="${b}" text-anchor="middle">${n || '•'}</text>` : ''}</g>`; }).join('')}</svg>`;
}
function akBolmeListesi(m) {
  const o = ozelYerlesim(m).hucreler.find(h => h.yol === akYol);
  if (!o) return { ust: '', h: '<p class="ipucu">Bu dolapta aksesuar takılacak açık bölme yok.</p>' };
  const c = hucreOlcusu(m, o), genel = o.don ? IC_DONANIM[o.don] : '';
  const ust = `<div class="akBolme">${akBolmeCiz(m)}<div><b>Bölme ${bolmeNo(akYol)}</b><span>${Math.round(c.W)} × ${Math.round(c.H)} × ${Math.round(c.D)} mm (genişlik × yükseklik × iç derinlik)</span>${genel ? `<span>İçinde genel donanım var: ${genel}.</span><button type="button" class="mini" data-ak-is="cevir">Katalog ürününe çevir</button><button type="button" class="mini" data-ak-is="donsil">Genel donanımı çıkar</button>` : ''}
    <label class="onay"><input type="checkbox" data-ak-is="hepsi"${akHepsi ? ' checked' : ''}> <span>Sığmayanları da göster</span></label></div></div>`;
  if (genel) return { ust, h: '<p class="ipucu">Ürün takmak için önce bölmedeki genel donanımı çevirin ya da çıkarın.</p>' };
  const l = aksesuarAra(akGrup, akYazi).filter(a => AK_GRUP.includes(a[1])).map(a => [a, aksSec(m, o, a[0])]).filter(([, s]) => akHepsi || s.sira >= 0).sort((x, y) => (x[1].sira < 0) - (y[1].sira < 0) || !!x[1].sonuc.dar - !!y[1].sonuc.dar);
  const h = l.map(([a, s]) => {
    const resim = aksesuarResmi(a[0]), k = a[5][s.sira];
    return `<details class="akUrun${resim ? ' resimli' : ''}${k ? '' : ' uymaz'}"><summary>${resim ? `<img src="${resim}" alt="" loading="lazy">` : ''}<b>${a[2]}</b><span>${k ? `${k[0]}${k[1] ? ' · ' + k[1] : ''} · ${k[2] || aksOlcuYazisi(a[0], s.sira)} mm · ${aksHareketi(a[0])}${s.sonuc.dar ? ' · askı yerini daraltır' : ''}${s.sonuc.duser ? ' · bölmeye düşer kapak konur' : ''} · <strong>${tl(k[4])}</strong>` : s.sonuc.neden}</span>${k ? `<button type="button" class="mini ana" data-ak-tak="${a[0]}|${s.sira}">Tak</button>` : ''}</summary>${resim ? `<img class="akBuyuk" src="${resim}" alt="${a[2]}" loading="lazy">` : ''}`
      + a[5].map((q, i) => { const d = aksDene(m, o, a[0], i); return `<div class="akSatir"><div><b>${q[0]}</b>${q[1] ? ' · ' + q[1] : ''}<span>${q[2] ? q[2] + ' mm' : ''}${d.ok ? d.bosluk > 4 ? ` · yanlara toplam ${Math.round(d.bosluk)} mm takoz` : '' : ' · ' + d.neden}</span></div><em>${tl(q[4])}</em>${d.ok ? `<button type="button" class="mini" data-ak-tak="${a[0]}|${i}">Tak</button>` : ''}</div>`; }).join('') + '</details>';
  }).join('') || '<p class="ipucu">Bu bölmeye uyan ürün bulunamadı. “Sığmayanları da göster” ile nedenini görebilirsiniz.</p>';
  return { ust, h };
}
const aksOlcuYazisi = (g, i) => { const q = aksOlcu(g, i); return q ? `${q.w1} × ${q.d} × ${q.h1}` : ''; };
function akTakililar(m) {
  const l = modulAksesuarlari(m), hucreler = new Map(ozelYerlesim(m).hucreler.map(o => [o.yol, o]));
  return l.length ? l.map(({ yol, i, it }) => {
    const o = hucreler.get(yol), yer = o ? aksDiz(o.aks || [], hucreOlcusu(m, o))[i] : null, renkler = aksesuarGrubu(it.g)[3], yanli = aksSecenek(it.g).yan && !/^S(ol|ağ)$/.test(aksesuarGrubu(it.g)[5][aksSira(it)][1]), no = `${yol}|${i}`;
    return `<div class="akSatir akTakili"><img src="${aksesuarResmi(it.g)}" alt="" loading="lazy"><div><b>${aksAdi(it)}</b><span>${it.kod} · bölme ${bolmeNo(yol)} · ${tl(it.f)}</span><div class="akAyar">
      ${renkler.length > 1 ? `<button type="button" class="mini akRenk" data-ak-ta="renk|${no}" title="Rengi değiştir"><i style="background:${AKSESUAR_RENK[it.renk] || '#888'}"></i>${it.renk}</button>` : `<span>${it.renk}</span>`}
      ${yanli ? `<button type="button" class="mini" data-ak-ta="yan|${no}" title="Ürünün bağlandığı yan">${it.s === 'sag' ? 'Sağ yanda' : 'Sol yanda'}</button>` : ''}
      <label>Tabandan <input type="number" inputmode="numeric" min="0" step="10" data-ak-y="${no}" value="${it.y ?? ''}" placeholder="${yer ? Math.round(yer.y) : ''}" aria-label="Bölmenin tabanından yükseklik (mm)" title="Boş bırakılırsa yeri kendiliğinden seçilir"> mm</label></div>${yer?.sorun ? `<span class="sorun">${yer.sorun}</span>` : ''}</div>
      <button type="button" class="mini" data-ak-ta="sil|${no}" title="Dolaptan çıkar" aria-label="Dolaptan çıkar">×</button></div>`; }).join('')
      + `<div class="akSatir"><div><b>Toplam ${l.length} ürün</b></div><em>${tl(l.reduce((t, x) => t + x.it.f, 0))}</em></div>`
    : '<p class="ipucu">Bu dolaba henüz aksesuar takılmadı.</p>';
}
function akTakiliIs(is, yol, i, deger) {
  akDegistir(m => {
    const d = bolmeDugumu(m, yol), l = aksListesi(d), it = l[i];
    if (!it) return;
    if (is === 'sil') l.splice(i, 1);
    else if (is === 'renk') { const r = aksesuarGrubu(it.g)[3]; it.renk = r[(r.indexOf(it.renk) + 1) % r.length]; }
    else if (is === 'yan') { if (it.s === 'sag') delete it.s; else it.s = 'sag'; }
    else if (is === 'y') { if (deger === '') delete it.y; else it.y = Math.max(0, Math.round(Number(deger)) || 0); }
    if (l.length) d.aks = l; else delete d.aks;
  });
}
function akBolmeTik(e) {
  const yol = e.target.closest('[data-ak-yol]'), tak = e.target.closest('[data-ak-tak]'), ta = e.target.closest('[data-ak-ta]'), is = e.target.closest('button[data-ak-is]')?.dataset.akIs, g = e.target.closest('[data-ak-grup]');
  if (g) { akGrup = g.dataset.akGrup; aksKatalogCiz(); }
  else if (yol) { akYol = yol.dataset.akYol; aksKatalogCiz(); }
  else if (ta) { const [k, y, i] = ta.dataset.akTa.split('|'); akTakiliIs(k, y, Number(i)); }
  else if (tak) {
    e.preventDefault(); // özet satırının içindeki düğme ayrıntıyı açmasın
    const [kimlik, sira] = tak.dataset.akTak.split('|');
    let oldu = false;
    akDegistir(m => { oldu = aksTak(m, akYol, kimlik, Number(sira), akRenk(m, kimlik)); });
    bildir(oldu ? `${aksesuarGrubu(kimlik)[2]} takıldı.` : 'Ürün bu bölmeye takılamadı.', 2500);
  } else if (is === 'donsil') akDegistir(m => { const d = bolmeDugumu(m, akYol); delete d.don; delete d.donAdet; });
  else if (is === 'cevir') donCevirme(() => [akDolap()], akDegistir);
}
// Yeni ürün, dolaptaki öteki ürünlerin rengiyle gelir (o renk üründe varsa)
const akRenk = (m, kimlik) => modulAksesuarlari(m).map(x => x.it.renk).find(r => aksesuarGrubu(kimlik)[3].includes(r)) || '';
// Genel iç donanımı katalog ürününe çevirir. moduller: () => liste; yaz: değişikliği geçmişe yazan işlev
function donCevirme(moduller, yaz) {
  let n = 0, kalan = 0;
  yaz(() => { for (const m of moduller()) { const s = donCevir(m); n += s.cevrilen; kalan += s.kalan; } });
  bildir(n ? `${n} bölmedeki iç donanım katalog ürününe çevrildi${kalan ? `; ${kalan} bölmeye uyan ürün yok, olduğu gibi kaldı` : ''}.` : kalan ? 'Bölmelerin ölçüsüne uyan ürün bulunamadı; iç donanım olduğu gibi kaldı.' : 'Çevrilecek iç donanım yok.', 6000);
}
// Özellikler panelindeki bölüm
function icAksesuarBlok(m) {
  const l = modulAksesuarlari(m), cevrilir = ozelYerlesim(m).hucreler.some(o => donKarsiligi(o.don).length);
  return `<div class="blok"><h3>İç aksesuarlar</h3>${l.length ? `<ul class="akOzet">${l.map(({ it }) => `<li>${aksAdi(it)} <small>${it.kod}</small><em>${tl(it.f)}</em></li>`).join('')}</ul>` : '<p class="ipucu kisa">Askı asansörü, pantolonluk, ayakkabılık, çamaşır sepeti gibi katalog ürünleri dolabın bölmelerine takılır; kodu ve fiyatıyla teklife girer.</p>'}
    <button type="button" class="tam ana" data-aks-ac="bolme">Aksesuar yerleştir…</button>
    ${l.length ? '<button type="button" class="tam" data-is="aksOynat" title="Kapaklar gizlenir, aksesuarlar sırayla açılıp kapanır">▶ Aksesuarları hareketli göster</button>' : ''}
    ${aksDonat(structuredClone(m)) ? '<button type="button" class="tam" data-is="aksDonat" title="Boş bölmelere yerine ve ölçüsüne uyan ürünleri takar; dolu bölmelere dokunmaz">Önerilen aksesuarları tak</button>' : ''}
    ${cevrilir ? '<button type="button" class="tam" data-is="donCevir" title="Pantolonluk, tel sepet, ayakkabılık gibi genel donanım, ölçüsü uyan katalog ürünüyle değişir">Genel iç donanımı katalog ürününe çevir</button>' : ''}</div>`;
}

// Aksesuar gösterimi: kapaklar gizlenir, çekilen, inen ve dönen donanım sırayla açılıp kapanır. Kapatınca görünüm eski haline döner.
let aksOynatOnce = null;
function aksOynatAyarla(on) {
  on = !!on;
  if (on === !!gorunum.aksOynat) return;
  const esitle = (sec, deger) => { $(sec).checked = !!deger; };
  if (on) {
    if (gorunum.foto) $('#modSec [data-mod=gercek]').click();
    aksOynatOnce = { kapakGizle: !!gorunum.kapakGizle, kapakAcik: !!gorunum.kapakAcik };
    gorunum.kapakGizle = true; gorunum.kapakAcik = false;
  } else Object.assign(gorunum, aksOynatOnce);
  if (on) gorunum.aksOynat = true; else delete gorunum.aksOynat;
  esitle('#kapakGizle', gorunum.kapakGizle); esitle('#kapakAcik', gorunum.kapakAcik); esitle('#aksOynat', on);
  sahne.aksesuarOynat(on);
  guncelle();
  if (on && !sahne.hareketSayisi()) { aksOynatAyarla(false); bildir('Çizimde hareketli aksesuar ya da çekmece yok. Dolabı seçip “Aksesuar yerleştir” ile ekleyebilirsiniz.', 6000); }
  if (vitrinde()) vitrinCiz();
}

// ---- Sesle komut (seslikomut.js): tarayıcı dinler, uygulama anladığını yapar; aynı kutuya yazarak da verilir ----
const SES_IZIN = 'kurgu.ses.v1', SesTanima = window.SpeechRecognition || window.webkitSpeechRecognition;
let sesT = null, sesAcik = false, sesBos = 0, sesYer = 'komut'; // sesYer: komut (sesle komut kutusu) | yo (yerinde ölçü)
const sesDurum = (yazi, tur = '') => { const d = $(sesYer === 'yo' ? '#yoSesDurum' : '#sesDurum'); d.textContent = yazi; d.className = tur; };
function sesBul(k) { // numarası ya da adı söylenen dolabı seçer; olmuyorsa nedenini döndürür
  if (k.no) { const m = modulNumaralari(P).sirali[k.no - 1]; if (!m) return `No ${k.no} yok.`; secili = m.id; secililer = new Set([m.id]); return ''; }
  if (k.tip) {
    const l = P.moduller.filter(m => m.tip === k.tip); if (!l.length) return `Çizimde ${TANIM[k.tip].ad} yok.`;
    if (l.length > 1 && !l.some(m => m.id === secili)) { const no = modulNumaralari(P).no, s = l.map(m => no[m.id]).filter(Boolean); return `Birden çok ${TANIM[k.tip].ad} var${s.length ? ` (No ${s.join(', ')})` : ''}. Numarasını söyleyin.`; }
    if (l.length === 1) { secili = l[0].id; secililer = new Set([secili]); } return '';
  }
  return secili ? '' : 'Önce bir dolap seçin ya da numarasını söyleyin.';
}
// Dönen: hata yazısı ya da ''
function sesYap(k, komutlar) {
  if (k.is === 'yok') return k.yazi;
  if (['sil', 'olcu', 'kaydir', 'cogalt', 'sec', 'cevir'].includes(k.is)) {
    if (k.is === 'cevir' && k.tip === 'masa' && !P.moduller.some(m => m.tip === 'masa')) k.tip = P.moduller.find(m => m.id === secili && /masa|makyaj|yonetici|toplanti|gen_lkose/.test(m.tip))?.tip || P.moduller.find(m => /masa|yonetici|toplanti|gen_lkose/.test(m.tip))?.tip || k.tip; // "masayı çevir": çizimdeki imalat masası
    const h = sesBul(k); if (h) return h;
    const m = seciliModul(); if (k.is !== 'sec' && k.is !== 'cogalt' && m?.kilit) return 'Bu dolabın yeri kilitli.';
    if (k.is === 'sec') guncelle();
    else if (k.is === 'sil') modulSil();
    else if (k.is === 'cogalt') modulCogalt();
    else if (k.is === 'cevir') return cevir(k.adim) ? '' : 'Bu öğe olduğu yerde çevrilemedi.';
    else if (k.is === 'kaydir') { const y = k.yon * k.mm * (m.duvar === 'sol' || m.duvar === 'on' ? -1 : 1); kaydir(y, 0); } // sola/sağa: duvara içeriden bakana göre
    else { if (k.mm < 50 || k.mm > 6000) return 'Ölçü 5 cm ile 6 metre arasında olmalı.'; degistir(() => { m[k.alan] = k.mm; if (k.alan === 'w') surguUyarla(m); }); $('#ozellik').dataset.id = ''; guncelle(); }
    return '';
  }
  if (k.is === 'ekle') {
    if (k.w && (k.w < 50 || k.w > 6000)) return 'Ölçü 5 cm ile 6 metre arasında olmalı.';
    if (k.duvar) { hedefDuvar = k.duvar; duvarCiz(uyarilar(P)); }
    const a = alanlar(yeniModul(k.tip)), ek = { ...(k.w ? { w: k.w } : {}), ...(k.cekmece && a.cekmece ? { cekmece: Math.min(6, Math.max(1, k.cekmece)) } : {}), ...(k.kapak && a.kapak ? { kapak: Math.min(2, Math.max(1, k.kapak)) } : {}) };
    modulEkle(k.tip, ek); return '';
  }
  if (k.is === 'geri' || k.is === 'ileri') { const l = k.is === 'geri' ? gecmis : ileri; if (!l.length) return k.is === 'geri' ? 'Geri alınacak bir işlem yok.' : 'Yinelenecek bir işlem yok.'; k.is === 'geri' ? geriAl() : yinele(); return ''; }
  if (k.is === 'bakis') { document.querySelector(`[data-kam="${k.bakis}"]`)?.click(); return ''; }
  if (k.is === 'kapak' || k.is === 'gorunum') { const d = $('#' + (k.id || 'kapakAcik')); if (d.checked !== k.acik) d.click(); return ''; }
  if (k.is === 'ac') { komutlar[k.sira].calistir(); return ''; }
  return '';
}
function sesIsle(metinler) {
  if (vitrinde()) return;
  const komutlar = paletKomutlari().filter(k => !['Modül', 'Yer'].includes(k.tur)), b = { modul: Object.fromEntries(Object.entries(TANIM).map(([t, v]) => [t, v.ad])), duvar: DUVARLAR, komutlar };
  const tum = metinler.find(m => cumleCoz(m));
  if (tum) { // bütün mutfak: çizim boşsa hemen kurulur, doluysa sihirbaz cümle yazılı açılır
    $('#sesSoz').textContent = `“${tum}”`;
    if (P.moduller.some(m => !['yapi', 'tesisat'].includes(TANIM[m.tip].sinif))) { sesDur(); sihirbazAc(false); $('#cumleYaz').value = tum; sesDurum('Çizimde dolap var. “Cümleden kur” düğmesi yeni bir çizim başlatır.', 'tamam'); $('#cumleKur').focus(); }
    else { const h = cumleUygula(tum, { koru: true, ayni: true }); sesDurum(h || 'Mutfak kuruldu. Yanlışsa “geri al” deyin.', h ? 'hata' : 'tamam'); }
    return;
  }
  let k = null, soz = metinler[0] || ''; for (const m of metinler) { k = komutCoz(m, b); if (k) { soz = m; break; } }
  $('#sesSoz').textContent = soz ? `“${soz}”` : '';
  if (!k) { sesDurum('Anlayamadım. Örneğin “arka duvara altmışlık çekmeceli koy” deyin.', 'hata'); return; }
  const h = sesYap(k, komutlar); sesDurum(h || k.yazi + (['ekle', 'sil', 'olcu', 'kaydir', 'cogalt', 'cevir'].includes(k.is) ? '. Yanlışsa “geri al” deyin.' : '.'), h ? 'hata' : 'tamam');
}
function sesCiz() {
  const d = $('#sesDinle'); d.hidden = !SesTanima; d.setAttribute('aria-pressed', String(sesAcik)); d.textContent = sesAcik ? 'Dinlemeyi durdur' : 'Dinle';
  $('#sesPano').classList.toggle('dinliyor', sesAcik);
  const y = $('#yoSesDinle'); y.hidden = !SesTanima; y.setAttribute('aria-pressed', String(sesAcik)); y.textContent = sesAcik ? 'Dinlemeyi durdur' : 'Dinle'; $('#yoSesKutu').classList.toggle('dinliyor', sesAcik);
}
function sesDur() { sesAcik = false; try { sesT?.abort(); } catch { /* zaten durmuş */ } sesT = null; sesCiz(); }
function sesBasla() {
  let izin = ''; try { izin = localStorage.getItem(SES_IZIN); } catch { /* depolama kapalı olabilir */ }
  const onay = $(sesYer === 'yo' ? '#yoSesIzin' : '#sesOnay'); if (!izin) { onay.hidden = false; return; }
  onay.hidden = true; sesAcik = true; sesBos = 0; sesDinle(); sesCiz();
}
function sesDinle() {
  const t = sesT = new SesTanima(); t.lang = 'tr-TR'; t.maxAlternatives = 4; t.interimResults = false; let hata = '', geldi = false;
  t.onresult = e => { geldi = true; sesBos = 0; const r = e.results[e.results.length - 1]; (sesYer === 'yo' ? yoSesIsle : sesIsle)(Array.from(r, a => a.transcript)); };
  t.onerror = e => { hata = e.error; };
  t.onend = () => {
    if (sesT !== t || !sesAcik) return;
    const son = { 'not-allowed': 'Mikrofon izni verilmedi. Adres çubuğundaki kilit simgesinden izin verin.', 'service-not-allowed': 'Bu tarayıcı ses tanımaya izin vermiyor. Aynı sözleri aşağıya yazabilirsiniz.', network: 'Ses tanıma için internet gerekir. Aynı sözleri aşağıya yazabilirsiniz.', 'audio-capture': 'Mikrofon bulunamadı.', 'language-not-supported': 'Bu tarayıcı Türkçe ses tanımıyor.' }[hata];
    if (son) { sesDurum(son, 'hata'); sesDur(); return; }
    if (!geldi && ++sesBos >= 4) { sesDurum('Ses gelmediği için dinleme durdu.'); sesDur(); return; }
    setTimeout(() => { if (sesAcik && sesT === t) sesDinle(); }, 250);
  };
  try { t.start(); } catch { sesDurum('Dinleme başlatılamadı.', 'hata'); sesDur(); }
}
function sesAc() {
  if (vitrinde()) return;
  sesYer = 'komut'; $('#sesPano').hidden = false; $('#sesSoz').textContent = '';
  sesDurum(SesTanima ? '“Arka duvara altmışlık çekmeceli koy” · “3 numarayı 80 santim yap” · “üstten göster” · “geri al”' : 'Bu tarayıcı ses tanımayı desteklemiyor. Komutu yazabilirsiniz; ses için Chrome, Edge ya da Safari kullanın.');
  sesCiz(); if (SesTanima) sesBasla(); else $('#sesYaz').focus();
}
function sesKabul() { try { localStorage.setItem(SES_IZIN, '1'); } catch { /* depolama kapalı olabilir */ } sesBasla(); if (!sesAcik) { $('#sesOnay').hidden = $('#yoSesIzin').hidden = true; sesAcik = true; sesBos = 0; sesDinle(); sesCiz(); } }
function sesKapat() { sesDur(); $('#sesPano').hidden = true; $('#sesOnay').hidden = true; }
function sesBagla() {
  $('#sesAc').onclick = sesAc; $('#sesPaletAc').onclick = () => { $('#palet').close(); sesAc(); }; $('#sesKapat').onclick = sesKapat;
  $('#sesDinle').onclick = () => { if (sesAcik) sesDur(); else sesBasla(); };
  $('#sesKabul').onclick = sesKabul; yoSesBagla();
  $('#sesForm').onsubmit = e => { e.preventDefault(); const v = $('#sesYaz').value.trim(); if (v) { sesIsle([v]); $('#sesYaz').value = ''; } };
  document.addEventListener('visibilitychange', () => { if (document.hidden && sesAcik) sesDur(); });
}

// ---- Komut paleti (Ctrl + K): her düğme, görünüm, oda ve modül adıyla aranıp çalıştırılır ----
const sadeYazi = s => String(s).toLocaleLowerCase('tr').replace(/[çğıöşü]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' }[c]));
let paletSonuc = [], paletSecili = 0;
function paletKomutlari() {
  const dugme = (id, ad, ek = '') => ({ tur: 'Komut', ad, ek, calistir: () => $('#' + id).click() });
  const tikla = (sec, tur, ad, ek = '') => ({ tur, ad, ek, calistir: () => document.querySelector(sec)?.click() });
  const duvarAdi = DUVARLAR[hedefDuvar].replace(' (serbest)', '');
  return [
    dugme('yeni', 'Yeni mutfak, gardırop ya da oda', 'sihirbaz'),
    ...Object.keys(DUZENLER).map(t => ({ tur: 'Komut', ad: `Yeni ${YERLESIMLER[t].toLocaleLowerCase('tr')}`, ek: 'sihirbaz', calistir: () => sihirbazAc(false, t) })), dugme('projelerAc', 'Projeler', 'kayıtlı projeleri aç'), { tur: 'Komut', ad: 'İş takibi', ek: 'açık projenin durumu, tarihleri ve ödemeleri', calistir: () => isAc(P.id) }, { tur: 'Komut', ad: 'İş takvimi', ek: 'ölçü, montaj, teslim günleri ve ödemeler ay ay', calistir: takvimAc }, { tur: 'Komut', ad: 'Bugün', ek: 'günlük pano bugünkü işler gecikenler aranacaklar', calistir: () => kagitAc('bugun') }, { tur: 'Komut', ad: 'Sipariş sözleşmesi', ek: 'ödeme planı taksit kapora imza', calistir: () => { tnDolu = false; kagitAc('sozlesme'); } }, { tur: 'Komut', ad: 'Müşterinin odasında göster', ek: 'fotoğraf gerçek mutfak üstüne yerleştir artırılmış', calistir: odasindaAc }, { tur: 'Komut', ad: 'Merdiven altı ve çatı eğimi dolabı', ek: 'eğik eğimli üstü kesik çatı katı merdiven', calistir: merdivenAc }, { tur: 'Komut', ad: 'Planın üstünden çiz', ek: 'mimar mimari plan kroki resim fotoğraf ölçek altlık', calistir: () => $('#planUstuAc').click() }, { tur: 'Komut', ad: 'Tesisat planı', ek: 'elektrikçi tesisatçı priz su gider doğalgaz ölçü', calistir: () => kagitAc('tesisat') }, { tur: 'Komut', ad: 'İşçilik takibi', ek: 'usta saat ücret çalışma', calistir: () => kagitAc('iscilik') }, { tur: 'Komut', ad: 'Teklif seçenekleri', ek: 'karşılaştır alternatif ekonomik lüks fiyat', calistir: () => kagitAc('secenek') }, { tur: 'Komut', ad: 'Teslim ve garanti belgesi', ek: 'tutanak imza garanti teslim', calistir: () => kagitAc('tutanak') }, { tur: 'Komut', ad: 'Müşteri rehberi', ek: 'müşteriler telefon adres alacak eski müşteri yeni iş', calistir: () => kagitAc('musteri') }, { tur: 'Komut', ad: 'Fiyat listesini dosyadan al', ek: 'excel csv tedarikçi fiyat güncelle içe aktar', calistir: () => kagitAc('fiyatliste') }, { tur: 'Komut', ad: 'Yedekler', ek: 'yedek al indir geri yükle klasör', calistir: () => { kagitAc('yedek'); ydYenile(); } }, { tur: 'Komut', ad: 'Üretim takibi', ek: 'kesildi bantlandı delindi paketlendi karekod okut', calistir: () => kagitAc('uretim') }, { tur: 'Komut', ad: 'Montaj günü kartı', ek: 'montaj ekibi, kontrol listesi, fotoğraf, teslim', calistir: () => kagitAc('montajkart') }, dugme('kapiListeAc', 'Kapı listesi', 'iç kapı, kasa, pervaz, kanat ölçüsü, kilit'), dugme('ustaLinkAc', 'Montajcıya link', 'usta, ekip, adres, whatsapp, telefon'), { tur: 'Komut', ad: 'Aylık gelir raporu', ek: 'tahsilat, alacak, teslim edilen işler, malzeme maliyeti', calistir: () => gelirAc() }, { tur: 'Komut', ad: 'Müşteriye 3B bağlantı', ek: 'müşteri telefonda çevirip renk seçer', calistir: () => baglantiAc() }, { tur: 'Komut', ad: 'Yerinde ölçü', ek: 'müşteri evinde duvar duvar ölç, pencere, kapı, tesisat', calistir: yerindeAc }, dugme('kesimAc', 'Kesim listesi', 'parça ölçüleri, levha, kenar bandı'), dugme('planAc', 'Kesim planı', 'levhaya yerleşim, levha sayısı, fire'), dugme('etiketAc', 'Parça etiketleri', '70 × 70 mm, her parçaya bir etiket'),
    dugme('maliyetAc', 'Hırdavat ve maliyet', 'hırdavat, fiyat, kâr, KDV'), dugme('siparisAc', 'Tedarikçi siparişi', 'levha, bant, hırdavat siparişi, whatsapp'), dugme('kapakSipAc', 'Kapak siparişi', 'lake, membran, akrilik kapak atölyesi, ölçü listesi'), dugme('bagMalzemeAc', 'Bağlantı malzemesi', 'vida, kavela, sunta vidası, dübel, tutkal, raf pimi, kaç vida gider'), dugme('hesapAc', 'Usta hesap makinesi', 'hesapla, raf aralığı böl, çıta arası, köşegen, gönye, eğim, kemer, yay, levhadan kaç parça, ağırlık, kaç kilo, KDV'), dugme('serbestAc', 'Serbest parça', 'raf kes, panel kes, ölçüye kesim, parça listesi yapıştır, dolapsız kesim'), dugme('dovizAc', 'Dövizle alınan malzeme', 'dolar, euro, kur, döviz fiyatı'), dugme('baslangicAc', 'Başlangıç listesi', 'ilk kurulum, nereden başlayayım, ayarlar'), dugme('teslimGunAc', 'Teslim günü', 'ne zaman biter, kaç günde, montaj günü hesapla, termin, yetişir mi, tatil, bayram, atölye sırası'), dugme('odaOneriAc', 'Yatak ve genç odası önerisi', 'yatak odası öner, genç odası, çocuk odası, bebek odası, ranza, yüksek yatak, gardırop, çalışma masası, hazır oda, yerleşim'), dugme('yerOneriAc', 'Banyo, vestiyer ve TV önerisi', 'banyo dolabı öner, portmanto öner, tv ünitesi öner, hazır düzen'), dugme('hizliAc', 'Hızlı fiyat', 'yaklaşık fiyat, ön fiyat, telefonda fiyat, metre, müşteri soruyor, kaça olur'), dugme('formAc', 'Müşteri bilgi formu', 'müşteriye soru, anket, ölçü iste, whatsapp formu, istek, instagram'), dugme('teklifAc', 'Teklif dosyası', 'müşteri teklifi, metre fiyatı, PDF'), dugme('aksAc', 'Aksesuar kataloğu', 'kiler, çöp kovası, sepet, köşe mekanizması'), dugme('tezgahAc', 'Tezgah kataloğu', 'mermer, taş, kuvars, plaka'), dugme('montajAc', 'Montaj şablonu', 'patlatılmış görünüş, parça ve hırdavat listesi'), dugme('denemeAc', 'Atölye deneme sayfası', 'ilk kesim, kontrol listesi'), dugme('denemeKur', 'Atölye deneme projesi', 'yeni modüllerin küçük örnekleri'), dugme('islemeAc', 'İşleme föyü', 'delik, menteşe yuvası, kulp deliği, gola kertmesi'), dugme('dekorAc', 'Sahne dekoru', 'bitki, halı, tablo, tezgah üstü eşya, vitrin ışığı'), dugme('fotoAc', 'Fotoğrafik görüntü', 'ışın izleme, render, fotoğraf'), dugme('renderAc', 'Yüksek kalite görüntü', 'hızlı, yumuşak gölge'), dugme('videoAc', 'Sunum videosu', 'video, mp4, gezinti, whatsapp'),
    dugme('panoAc', 'Atölye panosu', 'hangi iş hangi aşamada, haftalık üretim, makine yükü, levha, fire'), dugme('ayirmaAc', 'Ayırma listesi', 'levhadan çıkan parça hangi dolaba, raf, araba'), dugme('receteAc', 'Donanım reçetesi', 'menteşe, ray, marka ve ürün kodu'),
    dugme('kapakAtolyeAc', 'Kapak atölyesi', 'kendi kapak modelin, kemerli, camlı, kayıtlı, göbekli'), dugme('kapakListeAc', 'Ölçüden kapak', 'kapak listesi, ölçü yapıştır, yalnız kapak kesimi, kapak yenileme, kapak değişimi'),
    dugme('ergoAc', 'Ergonomi ve depolama', 'boya göre tezgah yüksekliği, kaç litre, raf, çekmece, nereye ne konur, dolap içi yerleşim'), dugme('hazirAc', 'Kesime hazır mı', 'son kontrol, delik çakışması, kesmeden önce, üretime hazır'),
    dugme('asmaAc', 'Asma planı', 'üst dolap askı rayı, dübel yeri, duvara asma, delik, alçıpan, tuğla, montaj'), dugme('profilAc', 'Profil ve boru kesimi', 'gola, sürgü rayı, askı borusu, led profili, askı rayı, taç, boy, kaç boy, fire'), dugme('gardiropAc', 'Gardırop önerisi', 'giysi, elbise, askı, ayakkabı, kaç kişi, yatak odası, giyinme odası, dolap içi'), dugme('bantAc', 'Bantlama listesi', 'kenar bandı, pvc, rulo, metre, bant eni, kenar bantlama makinesi'),
    dugme('fotoNotAc', 'Ölçü fotoğrafları', 'fotoğrafın üstüne ölçü yaz, ok, not, keşif, yerinde ölçü'), dugme('cihazYeriAc', 'Cihaz yerleri', 'ankastre, niş ölçüsü, fırın, bulaşık makinesi, buzdolabı, havalandırma, menfez'), dugme('zeminAc', 'Zemin eğimi', 'yer kaçık, lazer, kot, ayak ayarı, baza alıştırma, terazi'), dugme('bakimAc', 'Bakım kılavuzu', 'müşteri, temizlik, kullanım, menteşe ayarı, teslim'), dugme('gonyeAc', 'Duvar gönyesi', 'eğri duvar, köşe açısı, 90 derece değil, şakul, terazi, kapama payı'), dugme('takimAc', 'Takım ve bakım', 'V bıçağı, freze, matkap, takım tablosu, bileme, takım ömrü, makine bakımı'), dugme('teknikAc', 'Teknik çizim', 'plan, görünüş, liste'), dugme('tezgahPlanAc', 'Tezgah planı', 'tezgahçı, mermer, plaka, evye yeri'), dugme('oneriAc', 'Mutfak önerisi', 'odaya göre üç hazır yerleşim, otomatik, plan öner'), dugme('fayansAc', 'Fayans ve zemin hesabı', 'seramik, karo, derz, kaç kutu, döşeme'), dugme('programAc', 'CNC programları', 'pcni, makine dosyası, denetim, simülasyon, benzetim, makineye gönder, kabul levhası, usb'), dugme('camAc', 'Cam ve ayna siparişi', 'camcı, cam raf, ayna, tezgah arası cam, temperli'), dugme('ledAc', 'LED ışık planı', 'dolap altı, raf, baza ışığı, trafo'), dugme('yenidenAc', 'Bozulan parçayı yeniden kes', 'hasarlı, eksik parça'), dugme('topluAc', 'Toplu konut', 'daireler, site, çok daire'), dugme('cevapAc', 'Müşteri cevabı', 'bağlantıdan onay, değişiklik isteği'), dugme('arAcDugme', 'Odada gerçek boy (telefon)', 'kamera, artırılmış gerçeklik'), dugme('sesAc', 'Sesle komut', 'mikrofon, konuşarak çiz'), { tur: 'Komut', ad: 'Modül tasarım tahtası', ek: 'yeni modül tasarla, bölme, teknik resim', calistir: () => { const m = seciliModul(); if (cevrilirMi(m)) tahtaAc(m); else tahtaAc('alt'); } }, dugme('dosyaAc', 'Sunum PDF', 'müşteri dosyası'), dugme('gorsel', 'Görsel al', 'resim kaydet'),
    dugme('aktarAc', 'Dışa aktar', 'DXF, AutoCAD, SketchUp'), dugme('geziAc', '360° oda gezisi', 'panorama, sanal tur, 360 derece fotoğraf, facebook'), dugme('sunumAc', 'Sunum modu', 'tam ekran, döner'), dugme('yuruAc', 'Odada yürüyerek gez', 'göz hizası, içinde dolaş, kapak aç, yürü'), dugme('vitrinAc', 'Müşteri gösterimi', 'çizim kilitli; renk, kapak, akşam, fotoğraf'),
    dugme('indir', 'Dosyaya kaydet', 'proje dosyası indir'), dugme('ac', 'Dosyadan aç', 'proje dosyası yükle'), dugme('paylas', 'Paylaş', 'proje dosyasını WhatsApp ya da e-postayla gönder'), dugme('ornek', 'Örnek mutfak'),
    dugme('standartAc', 'Atölye standartları ve firma bilgisi', 'levha, baza, logo'), dugme('temaDegis', 'Arayüz teması ve düzeni', 'grafit, gece, kum, lacivert, klasik mavi; masaüstü, sade ya da klasik düzen'), dugme('kilavuzAc', 'Kullanım kılavuzu', 'yardım, nasıl yapılır, adım adım'), dugme('yardimAc', 'Tanıtım turu ve kısayollar', 'yardım'),
    ...(genisMi() ? [['iki', 'Plan ve duvar görünüşünü göster / gizle'], ['liste', 'Modül listesini göster / gizle'], ['sol', 'Sol paneli göster / gizle'], ['sag', 'Sağ paneli göster / gizle']].map(([k, ad]) => ({ tur: 'Panel', ad, ek: 'masaüstü düzeni', calistir: () => panoDegis(k) })) : []),
    ...(genisMi() ? [['tek', 'Yalnız 3B çizim'], ['alt', 'Çizimler altta'], ['yan', 'Çizimler yanda'], ['dort', 'Dört görünüş']].map(([k, ad]) => ({ tur: 'Panel', ad, ek: 'çizim alanının yerleşimi', calistir: () => alanSec(k) })) : []),
    ...(genisMi() ? [{ tur: 'Panel', ad: 'Geniş çizim', ek: 'yan paneller kenara çekilir (G)', calistir: () => odakAyarla() }] : []),
    { tur: 'Komut', ad: birim() === 'cm' ? 'Ölçüleri milimetre göster' : 'Ölçüleri santimetre göster', ek: 'ölçü birimi, cm, mm', calistir: () => birimDegis(birim() === 'cm' ? 'mm' : 'cm') },
    dugme('geri', 'Geri al', 'Ctrl Z'), dugme('ileri', 'Yinele', 'Ctrl Y'),
    dugme('doldur', 'Boş yerleri doldur', duvarAdi), dugme('bitis', 'Bitiş parçalarını ekle'), dugme('spotDiz', 'Tavana spot diz'),
    dugme('genelHiza', 'Genel yüksekliğe hizala'), dugme('tavan', 'Dolapları tavana tamamla'), dugme('olcuCiz', 'Ölçü çiz', 'iki nokta'),
    ...(document.querySelector('#uyarilar [data-gider]') ? [tikla('#uyarilar [data-gider]', 'Komut', 'Çakışmaları gider')] : []),
    ...[['gercek', 'Gerçekçi'], ['kati', 'Çizgili'], ['seffaf', 'Şeffaf'], ['tel', 'Tel kafes']].map(([k, ad]) => tikla(`[data-mod=${k}]`, 'Görünüm', ad + ' görünüm')),
    ...[['3b', '3B genel bakış', '1'], ['ic', 'İçeriden bakış', '2'], ['on', 'Önden bakış', '3'], ['sol', 'Yandan bakış', '4'], ['ust', 'Plan (üstten)', '5']].map(([k, ad, ek]) => tikla(`[data-kam="${k}"]`, 'Bakış', ad, ek)),
    ...[['kapakGizle', 'Kapakları gizle / göster'], ['kapakAcik', 'Kapakları aç / kapat'], ['aksOynat', 'Aksesuarları hareketli göster / durdur'], ['olculer', 'Ölçüleri göster / gizle'], ['acilis', 'Açılış yönünü göster / gizle'], ['aksam', 'Akşam görünümü']].map(([id, ad]) => ({ ...dugme(id, ad), tur: 'Görünüm' })),
    ...[['Seçileni gizle ya da göster', 'göz düğmesi · H', gozDugmesi], ['Gizlenenlerin hepsini göster', 'Shift H', hepsiniGoster], ['Görünürlük listesi', 'duvar, tavan, kapı, pencere, dolap gizle', () => gorunurlukAc(true)]].map(([ad, ek, calistir]) => ({ tur: 'Görünüm', ad, ek, calistir })),
    ...[['modul', 'Modüller sekmesi'], ['oda', 'Oda sekmesi', 'ölçü, tavan, müşteri'], ['gorunum', 'Görünüm sekmesi', 'renk, desen, kaplama']].map(([k, ad, ek]) => ({ tur: 'Panel', ad, ek: ek || '', calistir: () => solSekme(k) })),
    ...odaListesi(P).map((o, i) => ({ tur: 'Oda', ad: o.ad, ek: i === P.aktifOda ? 'açık' : 'odaya geç', calistir: () => odaIslemi(String(i)) })),
    ...Object.keys(DUVARLAR).map(d => ({ tur: 'Yer', ad: 'Ekleme yeri: ' + DUVARLAR[d], ek: '', calistir: () => { hedefDuvar = d; duvarCiz(uyarilar(P)); } })),
    ...KATALOG.filter(k => !k.gizli).map(k => ({ tur: 'Modül', ad: k.ad, ek: `${k.grup} · ${duvarAdi}`, calistir: () => modulEkle(k.tip) })),
  ];
}
function paletCiz() {
  const aranan = sadeYazi($('#paletAra').value.trim()).split(/\s+/).filter(Boolean);
  const hepsi = paletKomutlari();
  paletSonuc = (aranan.length ? hepsi.filter(k => { const m = sadeYazi(k.ad + ' ' + k.ek + ' ' + k.tur); return aranan.every(a => m.includes(a)); }) : hepsi.filter(k => k.tur !== 'Modül' && k.tur !== 'Yer')).slice(0, 60);
  paletSecili = Math.min(paletSecili, Math.max(0, paletSonuc.length - 1));
  const kac = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  $('#paletListe').innerHTML = paletSonuc.length ? paletSonuc.map((k, i) =>
    `<li role="option" data-i="${i}" class="${i === paletSecili ? 'secili' : ''}"><i>${k.tur}</i><b>${kac(k.ad)}</b><small>${kac(k.ek)}</small></li>`).join('')
    : `<li class="bos">“${kac($('#paletAra').value.trim())}” için sonuç yok</li>`;
  $('#paletListe .secili')?.scrollIntoView({ block: 'nearest' });
}
function paletAc() {
  if ($('#palet').open) return;
  $('#paletAra').value = ''; paletSecili = 0;
  $('#palet').showModal();
  paletCiz();
  $('#paletAra').focus();
}
function paletCalistir(i) {
  const k = paletSonuc[i];
  if (!k) return;
  $('#palet').close();
  k.calistir();
}
function solSekme(ad) { sayfaAc(ad); }
// ---- Telefon ve dar ekran: alt gezinme çubuğu panelleri çizimin altında açar ----
// ad: 'cizim' (paneller kapalı) | 'modul' | 'oda' | 'gorunum' | 'ozellik'
function sayfaAc(ad) {
  const b = document.body.classList;
  if (ad === 'cizim') b.remove('acik-sol', 'acik-sag', 'sayfa-tam');
  else if (ad === 'ozellik') { b.add('acik-sag'); b.remove('acik-sol'); }
  else { $('#sol').dataset.sekme = ad; b.add('acik-sol'); b.remove('acik-sag'); }
  gezinmeCiz();
}
function acikSayfa() {
  const b = document.body.classList;
  return b.contains('acik-sag') ? 'ozellik' : b.contains('acik-sol') ? $('#sol').dataset.sekme : 'cizim';
}
function gezinmeCiz() {
  const acik = acikSayfa();
  document.querySelectorAll('#altGezinme [data-sayfa]').forEach(d => { if (d.dataset.sayfa === acik) d.setAttribute('aria-current', 'page'); else d.removeAttribute('aria-current'); });
}
function gosterimKapat() { $('.ust-arac').classList.remove('acik'); $('#gosterimAc').setAttribute('aria-expanded', 'false'); }
// ---- Müşteri gösterimi (kod adı: vitrin) ----
// Çizim kilitlenir: seçim, taşıma, silme, ekleme yoktur. Bakış çevrilir; Görünüm panelinden renk, desen ve kapak modeli değiştirilir;
// kapaklar açılır, akşam ışığı ve fotoğraf kipi açılıp kapanır. Çıkınca ölçü ve görünüm ayarları girişteki haline döner.
// Renk ve kapak değişiklikleri projeye işlenir (çıkınca Geri al ile geri alınabilir).
let vitrinOnce = null;
const vitrinde = () => document.body.classList.contains('vitrin');
function vitrinCiz() {
  const durum = { aksesuar: !!gorunum.aksOynat, acik: !!gorunum.kapakAcik, aksam: !!gorunum.aksam, foto: !!gorunum.foto };
  document.querySelectorAll('[data-vt]').forEach(d => { if (d.dataset.vt in durum) d.setAttribute('aria-pressed', String(durum[d.dataset.vt])); });
}
function vitrinAyarla(acik) {
  if (acik === vitrinde()) return;
  katalogKapat();
  const esitle = (sec, deger) => { if ($(sec).checked !== !!deger) $(sec).click(); };
  if (acik) {
    if (bekleyen) yerlestirBitir();
    if ($('#olcuCiz').classList.contains('aktif')) olcuModu(false);
    gosterimKapat(); gorunurlukAc(false); $('#sagMenu').hidden = true; yapiSecili = null;
    aksOynatAyarla(false);
    vitrinOnce = { olculer: !!gorunum.olculer, acilis: !!gorunum.acilis, kapakGizle: !!gorunum.kapakGizle, kapakAcik: !!gorunum.kapakAcik, aksam: !!gorunum.aksam, mod: gorunum.foto ? 'foto' : gorunum.mod, sekme: $('#sol').dataset.sekme };
    if (!gorunum.foto && gorunum.mod !== 'gercek') $('#modSec [data-mod=gercek]').click();
    esitle('#olculer', false); esitle('#acilis', false); esitle('#kapakGizle', false);
    secili = null; secililer = new Set();
    document.body.classList.add('vitrin');
    sahne.saltOku(true);
    $('#sol').dataset.sekme = 'gorunum';
    sayfaAc('cizim');
    bildir('Müşteri gösterimi: çizim kilitli. Görüntüyü çevirebilir, renk ve kapak modelini değiştirebilirsiniz.', 6000);
  } else {
    aksOynatAyarla(false);
    document.body.classList.remove('vitrin');
    sahne.saltOku(false);
    const o = vitrinOnce || {}; vitrinOnce = null;
    esitle('#olculer', o.olculer); esitle('#acilis', o.acilis); esitle('#kapakGizle', o.kapakGizle); esitle('#kapakAcik', o.kapakAcik); esitle('#aksam', o.aksam);
    if (o.mod && o.mod !== (gorunum.foto ? 'foto' : gorunum.mod)) $(`#modSec [data-mod=${o.mod}]`).click();
    $('#sol').dataset.sekme = o.sekme || 'modul';
    sayfaAc('cizim');
  }
  vitrinCiz(); guncelle();
}
// Panel tutamağı: sürükleyince yükseklik değişir (çok aşağı: kapanır, çok yukarı: tam boy); dokununca yarım / tam boy
function tutamakKur(t) {
  let bas = null;
  t.addEventListener('pointerdown', e => {
    bas = { y: e.clientY, h: t.closest('aside').getBoundingClientRect().height, oynadi: false };
    try { t.setPointerCapture(e.pointerId); } catch { /* yakalama olmadan da çalışır */ }
  });
  t.addEventListener('pointermove', e => {
    if (!bas) return;
    const dy = e.clientY - bas.y;
    if (!bas.oynadi && Math.abs(dy) < 6) return;
    bas.oynadi = true;
    document.body.classList.remove('sayfa-tam');
    document.body.style.setProperty('--sayfa-h', Math.max(60, bas.h - dy) + 'px');
  });
  const bitir = e => {
    if (!bas) return;
    const b = bas; bas = null;
    if (!b.oynadi) { if (e.type === 'pointerup') document.body.classList.toggle('sayfa-tam'); return; }
    const oran = (b.h - (e.clientY - b.y)) / ($('main').clientHeight || 1);
    document.body.style.removeProperty('--sayfa-h');
    if (oran < 0.26) sayfaAc('cizim');
    else if (oran > 0.8) document.body.classList.add('sayfa-tam');
    else document.body.style.setProperty('--sayfa-h', Math.round(Math.min(74, Math.max(32, oran * 100))) + '%');
  };
  t.addEventListener('pointerup', bitir);
  t.addEventListener('pointercancel', bitir);
}
// Arayüz temaları: renkler stil.css içindeki değişken takımlarıdır; seçim bu cihazda saklanır (kurgu.tema.v1).
// [kod, ad, açıklama, panel, zemin, yazı, vurgu]: son dört renk yalnızca penceredeki önizleme kartı içindir. 'grafit' varsayılandır (data-tema yok).
const TEMALAR = [
  ['grafit', 'Grafit', 'Açık gri yüzeyler, turuncu vurgu; logoyla aynı renkler', '#ffffff', '#eef0f2', '#1a1d22', '#c83e08'],
  ['gece', 'Gece', 'Koyu grafit, turuncu vurgu; loş ortam ve uzun çalışma için', '#17191e', '#0f1114', '#eceef1', '#ff8a4c'],
  ['kum', 'Kum', 'Sıcak krem yüzeyler, bakır vurgu; mağaza ve sunum havası', '#fffdf9', '#f1ece4', '#2a241d', '#b4532a'],
  ['lacivert', 'Lacivert', 'Koyu lacivert, altın vurgu', '#121a30', '#0b1020', '#edf0f7', '#e3b453'],
  ['mavi', 'Klasik mavi', 'Önceki açık tema: beyaz yüzeyler, mavi vurgu', '#ffffff', '#f2f3f5', '#141a21', '#2f5bea'],
];
const temaOku = () => { const t = document.documentElement.dataset.tema; return TEMALAR.some(k => k[0] === t) ? t : 'grafit'; };
function temaAyarla(kod) {
  const t = TEMALAR.find(k => k[0] === kod) || TEMALAR[0];
  if (t[0] === 'grafit') delete document.documentElement.dataset.tema; else document.documentElement.dataset.tema = t[0];
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', t[3]); // telefonda tarayıcı çubuğunun rengi
  try { localStorage.setItem('kurgu.tema.v1', t[0]); } catch { /* depolama kapalı olabilir */ }
  temaSahneyeYansit();
  temaPencereCiz();
}
// Arayüz düzeni: 'yeni' (varsayılan: geniş ekranda masaüstü düzeni, küçük ekranda sade düzen), 'sade' (her ekranda iki panel ve çizim; css/duzen.css)
// ya da 'klasik' (2026-11-23 öncesi görünüm). Seçim cihazda saklanır.
const duzenOku = () => ['klasik', 'sade'].includes(document.documentElement.dataset.duzen) ? document.documentElement.dataset.duzen : 'yeni';
function duzenAyarla(kod) {
  if (kod === 'klasik' || kod === 'sade') document.documentElement.dataset.duzen = kod; else { delete document.documentElement.dataset.duzen; kod = 'yeni'; }
  try { localStorage.setItem('kurgu.duzen.v1', kod); } catch { /* depolama kapalı olabilir */ }
  masaustuYenile();
  window.dispatchEvent(new Event('resize')); // çizim alanının ölçüsü değişir
  temaPencereCiz();
}
// 3B çizimde seçili modülün çerçevesi temanın vurgu rengini alır
function temaSahneyeYansit() {
  try { sahne.vurguRengi(getComputedStyle(document.documentElement).getPropertyValue('--vurgu').trim() || '#c83e08'); guncelle(); } catch { /* sahne henüz kurulmadıysa sonra yansır */ }
}
function temaPencereCiz() {
  const secili = temaOku(), l = $('#temaListe');
  if (!l) return;
  l.innerHTML = TEMALAR.map(([kod, ad, aciklama, panel, zemin, yazi, vurgu]) => `<button type="button" class="temaKart${kod === secili ? ' secili' : ''}" data-tema-sec="${kod}"${kod === secili ? ' aria-pressed="true"' : ''}>
      <span class="temaOn" style="background:${zemin}" aria-hidden="true"><span><i style="background:${yazi};opacity:.75;width:60%"></i><i style="background:${panel}"></i><i style="background:${vurgu}"></i></span><span style="background:${panel};border:1px solid ${vurgu}"></span></span>
      <b>${ad}${kod === 'grafit' ? ' (varsayılan)' : ''}</b><small>${aciklama}</small></button>`).join('');
  const d = duzenOku();
  if ($('#duzenListe')) $('#duzenListe').innerHTML = [['yeni', 'Masaüstü düzeni'], ['sade', 'Sade düzen'], ['klasik', 'Klasik düzen']].map(([kod, ad]) =>
    `<button type="button" data-duzen-sec="${kod}" class="${kod === d ? 'aktif' : ''}"${kod === d ? ' aria-pressed="true"' : ''}>${ad}</button>`).join('');
}

function duvarCiz(uy) {
  $('#duvarSec').innerHTML = Object.entries(DUVARLAR).map(([k, v]) =>
    `<button data-duvar="${k}" class="${k === hedefDuvar ? 'aktif' : ''}">${v.replace(' duvar', '').replace(' (serbest)', '')}</button>`).join('');
  $('#doldur').disabled = hedefDuvar === 'ada';
  $('#doldur').textContent = hedefDuvar === 'ada' ? 'Boş yerleri doldur' : `${DUVARLAR[hedefDuvar]}ın boş yerlerini doldur`.replace('duvarın', 'duvarın');
  // Duvar doluluk çubukları (alt sıra)
  $('#doluluk').innerHTML = DUVAR_LISTE.map(d => {
    const boy = duvarBoyu(d, P.oda);
    const dolu = P.moduller.filter(m => m.duvar === d && siradaMi(m)).reduce((t, m) => t + m.w, 0);
    if (!dolu) return '';
    const tasan = dolu > boy;
    return `<div class="dol${tasan ? ' tasan' : ''}"><span>${DUVARLAR[d]}</span>
      <div class="cubuk"><i style="width:${Math.min(100, dolu / boy * 100)}%"></i></div>
      <em>${olc(dolu)} / ${olcB(boy)} · ${tasan ? 'taşma ' + olc(dolu - boy) : 'boş ' + olc(boy - dolu)}</em></div>`;
  }).join('');
  const kutuUy = $('#uyarilar');
  kutuUy.innerHTML = uy.length ? uy.map(u => {
    const m = P.moduller.find(o => o.id === u.id);
    return `<button data-sec="${u.id}">⚠ ${TANIM[m.tip].ad} ${u.mesaj}</button>`;
  }).join('') + (uy.some(u => GIDERILIR.has(u.mesaj) && ['alt', 'ust', 'boy', 'dekor'].includes(TANIM[P.moduller.find(o => o.id === u.id)?.tip]?.sinif)) ? `<button data-gider="1" class="ana" title="Pencerenin ya da kapının önündeki ve tavana sığmayan dolapları daraltır, kısaltır, boş yere taşır; yer yoksa kaldırır">Çakışmaları gider</button>` : '') : '';
  kutuUy.hidden = !uy.length;
}

// ---- Göz düğmesi: seçili öğeyi gizler, yeniden basınca gösterir (hesap ve liste gorunurluk.js'te) ----
const darEkran = () => window.matchMedia('(max-width: 900px), (max-height: 520px)').matches;
const secimAnahtarlari = () => secililer.size ? [...secililer] : yapiSecili ? [yapiSecili] : [];
const gozIkon = gizli => `<svg class="ik" aria-hidden="true"><use href="#i-goz${gizli ? 'kapali' : ''}"/></svg>`;
const gozHtml = () => { const g = secimAnahtarlari().some(a => gizliler().has(a)); return `<button type="button" class="ikon gozDugme${g ? ' kapali' : ''}" data-is="goz" aria-label="${g ? 'Göster' : 'Gizle'}" title="${g ? 'Gizli: yeniden göster' : 'Çizimde gizle'} (H)">${gozIkon(g)}</button>`; };
function yapiSec(anahtar) { secili = null; secililer = new Set(); yapiSecili = anahtar; $('#ozellik').dataset.id = ''; }
function gozDugmesi() {
  const a = secimAnahtarlari();
  if (!a.length) { gorunurlukAc(true); return; } // seçim yok: listeden seçilir
  goz(a, a.length > 1 ? `${a.length} öğe` : secili ? TANIM[seciliModul().tip].ad : YAPI[yapiSecili]);
}
function goz(anahtarlar, ad) {
  const gizlendi = gozCevir(P, gizliler(), anahtarlar);
  $('#ozellik').dataset.id = '';
  guncelle();
  if (!$('#gorunurluk').hidden) return; // liste açıkken durum zaten görünür, bildirim listeyi örtmesin
  bildir(gizlendi ? `${ad}: gizlendi. Göz düğmesine yeniden basınca görünür.` : `${ad}: yeniden görünüyor.`, 3000);
}
function hepsiniGoster() {
  const n = gizliSay(P, gizliler());
  gizliler().clear();
  $('#ozellik').dataset.id = '';
  guncelle();
  bildir(n ? 'Gizlenen bütün öğeler yeniden görünüyor.' : 'Gizli öğe yok.', 3000);
}
function gorunurlukAc(ac = $('#gorunurluk').hidden) {
  const pen = $('#gorunurluk');
  if (ac) gosterimKapat();
  pen.hidden = !ac;
  $('#gozListeAc').setAttribute('aria-expanded', String(ac));
  if (!ac) return;
  gorunurlukYerlestir();
  gorunurlukCiz();
}
// Bilgisayarda araç çubuğunun altında; dik tutulan telefonda çizimin alt yarısında (üstte kalan çizimde sonuç görünsün)
function gorunurlukYerlestir() {
  const pen = $('#gorunurluk'), ust = $('.ust-arac'), tepe = ust.offsetTop + ust.offsetHeight + 8, alttan = darEkran() && innerHeight > innerWidth;
  pen.classList.toggle('alttan', alttan);
  pen.style.top = alttan ? '' : tepe + 'px';
  pen.style.maxHeight = alttan ? '' : `max(180px, calc(100% - ${tepe + 10}px))`;
}
let gorunurlukSatir = []; // listedeki satırların anahtarları (düğmeler sırayla bunlara bakar)
function gorunurlukCiz() {
  const kume = gizliler(), n = gizliSay(P, kume), sec = secimAnahtarlari(), gizli = sec.some(a => kume.has(a));
  const bas = $('#gozSec'), ad = sec.length ? (gizli ? 'Seçileni göster' : 'Seçileni gizle') : 'Gizle ya da göster';
  bas.innerHTML = gozIkon(gizli); bas.classList.toggle('kapali', gizli);
  bas.setAttribute('aria-label', ad);
  bas.title = sec.length ? `${ad} (H)` : 'Duvar, tavan, kapı, pencere, dolap: seçin ve gizleyin (H). Seçim yokken liste açılır';
  $('#gozSayi').textContent = n ? `${n} gizli` : 'Liste';
  $('#gozListeAc').classList.toggle('var', !!n);
  const cub = $('#secimCubugu [data-sc=goz]');
  cub.innerHTML = gozIkon(gizli); cub.classList.toggle('kapali', gizli); cub.setAttribute('aria-label', ad); cub.title = ad;
  const pen = $('#gorunurluk');
  if (pen.hidden) return;
  const odak = pen.contains(document.activeElement) ? document.activeElement.dataset : null, kay = pen.querySelector('.gz-liste')?.scrollTop || 0;
  const secKume = new Set(sec);
  gorunurlukSatir = [];
  const satir = (s, alt) => {
    const i = gorunurlukSatir.push({ ad: s.ad, anahtarlar: s.anahtarlar }) - 1, kapali = s.gizli === s.adet;
    return `<div class="gz-satir${alt ? ' tek' : ''}${kapali ? ' kapali' : ''}${s.anahtarlar.every(a => secKume.has(a)) ? ' secili' : ''}"><button type="button" class="gz-ad" data-gs="${i}" title="Çizimde seç">${s.ad}${s.adet > 1 ? ` <small>${s.gizli && !kapali ? `${s.gizli} / ${s.adet} gizli` : s.adet}</small>` : ''}</button>
      <button type="button" class="ikon gozDugme${s.gizli ? ' kapali' : ''}" data-gz="${i}" aria-pressed="${!s.gizli}" aria-label="${s.ad}: ${s.gizli ? 'göster' : 'gizle'}" title="${s.gizli ? 'Göster' : 'Gizle'}">${gozIkon(s.gizli)}</button></div>`;
  };
  const a = P.ayar || {}, tz = tezgahlar(P).length > 0;
  const liste = gorunurlukListesi(P, kume, { tezgah: tz, arasi: tz && (a.arasi ?? 1), tac: a.kornis && taclar(P).length > 0, supurgelik: supurgelikler(P).length > 0, adaEk: a.adaPanel || a.adaBar });
  pen.innerHTML = `<div class="gz-bas"><b>Görünürlük</b><button type="button" data-gh="1"${n ? '' : ' disabled'}>Hepsini göster</button><button type="button" class="ikon" data-gk="1" aria-label="Listeyi kapat"><svg class="ik" aria-hidden="true"><use href="#i-kapat"/></svg></button></div>
    <div class="gz-liste">${liste.map(b => `<h3>${b.baslik}</h3>` + b.satirlar.map(s => satir(s) + s.tekler.map(t => satir({ ad: t.ad, anahtarlar: [t.id], adet: 1, gizli: 1 }, true)).join('')).join('')).join('')}
    <p>Gizlenen öğe silinmez: kesim listesi, teklif, CNC ve teknik çizim aynı kalır.</p></div>`;
  pen.querySelector('.gz-liste').scrollTop = kay;
  if (odak) for (const k of ['gz', 'gs', 'gh']) if (odak[k] != null) pen.querySelector(`[data-${k}="${odak[k]}"]`)?.focus({ preventScroll: true });
}

function ozellikCiz(uy) {
  const kap = $('#ozellik');
  const m = seciliModul();
  document.body.classList.toggle('secili-var', !!m);
  $('#secimCubugu').hidden = !m && !yapiSecili;
  $('#secimCubugu').classList.toggle('doner', !!m && seciliModuller().every(donerMi)); // çevirme düğmesi yalnızca dönebilen mobilyada
  $('#secimCubugu').classList.toggle('yapi', !m && !!yapiSecili); // duvarda ve tavanda yalnızca göz ve bırakma düğmesi
  if (m) $('#secimAd').textContent = secililer.size > 1 ? `${secililer.size} öğe` : `${TANIM[m.tip].ad} · ${olc(m.w)}`;
  if (!m && yapiSecili) {
    const { w, d, h } = P.oda, yatay = yapiSecili === 'tavan' || yapiSecili === 'zemin', dv = yapiSecili.slice(6);
    $('#secimAd').textContent = YAPI[yapiSecili];
    kap.dataset.id = '';
    kap.innerHTML = `<h2>${YAPI[yapiSecili]}${gozHtml()}</h2>`
      + (yuzeyMi(yapiSecili) ? `<p class="parca">${birimMetin(yatay ? `${w} × ${d} mm` : `${xEksenli(dv) ? w : d} × ${h} mm`)}</p>` : '')
      + `<p class="ipucu kisa">Göz düğmesi bu öğeyi yalnızca çizimde gizler; kesim listesi, teklif ve teknik çizim değişmez.${/^duvar:/.test(yapiSecili) ? ' Duvarla birlikte üstündeki kapı, pencere ve niş de gizlenir; dolaplar kalır.' : ''}</p>
      <button type="button" class="tam" data-is="gozListe">Görünürlük listesi…</button>`;
    return;
  }
  if (!m) {
    kap.dataset.id = '';
    if (genisMi() && !vitrinde()) { const kay = kap.scrollTop; kap.innerHTML = projeOzeti(); kap.scrollTop = kay; return; }
    kap.innerHTML = `<p class="ipucu">Bir modüle tıklayıp özelliklerini değiştirin, sürükleyerek taşıyın.<br><br>
      Yeni modül için soldan modüle, sonra çizimde koymak istediğiniz duvara ya da zemine tıklayın.<br><br>
      Boş duvara ya da tavana tıklayıp göz düğmesiyle gizleyebilirsiniz.</p>`;
    return;
  }
  if (secililer.size > 1) { // toplu düzenleme
    kap.dataset.id = 'toplu';
    const liste = seciliModuller();
    const ortak = (alan) => { const v = new Set(liste.map(o => o[alan])); return v.size === 1 ? [...v][0] : ''; };
    const mlz = malzemeBlok(liste, m,
      ozelRenk('toplu.kapakRenk', 'Kapak', ortak('kapakRenk'), P.renk.kapak) +
      ozelRenk('toplu.govdeRenk', 'Gövde', ortak('govdeRenk'), P.renk.govde) +
      secim('toplu.govdeMalzeme', 'Gövde levhası', 'ayni', { ayni: 'Değiştirme', '': `Proje ayarı (${uretimAyari(P).govde})`, ...Object.fromEntries(URETIM_SECENEK.govde.map(x => [x, x])) }) +
      secim('toplu.kapakMalzeme', 'Kapak levhası', 'ayni', { ayni: 'Değiştirme', '': `Proje ayarı (${uretimAyari(P).kapak})`, ...Object.fromEntries(URETIM_SECENEK.kapak.map(x => [x, x])) })), klp = kulpBlok(liste, m), sekme = ozSekmeler('Hizala', mlz, klp);
    kap.innerHTML = `<h2>${liste.length} öğe seçili${gozHtml()}</h2>${sekme}` + ozKisim('malzeme', mlz, sekme) + ozKisim('kulp', klp, sekme) + ozKisim('olcu', `
      <p class="ipucu kisa">Shift + tıklama ile seçime ekleyin ya da çıkarın. Birini tutup sürükleyince hepsi birlikte kayar; ok tuşları da kaydırır.</p>
      <div class="blok"><h3>Birlikte kaydır</h3>${kaydirHtml(liste)}</div>${panelBlok(liste)}<div class="blok"><h3>Hizala</h3><div class="dugmeler iki">
        <button data-is="bitistir" title="Aynı duvardaki seçili modülleri ilkinden başlayarak aralıksız dizer">Yan yana diz</button>
        <button data-is="dagit" title="İki uçtaki modül yerinde kalır, aradakiler eşit aralıkla dağıtılır">Eşit dağıt</button>
        <button data-is="altHizala" title="Alt kotlarını son seçilen modüle eşitler">Altları hizala</button>
        <button data-is="ustHizala" title="Üst kotlarını son seçilen modüle eşitler">Üstleri hizala</button>
      </div></div>
      <p class="parca">${liste.map(o => TANIM[o.tip].ad).slice(0, 6).join(', ')}${liste.length > 6 ? '…' : ''}</p>
      ${odayaTasiHtml()}`, sekme) + '<div class="dugmeler"><button data-is="kopyaTasi" title="Kopyayı tıkladığınız duvara ya da zemine koyar (K)">Başka yere kopyala</button><button data-is="cogalt">Çoğalt</button><button data-is="sil" class="tehlike">Sil</button></div>';
    return;
  }
  const aktif = document.activeElement;
  if (kap.dataset.id === m.id && aktif && kap.contains(aktif) && aktif.tagName === 'INPUT' && aktif.type === 'number') {
    // yazılan alan dışındakileri güncelle
    const kic = kap.querySelector('.ky-icerik'); // ölçü yazılırken kulp çizimi de yenilenir
    if (kic && !kic.contains(aktif)) kic.innerHTML = kyIcerik([m], m);
    kap.querySelectorAll('input[type=number]').forEach(i => { if (i !== aktif && i.dataset.a && !i.dataset.a.startsWith('satir.')) i.value = i.dataset.mm ? kutuDeger(Math.round(alanOku(m, i.dataset.a))) : Math.round(alanOku(m, i.dataset.a)); });
    return;
  }
  kap.dataset.id = m.id;
  const t = TANIM[m.tip], a = alanlar(m);
  const sorun = uy.filter(u => u.id === m.id).map(u => u.mesaj);
  let h = '', mlz = '', klp = ''; // h: ölçü ve düzen sekmesi
  h += `<div class="blok"><h3>Konum</h3>` + secim('duvar', 'Yer', m.duvar, DUVARLAR);
  if (m.duvar === 'ada') {
    h += sayi('x', 'Soldan', m.x) + sayi('z', 'Arkadan', m.z) +
      secim('rot', 'Ön yüz', m.rot, { 2: 'Arka duvara bakar', 0: 'Öne bakar', 1: 'Sağa bakar', 3: 'Sola bakar' });
  } else {
    h += sayi('x', xEksenli(m.duvar) ? 'Soldan' : 'Köşeden', m.x);
    const bos = yanBosluk(m); // komşuya uzaklık: yazarak da değiştirilebilir
    if (bos) {
      const [e1, e2] = xEksenli(m.duvar) ? ['Sol boşluk', 'Sağ boşluk'] : ['Arka boşluk', 'Ön boşluk'];
      h += sayi('solBosluk', e1, bos.sol, { step: 1 }) + sayi('sagBosluk', e2, bos.sag, { step: 1 });
    }
  }
  if (t.sinif !== 'tesisat') h += kaydirHtml([m]) + (m.duvar !== 'ada' && ['alt', 'ust', 'boy'].includes(t.sinif) ? '<div class="dugmeler iki"><button type="button" data-is="siraSec" title="Bu duvarda aynı sırada duran dolapların hepsini seçer; sonra birlikte kaydırabilirsiniz">Sıranın hepsini seç</button><button type="button" data-is="duvarSecHepsi" title="Bu duvardaki alt, üst ve boy dolapların hepsini seçer">Duvarın hepsini seç</button></div>' : '')
    + `<button type="button" class="tam" data-is="kilit" title="Kilitli modül çizimde yanlışlıkla sürüklenmez">${m.kilit ? '🔒 Yeri kilitli: kilidi aç' : 'Yerini kilitle'}</button>`;
  if (t.sinif === 'ust' || t.sinif === 'tesisat' || ['pencere', 'kiris', 'sarkit', 'spot', 'plafonyer', 'alt_banyo', 'tv', 'panel_yan', 'panel_yatay', 'dolgu', 'kapama_kavis'].includes(m.tip) || MOBILYA.test(m.tip)) h += sayi('y', 'Yerden', m.y);
  h += `</div><div class="blok"><h3>Ölçü</h3>` + sayi('w', m.tip === 'panel_yan' ? 'Kalınlık' : 'Genişlik', m.w, PANEL_TIP.has(m.tip) ? { min: 3, step: 1 } : { min: 150 }) + sayi('h', m.tip === 'panel_yatay' ? 'Kalınlık' : 'Yükseklik', m.h, PANEL_TIP.has(m.tip) ? { min: 3, step: 1 } : { min: 150 }) +
    sayi('d', m.tip.endsWith('_lkose') ? 'Yan kol' : 'Derinlik', m.d, { min: PANEL_TIP.has(m.tip) ? 30 : 150 }) + (m.tip === 'gen_lkose' ? sayi('kol', 'Masa derinliği', m.kol || 600, { min: 400 }) : m.tip === 'sal_lkose' ? sayi('kol', 'Oturma derinliği', m.kol || 480, { min: 350 }) : '') + `</div>`;
  let ic = '';
  if (a.bolme) ic += secim('bolme', 'Dikme', m.bolme || 0, { 0: 'Yok (tek bölme)', 1: '1 dikme (2 bölme)', 2: '2 dikme (3 bölme)', 3: '3 dikme (4 bölme)' });
  if (a.kalkar) ic += secim('kalkar', 'Açılış', Number(m.kalkar) || 0, { 0: 'Yana (menteşeli)', 1: 'Yukarı (kalkar kapak)', ...(m.h >= 400 ? { 2: 'Yukarı, katlanır (iki parça)' } : null) });
  if (a.kapak && !(a.kalkar && m.kalkar)) ic += secim('kapak', m.bolme ? 'Genel kapak' : 'Kapak', m.kapak, { 1: 'Tek kapak', 2: 'Çift kapak' });
  if (a.bolme && m.bolme) {
    const secenek = { '': 'Genel ayar', kapak1: 'Tek kapak', kapak2: 'Çift kapak', acik: 'Açık (kapaksız)' };
    if (TANIM[m.tip].sinif !== 'ust') secenek.cekmece = 'Çekmeceli';
    for (let i = 0; i <= m.bolme; i++) ic += secim('bolmeIc.' + i, `${i + 1}. bölme`, m.bolmeIc?.[i] || '', secenek);
  }
  if (a.mentese) ic += secim('mentese', 'Menteşe', m.mentese, { sol: 'Solda', sag: 'Sağda' });
  if (a.yatak) ic += secim('yatakOlcu', 'Yatak', yatakOlcusu(m), { '': 'Özel ölçü', ...Object.fromEntries(yatakSecenekleri(m).map(o => [o, o.replace('x', ' × ') + ' cm'])) });
  if (a.duvarYatak) {
    const O = duvarYatakOlcu(m);
    ic += secim('yatakYon', 'Kurulum', m.yatakYon || '', { '': 'Dikey (uzun kenarı ayakta)', yatay: 'Yatay (uzun kenarı yerde)' }) + sayi('yatakKal', 'Yatak kalınlığı', m.yatakKal || 200, { min: 80 })
      + `<p class="ipucu kisa">Yatak öne ${Math.round(O.erim - m.d)} mm iner. Açıkken yatağın üstü yerden yaklaşık ${Math.round(O.yuzu)} mm. Açık hâlini görmek için üstteki “Açık” kutusunu işaretleyin.</p>`;
  }
  if (a.gizli) {
    const O = gizliOlcu(m), A = gizliAgirlik(m);
    ic += secim('gizliTip', 'Kanat', m.gizliTip || '', { '': 'Kitaplık (raflı)', panel: 'Düz panel' })
      + `<p class="ipucu kisa">Açıkken geçiş ${O.gecis} mm. Kanat boş ${A.bos} kg, dolu yaklaşık ${A.dolu} kg. Kilit tarafında ${O.bos} mm boşluk çıtanın arkasında kalır. Açık hâlini görmek için üstteki “Açık” düğmesine basın.</p><button type="button" class="tam" data-is="gizliOturt" title="Gizli kapıyı duvardaki kapının önüne ortalar, onu örtecek kadar büyütür">Kapının önüne al</button>`;
  }
  if (karavanMi(m)) ic += `<p class="ipucu kisa">Bu mobilya boş yaklaşık ${Math.round(mobilyaKg(m, P))} kg, karavandaki bütün mobilya ${karavanAgirlik(P).toplam} kg. Kapak ve çekmeceler bas-kilitlidir.</p>`;
  if (a.mangal) ic += secim('mangalTip', 'Mangal', m.mangalTip || 'gaz', { gaz: 'Gazlı (düğmeli)', komur: 'Kömürlü (kül çekmeceli)' });
  if (DIS_OLUR.has(m.tip) && !['alt_mangal', 'alt_buzalti'].includes(m.tip)) ic += secim('disMekan', 'Kullanım yeri', m.disMekan ? 1 : 0, { 0: 'Ev içi', 1: 'Bahçe, teras (dış mekân)' });
  if (a.kitapMer) { const O = kitapMerOlcu(m); ic += sayi('merYer', 'Merdivenin raydaki yeri (soldan %)', m.merYer ?? 25, { min: 0 }) + `<p class="ipucu kisa">Yerle ${Math.round(O.aci)}° açı, ${O.n} basamak, arası ${Math.round(O.s)} mm. Ray yerden ${Math.round(m.y + O.ry)} mm. Derinliği artırınca merdiven yatar.</p><button type="button" class="tam" data-is="merdivenOturt" title="Rayı arkasındaki kitaplığın boyuna ve sabit rafına getirir">Kitaplığa oturt</button>`; }
  if (a.lambri) ic += secim('lamTip', 'Yüzey', m.lamTip || '', { '': 'Dikey çıtalı', duz: 'Düz levha', kaset: 'Çerçeveli', doseme: 'Döşemeli (kumaş, deri)' }) + (m.lamTip === 'doseme' ? sayi('dosEn', 'Döşeme dilimi eni', m.dosEn || 300, { min: 100 }) + secim('dosSira', 'Üst üste dilim', m.dosSira || 1, { 1: '1 (boydan)', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }) + secim('dosRenk', 'Döşeme rengi', m.dosRenk || DOSEME_RENK.bej[1], Object.fromEntries(Object.values(DOSEME_RENK).map(([ad, r]) => [r, ad]))) : m.lamTip ? '' : sayi('citaEn', 'Çıta eni', m.citaEn || 40, { min: 15 }) + sayi('citaAra', 'Çıta arası (yaklaşık)', m.citaAra || 20, { min: 5 }))
    + secim('supurge', 'Süpürgelik', m.supurge === 0 ? 0 : 1, { 1: 'Var (80 mm)', 0: 'Yok' }) + secim('pervaz', 'Üst pervaz', m.pervaz ? 1 : 0, { 1: 'Var', 0: 'Yok' })
    + secim('arkaIsik', 'Üstünde ışık', m.arkaIsik ? 1 : 0, { 0: 'Yok', 1: 'LED şerit' })
    + (m.tip === 'gen_baslik' ? '<button type="button" class="tam" data-is="baslikOturt" title="Paneli yatağın ve komodinlerin arkasına getirir">Yatağa ortala</button><button type="button" class="tam" data-is="basucuPriz" title="Komodinlerin üstüne, panelin yüzüne iki priz koyar">Başucu prizlerini koy</button>' : '')
    + secim('panelBol', 'Yan yana levha', m.panelBol || 0, { 0: 'Otomatik (en çok 1250 mm)', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' })
    + (m.duvar !== 'ada' ? '<button type="button" class="tam" data-is="lambriDuvar" title="Kapı, pencere, kolon ya da duvarın ucuna kadar uzatır">Duvar boyunca uzat</button><button type="button" class="tam" data-is="lambriHepsi" title="Kapı ve pencerenin yanları, pencerenin altı, kapı ve pencerenin üstü ayrı panel olarak kaplanır">Bütün duvarı kapla</button>' : '');
  if (a.bazaTip) {
    ic += secim('bazaTip', 'Altı', m.bazaTip || '', { '': 'Sandıklı (kalkar)', sag: 'Çekmeceli, sağdan', sol: 'Çekmeceli, soldan', ...(m.w >= 1400 || m.bazaTip === 'iki' ? { iki: 'Çekmeceli, iki yandan' } : null) });
    if (m.bazaTip) ic += secim('cekmece', 'Çekmece', Number(m.cekmece) === 1 ? 1 : 2, { 2: 'Her yanda iki', 1: 'Yalnız ayak tarafı' });
  }
  if (a.keson) ic += secim('keson', 'Çekmeceler', m.keson || '', m.tip === 'gen_lkose' ? { var: 'Uçta', '': 'Yok' } : { sag: 'Sağda', sol: 'Solda', iki: 'İki yanda', '': 'Yok' })
    + secim('kablo', 'Kablo deliği', Number(m.kablo) || 0, { 0: 'Yok', 1: 'Ortada (Ø60)', 2: 'İki yanda (Ø60)' });
  if (a.sirtlik) ic += secim('sirtlik', 'Sırtlık', m.sirtlik === 0 ? 0 : 1, { 1: 'Var', 0: 'Yok' }) + '<button type="button" class="tam" data-is="koseMasa" title="İki kolun arasına, ölçüsüne göre yemek masası koyar">Masasını önüne koy</button>';
  if (a.kolluk) ic += secim('kolluk', 'Kol', m.kolluk || '', m.tip === 'sal_lkose' ? { iki: 'İki uçta', '': 'Yok' } : { iki: 'İki yanda', sol: 'Solda', sag: 'Sağda', '': 'Yok' });
  if (a.ayakTip) ic += secim('ayakTip', 'Ayak', m.ayakTip || '', { '': 'Levha ayak (çift kat)', metal: 'Hazır metal iskelet' });
  if (a.cita) ic += secim('citaYon', 'Çıtalar', m.citaYon || '', { '': 'Dikey', yatay: 'Yatay' }) + sayi('citaEn', 'Çıta eni', m.citaEn || 40, { min: 20 }) + sayi('citaAra', 'Çıta arası (yaklaşık)', m.citaAra || 20, { min: 8 });
  if (a.gecit) ic += `${sayi('gecitEn', 'Geçiş eni', gecitOlcu(m).en, { min: 120 })}${sayi('gecitBoy', 'Geçiş boyu', gecitOlcu(m).boy, { min: 150 })}<p class="ipucu kisa">Kedi ve küçük köpek için 200 × 260 mm yeter; daha büyük hayvanda omuz enini ve boyunu ölçüp pay verin.</p>`;
  if (a.kapCap) ic += sayi('kapCap', 'Kap deliği (çap)', Math.round(kapCapi(m)), { min: 80 });
  if (a.basamak) ic += `${secim('basamak', 'Basamak', basamakOlcu(m).n, Object.fromEntries([3, 4, 5, 6, 7, 8, 9, 10].map(n => [n, n])))}${sayi('basamakEn', 'Basamak eni', basamakOlcu(m).en, { min: 250 })}`;
  if (a.cepPay) ic += sayi('cepPay', 'Kapak cebi (net)', cepOlcu(m).net, { min: 40 }) + '<p class="ipucu kisa">Kapakların girdiği yan boşluk. Alacağınız ray takımının föyündeki ölçüyü yazın. Kulp cebe sığmaz; kapaklar bas-aç olur.</p>';
  if (a.acikOlur) ic += secim('acik', 'Kapak', m.acik ? 1 : 0, { 0: 'Kapaklı', 1: 'Kapaksız (giyinme odası)' });
  if (a.musteri) ic += secim('musteri', m.tip === 'gar_ada' ? 'Arka panel' : 'Müşteri paneli', m.musteri === 0 ? 0 : 1, { 1: 'Odanın ortasında var', 0: 'Yok' });
  if (a.perde) ic += secim('perde', 'Ön perde', m.perde ? 1 : 0, { 0: 'Yok', 1: 'Var' });
  if (a.kot && sandikliMi(m)) ic += sayi('kot', 'Oturma tahtası yüksekliği', m.kot || 400, { min: 300 });
  if (a.kot && m.tip === 'duk_resepsiyon') ic += sayi('kot', 'Masa yüksekliği', m.kot || 750, { min: 600 });
  else if (a.kot) ic += sayi('kot', m.tip === 'gen_makyaj' ? 'Masa yüksekliği' : m.tip === 'kua_tezgah' ? 'Tezgah yüksekliği' : 'Dolap yüksekliği', m.kot || (m.tip === 'gen_makyaj' ? 750 : 850), { min: 400 });
  ic += cekBolHtml(m);
  if (oymaParcalari(parcalar(m)).length) ic += `<button type="button" class="tam" data-is="oyma" title="İsim, logo, hazır şekil ya da kendi çiziminiz kapağın ön yüzüne V bıçağıyla açılır">${m.oyma ? 'Oymayı değiştir' : 'Kapağa yazı ya da şekil oy'}</button>`;
  if (a.besikKat) ic += secim('besikKat', 'Yatak yüksekliği', m.besikKat || '', { '': 'Alçak (oturmaya başlayınca)', ust: 'Yüksek (yenidoğan)' });
  if (a.aynali) ic += secim('aynali', 'Ayna', m.aynali ? 1 : 0, { 1: 'Var', 0: 'Yok' });
  if (a.cekmece) ic += secim('cekmece', 'Çekmece', m.cekmece, { 1: '1', 2: '2', 3: '3', 4: '4', 5: '5' });
  if (a.raf) ic += secim('raf', 'Raf', m.raf, { 0: 'Yok', 1: '1', 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' });
  if (a.egik) ic += secim('kapak', 'Kapak', m.kapak ? 1 : 0, { 1: 'Tek kapak (menteşe yüksek yanda)', 0: 'Açık' }) + sayi('alcak', 'Alçak yanın yüksekliği', egikOlcu(m).sol < m.h ? egikOlcu(m).sol : egikOlcu(m).sag, { min: EGIK_EN_AZ }) + `<p class="ipucu kisa">“Yükseklik” yüksek yanın ölçüsüdür. Eğim ${String(Math.round(egikOlcu(m).aci * 10) / 10).replace('.', ',')}°.</p>`;
  if (a.korYon) ic += secim('korYon', m.tip === 'boy_egik' ? 'Alçak taraf' : m.tip.includes('kavis') ? 'Kavis' : /_uc$/.test(m.tip) ? 'Açık uç' : m.tip === 'alt_kose' || m.tip === 'ust_kose' ? 'Kör taraf' : m.tip === 'gen_ranza' || m.tip === 'gen_yuksek' ? 'Merdiven' : m.tip === 'gen_yeryatak' ? 'Açık yan' : m.tip === 'cam_makine' ? 'Katlanan uç' : m.tip === 'pet_yol' ? 'Yükseldiği yön' : 'Köşe', m.korYon, { sol: 'Solda', sag: 'Sağda' });
  if (a.lavabo) {
    ic += secim('lavabo', 'Lavabo', m.lavabo || '', { '': 'Yok', ...Object.fromEntries(Object.entries(LAVABOLAR).map(([k, v]) => [k, v[0]])) });
    if (!m.lavabo) ic += secim('ustu', 'Üstü', m.ustu || '', { '': 'Gövde', ...USTLER });
  }
  if (a.ozel && MOBILYA.test(m.tip) && m.y > 60 && t.sinif !== 'ust') ic += secim('ayakli', 'Taşıma', m.ayakli ? 1 : 0, { 0: 'Duvara asılı', 1: 'Metal ayaklı' });
  if (a.ustu) ic += secim('ustu', 'Üstü', m.ustu || '', { '': 'Gövde', ...USTLER });
  if (a.camRaf) ic += secim('camRaf', 'Raf malzemesi', m.camRaf ? 1 : 0, RAF_MALZEME);
  if (a.icLed) ic += secim('icLed', 'Raf ışığı', m.icLed ? 1 : 0, { 0: 'Yok', 1: 'Açık ve camlı gözlerde LED' });
  if (a.inc) ic += secim('inc', 'Ekran boyu', tvInci(m), { '': 'Özel ölçü', ...Object.fromEntries(Object.entries(TV_INC).map(([i, o]) => [i, `${i}" (${o[0]} × ${o[1]} mm)`])) })
    + (tvInci(m) ? `<p class="ipucu kisa">Yaklaşık ${TV_INC[tvInci(m)][2]} kg, askı vidası ${TV_INC[tvInci(m)][3]} mm. Ölçüler yaygın modellerindir; cihazın kendi ölçüsünü girin.</p>` : '');
  if (a.panel) {
    ic += secim('panelTip', 'Yüzey', m.panelTip || '', { '': 'Düz levha', cita: 'Dikey çıtalı' })
      + (m.panelTip === 'cita' ? sayi('citaEn', 'Çıta eni', m.citaEn || 30, { min: 15 }) + sayi('citaAra', 'Çıta arası', m.citaAra || 15, { min: 5 }) : '')
      + secim('panelBol', 'Yan yana parça', m.panelBol || 0, { 0: 'Otomatik (en çok 1250 mm)', 1: '1', 2: '2', 3: '3', 4: '4' })
      + secim('kablo', 'Kablo deliği', m.kablo === 0 ? 0 : 1, { 1: 'TV arkasında ve altta (Ø60)', 0: 'Yok' })
      + secim('arkaIsik', 'Arka ışık', m.arkaIsik ? 1 : 0, { 0: 'Yok', 1: 'Panelin çevresinde LED' });
  }
  if (a.ozel) ic += secim('onYuz', 'Tek ön yüz', m.onYuz || '', { '': 'Yok (her bölme ayrı)', ...TEK_ON_MODUL });
  if (a.ozel) { // bölme düzeni: alttan üste, her satırda tür ve yükseklik
    const st = ozelListe(m);
    ic += `<p class="ipucu kisa">Bölmeler alttan üste sıralıdır. Yüksekliği boş bırakılanlar kalan yeri eşit paylaşır.${m.onYuz ? ' Bütün bölmeleri tek ön yüz örtüyor; buradaki türler görünmez.' : ''}</p>` + st.map((s, i) =>
      `<div class="satirDuzen"><span>${i + 1}.</span>${s.sutunlar?.length > 1 ? `<button type="button" data-is="tahta" title="Bu sıra yan yana bölünmüş; tasarım tahtasında düzenlenir">Yan yana ${s.sutunlar.length} bölme</button>` : `<select data-a="satir.${i}.tur" aria-label="${i + 1}. bölme türü">${bolmeSecenekleri(m, s, i)}</select>`}${bolmeAdedi(s, i)}
      <input type="number" data-mm="1" data-a="satir.${i}.h" value="${s.h > 0 ? kutuDeger(s.h) : ''}" placeholder="boy: oto" min="0" step="${kutuAdim(10)}" title="Bölme yüksekliği (${birim()}); boş: otomatik" aria-label="${i + 1}. bölme yüksekliği">
      <button class="mini" data-satir-sil="${i}" title="Bölmeyi sil"${st.length < 2 ? ' disabled' : ''}>×</button></div>`).join('')
      + (st.length < 8 ? `<button data-is="satirEkle" class="tam">+ Bölme ekle (üste)</button>` : '');
  }
  const aksBlok = AGACLI.has(m.tip) ? icAksesuarBlok(m) : '';
  if (P.ayar.egim?.duvar && EGIK_OLUR.has(m.tip)) ic += secim('egikKes', 'Eğimli tavanda', m.egikKes ? 1 : 0, { 0: 'Üstü düz', 1: 'Üstü tavana göre eğik kesilir' });
  if (a.donanim) ic += secim('donanim', 'İç donanım', m.donanim || '', { '': 'Yok', ...a.donanim })
    + `<button type="button" class="tam" data-aks-ac="modul" title="Bu dolaba takılabilen ürünleri katalogdan seçer: ürün teklifte kodu ve fiyatıyla yer alır">Katalogdan donanım seç…</button>`;
  if (a.evye) ic += secim('evye', 'Evye', m.evye || 'tek', EVYELER) + secim('evyeMat', 'Evye malzemesi', m.evyeMat || 'inox', { inox: 'Paslanmaz çelik', granit: 'Granit (siyah)', gri: 'Granit (gri)', krem: 'Granit (krem)', beyaz: 'Seramik (beyaz)' })
    + secim('bataryaRenk', 'Batarya', m.bataryaRenk || '', BATARYA_RENK);
  if (a.ocak) ic += secim('ocakTip', 'Ocak', m.ocakTip || 'gaz4', OCAKLAR) + (m.ocakTip !== 'yok' ? secim('ocakRenk', 'Ocak rengi', m.ocakRenk || '', OCAK_RENK) : '');
  if (a.bulTip) ic += secim('bulTip', 'Makine', m.bulTip || '', { '': 'Yarım ankastre (kumandası açıkta)', tam: 'Tam ankastre (önü boydan boya kapak)', solo: 'Solo (kendi kapağıyla)' });
  if (a.makTip) ic += secim('makTip', 'Makine', m.makTip || '', { '': 'Çamaşır makinesi', kurutma: 'Kurutma makinesi' });
  if (a.siseTip) ic += secim('siseTip', 'Önü ve içi', m.siseTip || '', { cek: 'Çekmeli şişelik (kapağı öne çekilir)', kapak: 'Menteşeli kapak, içi raflı', '': 'Açık, raflı' });
  if (a.firinStil) ic += secim('firinStil', 'Fırın görünümü', m.firinStil || 'siyah', CIHAZ_STIL);
  if (a.mikroStil) ic += secim('mikroStil', a.firinStil ? 'Üst cihaz görünümü' : 'Cihaz görünümü', m.mikroStil || '', { '': a.firinStil ? 'Fırınla aynı' : 'Siyah cam', ...CIHAZ_STIL });
  if (a.davTip) ic += secim('davTip', 'Davlumbaz', m.davTip || 'baca', { baca: 'Bacalı (ince gövde)', kutu: 'Kutu gövde', cam: 'Siyah camlı', gomme: 'Gömme (dolap içinde)' });
  if (a.buzTip) ic += secim('buzTip', 'Buzdolabı', m.buzTip || 'alt', { alt: 'Dondurucu altta', ust: 'Dondurucu üstte', tek: 'Tek kapılı', cift: 'Gardırop tipi (çift kapı)', fransiz: 'Çift kapı + alt çekmece' });
  if (a.kule) ic += secim('kule', 'Cihazlar', m.kule || 'ikili', { ikili: 'Fırın + mikrodalga', firin: 'Yalnız fırın', cift: 'Çift fırın' });
  if (a.cihazRenk) ic += secim('cihazRenk', 'Cihaz rengi', m.cihazRenk || '', { '': 'Varsayılan', ...Object.fromEntries(Object.entries(CIHAZ_RENK).map(([k, v]) => [k, v[0]])) });
  const cihazlar = modulCihazlari(m, AGACLI.has(m.tip) ? ozelYerlesim(m).hucreler : []);
  if (m.tip === 'nis') ic += sayi('derin', 'Niş derinliği', m.derin || 150, { min: 50 });
  if (a.kapiTip) ic += secim('kapiTip', 'Kapı tipi', m.kapiTip || 'ic', { ic: 'İçe açılan', cift: 'Çift kanat (içe)', dis: 'Dışa açılan', surgu: 'Sürgülü', balkon: 'Balkon kapısı (camlı)' });
  if (a.kapiModel) ic += secim('kapiModel', 'Kanat modeli', m.kapiModel || 'duz', { duz: 'Düz', panelli: 'Panelli (tablalı)', camli: 'Camlı' });
  if (kapiYapilir(m)) { // iç kapı: atölyede yapılıyorsa kasa ve pervaz ölçüleri (ickapi.js)
    const A = kapiAyari(m), O = kapiOlcu(m);
    ic += secim('kapiYap', 'Bu kapıyı', kapiYapMi(m) ? 1 : 0, { 0: 'Biz yapmıyoruz (yalnız çizim)', 1: 'Biz yapıyoruz' });
    if (kapiYapMi(m)) ic += sayi('duvarK', 'Duvar kalınlığı (sıvalı)', A.duvarK, { min: 60 }) + sayi('pervazEn', 'Pervaz eni', A.en, { min: 40 }) + secim('pervazYuz', 'Pervaz', A.yuz, { 2: 'Duvarın iki yüzünde', 1: 'Yalnız bu yüzde' }) + secim('pervazBir', 'Pervaz köşesi', A.gonye ? '' : 'duz', { '': '45° gönye', duz: 'Düz birleşim' })
      + secim('kapiLevha', 'Kasa ve pervaz levhası', A.levha, Object.fromEntries(KAPI_LEVHA.map(k => [k, k]))) + sayi('kopuk', 'Köpük payı (her yanda)', A.pay, { min: 0, step: 1 })
      + ((m.kapiModel || 'duz') === 'duz' ? secim('kanatYap', 'Kanat', A.atolye ? 'atolye' : '', { '': 'Hazır alınır', atolye: 'Atölyede yapılır' }) : '')
      + `<p class="ipucu kisa">Yukarıdaki en ve yükseklik duvardaki boşluktur. Kanat ${O.adet > 1 ? O.adet + ' × ' : ''}${Math.round(O.kanatEn)} × ${Math.round(O.kanatBoy)} mm, net geçiş ${Math.round(O.gecis)} mm.</p><button type="button" class="tam" data-is="kapiListe">Kapı listesini aç</button>`;
  }
  if (a.pencereTip) ic += secim('pencereTip', 'Pencere', m.pencereTip || 'cift', { cift: 'Çift kanat', tek: 'Sabit (tek cam)', uc: 'Üç bölmeli', surme: 'Sürme' })
    + secim('perde', 'Perde', m.perde || '', { '': 'Yok', stor: 'Stor', jaluzi: 'Jaluzi', tul: 'Tül (yere kadar)' })
    + secim('denizlik', 'Denizlik', m.denizlik ? 1 : 0, { 0: 'Yok', 1: 'Mermer denizlik' });
  if (ic) h += `<div class="blok"><h3>İç düzen</h3>${ic}</div>`;
  if (cihazlar.length) h += `<div class="blok"><h3>Cihazın fotoğrafı</h3><p class="ipucu kisa">Müşterinin kendi cihazını göstermek için ${cihazlar.some(c => c === 'ocak' || c === 'evye') ? 'önden (ocak ve evyede üstten) ' : 'önden '}çekilmiş bir fotoğraf ya da ürün resmi seçin; kenarındaki düz boşluk kırpılır, cihazın yüzüne oturtulur.</p>`
    + cihazlar.map(c => { const var_ = fotoGecerli(m.cihazFoto?.[c]); return `<div class="cihazFoto">${var_ ? `<img src="${m.cihazFoto[c]}" alt="${CIHAZ_ADI[c]} fotoğrafı">` : ''}<label class="dugmeGibi">${CIHAZ_ADI[c]}: ${var_ ? 'değiştir…' : 'fotoğraf seç…'}<input type="file" accept="image/png,image/jpeg,image/webp" data-cihaz-foto="${c}"></label>${var_ ? `<button type="button" class="mini" data-cihaz-foto-sil="${c}" title="Fotoğrafı kaldır" aria-label="${CIHAZ_ADI[c]} fotoğrafını kaldır">×</button>` : ''}</div>`; }).join('') + '</div>';
  h += aksBlok + birimMetin(kertikBlok(m)) + panelBlok([m]);
  if (m.tip === 'kapi' || m.tip === 'pencere') { // doğrama ve kanat rengi
    h += `<div class="blok"><h3>Renk</h3>` + ozelRenk('dogramaRenk', m.tip === 'kapi' ? 'Kasa' : 'Doğrama', m.dogramaRenk, SABIT.dograma)
      + (m.tip === 'kapi' && m.kapiTip !== 'balkon' ? ozelRenk('kanatRenk', 'Kanat', m.kanatRenk, SABIT.ahsap) : '') + `</div>`;
  }
  if (a.kapakRenk || a.govdeRenk) {
    let ek = '';
    if (a.kapakRenk) ek += ozelRenk('kapakRenk', 'Kapak', m.kapakRenk, t.sinif === 'ust' ? P.renk.ustKapak : P.renk.kapak);
    if (a.govdeRenk) ek += ozelRenk('govdeRenk', 'Gövde', m.govdeRenk, P.renk.govde);
    if (['alt', 'ust', 'boy'].includes(t.sinif)) { // malzeme türü: bu dolap projenin türünden ayrı kesilir (kesim listesi, plan, maliyet, CNC)
      const U = uretimAyari(P), tur = (liste, proje) => ({ '': `Proje ayarı (${proje})`, ...Object.fromEntries(liste.map(x => [x, x])) });
      ek += (a.govdeRenk ? secim('govdeMalzeme', 'Gövde levhası', URETIM_SECENEK.govde.includes(m.govdeMalzeme) ? m.govdeMalzeme : '', tur(URETIM_SECENEK.govde, U.govde)) : '')
        + (a.kapakRenk ? secim('kapakMalzeme', 'Kapak levhası', URETIM_SECENEK.kapak.includes(m.kapakMalzeme) ? m.kapakMalzeme : '', tur(URETIM_SECENEK.kapak, U.kapak)) : '');
    }
    mlz = malzemeBlok([m], m, ek);
  }
  if (a.kulp) klp = kulpBlok([m], m);
  if (m.tip === 'not_yazi') h += `<div class="blok"><h3>Yazı</h3>${metin('not', 'Not', m.not, 'Çizimde, teknik çizimde ve DXF’te görünür')}</div>`;
  if (!['yapi', 'dekor'].includes(t.sinif)) h += t.sinif === 'tesisat' ? `<div class="blok"><h3>Not</h3>${metin('not', 'Ne için', m.not, 'Tesisat planında görünür, ör. Fırın, ayrı hat')}</div>` : `<div class="blok"><h3>Not</h3>${metin('not', 'Modül notu', m.not, 'Listede ve ayrıntı kartında görünür')}</div>`;
  if (['alt', 'ust', 'boy'].includes(t.sinif)) { const oneri = modulKodu({ ...m, adk: '' }); h += `<div class="blok"><h3>Çizim kütüphanesi</h3>${metin('adk', 'Modül kodu', m.adk, oneri ? 'Otomatik: ' + oneri : 'Öneri yok: kütüphane listesinden yazın')}</div>`; }
  const parcaSayisi = parcalar(m).filter(p => p.tur === 'govde' || p.tur === 'kapak').length;
  h += `<p class="parca">${t.sinif === 'yapi' ? 'Oda öğesi: dolaplar bununla çakışamaz.' : t.sinif === 'dekor' ? 'Dekor öğesi: yalnızca sunum içindir.'
    : t.sinif === 'tesisat' ? 'Tesisat noktası: teknik çizimde ölçüleriyle görünür.' : parcaSayisi + ' parça'}</p>
    ${m.tip === 'buzdolabi' && m.duvar !== 'ada' ? '<button data-is="buzKabin" class="tam ana" title="Buzdolabının iki yanına boydan yanak, üstüne dolap koyar">Yanaklarını ve üst dolabını ekle</button>' : ''}
    ${m.tip === 'boy_firin' ? '<button data-is="kuleCevir" class="tam ana" title="Cihazların altındaki ve üstündeki bölmeleri çekmece, kapak, raf ya da tepsilik yapabilmeniz için dolabı bölmeli dolaba çevirir">Bölmelerini düzenle (çekmece, kapak, raf)</button>' : ''}
    ${m.tip === 'buzdolabi' ? '<button data-is="buzUstu" class="tam" title="Buzdolabının üstünü genel yüksekliğe kadar dolapla kapatır; dolap varsa ölçüsünü hizalar">Üstüne dolap ekle</button>' : ''}
    ${odayaTasiHtml()}
    ${cevrilirMi(m) ? `<button data-is="tahta" class="tam ana" title="${ozelMi(m) ? 'Bölmeleri çizerek düzenler; teknik resmini verir' : 'Dolabı özel modüle çevirip bölmelerini çizerek düzenler (çizime uygulayınca)'}">Tasarım tahtasında aç</button>` : ''}
    ${['yapi', 'dekor', 'tesisat'].includes(t.sinif) ? '' : '<button data-is="kaydet" class="tam" title="Bu modülü ayarlarıyla kütüphanenize ekler; başka projelerde de kullanabilirsiniz">Kütüphaneme kaydet</button>'}`;
  if ((t.sinif === 'ust' || t.sinif === 'boy') && m.duvar !== 'ada' && !PANEL_TIP.has(m.tip)) h += `<button type="button" class="tam" data-tac-ac="1" title="Üst ve boy dolapların üstünde dönen taç: modelini ve rengini seçin">Taç: ${P.ayar.kornis ? kacis(tacAyari(P).ad) : 'yok, seç…'}</button>`;
  const sekme = ozSekmeler('Ölçü', mlz, klp);
  kap.innerHTML = `<h2>${t.ad}${gozHtml()}</h2>${sorun.length ? `<p class="sorun">⚠ ${sorun.join(', ')}</p>` : ''}${sekme}` + ozKisim('olcu', birimMetin(h), sekme) + ozKisim('malzeme', mlz, sekme) + ozKisim('kulp', klp, sekme)
    + '<div class="dugmeler"><button data-is="kopyaTasi" title="Kopyayı tıkladığınız duvara ya da zemine koyar (K)">Başka yere kopyala</button><button data-is="cogalt" title="Yanındaki boş yere kopyalar (Ctrl D)">Çoğalt</button><button data-is="sil" class="tehlike">Sil</button></div>';
}

// Özel modülün bölme listesi (kopya): değişiklikler bunun üzerinde yapılıp modüle yazılır
// Satırın türü: ön yüz türleri, kapak arkası düzenler ve ankastre cihazlar. Değer 'd.…' cihaz bölmesi, 'k.…' kapağın arkasındaki düzendir
const BOLME_CIHAZ = { firin: ['Fırın', 595], mikro: ['Mikrodalga', 390], kahve: ['Kahve makinesi', 460] };
const BOLME_IC = { cekmece: 'Kapak, içinde gizli çekmece', tepsi: 'Kapak, içinde tepsilik (dikmeli)', tepsicek: 'Kapak, gizli çekmece ve altında tepsilik' };
const bolmeDegeri = s => s.sutunlar?.length === 1 ? 'k.tepsicek' : BOLME_CIHAZ[s.don] && s.tur === 'acik' ? 'd.' + s.don : BOLME_IC[s.don] && s.tur === 'kapak1' ? 'k.' + s.don : s.tur;
function bolmeSecenekleri(m, s) {
  const d = bolmeDegeri(s), o = (k, v) => `<option value="${k}"${k === d ? ' selected' : ''}>${v}</option>`, derin = m.d >= 400 && m.w >= 400;
  return Object.entries(OZEL_TURLER).map(([k, v]) => o(k, v)).join('')
    + (derin || d.startsWith('k.') ? `<optgroup label="Kapak arkası">${Object.entries(BOLME_IC).map(([k, v]) => o('k.' + k, v)).join('')}</optgroup>` : '')
    + (derin || d.startsWith('d.') ? `<optgroup label="Ankastre cihaz">${Object.entries(BOLME_CIHAZ).map(([k, v]) => o('d.' + k, v[0])).join('')}</optgroup>` : '');
}
// Satırın adedi: çekmecede çekmece, gizli çekmecede iç çekmece, kapaklı ve açık gözde raf sayısı
function bolmeAdedi(s, i) {
  const d = bolmeDegeri(s), tip = s.sutunlar?.length ? '' : d === 'cekmece' ? 'adet' : d === 'k.cekmece' ? 'donAdet' : /\./.test(d) || s.don || s.aks?.length || ['duser', 'kalkar'].includes(d) ? '' : 'raf';
  if (!tip) return '<i></i>';
  const v = Number(s[tip]) || (tip === 'raf' ? 0 : 1), son = tip === 'raf' ? 6 : 5, ad = tip === 'raf' ? 'raf' : 'çekmece';
  return `<select data-a="satir.${i}.${tip}" title="${ad === 'raf' ? 'Raf' : 'Çekmece'} sayısı" aria-label="${i + 1}. bölmenin ${ad} sayısı">${Array.from({ length: son + (tip === 'raf' ? 1 : 0) }, (_, j) => j + (tip === 'raf' ? 0 : 1)).map(n => `<option value="${n}"${n === v ? ' selected' : ''}>${n} ${ad}</option>`).join('')}</select>`;
}
function bolmeTurVer(s, v) { // s: satır (kopyası); yüksekliği korunur, cihazda alışılmış yükseklik verilir
  const cihazdi = bolmeDegeri(s).startsWith('d.'), icti = bolmeDegeri(s).startsWith('k.'), [on, k] = v.split('.');
  if (cihazdi || icti || k) { delete s.don; delete s.donAdet; delete s.sutunlar; delete s.onYuz; }
  if (k) { delete s.aks; delete s.aski; s.raf = 0; }
  if (on === 'd') { s.tur = 'acik'; s.don = k; s.h = BOLME_CIHAZ[k][1]; }
  else if (on === 'k') {
    s.tur = 'kapak1';
    if (k === 'tepsicek') { s.onYuz = 'kapak1'; s.sutunlar = [{ tur: 'acik', satirlar: [{ tur: 'acik', don: 'tepsi' }, { tur: 'acik', don: 'cekmece', donAdet: 1, h: 190 }] }]; if (s.h > 0 && s.h < 560) s.h = 720; }
    else { s.don = k; if (k === 'cekmece') s.donAdet = 2; }
  } else { if (cihazdi) s.h = 0; s.tur = v; }
}
// Cihaz fotoğrafı: kenarındaki tek renk boşluk kırpılır, en çok 512 piksele küçültülür (proje dosyası şişmesin), projeye gömülür
function cihazFotoYukle(dosya, tur) {
  const m = seciliModul();
  if (!dosya || !m) return;
  if (!/^image\/(png|jpeg|webp)$/.test(dosya.type)) return bildir('JPG, PNG ya da WebP resim seçin.');
  const im = new Image(), adres = URL.createObjectURL(dosya);
  im.onerror = () => { URL.revokeObjectURL(adres); bildir('Resim açılamadı.'); };
  im.onload = () => {
    URL.revokeObjectURL(adres);
    const on = Math.min(1, 1200 / Math.max(im.width, im.height)), W = Math.max(1, Math.round(im.width * on)), H = Math.max(1, Math.round(im.height * on)), c = document.createElement('canvas');
    c.width = W; c.height = H;
    const g = c.getContext('2d', { willReadFrequently: true });
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.drawImage(im, 0, 0, W, H);
    const p = g.getImageData(0, 0, W, H).data, f = i => Math.abs(p[i] - p[0]) + Math.abs(p[i + 1] - p[1]) + Math.abs(p[i + 2] - p[2]) > 40;
    let x0 = W, x1 = -1, y0 = H, y1 = -1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (f((y * W + x) * 4)) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 - x0 < W * 0.2 || y1 - y0 < H * 0.2) { x0 = 0; y0 = 0; x1 = W - 1; y1 = H - 1; }
    const w = x1 - x0 + 1, h = y1 - y0 + 1, k = Math.min(1, 512 / Math.max(w, h)), s = document.createElement('canvas');
    s.width = Math.max(1, Math.round(w * k)); s.height = Math.max(1, Math.round(h * k));
    s.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, s.width, s.height);
    const veri = s.toDataURL('image/jpeg', 0.82);
    if (!fotoGecerli(veri)) return bildir('Resim kullanılamadı.');
    degistir(() => { const o = P.moduller.find(q => q.id === m.id); if (o) o.cihazFoto = { ...(o.cihazFoto || {}), [tur]: veri }; });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
  };
  im.src = adres;
}
// Buzdolabı kabini: iki yanında boydan yanak, üstünde dolap. id verilirse o buzdolabının çevresine kurulur, verilmezse yenisi eklenir
const BUZ_HAVA = 10, BUZ_UST = 20; // buzdolabının iki yanında ve üstünde kalan boşluk (mm)
function buzKabini(id = null) {
  const hat = Math.min(UST_HAT, P.oda.h - (P.ayar.asmaTavan ? 150 : 0)), K = panelAyar.kalin || KAPAK_K, var_ = id ? P.moduller.find(o => o.id === id) : null, b = var_ ? { ...var_ } : modulSablonu('buzdolabi');
  const en = b.w + 2 * BUZ_HAVA + 2 * K, ustBoy = hat - b.h - BUZ_UST, derin = Math.max(300, Math.min(b.d, 600));
  if (var_ && b.duvar === 'ada') return bildir('Kabin duvara dayalı buzdolabının çevresine kurulur.');
  const ustler = var_ ? P.moduller.filter(o => o.id !== id && o.duvar === b.duvar && o.y >= b.h - 20 && o.x < b.x + b.w - 5 && o.x + o.w > b.x + 5) : []; // üstünde duran dolap kabinin dolabıyla değişir
  const eskiUst = ustler.length === 1 && ustler[0].tip === 'ust_buzustu' ? ustler[0] : null, oteki = P.moduller.filter(o => o !== var_ && o !== eskiUst), kutu = { ...modulSablonu('boy_kiler'), w: en, h: hat, d: derin + KAPAK_K, duvar: b.duvar };
  let x0 = null;
  if (var_) {
    const ar = bosAraliklar(b.duvar, { oda: P.oda, moduller: oteki }, { ...kutu, x: b.x, y: 0 }).find(([a, c]) => a <= b.x + 1 && c >= b.x + b.w - 1);
    if (!ar || ar[1] - ar[0] < en) return bildir(`Kabin için duvarda ${olcB(en)} boşluk gerekiyor; buzdolabının bulunduğu yerde ${olcB(ar ? ar[1] - ar[0] : 0)} var. Yanındaki dolabı kaydırın ya da daraltın.`);
    x0 = Math.round(Math.max(ar[0], Math.min(ar[1] - en, b.x - BUZ_HAVA - K)));
  } else {
    kutu.duvar = b.duvar = hedefDuvar === 'ada' ? 'arka' : hedefDuvar;
    const yer = bosaOturt(P, kutu, kutu.duvar);
    if (!yer || yer.duvar !== undefined && yer.duvar === 'ada') return bildir(`Buzdolabı kabini için ${olcB(en)} boş yer bulunamadı.`);
    secenekUygula(kutu, yer); b.duvar = kutu.duvar; x0 = Math.round(kutu.x);
  }
  degistir(() => {
    const ortak = { duvar: b.duvar, kulp: b.kulp || P.ayar.kulp || 'cubuk' }, yanak = x => ({ ...yeniModul('panel_yan'), ...ortak, kulp: 'yok', x, y: 0, w: K, h: hat, d: derin + KAPAK_K });
    const bz = var_ || b; bz.x = x0 + K + BUZ_HAVA; bz.duvar = b.duvar;
    const l = [yanak(x0), bz, yanak(x0 + en - K)];
    if (ustBoy >= 150) l.push({ ...(eskiUst || yeniModul('ust_buzustu')), ...ortak, x: x0 + K, y: b.h + BUZ_UST, w: en - 2 * K, h: ustBoy, d: derin, kapak: en - 2 * K >= 600 ? 2 : 1 });
    P.moduller = [...P.moduller.filter(o => o !== var_ && o !== eskiUst), ...l];
    secili = bz.id; secililer = new Set(l.map(o => o.id)); // hepsi birlikte seçilir: birlikte kaydırılır
  });
  document.body.classList.remove('sayfa-tam');
  bildir('Buzdolabı kabini kuruldu: iki yanak' + (ustBoy >= 150 ? ', üst dolap' : '') + '. Hepsi birlikte seçili; birlikte kaydırabilirsiniz.');
}
const ozelListe = m => (Array.isArray(m.satirlar) && m.satirlar.length ? m.satirlar : [{ tur: 'kapak1' }]).map(s => ({ ...s }));
function satirDegistir(fn) {
  const m = seciliModul();
  if (!m) return;
  degistir(() => { const st = ozelListe(m); fn(st); m.satirlar = st; });
  $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
}

const ozelRenk = (id, etiket, deger, varsayilan) =>
  `<label class="alan renk"><span>${etiket}</span><input type="color" data-a="${id}" value="${deger || varsayilan}">
   ${deger ? `<button class="mini" data-sifirla="${id}" title="Proje rengine dön">↺</button>` : '<em>proje</em>'}</label>`;

function alanOku(m, a) {
  if (a === 'solBosluk' || a === 'sagBosluk') { const b = yanBosluk(m); return b ? (a === 'solBosluk' ? b.sol : b.sag) : 0; }
  return m[a];
}

// Duvar modülünün iki yanındaki boşluk: en yakın komşuya ya da duvar ucuna uzaklık (aynı kot ve derinlikte)
function yanBosluk(m) {
  if (m.duvar === 'ada') return null;
  const ar = bosAraliklar(m.duvar, { oda: P.oda, moduller: P.moduller.filter(o => o.id !== m.id) }, m)
    .find(([a, b]) => a <= m.x + 0.6 && b >= m.x + m.w - 0.6);
  return ar ? { a: ar[0], b: ar[1], sol: Math.round(m.x - ar[0]), sag: Math.round(ar[1] - m.x - m.w) } : null;
}

// Çoklu seçimde hizalama: birincil seçimin duvarındaki seçili modüller üzerinde çalışır
function hizala(is) {
  const ana = seciliModul();
  if (!ana) return;
  // yalnızca birincil seçimle aynı duvarda ve aynı sırada (kotları kesişen) olanlar: alt ve üst sıra karışmasın
  const grup = seciliModuller().filter(o => o.duvar === ana.duvar && o.duvar !== 'ada' && o.y < ana.y + ana.h && o.y + o.h > ana.y)
    .sort((a, b) => a.x - b.x);
  if (is === 'altHizala' || is === 'ustHizala') {
    return degistir(() => { for (const o of seciliModuller()) o.y = is === 'altHizala' ? ana.y : ana.y + ana.h - o.h; });
  }
  if (grup.length < 2) { alert('Bu işlem için aynı duvarda en az iki modül seçin.'); return; }
  if (is === 'bitistir') {
    return degistir(() => { let x = grup[0].x; for (const o of grup) { o.x = Math.round(x); x += o.w; } });
  }
  if (is === 'dagit') {
    if (grup.length < 3) { alert('Eşit dağıtmak için aynı duvarda en az üç modül seçin.'); return; }
    const son = grup[grup.length - 1], aralik = (son.x + son.w - grup[0].x - grup.reduce((t, o) => t + o.w, 0)) / (grup.length - 1);
    if (aralik < 0) { alert('Modüller bu aralığa sığmıyor; önce iki uçtaki modülü birbirinden uzaklaştırın.'); return; }
    degistir(() => { let x = grup[0].x; for (const o of grup) { o.x = Math.round(x); x += o.w + aralik; } });
  }
}

let denetimAcik = false, denDuzelt = new Map(); // denDuzelt: uyarı sırası → tek dokunuşluk düzeltme (denetimduzelt.js)
function denetimCiz(den) {
  const uyari = den.maddeler.filter(m => m.tur === 'uyari').length;
  const b = $('#denetimAc');
  b.textContent = uyari ? `Denetim: ${uyari} öneri` : 'Denetim: uygun';
  b.classList.toggle('sorunlu', uyari > 0);
  b.setAttribute('aria-expanded', denetimAcik);
  const kap = $('#denetim');
  kap.hidden = !denetimAcik;
  if (!denetimAcik) return;
  const im = { uyari: '⚠', iyi: '✓', bilgi: 'ℹ' };
  denDuzelt = duzeltmeler(P, den.maddeler); projeAyarla(P.ayar);
  kap.innerHTML = `<ul>${den.maddeler.map((m, i) =>
    `<li class="d-${m.tur}"${m.id ? ` data-sec="${m.id}" tabindex="0" role="button"` : ''}><i>${im[m.tur]}</i><span>${birimMetin(m.mesaj)}${denDuzelt.has(i) ? ` <button type="button" class="mini" data-duzelt="${i}">${birimMetin(denDuzelt.get(i).yazi)}</button>` : ''}</span></li>`).join('')}</ul>
    <label class="onay duz"><input id="ucgen" type="checkbox"${gorunum.ucgen ? ' checked' : ''}${den.ucgen ? '' : ' disabled'}> Çalışma üçgenini çizimde göster</label>
    <p class="ipucu kisa">Öneriler yaygın tasarım ölçülerine dayanır; çizimi engellemez.</p>`;
}

function ozetCiz() {
  const say = s => P.moduller.filter(m => TANIM[m.tip].sinif === s).length;
  $('#ozet').textContent = `${P.moduller.length - say('yapi') - say('dekor') - say('tesisat')} modül · ${say('alt')} alt · ${say('ust')} üst · ${say('boy')} boy · oda ${olc(P.oda.w)} × ${olc(P.oda.d)} × ${olcB(P.oda.h)}`;
  $('#birimDugme').textContent = birim();
}

// ---- Olaylar ------------------------------------------------------------------------------

function alanDegisti(el) {
  const a = el.dataset.a;
  if (el.type === 'color') return; // renkleri renkCanli yönetir (canlı önizleme + tek geri alma adımı)
  if (a.startsWith('bilgi.')) return degistir(() => { P.bilgi = { ...(P.bilgi || {}), [a.slice(6)]: el.value.trim().slice(0, 200) }; });
  if (a === 'toplu.govdeMalzeme' || a === 'toplu.kapakMalzeme') { // seçili dolapların hepsine aynı malzeme türü
    if (el.value !== 'ayni') degistir(() => { for (const m of seciliModuller()) if (['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif)) m[a.slice(6)] = el.value; });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
    return;
  }
  let v = el.type === 'number' ? (el.dataset.mm ? kutudan(el.value) : Number(el.value)) : el.value;
  if (el.type === 'number' && (!Number.isFinite(v) || (el.dataset.mm ? Number(el.value) : v) < Number(el.min || 0))) { if (Number.isFinite(v)) bildir(`En az ${el.min}${el.dataset.mm ? ' ' + birim() : ''} yazılabilir.`); $('#ozellik').dataset.id = ''; guncelle(); return; }
  if (a === 'birim') { birimDegis(v); return; }
  if (a.startsWith('oda.')) return degistir(() => { P.oda[a.slice(4)] = v; });
  if (a.startsWith('renk.')) return degistir(() => { P.renk[a.slice(5)] = v; if (a === 'renk.tezgah' && P.ayar.tezgahSec) { delete P.ayar.tezgahSec; $('#oda').dataset.yenile = '1'; } });
  if (a === 'hazir') {
    const g = GORUNUMLER[v];
    if (!g) return;
    degistir(() => { Object.assign(P.renk, g.renk); P.desen = { ...(P.desen || {}), ...g.desen }; delete P.ayar.tezgahSec; $('#oda').dataset.yenile = '1'; });
    document.activeElement?.blur(); odaCiz();
    return;
  }
  if (a.startsWith('desen.')) return degistir(() => { P.desen = { ...(P.desen || {}), [a.slice(6)]: v }; if (a === 'desen.zemin') $('#oda').dataset.yenile = '1'; if (a === 'desen.tezgah' && P.ayar.tezgahSec) { delete P.ayar.tezgahSec; $('#oda').dataset.yenile = '1'; } });
  if (a === 'ayar.asmaTavan') { // asma tavana sığmayan dolaplar aynı adımda kısaltılır
    let s = null;
    degistir(() => { P.ayar.asmaTavan = Number(v); if (Number(v)) s = cakismalariGider(P); });
    if (s?.toplam) setTimeout(() => alert(giderOzeti(s)), 30);
    return;
  }
  if (a === 'ayar.tezgahKenar') return degistir(() => { P.ayar.tezgahKenar = v; });
  if (a === 'ayar.supurgelik') return degistir(() => { P.ayar.supurgelik = Number(v); $('#oda').dataset.yenile = '1'; }); // renk kutusu görünsün ya da gizlensin
  if (['ayar.led', 'ayar.ledBaza', 'ayar.kornis', 'ayar.bant', 'ayar.adaPanel', 'ayar.adaBar', 'ayar.tezgahSup'].includes(a)) return degistir(() => { P.ayar[a.slice(5)] = Number(v); });
  if (a === 'ayar.kapakModel') return degistir(() => { P.ayar.kapakModel = v; });
  if (a === 'ayar.camTur' || a === 'ayar.camYuzey' || a === 'ayar.camAl') return degistir(() => { P.ayar.cam = { ...camAyari(P.ayar), [{ camTur: 'tur', camYuzey: 'yuzey', camAl: 'al' }[a.slice(5)]]: v }; });
  if (a.startsWith('egim.')) { // eğimli tavan: duvar seçimi ve iki ölçü
    let s = null;
    degistir(() => {
      const e = { duvar: '', dusuk: 1400, mesafe: 2000, ...(P.ayar.egim || {}) };
      e[a.slice(5)] = v;
      P.ayar.egim = e.duvar ? e : null;
      $('#oda').dataset.yenile = '1';
      if (P.ayar.egim) s = cakismalariGider(P); // eğime sığmayan dolaplar aynı adımda kısaltılır, taşınır ya da kaldırılır
    });
    if (s?.toplam) setTimeout(() => alert(giderOzeti(s)), 30);
    return;
  }
  if (a === 'panelBicim' || a === 'panelKavis') { panelAyar = { ...panelAyar, ...(a === 'panelBicim' ? { bicim: v === 'kavis' ? 'kavis' : 'duz' } : { kavis: Math.max(60, Math.min(900, Math.round(v) || 300)) }) }; try { localStorage.setItem('kurgu.panel.v1', JSON.stringify(panelAyar)); } catch { /* depolama kapalı olabilir */ } ozellikCiz(uyarilar(P)); return; }
  if (a === 'panelKalin') { panelAyar = { ...panelAyar, kalin: Math.max(3, Math.min(100, Math.round(v))) }; try { localStorage.setItem('kurgu.panel.v1', JSON.stringify(panelAyar)); } catch { /* depolama kapalı olabilir */ } return; }
  if (a === 'ayar.kertme') return degistir(() => { const g = Math.min(100, v); P.ayar.kertmePay = { x: g, y: g, z: g }; $('#ozellik').dataset.id = ''; });
  if (a === 'ayar.arasi') return degistir(() => { P.ayar.arasi = Number(v); $('#oda').dataset.yenile = '1'; });
  if (a === 'ayar.kulp') return degistir(() => { if (v === 'gola') golaHazirla(P); P.ayar.kulp = v; for (const m of P.moduller) m.kulp = v; $('#ozellik').dataset.id = ''; });
  if (a === 'odayaTasi') { if (v !== '') odayaTasi(Number(v)); return; }
  const m = seciliModul();
  if (!m) return;
  if (['kapak', 'cekmece', 'raf', 'rot', 'bolme', 'acik', 'basamak', 'egikKes', 'denizlik', 'kalkar', 'ayakli', 'icLed', 'camRaf', 'panelBol', 'kablo', 'aynali', 'arkaIsik', 'musteri', 'perde', 'citaEn', 'citaAra', 'supurge', 'pervaz', 'yatakKal', 'merYer', 'dosEn', 'dosSira'].includes(a)) v = Number(v);
  if ((a === 'yatakYon' || a === 'yatakKal') && duvarYatakMi(m)) { // yatağın ölçüsü aynı kalır, dolap ona uyar
    degistir(() => { const o = yatakOlcusu(m); if (a === 'yatakKal') m.yatakKal = Math.max(80, Math.min(400, v || 200)); else if (v !== (m.yatakYon || '')) { m.yatakYon = v; yatakOlcuVer(m, yatakSecenekleri(m).includes(o) ? o : '90x200'); } m.d = Math.max(m.d, Math.ceil(duvarYatakDerin(m) / 10) * 10); });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return;
  }
  if (a === 'disMekan') { degistir(() => disYap(m, v === '1')); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a === 'lamTip') { degistir(() => { const pay = Math.max(0, m.d - lambriDerin(m)); m.lamTip = v; m.d = lambriDerin(m) + pay; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a === 'sirtlik') { degistir(() => { const kot = oturmaKotu(m); m.sirtlik = Number(v); m.h = m.sirtlik ? kot + 420 : kot; m.kot = kot; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a === 'camRaf') return degistir(() => { m.camRaf = v; for (const o of AGACLI.has(m.tip) ? ozelYerlesim(m).hucreler : []) delete bolmeDugumu(m, o.yol)?.camRaf; }); // bütün bölmelere
  if (a === 'yatakOlcu') { if (v) degistir(() => yatakOlcuVer(m, v)); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a === 'inc') { if (v) degistir(() => tvOlcuVer(m, v)); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a === 'panelTip' && v !== (m.panelTip || '')) { // çıta bir levha kalınlığı ekler; arkadaki altlık payı aynı kalır
    degistir(() => { m.d = Math.max(KAPAK_K, m.d + (v === 'cita' ? KAPAK_K : -KAPAK_K)); m.panelTip = v; });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return;
  }
  if (a === 'kertmeYok') { degistir(() => { if (Number(v)) m.kertmeYok = 1; else delete m.kertmeYok; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return; }
  if (a.startsWith('kertme.')) { degistir(() => { m.kertmePay = { ...kertmePayi(m, P), [a.slice(7)]: Math.min(100, v) }; }); $('#ozellik').dataset.id = ''; return; }
  if (a === 'solBosluk' || a === 'sagBosluk') {
    const b = yanBosluk(m);
    if (b) degistir(() => { m.x = Math.round(a === 'solBosluk' ? b.a + v : b.b - m.w - v); });
    return;
  }
  if (a.startsWith('satir.')) { // özel modülün bölme düzeni
    const [, i, alan] = a.split('.');
    degistir(() => { const st = ozelListe(m); if (alan === 'h') st[i].h = v > 0 ? Math.round(v) : 0; else if (['adet', 'donAdet', 'raf'].includes(alan)) st[i][alan] = Number(v); else bolmeTurVer(st[i], v); m.satirlar = st; });
    if (el.tagName === 'SELECT') { $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); }
    return;
  }
  if (a.startsWith('cekBol.')) {
    degistir(() => { const d = [...(m.cekBol || [])]; d[Number(a.slice(7))] = v || null; if (d.some(Boolean)) m.cekBol = d; else delete m.cekBol; });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
    return;
  }
  if (a.startsWith('bolmeIc.')) {
    degistir(() => { const d = [...(m.bolmeIc || [])]; d[Number(a.slice(8))] = v || null; m.bolmeIc = d; });
    $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P));
    return;
  }
  if (a === 'rot' && donerMi(m)) { if (!cevir((v - (m.rot || 0) + 4) % 4 || 4)) panelTazele(); return; } // yön listesi de olduğu yerde çevirir
  degistir(() => {
    if (a === 'duvar') {
      m.duvar = v;
      if (v === 'ada' && m.rot == null) m.rot = 2;
      yonAyarla(m);
      Object.assign(m, bosYerBul(m, P.moduller, P.oda));
    } else m[a] = v;
    if (a === 'w' || a === 'onYuz') surguUyarla(m); // sürgülü dolabın sütunları kapak açıklığına uyar
    // gardırop tipi buzdolabı geniştir: tip değişince genişlik de uyar (çakışma olursa uyarı çıkar)
    if (a === 'buzTip') { const genis = v === 'cift' || v === 'fransiz'; if (genis && m.w < 850) m.w = 910; else if (!genis && m.w >= 850) m.w = 700; }
  });
  if (el.tagName === 'SELECT') { $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); }
}

function olaylar() {
  document.addEventListener('change', e => { if (e.target.dataset?.cihazFoto) { cihazFotoYukle(e.target.files?.[0], e.target.dataset.cihazFoto); e.target.value = ''; return; } if (e.target.dataset?.a) alanDegisti(e.target); });
  $('#ozellik').addEventListener('click', e => { const f = e.target.closest('[data-cihaz-foto-sil]'); if (f) { degistir(() => { const m = seciliModul(), k = { ...m.cihazFoto }; delete k[f.dataset.cihazFotoSil]; if (Object.keys(k).length) m.cihazFoto = k; else delete m.cihazFoto; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); } });
  document.addEventListener('input', e => { if (e.target.type === 'color' && e.target.dataset?.a) renkCanli(e.target); });

  $('#katalog').addEventListener('click', e => {
    const tasarla = e.target.closest('[data-tasarla]');
    if (tasarla) { tahtaAc(tasarla.dataset.tasarla); return; }
    const sil = e.target.closest('[data-kayit-sil]');
    if (sil) { if (confirm('Bu kayıtlı modül kütüphanenizden silinsin mi? Projelerdeki modüller etkilenmez.')) kayitliSil(sil.dataset.kayitSil); return; }
    const kayit = e.target.closest('[data-kayit]');
    if (kayit) { // kayıtlı modül: seçilir, çizimde tıklanan yere konur
      const k = modullerimOku().find(q => q.id === kayit.dataset.kayit);
      if (k) yerlestirBasla({ anahtar: 'k:' + k.id, ad: k.ad || TANIM[k.modul.tip].ad, sablon: () => ({ ...yeniModul(k.modul.tip), ...JSON.parse(JSON.stringify(k.modul)), id: yeniKimlik() }), otomatik: () => kayitliEkle(k.id) });
      return;
    }
    if (e.target.closest('[data-takim="buz"]')) { if (bekleyen) yerlestirBitir(); buzKabini(); return; }
    const b = e.target.closest('[data-tip]');
    if (b) { // katalog kartı: seçilir, çizimde tıklanan yere konur; aynı karta ikinci tıklama ilk boş yere koyar
      const tip = b.dataset.tip;
      yerlestirBasla({ anahtar: 't:' + tip, ad: KATALOG.find(q => q.tip === tip)?.ad || TANIM[tip].ad, sablon: () => modulSablonu(tip), otomatik: () => modulEkle(tip) });
      kullanimArtir(tip);
    }
  });
  $('#katalogAra').addEventListener('input', () => { katalogCiz(); katalogIsaretle(); });
  // tasarım tahtası
  $('#thCizim').addEventListener('pointerdown', e => { const s = e.target.closest('[data-sinir]'); if (s) tahtaSinirBasla(e, s); });
  $('#thCizim').addEventListener('click', e => { const h = e.target.closest('[data-yol]'); if (h && tahta && !tahtaSurukle && !kySurukle) { tahta.secili = h.dataset.yol; tahta.kulp = ''; tahtaCiz(); } });
  document.addEventListener('pointermove', tahtaSinirOynat);
  // kulp yeri menüsü ve modül malzemesi: panelde ve tahtada ortak
  for (const k of ['#ozellik', '#thPanel']) {
    $(k).addEventListener('click', e => {
      const kt = e.target.closest('[data-kt]');
      if (kt) return kulpTurIslem(kt.dataset.kt);
      const ky = e.target.closest('[data-ky-is]'), on = e.target.closest('[data-ky-on], [data-ky-kulp]'), mz = e.target.closest('[data-mlz]');
      if (ky) kulpIslem(ky.dataset.kyIs);
      else if (mz) malzemeIslem(mz.dataset.mlz);
      else if (on && !kySurukle) { const b = kyBaglam(); if (b) { b.d.secili = on.dataset.kyOn || on.dataset.kyKulp; panelTazele(); } }
    });
    $(k).addEventListener('change', e => {
      const el = e.target, alan = el.dataset?.ky, olcu = el.dataset?.ktOlcu;
      if (el.dataset?.ktSec) { if (el.value !== '-') kulpTurIslem(el.dataset.ktSec + '.' + el.value); return; }
      if (olcu) {
        const v = Number(el.value), odak = document.activeElement === el;
        if (el.value !== '' && Number.isFinite(v)) kulpTurIslem('olcu.' + olcu, Math.min(Number(el.max), Math.max(Number(el.min), v))); else panelTazele();
        if (odak) $(k).querySelector(`[data-kt-olcu="${olcu}"]`)?.focus();
        return;
      }
      if (alan) {
        const v = Number(el.value), odak = document.activeElement === el;
        if (el.value !== '' && Number.isFinite(v) && v >= 0) kulpIslem(alan, v); else panelTazele();
        if (odak) $(k).querySelector(`[data-ky="${alan}"]`)?.focus(); // panel yeniden çizildi: yazılan alana dönülür
      } else if (el.matches?.('[data-mlz-uygula]') && el.value) malzemeYay(el.value);
    });
    $(k).addEventListener('toggle', e => { if (e.target.matches?.('.kt-olcu')) ktAcik = e.target.open; if (e.target.matches?.('.mlzEk')) mlzEkAcik = e.target.open; }, true);
  }
  $('#ozellik').addEventListener('pointerdown', e => { const t = e.target.closest('[data-ky-kulp]'); if (t && e.button === 0) kulpSurukleBasla(e, t, t.closest('.ky-cizim')); });
  $('#thCizim').addEventListener('pointerdown', e => { const t = e.target.closest('[data-th-kulp]'); if (t && tahta && e.button === 0) kulpSurukleBasla(e, t, $('#thCizim')); });
  // parmakla sürüklerken sayfa kaymasın (çizim her adımda yenilendiği için yalnızca touch-action yetmiyor)
  for (const k of ['#ozellik', '#thCizim']) $(k).addEventListener('touchstart', e => { if (e.target.closest?.('[data-ky-kulp], [data-th-kulp], [data-sinir]')) e.preventDefault(); }, { passive: false });
  document.addEventListener('pointermove', kulpSurukleOynat);
  document.addEventListener('pointerup', kulpSurukleBirak);
  document.addEventListener('pointercancel', kulpSurukleBirak);
  malzemeBirakKur();
  document.addEventListener('pointerup', tahtaSinirBirak);
  document.addEventListener('pointercancel', tahtaSinirBirak);
  $('#thPanel').addEventListener('change', e => { if (e.target.dataset?.th && tahta) tahtaAlan(e.target); });
  $('#thPanel').addEventListener('click', e => { const b = e.target.closest('[data-th-is]'), s = e.target.closest('[data-th-sekme]'); if (b && tahta) tahtaIs(b.dataset.thIs); if (s && tahta) { tahta.sekme = s.dataset.thSekme; tahtaCiz(); $('#thPanel').scrollTop = 0; } });
  $('#thGeri').onclick = () => { if (tahta?.gecmis.length) { tahta.m = JSON.parse(tahta.gecmis.pop()); tahtaCiz(); } };
  $('#thYazdir').onclick = () => { if (!tahta) return; $('#tahta').close(); kagitAc('tahta'); };
  $('#thKaydet').onclick = () => { if (!tahta) return; const ad = modulKaydet(tahta.m, tahta.ad); if (ad) { tahta.ad = ad; if (!tahta.hedef) tahta.kirli = false; bildir(`“${ad}” kütüphanenize kaydedildi (Modüller › Kayıtlı modüllerim).`, 5000); } };
  $('#thUygula').onclick = () => { if (tahta) tahtaUygula(); };
  $('#thKapat').onclick = () => tahtaKapatSor();
  $('#tahta').addEventListener('cancel', e => { e.preventDefault(); tahtaKapatSor(); });
  $('#yerSerit').addEventListener('click', e => {
    const y = e.target.closest('[data-yer]')?.dataset.yer;
    if (y === 'vazgec') yerlestirBitir();
    else if (y === 'oto' && bekleyen) { const b = bekleyen; yerlestirBitir(); b.otomatik(); }
  });
  $('#oneri').addEventListener('click', e => {
    const v = e.target.closest('[data-oneri]')?.dataset.oneri;
    if (v == null) return;
    if (v === 'kapat') oneriKapat(); else oneriSec(Number(v));
  });
  // grup açma/kapama durumunu hatırla (toggle olayı kabarmaz, yakalama aşamasında dinlenir)
  $('#katalog').addEventListener('toggle', e => {
    if (!e.target.dataset?.grup) return;
    const kapali = [...$('#katalog').querySelectorAll('details[data-grup]:not([open])')].map(d => d.dataset.grup);
    try { localStorage.setItem('kurgu.kapaliGrup.v1', JSON.stringify(kapali)); } catch { /* depolama kapalı olabilir */ }
  }, true);
  $('#duvarSec').addEventListener('click', e => {
    const b = e.target.closest('[data-duvar]');
    if (b) { hedefDuvar = b.dataset.duvar; duvarCiz(uyarilar(P)); }
  });
  $('#uyarilar').addEventListener('click', e => { if (e.target.closest('[data-gider]')) return hepsiniGider(); const b = e.target.closest('[data-sec]'); if (b) { secili = b.dataset.sec; guncelle(); } });
  $('#ozellik').addEventListener('change', e => { if (e.target.id === 'kayAdim') { const v = kutudan(e.target.value); if (v > 0) kayAdim = v; else e.target.value = kutuDeger(kayAdim); } });
  $('#ozellik').addEventListener('click', e => {
    const is = e.target.closest('[data-is]')?.dataset.is, od = e.target.closest('.poDen [data-sec]'), oz = e.target.closest('[data-oz]');
    if (oz) { ozSekme = oz.dataset.oz; panelTazele(); $('#ozellik').scrollTop = 0; return; }
    if (od) { cizimIs.sec(od.dataset.sec, false); return; } // proje özetindeki denetim satırı
    if (is === 'sil') modulSil();
    if (is === 'cogalt') modulCogalt();
    cevirIs(is);
    if (is === 'goz') gozDugmesi();
    if (is === 'gozListe') gorunurlukAc(true);
    if (is === 'kapiListe') { kagitAc('kapilar'); return; }
    if (is === 'lambriHepsi') {
      const m = seciliModul(), l = lambriDuvari(m, P); if (!l.length) return bildir('Bu duvarda lambriye yer yok.');
      const orta = m.x + m.w / 2, ilk = l.reduce((a, o) => Math.abs(o.x + o.w / 2 - orta) + o.y < Math.abs(a.x + a.w / 2 - orta) + a.y ? o : a);
      degistir(() => {
        P.moduller = P.moduller.filter(o => o.id === m.id || o.duvar !== m.duvar || !lambriMi(o)); // aynı duvardaki öbür lambriler yenilenir
        const uygula = (h, { ek, ...o }) => { Object.assign(h, o); for (const [k, v] of Object.entries(ek)) if (v == null) delete h[k]; else h[k] = v; delete h.panelBol; };
        for (const o of l) if (o !== ilk) { const y = { ...JSON.parse(JSON.stringify(m)), id: yeniKimlik() }; uygula(y, o); P.moduller.push(y); }
        uygula(m, ilk);
      });
      $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(`Duvar ${l.length} parça lambriyle kaplandı.`);
    }
    if (is === 'baslikOturt') { const m = seciliModul(); let oldu = false; degistir(() => { oldu = baslikYeri(P, m, m.duvar); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(oldu ? 'Panel yatağın arkasına ortalandı.' : 'Duvarlarda yatak yok; önce yatağı koyun.'); }
    if (is === 'basucuPriz') { const l = basucuPrizleri(P, seciliModul()); if (!l.length) return bildir('Yeni priz konmadı: başucunda priz var, yatak yok ya da panel komodinin üstüne yetişmiyor.'); degistir(() => { P.moduller.push(...l); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(`${l.length} priz kondu; kesim listesinde yerleri yazar.`); }
    if (is === 'gizliOturt') { const m = seciliModul(); let oldu = false; degistir(() => { oldu = gizliOturt(P, m); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(oldu ? 'Gizli kapı duvardaki kapının önüne alındı; kapı dışa açılır yapıldı.' : 'Çizimde kapı yok. Önce geçişin yerine kapı ekleyin.', 5000); }
    if (is === 'merdivenOturt') { const m = seciliModul(); let oldu = false; degistir(() => { const p = { ...P, moduller: P.moduller.filter(o => o.id !== m.id) }; oldu = merdivenYeri(p, m, m.duvar); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(oldu ? 'Ray kitaplığın sabit rafına oturdu.' : 'Duvarda en az 600 mm uzunluğunda kitaplık bulunamadı.'); }
    if (is === 'lambriDuvar') { const m = seciliModul(), [x0, x1] = lambriAralik(m, P); if (x1 - x0 < 100) return bildir('Bu aralıkta lambriye yer yok.'); degistir(() => { m.x = Math.round(x0); m.w = Math.round(x1 - x0); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(`Lambri ${Math.round(x1 - x0)} mm oldu.`); }
    if (is === 'kaydet') modulKaydet();
    if (is === 'aksOynat') aksOynatAyarla(!gorunum.aksOynat);
    if (is === 'aksDonat') { let n = 0; degistir(() => { n = aksDonat(seciliModul()); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); return bildir(`${n} aksesuar takıldı.`); }
    if (is === 'donCevir') { donCevirme(() => [seciliModul()], fn => degistir(fn)); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); }
    if (is === 'tahta') { const m = seciliModul(); if (m) tahtaAc(m); }
    if (is === 'buzUstu') genelHizala(secili);
    if (is === 'buzKabin') buzKabini(secili);
    if (is === 'kuleCevir') { const m = seciliModul(), c = m && ozeleCevir(m); if (c) { degistir(() => { P.moduller = P.moduller.map(o => o.id === m.id ? { ...c.modul, id: m.id } : o); }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); bildir('Bölmeler artık “İç düzen” başlığından tek tek değiştirilebilir.'); } }
    if (/^panel(Sol|Sag|Alt|Ust)$/.test(is)) panelEkle(is.slice(5).toLowerCase());
    if (is === 'kertmeHepsi' || is === 'kertmeSifirla') { const m = seciliModul(); if (m) { degistir(() => { if (is === 'kertmeHepsi') { P.ayar.kertmePay = kertmePayi(m, P); for (const o of P.moduller) delete o.kertmePay; $('#oda').dataset.yenile = '1'; } else delete m.kertmePay; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); } }
    if (is === 'kaySol' || is === 'kaySag') yanaKaydir((is === 'kaySol' ? -1 : 1) * kayAdim);
    if (is === 'yaslaSol' || is === 'yaslaSag') yanaKaydir(is === 'yaslaSol' ? -Infinity : Infinity);
    if (is === 'cekBolOner') cekBolOner();
    if (is === 'oyma') oymaPenceresi();
    if (is === 'koseMasa') koseMasaKoy();
    if (is === 'siraSec') siraSec();
    if (is === 'duvarSecHepsi') siraSec(true);
    if (is === 'kopyaTasi') kopyaTasi();
    if (is === 'kilit') kilitCevir();
    if (is === 'satirEkle') satirDegistir(st => { st.push({ tur: 'acik' }); });
    const silinecek = e.target.closest('[data-satir-sil]')?.dataset.satirSil;
    if (silinecek != null) satirDegistir(st => { if (st.length > 1) st.splice(Number(silinecek), 1); });
    if (['bitistir', 'dagit', 'altHizala', 'ustHizala'].includes(is)) hizala(is);
    const s = e.target.closest('[data-sifirla]')?.dataset.sifirla;
    if (s) { e.preventDefault(); const hedefler = s.startsWith('toplu.') ? seciliModuller() : [seciliModul()]; const alan = s.replace('toplu.', ''); degistir(() => { for (const m of hedefler) m[alan] = null; }); $('#ozellik').dataset.id = ''; ozellikCiz(uyarilar(P)); }
  });

  $('#projeAd').addEventListener('change', e => degistir(() => { P.ad = e.target.value.trim() || 'Adsız proje'; }));
  $('#geri').onclick = geriAl;
  $('#ileri').onclick = yinele;
  $('#sihirbaz form').addEventListener('submit', e => {
    if (e.submitter?.value !== 'olustur') return; // Vazgeç: pencere kendiliğinden kapanır
    if (!sihirbazUygula(e.target)) e.preventDefault();
  });
  $('#odaSekme').addEventListener('click', e => { const b = e.target.closest('[data-oda]'); if (b) odaIslemi(b.dataset.oda); });
  $('#yeni').onclick = () => sihirbazAc(false);
  $('#sihirbaz').addEventListener('change', e => { if (e.target.name === 'tip') sihirbazDuzen(); });
  $('#tavan').onclick = tavanaTamamla;
  $('#genelHiza').onclick = () => genelHizala();
  $('#bitis').onclick = bitisEkle;
  $('#bitisListe').addEventListener('change', e => { if (e.target.dataset.a) bitisAyarDegis(e.target); });
  $('#bitisPencere').addEventListener('close', () => { if ($('#bitisPencere').returnValue === 'ekle') bitisUygula(); $('#bitisPencere').returnValue = ''; });
  $('#standartAc').onclick = () => standartAc();
  $('#standartSifirla').onclick = () => standartAc(STANDART_VARSAYILAN);
  $('#standart form').addEventListener('submit', e => {
    if (e.submitter?.value === 'uygula' && !standartUygula(e.target)) e.preventDefault();
  });
  $('#aksam').addEventListener('change', e => { gorunum.aksam = e.target.checked; guncelle(); });
  $('#spotDiz').onclick = () => degistir(() => { // tavana eşit aralıklı spot ızgarası
    P.moduller = P.moduller.filter(m => m.tip !== 'spot');
    const nx = Math.max(1, Math.round(P.oda.w / 1300)), nz = Math.max(1, Math.round(P.oda.d / 1300));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const s = yeniModul('spot');
      const spot = { ...s, duvar: 'ada', rot: 0, x: Math.round(P.oda.w * (i + 0.5) / nx - s.w / 2), z: Math.round(P.oda.d * (j + 0.5) / nz - s.d / 2), y: P.oda.h - s.h };
      if (serbestMi(spot, P.moduller, P.oda, true)) P.moduller.push(spot); // tavana kadar çıkan dolabın içine spot konmaz
    }
    secili = null;
  });
  $('#aktarAc').onclick = () => $('#aktar').showModal();
  $('#aktarDxf').onclick = () => { indir(new Blob([dxf(P)], { type: 'application/dxf' }), dosyaAdi('dxf')); $('#aktar').close(); };
  $('#aktarSu').onclick = () => { indir(new Blob([sketchupBetigi(P)], { type: 'text/plain' }), dosyaAdi('rb')); $('#aktar').close(); };
  // Sunum modu
  // Odada yürüyerek gezme: sunum gibi paneller gizlenir; tuşlar, ekrandaki oklar ve dokunma sahne.js'e iletilir
  yuruAyarla = acik => {
    if (acik === sahne.yuruyor() || (acik && (aksOynatAyarla(false), !sahne.yuruBasla()))) return;
    if (!acik) sahne.yuruBitir();
    else { katalogKapat(); secili = null; secililer = new Set(); yapiSecili = null; bildir(darEkran() ? 'Oklarla ya da zemine dokunarak yürüyün, parmağınızı sürükleyip çevreye bakın. Kapağa ve çekmeceye dokununca açılır.' : 'Ok tuşlarıyla yürüyün, fareyi basılı tutup çevreye bakın. Kapağa ve çekmeceye tıklayınca açılır; Esc bitirir.', 7000); }
    document.body.classList.toggle('sunum', acik); document.body.classList.toggle('yuru', acik);
    $('#sunumCik').textContent = acik ? 'Gezmeyi bitir' : 'Sunumdan çık';
    guncelle();
  };
  $('#yuruAc').onclick = () => yuruAyarla(true);
  for (const b of document.querySelectorAll('#yuruPad [data-yr]')) {
    b.addEventListener('pointerdown', e => { e.preventDefault(); sahne.yuruTus(b.dataset.yr, true); });
    for (const o of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(o, () => sahne.yuruTus(b.dataset.yr, false));
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const YURU_TUS = { arrowup: 'ileri', arrowdown: 'geri', arrowleft: 'sola', arrowright: 'saga', w: 'ileri', s: 'geri', a: 'yansol', d: 'yansag', shift: 'hizli' };
  document.addEventListener('keydown', e => { // gezerken çizim kısayolları çalışmaz
    if (!sahne.yuruyor()) return;
    const t = YURU_TUS[e.key.toLowerCase()];
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); yuruAyarla(false); return; }
    if (e.ctrlKey || e.metaKey || e.key === 'Tab' || e.key === 'Enter' || (e.key.length > 1 && !t)) { if (e.key === 'Delete' || e.key === 'Backspace') e.stopImmediatePropagation(); if (e.ctrlKey || e.metaKey) e.stopImmediatePropagation(); return; }
    e.stopImmediatePropagation(); if (t) { e.preventDefault(); sahne.yuruTus(t, true); }
  }, true);
  document.addEventListener('keyup', e => { const t = YURU_TUS[e.key.toLowerCase()]; if (t) sahne.yuruTus(t, false); }, true);
  window.addEventListener('blur', () => Object.values(YURU_TUS).forEach(t => sahne.yuruTus(t, false)));
  const sunumAyarla = acik => {
    if (!acik && sahne.yuruyor()) { yuruAyarla(false); return; }
    katalogKapat();
    document.body.classList.toggle('sunum', acik);
    sahne.sunum(acik);
    if (acik) { secili = null; yapiSecili = null; guncelle(); document.documentElement.requestFullscreen?.().catch(() => {}); }
    else if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
  };
  $('#sunumAc').onclick = () => sunumAyarla(true);
  $('#sunumCik').onclick = () => sunumAyarla(false);
  $('#vitrinAc').onclick = () => vitrinAyarla(true);
  document.addEventListener('click', e => { // müşteri gösterimi düğmeleri (başlıkta ve telefonda alt çubukta)
    const d = e.target.closest?.('[data-vt]');
    if (!d || !vitrinde()) return;
    const is = d.dataset.vt;
    if (is === 'cik') { if (!MISAFIR) vitrinAyarla(false); return; }
    if (is === 'ar') { arAc(); return; }
    if (is === 'usta') { kagitAc('montajkart'); return; }
    if (is === 'aksesuar') aksOynatAyarla(!gorunum.aksOynat);
    else if (is === 'acik') { aksOynatAyarla(false); $('#kapakAcik').click(); }
    else if (is === 'aksam') $('#aksam').click();
    else if (is === 'foto') $(`#modSec [data-mod=${gorunum.foto ? 'gercek' : 'foto'}]`).click();
    vitrinCiz();
  });
  document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && document.body.classList.contains('sunum')) sunumAyarla(false); });
  // Dar ekran: seçili modül çubuğu ve açık panelleri çizime dokununca kapatma
  $('#secimCubugu').addEventListener('click', e => {
    const is = e.target.closest('[data-sc]')?.dataset.sc;
    cevirIs(is);
    if (is === 'sol') kaydir(-10, 0);
    if (is === 'sag') kaydir(10, 0);
    if (is === 'ozellik' && genisMi()) cekmeceAc('sag');
    else if (is === 'ozellik') sayfaAc(acikSayfa() === 'ozellik' ? 'cizim' : 'ozellik');
    if (is === 'cogalt') modulCogalt();
    if (is === 'sil') modulSil();
    if (is === 'goz') gozDugmesi();
    if (is === 'birak') { secili = null; yapiSecili = null; guncelle(); }
    if (is === 'diger') { const r = e.target.closest('button').getBoundingClientRect(); sagMenuAc({ clientX: r.right, clientY: r.top - 6 }, secili, true); }
  });
  // Alt gezinme çubuğu: açık bölüme yeniden dokununca panel kapanır
  $('#altGezinme').addEventListener('click', e => { const d = e.target.closest('[data-sayfa]'); if (d) sayfaAc(d.dataset.sayfa === acikSayfa() ? 'cizim' : d.dataset.sayfa); });
  document.querySelectorAll('.sayfa-kapat').forEach(d => { d.onclick = () => sayfaAc('cizim'); });
  document.querySelectorAll('.tutamak').forEach(tutamakKur);
  $('#gosterimAc').onclick = () => { const acik = $('.ust-arac').classList.toggle('acik'); $('#gosterimAc').setAttribute('aria-expanded', String(acik)); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.ust-arac')) gosterimKapat(); });
  $('#olcuIpucu').addEventListener('click', e => {
    const is = e.target.closest('[data-olcu]')?.dataset.olcu;
    if (is === 'bitir') olcuModu(false);
    if (is === 'tur' || is === 'miknatis') { if (is === 'tur') olcuTercih.tur = olcuTercih.tur === 'serbest' ? 'duvar' : 'serbest'; else olcuTercih.miknatis = !olcuTercih.miknatis; olcuKaydet(); const l = olcuSerbest; olcuModu(true); olcuSerbest = l; if (olcuTercih.tur === 'serbest') { serbestGoster(null); olcuIpucuYaz(olcuTercih.miknatis ? 'Mıknatıs açık: köşeye, kenar ortasına ve kenara yapışır.' : 'Mıknatıs kapalı: nokta tam tıkladığınız yerdir.'); } }
    if (is === 'temizle') { olcuSerbest = []; olcuIlk = null; serbestGoster(null); olcuIpucuYaz('Ölçüler silindi. Başlangıç noktasına tıklayın.'); }
    if (is === 'karsi') sahne.duvaraBak(olcuIlk?.duvar || (seciliModul() && seciliModul().duvar !== 'ada' ? seciliModul().duvar : hedefDuvar === 'ada' ? 'arka' : hedefDuvar));
  });
  // Göz düğmesi ve görünürlük listesi
  $('#gozSec').onclick = gozDugmesi;
  $('#gozListeAc').onclick = () => gorunurlukAc();
  window.addEventListener('resize', () => { if (!$('#gorunurluk').hidden) gorunurlukYerlestir(); });
  $('#gorunurluk').addEventListener('click', e => {
    const d = e.target.closest('button'); if (!d) return;
    if (d.dataset.gk) { gorunurlukAc(false); return; }
    if (d.dataset.gh) { hepsiniGoster(); return; }
    const s = gorunurlukSatir[Number(d.dataset.gz ?? d.dataset.gs)];
    if (!s) return;
    if (d.dataset.gz) goz(s.anahtarlar, s.ad);
    else if (yapiMi(s.anahtarlar[0])) { yapiSec(yapiSecili === s.anahtarlar[0] ? null : s.anahtarlar[0]); guncelle(); }
    else { secililer = new Set(s.anahtarlar); secili = s.anahtarlar[s.anahtarlar.length - 1]; $('#ozellik').dataset.id = ''; guncelle(); }
  });
  // Telefonda liste çizimi örter: dışına dokununca kapanır. Bilgisayarda açık kalır, çizim çevrilirken de kullanılır
  document.addEventListener('pointerdown', e => { if (!$('#gorunurluk').hidden && darEkran() && !e.target.closest('#gorunurluk, .g-goz, #secimCubugu')) gorunurlukAc(false); });
  // Dokunmatik: modüle ya da boş yere uzun basınca sağ tık menüsü açılır
  let uzunBas = null;
  const uzunIptal = () => { clearTimeout(uzunBas?.t); uzunBas = null; };
  $('#tuval').addEventListener('pointerdown', e => {
    uzunIptal();
    if (e.pointerType !== 'touch' || !e.isPrimary || $('#olcuCiz').classList.contains('aktif')) return;
    uzunBas = { x: e.clientX, y: e.clientY, t: setTimeout(() => {
      const n = uzunBas; uzunBas = null;
      if (!n) return;
      sagMenuAc({ clientX: n.x, clientY: n.y });
      if (!$('#sagMenu').hidden) navigator.vibrate?.(12);
    }, 550) };
  });
  $('#tuval').addEventListener('pointermove', e => { if (uzunBas && Math.hypot(e.clientX - uzunBas.x, e.clientY - uzunBas.y) > 10) uzunIptal(); });
  $('#tuval').addEventListener('pointerup', uzunIptal);
  $('#tuval').addEventListener('pointercancel', uzunIptal);
  const kilavuzGoster = () => { $('#palet').close(); document.querySelectorAll('dialog[open]:not(.yanda)').forEach(d => { if (d.id === 'yardim') d.close(); }); kilavuzAc($('#teknik').hidden ? '' : KONU[kagit] || ''); };
  for (const id of ['#kilavuzAc', '#kilavuzDugme', '#teknikKilavuz']) $(id).onclick = kilavuzGoster;
  kilavuzKur({ ac: ad => {
    if (document.querySelector('dialog[open]:not(.yanda)')) return;
    if (!$('#teknik').hidden) $('#teknikKapat').click();
    if (document.body.classList.contains('vitrin') && ad !== 'vitrinAc') $('#vitrinCubuk [data-vt=cik]').click();
    const [tur, k] = ad.split(':');
    if (tur === 'sekme') { if (genisMi()) { cekmeceAc('sol', true); $(`#solSekme [data-sekme=${k}]`).click(); } else sayfaAc(k); }
    else if (tur === 'katalog') ({ renk: () => renkKatalogAc(), kapak: () => kapakKatalogAc('kapakModel'), kulp: () => kulpKatalogAc('ayar'), tac: tacKatalogAc })[k]();
    else if (ad === 'tahta') { const m = seciliModul(); if (m && cevrilirMi(m)) tahtaAc(m); else tahtaAc('alt'); }
    else $('#' + ad).click();
  } });
  $('#yardimAc').onclick = () => $('#yardim').showModal();
  $('#turBaslat').onclick = () => { $('#yardim').close(); if (genisMi()) { katalogKapat(); alanSifirla(); for (const ad of ['sol', 'sag', 'liste']) panoDegis(ad, true); } rehberBaslat(sayfaAc, () => kagitAc('baslangic')); };
  $('#denetimAc').onclick = () => { denetimAcik = !denetimAcik; guncelle(); };
  $('#denetim').addEventListener('click', e => { const dz = e.target.closest('[data-duzelt]'); if (dz) { const d = denDuzelt.get(Number(dz.dataset.duzelt)); if (d) degistir(() => { P.moduller = d.proje.moduller; P.ayar = d.proje.ayar; }); return; } const li = e.target.closest('[data-sec]'); if (li) { secili = li.dataset.sec; guncelle(); } });
  $('#denetim').addEventListener('change', e => { if (e.target.id === 'ucgen') { gorunum.ucgen = e.target.checked; guncelle(); } });
  $('#projelerAc').onclick = () => { projelerCiz(); $('#projeler').showModal(); esitle().then(() => { if ($('#projeler').open) projelerCiz(); }); };
  $('#isPano').addEventListener('click', e => {
    if (e.target.closest('[data-takvim]')) { $('#projeler').close(); takvimAc(); return; }
    if (e.target.closest('[data-gelir]')) { $('#projeler').close(); gelirAc(); return; }
    const s = e.target.closest('[data-suz]');
    if (s) { isSuzgec = s.dataset.suz; projelerCiz(); return; }
    const b = e.target.closest('[data-p="is"]');
    if (b) { $('#projeler').close(); isAc(b.dataset.id); }
  });
  $('#yerindeAc').onclick = yerindeAc;
  planUstuBagla($('#planUstu'), { fotoKucult, bildir, projeAdi: () => P.ad, kur: plandanKur });
  odasindaBagla($('#odasinda'), { fotoKucult, bildir, proje: () => P, basla: odasindaBasla, bitir: odasindaBitir, kare: (k, W, H, o) => sahne.odaKaresi(k, kameraEksen(k), W, H, o),
    indir: async v => { indir(await (await fetch(v)).blob(), dosyaAdi('jpg').replace(/\.jpg$/, '-odasinda.jpg')); bildir('Resim indirildi.'); },
    paylas: async v => { const f = new File([await (await fetch(v)).blob()], dosyaAdi('jpg').replace(/\.jpg$/, '-odasinda.jpg'), { type: 'image/jpeg' }); try { if (navigator.canShare?.({ files: [f] })) await navigator.share({ files: [f], title: P.ad }); else bildir('Bu cihaz resim paylaşmayı desteklemiyor; “Resmi indir”i kullanın.'); } catch { /* vazgeçildi */ } },
    kapak: v => { fotoSon = { id: P.id, veri: v }; bildir('Bu resim teklifin kapağında kullanılacak (uygulama kapanana ya da yeni bir fotoğraf çekilene kadar).'); } });
  merdivenBagla($('#merdiven'), { proje: () => P, duvar: () => hedefDuvar, sablon: () => modulSablonu('boy_egik'), ekle: l => { degistir(() => { P.moduller.push(...l); secili = l[0].id; secililer = new Set([secili]); hedefDuvar = l[0].duvar; }); bildir(`${l.length} eğik dolap kondu. Üretimden önce birini deneme kesimiyle toplayın.`); } });
  $('#merdivenAc').onclick = merdivenAc;
  $('#odasindaAc').onclick = odasindaAc;
  arBagla({ topla: tek => sahne.arVerisi(tek ? secili : ''), seciliAd: () => { const m = P.moduller.find(x => x.id === secili); return m && dolapMi(m) ? kacis(TANIM[m.tip].ad) : ''; }, baglanti: MISAFIR ? null : baglantiAc });
  arUstBagla(); $('#arAcDugme').onclick = arAc;
  arTuru().then(t => document.body.classList.toggle('arVar', !!t));
  $('#planUstuAc').onclick = () => { if ($('#sihirbaz').open) $('#sihirbaz').close(); planUstuAc(); };
  $('#takvimAc').onclick = takvimAc;
  $('#gelirAc').onclick = gelirAc; $('#panoAc').onclick = () => kagitAc('pano');
  $('#kapiListeAc').onclick = () => kagitAc('kapilar');
  $('#fotoNotAc').onclick = () => kagitAc('fotolar'); fotoNotBagla($('#fotoNot'));
  $('#montajKartAc').onclick = () => kagitAc('montajkart');
  $('#ustaLinkAc').onclick = ustaLinkAc;
  for (const k of ['ulMusteri', 'ulNot']) $('#' + k).onchange = ustaLinkCiz;
  $('#ulTel').onchange = () => { const t = $('#ulTel').value.trim(); if (t && !telefonNo(t)) { bildir('Numara anlaşılamadı. Örnek: 0532 000 00 00'); return; } try { localStorage.setItem('kurgu.firma.v1', JSON.stringify({ ...firmaOku(), cevapTel: t })); esitAyarDegisti('firma'); } catch { /* depolama kapalı olabilir */ } ustaLinkCiz(); };
  $('#ulKopya').onclick = async () => { if (!ulMetin) return; try { await navigator.clipboard.writeText(ulMetin); bildir('Link kopyalandı. WhatsApp’a yapıştırıp gönderin.'); } catch { $('#ulAdres').select(); bildir('Kopyalanamadı: link seçildi, Ctrl+C ile kopyalayın.'); } };
  $('#ulPaylas').onclick = async () => { try { await navigator.share({ title: 'Montaj', url: ulMetin }); } catch { /* vazgeçildi */ } };
  $('#tkProjeler').onclick = () => { $('#takvim').close(); $('#projelerAc').click(); };
  $('#takvim').addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.ekAd !== undefined) tedarikYaz(a => { const x = a.ekipler[Number(el.dataset.ekAd)]; if (x) x.ad = el.value.trim(); });
    else if (el.dataset.ekKisi !== undefined) tedarikYaz(a => { const x = a.ekipler[Number(el.dataset.ekKisi)]; if (x) x.kisi = Number(el.value) || 2; });
    else if (el.dataset.sure) tedarikYaz(a => { a.sure = { ...a.sure, [el.dataset.sure]: Number(el.value) || 100 }; });
    else return;
    takvimCiz();
  });
  $('#takvim').addEventListener('click', e => {
    if (e.target.closest('[data-ek-ekle]')) { tedarikYaz(a => { a.ekipler.push({ id: yeniKimlik(), ad: `Ekip ${a.ekipler.length + 1}`, kisi: 2 }); }); takvimCiz(); $('#takvim .tkEkip').open = true; return; }
    const ks = e.target.closest('[data-ek-sil]');
    if (ks) { const x = tedarikOku().ekipler[Number(ks.dataset.ekSil)]; if (x && confirm(`“${x.ad || 'Adsız ekip'}” silinsin mi? Bu ekibe verilmiş işler ekipsiz kalır.`)) { tedarikYaz(a => { a.ekipler.splice(Number(ks.dataset.ekSil), 1); }); takvimCiz(); $('#takvim .tkEkip').open = true; } return; }
    const t = e.target.closest('[data-tk]');
    if (t) { const n = Number(t.dataset.tk), b = bugunu(); if (!n) { tkAy = [Number(b.slice(0, 4)), Number(b.slice(5, 7))]; tkGun = b; } else { let [y, a] = tkAy; a += n; if (a < 1) { a = 12; y--; } if (a > 12) { a = 1; y++; } tkAy = [y, a]; tkGun = null; } takvimCiz(); return; }
    const g = e.target.closest('[data-tk-gun]');
    if (g) { tkGun = g.dataset.tkGun && g.dataset.tkGun !== tkGun ? g.dataset.tkGun : null; takvimCiz(); return; }
    const p = e.target.closest('[data-p="is"]');
    if (p) { $('#takvim').close(); isAc(p.dataset.id); isDonus = 'takvim'; }
  });
  $('#baglantiAc').onclick = () => baglantiAc();
  $('#bgKopya').onclick = async () => { if (!baglantiMetni) return; try { await navigator.clipboard.writeText(baglantiMetni); bildir('Bağlantı kopyalandı. WhatsApp ya da e-postaya yapıştırıp gönderin.'); } catch { $('#bgAdres').select(); bildir('Kopyalanamadı: bağlantı seçildi, Ctrl+C ile kopyalayın.'); } };
  $('#bgPaylas').onclick = async () => { try { await navigator.share({ title: 'Mutfağınızın 3B görünümü', url: baglantiMetni }); } catch { /* vazgeçildi */ } };
  $('#sihYerinde').addEventListener('click', e => { const t = e.target.closest('[data-tikla]')?.dataset.tikla; if (t === 'yerindeAc') yerindeAc(); else if (t) $('#' + t).click(); });
  $('#yoAdimlar').addEventListener('click', e => { const b = e.target.closest('[data-yo-git]'); if (b) { yoAdim = Number(b.dataset.yoGit); yoYaz(); yoCiz(); } });
  $('#yoGeri').onclick = () => { if (yoAdim > 0) { yoAdim--; yoYaz(); yoCiz(); } };
  $('#yoIleri').onclick = () => {
    if (yoAdim === yoSon) return yerindeOlustur();
    if (yoAdim === 0 && !(yoTaslak.oda.arka && (yoTaslak.oda.sol || yoTaslak.oda.sag))) { bildir('Önce arka ve yan duvarın boyunu yazın.'); $('#yoIcerik [data-yo="oda.arka"]')?.focus(); return; }
    yoAdim++; yoYaz(); yoCiz(); $('#yoIcerik').scrollIntoView?.({ block: 'start' });
  };
  $('#yoIcerik').addEventListener('change', e => {
    if (e.target.dataset.yoFotoek) { const i = e.target, f = i.files?.[0], yer = i.dataset.yoFotoek; i.value = ''; if (f) fotoOku(f).then(x => { x.yer = yer; fotoNotAc(x, { kaydet: y => { yoTaslak.fotolar = [...yoTaslak.fotolar, y].slice(0, FOTO_SINIR); yoYaz(); yoCiz(); }, sil: () => {} }); }, h => bildir(h.message || 'Fotoğraf okunamadı.', 8000)); return; }
    const el = e.target, ad = el.dataset.yo;
    if (!ad) return;
    if (['musteri', 'adres', 'tel', 'not'].includes(ad)) yoTaslak[ad] = el.value.trim();
    else {
      const v = el.value.trim() === '' ? null : Math.max(0, Math.round(kutudan(el.value)));
      const [a, b, c] = ad.split('.');
      if (a === 'oda') yoTaslak.oda[b] = v;
      else if (a === 'oge') { const g = yoTaslak.ogeler[OLCU_DUVARLARI[yoAdim - 1][0]][Number(b)]; if (g) g[c] = v; }
    }
    yoYaz(); yoCizimYenile();
  });
  $('#yoIcerik').addEventListener('click', e => {
    const ek = e.target.closest('[data-yo-ekle]'), duvar = OLCU_DUVARLARI[yoAdim - 1]?.[0];
    if (ek && duvar) { const g = ogeVarsayilan(ek.dataset.yoEkle); g.x = null; yoTaslak.ogeler[duvar].push(g); yoYaz(); yoCiz(); const l = $('#yoIcerik').querySelectorAll('[data-yo$=".x"]'); l[l.length - 1]?.focus(); return; }
    const s = e.target.closest('[data-yo-sil]');
    if (s && duvar) { yoTaslak.ogeler[duvar].splice(Number(s.dataset.yoSil), 1); yoYaz(); yoCiz(); return; }
    const yf = e.target.closest('[data-yo-foto]');
    if (yf) { const f = yoTaslak.fotolar.find(x => x.id === yf.dataset.yoFoto); if (f) fotoNotAc(f, { kaydet: y => { yoTaslak.fotolar = yoTaslak.fotolar.map(x => x.id === y.id ? y : x); yoYaz(); yoCiz(); }, sil: () => { yoTaslak.fotolar = yoTaslak.fotolar.filter(x => x.id !== f.id); yoYaz(); yoCiz(); } }); return; }
    if (e.target.closest('[data-yo-temizle]') && confirm('Bu ölçü silinsin mi? Girilen bütün duvar ölçüleri kaybolur.')) { yoTaslak = taslakTemizle({}); yoAdim = 0; yoBekleyen = []; yoYaz(); yoCiz(); }
  });
  $('#cumleKur').onclick = cumleKur; $('#cumleYaz').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); cumleKur(); } };
  $('#sihirbaz').addEventListener('close', () => { sihirbazAyni = false; });
  $('#isGeri').onclick = () => { $('#isTakip').close(); if (isDonus === 'takvim') { isDonus = ''; takvimAc(); return; } projelerCiz(); $('#projeler').showModal(); };
  $('#isIcerik').addEventListener('click', e => {
    const d = e.target.closest('[data-ist-durum]');
    if (d) { durumYap(isAcikId, d.dataset.istDurum); isCiz(); return; }
    if (e.target.closest('[data-ist-yenile]')) { teklifYenile(isAcikId); isCiz(); return; }
    if (e.target.closest('[data-ist-kart]')) { if (isAcikId !== P.id) projeAc(isAcikId); $('#isTakip').close(); kagitAc('montajkart'); return; }
    if (e.target.closest('[data-ist-tutanak]')) { if (isAcikId !== P.id) projeAc(isAcikId); $('#isTakip').close(); kagitAc('tutanak'); return; }
    if (e.target.closest('[data-ist-sozlesme]')) { if (isAcikId !== P.id) projeAc(isAcikId); $('#isTakip').close(); tnDolu = false; kagitAc('sozlesme'); return; }
    if (planTik(e, isAcikId, $('#isIcerik'), isCiz)) return;
    if (e.target.closest('[data-ca-ekle]')) { if (calismaEkle($('#isIcerik'), isAcikId)) isCiz(); return; }
    const caS = e.target.closest('[data-ca-sil]');
    if (caS) { if (calismaSil(isAcikId, Number(caS.dataset.caSil))) isCiz(); return; }
    if (e.target.closest('[data-ist-ics]')) { takvimAktar(isAcikId); return; }
    if (e.target.closest('[data-ist-gun]')) { tgSec = isAcikId; $('#isTakip').close(); kagitAc('teslimgun'); return; }
    if (e.target.closest('[data-msj-kopya]')) { navigator.clipboard?.writeText($('#isIcerik [data-msj-metin]').value).then(() => bildir('Mesaj kopyalandı.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.')); return; }
    const msS = e.target.closest('[data-msj-sifirla]');
    if (msS) { tedarikYaz(a => { delete a.mesaj[msS.dataset.msjSifirla]; }); isCiz(); return; }
    if (e.target.closest('[data-sv-ekle]')) {
      const f = $('#isIcerik'), sorun = f.querySelector('[name=svSorun]').value.trim();
      if (!sorun) { f.querySelector('[name=svSorun]').focus(); bildir('Sorunu yazın.'); return; }
      const yeni = { tarih: bugunu(), sorun, gun: f.querySelector('[name=svGun]').value, bitti: '', yapilan: '' };
      if (isBilgisi(isKaydi(isAcikId)?.proje).servis.length >= SERVIS_SINIR) { bildir(`En çok ${SERVIS_SINIR} servis kaydı saklanır; eskilerden birini silin.`); return; }
      isYaz(isAcikId, is => ({ ...is, servis: [...is.servis, yeni] })); isCiz(); bildir('Servis kaydı eklendi.'); return;
    }
    const svB = e.target.closest('[data-sv-bitti]');
    if (svB) { isYaz(isAcikId, is => ({ ...is, servis: is.servis.map((s, j) => j === Number(svB.dataset.svBitti) ? { ...s, bitti: bugunu() } : s) })); isCiz(); return; }
    const svS = e.target.closest('[data-sv-sil]');
    if (svS) { if (confirm('Servis kaydı silinsin mi?')) { isYaz(isAcikId, is => ({ ...is, servis: is.servis.filter((s, j) => j !== Number(svS.dataset.svSil)) })); isCiz(); } return; }
    const s = e.target.closest('[data-ist-sil]');
    if (s) {
      const i = Number(s.dataset.istSil), o = isBilgisi(isKaydi(isAcikId)?.proje).odemeler[i];
      if (o && confirm(`${tl(o.tutar)} tutarındaki ödeme silinsin mi?`)) { isYaz(isAcikId, is => ({ ...is, odemeler: is.odemeler.filter((x, j) => j !== i) })); isCiz(); }
      return;
    }
    const gs = e.target.closest('[data-gd-sil]');
    if (gs) {
      const i = Number(gs.dataset.gdSil), o = isBilgisi(isKaydi(isAcikId)?.proje).giderler[i];
      if (o && confirm(`${tl(o.tutar)} tutarındaki gider silinsin mi?`)) { isYaz(isAcikId, is => ({ ...is, giderler: is.giderler.filter((x, j) => j !== i) })); isCiz(); }
      return;
    }
    if (e.target.closest('[data-gd-ekle]')) {
      const f = $('#isIcerik'), tutar = Number(f.querySelector('[name=gdTutar]').value);
      if (!(tutar > 0)) { f.querySelector('[name=gdTutar]').focus(); bildir('Gider tutarını yazın.'); return; }
      const yeni = { tarih: f.querySelector('[name=gdTarih]').value, tur: f.querySelector('[name=gdTur]').value, tutar, not: f.querySelector('[name=gdNot]').value.trim() };
      isYaz(isAcikId, is => ({ ...is, giderler: [...is.giderler, yeni].sort((a, b) => (a.tarih || '9').localeCompare(b.tarih || '9')) }));
      isCiz(); bildir(`${tl(tutar)} gider yazıldı.`); return;
    }
    if (e.target.closest('[data-ist-ekle]')) {
      const f = $('#isIcerik'), tutar = Number(f.querySelector('[name=ystTutar]').value);
      if (!(tutar > 0)) { f.querySelector('[name=ystTutar]').focus(); bildir('Ödeme tutarını yazın.'); return; }
      const yeni = { tarih: f.querySelector('[name=ystTarih]').value, tur: f.querySelector('[name=ystTur]').value, tutar, not: f.querySelector('[name=ystNot]').value.trim() };
      isYaz(isAcikId, is => ({ ...is, odemeler: [...is.odemeler, yeni].sort((a, b) => (a.tarih || '9').localeCompare(b.tarih || '9')) }));
      isCiz();
      bildir(`${tl(tutar)} ödeme yazıldı.`);
    }
  });
  $('#isIcerik').addEventListener('input', e => { if (!e.target.dataset.msjMetin) return; const a = $('#isIcerik [data-msj-wa]'); if (a) a.href = `https://wa.me/${a.dataset.msjWa}?text=${encodeURIComponent(e.target.value)}`; });
  $('#isTakip').addEventListener('close', () => { msjSec = { id: '', tur: '' }; if (['bugun', 'musteri', 'iscilik'].includes(kagit)) kagitYenidenKur(); });
  $('#isIcerik').addEventListener('change', e => {
    const el = e.target;
    if (el.dataset.istTarih) { const k = el.dataset.istTarih; isYaz(isAcikId, is => { const t = { ...is.tarih }; if (el.value) t[k] = el.value; else delete t[k]; return { ...is, tarih: t }; }); isCiz(); }
    else if (planDegis(el, isAcikId, isCiz)) { /* ödeme planı yazıldı */ }
    else if (el.dataset.msjSec) { msjSec = { id: isAcikId, tur: el.value }; isCiz(); }
    else if (el.dataset.msjKalip) { const k = el.dataset.msjKalip, v = el.value.trim(); tedarikYaz(a => { if (v && v !== mesajKalibi(k)) a.mesaj[k] = v; else delete a.mesaj[k]; }); msjSec = { id: isAcikId, tur: k }; isCiz(); }
    else if (el.dataset.svGun) isYaz(isAcikId, is => ({ ...is, servis: is.servis.map((s, j) => j === Number(el.dataset.svGun) ? { ...s, gun: el.value } : s) }));
    else if (el.dataset.istEkip) { isYaz(isAcikId, is => ({ ...is, ekip: el.value })); isCiz(); }
    else if (el.dataset.ist === 'montajGun') { isYaz(isAcikId, is => ({ ...is, montajGun: Math.max(0, Math.min(30, Math.round(Number(el.value) || 0))) })); isCiz(); }
    else if (el.dataset.ist === 'tutar') { isYaz(isAcikId, is => ({ ...is, tutar: Math.max(0, Number(el.value) || 0) })); isCiz(); }
    else if (el.dataset.ist === 'not') isYaz(isAcikId, is => ({ ...is, not: el.value }));
  });
  $('#projeListe').addEventListener('click', e => {
    const b = e.target.closest('[data-p]');
    if (!b) return;
    const { p, id } = b.dataset;
    if (p === 'is') { $('#projeler').close(); isAc(id); return; }
    if (p === 'ac') { projeAc(id); $('#projeler').close(); return; }
    if (p === 'kopya') projeKopyala(id);
    if (p === 'sil' && confirm(esitDurum() === 'bagli' ? 'Bu proje bütün cihazlardan silinecek. Devam edilsin mi?' : 'Bu proje silinecek. Devam edilsin mi?')) projeSil(id);
    projelerCiz();
  });
  $('#dosyaAc').onclick = dosyaAc;
  $('#kesimAc').onclick = () => kagitAc('kesim');
  $('#planAc').onclick = () => kagitAc('plan');
  $('#etiketAc').onclick = () => kagitAc('etiket');
  $('#yedekAc').onclick = () => { kagitAc('yedek'); ydYenile(); };
  setTimeout(otomatikYedek, 8000); setInterval(otomatikYedek, 30 * 60 * 1000); // her gün bir kez yedek
  $('#uretimAc').onclick = () => { utSon = null; kagitAc('uretim'); };
  $('#maliyetAc').onclick = () => kagitAc('maliyet');
  $('#musteriAc').onclick = () => kagitAc('musteri');
  $('#bugunAc').onclick = () => kagitAc('bugun');
  $('#secenekAc').onclick = () => kagitAc('secenek');
  $('#cevapAc').onclick = () => { cvUyari = ''; cevapCiz(); };
  $('#bgCevapOku').onclick = () => { $('#baglantiPen').close(); cvUyari = ''; cevapCiz(); };
  $('#bgCevap').onchange = baglantiAc;
  $('#bgTel').onchange = () => { const t = $('#bgTel').value.trim(); if (t && !telefonNo(t)) { bildir('Numara anlaşılamadı. Örnek: 0532 000 00 00'); return; } try { localStorage.setItem('kurgu.firma.v1', JSON.stringify({ ...firmaOku(), cevapTel: t })); esitAyarDegisti('firma'); } catch { /* depolama kapalı olabilir */ } baglantiAc(); };
  $('#cevapPen').addEventListener('click', cvTik); $('#cevapCubuk').addEventListener('click', cvTik);
  $('#cevapPen').addEventListener('change', e => { const v = e.target.dataset.cvBitti; if (!v) return; const [i, j] = v.split('|'); isYaz(P.id, is => { const c = JSON.parse(JSON.stringify(is.cevap)); c[i].istek[j].bitti = e.target.checked; return { ...is, cevap: c }; }); });
  $('#topluAc').onclick = () => { tpGor = null; kagitAc('toplu'); };
  $('#yenidenAc').onclick = () => { utSon = null; ykModul = ''; kagitAc('yeniden'); };
  $('#tezgahPlanAc').onclick = () => kagitAc('tezgahplan');
  $('#ledAc').onclick = () => kagitAc('led');
  $('#tesisatAc').onclick = () => kagitAc('tesisat');
  $('#iscilikAc').onclick = () => kagitAc('iscilik');
  $('#sozlesmeAc').onclick = () => { tnDolu = false; kagitAc('sozlesme'); };
  $('#tutanakAc').onclick = () => { tnDolu = false; kagitAc('tutanak'); };
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel']) $('#teknikIcerik').addEventListener(t, tnCiz);
  $('#teknikIcerik').addEventListener('input', e => { if (e.target.dataset.hs) hsDegisti(e.target); });
  $('#teknikIcerik').addEventListener('input', e => {
    if (!e.target.dataset.mrAra) return;
    mrAra = e.target.value; const yer = e.target.selectionStart;
    kagitYenidenKur();
    setTimeout(() => { const i = $('#teknikIcerik [data-mr-ara]'); if (i) { i.focus({ preventScroll: true }); i.setSelectionRange(yer, yer); } }, 20);
  });
  $('#fiyatListeAc').onclick = () => kagitAc('fiyatliste');
  $('#siparisAc').onclick = () => kagitAc('siparis');
  $('#oneriAc').onclick = () => { if ($('#sihirbaz').open) $('#sihirbaz').close(); onGirdi = {}; kagitAc('oneri'); };
  $('#cihazYeriAc').onclick = () => kagitAc('cihazyeri'); $('#zeminAc').onclick = () => kagitAc('zemin'); $('#bakimAc').onclick = () => kagitAc('bakim');
  $('#gonyeAc').onclick = () => kagitAc('gonye'); $('#asmaAc').onclick = () => kagitAc('asma'); $('#profilAc').onclick = () => kagitAc('profil'); $('#hizliAc').onclick = () => kagitAc('hizli'); $('#serbestAc').onclick = () => kagitAc('serbest'); $('#bagMalzemeAc').onclick = () => kagitAc('bagmalzeme'); $('#hesapAc').onclick = () => kagitAc('hesap'); $('#dovizAc').onclick = () => { dvEtki = null; kagitAc('doviz'); }; $('#baslangicAc').onclick = () => kagitAc('baslangic'); $('#tkAktar').onclick = () => takvimAktar(); $('#teslimGunAc').onclick = () => { tgSec = ''; kagitAc('teslimgun'); }; $('#odaOneriAc').onclick = () => { if ($('#sihirbaz').open) $('#sihirbaz').close(); kagitAc('odaoneri'); }; $('#yerOneriAc').onclick = () => { if ($('#sihirbaz').open) $('#sihirbaz').close(); kagitAc('yeroneri'); }; $('#formAc').onclick = () => kagitAc('form'); $('#gardiropAc').onclick = () => { if ($('#sihirbaz').open) $('#sihirbaz').close(); kagitAc('gardirop'); }; $('#bantAc').onclick = () => kagitAc('bant');
  $('#ergoAc').onclick = () => kagitAc('ergo'); $('#hazirAc').onclick = () => kagitAc('hazir');
  $('#fayansAc').onclick = () => kagitAc('fayans');
  $('#camAc').onclick = () => kagitAc('cam');
  $('#ayirmaAc').onclick = () => kagitAc('ayirma'); $('#receteAc').onclick = () => kagitAc('recete');
  $('#programAc').onclick = programAc; $('#takimAc').onclick = () => { tkSorun = ''; kagitAc('takim'); }; $('#kapakAtolyeAc').onclick = () => kapakAtolyeAc(); $('#kapakListeAc').onclick = () => kagitAc('kapakliste');
  $('#teknikIcerik').addEventListener('input', e => { if (e.target.dataset.pgCubuk !== undefined && pgOyna) { pgOyna.dur(); const d = $('#teknikIcerik [data-pg="oynat"]'); if (d) d.textContent = 'Oynat'; pgOyna.goster(Number(e.target.value) / 1000); } });
  $('#kapakSipAc').onclick = () => kagitAc('kapak');
  $('#teklifAc').onclick = () => kagitAc('teklif');
  $('#aksAc').onclick = () => aksKatalogAc('proje');
  document.addEventListener('click', e => { const b = e.target.closest('[data-aks-ac]'); if (b) aksKatalogAc(b.dataset.aksAc); });
  $('#aksKatalog').addEventListener('click', aksKatalogTik);
  document.addEventListener('click', e => { if (e.target.closest('[data-tezgah-ac]')) tezgahKatalogAc(); });
  $('#tezgahKatalog').addEventListener('click', tezgahKatalogTik);
  $('#tezgahAc').onclick = tezgahKatalogAc;
  document.addEventListener('click', e => { const b = e.target.closest('[data-renk-ac]'); if (b) renkKatalogAc(b.dataset.renkHedef); });
  $('#renkKatalog').addEventListener('click', renkKatalogTik);
  $('#rkFotoAc').onclick = $('#rkFotoYeni').onclick = () => { $('#rkFotoDosya').value = ''; $('#rkFotoDosya').click(); };
  $('#rkFotoDosya').onchange = e => rkFotoYukle(e.target.files[0]); $('#rkFotoTuval').onclick = rkFotoTik; $('#rkFotoKapat').onclick = () => { rkf = null; rkFotoYaz(); renkKatalogCiz(); };
  $('#rkFotoBeyaz').onclick = () => { if (!rkf) return; if (rkf.isik) rkf.isik = null; else rkf.beyaz = !rkf.beyaz; rkFotoYaz(); if (!rkf.beyaz) renkKatalogCiz(); };
  $('#rkAra').addEventListener('input', e => { rkYazi = e.target.value; rkSinir = 240; renkKatalogCiz(); });
  $('#rkMarka').addEventListener('change', e => { rkMarka = e.target.value; rkSinir = 240; renkKatalogCiz(); $('#rkListe').scrollTop = 0; });
  $('#rkAra').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); });
  $('#montajAc').onclick = () => kagitAc('montaj');
  $('#denemeAc').onclick = () => kagitAc('deneme');
  $('#denemeKur').onclick = () => { if (confirm('Yeni modüllerin küçük örnekleriyle deneme projesi açılacak. Şu anki projeniz Projeler listesinde kalır. Devam edilsin mi?')) { if (kayitZamani) simdiKaydet(); degistir(() => { P = denemeKur(bosProje()); secili = null; }); sahne.kamera('3b'); } };
  $('#islemeAc').onclick = () => kagitAc('isleme');
  $('#aktarCam').onclick = () => { const v = camListesiCsv(P); projeAyarla(P.ayar); indir(new Blob([v], { type: 'text/csv;charset=utf-8' }), dosyaAdi('csv').replace(/\.csv$/, '-cam-parca-listesi.csv')); $('#aktar').close(); bildir('CAM parça listesi indirildi.'); };
  $('#aktarKod').onclick = () => { const v = modulKodListesiCsv(P); projeAyarla(P.ayar); indir(new Blob([v], { type: 'text/csv;charset=utf-8' }), dosyaAdi('csv').replace(/\.csv$/, '-modul-kod-listesi.csv')); $('#aktar').close(); bildir('Modül kod listesi indirildi.'); };
  $('#aktarMakine').onclick = async () => {
    const d = $('#aktarMakine');
    if (d.disabled) return;
    d.disabled = true; bildir('CNC makine dosyası hazırlanıyor…', 20000);
    try {
      const k = await makinePaketi(P, { firma: firmaOku() });
      indir(new Blob([k.veri], { type: 'application/zip' }), k.ad); $('#aktar').close();
      bildir(`CNC makine dosyası indirildi: ${k.levha} levha programı, ${k.parca} parça${k.atlanan ? ` · makinede yapılmayan ${k.atlanan} işlem (OKU.txt)` : ''}${k.sigmayan ? ` · ${k.sigmayan} parça levhaya sığmadı` : ''}${k.hata ? ` · ${k.hata} parçanın dış hattı kesilemedi` : ''}${k.engel ? ' · denetimden geçmeyen program var, pakete konmadı (OKU.txt)' : ''}.`, 9000);
    } catch (h) { console.error(h); bildir('CNC makine dosyası hazırlanamadı: ' + (h?.message || h), 9000); }
    finally { projeAyarla(P.ayar); d.disabled = false; }
  };
  $('#aktarCnc').onclick = () => { const k = cncPaketi(P); projeAyarla(P.ayar); indir(new Blob([k.veri], { type: 'application/zip' }), k.ad); $('#aktar').close(); bildir(`CNC paketi indirildi: ${k.parca} parça, ${k.klasor} levha türü.`); };
  $('#dekor').addEventListener('change', e => { degistir(() => { P.ayar.dekor = { ...dekorAyari(P), acik: e.target.checked }; }); if (e.target.checked && gorunum.mod !== 'gercek') bildir('Dekor yalnızca “Gerçekçi” ve “Foto” görünümünde çizilir.'); });
  $('#dekorAc').onclick = dekorPencereAc;
  $('#dekorAyar').addEventListener('change', e => { const k = e.target.dataset.dk; if (k) dekorDegistir(k, e.target.checked); else if (e.target.id === 'dkAcik') dekorDegistir('acik', e.target.checked); });
  $('#dekorAyar').addEventListener('click', e => {
    const y = e.target.closest('[data-dk-yogunluk]');
    if (y) dekorDegistir('yogunluk', Number(y.dataset.dkYogunluk));
    else if (e.target.closest('#dkYeniden')) dekorDegistir('tohum', dekorAyari(P).tohum + 1);
  });
  $('#akAra').addEventListener('input', e => { akYazi = e.target.value; aksKatalogCiz(); });
  $('#akAra').addEventListener('keydown', e => { if (e.key === 'Enter') e.preventDefault(); }); // Enter pencereyi kapatmasın
  $('#teknikIcerik').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('[data-ut-no]')) { e.preventDefault(); utOkundu(e.target.value); } }); // el okuyucusu da numarayı yazıp Enter'a basar
  $('#teknikIcerik').addEventListener('click', e => {
    const tkd = e.target.closest('[data-tk-durum]');
    if (tkd) { if (tkd.dataset.tkDurum === 'yenile') teklifYenile(P.id); else durumYap(P.id, 'verildi'); kagitYenidenKur(); return; }
    const eg = e.target.closest('[data-eg-tezgah]'); if (eg) { degistir(() => tezgahYukseltAlcalt(P, Number(eg.dataset.egTezgah))); kagitYenidenKur(); return; }
    const hz = e.target.closest('[data-hz-ac]'); if (hz) { if (hz.dataset.hzAc === 'denetim') { $('#teknikKapat').click(); if (!denetimAcik) $('#denetimAc').click(); } else $('#' + hz.dataset.hzAc).click(); return; }
    if (e.target.closest('[data-bmis=kopya]')) { const t = bmMetni(P, baglantiListesi(P), tedarikOku().baglanti); projeAyarla(P.ayar); navigator.clipboard?.writeText(t).then(() => bildir('Liste kopyalandı; mesaja yapıştırıp gönderin.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.')); return; }
    const fnA = e.target.closest('[data-fn-ac]'); if (fnA) { fotoDuzenle(fnA.dataset.fnAc); return; }
    const fnI = e.target.closest('[data-fn-indir]'); if (fnI) { fotoIndir(fnI.dataset.fnIndir); return; }
    const lk = e.target.closest('button[data-lk],[data-lk-sil]'); if (lk) { levhaTik(lk.dataset); return; }
    const ts = e.target.closest('[data-ts]'); if (ts) { tasarrufTik(ts.dataset.ts); return; }
    const pg = e.target.closest('[data-pg],[data-pg-ac],[data-pg-kes]'); if (pg) { pgTik(pg); return; }
    const tk = e.target.closest('[data-tk-is],[data-tk-sil],[data-tk-yenilendi],[data-tk-yapildi],[data-tk-bsil]'); if (tk) { tkTik(tk); return; }
    if (e.target.closest('[data-bg-takim]')) { tkSorun = ''; kagitAc('takim'); return; }
    const ka = e.target.closest('[data-ka-is],[data-ka-ac],[data-ka-kitap],[data-ka-hazir],[data-kl-is],[data-kl-sil],[data-kl-git]'); if (ka) { kaTik(ka); return; }
    const sil = e.target.closest('[data-aks-sil]');
    if (sil) { aksesuarSil(Number(sil.dataset.aksSil)); return; }
    const stokEkle = e.target.closest('[data-stok-ekle]');
    if (stokEkle) { try { if (artikEkle(JSON.parse(stokEkle.dataset.stokEkle))) kagitYenidenKur(); } catch { /* bozuk veri */ } return; }
    if (e.target.closest('[data-stok-elle]')) {
      const k = $('#teknikIcerik'), al = a => k.querySelector(`[data-stok-alan="${a}"]`)?.value;
      const g = kesimPlani(P).gruplar[Number(al('grup'))]; projeAyarla(P.ayar);
      if (g && artikEkle({ malzeme: g.malzeme, tur: g.tur, renk: g.renk, kalinlik: g.kalinlik, boy: al('boy'), en: al('en') })) kagitYenidenKur();
      return;
    }
    const stokSil = e.target.closest('[data-stok-sil]');
    if (stokSil) {
      const s = artikOku().find(x => x.id === stokSil.dataset.stokSil);
      if (s && confirm(`${s.boy} × ${s.en} mm artık stoktan düşülsün mü? (Kesildiyse ya da artık elinizde yoksa.)`)) { artikYaz(l => l.filter(x => x.id !== s.id)); kagitYenidenKur(); }
      return;
    }
    if (e.target.closest('[data-ted-ekle]')) { tedarikYaz(a => a.liste.push({ id: yeniKimlik(), ad: '', tel: '', not: '' })); kagitYenidenKur(); setTimeout(() => { const l = $('#teknikIcerik').querySelectorAll('[data-ted-alan$=".ad"]'); l[l.length - 1]?.focus(); }, 0); return; }
    const tsil = e.target.closest('[data-ted-sil]');
    if (tsil) { const t = tedarikOku().liste[Number(tsil.dataset.tedSil)]; if (t && confirm(`“${t.ad || 'Adsız tedarikçi'}” listeden çıkarılsın mı? Ona ayrılan kalemler “Tedarikçi seçilmedi” bölümüne geçer.`)) { tedarikYaz(a => a.liste.splice(Number(tsil.dataset.tedSil), 1)); kagitYenidenKur(); } return; }
    const mrY = e.target.closest('[data-mr-yeni]');
    if (mrY) { const g = musteriAra(mrListe(), mrAra)[Number(mrY.dataset.mrYeni)]; if (g) musteriyeYeniIs(g); return; }
    const mrA = e.target.closest('[data-mr-ac]');
    if (mrA) { projeAc(mrA.dataset.mrAc); $('#teknikKapat').click(); bildir('Proje açıldı.'); return; }
    const mrI = e.target.closest('[data-mr-is]');
    if (mrI) { isAc(mrI.dataset.mrIs); return; }
    if (e.target.closest('[data-yd-indir]')) { yedekIndir(); return; }
    if (e.target.closest('[data-fl-disa]')) { indir(new Blob([fiyatCsv(flKalemler())], { type: 'text/csv;charset=utf-8' }), `ARTAPP-fiyat-listesi-${gunAnahtari()}.csv`); return; }
    if (e.target.closest('[data-fl-temizle]')) { fl = { iskonto: fl.iskonto, kdv: fl.kdv, sonuc: fl.sonuc, onceki: fl.onceki }; kagitYenidenKur(); return; }
    if (e.target.closest('[data-fl-uygula-hepsi]')) { flUygula(); return; }
    if (e.target.closest('[data-fl-geri]')) {
      if (!fl.onceki || !confirm('Fiyatlar güncellemeden önceki hâline dönsün mü?')) return;
      try { localStorage.setItem('kurgu.fiyat.v1', JSON.stringify(fl.onceki)); esitAyarDegisti('fiyat'); } catch { /* depolama kapalı */ }
      fl.onceki = null; fl.sonuc = null; flEsle(); bildir('Fiyatlar geri alındı.'); kagitYenidenKur(); return;
    }
    const ydI = e.target.closest('[data-yd-ic-indir],[data-yd-ic-yukle]');
    if (ydI) {
      icYedekOku(ydI.dataset.ydIcIndir || ydI.dataset.ydIcYukle).then(y => {
        if (!y) return bildir('Yedek bulunamadı.');
        if (ydI.dataset.ydIcIndir) indir(new Blob([JSON.stringify(y)], { type: 'application/json' }), `ARTAPP-yedek-${gunAnahtari(new Date(y.tarih))}.json`);
        else yedektenYukle(yedekCoz(JSON.stringify(y)));
      }).catch(() => bildir('Yedek okunamadı.'));
      return;
    }
    if (e.target.closest('[data-yd-klasor]')) {
      showDirectoryPicker({ id: 'artapp-yedek', mode: 'readwrite' }).then(async k => { await klasorKaydet(k); await klasorYedegi(true); bildir('Yedek klasörü seçildi; her gün buraya yedek yazılır.'); ydYenile(); }).catch(h => { if (h?.name !== 'AbortError') bildir('Klasör seçilemedi.'); });
      return;
    }
    if (e.target.closest('[data-yd-izin]')) { klasorOku().then(k => k?.requestPermission({ mode: 'readwrite' })).then(() => klasorYedegi(true)).then(ydYenile); return; }
    if (e.target.closest('[data-yd-klasor-yaz]')) { klasorYedegi(true).then(ok => { bildir(ok ? 'Yedek klasöre yazıldı.' : 'Klasöre yazılamadı; izni yenileyin.'); ydYenile(); }); return; }
    if (e.target.closest('[data-yd-klasor-birak]')) { if (confirm('Klasöre kendiliğinden yedek alma bırakılsın mı? Klasördeki dosyalar silinmez.')) klasorKaydet(null).then(ydYenile); return; }
    const utA = e.target.closest('[data-ut-asama]');
    if (utA) { utAsama = utA.dataset.utAsama; utSon = null; kagitYenidenKur(); return; }
    if (e.target.closest('[data-ut-yaz]')) { const i = $('#teknikIcerik [data-ut-no]'); utOkundu(i?.value || ''); return; }
    if (e.target.closest('[data-ut-okut]')) { utKameraAc(); return; }
    const utH = e.target.closest('[data-ut-hepsi]');
    if (utH) {
      const ad = ASAMALAR.find(a => a[0] === utH.dataset.utHepsi)?.[1], L = uretimDurumu(P).liste; projeAyarla(P.ayar);
      if (!confirm(`Bu işin bütün parçaları (${L.length}) “${ad}” olarak işaretlensin mi?`)) return;
      uretimYaz(u => L.reduce((y, x) => utH.dataset.utHepsi === 'bant' && !x.bant ? y : asamaIsaretle(y, x.no, utH.dataset.utHepsi), u));
      utSon = { yazi: `Bütün parçalar “${ad}” işaretlendi.` }; kagitYenidenKur(); return;
    }
    const mkAc = e.target.closest('[data-mk-ac]');
    if (mkAc) { const t = mkAc.dataset.mkAc; if (t === '3b') $('#teknikKapat').click(); else kagitAc(t); return; }
    const mkOda = e.target.closest('[data-mk-oda]');
    if (mkOda) { const i = Number(mkOda.dataset.mkOda); if (i !== P.aktifOda) degistir(() => { odaSec(P, i); secili = null; $('#oda').dataset.yenile = '1'; }); $('#teknikKapat').click(); sahne.kamera('3b'); return; }
    const mkLink = e.target.closest('[data-mk-link]')?.dataset.mkLink;
    if (mkLink) {
      if (mkLink === 'ac') ustaLinkAc();
      else if (mkLink === 'oku') { cvUyari = ''; cevapCiz(); }
      else if (mkLink === 'yolla') window.open(`https://wa.me/${usta.tel}?text=${encodeURIComponent(ustaMetni())}`, '_blank', 'noopener');
      else navigator.clipboard?.writeText(ustaMetni()).then(() => bildir('Metin kopyalandı; mesaja yapıştırıp gönderin.'), () => bildir('Kopyalanamadı.'));
      return;
    }
    const mkSil = e.target.closest('[data-mk-foto-sil]');
    if (mkSil) { if (confirm('Fotoğraf silinsin mi?')) { montajYaz(m => { m.foto.splice(Number(mkSil.dataset.mkFotoSil), 1); }); kagitYenidenKur(); } return; }
    if (e.target.closest('[data-mke-ekle]')) {
      const al = a => $(`#teknikIcerik [data-mke-alan="${a}"]`), modul = al('modul').value, tur = al('tur').value, not = al('not').value.trim();
      if (!not && ['diger', 'hirdavat'].includes(tur)) { bildir('Eksiği kısaca yazın.'); al('not').focus(); return; }
      montajYaz(m => { m.eksikler.push({ id: yeniKimlik(), modul, ad: modul ? al('modul').selectedOptions[0].textContent : '', tur, not, gun: bugunu(), bitti: '', servis: '', foto: '' }); });
      kagitYenidenKur(); bildir('Eksik listeye eklendi.'); return;
    }
    const mke = e.target.closest('[data-mke-bitti],[data-mke-ac],[data-mke-sil],[data-mke-kes]');
    if (mke) {
      const d = mke.dataset, id = d.mkeBitti || d.mkeAc || d.mkeSil || d.mkeKes, x = isBilgisi(P).montaj.eksikler.find(q => q.id === id); if (!x) return;
      if (d.mkeKes) { utSon = null; ykNeden = { olcu: 'olcu', eksik: 'eksik' }[x.tur] || 'kirik'; kagitAc('yeniden'); const g = [...document.querySelectorAll('#teknikIcerik [data-yk-modul]')].find(q => q.dataset.ykModul === x.ad.replace(/No (\d+) /, 'No $1 · ')); if (g) { g.open = true; g.closest('.ykSec').open = true; g.scrollIntoView({ block: 'center' }); } return; }
      if (d.mkeSil && !confirm('Bu eksik listeden silinsin mi?')) return;
      montajYaz(m => { if (d.mkeSil) m.eksikler = m.eksikler.filter(q => q.id !== id); else m.eksikler.find(q => q.id === id).bitti = d.mkeBitti ? bugunu() : ''; }); kagitYenidenKur(); return;
    }
    if (e.target.closest('[data-mk-bitti]')) {
      const I = montajIlerleme(P); projeAyarla(P.ayar);
      if (!I.tamam && !confirm(`İşaretlenmemiş ${I.modul - I.takilan} dolap ve ${I.kontrolToplam - I.kontrol} kontrol var. Yine de teslim edildi olarak işaretlensin mi?`)) return;
      const acik = isBilgisi(P).montaj.eksikler.filter(eksikAcik), yer = SERVIS_SINIR - isBilgisi(P).servis.length;
      if (acik.length && yer >= acik.length && confirm(`${acik.length} eksik açık. Servis kaydına yazılsın mı? (İptal: eksik listesinde açık kalır)`)) isYaz(P.id, is => ({ ...is, servis: [...is.servis, ...acik.map(x => ({ tarih: bugunu(), sorun: eksikYazi(x), gun: '', bitti: '', yapilan: '' }))], montaj: { ...is.montaj, eksikler: is.montaj.eksikler.map(x => eksikAcik(x) ? { ...x, servis: bugunu() } : x) } }));
      isYaz(P.id, is => durumDegis(is, 'teslim')); bildir('İş teslim edildi olarak işaretlendi.'); kagitYenidenKur(); return;
    }
    const sbA = e.target.closest('[data-sb-is],[data-sb-sil]'); if (sbA) { sbTik(sbA); return; }
    const bsA = e.target.closest('[data-bs-ac]'); if (bsA) { $('#teknikKapat').click(); $('#' + bsA.dataset.bsAc).click(); return; }
    const tgA = e.target.closest('[data-tg-sil],[data-tg-ekle],[data-tg-kopya],[data-tg-yaz]'); if (tgA) { tgTik(tgA); return; }
    const ooA = e.target.closest('[data-oo-ac],[data-oo-sakla]');
    if (ooA) { const s = ooA.dataset.ooAc == null, i = Number(s ? ooA.dataset.ooSakla : ooA.dataset.ooAc), o = ooListe?.liste[i], ad = o ? `${ODA_ONERI[ooListe.ayar.tur]}: ${o.ad}` : ''; if (!s) gardiropAc(i, o, ad); else if (gardiropSakla(i, o, ad)) ooA.disabled = true; return; }
    const yoA = e.target.closest('[data-yo-ac],[data-yo-sakla]');
    if (yoA) { const s = yoA.dataset.yoAc == null, i = Number(s ? yoA.dataset.yoSakla : yoA.dataset.yoAc), o = yoListe?.liste[i], ad = o ? `${YER_ONERI[yoListe.ayar.tur].ad}: ${o.ad}` : ''; if (!s) gardiropAc(i, o, ad); else if (gardiropSakla(i, o, ad)) yoA.disabled = true; return; }
    const hfA = e.target.closest('[data-hf-is],[data-fm-is]');
    if (hfA) { if (hfA.dataset.hfIs) hfTik(hfA.dataset.hfIs); else fmTik(hfA.dataset.fmIs); return; }
    const gaA = e.target.closest('[data-ga-ac],[data-ga-sakla]');
    if (gaA) { if (gaA.dataset.gaAc != null) gardiropAc(Number(gaA.dataset.gaAc)); else if (gardiropSakla(Number(gaA.dataset.gaSakla))) gaA.disabled = true; return; }
    const onA = e.target.closest('[data-on-ac],[data-on-sakla]');
    if (onA) { if (onA.dataset.onAc != null) oneriAc(Number(onA.dataset.onAc)); else { oneriSakla(Number(onA.dataset.onSakla)); onA.disabled = true; } return; }
    if (e.target.closest('[data-sk-ekle]')) { if (secenekListesi(P).length < SECENEK_SINIR) secenekEkle($('#teknikIcerik [data-sk-ad]')?.value.trim()); return; }
    const skG = e.target.closest('[data-sk-gec]');
    if (skG) { secenekGec(skG.dataset.skGec); return; }
    const skS = e.target.closest('[data-sk-sil]');
    if (skS) { const s = secenekListesi(P).find(x => x.id === skS.dataset.skSil); if (s && confirm(`“${s.ad}” seçeneği silinsin mi? Ekrandaki çizim değişmez.`)) { secenekYaz(l => { l.splice(l.findIndex(x => x.id === s.id), 1); }); kagitYenidenKur(); } return; }
    if (e.target.closest('[data-tp-geri]')) { tpGor = null; kagitYenidenKur(); return; }
    const tpK = e.target.closest('[data-tp-kur]');
    if (tpK) {
      const f = tpK.closest('form'), al = k => f.querySelector(`[data-tpk="${k}"]`).value, eski = topluAyari(P), adet = Math.round(Number(al('adet')));
      if (!(adet >= 1)) { bildir('Daire sayısını yazın.'); return; }
      if (eski.daire.some(d => d.durum !== 'bekler' || d.not) && !confirm('Dairelerin durumu ve notları silinip liste baştan kurulsun mu?')) return;
      degistir(() => { P.toplu = topluAyari({ toplu: { ...eski, daire: daireKur({ adet, on: al('on').trim(), bas: Math.round(Number(al('bas'))) || 0, ayna: al('ayna') }) } }); });
      kagitYenidenKur(); return;
    }
    const tpG = e.target.closest('[data-tp-gor]');
    if (tpG) {
      const [ne, no] = tpG.dataset.tpGor.split('|');
      if (ne !== 'cnc') { tpGor = { ne, no: Number(no) }; kagitYenidenKur(); $('#teknikIcerik').scrollTop = 0; return; }
      const q = tpPartiler()[no - 1]; tpG.disabled = true; bildir('CNC makine dosyası hazırlanıyor…', 60000);
      makinePaketi(q, { firma: firmaOku() }).then(k => { indir(new Blob([k.veri], { type: 'application/zip' }), k.ad); bildir(`Parti ${no} indirildi: ${k.levha} program, ${k.parca} parça${k.atlanan ? ` · makinede yapılmayan ${k.atlanan} işlem (OKU.txt)` : ''}${k.sigmayan ? ` · ${k.sigmayan} parça levhaya sığmadı` : ''}.`, 7000); })
        .catch(h => { console.error(h); bildir('CNC makine dosyası hazırlanamadı: ' + (h?.message || h), 9000); }).finally(() => { projeAyarla(P.ayar); tpG.disabled = false; });
      return;
    }
    const tpS = e.target.closest('[data-tp-kesildi]');
    if (tpS) { degistir(() => { const T = topluAyari(P), i = (Number(tpS.dataset.tpKesildi) - 1) * T.parti; for (const d of T.daire.slice(i, i + T.parti)) if (d.durum === 'bekler') { d.durum = 'kesildi'; d.tarih = bugunu(); } P.toplu = T; }); kagitYenidenKur(); return; }
    if (e.target.closest('[data-tp-ayna]')) {
      if (kayitZamani) simdiKaydet();
      const q = aynaliYeni(P); $('#teknikKapat').click(); degistir(() => { P = q; secili = null; }); sahne.kamera('3b'); bildir('Aynalı daire ayrı proje olarak açıldı. Asıl çizim Projeler listesinde duruyor; onu değiştirirseniz bu kopya kendiliğinden değişmez.', 9000); return;
    }
    const ykS = e.target.closest('[data-yk-sil]');
    if (ykS) { isYaz(P.id, is => ({ ...is, yeniden: is.yeniden.filter(k => k.id !== ykS.dataset.ykSil) })); utSon = null; kagitYenidenKur(); return; }
    if (e.target.closest('[data-yk-bitti]')) { yenidenBitti(); return; }
    if (e.target.closest('[data-yk-etiket]')) { document.documentElement.classList.add('yalnizEtiket'); const bit = () => document.documentElement.classList.remove('yalnizEtiket'); window.addEventListener('afterprint', bit, { once: true }); window.print(); return; }
    const ykC = e.target.closest('[data-yk-cnc]');
    if (ykC) {
      const { C, plan } = yenidenHazirla(); ykC.disabled = true; bildir('CNC makine dosyası hazırlanıyor…', 20000);
      makinePaketi(P, { firma: firmaOku(), yeniden: yenidenMakine(C, plan) }).then(k => { indir(new Blob([k.veri], { type: 'application/zip' }), k.ad); bildir(`CNC makine dosyası indirildi: ${k.levha} program, ${k.parca} parça${k.atlanan ? ` · makinede yapılmayan ${k.atlanan} işlem (OKU.txt)` : ''}.`, 7000); })
        .catch(h => { console.error(h); bildir('CNC makine dosyası hazırlanamadı: ' + (h?.message || h), 9000); }).finally(() => { projeAyarla(P.ayar); ykC.disabled = false; });
      return;
    }
    if (e.target.closest('[data-ts-ekle]')) {
      const l = oneriModulleri(tesisatOnerisi(P).duvarda); projeAyarla(P.ayar);
      degistir(() => { P.moduller.push(...l); }); kagitYenidenKur(); bildir(`${l.length} tesisat noktası çizime eklendi. “Geri al” ile kaldırabilirsiniz.`); return;
    }
    if (kagit === 'sozlesme' && planTik(e, P.id, $('#teknikIcerik'), kagitYenidenKur)) return;
    if (e.target.closest('[data-ca-ekle]')) { if (calismaEkle($('#teknikIcerik'))) { caAy = caSon.gun.slice(0, 7) <= bugunu().slice(0, 7) ? caSon.gun.slice(0, 7) : caAy; kagitYenidenKur(); } return; }
    const caS = e.target.closest('[data-ca-sil]');
    if (caS) { if (calismaSil(caS.dataset.caIs, Number(caS.dataset.caSil))) kagitYenidenKur(); return; }
    const caH = e.target.closest('[data-ca-hiz]');
    if (caH) { const [t, n] = caH.dataset.caHiz.split('|'); tedarikYaz(a => { a.sure[t] = Number(n); }); bildir('Süre tahminleri bundan sonra sizin hızınızla hesaplanır.'); kagitYenidenKur(); return; }
    const usD = e.target.closest('[data-us-ekle],[data-us-sil]');
    if (usD) { tedarikYaz(a => { if (usD.dataset.usEkle) a.ustalar.push({ id: yeniKimlik(), ad: '', ucret: 0 }); else a.ustalar.splice(Number(usD.dataset.usSil), 1); }); kagitYenidenKur(); $('#teknikIcerik .caAyar details').open = true; if (usD.dataset.usEkle) [...$('#teknikIcerik').querySelectorAll('[data-us$="|ad"]')].pop()?.focus(); return; }
    if (e.target.closest('[data-tn-imza]')) { tnImzaKaydet(); return; }
    if (e.target.closest('[data-tn-temizle]')) { const c = $('#teknikIcerik [data-tn-tuval]'); c.getContext('2d').clearRect(0, 0, c.width, c.height); tnDolu = false; return; }
    if (e.target.closest('[data-cy-kayit]')) {
      if (confirm('Evye ve ocak dolaplarının kesim listesi değişecek: ön ve arka kayıt dik durur, ocağın altındaki üst çekmece alçalır. Geri al düğmesiyle dönebilirsiniz. Devam edilsin mi?')) { degistir(() => { P.ayar.kayitKural = 1; projeAyarla(P.ayar); }); kagitYenidenKur(); }
      return;
    }
    if (e.target.closest('[data-cy-baglanti]')) {
      if (confirm('Kör köşe, cihaz, şapkalık raflı, düşer kapaklı ve üst kapama tablalı dolapların delikleri, kör köşenin kesim listesi de değişecek. Geri al düğmesiyle dönebilirsiniz. Devam edilsin mi?')) { degistir(() => { P.ayar.baglantiKural = 1; projeAyarla(P.ayar); }); kagitYenidenKur(); }
      return;
    }
    if (e.target.closest('[data-cy-dolap]')) {
      if (confirm('TV ünitesinin, lavabolu ve kavisli dolapların kesim listesi değişecek. Geri al düğmesiyle dönebilirsiniz. Devam edilsin mi?')) { degistir(() => { P.ayar.dolapKural = 1; projeAyarla(P.ayar); }); kagitYenidenKur(); }
      return;
    }
    if (e.target.closest('[data-cy-kural]')) {
      if (confirm('Cihaz dolaplarının kesim listesi değişecek: bulaşık makinesinin gövdesi kalkar, fırının altına raf gelir, ankastre buzdolabının ortasındaki raf yukarı çıkar. Geri al düğmesiyle dönebilirsiniz. Devam edilsin mi?')) { degistir(() => { P.ayar.cihazKural = 1; projeAyarla(P.ayar); }); kagitYenidenKur(); }
      return;
    }
    if (e.target.closest('[data-tn-imza-sil]')) { if (confirm('Müşterinin imzası silinsin mi?')) { if (kagit === 'sozlesme') sozlesmeYaz(s => { s.imza = ''; s.imzaTutar = 0; }); else tutanakYaz(t => { t.imza = ''; }); kagitYenidenKur(); } return; }
    const pnT = e.target.closest('[data-pn-is]'); if (pnT) { if (pnT.dataset.pnIs !== P.id) projeAc(pnT.dataset.pnIs); kagitAc('uretim'); return; }
    const bgT = e.target.closest('[data-bg-kart],[data-bg-siparis],[data-bg-uretim]');
    if (bgT) { const [k, t] = bgT.dataset.bgKart ? [bgT.dataset.bgKart, 'montajkart'] : bgT.dataset.bgSiparis ? [bgT.dataset.bgSiparis, 'siparis'] : [bgT.dataset.bgUretim, 'uretim']; if (k !== P.id) projeAc(k); kagitAc(t); return; }
    if (e.target.closest('[data-sp-edildi]')) {
      const g = bugunu(), l = [P.id, ...spEk];
      for (const id of l) isYaz(id, is => ({ ...is, siparis: g }));
      bildir(l.length > 1 ? `${l.length} iş sipariş edildi olarak işaretlendi.` : 'İş sipariş edildi olarak işaretlendi.'); kagitYenidenKur(); return;
    }
    if (e.target.closest('[data-sp-geri]')) { isYaz(P.id, is => ({ ...is, siparis: '' })); kagitYenidenKur(); return; }
    if (e.target.closest('[data-hs-dus]')) {
      const { kalem, stok } = stoktanDus(P, fiyatOku(), tedarikOku()); projeAyarla(P.ayar);
      const n = Object.keys(kalem).length;
      if (!n) { bildir('Stokta bu işe yarayan hırdavat yok.'); return; }
      if (!confirm(`Bu işte kullanılacak ${n} kalem stoktan düşülsün mü? Eksik kalanlar siparişe girer.`)) return;
      tedarikYaz(a => { a.stok = stok; });
      degistir(() => { P.ayar.hirdavatDusulen = { tarih: bugunu(), kalem }; });
      bildir(`${n} kalem stoktan düşüldü.`); kagitYenidenKur(); return;
    }
    if (e.target.closest('[data-hs-geri]')) {
      if (!confirm('Stoktan düşme geri alınsın mı? Düşülen miktarlar stoğa geri eklenir.')) return;
      const stok = stogaGeriKoy(P, fiyatOku(), tedarikOku()); projeAyarla(P.ayar);
      tedarikYaz(a => { a.stok = stok; });
      degistir(() => { delete P.ayar.hirdavatDusulen; });
      kagitYenidenKur(); return;
    }
    if (e.target.closest('[data-cs-kopya]')) {
      const f = firmaOku(), c = csBilgi(), metin = camMetni(camSiparisi(P), { firma: f.ad, no: c.no, tarih: c.gun, proje: [P.ad, P.bilgi?.musteri].filter(Boolean).join(' · '), iletisim: f.iletisim }); projeAyarla(P.ayar);
      navigator.clipboard?.writeText(metin).then(() => bildir('Cam siparişi metni kopyalandı; mesaja yapıştırabilirsiniz.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.'));
      return;
    }
    if (e.target.closest('[data-kapak-kopya]')) {
      const K = kapakSiparisi(P, { hepsi: kapakHepsi, dis: new Set(tedarikOku().disKapak) }), f = firmaOku(); projeAyarla(P.ayar);
      const metin = kapakMetni(K, { firma: f.ad, no: siparisNo(P).replace(/^S-/, 'K-'), tarih: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), proje: [P.ad, P.bilgi?.musteri].filter(Boolean).join(' · '), iletisim: f.iletisim });
      navigator.clipboard?.writeText(metin).then(() => bildir('Kapak siparişi metni kopyalandı; mesaja yapıştırabilirsiniz.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.'));
      return;
    }
    const kopya = e.target.closest('[data-ted-kopya]');
    if (kopya) {
      const a = tedarikOku(), tpS = kagit === 'toplu' ? tpPartiler() : null, ekler = tpS ? tpS.slice(1) : spToplu().ekler, s = siparisler(ekler.length || tpS ? topluKalemler(tpS || [P, ...ekler], fiyatOku(), a) : siparisKalemleri(P, fiyatOku(), a), a).find(x => x.ted?.id === kopya.dataset.tedKopya); projeAyarla(P.ayar);
      const f = firmaOku(), metin = s ? siparisMetni(s, { firma: f.ad, no: siparisNo(P), tarih: new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }), proje: tpS ? tpAdi() : siparisIsi([P, ...ekler]), iletisim: f.iletisim }) : '';
      if (metin) navigator.clipboard?.writeText(metin).then(() => bildir('Sipariş metni kopyalandı; mesaja yapıştırabilirsiniz.'), () => bildir('Kopyalanamadı: tarayıcı izin vermedi.'));
      return;
    }
    if (e.target.closest('[data-teklif="gorsel"]')) { teklifGorsel = teklifGorselAl(true); kagitYenidenKur(); }
    const is = e.target.closest('[data-isleme-is]')?.dataset.islemeIs;
    if (is === 'varsayilan') { // projedeki ölçüler bu cihazın başlangıç ölçüsü olur
      const k = islemeKurali(P), temel = islemeTemeli(P), fark = Object.fromEntries(Object.entries(k).filter(([a, v]) => temel[a] !== v));
      try { localStorage.setItem('kurgu.isleme.v1', JSON.stringify(fark)); } catch { /* depolama kapalı olabilir */ }
      islemeVarsayilanKoy(fark); bildir('İşleme ölçüleri bu cihazda varsayılan yapıldı.'); kagitYenidenKur();
    } else if (is === 'sifirla') {
      try { localStorage.removeItem('kurgu.isleme.v1'); } catch { /* yok say */ }
      islemeVarsayilanKoy({}); degistir(() => { delete P.ayar.isleme; }); kagitYenidenKur();
    }
  });
  window.addEventListener('resize', () => { if (kagit === 'teklif') teklifOlcek(); });
  $('#renderAc').onclick = renderAl;
  $('#videoAc').onclick = videoAc;
  $('#videoBaslat').onclick = videoHazirla;
  $('#videoDurdur').onclick = () => { videoDur = true; };
  $('#video').addEventListener('close', () => { videoDur = true; });
  $('#videoKaydet').onclick = () => { if (videoDosya) indir(videoDosya.blob, videoAdi()); };
  $('#videoPaylas').onclick = async () => { try { await navigator.share({ files: [videoFile()], title: P.ad || 'Sunum videosu' }); } catch (h) { if (h?.name !== 'AbortError') $('#videoDurum').textContent = 'Paylaşılamadı; “Kaydet” ile dosyayı indirip gönderebilirsiniz.'; } };
  $('#fotoAc').onclick = fotoAc;
  oymaBagla();
  $('#geziAc').onclick = geziAc; $('#geziPlan').onclick = geziTikla; $('#geziBaslat').onclick = geziHazirla;
  $('#geziSil').onclick = () => { gez.l.splice(gez.sec, 1); gez.sec = Math.max(0, gez.sec - 1); geziPlanCiz(); };
  $('#geziAd').oninput = e => { const n = gez.l[gez.sec]; if (n) n.ad = e.target.value.trim() || 'Nokta ' + (gez.sec + 1); };
  $('#geziDurdur').onclick = () => { gez.kesildi = true; gez.is?.durdur(); };
  $('#geziKaydet').onclick = () => { indir(geziBlob(), dosyaAdi('html').replace(/\.html$/, '-360-gezi.html')); bildir('Gezi dosyası kaydedildi. WhatsApp’tan dosya olarak gönderebilirsiniz.'); };
  $('#geziResim').onclick = geziResimler;
  document.addEventListener('click', e => { const b = e.target.closest('[data-kapak]'); if (b) kapakKatalogAc(b.dataset.kapak); });
  $('#kapakKatalog').addEventListener('click', kapakKatalogTik);
  document.addEventListener('click', e => { if (e.target.closest('[data-tac-ac]')) tacKatalogAc(); });
  $('#tacKatalog').addEventListener('click', tacKatalogTik);
  document.addEventListener('click', e => { const b = e.target.closest('[data-kulp]'); if (b) kulpKatalogAc(b.dataset.kulp); });
  $('#kulpKatalog').addEventListener('click', kulpKatalogTik);
  $('#fotoBaslat').onclick = fotoCalistir;
  $('#fotoDurdur').onclick = () => fotoIs?.durdur(true);
  $('#fotoKaydet').onclick = () => $('#fotoTuval').toBlob(b => { if (b) indir(b, dosyaAdi('png').replace(/\.png$/, '-foto.png')); }, 'image/png');
  $('#foto').addEventListener('close', () => { if (fotoIs && !fotoIs.bitti) { fotoIs.durdur(false); $('#fotoDurdur').disabled = true; $('#fotoDurum').textContent = 'Durduruldu.'; } });
  $('#teknikIcerik').addEventListener('change', kagitDegisti);
  $('#kesimCsvIndir').onclick = () => {
    const mal = kagit === 'maliyet';
    indir(new Blob([mal ? maliyetCsv(P, fiyatOku()) : kesimCsv(P)], { type: 'text/csv;charset=utf-8' }), dosyaAdi('csv').replace(/\.csv$/, mal ? '-maliyet.csv' : '-kesim.csv'));
    projeAyarla(P.ayar);
  };
  $('#teknikAc').onclick = () => kagitAc('teknik');
  $('#teknikKapat').onclick = () => { if (usta && kagit !== 'montajkart') { kagitAc('montajkart'); return; } const geri = kagit === 'tahta'; $('#teknik').hidden = true; $('#teknikIcerik').innerHTML = ''; kagit = ''; if (geri) tahtaGoster(); }; // modül teknik resminden tahtaya dönülür
  $('#teknikYazdir').onclick = () => window.print();
  $('#ornek').onclick = () => { if (confirm('Mevcut çizimin yerine örnek mutfak açılacak. Devam edilsin mi?')) { degistir(() => { P = ornekProje(); secili = null; }); sahne.kamera('3b'); } };
  $('#indir').onclick = () => indir(new Blob([JSON.stringify(P, null, 2)], { type: 'application/json' }), dosyaAdi('json'));
  $('#ac').onclick = () => $('#dosya').click();
  const projeDosyasiAc = async f => {
    try {
      if (f.size > 20 * 1024 * 1024) throw new Error('büyük');
      const p = JSON.parse(await f.text());
      if (p.surum !== 1 || !Array.isArray(p.moduller) || !p.oda) throw new Error('biçim');
      degistir(() => { P = { ...bosProje(), ...p, id: yeniKimlik() }; secili = null; }); // dosyadan açılan proje ayrı kayıt olur
      sahne.kamera('3b');
      bildir(`“${P.ad || 'Proje'}” açıldı ve Projeler listesine ayrı bir proje olarak eklendi.`);
    } catch { alert('Bu dosya bir proje dosyası olarak okunamadı.'); }
  };
  $('#dosya').addEventListener('change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) projeDosyasiAc(f); });
  // Proje dosyasını pencereye sürükleyip bırakmak "Dosyadan aç" ile aynıdır (dosya seçme alanına bırakılan dosya o alana gider)
  const dosyaSuruklemesi = e => [...(e.dataTransfer?.types || [])].includes('Files');
  window.addEventListener('dragover', e => { if (dosyaSuruklemesi(e)) { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; } });
  window.addEventListener('drop', e => {
    if (!dosyaSuruklemesi(e) || e.target?.matches?.('input[type=file]')) return;
    e.preventDefault(); // tarayıcı dosyayı sayfanın yerine açmasın
    if (!$('#teknik').hidden || document.querySelector('dialog[open]:not(.yanda)')) { bildir('Proje dosyasını açmak için önce açık pencereyi kapatın.'); return; }
    const f = [...e.dataTransfer.files].find(d => /\.(json|txt)$/i.test(d.name));
    if (f) projeDosyasiAc(f); else bildir('Buraya yalnızca ARTAPP proje dosyası (.json ya da .txt) bırakılabilir.');
  });
  // Paylaş: projeyi dosya olarak cihazın paylaşma menüsüne verir (WhatsApp, e-posta…); paylaşma menüsü olmayan cihazda dosya indirilir.
  // Paylaşılan dosya .txt uzantılıdır: tarayıcılar .json dosyasının paylaşılmasına izin vermez. İçerik "Dosyaya kaydet" ile aynıdır.
  $('#paylas').onclick = async () => {
    const metin = JSON.stringify(P), ad = dosyaAdi('json').replace(/\.json$/, '.artapp.txt');
    let dosya = null;
    try { dosya = new File([metin], ad, { type: 'text/plain' }); } catch { /* File desteklenmiyorsa indirilir */ }
    let paylasilir = false;
    try { paylasilir = !!(dosya && navigator.share && navigator.canShare?.({ files: [dosya] })); } catch { paylasilir = false; }
    if (paylasilir) {
      try {
        await navigator.share({ files: [dosya], title: P.ad || 'ARTAPP projesi' });
        bildir('Proje dosyası paylaşıldı. Öbür cihazda “⋯ › Dosyadan aç” ile açılır.', 7000);
        return;
      } catch (h) { if (h?.name === 'AbortError') return; /* paylaşma başarısız: aşağıda indirilir */ }
    }
    indir(new Blob([JSON.stringify(P, null, 2)], { type: 'application/json' }), dosyaAdi('json'));
    bildir('Proje dosyası indirildi. Dosyayı WhatsApp ya da e-postayla gönderebilirsiniz; öbür cihazda “⋯ › Dosyadan aç” ile açılır.', 8000);
  };
  $('#gorsel').onclick = async () => {
    if (canliResim()) { $('#fotoCanli').toBlob(b => { if (b) indir(b, dosyaAdi('png').replace(/\.png$/, '-foto.png')); }, 'image/png'); return; } // Foto kipinde ekrandaki fotoğraf
    const onceki = secili, oncekiYapi = yapiSecili; secili = null; yapiSecili = null; guncelle();
    const veri = sahne.png();
    secili = onceki; yapiSecili = oncekiYapi; guncelle();
    indir(await (await fetch(veri)).blob(), dosyaAdi('png'));
  };

  $('#modSec').addEventListener('click', e => {
    const b = e.target.closest('[data-mod]');
    if (!b) return;
    gorunum.mod = b.dataset.mod === 'foto' ? 'gercek' : b.dataset.mod; // Foto kipi gerçekçi görünümün üstünde çalışır
    canliKip(b.dataset.mod === 'foto');
    $('#modSec').querySelectorAll('button').forEach(x => x.classList.toggle('aktif', x === b));
    guncelle();
    if (gorunum.foto) canliDurgun();
  });
  $('#kapakGizle').addEventListener('change', e => { gorunum.kapakGizle = e.target.checked; guncelle(); });
  $('#olculer').addEventListener('change', e => { gorunum.olculer = e.target.checked; guncelle(); });
  $('#acilis').addEventListener('change', e => { gorunum.acilis = e.target.checked; guncelle(); });
  $('#kapakAcik').addEventListener('change', e => { gorunum.kapakAcik = e.target.checked; guncelle(); });
  $('#aksOynat').addEventListener('change', e => aksOynatAyarla(e.target.checked));
  $('#aksKatalog').addEventListener('change', e => {
    if (e.target.dataset.akIs === 'hepsi') { akHepsi = e.target.checked; aksKatalogCiz(); }
    else if (e.target.dataset.akY) { const [yol, i] = e.target.dataset.akY.split('|'); akTakiliIs('y', yol, Number(i), e.target.value.trim()); }
  });
  $('#aksKatalog').addEventListener('keydown', e => {
    const b = e.target.closest?.('[data-ak-yol]');
    if (b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); akBolmeTik(e); }
    else if (e.target.dataset?.akY && e.key === 'Enter') { e.preventDefault(); e.target.blur(); } // Enter pencereyi kapatmasın
  });
  $('#doldur').onclick = duvarDoldur;
  $('#bakisSec').addEventListener('change', e => bakisIslemi(e.target.value));
  $('#firmaLogo').addEventListener('change', e => {
    const dosya = e.target.files?.[0];
    if (!dosya) return;
    if (dosya.size > 400 * 1024) { alert('Logo dosyası 400 KB\'den küçük olmalı.'); e.target.value = ''; return; }
    const okuyucu = new FileReader();
    okuyucu.onload = () => { firmaLogoGecici = String(okuyucu.result); firmaLogoCiz(); };
    okuyucu.readAsDataURL(dosya);
  });
  $('#firmaLogoOn').addEventListener('click', e => { if (e.target.id === 'firmaLogoSil') { firmaLogoGecici = ''; $('#firmaLogo').value = ''; firmaLogoCiz(); } });
  $('#kamSec').addEventListener('click', e => { const b = e.target.closest('[data-kam]'); if (b) sahne.kamera(b.dataset.kam); });

  $('#birimDugme').onclick = () => birimDegis(birim() === 'cm' ? 'mm' : 'cm');
  $('#olcuCiz').onclick = () => olcuModu(!$('#olcuCiz').classList.contains('aktif'));
  // Sol panel sekmeleri, "Diğer" menüsü, tema ve komut paleti
  $('#solSekme').addEventListener('click', e => { const b = e.target.closest('[data-sekme]'); if (b) { $('#sol').dataset.sekme = b.dataset.sekme; gezinmeCiz(); } });
  const digerKapat = () => { $('#digerMenu').hidden = true; $('#digerAc').setAttribute('aria-expanded', 'false'); };
  $('#digerAc').onclick = e => { e.stopPropagation(); const acik = $('#digerMenu').hidden; $('#digerMenu').hidden = !acik; $('#digerAc').setAttribute('aria-expanded', String(acik)); };
  $('#digerMenu').addEventListener('click', digerKapat);
  $('#digerMenu').addEventListener('click', e => { const t = e.target.closest('[data-tikla]'); if (t) $('#' + t.dataset.tikla).click(); }); // dar ekranda başlıktan menüye inen düğmeler
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.menu-sarma')) digerKapat(); });
  $('#standartKisayol').onclick = () => standartAc();
  $('#temaDegis').onclick = () => { temaPencereCiz(); if (!$('#temaPencere').open) $('#temaPencere').showModal(); };
  $('#temaListe').addEventListener('click', e => { const b = e.target.closest('[data-tema-sec]'); if (b) temaAyarla(b.dataset.temaSec); });
  $('#duzenListe').addEventListener('click', e => { const b = e.target.closest('[data-duzen-sec]'); if (b) duzenAyarla(b.dataset.duzenSec); });
  $('#paletAc').onclick = paletAc; sesBagla();
  $('#paletAra').addEventListener('input', () => { paletSecili = 0; paletCiz(); });
  $('#paletAra').addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = paletSonuc.length; if (n) { paletSecili = (paletSecili + (e.key === 'ArrowDown' ? 1 : n - 1)) % n; paletCiz(); } }
    if (e.key === 'Enter') { e.preventDefault(); paletCalistir(paletSecili); }
  });
  $('#paletListe').addEventListener('click', e => { const li = e.target.closest('[data-i]'); if (li) paletCalistir(Number(li.dataset.i)); });
  $('#palet').addEventListener('click', e => { if (e.target === $('#palet')) $('#palet').close(); }); // dışına tıklayınca kapanır
  // Sağ tık: sürüklemeden bırakılırsa menü açılır (sağ tuşla sürüklemek görüşü kaydırmaya devam eder)
  let sagBas = null;
  $('#tuval').addEventListener('pointerdown', e => { $('#sagMenu').hidden = true; sagBas = e.button === 2 ? { x: e.clientX, y: e.clientY } : null; });
  $('#tuval').addEventListener('pointerup', e => { if (e.button === 2 && sagBas && Math.hypot(e.clientX - sagBas.x, e.clientY - sagBas.y) < 5) sagMenuAc(e); sagBas = null; });
  $('#tuval').addEventListener('contextmenu', e => e.preventDefault());
  $('#sagMenu').addEventListener('click', e => {
    const is = e.target.closest('[data-sm]')?.dataset.sm;
    if (!is) return;
    $('#sagMenu').hidden = true;
    cevirIs(is);
    if (is === 'cogalt') modulCogalt();
    if (is === 'ayna') aynaKopya();
    if (is === 'kopyala') modulKopyala();
    if (is === 'kopyaTasi') kopyaTasi();
    if (is === 'sira') siraSec();
    if (is === 'kilit') kilitCevir();
    if (is === 'yapistir') { if (!(menuNokta && kopyaKoy(pano, menuNokta))) { if (!menuNokta) modulYapistir(); } }
    if (is === 'sil') modulSil();
    if (is === 'goz') { if (menuYuzey) yapiSec(menuYuzey); gozDugmesi(); }
    if (is === 'hepsi') hepsiniGoster();
  });
  document.addEventListener('pointerdown', e => { if (!e.target.closest('#sagMenu') && e.target.id !== 'tuval') $('#sagMenu').hidden = true; });

  const pencereVar = () => document.querySelector('dialog[open]:not(.yanda)'); // yanda açık katalog çizimi kilitlemez
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && yandaki() && !pencereVar() && $('#teknik').hidden && !(document.activeElement?.type === 'search' && document.activeElement.value)) { e.preventDefault(); katalogKapat(); return; } // Esc önce yandaki kataloğu kapatır
    if (vitrinde()) { // müşteri gösterimi: yalnızca bakış kısayolları (1–5) ve Esc çalışır; çizim kısayolları kapalıdır
      const yaz = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName), pencere = pencereVar();
      if (e.key === 'Escape' && !pencere) { if (!MISAFIR) vitrinAyarla(false); return; }
      if (!yaz && !pencere && !e.ctrlKey && !e.metaKey && !e.altKey && ['1', '2', '3', '4', '5'].includes(e.key)) sahne.kamera(['3b', 'ic', 'on', 'sol', 'ust'][Number(e.key) - 1]);
      if (!yaz && (e.ctrlKey || e.metaKey) && ['k', 'z', 'y', 'd', 'a', 'v'].includes(e.key.toLowerCase())) e.preventDefault();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); paletAc(); return; }
    if (e.key === 'F1') { e.preventDefault(); if (!document.querySelector('dialog[open]:not(.yanda):not(#yardim)')) kilavuzGoster(); return; }
    if (e.key === 'Escape' && kilavuzAcik() && document.activeElement?.closest('#kilavuzPano')) { kilavuzKapat(); return; }
    if ($('#palet').open) return; // palet açıkken çizim kısayolları çalışmasın
    const yazi = ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName);
    if (e.key === 'Escape') digerKapat();
    if (!yazi && !e.ctrlKey && !e.metaKey && !e.altKey && $('#teknik').hidden && !pencereVar() && ['1', '2', '3', '4', '5'].includes(e.key)) {
      sahne.kamera(['3b', 'ic', 'on', 'sol', 'ust'][Number(e.key) - 1]); return; // 1–5: bakış yönü
    }
    if (!yazi && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && e.key.toLowerCase() === 'y' && $('#teknik').hidden && !pencereVar()) { e.preventDefault(); yuruAyarla(true); return; } // Y: odada gez
    if (!yazi && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'c' && !window.getSelection()?.toString()) { if (modulKopyala()) e.preventDefault(); return; }
    if (!yazi && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'v' && pano.length) { e.preventDefault(); modulYapistir(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); e.shiftKey ? yinele() : geriAl(); return; }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); yinele(); return; }
    if (yazi) return;
    if (pencereVar() || document.activeElement?.closest?.('.yanda')) return; // pencere açıkken ya da odak katalogdayken çizim kısayolları çalışmasın
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'd') { e.preventDefault(); modulCogalt(); return; }
    if (e.key.toLowerCase() === 'k' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && secili && $('#teknik').hidden) { e.preventDefault(); kopyaTasi(); return; } // K: başka yere kopyala
    if (e.key.toLowerCase() === 'r' && !e.ctrlKey && !e.metaKey && !e.altKey && secili && $('#teknik').hidden) { e.preventDefault(); if (!e.repeat) cevir(e.shiftKey ? 1 : -1); return; } // R: olduğu yerde sağa, Shift+R: sola çevir
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      const dolaplar = P.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif) && !gizliler().has(m.id)); // gizli dolap toplu seçime girmez (görmeden silinmesin)
      if (dolaplar.length) { secililer = new Set(dolaplar.map(m => m.id)); secili = dolaplar[0].id; $('#ozellik').dataset.id = ''; guncelle(); }
      return;
    }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); modulSil(); return; }
    if (e.key === 'Escape' && document.body.classList.contains('sunum')) { $('#sunumCik').click(); return; }
    if (e.key === 'Escape') { $('#sagMenu').hidden = true; if (bekleyen) { yerlestirBitir(); return; } if ($('#olcuCiz').classList.contains('aktif')) { if (olcuIlk && olcuTercih.tur === 'serbest') { olcuIlk = null; serbestGoster(null); olcuIpucuYaz('Başlangıç noktası bırakıldı. Yeniden tıklayın; araçtan çıkmak için Esc.'); return; } olcuModu(false); return; } if (!$('#teknik').hidden) { $('#teknikKapat').click(); return; } if (!$('#gorunurluk').hidden) { gorunurlukAc(false); return; } if (!secili && !yapiSecili && alanGeri()) return; secili = null; yapiSecili = null; guncelle(); return; }
    if (!$('#teknik').hidden) return; // teknik çizim açıkken çizim kısayolları çalışmasın
    if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); if (e.shiftKey) hepsiniGoster(); else if (!e.repeat) gozDugmesi(); return; } // H: seçileni gizle / göster
    if (genisMi() && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat && ['f', 'g'].includes(e.key.toLowerCase())) { e.preventDefault(); if (e.key.toLowerCase() === 'f') buyut(); else odakAyarla(); return; } // F: çizimi büyüt, G: geniş çizim
    const adim = e.shiftKey ? 1 : 10;
    const ok = { ArrowLeft: [-adim, 0], ArrowRight: [adim, 0], ArrowUp: [0, -adim], ArrowDown: [0, adim] }[e.key];
    if (ok && secili) { e.preventDefault(); kaydir(...ok); }
  });
}

// Renk seçici sürüklenirken geçmişi doldurmadan canlı önizleme
let renkOnce = null;
function renkCanli(el) {
  const a = el.dataset.a;
  if (!renkOnce) { renkOnce = JSON.stringify(P, hafiflet); el.addEventListener('change', () => { gecmis.push(renkOnce); ileri.length = 0; renkOnce = null; $('#ozellik').dataset.id = ''; guncelle(); }, { once: true }); }
  if (a.startsWith('renk.')) { P.renk[a.slice(5)] = el.value; if (a === 'renk.tezgah') delete P.ayar.tezgahSec; }
  else if (a.startsWith('toplu.')) { for (const m of seciliModuller()) m[a.slice(6)] = el.value; }
  else { const m = seciliModul(); if (m) m[a] = el.value; }
  sahne.ciz(P, { secili, secililer: cv?.istek.size ? new Set(cv.istek.keys()) : secililer, uyari: vitrinde() ? new Set() : new Set(uyarilar(P).map(u => u.id)), ...gorunum });
}

function dosyaAdi(uz) {
  return (P.ad || 'proje').toLowerCase().replace(/[^a-z0-9ğüşıöç]+/gi, '-').replace(/^-|-$/g, '') + '.' + uz;
}
function indir(blob, ad) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = ad;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---- Başlat -----------------------------------------------------------------------------------

let tasimaOnce = null;
// Sürüklenen modülün hizaları ve çevresindeki boşluklar iki çizimde de gösterilir; null ile silinir
let yuruAyarla = () => {};
function hizaGoster(m) {
  if (!m) { sahne.serbestImlec(null); hizaCiz(null); return; }
  const cizgiler = hizaCizgileri(m, P.moduller, P.oda), bosluk = cevreBosluk(m, P.moduller, P.oda), y = m.y + Math.min(m.h, 900) / 2, yer = n => [n[0], y, n[1]];
  sahne.serbestImlec({ cizgiler: cizgiler.map(c => c.x != null ? { p: [c.x, 8, c.a], q: [c.x, 8, c.b] } : { p: [c.a, 8, c.z], q: [c.b, 8, c.z] }), olcumler: bosluk.map(b => ({ p: yer(b.p), q: yer(b.q), yazi: olc(b.mm) })) });
  hizaCiz({ cizgiler, bosluk }, olc);
}
// Seçme ve sürükleyerek taşıma: 3B sahne ile masaüstü düzenindeki plan ve görünüş aynı işlevleri kullanır
const cizimIs = {
  sec(id, ekle, yuzey) { // yuzey: modüle denk gelmeyen tıklamada duvar ya da tavan; aynı yüzeye yeniden tıklayınca seçim bırakılır
    if (ekle && id) { // Shift + tıklama: seçime ekle ya da çıkar
      if (secililer.has(id) && secililer.size > 1) { secililer.delete(id); secili = [...secililer][secililer.size - 1]; }
      else { secililer.add(id); secili = id; }
    } else { secili = id; secililer = new Set(id ? [id] : []); yapiSecili = id || !yuzey || yuzey === yapiSecili ? null : yuzey; }
    $('#ozellik').dataset.id = '';
    guncelle();
  },
  duvarDegis(id, duvar, boyunca) { // sürüklerken başka duvara geçiş; yeni konumu ya da null döndürür
    const m = P.moduller.find(o => o.id === id);
    if (!m) return null;
    const yeni = tasimaCoz({ ...m, duvar }, { x: boyunca }, P.moduller, P.oda);
    if (!yeni) return null;
    m.duvar = duvar; m.x = yeni.x;
    yonAyarla(m);
    guncelle();
    return m.x;
  },
  tasiBasla() { tasimaOnce = JSON.stringify(P, hafiflet); kilitSoylendi = false; },
  tasi(id, istenen) {
    const m = P.moduller.find(o => o.id === id);
    if (!m) return;
    if (secililer.size > 1 && secililer.has(id)) { tasimaHedef = null; grupTasi(m, istenen); return; }
    tasimaHedef = m.duvar !== 'ada' ? { id, x: istenen.x } : null;
    const yeni = yapistirAda(m, istenen, P.moduller, P.oda) || tasimaCoz(m, istenen, P.moduller, P.oda);
    if (!yeni || (yeni.x === m.x && (yeni.z ?? m.z) === m.z)) return;
    Object.assign(m, yeni);
    guncelle(); hizaGoster(m);
  },
  tasiBitti() {
    if (tasimaOnce && tasimaOnce !== JSON.stringify(P, hafiflet)) { gecmis.push(tasimaOnce); ileri.length = 0; }
    tasimaOnce = null; hizaGoster(null);
    const h = tasimaHedef;
    tasimaHedef = null;
    guncelle();
    if (h) tasimaOner(h); // bırakılan yere göre ölçü önerileri (varsa)
  },
};
if (!sahne.kur($('#tuval'), { cizildi: kameraOynadi => canliCizildi(kameraOynadi), durgun: () => canliDurgun(), ...cizimIs })) ucBoyutUyarisi();
katalogCiz();
olaylar();
masaustuKur({
  proje: () => P, secim: () => ({ secili, secililer, gizli: gizliler() }), ...cizimIs, yenile: guncelle,
  goz: id => goz([id], TANIM[P.moduller.find(m => m.id === id)?.tip]?.ad || 'Modül'),
  bekliyor: () => !!bekleyen, yerOnizle, yerTiklandi, sagMenu: sagMenuAc,
  katalog: ad => ({ renk: () => renkKatalogAc(), kapak: () => kapakKatalogAc('kapakModel'), kulp: () => kulpKatalogAc('ayar'), tac: tacKatalogAc })[ad]?.(),
});
guncelle();
sahne.kamera('3b');
temaSahneyeYansit(); // seçim çerçevesi açılışta da temanın vurgu renginde olsun
// Ortak projeler: kitaplık sunucudaki depoyla eşitlenir (sunucu yoksa uygulama eskisi gibi yalnızca bu cihazda çalışır)
if (!MISAFIR) esitKur({ oku: kitaplikOku, yaz: kitaplikYaz, once: () => { if (kayitZamani) simdiKaydet(); }, sonra: esitSonra });

// Adres "#teknik" ile bitiyorsa teknik çizim doğrudan açılır (yazdırma ve bağlantı paylaşımı için); tur başlamaz
if (USTA) ustaAc();
else if (MISAFIR) misafirAc();
else if (location.hash === '#teknik') $('#teknikAc').click();
else if (location.hash === '#kesim') $('#kesimAc').click();
else if (location.hash === '#plan') $('#planAc').click();
else if (location.hash === '#etiket') $('#etiketAc').click();
else if (location.hash === '#maliyet') $('#maliyetAc').click();
else if (location.hash === '#teklif') $('#teklifAc').click();
else if (location.hash === '#montaj') $('#montajAc').click();
else if (location.hash === '#deneme') $('#denemeAc').click();
else if (location.hash === '#isleme') $('#islemeAc').click();
else if (location.hash === '#dosya') dosyaAc();
else setTimeout(() => rehberGerekirse(sayfaAc, () => kagitAc('baslangic')), 600); // ilk açılışta tanıtım turu (çizim yerleştikten sonra)
// Foto kipi bu cihazda açık bırakıldıysa (ve ekran telefon boyunda değilse) yeniden açılır
try { if (!location.hash && localStorage.getItem('kurgu.foto.v1') === '1' && !window.matchMedia('(max-width: 900px), (max-height: 520px)').matches) document.querySelector('#modSec [data-mod="foto"]')?.click(); } catch { /* depolama kapalı olabilir */ }

// Sınama ve hata ayıklama için
window.kurgu = { get proje() { return P; }, esitle, esitDurum, kopyala: modulKopyala, yapistir: modulYapistir, ayna: aynaKopya,
  kare: n => sahne.kareOlc(n), bakis: b => b ? sahne.bakisKoy(b) : sahne.bakisAl(), // bakış: kameranın yeri ve hedefi (metre); deneme ve hata ayıklama için
  // n kez tam yenileme yapıp ortalama süreyi (ms) döndürür; hız ölçümü için
  olc: (n = 20) => { const t = performance.now(); for (let i = 0; i < n; i++) guncelle(); return Math.round((performance.now() - t) / n * 10) / 10; }, ekran: (x, y, z) => sahne.ekranNoktasi(x, y, z), sihirbaz: (tip, ada, w, d, h = 2700) => {
  const f = $('#sihirbaz form');
  f.querySelector(`[name=tip][value=${tip}]`).checked = true;
  f.querySelector('[name=ada]').checked = ada;
  Object.entries({ w, d, h }).forEach(([k, v]) => { f.querySelector(`[name=${k}]`).value = v; });
  return sihirbazUygula(f);
}, kutu, uyarilar: () => uyarilar(P), png: () => sahne.png(), render: ops => sahne.render(ops), fotoSahne: ops => sahne.fotoSahne(ops), canli: () => canli?.durum() || null, plan: () => kesimPlani(P), hirdavat: () => projeHirdavati(P), maliyet: () => maliyet(P, fiyatOku()) };
