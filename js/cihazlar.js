// Ankastre ve solo cihazların ön yüzleri. Biçimler genel çizimdir; belli bir markanın ürünü ya da logosu değildir.
// Müşterinin kendi cihazı gösterilecekse modüle fotoğraf yüklenir (m.cihazFoto): fotoğraf cihazın ön yüzüne (ocak ve evyede üstüne) oturur.
//
// Parçalar moduller.js'teki k() ile eklenir. yuvarlak: 1 olan kutu, ekseni öne bakan silindir olarak çizilir (düğme, makine kapağı);
// foto: '...' olan ince kutunun yüzünde resim vardır (yuz: 'on' | 'ust'). İkisi de kesim listesine girmez (tur: 'cihaz').

export const CIHAZ_ADI = { firin: 'Fırın', mikro: 'Mikrodalga', kahve: 'Kahve makinesi', ocak: 'Ocak', evye: 'Evye', bulasik: 'Bulaşık makinesi', camasir: 'Çamaşır makinesi', kurutma: 'Kurutma makinesi', buz: 'Buzdolabı', davlumbaz: 'Davlumbaz' };
// Ankastre cihazların görünüm seçenekleri (m.firinStil, m.mikroStil)
export const CIHAZ_STIL = { siyah: 'Siyah cam', inox: 'Paslanmaz çelik', beyaz: 'Beyaz cam', minimal: 'Dokunmatik, kulpsuz (siyah)', retro: 'Retro, krem', retrosiyah: 'Retro, siyah' };
// Solo cihazların gövde rengi (m.cihazRenk): [ad, malzeme, renk]
export const CIHAZ_RENK = { inox: ['Paslanmaz', 'inox'], siyah: ['Siyah', 'siyah'], beyaz: ['Beyaz', 'seramik'], antrasit: ['Antrasit', 'seramik', '#4a4e54'], krem: ['Krem', 'seramik', '#efe4c9'], kirmizi: ['Kırmızı', 'seramik', '#a8262c'], mavi: ['Buz mavisi', 'seramik', '#a9cdd8'], yesil: ['Su yeşili', 'seramik', '#b5d3c0'] };
export const OCAK_RENK = { '': 'Siyah', inox: 'Paslanmaz çelik', beyaz: 'Beyaz cam' };
export const BATARYA_RENK = { '': 'Krom', siyah: 'Siyah', pirinc: 'Pirinç' };

// Yalnızca gömülü resim kabul edilir: projeye dışarıdan adres yazılıp resim istenemez
export const fotoGecerli = v => typeof v === 'string' && v.length < 900000 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v);

// Modüldeki cihazların yeri (tür → yüz): hangi cihaza fotoğraf yüklenebilir
export function modulCihazlari(m, hucreler = []) {
  const l = [], e = t => { if (!l.includes(t)) l.push(t); };
  switch (m.tip) {
    case 'alt_firin': e('firin'); if (m.ocakTip !== 'yok') e('ocak'); break;
    case 'alt_solo': e('firin'); if (m.ocakTip !== 'yok') e('ocak'); break;
    case 'alt_ocak': if (m.ocakTip !== 'yok') e('ocak'); break;
    case 'alt_evye': e('evye'); break;
    case 'alt_bulasik': if (m.bulTip === 'solo') e('bulasik'); break;
    case 'alt_camasir': e(m.makTip === 'kurutma' ? 'kurutma' : 'camasir'); break;
    case 'boy_camasir': e('camasir'); e('kurutma'); break;
    case 'boy_firin': e('firin'); if (m.kule !== 'firin' && m.kule !== 'cift') e('mikro'); break;
    case 'ust_mikro': e('mikro'); break;
    case 'buzdolabi': e('buz'); break;
    case 'davlumbaz': if (m.davTip !== 'gomme') e('davlumbaz'); break;
  }
  for (const o of hucreler) if (['firin', 'mikro', 'kahve'].includes(o.don)) e(o.don); else if (o.don === 'makine') e('camasir');
  return l;
}

// k: parça ekleyici (ad, x, y, z, sx, sy, sz, mat, tur); P: parça listesi (son parçaya renk ve biçim yazılır); m: modül
export function cihazCizer(k, P, m) {
  const ek = (ad, x, y, z, sx, sy, sz, mat, o = null) => { const n = P.length; k(ad, x, y, z, sx, sy, sz, mat, 'cihaz'); if (o && P.length > n) Object.assign(P[n], o); };
  const daire = (ad, cx, cy, z, r, kal, mat, o = null) => ek(ad, cx - r, cy - r, z, 2 * r, 2 * r, kal, mat, { yuvarlak: 1, ...o });
  const foto = tur => fotoGecerli(m.cihazFoto?.[tur]) ? m.cihazFoto[tur] : '';
  // Fotoğraf varsa ön yüzün yerine o konur; dönen true ise cihazın ayrıntısı çizilmez
  const fotoOn = (tur, x, y, z, w, h) => { const f = foto(tur); if (!f) return false; ek(`${CIHAZ_ADI[tur]} fotoğrafı`, x, y, z, w, h, 2, 'seramik', { foto: f, yuz: 'on' }); return true; };
  const fotoUst = (tur, x, y, z, w, d) => { const f = foto(tur); if (!f) return false; ek(`${CIHAZ_ADI[tur]} fotoğrafı`, x, y, z, w, 2, d, 'seramik', { foto: f, yuz: 'ust' }); return true; };

  const KREM = { renk: '#efe4c9' }, SIYAHCAM = { renk: '#101114' }, ACIKCAM = { renk: '#2a2d33' }, EKRAN = { renk: '#9fd8e8' };
  const gorunum = stil => stil === 'inox' ? ['inox', null, 'inox', null] : stil === 'beyaz' ? ['seramik', null, 'seramik', null]
    : stil === 'retro' ? ['seramik', KREM, 'seramik', KREM] : stil === 'retrosiyah' ? ['seramik', SIYAHCAM, 'seramik', SIYAHCAM] : ['siyah', null, 'siyah', null]; // [gövde, rengi, kumanda şeridi, rengi]
  // Yatay tutamak: iki ayağı ve çubuğu; alt: kapağın çubuğun altında kalan yüzü
  const tutamak = (ad, x, y, z, w, kal = 14, mat = 'inox') => { for (const xx of [x + 14, x + w - 26]) ek(ad + ' ayağı', xx, y + 1, z, 12, kal - 2, 26, mat); ek(ad, x, y, z + 26, w, kal, 12, mat); };
  const dikTutamak = (ad, x, y, z, h, en = 13, mat = 'inox') => { for (const yy of [y + 14, y + h - 26]) ek(ad + ' ayağı', x + 1, yy, z, en - 2, 12, 24, mat); ek(ad, x, y, z + 24, en, h, 12, mat); };
  const dugme = (ad, cx, cy, z, r, mat = 'inox') => { daire(ad + ' halkası', cx, cy, z, r + 4, 3, 'koyu'); daire(ad, cx, cy, z + 3, r, 20, mat); ek(ad + ' çizgisi', cx - 1.5, cy + 2, z + 23, 3, r - 4, 1, 'koyu'); };

  // Ankastre fırın: üstte kumanda şeridi, altında camlı kapak
  function firin(x, y, z, w, h, ad = 'Fırın') {
    const stil = CIHAZ_STIL[m.firinStil] ? m.firinStil : 'siyah', retro = stil.startsWith('retro'), [g, gr, p, pr] = gorunum(stil);
    ek(ad, x, y, z, w, h, 18, g, gr);
    if (ad === 'Fırın' && fotoOn('firin', x, y, z + 18, w, h)) return;
    const on = z + 18, ph = Math.min(105, h * 0.17), py = y + h - ph, ky = py - 4, dug = stil !== 'minimal';
    ek(ad + ' paneli', x, py, on, w, ph, 4, p, pr);
    ek(ad + ' aralığı', x, ky, on, w, 4, 1, 'koyu');
    const oy = py + ph / 2;
    if (retro) {
      for (const f of [0.1, 0.23, 0.77, 0.9]) dugme(ad + ' düğmesi', x + w * f, oy, on + 4, Math.min(19, ph * 0.22), 'krom');
      const r = Math.min(34, ph * 0.38); // ibreli saat
      daire(ad + ' saati', x + w / 2, oy, on + 4, r, 5, 'krom'); daire(ad + ' saat yüzü', x + w / 2, oy, on + 9, r - 5, 1, 'seramik');
      ek('Saat ibresi', x + w / 2 - 1, oy, on + 10, 2, r - 11, 0.6, 'siyah'); ek('Saat ibresi', x + w / 2, oy - 1, on + 10, r - 15, 2, 0.6, 'siyah');
    } else {
      if (dug) for (const f of [0.13, 0.87]) dugme(ad + ' düğmesi', x + w * f, oy, on + 4, Math.min(21, ph * 0.25), stil === 'beyaz' ? 'seramik' : 'inox');
      const ew = w * (dug ? 0.3 : 0.22), eh = ph * 0.46;
      ek(ad + ' ekranı', x + (w - ew) / 2, oy - eh / 2, on + 4, ew, eh, 1, 'siyah', SIYAHCAM);
      for (const [f, en] of [[0.16, 0.1], [0.3, 0.1], [0.5, 0.1], [0.64, 0.1]]) ek(ad + ' rakamı', x + (w - ew) / 2 + ew * (f + 0.05), oy - eh * 0.22, on + 5, ew * en * 0.7, eh * 0.44, 0.4, 'isik', EKRAN);
    }
    // Kapak camı: koyu çerçeve içinde daha açık pencere; içeride iki ızgara çizgisi
    const kh = ky - y, cx = x + w * (retro ? 0.17 : 0.08), cw = w * (retro ? 0.66 : 0.84), cy = y + kh * (retro ? 0.2 : 0.1), ch = kh * (retro ? 0.5 : 0.66);
    if (stil !== 'siyah' && stil !== 'minimal') ek(ad + ' camı', cx, cy, on, cw, ch, 2, 'siyah', SIYAHCAM);
    ek(ad + ' penceresi', cx + cw * 0.07, cy + ch * 0.1, on + (stil === 'siyah' || stil === 'minimal' ? 0 : 2), cw * 0.86, ch * 0.8, 1, 'siyah', ACIKCAM);
    for (const f of [0.35, 0.62]) ek(ad + ' ızgarası', cx + cw * 0.1, cy + ch * f, on + (stil === 'siyah' || stil === 'minimal' ? 1 : 3), cw * 0.8, 2.5, 0.5, 'koyu', { renk: '#5b6068' });
    if (stil === 'minimal') ek(ad + ' tutma kenarı', x, ky - 16, on, w, 14, 3, 'koyu');
    else tutamak(ad + ' kulpu', x + w * 0.07, ky - Math.min(52, kh * 0.13), on, w * 0.86, retro ? 17 : 14, retro ? 'krom' : 'inox');
  }
  // Mikrodalga: solda camlı kapak, sağda kumanda
  function mikro(x, y, z, w, h, ad = 'Mikrodalga') {
    const stil = CIHAZ_STIL[m.mikroStil] ? m.mikroStil : CIHAZ_STIL[m.firinStil] ? m.firinStil : 'siyah', retro = stil.startsWith('retro'), [g, gr] = gorunum(stil), on = z + 18, kx = x + w * 0.76;
    ek(ad, x, y, z, w, h, 18, g, gr);
    if (fotoOn('mikro', x, y, on, w, h)) return;
    ek(ad + ' aralığı', kx - 2, y, on, 3, h, 0.6, 'koyu');
    ek(ad + ' camı', x + w * 0.05, y + h * 0.13, on, w * 0.62, h * 0.74, 2, 'siyah', SIYAHCAM);
    ek(ad + ' penceresi', x + w * 0.09, y + h * 0.21, on + 2, w * 0.54, h * 0.58, 1, 'siyah', ACIKCAM);
    const cx = (kx + x + w) / 2, en = x + w - kx;
    ek(ad + ' ekranı', cx - en * 0.36, y + h * 0.76, on, en * 0.72, h * 0.12, 2, 'siyah', SIYAHCAM);
    for (const f of [-0.2, -0.06, 0.1]) ek(ad + ' rakamı', cx + en * f, y + h * 0.79, on + 2, en * 0.07, h * 0.06, 0.4, 'isik', EKRAN);
    if (stil === 'minimal') for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) ek(ad + ' tuşu', cx - en * 0.28 + j * en * 0.22, y + h * (0.2 + i * 0.16), on, en * 0.12, h * 0.07, 0.6, 'koyu', { renk: '#70757d' });
    else for (const f of [0.54, 0.26]) dugme(ad + ' düğmesi', cx, y + h * f, on, Math.min(24, en * 0.22), retro ? 'krom' : stil === 'beyaz' ? 'seramik' : 'inox');
    if (stil !== 'minimal') dikTutamak(ad + ' kulpu', kx - 26, y + h * 0.16, on, h * 0.68, 12, retro ? 'krom' : 'inox');
  }
  // Ankastre kahve makinesi: üstte ekran, ortada nişi ve fincanı
  function kahve(x, y, z, w, h, ad = 'Kahve makinesi') {
    const stil = CIHAZ_STIL[m.mikroStil] ? m.mikroStil : CIHAZ_STIL[m.firinStil] ? m.firinStil : 'siyah', [g, gr] = gorunum(stil), on = z + 18, cx = x + w / 2;
    ek(ad, x, y, z, w, h, 18, g, gr);
    if (fotoOn('kahve', x, y, on, w, h)) return;
    ek(ad + ' ekranı', cx - w * 0.2, y + h * 0.82, on, w * 0.4, h * 0.1, 2, 'siyah', SIYAHCAM);
    for (const f of [-0.12, -0.02, 0.08]) ek(ad + ' rakamı', cx + w * f, y + h * 0.85, on + 2, w * 0.04, h * 0.04, 0.4, 'isik', EKRAN);
    ek(ad + ' nişi', cx - w * 0.24, y + h * 0.1, on, w * 0.48, h * 0.62, 1, 'siyah', SIYAHCAM);
    ek(ad + ' çerçevesi', cx - w * 0.24, y + h * 0.72, on, w * 0.48, 8, 6, 'inox');
    ek('Kahve ağzı', cx - 34, y + h * 0.5, on + 1, 68, h * 0.22, 40, 'inox'); for (const s of [-18, 10]) ek('Kahve ağzı ucu', cx + s, y + h * 0.46, on + 20, 8, h * 0.04, 8, 'koyu');
    ek('Damlalık tepsisi', cx - w * 0.22, y + h * 0.1, on + 1, w * 0.44, 14, 46, 'inox');
    ek('Fincan', cx - 26, y + h * 0.1 + 14, on + 4, 52, 46, 40, 'seramik');
  }
  // Çamaşır ve kurutma makinesi ön yüzü: yuvarlak kapak, deterjan gözü, program düğmesi, ekran
  function makine(x, y, z, w, h, mat, o, tur = 'camasir') {
    if (fotoOn(tur, x, y, z, w, h)) return;
    const koyuGovde = mat === 'siyah' || o?.renk === '#4a4e54', ph = Math.min(115, h * 0.14), py = y + h - ph, r = Math.min((w - 130) / 2, (py - y - 130) / 2, 205), cx = x + w / 2, cy = y + 90 + (py - y - 90) / 2, metal = koyuGovde ? 'koyu' : 'inox';
    ek('Kumanda paneli', x, py, z, w, ph, 4, mat, o); ek('Panel aralığı', x, py - 3, z, w, 3, 1, 'koyu');
    if (tur === 'camasir') { ek('Deterjan gözü', x + 14, py + 14, z + 4, w * 0.28, ph - 28, 3, mat, o); ek('Deterjan gözü tutamağı', x + 14 + w * 0.05, py + 18, z + 7, w * 0.18, 9, 3, 'koyu'); }
    else ek('Su haznesi', x + 14, py + 14, z + 4, w * 0.34, ph - 28, 3, mat, o);
    dugme('Program düğmesi', x + w * 0.5, py + ph / 2, z + 4, Math.min(30, ph * 0.32), koyuGovde ? 'inox' : 'krom');
    ek('Ekran', x + w * 0.62, py + ph * 0.28, z + 4, w * 0.3, ph * 0.44, 2, 'siyah', SIYAHCAM);
    for (const f of [0.67, 0.71, 0.77, 0.81]) ek('Ekran rakamı', x + w * f, py + ph * 0.38, z + 6, w * 0.022, ph * 0.24, 0.4, 'isik', EKRAN);
    daire('Kapak çerçevesi', cx, cy, z, r + 14, 16, metal); daire('Kapak halkası', cx, cy, z + 16, r - 6, 10, 'koyu');
    daire('Kapak camı', cx, cy, z + 26, r - 34, 6, 'siyah', ACIKCAM); daire('Tambur', cx, cy, z + 32, (r - 34) * 0.62, 1, 'koyu', { renk: '#6b7078' }); daire('Tambur', cx, cy, z + 33, (r - 34) * 0.5, 1, 'siyah', SIYAHCAM);
    ek('Kapak tutamağı', cx + r - 26, cy - 45, z + 26, 18, 90, 12, metal);
    ek('Filtre kapağı', x + w - 150, y + 26, z, 110, 44, 3, mat, o); ek('Ayak aralığı', x, y + 8, z, w, 3, 1, 'koyu');
  }
  // Solo bulaşık makinesi ön yüzü: kapak, üstte kumanda şeridi ve tutma oluğu
  function bulasik(x, y, z, w, h, mat, o) {
    if (fotoOn('bulasik', x, y, z, w, h)) return;
    const ph = Math.min(120, h * 0.15), py = y + h - ph, taban = 90;
    ek('Bulaşık makinesi kapağı', x, y + taban, z, w, py - y - taban - 4, 18, mat, o); ek('Bulaşık makinesi tabanı', x + 4, y, z - 30, w - 8, taban - 6, 20, 'koyu');
    ek('Kontrol paneli', x, py, z, w, ph, 18, mat, o);
    ek('Tutma oluğu', x + w * 0.3, py + ph * 0.14, z + 18, w * 0.4, ph * 0.34, 1, 'siyah', SIYAHCAM);
    ek('Ekran', x + w * 0.4, py + ph * 0.62, z + 18, w * 0.2, ph * 0.22, 1, 'siyah', SIYAHCAM);
    for (const f of [0.44, 0.48, 0.53]) ek('Ekran rakamı', x + w * f, py + ph * 0.66, z + 19, w * 0.02, ph * 0.13, 0.4, 'isik', EKRAN);
    daire('Açma düğmesi', x + w * 0.08, py + ph * 0.72, z + 18, 11, 4, mat === 'inox' ? 'koyu' : 'inox');
    for (const f of [0.68, 0.75, 0.82, 0.89]) daire('Program tuşu', x + w * f, py + ph * 0.72, z + 18, 8, 3, mat === 'inox' ? 'koyu' : 'inox');
  }
  return { ek, daire, foto, fotoOn, fotoUst, firin, mikro, kahve, makine, bulasik, dugme, tutamak, dikTutamak };
}
