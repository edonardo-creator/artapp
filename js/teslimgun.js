// Teslim günü: "Ne zaman biter?" sorusunun cevabı. Atölyedeki işlerin kalan süresi, malzemenin ve hazır kapağın geliş günü, montaj ekibinin
// dolu günleri ve tatiller hesaba katılır. Yetişmeyecek işler de burada görünür. Ekrana ve 3B kütüphaneye bağlı değildir.
import { GUNLUK_SAAT } from './sure.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GUN = /^\d{4}-\d\d-\d\d$/, gecerli = g => GUN.test(g) && !Number.isNaN(Date.parse(g + 'T12:00:00Z')) && new Date(g + 'T12:00:00Z').toISOString().slice(0, 10) === g;
export const gunEkle = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const sayi = (v, az, cok, yok) => { const n = Number(v); return v !== '' && v != null && Number.isFinite(n) ? Math.min(cok, Math.max(az, Math.round(n))) : yok; };

export const TESLIM_VARSAYILAN = { kisi: 2, cumartesi: true, tatil: true, malzeme: 3, kapak: 12, onay: 3, pay: 20, kapali: [] };
export function teslimAyari(a) {
  const V = TESLIM_VARSAYILAN, kapali = (Array.isArray(a?.kapali) ? a.kapali : []).filter(k => gecerli(k?.bas)).map(k => ({ bas: k.bas, son: gecerli(k.son) && k.son >= k.bas ? k.son : k.bas, ad: String(k.ad || '').slice(0, 40) })).sort((x, y) => x.bas.localeCompare(y.bas)).slice(-40);
  return { kisi: sayi(a?.kisi, 1, 60, V.kisi), cumartesi: a?.cumartesi !== false, tatil: a?.tatil !== false, malzeme: sayi(a?.malzeme, 0, 90, V.malzeme), kapak: sayi(a?.kapak, 0, 120, V.kapak), onay: sayi(a?.onay, 0, 60, V.onay), pay: sayi(a?.pay, 0, 100, V.pay), kapali };
}

// Tarihi değişmeyen resmî tatiller ve ilan edilmiş dini bayramlar (arefe yarım gündür, tatil sayılır). İlan edilmemiş yılın bayramı yazılmaz: sayfa uyarır.
const SABIT = { '01-01': 'Yılbaşı', '04-23': '23 Nisan', '05-01': '1 Mayıs', '05-19': '19 Mayıs', '07-15': '15 Temmuz', '08-30': '30 Ağustos', '10-29': '29 Ekim' };
const BAYRAM = [['2027-03-08', '2027-03-11', 'Ramazan Bayramı'], ['2027-05-15', '2027-05-19', 'Kurban Bayramı']];
export const BAYRAM_SON = '2027-12-31'; // bayramı bilinen son gün
export function kapaliMi(g, A) {
  const gun = new Date(g + 'T12:00:00Z').getUTCDay(), k = A.kapali.find(x => g >= x.bas && g <= x.son);
  if (k) return k.ad || 'Atölye kapalı';
  if (A.tatil) { const b = BAYRAM.find(x => g >= x[0] && g <= x[1]); if (b) return b[2]; if (SABIT[g.slice(5)]) return SABIT[g.slice(5)]; }
  return gun === 0 ? 'Pazar' : gun === 6 && !A.cumartesi ? 'Cumartesi' : '';
}
// g dahil ilk iş günü
export function isGunu(g, A) { for (let i = 0; i < 400 && kapaliMi(g, A); i++) g = gunEkle(g, 1); return g; }
export function isGunuEkle(g, n, A) { for (let i = 0; i < n; i++) g = isGunu(gunEkle(g, 1), A); return g; }
const enGec = (...l) => l.filter(Boolean).sort().at(-1);

// isler: [{ id, ad, saat (atölyede kalan), montajGun (gün), montaj (yazılı montaj günü), levha (malzemenin geldiği gün), kapak (hazır kapağın geldiği gün), onay }]
// Sıradaki iş malzemesi gelmişse yapılır; gelmemişse arkasındaki iş öne geçer. dolu: gün → o gün montajda olan ekip sayısı
export function siraPlani(isler, { bugun, A, ekip = 1, dolu = new Map() }) {
  const ilk = isGunu(gunEkle(bugun, 1), A), G = isler.map(i => ({ ...i, kalan: Math.max(0, i.saat), basla: '', bit: '' })), D = new Map(dolu), guc = A.kisi * GUNLUK_SAAT;
  let g = ilk;
  for (let n = 0; n < 800 && G.some(i => i.kalan > 0.001); n++, g = isGunu(gunEkle(g, 1), A)) {
    let k = guc;
    for (const i of G) { if (k <= 0.001) break; if (i.kalan <= 0.001 || (i.levha && i.levha > g)) continue; const u = Math.min(k, i.kalan); i.kalan -= u; k -= u; i.basla ||= g; if (i.kalan <= 0.001) i.bit = g; }
  }
  for (const i of G) {
    i.sigmadi = i.kalan > 0.001;
    const hazir = isGunu(enGec(i.bit ? gunEkle(i.bit, 1) : ilk, i.kapak, ilk), A); i.hazir = hazir;
    if (i.montaj) { i.gun = i.montaj; i.gec = i.montaj >= bugun && i.montaj < hazir ? Math.round((Date.parse(hazir) - Date.parse(i.montaj)) / 864e5) : 0; continue; }
    const y = montajYeri(hazir, i.montajGun, { A, ekip, dolu: D }); i.gun = y[0]; i.gunler = y; for (const d of y) D.set(d, (D.get(d) || 0) + 1);
  }
  return { isler: G, dolu: D };
}
// Montaj ekibinin art arda boş olduğu ilk iş günleri
export function montajYeri(bas, n, { A, ekip = 1, dolu = new Map() }) {
  let g = isGunu(bas, A);
  for (let t = 0; t < 800; t++) {
    const l = [g]; while (l.length < Math.max(1, n)) l.push(isGunu(gunEkle(l.at(-1), 1), A));
    const engel = l.findLast(d => (dolu.get(d) || 0) >= ekip); if (!engel) return l;
    g = isGunu(gunEkle(engel, 1), A);
  }
  return [g];
}
const sirala = l => [...l].sort((a, b) => (a.montaj || '9999').localeCompare(b.montaj || '9999') || (a.onay || '9999').localeCompare(b.onay || '9999'));

// aday: süresi bilinen, günü sorulan iş. Dönen: { sira (şimdiki işler), son: işlerin arkasına konursa, once: hepsinin önüne alınırsa }
export function teslimHesabi(isler, aday, { bugun, A, ekip = 1, dolu = new Map() }) {
  const o = { bugun, A, ekip, dolu }, kuyruk = sirala(isler), simdi = siraPlani(kuyruk, o); if (!aday) return { simdi, son: null, once: null };
  const bas = gunEkle(bugun, A.onay), a = { ...aday, levha: gunEkle(bas, A.malzeme), kapak: aday.disKapak ? gunEkle(bas, A.kapak) : '', montaj: '' };
  const soyle = (P, i) => { // paylı gün: bugünden montaja kadarki iş gününün yüzdesi eklenir
    let n = 0; for (let g = isGunu(gunEkle(bugun, 1), A); g < i.gun; g = isGunu(gunEkle(g, 1), A)) n++;
    const kendi = new Set(i.gunler), D = new Map([...P.dolu].map(([d, v]) => [d, v - (kendi.has(d) ? 1 : 0)]));
    return montajYeri(isGunuEkle(i.gun, Math.ceil((n + 1) * A.pay / 100), A), i.montajGun, { A, ekip, dolu: D });
  };
  const kos = l => { const P = siraPlani(l, o), i = P.isler.find(x => x.id === a.id); return { is: i, soyle: i.sigmadi ? null : soyle(P, i), isler: P.isler }; };
  const son = kos([...kuyruk, a]), once = kos([a, ...kuyruk]), eski = new Map(simdi.isler.map(i => [i.id, i]));
  once.geciken = once.isler.filter(i => i.id !== a.id && (i.gec > (eski.get(i.id).gec || 0) || (!i.montaj && i.gun > eski.get(i.id).gun)));
  return { simdi, son, once };
}

export const uzunGun = g => new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const kisaGun = g => new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
export const teslimMesaji = (aday, gun, A, bugun, firma = {}) => [`Merhaba${aday.musteri ? ' ' + aday.musteri : ''},`, '', `${aday.is} için planladığımız montaj günü: ${uzunGun(gun)}.`, `Bu gün, sipariş en geç ${uzunGun(gunEkle(bugun, A.onay))} günü kesinleşirse geçerlidir.`, ...(firma.ad ? ['', firma.ad] : [])].join('\n');

// secenek: [[id, ad]]; R: teslimHesabi sonucu; aday: { id, ad, musteri, is, saat, montajGun, yazilabilir }
export function teslimSayfa({ A, bugun, secenek, secili, aday, R, ekip, bilinmeyen = [], tel = '', acik = false }, firma = {}) {
  const n = (k, ad, birim, ek = '') => `<label class="alan"><span>${ad}</span><input type="number" min="0" data-tg="${k}" value="${A[k]}"${ek}><small>${birim}</small></label>`, saat = v => v.toLocaleString('tr-TR', { maximumFractionDigits: 1 });
  const son = R.son?.soyle?.[0], once = R.once?.soyle?.[0], sonGun = enGec(bugun, son, ...R.simdi.isler.map(i => i.gun));
  const giris = `<section class="sayfa maliyet yazdirma siparisGiris"><header><h1>Hangi iş soruluyor<small>Teslim günü bu işe göre hesaplanır.</small></h1></header>
    <div class="kagitAyar"><label class="alan genis"><span>İş</span><select data-tg-is="1">${secenek.map(([id, ad]) => `<option value="${kac(id)}"${id === secili ? ' selected' : ''}>${kac(ad)}</option>`).join('')}</select></label></div>
    <details class="gaElle tgAyar"${acik ? ' open' : ''}><summary>Atölye ayarları ve kapalı günler</summary>
    <div class="kagitAyar">${n('kisi', 'Atölyede çalışan', 'kişi', ' max="60"')}${n('malzeme', 'Levha ve hırdavat kaç günde gelir', 'gün')}${n('kapak', 'Hazır kapak kaç günde gelir', 'gün')}${n('onay', 'Müşterinin karar süresi', 'gün')}${n('pay', 'Aksilik payı', '%', ' max="100"')}</div>
    <div class="kagitAyar"><label class="alan"><input type="checkbox" data-tg="cumartesi"${A.cumartesi ? ' checked' : ''}><span>Cumartesi çalışılıyor</span></label><label class="alan"><input type="checkbox" data-tg="tatil"${A.tatil ? ' checked' : ''}><span>Resmî tatil ve bayramlarda kapalı</span></label></div>
    <div class="kagitAyar tgKapali"><label class="alan"><span>Kapalı gün: başlangıç</span><input type="date" id="tgBas"></label><label class="alan"><span>Bitiş</span><input type="date" id="tgSon"></label><label class="alan"><span>Neden</span><input type="text" id="tgAd" maxlength="40" placeholder="izin, bakım…"></label><button type="button" data-tg-ekle="1">Ekle</button></div>
    ${A.kapali.length ? `<ul class="tgListe">${A.kapali.map((k, i) => `<li>${kisaGun(k.bas)}${k.son !== k.bas ? ' – ' + kisaGun(k.son) : ''} ${k.bas.slice(0, 4)}${k.ad ? ' · ' + kac(k.ad) : ''} <button type="button" class="baglanti" data-tg-sil="${i}">Sil</button></li>`).join('')}</ul>` : ''}
    <p class="aciklama">İşlerin süresi parça ve dolap sayısından tahmin edilir; tahmini kendi hızınıza göre İş takvimi › Ekipler bölümünden ayarlarsınız.</p></details></section>`;
  const mesaj = aday && son ? teslimMesaji(aday, son, A, bugun, firma) : '';
  const cevap = !aday ? '<div class="pgSonuc uyari">Bu işte dolap yok. Önce çizimi yapın ya da Müşteri › Hızlı fiyat’ta ölçüyü yazıp buradan “Hızlı fiyattaki iş”i seçin.</div>'
    : !son ? '<div class="pgSonuc kotu">Eldeki işler iki yılda bitmiyor. Çalışan sayısını ve kapalı günleri kontrol edin.</div>'
    : `<div class="tgCevap"><div class="tgBuyuk"><small>Müşteriye söyleyin</small><b>${uzunGun(son)}</b><span>${R.son.soyle.length > 1 ? `montaj ${R.son.soyle.length} gün sürer, ${kisaGun(R.son.soyle.at(-1))} günü biter` : 'montaj bir günde biter'}</span></div>
      <dl class="fmListe"><div><dt>Her şey yolunda giderse</dt><dd>${uzunGun(R.son.is.gun)}</dd></div><div><dt>Atölyede</dt><dd>yaklaşık ${saat(aday.saat)} saat: ${R.son.is.basla === R.son.is.bit ? kisaGun(R.son.is.bit) : `${kisaGun(R.son.is.basla)} – ${kisaGun(R.son.is.bit)}`}</dd></div>${R.son.is.kapak ? `<div><dt>Hazır kapak</dt><dd>${kisaGun(R.son.is.kapak)} günü gelir</dd></div>` : ''}
      ${R.simdi.isler.length ? `<div><dt>Öne alırsanız</dt><dd>${once < son ? `${uzunGun(once)}. ${R.once.geciken.length ? `Bu durumda gecikir: ${R.once.geciken.map(i => kac(i.ad)).join(', ')}.` : 'Başka iş gecikmez.'}` : 'Gün değişmez.'}</dd></div>` : ''}</dl></div>
      <div class="pgDugme yazdirma">${aday.yazilabilir ? `<button type="button" class="ana birincil" data-tg-yaz="${son}">Montaj gününü işe yaz</button>` : ''}<a class="dugme" href="https://wa.me/${tel}?text=${encodeURIComponent(mesaj)}" target="_blank" rel="noopener">WhatsApp ile gönder</a><button type="button" data-tg-kopya="1">Mesajı kopyala</button></div>`;
  const bas = isGunu(gunEkle(bugun, 1), A), uclar = R.son ? R.son.isler : R.simdi.isler, bitis = enGec(bas, ...uclar.map(i => i.gun)), T = Math.max(7, (Date.parse(bitis) - Date.parse(bas)) / 864e5 + 1), yer = g => Math.max(0, Math.min(100, (Date.parse(g) - Date.parse(bas)) / 864e5 / T * 100)).toFixed(1);
  const cubuk = i => `<span class="tgCubuk" aria-hidden="true">${i.basla ? `<i style="left:${yer(i.basla)}%;width:${Math.max(1.5, yer(gunEkle(i.bit || i.basla, 1)) - yer(i.basla)).toFixed(1)}%"></i>` : ''}<i class="tgM${i.gec ? ' gec' : ''}" style="left:${yer(i.gun)}%"></i></span>`;
  const satir = i => `<tr${aday && i.id === aday.id ? ' class="tgBu"' : ''}><td><b>${kac(i.ad)}</b>${i.gec ? `<small>Yetişmiyor: ${kisaGun(i.hazir)} gününden önce hazır olmaz.</small>` : i.montaj && i.montaj < bugun ? '<small>Montaj günü geçmiş; işin durumunu güncelleyin.</small>' : ''}</td><td>${i.saat > 0 ? saat(i.saat) + ' saat' : 'bitti'}</td><td>${i.bit ? kisaGun(i.bit) : '—'}</td><td>${kisaGun(i.gun)}${i.montaj ? '' : ' <small>(tahmin)</small>'}</td><td class="tgSut">${cubuk(i)}</td></tr>`;
  const gec = R.simdi.isler.filter(i => i.gec);
  return giris + `<section class="sayfa maliyet tgSayfa"><header><h1>Teslim günü<small>${aday ? kac(aday.ad) : ''}</small></h1><span>${kac(firma.ad || '')}<br>${uzunGun(bugun)}</span></header>${cevap}
    ${gec.length ? `<div class="pgSonuc kotu">${gec.length} işin yazılı montaj günü bu hızla yetişmiyor: ${gec.map(i => kac(i.ad)).join(', ')}. Günü değiştirin ya da fazla mesai planlayın.</div>` : ''}
    ${uclar.length ? `<h2 class="araBaslik">Atölyenin sırası</h2><table class="maliyetTablo tgTablo"><thead><tr><th>İş</th><th>Kalan</th><th>Atölyeden çıkar</th><th>Montaj</th><th class="tgSut">${kisaGun(bas)} – ${kisaGun(bitis)}</th></tr></thead><tbody>${uclar.map(satir).join('')}</tbody></table>` : ''}
    ${bilinmeyen.length ? `<p class="onUyari">Çiziminde dolap olmayan ${bilinmeyen.length} iş hesaba girmedi: ${bilinmeyen.map(kac).join(', ')}.</p>` : ''}
    ${A.tatil && sonGun > BAYRAM_SON ? `<p class="onUyari">Plan ${sonGun.slice(0, 4)} yılına uzanıyor. O yılın bayram günleri programda yok; kapalı gün olarak ekleyin.</p>` : ''}
    <p class="aciklama">Onaylanmış ve üretimdeki işler, yazılı montaj gününe göre sıraya konur; ${A.kisi} kişi günde ${GUNLUK_SAAT} saat çalışır, ${ekip} montaj ekibi vardır. Üretim takibinde işaretlenen parçalar kalan süreden düşer. Müşteriye söylenen günde %${A.pay} aksilik payı vardır. Süreler tahmindir.</p></section>`;
}
