// Makine programının geri okunması ve denetimi. Programı yazan koddan (makinekodu.js) bağımsızdır: dosyanın metnini satır satır okur,
// takımın nereden geçtiğini kurar ve bunu çizimdeki parçalarla karşılaştırır. Denetimden geçmeyen program pakete ve makine klasörüne yazılmaz.
// Yalnız bu makine için bilinen satır biçimleri tanınır; tanınmayan her satır hatadır.

const GRUP = { '7,8,9': [0, -32], '1,9,10': [32, 0] }; // 32 mm aralıklı takım grubu: ikinci ve üçüncü deliğin ilk deliğe göre yeri
const PAY = 0.15, ADIM = 5; // mm: karşılaştırma payı, yol boyunca örnekleme aralığı
const say = s => s === undefined ? undefined : Number(s);
const yz = n => String(Math.round(n * 10) / 10).replace('.', ',');

// Dönen: { levha: { lx, ly, lz }, takim: { ad: çap }, delikler: [{ x, y, der, cap, sira }], yollar: [{ cap, sira, nokta: [[x, y, der]], kapali, enDerin }],
//          etiket, sure (sn, yaklaşık), hata: [] } — der: levhanın üst yüzünden aşağı (mm); eksi değer yüzeyin üstüdür
export function programOku(metin) {
  const hata = [], levha = {}, takim = {}, delikler = [], yollar = [], sat = String(metin).split('\n');
  let bolum = '', freze = null, frezeAd = '', yol = null, x = 0, y = 0, z = 0, hiz = 0, sira = 0, sonN = 0, etiket = 0, bitti = false, sure = 0, acikZincir = null;
  const kotu = (i, neden) => { if (hata.length < 30) hata.push(`${i + 1}. satır: ${neden}`); };
  if (/[^\x00-\x7f]/.test(metin)) hata.push('Dosyada makinenin okuyamayacağı harf var');
  if (!/%\s*$/.test(metin)) hata.push('Dosyanın bitiş işareti yok');
  const git = (X, Y, Z, F) => { const L = Math.hypot(X - x, Y - y, Z - z); sure += F ? L / (F * 1000 / 60) : 0; x = X; y = Y; z = Z; yol.nokta.push([x, y, z]); };
  sat.forEach((ham, i) => {
    const s = ham.trim(); let m;
    if (/^\[[A-Z0-9]+\]$/.test(s)) { bolum = s.slice(1, -1); return; }
    if ((m = /^;TAKIM CAGIRMA ADI=([^,]+), TAKIM ADI=[^,]+, CAP=([\d.]+)$/.exec(s))) { takim[m[1]] = Number(m[2]); return; }
    if (!s || s === '%' || s.startsWith(';')) return;
    if (bolum === 'PARAMETRI01') {
      if ((m = /LX=([\d.]+) LY=([\d.]+) LZ=([\d.]+)/.exec(s))) Object.assign(levha, { lx: +m[1], ly: +m[2], lz: +m[3] });
      if ((m = /P_LBL_N=(\d+)/.exec(s))) etiket = +m[1];
      return;
    }
    if (bolum !== 'CONTORNATURA01') return;
    m = /^N(\d+) (.*)$/.exec(s); if (!m) return kotu(i, `tanınmayan satır "${s.slice(0, 40)}"`);
    if (+m[1] <= sonN) kotu(i, 'satır numarası geri gidiyor'); sonN = +m[1];
    const k = m[2].trim();
    if (bitti) return kotu(i, 'bitişten sonra satır var');
    if (k === 'XO0 YO0 G0') return;
    if ((m = /^X(-?[\d.]+) Y(-?[\d.]+) PRF=(-?[\d.]+) T=([\d,]+) QVF=[\d.]+ QVR=\d+ PNEXT=([01]) L=G99$/.exec(k))) {
      if (yol) kotu(i, 'freze yolu kapanmadan delik var');
      const t = m[4], ilk = t.split(','), g = ilk.length > 1 ? GRUP[t] : [0, 0];
      if (!g) return kotu(i, `bilinmeyen takım grubu T=${t}`);
      if (ilk.some(a => !takim[a])) return kotu(i, `T=${t} takım listesinde yok`);
      if (acikZincir && acikZincir !== t) kotu(i, 'önceki takımın son deliği kapatılmamış');
      acikZincir = m[5] === '1' ? t : null; sira++;
      ilk.forEach((a, j) => delikler.push({ x: +m[1] + g[0] * j, y: +m[2] + g[1] * j, der: +m[3], cap: takim[a], sira }));
      sure += 2.5; return;
    }
    if ((m = /^PAN=1 ST1="([^"]+)" L=PATC$/.exec(k))) { freze = takim[m[1]]; frezeAd = m[1]; if (!freze) kotu(i, `freze ${m[1]} takım listesinde yok`); sure += 8; return; }
    if ((m = /^TP=1 X(-?[\d.]+) Y(-?[\d.]+) QVR=(\d+) G40 PRF=(-?[\d.]+) QVD=[\d.]+ QVF=[\d.]+ L=PON PLOO=\d+$/.exec(k))) {
      if (yol) kotu(i, 'önceki freze yolu kapanmadan yenisi başlıyor');
      if (!freze) kotu(i, 'freze takılmadan yol başlıyor');
      if (acikZincir) { kotu(i, 'son delik kapatılmamış'); acikZincir = null; }
      if (+m[4] >= 0) kotu(i, 'freze yüzeyin üstünden başlamıyor');
      x = +m[1]; y = +m[2]; z = +m[4]; hiz = 0; sure += 2; yol = { ad: frezeAd, cap: freze || 0, sira: ++sira, nokta: [[x, y, z]] }; return;
    }
    if ((m = /^G1(?: X(-?[\d.]+))?(?: Y(-?[\d.]+))?(?: ZI(-?[\d.]+))? F([\d.]+)$/.exec(k))) {
      if (!yol) return kotu(i, 'açılmamış yolda kesim var');
      hiz = +m[4]; git(say(m[1]) ?? x, say(m[2]) ?? y, z + (say(m[3]) ?? 0), hiz); return;
    }
    if ((m = /^G4 X(-?[\d.]+) Y(-?[\d.]+) R([\d.]+) F([\d.]+)$/.exec(k))) { // saat yönünde yay, bitiş ve yarıçapla
      if (!yol) return kotu(i, 'açılmamış yolda yay var');
      const X = +m[1], Y = +m[2], R = +m[3], dx = X - x, dy = Y - y, L = Math.hypot(dx, dy);
      if (L > 2 * R + 0.02) return kotu(i, 'yayın yarıçapı iki ucuna yetmiyor');
      const h = Math.sqrt(Math.max(0, R * R - L * L / 4)), cx = (x + X) / 2 + h * dy / (L || 1), cy = (y + Y) / 2 - h * dx / (L || 1);
      let a = Math.atan2(y - cy, x - cx), b = Math.atan2(Y - cy, X - cx); if (b > a) b -= 2 * Math.PI;
      const n = Math.max(2, Math.ceil((a - b) / 0.26)); for (let j = 1; j < n; j++) { const q = a + (b - a) * j / n; git(cx + R * Math.cos(q), cy + R * Math.sin(q), z, +m[4]); }
      git(X, Y, z, +m[4]); return;
    }
    if (/^F[\d.]+$/.test(k)) { hiz = +k.slice(1); return; }
    if (/^QUP=[\d.]+ L=PUP$/.test(k)) { if (!yol) return kotu(i, 'açık yol yokken kapatma var'); yollar.push(yol); yol = null; return; }
    if (/^QUP=[\d.]+ L=POFF$/.test(k)) { if (yol) kotu(i, 'freze levhanın içindeyken duruyor'); if (acikZincir) { kotu(i, 'son delik kapatılmamış'); acikZincir = null; } return; }
    if (k === 'L=PMOFF') { bitti = true; return; }
    kotu(i, `tanınmayan komut "${k.slice(0, 40)}"`);
  });
  if (!levha.lx) hata.push('Levha ölçüsü okunamadı');
  if (!bitti) hata.push('Program kapanmıyor (iş mili durdurulmuyor)');
  for (const y0 of yollar) {
    const n = y0.nokta, kesen = n.filter(p => p[2] > 0); y0.enDerin = kesen.reduce((e, p) => Math.max(e, p[2]), 0);
    const tam = n.filter(p => p[2] > y0.enDerin - 0.01), a = tam[0], b = tam.at(-1);
    y0.kapali = tam.length > 3 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.05;
  }
  return { levha, takim, delikler, yollar, etiket, sure: Math.round(sure), hata };
}

const icinde = (v, x, y) => { let ic = false; for (let i = 0, j = v.length - 1; i < v.length; j = i++) { const [xi, yi] = v[i], [xj, yj] = v[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ic = !ic; } return ic; };

// Programı çizimle karşılaştırır. parcalar: [{ x, y, w, h, don, P }] (levhadaki yer ve işlemeli parça).
// Dönen: { oku, hata: [yazı], uyari: [yazı], delik, kontur, sure }
export function programDenetle(metin, parcalar, atlanan = [], matkap = [3, 5]) {
  const oku = programOku(metin), hata = [...oku.hata], uyari = [], { lx = 0, ly = 0, lz = 0 } = oku.levha, F = Object.entries(oku.takim).reduce((e, [a, c]) => /^\d+$/.test(a) ? e : Math.max(e, c), 0) || 6;
  const adi = c => `${c.no ? c.no + ' no ' : ''}${c.P.ad} ${c.P.boy} × ${c.P.en}`, ekle = s => { if (hata.length < 40 && !hata.includes(s)) hata.push(s); };
  const ic = parcalar.map(c => c.don ? (X, Y) => [Y - c.y, c.x + c.w - X] : (X, Y) => [X - c.x, Y - c.y]); // levha → parçanın yüzü
  // Parçada kalması gereken malzeme: dış hattın içi, işlenen yerler dışında
  const dolu = parcalar.map(({ P }) => {
    const kes = P.islem.filter(i => i.t === 'kertme'), kn = P.islem.filter(i => i.t === 'kanal'), dl = P.islem.filter(i => i.t === 'delik' && i.cap > 5.9), bs = P.islem.filter(i => i.t === 'bosluk');
    const cp = P.islem.filter(i => i.t === 'cep');
    return (x, y, z) => {
      if (P.dis ? !icinde(P.dis, x, y) : x < 0 || y < 0 || x > P.boy || y > P.en) return false;
      if (kes.some(k => x > k.x0 - 0.01 && x < k.x1 + 0.01 && y > k.y0 - 0.01 && y < k.y1 + 0.01)) return false; // tam kenardaki nokta da kertmenindir
      // kanal frezeden darsa freze çapında açılır; kör uçta frezenin ortası kanalın ucundadır (makinenin örnek dosyalarındaki gibi), yarıçap kadar taşar
      if (kn.some(k => { const g = Math.max(0, (F - Math.min(k.x1 - k.x0, k.y1 - k.y0)) / 2) + 0.05, yat = k.x1 - k.x0 >= k.y1 - k.y0, gx = yat ? F / 2 + 0.05 : g, gy = yat ? g : F / 2 + 0.05; return x > k.x0 - gx && x < k.x1 + gx && y > k.y0 - gy && y < k.y1 + gy; })) return false;
      if (dl.some(d => Math.hypot(x - d.x, y - d.y) < d.cap / 2 + 0.05)) return false;
      if (cp.some(k => z <= Math.min(k.der, lz - 1) + 0.1 && icinde(k.hat, x, y))) return false;
      return !bs.some(b => icinde(b.hat, x, y));
    };
  });
  for (const d of oku.delikler) {
    if (d.x < 0 || d.y < 0 || d.x > lx || d.y > ly) ekle(`Delik levhanın dışında: X ${yz(d.x)}, Y ${yz(d.y)}`);
    if (d.der > lz + 0.3) ekle(`Delik tablaya giriyor: ${yz(d.der)} mm (levha ${yz(lz)} mm)`);
    if (d.der <= 0) ekle(`Deliğin derinliği yok: X ${yz(d.x)}, Y ${yz(d.y)}`);
    const i = parcalar.findIndex((c, j) => { const [x, y] = ic[j](d.x, d.y); return x >= -PAY && y >= -PAY && x <= c.P.boy + PAY && y <= c.P.en + PAY; });
    if (i < 0) { ekle(`Delik hiçbir parçanın içinde değil: X ${yz(d.x)}, Y ${yz(d.y)}`); continue; }
    const [x, y] = ic[i](d.x, d.y), es = parcalar[i].P.islem.find(o => o.t === 'delik' && Math.abs(o.cap - d.cap) < 0.06 && Math.hypot(o.x - x, o.y - y) < PAY);
    if (!es) ekle(`${adi(parcalar[i])}: çizimde olmayan Ø${yz(d.cap)} delik (${yz(x)}, ${yz(y)})`); else (d.es = es, d.pi = i);
  }
  let beklenen = 0;
  parcalar.forEach((c, i) => {
    const kes = c.P.islem.filter(k => k.t === 'kertme');
    for (const o of c.P.islem) {
      if (o.t !== 'delik' || !matkap.some(q => Math.abs(q - o.cap) < 0.05)) continue;
      if (o.cap > 5.05 && atlanan.some(a => a.parca === i && a.ad.startsWith(`Ø${String(o.cap).replace('.', ',')} `))) continue; // bilerek açılmayan (elde açılan menteşe yuvası)
      if (o.x < -0.5 || o.y < -0.5 || o.x > c.P.boy + 0.5 || o.y > c.P.en + 0.5 || (c.P.dis && !icinde(c.P.dis, o.x, o.y)) || kes.some(k => o.x > k.x0 && o.x < k.x1 && o.y > k.y0 && o.y < k.y1)) continue;
      beklenen++;
      const d = oku.delikler.filter(q => q.pi === i && Math.abs(q.cap - o.cap) < 0.06).find(q => { const [x, y] = ic[i](q.x, q.y); return Math.hypot(o.x - x, o.y - y) < PAY; }), der = !o.der || o.der >= lz ? lz : o.der;
      if (!d) ekle(`${adi(c)}: Ø${yz(o.cap)} ${String(o.ac || 'delik').split(':')[0]} programda yok (${yz(o.x)}, ${yz(o.y)})`);
      else if (d.der < der - 0.1) ekle(`${adi(c)}: Ø${yz(o.cap)} delik sığ açılıyor (${yz(d.der)} mm, çizimde ${yz(der)} mm)`);
      else if (d.der > der + 0.1 && !c.P.islem.some(q => q !== o && q.t === 'delik' && Math.hypot(q.x - o.x, q.y - o.y) < PAY)) ekle(`${adi(c)}: Ø${yz(o.cap)} delik fazla derin (${yz(d.der)} mm, çizimde ${yz(der)} mm)`);
    }
  });
  // Freze yolları: levha sınırı, derinlik, hiçbir parçanın kalması gereken yerine girmeme
  const kesildi = parcalar.map(() => false); let kontur = 0;
  const bosluklar = parcalar.flatMap((c, i) => c.P.islem.filter(k => k.t === 'bosluk').map(k => { const h = k.hat.map(([x, y]) => c.don ? [c.x + c.w - y, c.y + x] : [c.x + x, c.y + y]), xs = h.map(p => p[0]), ys = h.map(p => p[1]), dik = h.every(([x, y], j) => { const b = h[(j + 1) % h.length]; return Math.abs(x - b[0]) < 0.01 || Math.abs(y - b[1]) < 0.01; }); return { i, k, pay: dik ? 0.6 : 8 /* freze dar açılı köşeye tam giremez */, kutu: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], ok: false }; }));
  const cepler = parcalar.flatMap((c, i) => c.P.islem.filter(k => k.t === 'cep').map(k => ({ i, k, ok: false })));
  for (const yol of oku.yollar) {
    const r = yol.cap / 2, sinir = r + 0.6, n = yol.nokta;
    if (yol.enDerin > lz + 0.3) ekle(`Freze tablaya giriyor: ${yz(yol.enDerin)} mm (levha ${yz(lz)} mm)`);
    if (yol.enDerin <= 0) ekle('Havada kalan freze yolu var');
    if (n.some(p => p[0] < -sinir || p[1] < -sinir || p[0] > lx + sinir || p[1] > ly + sinir)) ekle('Freze levhanın dışına çıkıyor');
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const p of n) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const yakin = parcalar.map((c, i) => i).filter(i => { const c = parcalar[i]; return c.x < x1 + r && c.x + c.w > x0 - r && c.y < y1 + r && c.y + c.h > y0 - r; }), giren = new Set();
    for (let j = 1; j < n.length && yakin.length; j++) {
      const [ax, ay, az] = n[j - 1], [bx, by, bz] = n[j], L = Math.hypot(bx - ax, by - ay), k = Math.max(1, Math.ceil(L / ADIM));
      for (let q = 0; q <= k; q++) {
        const t = q / k, X = ax + (bx - ax) * t, Y = ay + (by - ay) * t; if (az + (bz - az) * t <= 0.02) continue;
        for (const i of yakin) {
          const c = parcalar[i]; if (giren.has(i) || X < c.x - r || X > c.x + c.w + r || Y < c.y - r || Y > c.y + c.h + r) continue;
          for (let a = 0; a < 12; a++) { const u = a < 8 ? r - PAY : r / 2, w = a * Math.PI / (a < 8 ? 4 : 2), [x, y] = ic[i](X + u * Math.cos(w), Y + u * Math.sin(w)); if (dolu[i](x, y, az + (bz - az) * t)) { giren.add(i); ekle(`${adi(c)}: freze parçanın içine giriyor (X ${yz(X)}, Y ${yz(Y)})`); break; } }
        }
      }
    }
    for (const c of cepler) if (!c.ok && Math.abs(yol.enDerin - Math.min(c.k.der, lz - 1)) < 0.1 && yakin.includes(c.i)) c.ok = true;
    const bos = yol.kapali && yol.enDerin > lz - 0.05 && bosluklar.find(b => [x0 - r - b.kutu[0], y0 - r - b.kutu[1], b.kutu[2] - x1 - r, b.kutu[3] - y1 - r].every(f => f > -0.6 && f < b.pay));
    if (bos) bos.ok = true;
    else if (yol.kapali && yol.enDerin > lz - 0.05) {
      const i = parcalar.findIndex(c => Math.abs(x0 + r - c.x) < PAY && Math.abs(y0 + r - c.y) < PAY && Math.abs(x1 - r - c.x - c.w) < PAY && Math.abs(y1 - r - c.y - c.h) < PAY);
      if (i >= 0) { kesildi[i] = true; kontur++; }
      else { const b = parcalar.findIndex(c => (c.P.dis || c.P.islem.some(k => k.t === 'kertme')) && x0 + r > c.x - PAY && y0 + r > c.y - PAY && x1 - r < c.x + c.w + PAY && y1 - r < c.y + c.h + PAY && x1 - x0 > c.w * 0.5 && y1 - y0 > c.h * 0.5); if (b >= 0) { kesildi[b] = true; kontur++; } }
    }
  }
  for (const b of bosluklar) if (!b.ok) ekle(`${adi(parcalar[b.i])}: ${b.k.ac} kesilmiyor`);
  for (const c of cepler) if (!c.ok) ekle(`${adi(parcalar[c.i])}: ${c.k.ac} açılmıyor`);
  parcalar.forEach((c, i) => { if (!kesildi[i]) ekle(`${adi(c)}: dış hattı boydan boya kesilmiyor`); });
  for (let i = 0; i < parcalar.length; i++) for (let j = i + 1; j < parcalar.length; j++) {
    const a = parcalar[i], b = parcalar[j]; if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > PAY && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > PAY) ekle(`${adi(a)} ile ${adi(b)} levhada üst üste`);
  }
  if (oku.etiket !== parcalar.length) ekle(`Etiket sayısı parça sayısını tutmuyor (${oku.etiket} / ${parcalar.length})`);
  const el = new Set(atlanan.map(a => a.neden)); if (el.size) uyari.push('Bazı işlemler makinede yapılmıyor; parça listesinde yazar.');
  return { oku, hata, uyari, delik: oku.delikler.length, beklenen, kontur, sure: oku.sure };
}

// Programın parmak izi: tarih satırı dışında metnin 8 haneli kodu. Kâğıttaki kod dosyanın koduyla aynıysa dosya değişmemiştir.
export function kontrolKodu(metin) {
  let h = 0x811c9dc5; const s = String(metin).replace(/^\[COMMENTO\]\n[^\n]*\n/, '');
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  const x = h.toString(16).toUpperCase().padStart(8, '0'); return x.slice(0, 4) + '-' + x.slice(4);
}
