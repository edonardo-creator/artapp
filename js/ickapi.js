// İç kapı: kasa, dayama çıtası, pervaz ve kanadın kesim ölçüleri, hırdavatı ve kapı listesi. Çizimdeki “Kapı” duvardaki boşluktur;
// yalnız “Bu kapıyı biz yapıyoruz” işaretli kapılar kesime, maliyete ve teklife girer. Bu dosya 3B kütüphaneye ve öbür dosyalara bağlı değildir.
//   Kasa: duvar kalınlığı eninde levha, iki dikme ve üstlerine oturan başlık. Dayama: kanadın yaslandığı, kasanın içine yapıştırılan çıta.
//   Pervaz: duvarın iki yüzünde, kasanın kenarını PAY_GOR kadar açıkta bırakıp duvarla arasındaki boşluğu kapatır.
export const KASA_K = 18, KANAT_K = 40, YUZ_K = 6, KANAT_ARA = 3, ALT_ARA = 8, PAY_GOR = 5;
const sayi = (v, a, b, y) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(b, Math.max(a, Math.round(n))) : y; };
export const KAPI_LEVHA = ['MDFlam', 'Lake', 'Laminat', 'Membran', 'Masif'];
export const kapiYapilir = m => m?.tip === 'kapi' && m.kapiTip !== 'balkon'; // balkon kapısı PVC ya da alüminyum doğramadır
export const kapiYapMi = m => kapiYapilir(m) && Number(m.kapiYap) === 1;
export const kapiAyari = m => ({ duvarK: sayi(m.duvarK, 60, 500, 150), en: sayi(m.pervazEn, 40, 200, 70), pay: sayi(m.kopuk, 0, 40, 10), yuz: Number(m.pervazYuz) === 1 ? 1 : 2, gonye: m.pervazBir !== 'duz', levha: KAPI_LEVHA.includes(m.kapiLevha) ? m.kapiLevha : 'MDFlam',
  atolye: m.kanatYap === 'atolye' && (m.kapiModel || 'duz') === 'duz' });
// Pervazın duvardaki boşluğun kenarından dışarı taşan ölçüsü
export const pervazTasma = m => { if (!kapiYapMi(m)) return 0; const a = kapiAyari(m); return Math.max(0, a.en - a.pay - KASA_K + PAY_GOR); };

// Bütün ölçüler mm. m.w × m.h: duvardaki boşluk (sıvanmış duvarda)
export function kapiOlcu(m) {
  const a = kapiAyari(m), surgu = m.kapiTip === 'surgu', cift = m.kapiTip === 'cift', ic = m.w - 2 * (a.pay + KASA_K), icBoy = m.h - a.pay - KASA_K;
  const adet = cift ? 2 : 1, kanatEn = surgu ? ic + 60 : (ic - KANAT_ARA * (adet + 1)) / adet, kanatBoy = surgu ? icBoy + 30 - ALT_ARA : icBoy - KANAT_ARA - ALT_ARA;
  const pic = m.w - 2 * (a.pay + KASA_K - PAY_GOR), pust = m.h - (a.pay + KASA_K - PAY_GOR); // pervazın iç kenarları arası ve üst iç kenarının yerden yüksekliği
  return { ...a, surgu, cift, ic, icBoy, adet, kanatEn, kanatBoy, pic, pust, dayama: surgu ? 0 : Math.max(0, a.duvarK - KANAT_K - 2), mentese: surgu ? 0 : (kanatBoy > 2150 ? 4 : 3) * adet, gecis: surgu ? ic : ic - 2 * KASA_K };
}
// Menteşe eksenlerinin kanadın altından yüksekliği (mm)
export const menteseYerleri = O => { const n = O.mentese / O.adet, a = 200, b = O.kanatBoy - 180; return n ? Array.from({ length: n }, (_, i) => Math.round(a + (b - a) * i / (n - 1))) : []; };
export const KILIT_YER = 1000; // kolun yerden yüksekliği

// Atölyede kesilen levha parçaları. kn: bantlı kenarlar [boy, boy, en, en]; yuz: kasa ve pervaz 'dograma', kanat 'ahsap' rengindedir
export function kapiKesimi(m) {
  if (!kapiYapMi(m)) return [];
  const O = kapiOlcu(m), l = [], ek = (ad, boy, en, adet, bb = 0, k = KASA_K, mat = 'dograma') => l.push({ ad, boy: Math.round(boy), en: Math.round(en), adet, kalinlik: k, mat, tur: O.levha, bant: O.levha === 'MDFlam' || O.levha === 'Laminat' ? bb * Math.round(boy) : 0, kn: `${bb > 0 ? 1 : 0}${bb > 1 ? 1 : 0}00` });
  ek('Kasa dikmesi', O.icBoy, O.duvarK, 2, 2); ek('Kasa başlığı', O.ic + 2 * KASA_K, O.duvarK, 1, 2);
  if (O.dayama >= 20) { ek('Dayama çıtası, dikme', O.icBoy, O.dayama, 2, 1); ek('Dayama çıtası, başlık', O.ic - 2 * KASA_K, O.dayama, 1, 1); }
  ek('Pervaz dikmesi', O.pust + (O.gonye ? O.en : 0), O.en, 2 * O.yuz, 2); ek('Pervaz başlığı', O.pic + 2 * O.en, O.en, O.yuz, 2);
  if (O.atolye) ek('Kanat yüzü', O.kanatBoy, O.kanatEn, 2 * O.adet, 0, YUZ_K, 'ahsap');
  return l;
}
const KANAT_ADI = { duz: 'düz', panelli: 'panelli', camli: 'camlı' };
export const kapiAdi = m => `İç kapı, ${m.kapiTip === 'cift' ? 'çift kanat' : m.kapiTip === 'surgu' ? 'sürgülü' : 'tek kanat'}, ${m.kapiTip === 'surgu' ? 'düz' : KANAT_ADI[m.kapiModel] || 'düz'}`;
export const kapiAnahtari = m => `adet|kapi|${m.kapiTip === 'cift' ? 'cift' : m.kapiTip === 'surgu' ? 'surgu' : 'tek'}|${m.kapiTip === 'surgu' ? 'duz' : KANAT_ADI[m.kapiModel] ? m.kapiModel : 'duz'}`;
// Alınacaklar: [anahtar, ad, birim, miktar]
export function kapiHirdavati(m) {
  if (!kapiYapMi(m)) return [];
  const O = kapiOlcu(m), l = [], en = Math.round(O.kanatEn), boy = Math.round(O.kanatBoy), model = m.kapiTip === 'surgu' ? 'düz' : KANAT_ADI[m.kapiModel] || 'düz';
  if (O.atolye) l.push(['kapi|iskelet', `Kanat iskeleti çıtası (kuru çam, ${KANAT_K - 2 * YUZ_K} × 60 mm)`, 'm', O.adet * (2 * boy + 4 * en) / 1000], ['kapi|petek', 'Kanat içi petek dolgu', 'm²', O.adet * en * boy / 1e6]);
  else l.push([`kapi|kanat|${model}|${en}x${boy}`, `Hazır kapı kanadı, ${model} (${en} × ${boy} × ${KANAT_K} mm)`, 'adet', O.adet]);
  if (O.surgu) l.push(['kapi|surgu', 'Sürgülü kapı rayı ve tekerlek takımı', 'takım', 1], ['kapi|surgukol', 'Sürgülü kapı çekme kolu', 'takım', 1]);
  else {
    l.push(['kapi|mentese', 'Kapı menteşesi', 'adet', O.mentese], ['kapi|kilit', 'Gömme kapı kilidi ve karşılığı', 'takım', 1], ['kapi|kol', 'Kapı kolu (iki yüz, takım)', 'takım', 1], ['kapi|fitil', 'Kapı fitili', 'm', (2 * O.icBoy + O.ic) / 1000]);
    if (O.cift) l.push(['kapi|mandal', 'Gömme kapı sürgüsü (sabit kanat için)', 'takım', 1]);
  }
  l.push(['kapi|kopuk', 'Montaj köpüğü', 'kutu', 1]);
  return l.map(x => [...x.slice(0, 3), Math.round(x[3] * 100) / 100]);
}

// Duvar sırasıyla numaralı kapılar: [{ m, no }]; no yalnız atölyede yapılanlarda (K1, K2…) dolu
export function kapiListesi(p, duvarlar = ['arka', 'sol', 'sag', 'on', 'ada']) {
  let n = 0; return (p.moduller || []).filter(kapiYapilir).sort((a, b) => duvarlar.indexOf(a.duvar) - duvarlar.indexOf(b.duvar) || a.x - b.x).map(m => ({ m, no: kapiYapMi(m) ? 'K' + ++n : '' }));
}
// Kapının yerleşim sorunları (denetim): [yazı]
export function kapiSorunlari(m, p, duvarBoyu) {
  if (!kapiYapMi(m)) return [];
  const O = kapiOlcu(m), t = pervazTasma(m), l = [], sol = m.x, sag = duvarBoyu - m.x - m.w;
  if (O.kanatEn < 400) l.push(`Kapı kanadı ${Math.round(O.kanatEn)} mm kalıyor: boşluk dar.`);
  if (sol < t - 0.5 || sag < t - 0.5) l.push(`${O.en} mm pervaz köşeye sığmıyor: boşluğun kenarından ${Math.round(t)} mm taşar, duvarın ucuna ${Math.round(Math.min(sol, sag))} mm var. Pervazı daraltın ya da o yanı kesin.`);
  if (p.oda.h - m.h < t) l.push(`Üst pervaz tavana sığmıyor: ${Math.round(t)} mm gerekir, ${Math.round(p.oda.h - m.h)} mm var.`);
  const ilk = p.moduller.find(o => o !== m && o.duvar === m.duvar && !['priz', 'anahtar', 'su_giris', 'gider', 'dogalgaz', 'not_yazi', 'olcu_cizgi', 'spot', 'plafonyer', 'sarkit'].includes(o.tip) && (o.y || 0) < m.h + t && o.x + o.w > m.x - t + 0.5 && o.x < m.x + m.w + t - 0.5 && (o.x + o.w <= m.x + 0.5 || o.x >= m.x + m.w - 0.5));
  if (ilk) l.push(`Yanındaki modül pervazın üstüne geliyor: boşluğun kenarından ${Math.round(t)} mm açık bırakın.`);
  return l;
}

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const DUVAR = { arka: 'Arka duvar', sol: 'Sol duvar', sag: 'Sağ duvar', on: 'Ön duvar', ada: 'Ada' };
const TIP = { ic: 'İçe açılan', cift: 'Çift kanat', dis: 'Dışa açılan', surgu: 'Sürgülü' };
// Ölçülü kapı çizimi: önden kasa, kanat ve pervaz
function kapiCizim(m) {
  const O = kapiOlcu(m), t = pervazTasma(m), W = m.w + 2 * t, H = m.h + t, s = 250 / H, X = v => 46 + (v + t) * s, Y = v => 24 + (m.h + t - v) * s, r = (x0, y0, x1, y1, c) => `<rect x="${X(x0).toFixed(1)}" y="${Y(y1).toFixed(1)}" width="${((x1 - x0) * s).toFixed(1)}" height="${((y1 - y0) * s).toFixed(1)}" ${c}/>`;
  const yazi = (x, y, v, d = 0, b = 'middle') => `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="${b}"${d ? ` transform="rotate(-90 ${x.toFixed(1)} ${y.toFixed(1)})"` : ''}>${v}</text>`, g = O.pay + KASA_K - PAY_GOR, k0 = O.pay + KASA_K + (O.surgu ? -30 : KANAT_ARA), y0 = ALT_ARA, sol = m.mentese !== 'sag';
  const kanatlar = Array.from({ length: O.adet }, (_, i) => { const x = k0 + i * (O.kanatEn + KANAT_ARA), ms = O.cift ? i === 0 : sol; return r(x, y0, x + O.kanatEn, y0 + O.kanatBoy, 'fill="#fff" stroke="#17202a"') + (O.surgu ? '' : menteseYerleri(O).map(v => r(ms ? x - 6 : x + O.kanatEn - 14, y0 + v - 50, ms ? x + 14 : x + O.kanatEn + 6, y0 + v + 50, 'fill="#b93c0b"')).join('')) + `<circle cx="${X(ms ? x + O.kanatEn - 60 : x + 60).toFixed(1)}" cy="${Y(KILIT_YER).toFixed(1)}" r="3" fill="#17202a"/>`; }).join('');
  return `<svg class="kpCizim" viewBox="0 0 ${(W * s + 92).toFixed(0)} ${(H * s + 52).toFixed(0)}" role="img" aria-label="Kapının ölçülü önden görünüşü" font-size="10" fill="#17202a">
    ${r(-t, 0, g, O.pust + O.en, 'fill="#eadfcd" stroke="#8a7a5c"')}${r(m.w - g, 0, m.w + t, O.pust + O.en, 'fill="#eadfcd" stroke="#8a7a5c"')}${r(-t, O.pust, m.w + t, O.pust + O.en, 'fill="#eadfcd" stroke="#8a7a5c"')}
    ${kanatlar}${O.gonye ? [[-t, g], [m.w + t, m.w - g]].map(([a, b]) => `<line x1="${X(a).toFixed(1)}" y1="${Y(O.pust + O.en).toFixed(1)}" x2="${X(b).toFixed(1)}" y2="${Y(O.pust).toFixed(1)}" stroke="#8a7a5c"/>`).join('') : ''}
    ${yazi(X(m.w / 2), 14, `boşluk ${m.w}`)}${yazi(X(m.w / 2), H * s + 40, `kanat ${Math.round(O.kanatEn)}${O.cift ? ' × 2' : ''}`)}${yazi(16, Y(m.h / 2), `boşluk ${m.h}`, 1)}${yazi(W * s + 72, Y(m.h / 2), `kanat ${Math.round(O.kanatBoy)}`, 1)}</svg>`;
}
// odalar: odaGorunumleri(p)
export function kapiSayfa(p, odalar) {
  const cok = odalar.length > 1, L = odalar.flatMap((g, oda) => kapiListesi(g.proje).map(x => ({ ...x, oda, ad: g.ad }))), yap = L.filter(x => x.no), y = v => Math.round(v);
  const bas = `<header><h1>Kapı listesi</h1><span>${kac(p.ad || '')}${yap.length ? ` · ${yap.length} kapı` : ''}</span></header>`;
  if (!L.length) return `<section class="sayfa maliyet kapiListe">${bas}<p class="aciklama">Çizimde iç kapı yok. Modül listesindeki “Oda öğeleri” bölümünden <b>Kapı</b>’yı duvara koyun; ölçüsü duvardaki boşluktur.</p></section>`;
  const secim = `<div class="kpSec yazdirma">${L.map(x => `<label class="mk-satir${x.no ? ' tamam' : ''}"><input type="checkbox" data-kp-yap="${x.oda}|${kac(x.m.id)}"${x.no ? ' checked' : ''}><span><b>${x.no || '—'}</b> ${kac((cok ? x.ad + ' · ' : '') + (DUVAR[x.m.duvar] || ''))} · ${x.m.w} × ${x.m.h} mm · ${TIP[x.m.kapiTip || 'ic'] || ''}</span></label>`).join('')}</div>`;
  const kart = ({ m, no, ad }) => {
    const O = kapiOlcu(m), h = kapiHirdavati(m), k = kapiKesimi(m);
    return `<article class="kpKart"><h2 class="araBaslik">${no} · ${kac((cok ? ad + ' · ' : '') + (DUVAR[m.duvar] || ''))} <small>${TIP[m.kapiTip || 'ic']}${O.surgu || O.cift || m.kapiTip === 'dis' ? '' : `, menteşe ${m.mentese === 'sag' ? 'sağda' : 'solda'} (odadan bakınca)`}</small></h2><div class="kpIki">${kapiCizim(m)}
      <div><table class="pgTablo"><thead><tr><th>Parça</th><th>Boy</th><th>En</th><th>Kalınlık</th><th>Adet</th></tr></thead><tbody>${k.map(s => `<tr><td>${kac(s.ad)}</td><td>${s.boy}</td><td>${s.en}</td><td>${s.kalinlik}</td><td>${s.adet}</td></tr>`).join('')}</tbody></table>
      <ul class="duzListe"><li>Duvar ${O.duvarK} mm, her yanda ${O.pay} mm köpük payı. Net geçiş ${y(O.gecis)} mm.</li><li>Pervaz ${O.en} mm, ${O.yuz === 2 ? 'duvarın iki yüzünde' : 'yalnız bir yüzde'}, köşesi ${O.gonye ? '45° gönye' : 'düz (başlık dikmelerin üstünde)'}.</li>
      ${O.surgu ? '' : `<li>Menteşe ortaları kanadın altından ${menteseYerleri(O).join(', ')} mm; kol yerden ${KILIT_YER} mm.</li>`}<li>Alınacak: ${h.map(x => `${kac(x[1])} ${x[3].toLocaleString('tr-TR')} ${x[2]}`).join(' · ')}</li></ul></div></div></article>`; };
  return `<section class="sayfa maliyet kapiListe montajKart">${bas}<p class="aciklama yazdirma">Atölyede yaptığınız kapıları işaretleyin: kasa, pervaz ve dayama kesim listesine, plana ve etiketlere; hırdavat maliyete; kapı adetle teklife girer. İşaretsiz kapı yalnız çizimde görünür.</p>${secim}
    ${yap.map(kart).join('')}
    <p class="aciklama">Boşluk ölçüsü sıvası ve zemini bitmiş duvardandır; kesmeden önce her kapının enini üç yerden, boyunu iki yandan ve duvar kalınlığını ölçün. Kanat kasadan yanlarda ve üstte ${KANAT_ARA} mm, zeminden ${ALT_ARA} mm açık durur. Kasa ${KASA_K} mm levha, kanat ${KANAT_K} mm kabul edilmiştir; hazır kanat alıyorsanız ölçüsünü satıcıyla kesinleştirin.</p></section>`;
}
