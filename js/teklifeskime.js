// Teklif eskidi uyarısı: teklif müşteriye verilirken çizimin özü ve tutarı işe yazılır (is.teklif). Sonradan çizim ya da tutar değişirse
// ya da geçerlilik süresi dolarsa iş takibinde, “Bugün” sayfasında ve teklifin üstünde söylenir. Kaydı olmayan eski işlerde yalnız süreye bakılır.
import { odaGorunumleri } from './odalar.js';

const gunMu = v => /^\d{4}-\d{2}-\d{2}$/.test(v || '') ? v : '', para = v => { const n = Math.round(Number(v) * 100) / 100; return Number.isFinite(n) && n > 0 ? n : 0; };
export const teklifKaydiTemiz = t => t && typeof t === 'object' && gunMu(t.gun) && /^[a-z0-9]{6,16}$/.test(t.oz || '') ? { gun: t.gun, oz: t.oz, tutar: para(t.tutar) } : null;
// Müşterinin gördüğü çizimi değiştirmeyen atölye ayarları
const ATOLYE = new Set(['maliyet', 'uretim', 'kesim', 'isleme', 'bantlama', 'camSiparis', 'hirdavatDusulen', 'stokKullan', 'tezgahPlaka', 'testere', 'kullanan', 'odaOneri', 'yerOneri', 'gardirop', 'hazir', 'olcu', 'cihazKural', 'baglantiKural', 'kayitKural', 'fayans', 'std']);
const MODUL_DISI = new Set(['id', 'kilit', 'gizli', 'not']);
const bosMu = v => v == null || v === '' || v === 0 || v === false || (typeof v === 'object' && !Object.keys(v).length);
// Alan sırasından ve boş alanlardan etkilenmeyen yazı
const duz = (v, disi) => Array.isArray(v) ? '[' + v.map(x => duz(x)).join() + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => !disi?.has(k) && !bosMu(v[k])).sort().map(k => k + ':' + duz(v[k])).join() + '}' : JSON.stringify(v ?? null);
export function teklifOzu(p) {
  const s = odaGorunumleri(p).map(g => { const o = g.proje; return [duz(o.oda), duz(o.renk), duz(o.desen), duz(o.ayar, ATOLYE), (o.moduller || []).map(m => duz(m, MODUL_DISI)).sort().join('|')].join('#'); }).join('§')
    + '§' + duz((p.aksesuar || []).map(a => { const { f, ...x } = a || {}; return x; })) + duz(p.kapakListe) + duz(p.serbest);
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  return ((a >>> 0).toString(36) + (b >>> 0).toString(36)).slice(0, 14).padEnd(6, '0');
}
export const teklifKaydi = (p, tutar, bugun) => ({ gun: bugun, oz: teklifOzu(p), tutar: para(tutar) });

const gunEkle = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), fark = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
const tl = n => Math.round(n).toLocaleString('tr-TR') + ' TL';
export const gecerlilikGunu = p => { const v = p.ayar?.maliyet?.gecerlilik, n = Number(v); return v == null || v === '' || !Number.isFinite(n) || n < 0 ? 15 : Math.min(3650, Math.round(n)); };

// is: isBilgisi(p); toplam: teklifin şimdiki genel toplamı. Dönen: null ya da { sonGun, doldu, cizim, tutar, eski, yeni, satirlar: [{ tur, yazi }] }
export function teklifEskime(p, is, toplam, bugun) {
  const k = is.teklif, verildi = is.durum === 'verildi', acik = ['onay', 'uretim', 'montaj'].includes(is.durum), satirlar = [];
  if (!verildi && !(acik && k)) return null;
  const gun = is.tarih.verildi || k?.gun || '', G = gecerlilikGunu(p), sonGun = verildi && gun && G ? gunEkle(gun, G) : '', kalan = sonGun ? fark(sonGun, bugun) : 0;
  const yeni = para(toplam), cizim = !!k && k.oz !== teklifOzu(p), tutar = !!k && k.tutar > 0 && yeni > 0 && Math.abs(k.tutar - yeni) >= 1, para_ = tutar ? `: ${tl(k.tutar)} yerine ${tl(yeni)}` : '';
  if (sonGun && kalan < 0) satirlar.push({ tur: 'gecikti', yazi: `Teklifin süresi ${-kalan} gün önce doldu` });
  else if (sonGun && kalan <= 2) satirlar.push({ tur: 'yakin', yazi: kalan ? `Teklifin süresi ${kalan} gün sonra doluyor` : 'Teklifin son günü bugün' });
  if (verildi && cizim) satirlar.push({ tur: 'gecikti', yazi: `Teklif verildikten sonra çizim değişti${para_}` });
  else if (verildi && tutar) satirlar.push({ tur: 'gecikti', yazi: `Teklif verildikten sonra tutar değişti${para_}` });
  else if (acik && cizim && tutar) satirlar.push({ tur: 'gecikti', yazi: `Müşteriyle anlaştıktan sonra çizim ve tutar değişti${para_}` });
  return satirlar.length ? { sonGun, doldu: !!sonGun && kalan < 0, cizim, tutar, eski: k?.tutar || 0, yeni, satirlar } : null;
}
