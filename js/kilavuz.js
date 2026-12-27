// Kullanım kılavuzu: kilavuz.html çizimin yanında açılır (geniş ekranda çizim daralır, telefonda tam ekran).
// Kılavuzdaki “Uygulamada aç” düğmeleri yalnızca ISLER listesindeki ekranları açabilir.

// Açık kağıt görünümüne karşılık gelen tarif
export const KONU = { fotolar: 'is-fotonot', kapilar: 'is-kapi', bagmalzeme: 'is-bagmalzeme', hesap: 'is-hesap', serbest: 'is-serbest', doviz: 'is-doviz', baslangic: 'is-baslangic', teslimgun: 'is-teslimgun', yeroneri: 'is-yeroneri', odaoneri: 'is-odaoneri', hizli: 'is-hizli', form: 'is-form', cihazyeri: 'is-cihazyeri', zemin: 'is-zemin', bakim: 'is-bakim', asma: 'is-asma', profil: 'is-profil', gardirop: 'is-gardirop', bant: 'is-bantlama', tahta: 'is-tahta', teknik: 'is-teknik', kesim: 'is-kesim', plan: 'is-kesim', etiket: 'is-etiket', maliyet: 'is-maliyet', teklif: 'is-teklif', montaj: 'is-isleme', deneme: 'is-deneme', isleme: 'is-isleme', dosya: 'is-sunum', siparis: 'is-siparis', kapak: 'is-kapaksiparis', gelir: 'is-gelir', montajkart: 'is-montajkart', uretim: 'is-uretimtakip', yedek: 'is-yedek', fiyatliste: 'is-fiyatliste', musteri: 'is-musteri', bugun: 'is-bugun', secenek: 'is-secenek', tutanak: 'is-tutanak', sozlesme: 'is-sozlesme', iscilik: 'is-iscilik', tesisat: 'is-tesisat', tezgahplan: 'is-tezgahplan', led: 'is-led', yeniden: 'is-yeniden', toplu: 'is-toplu', cam: 'is-cam', fayans: 'is-fayans', oneri: 'is-oneri', program: 'is-program', takim: 'is-takim', gonye: 'is-gonye', ergo: 'is-ergo', hazir: 'is-hazir', kabul: 'is-program', kapakatolye: 'is-kapakatolye', kapakliste: 'is-kapakliste', ayirma: 'is-ayirma', recete: 'is-recete', pano: 'is-pano' };
// Doğrudan tıklanabilecek düğmeler (index.html kimlikleri); öbürleri 'sekme:…', 'katalog:…' ve 'tahta'
export const ISLER = ['fotoNotAc', 'bagMalzemeAc', 'hesapAc', 'serbestAc', 'dovizAc', 'baslangicAc', 'teslimGunAc', 'yerOneriAc', 'odaOneriAc', 'yuruAc', 'hizliAc', 'formAc', 'cihazYeriAc', 'zeminAc', 'bakimAc', 'asmaAc', 'bantAc', 'profilAc', 'gardiropAc', 'yeni', 'projelerAc', 'teknikAc', 'kesimAc', 'etiketAc', 'islemeAc', 'maliyetAc', 'teklifAc', 'aktarAc', 'standartKisayol', 'vitrinAc', 'fotoAc', 'geziAc', 'videoAc', 'dosyaAc', 'tezgahAc', 'aksAc', 'denemeAc', 'yerindeAc', 'baglantiAc', 'siparisAc', 'planAc', 'kapakSipAc', 'takvimAc', 'gelirAc', 'kapiListeAc', 'montajKartAc', 'ustaLinkAc', 'uretimAc', 'yedekAc', 'fiyatListeAc', 'musteriAc', 'bugunAc', 'secenekAc', 'tutanakAc', 'sozlesmeAc', 'iscilikAc', 'tesisatAc', 'planUstuAc', 'odasindaAc', 'merdivenAc', 'tezgahPlanAc', 'ledAc', 'yenidenAc', 'topluAc', 'cevapAc', 'arAcDugme', 'sesAc', 'camAc', 'fayansAc', 'oneriAc', 'programAc', 'takimAc', 'gonyeAc', 'ergoAc', 'hazirAc', 'kapakAtolyeAc', 'kapakListeAc', 'ayirmaAc', 'receteAc', 'panoAc'];
export const SEKMELER = ['modul', 'oda', 'gorunum'], KATALOGLAR = ['renk', 'kapak', 'kulp', 'tac'];
export const isGecerli = ad => ISLER.includes(ad) || ad === 'tahta' || (ad.startsWith('sekme:') && SEKMELER.includes(ad.slice(6))) || (ad.startsWith('katalog:') && KATALOGLAR.includes(ad.slice(8)));

let pano = null, bag = null, once = null;

export function kilavuzKur(baglam) {
  bag = baglam;
  addEventListener('message', e => {
    if (!pano || e.origin !== location.origin || e.source !== pano.querySelector('iframe').contentWindow) return;
    const v = e.data?.kilavuz;
    if (v === 'kapat') kilavuzKapat();
    else if (typeof v?.ac === 'string' && isGecerli(v.ac)) {
      if (innerWidth < 1100) kilavuzKapat(); // dar ekranda kılavuz çizimi örter
      bag.ac(v.ac);
    }
  });
}
export const kilavuzAcik = () => !!pano && !pano.hidden;

export function kilavuzAc(konu = '') {
  const adres = 'kilavuz.html' + (konu ? '#' + konu : '');
  if (!kilavuzAcik()) once = document.activeElement;
  if (!pano) {
    pano = document.createElement('section');
    pano.id = 'kilavuzPano';
    pano.setAttribute('aria-label', 'Kullanım kılavuzu');
    pano.innerHTML = `<div class="kl-ust"><strong>Kullanım kılavuzu</strong><a class="dugme" href="kilavuz.html" target="_blank" rel="noopener">Yeni sekmede aç</a><button type="button" class="kl-kapat">Kapat</button></div>
      <iframe src="${adres}" title="Kullanım kılavuzu"></iframe>`;
    document.body.append(pano);
    pano.querySelector('.kl-kapat').onclick = kilavuzKapat;
  } else if (konu) {
    const c = pano.querySelector('iframe').contentWindow;
    c.location.hash = ''; c.location.hash = konu;
  }
  pano.hidden = false;
  document.documentElement.classList.add('kilavuz-acik');
  pano.querySelector('.kl-kapat').focus({ preventScroll: true });
  dispatchEvent(new Event('resize'));
}

export function kilavuzKapat() {
  if (!kilavuzAcik()) return;
  pano.hidden = true;
  document.documentElement.classList.remove('kilavuz-acik');
  once?.focus?.({ preventScroll: true });
  dispatchEvent(new Event('resize'));
}
