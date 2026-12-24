// Kesime hazır mı: levha kesilmeden önce çizimi, delikleri, kesim planını, CNC programlarını, takımları, hırdavatı ve iş onayını tek sayfada denetler.
// Programın bilemeyeceği işler (kesin ölçü, cihaz kılavuzu, levha elde mi) elle işaretlenir; işaretler projede p.ayar.hazir içinde durur.
import { TANIM } from './moduller.js';
import { odaGorunumleri } from './odalar.js';
import { uyarilar } from './yerlesim.js';
import { denetle } from './denetim.js';
import { delikSorunlari } from './delikdenetim.js';
import { isBilgisi, DURUMLAR } from './istakip.js';

export const ELLE = [['olcu', 'Kesin ölçü yerinde alındı, çizimle karşılaştırıldı'], ['cihaz', 'Fırın, ocak, evye ve bulaşık makinesinin gömme ölçüleri kılavuzundan bakıldı'], ['renk', 'Kapak, gövde ve kulp rengi müşteriye numuneyle gösterildi'], ['levha', 'Levha ve kenar bandı atölyede, rengi ve kalınlığı doğru']];
export const elleIsaret = p => Object.fromEntries(ELLE.map(([k]) => [k, !!p?.ayar?.hazir?.[k]]));
const EN_COK = 6;

// D: { sigmayan, levha, programlar: [{ ad, denetim: { hata } }], eksikOn: [ad], takim: [{ ad, yazi, acil }], hirdavat: [{ ad, miktar, birim }], stokVar }
// Dönen: [{ durum: 'dur' | 'bak' | 'tamam', ad, yazi, liste: [yazı], ac: düğme kimliği }]
export function hazirlikListesi(p, D) {
  const O = odaGorunumleri(p), out = [], ekle = (durum, ad, yazi, liste = [], ac = '') => out.push({ durum, ad, yazi, liste, ac }), on = o => o.ad ? o.ad + ': ' : '';
  const dolap = O.reduce((t, o) => t + o.proje.moduller.filter(m => ['alt', 'ust', 'boy'].includes(TANIM[m.tip]?.sinif)).length, 0);
  if (!dolap) return [{ durum: 'dur', ad: 'Çizim', yazi: 'Bu projede dolap yok.', liste: [], ac: '' }];
  const U = O.flatMap(o => uyarilar(o.proje).map(u => `${on(o)}${TANIM[o.proje.moduller.find(m => m.id === u.id)?.tip]?.ad || 'Modül'} ${u.mesaj}`));
  U.length ? ekle('dur', 'Çizim', `${U.length} yerleşim sorunu var.`, U, 'denetim') : ekle('tamam', 'Çizim', 'Çakışan ya da odaya sığmayan dolap yok.');
  const W = O.flatMap(o => denetle(o.proje).maddeler.filter(m => m.tur === 'uyari').map(m => ({ o, m }))), G = W.filter(x => x.m.govde).map(x => on(x.o) + x.m.mesaj);
  G.length ? ekle('dur', 'Gövde', `${G.length} dolapta parçalar iç içe geçiyor.`, G, 'denetim') : ekle('tamam', 'Gövde', 'Dolapların içinde birbirine giren parça yok.');
  const N = W.filter(x => !x.m.govde).map(({ o, m }) => (m => on(o) + m.mesaj));
  N.length ? ekle('bak', 'Denetim', `${N.length} öneri var.`, N, 'denetim') : ekle('tamam', 'Denetim', 'Uyarı yok.');
  const L = O.flatMap(o => delikSorunlari(o.proje).map(x => `${on(o)}${x.modul}, ${x.parca}: ${x.sorun.join('; ')}`));
  L.length ? ekle('dur', 'Delikler', `${L.length} parçada delik sorunu var.`, L, 'islemeAc') : ekle('tamam', 'Delikler', 'Üst üste binen, dışarı taşan ya da karşıya çıkan delik yok.');
  D.sigmayan ? ekle('dur', 'Kesim planı', `${D.sigmayan} parça levhaya sığmıyor.`, [], 'planAc') : ekle('tamam', 'Kesim planı', `${D.levha} levha, bütün parçalar yerleşti.`);
  const H = D.programlar.filter(g => g.denetim.hata.length);
  if (H.length) ekle('dur', 'CNC programı', `${H.length} programda hata var.`, H.map(g => `${g.ad}: ${g.denetim.hata[0]}`), 'programAc');
  else ekle('tamam', 'CNC programı', `${D.programlar.length} program denetlendi, hata yok.`);
  if (D.eksikOn.length) ekle('bak', 'Kapak deseni', `${D.eksikOn.length} kapağın ön yüzü için bıçak tanımlı değil.`, D.eksikOn, 'takimAc');
  D.takim.length ? ekle('bak', 'Takım ve bakım', `${D.takim.length} iş bekliyor.`, D.takim.map(t => `${t.ad}: ${t.yazi}`), 'takimAc') : ekle('tamam', 'Takım ve bakım', 'Bekleyen bileme ya da bakım yok.');
  if (D.stokVar) D.hirdavat.length ? ekle('bak', 'Hırdavat stoğu', `${D.hirdavat.length} kalem stokta yetmiyor.`, D.hirdavat.map(k => `${k.ad}: ${String(k.miktar).replace('.', ',')} ${k.birim} eksik`), 'siparisAc') : ekle('tamam', 'Hırdavat stoğu', 'Stok bu işe yetiyor.');
  const is = isBilgisi(p), sira = DURUMLAR.findIndex(d => d[0] === is.durum);
  if (is.durum === 'iptal') ekle('dur', 'Müşteri onayı', 'Bu iş “Vazgeçildi” olarak işaretli.');
  else sira >= 2 || is.tarih.onay || is.sozlesme.imza ? ekle('tamam', 'Müşteri onayı', 'İş onaylandı.') : ekle('bak', 'Müşteri onayı', 'İş henüz onaylandı diye işaretlenmedi.', [], 'sozlesmeAc');
  const E = elleIsaret(p), kalan = ELLE.filter(([k]) => !E[k]);
  if (kalan.length) ekle('bak', 'Elle kontrol', `${kalan.length} iş işaretlenmedi.`);
  return out;
}
export const hazirlikSonucu = l => { const n = d => l.filter(x => x.durum === d).length; return n('dur') ? { durum: 'dur', yazi: `Kesmeyin: ${n('dur')} sorun düzeltilmeli.` } : n('bak') ? { durum: 'bak', yazi: `Kesimi engelleyen hata yok, ${n('bak')} konuya bakın.` } : { durum: 'tamam', yazi: 'Kesime hazır.' }; };

const kac = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), IM = { dur: '✕', bak: '!', tamam: '✓' }, AD = { dur: 'Düzeltin', bak: 'Bakın', tamam: 'Tamam' };
export function hazirlikSayfa(p, l, firma = {}) {
  const S = hazirlikSonucu(l), E = elleIsaret(p), sira = { dur: 0, bak: 1, tamam: 2 };
  return `<section class="sayfa maliyet hazirlik"><header><h1>${kac(p.ad)}</h1><span>Kesime hazır mı</span><span>${kac(firma.ad || '')} ${new Date().toLocaleDateString('tr-TR')}</span></header>
    <p class="hzSonuc hz-${S.durum}" role="status"><b>${S.yazi}</b></p>
    <ul class="hzListe">${[...l].sort((a, b) => sira[a.durum] - sira[b.durum]).map(x => `<li class="hz-${x.durum}"><i role="img" aria-label="${AD[x.durum]}">${IM[x.durum]}</i><div><b>${kac(x.ad)}</b> ${kac(x.yazi)}${x.liste.length ? `<ul>${x.liste.slice(0, EN_COK).map(y => `<li>${kac(y)}</li>`).join('')}${x.liste.length > EN_COK ? `<li>ve ${x.liste.length - EN_COK} tane daha</li>` : ''}</ul>` : ''}</div>${x.ac && x.durum !== 'tamam' ? `<button type="button" class="yazdirma" data-hz-ac="${x.ac}">Aç</button>` : ''}</li>`).join('')}</ul>
    <h2 class="araBaslik">Elle kontrol</h2><div class="hzElle">${ELLE.map(([k, ad]) => `<label class="onay"><input type="checkbox" data-hz="${k}"${E[k] ? ' checked' : ''}> <span>${ad}</span></label>`).join('')}</div>
    <p class="aciklama">Sayfa her açılışta çizimin son hâlini denetler. Elle koyduğunuz işaretler projeyle saklanır; ölçü değiştirirseniz yeniden bakın.</p></section>`;
}
