// Müşteriye 3B bağlantı: çizim adresin # bölümüne sıkıştırılarak yazılır. Tarayıcı # sonrasını hiçbir sunucuya göndermez;
// müşteri bağlantıyı açınca uygulama çizimi kendi içinde kurar, müşteri gösterimi kipinde (kilitli) gösterir.
// Bağlantıya yalnızca görüntü için gerekenler girer: müşteri adı, adres, iş takibi, fiyat ve maliyet ayarları, modül notları girmez.

export const YAYIN_ADRES = 'https://edonardo-creator.github.io/artapp/'; // yayın kopyası: müşteri her yerden açabilsin
export const ON_EK = '#bak=';
export const UZUN_SINIR = 60000; // bundan uzun bağlantıyı bazı mesaj uygulamaları kesebilir (harf)
const SURUM = 1;
const AYAR_DISI = ['maliyet', 'uretim', 'kesim', 'isleme'];

// Paylaşılacak çizim: açık odanın görüntüsü ve firmanın adı, iletişim bilgisi
export function paylasimVerisi(p, firma = {}) {
  const ayar = { ...(p.ayar || {}) };
  for (const k of AYAR_DISI) delete ayar[k];
  const moduller = (p.moduller || []).map(m => { const o = { ...m }; if (o.tip !== 'not_yazi') delete o.not; return o; });
  const f = {};
  if (String(firma.ad || '').trim()) f.ad = String(firma.ad).trim().slice(0, 80);
  const il = String(firma.iletisim || '').trim();
  if (il) f.iletisim = il.slice(0, 100);
  return { v: SURUM, proje: { surum: 1, ad: 'Mutfak tasarımı', oda: { ...p.oda }, renk: { ...(p.renk || {}) }, desen: { ...(p.desen || {}) }, ayar, moduller, ...(p.bakislar?.length ? { bakislar: p.bakislar } : {}) }, ...(Object.keys(f).length ? { firma: f } : {}) };
}

export const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const b64coz = t => { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; };
async function akit(u8, akim) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(akim)).arrayBuffer()); }

// Veri → '#bak=' sonrası metin. Sıkıştırma yoksa (çok eski tarayıcı) düz yazılır: 'z' sıkışık, 'j' düz
export async function kodla(veri) {
  const u8 = new TextEncoder().encode(JSON.stringify(veri));
  if (typeof CompressionStream === 'function') return 'z' + b64(await akit(u8, new CompressionStream('deflate-raw')));
  return 'j' + b64(u8);
}

// Metin → veri; bozuksa null
export async function coz(metin) {
  try {
    const t = String(metin || '').replace(/^#?bak=/, '').trim(), tur = t[0], govde = t.slice(1);
    if (!/^[A-Za-z0-9_-]+$/.test(govde)) return null;
    let u8 = b64coz(govde);
    if (tur === 'z') { if (typeof DecompressionStream !== 'function') return null; u8 = await akit(u8, new DecompressionStream('deflate-raw')); }
    else if (tur !== 'j') return null;
    const v = JSON.parse(new TextDecoder().decode(u8));
    const p = v?.proje;
    if (v?.v !== SURUM || !p || !p.oda || !Array.isArray(p.moduller)) return null;
    const ol = n => Number.isFinite(Number(n)) && Number(n) > 0;
    if (!(ol(p.oda.w) && ol(p.oda.d) && ol(p.oda.h))) return null;
    p.surum = 1; p.ayar = p.ayar && typeof p.ayar === 'object' ? p.ayar : {};
    return v;
  } catch { return null; }
}

// Bağlantının başı: yayın kopyasında açıksa kendi adresi, değilse yayın kopyası (atölyedeki yerel adres müşteriye açılmaz)
export function baglantiBasi(konum) {
  if (konum && /\.github\.io$/.test(konum.hostname)) return konum.origin + konum.pathname.replace(/[^/]*$/, '');
  return YAYIN_ADRES;
}
