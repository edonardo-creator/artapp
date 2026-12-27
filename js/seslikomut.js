// Sesle komut: Türkçe cümleyi çizim işine çevirir ("arka duvara altmışlık çekmeceli koy"). Yalnızca metinle çalışır; dinlemeyi tarayıcı yapar.
// Dönen: { is, …, yazi } ya da null. is: ekle | olcu | kaydir | sil | cogalt | cevir | geri | ileri | sec | bakis | kapak | gorunum | ac

export const sade = s => String(s ?? '').toLocaleLowerCase('tr').replace(/[çğıöşüâî]/g, c => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', â: 'a', î: 'i' }[c])).replace(/[’'`´]/g, ' ').replace(/[.,;:!?]+(\s|$)/g, ' ').replace(/\s+/g, ' ').trim();

const SAYI = { sifir: 0, bir: 1, iki: 2, uc: 3, dort: 4, bes: 5, alti: 6, yedi: 7, sekiz: 8, dokuz: 9, on: 10, yirmi: 20, otuz: 30, kirk: 40, elli: 50, altmis: 60, yetmis: 70, seksen: 80, doksan: 90, yuz: 100, bin: 1000 };
const EK = /^(lik|luk|lig|lug|li|lu)$/;
// Yazıyla söylenen sayıları rakama çevirir: "yuz yirmi" → 120, "altmislik" → "60 lik"
export function sayilar(metin) {
  const cik = []; let t = null, ara = 0;
  const bitir = () => { if (t !== null) cik.push(String(t + ara)); t = null; ara = 0; };
  const l = sade(metin).split(' ');
  l.forEach((k, i) => {
    let g = k, ek = ''; const m = /^(.+?)(lik|luk|lig|lug)(i|u|a|e)?$/.exec(k);
    if (m && Object.hasOwn(SAYI, m[1])) { g = m[1]; ek = 'lik'; }
    const n = Object.hasOwn(SAYI, g) ? SAYI[g] : null, sonra = l[i + 1] || '', once = l[i - 1] || '';
    // "ön/on", "üç/uç", "bir": sayı sayılması için yanında sayı, ölçü ya da ek olmalı
    const olcuVar = /^(santim|cm|mm|mili|metre|lik|luk|numara|cekmece|kapak|kapa|raf)/.test(sonra) || (Object.hasOwn(SAYI, sonra) && !/^(on|bir)$/.test(g)) || (g === 'on' && /^(bir|iki|uc|dort|bes|alti|yedi|sekiz|dokuz)$/.test(sonra)) || t !== null || ek || (/^(yap|olsun)/.test(sonra) && !/^on$/.test(g)) || (g === 'yuz' && Object.hasOwn(SAYI, sonra));
    if (n === null || (/^(on|uc|bir|alti)$/.test(g) && !olcuVar) || (g === 'alti' && /^(dolab|dolap)/.test(once))) { bitir(); cik.push(k); return; }
    if (t === null) t = 0;
    if (n === 100) ara = (ara || 1) * 100; else if (n === 1000) { t += (ara || 1) * 1000; ara = 0; } else ara += n;
    if (ek) { bitir(); cik.push('lik'); }
  });
  bitir();
  return cik.join(' ').replace(/(\d)(lik|luk|cm|mm|santim|metre)/g, '$1 $2');
}
// Metindeki uzunluklar, mm. Birimsiz sayı 300'e kadar santimetre, üstü milimetre sayılır
function uzunluklar(m) {
  const l = [], al = /(\d+(?:[.,]\d+)?)\s*(metre(?!kare)|m(?=\s|$)|santimetre\w*|santim\w*|cm|milimetre\w*|milim\w*|mm|lik|luk|lig|lug)?(?:\s+(\d{1,2})(?=\s|$)(?!\s*(?:santim|cm|mm|mili|lik|luk|numara|cekmece|kapak|raf)))?/g;
  for (const e of m.matchAll(al)) {
    const n = Number(e[1].replace(',', '.')), b = e[2] || ''; const son = m.slice(e.index + e[0].length).trim();
    if (!b && /^(numara|nolu|no\b|cekmece|kapak|kapa|raf|adet|tane)/.test(son)) continue;
    let mm = /^m(etre)?$/.test(b) ? n * 1000 + (e[3] ? Number(e[3]) * 10 : 0) : /^(mm|mili)/.test(b) ? n : /^(cm|santim)/.test(b) ? n * 10 : n <= 300 ? n * 10 : n;
    l.push({ mm: Math.round(mm), birimli: !!b });
  }
  return l;
}

const DUVAR = [[/\barka\w*( duvar\w*)?/, 'arka'], [/\bsol duvar\w*/, 'sol'], [/\bsag duvar\w*/, 'sag'], [/\bon duvar\w*/, 'on'], [/\b(ada|adaya|adada|ortaya)\b/, 'ada'], [/\bsola\b/, 'sol'], [/\bsaga\b/, 'sag']];
// Sıra önemlidir: özel olan önce
const MODUL = [
  [/ada davlumbaz/, 'davlumbaz_ada'], [/davlumbaz|aspirator/, 'davlumbaz'],
  [/kum kab|kedi tuvalet/, 'pet_kum'], [/mama/, 'pet_mama'], [/kopek yata|kopek kulube|kedi yata/, 'pet_yatak'], [/kedi (yolu|merdiven|basamak)/, 'pet_yol'], [/gizli mutfak/, 'boy_cepmutfak'], [/kahve kose/, 'boy_cepkahve'], [/calisma dolab|gizli masa/, 'gen_cepcalis'], [/taki ada|giyinme ada/, 'gar_ada'], [/\bpuf/, 'gar_puf'], [/kose (oturma|bank|sedir|koltuk)|mutfak banki/, 'sal_lkose'], [/(l|el) kose.*ust|ust.*(l|el) kose/, 'ust_lkose'], [/kor kose.*ust|ust.*(kor )?kose/, 'ust_kose'], [/boy.*kose|kose.*boy/, 'boy_lkose'], [/kose gardirop/, 'gar_lkose'], [/kose.*masa/, 'gen_lkose'], [/kor kose/, 'alt_kose'], [/kose/, 'alt_lkose'],
  [/gizli (kapi|gecis|kitaplik)|kitaplik kapi/, 'sal_gizli'], [/karavan.*ust/, 'kar_ust'], [/karavan.*(gardiro|gardro|boy)/, 'kar_boy'], [/karavan.*yata/, 'kar_yatak'], [/karavan/, 'kar_mutfak'],
  [/bar (banko|tezgah|masa)/, 'bar_banko'], [/kadeh/, 'bar_kadeh'], [/(sarap|sise) raf|\bkav\b/, 'bar_sise'], [/icki/, 'bar_dolap'], [/\bbar (alt|dola)/, 'bar_alt'], [/(kuafor|berber).*(malzeme|dola)/, 'kua_malzeme'], [/kuafor|berber/, 'kua_tezgah'], [/muayene/, 'kli_muayene'], [/\bilac|\becza/, 'kli_ilac'],
  [/(buzdolab\w*|buzdolap\w*|buz dolab\w*) ustu/, 'ust_buzustu'], [/ankastre buz/, 'boy_ankastre'], [/buz ?dola/, 'buzdolabi'],
  [/firin.*mikro|mikro.*firin/, 'boy_firin'], [/boy.*firin|firin (dolab|kule)/, 'boy_firtek'], [/solo firin/, 'alt_solo'], [/firin/, 'alt_firin'], [/mikro/, 'ust_mikro'],
  [/bulasik/, 'alt_bulasik'], [/camasir.*kurutma|kurutma.*camasir|camasir kule/, 'boy_camasir'], [/camasir/, 'alt_camasir'], [/sarap/, 'alt_sarap'], [/siselik/, 'alt_sise'],
  [/mangal|barbeku/, 'alt_mangal'], [/evye|lavabolu alt/, 'alt_evye'], [/\bocak/, 'alt_ocak'],
  [/yatak bas|baslik panel|yatak panel/, 'gen_baslik'], [/duvar yata|katlan\w* yata|gizli yata|dolap yata/, 'gen_duvaryatak'], [/yarim boy lambri|lambri.*yarim|cerceveli lambri/, 'sal_lambriyarim'], [/lambri|duvar kaplama/, 'sal_lambri'], [/petek|kalorifer|radyator/, 'sal_petek'], [/sedir|divan/, 'sal_sedir'], [/cekmeceli bank(?!o)/, 'sal_bankcek'], [/oturma bank|\bbank(i|lar)?\b|sandikli otur/, 'sal_bank'], [/balkon.*alt|alcak balkon/, 'sal_balkonalt'], [/balkon dola/, 'sal_balkon'], [/temizlik dola|supurge/, 'sal_temizlik'], [/yemek masa/, 'sal_masa'], [/(raylı|rayli|kutuphane|kitaplik).*merdiven|merdivenli kitaplik/, 'sal_kitapmer'], [/kutuphane/, 'sal_kitap'],
  [/utu (dolab|masa)/, 'cam_utu'], [/camasir sepet|kirli sepet/, 'cam_sepet'], [/makine dolab|katlan\w* tezgah/, 'cam_makine'],
  [/besik|bebek yatag/, 'gen_besik'], [/yer yatag|montessori/, 'gen_yeryatak'], [/alt degistirme/, 'gen_altdeg'], [/oyuncak/, 'gen_oyuncak'],
  [/yuksek yatak|asma yatak|alti masali/, 'gen_yuksek'], [/\branza/, 'gen_ranza'], [/cift kisilik/, 'gen_cift'], [/\bbaza(yi|nin)?\b|tek kisilik/, 'gen_yatak'], [/resepsiyon|karsilama/, 'duk_resepsiyon'], [/banko/, 'duk_banko'], [/gondol|orta reyon/, 'duk_gondol'], [/giyim|askili reyon/, 'duk_giyim'], [/reyon/, 'duk_raf'], [/teshir/, 'duk_teshir'], [/yonetici/, 'duk_yonetici'], [/toplanti/, 'duk_toplanti'], [/ofis masa|buro masa/, 'duk_masa'], [/dosya dola|klasor dola/, 'duk_dosya'],
  [/portmanto/, 'ves_port'], [/vestiyer/, 'boy_vestiyer'], [/ayakkabi/, 'ves_ayakkabi'], [/surgulu gardirop|gardirop.*surgu/, 'gar_surgu'], [/ayna\w* gardirop|gardirop.*ayna/, 'gar_ayna'], [/gardirop.*(rafli)|rafli gardirop/, 'gar_raf'], [/gardirop.*cekmece|cekmece\w* gardirop/, 'gar_cekmece'], [/gardirop|gardrop/, 'gar_aski'],
  [/kitaplik/, 'tv_kitap'], [/vitrin/, 'tv_vitrin'], [/(tv|televizyon) unite/, 'alt_tv'], [/(tv|televizyon) panel/, 'tv_panel'], [/televizyon|\btv\b/, 'tv'], [/sifonyer/, 'gen_sifonyer'], [/komodin/, 'gen_komodin'], [/calisma masa/, 'gen_masa'], [/makyaj/, 'gen_makyaj'],
  [/cift lavabo/, 'ban_cift'], [/banyo.*boy/, 'ban_boy'], [/banyo.*ust/, 'ban_ust'], [/banyo|lavabo dola/, 'alt_banyo'], [/aynali dolap/, 'ust_ayna'],
  [/cekmeli kiler|dar kiler/, 'boy_cekkiler'], [/kahve/, 'boy_kahve'], [/kiler|boy dola/, 'boy_kiler'],
  [/kavisli.*ust|ust.*kavisli/, 'ust_kavis'], [/kavisli/, 'alt_kavis'], [/tepe dola/, 'ust_tepe'], [/tezgah ustu.*cam/, 'ust_tz_cam'], [/tezgah ustu/, 'ust_tz_kapak'], [/acik raf/, 'ust_acik'], [/caml\w+/, 'ust_cam'],
  [/pencere/, 'pencere'], [/\bkapi(yi)?\b/, 'kapi'], [/kolon/, 'kolon'], [/kiris/, 'kiris'], [/\bnis\b/, 'nis'], [/priz/, 'priz'], [/dogalgaz/, 'dogalgaz'], [/su giris/, 'su_giris'], [/gider/, 'gider'],
  [/yemek masa|\bmasa/, 'masa'], [/tabure/, 'tabure'], [/sandalye/, 'sandalye'], [/sarkit/, 'sarkit'], [/spot/, 'spot'],
  [/dolgu/, 'dolgu'], [/yan panel/, 'panel_yan'], [/cekmece/, 'alt_cekmece'], [/ust dola|ust kapak|ustten? dola/, 'ust_kapak'], [/alt dola|kapakli|\bdola[bp]/, 'alt_kapak'],
];
export function modulBul(m) { return MODUL.find(([r]) => r.test(m))?.[1] || ''; }

const EKLE = /\b(koy\w*|ekle\w*|yerlestir\w*|cak|tak|getir|istiyorum|olsun)\b/;
const BAKIS = [[/plan (gorunus\w*|goster)|ustten|yukaridan|kusbakisi|^plana? (gec|bak)/, 'ust', 'Üstten bakış'], [/iceriden|icerden|ic gorunus|icinden/, 'ic', 'İçeriden bakış'], [/karsidan|onden|on gorunus/, 'on', 'Önden bakış'], [/yandan|yan gorunus/, 'sol', 'Yandan bakış'], [/uc boyut|3 boyut|genel (bakis|gorunus)|3 ?b\b/, '3b', 'Genel bakış']];
const mmYazi = v => `${String(v / 10).replace('.', ',')} cm`;
export const KISALTMA = { alt_kapak: 'alt dolap' };

// adlar: { modul: tip → ad, duvar: kod → ad }; komutlar: [{ ad, ek }] açılabilecek ekranlar (sıra numarası döner)
export function komutCoz(metin, { modul = {}, duvar = {}, komutlar = [] } = {}) {
  let m = sayilar(metin).replace(/^(lutfen|artapp|hadi|simdi|bir de|bana|sen)\s+/, '').replace(/\s+(lutfen|bakalim)$/, ''); if (!m) return null;
  if (/^(geri al|onu geri al|vazgec|iptal|yanlis( oldu)?)$|son (yaptigimi|islemi) geri al/.test(m)) return { is: 'geri', yazi: 'Geri alındı' };
  if (/^(yinele|ileri al|tekrar yap)$/.test(m)) return { is: 'ileri', yazi: 'Yinelendi' };
  const u = uzunluklar(m), no = /(\d+)\s*(?:numara|nolu|no\b)|(?:numara|no)\s*(\d+)/.exec(m), hedefNo = no ? Number(no[1] || no[2]) : 0;
  // dolap numarası söylendiyse önce o seçilir: "3 numarayı 80 santim yap"
  const ile = o => hedefNo ? { ...o, no: hedefNo, yazi: `No ${hedefNo}: ${o.yazi}` } : o;
  if (/\bkapak\w*/.test(m) && /\b(ac|acik|goster)\b/.test(m) && !EKLE.test(m) && !/model|siparis/.test(m)) return { is: 'kapak', acik: true, yazi: 'Kapaklar açıldı' };
  if (/\bkapak\w*/.test(m) && /\b(kapat|ort)\b/.test(m)) return { is: 'kapak', acik: false, yazi: 'Kapaklar kapandı' };
  if (/\b(aksam|gece)\b/.test(m) && !EKLE.test(m)) return { is: 'gorunum', id: 'aksam', acik: !/kapat|kaldir/.test(m), yazi: /kapat|kaldir/.test(m) ? 'Gündüz görünümü' : 'Akşam görünümü' };
  if (/\bgunduz\b/.test(m)) return { is: 'gorunum', id: 'aksam', acik: false, yazi: 'Gündüz görünümü' };
  if (/^olculeri? (goster|ac|gizle|kapat|kaldir)/.test(m)) { const a = /goster|ac/.test(m); return { is: 'gorunum', id: 'olculer', acik: a, yazi: a ? 'Ölçüler açıldı' : 'Ölçüler gizlendi' }; }
  if (/\b(sil|kaldir|cikar)\b/.test(m)) {
    if (/hepsini|tumunu|butun|her sey/.test(m)) return { is: 'yok', yazi: 'Hepsini silme sesle yapılmaz; ekrandan seçip silin.' };
    const t = hedefNo ? '' : modulBul(m); return ile({ is: 'sil', tip: t, yazi: t ? `${modul[t] || 'Dolap'} silindi` : 'Silindi' });
  }
  if (/\b(cogalt|kopyala|aynisindan|bir tane daha)/.test(m)) return ile({ is: 'cogalt', yazi: 'Çoğaltıldı' });
  // "masayı sağa çevir", "ranzayı ters çevir": olduğu yerde dönme (menteşe, kapak ve damar yönü bu işe girmez)
  if (/\b(cevir|dondur)\b/.test(m) && !/mentese|kapa[kg]|kulp|damar|desen|gorus|kamera/.test(m)) {
    const t = hedefNo ? '' : modulBul(m), a = /\bters\b|\barkasini\b/.test(m) ? 2 : /\bsola\b/.test(m) ? 1 : -1;
    return ile({ is: 'cevir', tip: t, adim: a, yazi: a === 2 ? 'Ters çevrildi' : a > 0 ? 'Sola çevrildi' : 'Sağa çevrildi' });
  }
  const yon = /\b(sola|saga)\b/.exec(m);
  if (yon && /\b(kaydir|cek|it|tasi|gotur|al)\b/.test(m) && !/duvar/.test(m)) { const v = u[0]?.mm || 100; return ile({ is: 'kaydir', yon: yon[1] === 'sola' ? -1 : 1, mm: v, yazi: `${mmYazi(v)} ${yon[1] === 'sola' ? 'sola' : 'sağa'} kaydırıldı` }); }
  const alan = /yuksek|boyu(nu)?\b/.test(m) ? ['h', 'Yükseklik'] : /derin/.test(m) ? ['d', 'Derinlik'] : /genis|\ben(i|ini)\b/.test(m) ? ['w', 'Genişlik'] : null;
  if (u.length && /\b(yap|olsun|degistir|cikar|indir|ayarla)\b/.test(m) && (alan || !modulBul(m) || hedefNo)) { const [a, ad] = alan || ['w', 'Genişlik']; return ile({ is: 'olcu', alan: a, mm: u.at(-1).mm, yazi: `${ad} ${mmYazi(u.at(-1).mm)} yapıldı` }); }
  if (/\bsec\b|\bsecer\b|\bgoster\b/.test(m) && (hedefNo || /\bsec/.test(m))) { const t = hedefNo ? '' : modulBul(m); if (hedefNo || t) return { is: 'sec', no: hedefNo, tip: t, yazi: hedefNo ? `No ${hedefNo} seçildi` : `${modul[t] || 'Dolap'} seçildi` }; }
  const b = BAKIS.find(([r]) => r.test(m)); if (b && !EKLE.test(m)) return { is: 'bakis', bakis: b[1], yazi: b[2] };
  const tip = modulBul(m);
  if (tip && (EKLE.test(m) || ((u.length || DUVAR.some(([r]) => r.test(m))) && !/\bac\b/.test(m)))) {
    const d = DUVAR.find(([r]) => r.test(m))?.[1] || '', c = /(\d+)\s*(?:cekmece)/.exec(m), k = /(\d+)\s*(?:kapak|kapa)/.exec(m) || (/cift kapak/.test(m) ? [0, 2] : /tek kapak/.test(m) ? [0, 1] : null), w = u.find(x => x.birimli)?.mm || u[0]?.mm || 0;
    if (/\b(\d+)\s*(adet|tane)\b/.test(m) && Number(/\b(\d+)\s*(adet|tane)\b/.exec(m)[1]) > 1) return { is: 'yok', yazi: 'Dolapları birer birer söyleyin; “çoğalt” diyerek aynısını ekleyebilirsiniz.' };
    return { is: 'ekle', tip, duvar: d, w, ...(c ? { cekmece: Number(c[1]) } : {}), ...(k ? { kapak: Number(k[1]) } : {}), yazi: `${d ? duvar[d] + ': ' : ''}${w ? mmYazi(w) + ' ' : ''}${modul[tip] || tip} eklendi` };
  }
  // Ekran açma: söylenen sözcüklerin hepsi komutun adında ya da açıklamasında geçmeli
  const s = m.split(' ').map(x => x.replace(/^(kesim|teklif|plan|liste|dosya|siparis|takvim|sayfa|tablo)(sini|ini|ni|yi|si|i|u)?$/, '$1')).filter(x => !/^(ac|goster|git|gec|sayfa\w*|ekran\w*|bana|bir|su|bu|ver|cikar|hazirla|yap)$/.test(x));
  if (!s.length) return null;
  let en = null;
  komutlar.forEach((k, i) => { const ad = sade(k.ad), t = ad + ' ' + sade(k.ek || ''); if (!s.every(x => t.includes(x))) return; const p = s.filter(x => ad.includes(x)).length * 10 - ad.split(' ').length; if (!en || p > en.p) en = { p, i, ad: k.ad }; });
  return en ? { is: 'ac', sira: en.i, yazi: `${en.ad} açıldı` } : null;
}
