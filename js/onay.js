// Müşterinin bağlantıdan verdiği cevap: "beğendim" ya da dolap dolap değişiklik isteği. Cevap hiçbir sunucuya gitmez: müşterinin
// WhatsApp'ında hazır mesaj olur. Mesajın son satırındaki kod, atölyede uygulamaya yapıştırılınca istekleri çizimin üstünde gösterir.
// Bağlantıya yalnızca işin rastgele kimliği (ref), çizimin özü (oz) ve cevabın gideceği numara girer.
import { b64, b64coz } from './baglanti.js';
import { renkAdi } from './renkler.js';
import { telefonNo } from './siparis.js';
import { SECIM, cevapTemiz } from './cevap.js';

const KOD = 'ARTAPP-CEVAP:';

// Çizimin özü: gönderilen çizim sonradan değişti mi diye karşılaştırılır (kısa sayı, çizime geri çevrilemez)
export function cizimOzu(proje) {
  const s = JSON.stringify([proje.oda, proje.renk, proje.desen, proje.ayar, proje.moduller]);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).slice(0, 14);
}
// Firma iletişim yazısındaki ilk telefon numarası (cevabın gideceği numaranın başlangıç değeri)
export function iletisimTel(yazi) { for (const p of String(yazi || '').match(/\+?\d[\d ()./-]{8,}\d/g) || []) { const t = telefonNo(p); if (t) return t; } return ''; }

const al = (p, yol) => { const [a, b] = yol.split('.'); return p?.[a]?.[b]; };
export const secimler = p => Object.fromEntries(Object.keys(SECIM).map(k => [k, al(p, k)]));
// Başlangıçtaki seçimlerle farkı: [[yol, yeni değer]]
export const secimFarki = (once, p) => Object.keys(SECIM).filter(k => al(p, k) !== once[k] && typeof (al(p, k) ?? '') === 'string').map(k => [k, al(p, k) ?? '']);
export function secimUygula(p, renk) { const q = { ...p, renk: { ...p.renk }, desen: { ...p.desen }, ayar: { ...p.ayar } }; for (const [k, v] of renk) { const [a, b] = k.split('.'); if (v === '') delete q[a][b]; else q[a][b] = v; } return q; }
export const secimYazisi = ([k, v]) => `${SECIM[k]}: ${v === '' ? 'yok' : /^#/.test(v) ? renkAdi(v) || v : v}`;

// WhatsApp mesajı: önce okunur yazı, en altta kod
export function cevapMetni(ham) {
  const c = cevapTemiz(ham), l = [c.tur === 'onay' ? '✅ Tasarımı beğendim, onaylıyorum.' : '✏️ Tasarımda değişiklik istiyorum.'];
  if (c.ad) l.push(c.ad);
  for (const x of c.istek) l.push(`• ${x.no ? `No ${x.no} ` : ''}${x.ad}: ${x.yazi}`);
  if (c.renk.length) l.push('Seçtiğim renk ve modeller:', ...c.renk.map(x => '• ' + secimYazisi(x)));
  if (c.not) l.push('Not: ' + c.not);
  return l.join('\n') + '\n\n' + KOD + b64(new TextEncoder().encode(JSON.stringify(c)));
}
// Yapıştırılan mesajdan cevap; kod yoksa ya da bozuksa null
export function cevapCoz(metin) {
  const m = String(metin || '').replace(/\u200b/g, '').match(/ARTAPP-CEVAP:\s*([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try { return cevapTemiz(JSON.parse(new TextDecoder().decode(b64coz(m[1])))); } catch { return null; }
}
