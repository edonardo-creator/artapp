// ARTAPP bağlantısız çalışma (yayinla.mjs üretir; elle düzenlemeyin)
const SURUM = 'artapp-807ac493b4a3';
const RESIM = 'artapp-resim-ed9e2f533a';
const DOSYALAR = ["./","css/duzen.css","css/kagit.css","css/masaustu.css","css/stil.css","img/logo/logo-1.svg","img/logo/logo-2.svg","img/logo/logo-3.svg","img/logo/logo-4.svg","img/logo/logo-4c.svg","js/aksesuarlar.js","js/aksesuarmodel.js","js/aktar.js","js/ana.js","js/camliste.js","js/dekor.js","js/denetim.js","js/desen-ciz.js","js/desen-olcu.js","js/desen-veri.js","js/dolapaksesuar.js","js/duzelt.js","js/esit.js","js/etiket.js","js/foto.js","js/fotocanli.js","js/fotomotor.js","js/gorunurluk.js","js/isleme.js","js/islemefoy.js","js/kapakkabartma.js","js/kapaklar.js","js/katalogresim.js","js/kertme.js","js/kesim.js","js/kesimplan.js","js/kulplar.js","js/kulpmenu.js","js/kulpmodel.js","js/kulpresim.js","js/kulpsuz.js","js/kulpyer.js","js/makinekodu.js","js/maliyet.js","js/malzeme-veri.js","js/malzemeler.js","js/masaustu.js","js/moduller.js","js/montaj.js","js/odalar.js","js/ortak.js","js/oturt.js","js/planla.js","js/rehber.js","js/renkler.js","js/sablon.js","js/sahne.js","js/sunumdosya.js","js/tac.js","js/tasarim.js","js/teklif.js","js/teknik.js","js/tezgah-veri.js","js/tezgahkatalog.js","js/tvunite.js","js/uretim.js","js/yerlesim.js","kilavuz.html","manifest.json","simge-180.png","simge-192.png","simge-512.png","simge.svg","vendor/three/LICENSE","vendor/three/OrbitControls.js","vendor/three/three.module.js"];
self.addEventListener('install', e => e.waitUntil(caches.open(SURUM).then(c => c.addAll(DOSYALAR.map(d => new Request(d, { cache: 'reload' })))).then(() => self.skipWaiting()))); // 'reload': tarayıcının eski kopyası değil, sunucudaki güncel dosya kaydedilir
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(k => k !== SURUM && k !== RESIM).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return; // eşitleme istekleri ağa gider
  if (/\/img\/(kapak|aksesuar|tezgah|kulp|tac|malzeme|desen)\//.test(u.pathname)) // katalog resmi: ilk gösterildiğinde indirilir ve kaydedilir
    return e.respondWith(caches.open(RESIM).then(c => c.match(e.request).then(r => r || fetch(e.request).then(y => { if (y.ok) c.put(e.request, y.clone()); return y; }))));
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
