// Atölye deneme sayfası: projedeki her dolap için kesim, delik ve toplama kontrol listesi. Ölçüler kesim listesi ve işleme föyüyle aynı
// hesaptan gelir; boş kutulara ölçülen yazılır. Deneme projesi: yeni modüllerin küçültülmüş birer örneği (her birleşim bir kez).
import { TANIM, parcalar, projeAyarla, yeniModul, yatakMi, masaMi, cekmeceliBazaMi, B } from './moduller.js';
import { modulKesimi, modulNumaralari } from './kesim.js';
import { modulIslemleri, islemeKurali } from './isleme.js';
import { odaGorunumleri } from './odalar.js';
import { gorunusler } from './montaj.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tr = n => String(Math.round(n * 10) / 10).replace('.', ',');

export const DENEME_ADI = 'Atölye deneme projesi';
export const DENEME_MODULLERI = [
  ['ust_tz_cekmece', { w: 400 }],
  ['alt_uc', { w: 250 }],
  ['gen_komodin', {}],
  ['gen_masa', { w: 950, d: 450 }],
  ['gen_lkose', { w: 1100, d: 1050, kol: 450 }],
  ['gen_sifayna', { w: 500, h: 1150, cekmece: 2 }],
  ['gen_yatak', { w: 620, h: 600, d: 900, bazaTip: 'sag' }],
  ['gen_ranza', { w: 680, d: 960, h: 1600 }],
  ['gen_yeryatak', { w: 640, d: 1240, h: 620 }], ['gen_besik', { w: 740, d: 560, h: 950 }], ['gen_altdeg', { w: 600, d: 560, h: 1000 }],
  ['gen_yuksek', { w: 1890, d: 740, h: 1700 }],
];
// Boş projeyi (oda, renk, ayar) alıp deneme modülleriyle doldurur
export function denemeKur(p) {
  p.ad = DENEME_ADI;
  projeAyarla(p.ayar);
  let x = 0;
  for (const [tip, ek] of DENEME_MODULLERI) {
    if (!TANIM[tip]) continue;
    const m = { ...yeniModul(tip), duvar: 'arka', x, ...ek };
    p.moduller.push(m); x += m.w + (tip === 'gen_yatak' ? 650 : 150);
  }
  p.oda = { ...p.oda, w: Math.ceil((x + 100) / 100) * 100, d: 3500 };
  return p;
}

const imza = m => JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k]) => !['id', 'x', 'duvar', 'not', 'z', 'aci'].includes(k)).sort(([a], [b]) => a.localeCompare(b))));
// Bitmiş mobilyanın dış ölçüsü: levha parçalarının kapladığı yer (yatak, kulp, cihaz hariç)
export function disOlcu(m) {
  const l = parcalar(m).filter(q => !q.sekil && q.tur !== 'cihaz' && q.tur !== 'kulp' && q.tur !== 'dekor' && q.mat !== 'tezgah' && Number.isFinite(q.sx));
  return [['x', 'sx'], ['y', 'sy'], ['z', 'sz']].map(([a, s]) => Math.round(Math.max(...l.map(q => q[a] + q[s])) - Math.min(...l.map(q => q[a]))));
}
// Toplarken bakılacaklar: modülde gerçekten bulunan parçalara göre
export function toplamaMaddeleri(m, foy) {
  const ps = parcalar(m), var_ = ad => ps.some(q => q.ad === ad), l = [], [w, h, d] = disOlcu(m), onler = ps.filter(q => q.ad === 'Çekmece önü').length, kapak = ps.some(q => /^Kapak/.test(q.ad));
  if (foy.some(P => P.alin)) l.push('Vida deliklerinin karşısı levhanın ortasına geliyor; alında çatlama ya da vidanın yüze çıkması yok');
  if (onler) l.push(`${onler} çekmece sonuna kadar açılıp kapanıyor; ray iki yanda aynı hizada, kasa yana sürtmüyor`);
  if (onler || kapak) l.push(`Ön parçaların arasında ${tr(2 * B)} mm boşluk her yerde eşit; yan yana duranlar aynı hizada`);
  if (kapak) l.push('Menteşe tabanı deliği yuvayla aynı yükseklikte; kapak yana ve öne ayar payının ortasında');
  if (ps.some(q => /^Raf/.test(q.ad))) l.push('Raflar dört pime birden oturuyor, sallanmıyor');
  if (var_('Sırt paneli')) l.push('Sırt paneli tablalara boşluksuz dayanıyor; vida tablanın kalınlığının ortasından giriyor');
  if (var_('Masa perdesi')) l.push('Masa perdesi yanlara dik; masa öne ve yana itilince esnemiyor', 'Tablayı bağlayan vidanın ucu tablanın üstüne çıkmıyor');
  if (var_('Kablo geçişi')) l.push('Ø60 kablo deliği arka kayıta değmiyor; kapağı oturuyor');
  if (m.tip === 'gen_lkose') l.push('İki tabla köşede aynı seviyede; birleşim yerinde basamak yok', 'Metal ayak tam köşede ve yük taşıyor');
  if (var_('Ayna levhası')) l.push('Ayna levhası dik duruyor; üst tablanın altından gelen vidalar levhanın ortasında', 'Aynayı yapıştırmadan önce ölçüsünü levhanın üstünde deneyin');
  if (cekmeceliBazaMi(m)) l.push('Alt dolap başlığa ve ayak ucuna yaslanıyor; çekmece açılınca baza yana yatmıyor', 'Yatak tablası alt dolabın üstüne tam oturuyor, yürüyünce ses yapmıyor');
  else if (yatakMi(m) && m.tip !== 'gen_ranza' && m.tip !== 'gen_yuksek' && m.tip !== 'gen_yeryatak') l.push('Kaldırma mekanizması iki yanda birlikte kalkıyor; tabla başlığa sürtmüyor');
  if (m.tip === 'gen_besik') l.push('Çubukların arası her yerde 45–65 mm; aralıktan 65 mm’lik takoz geçmiyor', 'İçeride basılabilecek yatay çıkıntı, sivri köşe ve açıkta vida yok', 'Cıvatalar sıkılınca beşik sallanmıyor; tabla iki kotta da aynı oturuyor');
  if (m.tip === 'gen_yeryatak') l.push('Korkuluk araları 60 mm’yi geçmiyor; köşeler yuvarlatılmış', 'M6 cıvata levhadan geçip silindir somunu ilk denemede buluyor');
  if (m.tip === 'gen_altdeg') l.push('Üst çekmece dolu ve açıkken dolap öne gelmiyor; duvar köşebendi takılı', 'Kenarlar elle zorlanınca esnemiyor');
  if (m.tip === 'gen_yuksek') l.push('Basamak kutuları üst üste oturunca basamakların yüksekliği eşit; her basamak yük altında esnemiyor', 'Her basamağın çekmecesi üstündeki basamağa sürtmeden açılıyor', 'M6 cıvata levhadan geçip silindir somunu ilk denemede buluyor', 'Masa ve dolap yatağın altına kasılmadan giriyor; dolabın kapağı yatak kuşağının altından geçiyor');
  if (m.tip === 'gen_ranza') l.push('M6 cıvata levhadan geçip silindir somunu ilk denemede buluyor (iki deliğin ekseni aynı yükseklikte)', 'Cıvatalar sıkılınca kuşak baş levhasına boşluksuz dayanıyor; ranza yana sallanmıyor', 'Korkuluklar arasındaki boşluklar eşit; merdiven basamağı yük altında dönmüyor', 'Duvara bağlamadan üst yatağa çıkmayın');
  if (masaMi(m) || m.tip === 'gen_makyaj') l.push(`Masanın üstü yerden ${tr(m.kot || m.h)} mm`);
  l.push(`Bitmiş dış ölçü: genişlik ${w}, yükseklik ${h}, derinlik ${d} mm (ayak ve kulp hariç)`);
  return l;
}

const kutucuk = '<i class="dn-kutu"></i>', madde = l => `<ul class="dn-madde">${l.map(a => `<li>${kutucuk}<span>${a}</span></li>`).join('')}</ul>`;
const sonuc = '<p class="dn-sonuc">Sonuç: <i class="dn-kutu"></i> Tamam <i class="dn-kutu"></i> Düzeltilecek <span>Not:</span></p>';

export function denemeSayfa(p) {
  const tarih = new Date().toLocaleDateString('tr-TR'), R = islemeKurali(p);
  let h = '', sayi = 0;
  for (const g of odaGorunumleri(p)) {
    const q = g.proje;
    projeAyarla(q.ayar);
    const { no, sirali } = modulNumaralari(q), gruplar = new Map();
    for (const m of sirali) { const a = imza(m); (gruplar.get(a) || gruplar.set(a, []).get(a)).push(m); }
    for (const liste of gruplar.values()) {
      const m = liste[0], k = modulKesimi(m, q), kesim = new Map(), foy = modulIslemleri(m, R), delik = new Map();
      if (!k.parcalar.length) continue;
      sayi++;
      for (const s of k.parcalar) { const a = [s.ad, s.boy, s.en, s.kalinlik].join('|'), e = kesim.get(a); if (e) e.adet += s.adet; else kesim.set(a, { ...s }); }
      for (const P of foy) {
        const d = P.islem.filter(i => i.t === 'delik'), ilk = d[0], b = P.islem.filter(i => i.t !== 'delik' && i.t !== 'cizgi').length;
        if (!d.length && !b) continue;
        const r = { ad: P.ad, olcu: `${P.boy} × ${P.en}`, yuz: P.yuz || '', kose: P.kose || '', n: d.length, b, ilk: ilk ? `Ø${tr(ilk.cap)}: ${tr(ilk.x)} ; ${tr(ilk.y)}` : '', adet: 1 }, a = JSON.stringify(r), e = delik.get(a);
        if (e) e.adet++; else delik.set(a, r);
      }
      // toplama maddeleri ile notlar, o anda kısa kalan sütuna konur (baskıda tek sayfaya sığsın)
      const maddeler = toplamaMaddeleri(m, foy), not = k.ozel.map(kac).join(' · '), sutun = ['', ''], boy = [kesim.size * 26, [...delik.values()].reduce((t, r) => t + (r.kose.includes('(') ? 61 : 44), 0) || 20];
      for (const [html, y] of [[`<h3>3. Toplama</h3>${madde(maddeler.map(kac))}`, 25 + maddeler.length * 24], [`${not ? `<p class="aciklama uyariYazi">${not}</p>` : ''}${sonuc}`, 80 + not.length / 5]]) { const i = boy[0] <= boy[1] ? 0 : 1; sutun[i] += html; boy[i] += y; }
      h += `<section class="sayfa montaj deneme"><header><h1>${kac(p.ad)}<small>${g.ad ? kac(g.ad) + ' · ' : ''}Deneme kontrolü</small></h1><span>No ${liste.map(o => no[o.id]).join(', ')} · ${kac(TANIM[m.tip].ad)}</span><span>${m.w} × ${m.h} × ${m.d} mm · ${tarih}</span></header>
        <div class="mt-gorunus">${gorunusler(m, q)}</div>
        <div class="dn-iki"><div><h3>1. Kesim</h3><table><thead><tr><th></th><th>Parça</th><th>Boy</th><th>En</th><th>Adet</th><th>Ölçülen</th></tr></thead><tbody>${[...kesim.values()].map(s => `<tr><td>${kutucuk}</td><td>${kac(s.ad)}</td><td>${s.boy}</td><td>${s.en}</td><td>${s.adet}</td><td class="dn-bos"></td></tr>`).join('')}</tbody></table>${sutun[0]}</div>
        <div><h3>2. Delik</h3>${delik.size ? `<table><thead><tr><th></th><th>Parça</th><th>Delik</th><th class="dn-yer">İlk delik (X ; Y)</th><th>Ölçülen</th></tr></thead><tbody>${[...delik.values()].map(r => `<tr><td>${kutucuk}</td><td>${kac(r.ad)}${r.adet > 1 ? ` × ${r.adet}` : ''}<small>${kac([r.olcu, r.yuz, r.kose].filter(Boolean).join(' · '))}</small></td><td>${r.n || ''}${r.b ? `${r.n ? ' + ' : ''}${r.b} kanal/kertme` : ''}</td><td class="dn-yer">${r.ilk}</td><td class="dn-bos"></td></tr>`).join('')}</tbody></table>` : '<p class="aciklama">Bu modülde delinecek parça yok.</p>'}${sutun[1]}</div></div></section>`;
    }
  }
  projeAyarla(p.ayar);
  if (!h) return '<section class="sayfa"><p class="aciklama">Bu projede denenecek dolap yok.</p></section>';
  return `<section class="sayfa deneme"><header><h1>${kac(p.ad)}<small>Atölye deneme kontrolü</small></h1><span>${sayi} modül</span><span>${tarih}</span></header>
    <p class="aciklama">Yeni bir modülü müşteri işinde kesmeden önce bir kez deneyin. Aşağıdaki genel kontrolleri bir kez, sonraki sayfaları her modül için doldurun. Ölçü tutmazsa işlemi durdurun; ölçülen değeri yanına yazın.${p.ad === DENEME_ADI ? ' Bu projedeki mobilyalar levha harcamamak için küçültülmüştür: birleşimler gerçektir, ölçüler kullanım ölçüsü değildir.' : ''}</p>
    <div class="dn-iki"><div><h3>Makineye vermeden önce</h3>${madde(['Levhanın gerçek kalınlığını kumpasla ölçün; atölye standardındaki ölçüyle aynı olmalı', 'Takım çapı ve sıfır noktası programdakiyle aynı', 'Bıçak ya da freze payı kesim planında yazanla aynı', 'Delik deliniyorsa altına fire levha koyun'])}
      <h3>İlk kesilen parçada</h3>${madde(['Boy ve en ±0,5 mm içinde (kenar bandından önce ve sonra ayrı ölçün)', 'İki çapraz eşit: fark en çok 1 mm', 'Desen yönü parçanın boyu yönünde', 'Kesim kenarında kopma yok; kaplamanın iki yüzü de temiz'])}</div>
      <div><h3>İlk delinen parçada</h3>${madde([`Başlangıç köşesi föyde yazan köşe; parça ters ya da aynadaki gibi delinmemiş`, 'İlk ve en uzaktaki delik ±0,5 mm içinde', `Gövde vidası deliği Ø${tr(R.vidaCap)}; kullandığınız vidaya uygun`, 'Kör deliklerin derinliği doğru, arka yüze çıkmıyor', `Arkalık kanalı arkalığın kalınlığından biraz geniş; arkalık elle oturuyor`])}
      <h3>Toplarken</h3>${madde(['Önce vidaları sıkmadan birleştirin, gönyeye bakın, sonra sıkın', 'Sol ve sağ yan birbirinin aynası; karıştırmamak için etiketi iç yüze yapıştırın', 'Parça eksik ya da fazla çıkarsa kesim listesindeki adla yazın'])}${sonuc}</div></div></section>` + h;
}
