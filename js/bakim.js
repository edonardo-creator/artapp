// Müşteriye bakım ve kullanım kılavuzu: projede gerçekten kullanılan kapak, tezgah, cam, cihaz ve mekanizmalara göre yazılır; teslimde verilir.
// Genel bakım bilgisidir; üreticinin kendi kılavuzu varsa o geçerlidir. Ayar: p.ayar.bakim = { tezgah: tür, not: metin }.
import { TANIM, parcalar, projeAyarla } from './moduller.js';
import { odaGorunumleri } from './odalar.js';
import { modulMalzemesi, uretimAyari } from './uretim.js';
import { tezgahSecimi, tezgahAdi } from './tezgahkatalog.js';
import { cihazNisleri } from './cihazyeri.js';

export const TEZGAH_TURU = { porselen: 'Porselen (sinterlenmiş taş)', kuvars: 'Kuvars (çimstone türü)', granit: 'Granit', mermer: 'Mermer', laminat: 'Laminat', ahsap: 'Masif ahşap', genel: 'Belirtme' };
const SILME = 'Nemli mikrofiber bezle silin, ardından kuru bezle kurulayın.';
const KAPAK = {
  MDFlam: [SILME, 'Leke için bir damla bulaşık deterjanı yeter. Kenarlarda su bırakmayın.'],
  Suntalam: [SILME, 'Su kenardan girerse levha kabarır: döküleni hemen silin.'],
  Akrilik: ['Yalnız yumuşak mikrofiber bez ve ılık sabunlu su kullanın.', 'Alkol, tiner, aseton ve cam temizleyici yüzeyi çatlatır ya da matlaştırır.', 'Kuru bezle ovmayın; tozu çizer.'],
  Highgloss: ['Yumuşak mikrofiber bez ve ılık sabunlu suyla silin.', 'Kuru bezle ovmayın; parlak yüzey ince çizik alır.', 'Alkol ve tiner kullanmayın.'],
  Lake: ['Yumuşak, nemli bezle silin, hemen kurulayın.', 'Ovma teli, krem temizleyici, tiner ve aseton boyayı bozar.', 'Kapağa bant ve yapışkan askı yapıştırmayın; sökerken boyayı kaldırır.', 'Güneş alan yerde renk yıllar içinde değişebilir.'],
  Membran: [SILME, 'Isı ve buhar folyoyu kaldırır: fırının, su ısıtıcısının ve tost makinesinin buharı kapağa vurmasın.', 'Fırını sıcakken kapağı açık bırakıp soğutmayın.'],
  Laminat: [SILME, 'Çıkmayan lekede sıvı deterjan kullanın; ovma teli çizer.'],
  Masif: ['Hafif nemli bezle damar yönünde silin, hemen kurulayın.', 'Yılda bir kendi yağı ya da cilasıyla bakım yapın.', 'Ahşap mevsime göre biraz çalışır; küçük aralık değişimi kusur değildir.'],
};
const TEZGAH = {
  porselen: ['Sabunlu suyla silin; inatçı lekede krem temizleyici kullanılabilir.', 'Isıya dayanıklıdır, yine de tencerenin altına nihale koyun.', 'Kenarına sert darbe gelirse kırılır.'],
  kuvars: ['Sabunlu suyla silin, kurulayın.', 'Sıcak tencereyi doğrudan koymayın: iz kalır ya da çatlar. Nihale kullanın.', 'Çamaşır suyu, yağ çözücü ve kireç sökücü dökülürse hemen yıkayın.'],
  granit: ['Nötr sabunlu suyla silin.', 'Yağ ve kahve lekesini bekletmeyin; taş emer.', 'Yılda bir taş koruyucu sürdürün.'],
  mermer: ['Nötr sabunlu suyla silin.', 'Limon, sirke, kola ve kireç sökücü yüzeyi yakar; dökülürse hemen silin.', 'Yılda bir taş koruyucu sürdürün.'],
  laminat: ['Nemli bezle silin, ek yerlerinde ve evye kenarında su bırakmayın.', 'Sıcak tencere ve bıçak iz bırakır; nihale ve kesme tahtası kullanın.'],
  ahsap: ['Hafif nemli bezle silin, su bırakmayın.', 'Altı ayda bir gıdaya uygun yağ sürün.', 'Sıcak tencere ve ıslak bardak iz bırakır.'],
  genel: ['Sabunlu suyla silin, kurulayın.', 'Sıcak tencereyi doğrudan koymayın, nihale kullanın.', 'Üstünde kesim yapmayın, kesme tahtası kullanın.', 'Asitli ve ağartıcılı temizleyicileri bekletmeyin.'],
};

export function bakimAyari(p) { const b = p?.ayar?.bakim || {}; return { tezgah: TEZGAH_TURU[b.tezgah] ? b.tezgah : '', not: String(b.not || '').slice(0, 1000) }; }
// Tezgahın türü: elle seçilen, yoksa katalogdan seçilen tezgahın markası; bilinmiyorsa genel
export function tezgahTuru(p) {
  const s = bakimAyari(p).tezgah; if (s) return s;
  const t = tezgahSecimi(p); return t ? (t.marka === 'flo' ? 'porselen' : 'kuvars') : 'genel';
}
// Projede ne var: { kapak: [tür], tezgah, cam, ayna, cekmece, mentese, kalkar, ust, led, cihaz: [tür], acikRaf, kisi }
export function bakimIcerigi(p) {
  const kapak = new Set(), cihaz = new Set(), r = { tezgah: false, cam: false, ayna: false, cekmece: false, mentese: false, kalkar: false, ust: false, surgu: false, led: !!(p.ayar?.led || p.ayar?.ledBaza) };
  for (const o of odaGorunumleri(p)) {
    projeAyarla(o.proje.ayar);
    for (const m of o.proje.moduller) {
      const t = TANIM[m.tip]; if (!t || ['kapi', 'pencere'].includes(m.tip)) continue;
      const P = parcalar(m);
      if (P.some(q => q.tur === 'kapak')) kapak.add(modulMalzemesi(m, o.proje).kapak);
      if (P.some(q => q.mat === 'cam')) r.cam = true;
      if (P.some(q => /ayna/i.test(q.ad))) r.ayna = true;
      if (P.some(q => /^Çekmece kasası/.test(q.ad))) r.cekmece = true;
      if (P.some(q => q.mentese)) r.mentese = true;
      if (P.some(q => q.mentese === 'ust' || q.kalkar)) r.kalkar = true;
      if (P.some(q => /^Sürgü/.test(q.ad))) r.surgu = true;
      if (m.icLed || m.arkaIsik) r.led = true;
      if (t.sinif === 'ust') r.ust = true;
      if (t.tezgah) r.tezgah = true;
      for (const n of cihazNisleri(m)) cihaz.add(n.tur);
    }
  }
  projeAyarla(p.ayar);
  return { ...r, kapak: [...kapak], cihaz: [...cihaz] };
}
// Bölümler: [[başlık, [madde]]]
export function bakimBolumleri(p) {
  const B = bakimIcerigi(p), U = uretimAyari(p), l = [];
  for (const k of B.kapak) l.push([`Kapaklar${B.kapak.length > 1 || k !== 'Suntalam' ? ` (${k === 'MDFlam' ? k : k.toLocaleLowerCase('tr')})` : ''}`, KAPAK[k] || [SILME]]);
  if (B.tezgah) { const t = tezgahTuru(p); l.push([`Tezgah${t === 'genel' ? '' : ` (${TEZGAH_TURU[t].replace(/ \(.*/, '').toLocaleLowerCase('tr')})`}`, TEZGAH[t]]); }
  if (B.cam || B.ayna) l.push([B.cam && B.ayna ? 'Cam ve ayna' : B.cam ? 'Cam' : 'Ayna', ['Cam temizleyiciyi beze sıkın, cama değil: sızan sıvı kenarı ve çerçeveyi bozar.', ...(B.ayna ? ['Aynanın kenarında su bırakmayın; sırrı kararır.'] : [])]]);
  l.push(['Su ve buhar', ['Dökülen suyu bekletmeyin; en çok evyenin ve bulaşık makinesinin yanındaki dolaplar zarar görür.', ...(B.cihaz.includes('bulasik') ? ['Bulaşık makinesi bitince kapağını hemen aralamayın; 20–30 dakika bekleyin, buhar tezgahın altına vurmasın.'] : []), ...(B.ust ? ['Su ısıtıcısını ve tencereyi üst dolabın altında kaynatmayın; ocakta davlumbazı çalıştırın.'] : []), 'Evyenin altını ayda bir yoklayın; damlayan bağlantı dolabı şişirir.']]);
  if (B.mentese) l.push(['Menteşeler', [...(U.mentese === 'frenli' ? ['Kapaklar frenlidir: son bölümde kendi kapanır, bastırmayın.'] : ['Kapağı çarpmadan elle kapatın.']), 'Kapağa asılmayın, yaslanmayın.', 'Kapaklar zamanla kayarsa aşağıdaki vidalarla ayarlanır.']]);
  if (B.kalkar) l.push(['Yukarı açılan kapaklar', ['Kapağı ortasından tutup açın. Amortisörü sökmeyin; içinde basınç vardır.']]);
  if (B.surgu) l.push(['Sürgülü kapaklar', ['Alt rayı ayda bir süpürün; taş ve kum tekeri bozar.']]);
  if (B.cekmece) l.push(['Çekmeceler', ['Ağır tencereyi alttaki çekmeceye koyun. Açık çekmeceye basmayın, oturmayın.', 'Ray yağlanmaz; toz birikirse kuru fırçayla temizleyin.']]);
  if (B.ust) l.push(['Üst dolaplar', ['Yükü raflara yayın, ağır tabakları alt rafa koyun. Dolaba asılmayın.']]);
  if (B.led) l.push(['LED ışıklar', ['Silmeden önce ışığı kapatın, profili kuru bezle silin. Trafonun üstünü kapatmayın.']]);
  if (B.cihaz.some(c => c !== 'camasir')) l.push(['Ankastre cihazlar', ['Bakım ve garantisi cihazın kendi kılavuzundadır.', ...(B.cihaz.some(c => ['firin', 'buz', 'mikro'].includes(c)) ? ['Bazadaki ve dolabın üstündeki hava deliklerini kapatmayın.'] : [])]]);
  return l;
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// Menteşe ayarı: kolun üstündeki üç vida
const menteseSvg = () => `<svg class="bkSvg" viewBox="0 0 300 150" role="img" aria-label="Menteşedeki üç ayar vidası"><rect x="8" y="10" width="16" height="130" class="bkYan"/><rect x="24" y="44" width="150" height="62" rx="10" class="bkKol"/><rect x="174" y="30" width="78" height="90" rx="38" class="bkTas"/><rect x="262" y="4" width="18" height="142" class="bkYan"/>
  ${[[62, 1], [104, 2], [146, 3]].map(([x, n]) => `<circle cx="${x}" cy="75" r="14" class="bkVida"/><path d="M${x - 7} 75h14M${x} 68v14" class="bkArti"/><text x="${x}" y="34">${n}</text>`).join('')}</svg>`;

export function bakimSayfa(p, firma = {}) {
  const a = bakimAyari(p), L = bakimBolumleri(p), B = bakimIcerigi(p), b = p.bilgi || {}, iletisim = [firma.ad, firma.iletisim].filter(Boolean).join(' · ');
  return `<section class="sayfa maliyet bakim"><header><h1>${firma.logo ? `<img class="sp-logo" src="${kac(firma.logo)}" alt="">` : ''}Bakım ve kullanım kılavuzu<small>${kac(iletisim)}</small></h1><span>${kac(b.musteri || p.ad)}</span></header>
    <div class="kagitAyar yazdirma">${B.tezgah ? `<label class="alan genis"><span>Tezgahın türü</span><select data-bk="tezgah"><option value="">${`Çizimden: ${kac(tezgahAdi(p, { kodlu: false }))}`}</option>${Object.entries(TEZGAH_TURU).map(([k, v]) => `<option value="${k}"${a.tezgah === k ? ' selected' : ''}>${v}</option>`).join('')}</select></label>` : ''}
      <label class="alan genis"><span>Eklemek istediğiniz not</span><input type="text" maxlength="1000" data-bk="not" value="${kac(a.not)}" placeholder="ör. Bir ay sonra kapak ayarına geleceğiz"></label></div>
    <p>Dolaplarınız uzun yıllar ilk günkü gibi kalsın diye, sizin dolaplarınızda kullanılan malzemelere göre hazırlandı.</p>
    <div class="bkIzgara">${L.map(([ad, m]) => `<div><h2 class="araBaslik">${kac(ad)}</h2><ul class="duzListe">${m.map(y => `<li>${kac(y)}</li>`).join('')}</ul></div>`).join('')}</div>
    <h2 class="araBaslik">Hiçbir yüzeyde kullanmayın</h2><p>Ovma teli, aşındırıcı toz, tiner, aseton, tuz ruhu ve buharlı temizlik makinesi.</p>
    ${B.mentese ? `<div class="bkMentese"><h2 class="araBaslik">Kapak ayarı</h2>${menteseSvg()}<ul class="duzListe"><li><b>1</b> Öne–arkaya: kapak dolaba dayanıyor ya da aralık kalıyorsa.</li><li><b>2</b> Yukarı–aşağı: kapakların üstü aynı hizada değilse.</li><li><b>3</b> Sağa–sola: iki kapağın arası eşit değilse.</li></ul><p class="aciklama">Vidayı yarım tur çevirip bakın. Vidaların yeri menteşenin markasına göre değişebilir; emin değilseniz bizi arayın.</p></div>` : ''}
    ${a.not ? `<h2 class="araBaslik">Not</h2><p>${kac(a.not)}</p>` : ''}
    ${iletisim ? `<p class="bkAlt"><b>Bir sorun olursa:</b> ${kac(iletisim)}</p>` : ''}</section>`;
}
