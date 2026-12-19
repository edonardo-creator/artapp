// Sunum videosu: çizim, sahnelere bölünmüş bir kamera gezisi olarak videoya kaydedilir (genel bakış, dolap duvarları,
// açılan kapaklar ve aksesuarlar, akşam ışığı, kapanış yazısı). Kareler tek tek çizilip sıkıştırılır; bu yüzden video,
// bilgisayar yavaş olsa da akıcıdır. Dosya MP4'tür (H.264). Tarayıcı kare kare sıkıştırmayı desteklemiyorsa ekran
// gerçek zamanda kaydedilir (MP4, o da yoksa WebM). Hiçbir şey dışarıya gönderilmez.
import { TANIM, ozelYerlesim } from './moduller.js';
import { kutu, yerelNokta } from './yerlesim.js';
import { modulAksesuarlari, aksAdi } from './dolapaksesuar.js';

export const FPS = 30;
export const BICIMLER = { yatay: ['Yatay (bilgisayar, televizyon)', 1920, 1080], dikey: ['Dikey (telefon, hikâye)', 1080, 1920] };
const yumusak = t => { const v = Math.max(0, Math.min(1, t)); return v * v * (3 - 2 * v); };
const ara = (a, b, t) => a + (b - a) * t;

// ---- Kamera ----
// Bakış: { pos, hedef, fov } (metre, derece). Hedefin çevresinde derece kadar döner; yakin: uzaklık çarpanı
export function dondur(b, derece, yakin = 1) {
  const a = derece * Math.PI / 180, x = (b.pos[0] - b.hedef[0]) * yakin, y = (b.pos[1] - b.hedef[1]) * yakin, z = (b.pos[2] - b.hedef[2]) * yakin;
  return { pos: [b.hedef[0] + x * Math.cos(a) + z * Math.sin(a), b.hedef[1] + y, b.hedef[2] + z * Math.cos(a) - x * Math.sin(a)], hedef: [...b.hedef], fov: b.fov };
}
export const araBakis = (a, b, t) => { const s = yumusak(t), k = (p, q) => p.map((v, i) => ara(v, q[i], s)); return { pos: k(a.pos, b.pos), hedef: k(a.hedef, b.hedef), fov: ara(a.fov, b.fov, s) }; };
const YON = { arka: [0, 1], on: [0, -1], sol: [1, 0], sag: [-1, 0] };
// Odanın ortasındaki ada, tabure gibi eşyalar (mm kutu): kamera bunların içine ya da dibine girmez
export const engeller = proje => proje.moduller.filter(m => m.duvar === 'ada' && TANIM[m.tip]).map(m => kutu(m, proje.oda)).filter(k => k.y1 > 400 && k.y0 < 1500);
const icinde = (l, x, z, pay) => l.some(k => x * 1000 > k.x0 - pay && x * 1000 < k.x1 + pay && z * 1000 > k.z0 - pay && z * 1000 < k.z1 + pay);
// Duvardaki bir kutuya (mm) karşıdan bakış. oran: videonun en/boy oranı. Kamera odadan çıkmaz; sığmıyorsa görüş açısı genişler.
// yakin: true ise kamera yola çıkan ilk engelin önünde kalır (ürün yakından gösterilirken); değilse engelin gerisine geçebilir.
export function karsidan(k, duvar, oda, oran, { pay = 1.15, fov = 46, yan = 0, yukari = 0, engel = [], yakin = false } = {}) {
  const [nx, nz] = YON[duvar], xe = nz !== 0, cx = (k.x0 + k.x1) / 2000, cy = (k.y0 + k.y1) / 2000, cz = (k.z0 + k.z1) / 2000;
  const en = (xe ? k.x1 - k.x0 : k.z1 - k.z0) / 1000 * pay, boy = (k.y1 - k.y0) / 1000 * pay;
  const yarim = Math.max(boy / 2, en / 2 / oran); // dikey yarım genişlik (m)
  const yuz = xe ? (nz > 0 ? k.z1 : oda.d - k.z0) : (nx > 0 ? k.x1 : oda.w - k.x0); // ön yüzün duvara uzaklığı
  const yer = Math.max(0.5, ((xe ? oda.d : oda.w) - yuz) / 1000 - 0.15);
  const on = [nx > 0 ? k.x1 / 1000 : nx < 0 ? k.x0 / 1000 : cx, cy, nz > 0 ? k.z1 / 1000 : nz < 0 ? k.z0 / 1000 : cz];
  const ist = Math.min(yer, yarim / Math.tan(fov * Math.PI / 360)); let u = ist;
  if (engel.length) { u = Math.min(ist, 0.6); for (let d = u; d <= ist; d += 0.05) { if (!icinde(engel, on[0] + nx * d + (xe ? yan * d : 0), on[2] + nz * d + (xe ? 0 : yan * d), yakin ? 120 : 550)) u = d; else if (yakin) break; } }
  const f = Math.min(88, Math.max(fov, 2 * Math.atan(yarim / u) * 180 / Math.PI));
  const ic = v => Math.max(0.15, v); // duvarın içine girmesin
  const px = on[0] + nx * u + (xe ? yan * u : 0), pz = on[2] + nz * u + (xe ? 0 : yan * u);
  return { pos: [Math.min(oda.w / 1000 - 0.15, ic(px)), Math.min(oda.h / 1000 - 0.15, Math.max(0.35, cy + yukari)), Math.min(oda.d / 1000 - 0.15, ic(pz))], hedef: on, fov: f };
}

// Videoda yakından gösterilecek hareketler: her katalog ürünü bir kez, adı olmayanlardan (çekmece) her dolap türünde bir tane.
// hareketliler: sahne.js'den [{ id, n, ogeler }]; dönen [{ id, no (dolaptaki açılış sırası), ad, kutu (mm, bakılacak bölge) }]
export function videoHareketleri(proje, hareketliler, enCok = 7) {
  const gorulen = new Set(), l = [], oda = proje.oda;
  for (const h of hareketliler) {
    const m = proje.moduller.find(x => x.id === h.id);
    if (!m || !YON[m.duvar]) continue;
    const urun = new Map((m.satirlar ? modulAksesuarlari(m) : []).map(x => [x.yol + '/' + x.i, x])), hucre = urun.size ? ozelYerlesim(m).hucreler : [];
    h.ogeler.forEach((o, no) => {
      const x = urun.get(o), ad = x ? aksAdi(x.it) : '', iz = ad || 'x' + m.tip;
      if (gorulen.has(iz)) return;
      gorulen.add(iz);
      const k = kutu(m, oda), c = x && hucre.find(q => q.yol === x.yol);
      if (c) { // ürünün bölmesi: dar ya da basıksa çevresiyle birlikte gösterilir
        const [x0, , z0] = yerelNokta3(m, oda, c.ic.x0), [x1, , z1] = yerelNokta3(m, oda, c.ic.x1), xe = m.duvar === 'arka' || m.duvar === 'on';
        if (xe) { k.x0 = Math.min(x0, x1); k.x1 = Math.max(x0, x1); } else { k.z0 = Math.min(z0, z1); k.z1 = Math.max(z0, z1); }
        const ust = k.y1, alt = k.y0, orta = alt + (c.ic.y0 + c.ic.y1) / 2, yari = Math.max(550, (c.ic.y1 - c.ic.y0) / 2 + 80);
        k.y0 = Math.max(0, Math.min(orta - yari, ust - 2 * yari)); k.y1 = k.y0 + 2 * yari;
      }
      l.push({ id: h.id, no, ad, kutu: k });
    });
  }
  return l.sort((p, q) => !p.ad - !q.ad).slice(0, enCok);
}
const yerelNokta3 = (m, oda, lx) => { const [x, z] = yerelNokta(m, oda, lx, 0); return [x, 0, z]; };

// ---- Sahne listesi ----
// proje: çizim; ops: { bicim, kapak, aksesuar, aksam, kayitli, yazi }; bakis(ad, oran): hazır bakışlar (sahne.js);
// hareketli: videoHareketleri() listesi.
// Dönen sahne: { ad, sure (sn), gorunum: { kapakGizle, kapakAcik, aksam, aks }, kamera: t (0..1) → bakış, yazi }
const SIRA = 3.4; // bir ürünün açılıp kapanması (sahne.js'deki adım)
export function sahneler(proje, ops, bakis, hareketli = []) {
  const [, W, H] = BICIMLER[ops.bicim] || BICIMLER.yatay, oran = W / H, oda = proje.oda, l = [], engel = engeller(proje);
  const kapali = { kapakGizle: false, kapakAcik: false, aksam: false, aks: false };
  const g = bakis('genel', oran);
  l.push({ ad: 'genel', sure: 5.5, gorunum: kapali, kamera: t => dondur(g, ara(-16, 16, yumusak(t)), ara(1.06, 0.94, t)), yazi: ops.yazi ? ops.baslik || '' : '' });
  if (ops.kayitli) for (const b of (proje.bakislar || []).slice(0, 4)) l.push({ ad: 'kayitli', sure: 4, gorunum: kapali, kamera: t => dondur(b, ara(-4, 4, t), ara(1.03, 0.97, t)), yazi: '' });
  const dolap = proje.moduller.filter(m => TANIM[m.tip] && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif));
  const duvarlar = Object.keys(YON).map(d => [d, dolap.filter(m => m.duvar === d)]).filter(([, m]) => m.length).sort((a, b) => b[1].length - a[1].length).slice(0, 3);
  for (const [d, mod] of duvarlar) {
    const kt = mod.map(m => kutu(m, oda)), k = {};
    for (const a of ['x0', 'y0', 'z0']) k[a] = Math.min(...kt.map(b => b[a]));
    for (const a of ['x1', 'y1', 'z1']) k[a] = Math.max(...kt.map(b => b[a]));
    const xe = d === 'arka' || d === 'on', A = xe ? ['x0', 'x1'] : ['z0', 'z1'], boy = k[A[1]] - k[A[0]], ort = karsidan(k, d, oda, oran, { engel }), gor = 2000 * Math.hypot(ort.pos[0] - ort.hedef[0], ort.pos[2] - ort.hedef[2]) * Math.tan(34 * Math.PI / 180) * oran;
    const pencere = Math.min(boy, Math.max(900, gor), Math.max(1500, (oran < 1 ? 0.75 : 2.2) * (k.y1 - k.y0))), goz = { engel, yukari: engel.length ? Math.max(0, 1.6 - (k.y0 + k.y1) / 2000) : 0 };
    const dilim = s => karsidan({ ...k, [A[0]]: k[A[0]] + s, [A[1]]: k[A[0]] + s + pencere }, d, oda, oran, { fov: 50, ...goz });
    // sığmayan uzun duvarda kamera duvar boyunca kayar; sığan duvarda hafifçe yandan karşıya geçer
    const bas = boy - pencere > 200 ? dilim(0) : karsidan(k, d, oda, oran, { fov: 50, yan: -0.35, ...goz }), son = boy - pencere > 200 ? dilim(boy - pencere) : karsidan(k, d, oda, oran, { fov: 50, yan: 0.1, pay: 1.05, ...goz });
    l.push({ ad: 'duvar', sure: Math.min(9, 4 + Math.max(0, boy - pencere) / 900), gorunum: kapali, kamera: t => araBakis(bas, son, t), yazi: '' });
  }
  if (ops.kapak && dolap.some(m => TANIM[m.tip].sinif)) {
    const b = duvarlar[0];
    if (b) { const kt = b[1].map(m => kutu(m, oda)), k = { x0: Math.min(...kt.map(v => v.x0)), x1: Math.max(...kt.map(v => v.x1)), y0: Math.min(...kt.map(v => v.y0)), y1: Math.max(...kt.map(v => v.y1)), z0: Math.min(...kt.map(v => v.z0)), z1: Math.max(...kt.map(v => v.z1)) };
      const a = karsidan(k, b[0], oda, oran, { fov: 50, yan: 0.1, engel, yukari: 0.3 }), c = karsidan(k, b[0], oda, oran, { fov: 50, yan: -0.1, pay: 1.05, engel, yukari: 0.3 });
      l.push({ ad: 'ic', sure: 4, gorunum: { ...kapali, kapakGizle: true }, kamera: t => araBakis(a, c, t), yazi: ops.yazi ? 'İç düzen' : '' }); }
  }
  if (ops.aksesuar) hareketli.forEach((h, i) => {
    const m = proje.moduller.find(x => x.id === h.id), y = i % 2 ? -1 : 1;
    const a = karsidan(h.kutu, m.duvar, oda, oran, { pay: 1.7, yan: 0.42 * y, yukari: 0.45, fov: 42, engel, yakin: true }), b = karsidan(h.kutu, m.duvar, oda, oran, { pay: 1.5, yan: 0.3 * y, yukari: 0.4, fov: 42, engel, yakin: true });
    l.push({ ad: 'aksesuar', sure: SIRA, gorunum: { ...kapali, kapakGizle: true, aks: true }, kamera: t => araBakis(a, b, t), yazi: ops.yazi ? h.ad : '', odak: h.id, bas: 0.2 + h.no * SIRA });
  });
  if (ops.aksam) { const b = bakis('kose', oran); l.push({ ad: 'aksam', sure: 5, gorunum: { ...kapali, aksam: true }, kamera: t => dondur(b, ara(-5, 5, t), ara(1, 0.93, t)), yazi: '' }); }
  if (ops.yazi && (ops.firma?.ad || ops.baslik)) l.push({ ad: 'kapanis', sure: 3, gorunum: null });
  return l;
}
export const toplamSure = l => l.reduce((t, s) => t + s.sure, 0);

// ---- MP4 dosyası ----
// kareler: [{ veri: Uint8Array (uzunluk önekli H.264), anahtar, zaman (kare sırası) }], avcC: kodlayıcının açıklama bloğu
export function mp4({ en, boy, fps, avcC, kareler }) {
  const metin = s => Uint8Array.from(s, c => c.charCodeAt(0)), u32 = (...v) => { const b = new Uint8Array(v.length * 4), d = new DataView(b.buffer); v.forEach((x, i) => d.setUint32(i * 4, x >>> 0)); return b; }, u16 = (...v) => { const b = new Uint8Array(v.length * 2), d = new DataView(b.buffer); v.forEach((x, i) => d.setUint16(i * 2, x)); return b; };
  const birlestir = l => { const b = new Uint8Array(l.reduce((t, x) => t + x.length, 0)); let o = 0; for (const x of l) { b.set(x, o); o += x.length; } return b; };
  const blok = (ad, ...ic) => { const g = birlestir(ic); return birlestir([u32(g.length + 8), metin(ad), g]); };
  const n = kareler.length, olcek = fps * 1000, sure = n * 1000, ms = Math.round(n * 1000 / fps), birim = u32(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000);
  const kayma = kareler.map((k, i) => k.zaman - i), enAz = Math.min(0, ...kayma), sirali = kayma.every(v => v === 0); // gösterim sırası çözme sırasından farklıysa (B kareleri)
  const anahtar = kareler.flatMap((k, i) => k.anahtar ? [i + 1] : []);
  const moov = konum => blok('moov',
    blok('mvhd', u32(0, 0, 0, 1000, ms, 0x10000), u16(0x100, 0), u32(0, 0), birim, u32(0, 0, 0, 0, 0, 0, 2)),
    blok('trak',
      blok('tkhd', u32(3, 0, 0, 1, 0, ms, 0, 0), u16(0, 0, 0, 0), birim, u32(en * 65536, boy * 65536)),
      blok('mdia',
        blok('mdhd', u32(0, 0, 0, olcek, sure), u16(0x55c4, 0)), blok('hdlr', u32(0, 0), metin('vide'), u32(0, 0, 0), metin('Video\0')),
        blok('minf', blok('vmhd', u32(1, 0, 0)), blok('dinf', blok('dref', u32(0, 1), blok('url ', u32(1)))),
          blok('stbl',
            blok('stsd', u32(0, 1), blok('avc1', u32(0), u16(0, 1), u32(0, 0, 0, 0), u16(en, boy), u32(0x480000, 0x480000, 0), u16(1), new Uint8Array(32), u16(24, 0xffff), blok('avcC', avcC))),
            blok('stts', u32(0, 1, n, 1000)),
            ...(sirali ? [] : [blok('ctts', u32(0, n, ...kayma.flatMap(v => [1, (v - enAz) * 1000])))]),
            blok('stss', u32(0, anahtar.length, ...anahtar)), blok('stsc', u32(0, 1, 1, n, 1)), blok('stsz', u32(0, 0, n, ...kareler.map(k => k.veri.length))), blok('stco', u32(0, 1, konum)))))));
  const ftyp = blok('ftyp', metin('isom'), u32(512), metin('isomiso2avc1mp41')), bas = moov(0), veri = kareler.reduce((t, k) => t + k.veri.length, 0);
  return [ftyp, moov(ftyp.length + bas.length + 8), u32(veri + 8), metin('mdat'), ...kareler.map(k => k.veri)];
}

// ---- Yazılar ----
function sigdir(g, metin, en, boy, kalin = 600) { // yazı boyu: sığana kadar küçülür
  let b = boy;
  do { g.font = `${kalin} ${b}px system-ui, "Segoe UI", sans-serif`; b -= 2; } while (b > 14 && g.measureText(metin).width > en);
}
function altYazi(g, W, H, metin, saydam) {
  if (!metin || saydam <= 0) return;
  const b = Math.round(Math.min(W, H) * 0.036), x = Math.round(W * 0.045), y = Math.round(H * (W > H ? 0.91 : 0.86));
  g.save(); g.globalAlpha = saydam; sigdir(g, metin, W * 0.82, b);
  const en = g.measureText(metin).width, p = b * 0.6;
  g.fillStyle = 'rgba(20,24,30,.72)'; g.beginPath(); g.roundRect(x, y - b * 1.35, en + p * 2, b * 1.9, b * 0.4); g.fill();
  g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(metin, x + p, y - b * 0.38); g.restore();
}
function kapanisCiz(g, W, H, baslik, firma, logo) {
  g.fillStyle = '#f4f2ee'; g.fillRect(0, 0, W, H);
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const b = Math.min(W, H); let y = H / 2;
  if (logo) { const k = Math.min(b * 0.5 / logo.width, b * 0.26 / logo.height), w = logo.width * k, h = logo.height * k; g.drawImage(logo, (W - w) / 2, H / 2 - h - b * 0.03, w, h); y = H / 2 + b * 0.06; }
  g.fillStyle = '#1d232b'; const ad = firma?.ad || baslik; sigdir(g, ad, W * 0.84, Math.round(b * 0.07), 700); g.fillText(ad, W / 2, y);
  g.fillStyle = '#5b6470';
  for (const [i, s] of [firma?.ad ? baslik : '', firma?.iletisim].filter(Boolean).entries()) { sigdir(g, s, W * 0.84, Math.round(b * 0.034), 400); g.fillText(s, W / 2, y + b * (0.075 + i * 0.05)); }
  g.textAlign = 'left';
}

// ---- Kayıt ----
const nefes = () => new Promise(f => { const k = new MessageChannel(); k.port1.onmessage = f; k.port2.postMessage(0); }); // sekme arkada kalsa da sürer
async function kodlayiciSec(W, H) {
  if (typeof VideoEncoder === 'undefined' || typeof VideoFrame === 'undefined') return null;
  for (const hardwareAcceleration of ['prefer-software', 'no-preference']) for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42e028']) {
    const a = { codec, hardwareAcceleration, width: W, height: H, bitrate: 6e6, framerate: FPS, avc: { format: 'avc' } };
    try { if ((await VideoEncoder.isConfigSupported(a)).supported) return a; } catch { /* sıradaki */ }
  }
  return null;
}
// liste: sahneler(); tuval: önizleme (kareler bunun üstünde hazırlanır); sahneKur(s): çizimi sahneye göre kurar;
// kareCiz(g, bakis, W, H, aksSure): 3B kareyi g'ye çizer. ilerleme(0..1), dur(): true ise kayıt bırakılır.
// Dönen: { blob, uzanti, sure } ya da bırakıldıysa null
export async function kaydet({ liste, bicim, tuval, baslik = '', firma = {}, logo = null, sahneKur, kareCiz, ilerleme, dur }) {
  const [, W, H] = BICIMLER[bicim] || BICIMLER.yatay;
  tuval.width = W; tuval.height = H;
  const g = tuval.getContext('2d'), once = document.createElement('canvas'); once.width = W; once.height = H;
  const og = once.getContext('2d'), toplam = toplamSure(liste), bas = []; let t0 = 0;
  for (const s of liste) { bas.push(t0); t0 += s.sure; }
  let simdiki = -1;
  const ciz = t => { // videonun t anındaki karesi
    let i = liste.length - 1; while (i > 0 && t < bas[i]) i--;
    const s = liste[i], yerel = t - bas[i];
    if (i !== simdiki) { if (simdiki >= 0) og.drawImage(tuval, 0, 0); if (s.gorunum) sahneKur(s); simdiki = i; }
    if (s.ad === 'kapanis') kapanisCiz(g, W, H, baslik, firma, logo);
    else {
      kareCiz(g, s.kamera(yerel / s.sure), W, H, s.gorunum.aks ? s.bas + yerel : 0, s.odak);
      altYazi(g, W, H, s.yazi, Math.min(1, (yerel - 0.35) / 0.35, (s.sure - yerel) / 0.35));
    }
    if (i > 0 && yerel < 0.4) { g.save(); g.globalAlpha = 1 - yumusak(yerel / 0.4); g.drawImage(once, 0, 0); g.restore(); } // sahneler arasında yumuşak geçiş
  };
  const ayar = await kodlayiciSec(W, H);
  if (ayar) {
    const kareler = []; let avcC = null, hata = null;
    const kod = new VideoEncoder({
      output: (p, m) => { const c = m?.decoderConfig?.description; if (c) avcC = new Uint8Array(c.buffer ? c.buffer.slice(c.byteOffset, c.byteOffset + c.byteLength) : c.slice(0)); const veri = new Uint8Array(p.byteLength); p.copyTo(veri); kareler.push({ veri, anahtar: p.type === 'key', zaman: Math.round(p.timestamp * FPS / 1e6) }); },
      error: h => { hata = h; },
    });
    try {
      kod.configure(ayar);
      const n = Math.round(toplam * FPS);
      for (let i = 0; i < n; i++) {
        if (dur?.()) return null;
        if (hata) throw hata;
        ciz(i / FPS);
        const kare = new VideoFrame(tuval, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        kod.encode(kare, { keyFrame: i % (FPS * 2) === 0 }); kare.close();
        if (i % 5 === 0) ilerleme?.(i / n);
        do await nefes(); while (kod.encodeQueueSize > 6 && !hata && !dur?.());
      }
      await kod.flush();
      if (hata) throw hata;
      if (!avcC || kareler.length !== n) throw new Error('Video sıkıştırılamadı');
      return { blob: new Blob(mp4({ en: W, boy: H, fps: FPS, avcC, kareler }), { type: 'video/mp4' }), uzanti: 'mp4', sure: toplam };
    } finally { if (kod.state !== 'closed') kod.close(); }
  }
  // Yedek yol: ekran gerçek zamanda kaydedilir
  const tur = typeof MediaRecorder === 'undefined' || !tuval.captureStream ? null : ['video/mp4;codecs=avc1.640028', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm'].find(x => MediaRecorder.isTypeSupported(x));
  if (!tur) throw new Error('Bu tarayıcı video kaydını desteklemiyor');
  const parcalar = [], k = new MediaRecorder(tuval.captureStream(FPS), { mimeType: tur, videoBitsPerSecond: 8e6 });
  k.ondataavailable = e => { if (e.data.size) parcalar.push(e.data); };
  const bitti = new Promise(f => { k.onstop = f; });
  ciz(0); k.start(1000);
  const basla = performance.now();
  for (let t = 0; t < toplam && !dur?.(); t = (performance.now() - basla) / 1000) { ciz(t); ilerleme?.(t / toplam); await new Promise(f => setTimeout(f, 1000 / FPS / 2)); }
  k.stop(); await bitti;
  return dur?.() ? null : { blob: new Blob(parcalar, { type: tur.split(';')[0] }), uzanti: tur.startsWith('video/mp4') ? 'mp4' : 'webm', sure: toplam };
}
