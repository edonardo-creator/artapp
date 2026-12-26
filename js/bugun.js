// "Bugün" sayfası: atölyenin güne başlarken baktığı tek sayfa. Bugünün ve yakın günlerin işleri, gecikenler, aranacak müşteriler,
// siparişi verilmemiş işler ve üretimin durumu. Her satırdan işe, telefona ve hazır mesaja geçilir.
import { eksikAcik, eksikAdi, isPanosu } from './istakip.js';
import { telefonNo } from './siparis.js';
import { tl } from './maliyet.js';

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const gunEkle = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const fark = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);

// kayitlar: [{ id, ad, musteri, tel, ozet (isOzeti), parca, paket }]; olaylar: takvimOlaylari sonucu
export function bugunRaporu(kayitlar, olaylar, bugun) {
  const biten = new Set(kayitlar.filter(k => k.ozet.durum === 'teslim').map(k => k.id)); // teslim edilmiş işin montajı ve teslimi yapılacak iş değildir
  const plan = olaylar.filter(o => (o.tur === 'servis' ? o.plan : !biten.has(o.id)) && ['olcu', 'montaj', 'servis', 'teslim'].includes(o.tur) && (o.plan || o.gun >= bugun)), son = gunEkle(bugun, 7);
  // başlamış ve bugün de süren montaj plan sayılmaz; yine de bugünün işidir
  const bugunku = plan.filter(o => o.gun === bugun), yakin = [...plan, ...olaylar.filter(o => o.tur === 'taksit')].filter(o => o.gun > bugun && o.gun <= son).sort((a, b) => a.gun.localeCompare(b.gun));
  const geciken = plan.filter(o => o.gecikti), sira = k => ({ id: k.id, ad: k.musteri || k.ad || 'Adsız', is: k.ad });
  const ara = [];
  for (const k of kayitlar) {
    const o = k.ozet;
    if (o.durum === 'verildi' && o.tarih.verildi && fark(bugun, o.tarih.verildi) >= 3) ara.push({ ...sira(k), tur: 'teklif', oncelik: 1, gun: fark(bugun, o.tarih.verildi), yazi: `Teklif ${fark(bugun, o.tarih.verildi)} gündür yanıt bekliyor${o.eskime ? ' · ' + o.eskime.satirlar.map(s => s.yazi).join(' · ') : ''}`, tutar: o.anlasilan });
    const tk = (o.plan || []).filter(x => ['gecikti', 'bugun'].includes(x.durum)), bekler = (o.plan || []).some(x => x.kalan > 0 && x.gun >= bugun);
    if (o.durum !== 'iptal' && tk.length) { const ilk = tk.map(x => x.gun).sort()[0]; ara.push({ ...sira(k), tur: 'taksit', oncelik: 0, gun: fark(bugun, ilk), yazi: ilk === bugun ? 'Bugün ödeme günü' : `Ödeme ${fark(bugun, ilk)} gün gecikti`, tutar: Math.round(tk.reduce((t, x) => t + x.kalan, 0) * 100) / 100 }); }
    else if (o.durum === 'teslim' && o.kalan > 0.009 && !bekler) ara.push({ ...sira(k), tur: 'odeme', oncelik: 0, gun: o.tarih.teslim ? fark(bugun, o.tarih.teslim) : 0, yazi: 'Kalan ödeme', tutar: o.kalan });
    const ek = (o.montaj?.eksikler || []).filter(eksikAcik);
    if (o.durum !== 'iptal' && ek.length) ara.push({ ...sira(k), tur: 'servis', oncelik: 0, gun: ek[0].gun ? fark(bugun, ek[0].gun) : 0, yazi: `Montajda ${ek.length} eksik açık: ${(ek[0].not || eksikAdi(ek[0])).slice(0, 60)}`, tutar: 0 });
    const s = (o.servis || []).filter(x => !x.bitti && !x.gun);
    if (s.length) ara.push({ ...sira(k), tur: 'servis', oncelik: 0, gun: s[0].tarih ? fark(bugun, s[0].tarih) : 0, yazi: 'Servis günü verilecek: ' + s[0].sorun.slice(0, 80), tutar: 0 });
  }
  ara.sort((a, b) => a.oncelik - b.oncelik || b.gun - a.gun);
  const siparissiz = kayitlar.filter(k => ['onay', 'uretim'].includes(k.ozet.durum) && !k.ozet.siparis).map(k => ({ ...sira(k), yazi: k.ozet.tarih.montaj ? (fark(k.ozet.tarih.montaj, bugun) >= 0 ? `montaja ${fark(k.ozet.tarih.montaj, bugun)} gün` : 'montaj günü geçti') : 'montaj günü yazılmadı', kalan: k.ozet.tarih.montaj ? fark(k.ozet.tarih.montaj, bugun) : 999 })).sort((a, b) => a.kalan - b.kalan);
  const uretim = kayitlar.filter(k => k.ozet.durum === 'uretim').map(k => ({ ...sira(k), parca: k.parca || 0, paket: k.paket || 0 }));
  const P = isPanosu(kayitlar.map(k => ({ id: k.id, ad: k.ad, ozet: k.ozet })));
  return { bugun, bugunku, yakin, geciken, ara, siparissiz, uretim, alacak: P.alacak, sayi: P.sayi, bos: !kayitlar.length };
}

// mesaj: (id, tur) => hazır yazı; tel: id → telefon
export function bugunSayfa(R, firma = {}, { tel = {}, mesaj = () => '', takim = [] } = {}) {
  const uzun = t => new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' }), kisa = t => new Date(t + 'T12:00:00').toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric', month: 'short' });
  const MTUR = { olcu: 'olcu', montaj: 'montaj', servis: 'servis', teslim: 'teslim', teklif: 'hatirlat', odeme: 'odeme', taksit: 'taksit' };
  const dugme = (id, tur) => { const t = telefonNo(tel[id]); return `<div class="bgDugme yazdirma">${t ? `<a class="dugme mini" href="tel:+${t}">Ara</a><a class="dugme mini" href="https://wa.me/${t}?text=${encodeURIComponent(mesaj(id, MTUR[tur] || 'teklif'))}" target="_blank" rel="noopener">Mesaj</a>` : ''}${tur === 'montaj' ? `<button type="button" class="mini" data-bg-kart="${kac(id)}">Montaj kartı</button>` : ''}<button type="button" class="mini" data-mr-is="${kac(id)}">İş</button></div>`; };
  const satir = (o, gun) => `<li class="bgSatir${o.gecikti ? ' gec' : ''}">${gun ? `<span class="bgGun">${kisa(o.gun)}</span>` : ''}<div><b>${kac(o.ad)}</b><small>${kac(o.yazi)}${o.tutar > 0 ? ' · ' + tl(o.tutar) : ''}</small></div>${dugme(o.id, o.tur)}</li>`;
  const bolum = (ad, l, bos = '') => l.length ? `<h2 class="araBaslik">${ad} <small>(${l.length})</small></h2><ul class="bgListe">${l.join('')}</ul>` : bos ? `<h2 class="araBaslik">${ad}</h2><p class="aciklama">${bos}</p>` : '';
  const kutu = (ad, d) => `<div class="gr-kutu"><small>${ad}</small><b>${d}</b></div>`;
  return `<section class="sayfa maliyet bugunSayfa"><header><h1>Bugün<small>${uzun(R.bugun)}</small></h1><span>${kac(firma.ad || '')}</span></header>
    <div class="gr-kutular">${kutu('Bugünkü iş', R.bugunku.length)}${kutu('Üretimde', R.sayi.uretim)}${kutu('Yanıt bekleyen teklif', R.sayi.verildi)}${kutu('Toplam alacak', tl(R.alacak))}</div>
    ${bolum('Gecikenler', R.geciken.map(o => satir(o, true)))}
    ${bolum('Bugün yapılacaklar', R.bugunku.map(o => satir(o)), 'Bugüne yazılı ölçü, montaj ya da servis yok.')}
    ${bolum('Aranacaklar', R.ara.slice(0, 15).map(a => `<li class="bgSatir"><div><b>${kac(a.ad)}</b><small>${kac(a.yazi)}${a.tutar > 0 ? ' · ' + tl(a.tutar) : ''}</small></div>${dugme(a.id, a.tur)}</li>`))}
    ${bolum('Malzemesi sipariş edilmemiş işler', R.siparissiz.map(s => `<li class="bgSatir"><div><b>${kac(s.ad)}</b><small>${kac(s.yazi)}</small></div><div class="bgDugme yazdirma"><button type="button" class="mini" data-bg-siparis="${kac(s.id)}">Sipariş</button><button type="button" class="mini" data-mr-is="${kac(s.id)}">İş</button></div></li>`))}
    ${bolum('Üretimdekiler', R.uretim.map(u => `<li class="bgSatir"><div><b>${kac(u.ad)}</b><small>${u.parca ? `${u.paket} / ${u.parca} parça paketlendi` : 'parça yok'}</small><i class="bgCubuk"><i style="width:${u.parca ? Math.round(u.paket / u.parca * 100) : 0}%"></i></i></div><div class="bgDugme yazdirma"><button type="button" class="mini" data-bg-uretim="${kac(u.id)}">Üretim takibi</button></div></li>`))}
    ${bolum('Makine ve takım', takim.map(t => `<li class="bgSatir${t.acil ? ' gec' : ''}"><div><b>${kac(t.ad)}</b><small>${kac(t.yazi)}</small></div><div class="bgDugme yazdirma"><button type="button" class="mini" data-bg-takim>Aç</button></div></li>`))}
    ${bolum('Önümüzdeki 7 gün', R.yakin.map(o => satir(o, true)))}
    <p class="aciklama">${R.bos ? 'Henüz iş yok. ' : ''}Bu sayfa iş takibindeki durum ve tarihlerden oluşur. Bir işi buraya düşürmek için “İş” penceresinde ölçü, montaj ya da servis gününü yazın.</p></section>`;
}
