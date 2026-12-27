// Ergonomi denetimi: çizimi yaygın mutfak tasarım ölçülerine göre kontrol eder.
// Sonuçlar öneridir; çizimi engellemez. Eşikler genel kabul gören değerlerdir, atölye tercihine göre değişebilir.
import { bahceDenetimi } from './bahce.js';
import { gizliMi, gizliDenetimi } from './gizlikapi.js';
import { karavanMi, karavanDenetimi } from './karavan.js';
import { baslikDenetimi } from './yatakbasi.js';
import { merdivenDenetimi } from './kitaplik.js';
import { kitapMerMi, basamakOlcu, gecitOlcu, cepliMi, cepOlcu, kosOturma, lambriMi, lambriPrizleri, lambriDerin, duvarYatakMi, duvarYatakOlcu, duvarYatakDerin, yatakOlcusu, sandikliMi, oturmaKotu, TANIM, TEZGAH_K, KAPAK_K, parcalar, AGACLI, ozelYerlesim, IC_CEKMELI, LAVABOLAR, surguluMu, surguAcikliklari, SURGU_OLCU, MOBILYA, aksDene, tezgahUstuMu, masaKesonlari, yatakMi, yuksekYatakMi, yuksekOlcu, besikOlcu, ALTDEG_KENAR, camMakineOlcu, utuOlcu, masaMi, bankoMasaMi, metalMasaMi, calismaKotu, bazaYanlari, YATAK_KOT } from './moduller.js';
import { aksSira, aksAdi, aksSecenek } from './dolapaksesuar.js';
import { tvMaddeleri } from './tvunite.js';
import { aksesuarMenteseCakismasi, islemeKurali } from './isleme.js';
import { kapiSorunlari } from './ickapi.js';
import { duvarBoyu, kutu, yon } from './yerlesim.js';
import { OCAK_PAYI } from './oturt.js';
import { kulpOnleri, kulpSorunu } from './kulpmenu.js';
import { golaAyari } from './kulpsuz.js';
import { acilisMaddeleri, yatakInis } from './acilis.js';
import { sehimMaddeleri } from './sehim.js';
import { gonyeMaddeleri } from './gonye.js';
import { kotMaddeleri } from './zemin.js';
import { govdeMaddeleri } from './govdedenetim.js';
import { cihazMaddeleri } from './cihazyeri.js';
import { tasimaMaddeleri } from './tasima.js';
import { agirlikMaddeleri } from './kapakagirlik.js';

const merkez = (m, oda) => { const k = kutu(m, oda); return { x: (k.x0 + k.x1) / 2, z: (k.z0 + k.z1) / 2 }; };
const uzaklik = (a, b) => Math.round(Math.hypot(a.x - b.x, a.z - b.z));
const dolap = m => ['alt', 'boy'].includes(TANIM[m.tip].sinif);

// İki kutu arasındaki yatay açıklık (karşı karşıyaysa); değilse null
function aralik(a, b) {
  const xOrt = a.x0 < b.x1 && a.x1 > b.x0, zOrt = a.z0 < b.z1 && a.z1 > b.z0;
  if (xOrt && !zOrt) return Math.max(b.z0 - a.z1, a.z0 - b.z1);
  if (zOrt && !xOrt) return Math.max(b.x0 - a.x1, a.x0 - b.x1);
  return null;
}

// Elle yerleştirilen kulplar (kulpyer.js): vida deliği menteşe yuvasına ya da kapağın kenarına denk geliyorsa, kulp o yönde sığmıyorsa
function kulpMaddeleri(p) {
  const ters = p.moduller.filter(m => m.kulp === 'gola' && golaAyari(p.ayar).yeni && m.gola?.dikey && TANIM[m.tip]?.sinif === 'boy' && m.gola.dikey.endsWith(m.mentese || 'sol') && parcalar(m).some(q => q.mentese === m.mentese));
  return [...ters.map(m => ({ tur: 'uyari', mesaj: `${TANIM[m.tip].ad}: dikey gola profili kapağın menteşe yanında. Menteşeyi öbür yana alın.`, id: m.id, duzelt: { degis: { mentese: m.mentese === 'sag' ? 'sol' : 'sag' }, yazi: 'Menteşeyi çevir' } })), ...elleKulplar(p)];
}
function elleKulplar(p) {
  const elle = m => m.kulpYer || p.ayar?.kulpYer?.[TANIM[m.tip]?.sinif] || (Array.isArray(m.satirlar) && JSON.stringify(m.satirlar).includes('"kulpYer"'));
  return p.moduller.filter(elle).flatMap(m => [...new Set(kulpOnleri(m).filter(e => e.kaynak).map(e => kulpSorunu(m, e, p)).filter(Boolean))].map(s => ({ tur: 'uyari', mesaj: `${TANIM[m.tip].ad}: ${s}`, id: m.id })));
}

// Gardırop, vestiyer ve banyo: yaygın kullanım ölçüleri
export const MOBILYA_ESIK = { askiKisa: 950, askiDerin: 500, askiBoru: 1200, rafAcik: 1000, onGecis: 700, lavaboAlt: 800, lavaboUst: 900 };
const T2 = 36, BANYO_TIP = m => LAVABOLAR[m.lavabo] || m.tip === 'alt_banyo', mobilyaMi = m => MOBILYA.test(m.tip) || ['boy_gardirop', 'boy_vestiyer', 'alt_banyo', 'ust_ayna'].includes(m.tip) || !!LAVABOLAR[m.lavabo];
// Duvardaki dolabın önündeki serbest derinlik: karşı duvara ya da karşıdaki dolaba kadar
function onBosluk(m, p) {
  const a = kutu(m, p.oda), y = yon(m), xli = y % 2 === 0;
  let b = y === 0 ? p.oda.d - a.z1 : y === 1 ? p.oda.w - a.x1 : y === 2 ? a.z0 : a.x0;
  for (const o of p.moduller) {
    if (o === m || kitapMerMi(o) || !['alt', 'boy', 'yapi'].includes(TANIM[o.tip].sinif) || ['kapi', 'pencere', 'nis', 'kiris'].includes(o.tip)) continue;
    const c = kutu(o, p.oda);
    if (xli ? c.x0 >= a.x1 - 5 || c.x1 <= a.x0 + 5 : c.z0 >= a.z1 - 5 || c.z1 <= a.z0 + 5) continue;
    const u = y === 0 ? c.z0 - a.z1 : y === 1 ? c.x0 - a.x1 : y === 2 ? a.z0 - c.z1 : a.x0 - c.x1;
    if (u >= -5) b = Math.min(b, u);
  }
  return Math.round(b);
}
// Modülün sağ ya da sol yanındaki serbest genişlik: duvara ya da yanındaki dolaba kadar. Yalnız ayak tarafı çekmeceliyse o yarıya bakılır
function yanBoslugu(m, p, taraf) {
  const a = kutu(m, p.oda), y = yon(m), d = [[1, 0], [0, -1], [-1, 0], [0, 1]][y].map(v => taraf === 'sag' ? v : -v), L = m.d / 2;
  if (Number(m.cekmece) === 1) { if (y === 0) a.z0 += L; else if (y === 1) a.x0 += L; else if (y === 2) a.z1 -= L; else a.x1 -= L; }
  let b = d[0] > 0 ? p.oda.w - a.x1 : d[0] < 0 ? a.x0 : d[1] > 0 ? p.oda.d - a.z1 : a.z0;
  for (const o of p.moduller) {
    if (o === m || kitapMerMi(o) || !['alt', 'boy', 'yapi'].includes(TANIM[o.tip].sinif) || ['kapi', 'pencere', 'nis', 'kiris'].includes(o.tip)) continue;
    const c = kutu(o, p.oda);
    if (d[0] ? c.z0 >= a.z1 - 5 || c.z1 <= a.z0 + 5 : c.x0 >= a.x1 - 5 || c.x1 <= a.x0 + 5) continue;
    const u = d[0] > 0 ? c.x0 - a.x1 : d[0] < 0 ? a.x0 - c.x1 : d[1] > 0 ? c.z0 - a.z1 : a.z0 - c.z1;
    if (u >= -5) b = Math.min(b, u);
  }
  return Math.round(b);
}
export function mobilyaMaddeleri(p) {
  const l = p.moduller.filter(m => mobilyaMi(m) || cepliMi(m)), E = MOBILYA_ESIK, M = tvMaddeleri(p);
  for (const m of l) {
    const ad = TANIM[m.tip].ad, uyar = s => { const mesaj = `${ad}: ${s}`; if (!M.some(o => o.mesaj === mesaj && o.id === m.id)) M.push({ tur: 'uyari', mesaj, id: m.id }); };
    if (cepliMi(m)) {
      const C = cepOlcu(m); if (C.lw > C.sigar) uyar(`kapak ${Math.round(C.lw)} mm, cebin derinliği ${Math.round(C.sigar)} mm; açık kapak ${Math.round(C.lw - C.sigar)} mm dışarıda kalır. Derinliği en az ${Math.ceil((C.lw + m.d - C.sigar) / 10) * 10} mm yapın ya da dolabı daraltın.`);
      if (C.net < KAPAK_K + 30) uyar(`kapak cebi net ${C.net} mm; ${KAPAK_K} mm kapak ve ray takımı için genelde en az ${KAPAK_K + 30} mm gerekir.`);
    }
    if (AGACLI.has(m.tip)) {
      const D = m.d - (surguluMu(m) ? SURGU_OLCU.derin : 0), ac = surguluMu(m) ? surguAcikliklari(m) : null;
      for (const o of ozelYerlesim(m).hucreler) {
        const g = o.ic.x1 - o.ic.x0, h = o.ic.y1 - o.ic.y0;
        (o.aks || []).forEach((it, i) => { const s = aksDene(m, o, it.g, aksSira(it), i, it.y ?? null); if (!s.ok) uyar(`${aksAdi(it)}: ${s.neden}`); });
        if (o.aski || o.don === 'asansor' || o.aks?.some(it => aksSecenek(it.g).askisiz)) {
          if (h < E.askiKisa) uyar(`askılı bölmenin net yüksekliği ${Math.round(h)} mm; gömlek ve ceket için en az ${E.askiKisa} mm önerilir.`);
          if (D < E.askiDerin) uyar(`iç derinlik ${Math.round(D)} mm; yan duran askı için en az ${E.askiDerin} mm gerekir. “Çekmeli askı (öne doğru)” seçin ya da dolabı derinleştirin.`);
          if (g > E.askiBoru) uyar(`askı borusu ${Math.round(g)} mm; ${E.askiBoru} mm'den uzun boru ortadan desteklenmeli ya da bölme ikiye ayrılmalı.`);
        }
        const cb = { firin: [560, 585, 550], mikro: [560, 360, 350], kahve: [560, 440, 550] }[o.don]; // ankastre cihazın alışılmış niş ölçüsü: genişlik, yükseklik, derinlik
        if (cb && (g < cb[0] - 0.5 || h < cb[1] - 12.5 || m.d < cb[2])) uyar(`${{ firin: 'fırın', mikro: 'mikrodalga', kahve: 'kahve makinesi' }[o.don]} bölmesi net ${Math.round(g)} × ${Math.round(h)} mm, dolap derinliği ${m.d} mm; ankastre cihaz için genelde en az ${cb[0]} × ${cb[1]} mm ve ${cb[2]} mm derinlik istenir. Cihazın montaj kılavuzuna bakın.`);
        if (o.raf && g > E.rafAcik) uyar(`raf açıklığı ${Math.round(g)} mm; ${E.rafAcik} mm'den uzun raf zamanla sarkar, araya dikme koyun.`);
        if (ac && IC_CEKMELI.has(o.don) && !ac.some(([a, b]) => o.ic.x0 >= a - 0.5 && o.ic.x1 <= b + 0.5)) uyar('çekmeli donanım sürgülü kapakların açtığı yere sığmıyor; açılırken kapağa çarpar. Bölmenin genişliğini değiştirin (açılan yerler: ' + ac.map(([a, b]) => `${Math.ceil(a)}–${Math.floor(b)}`).join(', ') + ' mm).');
      }
      for (const x of aksesuarMenteseCakismasi(m, islemeKurali(p))) uyar(`${x}: rayı menteşeyle aynı yüksekliğe geliyor ve menteşeye kayacak yer yok. Ürünü biraz yukarı ya da aşağı alın.`);
    } else if (m.tip === 'boy_gardirop' && m.d < E.askiDerin) uyar(`derinlik ${m.d} mm; yan duran askı için en az ${E.askiDerin} mm gerekir.`);
    if (TANIM[m.tip].sinif !== 'ust' && !m.tip.endsWith('_lkose') && !duvarYatakMi(m)) { const b = onBosluk(m, p); if (yatakMi(m)) { if (b < 600) uyar(`ayak ucunda ${b} mm boşluk var; geçiş için en az 600 mm önerilir.`); } else if (b < (karavanMi(m) ? 550 : E.onGecis)) uyar(`önünde ${b} mm boşluk var; kapak ve çekmeceyi rahat kullanmak için en az ${karavanMi(m) ? 550 : E.onGecis} mm önerilir.`); }
    for (const taraf of bazaYanlari(m)) { // çekmeceli baza: çekmece açılan yanda boşluk
      const b = yanBoslugu(m, p, taraf), ad = taraf === 'sag' ? 'sağ' : 'sol';
      if (b < 550) uyar(`bazanın ${ad} yanında ${Math.max(0, b)} mm boşluk var; çekmecenin açılması için en az 550 mm gerekir.${Number(m.cekmece) === 1 ? '' : ' Başucunda komodin varsa çekmeceyi “Yalnız ayak tarafı” yapın.'}`);
    }
    if (duvarYatakMi(m)) {
      const O = duvarYatakOlcu(m), I = yatakInis(m, p), en = duvarYatakDerin(m), Y = [O.iw - 10, O.ih - 10];
      if (m.duvar === 'ada') uyar('duvara bağlanmadan kullanılamaz; yatak inerken dolap devrilir. Bir duvara yerleştirin.');
      else if (I.ne) uyar(`yatak öne ${I.erim} mm iner, inerken ${I.ne} çarpar.${O.yatay ? '' : ' Yeri açın ya da “Yatay” kurulumu deneyin.'}`);
      else if (I.bos < 500) uyar(`yatak açıkken ucunda ${I.bos} mm kalıyor; geçiş için en az 500 mm önerilir.`);
      if (m.d < en) uyar(`derinlik ${m.d} mm; ${O.kal} mm yatakla dönerken arkalığa değer. En az ${en} mm yapın ya da ince yatak seçin.`);
      if (Y[0] < 700 || Y[1] < 700) uyar(`yatak yeri ${Math.round(Y[0])} × ${Math.round(Y[1])} mm kalıyor; dolabın ölçüsünü yatağın ölçüsünden seçin.`);
      else if (!yatakOlcusu(m)) M.push({ tur: 'bilgi', id: m.id, mesaj: `${TANIM[m.tip].ad}: yatak yeri ${Math.round(Y[0])} × ${Math.round(Y[1])} mm, hazır yatak ölçülerinden biri değil.` });
    }
    if (gizliMi(m)) for (const [mesaj, tur] of gizliDenetimi(p, m, o => TANIM[o.tip].ad.toLocaleLowerCase('tr') + ' ile')) M.push({ tur, id: m.id, mesaj: `${TANIM[m.tip].ad}: ${mesaj}` });
    if (karavanMi(m)) for (const [mesaj, tur] of karavanDenetimi(p, m)) M.push({ tur, id: m.id, mesaj });
    if (m.tip === 'bar_banko' && (m.h < 1050 || m.h > 1150)) uyar(`bankonun üstü ${m.h} mm; bar taburesiyle oturmak için 1050–1150 mm önerilir.`);
    if (m.tip === 'kua_tezgah' && (m.kot < 720 || m.kot > 900)) uyar(`tezgah yüksekliği ${m.kot} mm; 720–900 mm önerilir.`);
    if (AGACLI.has(m.tip) && m.d < 330 && ozelYerlesim(m).hucreler.some(o => o.don === 'sisecapraz' || o.don === 'sisekare')) uyar(`derinlik ${m.d} mm; şarap şişesi yaklaşık 300–320 mm’dir, dışarı taşar. En az 330 mm yapın.`);
    if (AGACLI.has(m.tip)) for (const o of ozelYerlesim(m).hucreler) if (o.don === 'kadeh' && o.ic.y1 - o.ic.y0 < 210) uyar(`kadeh askısının altında ${Math.round(o.ic.y1 - o.ic.y0)} mm var; uzun ayaklı kadeh için en az 210 mm gerekir.`);
    for (const [mesaj, tur] of bahceDenetimi(p, m)) M.push({ tur, id: m.id, mesaj: `${TANIM[m.tip].ad}: ${mesaj}` });
    if (kitapMerMi(m)) for (const [mesaj, tur] of merdivenDenetimi(p, m, onBosluk(m, p))) M.push({ tur, id: m.id, mesaj: `${TANIM[m.tip].ad}: ${mesaj}` });
    if (m.tip === 'gen_baslik' && m.duvar !== 'ada') for (const [mesaj, tur] of baslikDenetimi(p, m)) M.push({ tur, id: m.id, mesaj: `${TANIM[m.tip].ad}: ${mesaj}` });
    if (lambriMi(m)) {
      if (m.duvar === 'ada') uyar('duvarda durmuyor; bir duvara yerleştirin.');
      if (m.d < lambriDerin(m)) uyar(`kalınlık ${m.d} mm; arkasındaki altlık çıtasıyla en az ${lambriDerin(m)} mm olur, altlık çizilemedi.`);
      const pr = lambriPrizleri(m, p.moduller);
      if (pr.length) M.push({ tur: 'bilgi', id: m.id, mesaj: `${TANIM[m.tip].ad}: ${pr.length} priz ya da anahtar lambrinin yüzüne taşınacak (${pr.map(o => `soldan ${o.x}, alttan ${o.y} mm`).join('; ')}). Kasayı öne almak elektrikçi işidir.` });
    }
    if (m.tip === 'cam_makine') {
      const O = camMakineOlcu(m), b = yanBoslugu(m, p, m.korYon === 'sol' ? 'sol' : 'sag');
      if (O.goz < 610) uyar(`makine gözü net ${Math.round(O.goz)} mm; 60 cm makine için en az 610 mm gerekir.`);
      if (m.h - KAPAK_K < 860) uyar(`tezgahın altı ${m.h - KAPAK_K} mm; 85 cm makine için en az 860 mm gerekir.`);
      if (b < O.L) uyar(`${m.korYon === 'sol' ? 'sol' : 'sağ'} yanında ${Math.max(0, Math.round(b))} mm boşluk var; katlanan tezgahın açılması için ${O.L} mm gerekir. Katlanan ucu öbür yana alabilirsiniz.`);
    }
    if (m.tip === 'cam_utu') { const U = utuOlcu(m), b = onBosluk(m, p); if (b < U.L + 100) uyar(`önünde ${Math.round(b)} mm boşluk var; ütü tablası açılınca ${U.L} mm öne uzanır.`); if (U.L < 900) uyar(`ütü tablası ${U.L} mm kalıyor; rahat ütü için dolabı en az 1850 mm yüksek yapın.`); }
    if (m.tip === 'gen_besik') {
      const B = besikOlcu(m), en = m.besikKat === 'ust' ? 300 : 600;
      if (B.kenar < en) uyar(`yatağın altından üst kenara ${Math.round(B.kenar)} mm kalıyor; bebeğin düşmemesi için en az ${en} mm gerekir. Beşiği yükseltin.`);
      if (B.ara < 45 || B.ara > 65) uyar(`çubukların arası ${Math.round(B.ara)} mm; 45–65 mm olmalı. Beşiğin boyunu biraz değiştirin.`);
      if (B.ic < 560) uyar(`yatak yeri ${Math.round(B.ic)} mm genişlikte; hazır beşik yatağı en az 600 mm.`);
      if (m.duvar !== 'ada' && p.moduller.some(o => o.tip === 'pencere' && o.duvar === m.duvar && o.x < m.x + m.w && o.x + o.w > m.x)) uyar('pencerenin önünde duruyor; çocuk ayağa kalkınca uzanabilir. Başka bir yere alın.');
    }
    if (m.tip === 'gen_yeryatak' && m.h < 480) uyar(`başlık ${m.h} mm; iki sıra korkuluk için en az 520 mm yapın.`);
    if (m.tip === 'gen_altdeg') {
      if (m.d < 520 || m.w < 740) uyar(`değiştirme yeri ${Math.round(m.w - 2 * KAPAK_K)} × ${Math.round(m.d)} mm; 50 × 70 cm minder için en az 740 × 520 mm dolap gerekir.`);
      const yer = m.y + m.h - ALTDEG_KENAR; if (yer < 820 || yer > 980) uyar(`değiştirme yeri yerden ${Math.round(yer)} mm; ayakta rahat kullanmak için 820–980 mm önerilir.`);
    }
    if (yuksekYatakMi(m)) {
      const Y = yuksekOlcu(m), ust = p.oda.h - m.y - Y.yu;
      if (m.duvar === 'ada') uyar('duvara sabitlenmeden kullanılmamalı; uzun kenarını bir duvara dayayın.');
      if (ust < 1000) uyar(`yatakla tavan arasında ${ust} mm kalıyor; en az 1000 mm önerilir.`);
      if (Y.alt < 1250) uyar(`yatağın altında ${Math.round(Y.alt)} mm yükseklik kalıyor; masada oturmak için en az 1250 mm önerilir. Yüksekliği artırın.`);
      if (Y.basma < 170) uyar(`merdivenin basma derinliği ${Y.basma} mm; en az 170 mm önerilir. Yatağı genişletin ya da alçaltın.`);
      if (Y.bw - 2 * KAPAK_K - Y.cw - T2 < 600) uyar(`masanın diz boşluğu ${Math.round(Y.bw - 2 * KAPAK_K - Y.cw - T2)} mm; en az 600 mm gerekir.`);
    }
    if (m.tip === 'gen_ranza') {
      if (m.h < 1600) uyar(`ranza yüksekliği ${m.h} mm; iki yatağın arasında oturacak yer için en az 1600 mm önerilir.`);
      if (p.oda.h - (m.y + Math.max(YATAK_KOT + 700, m.h - 400)) < 1000) uyar(`üst yatakla tavan arasında ${p.oda.h - (m.y + Math.max(YATAK_KOT + 700, m.h - 400))} mm kalıyor; en az 1000 mm önerilir.`);
    }
    if (m.tip === 'gen_yazici') { // iki menteşenin yuvası alçak kapakta üst üste gelir
      const k = parcalar(m).find(q => q.ad === 'Kapak');
      if (k && k.sy < 230) uyar(`kapak yüksekliği ${Math.round(k.sy)} mm; iki menteşe sığmaz. Dolabı en az ${Math.ceil((m.h + 230 - k.sy) / 10) * 10} mm yapın.`);
    }
    if (m.tip === 'gen_makyaj' && (m.kot < 720 || m.kot > 780)) uyar(`masa yüksekliği ${m.kot} mm; oturarak kullanmak için 720–780 mm önerilir.`);
    if (m.tip === 'gen_lkose' && m.d - (m.kol || 600) < 600) uyar(`yan kolun masadan sonra kalan boyu ${m.d - (m.kol || 600)} mm; en az 600 mm önerilir.`);
    if (m.tip === 'duk_banko' && (m.h + KAPAK_K < 850 || m.h + KAPAK_K > 1050)) uyar(`bankonun üstü ${m.h + KAPAK_K} mm; ayakta çalışmak için 850–1050 mm önerilir.`);
    if (m.tip === 'duk_gondol') { const b = onBosluk({ ...m, rot: ((m.rot || 0) + 2) % 4 }, p); if (m.duvar !== 'ada' || b < E.onGecis) uyar(m.duvar !== 'ada' ? 'orta reyon duvara dayalı; arka rafları kullanılamaz. Odanın ortasına alın ya da raf reyonu seçin.' : `arka yüzünde ${b} mm boşluk var; geçiş için en az ${E.onGecis} mm önerilir.`); if (m.w - T2 > E.rafAcik) uyar(`raf açıklığı ${m.w - T2} mm; ${E.rafAcik} mm'den uzun raf zamanla sarkar.`); }
    if (bankoMasaMi(m) || metalMasaMi(m)) {
      const kot = calismaKotu(m), bos = m.w - Math.max(T2, masaKesonlari(m).reduce((t, k) => t + k[1], 0));
      if (kot < 720 || kot > 780) uyar(`çalışma yüksekliği ${kot} mm; oturarak çalışmak için 720–780 mm önerilir.`);
      if (m.tip === 'duk_resepsiyon' && (m.h < 1000 || m.h > 1200)) uyar(`müşteri tarafının yüksekliği ${m.h} mm; 1000–1200 mm önerilir.`);
      if (bankoMasaMi(m) && bos < 600) uyar(`diz boşluğu ${Math.round(bos)} mm; en az 600 mm gerekir.`);
    }
    if (sandikliMi(m) || m.tip === 'sal_bankcek') { const ust = (m.tip === 'sal_bankcek' ? m.h + KAPAK_K : oturmaKotu(m)) + 45; if (ust < 420 || ust > 500) uyar(`minderle oturma yüksekliği yaklaşık ${ust} mm; 420–500 mm önerilir.`); const od = m.tip === 'sal_lkose' ? kosOturma(m).kol : m.d; if (od < 400) uyar(`oturma derinliği ${od} mm; en az 400 mm önerilir.`); }
    if (m.tip === 'pet_yol') { const O = basamakOlcu(m); if (O.dy > 350) uyar(`basamakların arası ${Math.round(O.dy)} mm; kedinin rahat çıkması için en çok 350 mm önerilir. Basamak ekleyin.`); if (O.dx - O.en > 300) uyar(`iki basamağın arasında ${Math.round(O.dx - O.en)} mm boşluk var; en çok 300 mm önerilir.`); if (m.d < 220) uyar(`basamak derinliği ${m.d} mm; en az 220 mm önerilir.`); }
    if (m.tip === 'pet_kum') { const k = parcalar(m), g = gecitOlcu(m), b = k.find(q => q.ad === 'Geçit paneli'); if (!b?.bosluk) uyar('hayvan geçişi panele sığmıyor; dolabı ya da giriş bölmesini büyütün.'); else if (k.filter(q => q.bosluk).some(q => { const xs = q.bosluk[0].hat.map(p => p[0]), ys = q.bosluk[0].hat.map(p => p[1]); return Math.max(...xs) - Math.min(...xs) < g.en - 1 || Math.max(...ys) - Math.min(...ys) < g.boy - 1; })) uyar(`${g.en} × ${g.boy} mm geçiş bu dolaba sığmıyor, küçültüldü.`); const c = k.find(q => q.ad === 'Kum kabı'); if (c && (c.sx < 400 || c.sz < 300)) uyar(`kum kabına ${Math.round(c.sx)} × ${Math.round(c.sz)} mm yer kalıyor; en az 400 × 300 mm önerilir.`); }
    if (m.tip === 'sal_masa') { if (m.h < 730 || m.h > 780) uyar(`yemek masası yüksekliği ${m.h} mm; 730–780 mm önerilir.`); if (m.d < 700) uyar(`masa eni ${m.d} mm; karşılıklı oturmak için en az 700 mm önerilir.`); }
    if (m.tip === 'sal_petek') { const en = Math.max(20, m.citaEn || 40), ara = Math.max(8, m.citaAra || 20), o = Math.round(100 * ara / (en + ara)); if (o < 30) uyar(`çıtaların arası ön yüzün yalnız %${o}’i; petek odayı zor ısıtır, en az %30 önerilir.`); if (m.d < 180) uyar(`derinlik ${m.d} mm; içeride ${m.d - KAPAK_K - 18} mm kalır, peteğe ve vanaya yetmeyebilir.`); }
    if (masaMi(m)) {
      const bos = m.w - Math.max(T2, masaKesonlari(m).reduce((t, k) => t + k[1], 0));
      if (m.h < 720 || m.h > 780) uyar(`masa yüksekliği ${m.h} mm; oturarak çalışmak için 720–780 mm önerilir.`);
      if (bos < 600) uyar(`diz boşluğu ${Math.round(bos)} mm; en az 600 mm gerekir.`);
    }
    if (BANYO_TIP(m)) {
      const ust = m.y + m.h + (LAVABOLAR[m.lavabo]?.[2] ? 30 : 22) + (String(m.lavabo).endsWith('canak') ? 120 : 0);
      if (ust < E.lavaboAlt || ust > E.lavaboUst + (String(m.lavabo).endsWith('canak') ? 60 : 0)) uyar(`lavabonun üst kenarı yerden ${Math.round(ust)} mm; ${E.lavaboAlt}–${E.lavaboUst} mm arası önerilir.`);
      const gider = p.moduller.filter(o => o.tip === 'gider' && o.duvar === m.duvar);
      if (gider.length && !gider.some(o => o.x + o.w / 2 > m.x && o.x + o.w / 2 < m.x + m.w)) uyar('pis su gideri lavabolu dolabın arkasında değil.');
    }
  }
  if (l.length && !M.some(m => m.tur === 'uyari')) M.push({ tur: 'iyi', mesaj: l.every(m => /^tv_/.test(m.tip)) ? 'TV ünitesinin ölçüleri kullanıma uygun.' : l.some(m => /^duk_/.test(m.tip)) ? 'Dükkan ve ofis mobilyasının ölçüleri kullanıma uygun.' : l.some(m => /^sal_/.test(m.tip)) ? 'Salon ve balkon mobilyasının ölçüleri kullanıma uygun.' : l.some(m => /^gen_/.test(m.tip)) ? 'Oda mobilyasının ölçüleri kullanıma uygun.' : 'Gardırop, vestiyer ve banyo ölçüleri kullanıma uygun.' });
  return M;
}

// Tezgah üstü yarım boy dolap: tezgaha oturmalı, ocağın ve evyenin üstüne ya da ocağın hemen yanına gelmemeli
function tezgahUstuMaddeleri(p) {
  const M = [];
  for (const u of p.moduller.filter(tezgahUstuMu)) {
    const uyar = mesaj => M.push({ tur: 'uyari', mesaj: `${TANIM[u.tip].ad}: ${mesaj}`, id: u.id }), l = p.moduller.filter(m => m.duvar === u.duvar && TANIM[m.tip].sinif === 'alt'), ust = m => m.x < u.x + u.w - 5 && m.x + m.w > u.x + 5;
    const alt = l.filter(ust), tz = alt.filter(m => TANIM[m.tip].tezgah), ocakMi = m => ['alt_ocak', 'alt_firin', 'alt_solo'].includes(m.tip) && m.ocakTip !== 'yok';
    const dolu = tz.reduce((t, m) => t + Math.min(m.x + m.w, u.x + u.w) - Math.max(m.x, u.x), 0);
    if (u.duvar === 'ada' || dolu < u.w - 10) { uyar('altında boydan boya tezgah yok; tezgahlı bir dolabın üstüne alın.'); continue; }
    const fark = tz.map(m => u.y - (m.y + m.h + TEZGAH_K)).find(f => Math.abs(f) > 2);
    if (fark) uyar(`tezgaha oturmuyor, ${Math.abs(Math.round(fark))} mm ${fark > 0 ? 'yukarıda' : 'aşağıda'}. “Yerden” ölçüsünü ${Math.round(u.y - fark)} yapın.`);
    if (alt.some(ocakMi)) uyar('ocağın üstüne geliyor.');
    else for (const o of l.filter(ocakMi)) { const ara = Math.max(o.x - (u.x + u.w), u.x - (o.x + o.w)); if (ara < OCAK_PAYI) { uyar(`ocağa ${Math.round(ara)} mm; en az ${OCAK_PAYI} mm tezgah bırakın.`); break; } }
    if (alt.some(m => m.tip === 'alt_evye')) uyar('evyenin üstüne geliyor.');
  }
  return M;
}

// { maddeler: [{ tur: 'uyari' | 'iyi' | 'bilgi', mesaj, id? }], ucgen: [{x,z}, {x,z}, {x,z}] | null, kenarlar: [mm, mm, mm] }
export function denetle(p) {
  const { oda, moduller } = p, M = kulpMaddeleri(p), tek = mesaj => ({ maddeler: [...M, { tur: 'bilgi', mesaj }], ucgen: null, kenarlar: [] });
  const ekle = (tur, mesaj, id) => M.push({ tur, mesaj, id });
  const evye = moduller.find(m => m.tip === 'alt_evye');
  const ocakMi = m => (m.tip === 'alt_ocak' || m.tip === 'alt_firin' || m.tip === 'alt_solo') && m.ocakTip !== 'yok';
  const ocak = moduller.find(ocakMi);
  const buz = moduller.find(m => m.tip === 'buzdolabi');
  for (const m of moduller) for (const s of m.duvar === 'ada' ? [] : kapiSorunlari(m, p, duvarBoyu(m.duvar, oda))) ekle('uyari', s, m.id);
  if (!moduller.some(m => dolap(m) || lambriMi(m) || m.tip === 'pet_yol')) return tek('Denetlenecek dolap yok.');
  M.push(...govdeMaddeleri(p), ...acilisMaddeleri(p), ...sehimMaddeleri(p), ...gonyeMaddeleri(p), ...kotMaddeleri(p), ...cihazMaddeleri(p), ...tasimaMaddeleri(p), ...agirlikMaddeleri(p));

  // Mutfak öğesi hiç yoksa (gardırop, banyo, TV ünitesi) mutfak denetimleri uygulanmaz
  M.push(...mobilyaMaddeleri(p));
  if (!evye && !ocak && !buz && moduller.some(mobilyaMi)) return { maddeler: M, ucgen: null, kenarlar: [] };
  if (!evye && !ocak && !buz) return tek('Mutfak öğesi yok; ergonomi denetimi mutfaklar içindir.');
  if (!evye) ekle('bilgi', 'Evye dolabı yok.');
  if (!ocak) ekle('bilgi', 'Ocak yok.');
  if (!buz) ekle('bilgi', 'Buzdolabı yok.');

  // Çalışma üçgeni: evye, ocak, buzdolabı
  let ucgen = null, kenarlar = [];
  if (evye && ocak && buz) {
    const [e, o, b] = [evye, ocak, buz].map(m => merkez(m, oda));
    ucgen = [e, o, b];
    kenarlar = [uzaklik(e, o), uzaklik(o, b), uzaklik(b, e)];
    const adlar = ['Evye – ocak', 'Ocak – buzdolabı', 'Buzdolabı – evye'], idler = [evye.id, ocak.id, buz.id];
    let sorun = false;
    kenarlar.forEach((u, i) => {
      if (u < 1200) { sorun = true; ekle('uyari', `${adlar[i]} arası ${u} mm: çok yakın (en az 1200 önerilir).`, idler[i]); }
      else if (u > 2700) { sorun = true; ekle('uyari', `${adlar[i]} arası ${u} mm: uzak (en çok 2700 önerilir).`, idler[i]); }
    });
    const toplam = kenarlar.reduce((a, c) => a + c, 0);
    if (toplam > 7900) { sorun = true; ekle('uyari', `Çalışma üçgeni toplamı ${toplam} mm: fazla yürüme gerektirir (en çok 7900 önerilir).`); }
    if (!sorun) ekle('iyi', `Çalışma üçgeni uygun: ${kenarlar.join(' + ')} = ${toplam} mm.`);
  }

  // Ocak ve davlumbaz
  for (const o of moduller.filter(ocakMi)) {
    const k = kutu(o, oda), ust = o.h + TEZGAH_K;
    // duvar davlumbazı aynı duvarda ocağın üstünde; ada davlumbazı planda ocağın üstüne denk gelir
    const dav = moduller.find(m => m.tip === 'davlumbaz' && m.duvar === o.duvar && m.x < o.x + o.w && m.x + m.w > o.x)
      || moduller.find(m => { if (m.tip !== 'davlumbaz_ada') return false; const d = kutu(m, oda); return d.x0 < k.x1 && d.x1 > k.x0 && d.z0 < k.z1 && d.z1 > k.z0; });
    if (!dav) ekle('uyari', 'Ocağın üstünde davlumbaz yok.', o.id);
    else {
      const ara = dav.y - ust;
      if (ara < 600) ekle('uyari', `Davlumbaz ocağa ${ara} mm: çok yakın (650–750 önerilir).`, dav.id);
      else if (ara > 800) ekle('uyari', `Davlumbaz ocaktan ${ara} mm yukarıda: çekişi zayıflar (650–750 önerilir).`, dav.id);
    }
    // Ocağın yanında boy dolap ya da buzdolabı
    for (const b of moduller.filter(m => TANIM[m.tip].sinif === 'boy' && m.duvar === o.duvar)) {
      const fark = Math.min(Math.abs(b.x - (o.x + o.w)), Math.abs(o.x - (b.x + b.w)));
      if (fark < 300) { ekle('uyari', `Ocak ${TANIM[b.tip].ad.toLowerCase()} ile bitişik: arada en az 300 mm tezgah önerilir.`, o.id); break; }
    }
    if (evye && evye.duvar === o.duvar) {
      const fark = Math.max(o.x - (evye.x + evye.w), evye.x - (o.x + o.w));
      if (fark >= 0 && fark < 400) ekle('uyari', `Evye ile ocak arasında ${fark} mm tezgah var: en az 400 önerilir.`, o.id);
    }
    void k;
  }

  // Bulaşık makinesi evyeye yakın olmalı
  const bul = moduller.find(m => m.tip === 'alt_bulasik');
  if (bul && evye) {
    const u = uzaklik(merkez(bul, oda), merkez(evye, oda));
    if (u > 1500) ekle('uyari', `Bulaşık makinesi evyeden ${u} mm uzakta: yan yana olması önerilir.`, bul.id);
  }

  // Üst dolap ile tezgah arası
  for (const u of moduller.filter(m => TANIM[m.tip].sinif === 'ust' && m.tip !== 'davlumbaz' && m.duvar !== 'ada' && !tezgahUstuMu(m))) {
    const alt = moduller.find(m => TANIM[m.tip].sinif === 'alt' && m.tip !== 'panel_yatay' && m.y < 300 && m.duvar === u.duvar && m.x < u.x + u.w && m.x + m.w > u.x);
    if (!alt) continue;
    const ara = u.y - (alt.h + TEZGAH_K);
    if (ara < 450) { ekle('uyari', `Üst dolap tezgahtan ${ara} mm yukarıda: en az 450 önerilir.`, u.id); break; }
  }

  M.push(...tezgahUstuMaddeleri(p));

  // Geçiş genişlikleri: ada ile karşı dolaplar, karşılıklı duvar sıraları
  const kutular = moduller.filter(dolap).map(m => ({ m, k: kutu(m, oda, KAPAK_K) }));
  let enDar = null;
  for (let i = 0; i < kutular.length; i++) {
    for (let j = i + 1; j < kutular.length; j++) {
      const a = kutular[i], b = kutular[j];
      // Yalnızca karşı karşıya duranlar: ada ile duvar dolabı, ya da sol ile sağ duvar sırası
      const adaCifti = (a.m.duvar === 'ada') !== (b.m.duvar === 'ada');
      const cift = [a.m.duvar, b.m.duvar].sort().join();
      const karsilikli = cift === 'sag,sol' || cift === 'arka,on';
      if (!adaCifti && !karsilikli) continue;
      const g = aralik(a.k, b.k);
      if (g != null && g > 50 && (!enDar || g < enDar.g)) enDar = { g: Math.round(g), id: a.m.duvar === 'ada' ? a.m.id : b.m.id };
    }
  }
  if (enDar) {
    if (enDar.g < 900) ekle('uyari', `En dar geçiş ${enDar.g} mm: rahat çalışma için en az 900, iki kişi için 1200 önerilir.`, enDar.id);
    else ekle('iyi', `En dar geçiş ${enDar.g} mm.`);
  }

  // Tezgah yüksekliği
  const yuk = [...new Set(moduller.filter(m => TANIM[m.tip].sinif === 'alt' && !['panel_yatay', 'kapama_kavis'].includes(m.tip) && m.y < 300).map(m => m.h + TEZGAH_K))];
  if (yuk.length > 1) ekle('bilgi', `Tezgah yükseklikleri farklı: ${yuk.sort((a, b) => a - b).join(', ')} mm.`);
  else if (yuk.length && (yuk[0] < 850 || yuk[0] > 950)) ekle('uyari', `Tezgah yüksekliği ${yuk[0]} mm: genelde 850–950 arası kullanılır.`);

  return { maddeler: M, ucgen, kenarlar };
}
