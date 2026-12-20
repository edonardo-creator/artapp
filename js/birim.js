// Ekrandaki ölçü birimi: mm ya da cm. Proje her zaman mm ile saklanır; burada yalnızca yazılış ve kutulara girilen değer çevrilir.
// Kesim listesi, CNC ve etiket çıktıları mm kalır (atölye çıktısı).
let B = 'mm';
export const BIRIMLER = { mm: 'Milimetre (600)', cm: 'Santimetre (60)' };
export const birim = () => B;
export function birimAyarla(b) { B = b === 'cm' ? 'cm' : 'mm'; return B; }
// Ekranda okunacak sayı: 625 mm → "625" ya da "62,5"
export const olc = mm => B === 'cm' ? String(Math.round(Number(mm)) / 10).replace('.', ',') : String(Math.round(Number(mm)));
export const olcB = mm => olc(mm) + ' ' + B;
// Sayı kutusu: değeri, adımı ve alt sınırı birime çevrilir; okurken yeniden mm olur
export const kutuDeger = mm => B === 'cm' ? Math.round(Number(mm) * 10) / 100 : Math.round(Number(mm) * 10) / 10;
export const kutuAdim = mm => B === 'cm' ? mm / 10 : mm;
export const kutudan = v => { const n = Number(String(v).replace(',', '.')); return B === 'cm' ? Math.round(n * 1000) / 100 : n; };
// Hazır yazılardaki "600 mm", "600 × 870 × 580 mm" gibi ölçüler seçili birime çevrilir (önünde boşluk olan mm; sayfa biçimindeki "210mm" değil)
const CIFT = /(\d+(?:[.,]\d+)?(?:\s*(?:×|x|–|\/|\+|=)\s*\d+(?:[.,]\d+)?)*)\s+mm(?![a-zçğıöşü²])/gi;
// Tek başına yazılan levha kalınlığı (18 mm, 8 mm cam) mm kalır; kutulardaki yazılar (value="…") değişmez.
export const birimMetin = s => B !== 'cm' ? s : String(s).split(/(value="[^"]*")/).map((q, i) => i % 2 ? q : cmYaz(q)).join('');
const cmYaz = s => s.replace(CIFT, (tam, l) => /^\d+(?:[.,]\d+)?$/.test(l) && Number(l.replace(',', '.')) < 30 ? tam : l.replace(/\d+(?:[.,]\d+)?/g, n => String(Math.round(Number(n.replace(',', '.')) * 10) / 100).replace('.', ',')) + ' cm')
  .replace(/(Ölçüler|uzaklık \()mm\b/g, '$1cm').replace(/Ölçüler mm\b/g, 'Ölçüler cm');
// Penceredeki (form) sayı kutuları: yazılı değerler seçili birime çevrilir
export function formBirimle(f) {
  for (const el of f.querySelectorAll('input[type=number]')) {
    const em = el.nextElementSibling;
    if (em?.tagName !== 'EM' || !/^(mm|cm)$/.test(em.textContent)) continue;
    const simdi = el.dataset.br || 'mm';
    if (simdi === B) continue;
    const kat = B === 'cm' ? 0.1 : 10, cevir = v => v === '' || v == null ? v : String(Math.round(Number(v) * kat * 100) / 100);
    el.value = cevir(el.value); for (const a of ['min', 'max']) if (el.hasAttribute(a)) el.setAttribute(a, cevir(el.getAttribute(a)));
    el.step = 'any'; el.dataset.br = B; em.textContent = B;
  }
}
// Penceredeki kutuların mm değerleri: { ad: sayı }
export function formMm(f) {
  const v = Object.fromEntries(new FormData(f));
  for (const el of f.querySelectorAll('input[type=number][data-br=cm]')) if (el.name in v && v[el.name] !== '') v[el.name] = String(Math.round(Number(v[el.name]) * 1000) / 100);
  return v;
}
