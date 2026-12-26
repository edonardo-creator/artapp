// Müşteriye hazır mesajlar: işin durumuna göre önerilen WhatsApp yazısı. Kalıplar atölyenin ortak ayarında değiştirilebilir.
// {alan} yerine işin bilgisi konur; bilgisi boş olan alanın geçtiği satır mesaja yazılmaz.
import { tl } from './maliyet.js';

export const MESAJLAR = [
  ['olcu', 'Ölçü randevusu', 'Merhaba {musteri},\n\nÖlçü almak için {olcu} günü geleceğiz.\nAdres: {adres}\nUygun değilse lütfen haber verin.\n\n{firma}'],
  ['teklif', 'Teklif gönderimi', 'Merhaba {musteri},\n\n{is} için teklifimizi hazırladık.\nGenel toplam: {tutar} (KDV dahil)\nTeklif {gecerlilik} gün geçerlidir.\nSorularınız için buradan yazabilirsiniz.\n\n{firma}'],
  ['guncel', 'Güncellenen teklif', 'Merhaba {musteri},\n\n{is} için verdiğimiz teklifi güncelledik; önceki teklif geçerli değildir.\nGüncel toplam: {tutar} (KDV dahil)\nTeklif {gecerlilik} gün geçerlidir.\nSorularınız için buradan yazabilirsiniz.\n\n{firma}'],
  ['hatirlat', 'Teklif hatırlatma', 'Merhaba {musteri},\n\n{is} için gönderdiğimiz teklifi inceleyebildiniz mi?\nDeğiştirmek istediğiniz bir şey varsa çizimi birlikte güncelleyebiliriz.\n\n{firma}'],
  ['onay', 'Onay ve kapora', 'Merhaba {musteri},\n\n{is} siparişiniz onaylandı, teşekkür ederiz.\nAnlaşılan tutar: {tutar}\nAlınan: {alinan}\nKalan: {kalan}\nPlanlanan montaj günü: {montaj}\n\n{firma}'],
  ['uretim', 'Üretim başladı', 'Merhaba {musteri},\n\n{is} üretime girdi.\nPlanlanan montaj günü: {montaj}\nGelişmeleri buradan bildireceğiz.\n\n{firma}'],
  ['montaj', 'Montaj günü', 'Merhaba {musteri},\n\nMontaj için {montaj} günü geleceğiz.\nAdres: {adres}\nSu, elektrik ve doğalgazın o gün açık, odanın boş olmasını rica ederiz.\n\n{firma}'],
  ['odeme', 'Ödeme hatırlatma', 'Merhaba {musteri},\n\n{is} için kalan ödemeniz {kalan}.\nÖdediyseniz bu mesajı dikkate almayın.\nTeşekkür ederiz.\n\n{firma}'],
  ['taksit', 'Taksit hatırlatma', 'Merhaba {musteri},\n\n{is} için {taksit} günlü ödemeniz {taksittutar}.\nÖdediyseniz bu mesajı dikkate almayın.\nTeşekkür ederiz.\n\n{firma}'],
  ['teslim', 'Teslim ve teşekkür', 'Merhaba {musteri},\n\n{is} teslim edildi, bizi tercih ettiğiniz için teşekkür ederiz.\nGarantiniz {garanti} gününe kadar sürer.\nBir sorun olursa buradan yazmanız yeterli.\n\n{firma}'],
  ['servis', 'Servis randevusu', 'Merhaba {musteri},\n\nServis için {servis} günü geleceğiz.\nAdres: {adres}\n\n{firma}'],
];
export const MESAJ_ALANLARI = { musteri: 'müşterinin adı', is: 'projenin adı', firma: 'atölyenin adı', tutar: 'anlaşılan fiyat', alinan: 'alınan', kalan: 'kalan', montaj: 'montaj günü', olcu: 'ölçü günü', servis: 'servis günü', garanti: 'garanti bitişi', taksit: 'sıradaki taksitin günü', taksittutar: 'sıradaki taksitin tutarı', adres: 'adres', gecerlilik: 'teklif geçerliliği (gün)' };

const gunYazi = g => g ? new Date(g + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
// ozet: isOzeti sonucu; ek: { firma, gecerlilik, garanti (gün) }
export function mesajVerisi(p, ozet, ek = {}) {
  const b = p.bilgi || {}, para = n => n > 0.009 ? tl(n) : '', servis = (ozet.servis || []).filter(s => !s.bitti && s.gun).map(s => s.gun).sort()[0];
  const tk = (ozet.plan || []).filter(x => x.gun && x.kalan > 0).sort((a, c) => a.gun.localeCompare(c.gun))[0];
  return { taksit: gunYazi(tk?.gun), taksittutar: para(tk?.kalan || 0), musteri: String(b.musteri || '').trim(), is: String(p.ad || '').trim(), adres: String(b.adres || '').trim(), firma: String(ek.firma || '').trim(),
    tutar: para(ozet.anlasilan), alinan: para(ozet.alinan), kalan: para(ozet.kalan), montaj: gunYazi(ozet.tarih.montaj), olcu: gunYazi(ozet.tarih.olcu), servis: gunYazi(servis),
    garanti: ek.garanti ? new Date(ek.garanti + 'T12:00:00').toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' }) : '', gecerlilik: ek.gecerlilik ? String(ek.gecerlilik) : '' };
}
export function mesajDoldur(kalip, veri) {
  return String(kalip || '').split('\n').map(s => {
    if (/^\s*Merhaba \{musteri\},?\s*$/.test(s) && !veri.musteri) return 'Merhaba,';
    const l = [...s.matchAll(/\{([a-z]+)\}/g)].map(x => x[1]);
    if (l.some(k => k in MESAJ_ALANLARI && !veri[k])) return null;
    return s.replace(/\{([a-z]+)\}/g, (t, k) => k in MESAJ_ALANLARI ? veri[k] : t);
  }).filter(s => s !== null).join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
export const mesajKalibi = (tur, ozel = {}) => ozel[tur] || MESAJLAR.find(m => m[0] === tur)?.[2] || '';
// İşin durumuna göre önerilen mesaj
export function mesajOner(ozet, bugun) {
  if ((ozet.servis || []).some(s => !s.bitti && s.gun)) return 'servis';
  if ((ozet.plan || []).some(x => ['gecikti', 'bugun'].includes(x.durum))) return 'taksit';
  const t = ozet.tarih;
  switch (ozet.durum) {
    case 'teklif': return t.olcu && t.olcu >= bugun ? 'olcu' : 'teklif';
    case 'verildi': return t.verildi && t.verildi < bugun ? 'hatirlat' : 'teklif';
    case 'onay': case 'uretim': return t.montaj && (Date.parse(t.montaj) - Date.parse(bugun)) / 864e5 <= 3 ? 'montaj' : ozet.durum;
    case 'montaj': return 'montaj';
    case 'teslim': return ozet.kalan > 0.009 ? 'odeme' : 'teslim';
    default: return 'teklif';
  }
}
