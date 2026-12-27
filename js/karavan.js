// Karavan mobilyası: bas-kilitli önler, hafif levha, toplam ağırlık.
import { TANIM, T, KAPAK_K } from './moduller.js';
import { modulKesimi } from './kesim.js';

export const karavanMi = m => /^kar_/.test(m?.tip || '');
export const KILIT_CAP = 26; // bas-kilidin (push-lock) kapaktaki deliği
export const KARAVAN_LEVHA = 'Hafif kontrplak', KARAVAN_KALIN = 15;
// Levhaların yaklaşık özgül ağırlığı (kg/m³)
const YOGUNLUK = { 'Hafif kontrplak': 450, Kontrplak: 600, 'Su kontrplağı': 650, Suntalam: 680, MDFlam: 750, Akrilik: 760, Highgloss: 760, Lake: 760, Membran: 750, Laminat: 720, Masif: 650, 'PVC levha': 600 };
// Bir mobilyanın yaklaşık boş ağırlığı (kg): levha ve cam, üstüne hırdavat için %8
export function mobilyaKg(m, p) {
  return modulKesimi(m, p).parcalar.reduce((t, s) => t + s.boy * s.en * s.kalinlik / 1e9 * s.adet * (s.malzeme === 'Cam' ? 2500 : YOGUNLUK[s.tur] || 700), 0) * 1.08;
}
export function karavanAgirlik(p) {
  const l = p.moduller.filter(karavanMi).map(m => ({ m, ad: TANIM[m.tip].ad, kg: mobilyaKg(m, p) }));
  return { l, toplam: Math.round(l.reduce((t, x) => t + x.kg, 0)) };
}
export function karavanDenetimi(p, m) {
  const L = [], ilk = p.moduller.find(karavanMi);
  if (ilk?.id !== m.id) return L; // karavanın tamamını ilgilendiren maddeler bir kez yazılır
  const A = karavanAgirlik(p);
  L.push([`karavandaki bütün mobilya boş yaklaşık ${A.toplam} kg (levha ve hırdavat; ocak, evye, buzdolabı hariç). Aracın taşıyabileceği yükle karşılaştırın.`, 'bilgi']);
  if (T > KARAVAN_KALIN || KAPAK_K > 16) L.push([`levha kalınlığı gövdede ${T}, kapakta ${KAPAK_K} mm. Karavanda 15–16 mm hafif kontrplak ağırlığı belirgin azaltır; kalınlığı Ölçüler bölümündeki atölye standartlarından değiştirin.`, 'bilgi']);
  return L;
}
export function karavanNotlari(m) {
  if (!karavanMi(m)) return [];
  const l = [`Karavan: kapak ve çekmeceler yolda açılmasın diye bas-kilitlidir (delik Ø${KILIT_CAP}, yeri föyde). Kesmeden önce aldığınız kilidin delik ölçüsünü ve tuttuğu kapak kalınlığını karşılaştırın`,
    'Karavan mobilyasını aracın taşıyıcı profiline ya da gövdeye yapıştırılmış takviyeye cıvatalayın; yalnız ince iç kaplamaya vidalanan dolap frende kopar. Üst dolabı ayrıca önden konsolla destekleyin'];
  if (m.tip === 'kar_mutfak') l.push('Ocak ve evyenin kesim ölçüsü ürünün kılavuzundan alınır, föyde yoktur. Gazlı ocakta gaz hattı, havalandırma ve kapatma vanası yetkili kişinin işidir');
  return l;
}
