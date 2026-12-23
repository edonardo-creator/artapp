// CNC programları sayfası: her levhanın programı, denetim sonucu, takım yolunun benzetimi ve kabul levhası.
// Benzetim çizimden değil, makineye gidecek dosyanın geri okunmuş halinden oynatılır.
import { camMalzemeAdi } from './camliste.js';
import { programDenetle, kontrolKodu } from './programoku.js';
import { matkapCaplari, takimlar } from './makinekodu.js';
import { onYuzDenetle } from './onyuz.js';
import { TAKIM_ADI } from './takim.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const yz = n => String(Math.round(n * 10) / 10).replace('.', ',');
export const sureYaz = s => s < 60 ? `${Math.round(s)} sn` : `${Math.floor(s / 60)} dk ${String(Math.round(s % 60)).padStart(2, '0')} sn`;

// Levha programları ve kapakların ön yüz programları aynı listededir (on: ön yüz); takımı yazılmamış ön yüz işleri ayrı döner
export function programDurumu(is) {
  return [...is.programlar.map(g => ({ ...g, denetim: programDenetle(g.metin, g.parcalar, g.atlanan, matkapCaplari()), kod: kontrolKodu(g.metin) })),
    ...(is.onYuz || []).filter(x => !x.eksik).map(x => ({ ...x, denetim: x.metin && !x.hata.length ? onYuzDenetle(x.metin, x.parcalar[0].P, takimlar) : { oku: { yollar: [], delikler: [], levha: {} }, hata: [], delik: 0, kontur: 0, sure: 0 }, kod: x.metin ? kontrolKodu(x.metin) : '' }))];
}

export function programSayfa(p, l, { sigmayan = 0, secilmeyen = new Set(), acik = 0, klasor = '', klasorVar = false, eksikOn = [], kesilen = {} } = {}) {
  const kotu = l.filter(g => g.denetim.hata.length || g.hata.length), sec = l.filter(g => !secilmeyen.has(g.ad) && !kotu.includes(g)), g = l[acik] || l[0], top = l.reduce((t, x) => t + x.denetim.sure * (x.on ? x.adet : 1), 0), lv = l.filter(x => !x.on), on = l.filter(x => x.on);
  if (!l.length) return '<h1>CNC programları</h1><p class="bos">Bu çizimde levhadan kesilecek parça yok.</p>';
  return `<div class="sayfa pgSayfa"><header><h1>CNC programları</h1><span>${kac(p.ad || 'Proje')} · ${lv.length} levha · ${lv.reduce((t, x) => t + x.parcalar.length, 0)} parça${on.length ? ` · ${on.length} ön yüz` : ''} · yaklaşık ${sureYaz(top)} kesim</span></header>
  <p class="pgSonuc ${kotu.length ? 'kotu' : 'iyi'}">${kotu.length ? `<b>${kotu.length} program denetimden geçmedi.</b> Geçmeyen program makineye gönderilmez; nedeni aşağıda yazar.` : `<b>Bütün programlar denetimden geçti.</b> Dosyalar geri okundu; ${l.reduce((t, x) => t + x.denetim.delik, 0)} delik ve ${l.reduce((t, x) => t + x.denetim.kontur, 0)} dış hat çizimle aynı.`}</p>
  ${eksikOn.length ? `<p class="pgSonuc uyari"><b>${eksikOn.reduce((t, x) => t + x.adet, 0)} kapağın ön yüzü için program yazılamadı.</b> ${[...new Set(eksikOn.map(x => TAKIM_ADI[x.eksik]))].join(' ve ')} adını takım tablosuna yazın; yazana kadar çizimi DXF paketindedir. <button type="button" class="baglanti ekranda" data-pg="takim">Takım tablosunu aç</button></p>` : ''}
  ${sigmayan ? `<p class="pgSonuc kotu">${sigmayan} parça levhaya sığmadı ve hiçbir programda yok. Kesim planına bakın.</p>` : ''}
  <div class="pgDugme ekranda"><button type="button" class="birincil" data-pg="gonder"${sec.length ? '' : ' disabled'}>Makine klasörüne gönder (${sec.length})</button><button type="button" data-pg="zip"${sec.length ? '' : ' disabled'}>ZIP indir (${sec.length})</button><button type="button" data-pg="kabul">Kabul levhası</button><button type="button" data-pg="takim">Takım ve bakım</button></div>
  <p class="aciklama ekranda">${klasorVar ? klasor ? `Makine klasörü: <b>${kac(klasor)}</b> <button type="button" class="baglanti" data-pg="klasor">Değiştir</button>` : 'İlk gönderişte makinenin klasörünü seçersiniz: ağdaki paylaşım ya da USB bellek olabilir.' : 'Klasöre gönderme bilgisayarda Chrome ya da Edge ister; bu tarayıcıda ZIP indirin.'}</p>
  <div class="tabloKap"><table class="pgTablo"><thead><tr><th class="ekranda"></th><th>Program</th><th>Malzeme</th><th>Parça</th><th>Süre</th><th>Kontrol kodu</th><th>Denetim</th><th class="ekranda">Makinede</th></tr></thead><tbody>${l.map((x, i) => { const h = [...x.denetim.hata, ...x.hata]; return `<tr class="${i === acik ? 'acik' : ''}"><td class="ekranda"><input type="checkbox" data-pg-sec="${kac(x.ad)}"${h.length ? ' disabled' : secilmeyen.has(x.ad) ? '' : ' checked'} aria-label="${kac(x.ad)} gönderilsin"></td>
    <td><button type="button" class="baglanti" data-pg-ac="${i}">${kac(x.ad)}</button></td><td>${kac(camMalzemeAdi(x.grup))} · ${yz(x.grup.kalinlik)} mm${x.on ? `<br><small>Ön yüz ${x.parcalar[0].P.boy} × ${x.parcalar[0].P.en} · parça no ${x.nolar.join(', ')}</small>` : ''}</td><td>${x.on ? `${x.adet} kapak` : x.parcalar.length}</td><td>${sureYaz(x.denetim.sure)}</td><td class="kod">${x.kod}</td><td class="${h.length ? 'kotu' : 'iyi'}">${h.length ? h.slice(0, 4).map(kac).join('<br>') + (h.length > 4 ? `<br>ve ${h.length - 4} sorun daha` : '') : 'Geçti'}</td><td class="ekranda pgKesildi">${h.length ? '' : (K => K ? `<b class="iyi">Kesildi</b> <button type="button" class="baglanti" data-pg-kes="${i}">Geri al</button>${K.kod && K.kod !== x.kod ? '<br><small>Kesimden sonra program değişti</small>' : ''}` : `<button type="button" class="baglanti" data-pg-kes="${i}">Kesildi işaretle</button>`)(kesilen[x.ad])}</td></tr>`; }).join('')}</tbody></table></div>
  <section class="pgBenzetim"><h2>${kac(g.ad)}</h2>
    ${g.on ? `<p class="pgSonuc uyari">Bu program kesilmiş kapakla çalışır. Kapağı ön yüzü yukarıda, tek başına makinenin sıfır köşesine bağlayın: kapağın altı solda, önden bakışta sağ kenarı size yakın durur. Takım: <b class="kod">${kac(g.takim.kod)}</b>. İlkini hurda bir kapakta deneyin.</p>` : ''}
    <div class="pgSahne"><canvas data-pg-tuval aria-label="Takım yolunun benzetimi"></canvas></div>
    <div class="pgOynat ekranda"><button type="button" data-pg="oynat">Oynat</button><input type="range" min="0" max="1000" value="1000" data-pg-cubuk aria-label="Programın ilerleyişi"><output data-pg-an></output><label class="onay"><input type="checkbox" data-pg-egik> Eğik bakış</label></div>
    <p class="aciklama">Koyu yerler boydan boya kesilir, açık yerler kanal ya da kör deliktir. Süre yaklaşıktır: takım değişimi ve boşta gezinme makineye göre değişir.</p></section></div>`;
}

export function kabulSayfa(K, firma = {}) {
  return `<div class="sayfa pgSayfa"><header><h1>Kabul levhası</h1><span>${kac(firma.ad || '')}${firma.ad ? ' · ' : ''}${K.lx} × ${K.ly} × ${yz(K.lz)} mm · kontrol kodu <b class="kod">${K.kod}</b></span></header>
  <p class="aciklama">Programı ilk kez kullanmadan ya da takım değiştirdikten sonra bu küçük levhayı kesin, üç plakayı ölçün. Ölçüler tutmadan gerçek işe geçmeyin.</p>
  <div class="pgKabulAyar ekranda">${[['lx', 'Levha boyu', K.lx], ['ly', 'Levha eni', K.ly], ['lz', 'Kalınlık', K.lz]].map(([k, a, v]) => `<label class="alan"><span>${a} (mm)</span><input type="number" data-kb="${k}" value="${v}"></label>`).join('')}<label class="onay"><input type="checkbox" data-kb="mentese"${K.sayim.cep ? ' checked' : ''}> Menteşe yuvası da açılsın</label></div>
  <div class="pgDugme ekranda"><button type="button" class="birincil" data-pg="kabulGonder">Makine klasörüne gönder</button><button type="button" data-pg="kabulIndir">Programı indir</button><button type="button" data-pg="geri">Programlara dön</button></div>
  ${K.denetim.hata.length ? `<p class="pgSonuc kotu">${K.denetim.hata.map(kac).join('<br>')}</p>` : ''}
  <div class="pgSahne"><canvas data-pg-tuval></canvas></div>
  <table class="pgTablo olcum"><thead><tr><th>Plaka</th><th>Ne ölçülecek</th><th>Olması gereken</th><th>Ölçülen</th></tr></thead><tbody>${K.olculer.map(([pl, ad, o]) => `<tr><td>${pl}</td><td>${kac(ad)}</td><td>${typeof o === 'number' ? yz(o) + ' mm' : o + ' mm'}</td><td></td></tr>`).join('')}</tbody></table>
  <ol class="pgAdim"><li>Önce programı makinenin ekranında açıp yukarıdaki çizimle karşılaştırın.</li><li>İlk çalıştırmayı boşta (Z yükseltilmiş) yapın.</li><li>Hurda levhayı bağlayıp kesin; A, B ve C plakalarını ölçüp tabloya yazın.</li><li>Boy ve en aynı miktarda kısaysa freze çapını, delikler kayıksa takım grubunun yerini kontrol edin.</li></ol>
  <p class="imza">Tarih ........................ &nbsp; Makine ........................ &nbsp; Ölçen ........................</p></div>`;
}

// Benzetim: oku (programOku çıktısı) tuvalde oynatılır. Dönen: { goster(0–1), oynat(), dur(), sure }
export function benzetimKur(tuval, oku, { bitince = () => {}, ilerle = () => {} } = {}) {
  const { lx, ly, lz } = oku.levha, W = Math.min(2200, Math.max(700, Math.round((tuval.parentElement?.clientWidth || 900) * (globalThis.devicePixelRatio || 1)))), k = W / (lx + 20), H = Math.round((ly + 20) * k), g = tuval.getContext('2d');
  tuval.width = W; tuval.height = H; tuval.style.aspectRatio = `${W} / ${H}`;
  const X = x => (x + 10) * k, Y = y => H - (y + 10) * k, renk = d => d > lz - 0.05 ? '#3a2f25' : `hsl(30 34% ${Math.round(62 - 26 * Math.min(1, d / lz))}%)`;
  const isler = []; let T = 0;
  for (const d of oku.delikler) { isler.push({ t0: T, sure: 0.8, d }); T += 0.8; }
  for (const y of oku.yollar) for (let i = 1; i < y.nokta.length; i++) { const a = y.nokta[i - 1], b = y.nokta[i], s = Math.max(0.005, Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 130); isler.push({ t0: T, sure: s, a, b, cap: y.cap }); T += s; }
  let an = -1, sira = 0, kare = 0, uc = null; const altlik = document.createElement('canvas'); altlik.width = W; altlik.height = H; const ag = altlik.getContext('2d');
  const bas = () => { ag.fillStyle = '#d9d6cf'; ag.fillRect(0, 0, W, H); ag.fillStyle = '#d8bb8e'; ag.fillRect(X(0), Y(ly), lx * k, ly * k); ag.lineCap = 'round'; sira = 0; };
  const ciz = (o, f) => {
    if (o.d) { ag.fillStyle = renk(o.d.der); ag.beginPath(); ag.arc(X(o.d.x), Y(o.d.y), Math.max(1.2, o.d.cap / 2 * k), 0, 7); ag.fill(); uc = [o.d.x, o.d.y, o.d.cap]; return; }
    const { a, b } = o, z = Math.max(a[2], b[2]), x = a[0] + (b[0] - a[0]) * f, y = a[1] + (b[1] - a[1]) * f; uc = [x, y, o.cap]; if (z <= 0) return;
    ag.strokeStyle = renk(Math.min(a[2], b[2]) > 0 ? Math.min(a[2], b[2]) : z / 2); if (a[2] === b[2]) ag.strokeStyle = renk(z); ag.lineWidth = Math.max(1, o.cap * k); ag.beginPath(); ag.moveTo(X(a[0]), Y(a[1])); ag.lineTo(X(x), Y(y)); ag.stroke();
  };
  const goster = oran => {
    const t = Math.min(1, Math.max(0, oran)) * T; if (t < an || an < 0) bas(); an = t;
    while (sira < isler.length && isler[sira].t0 + isler[sira].sure <= t + 1e-9) ciz(isler[sira++], 1);
    if (isler[sira] && isler[sira].t0 < t) ciz(isler[sira], (t - isler[sira].t0) / isler[sira].sure);
    g.drawImage(altlik, 0, 0);
    if (uc && oran < 1) { g.strokeStyle = '#d9480f'; g.lineWidth = 2; g.beginPath(); g.arc(X(uc[0]), Y(uc[1]), Math.max(6, uc[2] * k), 0, 7); g.stroke(); }
    ilerle(T ? t / T : 1);
  };
  const dur = () => { cancelAnimationFrame(kare); kare = 0; };
  const oynat = () => { dur(); if (an >= T - 1e-6) an = -1; let once = performance.now(), t = Math.max(0, an); const sn = Math.min(40, Math.max(12, T / 25)); // levha 12–40 sn'de izlenir
    const adim = z => { if (!tuval.isConnected) return dur(); t += (z - once) / 1000 * T / sn; once = z; goster(t / T); if (t >= T) { dur(); bitince(); } else kare = requestAnimationFrame(adim); }; kare = requestAnimationFrame(adim); };
  goster(1);
  return { goster, oynat, dur, get oynuyor() { return !!kare; } };
}
