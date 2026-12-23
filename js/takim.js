// Takım tablosu, takım ömrü ve makine bakımı. Bu dosya başka dosyaya bağlı değildir; tablo atölye ayarındadır (tedarik.takim), bütün işlerde ortaktır.
// Takım adı makinenin takım listesindeki addır: program takımı bu adla çağırır. Bilinmeyen takım için program yazılmaz.
export const TAKIM_ILK = {
  freze: { kod: '6MMFREZE', cap: 6, devir: 18000, dalma: 2, kesme: 8 },
  v: { kod: '', cap: 20, aci: 90, devir: 18000, dalma: 2, kesme: 6 },
  profil: { kod: '', cap: 50, devir: 16000, dalma: 2, kesme: 5 },
  matkap: [],
};
export const TAKIM_ADI = { freze: 'Kesim frezesi', v: 'V bıçağı', profil: 'Profil bıçağı' };
const DOLU_NO = new Set([1, 5, 7, 8, 9, 10]); // makinenin delik gruplarında kullanılan numaralar
const SABIT_CAP = [3, 5];
export const takimKodu = s => String(s ?? '').replace(/[^A-Za-z0-9_.+-]/g, '').slice(0, 24);
const ara = (v, a, b, y) => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && v !== '' && v != null ? Math.min(b, Math.max(a, Math.round(n * 100) / 100)) : y; };
const gunMu = g => /^\d{4}-\d{2}-\d{2}$/.test(g || '') ? g : '';

export function takimAyari(h = {}) {
  const f = h?.freze || {}, v = h?.v || {}, p = h?.profil || {}, I = TAKIM_ILK, hiz = (x, i) => ({ devir: Math.round(ara(x.devir, 1000, 30000, i.devir)), dalma: ara(x.dalma, 0.2, 10, i.dalma), kesme: ara(x.kesme, 0.2, 25, i.kesme) });
  const T = { freze: { kod: takimKodu(f.kod) || I.freze.kod, cap: ara(f.cap, 4, 10, I.freze.cap), ...hiz(f, I.freze) }, v: { kod: takimKodu(v.kod), cap: ara(v.cap, 3, 60, I.v.cap), aci: ara(v.aci, 20, 150, I.v.aci), ...hiz(v, I.v) },
    profil: { kod: takimKodu(p.kod), cap: ara(p.cap, 10, 80, I.profil.cap), ...hiz(p, I.profil) }, matkap: [] };
  const cap = new Set(SABIT_CAP), no = new Set(DOLU_NO);
  for (const m of Array.isArray(h?.matkap) ? h.matkap.slice(0, 12) : []) {
    const c = ara(m?.cap, 2, 40, 0), t = Math.round(ara(m?.t, 0, 99, 0)); if (!c || !t || cap.has(c) || no.has(t)) continue;
    cap.add(c); no.add(t); T.matkap.push({ cap: c, t: String(t), devir: Math.round(ara(m.devir, 500, 12000, c > 14 ? 3000 : 4500)) });
  }
  return T;
}
// Yazılan satırın neden alınmadığı (ekranda gösterilir)
export function matkapSorunu(m, l = []) {
  const c = ara(m.cap, 0, 999, 0), t = Math.round(ara(m.t, 0, 999, 0));
  if (c < 2 || c > 40) return 'Çap 2 ile 40 mm arasında olmalı.';
  if (!t || t > 99) return 'Takım numarası 1 ile 99 arasında olmalı.';
  if (SABIT_CAP.includes(c) || l.some(x => x.cap === c)) return `${String(c).replace('.', ',')} mm matkap tabloda zaten var.`;
  if (DOLU_NO.has(t) || l.some(x => x.t === String(t))) return `${t} numaralı takım başka matkapta kullanılıyor.`;
  return '';
}
export function takimSorunu(T) {
  const ad = [T.freze.kod, T.v.kod, T.profil.kod].filter(Boolean); return new Set(ad.map(a => a.toUpperCase())).size < ad.length ? 'İki takımın adı aynı. Makine yanlış takımı alır; adları makinedeki listeyle karşılaştırın.' : '';
}
// V bıçağının yüzeyde açtığı genişlik (mm)
export const vGenisligi = (v, der) => Math.round(Math.min(v.cap, 2 * der * Math.tan(v.aci * Math.PI / 360)) * 10) / 10;

// ---- ömür ----
export const takimAnahtarlari = T => [['freze', `${TAKIM_ADI.freze} (${T.freze.kod})`, 'm'], ...(T.v.kod ? [['v', `${TAKIM_ADI.v} (${T.v.kod})`, 'm']] : []), ...(T.profil.kod ? [['profil', `${TAKIM_ADI.profil} (${T.profil.kod})`, 'm']] : []),
  ...[...SABIT_CAP, ...T.matkap.map(m => m.cap)].map(c => ['m' + c, `${String(c).replace('.', ',')} mm matkap`, 'delik'])];
// Geri okunmuş programın (programOku) kullanımı: { freze: metre, m3: delik sayısı, … }; dk: makine süresi
export function programKullanimi(oku, T, adet = 1) {
  const k = {}, ekle = (a, n) => { k[a] = (k[a] || 0) + n * adet; };
  for (const d of oku.delikler) ekle('m' + d.cap, 1);
  for (const y of oku.yollar) { let L = 0; for (let i = 1; i < y.nokta.length; i++) { const a = y.nokta[i - 1], b = y.nokta[i]; if (Math.max(a[2], b[2]) > 0) L += Math.hypot(b[0] - a[0], b[1] - a[1]); } ekle(y.ad === T.v.kod ? 'v' : y.ad === T.profil.kod ? 'profil' : 'freze', L / 1000); }
  for (const a in k) k[a] = Math.round(k[a] * 100) / 100;
  return { kul: k, dk: Math.round(oku.sure * adet / 6) / 10 };
}
const kulTemiz = k => Object.fromEntries(Object.entries(k && typeof k === 'object' ? k : {}).filter(([a, v]) => /^(freze|v|profil|m[\d.]{1,5})$/.test(a) && Number(v) > 0).slice(0, 20).map(([a, v]) => [a, Math.round(Number(v) * 100) / 100]));
export function sayacAyari(h = {}) {
  const t = {}, sayi = v => Math.max(0, Math.round((Number(v) || 0) * 100) / 100);
  for (const [a, x] of Object.entries(h?.takim && typeof h.takim === 'object' ? h.takim : {}).slice(0, 20)) if (/^(freze|v|profil|m[\d.]{1,5})$/.test(a) && x) t[a] = { kul: sayi(x.kul), sinir: sayi(x.sinir), gecmis: (Array.isArray(x.gecmis) ? x.gecmis : []).filter(g => gunMu(g?.gun)).slice(-20).map(g => ({ gun: g.gun, kul: sayi(g.kul), is: g.is === 'degisti' ? 'degisti' : 'bilendi' })) };
  const bakim = (Array.isArray(h?.bakim) ? h.bakim : []).filter(b => b?.id && String(b.ad || '').trim()).slice(0, 30).map(b => ({ id: String(b.id).slice(0, 24), ad: String(b.ad).trim().slice(0, 80), her: Math.round(ara(b.her, 1, 5000, 30)), birim: b.birim === 'saat' ? 'saat' : 'gun', son: gunMu(b.son), sonDk: sayi(b.sonDk) }));
  return { takim: t, bakim, dk: sayi(h?.dk) };
}
export function kullanimEkle(S, { kul, dk = 0 }, yon = 1) {
  const s = sayacAyari(S); for (const [a, n] of Object.entries(kulTemiz(kul))) { const x = s.takim[a] ||= { kul: 0, sinir: 0, gecmis: [] }; x.kul = Math.max(0, Math.round((x.kul + yon * n) * 100) / 100); }
  s.dk = Math.max(0, Math.round((s.dk + yon * dk) * 10) / 10); return s;
}
export function takimYenilendi(S, a, is, gun) {
  const s = sayacAyari(S), x = s.takim[a] ||= { kul: 0, sinir: 0, gecmis: [] }; x.gecmis = [...x.gecmis, { gun, kul: x.kul, is }].slice(-20); x.kul = 0; return s;
}
// Sınır yazılmamışsa önceki dönemlerin ortalaması; geçmiş de yoksa uyarı verilmez (uydurma sınır gösterilmez)
export function takimDurumu(T, S) {
  const s = sayacAyari(S);
  return takimAnahtarlari(T).map(([a, ad, birim]) => {
    const x = s.takim[a] || { kul: 0, sinir: 0, gecmis: [] }, g = x.gecmis.filter(q => q.kul > 0).slice(-4), ort = g.length ? Math.round(g.reduce((t, q) => t + q.kul, 0) / g.length) : 0, sinir = x.sinir || ort, oran = sinir ? x.kul / sinir : 0;
    return { a, ad, birim, kul: x.kul, sinir, yazili: x.sinir, ort, oran, son: x.gecmis.at(-1) || null, durum: !sinir ? 'yok' : oran >= 1 ? 'doldu' : oran >= 0.85 ? 'yakin' : 'iyi' };
  });
}
const gunFark = (a, b) => Math.round((Date.parse(a + 'T00:00:00Z') - Date.parse(b + 'T00:00:00Z')) / 864e5);
export function bakimDurumu(S, bugun) {
  const s = sayacAyari(S);
  return s.bakim.map(b => { const kalan = !b.son ? 0 : b.birim === 'gun' ? b.her - gunFark(bugun, b.son) : Math.round((b.her - (s.dk - b.sonDk) / 60) * 10) / 10; return { ...b, kalan, durum: kalan <= 0 ? 'geldi' : 'iyi' }; }).sort((a, b) => a.kalan - b.kalan);
}
export function bakimYapildi(S, id, gun) { const s = sayacAyari(S); for (const b of s.bakim) if (b.id === id) { b.son = gun; b.sonDk = s.dk; } return s; }
// “Bugün” sayfasının uyarıları
export function takimUyarilari(T, S, bugun) {
  const B = bakimDurumu(S, bugun), yeni = B.filter(b => !b.son);
  const n = x => x.birim === 'm' ? `${Math.floor(x.kul)} / ${Math.round(x.sinir)} metre` : `${Math.floor(x.kul)} / ${Math.round(x.sinir)} delik`;
  return [...takimDurumu(T, S).filter(x => ['doldu', 'yakin'].includes(x.durum)).map(x => ({ ad: x.ad, yazi: `${x.durum === 'doldu' ? 'Bileme ya da değişim zamanı geldi' : 'Bileme zamanı yaklaşıyor'}: ${n(x)}`, acil: x.durum === 'doldu' })),
    ...B.filter(b => b.son && b.durum === 'geldi').map(b => ({ ad: b.ad, yazi: 'Bakım zamanı geldi', acil: true })),
    ...(yeni.length ? [{ ad: 'Makine bakımı', yazi: `${yeni.length} bakım işinin ilk günü yazılmadı`, acil: false }] : [])];
}
// Projedeki “kesildi” kayıtları: { program adı: { kod, gun, kul, dk } } — aynı program iki kez sayılmasın, geri alınabilsin
export function kesilenTemiz(k) {
  const o = {}; for (const [a, x] of Object.entries(k && typeof k === 'object' ? k : {}).slice(0, 300)) if (gunMu(x?.gun)) o[String(a).slice(0, 80)] = { kod: String(x.kod || '').slice(0, 12), gun: x.gun, kul: kulTemiz(x.kul), dk: Math.max(0, Number(x.dk) || 0) }; return o;
}
export const ORNEK_BAKIM = [['Tabla ve vakum yataklarını temizle', 7, 'gun'], ['Toz filtresini temizle', 7, 'gun'], ['Pens ve takım tutucuları temizle', 30, 'gun'], ['Vakum pompası filtresine bak', 30, 'gun'], ['Ray ve vidalı milleri yağla', 100, 'saat'], ['Kabul levhasını kesip ölç', 90, 'gun']];
