// Kapak atölyesi sayfaları: kendi kapak modelini çizme ve ölçü listesinden kapak üretimi (hesaplar ozelkapak.js ve kapaklistesi.js içindedir).
import { UST_BICIM, DOLGU, HAZIR_KAPAK, ozelTamamla, ozelSvg, kapakDeseni, kapakUyarilari } from './ozelkapak.js';
import { kapakListesi, kapakParcasi, KULP_ARA } from './kapaklistesi.js';
import { KAPAK_MODELLERI, kapakStili } from './kapaklar.js';
import { levhaProgrami } from './makinekodu.js';
import { programDenetle } from './programoku.js';
import { islemeKurali } from './isleme.js';
import { kesimListesi } from './kesim.js';
import { odaGorunumleri } from './odalar.js';
import { sureYaz } from './programsayfa.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const yz = n => String(Math.round(n * 10) / 10).replace('.', ',');
const sec = (ozn, l, d) => `<select ${ozn}>${l.map(([k, a]) => `<option value="${kac(k)}"${String(k) === String(d) ? ' selected' : ''}>${kac(a)}</option>`).join('')}</select>`;

// Örnek ölçüdeki kapağın programı (tek kapaklık levhada): takım yolu benzetimi ve denetim için
export function ornekProgram(M, olcu, p) {
  const R = { ...islemeKurali(p), cncMentese: 0 }, P = kapakParcasi({ ...olcu, men: 'sol', kulp: 128, kulpYer: 'ust' }, M.kod, R, M.kalinlik || 18), c = [{ x: 20, y: 20, w: P.boy, h: P.en, P, no: 1 }];
  const g = levhaProgrami({ lx: Math.ceil(P.boy + 40), ly: Math.ceil(P.en + 40), lz: P.kalinlik, parcalar: c }, { mentese: false });
  return { ...g, P, denetim: programDenetle(g.metin, c, g.atlanan) };
}

export function kapakAtolyeSayfa(p, M, { olcu, kitaplik = [], kayitli = false, degisti = false, program = null, secili = false } = {}) {
  const proje = p.ayar?.ozelKapaklar || [], kod = new Set(proje.map(m => m.kod)), renk = /^#[0-9a-f]{6}$/i.test(p.renk?.kapak) ? p.renk.kapak : '#d9d5cc';
  const kart = (m, oz, alt = '') => `<button type="button" class="kkKart${m.kod && m.kod === M.kod ? ' secili' : ''}" ${oz}>${ozelSvg(ozelTamamla(m), { w: 420, h: 600, renk })}<b>${kac(m.ad)}</b>${alt}</button>`;
  const say = (k, ad, birim, min, max, adim = 1) => `<label class="alan"><span>${ad}${birim ? ` (${birim})` : ''}</span><input type="number" data-ka="${k}" value="${M[k]}" min="${min}" max="${max}" step="${adim}"></label>`;
  const D = kapakDeseni(M, olcu.en, Math.max(olcu.boy, olcu.boy2 || 0), olcu.boy2 ? { u0: olcu.boy, u1: olcu.boy2 } : null), egim = olcu.boy2 && olcu.boy2 !== olcu.boy ? { u0: olcu.boy, u1: olcu.boy2 } : null, H = Math.max(olcu.boy, olcu.boy2 || 0), uy = kapakUyarilari(M, M.kalinlik || 18);
  const kul = new Map();
  if (kayitli) for (const g of odaGorunumleri(p)) for (const s of kesimListesi(g.proje).satirlar) if (s.malzeme === 'Kapak' && (s.liste ? kapakListesi(p).model === M.kod : s.moduller.some(n => n) && modeli(g.proje, s, M))) { const a = `${s.boy} × ${s.en}`; kul.set(a, (kul.get(a) || 0) + s.adet); }
  const adim = M.dolgu === 'cam' ? ['Delikler: kulp delikleri, menteşe vida işaretleri', `Cam yuvası: ${yz(M.yuva)} mm geniş, ${yz(M.yuvaDer)} mm derin`, `Cam boşluğu: ${D.hucre.length} göz, içinden boydan boya`, 'Dış kesim'] : ['Arka yüz: kulp delikleri, menteşe vida işaretleri ve dış kesim', `Ön yüz (kapak çevrilir): ${M.dolgu === 'cizgi' ? 'V bıçağıyla çizgi' : M.dolgu === 'kabarik' ? 'profil bıçağıyla göbek' : 'göbek oyması'}, ${yz(M.der)} mm derin; çizimi DXF paketindedir`];
  return `<div class="sayfa pgSayfa kaSayfa"><header><h1>Kapak atölyesi</h1><span>${kac(M.ad)}${degisti ? ' · kaydedilmedi' : ''}</span></header>
  <h2>Başlangıç</h2><div class="kkIzgara kaKartlar ekranda">${proje.map(m => kart(m, `data-ka-ac="${m.kod}"`, '<small>bu projede</small>')).join('')}${kitaplik.filter(m => !kod.has(m.kod)).map(m => kart(m, `data-ka-kitap="${m.kod}"`, '<small>kayıtlı modelim</small>')).join('')}${HAZIR_KAPAK.map((m, i) => kart(m, `data-ka-hazir="${i}"`, '<small>hazır başlangıç</small>')).join('')}</div>
  <div class="kaIki"><div class="kaForm ekranda">
    <label class="alan genis"><span>Modelin adı</span><input type="text" data-ka="ad" value="${kac(M.ad)}" maxlength="60"></label>
    <label class="alan"><span>İçi</span>${sec('data-ka="dolgu"', Object.entries(DOLGU), M.dolgu)}</label><label class="alan"><span>Üst biçimi</span>${sec('data-ka="ust"', Object.entries(UST_BICIM), M.ust)}</label>
    ${say('cer', 'Çerçeve eni', 'mm', 35, 160)}${M.ust === 'duz' ? '' : say('ah', 'Kemer yüksekliği', 'mm', 15, 250)}${say('dikey', 'Dikey kayıt', 'adet', 0, 5)}${say('yatay', 'Yatay kayıt', 'adet', 0, 8)}${M.dikey || M.yatay ? say('kayit', 'Kayıt eni', 'mm', 12, 80) : ''}
    ${M.dolgu === 'cam' ? say('yuva', 'Cam yuvası eni', 'mm', 5, 25, 0.5) + say('yuvaDer', 'Cam yuvası derinliği', 'mm', 4, 16, 0.5) + say('camK', 'Cam kalınlığı', 'mm', 3, 8) : say('der', 'Oyma derinliği', 'mm', 1, 12, 0.5)}
    ${say('kalinlik', 'Kapak kalınlığı (0: atölye ölçüsü)', 'mm', 0, 30)}
    <h3>Örnek kapak</h3><label class="alan"><span>Boy (mm)</span><input type="number" data-ka-olcu="boy" value="${olcu.boy}" min="150" max="2700"></label><label class="alan"><span>En (mm)</span><input type="number" data-ka-olcu="en" value="${olcu.en}" min="150" max="1200"></label><label class="alan"><span>Sağ boy, eğikse (mm)</span><input type="number" data-ka-olcu="boy2" value="${olcu.boy2 || ''}" min="0" max="2700"></label>
  </div><div class="kaOn"><figure>${ozelSvg(M, { w: olcu.en, h: H, renk, egim, olcu: true })}<figcaption>Önden</figcaption></figure><figure>${ozelSvg(M, { w: olcu.en, h: H, renk, egim, arka: true, olcu: true })}<figcaption>Arkadan${D.yuva ? ' (kesik çizgi: cam yuvası)' : ''}</figcaption></figure></div></div>
  ${D.hucre.length ? '' : '<p class="pgSonuc kotu">Bu ölçüde çerçevenin içine yer kalmıyor: kapak düz levha olarak kesilir.</p>'}${D.cam ? `<p class="aciklama">Bu kapağın camı ${yz(D.cam.w)} × ${yz(Math.max(D.cam.u0, D.cam.u1))} mm, tek parça${D.cam.u0 !== D.cam.u1 ? ` (üstü eğik: solda ${yz(D.cam.u0)}, sağda ${yz(D.cam.u1)} mm)` : ' ve dikdörtgen'}. Kemer ve kayıtlar camın önünde kalır.</p>` : ''}
  ${uy.length ? `<ul class="kaUyari">${uy.map(u => `<li>${kac(u)}</li>`).join('')}</ul>` : ''}
  <h2>Nerede kullanılsın?</h2><div class="pgDugme ekranda"><button type="button" class="birincil" data-ka-is="hepsi">Bütün kapaklar</button><button type="button" data-ka-is="alt">Alt dolaplar</button><button type="button" data-ka-is="ust">Üst dolaplar</button><button type="button" data-ka-is="boy">Boy dolaplar</button>${secili ? '<button type="button" data-ka-is="modul">Seçili dolap</button>' : ''}<button type="button" data-ka-is="liste">Ölçü listesinde</button><button type="button" data-ka-is="kaydet">Yalnız kaydet</button>${kayitli || kitaplik.some(m => m.kod === M.kod) ? '<button type="button" data-ka-is="sil">Modeli sil</button>' : ''}</div>
  <p class="aciklama ekranda">Her düğme modeli kaydeder. Model her kapağın ölçüsüne kendiliğinden uyar${M.dolgu === 'cam' ? '; camlı modelde çekmece önleri düz kalır' : ''}. Kayıtlı model öteki projelerde de burada durur.</p>
  ${kul.size ? `<h2>Bu projede</h2><p>${[...kul].map(([a, n]) => `${a} mm: <b>${n} adet</b>`).join(' · ')}</p>` : ''}
  <h2>Takım yolu</h2><ol class="pgAdim">${adim.map(a => `<li>${a}</li>`).join('')}</ol>
  ${program ? `<p class="pgSonuc ${program.denetim.hata.length + program.hata.length ? 'kotu' : 'iyi'}">${program.denetim.hata.length + program.hata.length ? [...program.hata, ...program.denetim.hata].slice(0, 4).map(kac).join('<br>') : `Örnek kapağın programı denetimden geçti; yaklaşık ${sureYaz(program.denetim.sure)}.`}</p><div class="pgSahne"><canvas data-pg-tuval aria-label="Örnek kapağın takım yolu"></canvas></div><div class="pgOynat ekranda"><button type="button" data-pg="oynat">Oynat</button><input type="range" min="0" max="1000" value="1000" data-pg-cubuk aria-label="İlerleyiş"><output data-pg-an></output><label class="onay"><input type="checkbox" data-pg-egik> Eğik bakış</label></div>` : ''}</div>`;
}
const modeli = (q, s, M) => { const l = [...(q.moduller || [])]; return l.some(m => m.kapakModel === M.kod) || [q.ayar?.kapakModel, q.ayar?.kapakModelUst, q.ayar?.kapakModelBoy].includes(M.kod); };

export function kapakListeSayfa(p, { metin = '', birim = 'oto', sira = 'boy-en', men = 'sol', okunmayan = [] } = {}) {
  const L = kapakListesi(p), R = islemeKurali(p), modeller = [['duz', 'Düz kapak'], ...(p.ayar?.ozelKapaklar || []).map(m => [m.kod, m.ad])], M = kapakStili(L.model).ozel, renk = /^#[0-9a-f]{6}$/i.test(L.renk) ? L.renk : '#d9d5cc', top = L.satir.reduce((t, s) => t + s.adet, 0), alan = L.satir.reduce((t, s) => t + Math.max(s.boy, s.boy2) * s.en * s.adet / 1e6, 0);
  const resim = s => { const sag = s.boy2 || s.boy, H = Math.max(s.boy, sag); return M ? ozelSvg(M, { w: s.en, h: H, renk, egim: s.boy2 ? { u0: s.boy, u1: sag } : null }) : `<svg viewBox="0 0 ${s.en} ${H}"><polygon points="0,${H} 0,${H - s.boy} ${s.en},${H - sag} ${s.en},${H}" fill="${renk}" stroke="#1c2733" stroke-width="${H / 60}"/></svg>`; };
  return `<div class="sayfa pgSayfa kaSayfa"><header><h1>Ölçüden kapak</h1><span>${kac(p.ad || '')}${top ? ` · ${top} kapak · ${alan.toFixed(2).replace('.', ',')} m²` : ''}</span></header>
  <p class="aciklama">Dolap çizmeden, yalnız kapak kesilecek işler için. Ölçüleri yazın ya da Excel’den, mesajdan yapıştırın; her satır bir kapaktır.</p>
  <div class="ekranda"><textarea class="kaMetin" data-kl="metin" rows="6" placeholder="716 x 596 x 2&#10;716 x 396 4 adet sağ&#10;1900-1300 x 600   (üstü eğik: sol boy - sağ boy)">${kac(metin)}</textarea>
  <div class="kagitAyar"><label class="alan"><span>Birim</span>${sec('data-kl="birim"', [['oto', 'Kendisi anlasın'], ['mm', 'mm'], ['cm', 'cm']], birim)}</label><label class="alan"><span>Sıra</span>${sec('data-kl="sira"', [['boy-en', 'Boy × en'], ['en-boy', 'En × boy']], sira)}</label><label class="alan"><span>Menteşe (yazmayanlarda)</span>${sec('data-kl="men"', [['sol', 'Sol'], ['sag', 'Sağ'], ['yok', 'Menteşesiz']], men)}</label></div>
  <div class="pgDugme"><button type="button" class="birincil" data-kl-is="ekle">Listeye ekle</button></div>${okunmayan.length ? `<p class="pgSonuc kotu"><b>${okunmayan.length} satır okunamadı:</b> ${okunmayan.slice(0, 6).map(kac).join(' · ')}</p>` : ''}
  <div class="kagitAyar"><label class="alan"><span>Model</span>${sec('data-kl-ayar="model"', modeller, L.model)}</label><label class="alan"><span>Renk</span><input type="color" data-kl-ayar="renk" value="${renk}"></label><label class="alan"><span>Kalınlık (mm)</span><input type="number" data-kl-ayar="kalinlik" value="${L.kalinlik}" min="8" max="40"></label><label class="alan"><span>Kulp deliği</span>${sec('data-kl-ayar="kulp"', KULP_ARA.map(k => [k, k ? k + ' mm' : 'Yok']), L.kulp)}</label>${L.kulp ? `<label class="alan"><span>Kulbun yeri</span>${sec('data-kl-ayar="kulpYer"', [['ust', 'Üstte (alt dolap)'], ['alt', 'Altta (üst dolap)']], L.kulpYer)}</label>` : ''}<button type="button" data-kl-is="model">Yeni model çiz</button></div></div>
  ${L.satir.length ? `<div class="tabloKap"><table class="pgTablo klTablo"><thead><tr><th>No</th><th></th><th>Ad</th><th>Boy</th><th>Sağ boy</th><th>En</th><th>Adet</th><th>Menteşe</th><th class="ekranda"></th></tr></thead><tbody>${L.satir.map((s, i) => `<tr><td>L${i + 1}</td><td class="klResim">${resim(s)}</td>${[['ad', 'text', s.ad], ['boy', 'number', s.boy], ['boy2', 'number', s.boy2 || ''], ['en', 'number', s.en], ['adet', 'number', s.adet]].map(([k, t, v]) => `<td><input type="${t}" data-kl-satir="${s.id}|${k}" value="${kac(v)}" aria-label="${k}"></td>`).join('')}<td>${sec(`data-kl-satir="${s.id}|men"`, [['sol', 'Sol'], ['sag', 'Sağ'], ['yok', 'Yok']], s.men)}</td><td class="ekranda"><button type="button" class="baglanti" data-kl-sil="${s.id}">Sil</button></td></tr>`).join('')}</tbody></table></div>
  <div class="pgDugme ekranda"><button type="button" class="birincil" data-kl-git="program">CNC programları</button><button type="button" data-kl-git="plan">Kesim planı</button><button type="button" data-kl-git="etiket">Etiketler</button><button type="button" data-kl-git="isleme">İşleme föyü</button>${M?.dolgu === 'cam' ? '<button type="button" data-kl-git="cam">Cam siparişi</button>' : ''}<button type="button" data-kl-is="bosalt">Listeyi boşalt</button></div>
  <p class="aciklama">Kapaklar bu projenin kesim listesine, planına, etiketlerine, maliyetine ve CNC programına eklenir. Teklifteki dolap fiyatına kendiliğinden girmez; oraya kalem olarak yazın. Menteşe yuvası makinede yalnız işleme kurallarında açıksa açılır; yeri işleme föyündedir.</p>` : ''}</div>`;
}
