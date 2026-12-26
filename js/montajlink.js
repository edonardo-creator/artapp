// Montajcıya link: montaj ekibi linki telefonunda açar; adres, dolap listesi, kontrol listesi, çizimler ve 3B görünüm gelir.
// İşin tamamı adresin # bölümündedir, hiçbir sunucuya gitmez. Ekibin işaretleri kendi telefonunda saklanır ve atölyeye WhatsApp mesajıyla
// döner; mesajın son satırındaki kod atölyede yapıştırılınca montaj kartına işlenir. Fiyat, maliyet, ödeme ve iş takibi linke girmez.
import { b64, b64coz } from './baglanti.js';
import { EKSIK_SINIR, EKSIK_TURLERI, MONTAJ_KONTROL, eksikAdi, isBilgisi } from './istakip.js';

export const USTA_EK = '#usta=';
const KOD = 'ARTAPP-MONTAJ:';
const AYAR_DISI = ['maliyet', 'kesim', 'camSiparis', 'hirdavatDusulen', 'kullanan', 'odaOneri', 'yerOneri', 'gardirop', 'hazir'];
const kis = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);
const gun = v => /^\d{4}-\d\d-\d\d$/.test(v) ? v : '';

// Dolaba takılı katalog ürününün fiyatı ({ g, kod, renk, f }) linke girmez
const fiyatsiz = v => Array.isArray(v) ? v.map(fiyatsiz) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, k === 'f' && 'kod' in v ? 0 : fiyatsiz(x)])) : v;

// musteri: ad, adres ve telefon girsin mi; not: iş notu girsin mi; tel: mesajın gideceği numara
export function montajPaketi(p, firma = {}, { musteri = true, not = false, tel = '' } = {}) {
  const is = isBilgisi(p), b = p.bilgi || {}, ayar = { ...(p.ayar || {}) };
  for (const k of AYAR_DISI) delete ayar[k];
  const proje = { surum: 1, ad: musteri ? kis(p.ad, 80) : 'Montaj işi', oda: p.oda, renk: p.renk || {}, desen: p.desen || {}, ayar, moduller: p.moduller || [], ...(p.bakislar?.length ? { bakislar: p.bakislar } : {}),
    ...(p.odalar?.length ? { odalar: p.odalar.map(o => ({ id: o.id, ad: o.ad, ...(o.veri ? { veri: o.veri } : {}) })), aktifOda: p.aktifOda || 0 } : {}),
    bilgi: musteri ? { musteri: kis(b.musteri, 80), adres: kis(b.adres, 240), tel: kis(b.tel, 24) } : {},
    is: { durum: 'montaj', tarih: is.tarih.montaj ? { montaj: is.tarih.montaj } : {}, ...(not && is.not ? { not: is.not } : {}),
      montaj: { modul: is.montaj.modul, kontrol: is.montaj.kontrol, eksik: is.montaj.eksik, eksikler: is.montaj.eksikler.map(e => ({ ...e, foto: '' })) } } };
  return { v: 1, proje: fiyatsiz(proje), firma: { ad: kis(firma.ad, 80), iletisim: kis(firma.iletisim, 100) }, usta: { ref: kis(p.id, 40), tel: String(tel).replace(/\D/g, '').slice(0, 15) } };
}

// Ekipten dönen bilginin güvenli biçimi: dışarıdan yapıştırıldığı için tanınmayan her şey atılır
export function montajBilgiTemiz(c) {
  if (!c || typeof c !== 'object' || !c.ref) return null;
  const kontrol = new Set(MONTAJ_KONTROL.map(k => k[0])), liste = (l, n) => [...new Set((Array.isArray(l) ? l : []).filter(x => typeof x === 'string' && x))].slice(0, n).map(x => kis(x, 40));
  return { ref: kis(c.ref, 40), ad: kis(c.ad, 60), gun: gun(c.gun), modul: liste(c.modul, 500), kontrol: liste(c.kontrol, 20).filter(k => kontrol.has(k)), not: kis(c.not, 1000), bitti: c.bitti === true,
    eksikler: (Array.isArray(c.eksikler) ? c.eksikler : []).filter(e => e && typeof e === 'object' && e.id).slice(0, EKSIK_SINIR).map(e => ({ id: kis(e.id, 24), modul: kis(e.modul, 40), ad: kis(e.ad, 80), tur: EKSIK_TURLERI.some(t => t[0] === e.tur) ? e.tur : 'diger', not: kis(e.not, 300), gun: gun(e.gun), bitti: gun(e.bitti) })) };
}
// montaj: is.montaj; bas: { ref, ad, gun, bitti, is (iş adı), toplam (dolap sayısı) }. WhatsApp mesajı: önce okunur yazı, en altta kod
export function montajMetni(montaj, bas) {
  const c = montajBilgiTemiz({ ...bas, modul: Object.keys(montaj.modul), kontrol: Object.keys(montaj.kontrol), not: montaj.eksik, eksikler: montaj.eksikler });
  const acik = c.eksikler.filter(e => !e.bitti), l = [`🔧 Montaj bilgisi${bas.is ? ': ' + bas.is : ''}`, ...(c.ad ? [c.ad] : []), `${c.modul.length} / ${bas.toplam || c.modul.length} dolap takıldı, ${c.kontrol.length} / ${MONTAJ_KONTROL.length} kontrol tamam`];
  if (acik.length) l.push('Eksikler:', ...acik.map(e => `• ${[e.ad || 'Genel', eksikAdi(e), e.not].filter(Boolean).join(' · ')}`));
  if (c.not) l.push('Not: ' + c.not);
  l.push(c.bitti ? '✅ Montaj bitti.' : 'Montaj sürüyor.');
  return l.join('\n') + '\n\n' + KOD + b64(new TextEncoder().encode(JSON.stringify(c)));
}
export function montajCoz(metin) {
  const m = String(metin || '').replace(/\u200b/g, '').match(/ARTAPP-MONTAJ:\s*([A-Za-z0-9_-]+)/);
  if (!m) return null;
  try { return montajBilgiTemiz(JSON.parse(new TextDecoder().decode(b64coz(m[1])))); } catch { return null; }
}
// Gelen bilgiyi atölyedeki montaj bilgisine katar: işaretler birleşir (iki ekip ayrı ayrı gönderebilir), atölyedeki fotoğraf ve servis kaydı korunur
export function montajKat(montaj, c) {
  const y = { ...montaj, modul: { ...montaj.modul }, kontrol: { ...montaj.kontrol }, eksikler: montaj.eksikler.map(e => ({ ...e })) };
  for (const k of c.modul) y.modul[k] = true;
  for (const k of c.kontrol) y.kontrol[k] = true;
  for (const e of c.eksikler) { const v = y.eksikler.find(x => x.id === e.id); if (v) { v.not = e.not || v.not; v.bitti = e.bitti || v.bitti; } else y.eksikler.push({ ...e, servis: '', foto: '' }); }
  if (c.not && !y.eksik.includes(c.not)) y.eksik = (c.not.includes(y.eksik) ? c.not : `${y.eksik}\n${c.not}`).slice(0, 1000);
  y.usta = { ad: c.ad, gun: c.gun, bitti: c.bitti };
  return y;
}
