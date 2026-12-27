// Montaj şablonu: her dolap için tek sayfa. Üstte üç eş ölçekli (izometrik) görünüş: parçaları birbirinden ayrılmış (patlatılmış),
// kapaksız (iç düzen) ve bitmiş hali; altta o dolabın parça listesi ve hırdavatı. Yazdırılıp toplanmış modülün paketine konur.
// Çizim, 3B çizimle aynı parça üreticisinden (parcalar) gelir; ekran kartı gerektirmez (SVG).
import { TANIM, parcalar, projeAyarla, donanimAdi } from './moduller.js';
import { modulKesimi, modulNumaralari } from './kesim.js';
import { hirdavatListesi } from './maliyet.js';
import { parcaRengi, koyult } from './ortak.js';
import { odaGorunumleri } from './odalar.js';
import { aksesuarNotu } from './islemefoy.js';
import { modulIslemleri, islemeKurali } from './isleme.js';
import { receteYazi } from './ayirma.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const C30 = Math.cos(Math.PI / 6), S30 = 0.5;
// Eş ölçekli izdüşüm: x sağa–aşağı, z (dolabın önü) sola–aşağı, y yukarı. Görünen yüzler: üst, ön (z büyük) ve sağ yan (x büyük).
const iz = (x, y, z) => [(x - z) * C30, (x + z) * S30 - y];

// Arkadakinden öndekine çizim sırası: bir kutu ötekinin solunda, altında ya da gerisinde bitiyorsa önce çizilir (bakan sağda, yukarıda ve önde).
// Yalnız orta noktaya göre sıralamak büyük tablanın altındaki çekmeceyi tablanın üstünde gösteriyordu.
export function cizimSirasi(kutular) {
  const orta = k => k.x + k.sx / 2 + k.y + k.sy / 2 + k.z + k.sz / 2, l = [...kutular].sort((a, b) => orta(a) - orta(b)), n = l.length, E = 0.5;
  const gerisinde = (a, b) => a.x + a.sx <= b.x + E || a.y + a.sy <= b.y + E || a.z + a.sz <= b.z + E;
  const sinir = l.map(k => { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const x of [k.x, k.x + k.sx]) for (const y of [k.y, k.y + k.sy]) for (const z of [k.z, k.z + k.sz]) { const [u, v] = iz(x, y, z); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } return [u0, u1, v0, v1]; });
  const once = l.map(() => []); // once[j]: j'den önce çizilmesi gerekenler
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
    const a = sinir[i], b = sinir[j];
    if (a[1] <= b[0] || b[1] <= a[0] || a[3] <= b[2] || b[3] <= a[2]) continue; // ekranda üst üste gelmiyorlar
    const ij = gerisinde(l[i], l[j]), ji = gerisinde(l[j], l[i]);
    if (ij && !ji) once[j].push(i); else if (ji && !ij) once[i].push(j);
  }
  const durum = new Uint8Array(n), out = [];
  const gez = i => { if (durum[i]) return; durum[i] = 1; for (const j of once[i]) gez(j); out.push(l[i]); };
  for (let i = 0; i < n; i++) gez(i);
  return out;
}

// Kutuların izometrik çizimi. kutular: [{ x, y, z, sx, sy, sz, renk, saydam }]. Dönen: { svg içeriği, sınırlar }
export function izometrik(kutular) {
  const sirali = cizimSirasi(kutular);
  let u0 = 1e9, v0 = 1e9, u1 = -1e9, v1 = -1e9, s = '';
  const nokta = (x, y, z) => { const [u, v] = iz(x, y, z); if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; return u.toFixed(1) + ',' + v.toFixed(1); };
  for (const k of sirali) {
    const { x, y, z, sx, sy, sz } = k, X = x + sx, Y = y + sy, Z = z + sz, op = k.saydam ? ' fill-opacity="0.35"' : '';
    const yuz = (n, renk) => `<polygon points="${n.join(' ')}" fill="${renk}"${op}/>`;
    if (k.yt) { // arkaya yatan tahta: önü ve sağ yanı
      const { alt, ust, en } = k.yt;
      s += yuz([nokta(x, Y, z + ust), nokta(X, Y, z + ust), nokta(X, Y, z + ust + en), nokta(x, Y, z + ust + en)], koyult(k.renk, 1.06))
        + yuz([nokta(x, y, z + alt + en), nokta(X, y, z + alt + en), nokta(X, Y, z + ust + en), nokta(x, Y, z + ust + en)], k.renk)
        + yuz([nokta(X, y, z + alt), nokta(X, y, z + alt + en), nokta(X, Y, z + ust + en), nokta(X, Y, z + ust)], koyult(k.renk, 0.86));
      continue;
    }
    if (k.e) { // üstü yana doğru eğik parça (eğik dolap): dört köşe kotu; 45°'den dik yükselen üst yüz bu bakışta görünmez
      const { a0, a1, u0: b0, u1: b1 } = k.e;
      if (b1 - b0 < sx) s += yuz([nokta(x, y + b0, z), nokta(X, y + b1, z), nokta(X, y + b1, Z), nokta(x, y + b0, Z)], koyult(k.renk, 1.06));
      s += yuz([nokta(x, y + a0, Z), nokta(X, y + a1, Z), nokta(X, y + b1, Z), nokta(x, y + b0, Z)], k.renk) + yuz([nokta(X, y + a1, z), nokta(X, y + a1, Z), nokta(X, y + b1, Z), nokta(X, y + b1, z)], koyult(k.renk, 0.86));
      continue;
    }
    s += yuz([nokta(x, Y, z), nokta(X, Y, z), nokta(X, Y, Z), nokta(x, Y, Z)], koyult(k.renk, 1.06))   // üst
      + yuz([nokta(x, y, Z), nokta(X, y, Z), nokta(X, Y, Z), nokta(x, Y, Z)], k.renk)                  // ön
      + yuz([nokta(X, y, z), nokta(X, y, Z), nokta(X, Y, Z), nokta(X, Y, z)], koyult(k.renk, 0.86));   // sağ yan
  }
  return { s, u0, v0, u1, v1 };
}

// Modülün parçaları → çizilecek kutular. kip: 'patlat' | 'ic' | 'bitmis'
function modulKutulari(m, p, kip) {
  const ps = parcalar(m), r = p.renk || {};
  const cx = m.w / 2, cy = m.h / 2, cz = m.d / 2, out = [];
  for (const q of ps) {
    if (q.sekil && q.sekil !== 'egik' && q.sekil !== 'yatik') continue;                     // silindir ve kavisli parça kutu olarak çizilmez
    if (!Number.isFinite(q.sx) || q.mat === 'tezgah') continue;
    const on = q.tur === 'kapak' || q.tur === 'kulp';
    if (kip !== 'bitmis' && (on || q.sus)) { if (kip === 'ic' || q.sus || q.tur === 'kulp') continue; }
    if (kip === 'patlat' && (q.tur === 'cihaz' || q.tur === 'dekor')) continue;
    let { x, y, z } = q;
    if (kip === 'patlat') { // parçalar dolabın ortasından dışa doğru açılır; kapak ve çekmece önleri ayrıca öne çekilir
      const px = x + q.sx / 2 - cx, py = y + q.sy / 2 - cy, pz = z + q.sz / 2 - cz, K = 0.55;
      x += px * K; y += py * K; z += pz * K + (on ? Math.max(160, m.d * 0.45) : 0);
    }
    const renk = q.renk || (q.mat === 'cam' ? '#bcd3dc' : q.mat === 'inox' ? '#b9bec4' : q.mat === 'siyah' || q.mat === 'koyu' ? '#3a3d42' : q.mat === 'kulp' ? (r.kulp || '#8a8f96') : parcaRengi(q, m, r));
    out.push({ x, y, z, sx: q.sx, sy: q.sy, sz: q.sz, renk: q.ton ? koyult(renk, q.ton) : renk, saydam: q.mat === 'cam', ...(q.sekil === 'egik' && q.e.eksen === 'x' ? { e: q.e } : null), ...(q.yt ? { yt: q.yt } : null) });
  }
  return out;
}

// Üç görünüş tek ölçekte, yan yana
export function gorunusler(m, p) {
  const cizim = ['patlat', 'ic', 'bitmis'].map(k => izometrik(modulKutulari(m, p, k)));
  const olcek = Math.max(...cizim.map(c => Math.max(c.u1 - c.u0, c.v1 - c.v0, 1)));
  const adlar = ['Parçalar (patlatılmış)', 'Gövde ve iç düzen', 'Bitmiş hali'];
  return cizim.map((c, i) => {
    const w = c.u1 - c.u0, h = c.v1 - c.v0, pad = olcek * 0.04, kenar = Math.max(1.2, olcek / 420);
    return `<figure><svg viewBox="${(c.u0 - (olcek - w) / 2 - pad).toFixed(1)} ${(c.v0 - (olcek - h) / 2 - pad).toFixed(1)} ${(olcek + 2 * pad).toFixed(1)} ${(olcek + 2 * pad).toFixed(1)}" xmlns="http://www.w3.org/2000/svg" stroke="#1b2530" stroke-width="${kenar.toFixed(2)}" stroke-linejoin="round">${c.s}</svg><figcaption>${adlar[i]}</figcaption></figure>`;
  }).join('');
}

// Aynı ölçü ve donanımdaki dolaplar tek şablonda toplanır
const imza = m => JSON.stringify(Object.fromEntries(Object.entries(m).filter(([k]) => !['id', 'x', 'duvar', 'not', 'z', 'aci'].includes(k)).sort(([a], [b]) => a.localeCompare(b))));

// Gövdenin toplama sırası, dolabın kendi parçalarından ve deliklerinden. Dönen: [yazı]
export function toplamaAdimlari(m, R) {
  const ps = parcalar(m), ad = new Set(ps.filter(q => q.mat === 'govde').map(q => q.ad)), say = f => ps.filter(f).length; if (!ad.has('Alt tabla') && !ad.has('Üst tabla')) return [];
  const P = modulIslemleri(m, R), ops = P.flatMap(q => [...q.islem, ...(q.arka?.islem || [])]), n = re => ops.filter(i => re.test(i.ac || '')).length, l = [], tr = v => String(Math.round(v)).replace('.', ',');
  // donanım ve vida hangi levhada: dikmede mi, tablada mı, ötekilerde mi
  const var_ = (re, a) => P.some(q => a.test(q.ad) && [...q.islem, ...(q.arka?.islem || [])].some(i => re.test(i.ac || ''))), DK = /^(Dikme|Cep dikmesi)$/, AT = /^Alt tabla$/, OT = /^(?!Dikme$|Cep dikmesi$|Alt tabla$)/;
  const yan = [var_(/^menteşe tabanı/, OT) ? 'menteşe tabanları' : '', var_(/^ray vidası/, OT) ? 'çekmece rayları' : '', n(/^rafix cıvatası/) ? 'rafix cıvataları' : '', n(/^kavela/) ? 'kavelalar' : ''].filter(Boolean);
  if (yan.length) l.push(`Yanlar yatarken iç yüzlerine takın: ${yan.join(', ')}.`);
  if (var_(/^menteşe tabanı/, AT)) l.push('Düşer kapağın menteşe tabanlarını altındaki tablada işaretli yere takın.');
  const dik = [var_(/^menteşe tabanı/, DK) ? 'menteşe tabanlarını' : '', var_(/^ray vidası/, DK) ? 'çekmece raylarını' : ''].filter(Boolean).join(' ve '), sabit = ['Ara raf', 'Şapkalık rafı'].filter(a => n(new RegExp('^vida: ' + a.toLocaleLowerCase('tr') + '$')));
  const ust = [...ad].filter(a => /tabla$|kayıt$|kuşak$/i.test(a) && a !== 'Alt tabla' && !/raf/i.test(a));
  l.push(`${ad.has('Alt tabla') ? 'Alt tablayı' : 'Üst tablayı'} iki yanın arasına vidalayın${ad.has('Alt tabla') && ust.length ? `; ardından ${[...ust, ...sabit].map(a => a.toLocaleLowerCase('tr')).join(', ')}` : ''}. Ön kenarlar aynı hizada olsun.`);
  if (ad.has('Cep dikmesi')) l.push('Cep dikmelerini iki yana takıp alttan ve üstten vidalayın; cebin eni boydan boya aynı kalmalı. Ray takımını kendi montaj föyüyle, kapakları takmadan önce bağlayın');
  if (ad.has('Dikme')) l.push(`${dik ? `Dikmeye ${dik} takın, dikmeyi` : 'Dikmeyi'} yerine koyup ${m.tip === 'alt_tv' ? 'alttan vidalayın. Üst tablayı üstüne oturtup içeriden köşebentle bağlayın' : 'alttan ve üstten vidalayın'}.`);
  if (ad.has('Arkalık') && !m.tip.endsWith('_egik')) l.push(`Arkalığı ${n(/^arkalık kanalı/) ? 'kanalına sürün' : 'arkadan çakın'}, köşegenleri ölçün: ikisi de ${tr(Math.hypot(m.w, (ps.find(q => /yan$/i.test(q.ad))?.sy || m.h)))} mm olmalı.`); else if (ad.has('Arkalık')) l.push('Arkalığı yerine takın, gövdenin gönyesini denetleyin.');
  if (var_(/^vida: /, /^Kör panel$/)) l.push('Kör paneli gövdenin ön kenarına vidalayın; vida başları komşu dolabın arkasında kalır.');
  if (n(/^vida: (üst kapama|oturma) tablası/)) l.push(`${n(/^vida: oturma/) ? 'Oturma' : 'Üst kapama'} tablasını gövdenin üstüne oturtun, içeriden yukarı vidalayın.`);
  if (n(/^LED kanalı/)) l.push('LED profilini kanalına oturtun, kabloyu arkaya çıkarın.');
  if (ps.some(q => q.ad === 'Baza')) l.push('Baza ayaklarını takın, dolabı ayağa kaldırın.');
  const raf = say(q => q.ad === 'Raf'), cr = say(q => q.ad === 'Cam raf'), ck = say(q => q.ad === 'Çekmece kasası'), kp = say(q => q.mentese && !q.onBagli);
  if (raf || cr) l.push(`Raf pimlerini takın, ${[raf ? raf + ' rafı' : '', cr ? cr + ' cam rafı' : ''].filter(Boolean).join(' ve ')} yerleştirin.`.replace('Raf pimlerini takın', R.rafBag >= 0.5 && !cr ? 'Rafix yuvalarını kapatın' : 'Raf pimlerini takın'));
  if (ck) l.push(`${ck} çekmeceyi rayına takın, önlerini aralarında eşit boşlukla vidalayın.`);
  if (kp) l.push(`${kp} kapağı menteşesine takın, aralıkları ayarlayın.`);
  if (n(/^bas-aç/)) l.push('Bas-aç iticilerini levhanın ön alnına takın (deliği elde açılır), karşılıklarını kapağa vidalayın.');
  if (say(q => q.tur === 'kulp' && q.mat === 'kulp' && !q.kulpEk)) l.push('Kulpları takın.');
  return l;
}

// Montaj şablonu sayfaları (bütün odalar). recete: donanımın markası ve kodu (ayirma.js). Dönen HTML teknik çizimle aynı katmanda gösterilir.
export function montajSayfa(p, recete = {}) {
  const kural = islemeKurali(p);
  let h = '';
  const tarih = new Date().toLocaleDateString('tr-TR');
  for (const g of odaGorunumleri(p)) {
    const q = g.proje;
    projeAyarla(q.ayar);
    const { no, sirali } = modulNumaralari(q), gruplar = new Map();
    for (const m of sirali) { const a = imza(m); (gruplar.get(a) || gruplar.set(a, []).get(a)).push(m); }
    for (const liste of gruplar.values()) {
      const m = liste[0], t = TANIM[m.tip], nolar = liste.map(o => no[o.id]);
      const k = modulKesimi(m, q), parcaSatir = new Map();
      for (const s of k.parcalar) { const a = [s.malzeme, s.ad, s.boy, s.en, s.kalinlik].join('|'); const e = parcaSatir.get(a); if (e) e.adet += s.adet; else parcaSatir.set(a, { ...s }); }
      const hird = hirdavatListesi({ ...q, moduller: [m], ayar: { ...q.ayar, led: false } });
      projeAyarla(q.ayar);
      const ozellik = [m.kapak ? `${m.kapak} kapak` : '', m.cekmece ? `${m.cekmece} çekmece` : '', m.raf ? `${m.raf} raf` : '', donanimAdi(m)].filter(Boolean).join(' · ');
      h += `<section class="sayfa montaj"><header><h1>${kac(p.ad)}<small>${g.ad ? kac(g.ad) + ' · ' : ''}Montaj şablonu</small></h1>
          <span>No ${nolar.join(', ')} · ${kac(t.ad)}${liste.length > 1 ? ` × ${liste.length}` : ''}</span><span>${m.w} × ${m.h} × ${m.d} mm · ${tarih}</span></header>
        <div class="mt-gorunus">${gorunusler(m, q)}</div>
        <div class="mt-liste"><div><h3>Parçalar${liste.length > 1 ? ' (bir dolap için)' : ''}</h3><table><thead><tr><th>Parça</th><th>Malzeme</th><th>Boy</th><th>En</th><th>Kalınlık</th><th>Adet</th></tr></thead><tbody>${
          [...parcaSatir.values()].map(s => `<tr><td>${kac(s.ad)}</td><td>${s.malzeme}</td><td>${s.boy}</td><td>${s.en}</td><td>${s.kalinlik}</td><td>${s.adet}</td></tr>`).join('') || '<tr><td colspan="6">Levha parçası yok.</td></tr>'}</tbody></table></div>
          <div><h3>Hırdavat</h3><table><thead><tr><th>Kalem</th><th>Miktar</th><th>Birim</th></tr></thead><tbody>${
          hird.map(x => `<tr><td>${kac(x.ad)}${recete[x.anahtar] ? `<br><small>${kac(receteYazi(recete[x.anahtar]))}</small>` : ''}</td><td>${String(x.miktar).replace('.', ',')}</td><td>${x.birim}</td></tr>`).join('') || '<tr><td colspan="3">Hırdavat yok.</td></tr>'}</tbody></table>
          ${ozellik ? `<p class="aciklama">${kac(ozellik)}</p>` : ''}${k.ozel.length ? `<p class="aciklama uyariYazi">${k.ozel.map(kac).join(' · ')}</p>` : ''}${m.not ? `<p class="projeNotu">${kac(m.not)}</p>` : ''}</div></div>${(a => a.length ? `<div class="mt-adim"><h3>Toplama sırası</h3><ol>${a.map(x => `<li>${kac(x)}</li>`).join('')}</ol></div>` : '')(toplamaAdimlari(m, kural))}${aksesuarNotu(m)}</section>`;
    }
  }
  projeAyarla(p.ayar);
  return h || '<section class="sayfa"><p class="aciklama">Bu projede dolap yok.</p></section>';
}
