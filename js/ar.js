// Telefonla odada gerçek boy: iPhone'un "odada gör" ekranı için USDZ dosyası ve Android'de yere oturtma hesabı.
// Dosya telefonda üretilir, hiçbir yere yüklenmez. Bu dosya ekrana ve 3B kütüphaneye bağlı değildir.
// Parça: { pos, nor, uv, ix, renk: [r, g, b] (doğrusal), op, puru, metal, isik, resim: { ad, veri: Uint8Array } | null }; ölçüler metre.

let CRC = null;
export function crc32(u8) {
  if (!CRC) { CRC = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; CRC[n] = c >>> 0; } }
  let c = 0xffffffff; for (let i = 0; i < u8.length; i++) c = CRC[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0;
}
// USDZ: sıkıştırılmamış zip; her dosyanın içeriği 64'ün katında başlar
export function usdzPaketi(dosyalar) {
  const kod = new TextEncoder(), parca = [], merkez = []; let yer = 0;
  const yaz = (n, alan) => { const d = new DataView(new ArrayBuffer(n)); let i = 0; for (const [b, v] of alan) { if (b === 2) d.setUint16(i, v, true); else d.setUint32(i, v, true); i += b; } return new Uint8Array(d.buffer); };
  for (const [ad, veri] of dosyalar) {
    const a = kod.encode(ad), crc = crc32(veri); let ek = (64 - (yer + 30 + a.length) % 64) % 64; if (ek && ek < 4) ek += 64;
    const bas = yaz(30, [[4, 0x04034b50], [2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc], [4, veri.length], [4, veri.length], [2, a.length], [2, ek]]), dolgu = new Uint8Array(ek);
    if (ek) { dolgu[0] = 0x86; dolgu[1] = 0x19; dolgu[2] = (ek - 4) & 255; dolgu[3] = (ek - 4) >> 8; }
    merkez.push([yaz(46, [[4, 0x02014b50], [2, 20], [2, 20], [2, 0], [2, 0], [2, 0], [2, 33], [4, crc], [4, veri.length], [4, veri.length], [2, a.length], [2, 0], [2, 0], [2, 0], [2, 0], [4, 0], [4, yer]]), a]);
    parca.push(bas, a, dolgu, veri); yer += 30 + a.length + ek + veri.length;
  }
  const mBas = yer; let mBoy = 0; for (const [m, a] of merkez) { parca.push(m, a); mBoy += m.length + a.length; }
  parca.push(yaz(22, [[4, 0x06054b50], [2, 0], [2, 0], [2, merkez.length], [2, merkez.length], [4, mBoy], [4, mBas], [2, 0]]));
  const son = new Uint8Array(parca.reduce((t, p) => t + p.length, 0)); let i = 0; for (const p of parca) { son.set(p, i); i += p.length; } return son;
}

const s = (v, n = 4) => { const y = Number(v.toFixed(n)); return Object.is(y, -0) || !Number.isFinite(y) ? '0' : String(y); };
const uclu = (d, n, k) => { const l = []; for (let i = 0; i < d.length; i += k) { const p = []; for (let j = 0; j < k; j++) p.push(s(d[i + j], n)); l.push('(' + p.join(',') + ')'); } return l.join(','); };
export function usdaMetni(parcalar, kaydir = [0, 0, 0]) {
  const ag = [], mal = [];
  parcalar.forEach((p, i) => {
    const adet = p.ix.length / 3; if (!adet) return;
    ag.push(`      def Mesh "Parca${i}" (prepend apiSchemas = ["MaterialBindingAPI"])
      {
        uniform bool doubleSided = 1
        int[] faceVertexCounts = [${Array(adet).fill(3).join(',')}]
        int[] faceVertexIndices = [${Array.from(p.ix).join(',')}]
        normal3f[] normals = [${uclu(p.nor, 3, 3)}] (interpolation = "vertex")
        point3f[] points = [${uclu(p.pos, 4, 3)}]
        texCoord2f[] primvars:st = [${uclu(p.uv, 4, 2)}] (interpolation = "vertex")
        uniform token subdivisionScheme = "none"
        rel material:binding = </Root/Malzemeler/Mal${i}>
      }`);
    const r = `(${p.renk.map(v => s(v)).join(', ')})`, y = `/Root/Malzemeler/Mal${i}`;
    mal.push(`    def Material "Mal${i}"
    {
      token outputs:surface.connect = <${y}/Yuzey.outputs:surface>
      def Shader "Yuzey"
      {
        uniform token info:id = "UsdPreviewSurface"
        color3f inputs:diffuseColor${p.resim ? `.connect = <${y}/Resim.outputs:rgb>` : ` = ${r}`}
        ${p.isik ? `color3f inputs:emissiveColor = ${r}\n        ` : ''}float inputs:roughness = ${s(p.puru)}
        float inputs:metallic = ${s(p.metal)}
        float inputs:opacity = ${s(p.op)}
        int inputs:useSpecularWorkflow = 0
        token outputs:surface
      }${p.resim ? `
      def Shader "Koordinat"
      {
        uniform token info:id = "UsdPrimvarReader_float2"
        token inputs:varname = "st"
        float2 outputs:result
      }
      def Shader "Resim"
      {
        uniform token info:id = "UsdUVTexture"
        asset inputs:file = @resim/${p.resim.ad}@
        float2 inputs:st.connect = <${y}/Koordinat.outputs:result>
        float4 inputs:scale = (${p.renk.map(v => s(v)).join(', ')}, 1)
        token inputs:sourceColorSpace = "sRGB"
        token inputs:wrapS = "repeat"
        token inputs:wrapT = "repeat"
        float3 outputs:rgb
      }` : ''}
    }`);
  });
  return `#usda 1.0
(
  defaultPrim = "Root"
  metersPerUnit = 1
  upAxis = "Y"
)

def Xform "Root" (prepend apiSchemas = ["Preliminary_AnchoringAPI"])
{
  uniform token preliminary:anchoring:type = "plane"
  uniform token preliminary:planeAnchoring:alignment = "horizontal"
  def Xform "Cizim"
  {
      double3 xformOp:translate = (${kaydir.map(v => s(v)).join(', ')})
      uniform token[] xformOpOrder = ["xformOp:translate"]
${ag.join('\n')}
  }
  def Scope "Malzemeler"
  {
${mal.join('\n')}
  }
}
`;
}
export function usdzUret(parcalar, kaydir) {
  const r = new Map(); for (const p of parcalar) if (p.resim) r.set(p.resim.ad, p.resim.veri);
  return usdzPaketi([['cizim.usda', new TextEncoder().encode(usdaMetni(parcalar, kaydir))], ...[...r].map(([ad, v]) => ['resim/' + ad, v])]);
}

// Yere oturtma: duvar dibinde iki nokta. Çizimin sol arka köşesi bir noktaya, arka çizgisi iki noktanın doğrultusuna gelir; ön yüzü kameraya bakar.
// a: dolapların başlayacağı köşe, b: aynı duvarın dibinde ikinci nokta, kam: kamera; w: çizimin eni (m). Dönen: { x, y, z, aci }
export function yereOturt(a, b, kam, w) {
  let dx = b[0] - a[0], dz = b[2] - a[2]; const L = Math.hypot(dx, dz); if (L < 0.15) return null;
  dx /= L; dz /= L;
  // yerel +x (dx, dz) ise yerel +z (-dz, dx) olur; kamera o tarafta değilse a sağ köşedir ve yön terstir
  const on = -dz * (kam[0] - a[0]) + dx * (kam[2] - a[2]) >= 0;
  return on ? { x: a[0], y: a[1], z: a[2], aci: Math.atan2(-dz, dx) } : { x: a[0] + dx * w, y: a[1], z: a[2] + dz * w, aci: Math.atan2(dz, -dx) };
}
