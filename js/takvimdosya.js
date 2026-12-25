// İş takvimini telefonun takvimine aktarma: takvim dosyası (.ics). Dosya cihazda kurulur, hiçbir yere gönderilmez.
export const ICS_TUR = { olcu: 'Ölçü alma', montaj: 'Montaj', servis: 'Servis', taksit: 'Taksit' };
const sonra = (g, n) => new Date(Date.parse(g + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10), duz = g => g.replaceAll('-', '');
const kacir = s => String(s ?? '').replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
// Satır en çok 75 bayt olur; devamı boşlukla başlar (harf ortadan bölünmez)
function katla(s) {
  const e = new TextEncoder(); let out = '', n = 0;
  for (const c of s) { const b = e.encode(c).length; if (n + b > 74) { out += '\r\n '; n = 1; } out += c; n += b; }
  return out;
}
// Olaylardan (takvimOlaylari) etkinlikler: bugünden sonrası, art arda günler tek etkinlik. ara(id): { is, tel, adres }
export function icsEtkinlikleri(olaylar, bugun, ara = () => ({})) {
  const out = [], son = new Map(), say = new Map();
  for (const o of olaylar) {
    if (!Object.hasOwn(ICS_TUR, o.tur) || o.gun < bugun || !o.plan) continue;
    const a = `${o.tur}|${o.id}`, e = son.get(a);
    if (o.tur === 'montaj' && e && sonra(e.son, 1) === o.gun) { e.son = o.gun; continue; }
    const n = (say.get(a) || 0) + 1, b = ara(o.id) || {}; say.set(a, n);
    const y = { uid: `${o.tur}-${String(o.id).replace(/[^\w-]/g, '')}-${n}@artapp`, tur: o.tur, bas: o.gun, son: o.gun, ad: `${ICS_TUR[o.tur]}: ${o.ad}`, yer: b.adres || '', not: [b.is, o.tur === 'servis' || o.tur === 'taksit' ? o.yazi : '', b.tel && 'Tel: ' + b.tel].filter(Boolean).join('\n') };
    out.push(y); son.set(a, y);
  }
  return out;
}
export function icsDosyasi(etkinlikler, an = new Date()) {
  const damga = an.toISOString().replace(/[-:]|\.\d+/g, ''), sira = Math.floor(an.getTime() / 60000);
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ARTAPP//Is takvimi//TR', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:ARTAPP işleri'];
  for (const e of etkinlikler) l.push('BEGIN:VEVENT', 'UID:' + e.uid, 'DTSTAMP:' + damga, 'SEQUENCE:' + sira, 'DTSTART;VALUE=DATE:' + duz(e.bas), 'DTEND;VALUE=DATE:' + duz(sonra(e.son, 1)), 'SUMMARY:' + kacir(e.ad), ...(e.yer ? ['LOCATION:' + kacir(e.yer)] : []), ...(e.not ? ['DESCRIPTION:' + kacir(e.not)] : []),
    'TRANSP:TRANSPARENT', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + kacir(e.ad), 'TRIGGER:-PT15H', 'END:VALARM', 'END:VEVENT'); // hatırlatma: bir gün önce saat 09.00
  return [...l, 'END:VCALENDAR'].map(katla).join('\r\n') + '\r\n';
}
