// 360 derece oda gezisi: seçilen noktalardan küresel (eni boyunun iki katı) fotoğraflar çekilir, hepsi tek bir HTML dosyasına gömülür.
// Dosya internetsiz açılır; parmakla ya da fareyle çevrilir, noktalar arasında dokunarak geçilir. Çizen motor fotomotor.js (cam.kure).
import { TANIM } from './moduller.js';
import { kutu } from './yerlesim.js';
import { engeller, bosMu, baslangic, gozYuksekligi } from './yuruyus.js';

// [ad, genişlik (piksel), piksel başına örnek, süre]; yükseklik genişliğin yarısıdır. Örneği 0 olan, çizimin kendi gerçekçi görünümünden alınır
export const GEZI_KALITE = [['Çabuk', 3072, 0, 'birkaç saniye'], ['Fotoğraf, hızlı', 1536, 10, 'nokta başına yaklaşık 1 dakika'], ['Fotoğraf, normal', 2048, 20, 'nokta başına yaklaşık 3 dakika'], ['Fotoğraf, yüksek', 3072, 32, 'nokta başına 10 dakikadan uzun']];
// Çabuk gezinin altı kare yüzü: [bakış, sağ, yukarı]. Her yüz kenarında KENAR payıyla çizilir, ekler görünmez
export const KENAR = 1.12, YUZLER = [0, 1, 2, 3].map(i => { const s = Math.round(Math.sin(i * Math.PI / 2)), c = Math.round(Math.cos(i * Math.PI / 2)); return [[s, 0, c], [-c, 0, s], [0, 1, 0]]; }).concat([[[0, 1, 0], [-1, 0, 0], [0, 0, -1]], [[0, -1, 0], [-1, 0, 0], [0, 0, 1]]]);
// yuz: altı yüzün RGBA verisi (n × n, üst satır önce). Dönen: W × W/2 küresel resmin RGBA verisi
export function kureBirlestir(yuz, n, W) {
  const H = W / 2, o = new Uint8ClampedArray(W * H * 4), yarim = n / 2;
  for (let y = 0; y < H; y++) {
    const e = (0.5 - (y + 0.5) / H) * Math.PI, dy = Math.sin(e), ce = Math.cos(e);
    for (let x = 0; x < W; x++) {
      const a = (0.5 - (x + 0.5) / W) * 2 * Math.PI, dx = Math.sin(a) * ce, dz = Math.cos(a) * ce, ax = Math.abs(dx), ay = Math.abs(dy), az = Math.abs(dz);
      const k = ay > ax && ay > az ? (dy > 0 ? 4 : 5) : az >= ax ? (dz > 0 ? 0 : 2) : dx > 0 ? 1 : 3, [f, r, u] = YUZLER[k], t = (dx * f[0] + dy * f[1] + dz * f[2]) * KENAR;
      const px = Math.max(0, Math.min(n - 1.001, ((dx * r[0] + dz * r[2]) / t + 1) * yarim - 0.5)), py = Math.max(0, Math.min(n - 1.001, (1 - (dx * u[0] + dy * u[1] + dz * u[2]) / t) * yarim - 0.5));
      const i = px | 0, j = py | 0, fx = px - i, fy = py - j, v = yuz[k], p = (j * n + i) * 4, q = p + n * 4, h = (y * W + x) * 4;
      for (let c = 0; c < 3; c++) o[h + c] = (v[p + c] * (1 - fx) + v[p + 4 + c] * fx) * (1 - fy) + (v[q + c] * (1 - fx) + v[q + 4 + c] * fx) * fy;
      o[h + 3] = 255;
    }
  }
  return o;
}
export const EN_COK_NOKTA = 6;

const orta = k => [(k.x0 + k.x1) / 2, (k.z0 + k.z1) / 2], uz = (k, x, z) => Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1));
// Noktanın adı: en yakınındaki eşyadan. Aynı ad ikinci kez geçerse sıra numarası alır
const YER_ADI = [[/^kapi$/, 'Kapı önü'], [/^alt_evye$/, 'Evye önü'], [/^alt_ocak$|^alt_solo$/, 'Ocak önü'], [/^masa$|^sal_masa$/, 'Masa başı'], [/^pencere$/, 'Pencere önü'], [/^gen_(yatak|cift|ranza|yuksek)/, 'Yatak yanı'], [/^gar_|gardirop/, 'Gardırop önü'], [/^tv/, 'Televizyon karşısı'], [/^alt_banyo$|^ban_/, 'Lavabo önü']];
export function noktaAdi(p, n, digerleri = []) {
  const l = p.moduller.map(m => [YER_ADI.find(([r]) => r.test(m.tip))?.[1], uz(kutu(m, p.oda), n.x, n.z)]).filter(a => a[0] && a[1] < 1500).sort((a, b) => a[1] - b[1]), ad = l[0]?.[1] < 1500 ? l[0][0] : 'Odanın ortası';
  let y = ad, i = 2; while (digerleri.some(d => d.ad === y)) y = `${ad} ${i++}`;
  return y;
}
// Dokunulan yer dolabın içindeyse en yakın boş noktaya alınır; oda tamamen doluysa null
export function bosYer(p, x, z) {
  const goz = gozYuksekligi(p), E = engeller(p, goz), { oda } = p;
  if (bosMu(x, z, oda, E)) return { x: Math.round(x), z: Math.round(z) };
  let en = null;
  for (let a = 200; a <= oda.w - 200; a += 50) for (let b = 200; b <= oda.d - 200; b += 50) { const d = Math.hypot(a - x, b - z); if ((!en || d < en.d) && bosMu(a, b, oda, E)) en = { x: a, z: b, d }; }
  return en && { x: en.x, z: en.z };
}
// Noktadan bakınca ilk görünecek yön: dolapların ağırlık merkezi (radyan, 0 = +z)
export function ilkYon(p, x, z) {
  const l = p.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)).map(m => orta(kutu(m, p.oda)));
  const mx = l.length ? l.reduce((t, c) => t + c[0], 0) / l.length : p.oda.w / 2, mz = l.length ? l.reduce((t, c) => t + c[1], 0) / l.length : 0;
  return Math.hypot(mx - x, mz - z) < 50 ? Math.PI : Math.atan2(mx - x, mz - z);
}
// Önerilen noktalar: çevresi en açık yer ve oda büyükse ondan en az 1,4 m uzakta, dolaplara bakan ikinci yer
export function onerilenNoktalar(p) {
  const goz = gozYuksekligi(p), E = engeller(p, goz), { oda } = p, l = [], ekle = (x, z) => { const n = { x: Math.round(x), z: Math.round(z) }; if (!bosMu(n.x, n.z, oda, E)) return; n.yon = ilkYon(p, n.x, n.z); n.ad = noktaAdi(p, n, l); l.push(n); };
  const b = baslangic(p, goz); ekle(b.x, b.z);
  let en = null;
  for (let i = 1; i < 20; i++) for (let j = 1; j < 20; j++) {
    const x = oda.w * i / 20, z = oda.d * j / 20; if (!bosMu(x, z, oda, E)) continue;
    const u = Math.hypot(x - b.x, z - b.z); if (u < 1400) continue;
    const acik = Math.min(x, z, oda.w - x, oda.d - z, 700, ...E.map(k => uz(k, x, z))), puan = acik + Math.min(u, 2500) * 0.3;
    if (!en || puan > en.puan) en = { x, z, puan };
  }
  if (en) ekle(en.x, en.z);
  return l;
}
// Küresel resimde yönün yeri: u soldan, v üstten 0..1. yon: radyan (0 = +z), egim: yukarı artı
export const kureYeri = (yon, egim) => ({ u: (((0.5 - yon / (2 * Math.PI)) % 1) + 1) % 1, v: 0.5 - egim / Math.PI });

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Resmin 360 derece olduğunu anlatan etiket (GPano): Facebook ve Google Fotoğraflar resmi çevrilebilir gösterir
export function kureEtiketi(jpg, W, H) {
  const x = `http://ns.adobe.com/xap/1.0/\0<?xpacket begin="" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:GPano="http://ns.google.com/photos/1.0/panorama/" GPano:ProjectionType="equirectangular" GPano:UsePanoramaViewer="True" GPano:FullPanoWidthPixels="${W}" GPano:FullPanoHeightPixels="${H}" GPano:CroppedAreaImageWidthPixels="${W}" GPano:CroppedAreaImageHeightPixels="${H}" GPano:CroppedAreaLeftPixels="0" GPano:CroppedAreaTopPixels="0"/></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`;
  const b = new TextEncoder().encode(x), n = b.length + 2, c = new Uint8Array(jpg.length + n + 2);
  if (jpg[0] !== 0xff || jpg[1] !== 0xd8) return jpg;
  c.set([0xff, 0xd8, 0xff, 0xe1, n >> 8, n & 255]); c.set(b, 6); c.set(jpg.subarray(2), 6 + b.length);
  return c;
}

// Gezinin kendisi (dosyanın içinde çalışır; ARTAPP'a ihtiyaç duymaz). N: noktalar { ad, x, z, yon }, goz: mm
function oynatici(N, goz) {
  const D = document, tv = D.querySelector('canvas'), R = [...D.querySelectorAll('#duz img')], gl = tv.getContext('webgl', { antialias: false, alpha: false });
  if (!gl) return; // düz resimler kalır, parmakla kaydırılır
  const kur = (t, s) => { const g = gl.createShader(t); gl.shaderSource(g, s); gl.compileShader(g); return g; }, P = gl.createProgram();
  gl.attachShader(P, kur(gl.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}'));
  gl.attachShader(P, kur(gl.FRAGMENT_SHADER, 'precision highp float;varying vec2 p;uniform sampler2D t,o;uniform vec3 f,r,y;uniform vec2 k;uniform float g;vec3 al(sampler2D s,vec3 d){return texture2D(s,vec2(fract(.5-atan(d.x,d.z)/6.2831853),.5-asin(clamp(d.y,-1.,1.))/3.1415927)).rgb;}void main(){vec3 d=normalize(f+r*p.x*k.x+y*p.y*k.y);gl_FragColor=vec4(mix(al(o,d),al(t,d),g),1.);}'));
  gl.linkProgram(P); if (!gl.getProgramParameter(P, gl.LINK_STATUS)) return; gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(P, 0, 'a'); gl.linkProgram(P); gl.useProgram(P); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(P, n), enBuyuk = gl.getParameter(gl.MAX_TEXTURE_SIZE), doku = [];
  const dokuAl = i => { if (doku[i]) return doku[i]; const t = doku[i] = gl.createTexture(); let r = R[i]; if (r.naturalWidth > enBuyuk) { const c = D.createElement('canvas'); c.width = enBuyuk; c.height = enBuyuk / 2; c.getContext('2d').drawImage(r, 0, 0, c.width, c.height); r = c; } gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, r); for (const [a, b] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, a, b); return t; };
  let no = 0, eski = 0, gecis = 1, yon = N[0].yon, egim = -0.08, aci = 75, hizY = 0, hizE = 0, donuyor = true, son = 0, kirli = true;
  const alt = D.querySelector('#noktalar'), isaret = D.querySelector('#isaretler');
  N.forEach((n, i) => { for (const k of [alt, isaret]) { const b = D.createElement('button'); b.type = 'button'; if (k === alt) b.textContent = n.ad; else { b.innerHTML = '<i></i><b></b>'; b.lastChild.textContent = n.ad; } b.onclick = () => gec(i); k.append(b); } });
  const secili = () => [...alt.children].forEach((b, i) => b.setAttribute('aria-pressed', i === no));
  const gec = i => { if (i === no) return; eski = no; no = i; gecis = 0; donuyor = false; kirli = true; secili(); };
  if (N.length < 2) alt.hidden = true;
  const vek = (y, e) => [Math.sin(y) * Math.cos(e), Math.sin(e), Math.cos(y) * Math.cos(e)];
  const ciz = t => {
    requestAnimationFrame(ciz); const dt = Math.min(50, t - son); son = t;
    if (donuyor) { yon -= dt * 0.00006; kirli = true; }
    if (Math.abs(hizY) + Math.abs(hizE) > 1e-5) { yon += hizY * dt; egim += hizE * dt; hizY *= Math.pow(0.995, dt); hizE *= Math.pow(0.995, dt); kirli = true; }
    if (gecis < 1) { gecis = Math.min(1, gecis + dt / 450); kirli = true; }
    const o = Math.min(2, devicePixelRatio || 1), W = Math.round(innerWidth * o), H = Math.round(innerHeight * o);
    if (tv.width !== W || tv.height !== H) { tv.width = W; tv.height = H; kirli = true; }
    if (!kirli) return; kirli = false;
    egim = Math.max(-1.4, Math.min(1.4, egim)); aci = Math.max(35, Math.min(95, aci));
    const ky = Math.tan(aci * Math.PI / 360) * (W < H ? 1 : Math.min(1, 1.3 * H / W)), kx = ky * W / H, f = vek(yon, egim), r = [-Math.cos(yon), 0, Math.sin(yon)], y = vek(yon, egim + Math.PI / 2);
    gl.viewport(0, 0, W, H);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dokuAl(no)); gl.activeTexture(gl.TEXTURE1); const e = dokuAl(eski); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, dokuAl(no));
    gl.uniform1i(U('t'), 0); gl.uniform1i(U('o'), 1); gl.uniform3f(U('f'), ...f); gl.uniform3f(U('r'), ...r); gl.uniform3f(U('y'), ...y); gl.uniform2f(U('k'), kx, ky); gl.uniform1f(U('g'), gecis); gl.drawArrays(gl.TRIANGLES, 0, 3);
    N.forEach((n, i) => { // öbür noktaların yerdeki işareti
      const b = isaret.children[i], d = [n.x - N[no].x, 60 - goz, n.z - N[no].z], on = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
      const a = (d[0] * r[0] + d[2] * r[2]) / on / kx, c = (d[0] * y[0] + d[1] * y[1] + d[2] * y[2]) / on / ky, gor = i !== no && on > 0 && Math.abs(a) < 0.95 && Math.abs(c) < 0.9;
      b.hidden = !gor; if (gor) b.style.transform = `translate(${(a + 1) / 2 * innerWidth}px,${(1 - c) / 2 * innerHeight}px)`;
    });
  };
  const P2 = new Map(); let ara = 0, sonAn = 0;
  const birak = e => { P2.delete(e.pointerId); if (performance.now() - sonAn > 80) hizY = hizE = 0; };
  tv.onpointerdown = e => { tv.setPointerCapture(e.pointerId); P2.set(e.pointerId, [e.clientX, e.clientY]); donuyor = false; hizY = hizE = 0; ara = 0; D.querySelector('#ipucu').hidden = true; };
  tv.onpointermove = e => { const q = P2.get(e.pointerId); if (!q) return; const dx = e.clientX - q[0], dy = e.clientY - q[1]; P2.set(e.pointerId, [e.clientX, e.clientY]); kirli = true;
    if (P2.size > 1) { const [a, b] = [...P2.values()], u = Math.hypot(a[0] - b[0], a[1] - b[1]); if (ara) aci *= ara / u; ara = u; return; }
    const k = aci * Math.PI / 180 / innerHeight, an = performance.now(), dt = Math.max(8, an - sonAn); sonAn = an; yon += dx * k; egim += dy * k; hizY = hizY * 0.6 + dx * k / dt * 0.4; hizE = hizE * 0.6 + dy * k / dt * 0.4; };
  tv.onpointerup = tv.onpointercancel = birak;
  tv.onwheel = e => { e.preventDefault(); aci *= Math.exp(e.deltaY * 0.0008); donuyor = false; kirli = true; };
  addEventListener('keydown', e => { const k = { ArrowLeft: [0.12, 0], ArrowRight: [-0.12, 0], ArrowUp: [0, 0.08], ArrowDown: [0, -0.08] }[e.key]; if (k) { yon += k[0]; egim += k[1]; donuyor = false; kirli = true; } });
  Promise.all(R.map(r => r.decode ? r.decode().catch(() => {}) : 0)).then(() => { D.body.className = 'canli'; secili(); requestAnimationFrame(t => { son = t; ciz(t); }); });
  window.gezi = { bak: (y, e, a) => { yon = y; egim = e; if (a) aci = a; donuyor = false; kirli = true; }, git: gec, get durum() { return { no, yon, egim, aci }; } };
}

// noktalar: [{ ad, x, z, yon, resim: 'data:image/jpeg;base64,…' }]. Dönen: tek başına açılan HTML metni
export function geziDosyasi({ baslik = 'Oda gezisi', firma = {}, noktalar, goz = 1600 }) {
  const N = noktalar.map(({ ad, x, z, yon }) => ({ ad, x, z, yon }));
  return `<!doctype html><html lang="tr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>${kac(baslik)}</title><style>
*{box-sizing:border-box}html,body{margin:0;height:100%;background:#14171b;color:#fff;font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;-webkit-text-size-adjust:100%}canvas{position:fixed;inset:0;width:100%;height:100%;touch-action:none;cursor:grab;display:none}canvas:active{cursor:grabbing}
header{position:fixed;left:0;right:0;top:0;padding:calc(12px + env(safe-area-inset-top)) 16px 26px;background:linear-gradient(#000a,#0000);pointer-events:none;z-index:2;text-shadow:0 1px 3px #000}header b{display:block;font-size:17px}header span{opacity:.85;font-size:13px}
#duz{display:block}#duz figure{margin:0 0 14px;overflow-x:auto;-webkit-overflow-scrolling:touch}#duz img{display:block;height:78vh;width:auto;max-width:none}#duz figcaption{position:sticky;left:0;padding:8px 16px}#duz p{margin:0;padding:74px 16px 10px}
.canli{overflow:hidden}.canli #duz{display:none}.canli canvas{display:block}
#noktalar,#ipucu,#isaretler{display:none}.canli #noktalar{display:flex}.canli #ipucu,.canli #isaretler{display:block}.canli [hidden]{display:none!important}
#noktalar{position:fixed;left:0;right:0;bottom:0;gap:8px;overflow-x:auto;padding:22px 16px calc(14px + env(safe-area-inset-bottom));background:linear-gradient(#0000,#000a);justify-content:safe center}#noktalar button{flex:none;min-height:44px;padding:0 16px;border-radius:22px;border:1px solid #fff6;background:#0008;color:#fff;font:inherit}#noktalar button[aria-pressed=true]{background:#fff;color:#14171b}
#isaretler button{position:fixed;left:0;top:0;width:0;height:0;border:0;padding:0;background:none;color:#fff;font:600 13px system-ui,sans-serif}#isaretler i{position:absolute;left:-30px;top:-17px;width:60px;height:34px;border-radius:50%;border:4px solid #fff;background:#fff5;box-shadow:0 1px 8px #0008;cursor:pointer}#isaretler b{position:absolute;top:22px;left:-70px;width:140px;text-align:center;text-shadow:0 1px 3px #000;pointer-events:none}
#ipucu{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);background:#000a;border-radius:20px;padding:10px 18px;pointer-events:none;white-space:nowrap}button:focus-visible{outline:3px solid #7cc4ff;outline-offset:2px}
</style></head><body><header><b>${kac(baslik)}</b><span>${kac([firma.ad, firma.iletisim].filter(Boolean).join(' · '))}</span></header>
<div id="duz"><p>Resimleri parmağınızla sağa sola kaydırın.</p>${noktalar.map(n => `<figure><img alt="${kac(n.ad)}" src="${n.resim}"><figcaption>${kac(n.ad)}</figcaption></figure>`).join('')}</div>
<canvas></canvas><div id="isaretler"></div><div id="ipucu">Sürükleyerek çevrenize bakın</div><nav id="noktalar" aria-label="Bakış noktaları"></nav>
<script>(${oynatici.toString()})(${JSON.stringify(N).replace(/</g, '\\u003c')},${Math.round(goz)})</script></body></html>`;
}
