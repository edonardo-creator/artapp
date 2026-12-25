// Başlangıç listesi: programı ilk kez kullanan atölyenin doldurması gerekenler, sırayla ve hangisinin yapıldığıyla.
const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
// D: { firma, iletisim, metre (metre satış fiyatı sayısı), alis (malzeme fiyatı sayısı), standart, tedarikci, teslim, isler, yedek }
export function baslangicAdimlari(D = {}) {
  return [
    { ad: 'Firma adınız ve telefonunuz', nicin: 'Teklifte, sözleşmede ve müşteri mesajlarında görünür.', tamam: !!(D.firma && D.iletisim), dugme: 'standartKisayol', yazi: 'Firma bilgisini yaz' },
    { ad: 'İlk çiziminiz', nicin: 'Oda ölçüsünü yazın, program hazır bir mutfak kursun. Üstünde değiştirerek öğrenirsiniz.', tamam: D.isler > 0, dugme: 'yeni', yazi: 'Yeni mutfak kur' },
    { ad: 'Metre satış fiyatlarınız', nicin: 'Teklif ve Hızlı fiyat bununla hesaplar. Çalıştığınız kapak modellerinin metre fiyatını yazmanız yeter.', tamam: D.metre >= 2, dugme: 'teklifAc', yazi: 'Teklifte fiyat yaz' },
    { ad: 'Malzeme alış fiyatlarınız', nicin: 'Kârınızı görmek için. Tek tek yazabilir ya da tedarikçinin Excel listesinden alabilirsiniz.', tamam: D.alis >= 5, dugme: 'maliyetAc', yazi: 'Maliyette fiyat yaz' },
    { ad: 'Atölyenizin ölçüleri', nicin: 'Baza, dolap derinliği ve kapak boşluğu sizin ölçünüzle gelsin. Kesimden önce mutlaka bakın.', tamam: !!D.standart, dugme: 'standartKisayol', yazi: 'Atölye standartlarını aç' },
    { ad: 'Çalışan sayısı ve malzeme süresi', nicin: '“Ne zaman biter?” sorusunun cevabı bununla çıkar.', tamam: !!D.teslim, dugme: 'teslimGunAc', yazi: 'Teslim günü ayarını yaz' },
    { ad: 'Tedarikçileriniz', nicin: 'Sipariş formu kime gideceğini bilsin.', tamam: D.tedarikci > 0, dugme: 'siparisAc', yazi: 'Tedarikçi ekle' },
    { ad: 'İlk yedeğiniz', nicin: 'Bilgisayar bozulursa işleriniz kaybolmasın.', tamam: !!D.yedek, dugme: 'yedekAc', yazi: 'Yedek al' },
  ];
}
export function baslangicSayfa(D = {}) {
  const L = baslangicAdimlari(D), n = L.filter(a => a.tamam).length, ilk = L.findIndex(a => !a.tamam);
  return `<div class="sayfa pgSayfa bsSayfa"><header><h1>Başlangıç listesi</h1><span>${n} / ${L.length} tamam</span></header>
  <div class="bsCubuk" role="img" aria-label="${L.length} adımın ${n} tanesi tamam"><i style="width:${Math.round(n / L.length * 100)}%"></i></div>
  <p class="aciklama">${n === L.length ? 'Hepsi tamam; program atölyenize göre ayarlı.' : 'Sırayla yapın; her biri yapıldığında kendiliğinden işaretlenir. Hepsini bugün bitirmeniz gerekmez.'}</p>
  <ol class="bsListe">${L.map((a, i) => `<li class="${a.tamam ? 'tamam' : ''}"><i aria-hidden="true">${a.tamam ? '✓' : i + 1}</i><div><b>${kac(a.ad)}${a.tamam ? ' <small>tamam</small>' : ''}</b><span>${kac(a.nicin)}</span></div><button type="button"${i === ilk ? ' class="birincil"' : ''} data-bs-ac="${a.dugme}">${kac(a.yazi)}</button></li>`).join('')}</ol>
  <p class="aciklama">Bu sayfayı sonra <b>Proje › Başlangıç listesi</b>’nden açabilirsiniz.</p></div>`;
}
