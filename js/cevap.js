// Müşteri cevabının güvenli biçimi: dışarıdan yapıştırılan metin olduğu için tanınmayan her şey atılır (onay.js, istakip.js).
const kis = (v, n) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f]/g, ' ').trim().slice(0, n);

// Müşterinin bağlantıda değiştirebildiği seçimler
export const SECIM = { 'renk.kapak': 'Alt kapak rengi', 'renk.ustKapak': 'Üst kapak rengi', 'renk.govde': 'Gövde rengi', 'renk.tezgah': 'Tezgah rengi', 'renk.baza': 'Baza rengi', 'renk.duvar': 'Duvar rengi', 'renk.zemin': 'Zemin rengi', 'renk.arasi': 'Tezgah arası rengi',
  'desen.kapak': 'Alt kapak deseni', 'desen.ustKapak': 'Üst kapak deseni', 'desen.govde': 'Gövde deseni', 'desen.tezgah': 'Tezgah deseni', 'desen.zemin': 'Zemin deseni', 'ayar.kapakModel': 'Kapak modeli', 'ayar.kapakModelUst': 'Üst kapak modeli', 'ayar.kapakModelBoy': 'Boy kapak modeli', 'ayar.kulp': 'Kulp' };
const DEGER = /^[\p{L}\p{N}#:._ /()+-]{0,80}$/u;

export function cevapTemiz(c) {
  if (!c || typeof c !== 'object' || !['onay', 'istek'].includes(c.tur)) return null;
  return { tur: c.tur, ref: kis(c.ref, 40), oz: kis(c.oz, 14), ad: kis(c.ad, 60), not: kis(c.not, 1000), tarih: /^\d{4}-\d\d-\d\d$/.test(c.tarih) ? c.tarih : '',
    istek: (Array.isArray(c.istek) ? c.istek : []).filter(x => x && typeof x === 'object').slice(0, 60).map(x => ({ id: kis(x.id, 40), no: Math.max(0, Math.round(Number(x.no) || 0)), ad: kis(x.ad, 60), yazi: kis(x.yazi, 400), ...(x.bitti === true ? { bitti: true } : null) })).filter(x => x.yazi),
    renk: (Array.isArray(c.renk) ? c.renk : []).filter(x => Array.isArray(x) && Object.hasOwn(SECIM, x[0]) && typeof x[1] === 'string' && DEGER.test(x[1])).slice(0, 30).map(x => [x[0], x[1]]) };
}
export const cevapListesi = l => (Array.isArray(l) ? l : []).slice(-20).map(cevapTemiz).filter(Boolean);
