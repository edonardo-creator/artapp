// 3B sahne: çizim, seçim ve sürükleme. Sahne kökü milimetre ölçeğindedir (0.001).
import { altiDolu } from './led.js';
import { adimAt, baslangic, engeller, gozYuksekligi, HIZ } from './yuruyus.js';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { parcalar, TANIM, TEZGAH_K, TEZGAH_TASMA, KAPAK_K, aksesuarBagla, MOBILYA, tezgahUstuMu } from './moduller.js';
import { gizliMi, arkaKapi } from './gizlikapi.js';
import { donusum, yerelKutu, yon, kutu, engelMi, xEksenli, DUVAR_LISTE } from './yerlesim.js';
import { kertilmisParcalar, cikar, kertmePayi } from './kertme.js';
import { TEZGAH_RESIMLI, tezgahSecimi } from './tezgahkatalog.js';
import { dekorUret } from './dekor.js';
import { fayansAyari, fayansYuzeyleri } from './fayans.js';
import { tezgahArasi, tezgahlar, parcaRengi, parcaTabanRengi, koyult, adaEkleri, supurgelikler, tezgahSupurgelikleri, tezgahDamlaliklari, delikliDikler } from './ortak.js';
import { malzemeRenkten, malzemeDokusu, dokuYerlesimi } from './malzemeler.js';
import { planAyari } from './kesimplan.js';
import { damarGruplari } from './damar.js';
import { desenTuvali, desenVar } from './desen-ciz.js';
import { taclar, tacKutulari } from './tac.js';
import { kulpAgi } from './kulpmodel.js';
import { kabartmaHaritasi } from './kapakkabartma.js';
import { kulpSatiri, kulpBilgisi, kulpParcaliMi } from './kulplar.js';
import { cikisYuzeyi, yuzeyKoseleri, yuzeyMi } from './gorunurluk.js';
import { olc, birimMetin } from './birim.js';
import { yakalamaListesi, kutuYakalama, yapistir } from './miknatis.js';
import { golaKutulari, kendinBicimi, oyukluBicim } from './kulpsuz.js';
import { ozelBicim } from './ozelkapak.js';

// Ton eğrisi: orta tonlar ve renkler olduğu gibi kalır (beyaz kapak beyaz, seçilen lake kendi renginde görünür), yalnız çok parlak yerler yumuşatılır.
// Khronos PBR Neutral yönteminin aynısıdır; three.js'in "özel eğri" yerine konur.
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float x = min( color.r, min( color.g, color.b ) ), kay = x < 0.04 ? 0.5 * x - 6.25 * x * x : 0.01;
  color -= kay;
  float tepe = max( color.r, max( color.g, color.b ) ), bas = 0.76;
  if ( tepe < bas ) return color;
  float d = 1.0 - bas, yeni = 1.0 - d * d / ( tepe + d - bas );
  color *= yeni / tepe;
  return mix( color, vec3( yeni ), 1.0 - 1.0 / ( 0.15 * ( tepe - yeni ) + 1.0 ) );
}`);

// Beyazın bu eğriden sonraki ekran değeri (0–1)
const tonBeyaz = pozlama => { const x = pozlama - 0.01, l = x < 0.76 ? x : 1 - 0.0576 / (x + 0.24 - 0.76); return l <= 0.0031308 ? l * 12.92 : 1.055 * l ** (1 / 2.4) - 0.055; };

const KUTU = new THREE.BoxGeometry(1, 1, 1);
const KENAR = new THREE.EdgesGeometry(KUTU);
const YUZEY_MAT = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.16, depthWrite: false }); // seçili duvarın ve tavanın örtüsü
const SIL = new THREE.CylinderGeometry(0.5, 0.5, 1, 28);
// Birim çeyrek daire dilimi: planda +x/+z çeyreği, yarıçap 1, yükseklik y 0..1
const CEYREK = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(1, 0); s.absarc(0, 0, 1, 0, Math.PI / 2, false); s.lineTo(0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false, curveSegments: 20 });
  g.rotateX(Math.PI / 2); g.translate(0, 1, 0);
  return g;
})();
const CEYREK_KENAR = new THREE.EdgesGeometry(CEYREK, 35);
// Aynalı çeyrek (-x tarafı). Eksi ölçek yerine ayrı geometri: eksi ölçekli ağlar tıklamayla seçilemiyor.
const CEYREK_AYNA = (() => {
  const g = CEYREK.clone().toNonIndexed();
  g.scale(-1, 1, 1);
  for (const ad of ['position', 'normal', 'uv']) { // üçgen yönünü geri çevir
    const a = g.getAttribute(ad);
    if (!a) continue;
    const n = a.itemSize, d = a.array;
    for (let i = 0; i < d.length; i += 3 * n) {
      for (let j = 0; j < n; j++) { const t = d[i + n + j]; d[i + n + j] = d[i + 2 * n + j]; d[i + 2 * n + j] = t; }
    }
    a.needsUpdate = true;
  }
  return g;
})();
const CEYREK_AYNA_KENAR = new THREE.EdgesGeometry(CEYREK_AYNA, 35);

// Gerçekçi görünümde ön yüzler (kapak, tezgah, cihaz, kulp) keskin köşeli kutu yerine kenarları hafif yuvarlatılmış
// kutuyla çizilir: kenarlar ışığı yakalar, kapak araları gerçek mobilyadaki gibi okunur. Geometri gerçek ölçüde
// (mm) üretilir ve ölçüye göre önbellekte tutulur.
const yuvarlakOnbellek = new Map();
const kutuGeo = new WeakSet(); // yuvarlatılmış kutu geometrileri (fotoğraf dökümünde kutu sayılır)
function yuvarlakKutu(sx, sy, sz, r) {
  const yuv = v => Math.round(v * 2) / 2;
  sx = yuv(sx); sy = yuv(sy); sz = yuv(sz);
  r = Math.min(r, sx / 2 - 0.05, sy / 2 - 0.05, sz / 2 - 0.05);
  const anahtar = sx + '|' + sy + '|' + sz + '|' + r;
  let g = yuvarlakOnbellek.get(anahtar);
  if (g) return g;
  if (yuvarlakOnbellek.size > 1500) { for (const e of yuvarlakOnbellek.values()) e.dispose(); yuvarlakOnbellek.clear(); }
  const n = 5; // her kenarda 5 dilim: ortadaki düz yüz, yanlardaki ikişer dilim yuvarlatma
  g = new THREE.BoxGeometry(1, 1, 1, n, n, n).toNonIndexed();
  const pos = g.attributes.position, nor = g.attributes.normal, uv = g.attributes.uv;
  const yari = new THREE.Vector3(sx / 2 - r, sy / 2 - r, sz / 2 - r), hs = 0.5 / n, yuzKose = pos.count / 6;
  const p = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i);
    v.set(p.x - Math.sign(p.x) * hs, p.y - Math.sign(p.y) * hs, p.z - Math.sign(p.z) * hs).normalize();
    const X = yari.x * Math.sign(p.x) + v.x * r, Y = yari.y * Math.sign(p.y) + v.y * r, Z = yari.z * Math.sign(p.z) + v.z * r;
    pos.setXYZ(i, X, Y, Z); nor.setXYZ(i, v.x, v.y, v.z);
    const yuz = Math.floor(i / yuzKose); // 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z: doku yüzün tamamına yayılır
    if (yuz < 2) uv.setXY(i, 0.5 + (yuz === 0 ? -1 : 1) * Z / sz, 0.5 + Y / sy);
    else if (yuz < 4) uv.setXY(i, 0.5 + X / sx, 0.5 + (yuz === 2 ? -1 : 1) * Z / sz);
    else uv.setXY(i, 0.5 + (yuz === 4 ? 1 : -1) * X / sx, 0.5 + Y / sy);
  }
  g.computeBoundingBox(); g.computeBoundingSphere();
  kutuGeo.add(g);
  yuvarlakOnbellek.set(anahtar, g);
  return g;
}
const doluMod = () => durum.mod === 'kati' || durum.mod === 'gercek';

// Kutu listesinden tek geometri: [x, y, z, sx, sy, sz, ...]. Kapak süslemeleri (çıta, kafes, kemer noktaları) tek tek ağ yerine
// malzeme başına tek ağ olarak çizilir; yüzlerce küçük kutu tek çizim çağrısına iner.
const KUTU_YUZ = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function kutulardanGeo(a) {
  const n = a.length / 6, pos = new Float32Array(n * 72), nor = new Float32Array(n * 72), uv = new Float32Array(n * 48), ix = new Uint32Array(n * 36);
  for (let b = 0; b < n; b++) {
    const x = a[b * 6], y = a[b * 6 + 1], z = a[b * 6 + 2], c = [a[b * 6 + 3], a[b * 6 + 4], a[b * 6 + 5]];
    KUTU_YUZ.forEach((nr, f) => {
      const e = nr[0] ? 0 : nr[1] ? 1 : 2, u = (e + 1) % 3, v = (e + 2) % 3, poz = nr[e] > 0;
      for (let k = 0; k < 4; k++) {
        const q = [0, 0, 0], o = (b * 24 + f * 4 + k) * 3;
        q[e] = poz ? c[e] : 0; q[u] = k === 1 || k === 2 ? c[u] : 0; q[v] = k >= 2 ? c[v] : 0;
        pos[o] = x + q[0]; pos[o + 1] = y + q[1]; pos[o + 2] = z + q[2];
        nor[o] = nr[0]; nor[o + 1] = nr[1]; nor[o + 2] = nr[2];
      }
      const t = b * 24 + f * 4, i = (b * 6 + f) * 6;
      if (poz) { ix[i] = t; ix[i + 1] = t + 1; ix[i + 2] = t + 2; ix[i + 3] = t; ix[i + 4] = t + 2; ix[i + 5] = t + 3; }
      else { ix[i] = t; ix[i + 1] = t + 2; ix[i + 2] = t + 1; ix[i + 3] = t; ix[i + 4] = t + 3; ix[i + 5] = t + 2; }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(new THREE.BufferAttribute(ix, 1));
  return g;
}

// Kesiti verilmiş parçanın ağı (golalı yan panel, kendinden kulplu kapak). b: kulpsuz.js biçimi; W × H × K: parçanın tam ölçüsü.
// Doku koordinatı kutudaki gibi parçanın bütününe göredir: katalog malzemesi kesik kenarda kaymaz.
const EKSEN_NO = { x: 0, y: 1, z: 2 };
function bicimGeo(b, W, H, K) {
  const [a, c] = b.eksenler.map(e => EKSEN_NO[e]), u = EKSEN_NO[b.uzat], tam = [W, H, K], pos = [], nor = [], uv = [];
  const ucgen = (p, n) => { // köşe sırası yüzün dışa bakan yönüne göre düzeltilir
    const [p0, p1, p2] = p, e1 = p1.map((v, i) => v - p0[i]), e2 = p2.map((v, i) => v - p0[i]);
    const yon = (e1[1] * e2[2] - e1[2] * e2[1]) * n[0] + (e1[2] * e2[0] - e1[0] * e2[2]) * n[1] + (e1[0] * e2[1] - e1[1] * e2[0]) * n[2];
    const m = n.map(Math.abs), ana = m[2] >= m[0] && m[2] >= m[1] ? [0, 1] : m[0] >= m[1] ? [2, 1] : [0, 2];
    for (const q of yon > 0 ? [p0, p1, p2] : [p0, p2, p1]) { pos.push(...q); nor.push(...n); uv.push(q[ana[0]] / tam[ana[0]], q[ana[1]] / tam[ana[1]]); }
  };
  const nokta = ([s, t], w) => { const q = [0, 0, 0]; q[a] = s; q[c] = t; q[u] = w; return q; };
  const v2 = l => l.map(p => new THREE.Vector2(p[0], p[1])), delikler = (b.delikler || []).map(d => [...d]), dis = v2(b.nokta), halka = delikler.map(v2), hepsi = [b.nokta, ...delikler].flat(); // delikler: içinden kesilen boşluklar (camlı kapak)
  for (const f of THREE.ShapeUtils.triangulateShape(dis, halka))
    for (const [w, y] of [[0, -1], [b.boy, 1]]) { const n = [0, 0, 0]; n[u] = y; ucgen(f.map(i => nokta(hepsi[i], w)), n); }
  for (const N of [b.nokta, ...delikler]) { const sahteAlan = N.reduce((t, p, i) => { const q = N[(i + 1) % N.length]; return t + p[0] * q[1] - q[0] * p[1]; }, 0) * (N === b.nokta ? 1 : -1); N.forEach((p, i) => {
    const q = N[(i + 1) % N.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), s = sahteAlan > 0 ? 1 : -1, n = [0, 0, 0];
    n[a] = s * (q[1] - p[1]) / L; n[c] = -s * (q[0] - p[0]) / L;
    const A = nokta(p, 0), B = nokta(q, 0), C = nokta(q, b.boy), E = nokta(p, b.boy);
    ucgen([A, B, C], n); ucgen([A, C, E], n);
  }); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  return g;
}
// Biçimli parçayı yerine koyar. yon: ön yüzünün baktığı taraf ('z', yana bakanda 'x+' ya da 'x-'); (x, y, z) parçanın sınır kutusunun köşesi
function bicimEkle(grup, b, par, yon, x, y, z, malzeme, kenarMat) {
  const yana = yon !== 'z', W = yana ? par.sz : par.sx, K = yana ? par.sx : par.sz, geo = bicimGeo(b, W, par.sy, K), ag = new THREE.Mesh(geo, malzeme);
  gecici.push(geo);
  if (yon === 'x+') { ag.rotation.y = Math.PI / 2; ag.position.set(x, y, z + W); }
  else if (yon === 'x-') { ag.rotation.y = -Math.PI / 2; ag.position.set(x + K, y, z); }
  else ag.position.set(x, y, z);
  ag.castShadow = ag.receiveShadow = doluMod();
  ag.userData.kutular = b.kutular.flat(); ag.userData.bicim = true; // fotoğraf dökümü kutuları buradan okur
  grup.add(ag);
  if (kenarMat) {
    const kg = new THREE.EdgesGeometry(geo, b.kenarAci || 1); gecici.push(kg);
    const l = new THREE.LineSegments(kg, kenarMat);
    l.position.copy(ag.position); l.rotation.copy(ag.rotation); l.raycast = () => {};
    grup.add(l);
  }
  return ag;
}
// Parçanın kutudan farklı biçimi: golalı yan panel ve dikme (oyuk), kendinden kulplu kapak (kendin). Kolon için kertilmiş ya da kabartmalı parçada yoktur.
const boslukBicim = par => { // içinden boşluk kesilmiş levha (hayvan geçişi, mama kabı deliği)
  const ince = Math.min(par.sx, par.sy, par.sz), [e, u, L, H] = par.sz === ince ? [['x', 'y'], 'z', par.sx, par.sy] : par.sx === ince ? [['z', 'y'], 'x', par.sz, par.sy] : [['x', 'z'], 'y', par.sx, par.sz];
  const kutular = [], ekle = (a0, a1, b0, b1) => { if (a1 - a0 < 0.5 || b1 - b0 < 0.5) return; const s = { x: 0, y: 0, z: 0 }, g = { x: ince, y: ince, z: ince }; s[e[0]] = a0; s[e[1]] = b0; g[e[0]] = a1 - a0; g[e[1]] = b1 - b0; kutular.push([s.x, s.y, s.z, g.x, g.y, g.z]); };
  const hatlar = par.bosluk.map(b => b.hat), bs = [0, H]; for (const h of hatlar) for (const p of h) bs.push(p[1]); const v = [...new Set(bs.map(x => Math.round(x)))].sort((a, b) => a - b);
  for (let i = 0; i < v.length - 1; i++) { // fotoğraf ve döküm için şerit şerit kutular
    const c = (v[i] + v[i + 1]) / 2, d = []; for (const h of hatlar) { const k = []; h.forEach((p, j) => { const q = h[(j + 1) % h.length]; if ((p[1] > c) !== (q[1] > c)) k.push(p[0] + (q[0] - p[0]) * (c - p[1]) / (q[1] - p[1])); }); if (k.length > 1) d.push([Math.min(...k), Math.max(...k)]); }
    let a = 0; for (const [p, q] of d.sort((x, y) => x[0] - y[0])) { ekle(a, p, v[i], v[i + 1]); a = q; } ekle(a, L, v[i], v[i + 1]);
  }
  return { eksenler: e, uzat: u, boy: ince, nokta: [[0, 0], [L, 0], [L, H], [0, H]], delikler: hatlar, kutular, kenarAci: 20 };
};
const parcaBicimi = par => par.sekil || par.kert ? null
  : par.bosluk ? { b: boslukBicim(par), yon: 'z' }
  : par.ozel?.dolgu === 'cam' ? { b: par.bakis ? ozelBicim(par.ozel, par.sz, par.sy, par.sx) : ozelBicim(par.ozel, par.sx, par.sy, par.sz), yon: par.bakis || 'z' }
  : par.oyuk ? { b: par.oyuk.yon === 'z' ? oyukluBicim(par.oyuk.l, par.sz, par.sy, par.sx) : oyukluBicim(par.oyuk.l, par.sx, par.sy, par.sz), yon: par.oyuk.yon }
  : par.kendin && !par.kabartma ? { b: par.bakis ? kendinBicimi(par.kendin, par.sz, par.sy, par.sx) : kendinBicimi(par.kendin, par.sx, par.sy, par.sz), yon: par.bakis || 'z' } : null;

let kirli = true; // bir sonraki karede yeniden çizim gerekli mi
const gecici = [];
// Lamba tipi: [gündüz şiddeti, akşam şiddeti, erişim (m)]
const ISIKLAR = { sarkit: [0.8, 2.4, 5], spot: [0.25, 0.9, 4.5], plafonyer: [1.2, 4.5, 7] };
let hemi, gunesIsik, dolguIsik, ortamTex;
const LED_MAT =new THREE.MeshBasicMaterial({ color: '#fff1c8' });
let VURGU = 0x1f7ae0; // seçili modülün çerçeve rengi: arayüz temasının vurgu rengi (vurguRengi ile verilir)
const UYARI = 0xd93a3a;
export function vurguRengi(hex) { const c = new THREE.Color(hex); VURGU = c.getHex(); kirli = true; }

let renderer, scene, cam, ortho, aktifKam, controls, kok, cb;
let durum = { mod: 'kati', kapakGizle: false };
// Aksesuar oynatma: çekilen, inen ve dönen parçalar sırayla açılıp kapanır (dolapta bir seferde bir ürün). hareketler: son çizimdeki hareketli gruplar
let oynuyor = false, oynatSure = 0, hareketler = [];
const ADIM = 3.4, ACILMA = 1.2, BEKLEME = 1, yumusak = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
function hareketYaz(h, acik) { // acik: 0 kapalı, 1 sonuna kadar açık
  const { gr, hg } = h, [a, b] = hg.t || [0, 1], s = yumusak((acik - a) / (b - a)), p = hg.don?.p || [0, 0, 0], dur = oynuyor ? 1 : hg.dur ?? 1;
  gr.position.set(...[0, 1, 2].map(i => p[i] + (hg.ek ? hg.ek[i] * s * dur : 0)));
  if (hg.don) gr.rotation[hg.don.eksen] = hg.don.aci * s;
}
function hareketKur() { // her dolabın ürünleri sıraya girer; kapaklar görünüyorsa önce açılır ve açık kalır
  const dolap = new Map();
  for (const h of hareketler) if (!h.kapak) { const l = dolap.get(h.m) || dolap.set(h.m, []).get(h.m); if (!l.includes(h.hg.oge)) l.push(h.hg.oge); }
  for (const h of hareketler) if (!h.kapak) { const l = dolap.get(h.m); h.no = l.indexOf(h.hg.oge); h.n = l.length; }
}
function hareketIlerle() {
  const sure = oynatSure - 0.3;
  for (const h of hareketler) {
    if (h.kapak) { hareketYaz(h, Math.max(0, Math.min(1, sure / 1.1))); continue; }
    const tur = Math.max(h.n, 1) * ADIM + 0.6, t = sure - (h.kapakli ? 0.9 : 0) < 0 ? 0 : ((sure - (h.kapakli ? 0.9 : 0)) % tur) - h.no * ADIM;
    hareketYaz(h, t <= 0 ? 0 : t < ACILMA ? t / ACILMA : t < ACILMA + BEKLEME ? 1 : Math.max(0, 1 - (t - ACILMA - BEKLEME) / ACILMA));
  }
}
// Oynatmayı başlatır ya da durdurur; ana.js ardından çizimi yeniler (gruplar çizimde kurulur)
// ---- Odada yürüyerek gezme (yuruyus.js): kamera göz hizasında; dokunulan kapak ve çekmece açılıp kapanır, zemine dokununca oraya yürünür ----
let yuru = null; // { x, z, goz, yon, egim, tus, hedef, engel, once }
const acikParca = new Map(); // parça anahtarı → açıklık 0..1; hedefi yuru.acik kümesi söyler
const parcaAd = h => h.m + '|' + (h.hg.oge ?? '') + '|' + (h.hg.ad ?? '');
export const yuruyor = () => !!yuru;
export function yuruBasla() { if (yok || !proje) return false;
  const once = bakisAl(), goz = gozYuksekligi(proje);
  yuru = { ...baslangic(proje, goz), goz, egim: -0.12, tus: new Set(), hedef: null, engel: engeller(proje, goz), once, acik: new Set(), son: 0 };
  acikParca.clear(); aktifKam = cam; controls.enabled = false; cam.up.set(0, 1, 0); cam.fov = cam.aspect < 1 ? 74 : 62; cam.updateProjectionMatrix(); kirli = true;
  return true;
}
export function yuruBitir() { if (!yuru) return;
  const { once } = yuru; yuru = null; acikParca.clear(); controls.enabled = true;
  if (!once || !bakisKoy(once)) kamera('3b');
}
export function yuruTus(ad, basili) { if (!yuru) return; if (basili) { yuru.tus.add(ad); yuru.hedef = null; } else yuru.tus.delete(ad); }
export const yuruYeri = () => yuru && { x: Math.round(yuru.x), z: Math.round(yuru.z), yon: yuru.yon, goz: yuru.goz, acik: yuru.acik.size };
function yuruIlerle(simdi) {
  const y = yuru, dt = Math.min(0.06, (simdi - (y.son || simdi)) / 1000), t = y.tus; y.son = simdi;
  let oynadi = y.dondu; y.dondu = false;
  const don = (t.has('sola') ? 1 : 0) - (t.has('saga') ? 1 : 0), ileri = (t.has('ileri') ? 1 : 0) - (t.has('geri') ? 1 : 0), yan = (t.has('yansag') ? 1 : 0) - (t.has('yansol') ? 1 : 0), hiz = HIZ * (t.has('hizli') ? 2 : 1) * dt;
  if (don) { y.yon += don * 1.6 * dt; oynadi = true; }
  if (y.hedef) {
    const dx = y.hedef[0] - y.x, dz = y.hedef[1] - y.z, u = Math.hypot(dx, dz), a = Math.min(u, HIZ * 1.3 * dt);
    if (u < 20) y.hedef = null; else if (a > 0) { const n = adimAt(y.x, y.z, dx / u * a, dz / u * a, proje.oda, y.engel); if (Math.hypot(n[0] - y.x, n[1] - y.z) < a * 0.2) y.hedef = null; [y.x, y.z] = n; oynadi = true; }
  }
  if (ileri || yan) {
    const s = Math.sin(y.yon), c = Math.cos(y.yon), b = Math.hypot(ileri, yan);
    [y.x, y.z] = adimAt(y.x, y.z, (s * ileri - c * yan) / b * hiz, (c * ileri + s * yan) / b * hiz, proje.oda, y.engel); oynadi = true;
  }
  for (const h of hareketler) {
    const ad = parcaAd(h), hedef = y.acik.has(ad) ? 1 : 0, v = acikParca.get(ad) || 0;
    if (Math.abs(v - hedef) < 1e-4) continue;
    h.yeni = hedef > v ? Math.min(1, v + dt / 0.7) : Math.max(0, v - dt / 0.7); hareketYaz(h, h.yeni); oynadi = true; renderer.shadowMap.needsUpdate = true;
  }
  for (const h of hareketler) if (h.yeni != null) { acikParca.set(parcaAd(h), h.yeni); delete h.yeni; }
  cam.position.set(y.x / 1000, y.goz / 1000, y.z / 1000);
  const c = Math.cos(y.egim); cam.lookAt(y.x / 1000 + Math.sin(y.yon) * c, y.goz / 1000 + Math.sin(y.egim), y.z / 1000 + Math.cos(y.yon) * c);
  controls.target.copy(cam.position).add(new THREE.Vector3(Math.sin(y.yon) * c, Math.sin(y.egim), Math.cos(y.yon) * c));
  return oynadi;
}
// Dokunulan parça: açılan kapak ya da çekmeceyse açılır, kapanır; zeminse oraya yürünür
function yuruDokun(e) {
  isin(e);
  for (const k of ray.intersectObjects(kok.children, true)) {
    if (k.object.isSprite || k.object.isLine) continue;
    if (k.object.userData.zemin) { yuru.hedef = [k.point.x * 1000, k.point.z * 1000]; return; }
    for (let o = k.object; o; o = o.parent) {
      const h = hareketler.find(q => q.gr === o);
      if (h) { const ad = parcaAd(h); if (yuru.acik.has(ad)) yuru.acik.delete(ad); else yuru.acik.add(ad); kirli = true; return; }
      if (o.userData.id) return;
    }
    return;
  }
}
export function aksesuarOynat(on) { oynuyor = !!on; oynatSure = 0; }
export const hareketSayisi = () => hareketler.length;
// Hareketli parçası olan dolaplar: [{ id, n (sırayla açılan parça), ogeler }]; sunum videosu için
export function hareketliModuller() {
  const d = new Map();
  for (const h of hareketler) if (!h.kapak) { const l = d.get(h.m) || d.set(h.m, []).get(h.m); if (!l.includes(h.hg.oge)) l.push(h.hg.oge); }
  return [...d].map(([id, ogeler]) => ({ id, n: ogeler.length, ogeler }));
}
let proje = null, secili = null, uyariSet = new Set();
const matOnbellek = new Map();
const ray = new THREE.Raycaster();
const fare = new THREE.Vector2();
let surukle = null;

// 3B çizim kurulamazsa (tarayıcıda WebGL kapalı) yok = true olur, sahne işlevleri boş döner; uygulamanın geri kalanı çalışır. Dönen: kuruldu mu
let yok = false;
export const ucBoyutYok = () => yok;
export function kur(canvas, geriCagri) {
  cb = geriCagri;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true }); }
  catch (h) { yok = true; console.warn('3B çizim açılamadı:', h.message); return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap; // gölge kenarı ışığın 'radius' değeriyle yumuşar
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.CustomToneMapping; // renkler olduğu gibi (yukarıdaki eğri)
  renderer.toneMappingExposure = 1;

  scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9ecef');
  // Ortam ışığı ve yansımalar için küçük bir stüdyo ortamı: açık bir kutu ve birkaç ışık paneli.
  // Parlak yüzeyler (tezgah, inox, cam) bunu yansıtır.
  {
    const ortam = new THREE.Scene();
    ortam.add(new THREE.Mesh(new THREE.BoxGeometry(10, 6, 10),
      new THREE.MeshBasicMaterial({ color: 0xb4b3b0, side: THREE.BackSide })));
    // şerit ışıklar: metal ve parlak yüzeylerde uzun, net yansıma çizgileri verir
    for (const [x, z, w, d] of [[-2.2, -3.5, 0.35, 5], [2.4, 3.2, 5, 0.3], [4.2, -1, 0.3, 4]]) {
      const serit = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 4.8), side: THREE.DoubleSide }));
      serit.position.set(x, 2.9, z); serit.rotation.x = Math.PI / 2; ortam.add(serit);
    }
    const panel = (x, y, z, w, h, renk, bak) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: renk, side: THREE.DoubleSide }));
      m.position.set(x, y, z); m.lookAt(...bak); ortam.add(m);
    };
    panel(0, -2.95, 0, 10, 10, 0x6e6860, [0, 0, 0]);    // koyu zemin: metal ve parlak kapakta alttan üste ton geçişi
    panel(0, 2.95, 0, 6, 6, 0xffffff, [0, 0, 0]);       // tavan ışığı
    panel(-4.9, 0.5, 0, 5, 3, 0xf0f4fb, [0, 0.5, 0]);   // soldan pencere ışığı
    panel(3, 0.5, 4.9, 4, 2.5, 0xfff8ec, [0, 0.5, 0]);  // önden sıcak dolgu
    const pmrem = new THREE.PMREMGenerator(renderer);
    ortamTex = pmrem.fromScene(ortam, 0.03).texture;
    scene.environment = ortamTex;
    pmrem.dispose();
  }
  cam = new THREE.PerspectiveCamera(42, 1, 0.05, 100);
  ortho = new THREE.OrthographicCamera(-3, 3, 3, -3, -50, 100);
  cam.layers.enable(1); ortho.layers.enable(1); ray.layers.enable(1); // 1: her şeyin üstünde duran yazı ve seçim çizgileri (biriktirBasla ayırır)
  aktifKam = cam;

  hemi = new THREE.HemisphereLight(0xffffff, 0xd6d3ce, 0.55); // ortam haritası da ışık verdiği için kısık
  scene.add(hemi);
  const gunes = gunesIsik = new THREE.DirectionalLight(0xfffaf3, 1.9);
  gunes.shadow.radius = 5;
  gunes.position.set(4, 7, 6);
  gunes.castShadow = true;
  gunes.shadow.mapSize.set(2048, 2048);
  Object.assign(gunes.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.5, far: 30 });
  gunes.shadow.bias = -0.0004;
  scene.add(gunes, gunes.target);
  const dolgu = dolguIsik = new THREE.DirectionalLight(0xf1f5ff, 0.45);
  dolgu.position.set(-5, 4, 3);
  dolgu.shadow.mapSize.set(2048, 2048); dolgu.shadow.radius = 9; dolgu.shadow.bias = -0.0005; dolgu.shadow.normalBias = 0.03;
  scene.add(dolgu, dolgu.target);

  kok = new THREE.Group();
  kok.scale.setScalar(0.001);
  scene.add(kok);

  controls = new OrbitControls(cam, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.12;
  controls.maxPolarAngle = Math.PI * 0.495;
  controls.minDistance = 0.6;
  controls.maxDistance = 25;

  canvas.style.touchAction = 'none';
  // Telefon: gölge haritası ve durgun karedeki üst örnekleme küçük tutulur (bellek ve pil)
  hafif = (navigator.maxTouchPoints || 0) > 0 && Math.min(screen.width, screen.height) <= 820;
  // Dokunmatik: ekrandaki parmaklar izlenir. Yakalama aşamasında dinlenir ki kamera denetiminden önce çalışsın:
  // ikinci parmak inince modül taşıma bırakılır, iki parmak görüşü yakınlaştırır ve kaydırır.
  canvas.parentElement?.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch' || e.target !== canvas) return;
    parmak.add(e.pointerId);
    if (parmak.size > 1 && surukle) {
      const s = surukle; surukle = null; controls.enabled = true;
      if (s.oynadi) cb.tasiBitti(s.id);
    }
  }, true);
  for (const ad of ['pointerup', 'pointercancel']) window.addEventListener(ad, e => parmak.delete(e.pointerId), true);
  canvas.addEventListener('pointerdown', bas);
  canvas.addEventListener('pointermove', oynat);
  canvas.addEventListener('pointerup', birak);
  canvas.addEventListener('pointercancel', birak);
  canvas.addEventListener('pointerleave', () => { if (yerOnizle) { cancelAnimationFrame(onizleKare); hayalet(null); } });

  const boyutla = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const onceki = cam.aspect;
    cam.aspect = w / h; cam.updateProjectionMatrix();
    // Dik (dar) çizim alanında odayı yatay görüş açısı sığdırır. Alanın boyu değişince (telefonda panel açılıp
    // kapanınca) kamera aynı oranda yaklaşır ya da uzaklaşır; oda ekranda aynı genişlikte kalır, küçülmez.
    if (proje && onceki !== cam.aspect) {
      const dusey = THREE.MathUtils.degToRad(cam.fov) / 2, sig = o => Math.sin(Math.min(dusey, Math.atan(Math.tan(dusey) * o)));
      const k = sig(onceki) / sig(cam.aspect);
      if (Math.abs(k - 1) > 0.01) {
        const v = cam.position.clone().sub(controls.target);
        v.setLength(Math.min(controls.maxDistance, Math.max(controls.minDistance, v.length() * k)));
        cam.position.copy(controls.target).add(v);
      }
    }
    orthoAyarla();
    kirli = true;
  };
  new ResizeObserver(boyutla).observe(canvas);
  boyutla();

  // Yalnızca bir şey değiştiğinde çizilir (kamera hareketi, yeni çizim, boyut değişimi, sunum dönüşü).
  // Boşta işlemci ve pil harcanmaz; gölge haritası da yalnızca sahne değişince yenilenir.
  renderer.shadowMap.autoUpdate = false;
  // Netlik: hareket sırasında ekran çözünürlüğünde, sahne durunca bir kez daha yüksek çözünürlükte (üst örnekleme)
  // çizilir; kenarlardaki tırtıklar ve ince çizgilerdeki kırılma kaybolur. En çok 9 milyon piksel.
  const tabanOran = Math.min(window.devicePixelRatio || 1, 2);
  let net = false, sonCizim = 0, hareketli = true, sonOynat = 0;
  const netOran = () => {
    const w = canvas.clientWidth || 1, h = canvas.clientHeight || 1;
    return Math.max(tabanOran, Math.min(hafif ? 2.5 : 3, tabanOran * (hafif ? 1.25 : 2), Math.sqrt((hafif ? 4e6 : 9e6) / (w * h))));
  };
  const oranKoy = o => { renderer.setPixelRatio(o); renderer.setSize(canvas.clientWidth, canvas.clientHeight, false); };
  const dongu = () => {
    if (renderde) { requestAnimationFrame(dongu); return; } // yüksek kalite görüntü alınırken ekran çizimi bekler
    const simdi = performance.now(), oynadi = yuru ? yuruIlerle(simdi) : controls.update();
    if (oynuyor && hareketler.length) { // sekme arkadayken geçen süre atlanır
      oynatSure += Math.min(0.25, (simdi - (sonOynat || simdi)) / 1000); sonOynat = simdi;
      hareketIlerle();
      renderer.shadowMap.needsUpdate = kirli = true;
    } else sonOynat = 0;
    if (oynadi || kirli || controls.autoRotate) {
      if (net) { oranKoy(tabanOran); net = false; }
      if (biriken) { biriken = 0; renderer.shadowMap.needsUpdate = true; }
      kirli = false;
      gorunurluk();
      renderer.render(scene, aktifKam);
      sonCizim = simdi;
      hareketli = true; cb.cizildi?.(oynadi || controls.autoRotate); // canlı fotoğraf: kamera oynadıysa ya da sahne değiştiyse fotoğraf geçersiz
    } else {
      if (durum.mod === 'gercek' && proje) { // sahne durunca aynı bakış üst üste biriktirilir: gölgeler yumuşar, kenarlar pürüzsüzleşir; dokunulduğu an bırakılır
        const son = hafif ? 12 : 32;
        if (biriken < son && !surukle && simdi - sonCizim > 160 && canvas.clientWidth && !document.hidden) {
          if (!biriken) {
            const o = Math.max(tabanOran, Math.min(netOran(), hafif ? tabanOran : Math.sqrt(3e6 / (canvas.clientWidth * canvas.clientHeight))));
            if (o > tabanOran + 0.1) { oranKoy(o); net = true; } // yazılar ve ince çizgiler de net
            gorunurluk(); biriktirBasla();
          }
          ornekCiz(biriken++); birikimGoster(biriken);
        }
      } else if (!net && !surukle && simdi - sonCizim > 220 && netOran() > tabanOran + 0.1 && canvas.clientWidth) {
        oranKoy(netOran()); net = true;
        gorunurluk();
        kareCiz();
      }
      if (hareketli && !surukle && simdi - sonCizim > 380) { hareketli = false; cb.durgun?.(); } // sahne durdu
    }
    requestAnimationFrame(dongu);
  };
  dongu();
  return true;
}

// Kamera bir duvarın belirgin biçimde arkasına geçince o duvarın dolapları da (duvarın kendisi gibi) gizlenir;
// böylece öndeki duvarın dolapları mutfağın içini kapatmaz. Plan görünüşünde uygulanmaz.
function gorunurluk() {
  if (!proje) return;
  const gizli = new Set();
  if (aktifKam === cam) {
    const W = proje.oda.w / 1000, D = proje.oda.d / 1000, H = proje.oda.h / 2000, c = cam.position;
    const bak = (ad, mx, mz, nx, nz) => {
      const vx = c.x - mx, vy = c.y - H, vz = c.z - mz, u = Math.hypot(vx, vy, vz) || 1;
      if ((vx * nx + vz * nz) / u > 0.5) gizli.add(ad); // yaklaşık 60°'den dik bakışta gizle; yandan bakışta görünür kalsın
    };
    bak('arka', W / 2, 0, 0, -1); bak('on', W / 2, D, 0, 1);
    bak('sol', 0, D / 2, -1, 0); bak('sag', W, D / 2, 1, 0);
  }
  // duvara asılı dekor (tablo, saat): kamera o duvarın arkasındaysa duvar görünmez, asılı eşya da havada kalmasın
  const W2 = proje.oda.w / 1000, D2 = proje.oda.d / 1000, k = aktifKam.position;
  const arkasinda = aktifKam === cam ? { arka: k.z < 0, on: k.z > D2, sol: k.x < 0, sag: k.x > W2 } : {};
  for (const o of kok.children) {
    const d = o.userData.duvar;
    if (d) o.visible = !gizli.has(d) && !(o.userData.asili && (arkasinda[d] || gizliKume.has('duvar:' + d)));
  }
}

// Müşteri gösterimi: çizim kilitlenir. Dokunma ve tıklama yalnızca görüşü çevirir; modül seçilmez, taşınmaz, yerleştirilmez.
let saltOkunur = false;
export function saltOku(acik) { if (yok) return null; saltOkunur = !!acik; if (saltOkunur) { surukle = null; controls.enabled = true; } }

// Sunum modu: kamera odanın çevresinde kendiliğinden döner
export function sunum(acik) { if (yok) return null;
  controls.autoRotate = acik;
  controls.autoRotateSpeed = 0.9;
}

function orthoAyarla() {
  if (!proje) return;
  const c = renderer.domElement, oran = c.clientWidth / Math.max(1, c.clientHeight);
  const yari = Math.max(proje.oda.d, proje.oda.w / oran) / 2000 * 1.12;
  ortho.left = -yari * oran; ortho.right = yari * oran; ortho.top = yari; ortho.bottom = -yari;
  ortho.updateProjectionMatrix();
}

// ---- Malzeme -----------------------------------------------------------------

// Desenler: açık zeminli gri tonlu dokular; malzeme rengiyle çarpılır, böylece renk seçimi korunur.
const desenOnbellek = {};
function desenTex(ad) {
  if (desenOnbellek[ad]) return desenOnbellek[ad];
  const c = document.createElement('canvas');
  c.width = c.height = 1024; // çizim 512'lik koordinatta yapılır, tuval iki kat çözünürlüktedir: yakından da net
  const g = c.getContext('2d');
  g.scale(2, 2);
  let s = ad.length * 9973 + 7;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  g.fillStyle = '#f7f5f1'; g.fillRect(0, 0, 512, 512);
  const damar = (n, a0, a1, kalin) => { // dikey ahşap damarı
    for (let i = 0; i < n; i++) {
      let x = rnd() * 512;
      g.strokeStyle = `rgba(70,45,20,${a0 + rnd() * a1})`; g.lineWidth = 0.6 + rnd() * kalin;
      g.beginPath(); g.moveTo(x, 0);
      for (let y = 64; y <= 512; y += 64) { x += (rnd() - 0.5) * 7; g.lineTo(x, y); }
      g.stroke();
    }
  };
  if (ad === 'camnervur') { // nervürlü cam: 12,5 mm'de bir dikey yiv (doku 100 mm'yi kaplar); yivin bir yanı parlar, öbür yanı gölgededir
    for (let i = 0; i < 8; i++) {
      const gr = g.createLinearGradient(i * 64, 0, (i + 1) * 64, 0);
      for (const [o, c2] of [[0, '#9aa3a8'], [0.18, '#c9d0d3'], [0.42, '#ffffff'], [0.62, '#ffffff'], [0.85, '#c3cace'], [1, '#9aa3a8']]) gr.addColorStop(o, c2);
      g.fillStyle = gr; g.fillRect(i * 64, 0, 64, 512);
    }
  } else if (ad === 'cambuzlu') { // buzlu cam: düzensiz, kırık buz parçacıkları (doku 220 mm'yi kaplar); kenarda dikiş olmasın diye taşan parçacık karşıda da çizilir
    g.fillStyle = '#dfe6e9'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 3 + rnd() * 9, a = rnd() * 6.283, acik = rnd() > 0.5;
      g.fillStyle = acik ? `rgba(255,255,255,${0.25 + rnd() * 0.5})` : `rgba(112,128,138,${0.08 + rnd() * 0.2})`;
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        if (x + dx < -12 || x + dx > 524 || y + dy < -12 || y + dy > 524) continue;
        g.beginPath(); for (let k = 0; k < 4; k++) { const u = a + k * 1.57, q = r * (0.45 + ((i * 7 + k * 13) % 10) / 14); g[k ? 'lineTo' : 'moveTo'](x + dx + Math.cos(u) * q, y + dy + Math.sin(u) * q); } g.closePath(); g.fill();
      }
    }
  } else if (ad === 'ahsap') {
    for (let i = 0; i < 12; i++) { g.fillStyle = `rgba(70,45,20,${0.03 + rnd() * 0.05})`; g.fillRect(rnd() * 512, 0, 10 + rnd() * 50, 512); }
    damar(230, 0.04, 0.17, 2.2);
  } else if (ad === 'mermer') {
    g.fillStyle = '#fcfcfb'; g.fillRect(0, 0, 512, 512);
    // bulutlu zemin: çok saydam, büyük lekeler
    for (let i = 0; i < 70; i++) {
      const x = rnd() * 512, y = rnd() * 512, r = 30 + rnd() * 110, gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, `rgba(120,126,138,${0.02 + rnd() * 0.035})`); gr.addColorStop(1, 'rgba(120,126,138,0)');
      g.fillStyle = gr;
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) { g.setTransform(2, 0, 0, 2, dx * 2, dy * 2); g.fillRect(x - r, y - r, 2 * r, 2 * r); }
    }
    // damarlar: çapraz akan, hafifçe kıvrılan, yer yer dallanan ince çizgiler; her birinin çevresinde yumuşak bir hale.
    // Doku kenarlarında dikiş olmasın diye her damar dokuz kaydırılmış kopyayla çizilir.
    const yollar = [];
    const damarYolu = (x, y, aci, adim, n, sapma) => {
      const yol = [[x, y]];
      for (let i = 0; i < n; i++) { aci += (rnd() - 0.5) * sapma; x += Math.cos(aci) * adim; y += Math.sin(aci) * adim; yol.push([x, y]); }
      return yol;
    };
    const ana = 0.9 + rnd() * 0.5; // damarların ortak akış yönü
    for (let i = 0; i < 7; i++) {
      const yol = damarYolu(rnd() * 512, rnd() * 512, ana + (rnd() - 0.5) * 0.5, 16, 34, 0.45);
      yollar.push({ yol, kalin: 0.7 + rnd() * 1.6, alfa: 0.16 + rnd() * 0.2 });
      for (let k = 4; k < yol.length; k += 5 + Math.floor(rnd() * 6)) { // dallar
        yollar.push({ yol: damarYolu(yol[k][0], yol[k][1], ana + (rnd() < 0.5 ? 1 : -1) * (0.5 + rnd() * 0.6), 9, 8 + Math.floor(rnd() * 10), 0.6), kalin: 0.4 + rnd() * 0.5, alfa: 0.08 + rnd() * 0.1 });
      }
    }
    g.lineCap = g.lineJoin = 'round';
    for (const { yol, kalin, alfa } of yollar) {
      for (const dx of [-512, 0, 512]) for (const dy of [-512, 0, 512]) {
        g.setTransform(2, 0, 0, 2, dx * 2, dy * 2);
        for (const [gen, a] of [[kalin * 9, alfa * 0.1], [kalin * 3.5, alfa * 0.25], [kalin, alfa]]) {
          g.strokeStyle = `rgba(92,98,110,${a})`; g.lineWidth = gen;
          g.beginPath(); g.moveTo(yol[0][0], yol[0][1]);
          for (let i = 1; i < yol.length; i++) g.lineTo(yol[i][0], yol[i][1]);
          g.stroke();
        }
      }
    }
    g.setTransform(2, 0, 0, 2, 0, 0);
  } else if (ad === 'parke') {
    const kol = 6, en = 512 / kol;
    for (let k = 0; k < kol; k++) {
      const kay = rnd() * 256;
      for (let y = -256 + kay; y < 512; y += 256) {
        g.fillStyle = `rgba(70,40,12,${rnd() * 0.16})`; g.fillRect(k * en, y, en, 256);
        g.strokeStyle = 'rgba(35,22,10,0.5)'; g.lineWidth = 1.5; g.strokeRect(k * en, y, en, 256);
      }
    }
    damar(150, 0.03, 0.1, 1.4);
  } else if (ad === 'karo') {
    g.fillStyle = '#fbfbfa'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(90,90,90,${rnd() * 0.035})`; g.fillRect(rnd() * 512, rnd() * 512, 20 + rnd() * 60, 20 + rnd() * 60); }
    g.strokeStyle = 'rgba(70,70,70,0.5)'; g.lineWidth = 5;
    for (const v of [0, 256, 512]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 512); g.moveTo(0, v); g.lineTo(512, v); g.stroke(); }
  }
  else if (ad === 'metro' || ad === 'fayans' || ad === 'mozaik' || ad === 'tugla') {
    // Karo örgüleri. Doku 600 mm'lik (tuğlada 750 mm) bir kareyi kaplar; derz açık gri.
    const [kol, sat, kaydir] = { metro: [4, 8, true], fayans: [3, 3, false], mozaik: [12, 12, false], tugla: [3, 10, true] }[ad];
    const en = 512 / kol, boy = 512 / sat, derz = ad === 'mozaik' ? 3 : ad === 'tugla' ? 6 : 4;
    g.fillStyle = ad === 'tugla' ? '#d9d6d0' : '#dcdcd8'; g.fillRect(0, 0, 512, 512);
    for (let r = 0; r < sat; r++) {
      const kay = kaydir && r % 2 ? en / 2 : 0;
      for (let k = -1; k <= kol; k++) {
        const ton = 247 + Math.round(rnd() * 8) - (ad === 'tugla' ? 10 + Math.round(rnd() * 14) : 0);
        g.fillStyle = `rgb(${ton},${ton},${ton - 2})`;
        g.fillRect(k * en + kay + derz / 2, r * boy + derz / 2, en - derz, boy - derz);
      }
    }
  } else if (ad === 'kagit') { // ince dikey çizgili duvar kağıdı
    g.fillStyle = '#fbfaf8'; g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 64) { g.fillStyle = 'rgba(60,60,70,0.10)'; g.fillRect(x, 0, 26, 512); g.fillStyle = 'rgba(60,60,70,0.16)'; g.fillRect(x + 40, 0, 3, 512); }
  } else if (ad === 'beton') { // brüt beton: bulutlu yüzey, kalıp derzleri
    g.fillStyle = '#eeeeec'; g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 420; i++) { g.fillStyle = `rgba(60,60,60,${rnd() * 0.05})`; g.beginPath(); g.arc(rnd() * 512, rnd() * 512, 6 + rnd() * 46, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(40,40,40,0.22)'; g.lineWidth = 2;
    for (const v of [0, 512]) { g.beginPath(); g.moveTo(v, 0); g.lineTo(v, 512); g.moveTo(0, v); g.lineTo(512, v); g.stroke(); }
  }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return (desenOnbellek[ad] = t);
}
const tekrar = v => Math.max(0.25, Math.round(v * 4) / 4);

// Katalogdan seçilmiş tezgah plakası: resmi bir kez yüklenir; 3B çizimde doku, fotoğrafta motorun resim dokusu (malzeme 18) olur.
// Resim gelene dek tezgah plakanın ortalama rengiyle düz çizilir; gelince sahne kendiliğinden yeniden kurulur.
let plakaSec = null, sonOps = null;
const plakaOnbellek = new Map();
// Doku kaydını (k) tuvalden doldurur: 3B dokusu ve fotoğraf motorunun piksel dizisi
function tuvaldenDoku(k, c) {
  try {
    const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data, o = new Uint8Array(c.width * c.height * 3);
    for (let i = 0, j = 0; i < d.length; i += 4) { o[j++] = d[i]; o[j++] = d[i + 1]; o[j++] = d[i + 2]; }
    k.veri = { w: c.width, h: c.height, d: o };
  } catch { /* piksel okunamadıysa fotoğrafta düz renk kullanılır */ }
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  k.tex = t; k.hazir = true;
}
// yedek: resim gelmezse (internetteki kopyada bağlantı yokken, henüz kaydedilmemiş resim) çağrılır
function resimYukle(k, yol, bitti, yedek) {
  const im = new Image();
  if (yedek) im.onerror = yedek;
  im.onload = () => {
    const c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
    c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0);
    tuvaldenDoku(k, c); bitti();
  };
  im.src = yol;
}
// Resim yoksa ya da gelmezse desen burada çizilir. Sırayla, çizimden hemen sonra: ekran donmasın, hepsi bitince sahne bir kez kurulsun.
const cizSira = [];
function desenCizdir(k, yap, bitti) {
  cizSira.push([k, yap]); if (cizSira.length > 1) return;
  const adim = () => { const [k2, y2] = cizSira[0], c = y2(); if (c) tuvaldenDoku(k2, c); cizSira.shift(); if (cizSira.length) setTimeout(adim, 0); else bitti(); };
  setTimeout(adim, 0);
}
// Modüle yüklenen cihaz fotoğrafı: kendi dokusuyla bir kez hazırlanır; gelene dek yüz düz renk kalır
const fotoOnbellek = new Map();
function cihazFoto(veri) {
  let k = fotoOnbellek.get(veri);
  if (k) return k;
  if (fotoOnbellek.size > 40) { for (const e of fotoOnbellek.values()) { e.tex?.dispose(); e.mal?.dispose(); } fotoOnbellek.clear(); }
  k = { tex: null, veri: null, hazir: false, mal: null, no: fotoOnbellek.size };
  fotoOnbellek.set(veri, k);
  resimYukle(k, veri, () => { k.mal = new THREE.MeshStandardMaterial({ map: k.tex, roughness: 0.35, metalness: 0.1 }); k.mal.userData.cihazFoto = k; if (proje && sonOps) ciz(proje, sonOps); });
  return k;
}
function plaka(id) {
  let k = plakaOnbellek.get(id);
  if (k) return k;
  k = { tex: null, veri: null, hazir: false };
  plakaOnbellek.set(id, k);
  const s = plakaSec?.id === id ? plakaSec : null, bitti = () => { if (proje && sonOps && plakaSec?.id === id) ciz(proje, sonOps); };
  const ciz = () => { if (s) desenCizdir(k, () => desenTuvali(id, s.olcek * 10, s.olcek * 5, false), bitti); };
  if (TEZGAH_RESIMLI) resimYukle(k, `img/tezgah/${id}.jpg`, bitti, ciz); else ciz();
  return k;
}

// Katalogdan seçilmiş gerçek malzeme (levha dekoru, tezgah, zemin, duvar): yüzeyin rengi malzemenin imza rengiyse dokusu kullanılır.
// Resim bir kez yüklenir; gelene dek yüzey imza rengiyle düz çizilir, gelince sahne kendiliğinden yeniden kurulur.
// veri: fotoğraf motoru için aynı resmin piksel dizisi.
const dokuOnbellek = new Map();
let damarYer = new Map(); // damar devamı seçiliyken kapağın bloktaki yeri: damarAn() → [u, v] mm
const damarAn = (id, x, y) => [id, Math.round(x), Math.round(y)].join('|');
let dokuSayac = 0; // çizim sırasında parça sayacı: aynı dokunun dolaptan dolaba farklı yerinden başlaması için
function gercekDoku(md) {
  let k = dokuOnbellek.get(md.id);
  if (k) return k;
  k = { tex: null, veri: null, hazir: false };
  dokuOnbellek.set(md.id, k);
  const bitti = () => { if (proje && sonOps) ciz(proje, sonOps); };
  const desenCiz = () => desenCizdir(k, () => desenTuvali(md.id, md.en, md.boy, md.damar === 'x'), bitti);
  if (md.cizim) desenCiz(); else resimYukle(k, malzemeDokusu(md), bitti, desenVar(md.id) ? desenCiz : null); // resim gelmezse yaklaşık desen çizilir
  return k;
}
// Gerçek malzemeli yüzeyin doku yerleşimi. u, v: yüzeyin iki kenarı (mm); damarYon: damarın uzanacağı kenar; kayma: dokunun
// başlangıç yeri (0–7); ton: koyulaştırma rengi. Malzeme dokusuzsa, resmi henüz gelmediyse ya da tel görünümde null döner.
function gmHazirla(md, uMm, vMm, damarYon = 'v', kayma = 0, ton = '') {
  if (!md || !md.dokulu || durum.mod === 'tel') return null;
  const k = gercekDoku(md);
  return k.hazir ? { md, k, kayma, ton, ...dokuYerlesimi(md, uMm, vMm, damarYon) } : null;
}
// Bir dolap parçasının gerçek malzemesi (varsa): doku, parçanın geniş yüzüne gerçek ölçüsünde oturur.
// Damar dik parçada (kapak, yan panel) düşey, yatay parçada (tabla, raf, tezgah) uzun kenar boyuncadır.
const DOKULU_MAT = new Set(['kapak', 'govde', 'baza', 'tezgah']);
function parcaDokusu(par, m) {
  if (!DOKULU_MAT.has(par.mat) || (par.mat === 'tezgah' && plakaSec)) return null;
  const md = malzemeRenkten(parcaTabanRengi(par, m, proje.renk));
  if (!md) return null;
  const ince = par.sx <= par.sy && par.sx <= par.sz ? 'x' : par.sy <= par.sz ? 'y' : 'z';
  const [u, v] = ince === 'x' ? [par.sz, par.sy] : ince === 'y' ? [par.sx, par.sz] : [par.sx, par.sy];
  const yer = par.mat === 'kapak' && ince === 'z' ? damarYer.get(damarAn(m.id, par.x, par.y)) : null;
  if (yer) { const g = gmHazirla(md, u, v, 'v', 0, par.ton ? koyult('#ffffff', par.ton) : ''); return g && { ...g, yer, ru: (g.don ? v : u) / md.en, rv: (g.don ? u : v) / md.boy }; } // damar devamı: doku bloğun sol altından gerçek ölçüsünde sürer
  const kayma = par.mat === 'kapak' ? dokuSayac++ % 8 : 0; // kapaklar birbirinin kopyası görünmesin; gövdede gerek yok
  return gmHazirla(md, u, v, ince === 'y' ? (par.sx >= par.sz ? 'u' : 'v') : 'v', kayma, par.ton ? koyult('#ffffff', par.ton) : '');
}

// Kavisli (çeyrek daire) parçanın gerçek malzemesi: yatay parçada (tabla, raf, tezgah) doku üst yüze, dik parçada (kavisli kapak,
// baza) kavis boyunca sarılır; damar dik parçada düşeydir.
function ceyrekDokusu(par, m) {
  if (!DOKULU_MAT.has(par.mat) || (par.mat === 'tezgah' && plakaSec)) return null;
  const md = malzemeRenkten(parcaTabanRengi(par, m, proje.renk));
  if (!md) return null;
  return par.h < Math.min(par.rx, par.rz) ? gmHazirla(md, par.rx, par.rz, 'u') : gmHazirla(md, Math.PI / 4 * (par.rx + par.rz), par.h, 'v');
}

// Cam yüzeyleri: [saydamsızlık, pürüzlülük, yansıma gücü]; desen: camnervur ve cambuzlu dokusu (desenTex), yinelenme aralığı (mm)
const CAM_YUZEY = { camnervur: [0.58, 0.18, 1.3], camsatina: [0.82, 0.82, 0.35], cambuzlu: [0.68, 0.45, 0.8] };
const CAM_ARALIK = { camnervur: 100, cambuzlu: 220 };
function camMat(renk, yuzey, gen, yuk) {
  const tur = 'cam' + yuzey, a = CAM_ARALIK[tur];
  if (yuzey === 'satina') renk = '#' + new THREE.Color(renk).lerp(new THREE.Color('#ffffff'), 0.35).getHexString(); // asitli cam sütlüdür
  return a ? mat(renk, tur, tur, Math.max(1, Math.round(gen / a)), tur === 'camnervur' ? 1 : Math.max(1, Math.round(yuk / a))) : mat(renk, tur);
}
function mat(renk, tur, desen, ru = 1, rv = 1, gm = null) {
  let plk = null;
  if (gm) { renk = gm.ton || '#ffffff'; desen = `doku:${gm.md.id}:${gm.don ? 1 : 0}:${gm.yer ? 'd' + gm.yer.map(Math.round).join(',') : gm.kayma}`; ru = gm.ru; rv = gm.rv; } // gerçek malzeme: renk dokudan gelir
  else if (tur === 'tezgah' && plakaSec && durum.mod !== 'tel') { // katalog plakası: renk dokudan gelir; resim 'olcek' cm genişliği, yarısı kadar derinliği kaplar
    const k = plaka(plakaSec.id);
    if (k.hazir) {
      plk = k; renk = '#ffffff'; desen = `plaka:${plakaSec.id}:${plakaSec.parlak ? 1 : 0}`;
      ru = Math.max(0.05, Math.round(ru * 1200 / (plakaSec.olcek * 10) * 20) / 20); rv = Math.max(0.05, Math.round(rv * 1200 / (plakaSec.olcek * 5) * 20) / 20);
    } else desen = 'duz';
  }
  const d = desen && desen !== 'duz' && durum.mod !== 'tel' ? desen : '';
  const anahtar = [renk, tur, durum.mod, d, d ? ru : 1, d ? rv : 1].join('|');
  let m = matOnbellek.get(anahtar);
  if (m) return m;
  if (matOnbellek.size > 600) { // renk sürüklerken biriken malzemeleri boşalt
    for (const e of matOnbellek.values()) { e.map?.dispose(); e.dispose(); }
    matOnbellek.clear();
  }
  const metal = tur === 'inox' || tur === 'kulp' || tur === 'krom';
  // Pürüzlülük yüzeye göre: tezgah ve siyah cam parlak, kapak yarı mat, gövde mat
  const puruz = tur === 'krom' ? 0.08 : metal ? 0.28 : tur === 'siyah' ? 0.12 : tur === 'tezgah' ? 0.22 : tur === 'kapak' ? 0.48
    : tur === 'arasi' ? 0.3 : tur === 'ayna' ? 0.03 : 0.75;
  if (durum.mod === 'gercek') {
    // Gerçekçi görünüm: fiziksel malzeme. Lake kapak ve taş tezgahta ince bir vernik katı, metalde daha net yansıma,
    // desenli yüzeylerde dokunun kabartması.
    m = new THREE.MeshPhysicalMaterial({
      color: renk, metalness: tur === 'ayna' ? 1 : metal ? 0.92 : 0,
      roughness: tur === 'krom' ? 0.05 : metal ? 0.24 : tur === 'siyah' ? 0.07 : tur === 'tezgah' ? 0.2 : tur === 'kapak' ? (d === 'ahsap' ? 0.6 : 0.4) : tur === 'arasi' ? 0.22 : tur === 'ayna' ? 0.02 : tur === 'seramik' ? 0.25 : tur === 'koyu' ? 0.5 : 0.72,
      clearcoat: tur === 'tezgah' ? 0.55 : tur === 'siyah' ? 1 : tur === 'kapak' && d !== 'ahsap' ? 0.22 : tur === 'arasi' || tur === 'seramik' ? 0.5 : 0,
      clearcoatRoughness: tur === 'siyah' ? 0.04 : 0.2,
      envMapIntensity: tur === 'ayna' ? 1.4 : tur === 'krom' ? 1.9 : metal ? 1.35 : tur === 'siyah' ? 1.2 : tur === 'tezgah' || tur === 'arasi' ? 0.8 : tur === 'kapak' ? 0.55 : 0.4,
    });
    if (tur === 'inox') { m.anisotropy = 0.75; m.anisotropyRotation = Math.PI / 2; m.roughness = 0.36; m.envMapIntensity = 1.15; } // fırçalı çelik: yansıma fırça izine dik yayılır
  } else {
    m = new THREE.MeshStandardMaterial({
      color: renk, roughness: puruz, metalness: tur === 'ayna' ? 1 : metal ? 0.75 : 0,
      envMapIntensity: tur === 'ayna' ? 1.3 : metal ? 1.1 : 0.75,
    });
  }
  if (gm) { // katalogdan gerçek malzeme: doku gerçek ölçüsünde; parlak yüzeyde vernikli ve net yansımalı, matta yumuşak
    const t = gm.k.tex.clone(); t.center.set(0.5, 0.5); t.rotation = gm.don ? Math.PI / 2 : 0; t.repeat.set(ru, rv);
    if (gm.yer) { const [u0, v0] = gm.yer; if (gm.don) t.offset.set((v0 / gm.md.en + ru / 2 - 0.5) % 1, (-u0 / gm.md.boy - rv / 2 - 0.5) % 1); else t.offset.set((u0 / gm.md.en + ru / 2 - 0.5) % 1, (v0 / gm.md.boy + rv / 2 - 0.5) % 1); }
    else t.offset.set((gm.kayma * 0.37) % 1, (gm.kayma * 0.61) % 1);
    t.needsUpdate = true; m.map = t;
    const parlak = gm.md.parlak;
    m.roughness = tur === 'tezgah' ? (parlak ? 0.12 : 0.42) : parlak ? 0.16 : tur === 'govde' ? 0.7 : 0.55;
    if (m.isMeshPhysicalMaterial) { m.clearcoat = parlak ? 0.65 : tur === 'tezgah' ? 0.12 : 0.04; m.envMapIntensity = parlak ? 0.9 : 0.5; }
    m.userData.md = gm.md; // fotoğraf dökümü dokuyu buradan tanır
  } else if (plk) { // katalog plakası: parlak yüzeyde vernikli ve net yansımalı, mat yüzeyde yumuşak
    const t = plk.tex.clone(); t.repeat.set(ru, rv); t.needsUpdate = true; m.map = t;
    m.roughness = plakaSec.parlak ? 0.1 : 0.5;
    if (m.isMeshPhysicalMaterial) { m.clearcoat = plakaSec.parlak ? 0.7 : 0.06; m.envMapIntensity = plakaSec.parlak ? 0.95 : 0.55; }
  } else if (d) {
    const t = desenTex(d).clone(); t.repeat.set(ru, rv); t.needsUpdate = true; m.map = t;
    if (durum.mod === 'gercek' && d !== 'mermer') { m.bumpMap = t; m.bumpScale = d === 'ahsap' ? 0.35 : 0.8; } // damar ve derz hafif kabarık
  }
  // Nervürlü, satina ve buzlu cam: içerisi seçilmez. Nervür yivleriyle parlar, satina düz ve ipeksi mat, buzlu parçacıklıdır.
  if (CAM_YUZEY[tur]) { m.transparent = true; m.opacity = CAM_YUZEY[tur][0]; m.roughness = CAM_YUZEY[tur][1]; m.depthWrite = false; if (m.isMeshPhysicalMaterial) m.envMapIntensity = CAM_YUZEY[tur][2]; if (m.bumpMap) m.bumpScale = tur === 'camnervur' ? 2.4 : 1.2; }
  else if (tur === 'kapak' && !gm && durum.mod !== 'tel' && malzemeRenkten(renk)?.parlak) { // desensiz parlak panel (High Gloss): vernikli, net yansımalı
    m.roughness = 0.14; if (m.isMeshPhysicalMaterial) { m.clearcoat = 0.7; m.envMapIntensity = 0.9; } m.userData.parlak = true;
  }
  if (tur === 'cam') { m.transparent = true; m.opacity = durum.mod === 'gercek' ? 0.24 : 0.32; m.roughness = durum.mod === 'gercek' ? 0.02 : 0.05; m.depthWrite = false; if (durum.mod === 'gercek') m.envMapIntensity = 1.6; }
  if (tur === 'tul') { m.transparent = true; m.opacity = 0.5; m.depthWrite = false; m.roughness = 0.95; } // tül: arkası seçilir
  if (durum.mod === 'seffaf') { m.transparent = true; m.opacity = tur === 'cam' ? 0.15 : 0.3; m.depthWrite = false; }
  if (durum.mod === 'tel') { m.transparent = true; m.opacity = 0; m.depthWrite = false; }
  m.userData.tur = tur; m.userData.desen = d; // fotoğraf dökümü malzemeyi bu iki bilgiden tanır
  matOnbellek.set(anahtar, m);
  return m;
}

// Fayans döşemesi (fayans.js): seçilen ölçü, derz ve kaydırmayla; doku, dizilimin başladığı yerden başlar
const fayansTuval = new Map();
function fayansDokusu(a) {
  const an = [a.w, a.h, a.derz, a.duzen].join('|'); if (fayansTuval.has(an)) return fayansTuval.get(an);
  const n = a.duzen === 'yarim' ? 2 : a.duzen === 'ucte' ? 3 : 1, W = a.w + a.derz, H = (a.h + a.derz) * n, k = 1024 / Math.max(W, H), c = document.createElement('canvas');
  c.width = Math.max(8, Math.round(W * k)); c.height = Math.max(8, Math.round(H * k));
  const g = c.getContext('2d'), kx = c.width / W, ky = c.height / H; g.fillStyle = '#b3b0a8'; g.fillRect(0, 0, c.width, c.height);
  for (let j = 0; j < n; j++) for (const i of [-1, 0]) {
    const x = (j * W / n + i * W) * kx, y = c.height - ((j * H / n) + a.h) * ky, w = a.w * kx, h = a.h * ky, e = Math.min(w, h) * 0.02;
    g.fillStyle = '#e9e8e4'; g.fillRect(x, y, w, h); g.fillStyle = '#ffffff'; g.fillRect(x + e, y + e, w - 2 * e, h - 2 * e);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  if (fayansTuval.size > 12) { for (const e of fayansTuval.values()) e.t.dispose(); fayansTuval.clear(); }
  const r = { t, W, H }; fayansTuval.set(an, r); return r;
}
function fayansCiz(p, fy, renk, tk) {
  const { oda } = p;
  for (const Y of fayansYuzeyleri(p, fy)) {
    if (gizliKume.has(Y.yer === 'zemin' ? 'zemin' : 'duvar:' + Y.duvar) || (Y.yer === 'arasi' && gizliKume.has('arasi'))) continue;
    const D = fayansDokusu(Y.a), taban = mat(Y.yer === 'arasi' ? renk.arasi || '#e4e8e2' : Y.yer === 'duvar' ? renk.duvar || '#f4f1ea' : renk.zemin || '#e8e4dc', 'arasi'), K = Y.yer === 'arasi' ? 10 : 3, yan = Y.duvar === 'sol' || Y.duvar === 'sag', ters = Y.duvar === 'sol' || Y.duvar === 'on';
    for (const r of Y.dikler) {
      const L = r.a1 - r.a0, H = r.y1 - r.y0, t = D.t.clone(), m = taban.clone(), z = Y.yer === 'zemin';
      // kutunun yüzünde doku soldan sağa gider; sol ve ön duvarda bu, duvarın ölçü yönünün tersidir. Zeminde yukarı yön arka duvara bakar
      t.repeat.set((ters ? -L : L) / D.W, (z ? -H : H) / D.H); t.offset.set(((ters ? r.a1 : r.a0) - Y.bas[0]) / D.W, ((z ? r.y1 : r.y0) - Y.bas[1]) / D.H); t.needsUpdate = true;
      m.map = t; if (m.isMeshPhysicalMaterial && Y.yer === 'zemin') { m.clearcoat = 0.15; m.roughness = 0.35; }
      m.userData.tur = 'arasi'; m.userData.desen = z ? 'mermer' : Math.max(Y.a.w, Y.a.h) <= 60 ? 'mozaik' : Math.max(Y.a.w, Y.a.h) / Math.min(Y.a.w, Y.a.h) >= 1.8 ? 'metro' : 'fayans';
      gecici.push(t, m);
      const o = z ? kutuEkle(kok, r.a0, 0, r.y0, L, 2, H, m, null, false) : yan ? kutuEkle(kok, Y.duvar === 'sol' ? 0 : oda.w - K, r.y0, r.a0, K, H, L, m, Y.yer === 'arasi' ? tk : null, false) : kutuEkle(kok, r.a0, r.y0, Y.duvar === 'arka' ? 0 : oda.d - K, L, H, K, m, Y.yer === 'arasi' ? tk : null, false);
      o.raycast = () => {}; if (z) o.userData.yapi = true; else { o.userData.duvar = Y.duvar; const son = kok.children[kok.children.length - 1]; if (son !== o) son.userData.duvar = Y.duvar; }
    }
  }
}

const cizgiMat = {};
function cizgi(renk, opak) {
  const a = renk + '|' + opak;
  return cizgiMat[a] || (cizgiMat[a] = new THREE.LineBasicMaterial({ color: renk, transparent: opak < 1, opacity: opak }));
}

const renkBul = (p, m) => parcaRengi(p, m, proje.renk);

// r: kenar yuvarlatma yarıçapı (mm); yalnızca gerçekçi görünümde ve yeterince kalın parçalarda uygulanır
function kutuEkle(grup, x, y, z, sx, sy, sz, malzeme, kenarMat, golge = true, r = 0) {
  const yuvarlak = r > 0 && durum.mod === 'gercek' && Math.min(sx, sy, sz) >= 2.2 * r;
  const mesh = new THREE.Mesh(yuvarlak ? yuvarlakKutu(sx, sy, sz, r) : KUTU, malzeme);
  if (!yuvarlak) mesh.scale.set(sx, sy, sz);
  mesh.position.set(x + sx / 2, y + sy / 2, z + sz / 2);
  const katı = doluMod();
  mesh.castShadow = katı && golge; mesh.receiveShadow = katı;
  grup.add(mesh);
  if (kenarMat) {
    const l = new THREE.LineSegments(KENAR, kenarMat);
    const pay = yuvarlak ? 0.9 : 0; // yuvarlatılmış parçada çizgi yüzeyin hemen dışında dursun, titreşmesin
    l.scale.set(sx + pay, sy + pay, sz + pay); l.position.copy(mesh.position);
    l.raycast = () => {};
    grup.add(l);
  }
  return mesh;
}

// ---- Kapak kabartması -----------------------------------------------------------
// Lake kapağın ön yüzündeki oyma (kapakkabartma.js) iki dokuyla çizilir: yüzey yönü haritası kapağın ön yüz malzemesine eklenir
// (ışık oymayı gerçek gibi okutur), oyukların gölgesi kapağın hemen önündeki saydam bir örtüyle verilir (kapağın rengi ya da
// katalog dokusu ne olursa olsun çalışır). Dokular model ve kapak ölçüsü başına bir kez üretilir.
const kabDoku = new Map(), kabMat = new Map(), ORTU = new THREE.PlaneGeometry(1, 1);
function kabartmaDokusu(h) {
  let d = kabDoku.get(h.anahtar);
  if (d) return d;
  if (kabDoku.size > 120) { for (const e of kabDoku.values()) { e.n.dispose(); e.t.dispose(); e.ortu.dispose(); } kabDoku.clear(); for (const e of kabMat.values()) e.dispose(); kabMat.clear(); }
  const hazirla = t => { t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const a = new Uint8Array(h.W * h.H * 4);
  for (let i = 0; i < h.ton.length; i++) { a[i * 4] = a[i * 4 + 1] = a[i * 4 + 2] = 255 - h.ton[i]; a[i * 4 + 3] = 255; }
  const n = hazirla(new THREE.DataTexture(h.nrm, h.W, h.H, THREE.RGBAFormat)), t = hazirla(new THREE.DataTexture(a, h.W, h.H, THREE.RGBAFormat));
  d = { n, t, ortu: new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }) };
  kabDoku.set(h.anahtar, d);
  return d;
}
// ag: kapağın kutu ağı (kutuEkle çıktısı). Ön yüz (+z) kabartmalı malzemeyle, öbür yüzler olduğu gibi çizilir.
// Ön yüz kutunun +z yüzüdür; yana bakan kapakta (bakis) +x ya da −x yüzü. Kutunun yüz sırası: +x, −x, +y, −y, +z, −z.
function kabartmaUygula(ag, par) {
  const yuz = par.bakis || 'z', gen = yuz === 'z' ? par.sx : par.sz;
  const h = kabartmaHaritasi(par.kabartma.kod, gen, par.sy, { alt: par.kabartma.alt, ayna: par.mentese === 'sag', oyma: par.kabartma.oyma });
  if (!h) return;
  const d = kabartmaDokusu(h), taban = ag.material, a = taban.uuid + '|' + h.anahtar + '|' + yuz;
  let mk = kabMat.get(a);
  if (!mk) {
    mk = taban.clone(); mk.normalMap = d.n; mk.userData = { ...taban.userData, kab: h, kabYuz: yuz }; // fotoğraf dökümü kabartmayı buradan tanır
    if (kabMat.size > 400) { for (const e of kabMat.values()) e.dispose(); kabMat.clear(); }
    kabMat.set(a, mk);
  }
  const no = yuz === 'x+' ? 0 : yuz === 'x-' ? 1 : 4;
  ag.material = [0, 1, 2, 3, 4, 5].map(i => i === no ? mk : taban);
  const ortu = new THREE.Mesh(ORTU, d.ortu);
  ortu.scale.set(gen, par.sy, 1);
  if (yuz === 'z') ortu.position.set(ag.position.x, ag.position.y, ag.position.z + par.sz / 2 + 0.12);
  else { const s = yuz === 'x+' ? 1 : -1; ortu.rotation.y = s * Math.PI / 2; ortu.position.set(ag.position.x + s * (par.sx / 2 + 0.12), ag.position.y, ag.position.z); }
  ortu.raycast = () => {}; ortu.userData.ortu = true; ortu.renderOrder = 1;
  ag.parent.add(ortu);
}

// ---- Gerçek biçimli kulplar -----------------------------------------------------
// Kulpun ağı kulpmodel.js'ten gelir (u boyunca, v enine, w kapaktan dışarı; mm). Geometri kulp ve boy başına bir kez kurulur ve
// çizimler arasında saklanır. Parçalar malzemelerine göre ayrı ağlardır: metal gövde, porselen ya da ahşap bölüm, koyu oyuk.
const kulpGeo = new Map(), KULP_TUR = { kulp: 'kulp', seramik: 'seramik', mat: 'govde', koyu: 'koyu' };
function kulpGeometri(kod, L) {
  const a = kod + '|' + Math.round(L);
  let s = kulpGeo.get(a);
  if (s === undefined) {
    const ag = kulpAgi(kod, L, kulpSatiri(kod));
    s = ag ? { renk: ag.renk, noktasal: ag.noktasal, parcalar: ag.parcalar.map(p => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(p.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(p.norm, 3));
      geo.computeBoundingBox(); geo.computeBoundingSphere();
      return { tur: p.tur, renk: p.renk, geo };
    }) } : null;
    if (kulpGeo.size > 300) { for (const e of kulpGeo.values()) e?.parcalar.forEach(p => p.geo.dispose()); kulpGeo.clear(); }
    kulpGeo.set(a, s);
  }
  return s;
}
// yer: { cu, cv, L, dikey, z } (kulplar.js: kulpYer). secili: projede seçilmiş kulp rengi (boşsa kulpun katalogdaki kaplaması);
// yedek: ikisi de yoksa kullanılacak renk. Kulpun modeli yoksa false döner (kutular çizilir).
function kulpEkle(grup, kod, yer, dx, dy, dz, secili, yedek) {
  const s = kulpGeometri(kod, yer.L);
  if (!s) return false;
  const yatik = yer.dikey && !s.noktasal, kati = doluMod();
  for (const p of s.parcalar) {
    const ag = new THREE.Mesh(p.geo, mat(p.renk || secili || s.renk || yedek, KULP_TUR[p.tur] || 'kulp'));
    if (yer.bakis) { // yana bakan kapağın kulpu: ağın "dışarı" ekseni +x ya da −x'e döner; yer.z ön yüzün x'i, cu ve cv y ile z'dir
      ag.position.set(yer.z + dx, (yatik ? yer.cu : yer.cv) + dy, (yatik ? yer.cv : yer.cu) + dz);
      ag.rotation.y = yer.bakis === 'x+' ? Math.PI / 2 : -Math.PI / 2;
    } else ag.position.set((yatik ? yer.cv : yer.cu) + dx, (yatik ? yer.cu : yer.cv) + dy, yer.z + dz);
    if (yatik) ag.rotation.z = Math.PI / 2;
    ag.castShadow = ag.receiveShadow = kati;
    ag.userData.dilim = 0.5; // fotoğraf dökümü kulpu yarım santimlik dilimlerle okur
    grup.add(ag);
  }
  return true;
}

// ---- Sahne dekoru ---------------------------------------------------------------
// dekor.js'in ürettiği cisimler (kutu, elipsoit, silindir, kesik koni) çizilir. Aynı biçim ve malzemedeki cisimler tek çizim
// çağrısında toplanır (InstancedMesh), renk cisim başına verilir. Duvara dayalı gruplar o duvarın dolaplarıyla birlikte gizlenir.
// Fotoğraf dökümü aynı listeyi kullanır: yuvarlak cisimler fotoğrafta da yuvarlaktır.
const DEKOR_GEO = new Map(), DEKOR_MAT = new Map();
let dekorAglar = [];
function dekorGeo(s, k) {
  const a = s === 0 ? 'k' : s === 1 || s === 5 ? 'e' : 's' + Math.round((k || 1) * 50);
  let g = DEKOR_GEO.get(a);
  if (!g) {
    if (s === 0) g = KUTU;
    else if (s === 1 || s === 5) g = new THREE.SphereGeometry(0.5, 22, 16);
    else { const p = k || 1, kb = p > 1 ? 2 - p : 1, kt = p > 1 ? 1 : p; g = new THREE.CylinderGeometry(0.5 * kt, 0.5 * kb, 1, 28); }
    DEKOR_GEO.set(a, g);
  }
  return g;
}
function dekorMat(kod) { // kod: fotoğraf motorunun malzeme kodu
  let m = DEKOR_MAT.get(kod);
  if (m) return m;
  if (kod === 9) m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  else m = new THREE.MeshPhysicalMaterial({ color: '#ffffff', envMapIntensity: kod === 4 || kod === 11 ? 1.3 : kod === 6 ? 0.8 : 0.45,
    ...(kod === 4 ? { metalness: 1, roughness: 0.18 } : kod === 11 ? { metalness: 0.9, roughness: 0.34 } : kod === 6 ? { roughness: 0.14, clearcoat: 0.8, clearcoatRoughness: 0.1 }
      : kod === 5 ? { roughness: 0.03, transparent: true, opacity: 0.34, depthWrite: false } : kod === 8 ? { roughness: 0.8 } : kod === 17 ? { roughness: 1 } : kod === 2 ? { roughness: 0.6 } : kod === 3 ? { roughness: 0.3 } : { roughness: 0.45 }) });
  DEKOR_MAT.set(kod, m);
  return m;
}
// Gizlenen tezgahın, masanın ya da dolabın üstünde ve içinde duran dekor da çizilmez (havada kalmasın)
function dekorSuz(p, liste) {
  if (!gizliKume.size) return liste;
  const alan = p.moduller.filter(m => gizliKume.has(m.id)).map(m => { const k = kutu(m, p.oda); return { ...k, y0: m.y - 5, y1: m.y + m.h + (TANIM[m.tip].tezgah ? 5 : 500) }; });
  if (gizliKume.has('tezgah')) for (const b of tezgahlar(p)) alan.push({ ...b, y0: b.y - 5, y1: b.y + 500 });
  return liste.filter(d => { const x = (d.b[0] + d.b[3]) / 2, z = (d.b[2] + d.b[5]) / 2, y = d.b[1]; return d.as || !alan.some(k => x > k.x0 - 10 && x < k.x1 + 10 && z > k.z0 - 10 && z < k.z1 + 10 && y >= k.y0 && y <= k.y1); });
}
const DEKOR_QX = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 0, 1), -Math.PI / 2), DEKOR_QZ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), Math.PI / 2), DEKOR_Q0 = new THREE.Quaternion();
function dekorCiz(p) {
  for (const a of dekorAglar) a.dispose();
  dekorAglar = [];
  const liste = durum.mod === 'gercek' ? dekorSuz(p, dekorUret(p)) : [], gruplar = new Map();
  for (const d of liste) { const a = [d.d, d.as ? 1 : 0, d.s === 5 ? 1 : d.s, d.s >= 2 && d.s <= 4 ? Math.round((d.k || 1) * 50) : 0, d.m].join('|'); (gruplar.get(a) || gruplar.set(a, []).get(a)).push(d); }
  const M4 = new THREE.Matrix4(), P3 = new THREE.Vector3(), S3 = new THREE.Vector3(), rk = new THREE.Color();
  for (const l of gruplar.values()) {
    const d0 = l[0], ag = new THREE.InstancedMesh(dekorGeo(d0.s, d0.k), dekorMat(d0.m), l.length);
    l.forEach((d, i) => {
      const [x0, y0, z0, x1, y1, z1] = d.b, sx = x1 - x0, sy = y1 - y0, sz = z1 - z0;
      P3.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
      if (d.s === 5) { // eğik elipsoit: üç ekseni ve yarıçaplarıyla
        const e = d.e;
        M4.set(e[6] * 2 * e[3], e[9] * 2 * e[4], e[12] * 2 * e[5], e[0], e[7] * 2 * e[3], e[10] * 2 * e[4], e[13] * 2 * e[5], e[1], e[8] * 2 * e[3], e[11] * 2 * e[4], e[14] * 2 * e[5], e[2], 0, 0, 0, 1);
        ag.setMatrixAt(i, M4);
      } else {
        if (d.s === 3) S3.set(sy, sx, sz); else if (d.s === 4) S3.set(sx, sz, sy); else S3.set(sx, sy, sz); // yatay silindirde geometrinin ekseni döndürülür
        ag.setMatrixAt(i, M4.compose(P3, d.s === 3 ? DEKOR_QX : d.s === 4 ? DEKOR_QZ : DEKOR_Q0, S3));
      }
      ag.setColorAt(i, rk.set(d.r));
    });
    ag.instanceMatrix.needsUpdate = true;
    if (ag.instanceColor) ag.instanceColor.needsUpdate = true;
    ag.castShadow = d0.m !== 5 && d0.m !== 9; ag.receiveShadow = d0.m !== 9;
    ag.frustumCulled = false; ag.raycast = () => {};
    ag.userData.dekor = l;
    if (d0.d) ag.userData.duvar = d0.d;
    if (d0.as) ag.userData.asili = true;
    kok.add(ag); dekorAglar.push(ag);
  }
}

// ---- Çizim --------------------------------------------------------------------

export function ciz(p, ops = {}) { if (yok) { proje = p; return; }
  proje = p; sonOps = ops; plakaSec = tezgahSecimi(p); dokuSayac = 0; damarYer = new Map();
  { const a = planAyari(p); if (a.damar) damarGruplari(p, a).bloklar.forEach((b, i) => { for (const e of b.uyeler) damarYer.set(damarAn(e.m.id, e.x, e.y), [e.u + i * 370, e.v + i * 610]); }); }
  secili = ops.secili ?? null;
  seciliKume = ops.secililer || new Set();
  uyariSet = ops.uyari || new Set();
  gizliKume = ops.gizli || new Set(); // göz düğmesiyle gizlenen öğeler (gorunurluk.js)
  yakalama = null;
  durum.mod = ops.mod || 'kati';
  durum.kapakGizle = !!ops.kapakGizle;
  hareketler = [];
  kok.clear();
  for (const g of gecici) g.dispose(); // önceki çizimin tek kullanımlık geometrileri
  gecici.length = 0;
  const { oda, renk } = p;
  // Akşam görünümü: gün ışığı ve ortam ışığı kısılır, lambalar öne çıkar
  const aksam = !!ops.aksam && durum.mod !== 'tel';
  scene.background.set(durum.mod === 'tel' ? '#10161d' : aksam ? '#141a22' : '#e9ecef');
  const gercek = durum.mod === 'gercek';
  hemi.intensity = aksam ? 0.14 : gercek ? 1.15 : 0.75; gunesIsik.intensity = aksam ? 0.05 : gercek ? 2 : 1.6; dolguIsik.intensity = aksam ? 0.04 : gercek ? 0.6 : 0.5;
  scene.environment = aksam ? null : ortamTex;
  renderer.toneMappingExposure = aksam ? 1.7 : 1;
  const tel = durum.mod === 'tel';
  { // Gölge alanı odaya göre daraltılır: aynı gölge haritası daha küçük alana yayıldığı için gölgeler keskinleşir
    const R = Math.hypot(oda.w, oda.d, oda.h) / 2000 + 0.4, merkez = new THREE.Vector3(oda.w / 2000, oda.h / 2000, oda.d / 2000);
    const yerlestir = (isik, yon, boyut) => {
      isik.target.position.copy(merkez);
      isik.position.copy(merkez).addScaledVector(yon.normalize(), R * 2 + 3);
      Object.assign(isik.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: R * 4 + 6 });
      isik.shadow.camera.updateProjectionMatrix();
      if (isik.shadow.mapSize.x !== boyut) { isik.shadow.mapSize.set(boyut, boyut); isik.shadow.map?.dispose(); isik.shadow.map = null; }
    };
    yerlestir(gunesIsik, new THREE.Vector3(4, 7, 6), 2048);
    yerlestir(dolguIsik, new THREE.Vector3(-5, 4, 3), 2048);
    gunesIsik.shadow.radius = 2.5; dolguIsik.shadow.radius = 4; gunesIsik.shadow.normalBias = 0.02;
    dolguIsik.castShadow = gercek && !aksam; // ikinci, yumuşak gölge: köşelerde ve dolap altlarında derinlik verir
  }

  // Oda: zemin ve içe bakan dört duvar (dışarıdan bakınca öndeki duvar görünmez)
  const ds = p.desen || {};
  const zm = new THREE.MeshStandardMaterial({ color: renk.zemin, roughness: 0.85, transparent: tel, opacity: tel ? 0.06 : 1 });
  const zMd = tel ? null : malzemeRenkten(renk.zemin), zDoku = zMd?.dokulu ? gercekDoku(zMd) : null;
  if (zDoku?.hazir) { // katalogdan gerçek zemin (parke, karo): doku gerçek ölçüsünde döşenir; yön "Döşeme yönü" ayarından
    const t = zDoku.tex.clone(), yon = Number(ds.zeminYon) || 0;
    t.center.set(0.5, 0.5); t.rotation = yon * Math.PI / 180;
    if (yon === 90) t.repeat.set(oda.d / zMd.en, oda.w / zMd.boy); else t.repeat.set(oda.w / zMd.en, oda.d / zMd.boy);
    t.needsUpdate = true; zm.map = t; zm.color.set('#ffffff'); gecici.push(t);
  } else if (!tel && ds.zemin && ds.zemin !== 'duz') {
    const t = desenTex(ds.zemin).clone();
    // döşeme yönü: 0 yan duvar boyunca, 90 arka duvar boyunca, 45 çapraz
    const yon = Number(ds.zeminYon) || 0;
    t.center.set(0.5, 0.5); t.rotation = yon * Math.PI / 180;
    t.repeat.set(oda.w / 1200, oda.d / 1200); t.needsUpdate = true; zm.map = t;
    if (gercek) { zm.bumpMap = t; zm.bumpScale = 0.6; }
  }
  if (gercek) { zm.roughness = zDoku?.hazir ? (zMd.parlak ? 0.25 : 0.55) : ds.zemin === 'mermer' || ds.zemin === 'karo' ? 0.28 : 0.55; zm.envMapIntensity = 0.45; }
  const zemin = new THREE.Mesh(new THREE.PlaneGeometry(oda.w, oda.d), zm);
  zemin.rotation.x = -Math.PI / 2; zemin.position.set(oda.w / 2, 0, oda.d / 2);
  zemin.receiveShadow = !tel; zemin.userData.zemin = true; zemin.userData.yapi = true;
  zemin.visible = !gizliKume.has('zemin');
  kok.add(zemin);
  // Tavan: aşağı bakan tek yüzlü düzlem; yukarıdan bakınca görünmez, iç görünüşte görünür
  const tavan = new THREE.Mesh(new THREE.PlaneGeometry(oda.w, oda.d),
    new THREE.MeshStandardMaterial({ color: '#fbfaf7', roughness: 0.95, transparent: tel, opacity: tel ? 0.03 : 1 }));
  if (gercek && !aksam) { tavan.material.emissive.set('#ffffff'); tavan.material.emissiveIntensity = 0.22; } // tavana duvarlardan yansıyan ışık
  tavan.rotation.x = Math.PI / 2; tavan.position.set(oda.w / 2, oda.h, oda.d / 2);
  tavan.raycast = () => {}; tavan.userData.yapi = true;
  const tavanGizli = gizliKume.has('tavan');
  tavan.visible = !tavanGizli;
  kok.add(tavan);
  // Asma tavan: duvar boyunca düşük kuşak. Alt yüz aşağı, iç yüz odaya bakar; her parça kendi duvarıyla birlikte gizlenir.
  if (p.ayar?.asmaTavan && !tel && !tavanGizli) {
    const en = Math.min(500, oda.w / 3, oda.d / 3), dus = 150, y = oda.h - dus, am = tavan.material;
    const parca = (ad, w, d, x, z, donY) => {
      const alt = new THREE.Mesh(new THREE.PlaneGeometry(w, d), am);
      alt.rotation.x = Math.PI / 2; alt.position.set(x, y, z);
      const ic = new THREE.Mesh(new THREE.PlaneGeometry(donY % Math.PI === 0 ? w : d, dus), am);
      ic.rotation.y = donY;
      ic.position.set(ad === 'sol' ? en : ad === 'sag' ? oda.w - en : x, y + dus / 2, ad === 'arka' ? en : ad === 'on' ? oda.d - en : z);
      for (const o of [alt, ic]) { o.userData.duvar = ad; o.userData.yapi = true; o.raycast = () => {}; gecici.push(o.geometry); kok.add(o); }
    };
    parca('arka', oda.w, en, oda.w / 2, en / 2, 0);
    parca('on', oda.w, en, oda.w / 2, oda.d - en / 2, Math.PI);
    parca('sol', en, oda.d, en / 2, oda.d / 2, Math.PI / 2);
    parca('sag', en, oda.d, oda.w - en / 2, oda.d / 2, -Math.PI / 2);
  }
  // Eğimli tavan: seçili duvarda `dusuk` yüksekliğinden başlayıp `mesafe` sonra oda yüksekliğine ulaşan düzlem.
  // Aşağı bakan tek yüz: yukarıdan bakınca görünmez, iç görünüşte görünür.
  const eg = p.ayar?.egim;
  if (eg?.duvar && !tel && !tavanGizli) {
    const x = eg.duvar === 'sol' || eg.duvar === 'sag', boy = x ? oda.d : oda.w;
    const mes = Math.min(eg.mesafe, x ? oda.w : oda.d), yuk = oda.h - eg.dusuk;
    const egim = new THREE.Mesh(new THREE.PlaneGeometry(boy, Math.hypot(mes, yuk)), tavan.material);
    gecici.push(egim.geometry);
    const aci = Math.atan2(yuk, mes); // yataydan yukarı açı
    // Düzlemin merkezi: duvardan mes/2 içeride, eğimin orta yüksekliğinde
    const orta = eg.dusuk + yuk / 2;
    if (eg.duvar === 'arka') { egim.position.set(oda.w / 2, orta, mes / 2); egim.rotation.set(Math.PI / 2 - aci, 0, 0); }
    if (eg.duvar === 'on') { egim.position.set(oda.w / 2, orta, oda.d - mes / 2); egim.rotation.set(Math.PI / 2 + aci, 0, 0); }
    if (eg.duvar === 'sol') { egim.rotation.order = 'YXZ'; egim.position.set(mes / 2, orta, oda.d / 2); egim.rotation.set(Math.PI / 2 - aci, Math.PI / 2, 0); }
    if (eg.duvar === 'sag') { egim.rotation.order = 'YXZ'; egim.position.set(oda.w - mes / 2, orta, oda.d / 2); egim.rotation.set(Math.PI / 2 - aci, -Math.PI / 2, 0); }
    egim.userData.duvar = eg.duvar; egim.userData.yapi = true; egim.raycast = () => {};
    kok.add(egim);
  }
  const dm = new THREE.MeshStandardMaterial({ color: renk.duvar, roughness: 0.95, transparent: tel, opacity: tel ? 0.04 : 1 });
  if (gercek) dm.envMapIntensity = 0.55; // duvar ortam ışığından az pay alsın: dolap gölgeleri ve hacim belirginleşir
  const dMd = tel ? null : malzemeRenkten(renk.duvar), dDoku = dMd?.dokulu ? gercekDoku(dMd) : null;
  if (dDoku?.hazir) { // katalogdan gerçek duvar kaplaması (duvar kağıdı, seramik, taş): duvarın doku koordinatı milimetredir
    const t = dDoku.tex.clone(); t.repeat.set(1 / dMd.en, 1 / dMd.boy); t.needsUpdate = true; dm.map = t; dm.color.set('#ffffff'); gecici.push(t);
  } else if (!tel && ds.duvar && ds.duvar !== 'duz') { // duvar yüzeyinin doku koordinatı milimetredir: doku 600 mm'de (tuğla ve beton 750 / 1200 mm) bir yinelenir
    const t = desenTex(ds.duvar).clone(), periyot = ds.duvar === 'tugla' ? 750 : ds.duvar === 'beton' ? 1200 : 600;
    t.repeat.set(1 / periyot, 1 / periyot); t.needsUpdate = true; dm.map = t;
    gecici.push(t);
  }
  // Duvar: içe bakan tek yüz; o duvardaki kapı ve pencereler için gerçek boşluk açılır.
  // aralik(m): modülün duvar yüzeyindeki [x0, x1] aralığı (duvara içeriden bakınca soldan sağa)
  const duvar = (ad, L, konum, donus, aralik) => {
    if (gizliKume.has('duvar:' + ad)) return;
    const s = new THREE.Shape();
    s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, oda.h); s.lineTo(0, oda.h); s.closePath();
    for (const m of p.moduller) {
      if (m.duvar !== ad || (m.tip !== 'pencere' && m.tip !== 'kapi' && m.tip !== 'nis')) continue;
      const [a, b] = aralik(m);
      const x0 = Math.max(1, a), x1 = Math.min(L - 1, b), y0 = Math.max(1, m.y), y1 = Math.min(oda.h - 1, m.y + m.h);
      if (x1 - x0 < 10 || y1 - y0 < 10) continue;
      const delik = new THREE.Path();
      delik.moveTo(x0, y0); delik.lineTo(x0, y1); delik.lineTo(x1, y1); delik.lineTo(x1, y0); delik.closePath();
      s.holes.push(delik);
    }
    const geo = new THREE.ShapeGeometry(s);
    gecici.push(geo);
    const d = new THREE.Mesh(geo, dm);
    d.position.set(...konum); d.rotation.y = donus; d.receiveShadow = !tel;
    d.raycast = () => {}; d.userData.yapi = true;
    kok.add(d);
  };
  duvar('arka', oda.w, [0, 0, 0], 0, m => [m.x, m.x + m.w]);
  duvar('sol', oda.d, [0, 0, oda.d], Math.PI / 2, m => [oda.d - m.x - m.w, oda.d - m.x]);
  duvar('sag', oda.d, [oda.w, 0, 0], -Math.PI / 2, m => [m.x, m.x + m.w]);
  duvar('on', oda.w, [oda.w, 0, oda.d], Math.PI, m => [oda.w - m.x - m.w, oda.w - m.x]);
  const cerceve = new THREE.LineSegments(KENAR, cizgi(tel ? 0x6f8296 : 0x9aa3ad, 1));
  cerceve.scale.set(oda.w, oda.h, oda.d); cerceve.position.set(oda.w / 2, oda.h / 2, oda.d / 2);
  cerceve.raycast = () => {};
  if (!gercek) kok.add(cerceve);
  // Seçili yüzey (duvar, tavan, zemin): içeriden bakınca hafif renkli örtü ve çerçeve; gizliyse yalnızca çerçeve
  if (yuzeyMi(ops.yapiSecili)) {
    const n = yuzeyKoseleri(ops.yapiSecili, oda, 4).map(k => new THREE.Vector3(...k));
    const cg = new THREE.BufferGeometry().setFromPoints([...n, n[0]]);
    const cer = new THREE.Line(cg, cizgi(VURGU, 1));
    cer.raycast = () => {}; gecici.push(cg); kok.add(cer);
    if (!gizliKume.has(ops.yapiSecili)) {
      const orta = new THREE.Vector3(oda.w / 2, oda.h / 2, oda.d / 2).sub(n[0]), nor = n[1].clone().sub(n[0]).cross(n[2].clone().sub(n[0])); // ön yüz odaya baksın
      const s = nor.dot(orta) > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      const og = new THREE.BufferGeometry().setFromPoints(s.map(i => n[i]));
      YUZEY_MAT.color.setHex(VURGU);
      const ortu = new THREE.Mesh(og, YUZEY_MAT);
      ortu.raycast = () => {}; ortu.userData.yapi = true; gecici.push(og); kok.add(ortu);
    }
  }

  // Modüller
  let ledSayisi = 0, isikSayisi = 0, lambaSira = 0;
  const lambaAdet = p.moduller.filter(m => ISIKLAR[m.tip] && (ops.aksam || m.tip !== 'spot')).length;
  const lambaAdim = Math.max(1, Math.ceil(lambaAdet / 8));
  // Lambalar gerçek ışık verir (en çok 14 ışık; fazlası yalnızca şekil olarak kalır). Akşam görünümünde güçlenir.
  // Gündüz yalnızca sarkıt ve tavan lambası ışık verir (spotların katkısı görünmez, kareyi yavaşlatır)
  // Çok lamba varsa her lamba ışık vermez: en çok 8 ışık, aralıklı seçilir ve şiddeti buna göre artırılır.
  const lambaIsigi = (g, m) => {
    if (tel || !ISIKLAR[m.tip] || (!ops.aksam && m.tip === 'spot') || lambaSira++ % lambaAdim !== 0 || isikSayisi >= 8) return;
    isikSayisi++;
    const [gunduz, aksam, uzak] = ISIKLAR[m.tip];
    const isik = new THREE.PointLight(0xffe4b8, (ops.aksam ? aksam : gunduz * 0.5) * Math.min(lambaAdim, 3), uzak + (lambaAdim > 1 ? 1.5 : 0), 1.7);
    isik.position.set(m.w / 2, -60, m.d / 2);
    g.add(isik);
  };
  for (const m of p.moduller) {
    const g = new THREE.Group();
    const t = donusum(m, oda);
    g.position.set(...t.p); g.rotation.y = t.r;
    if (m.tip === 'kapi' && p.moduller.some(o => gizliMi(o) && arkaKapi(o, [m]))) g.scale.z = 0.015; // gizli kapının arkasındaki kapı duvarın içinde kalır: kitaplığın içine taşmasın
    g.userData.id = m.id;
    if (m.duvar !== 'ada') g.userData.duvar = m.duvar;
    const sec = m.id === secili || !!ops.secililer?.has(m.id), uy = uyariSet.has(m.id);
    if (gizliKume.has(m.id)) { // gizli öğe çizilmez ve tıklanmaz; seçiliyse yeri ince çerçeveyle gösterilir, lambaysa ışığı sürer
      if (sec) { const l = new THREE.LineSegments(KENAR, cizgi(VURGU, 1)); l.scale.set(m.w, m.h, m.d); l.position.set(m.w / 2, m.h / 2, m.d / 2); l.raycast = () => {}; g.add(l); }
      lambaIsigi(g, m);
      if (g.children.length) kok.add(g);
      continue;
    }
    // gerçekçi görünümde kenar çizgisi yalnızca seçili ya da uyarılı modülde çizilir
    const km = uy ? cizgi(UYARI, 1) : sec ? cizgi(VURGU, 1) : gercek ? null : cizgi(tel ? 0xcfd8e3 : 0x23272d, tel ? 0.9 : 0.35);
    const kapakCizgi = gercek && !km ? cizgi(0x0c0f13, 0.3) : null; // kapak ve çekmece araları ince gölge çizgisiyle okunur
    const yr = par => par.tur === 'kapak' ? 2.5 : par.tur === 'kulp' ? 4 : par.tur === 'cihaz' ? 4 : par.mat === 'tezgah' ? 1.5 : par.tur === 'dekor' ? 5 : 0;
    const acilis = [], eksenler = new Map(), susKova = new Map();
    aksesuarBagla(p); // katalogdan takılan iç donanım gerçek biçimiyle üretilsin
    const modulParcalari = kertilmisParcalar(m, p);
    aksesuarBagla(null);
    // Hareketli parçanın grubu: dönme merkezine taşınmış dış grup ve onu geri alan iç grup; iç içe hareketlerde (hg.ust) grup grubun içindedir
    const gM = g, hareketGr = new Map(), eskiHg = new Map();
    const hareketGrubu = (hg, kapak) => {
      let ic = hareketGr.get(hg);
      if (ic) return ic;
      const dis = new THREE.Group(), p = hg.don?.p || [0, 0, 0];
      ic = new THREE.Group(); ic.position.set(-p[0], -p[1], -p[2]); dis.add(ic);
      (hg.ust ? hareketGrubu(hg.ust, kapak) : gM).add(dis);
      hareketGr.set(hg, ic);
      const h = { gr: dis, hg, m: m.id, kapak: kapak || (hg.kapak && !durum.kapakGizle), kapakli: !durum.kapakGizle };
      hareketler.push(h);
      hareketYaz(h, yuru ? acikParca.get(parcaAd(h)) || 0 : !oynuyor && ops.kapakAcik ? 1 : 0);
      return ic;
    };
    // Oynatırken eski hareket bilgileri de (çekme, yana kayma, kapak ekseni) aynı düzene çevrilir
    const hareketeCevir = q => {
      const a = q.ac, dikey = a && (a.yon === 'ust' || a.yon === 'alt'), anahtar = a ? [a.x, a.y, a.z, a.yon].join('|') : q.cek + '|' + q.kay;
      if (!eskiHg.has(anahtar)) eskiHg.set(anahtar, a ? { oge: anahtar, don: { p: dikey ? [0, a.y, a.z] : [a.x, 0, a.z], eksen: dikey ? 'x' : 'y', aci: dikey ? (a.yon === 'alt' ? a.aci ?? 0.6 : -(a.aci ?? 1.2)) : a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75) } }
        : { oge: anahtar, ek: [q.kay || 0, 0, q.cek || 0] });
      return eskiHg.get(anahtar);
    };
    for (const hamPar of modulParcalari) {
      if (durum.kapakGizle && (hamPar.tur === 'kapak' || hamPar.tur === 'kulp')) continue;
      const cevir = (oynuyor || yuru) && !hamPar.hg && (hamPar.ac || hamPar.cek || hamPar.kay), par = cevir ? { ...hamPar, ac: undefined, cek: 0, kay: 0 } : hamPar;
      const g = cevir ? hareketGrubu(hareketeCevir(hamPar), !!hamPar.ac && hamPar.ac.yon !== 'don') : par.hg ? hareketGrubu(par.hg) : gM;
      if (ops.acilis && par.mentese && !ops.kapakAcik) {
        // Açılış üçgeni: tepe noktası menteşe tarafında
        const z = par.z + par.sz + 2, ym = par.y + par.sy / 2;
        if (par.bakis) { // yana bakan kapak (L köşenin ikinci kolu): üçgen yan yüzde, tepe menteşe ucunda
          const xf = par.bakis === 'x+' ? par.x + par.sx + 2 : par.x - 2, zh = par.ac ? par.ac.z : par.z, zo = Math.abs(par.z - zh) > Math.abs(par.z + par.sz - zh) ? par.z : par.z + par.sz;
          acilis.push(xf, par.y, zo, xf, ym, zh, xf, ym, zh, xf, par.y + par.sy, zo);
        } else if (par.mentese === 'ust' || par.mentese === 'alt') { // kalkar ve düşer kapak: tepe menteşeli kenarın ortasında
          const xm = par.x + par.sx / 2, [yu, ya] = par.mentese === 'ust' ? [par.y + par.sy, par.y] : [par.y, par.y + par.sy];
          acilis.push(par.x, ya, z, xm, yu, z, xm, yu, z, par.x + par.sx, ya, z);
        } else {
          const xh = par.mentese === 'sol' ? par.x : par.x + par.sx, xo = par.mentese === 'sol' ? par.x + par.sx : par.x;
          acilis.push(xo, par.y, z, xh, ym, z, xh, ym, z, xo, par.y + par.sy, z);
        }
      }
      if (par.tur === 'kulp' && par.mat === 'kulp' && !par.sekil) { // gerçek biçimli kulp: kutuların yerine modelin ağı çizilir
        if (par.kulpEk) continue; // çok parçalı kulpun yardımcı kutuları
        // yana bakan kulp (L köşenin ikinci kolu): katalog kulpu seçiliyse onun biçimi ve boyuyla, ortası kutunun ortasında
        const yanKod = par.bakis && par.sx === 26 && !par.kulpKod ? (m.kulp && m.kulp !== 'cubuk' && m.kulp !== 'boy' && kulpParcaliMi(m.kulp) ? m.kulp : m.kulp === 'boy' ? 'boy' : 'cubuk') : '';
        const yer = par.kulpYer || (par.sz === 26 && !par.kulpKod ? { dikey: par.sy > par.sx, L: Math.max(par.sx, par.sy), z: par.z,
          cu: par.sy > par.sx ? par.y + par.sy / 2 : par.x + par.sx / 2, cv: par.sy > par.sx ? par.x + par.sx / 2 : par.y + par.sy / 2 }
          : yanKod ? { dikey: par.sy > par.sz, L: par.kulpL ? par.kulpL : yanKod === 'cubuk' || yanKod === 'boy' ? Math.max(par.sy, par.sz) : Math.min(kulpBilgisi(yanKod).boy || 160, Math.max(par.sy, par.sz) + 120), z: par.bakis === 'x+' ? par.x : par.x + par.sx, bakis: par.bakis,
            cu: par.sy > par.sz ? par.y + par.sy / 2 : par.z + par.sz / 2, cv: par.sy > par.sz ? par.z + par.sz / 2 : par.y + par.sy / 2 } : null);
        if (yer) {
          let ana = g, dx = ops.kapakAcik && par.kay ? par.kay : 0, dy = 0, dz = ops.kapakAcik && par.cek ? par.cek : 0;
          if (ops.kapakAcik && par.ac) { // kapağıyla birlikte açılır
            const a = par.ac, ust = a.yon === 'ust' || a.yon === 'alt', anahtar = a.x + '|' + a.z + '|' + a.yon + (ust ? '|' + a.y : '');
            let eksen = eksenler.get(anahtar);
            if (!eksen) {
              eksen = new THREE.Group();
              eksen.position.set(ust ? 0 : a.x, ust ? a.y : 0, a.z);
              if (ust) eksen.rotation.x = a.yon === 'alt' ? a.aci ?? 0.6 : -(a.aci ?? 1.2); else eksen.rotation.y = a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75);
              eksenler.set(anahtar, eksen);
              g.add(eksen);
            }
            ana = eksen; dx = ust ? 0 : -a.x; dy = ust ? -a.y : 0; dz = -a.z;
          }
          if (kulpEkle(ana, par.kulpKod || yanKod || (m.kulp === 'boy' ? 'boy' : 'cubuk'), yer, dx, dy, dz, proje.renk?.kulp || '', renkBul(par, m))) continue;
        }
      }
      if (par.kab && (doluMod() || / tutamağı$/.test(par.ad))) continue; // kendinden kulp gerçek biçimiyle çizilir; kabartmalı kapağın süsleme kutuları: oyma kabartmayla çizilir
      if (par.sus && !par.sekil) { // süsleme: modül ve malzeme başına birleştirilmiş tek ağda toplanır
        let ana = g, ox = par.x + (ops.kapakAcik && par.kay ? par.kay : 0), oy = par.y, oz = par.z + (ops.kapakAcik && par.cek ? par.cek : 0);
        if (ops.kapakAcik && par.ac) { // kapağıyla birlikte açılır
          const a = par.ac, ust = a.yon === 'ust' || a.yon === 'alt', anahtar = a.x + '|' + a.z + '|' + a.yon + (ust ? '|' + a.y : '');
          let eksen = eksenler.get(anahtar);
          if (!eksen) {
            eksen = new THREE.Group();
            eksen.position.set(ust ? 0 : a.x, ust ? a.y : 0, a.z);
            if (ust) eksen.rotation.x = a.yon === 'alt' ? a.aci ?? 0.6 : -(a.aci ?? 1.2); else eksen.rotation.y = a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75);
            eksenler.set(anahtar, eksen);
            g.add(eksen);
          }
          ana = eksen; ox = ust ? par.x : par.x - a.x; oy = ust ? par.y - a.y : par.y; oz = par.z - a.z;
        }
        const srk = renkBul(par, m), kovaAd = ana.uuid + '|' + srk + '|' + par.mat;
        let kova = susKova.get(kovaAd);
        if (!kova) susKova.set(kovaAd, kova = { ana, malzeme: mat(srk, par.mat), kutular: [] });
        kova.kutular.push(ox, oy, oz, par.sx, par.sy, par.sz);
        continue;
      }
      const duz = !par.sekil || par.sekil === 'egik' || par.sekil === 'yatik', rk = renkBul(par, m), gm = duz ? parcaDokusu(par, m) : par.sekil === 'ceyrek' ? ceyrekDokusu(par, m) : null;
      const malzeme = gm ? mat('', par.mat, '', 1, 1, gm) : duz && par.mat === 'kapak'
        ? mat(rk, 'kapak', TANIM[m.tip].sinif === 'ust' ? ds.ustKapak : ds.kapak, tekrar(Math.max(par.sx, par.sz) / 500), tekrar(par.sy / 1000))
        : duz && par.mat === 'tezgah'
          ? mat(rk, 'tezgah', ds.tezgah, tekrar(par.sx / 1200), tekrar(par.sz / 1200))
          : par.mat === 'cam' && par.camYuzey && par.camYuzey !== 'duz' ? camMat(rk, par.camYuzey, Math.max(par.sx, par.sz), par.sy) : mat(rk, par.mat);
      if (par.gola && par.kert !== true && (par.kert || par.gola === 'D')) { // gola profili: gerçek kesitiyle, tek ağ
        const l = golaKutulari(par).flatMap(q => [q.x, q.y, q.z, q.sx, q.sy, q.sz]), geo = kutulardanGeo(l), ag = new THREE.Mesh(geo, malzeme);
        gecici.push(geo); ag.castShadow = ag.receiveShadow = doluMod(); ag.userData.kutular = l; ag.userData.gola = true; g.add(ag);
        if (km) { const kg = new THREE.EdgesGeometry(geo), c = new THREE.LineSegments(kg, km); gecici.push(kg); c.raycast = () => {}; g.add(c); }
        continue;
      }
      if (par.ad === 'Çekmece kasası' && !par.sekil) { // çekmecenin kasası içi boş kutudur: dört yan ve taban, tek ağ
        const cek = ops.kapakAcik && par.cek ? par.cek : 0, X = par.sx / 2, Y = par.sy / 2, Z = par.sz / 2, t = 16;
        const l = [-X, -Y, -Z, t, par.sy, par.sz, X - t, -Y, -Z, t, par.sy, par.sz, -X + t, -Y, -Z, par.sx - 2 * t, par.sy - 8, t, -X + t, -Y, Z - t, par.sx - 2 * t, par.sy - 8, t, -X + t, -Y, -Z + t, par.sx - 2 * t, 8, par.sz - 2 * t];
        const geo = kutulardanGeo(l), ag = new THREE.Mesh(geo, malzeme); gecici.push(geo);
        ag.position.set(par.x + X, par.y + Y, par.z + Z + cek); ag.castShadow = ag.receiveShadow = doluMod(); ag.userData.kutular = l; g.add(ag);
        if (km) { const kg = new THREE.EdgesGeometry(geo), c = new THREE.LineSegments(kg, km); gecici.push(kg); c.position.copy(ag.position); c.raycast = () => {}; g.add(c); }
        continue;
      }
      if (par.yuvarlak) { // ekseni öne bakan silindir: cihaz düğmesi, makine kapağı
        const s = new THREE.Mesh(SIL, malzeme), cek = ops.kapakAcik && par.cek ? par.cek : 0;
        s.scale.set(par.sx, par.sz, par.sy); s.rotation.x = Math.PI / 2;
        s.position.set(par.x + par.sx / 2, par.y + par.sy / 2, par.z + par.sz / 2 + cek);
        s.castShadow = s.receiveShadow = doluMod();
        g.add(s); continue;
      }
      if (par.foto && doluMod()) {
        const k = cihazFoto(par.foto);
        if (k.mal) { const s = new THREE.Mesh(KUTU, k.mal); s.scale.set(par.sx, par.sy, par.sz); s.position.set(par.x + par.sx / 2, par.y + par.sy / 2, par.z + par.sz / 2); s.userData.fotoYuz = par.yuz; s.receiveShadow = true; g.add(s); continue; }
      }
      const bicimli = parcaBicimi(par);
      const yuvarlakEkle = (grup, x, y, z) => { // yatık silindir: raftaki şişe, bas-kilit düğmesi (z), ayak borusu (x)
        const s = new THREE.Mesh(SIL, malzeme), yan = par.yuvarlak === 'x';
        if (yan) { s.rotation.z = Math.PI / 2; s.scale.set(par.sy, par.sx, par.sz); } else { s.rotation.x = Math.PI / 2; s.scale.set(par.sx, par.sz, par.sy); }
        s.position.set(x + par.sx / 2, y + par.sy / 2, z + par.sz / 2); s.castShadow = s.receiveShadow = doluMod(); grup.add(s);
      };
      if (par.yuvarlak && !(ops.kapakAcik && par.ac)) { yuvarlakEkle(g, par.x, par.y, par.z + (ops.kapakAcik && par.cek ? par.cek : 0)); continue; }
      if (par.sekil === 'sil') {
        const s = new THREE.Mesh(SIL, malzeme);
        s.scale.set(par.r * 2, par.h, par.r * 2);
        s.position.set(par.x, par.y + par.h / 2, par.z + (ops.kapakAcik && par.cek ? par.cek : 0));
        if (ops.kapakAcik && par.ac && par.ac.yon !== 'ust') { // dönen donanım (köşe döner sepet): mil çevresindeki eksene bağlanır
          const a = par.ac, anahtar = a.x + '|' + a.z + '|' + a.yon;
          let eksen = eksenler.get(anahtar);
          if (!eksen) { eksen = new THREE.Group(); eksen.position.set(a.x, 0, a.z); eksen.rotation.y = a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75); eksenler.set(anahtar, eksen); g.add(eksen); }
          s.position.set(par.x - a.x, par.y + par.h / 2, par.z - a.z);
          eksen.add(s);
        } else g.add(s);
      } else if (par.sekil === 'egik' && par.ozel?.dolgu === 'cam') { // üstü eğik camlı kapak: boşluklu levha
        const a = ops.kapakAcik && par.ac; let yer = g;
        if (a) { yer = new THREE.Group(); yer.position.set(a.x, 0, a.z); yer.rotation.y = a.yon === 'sol' ? -1.75 : 1.75; g.add(yer); }
        bicimEkle(yer, ozelBicim(par.ozel, par.sx, par.sy, par.sz, { u0: par.e.u0, u1: par.e.u1 }), par, 'z', par.x - (a ? a.x : 0), par.y, par.z - (a ? a.z : 0), malzeme, km || kapakCizgi);
      } else if (par.sekil === 'egik' || par.sekil === 'yatik') { // yatik: arkaya yatan tahta (merdiven yanı), alt ve üst ucu yere paralel; egik: üstü (ve eğimli tablada altı) eğik kutu: köşeleri tek tek yerleştirilir
        const geo = KUTU.clone(), pos = geo.attributes.position, e = par.e;
        for (let i = 0; i < pos.count; i++) {
          const px = pos.getX(i) + 0.5, py = pos.getY(i), pz = pos.getZ(i) + 0.5, t = e?.eksen === 'x' ? px : pz;
          if (par.yt) { pos.setXYZ(i, px * par.sx, py < 0 ? 0 : par.sy, (py < 0 ? par.yt.alt : par.yt.ust) + pz * par.yt.en); continue; }
          pos.setXYZ(i, px * par.sx, py < 0 ? e.a0 + (e.a1 - e.a0) * t : e.u0 + (e.u1 - e.u0) * t, pz * par.sz);
        }
        geo.computeVertexNormals(); geo.computeBoundingBox(); geo.computeBoundingSphere();
        gecici.push(geo);
        const ek = new THREE.Mesh(geo, malzeme);
        ek.position.set(par.x, par.y, par.z);
        ek.castShadow = ek.receiveShadow = doluMod();
        const a = ops.kapakAcik && par.ac; let yer = g; // eğik dolabın kapağı da menteşesinde açılır
        if (a) { yer = new THREE.Group(); yer.position.set(a.x, 0, a.z); yer.rotation.y = a.yon === 'sol' ? -1.75 : 1.75; g.add(yer); ek.position.set(par.x - a.x, par.y, par.z - a.z); }
        yer.add(ek);
        const kenar = par.tur === 'kulp' ? null : km || (par.tur === 'kapak' ? kapakCizgi : null);
        if (kenar) {
          const kg = new THREE.EdgesGeometry(geo);
          gecici.push(kg);
          const l = new THREE.LineSegments(kg, kenar);
          l.position.copy(ek.position); l.raycast = () => {};
          yer.add(l);
        }
      } else if (par.sekil === 'ceyrek') {
        const c = new THREE.Mesh(par.ayna ? CEYREK_AYNA : CEYREK, malzeme);
        c.scale.set(par.rx, par.h, par.rz);
        c.position.set(par.x, par.y, par.z);
        c.castShadow = c.receiveShadow = doluMod();
        g.add(c);
        if (km) { // gerçekçi görünümde kenar çizgisi çizilmez
          const l = new THREE.LineSegments(par.ayna ? CEYREK_AYNA_KENAR : CEYREK_KENAR, km);
          l.scale.copy(c.scale); l.position.copy(c.position);
          l.raycast = () => {};
          g.add(l);
        }
      } else if (ops.kapakAcik && par.ac) {
        // Kapak menteşe ekseni etrafında dışarı döner
        const a = par.ac, ust = a.yon === 'ust' || a.yon === 'alt', anahtar = a.x + '|' + a.z + '|' + a.yon + (ust ? '|' + a.y : '');
        let eksen = eksenler.get(anahtar);
        if (!eksen) {
          eksen = new THREE.Group();
          eksen.position.set(ust ? 0 : a.x, ust ? a.y : 0, a.z);
          if (ust) eksen.rotation.x = a.yon === 'alt' ? a.aci ?? 0.6 : -(a.aci ?? 1.2); // kalkar kapak üst kenarı etrafında yukarı kalkar
          else eksen.rotation.y = a.aci ?? (a.yon === 'sol' ? -1.75 : 1.75);
          eksenler.set(anahtar, eksen);
          g.add(eksen);
        }
        if (par.yuvarlak) { yuvarlakEkle(eksen, ust ? par.x : par.x - a.x, ust ? par.y - a.y : par.y, par.z - a.z); continue; }
        if (bicimli) { bicimEkle(eksen, bicimli.b, par, bicimli.yon, ust ? par.x : par.x - a.x, ust ? par.y - a.y : par.y, par.z - a.z, malzeme, km || (par.tur === 'kapak' ? kapakCizgi : null)); continue; }
        const kag = kutuEkle(eksen, ust ? par.x : par.x - a.x, ust ? par.y - a.y : par.y, par.z - a.z, par.sx, par.sy, par.sz, malzeme, par.tur === 'kulp' ? null : km || (par.tur === 'kapak' ? kapakCizgi : null), true, yr(par));
        if (par.kabartma && doluMod()) kabartmaUygula(kag, par);
      } else {
        const cek = ops.kapakAcik && par.cek ? par.cek : 0, kay = ops.kapakAcik && par.kay ? par.kay : 0;
        if (bicimli) { bicimEkle(g, bicimli.b, par, bicimli.yon, par.x + kay, par.y, par.z + cek, malzeme, km || (par.tur === 'kapak' ? kapakCizgi : null)); continue; }
        const kag = kutuEkle(g, par.x + kay, par.y, par.z + cek, par.sx, par.sy, par.sz, malzeme, par.tur === 'kulp' ? null : km || (par.tur === 'kapak' || par.tur === 'cihaz' ? kapakCizgi : null), true, yr(par));
        if (par.kabartma && doluMod()) kabartmaUygula(kag, par);
      }
    }
    for (const kova of susKova.values()) { // toplanan süslemeler: malzeme başına tek ağ
      const geo = kutulardanGeo(kova.kutular);
      gecici.push(geo);
      const ag = new THREE.Mesh(geo, kova.malzeme);
      ag.receiveShadow = doluMod();
      ag.userData.kutular = kova.kutular; // fotoğraf dökümü kutuları buradan okur
      kova.ana.add(ag);
    }
    if (m.tip === 'not_yazi' || m.tip === 'olcu_cizgi') { // yazısı duvarın önünde, her açıdan okunur
      const etiket = etiketSprite(m.tip === 'olcu_cizgi' ? olc(Math.max(m.w, m.h)) : String(m.not || 'Not').slice(0, 40), m.tip === 'olcu_cizgi');
      etiket.position.set(m.w / 2, m.h + (m.tip === 'olcu_cizgi' && m.h > m.w ? -m.h / 2 : 95), 70 + (m.on || 0));
      g.add(etiket);
    }
    lambaIsigi(g, m);
    // Işık bandı (üst dolabın altında perde): kapak renginde, modül boyunca. Taç aşağıda koşu olarak çizilir.
    {
      const tk2 = TANIM[m.tip], duzUst = tk2.sinif === 'ust' && !['davlumbaz', 'davlumbaz_ada', 'ust_lkose', 'ust_kavis', 'ust_kavis_acik', 'ust_ayna'].includes(m.tip) && !MOBILYA.test(m.tip);
      if (p.ayar?.bant && duzUst && m.y >= 1100 && m.y <= 1900) kutuEkle(g, 0, -45, m.d, m.w, 45, KAPAK_K, mat(renkBul({ mat: 'kapak' }, m), 'kapak'), km);
    }
    // Tezgah aydınlatması: üst dolabın altında LED şerit ve yumuşak ışık (ilk 10 dolap gerçek ışık verir)
    const tn = TANIM[m.tip];
    if (p.ayar?.led && !tel && tn.sinif === 'ust' && !m.tip.startsWith('davlumbaz') && !MOBILYA.test(m.tip) && m.y >= 1100 && m.y <= 1900 && !altiDolu(p, m)) {
      const lk = m.tip === 'ust_lkose', dd = lk ? Math.min(m.kol || 320, m.d) : m.d;
      const serit = new THREE.Mesh(KUTU, LED_MAT);
      serit.scale.set(m.w - 60, 6, 14); serit.position.set(m.w / 2, -3, dd - 60);
      serit.raycast = () => {};
      g.add(serit);
      if (ledSayisi < 6) {
        ledSayisi++;
        const isik = new THREE.PointLight(0xffe2ad, ops.aksam ? 1.5 : 0.55, 1.5, 1.6);
        isik.position.set(m.w / 2, -90, dd - 120);
        g.add(isik);
      }
    }
    // Baza ışığı: bazanın üst kenarında, dolabın altında şerit; zemine yumuşak ışık vurur
    if (p.ayar?.ledBaza && !tel && ['alt', 'boy'].includes(tn.sinif) && m.y < 50 && !MOBILYA.test(m.tip)) for (const q of parcalar(m)) if (q.ad === 'Baza' && !q.sekil && q.sx > 100) {
      const serit = new THREE.Mesh(KUTU, LED_MAT);
      serit.scale.set(q.sx, 6, 10); serit.position.set(q.x + q.sx / 2, q.y + q.sy - 5, q.z + q.sz + 8);
      serit.raycast = () => {};
      g.add(serit);
      if (ledSayisi < 10) { ledSayisi++; const isik = new THREE.PointLight(0xffe2ad, ops.aksam ? 0.9 : 0.25, 0.9, 1.6); isik.position.set(q.x + q.sx / 2, q.y + q.sy - 30, q.z + q.sz + 60); g.add(isik); }
    }
    if (acilis.length) {
      const ag = new THREE.BufferGeometry();
      ag.setAttribute('position', new THREE.Float32BufferAttribute(acilis, 3));
      const al = new THREE.LineSegments(ag, cizgi(tel ? 0xffd27a : 0xd9731a, 1));
      al.raycast = () => {};
      g.add(al);
    }
    if (m.id === secili && m.tip !== 'olcu_cizgi') g.add(etiket(`${m.w} × ${m.h} × ${m.d}`, m.w / 2, m.h + 170, m.d / 2));
    kok.add(g);
  }

  // Tezgahlar
  const tk = gercek ? null : cizgi(tel ? 0xcfd8e3 : 0x23272d, tel ? 0.9 : 0.35);
  const kolonlar = p.moduller.filter(engelMi).map(o => {
    const k = kutu(o, oda), g = kertmePayi(null, p), [gx, gz] = xEksenli(o.duvar) ? [g.x, g.z] : [g.z, g.x];
    return { x0: k.x0 - gx, x1: k.x1 + gx, y0: k.y0 - g.y, y1: k.y1 + g.y, z0: k.z0 - gz, z1: k.z1 + gz };
  });
  // Listeden seçilen öğenin (tezgah, kaplama, taç…) parçaları vurgu renginde çerçevelenir. bas: kok'taki ilk parçanın sırası
  const yapiVurgu = (anahtar, bas) => {
    if (ops.yapiSecili !== anahtar) return;
    for (const o of kok.children.slice(bas)) {
      if (!o.isMesh) continue;
      o.updateMatrix(); o.geometry.computeBoundingBox();
      const k = o.geometry.boundingBox.clone().applyMatrix4(o.matrix), l = new THREE.LineSegments(KENAR, cizgi(VURGU, 1));
      k.getCenter(l.position); k.getSize(l.scale).addScalar(4);
      l.raycast = () => {}; l.userData.duvar = o.userData.duvar; kok.add(l);
    }
  };
  let yapiBas = kok.children.length;
  if (!gizliKume.has('tezgah')) for (const b of tezgahlar(p)) {
    // Tezgah da kolonların çevresinden kesilir
    let parca = [{ x: b.x0, y: b.y, z: b.z0, sx: b.x1 - b.x0, sy: TEZGAH_K, sz: b.z1 - b.z0 }];
    for (const e of kolonlar) parca = parca.flatMap(q => cikar(q, e));
    for (const q of parca) {
      const tgm = plakaSec ? null : gmHazirla(malzemeRenkten(renk.tezgah), q.sx, q.sz, q.sx >= q.sz ? 'u' : 'v'); // katalogdan gerçek tezgah malzemesi
      const tm = tgm ? mat('', 'tezgah', '', 1, 1, tgm) : mat(renk.tezgah, 'tezgah', ds.tezgah, tekrar(q.sx / 1200), tekrar(q.sz / 1200));
      const tz = kutuEkle(kok, q.x, q.y, q.z, q.sx, q.sy, q.sz, tm, tk, true, p.ayar?.tezgahKenar === 'yuvarlak' ? Math.max(1.5, Math.min(14, TEZGAH_K / 2 - 2)) : 1.5);
      tz.raycast = () => {};
      // tezgah, dayandığı duvarın dolaplarıyla birlikte gizlenir (kenar çizgisi kok'a hemen ardından eklenir)
      const dv = b.z0 < 1 ? 'arka' : b.x0 < 1 ? 'sol' : b.x1 > oda.w - 1 ? 'sag' : b.z1 > oda.d - 1 ? 'on' : null;
      if (dv) { tz.userData.duvar = dv; kok.children[kok.children.length - 1].userData.duvar = dv; }
    }
  }
  // Bitiş ayrıntıları: tezgah süpürgeliği ve damlalıklı kenar (tezgah malzemesinde), oda süpürgeliği
  {
    const ekle = (e, m, r) => {
      const o = kutuEkle(kok, e.x0, e.y0, e.z0, e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0, m, tk, true, r);
      o.raycast = () => {};
      if (e.duvar) { o.userData.duvar = e.duvar; if (tk) kok.children[kok.children.length - 1].userData.duvar = e.duvar; }
    };
    const ayrinti = gizliKume.has('tezgah') ? [] : [...tezgahSupurgelikleri(p), ...tezgahDamlaliklari(p)];
    if (ayrinti.length) { const tm = mat(renk.tezgah, 'tezgah'); for (const e of ayrinti) ekle(e, tm, 2); }
    yapiVurgu('tezgah', yapiBas); yapiBas = kok.children.length;
    const sup = gizliKume.has('supurgelik') ? [] : supurgelikler(p).filter(e => !gizliKume.has('duvar:' + e.duvar));
    if (sup.length) { const sm = mat(renk.supurgelik || '#f3f2ee', 'govde'); for (const e of sup) ekle(e, sm, 1.5); }
    yapiVurgu('supurgelik', yapiBas); yapiBas = kok.children.length;
  }
  // Ada ekleri: yan ve arka bitiş paneli (kapak renginde) ve arka kenarda bar yükseltisi (tezgah malzemesinde)
  if ((p.ayar?.adaPanel || p.ayar?.adaBar) && !gizliKume.has('adaEk')) {
    const pm = mat(renk.kapak, 'kapak', ds.kapak, 1, 1), bm = mat(renk.tezgah, 'tezgah'), K = KAPAK_K;
    for (const e of adaEkleri(p)) {
      const o = kutuEkle(kok, e.x0, e.y0, e.z0, e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0, e.tur === 'bar' ? bm : pm, tk);
      o.raycast = () => {};
    }
    yapiVurgu('adaEk', yapiBas);
  }
  yapiBas = kok.children.length;
  // Taç: üst ve boy dolapların üstünde, seçilen modelin profiliyle ve seçilen kapak renginde; kesim listesiyle aynı hesaptan gelir
  if (p.ayar?.kornis && !gizliKume.has('tac')) {
    for (const e of tacKutulari(taclar(p))) {
      const o = kutuEkle(kok, e.x0, e.y0, e.z0, e.x1 - e.x0, e.y1 - e.y0, e.z1 - e.z0, mat(e.renk, 'kapak'), tk);
      o.raycast = () => {};
      if (e.duvar) { o.userData.duvar = e.duvar; if (tk) kok.children[kok.children.length - 1].userData.duvar = e.duvar; }
    }
    yapiVurgu('tac', yapiBas);
  }
  yapiBas = kok.children.length;
  // Tezgah arası: duvara dayalı tezgahların üstünde, üst dolap altına kadar kaplama
  const fy = tel ? null : fayansAyari(p);
  if ((p.ayar?.arasi ?? 1) && !gizliKume.has('arasi') && !fy?.arasi.acik) {
    const ad = ds.arasi && ds.arasi !== 'duz' ? ds.arasi : '', periyot = ad === 'mermer' ? 1200 : 600;
    const duzAm = mat(renk.arasi || '#e4e8e2', 'arasi');
    const arMd = malzemeRenkten(renk.arasi); // katalogdan gerçek kaplama (duvar seramiği, taş…)
    const amYap = (uz, yuk) => { const g = gmHazirla(arMd, uz, yuk, 'v'); return g ? mat('', 'arasi', '', 1, 1, g) : ad ? mat(renk.arasi || '#e4e8e2', 'arasi', ad, tekrar(uz / periyot), tekrar(yuk / periyot)) : duzAm; };
    for (const r of tezgahArasi(p)) {
      if (gizliKume.has('duvar:' + r.duvar)) continue;
      const boyuna = r.duvar === 'arka' || r.duvar === 'on', K = 10, am = amYap(r.a1 - r.a0, r.y1 - r.y0); // kaplama duvar boyunca x ekseninde mi uzanıyor
      const ar = boyuna ? kutuEkle(kok, r.a0, r.y0, r.duvar === 'arka' ? 0 : oda.d - K, r.a1 - r.a0, r.y1 - r.y0, K, am, tk, false)
        : kutuEkle(kok, r.duvar === 'sol' ? 0 : oda.w - K, r.y0, r.a0, K, r.y1 - r.y0, r.a1 - r.a0, am, tk, false);
      ar.raycast = () => {};
      ar.userData.duvar = r.duvar; kok.children[kok.children.length - 1].userData.duvar = r.duvar;
    }
    yapiVurgu('arasi', yapiBas);
  }
  if (fy && (fy.arasi.acik || fy.duvar.acik || fy.zemin.acik)) { yapiBas = kok.children.length; fayansCiz(p, fy, renk, tk); if (fy.arasi.acik) yapiVurgu('arasi', yapiBas); }
  if (ops.olculer && !yuru) olcuCiz(p);
  // Çalışma üçgeni: evye, ocak ve buzdolabı arasında tezgah üstü hizasında çizgi ve mesafeler
  if (ops.ucgen) {
    const y = 960, n = ops.ucgen.noktalar, pts = [];
    for (let i = 0; i < 3; i++) {
      const a = n[i], b = n[(i + 1) % 3];
      pts.push(a.x, y, a.z, b.x, y, b.z);
      const s = yaziSprite(String(ops.ucgen.kenarlar[i]), tel);
      s.position.set((a.x + b.x) / 2, y + 120, (a.z + b.z) / 2);
      kok.add(s);
    }
    const ug = new THREE.BufferGeometry();
    ug.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const ul = new THREE.LineSegments(ug, new THREE.LineBasicMaterial({ color: 0xe0661f, depthTest: false }));
    ul.renderOrder = 8; ul.raycast = () => {};
    kok.add(ul);
  }
  hareketKur();
  if (oynuyor) hareketIlerle();
  dekorCiz(p);
  orthoAyarla();
  kok.updateMatrixWorld(true); // sonraki kare beklenmeden tıklama/sürükleme doğru çalışsın
  gorunurluk();
  renderer.shadowMap.needsUpdate = true;
  kirli = true;
}

// Duvar boyunca ölçü zincirleri: zeminde alt sıra (boşluklar dahil), duvarda üst sıra
function olcuCiz(p) {
  const { oda } = p, tel = durum.mod === 'tel';
  const noktalar = [];
  const cizgiEkle = (a, b) => noktalar.push(...a, ...b);
  const zincir = (duvar, liste, y, uzak, yerde) => {
    const boy = xEksenli(duvar) ? oda.w : oda.d;
    const sinir = v => Math.max(0, Math.min(boy, v));
    const kenar = [...new Set([0, boy, ...liste.flatMap(m => [sinir(m.x), sinir(m.x + m.w)])])].sort((a, b) => a - b);
    const P3 = (a, kay = 0) => {
      const u = yerde ? uzak + kay : uzak, yy = yerde ? y : y + kay;
      return duvar === 'arka' ? [a, yy, u] : duvar === 'sol' ? [u, yy, a] : duvar === 'sag' ? [oda.w - u, yy, a] : [a, yy, oda.d - u];
    };
    cizgiEkle(P3(0), P3(boy));
    for (const k of kenar) cizgiEkle(P3(k, -45), P3(k, 45));
    for (let i = 1; i < kenar.length; i++) {
      const uz = kenar[i] - kenar[i - 1];
      if (uz < 1) continue;
      const s = yaziSprite(olc(uz), tel);
      s.position.set(...P3((kenar[i] + kenar[i - 1]) / 2, 140));
      kok.add(s);
    }
  };
  for (const d of DUVAR_LISTE) {
    const hepsi = p.moduller.filter(m => m.duvar === d && !gizliKume.has(m.id));
    const alt = hepsi.filter(m => m.y === 0), ust = hepsi.filter(m => m.y > 0 && TANIM[m.tip].sinif === 'ust');
    if (alt.length || d === 'arka') zincir(d, alt, 6, Math.max(700, ...alt.map(m => m.d + 140)), true);
    if (ust.length) zincir(d, ust, Math.max(...ust.map(m => m.y + m.h)) + 70, 12, false);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(noktalar, 3));
  const l = new THREE.LineSegments(g, cizgi(tel ? 0xe8eef5 : 0x1b2530, 1));
  l.raycast = () => {};
  kok.add(l);
}

const yaziOnbellek = new Map();
// Not ve ölçü etiketi: yazının uzunluğuna göre genişleyen, zeminli etiket
function etiketSprite(yazi, olcu) {
  const a = 'etiket|' + yazi + '|' + olcu;
  let malzeme = yaziOnbellek.get(a);
  if (!malzeme) {
    const c = document.createElement('canvas'), g = c.getContext('2d'), font = '600 44px system-ui, sans-serif';
    g.font = font;
    c.width = Math.min(1024, Math.ceil(g.measureText(yazi).width) + 44); c.height = 72;
    g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = olcu ? '#1f7ae0' : '#ffe08a'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = olcu ? '#ffffff' : '#3a2a00'; g.fillText(yazi, c.width / 2, 38, c.width - 20);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    malzeme = new THREE.SpriteMaterial({ map: t, depthTest: false });
    malzeme.userData.oran = c.width / c.height;
    yaziOnbellek.set(a, malzeme);
  }
  const s = new THREE.Sprite(malzeme);
  s.scale.set(130 * malzeme.userData.oran, 130, 1); s.renderOrder = 9;
  s.raycast = () => {};
  return s;
}

function yaziSprite(yazi, acik) {
  const a = yazi + '|' + acik;
  let malzeme = yaziOnbellek.get(a);
  if (!malzeme) {
    const c = document.createElement('canvas');
    c.width = 192; c.height = 80;
    const g = c.getContext('2d');
    g.font = '600 50px system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = 9; g.strokeStyle = acik ? '#10161d' : '#ffffff'; g.strokeText(yazi, 96, 42);
    g.fillStyle = acik ? '#ffffff' : '#1b2530'; g.fillText(yazi, 96, 42);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    malzeme = new THREE.SpriteMaterial({ map: t, depthTest: false });
    yaziOnbellek.set(a, malzeme);
  }
  const s = new THREE.Sprite(malzeme);
  s.scale.set(430, 180, 1); s.renderOrder = 9;
  s.raycast = () => {};
  return s;
}


function etiket(yazi, x, y, z) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 96;
  const g = c.getContext('2d');
  g.fillStyle = 'rgba(20,28,38,0.9)';
  g.beginPath(); g.roundRect(4, 4, 504, 88, 22); g.fill();
  g.fillStyle = '#fff'; g.font = '600 46px system-ui, sans-serif';
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(birimMetin(yazi + ' mm'), 256, 50);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false }));
  s.scale.set(640, 120, 1); s.position.set(x, y, z); s.renderOrder = 10;
  s.raycast = () => {};
  return s;
}

// ---- Etkileşim ------------------------------------------------------------------

function isin(e) {
  const r = renderer.domElement.getBoundingClientRect();
  fare.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  aktifKam.updateMatrixWorld();
  ray.setFromCamera(fare, aktifKam);
}

function modulBul(e) {
  isin(e);
  for (const h of ray.intersectObjects(kok.children, true)) {
    let o = h.object;
    while (o && !o.userData.id) o = o.parent;
    if (o && !o.visible) continue; // kamera arkasında kaldığı için gizlenen duvarın modülü
    if (o) return { id: o.userData.id, nokta: h.point.clone().multiplyScalar(1000) };
    if (h.object.userData.zemin) return null;
  }
  return null;
}

// Modüle denk gelmeyen tıklamanın değdiği yüzey: 'duvar:arka' …, 'tavan' ya da null. Zemine ve oda dışına tıklamak seçimi bırakır;
// gizlenen yüzey tıklanamaz (görünürlük listesinden seçilir). Plan görünüşünde yüzey seçilmez.
function yuzeyBul(e) {
  if (aktifKam !== cam) return null;
  isin(e);
  const a = cikisYuzeyi(ray.ray.origin.clone().multiplyScalar(1000), ray.ray.direction, proje);
  return !a || a === 'zemin' || gizliKume.has(a) ? null : a;
}
// Sağ tık menüsü için: noktada modül yoksa altındaki yüzey
export const yuzeyKimligi = e => yok ? null : modulBul(e) ? null : yuzeyBul(e);

// İşaretçinin altındaki duvar noktası: { duvar, a: duvar boyunca konum (mm), y: yerden (mm) }.
// Kameraya en uzak geçerli duvar alınır (öndeki duvar gizli olduğu için içerideki, görünen duvar budur).
function duvarNoktasi(e) {
  isin(e);
  const o = ray.ray.origin.clone().multiplyScalar(1000), d = ray.ray.direction, { w: W, d: D, h: H } = proje.oda;
  let en = null;
  for (const [duvar, eksen, deger] of [['arka', 'z', 0], ['on', 'z', D], ['sol', 'x', 0], ['sag', 'x', W]]) {
    if (Math.abs(d[eksen]) < 1e-6) continue;
    const t = (deger - o[eksen]) / d[eksen];
    if (t <= 0) continue;
    const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t;
    if (y < 0 || y > H || x < -1 || x > W + 1 || z < -1 || z > D + 1) continue;
    if (!en || t > en.t) en = { t, duvar, a: eksen === 'z' ? x : z, y };
  }
  return en ? { duvar: en.duvar, a: en.a, y: en.y } : null;
}
let noktaAlici = null;
// Bir sonraki tıklamalar seçim yerine duvar noktası olarak verilir (iki noktayla ölçü çizmek için); null ile kapanır
// gez: işaretçi gezerken noktayla çağrılır (yapıştığı yer olcuImlec ile gösterilir)
let noktaGez = null, imlecG = null;
// serbest: noktalar duvara bağlı değildir, oda içindeki herhangi bir yerdir ({ p: [x, y, z], ad, tur }); miknatis: köşe ve kenarlara yapışır
let noktaSerbest = false, miknatis = true, yakalama = null;
export function noktaIste(fn, gez = null, serbest = false, mik = true) { if (yok) return null; noktaAlici = fn; noktaGez = fn ? gez : null; noktaSerbest = !!fn && serbest; miknatis = mik; renderer.domElement.style.cursor = fn ? 'crosshair' : ''; if (!fn) { olcuImlec(null); serbestImlec(null); } }
// Ölçü noktası: işaretçi bir dolabın üstündeyse dolabın o noktası, değilse arkasındaki duvar (eğik bakışta da kenar tam bulunur)
function olcuNoktasiBul(e) {
  if (noktaSerbest) { const n = serbestNokta(e); return n && { ...n, shift: e.shiftKey }; }
  const h = modulBul(e), m = h && proje.moduller.find(o => o.id === h.id);
  if (m && m.duvar !== 'ada' && TANIM[m.tip].sinif !== 'tesisat') return { duvar: m.duvar, a: xEksenli(m.duvar) ? h.nokta.x : h.nokta.z, y: h.nokta.y, id: m.id };
  return duvarNoktasi(e);
}
// Serbest ölçü noktası: işaretçinin altındaki ilk görünen yüzey (dolap parçası, duvar, zemin, tavan); mıknatıs açıksa (Alt basılı değilse)
// yakındaki köşe, kenar ortası ya da kenar çizgisi. Dönen: { p: [x, y, z] mm, ad, tur: 'kose' | 'orta' | 'kenar' | 'oda' | 'yuzey' }
function serbestNokta(e) {
  isin(e);
  const r = renderer.domElement.getBoundingClientRect(), o = ray.ray.origin.clone().multiplyScalar(1000), d = ray.ray.direction.clone();
  let yuzey = null, parca = null;
  for (const h of ray.intersectObjects(kok.children, true)) {
    let g = h.object; while (g && !g.userData.id) g = g.parent;
    if (g && !g.visible) continue;
    if (!g || !(h.object.isMesh)) break;
    const m = proje.moduller.find(q => q.id === g.userData.id);
    if (!m || TANIM[m.tip].sinif === 'tesisat' && m.tip !== 'pencere' && m.tip !== 'kapi') continue;
    yuzey = { p: h.point.toArray().map(v => v * 1000), ad: TANIM[m.tip].ad, tur: 'yuzey', t: h.distance * 1000 };
    const geo = h.object.geometry; if (!geo.boundingBox) geo.computeBoundingBox();
    const b = geo.boundingBox, mw = h.object.matrixWorld, K = [];
    for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) K.push(new THREE.Vector3(x, y, z).applyMatrix4(mw).multiplyScalar(1000).toArray());
    if (K.every(q => isFinite(q[0]))) { // parçanın kendi kutusu: köşeleri ve kenarları (tezgah, kapak, raf…)
      const y = kutuYakalama(TANIM[m.tip].ad + ' parçası', [0, 0, 0], 0, 1, 1, 1), e2 = (i, j, k) => K[i * 4 + j * 2 + k];
      const ad = TANIM[m.tip].ad + ' parçası';
      y.noktalar.forEach(q => { q.p = trilin(e2, q.p); q.ad = `${ad}: ${q.tur === 'kose' ? 'köşe' : /yüz/.test(q.ad) ? 'yüz ortası' : 'kenar ortası'}`; });
      y.kenarlar.forEach(k => { k.a = trilin(e2, k.a); k.b = trilin(e2, k.b); k.ad = ad + ': kenar'; });
      parca = y;
    }
    break;
  }
  if (!yuzey) { // oda yüzeyi: kameranın görebildiği ilk yüz (dışarıdan bakınca öndeki duvarlar gizlidir)
    const { w: W, d: Dd, h: H } = proje.oda, c = o;
    for (const [ad, i, v, ic] of [['zemin', 1, 0, c.y > 0], ['tavan', 1, H, c.y < H && !gizliKume.has('tavan')], ['arka duvar', 2, 0, c.z > 0 && !gizliKume.has('duvar:arka')], ['ön duvar', 2, Dd, c.z < Dd && !gizliKume.has('duvar:on')], ['sol duvar', 0, 0, c.x > 0 && !gizliKume.has('duvar:sol')], ['sağ duvar', 0, W, c.x < W && !gizliKume.has('duvar:sag')]]) {
      const dv = d.getComponent(i); if (!ic || Math.abs(dv) < 1e-9) continue;
      const t = (v - c.getComponent(i)) / dv; if (t <= 0) continue;
      const p = [c.x + d.x * t, c.y + d.y * t, c.z + d.z * t]; p[i] = v;
      if (p[0] < -1 || p[0] > W + 1 || p[1] < -1 || p[1] > H + 1 || p[2] < -1 || p[2] > Dd + 1) continue;
      if (!yuzey || t < yuzey.t) yuzey = { p, ad: ad[0].toUpperCase() + ad.slice(1), tur: 'yuzey', t };
    }
  }
  if (miknatis && !e.altKey) {
    if (!yakalama) yakalama = yakalamaListesi(proje, gizliKume);
    const v = new THREE.Vector3(), ekran = p => { v.set(p[0] / 1000, p[1] / 1000, p[2] / 1000).project(aktifKam); return v.z > 1 || v.z < -1 ? null : [(v.x + 1) / 2 * r.width, (1 - v.y) / 2 * r.height]; };
    const liste = parca ? { noktalar: [...parca.noktalar, ...yakalama.noktalar], kenarlar: [...parca.kenarlar, ...yakalama.kenarlar] } : yakalama;
    const y = yapistir([e.clientX - r.left, e.clientY - r.top], liste, ekran, { o: o.toArray(), d: d.toArray() }, e.pointerType === 'touch' ? 26 : 14);
    if (y) return { p: y.p.map(q => Math.round(q * 10) / 10), ad: y.ad, tur: y.tur };
  }
  return yuzey && { p: yuzey.p.map(q => Math.round(q)), ad: yuzey.ad, tur: 'yuzey' };
}
const trilin = (e2, s) => { // birim kutudaki noktanın parça kutusundaki karşılığı (köşelerin ağırlıklı toplamı)
  const p = [0, 0, 0];
  for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) { const w = (i ? s[0] : 1 - s[0]) * (j ? s[1] : 1 - s[1]) * (k ? s[2] : 1 - s[2]); if (w) { const q = e2(i, j, k); p[0] += q[0] * w; p[1] += q[1] * w; p[2] += q[2] * w; } }
  return p;
};
// Serbest ölçü çizimi: o = { nokta, ilk, yazi, olcumler: [{ p, q, yazi }] }; null ile gizlenir. Noktanın rengi yapıştığı yeri söyler.
let serbestG = null;
const NOKTA_RENK = { kose: 0xe8590c, oda: 0xe8590c, orta: 0x1f7ae0, kenar: 0x2f9e44, yuzey: 0x6b7480 };
export function serbestImlec(o) { if (yok) return null;
  if (serbestG) { scene.remove(serbestG); serbestG.traverse(q => q.geometry?.dispose()); serbestG = null; }
  kirli = true;
  if (!o) return;
  const g = serbestG = new THREE.Group(), V = p => new THREE.Vector3(p[0] / 1000, p[1] / 1000, p[2] / 1000);
  const uzak = p => aktifKam === cam ? cam.position.distanceTo(V(p)) : 6;
  const mat = (renk, op = 1) => new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, depthTest: false });
  const cubuk = (a, b, renk, op = 1, kat = 1) => {
    const A = V(a), B = V(b), L = A.distanceTo(B); if (L < 1e-5) return;
    const k = Math.max(0.0015, (uzak(a) + uzak(b)) / 2 * 0.0018) * kat, m = new THREE.Mesh(new THREE.CylinderGeometry(k, k, L, 6), mat(renk, op));
    m.position.copy(A).add(B).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), B.clone().sub(A).normalize());
    m.renderOrder = 8; m.raycast = () => {}; g.add(m);
  };
  const isaret = (p, tur) => {
    const s = uzak(p) * 0.009, m = new THREE.Mesh(tur === 'kose' || tur === 'oda' ? new THREE.OctahedronGeometry(s) : new THREE.SphereGeometry(s * 0.8, 12, 8), mat(NOKTA_RENK[tur] || 0x6b7480));
    m.position.copy(V(p)); m.renderOrder = 9; m.raycast = () => {}; g.add(m);
  };
  const yazi = (p, metin) => { const s = etiketSprite(metin, true); s.scale.multiplyScalar(uzak(p) * 0.036 / 130); s.position.copy(V(p)); s.renderOrder = 10; g.add(s); };
  const olcu = (p, q, metin, renk) => {
    cubuk(p, q, renk);
    const f = [0, 1, 2].filter(i => Math.abs(q[i] - p[i]) >= 1);
    if (f.length > 1) { const a = [...p]; for (const i of [0, 2, 1]) { const b = [...a]; b[i] = q[i]; if (b[i] !== a[i]) cubuk(a, b, [0xd9480f, 0x2f9e44, 0x1971c2][i], 0.45, 0.6); a[i] = b[i]; } } // eksen bileşenleri: soldan sağa, yükseklik, derinlik
    isaret(p, 'kose'); isaret(q, 'kose');
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2]; m[1] += uzak(m) * 30;
    yazi(m, metin);
  };
  for (const c of o.cizgiler || []) cubuk(c.p, c.q, 0xd6336c, 0.9, 0.8); // hizalama hatları (hiza.js)
  for (const k of o.olcumler || []) olcu(k.p, k.q, k.yazi, 0x1f7ae0);
  if (o.ilk && o.nokta) olcu(o.ilk.p, o.nokta.p, o.yazi || '', 0xe0442f);
  else if (o.ilk) isaret(o.ilk.p, 'kose');
  if (o.nokta) { isaret(o.nokta.p, o.nokta.tur); if (!o.ilk && o.yazi) { const p = [...o.nokta.p]; p[1] += uzak(p) * 40; yazi(p, o.yazi); } }
  scene.add(g);
}
// Ölçü imleci: yapışılan dikey ve yatay hat, nokta ve yazısı; ilk nokta seçildiyse aradaki ölçü de görünür. null ile gizlenir.
// o: { duvar, a, y, on, yazi, ilk: { a, y } | null, yatay }
export function olcuImlec(o) { if (yok) return null;
  if (imlecG) { scene.remove(imlecG); imlecG.traverse(q => q.geometry?.dispose()); imlecG = null; }
  kirli = true;
  if (!o) return;
  const { w: W, d: D, h: H } = proje.oda, L = xEksenli(o.duvar) ? W : D, g = imlecG = new THREE.Group();
  g.scale.setScalar(0.001);
  const P3 = (a, y) => o.duvar === 'arka' ? [a, y, o.on] : o.duvar === 'on' ? [a, y, D - o.on] : o.duvar === 'sol' ? [o.on, y, a] : [W - o.on, y, a];
  const uz = aktifKam === cam ? cam.position.distanceTo(new THREE.Vector3(...P3(o.a, o.y)).multiplyScalar(0.001)) * 1000 : 6000; // uzaktan da yakından da aynı kalınlıkta ve okunur boyda
  const ince = Math.max(2, uz * 0.0022);
  const cubuk = (a0, a1, y0, y1, renk, op) => {
    const ga = Math.max(ince, a1 - a0), gy = Math.max(ince, y1 - y0), x = xEksenli(o.duvar);
    const ag = new THREE.Mesh(new THREE.BoxGeometry(x ? ga : 3, gy, x ? 3 : ga), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: op, depthTest: false }));
    ag.position.set(...P3((a0 + a1) / 2, (y0 + y1) / 2)); ag.renderOrder = 8; ag.raycast = () => {}; g.add(ag);
  };
  if (!o.ilk || o.yatay) cubuk(o.a, o.a, 0, H, 0x1f7ae0, 0.55);
  if (!o.ilk || !o.yatay) cubuk(0, L, o.y, o.y, 0x1f7ae0, o.ilk ? 0.55 : 0.3);
  let ya = o.a, yy = o.y + uz * 0.04;
  if (o.ilk) {
    const { a, y } = o.ilk;
    if (o.yatay) { cubuk(Math.min(a, o.a), Math.max(a, o.a), y - 4, y + 4, 0xe0442f, 1); cubuk(a, a, y - 60, y + 60, 0xe0442f, 1); cubuk(o.a, o.a, y - 60, y + 60, 0xe0442f, 1); ya = (a + o.a) / 2; yy = y + uz * 0.04; }
    else { cubuk(a - 4, a + 4, Math.min(y, o.y), Math.max(y, o.y), 0xe0442f, 1); cubuk(a - 60, a + 60, y, y, 0xe0442f, 1); cubuk(a - 60, a + 60, o.y, o.y, 0xe0442f, 1); ya = a; yy = (y + o.y) / 2; }
  } else cubuk(o.a - ince * 2.5, o.a + ince * 2.5, o.y - ince * 2.5, o.y + ince * 2.5, 0xe0442f, 1);
  if (o.yazi) { const s = etiketSprite(o.yazi, true); s.position.set(...P3(ya, yy)); s.scale.multiplyScalar(uz * 0.036 / 130); s.renderOrder = 10; g.add(s); }
  scene.add(g);
}
// Duvara tam karşıdan bakış: dolap kenarları üst üste binmeden görünür
export function duvaraBak(duvar) { if (yok) return null;
  const { w: W, d: D, h: H } = proje.oda, L = xEksenli(duvar) ? W : D;
  kamera('3b');
  cam.fov = 30; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  const dusey = THREE.MathUtils.degToRad(cam.fov) / 2, yatay = Math.atan(Math.tan(dusey) * cam.aspect);
  const u = Math.max(L / 2000 * 1.12 / Math.tan(yatay), H / 2000 * 1.25 / Math.tan(dusey)) + 0.6, h = H / 2000;
  const [x, z, dx, dz] = duvar === 'arka' ? [W / 2000, 0, 0, 1] : duvar === 'on' ? [W / 2000, D / 1000, 0, -1] : duvar === 'sol' ? [0, D / 2000, 1, 0] : [W / 1000, D / 2000, -1, 0];
  controls.target.set(x, h, z); cam.position.set(x + dx * u, h, z + dz * u);
  controls.update(); kirli = true;
}
// Yerleştirme kipi: sürüklenmeden bırakılan tıklama seçim yerine oda yüzeyindeki nokta olarak verilir (kamera bu sırada çevrilebilir).
// onizle: işaretçi gezerken noktayla (ya da null ile) çağrılır; yerleşecek kutuyu hayalet() ile gösterir.
let yerAlici = null, yerOnizle = null, hayaletAg = null, hayaletIz = '', onizleKare = 0;
export function yerIste(fn, onizle = null) { if (yok) return null;
  yerAlici = fn; yerOnizle = fn ? onizle : null;
  renderer.domElement.style.cursor = fn ? 'copy' : '';
  if (!fn) hayalet(null);
}
export const yerNoktasi = e => yok ? null : yuzeyNoktasi(e); // sağ tık menüsünde "buraya yapıştır" için
// İşaretçinin altındaki oda yüzeyi: oda içinde zemin { tur: 'zemin', x, z } ya da duvar { tur: 'duvar', duvar, a, y }
function yuzeyNoktasi(e) {
  isin(e);
  const v = new THREE.Vector3();
  if (ray.ray.intersectPlane(ZEMIN, v)) {
    v.multiplyScalar(1000);
    if (v.x > 0 && v.x < proje.oda.w && v.z > 0 && v.z < proje.oda.d) return { tur: 'zemin', x: v.x, z: v.z };
  }
  const n = duvarNoktasi(e);
  return n ? { tur: 'duvar', ...n } : null;
}
// Yerleştirme önizlemesi: kutu (mm, oda ekseninde) yarı saydam çizilir; null ile gizlenir
export function hayalet(k, renk = VURGU) { if (yok) return null;
  const iz = k ? [k.x0, k.x1, k.y0, k.y1, k.z0, k.z1, renk].map(Math.round).join() : '';
  if (iz === hayaletIz) return;
  hayaletIz = iz;
  if (!k) { if (hayaletAg) hayaletAg.visible = false; kirli = true; return; }
  if (!hayaletAg) {
    hayaletAg = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ color: renk, transparent: true, opacity: 0.32, depthWrite: false }));
    const cizgi = new THREE.LineSegments(new THREE.EdgesGeometry(hayaletAg.geometry), new THREE.LineBasicMaterial({ color: renk }));
    cizgi.raycast = () => {};
    hayaletAg.add(cizgi);
    hayaletAg.raycast = () => {}; hayaletAg.renderOrder = 9;
    scene.add(hayaletAg);
  }
  hayaletAg.material.color.setHex(renk); hayaletAg.children[0].material.color.setHex(renk);
  hayaletAg.position.set((k.x0 + k.x1) / 2000, (k.y0 + k.y1) / 2000, (k.z0 + k.z1) / 2000);
  hayaletAg.scale.set(Math.max(1, k.x1 - k.x0) / 1000, Math.max(1, k.y1 - k.y0) / 1000, Math.max(1, k.z1 - k.z0) / 1000);
  hayaletAg.visible = true; kirli = true;
}
// Ekran noktasındaki modülün kimliği (sağ tık menüsü için)
export function modulKimligi(e) { if (yok) return null; return modulBul(e)?.id || null; }

let hafif = false;
let isaretci = null; // kilitli çizimde (müşteri bağlantısı) dokunulan dolabı bildirir
export function isaretAl(fn) { isaretci = fn; }
const parmak = new Set(); // ekrana değen parmaklar (pointerId)
function bas(e) {
  if (yuru) { yuru.fare = { x: e.clientX, y: e.clientY, bx: e.clientX, by: e.clientY, id: e.pointerId, oynadi: false, esik: e.pointerType === 'touch' ? 10 : 5 }; try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* yakalama olmadan da çalışır */ } return; }
  if (renderde) return;
  if (e.button !== 0) return;
  if (saltOkunur) { surukle = isaretci && parmak.size < 2 ? { x: e.clientX, y: e.clientY, esik: e.pointerType === 'touch' ? 10 : 5, isaret: modulBul(e)?.id || '' } : null; return; }
  const dokun = e.pointerType === 'touch';
  if (dokun && parmak.size > 1) { surukle = null; return; } // ikinci parmak: görüş hareketi, seçim ya da taşıma yok
  if (noktaAlici) { surukle = { x: e.clientX, y: e.clientY, oynadi: false, id: null, esik: dokun ? 10 : 5, olcu: true }; return; } // bırakınca nokta olur; sürüklenirse görüş döner
  if (yerAlici) { surukle = { x: e.clientX, y: e.clientY, oynadi: false, id: null, esik: dokun ? 10 : 5, yer: true }; return; } // bırakınca yerleştirilir; sürüklenirse görüş döner
  const h = modulBul(e);
  surukle = { x: e.clientX, y: e.clientY, oynadi: false, id: h?.id || null, esik: dokun ? 10 : 5 }; // parmak fareden daha çok titrer
  if (!h) return;
  // Dokunmatik: seçili olmayan modül sürüklenmez. Parmak görüşü çevirir; dokunup bırakınca modül seçilir,
  // seçili modül sürüklenince taşınır. Böylece görüşü çevirirken dolaplar yanlışlıkla yerinden oynamaz.
  // Kapı, pencere ve kolon gibi oda öğelerinde aynı kural fareyle de geçerlidir: görüş çevrilirken yerlerinden oynamazlar.
  const m = proje.moduller.find(o => o.id === h.id);
  if (!m) return;
  if ((dokun || TANIM[m.tip].sinif === 'yapi') && secili !== h.id && !secimde(h.id)) { surukle.dokunSec = true; surukle.ekle = e.shiftKey; return; }
  if (m.kilit) { surukle.dokunSec = true; surukle.ekle = e.shiftKey; return; } // yeri kilitli: seçilir, sürüklenmez
  // Sürükleme düzlemi: duvar modülünde duvara paralel düşey düzlem, adada yatay düzlem
  const n = m.duvar === 'ada' ? new THREE.Vector3(0, 1, 0)
    : xEksenli(m.duvar) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
  const nokta = h.nokta.clone().multiplyScalar(0.001);
  surukle.duzlem = new THREE.Plane().setFromNormalAndCoplanarPoint(n, nokta);
  surukle.bas = h.nokta;
  surukle.ilk = { x: m.x, z: m.z };
  surukle.duvar = m.duvar;
  controls.enabled = false;
  try { renderer.domElement.setPointerCapture(e.pointerId); } catch { /* işaretçi artık geçerli değilse yakalama olmadan sürer */ }
  if (e.shiftKey) cb.sec(h.id, true); // Shift: seçime ekle / çıkar
  else if (secili !== h.id && !secimde(h.id)) cb.sec(h.id);
}
let seciliKume = new Set();
let gizliKume = new Set();
const secimde = id => seciliKume.has(id);
const ZEMIN = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const duvarNormali = d => xEksenli(d) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);

function oynat(e) {
  if (yuru) { // çizim parmakla tutulup çekilir gibi döner
    const f = yuru.fare; if (!f || f.id !== e.pointerId) return;
    if (!f.oynadi && Math.hypot(e.clientX - f.bx, e.clientY - f.by) < f.esik) return;
    const k = THREE.MathUtils.degToRad(cam.fov) / Math.max(200, renderer.domElement.clientHeight);
    f.oynadi = true; yuru.yon += (e.clientX - f.x) * k; yuru.egim = Math.max(-1.2, Math.min(1.1, yuru.egim + (e.clientY - f.y) * k)); f.x = e.clientX; f.y = e.clientY; yuru.dondu = true; return;
  }
  if (noktaGez && !surukle && e.pointerType !== 'touch') {
    cancelAnimationFrame(onizleKare);
    onizleKare = requestAnimationFrame(() => { if (noktaGez) noktaGez(olcuNoktasiBul(e)); });
    return;
  }
  if (yerOnizle && !surukle && e.pointerType !== 'touch') { // yerleştirme kipinde işaretçi gezerken modülün oturacağı yer gösterilir
    cancelAnimationFrame(onizleKare);
    onizleKare = requestAnimationFrame(() => { if (yerOnizle) yerOnizle(yuzeyNoktasi(e)); });
    return;
  }
  if (!surukle || !surukle.duzlem) return;
  if (!surukle.oynadi && Math.hypot(e.clientX - surukle.x, e.clientY - surukle.y) < surukle.esik) return;
  if (!surukle.oynadi) { surukle.oynadi = true; cb.tasiBasla(surukle.id); }
  isin(e);
  // Duvar modülü zeminde başka bir duvarın dibine sürüklenirse o duvara geçer
  if (surukle.duvar !== 'ada') {
    const z = new THREE.Vector3();
    if (ray.ray.intersectPlane(ZEMIN, z)) {
      z.multiplyScalar(1000);
      const W = proje.oda.w, D = proje.oda.d;
      if (z.x > 0 && z.x < W && z.z > 0 && z.z < D) {
        const u = { arka: z.z, sol: z.x, sag: W - z.x, on: D - z.z };
        const yakin = Object.keys(u).sort((a, b) => u[a] - u[b])[0];
        if (yakin !== surukle.duvar && u[yakin] < 350 && u[surukle.duvar] > 700) {
          const m = proje.moduller.find(o => o.id === surukle.id);
          const yeniX = m ? cb.duvarDegis(surukle.id, yakin, (xEksenli(yakin) ? z.x : z.z) - m.w / 2) : null;
          if (yeniX != null) {
            surukle.duvar = yakin; surukle.ilk = { x: yeniX }; surukle.bas = z.clone();
            surukle.duzlem = new THREE.Plane().setFromNormalAndCoplanarPoint(duvarNormali(yakin), z.clone().multiplyScalar(0.001));
            return;
          }
        }
      }
    }
  }
  const v = new THREE.Vector3();
  if (!ray.ray.intersectPlane(surukle.duzlem, v)) return;
  v.multiplyScalar(1000);
  const dx = v.x - surukle.bas.x, dz = v.z - surukle.bas.z;
  if (surukle.duvar === 'ada') cb.tasi(surukle.id, { x: surukle.ilk.x + dx, z: surukle.ilk.z + dz });
  else cb.tasi(surukle.id, { x: surukle.ilk.x + (xEksenli(surukle.duvar) ? dx : dz) });
}

function birak(e) {
  if (yuru) { const f = yuru.fare; if (!f || f.id !== e.pointerId) return; yuru.fare = null; if (!f.oynadi && e.type === 'pointerup') yuruDokun(e); return; }
  if (!surukle) return;
  const s = surukle; surukle = null;
  controls.enabled = true;
  if (s.isaret !== undefined) { if (s.isaret && isaretci && e.type === 'pointerup' && Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.esik) isaretci(s.isaret); return; }
  if (s.olcu) { if (noktaAlici && e.type === 'pointerup' && Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.esik) { const n = olcuNoktasiBul(e); if (n) noktaAlici(n); } return; }
  if (s.yer) {
    if (yerAlici && e.type === 'pointerup' && Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.esik) { const n = yuzeyNoktasi(e); if (n) yerAlici(n); }
    return;
  }
  if (s.oynadi) cb.tasiBitti(s.id);
  else if (e.type === 'pointerup' && Math.hypot(e.clientX - s.x, e.clientY - s.y) < s.esik) {
    if (!s.id) cb.sec(null, false, yuzeyBul(e));
    else if (s.dokunSec) cb.sec(s.id, !!s.ekle);
  }
}

// ---- Kamera ve çıktı ---------------------------------------------------------------

export function kamera(ad) { if (yok) return null;
  if (!proje) return;
  kirli = true;
  const W = proje.oda.w / 1000, D = proje.oda.d / 1000, H = proje.oda.h / 1000;
  const hedef = new THREE.Vector3(W / 2, H * 0.36, D * 0.4);
  aktifKam = cam;
  controls.object = cam;
  controls.enableRotate = true;
  const uzak = Math.max(W, D);
  if (ad === 'ust') {
    aktifKam = ortho;
    ortho.position.set(W / 2, 20, D / 2); ortho.up.set(0, 0, -1);
    ortho.lookAt(W / 2, 0, D / 2); ortho.zoom = 1; orthoAyarla();
    controls.object = ortho; controls.enableRotate = false;
    controls.target.set(W / 2, 0, D / 2);
    controls.update();
    return;
  }
  cam.fov = ad === 'ic' ? 74 : 42; // iç görünüşte geniş açı
  cam.updateProjectionMatrix();
  if (ad === 'ic') { // ön duvarın önünden, göz hizasında arka duvara bakış
    cam.up.set(0, 1, 0);
    cam.position.set(W * 0.5, Math.min(1.6, H * 0.62), D * 0.97);
    controls.target.set(W * 0.5, Math.min(1.25, H * 0.5), D * 0.3);
    controls.update();
    return;
  }
  if (ad === 'kose') { // dolapların en uzağındaki köşeden, göz hizasında dolaplara bakış (sunum görüntüsü için)
    const dolap = proje.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif));
    let cx = W / 2, cz = D * 0.4;
    if (dolap.length) {
      cx = 0; cz = 0;
      for (const m of dolap) { const k = kutu(m, proje.oda); cx += (k.x0 + k.x1) / 2000; cz += (k.z0 + k.z1) / 2000; }
      cx /= dolap.length; cz /= dolap.length;
    }
    const pay = 0.25;
    let en = null;
    for (const [x, z] of [[pay, pay], [W - pay, pay], [pay, D - pay], [W - pay, D - pay]]) {
      const u = Math.hypot(x - cx, z - cz);
      if (!en || u > en.u) en = { x, z, u };
    }
    cam.fov = 68; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
    cam.position.set(en.x, Math.min(1.6, H * 0.62), en.z);
    controls.target.set(cx, Math.min(1.1, H * 0.45), cz);
    controls.update();
    return;
  }
  // Odanın tamamı görünecek uzaklık (dar ekranlarda yatay görüş açısı belirler)
  const dusey = THREE.MathUtils.degToRad(cam.fov) / 2;
  const c = renderer.domElement.getBoundingClientRect(), kenar = (s, alt) => { const e = renderer.domElement.parentElement?.querySelector(s), k = e?.getBoundingClientRect(); return k?.height ? Math.max(0, alt ? c.bottom - k.top : k.bottom - c.top) : 0; };
  const H0 = c.height || 1, us = Math.min(H0 * 0.35, kenar('.ust-arac', false)), al = Math.min(H0 * 0.2, kenar('.alt-bilgi', true)), acik = (H0 - us - al) / H0;
  // Dolaplar sağ duvarda soldakinden çoksa soldan bakılır; yoksa sırtları görünürdü
  const dizi = d => proje.moduller.filter(m => m.duvar === d && ['alt', 'ust', 'boy'].includes(TANIM[m.tip].sinif)).reduce((s, m) => s + m.w, 0), yon = dizi('sag') > dizi('sol') ? -1 : 1;
  const bak = ad === 'on' ? new THREE.Vector3(0, 0.12, 1)
    : ad === 'sol' ? new THREE.Vector3(yon, 0.12, 0) : new THREE.Vector3(0.55 * yon, 0.6, 0.78);
  hedef.set(W / 2, H * 0.4, D / 2); bak.normalize();
  // Odanın köşeleri ekranın açık kalan alanını tam dolduracak uzaklık ve kayma: birkaç adımda oturur
  const sag = new THREE.Vector3(0, 1, 0).cross(bak).normalize(), yuk = bak.clone().cross(sag), tY = Math.tan(dusey), tX = tY * cam.aspect, kose = [];
  for (const x of [0, W]) for (const y of [0, H]) for (const z of [0, D]) if (!(y && ad !== 'on' && ad !== 'sol' && z && (x > 0) === (yon > 0))) kose.push(new THREE.Vector3(x, y, z)); // bize en yakın üst köşe boştur, yer ayrılmaz
  let mesafe = Math.hypot(W, D, H) * 1.5;
  const orta = (us - al) / H0;
  for (let t = 0; t < 8; t++) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const k of kose) { const v = k.clone().sub(hedef), u = mesafe - v.dot(bak), X = v.dot(sag) / u / tX, Y = v.dot(yuk) / u / tY; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
    hedef.addScaledVector(sag, (x0 + x1) / 2 * tX * mesafe).addScaledVector(yuk, ((y0 + y1) / 2 + orta) * tY * mesafe);
    mesafe *= Math.max((x1 - x0) / 2 / 0.95, (y1 - y0) / 2 / (acik * 0.95));
  }
  cam.position.copy(hedef).addScaledVector(bak, mesafe);
  controls.target.copy(hedef);
  cam.up.set(0, 1, 0);
  controls.update();
}

// Kayıtlı bakış: kameranın yeri, baktığı nokta (metre) ve görüş açısı. Plan görünüşü kaydedilmez.
export function bakisAl() { if (yok) return null;
  if (aktifKam !== cam) return null;
  controls.update();
  const yuv = v => Math.round(v * 1000) / 1000;
  return { pos: cam.position.toArray().map(yuv), hedef: controls.target.toArray().map(yuv), fov: cam.fov };
}
export function bakisKoy(b) { if (yok) return null;
  if (!b || !Array.isArray(b.pos) || !Array.isArray(b.hedef)) return false;
  aktifKam = cam; controls.object = cam; controls.enableRotate = true;
  cam.fov = b.fov || 42; cam.updateProjectionMatrix(); cam.up.set(0, 1, 0);
  cam.position.fromArray(b.pos); controls.target.fromArray(b.hedef);
  controls.update();
  kirli = true;
  return true;
}

// ---- Ortam gölgesi --------------------------------------------------------------------
// Gerçekçi görünümün durgun karesinde sahne önce bir ara yüzeye çizilir, sonra derinlik bilgisinden köşelerin,
// dolap altlarının ve kapak aralarının ne kadar kapalı kaldığı hesaplanıp oralar hafifçe koyulaştırılır
// (ekran uzayında ortam gölgesi). Hareket sırasında uygulanmaz; yalnızca sahne durunca ve görüntü alınırken.
let aoHedef = null, aoSahne = null, aoKam = null, aoMat = null;
function aoKur() {
  aoHedef = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(4, 4) });
  aoHedef.depthTexture.type = THREE.UnsignedIntType;
  aoMat = new THREE.ShaderMaterial({
    uniforms: { tRenk: { value: aoHedef.texture }, tDerinlik: { value: aoHedef.depthTexture }, proj: { value: new THREE.Matrix4() },
      invProj: { value: new THREE.Matrix4() }, yaricap: { value: 0.22 }, siddet: { value: 1.15 }, agirlik: { value: 1 }, tohum: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `
      uniform sampler2D tRenk; uniform sampler2D tDerinlik; uniform mat4 proj; uniform mat4 invProj; uniform float yaricap; uniform float siddet; uniform float agirlik; uniform float tohum;
      varying vec2 vUv;
      vec3 konum(vec2 uv) { float d = texture2D(tDerinlik, uv).x; vec4 v = invProj * vec4(uv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0); return v.xyz / v.w; }
      float rastgele(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec4 renk = texture2D(tRenk, vUv);
        float golge = 0.0;
        if (texture2D(tDerinlik, vUv).x < 0.99999) {
          vec3 P = konum(vUv);
          vec3 n = normalize(cross(dFdx(P), dFdy(P)));
          float aci = rastgele(gl_FragCoord.xy + tohum) * 6.2832;
          for (int i = 0; i < 24; i++) {
            float t = (float(i) + 0.5) / 24.0, a = aci + t * 6.2832 * 5.0;
            vec3 S = P + vec3(cos(a), sin(a), 0.0) * yaricap * sqrt(t);
            vec4 c = proj * vec4(S, 1.0);
            vec2 uv = c.xy / c.w * 0.5 + 0.5;
            if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) continue;
            vec3 v = konum(uv) - P;
            float u = length(v);
            golge += max(0.0, dot(n, v) / (u + 0.0001) - 0.12) * smoothstep(yaricap * 1.6, 0.0, u);
          }
          golge = clamp(siddet * golge / 24.0, 0.0, 0.75);
        }
        gl_FragColor = vec4(renk.rgb * (1.0 - golge) * agirlik, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  aoSahne = new THREE.Scene();
  const dortgen = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), aoMat);
  dortgen.frustumCulled = false;
  aoSahne.add(dortgen);
  aoKam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
}
// Bir kare çizer: gerçekçi görünümde ortam gölgeli, diğerlerinde doğrudan
function kareCiz() {
  if (durum.mod !== 'gercek') { renderer.render(scene, aktifKam); return; }
  if (!aoHedef) aoKur();
  const b = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (aoHedef.width !== b.x || aoHedef.height !== b.y) aoHedef.setSize(b.x, b.y);
  renderer.setRenderTarget(aoHedef);
  renderer.render(scene, aktifKam);
  renderer.setRenderTarget(null);
  aoMat.uniforms.proj.value.copy(aktifKam.projectionMatrix);
  aoMat.uniforms.invProj.value.copy(aktifKam.projectionMatrixInverse);
  renderer.render(aoSahne, aoKam);
}

// ---- Yüksek kalite görüntü ------------------------------------------------------------
// Aynı bakış birçok kez çizilip ortalaması alınır. Her çizimde güneş ve dolgu ışığı biraz kaydırılır (ışık bir
// noktadan değil geniş bir yüzeyden geliyormuş gibi: gölgelerin kenarı uzaklaştıkça yumuşar), kamera piksel altı
// kaydırılır (kenarlar pürüzsüzleşir) ve ortam gölgesinin örnekleme deseni değişir (kumlanma kaybolur).
let renderde = false, biriken = 0, birikim = null, sonMat = null, sonSahne = null;
function biriktirBasla() {
  if (!aoHedef) aoKur();
  const b = renderer.getDrawingBufferSize(new THREE.Vector2());
  if (!birikim) {
    birikim = new THREE.WebGLRenderTarget(b.x, b.y, { type: THREE.HalfFloatType, depthBuffer: false });
    sonMat = new THREE.ShaderMaterial({
      uniforms: { tBirikim: { value: birikim.texture }, carpan: { value: 1 } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D tBirikim; uniform float carpan; varying vec2 vUv;
        void main() { gl_FragColor = vec4(texture2D(tBirikim, vUv).rgb * carpan, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          gl_FragColor.rgb += (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0; // düz duvarda ton basamağı görünmesin
        }`,
      depthTest: false, depthWrite: false,
    });
    sonSahne = new THREE.Scene();
    const d = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), sonMat); d.frustumCulled = false; sonSahne.add(d);
  }
  if (aoHedef.width !== b.x || aoHedef.height !== b.y) aoHedef.setSize(b.x, b.y);
  if (birikim.width !== b.x || birikim.height !== b.y) birikim.setSize(b.x, b.y);
  kok.traverse(o => { if (o.material?.depthTest === false) o.layers.set(1); });
  const eski = renderer.getClearColor(new THREE.Color()), alfa = renderer.getClearAlpha();
  renderer.setRenderTarget(birikim); renderer.setClearColor(0x000000, 1); renderer.clear(); renderer.setRenderTarget(null); renderer.setClearColor(eski, alfa);
}
// Işığın geldiği yöne dik iki eksen: ışık kaynağı bu düzlemde bir daire içinde gezdirilir (geniş ışık, yumuşak gölge)
const isikEksen = isik => { const yon = isik.position.clone().sub(isik.target.position).normalize(), u = new THREE.Vector3(0, 1, 0).cross(yon).normalize(); return [u, yon.clone().cross(u).normalize()]; };
// i. örnek: ışık, kamera ve ortam gölgesi biraz kaydırılıp çizilir, birikime eklenir. Çizimden sonra ışık ve kamera yerine döner.
function ornekCiz(i) {
  const b = renderer.getDrawingBufferSize(new THREE.Vector2()), gercek = durum.mod === 'gercek', U = aoMat.uniforms, otoTemizle = renderer.autoClear;
  const g0 = gunesIsik.position.clone(), d0 = dolguIsik.position.clone(), gR = gunesIsik.shadow.radius, dR = dolguIsik.shadow.radius;
  const r = Math.sqrt(halton(i + 1, 2)), a = halton(i + 1, 3) * Math.PI * 2, [gu, gv] = isikEksen(gunesIsik), [du, dv] = isikEksen(dolguIsik);
  try {
    gunesIsik.position.addScaledVector(gu, Math.cos(a) * r * 1.1).addScaledVector(gv, Math.sin(a) * r * 1.1);
    dolguIsik.position.addScaledVector(du, Math.cos(a + 2) * r * 2.6).addScaledVector(dv, Math.sin(a + 2) * r * 2.6);
    gunesIsik.shadow.radius = 2.2; dolguIsik.shadow.radius = 4;
    aktifKam.setViewOffset(b.x, b.y, halton(i + 1, 5) - 0.5, halton(i + 1, 7) - 0.5, b.x, b.y);
    renderer.shadowMap.needsUpdate = true; renderer.autoClear = true; aktifKam.layers.disable(1);
    renderer.setRenderTarget(aoHedef); renderer.render(scene, aktifKam);
    U.proj.value.copy(aktifKam.projectionMatrix); U.invProj.value.copy(aktifKam.projectionMatrixInverse);
    U.tohum.value = i * 7.31; U.agirlik.value = 1; U.siddet.value = gercek ? 1.4 : 0; U.yaricap.value = i % 2 ? 0.6 : 0.2; // dar ve geniş ortam gölgesi sırayla
    aoMat.blending = THREE.CustomBlending; aoMat.blendEquation = THREE.AddEquation; aoMat.blendSrc = THREE.OneFactor; aoMat.blendDst = THREE.OneFactor;
    renderer.autoClear = false;
    renderer.setRenderTarget(birikim); renderer.render(aoSahne, aoKam);
  } finally {
    renderer.setRenderTarget(null); renderer.autoClear = otoTemizle; aktifKam.clearViewOffset(); aktifKam.layers.enable(1);
    gunesIsik.position.copy(g0); dolguIsik.position.copy(d0); gunesIsik.shadow.radius = gR; dolguIsik.shadow.radius = dR;
    aoMat.blending = THREE.NormalBlending; U.tohum.value = 0; U.siddet.value = 1.15; U.yaricap.value = 0.22;
  }
}
function birikimGoster(n) {
  sonMat.uniforms.carpan.value = 1 / n; renderer.setRenderTarget(null); renderer.render(sonSahne, aoKam);
  const oto = renderer.autoClear, zemin = scene.background; // ölçü yazıları ve seçim çizgisi: ortam gölgesi değmeden, net
  try { renderer.autoClear = false; scene.background = null; aktifKam.layers.set(1); renderer.render(scene, aktifKam); }
  finally { renderer.autoClear = oto; scene.background = zemin; aktifKam.layers.set(0); aktifKam.layers.enable(1); }
}
const halton = (i, taban) => { let f = 1, r = 0; while (i > 0) { f /= taban; r += f * (i % taban); i = Math.floor(i / taban); } return r; };
export const renderSuruyor = () => renderde;
// genislik: görüntü genişliği (px), ornek: çizim sayısı, ilerleme(0..1): her birkaç çizimde çağrılır. Dönen: PNG (data URL)
export async function render({ genislik = 3840, ornek = 48, ilerleme } = {}) {
  if (renderde) return null;
  renderde = true;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight, oran = renderer.getPixelRatio();
  const sinir = renderer.capabilities.maxTextureSize || 4096;
  // en ve boy birlikte ekran kartının doku sınırına sığar (dik ekranda boy sınırı aşabiliyordu)
  const olcek = Math.min(1, sinir / Math.round(genislik), sinir / Math.max(1, Math.round(genislik * h / w)));
  const G = Math.max(1, Math.round(genislik * olcek)), Y = Math.max(1, Math.round(G * h / w));
  let veri = null;
  try {
    controls.enabled = false;
    renderer.setPixelRatio(1); renderer.setSize(G, Y, false);
    aktifKam.updateMatrixWorld(); gorunurluk(); biriktirBasla();
    for (let i = 0; i < ornek; i++) {
      ornekCiz(i);
      if (i % 4 === 3 && i < ornek - 1) { birikimGoster(i + 1); ilerleme?.((i + 1) / ornek); await new Promise(f => requestAnimationFrame(f)); }
    }
    birikimGoster(ornek);
    veri = c.toDataURL('image/png');
    ilerleme?.(1);
  } finally {
    renderer.setPixelRatio(oran); renderer.setSize(w, h, false);
    renderer.shadowMap.needsUpdate = true;
    controls.enabled = true;
    renderde = false; kirli = true;
  }
  return veri;
}

// Çabuk 360 derece gezi: noktadan altı yöne kare resimler (gezi.js YUZLER). Dönen: altı RGBA dizisi, her biri boy × boy
export async function kureYuzleri(nokta, yuzler, { boy = 1100, kenar = 1.12, ornek = 12, ilerleme } = {}) {
  if (yok || renderde || !proje) return null;
  renderde = true;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight, oran = renderer.getPixelRatio(), kam = aktifKam, yer = cam.position.clone(), don = cam.quaternion.clone(), aci = cam.fov, en = cam.aspect, l = [];
  try {
    controls.enabled = false; renderer.setPixelRatio(1); renderer.setSize(boy, boy, false);
    aktifKam = cam; cam.position.set(nokta.x / 1000, nokta.y / 1000, nokta.z / 1000); cam.fov = 2 * THREE.MathUtils.radToDeg(Math.atan(kenar)); cam.aspect = 1; cam.updateProjectionMatrix();
    const t = document.createElement('canvas'), x = t.getContext('2d', { willReadFrequently: true }); t.width = t.height = boy;
    for (const [i, [f, , u]] of yuzler.entries()) {
      cam.up.set(...u); cam.lookAt(cam.position.x + f[0], cam.position.y + f[1], cam.position.z + f[2]); cam.updateMatrixWorld(); gorunurluk(); biriktirBasla();
      for (let k = 0; k < ornek; k++) ornekCiz(k);
      birikimGoster(ornek); x.drawImage(c, 0, 0); l.push(x.getImageData(0, 0, boy, boy).data);
      ilerleme?.((i + 1) / yuzler.length); await new Promise(g => requestAnimationFrame(g));
    }
  } finally {
    cam.up.set(0, 1, 0); cam.position.copy(yer); cam.quaternion.copy(don); cam.fov = aci; cam.aspect = en; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); aktifKam = kam;
    renderer.setPixelRatio(oran); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true; controls.enabled = true; renderde = false; gorunurluk(); kirli = true;
  }
  return l;
}

// Bir karenin çizim süresi (ms, ekran kartı bitene kadar) ve çizim çağrısı sayısı; hız ölçümü için
export function kareOlc(n = 10) { if (yok) return null;
  const gl = renderer.getContext(), t = performance.now();
  for (let i = 0; i < n; i++) { renderer.render(scene, aktifKam); gl.finish(); }
  return { ms: Math.round((performance.now() - t) / n * 10) / 10, cagri: renderer.info.render.calls, ucgen: renderer.info.render.triangles };
}

// Telefonla odada gerçek boy (ar.js): dolaplar, tezgah ve cihazlar malzemesine göre birleştirilmiş ağlar olarak. Oda, kapı, pencere, lamba ve dekor girmez.
// tekId verilirse yalnız o dolap, önü bakana dönük. Başlangıç noktası sol arka köşenin zeminidir. Dönen: { parcalar, w, d }
export async function arVerisi(tekId = '') {
  if (yok || !proje) return null;
  kok.updateMatrixWorld(true);
  const tip = new Map(proje.moduller.map(m => [m.id, m])), kova = new Map(), v = new THREE.Vector3(), n = new THREE.Vector3(), t = new THREE.Vector2(), N3 = new THREE.Matrix3(), M = new THREE.Matrix4(), ters = new THREE.Matrix4();
  const tekG = tekId ? kok.children.find(g => g.userData.id === tekId) : null; if (tekId && !tekG) return null;
  if (tekG) { const s = new THREE.Vector3().setFromMatrixScale(tekG.matrixWorld), k = new THREE.Vector3(); tekG.getWorldPosition(k); ters.compose(new THREE.Vector3(k.x, 0, k.z), tekG.getWorldQuaternion(new THREE.Quaternion()), s.set(1, 1, 1)).invert(); }
  const kutuB = new THREE.Box3();
  const ekle = (o, mt, bas, adet) => {
    if (!mt?.color || mt.opacity === 0 || mt.userData.tur === 'ortu') return;
    let k = kova.get(mt); if (!k) kova.set(mt, k = { mt, pos: [], nor: [], uv: [], ix: [] });
    const g = o.geometry, P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, I = g.index, es = new Map(), eksi = M.determinant() < 0;
    if (mt.map) mt.map.matrixAutoUpdate && mt.map.updateMatrix();
    const nokta = i => {
      let y = es.get(i); if (y !== undefined) return y;
      v.fromBufferAttribute(P, i).applyMatrix4(M); kutuB.expandByPoint(v); y = k.pos.length / 3; es.set(i, y); k.pos.push(v.x, v.y, v.z);
      if (Q) n.fromBufferAttribute(Q, i).applyMatrix3(N3).normalize(); else n.set(0, 1, 0); k.nor.push(n.x, n.y, n.z);
      if (U && mt.map) { t.fromBufferAttribute(U, i).applyMatrix3(mt.map.matrix); k.uv.push(t.x, mt.map.flipY ? t.y : 1 - t.y); } else k.uv.push(0, 0);
      return y;
    };
    for (let i = bas; i + 2 < bas + adet; i += 3) { const a = nokta(I ? I.getX(i) : i), b = nokta(I ? I.getX(i + 1) : i + 1), c = nokta(I ? I.getX(i + 2) : i + 2); eksi ? k.ix.push(a, c, b) : k.ix.push(a, b, c); }
  };
  (tekG || kok).traverse(o => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.yapi || o.userData.ortu || !o.geometry?.attributes.position) return;
    let g = o; while (g && !g.userData.id) g = g.parent;
    const m = g && tip.get(g.userData.id); if (m && ['yapi', 'tesisat'].includes(TANIM[m.tip]?.sinif)) return;
    if (m && (ISIKLAR[m.tip] || m.tip === 'not_yazi' || m.tip === 'olcu_cizgi')) return;
    M.multiplyMatrices(ters, o.matrixWorld); if (!tekG) M.copy(o.matrixWorld); N3.getNormalMatrix(M);
    const I = o.geometry.index, tum = (I || o.geometry.attributes.position).count;
    if (Array.isArray(o.material)) for (const q of o.geometry.groups) ekle(o, o.material[q.materialIndex], q.start, Math.min(q.count, tum - q.start)); else ekle(o, o.material, 0, tum);
  });
  const l = [...kova.values()].filter(k => k.ix.length), resimler = new Map(), parcalar = [];
  if (!l.length) return { parcalar, w: 0, d: 0 };
  for (const k of l) {
    const { mt } = k, im = mt.map?.image; let r = null;
    if (im && (im.width || im.naturalWidth)) {
      r = resimler.get(im);
      if (!r) {
        const W = im.width || im.naturalWidth, H = im.height || im.naturalHeight, o = Math.min(1, 1024 / Math.max(W, H)), c = document.createElement('canvas'), x = c.getContext('2d'); let kay = im;
        if (im.data) { kay = document.createElement('canvas'); kay.width = W; kay.height = H; kay.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(im.data.buffer.slice(im.data.byteOffset, im.data.byteOffset + W * H * 4)), W, H), 0, 0); }
        c.width = Math.max(1, Math.round(W * o)); c.height = Math.max(1, Math.round(H * o)); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(kay, 0, 0, c.width, c.height);
        const b = await new Promise(f => c.toBlob(f, 'image/jpeg', 0.86)); r = { tuval: c, resim: { ad: `r${resimler.size}.jpg`, veri: new Uint8Array(await b.arrayBuffer()) } }; resimler.set(im, r);
      }
    }
    for (let i = 0; i < k.pos.length; i += 3) { k.pos[i] -= kutuB.min.x; k.pos[i + 2] -= kutuB.min.z; }
    parcalar.push({ pos: new Float32Array(k.pos), nor: new Float32Array(k.nor), uv: new Float32Array(k.uv), ix: new Uint32Array(k.ix), renk: [mt.color.r, mt.color.g, mt.color.b], op: mt.transparent ? mt.opacity : 1, puru: mt.roughness ?? 0.6, metal: mt.metalness ?? 0, isik: !!mt.isMeshBasicMaterial, resim: r?.resim || null, tuval: r?.tuval || null });
  }
  return { parcalar, w: kutuB.max.x - kutuB.min.x, d: kutuB.max.z - kutuB.min.z };
}

// Oda koordinatındaki (mm) bir noktanın ekrandaki yeri; sınama için
export function ekranNoktasi(x, y, z) { if (yok) return null;
  controls.update(); aktifKam.updateMatrixWorld();
  const v = new THREE.Vector3(x / 1000, y / 1000, z / 1000).project(aktifKam);
  const r = renderer.domElement.getBoundingClientRect();
  return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, arkada: !(v.z > -1 && v.z < 1) }; // arkada: nokta kameranın arkasında
}

// Görsel: ekrandaki bakışı verilen genişlikte (varsayılan 2560 px) yeniden çizer; ekran boyutu değişmez
export function png(genislik = 2560, tur = 'image/png') { if (yok) return null;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight, oran = renderer.getPixelRatio();
  try {
    renderer.setPixelRatio(1);
    renderer.setSize(genislik, Math.round(genislik * h / w), false);
    aktifKam.updateMatrixWorld(); gorunurluk(); // kamera az önce değiştiyse duvar gizleme güncel olsun
    if (durum.mod === 'gercek') { biriktirBasla(); const n = hafif ? 4 : 10; for (let i = 0; i < n; i++) ornekCiz(i); birikimGoster(n); renderer.shadowMap.needsUpdate = true; } else kareCiz();
    return c.toDataURL(tur, 0.9);
  } finally {
    renderer.setPixelRatio(oran);
    renderer.setSize(w, h, false);
    renderer.render(scene, aktifKam); biriken = 0; // ekran yeniden netleşir
  }
}

// Müşterinin odasında (odasinda.js): dolaplar verilen kameradan, bir siyah bir beyaz zeminde çizilir; iki karenin farkından saydamlık çıkar.
// k: { x, y, z, yaw, pitch, roll, f }; o: { duvar, zemin: çizimdeki yüzey de görünsün, golge: görünmeyen yüzeye gölge düşsün }
let golgeMat = null;
export function odaKaresi(k, eksen, W, H, o = {}) { if (yok || renderde || !proje) return null;
  const c = renderer.domElement, w = c.clientWidth, h = c.clientHeight, oran = renderer.getPixelRatio(), onceKam = aktifKam, once = { pos: cam.position.clone(), don: cam.quaternion.clone(), fov: cam.fov, aspect: cam.aspect }, zeminRengi = scene.background;
  const geri = [], tip = new Map(proje.moduller.map(m => [m.id, m]));
  golgeMat ||= new THREE.ShadowMaterial({ opacity: 0.32 });
  try {
    renderer.setPixelRatio(1); renderer.setSize(W, H, false);
    aktifKam = cam; cam.aspect = W / H; cam.fov = 2 * Math.atan(0.5 / k.f) * 180 / Math.PI; cam.position.set(k.x / 1000, k.y / 1000, k.z / 1000);
    cam.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(...eksen.sag), new THREE.Vector3(...eksen.ust), new THREE.Vector3(...eksen.ileri).negate()));
    cam.updateProjectionMatrix(); cam.updateMatrixWorld(); gorunurluk();
    for (const a of kok.children) {
      const m = tip.get(a.userData.id), t = m && TANIM[m.tip]; let gizle = false;
      if (m) gizle = t.sinif === 'tesisat' || (t.sinif === 'yapi' && !o.duvar);
      else if (a.isSprite || a.isLine) gizle = true;
      else if (a.userData.yapi && !(a.userData.zemin ? o.zemin : o.duvar && a.geometry?.type === 'ShapeGeometry')) { if (o.golge && a.isMesh && (a.userData.zemin || a.geometry?.type === 'ShapeGeometry')) { const eski = a.material; geri.push(() => { a.material = eski; }); a.material = golgeMat; } else gizle = true; }
      if (gizle && a.visible) { a.visible = false; geri.push(() => { a.visible = true; }); }
    }
    renderer.shadowMap.needsUpdate = true;
    const al = renk => { scene.background = new THREE.Color(renk); if (durum.mod === 'gercek') { const n = o.ornek || 6; biriktirBasla(); for (let i = 0; i < n; i++) ornekCiz(i); birikimGoster(n); } else kareCiz(); const t = document.createElement('canvas'); t.width = W; t.height = H; const g = t.getContext('2d', { willReadFrequently: true }); g.drawImage(c, 0, 0); return g.getImageData(0, 0, W, H).data; };
    const siyah = al('#000000'), beyaz = al('#ffffff'), son = 255 * tonBeyaz(renderer.toneMappingExposure); // ton eğrisi beyaz zemini hafifçe kısar: boş yer tam saydam çıksın diye fark ona göre açılır
    for (let i = 0; i < beyaz.length; i++) { if (i % 4 === 3) continue; const u = beyaz[i] - siyah[i]; beyaz[i] = u >= son - 2 ? 255 : siyah[i] + u * 255 / son; if (u >= son - 2) siyah[i] = 0; }
    return { siyah, beyaz };
  } finally {
    for (const f of geri) f();
    scene.background = zeminRengi; aktifKam = onceKam; cam.aspect = once.aspect; cam.fov = once.fov; cam.position.copy(once.pos); cam.quaternion.copy(once.don); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    renderer.setPixelRatio(oran); renderer.setSize(w, h, false); renderer.shadowMap.needsUpdate = true; kirli = true;
  }
}

// ---- Sunum videosu (video.js) ----
// Kayıt sürerken ekran çizimi bekler; kareler istenen boyda çizilir, bitince ekran eski haline döner.
let videoOnce = null;
export function videoBasla() { if (yok) return null;
  if (renderde) return false;
  renderde = true; controls.enabled = false;
  if (!aoHedef) aoKur();
  aoHedef.samples = 4; aoHedef.dispose(); // hareketli görüntüde kenarlar pürüzsüz olsun
  videoOnce = { bakis: aktifKam === cam ? { pos: cam.position.toArray(), hedef: controls.target.toArray(), fov: cam.fov } : null, oran: renderer.getPixelRatio() };
  return true;
}
// Hazır bakış ('genel' ya da 'kose') videonun en/boy oranına göre hesaplanır
export function videoBakis(ad, oran) { if (yok) return null;
  cam.aspect = oran; cam.updateProjectionMatrix(); kamera(ad === 'genel' ? '3b' : ad);
  return { pos: cam.position.toArray(), hedef: controls.target.toArray(), fov: cam.fov };
}
export function videoKare(g, b, W, H, aksSure = 0, odak = '', kat = 1) { if (yok) return null; // odak: yalnızca bu dolabın parçaları oynar
  const c = renderer.domElement, w = Math.round(W * kat), h = Math.round(H * kat);
  if (c.width !== w || c.height !== h) { renderer.setPixelRatio(1); renderer.setSize(w, h, false); }
  aktifKam = cam; cam.aspect = W / H; cam.fov = b.fov; cam.up.set(0, 1, 0); cam.position.fromArray(b.pos); cam.lookAt(...b.hedef);
  cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  if (oynuyor) { oynatSure = aksSure; hareketIlerle(); if (odak) for (const h of hareketler) if (h.m !== odak) hareketYaz(h, 0); renderer.shadowMap.needsUpdate = true; }
  gorunurluk(); kareCiz();
  g.drawImage(c, 0, 0, W, H);
}
export function videoBitir() { if (yok) return null;
  if (!videoOnce) return;
  const c = renderer.domElement, o = videoOnce; videoOnce = null;
  aoHedef.samples = 0; aoHedef.dispose();
  renderer.setPixelRatio(o.oran); renderer.setSize(c.clientWidth, c.clientHeight, false);
  cam.aspect = c.clientWidth / Math.max(1, c.clientHeight); cam.updateProjectionMatrix(); orthoAyarla();
  if (o.bakis) bakisKoy(o.bakis); else kamera('ust');
  renderer.shadowMap.needsUpdate = true; controls.enabled = true; renderde = false; kirli = true;
}

// ---- Fotoğrafik görüntü için sahne dökümü ----------------------------------------------------
// Ekranda çizili sahneyi yol izleyicinin (fotomotor.js) anladığı biçime çevirir: eksenlere paralel kutular (santimetre),
// malzeme kodları, ışıklar ve kamera. Dolap parçaları çizilmiş ağlardan okunur; ekranda ne varsa fotoğrafta da o olur.
// Duvar, zemin ve tavan proje verisinden kalınlıklı kutular olarak kurulur (ekranda bunlar kalınlıksız yüzeylerdir).
const FOTO_KOD = { camnervur: 26, camsatina: 27, cambuzlu: 28, govde: 1, kapak: 1, baza: 1, dograma: 1, seramik: 1, tezgah: 3, inox: 11, krom: 4, kulp: 4, ayna: 4, siyah: 6, arasi: 6, koyu: 8, cam: 5, isik: 9, alev: 9, duvar: 10, ahsap: 2, tul: 17, kumas: 17 };
// Parçanın malzeme türü ve deseni → motorun malzeme kodu (0: fotoğrafa girmez; tesisat ve not işaretleri)
// Tezgah arası ve duvar desenlerinin motordaki kodları (fotomotor.js, 19–25: ARTAPP eki); desensiz arası parlak yüzey (6), desensiz duvar 10
const FOTO_ARASI = { mermer: 16, metro: 24, fayans: 20, mozaik: 21, tugla: 25 }, FOTO_DUVAR = { kagit: 22, tugla: 19, beton: 23, fayans: 20 };
const fotoKod = (tur, d) => tur === 'kapak' ? (d === 'ahsap' ? 2 : 1) : tur === 'tezgah' ? (d === 'mermer' ? 16 : d === 'ahsap' ? 12 : 3)
  : tur === 'arasi' ? (FOTO_ARASI[d] || (d ? 14 : 6)) : tur === 'sari' || tur === 'mavi' || tur === 'kirmizi' ? 0 : FOTO_KOD[tur] || 1;

// Kutu olmayan ağ (silindir, çeyrek daire, eğik kesilmiş kutu): bir eksen boyunca dilimlere ayrılır, her dilim ağın o aralıkta
// kalan kısmının sınır kutusudur. Üç eksen de denenir; toplam hacmi en küçük olan (ağa en iyi oturan) seçilir. Ölçü: cm.
function fotoDilimle(o) {
  const pos = o.geometry.attributes.position, ix = o.geometry.index, v = new THREE.Vector3();
  const P = new Float32Array(pos.count * 3), alt = [1e9, 1e9, 1e9], ust = [-1e9, -1e9, -1e9];
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
    P[i * 3] = v.x * 100; P[i * 3 + 1] = v.y * 100; P[i * 3 + 2] = v.z * 100;
    for (let a = 0; a < 3; a++) { alt[a] = Math.min(alt[a], P[i * 3 + a]); ust[a] = Math.max(ust[a], P[i * 3 + a]); }
  }
  const ucgen = Math.floor((ix ? ix.count : pos.count) / 3), kose = (t, k) => (ix ? ix.getX(t * 3 + k) : t * 3 + k) * 3;
  let iyi = null;
  for (let e = 0; e < 3; e++) {
    const boy = ust[e] - alt[e];
    if (boy < 0.05) continue;
    const N = Math.max(6, Math.min(o.userData.dilim ? 72 : 48, Math.ceil(boy / (o.userData.dilim || 1)))); // dilim kalınlığı yaklaşık 1 cm (en çok 48 dilim): yuvarlak parçalar basamaklı görünmesin; kulplarda yarım santim
    const dilim = Array.from({ length: N }, () => [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]);
    for (let t = 0; t < ucgen; t++) for (let k = 0; k < 3; k++) {
      const a = kose(t, k), b = kose(t, (k + 1) % 3), a0 = P[a + e], b0 = P[b + e], kucuk = Math.min(a0, b0), buyuk = Math.max(a0, b0);
      const i0 = Math.max(0, Math.min(N - 1, Math.floor((kucuk - alt[e]) / boy * N))), i1 = Math.max(0, Math.min(N - 1, Math.ceil((buyuk - alt[e]) / boy * N) - 1));
      for (let i = i0; i <= i1; i++) {
        const lo = alt[e] + boy * i / N, hi = alt[e] + boy * (i + 1) / N, d = dilim[i];
        for (const s of [Math.max(lo, kucuk), Math.min(hi, buyuk)]) { // kenarın bu dilimde kalan parçasının iki ucu
          const u = buyuk - kucuk < 1e-9 ? 0 : (s - a0) / (b0 - a0);
          for (let c = 0; c < 3; c++) { const q = P[a + c] + (P[b + c] - P[a + c]) * u; if (q < d[c]) d[c] = q; if (q > d[c + 3]) d[c + 3] = q; }
        }
      }
    }
    let hacim = 0;
    const kutular = [];
    for (let i = 0; i < N; i++) {
      const d = dilim[i];
      if (d[3] < d[0]) continue;
      d[e] = alt[e] + boy * i / N; d[e + 3] = alt[e] + boy * (i + 1) / N;
      hacim += (d[3] - d[0]) * (d[4] - d[1]) * (d[5] - d[2]);
      kutular.push(d);
    }
    if (kutular.length && (!iyi || hacim < iyi.hacim)) iyi = { hacim, kutular };
  }
  return iyi ? iyi.kutular : [[...alt, ...ust]];
}

// W: görüntü genişliği (px); yükseklik ekrandaki çizim alanının oranından gelir. aksam: akşam ışığı. spot: projede lamba yoksa
// tavana kendiliğinden spot dizilir. Plan görünüşünde (perspektifsiz) null döner.
// kure: { x, y, z } mm verilirse o noktadan 360 derece küresel görüntü dökümü alınır; ekrandaki bakış değişmez.
export function fotoSahne({ kure = null, ...o } = {}) { if (yok) return null;
  if (!kure) return sahneDokumu(o);
  const kam = aktifKam, yer = cam.position.clone();
  aktifKam = cam; cam.position.set(kure.x / 1000, kure.y / 1000, kure.z / 1000);
  try { const sc = sahneDokumu({ ...o, H: o.W / 2 }); if (sc) sc.cam.kure = 1; return sc; }
  finally { cam.position.copy(yer); cam.updateMatrixWorld(); aktifKam = kam; gorunurluk(); kirli = true; }
}
function sahneDokumu({ W = 1200, H: Histenen = 0, aksam = false, spot = true } = {}) {
  if (!proje || aktifKam !== cam) return null;
  kok.updateMatrixWorld(true); cam.updateMatrixWorld(); gorunurluk();
  // H verilmişse aynen kullanılır (canlı fotoğraf ekrandaki bakışla birebir örtüşmeli); verilmezse ekran oranından, en çok 1,5 kat boy
  const c = renderer.domElement, H = Histenen > 0 ? Math.round(Histenen) : Math.max(240, Math.round(W * Math.min(1.5, c.clientHeight / Math.max(1, c.clientWidth))));
  const { oda } = proje, ow = oda.w / 10, oh = oda.h / 10, od = oda.d / 10, K = 10, out = [], rk = new THREE.Color();
  const ekle = (x0, y0, z0, x1, y1, z1, r, g, b, kod) => {
    if (!(x1 - x0 >= 0 && y1 - y0 >= 0 && z1 - z0 >= 0)) return;
    const ince = 0.02; // sıfır kalınlıklı kutu ışını kaçırır
    if (x1 - x0 < ince) { x0 -= ince / 2; x1 += ince / 2; }
    if (y1 - y0 < ince) { y0 -= ince / 2; y1 += ince / 2; }
    if (z1 - z0 < ince) { z0 -= ince / 2; z1 += ince / 2; }
    out.push(x0, y0, z0, x1, y1, z1, r, g, b, kod);
  };
  const renkli = (k, hex, kod) => { rk.set(hex); ekle(k[0], k[1], k[2], k[3], k[4], k[5], rk.r, rk.g, rk.b, kod); };

  // Çizilmiş parçalar
  const fotoTex = plakaSec ? plaka(plakaSec.id).veri : null; // katalog tezgahının resmi (yüklüyse)
  // Katalogdan gerçek malzemeler: motorun çoklu resim dokusu (malzeme kodu 100 + sıra). Resmi yüklenmemiş malzemede 0 döner.
  const texler = [], texNo = new Map();
  const fotoDokuKod = md => {
    const v = md?.dokulu ? gercekDoku(md).veri : null;
    if (!v) return 0;
    if (!texNo.has(md.id)) { texNo.set(md.id, texler.length); texler.push({ w: v.w, h: v.h, d: v.d, en: md.en / 10, boy: md.boy / 10, g: md.parlak ? 1 : 0, dm: md.damar === 'y' ? 1 : md.damar === 'x' ? 2 : 0 }); }
    return 100 + texNo.get(md.id);
  };
  // Cihaz fotoğrafı tek bir yüzü kaplar; motor dokuyu dünya ölçüsüne göre döşediğinden resim yüzün yerine göre kaydırılıp çevrilerek hazırlanır.
  // e: parçanın dünya matrisi; b: dünya kutusu (cm). Dönen: malzeme kodu
  const ters = new THREE.Matrix4(), fv = new THREE.Vector3();
  const cihazFotoKod = (k, o, b) => {
    const ust = o.userData.fotoYuz === 'ust', v = k.veri, xi = b.max.x - b.min.x, zi = b.max.z - b.min.z, ax = ust ? 1 : xi < zi ? 0 : 2; // yüzün normali: y, x ya da z
    const a0 = (ax === 0 ? b.min.z : b.min.x) * 100, c0 = (ust ? b.min.z : b.min.y) * 100, en = (ax === 0 ? zi : xi) * 100, boy = (ust ? zi : b.max.y - b.min.y) * 100;
    const W = Math.max(32, Math.min(700, Math.round(Math.max(v.w, v.h) * Math.min(1, en / boy)))), H = Math.max(32, Math.min(700, Math.round(Math.max(v.w, v.h) * Math.min(1, boy / en)))), d = new Uint8Array(W * H * 3), mod = t => ((t % 1) + 1) % 1;
    ters.copy(o.matrixWorld).invert();
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const kv = (j + 0.5) / H, p = (a0 + en * mod((i + 0.5) / W - a0 / en)) / 100, q = (c0 + boy * mod((ust ? kv : 1 - kv) - c0 / boy)) / 100;
      if (ust) fv.set(p, (b.min.y + b.max.y) / 2, q); else if (ax === 0) fv.set((b.min.x + b.max.x) / 2, q, p); else fv.set(p, q, (b.min.z + b.max.z) / 2);
      fv.applyMatrix4(ters);
      const x = Math.min(v.w - 1, Math.max(0, Math.floor((fv.x + 0.5) * v.w))), y = Math.min(v.h - 1, Math.max(0, Math.floor((ust ? fv.z + 0.5 : 0.5 - fv.y) * v.h))), s = (y * v.w + x) * 3, t = (j * W + i) * 3;
      d[t] = v.d[s]; d[t + 1] = v.d[s + 1]; d[t + 2] = v.d[s + 2];
    }
    texler.push({ w: W, h: H, d, en, boy, g: 1, dm: 0 });
    return 99 + texler.length;
  };
  const bicim = [], daralma = [], egik = []; // dekor: cisim başına biçim ve koni daralması (kutularda boş kalır); eğik elipsoitlerin ek verisi
  const kbi = [], kab = [], kabNo = new Map(); // kabartmalı kapaklar: kutu başına kabartma sırası ve yön bilgisi; kabartma tabloları
  const b3 = new THREE.Box3();
  const gorunur = o => { for (let a = o; a && a !== scene; a = a.parent) if (!a.visible) return false; return true; };
  kok.traverse(o => {
    if (!o.isMesh || o.userData.yapi || !gorunur(o)) return;
    if (o.userData.dekor) { // dekor grubu: cisimler kendi biçimleriyle (yuvarlaklar yuvarlak) eklenir
      for (const d of o.userData.dekor) {
        const n0 = out.length;
        rk.set(d.r);
        ekle(d.b[0] / 10, d.b[1] / 10, d.b[2] / 10, d.b[3] / 10, d.b[4] / 10, d.b[5] / 10, rk.r, rk.g, rk.b, d.m);
        if (out.length > n0 && d.s === 5) { bicim[n0 / 10] = 5; daralma[n0 / 10] = egik.length / 15; for (let i = 0; i < 15; i++) egik.push(i < 6 ? d.e[i] / 10 : d.e[i]); }
        else if (out.length > n0 && d.s) { bicim[n0 / 10] = d.s; daralma[n0 / 10] = d.k || 1; }
      }
      return;
    }
    if (o.userData.ortu) return; // kabartma gölgesi örtüsü: fotoğrafta gölgeyi motor kabartmadan kendi hesaplar
    const mt = Array.isArray(o.material) ? o.material.find(x => x.userData.kab) || o.material[0] : o.material; // kabartmalı kapakta ön yüzün malzemesi
    if (!mt || !mt.color || mt.opacity === 0) return;
    if (mt.userData.cihazFoto) {
      b3.setFromObject(o);
      if (mt.userData.cihazFoto.veri) ekle(b3.min.x * 100, b3.min.y * 100, b3.min.z * 100, b3.max.x * 100, b3.max.y * 100, b3.max.z * 100, 1, 1, 1, cihazFotoKod(mt.userData.cihazFoto, o, b3));
      return;
    }
    const plakali = mt.userData.tur === 'tezgah' && String(mt.userData.desen).startsWith('plaka:');
    const gmd = mt.userData.md || null, gkod = gmd ? fotoDokuKod(gmd) : 0; // gerçek malzeme: doku varsa kutunun rengi ton çarpanıdır
    const kod = mt === LED_MAT ? 9 : o.userData.gola && mt.userData.tur !== 'koyu' ? (mt.userData.tur === 'krom' ? 29 : 30) : gkod ? gkod : plakali ? (fotoTex ? 18 : 3) : mt.userData.parlak ? 6 : fotoKod(mt.userData.tur, gmd ? '' : mt.userData.desen);
    if (!kod) return;
    const e = o.matrixWorld.elements, k = gmd && !gkod ? rk.set(gmd.renk) : plakali && !fotoTex ? rk.set(plakaSec.renk) : mt.color;
    // dönüş 90°'nin katıysa (duvar ve ada modülleri) kutu eksenlere paraleldir
    const duz = [0, 1, 2].every(i => { const a = [Math.abs(e[i]), Math.abs(e[4 + i]), Math.abs(e[8 + i])].sort((x, y) => y - x); return a[1] < a[0] * 1e-3; });
    if (o.userData.kutular && (duz || !o.userData.bicim)) { // birleştirilmiş ağ: her kutu ayrı ayrı dünya koordinatına çevrilir (açık duran biçimli kapak dilimlenir)
      const a = o.userData.kutular, v0 = new THREE.Vector3(), v1 = new THREE.Vector3();
      for (let i = 0; i < a.length; i += 6) {
        v0.set(a[i], a[i + 1], a[i + 2]).applyMatrix4(o.matrixWorld); v1.set(a[i] + a[i + 3], a[i + 1] + a[i + 4], a[i + 2] + a[i + 5]).applyMatrix4(o.matrixWorld);
        ekle(Math.min(v0.x, v1.x) * 100, Math.min(v0.y, v1.y) * 100, Math.min(v0.z, v1.z) * 100, Math.max(v0.x, v1.x) * 100, Math.max(v0.y, v1.y) * 100, Math.max(v0.z, v1.z) * 100, k.r, k.g, k.b, kod);
      }
      return;
    }
    if (duz && (o.geometry === KUTU || kutuGeo.has(o.geometry))) {
      const n0 = out.length, kb = mt.userData.kab;
      b3.setFromObject(o);
      ekle(b3.min.x * 100, b3.min.y * 100, b3.min.z * 100, b3.max.x * 100, b3.max.y * 100, b3.max.z * 100, k.r, k.g, k.b, kod);
      if (kb && out.length > n0) { // kabartmalı kapak: ince eksen kapağın kalınlığıdır; yerel x (sağ) ve z (ön) eksenlerinin dünyadaki yönü işaretlenir
        // ön yüzün yönü (F) ve bakanın sağı (S) kutunun yerel ekseninde: +z yüzünde F = +z, S = +x; +x yüzünde F = +x, S = −z; −x yüzünde F = −x, S = +z
        const yz = mt.userData.kabYuz || 'z', F = yz === 'z' ? [0, 0, 1] : yz === 'x+' ? [1, 0, 0] : [-1, 0, 0], S = yz === 'z' ? [1, 0, 0] : yz === 'x+' ? [0, 0, -1] : [0, 0, 1];
        const dun = v => [e[0] * v[0] + e[4] * v[1] + e[8] * v[2], e[1] * v[0] + e[5] * v[1] + e[9] * v[2], e[2] * v[0] + e[6] * v[1] + e[10] * v[2]];
        const Fw = dun(F), Sw = dun(S), xInce = Math.abs(Fw[0]) > Math.abs(Fw[2]), ayna = (xInce ? Sw[2] : Sw[0]) < 0, onEksi = (xInce ? Fw[0] : Fw[2]) < 0;
        if (!kabNo.has(kb.anahtar)) { kabNo.set(kb.anahtar, kab.length); kab.push({ w: kb.W, h: kb.H, e: kb.egim, t: kb.ton }); }
        kbi[n0 / 10] = kabNo.get(kb.anahtar) + 1 + (ayna ? 65536 : 0) + (onEksi ? 131072 : 0);
      }
    } else if (duz && o.geometry === SIL) { // silindir (tabure, sarkıt, ayak, batarya): motora gerçek silindir olarak gider, basamaklı görünmez
      const ey = [Math.abs(e[4]), Math.abs(e[5]), Math.abs(e[6])], n0 = out.length;
      b3.setFromObject(o);
      ekle(b3.min.x * 100, b3.min.y * 100, b3.min.z * 100, b3.max.x * 100, b3.max.y * 100, b3.max.z * 100, k.r, k.g, k.b, kod);
      if (out.length > n0) { bicim[n0 / 10] = ey[1] >= ey[0] && ey[1] >= ey[2] ? 2 : ey[0] >= ey[2] ? 3 : 4; daralma[n0 / 10] = 1; }
    } else for (const d of fotoDilimle(o)) ekle(d[0], d[1], d[2], d[3], d[4], d[5], k.r, k.g, k.b, kod);
  });

  // Oda: zemin, tavan, duvarlar (kapı, pencere ve niş boşluklarıyla). Kameranın arkasında kaldığı duvar kurulmaz; içerisi oradan görünür.
  const kx = cam.position.x * 100, ky = cam.position.y * 100, kz = cam.position.z * 100;
  const icerde = kx > 0 && kx < ow && ky > 0 && ky < oh && kz > 0 && kz < od;
  const ds = proje.desen || {}, rn = proje.renk || {};
  const zFayans = fayansAyari(proje).zemin.acik, zKod = zFayans ? 0 : fotoDokuKod(malzemeRenkten(rn.zemin)), dKod = fotoDokuKod(malzemeRenkten(rn.duvar)); // katalogdan gerçek zemin ve duvar
  if (!gizliKume.has('zemin')) renkli([-K, -4, -K, ow + K, 0, od + K], zKod ? '#ffffff' : rn.zemin || '#c9a77c', zKod || (!zFayans && ds.zemin === 'parke' ? 7 : zFayans || ds.zemin === 'mermer' || ds.zemin === 'karo' ? 15 : 10));
  const tavanVar = !gizliKume.has('tavan');
  if (tavanVar) renkli([-K, oh, -K, ow + K, oh + 4, od + K], '#fbfaf7', 13);
  // Dışarıdan bakışta oda açık renkli geniş bir zemine oturur (stüdyo zemini): gölgesi düşer, arka plan boşlukta kalmaz
  if (!icerde) renkli([-3000, -6, -3000, ow + 3000, -4.05, od + 3000], '#e3e5e8', 10);
  const delik = { arka: [], on: [], sol: [], sag: [] };
  for (const m of proje.moduller) {
    if (!delik[m.duvar] || (m.tip !== 'pencere' && m.tip !== 'kapi' && m.tip !== 'nis')) continue;
    const q = kutu(m, oda), x = xEksenli(m.duvar);
    delik[m.duvar].push({ a0: (x ? q.x0 : q.z0) / 10, a1: (x ? q.x1 : q.z1) / 10, y0: m.y / 10, y1: (m.y + m.h) / 10 });
  }
  const acik = { arka: kz < 0, on: kz > od, sol: kx < 0, sag: kx > ow };
  const duvarKutu = { arka: r => [r.a0, r.y0, -K, r.a1, r.y1, 0], on: r => [r.a0, r.y0, od, r.a1, r.y1, od + K], sol: r => [-K, r.y0, r.a0, 0, r.y1, r.a1], sag: r => [ow, r.y0, r.a0, ow + K, r.y1, r.a1] };
  for (const ad of DUVAR_LISTE) {
    if (acik[ad] || gizliKume.has('duvar:' + ad)) continue;
    const L = ad === 'arka' || ad === 'on' ? ow : od;
    for (const r of delikliDikler([{ a0: 0, a1: L, y0: 0, y1: oh }], delik[ad])) renkli(duvarKutu[ad](r), dKod ? '#ffffff' : rn.duvar || '#f4f1ea', dKod || FOTO_DUVAR[ds.duvar] || 10); // duvar deseni fotoğrafa da taşınır
  }
  if (proje.ayar?.asmaTavan && tavanVar) { // duvar boyunca düşük kuşak
    const en = Math.min(50, ow / 3, od / 3), y = oh - 15;
    for (const q of [[0, y, 0, ow, oh, en], [0, y, od - en, ow, oh, od], [0, y, 0, en, oh, od], [ow - en, y, 0, ow, oh, od]]) renkli(q, '#fbfaf7', 13);
  }
  const eg = proje.ayar?.egim;
  if (eg?.duvar && tavanVar) { // eğimli tavan: motor yalnızca eksenlere paralel kutu bildiği için ince basamaklarla kurulur
    const x = eg.duvar === 'sol' || eg.duvar === 'sag', mes = Math.min(eg.mesafe, x ? oda.w : oda.d) / 10, dusuk = eg.dusuk / 10, B = 24;
    for (let i = 0; i < B; i++) {
      const a = mes * i / B, b = mes * (i + 1) / B, y = dusuk + (oh - dusuk) * i / B;
      renkli(eg.duvar === 'arka' ? [0, y, a, ow, oh, b] : eg.duvar === 'on' ? [0, y, od - b, ow, oh, od - a] : eg.duvar === 'sol' ? [a, y, 0, b, oh, od] : [ow - b, y, 0, ow - a, oh, od], '#fbfaf7', 13);
    }
  }

  // Işıklar: projedeki lambalar; tavanda spot ya da tavan lambası yoksa (ve isteniyorsa) eşit aralıklı spotlar eklenir.
  // Sarkıt tek başına odayı aydınlatmaya yetmediği için spot sayılmaz.
  const SI = aksam ? 1 : 0.4, pl = [], tavanIsigi = proje.moduller.some(m => m.tip === 'spot' || m.tip === 'plafonyer');
  for (const m of proje.moduller) {
    const guc = m.tip === 'sarkit' ? 5000 : m.tip === 'spot' ? 20000 : m.tip === 'plafonyer' ? 26000 : 0;
    if (!guc) continue;
    const q = kutu(m, oda), sarkit = m.tip === 'sarkit';
    pl.push((q.x0 + q.x1) / 20, (m.y - 60) / 10, (q.z0 + q.z1) / 20, 1, sarkit ? 0.78 : 0.86, sarkit ? 0.55 : 0.7, guc * SI);
  }
  if (spot && !tavanIsigi) {
    const nx = Math.max(1, Math.round(ow / 120)), nz = Math.max(1, Math.round(od / 120));
    for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
      const x = ow * (i + 0.5) / nx, z = od * (j + 0.5) / nz;
      pl.push(x, oh - 1, z, 1, 0.86, 0.7, 20000 * SI);
      // spotun gövdesi yalnızca içeriden bakışta çizilir: dışarıdan bakışta tavan görünmediği için havada asılı kalırdı
      if (icerde && tavanVar) renkli([x - 4, oh - 0.4, z - 4, x + 4, oh, z + 4], aksam ? '#fff1dc' : '#f4f3ef', aksam ? 9 : 1);
    }
  }
  if (!pl.length) pl.push(0, 0, 0, 0, 0, 0, 0); // motor en az bir ışık kaydı bekler
  // Güneş: en büyük pencerenin dışından, çapraz ve yukarıdan gelir; pencere yoksa önden soldan
  let gunes = [-0.5, 0.42, 0.76];
  const pencere = proje.moduller.filter(m => m.tip === 'pencere').sort((a, b) => b.w * b.h - a.w * a.h)[0];
  const dis = pencere && { arka: [0, -1], on: [0, 1], sol: [-1, 0], sag: [1, 0] }[pencere.duvar];
  if (dis) gunes = [dis[0] * 0.72 + (dis[1] ? 0.45 : 0), 0.42, dis[1] * 0.72 + (dis[0] ? 0.45 : 0)];
  const gb = Math.hypot(gunes[0], gunes[1], gunes[2]);
  gunes = gunes.map(v => v / gb);

  // Kamera: ekrandaki bakış
  const fw = new THREE.Vector3();
  cam.getWorldDirection(fw);
  const rt = new THREE.Vector3(-fw.z, 0, fw.x);
  if (rt.lengthSq() < 1e-10) rt.set(1, 0, 0);
  rt.normalize();
  const up = new THREE.Vector3().crossVectors(rt, fw);
  const N = out.length / 10, yuvarlakVar = bicim.length > 0;
  return {
    shp: yuvarlakVar ? Uint8Array.from({ length: N }, (_, i) => bicim[i] || 0) : null, shq: yuvarlakVar ? Float32Array.from({ length: N }, (_, i) => bicim[i] === 5 ? daralma[i] : daralma[i] || 1) : null, shx: egik.length ? new Float32Array(egik) : null,
    kbi: kab.length ? Int32Array.from({ length: N }, (_, i) => kbi[i] || 0) : null, kab: kab.length ? kab : null,
    boxes: new Float32Array(out), n: out.length / 10,
    cam: { p: [kx, ky, kz], fw: fw.toArray(), rt: rt.toArray(), up: up.toArray(), W, H, F: (H / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov) / 2) },
    inside: icerde, sun: gunes, sunC: [3.4, 3.05, 2.6], exp: 1.15, led: aksam ? 40 : 12, seed: 1, pl, night: aksam, texler: texler.length ? texler : null, tex: fotoTex, texG: fotoTex && plakaSec.parlak ? 1 : 0, texS: fotoTex ? plakaSec.olcek : 320,
  };
}
