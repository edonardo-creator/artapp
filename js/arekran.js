// Telefonla odada gerçek boy: pencere ve Android'de kamera üstünde yerleştirme (WebXR). iPhone'da hazırlanan dosyayı telefonun kendi ekranı açar.
import * as THREE from 'three';
import { usdzUret, yereOturt } from './ar.js';

const $ = s => document.querySelector(s);
let sec = null, veri = null, adres = '', tur = '', sira = 0;
export function arBagla(s) { sec = s; $('#arPen').addEventListener('click', tik); $('#arPen').addEventListener('change', e => { if (e.target.id === 'arNe') hazirla(); }); $('#arPen').addEventListener('close', () => { sira++; if (adres) { const a = adres; adres = ''; setTimeout(() => URL.revokeObjectURL(a), 60000); } }); }
// 'iphone' | 'android' | '' (desteklemiyor)
export async function arTuru() {
  if (tur) return tur;
  const a = document.createElement('a'); if (a.relList?.supports?.('ar')) return tur = 'iphone';
  try { if (await navigator.xr?.isSessionSupported('immersive-ar')) return tur = 'android'; } catch { /* desteklemiyor */ }
  return '';
}
const yazi = h => { $('#arDurum').innerHTML = h; };
export async function arAc() {
  const t = await arTuru(), ad = sec.seciliAd();
  $('#arSecim').hidden = !t; $('#arNe').innerHTML = `<option value="">Bütün çizim</option>${ad ? `<option value="tek">Yalnız seçili dolap (${ad})</option>` : ''}`;
  $('#arAc').hidden = $('#arBag').hidden = true; $('#arPen').showModal();
  if (t) return hazirla();
  yazi(/Android|iPhone|iPad/i.test(navigator.userAgent) ? 'Bu telefon ya da tarayıcı odada göstermeyi desteklemiyor. iPhone’da <b>Safari</b>, Android’de <b>Chrome</b> gerekir; Android’de ayrıca telefonun “Google Play Hizmetleri (AR)” desteği olmalıdır.'
    : 'Bu özellik telefonda çalışır. Çizimi bağlantıyla telefonunuza gönderin; telefonda açınca <b>Odada gör</b> düğmesine dokunun. Müşterinize gönderdiğiniz bağlantıda da aynı düğme vardır.');
  $('#arBag').hidden = !sec.baglanti;
}
const bekle = () => new Promise(f => setTimeout(f, 30));
async function hazirla() {
  const s = ++sira; $('#arAc').hidden = true; yazi('Hazırlanıyor…'); await bekle();
  try {
    veri = await sec.topla($('#arNe').value === 'tek'); if (s !== sira) return;
    if (!veri?.parcalar.length) { yazi('Gösterilecek dolap yok.'); return; }
    const b = $('#arAc'), en = `${veri.w.toLocaleString('tr-TR', { maximumFractionDigits: 2 })} m`;
    if (tur === 'iphone') {
      if (adres) URL.revokeObjectURL(adres);
      adres = URL.createObjectURL(new Blob([usdzUret(veri.parcalar, [-veri.w / 2, 0, 0])], { type: 'model/vnd.usdz+zip' }));
      b.href = adres + '#allowsContentScaling=0'; b.setAttribute('download', 'mutfak.usdz');
      yazi(`Hazır, eni ${en}. Açılınca telefonu yere doğru gezdirin; çizim yere oturunca parmağınızla sürükleyip iki parmakla çevirin. Boyu gerçek ölçüdedir, büyütülüp küçültülmez.`);
    } else { b.removeAttribute('href'); yazi(`Hazır, eni ${en}. Kamera açılınca telefonu yere doğru yavaşça gezdirin, sonra duvarın dibinde iki noktaya dokunun: önce dolapların başlayacağı köşe, sonra aynı duvarın dibinde başka bir nokta.`); }
    b.hidden = false;
  } catch (x) { console.error(x); if (s === sira) yazi('Hazırlanamadı. Çizim çok büyük olabilir; “Yalnız seçili dolap” ile deneyin.'); }
}
function tik(e) {
  if (e.target.closest('#arBag')) { $('#arPen').close(); sec.baglanti(); return; }
  if (e.target.closest('#arAc') && tur === 'android') { e.preventDefault(); xrBasla().catch(x => { console.error(x); xrBitir(); yazi('Kamera açılamadı. Tarayıcıya kamera izni verdiğinizden emin olun.'); if (!$('#arPen').open) $('#arPen').showModal(); }); }
}

// ---- Android: kamera görüntüsünün üstüne çizim ----
let xr = null;
function agKur(p) {
  const g = new THREE.Group();
  for (const q of p) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(q.pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(q.nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); geo.setIndex(new THREE.BufferAttribute(q.ix, 1));
    let map = null; if (q.tuval) { map = new THREE.CanvasTexture(q.tuval); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4; }
    const o = { color: new THREE.Color(...q.renk), map, side: THREE.DoubleSide, transparent: q.op < 1, opacity: q.op };
    g.add(new THREE.Mesh(geo, q.isik ? new THREE.MeshBasicMaterial(o) : new THREE.MeshStandardMaterial({ ...o, roughness: q.puru, metalness: Math.min(q.metal, 0.35) }))); // ortam yansıması olmadığından tam metal kararır
  }
  return g;
}
const xrYazi = t => { $('#arUst p').textContent = t; };
async function xrBasla() {
  const kok = $('#arUst'), oturum = await navigator.xr.requestSession('immersive-ar', { requiredFeatures: ['hit-test'], optionalFeatures: ['dom-overlay'], domOverlay: { root: kok } });
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true }), sahne = new THREE.Scene(), kam = new THREE.PerspectiveCamera(), cizim = agKur(veri.parcalar);
  xr = { oturum, r, cizim, kaynak: null, asama: 0, a: null, w: veri.w, kamY: [0, 1.5, 0] };
  r.xr.enabled = true; r.xr.setReferenceSpaceType('local');
  sahne.add(new THREE.HemisphereLight(0xffffff, 0xcfc8bb, 2.2)); const g = new THREE.DirectionalLight(0xffffff, 1.6); g.position.set(1, 3, 2); sahne.add(g);
  const im = new THREE.Mesh(new THREE.RingGeometry(0.06, 0.08, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xff6a00 })), nk = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.3, 12).translate(0, 0.15, 0), new THREE.MeshBasicMaterial({ color: 0xff6a00 }));
  im.visible = nk.visible = cizim.visible = false; im.matrixAutoUpdate = false; sahne.add(im, nk, cizim); Object.assign(xr, { im, nk });
  oturum.addEventListener('end', xrBitir); oturum.addEventListener('select', xrDokun);
  kok.hidden = false; $('#arPen').close(); asama(0);
  await r.xr.setSession(oturum);
  xr.kaynak = await oturum.requestHitTestSource({ space: await oturum.requestReferenceSpace('viewer') });
  r.setAnimationLoop((_, kare) => {
    if (!kare || !xr) return;
    const uzay = r.xr.getReferenceSpace(), bakan = kare.getViewerPose(uzay); if (bakan) { const p = bakan.transform.position; xr.kamY = [p.x, p.y, p.z]; }
    if (xr.asama < 2 && xr.kaynak) { const h = kare.getHitTestResults(xr.kaynak)[0]?.getPose(uzay); im.visible = !!h; if (h) im.matrix.fromArray(h.transform.matrix); } else im.visible = false;
    r.render(sahne, kam);
  });
}
function asama(n) {
  xr.asama = n; xr.cizim.visible = n === 2; xr.nk.visible = n === 1; $('#arOynat').hidden = n !== 2;
  xrYazi(n === 0 ? 'Telefonu yere doğru gezdirin. Halka çıkınca duvarın dibinde, dolapların başlayacağı köşeye dokunun.' : n === 1 ? 'Şimdi aynı duvarın dibinde, dolapların gideceği yönde ikinci bir noktaya dokunun.' : 'Gerçek boyda. Yeri kaymışsa düğmelerle düzeltin.');
}
function xrDokun() {
  if (!xr || xr.asama > 1 || !xr.im.visible) return;
  const m = xr.im.matrix.elements, n = [m[12], m[13], m[14]];
  if (!xr.asama) { xr.a = n; xr.nk.position.set(...n); asama(1); return; }
  const y = yereOturt(xr.a, n, xr.kamY, xr.w); if (!y) { xrYazi('İki nokta birbirine çok yakın. En az 15 cm uzağa dokunun.'); return; }
  xr.cizim.position.set(y.x, y.y, y.z); xr.cizim.rotation.y = y.aci; asama(2);
}
function xrOynat(is) {
  if (!xr) return;
  if (is === 'bitir') { xr.oturum.end(); return; }
  if (is === 'yeniden') { asama(0); return; }
  const c = xr.cizim, a = c.rotation.y, adim = 0.02, it = (x, z) => { c.position.x += Math.cos(a) * x + Math.sin(a) * z; c.position.z += -Math.sin(a) * x + Math.cos(a) * z; };
  if (is === 'sol') it(-adim, 0); if (is === 'sag') it(adim, 0); if (is === 'geri') it(0, -adim); if (is === 'ileri') it(0, adim);
  if (is === 'don-') c.rotation.y -= Math.PI / 180; if (is === 'don+') c.rotation.y += Math.PI / 180;
}
function xrBitir() {
  if (!xr) return; const { r, cizim, kaynak } = xr; xr = null; $('#arUst').hidden = true;
  try { kaynak?.cancel?.(); } catch { /* oturum kapandı */ }
  r.setAnimationLoop(null); cizim.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose?.(); }); r.dispose(); r.forceContextLoss?.();
}
export function arUstBagla() {
  const k = $('#arUst'); k.addEventListener('beforexrselect', e => { if (e.target.closest('button')) e.preventDefault(); });
  k.addEventListener('click', e => { const d = e.target.closest('[data-ar]'); if (d) xrOynat(d.dataset.ar); });
}
